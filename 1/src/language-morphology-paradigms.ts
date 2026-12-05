/**
 * RUNTIME-30 productive morphology by explicitly reviewed, exact-variant paradigms.
 *
 * Rules are bounded affix rewrites or explicit grapheme-indexed root templates
 * over approved lemma/UPOS/feature combinations. Rules are never inferred from
 * examples and are never chained with other generated forms.
 */
import {
  validateLanguageDataPackageManifest,
  verifyLanguageDataPackageAssets,
  MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
} from "./language-data-package.js";
import { resolveLanguageTag } from "./language-catalog.js";
import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";

export const LANGUAGE_MORPHOLOGY_PARADIGM_SCHEMA_VERSION = "1.0.0" as const;
export const LANGUAGE_MORPHOLOGY_PARADIGM_ENGINE_VERSION = "0.4.0" as const;
export const MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RULES = 100_000;
export const MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RESOURCE_BYTES = 16 * 1024 * 1024;
export const MAX_LANGUAGE_MORPHOLOGY_PARADIGM_PACKAGE_BYTES = 32 * 1024 * 1024;

const UPOS = new Set([
  "ADJ", "ADP", "ADV", "AUX", "CCONJ", "DET", "INTJ", "NOUN", "NUM",
  "PART", "PRON", "PROPN", "PUNCT", "SCONJ", "SYM", "VERB", "X"
]);
const IDENTIFIER = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/u;
const FEATURE_NAME = /^[A-Z][A-Za-z0-9]*$/u;
const FEATURE_VALUE = /^[A-Za-z0-9][A-Za-z0-9,_-]*$/u;
const UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u;

export interface LanguageMorphologyParadigmRule {
  readonly schemaVersion: typeof LANGUAGE_MORPHOLOGY_PARADIGM_SCHEMA_VERSION;
  readonly ruleId: string;
  readonly languageTag: string;
  readonly variantTag: string;
  readonly upos: string;
  readonly sourceFeatureBundle: string;
  readonly targetFeatureBundle: string;
  readonly removePrefix: string;
  readonly appendPrefix: string;
  readonly removeSuffix: string;
  readonly appendSuffix: string;
  /** Optional exact lemma scope for irregular stem replacement. */
  readonly sourceLemma?: string;
  /** Replacement stem used only with sourceLemma; never generalized to other lexemes. */
  readonly replaceStem?: string;
  /** Explicit root-and-pattern template; {1}..{5} address source lemma grapheme clusters. */
  readonly radicalTemplate?: string;
  readonly resourceId: string;
  readonly resourceSha256: string;
  readonly sourceReference: string;
  readonly rightsGrantReference: string;
  readonly reviewEvidenceReference: string;
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
}

export interface LanguageMorphologyParadigmAssetInput {
  readonly resourceId: string;
  readonly bytes: Uint8Array;
}

export interface LoadApprovedLanguageMorphologyParadigmsInput {
  readonly languageTag: string;
  readonly manifest: unknown;
  readonly assets: readonly LanguageMorphologyParadigmAssetInput[];
}

export interface LanguageMorphologyParadigmsLoaded {
  readonly status: "loaded";
  readonly packageId: string;
  readonly languageTag: string;
  readonly ruleCount: number;
  readonly resourceIntegrity: readonly {
    readonly resourceId: string;
    readonly sha256: string;
    readonly byteLength: number;
  }[];
  readonly rules: readonly LanguageMorphologyParadigmRule[];
}

