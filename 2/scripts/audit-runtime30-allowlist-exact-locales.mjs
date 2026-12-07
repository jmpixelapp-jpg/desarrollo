#!/usr/bin/env node
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA2 = resolve(HERE, "..");
const ROOT = resolve(AREA2, "..");
export const DEFAULT_ALLOWLIST_PATH = resolve(ROOT, "1/data/external-corpus/authorized-literature-sources-v1.json");
export const DEFAULT_TARGET_PATH = resolve(AREA2, "data/source-corpus-intake/target-registry.json");
export const DEFAULT_REPORT_PATH = resolve(AREA2, "reports/runtime30-allowlist-exact-locale-coverage-30-97.json");

const REGISTRY_ID = "RUNTIME-30-LITERATURE-TRAINING-2026-12-05";
const POLICY_ID = "OWNER-CC0-PD-TRAINING-2026-12-05";
const NEURAL_POLICY_ID = "OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06";

function fail(message, code = "DATA243_ALLOWLIST_AUDIT_FAILED") {
  throw Object.assign(new Error(message), { code });
}
function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function validateTargetRegistry(value) {
  if (!isObject(value) || value.schemaVersion !== "1.0.0" ||
      value.registryId !== "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97" ||
      value.requiredLanguageCount !== 30 || value.requiredVariantCount !== 97 ||
      !Array.isArray(value.languages) || value.languages.length !== 30) {
    fail("El registro objetivo no representa exactamente los 30 idiomas y 97 tags.", "DATA243_TARGET_REGISTRY_INVALID");
  }
  const baseLanguages = new Set();
  const tagToBase = new Map();
  for (const row of value.languages) {
    if (!isObject(row) || typeof row.baseLanguage !== "string" || !row.baseLanguage.trim() ||
        baseLanguages.has(row.baseLanguage) || !Array.isArray(row.targetVariantTags) ||
        row.targetVariantTags.length === 0) {
      fail("Fila de idioma inválida o duplicada en el registro 30/97.", "DATA243_TARGET_REGISTRY_INVALID");
    }
    baseLanguages.add(row.baseLanguage);
    for (const tag of row.targetVariantTags) {
      if (typeof tag !== "string" || !tag.trim() || tagToBase.has(tag)) {
        fail("Tag objetivo vacío o duplicado.", "DATA243_TARGET_REGISTRY_INVALID");
      }
      tagToBase.set(tag, row.baseLanguage);
    }
  }
  if (tagToBase.size !== 97) fail("El registro no contiene 97 tags únicos.", "DATA243_TARGET_REGISTRY_INVALID");
  return Object.freeze({ baseLanguages, tagToBase, targetTags: Object.freeze([...tagToBase.keys()]) });
}

