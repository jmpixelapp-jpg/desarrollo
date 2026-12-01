import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ORTHOGRAPHY_SAMPLE_TYPES,
  validateLanguageOrthographyJsonl,
  validateLanguageOrthographyCollection
} from "../dist/language-orthography-jsonl.js";

const AREA_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DRAFT_ROOT = resolve(AREA_ROOT, "data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0");
const DATA_PATH = resolve(DRAFT_ROOT, "samples.jsonl");
const REGISTRY_PATH = resolve(DRAFT_ROOT, "registry.json");
const BASE_SEEDS_PATH = resolve(AREA_ROOT, "data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl");
const EXPECTED_VARIANT_COUNT = 67;
const EXPECTED_SAMPLE_COUNT = 402;
const EXPECTED_TYPES = [...ORTHOGRAPHY_SAMPLE_TYPES];

function fail(message) {
  throw new Error("[regional-orthography-drafts] " + message);
}
function parseJson(text, label) {
  try { return JSON.parse(text); }
  catch (error) { fail(label + " no contiene JSON válido: " + String(error)); }
}
function inside(root, candidate) {
  const rel = relative(root, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel);
}

export async function verifyRegionalOrthographyDrafts({ areaRoot = AREA_ROOT } = {}) {
  const root = resolve(areaRoot);
  const draftRoot = resolve(root, "data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0");
  const dataPath = resolve(draftRoot, "samples.jsonl");
  const registryPath = resolve(draftRoot, "registry.json");
  const seedsPath = resolve(root, "data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl");
  if (!inside(root, draftRoot) || !inside(draftRoot, dataPath) || !inside(draftRoot, registryPath)) {
    fail("Una ruta del borrador sale del directorio autorizado.");
  }

  const registry = parseJson(await readFile(registryPath, "utf8"), "registry.json");
  if (registry.schemaVersion !== "1.0.0" ||
      registry.registryId !== "own-regional-orthography-draft-v0.1.0-67-variants") {
    fail("Versión o registryId incorrectos.");
  }
  if (registry.status !== "unregistered-draft" ||
      registry.candidateFamily !== "orthography-unicode" ||
      registry.packageIntegration !== false ||
      registry.effectOnManifest !== "none" ||
      registry.gData30Effect !== "none") {
    fail("El lote debe permanecer fuera de los manifiestos funcionales y no modificar G-DATA-30.");
  }
  if (registry.sourcePolicy !== "no-third-party-dataset-used" ||
      registry.authorship !== "assistant-generated-original-sample" ||
      registry.reviewStatus !== "pending-native-speaker-review" ||
      registry.rightsReviewStatus !== "pending-formal-human-confirmation") {
    fail("Procedencia o estados globales del borrador incorrectos.");
  }
  if (registry.languageCount !== 30 ||
      registry.variantCount !== EXPECTED_VARIANT_COUNT ||
      registry.samplesPerVariant !== 6 ||
      registry.totalSamples !== EXPECTED_SAMPLE_COUNT ||
      registry.totalFiles !== 1 ||
      JSON.stringify(registry.sampleTypes) !== JSON.stringify(EXPECTED_TYPES)) {
    fail("Contadores o tipos de muestra incorrectos.");
  }

  const seedBytes = await readFile(seedsPath);
  const seedText = new TextDecoder("utf-8", { fatal: true }).decode(seedBytes);
  const expectedSeeds = seedText.trimEnd().split("\n").map((line) => parseJson(line, "regional seed"));
  const expectedTags = expectedSeeds.map((row) => row.languageTag);
  if (expectedTags.length !== EXPECTED_VARIANT_COUNT ||
      new Set(expectedTags).size !== EXPECTED_VARIANT_COUNT) {
    fail("El inventario de variantes de referencia no contiene 67 tags únicos.");
  }
  if (!Array.isArray(registry.variants) ||
      registry.variants.length !== EXPECTED_VARIANT_COUNT ||
      JSON.stringify(registry.variants.map((x) => x.variantTag)) !== JSON.stringify(expectedTags)) {
    fail("El registro no coincide exactamente con las 67 variantes objetivo.");
  }

  const bytes = await readFile(dataPath);
  if (bytes.byteLength !== registry.dataFileByteLength) fail("byteLength general no coincide.");
  const wholeDigest = createHash("sha256").update(bytes).digest("hex");
  if (wholeDigest !== registry.dataFileSha256) fail("SHA-256 general no coincide.");
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (source.charCodeAt(0) === 0xfeff) fail("No se admite BOM.");
  if (!source.endsWith("\n")) fail("JSONL debe terminar con salto de línea.");
  const rawLines = source.slice(0, -1).split("\n");
  if (rawLines.length !== EXPECTED_SAMPLE_COUNT || rawLines.some((line) => !line.trim())) {
    fail("Se requieren exactamente 402 líneas JSONL no vacías.");
  }

  const parsedRows = rawLines.map((line, index) => parseJson(line, "samples.jsonl línea " + (index + 1)));
  const ids = new Set();
  const rowsByTag = new Map(expectedTags.map((tag) => [tag, []]));
  const linesByTag = new Map(expectedTags.map((tag) => [tag, []]));
  for (let index = 0; index < parsedRows.length; index++) {
    const row = parsedRows[index];
    if (!row || typeof row !== "object" || Array.isArray(row)) fail("Fila no es un objeto JSON.");
    if (ids.has(row.sampleId)) fail("sampleId duplicado: " + String(row.sampleId));
    ids.add(row.sampleId);
    if (!rowsByTag.has(row.variantTag)) fail("Variante fuera del catálogo: " + String(row.variantTag));
    rowsByTag.get(row.variantTag).push(row);
    linesByTag.get(row.variantTag).push(rawLines[index]);
  }
  if (ids.size !== EXPECTED_SAMPLE_COUNT) fail("IDs de muestra no únicos.");

  const collectionGroups = [];
  let approvedSampleCount = 0;
  for (let index = 0; index < expectedTags.length; index++) {
    const tag = expectedTags[index];
    const meta = registry.variants[index];
    const rows = rowsByTag.get(tag);
    const raw = linesByTag.get(tag);
    if (rows.length !== 6 || meta.sampleCount !== 6) fail(tag + ": se requieren seis muestras.");
    if (meta.reviewStatus !== "pending-native-speaker-review" ||
        meta.rightsReviewStatus !== "pending-formal-human-confirmation") {
      fail(tag + ": revisión lingüística/derechos debe seguir pendiente.");
    }
    if (!Array.isArray(meta.observedScripts) || meta.observedScripts.length === 0 ||
        !["ltr", "rtl"].includes(meta.direction)) fail(tag + ": metadatos de escritura/dirección incompletos.");
    if (JSON.stringify(rows.map((x) => x.sampleId)) !== JSON.stringify(meta.sampleIds)) {
      fail(tag + ": sampleIds no coinciden con el índice.");
    }
    const subsetText = raw.join("\n") + "\n";
    const subsetBytes = Buffer.from(subsetText, "utf8");
    const digest = createHash("sha256").update(subsetBytes).digest("hex");
    if (subsetBytes.byteLength !== meta.byteLength || digest !== meta.sha256) {
      fail(tag + ": byteLength o SHA-256 del subgrupo no coincide.");
    }
    const result = validateLanguageOrthographyJsonl({
      text: subsetText,
      baseLanguage: meta.languageTag,
      targetVariantTags: [tag]
    });
    if (result.status !== "valid") fail(tag + ": contrato de ortografía rechazado: " + result.error.code + " " + result.error.message);
    if (result.sampleCount !== 6 || result.reviewStatus !== "pending") fail(tag + ": conteo/estado de revisión no válido.");
    if (result.samples.some((sample) =>
      sample.authorship !== "assistant-generated-original-sample" ||
      sample.sourcePolicy !== "no-third-party-dataset-used" ||
      sample.reviewStatus !== "pending-native-speaker-review")) {
      fail(tag + ": procedencia o revisión de muestra incorrectas.");
    }
    if (result.samples.some((sample) => sample.reviewStatus === "approved-native-speaker-review")) {
      approvedSampleCount += result.samples.filter((sample) => sample.reviewStatus === "approved-native-speaker-review").length;
    }
    collectionGroups.push({ resourceId: "draft-" + tag, samples: result.samples });
  }

  const collection = validateLanguageOrthographyCollection(collectionGroups);
  if (collection.status !== "valid" || collection.sampleCount !== EXPECTED_SAMPLE_COUNT) {
    fail("La colección combinada contiene IDs o tipos repetidos.");
  }

  return {
    status: "DRAFT_INTEGRITY_VERIFIED",
    languageCount: new Set(expectedSeeds.map((x) => x.languageCode)).size,
    variantCount: EXPECTED_VARIANT_COUNT,
    sampleCount: EXPECTED_SAMPLE_COUNT,
    samplesPerVariant: 6,
    sampleTypes: EXPECTED_TYPES,
    byteLength: bytes.byteLength,
    sha256: wholeDigest,
    verifiedVariantCount: collectionGroups.length,
    approvedSampleCount,
    packageIntegration: false,
    empiricalCorpusContribution: 0,
    readyOfflinePackageCount: 0,
    gData30: "BLOCKED",
    gateEffect: "none"
  };
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  verifyRegionalOrthographyDrafts()
    .then((result) => process.stdout.write(JSON.stringify(result, null, 2) + "\n"))
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
      process.exitCode = 1;
    });
}