export interface LanguageMorphologyParadigmsBlocked {
  readonly status: "pending" | "unavailable" | "rejected";
  readonly packageId?: string;
  readonly languageTag: string;
  readonly rules: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageMorphologyParadigmsLoadResult =
  | LanguageMorphologyParadigmsLoaded
  | LanguageMorphologyParadigmsBlocked;

export interface LanguageMorphologyParadigmRulesCombined {
  readonly status: "combined";
  readonly localeCount: number;
  readonly ruleCount: number;
  readonly rules: readonly LanguageMorphologyParadigmRule[];
}

export interface LanguageMorphologyParadigmRulesCombineFailure {
  readonly status: "rejected";
  readonly rules: readonly [];
  readonly error: { readonly code: string; readonly message: string };
}

export type LanguageMorphologyParadigmRulesCombineResult =
  | LanguageMorphologyParadigmRulesCombined
  | LanguageMorphologyParadigmRulesCombineFailure;


const VERIFIED_PARADIGM_RULE_COLLECTIONS = new WeakSet<object>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function onlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function validLabel(value: unknown, maximum = 512): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > maximum ||
      value.trim() !== value) return false;
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit < 0x20 || unit === 0x7f) return false;
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return false;
  }
  return true;
}

function validSuffix(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 128) return false;
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit < 0x20 || unit === 0x7f) return false;
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      const codePoint = 0x10000 + ((unit - 0xd800) << 10) + (next - 0xdc00);
      if (/\p{White_Space}/u.test(String.fromCodePoint(codePoint))) return false;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return false;
    } else if (/\p{White_Space}/u.test(value[index]!)) {
      return false;
    }
  }
  return true;
}

function optionalAffix(value: unknown): string | null {
  if (value === undefined) return "";
  return validSuffix(value) ? value : null;
}

/**
 * Validates an explicit root template. First occurrences must reference radicals
 * in order (1..N); later repetitions are allowed. At least two radicals are
 * required, and an identity template with no literal/repeated material is a no-op.
 */
