#!/usr/bin/env node
/**
 * Construye una base léxica candidata para las variantes regionales no-base.
 * Reutiliza únicamente las 16 entradas originales internas de cada idioma base.
 * No añade formas dialectales inventadas: cada variante queda pendiente de
 * revisión y marcada explícitamente como baseline compartido, no como evidencia regional.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { validateLanguageLexiconJsonl } from "../dist/language-lexicon-jsonl.js";

const areaRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dataRoot = resolve(areaRoot, "data/own-language-packs");
const registryPath = resolve(dataRoot, "registry.json");
const draftDir = resolve(dataRoot, "drafts/lexicon-regional-67-v0.1.0");
const REQUIRED_LANGUAGES = 30;
const REQUIRED_BASE_ENTRIES = 16;

function sha256(text) {
  return createHash("sha256").update(new TextEncoder().encode(text)).digest("hex");
}

function assertValidRegistry(registry) {
  if (!registry || registry.registryId !== "OWN-LANGUAGE-PACKS-30" ||
      registry.requiredLanguageCount !== REQUIRED_LANGUAGES ||
      !Array.isArray(registry.packages) || registry.packages.length !== REQUIRED_LANGUAGES) {
    throw new Error("El registro debe contener exactamente los 30 idiomas oficiales.");
  }
  const codes = registry.packages.map((item) => item?.baseLanguage);
  if (codes.some((code) => typeof code !== "string") || new Set(codes).size !== REQUIRED_LANGUAGES) {
    throw new Error("El registro contiene códigos base inválidos o duplicados.");
  }
}

export function buildOwnRegionalLexiconDraft({ registry, manifests, sourceTexts }) {
  assertValidRegistry(registry);
  const seenVariants = new Set();
  const variants = [];
  const languageCodes = [];
  const rowsByLanguage = [];

  for (const entry of registry.packages) {
    const code = entry.baseLanguage;
    languageCodes.push(code);
    const manifest = manifests[code];
    const source = sourceTexts[code];
    if (!manifest || manifest.baseLanguage !== code ||
        !Array.isArray(manifest.targetVariantTags) || !manifest.targetVariantTags.includes(code) ||
        !Array.isArray(manifest.resources) || !source || typeof source.text !== "string") {
      throw new Error("Manifiesto, variantes o léxico base ausentes para " + code + ".");
    }
    const validated = validateLanguageLexiconJsonl({
      text: source.text,
      baseLanguage: code,
      targetVariantTags: [code]
    });
    if (validated.status !== "valid" || validated.entryCount !== REQUIRED_BASE_ENTRIES ||
        validated.variantTags.length !== 1 || validated.variantTags[0] !== code) {
      throw new Error("El recurso léxico base de " + code + " debe validar exactamente 16 conceptos.");
    }
    const baseConcepts = new Set(validated.entries.map((item) => item.conceptId));
    if (baseConcepts.size !== REQUIRED_BASE_ENTRIES) {
      throw new Error("Conceptos base duplicados para " + code + ".");
    }

    const languageRows = [];
    for (const variantTag of manifest.targetVariantTags) {
      if (variantTag === code) continue;
      if (seenVariants.has(variantTag)) throw new Error("Variante duplicada en 30 idiomas: " + variantTag);
      seenVariants.add(variantTag);
      for (const item of validated.entries) {
        const entryId = variantTag + "-" + item.conceptId.toLowerCase() + "-regional-seed-001";
        const draft = {
          schemaVersion: "1.0.0",
          entryId,
          conceptId: item.conceptId,
          languageTag: code,
          variantTag,
          lemma: item.lemma,
          partOfSpeech: item.partOfSpeech,
          glossEs: item.glossEs,
          definitionEs: item.definitionEs,
          ...(item.semanticScopeEs === undefined ? {} : { semanticScopeEs: item.semanticScopeEs }),
          authorship: "assistant-generated-original-draft",
          sourcePolicy: "no-third-party-dataset-used",
          reviewStatus: "pending-native-speaker-review"
        };
        languageRows.push(JSON.stringify(draft));
      }
      variants.push({
        baseLanguage: code,
        variantTag,
        inheritedFromVariantTag: code,
        sourceResourceId: source.resourceId,
        entryCount: REQUIRED_BASE_ENTRIES,
        conceptIds: [...baseConcepts],
        lexicalScope: "shared-base-language-baseline",
        regionalFormDifferenceClaimed: false,
        reviewStatus: "pending-native-speaker-review",
        rightsReviewStatus: "pending-formal-human-confirmation",
        empiricalStatus: "not-empirical-corpus",
        packageIntegration: false
      });
    }
    rowsByLanguage.push({ baseLanguage: code, rows: languageRows });
  }

  const partGroups = [
    rowsByLanguage.slice(0, 15),
    rowsByLanguage.slice(15)
  ];
  const files = partGroups.map((group, index) => {
    const content = group.flatMap((item) => item.rows).join("\n") + (group.some((item) => item.rows.length) ? "\n" : "");
    return {
      fileName: "entries-part-" + String(index + 1).padStart(2, "0") + ".jsonl",
      content,
      languageCodes: group.map((item) => item.baseLanguage),
      variantCount: variants.filter((item) => group.some((entry) => entry.baseLanguage === item.baseLanguage)).length,
      recordCount: group.reduce((sum, item) => sum + item.rows.length, 0),
      byteLength: new TextEncoder().encode(content).byteLength,
      sha256: sha256(content)
    };
  });

  const registryOutput = {
    schemaVersion: "1.0.0",
    registryId: "own-regional-lexicon-draft-v0.1.0-67-variants",
    createdAt: "2026-12-01",
    status: "unregistered-draft",
    candidateFamily: "lexicon",
    sourcePolicy: "no-third-party-dataset-used",
    authorship: "assistant-generated-original-draft",
    reviewStatus: "pending-native-speaker-review",
    rightsReviewStatus: "pending-formal-human-confirmation",
    baseLanguageCount: languageCodes.length,
    variantCount: variants.length,
    conceptsPerVariant: REQUIRED_BASE_ENTRIES,
    totalRecords: variants.length * REQUIRED_BASE_ENTRIES,
    lexicalScope: "shared-base-language-baseline",
    regionalFormDifferenceClaimed: false,
    empiricalStatus: "not-empirical-corpus",
    packageIntegration: false,
    gData30Effect: "none",
    files: files.map(({ fileName, languageCodes: codes, variantCount, recordCount, byteLength, sha256: digest }) => ({
      fileName, languageCodes: codes, variantCount, recordCount, byteLength, sha256: digest
    })),
    variants
  };
  return { files, registry: registryOutput };
}

async function main() {
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const manifests = {};
  const sourceTexts = {};
  for (const entry of registry.packages) {
    const manifestPath = resolve(dataRoot, entry.manifestPath);
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    manifests[entry.baseLanguage] = manifest;
    const candidates = manifest.resources.filter((resource) =>
      resource.family === "lexicon" && resource.format === "jsonl" &&
      resource.variantTags.length === 1 && resource.variantTags[0] === entry.baseLanguage
    );
    let selected;
    for (const resource of candidates) {
      const text = await readFile(resolve(dirname(manifestPath), resource.relativePath), "utf8");
      const result = validateLanguageLexiconJsonl({
        text, baseLanguage: entry.baseLanguage, targetVariantTags: [entry.baseLanguage]
      });
      if (result.status === "valid" && result.entryCount === REQUIRED_BASE_ENTRIES) {
        selected = { text, resourceId: resource.resourceId };
        break;
      }
    }
    if (!selected) throw new Error("No se encontró el léxico propio de 16 entradas para " + entry.baseLanguage + ".");
    sourceTexts[entry.baseLanguage] = selected;
  }

  const result = buildOwnRegionalLexiconDraft({ registry, manifests, sourceTexts });
  await mkdir(draftDir, { recursive: true });
  const created = [];
  try {
    for (const file of result.files) {
      const path = resolve(draftDir, file.fileName);
      await writeFile(path, file.content, { flag: "wx" });
      created.push(path);
    }
    const registryOut = resolve(draftDir, "registry.json");
    await writeFile(registryOut, JSON.stringify(result.registry, null, 2) + "\n", { flag: "wx" });
    created.push(registryOut);
  } catch (error) {
    await Promise.all(created.map((path) => rm(path, { force: true })));
    throw error;
  }
  process.stdout.write(JSON.stringify({
    status: "unregistered-draft-created",
    baseLanguages: result.registry.baseLanguageCount,
    additionalVariants: result.registry.variantCount,
    records: result.registry.totalRecords,
    files: result.registry.files.map(({ fileName, variantCount, recordCount, byteLength, sha256: digest }) =>
      ({ fileName, variantCount, recordCount, byteLength, sha256: digest }))
  }, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    process.stderr.write("Regional lexicon draft failed: " +
      (error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