export function auditRuntime30AllowlistExactLocales(input) {
  if (!isObject(input)) throw new TypeError("Se requiere el objeto de entrada.");
  const allowlist = input.allowlist;
  if (!isObject(allowlist) || allowlist.schemaVersion !== "1.0.0" ||
      allowlist.registryId !== REGISTRY_ID || allowlist.policyId !== POLICY_ID ||
      allowlist.neuralTrainingPolicyId !== NEURAL_POLICY_ID ||
      allowlist.neuralTrainingAllowed !== true || allowlist.requiredLanguageCount !== 30 ||
      !Array.isArray(allowlist.sources) || !Array.isArray(allowlist.deniedLicenses)) {
    fail("La allowlist neuronal no coincide con la política vigente.", "DATA243_AREA1_ALLOWLIST_INVALID");
  }
  const target = validateTargetRegistry(input.targetRegistry);
  const ids = new Set();
  const recordsByTag = new Map(target.targetTags.map(tag => [tag, 0]));
  const typesByTag = new Map(target.targetTags.map(tag => [tag, new Set()]));
  const recordsByBase = new Map([...target.baseLanguages].map(language => [language, 0]));
  let recordsWithExactLocale = 0;
  let recordsWithNonTargetLocale = 0;
  let recordsWithoutLocale = 0;

  for (const source of allowlist.sources) {
    if (!isObject(source) || typeof source.sourceId !== "string" || !source.sourceId.trim() ||
        ids.has(source.sourceId) || typeof source.languageBase !== "string" ||
        !target.baseLanguages.has(source.languageBase) ||
        typeof source.sourceType !== "string" || !source.sourceType.trim()) {
      fail("La allowlist tiene sourceId duplicado o metadatos base inválidos.", "DATA243_AREA1_ALLOWLIST_INVALID");
    }
    ids.add(source.sourceId);
    recordsByBase.set(source.languageBase, (recordsByBase.get(source.languageBase) ?? 0) + 1);

    if (source.locale === undefined || source.locale === null || source.locale === "") {
      recordsWithoutLocale += 1;
      continue;
    }
    if (typeof source.locale !== "string" || source.locale.trim() !== source.locale) {
      fail("Un locale de la allowlist no es una cadena exacta.", "DATA243_LOCALE_INVALID");
    }
    const mappedBase = target.tagToBase.get(source.locale);
    if (mappedBase === undefined) {
      recordsWithNonTargetLocale += 1;
      continue;
    }
    if (mappedBase !== source.languageBase) {
      fail("El locale exacto no pertenece al idioma base declarado por la fuente: " + source.sourceId, "DATA243_LOCALE_BASE_MISMATCH");
    }
    recordsWithExactLocale += 1;
    recordsByTag.set(source.locale, (recordsByTag.get(source.locale) ?? 0) + 1);
    typesByTag.get(source.locale).add(source.sourceType);
  }

  const byTargetTag = target.targetTags.map(languageTag => Object.freeze({
    languageTag,
    baseLanguage: target.tagToBase.get(languageTag),
    sourceRecordCount: recordsByTag.get(languageTag) ?? 0,
    sourceTypes: Object.freeze([...(typesByTag.get(languageTag) ?? new Set())].sort()),
    status: (recordsByTag.get(languageTag) ?? 0) > 0
      ? "exact-locale-source-present-in-area1-allowlist"
      : "no-exact-locale-source-in-current-area1-allowlist"
  }));
  const coveredTags = byTargetTag.filter(row => row.sourceRecordCount > 0).map(row => row.languageTag);
  const missingTags = byTargetTag.filter(row => row.sourceRecordCount === 0).map(row => row.languageTag);
  const baseLanguageCoverage = [...target.baseLanguages].sort().map(baseLanguage => ({
    baseLanguage,
    sourceRecordCount: recordsByBase.get(baseLanguage) ?? 0,
    hasAllowlistedSource: (recordsByBase.get(baseLanguage) ?? 0) > 0
  }));
  const coveredBaseLanguages = baseLanguageCoverage.filter(row => row.hasAllowlistedSource).length;

  return Object.freeze({
    schemaVersion: "1.0.0",
    reportId: "DATA243-RUNTIME30-ALLOWLIST-EXACT-LOCALE-COVERAGE",
    status: "allowlist-metadata-audit-only",
    area1RegistryId: allowlist.registryId,
    area1PolicyId: allowlist.policyId,
    targetLanguageCount: target.baseLanguages.size,
    targetVariantCount: target.tagToBase.size,
    allowlistedSourceCount: allowlist.sources.length,
    allowlistedBaseLanguageCount: coveredBaseLanguages,
    sourceRecordsWithExactTargetLocale: recordsWithExactLocale,
    sourceRecordsWithNonTargetLocale: recordsWithNonTargetLocale,
    sourceRecordsWithoutLocale: recordsWithoutLocale,
    exactTargetTagCountWithAtLeastOneSource: coveredTags.length,
    exactTargetTagCountMissing: missingTags.length,
    exactTargetTagCoverage: coveredTags.length / target.tagToBase.size,
    coveredTags: Object.freeze(coveredTags),
    missingTags: Object.freeze(missingTags),
    byTargetTag: Object.freeze(byTargetTag),
    byBaseLanguage: Object.freeze(baseLanguageCoverage),
    evidenceBoundary: Object.freeze({
      exactLocaleOnly: true,
      noInferenceFromBaseLanguage: true,
      metadataOnly: true,
      textDownloadedByThisAudit: false,
      trainingPerformedByThisAudit: false,
      separateVariantTrainingProven: false,
      linguisticAcceptanceProven: false,
      goldValidationProven: false,
      projectOwnedCorpusEffect: "none",
      productRuntimeIntake: false
    }),
    limitations: Object.freeze([
      "This report measures exact locale declarations in the current Area 1 owner allowlist; it is not an acquisition receipt for this audit run.",
      "An exact source locale does not prove independent training, native review, dialect competence or linguistic acceptance for that target tag.",
      "Sources without a locale or with a locale outside the 97-tag catalogue do not contribute to exact tag coverage.",
      "Base-language source presence is reported separately and is never copied to regional tags."
    ])
  });
}

export function parseArguments(argv) {
  const options = new Map();
  for (const arg of argv) {
    if (arg === "--help") {
      if (options.has("help")) throw new Error("Opción --help repetida.");
      options.set("help", true);
      continue;
    }
    const match = /^(--allowlist|--targets|--output)=(.*)$/u.exec(arg);
    if (!match || options.has(match[1]) || !match[2]) throw new Error("Opción desconocida, duplicada o vacía: " + arg);
    options.set(match[1], match[2]);
  }
  if (options.has("help")) return Object.freeze({ help: true });
  return Object.freeze({
    allowlistPath: resolve(options.get("--allowlist") ?? DEFAULT_ALLOWLIST_PATH),
    targetPath: resolve(options.get("--targets") ?? DEFAULT_TARGET_PATH),
    outputPath: options.has("--output") ? resolve(options.get("--output")) : null
  });
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("DATA-243: node scripts/audit-runtime30-allowlist-exact-locales.mjs [--allowlist=PATH] [--targets=PATH] [--output=PATH]\\n");
    return;
  }
  const [allowlistText, targetText] = await Promise.all([
    readFile(args.allowlistPath, "utf8"),
    readFile(args.targetPath, "utf8")
  ]);
  const report = auditRuntime30AllowlistExactLocales({
    allowlist: JSON.parse(allowlistText),
    targetRegistry: JSON.parse(targetText)
  });
  if (args.outputPath) {
    await mkdir(dirname(args.outputPath), { recursive: true });
    await writeFile(args.outputPath, JSON.stringify(report, null, 2) + "\\n", { flag: "wx", encoding: "utf8" });
  }
  process.stdout.write(JSON.stringify(report, null, 2) + "\\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write("DATA-243: " + String(error?.message ?? error) + "\\n");
    process.exitCode = 1;
  });
}