function getRadicalTemplateRootCount(value: unknown): number | null {
  if (typeof value !== "string" || value.length === 0 || value.length > 512 || !validSuffix(value)) return null;
  const matches = [...value.matchAll(/\{([1-5])\}/gu)];
  if (matches.length < 2) return null;
  const literalText = value.replace(/\{[1-5]\}/gu, "");
  if (/[{}]/u.test(literalText)) return null;

  const seen = new Set<number>();
  const markerIndices: number[] = [];
  let nextExpected = 1;
  for (const match of matches) {
    const index = Number(match[1]);
    markerIndices.push(index);
    if (!seen.has(index)) {
      if (index !== nextExpected) return null;
      seen.add(index);
      nextExpected++;
    }
  }
  const rootCount = nextExpected - 1;
  if (rootCount < 2 || rootCount > 5) return null;
  const identity = literalText.length === 0 && markerIndices.length === rootCount &&
    markerIndices.every((index, position) => index === position + 1);
  return identity ? null : rootCount;
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== "string" || !UTC.test(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value;
}

function parseFeatureBundle(value: unknown): boolean {
  if (value === "_") return true;
  if (!validLabel(value, 2_048)) return false;
  const seen = new Set<string>();
  for (const part of value.split("|")) {
    const equals = part.indexOf("=");
    if (equals <= 0 || equals === part.length - 1) return false;
    const name = part.slice(0, equals);
    const raw = part.slice(equals + 1);
    if (!FEATURE_NAME.test(name) || !FEATURE_VALUE.test(raw) || seen.has(name)) return false;
    const values = raw.split(",");
    if (new Set(values).size !== values.length) return false;
    seen.add(name);
  }
  return true;
}

function blocked(
  status: LanguageMorphologyParadigmsBlocked["status"],
  languageTag: string,
  code: string,
  message: string,
  packageId?: string
): LanguageMorphologyParadigmsBlocked {
  return Object.freeze({
    status,
    languageTag,
    rules: Object.freeze([]) as readonly [],
    ...(packageId === undefined ? {} : { packageId }),
    error: Object.freeze({ code, message })
  });
}

async function* byteChunks(bytes: Uint8Array): AsyncIterable<Uint8Array> {
  for (let offset = 0; offset < bytes.length; offset += MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES) {
    yield bytes.slice(offset, offset + MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES);
  }
}

export function isVerifiedLanguageMorphologyParadigmRuleCollection(
  value: unknown
): value is readonly LanguageMorphologyParadigmRule[] {
  return Array.isArray(value) && VERIFIED_PARADIGM_RULE_COLLECTIONS.has(value);
}

/** Combines verified exact-variant paradigm rule collections for mixed-language documents. */
export function combineApprovedLanguageMorphologyParadigmRuleCollections(
  input: unknown
): LanguageMorphologyParadigmRulesCombineResult {
  const rejected = (code: string, message: string): LanguageMorphologyParadigmRulesCombineFailure =>
    Object.freeze({
      status: "rejected",
      rules: Object.freeze([]) as readonly [],
      error: Object.freeze({ code, message })
    });
  if (!Array.isArray(input) || input.length === 0 || input.length > 128 ||
      !input.every(item => Array.isArray(item) && VERIFIED_PARADIGM_RULE_COLLECTIONS.has(item))) {
    return rejected("paradigm-collections-not-verified",
      "Se requieren colecciones de paradigmas procedentes de cargadores verificados.");
  }
  const combined: LanguageMorphologyParadigmRule[] = [];
  const identities = new Set<string>();
  const resourceHashes = new Map<string, string>();
  const variants = new Set<string>();
  for (const collection of input as readonly (readonly LanguageMorphologyParadigmRule[])[]) {
    for (const rule of collection) {
      if (combined.length >= MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RULES) {
        return rejected("paradigm-combined-rule-limit",
          "La combinación supera el máximo global de reglas morfológicas.");
      }
      const locale = resolveLanguageTag(rule.variantTag);
      if (locale.status !== "catalogued" || locale.canonicalTag !== rule.variantTag ||
          locale.baseLanguage !== rule.languageTag) {
        return rejected("paradigm-combined-locale-mismatch",
          "Una regla combinada no corresponde a su variante BCP 47 exacta.");
      }
      const identity = rule.variantTag + "\u0000" + rule.ruleId;
      if (identities.has(identity)) {
        return rejected("paradigm-combined-rule-duplicate",
          "La combinación contiene ruleId duplicado dentro de una variante exacta.");
      }
      identities.add(identity);
      const resourceKey = rule.variantTag + "\u0000" + rule.resourceId;
      const priorHash = resourceHashes.get(resourceKey);
      if (priorHash !== undefined && priorHash !== rule.resourceSha256) {
        return rejected("paradigm-combined-resource-hash-conflict",
          "Un resourceId combinado declara hashes distintos para la misma variante.");
      }
      resourceHashes.set(resourceKey, rule.resourceSha256);
      variants.add(rule.variantTag);
      combined.push(rule);
    }
  }
  if (combined.length === 0) {
    return rejected("paradigm-combined-empty",
      "La combinación no contiene reglas de paradigma.");
  }
  const frozen = Object.freeze(combined);
  VERIFIED_PARADIGM_RULE_COLLECTIONS.add(frozen);
  return Object.freeze({
    status: "combined",
    localeCount: variants.size,
    ruleCount: frozen.length,
    rules: frozen
  });
}

/** Load reviewed project-authored paradigm JSONL after manifest, rights, review and SHA-256 checks. */
export async function loadApprovedLanguageMorphologyParadigmsFromPackage(
  input: unknown
): Promise<LanguageMorphologyParadigmsLoadResult> {
  try {
    if (!isRecord(input) || !onlyKeys(input, ["languageTag", "manifest", "assets"]) ||
        !validLabel(input.languageTag, 128) || !Array.isArray(input.assets)) {
      return blocked("rejected", "und", "invalid-paradigm-package-input", "Invalid morphology paradigm package input.");
    }
    const locale = resolveLanguageTag(input.languageTag);
    if (locale.status !== "catalogued") {
      return blocked("rejected", input.languageTag, "unsupported-paradigm-locale", "Unsupported exact locale.");
    }
    const checked = validateLanguageDataPackageManifest(input.manifest);
    if (checked.status !== "valid") {
      return blocked("rejected", locale.canonicalTag,
        "invalid-language-data-package-" + checked.error.code, checked.error.message);
    }
    const manifest = checked.manifest;
    if (manifest.baseLanguage !== locale.baseLanguage ||
        !manifest.targetVariantTags.includes(locale.canonicalTag)) {
      return blocked("rejected", locale.canonicalTag, "paradigm-package-locale-mismatch",
        "Package does not declare the requested exact locale.", manifest.packageId);
    }
    if (manifest.resources.length === 0 || manifest.resources.some(resource =>
      resource.family !== "morphology-paradigms" || resource.format !== "jsonl" ||
      resource.origin !== "project-authored")) {
      return blocked("rejected", locale.canonicalTag, "paradigm-package-family-or-origin-invalid",
        "Only project-authored morphology-paradigms JSONL resources are accepted.", manifest.packageId);
    }
    const resources = manifest.resources.filter(resource => resource.variantTags.includes(locale.canonicalTag));
    if (resources.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "paradigm-resource-not-declared-for-variant",
        "No paradigm resource is declared for the exact locale.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status === "rejected")) {
      return blocked("rejected", locale.canonicalTag, "paradigm-review-rejected",
        "A paradigm resource review was rejected.", manifest.packageId);
    }
    if (resources.some(resource => resource.review.status !== "approved")) {
      return blocked("pending", locale.canonicalTag, "paradigm-review-pending",
        "Paradigm resources still await independent review.", manifest.packageId);
    }

    const bytesById = new Map<string, Uint8Array>();
    let totalBytes = 0;
    for (const raw of input.assets as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["resourceId", "bytes"]) ||
          !validLabel(raw.resourceId, 128) || !(raw.bytes instanceof Uint8Array) ||
          bytesById.has(raw.resourceId)) {
        return blocked("rejected", locale.canonicalTag, "paradigm-asset-invalid",
          "Assets require unique resource IDs and Uint8Array bytes.", manifest.packageId);
      }
      const bytes = new Uint8Array(raw.bytes);
      if (bytes.byteLength === 0 || bytes.byteLength > MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RESOURCE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "paradigm-resource-byte-budget-exceeded",
          "A paradigm resource is empty or exceeds the byte budget.", manifest.packageId);
      }
      totalBytes += bytes.byteLength;
      if (totalBytes > MAX_LANGUAGE_MORPHOLOGY_PARADIGM_PACKAGE_BYTES) {
        return blocked("rejected", locale.canonicalTag, "paradigm-package-byte-budget-exceeded",
          "The paradigm package exceeds the total byte budget.", manifest.packageId);
      }
      bytesById.set(raw.resourceId, bytes);
    }

    const integrity = await verifyLanguageDataPackageAssets({
      manifest,
      assets: Object.freeze([...bytesById].map(([resourceId, bytes]) =>
        Object.freeze({ resourceId, chunks: byteChunks(bytes) }))),
      limits: {
        maxResourceBytes: MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RESOURCE_BYTES,
        maxTotalBytes: MAX_LANGUAGE_MORPHOLOGY_PARADIGM_PACKAGE_BYTES,
        maxChunks: Math.ceil(MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RESOURCE_BYTES /
          MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES),
        maxChunkBytes: MAX_LANGUAGE_DATA_PACKAGE_DIGEST_CHUNK_BYTES
      }
    });
    if (integrity.status !== "verified") {
      return blocked(integrity.status === "unavailable" ? "unavailable" : "rejected",
        locale.canonicalTag,
        integrity.status === "mismatch" ? "paradigm-resource-integrity-mismatch" : integrity.error.code,
        integrity.status === "mismatch" ? "Actual paradigm bytes do not match manifest size/SHA-256." : integrity.error.message,
        manifest.packageId);
    }

    const rules: LanguageMorphologyParadigmRule[] = [];
    const ids = new Set<string>();
    for (const resource of resources) {
      const bytes = bytesById.get(resource.resourceId);
      if (bytes === undefined) {
        return blocked("unavailable", locale.canonicalTag, "paradigm-resource-asset-missing",
          "A declared paradigm resource has no verified bytes.", manifest.packageId);
      }
      let jsonl: string;
      try { jsonl = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); }
      catch {
        return blocked("rejected", locale.canonicalTag, "paradigm-resource-invalid-utf8",
          "Paradigm JSONL is not valid UTF-8.", manifest.packageId);
      }
      if (jsonl.startsWith("\uFEFF") || !jsonl.endsWith("\n")) {
        return blocked("rejected", locale.canonicalTag, "paradigm-jsonl-encoding-invalid",
          "Paradigm JSONL must not have a BOM and must end in LF.", manifest.packageId);
      }
      const lines = jsonl.slice(0, -1).split("\n");
      if (lines.length > MAX_LANGUAGE_MORPHOLOGY_PARADIGM_RULES) {
        return blocked("rejected", locale.canonicalTag, "paradigm-rule-limit-exceeded",
          "Paradigm JSONL has too many rules.", manifest.packageId);
      }
      for (const line of lines) {
        if (!line) return blocked("rejected", locale.canonicalTag, "paradigm-jsonl-blank",
          "Blank paradigm row.", manifest.packageId);
        let row: unknown;
        try { row = JSON.parse(line) as unknown; }
        catch {
          return blocked("rejected", locale.canonicalTag, "paradigm-jsonl-invalid",
            "Invalid JSON paradigm row.", manifest.packageId);
        }
        const rowRecord = isRecord(row) ? row : undefined;
        const removePrefix = optionalAffix(rowRecord?.removePrefix);
        const appendPrefix = optionalAffix(rowRecord?.appendPrefix);
        const sourceLemma = rowRecord?.sourceLemma;
        const replaceStem = rowRecord?.replaceStem;
        const hasStemOverride = sourceLemma !== undefined || replaceStem !== undefined;
        const validStemOverride = !hasStemOverride ||
          (sourceLemma !== undefined && replaceStem !== undefined &&
            validSuffix(sourceLemma) && sourceLemma.length > 0 &&
            validSuffix(replaceStem) && replaceStem.length > 0 &&
            removePrefix === "" && rowRecord !== undefined && rowRecord.removeSuffix === "");
        const radicalTemplate = rowRecord?.radicalTemplate;
        const radicalTemplateRootCount = radicalTemplate === undefined
          ? null
          : getRadicalTemplateRootCount(radicalTemplate);
        const hasRadicalTemplate = radicalTemplate !== undefined;
        const radicalTemplateChangesForm = hasRadicalTemplate && radicalTemplateRootCount !== null;
        const validRadicalTemplate = !hasRadicalTemplate ||
          (radicalTemplateRootCount !== null && !hasStemOverride &&
            removePrefix === "" && rowRecord?.removeSuffix === "");
        const affixesChangeForm = removePrefix !== null && appendPrefix !== null &&
          validSuffix(rowRecord?.removeSuffix) &&
          validSuffix(rowRecord?.appendSuffix) &&
          (normalizeUnicodeCanonical(removePrefix, "NFC") !==
            normalizeUnicodeCanonical(appendPrefix, "NFC") ||
           normalizeUnicodeCanonical(rowRecord?.removeSuffix as string, "NFC") !==
            normalizeUnicodeCanonical(rowRecord?.appendSuffix as string, "NFC"));
        const stemReplacementChangesForm = hasStemOverride &&
          typeof sourceLemma === "string" && typeof replaceStem === "string" &&
          normalizeUnicodeCanonical(sourceLemma, "NFC") !==
            normalizeUnicodeCanonical(replaceStem, "NFC");
        if (!isRecord(row) || !onlyKeys(row, [
          "schemaVersion", "ruleId", "variantTag", "upos", "sourceFeatureBundle",
          "targetFeatureBundle", "removePrefix", "appendPrefix", "removeSuffix", "appendSuffix",
          "sourceLemma", "replaceStem", "radicalTemplate"
        ]) || row.schemaVersion !== LANGUAGE_MORPHOLOGY_PARADIGM_SCHEMA_VERSION ||
            !validLabel(row.ruleId, 128) || !IDENTIFIER.test(row.ruleId) ||
            !validLabel(row.variantTag, 128) || !resource.variantTags.includes(row.variantTag) ||
            typeof row.upos !== "string" || !UPOS.has(row.upos) ||
            typeof row.sourceFeatureBundle !== "string" ||
            typeof row.targetFeatureBundle !== "string" ||
            !parseFeatureBundle(row.sourceFeatureBundle) || !parseFeatureBundle(row.targetFeatureBundle) ||
            row.sourceFeatureBundle === row.targetFeatureBundle ||
            removePrefix === null || appendPrefix === null ||
            !validSuffix(row.removeSuffix) || !validSuffix(row.appendSuffix) ||
            !validStemOverride || !validRadicalTemplate ||
            (!affixesChangeForm && !stemReplacementChangesForm && !radicalTemplateChangesForm)) {
          return blocked("rejected", locale.canonicalTag, "paradigm-row-invalid",
            "Invalid paradigm rule schema or transformation.", manifest.packageId);
        }
        if (row.variantTag !== locale.canonicalTag) continue;
        if (ids.has(row.ruleId)) {
          return blocked("rejected", locale.canonicalTag, "paradigm-rule-id-duplicate",
            "Duplicate paradigm rule ID.", manifest.packageId);
        }
        ids.add(row.ruleId);
        rules.push(Object.freeze({
          schemaVersion: LANGUAGE_MORPHOLOGY_PARADIGM_SCHEMA_VERSION,
          ruleId: row.ruleId,
          languageTag: manifest.baseLanguage,
          variantTag: row.variantTag,
          upos: row.upos,
          sourceFeatureBundle: row.sourceFeatureBundle,
          targetFeatureBundle: row.targetFeatureBundle,
          removePrefix: normalizeUnicodeCanonical(removePrefix, "NFC"),
          appendPrefix: normalizeUnicodeCanonical(appendPrefix, "NFC"),
          removeSuffix: normalizeUnicodeCanonical(row.removeSuffix, "NFC"),
          appendSuffix: normalizeUnicodeCanonical(row.appendSuffix, "NFC"),
          ...(sourceLemma === undefined ? {} : { sourceLemma: normalizeUnicodeCanonical(sourceLemma as string, "NFC") }),
          ...(replaceStem === undefined ? {} : { replaceStem: normalizeUnicodeCanonical(replaceStem as string, "NFC") }),
          ...(radicalTemplate === undefined ? {} : { radicalTemplate: normalizeUnicodeCanonical(radicalTemplate as string, "NFC") }),
          resourceId: resource.resourceId,
          resourceSha256: resource.sha256,
          sourceReference: resource.sourceReference,
          rightsGrantReference: resource.rightsGrantReference,
          reviewEvidenceReference: resource.review.evidenceReference,
          reviewerReferences: Object.freeze([...resource.review.reviewerReferences]),
          reviewedAt: resource.review.reviewedAt!
        }));
      }
    }
    if (rules.length === 0) {
      return blocked("unavailable", locale.canonicalTag, "paradigm-variant-has-no-rules",
        "No paradigm rules exist for the exact locale.", manifest.packageId);
    }
    const frozen = Object.freeze(rules);
    VERIFIED_PARADIGM_RULE_COLLECTIONS.add(frozen);
    return Object.freeze({
      status: "loaded",
      packageId: manifest.packageId,
      languageTag: locale.canonicalTag,
      ruleCount: frozen.length,
      resourceIntegrity: Object.freeze(integrity.resources.filter(item =>
        resources.some(resource => resource.resourceId === item.resourceId)
      ).map(item => Object.freeze({
        resourceId: item.resourceId,
        sha256: item.actualSha256,
        byteLength: item.actualByteLength
      }))),
      rules: frozen
    });
  } catch {
    const tag = isRecord(input) && typeof input.languageTag === "string" ? input.languageTag : "und";
    return blocked("rejected", tag, "paradigm-package-processing-failed",
      "The paradigm package could not be validated safely.");
  }
}
