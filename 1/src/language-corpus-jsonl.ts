/**
 * LNG-011B.3 — validación de corpora propios JSONL a nivel de documento.
 *
 * La validación estructural comprueba contenido y cobertura declarados.
 * No determina autenticidad literaria, derechos legales ni calidad de anotación;
 * esas evidencias requieren revisión humana y referencias verificables.
 */
import { resolveLanguageTag } from "./language-catalog.js";
import { Sha256 } from "./sha256.js";
import type { CataloguedLanguageCode } from "./language-catalog.js";
import type { TextDirectionFlow, UnicodeScriptCode } from "./unicode-script-profile.js";

export const LANGUAGE_CORPUS_JSONL_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_LANGUAGE_CORPUS_JSONL_DOCUMENTS = 20_000;
export const MAX_LANGUAGE_CORPUS_JSONL_TEXT_UNITS = 64 * 1024 * 1024;
export const MAX_LANGUAGE_CORPUS_JSONL_DOCUMENT_TEXT_UNITS = 2 * 1024 * 1024;
export const MAX_LANGUAGE_CORPUS_JSONL_LINE_UNITS = MAX_LANGUAGE_CORPUS_JSONL_DOCUMENT_TEXT_UNITS + 16_384;

export type LanguageCorpusJsonlPartition = "development" | "validation" | "test";
export type LanguageCorpusJsonlFamily = "literary-corpus" | "dialogue-corpus" | "gold-evaluation";

export interface LanguageCorpusJsonlInput {
  readonly text: string;
  readonly baseLanguage: CataloguedLanguageCode;
  readonly targetVariantTags: readonly string[];
  readonly family: LanguageCorpusJsonlFamily;
}

export interface LanguageCorpusJsonlVariantStats {
  readonly variantTag: string;
  readonly documentCount: number;
  readonly independentSourceCount: number;
  readonly distinctSourceOwnerCount: number;
  readonly genreCount: number;
  readonly developmentDocumentCount: number;
  readonly validationDocumentCount: number;
  readonly testDocumentCount: number;
  readonly observedScripts: readonly UnicodeScriptCode[];
  readonly direction: TextDirectionFlow;
}

export interface LanguageCorpusJsonlDocumentEvidence {
  readonly recordId: string;
  readonly sourceDocumentId: string;
  readonly sourceOwnerId: string;
  readonly sourceReference: string;
  readonly language: CataloguedLanguageCode;
  readonly variantTag: string;
  readonly scripts: readonly UnicodeScriptCode[];
  readonly genre: string;
  readonly partition: LanguageCorpusJsonlPartition;
  readonly sourceOrigin: "original";
  readonly recordKind: "single-language";
  readonly goldBaseLanguages: readonly CataloguedLanguageCode[];
  readonly rightsBasis: "author-owned" | "direct-permission";
  readonly dataClassification: "owned-nonpersonal" | "deidentified";
  readonly piiDisposition: "none-identified" | "redacted";
  readonly sourceAvailable: true;
  readonly sourceSha256: string;
  readonly sourceByteLength: number;
  readonly canonicalTextSha256: string;
  readonly canonicalTextUtf8ByteLength: number;
  readonly canonicalTextLengthUtf16: number;
  readonly rightsStatus: "approved";
  readonly rightsReviewReference: string;
  readonly privacyStatus: "approved";
  readonly privacyReviewReference: string;
  readonly goldReviewStatus: "approved" | "pending";
  readonly goldReviewReference?: string;
  readonly goldReviewerReferences: readonly string[];
  readonly goldAdjudicated: boolean;
  readonly sourceDigestStatus: "verified";
  readonly canonicalDigestStatus: "verified";
  readonly extractionStatus: "complete";
  readonly snapshotReference: string;
}

export interface LanguageCorpusJsonlSuccess {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_JSONL_SCHEMA_VERSION;
  readonly status: "valid";
  readonly baseLanguage: CataloguedLanguageCode;
  readonly documentCount: number;
  readonly independentSourceCount: number;
  readonly genreCount: number;
  readonly testDocumentCount: number;
  readonly variantTags: readonly string[];
  readonly targetVariantTags: readonly string[];
  readonly observedScripts: readonly UnicodeScriptCode[];
  readonly direction: TextDirectionFlow;
  readonly perVariant: readonly LanguageCorpusJsonlVariantStats[];
  readonly documents: readonly LanguageCorpusJsonlDocumentEvidence[];
}

export interface LanguageCorpusJsonlFailure {
  readonly schemaVersion: typeof LANGUAGE_CORPUS_JSONL_SCHEMA_VERSION;
  readonly status: "rejected";
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly lineNumber?: number;
    readonly documentId?: string;
    readonly variantTag?: string;
  };
}

export type LanguageCorpusJsonlResult = LanguageCorpusJsonlSuccess | LanguageCorpusJsonlFailure;

type JsonRecord = Record<string, unknown>;
type MutableVariantStats = {
  documentCount: number;
  sources: Set<string>;
  sourceOwners: Set<string>;
  genres: Set<string>;
  partitions: Map<LanguageCorpusJsonlPartition, number>;
  sourcePartitions: Map<string, LanguageCorpusJsonlPartition>;
  scripts: Set<UnicodeScriptCode>;
  directions: Set<"ltr" | "rtl" | "mixed" | "neutral">;
};

const SCRIPT_PATTERNS: ReadonlyMap<UnicodeScriptCode, RegExp> = new Map<UnicodeScriptCode, RegExp>([
  ["Latn", /\p{Script=Latin}/u],
  ["Cyrl", /\p{Script=Cyrillic}/u],
  ["Grek", /\p{Script=Greek}/u],
  ["Arab", /\p{Script=Arabic}/u],
  ["Hebr", /\p{Script=Hebrew}/u],
  ["Hani", /\p{Script=Han}/u],
  ["Hira", /\p{Script=Hiragana}/u],
  ["Kana", /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
  ["Hang", /\p{Script=Hangul}/u],
  ["Deva", /\p{Script=Devanagari}/u],
  ["Beng", /\p{Script=Bengali}/u],
  ["Thai", /\p{Script=Thai}/u],
  ["Taml", /\p{Script=Tamil}/u]
]);
function hasDeclaredScript(text: string, script: UnicodeScriptCode): boolean {
  return SCRIPT_PATTERNS.get(script)?.test(text) ?? false;
}
const PARTITIONS = new Set<LanguageCorpusJsonlPartition>(["development", "validation", "test"]);
const DOCUMENT_KEYS = new Set([
  "schemaVersion", "documentId", "variantTag", "script", "direction",
  "genre", "sourceId", "sourceOwnerId", "rightsGrantReference", "partition", "text",
  "sourceOrigin", "recordKind", "goldBaseLanguages", "rightsBasis",
  "dataClassification", "piiDisposition", "sourceAvailable",
  "rightsStatus", "rightsReviewReference", "privacyStatus", "privacyReviewReference",
  "goldReviewStatus", "goldReviewReference", "goldReviewerReferences", "goldAdjudicated",
  "turnCount", "annotation", "annotationEvidenceReference", "adjudicationReference"
]);
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;

function reject(
  code: string,
  message: string,
  details: { lineNumber?: number; documentId?: string; variantTag?: string } = {}
): LanguageCorpusJsonlFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_JSONL_SCHEMA_VERSION,
    status: "rejected",
    error: Object.freeze({ code, message, ...details })
  });
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function label(value: unknown, max = 192): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= max &&
    value.trim() === value && !CONTROL.test(value);
}

function isWellFormedUnicode(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const unit = value.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function directionFrom(directions: ReadonlySet<"ltr" | "rtl" | "mixed" | "neutral">): TextDirectionFlow {
  if (directions.size === 0) return "unclassified";
  if (directions.has("mixed") || (directions.has("ltr") && directions.has("rtl"))) return "mixed";
  if (directions.size === 1) return directions.values().next().value ?? "unclassified";
  return "partially-determined";
}

function parseDocument(
  line: string,
  lineNumber: number,
  expected: LanguageCorpusJsonlInput
): {
  documentId: string;
  variantTag: string;
  script: UnicodeScriptCode;
  direction: "ltr" | "rtl" | "mixed" | "neutral";
  genre: string;
  sourceId: string;
  sourceOwnerId: string;
  partition: LanguageCorpusJsonlPartition;
  textDigest: string;
  evidence: LanguageCorpusJsonlDocumentEvidence;
} | LanguageCorpusJsonlFailure {
  let raw: unknown;
  try {
    raw = JSON.parse(line) as unknown;
  } catch {
    return reject("invalid-jsonl-record", "La línea no contiene un objeto JSON válido.", { lineNumber });
  }
  if (!isRecord(raw)) {
    return reject("invalid-document-record", "Cada línea debe contener un objeto JSON.", { lineNumber });
  }
  if (Object.keys(raw).some((key) => !DOCUMENT_KEYS.has(key))) {
    return reject("unexpected-document-field", "El documento contiene campos no admitidos.", { lineNumber });
  }
  if (raw.schemaVersion !== LANGUAGE_CORPUS_JSONL_SCHEMA_VERSION) {
    return reject("unsupported-document-schema", "Versión JSONL del documento no soportada.", { lineNumber });
  }
  if (!label(raw.documentId, 128)) {
    return reject("invalid-document-id", "documentId debe ser una cadena identificable y no vacía.", { lineNumber });
  }
  if (!label(raw.variantTag, 128)) {
    return reject("invalid-document-variant", "variantTag debe ser una etiqueta BCP 47 no vacía.", {
      lineNumber, documentId: raw.documentId
    });
  }
  const language = resolveLanguageTag(raw.variantTag);
  if (language.status !== "catalogued" ||
      language.baseLanguage !== expected.baseLanguage ||
      language.canonicalTag !== raw.variantTag ||
      !expected.targetVariantTags.includes(raw.variantTag)) {
    return reject("unsupported-document-variant", "La variante debe ser canónica, objetivo del paquete y pertenecer al idioma base.", {
      lineNumber, documentId: raw.documentId,
      variantTag: raw.variantTag
    });
  }
  if (typeof raw.script !== "string" || !SCRIPT_PATTERNS.has(raw.script as UnicodeScriptCode)) {
    return reject("invalid-document-script", "script debe ser uno de los scripts admitidos por el perfil Unicode.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (!language.profile.scripts.includes(raw.script as UnicodeScriptCode)) {
    return reject("script-not-supported-by-language", "La escritura declarada no pertenece al perfil del idioma/variante objetivo.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (typeof raw.text !== "string" || raw.text.trim().length === 0 ||
      raw.text.length > MAX_LANGUAGE_CORPUS_JSONL_DOCUMENT_TEXT_UNITS ||
      !isWellFormedUnicode(raw.text)) {
    return reject("invalid-document-text", "text debe ser texto auténtico no vacío, Unicode bien formado y estar dentro del límite por documento.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (!hasDeclaredScript(raw.text, raw.script as UnicodeScriptCode)) {
    return reject("document-text-script-mismatch", "El texto no contiene caracteres de la escritura declarada.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  const rtlScript = raw.script === "Arab" || raw.script === "Hebr";
  if ((raw.direction === "rtl" && !rtlScript) || (raw.direction === "ltr" && rtlScript)) {
    return reject("document-script-direction-mismatch", "La dirección declarada no coincide con la dirección base de la escritura.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.direction !== "ltr" && raw.direction !== "rtl" &&
      raw.direction !== "mixed" && raw.direction !== "neutral") {
    return reject("invalid-document-direction", "direction debe ser ltr, rtl, mixed o neutral.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (!label(raw.genre, 128)) {
    return reject("invalid-document-genre", "genre debe identificar el género o registro real del documento.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (!label(raw.sourceId, 128)) {
    return reject("invalid-document-source", "sourceId debe identificar de forma no personal al proveedor o referencia de la fuente.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (!label(raw.sourceOwnerId, 128)) {
    return reject("missing-source-owner", "sourceOwnerId debe identificar por referencia no personal al titular del texto.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.sourceOrigin !== "original") {
    return reject("source-not-original", "Solo se admite texto originalmente escrito en la variante declarada; no traducción, adaptación ni origen desconocido.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.recordKind !== "single-language" ||
      !Array.isArray(raw.goldBaseLanguages) ||
      raw.goldBaseLanguages.length !== 1 ||
      raw.goldBaseLanguages[0] !== expected.baseLanguage) {
    return reject("record-not-single-language", "Cada documento debe ser monolingüe y declarar exactamente el idioma base del paquete.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.rightsBasis !== "author-owned" && raw.rightsBasis !== "direct-permission") {
    return reject("rights-basis-not-owned", "Los paquetes funcionales propios requieren autoría propia o permiso directo al proyecto.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.dataClassification !== "owned-nonpersonal" && raw.dataClassification !== "deidentified") {
    return reject("invalid-data-classification", "La clasificación debe ser owned-nonpersonal o deidentified; no se admiten datos sintéticos.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.piiDisposition !== "none-identified" && raw.piiDisposition !== "redacted") {
    return reject("invalid-pii-disposition", "piiDisposition debe ser none-identified o redacted.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.dataClassification === "deidentified" && raw.piiDisposition !== "redacted") {
    return reject("deidentified-data-not-redacted", "Los datos deidentified requieren redaction declarada.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (raw.sourceAvailable !== true ||
      raw.rightsStatus !== "approved" || !label(raw.rightsReviewReference, 256) ||
      raw.privacyStatus !== "approved" || !label(raw.privacyReviewReference, 256)) {
    return reject("rights-privacy-or-source-not-approved", "El original debe estar disponible y tener aprobaciones de derechos y privacidad con referencias trazables.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (!label(raw.rightsGrantReference, 256)) {
    return reject("missing-document-rights-reference", "Cada documento debe apuntar a la cesión o registro de derechos correspondiente.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (typeof raw.partition !== "string" || !PARTITIONS.has(raw.partition as LanguageCorpusJsonlPartition)) {
    return reject("invalid-document-partition", "partition debe ser development, validation o test.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }
  if (expected.family === "dialogue-corpus") {
    if (!Number.isSafeInteger(raw.turnCount) || (raw.turnCount as number) < 2) {
      return reject("dialogue-turn-evidence-missing", "Cada diálogo debe declarar al menos dos turnos verificables.", {
        lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
      });
    }
  } else if (raw.turnCount !== undefined) {
    return reject("unexpected-dialogue-turn-count", "turnCount solo se admite en dialogue-corpus.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }

  if (expected.family === "gold-evaluation") {
    if (!isRecord(raw.annotation) || Object.keys(raw.annotation).length === 0 ||
        !label(raw.annotationEvidenceReference, 256) ||
        !label(raw.adjudicationReference, 256) ||
        raw.goldReviewStatus !== "approved" ||
        !label(raw.goldReviewReference, 256) ||
        !Array.isArray(raw.goldReviewerReferences) ||
        !raw.goldReviewerReferences.every((reviewer) => label(reviewer, 128)) ||
        new Set(raw.goldReviewerReferences).size !== raw.goldReviewerReferences.length ||
        raw.goldReviewerReferences.length < 2 ||
        raw.goldAdjudicated !== true) {
      return reject("gold-document-adjudication-missing", "Cada documento gold requiere anotación no vacía, evidencia y adjudicación.", {
        lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
      });
    }
  } else if (raw.annotation !== undefined ||
      raw.annotationEvidenceReference !== undefined || raw.adjudicationReference !== undefined ||
      raw.goldReviewStatus !== "pending" ||
      raw.goldReviewReference !== undefined ||
      (Array.isArray(raw.goldReviewerReferences) && raw.goldReviewerReferences.length > 0) ||
      raw.goldAdjudicated !== false) {
    return reject("unexpected-gold-annotation", "Los campos de anotación adjudicada solo se admiten en gold-evaluation.", {
      lineNumber, documentId: raw.documentId, variantTag: raw.variantTag
    });
  }

  const textBytes = new TextEncoder().encode(raw.text);
  const textDigest = new Sha256().update(textBytes).digestHex();
  const isGold = expected.family === "gold-evaluation";
  const goldReviewerReferences = isGold
    ? Object.freeze([...(raw.goldReviewerReferences as string[])])
    : Object.freeze([] as string[]);
  const evidence: LanguageCorpusJsonlDocumentEvidence = Object.freeze({
    recordId: raw.documentId,
    sourceDocumentId: raw.documentId,
    sourceOwnerId: raw.sourceOwnerId,
    sourceReference: raw.sourceId,
    language: expected.baseLanguage,
    variantTag: raw.variantTag,
    scripts: Object.freeze([raw.script as UnicodeScriptCode]),
    genre: raw.genre,
    partition: raw.partition as LanguageCorpusJsonlPartition,
    sourceOrigin: "original",
    recordKind: "single-language",
    goldBaseLanguages: Object.freeze([expected.baseLanguage]),
    rightsBasis: raw.rightsBasis,
    dataClassification: raw.dataClassification,
    piiDisposition: raw.piiDisposition,
    sourceAvailable: true,
    sourceSha256: textDigest,
    sourceByteLength: textBytes.byteLength,
    canonicalTextSha256: textDigest,
    canonicalTextUtf8ByteLength: textBytes.byteLength,
    canonicalTextLengthUtf16: raw.text.length,
    rightsStatus: "approved",
    rightsReviewReference: raw.rightsReviewReference,
    privacyStatus: "approved",
    privacyReviewReference: raw.privacyReviewReference,
    goldReviewStatus: isGold ? "approved" : "pending",
    ...(isGold && typeof raw.goldReviewReference === "string"
      ? { goldReviewReference: raw.goldReviewReference } : {}),
    goldReviewerReferences,
    goldAdjudicated: isGold && raw.goldAdjudicated === true,
    sourceDigestStatus: "verified",
    canonicalDigestStatus: "verified",
    extractionStatus: "complete",
    snapshotReference: "jsonl-text:" + raw.documentId + ":" + textDigest
  });
  return {
    documentId: raw.documentId,
    variantTag: raw.variantTag,
    script: raw.script as UnicodeScriptCode,
    direction: raw.direction,
    genre: raw.genre,
    sourceId: raw.sourceId,
    sourceOwnerId: raw.sourceOwnerId,
    partition: raw.partition as LanguageCorpusJsonlPartition,
    textDigest,
    evidence
  };
}

/**
 * Valida un corpus JSONL propio a partir de sus registros originales.
 * Exige cobertura development/validation/test por cada variante objetivo y evita
 * que una fuente se reparta entre particiones.
 */
export function validateLanguageCorpusJsonl(input: LanguageCorpusJsonlInput): LanguageCorpusJsonlResult {
  if (!isRecord(input) || typeof input.text !== "string" ||
      !label(input.baseLanguage, 8) ||
      !Array.isArray(input.targetVariantTags) ||
      input.targetVariantTags.length === 0 ||
      !input.targetVariantTags.every((tag) => label(tag, 128)) ||
      new Set(input.targetVariantTags).size !== input.targetVariantTags.length ||
      (input.family !== "literary-corpus" && input.family !== "dialogue-corpus" &&
        input.family !== "gold-evaluation")) {
    return reject("invalid-corpus-input", "La entrada debe declarar texto, idioma base, variantes objetivo únicas y familia de corpus válida.");
  }
  if (input.text.length === 0 || input.text.length > MAX_LANGUAGE_CORPUS_JSONL_TEXT_UNITS ||
      !isWellFormedUnicode(input.text)) {
    return reject("corpus-text-out-of-bounds", "El JSONL está vacío, excede el límite o contiene Unicode mal formado.");
  }
  if (input.targetVariantTags.length > 64) {
    return reject("too-many-target-variants", "El paquete supera el máximo de 64 variantes objetivo.");
  }
  const targetSet = new Set(input.targetVariantTags);
  for (const tag of input.targetVariantTags) {
    const resolved = resolveLanguageTag(tag);
    if (resolved.status !== "catalogued" || resolved.baseLanguage !== input.baseLanguage ||
        resolved.canonicalTag !== tag) {
      return reject("invalid-target-variant", "Cada variante objetivo debe ser canónica y pertenecer al idioma base.", { variantTag: tag });
    }
  }

  const lines = input.text.split("\n");
  if (lines.length > MAX_LANGUAGE_CORPUS_JSONL_DOCUMENTS + 1) {
    return reject("too-many-corpus-documents", "El JSONL supera el máximo de documentos.");
  }
  const stats = new Map<string, MutableVariantStats>();
  for (const tag of input.targetVariantTags) {
    stats.set(tag, {
      documentCount: 0,
      sources: new Set(),
      sourceOwners: new Set(),
      genres: new Set(),
      partitions: new Map([["development", 0], ["validation", 0], ["test", 0]]),
      sourcePartitions: new Map(),
      scripts: new Set(),
      directions: new Set()
    });
  }
  const documentIds = new Set<string>();
  const textDigests = new Set<string>();
  const sourcePartitionAssignments = new Map<string, LanguageCorpusJsonlPartition>();
  const sourceOwnerAssignments = new Map<string, string>();
  const documents: LanguageCorpusJsonlDocumentEvidence[] = [];
  let documentCount = 0;
  let testDocumentCount = 0;
  let independentSources = new Set<string>();
  let genres = new Set<string>();
  let allScripts = new Set<UnicodeScriptCode>();
  let allDirections = new Set<"ltr" | "rtl" | "mixed" | "neutral">();

  for (let index = 0; index < lines.length; index++) {
    let line = lines[index] ?? "";
    const lineNumber = index + 1;
    if (index === lines.length - 1 && line === "") continue;
    if (line.endsWith("\r")) line = line.slice(0, -1);
    if (line.length === 0 || line.trim().length === 0) {
      return reject("blank-corpus-line", "No se permiten líneas vacías entre documentos JSONL.", { lineNumber });
    }
    if (line.length > MAX_LANGUAGE_CORPUS_JSONL_LINE_UNITS) {
      return reject("corpus-line-too-long", "Una línea JSONL supera el límite por documento.", { lineNumber });
    }
    const document = parseDocument(line, lineNumber, input);
    if ("status" in document) return document;
    if (documentIds.has(document.documentId)) {
      return reject("duplicate-document-id", "documentId aparece más de una vez.", {
        lineNumber, documentId: document.documentId, variantTag: document.variantTag
      });
    }
    const variantTextDigest = document.variantTag + ":" + document.textDigest;
    if (textDigests.has(variantTextDigest)) {
      return reject("duplicate-document-text", "Dos documentos contienen texto idéntico; revisar duplicados antes de particionar.", {
        lineNumber, documentId: document.documentId, variantTag: document.variantTag
      });
    }
    documentIds.add(document.documentId);
    textDigests.add(variantTextDigest);
    documents.push(document.evidence);
    documentCount++;
    if (document.partition === "test") testDocumentCount++;
    const target = stats.get(document.variantTag);
    if (!target) {
      return reject("untracked-document-variant", "El documento no corresponde a una variante objetivo.", {
        lineNumber, documentId: document.documentId, variantTag: document.variantTag
      });
    }
    const priorPartition = sourcePartitionAssignments.get(document.sourceId);
    if (priorPartition !== undefined && priorPartition !== document.partition) {
      return reject("source-split-leakage", "Una misma fuente independiente aparece en más de una partición, incluso entre variantes.", {
        lineNumber, documentId: document.documentId, variantTag: document.variantTag
      });
    }
    sourcePartitionAssignments.set(document.sourceId, document.partition);
    const priorOwner = sourceOwnerAssignments.get(document.sourceId);
    if (priorOwner !== undefined && priorOwner !== document.sourceOwnerId) {
      return reject("source-owner-inconsistent", "Una misma fuente no puede cambiar de titular de derechos entre documentos o variantes.", {
        lineNumber, documentId: document.documentId, variantTag: document.variantTag
      });
    }
    sourceOwnerAssignments.set(document.sourceId, document.sourceOwnerId);
    target.sourcePartitions.set(document.sourceId, document.partition);
    target.documentCount++;
    target.sources.add(document.sourceId);
    target.sourceOwners.add(document.sourceOwnerId);
    target.genres.add(document.genre);
    target.partitions.set(document.partition, (target.partitions.get(document.partition) ?? 0) + 1);
    target.scripts.add(document.script);
    target.directions.add(document.direction);
    independentSources.add(document.sourceId);
    genres.add(document.genre);
    allScripts.add(document.script);
    allDirections.add(document.direction);
  }

  if (documentCount === 0) return reject("empty-corpus", "El corpus no contiene documentos.");
  const perVariant: LanguageCorpusJsonlVariantStats[] = [];
  for (const tag of input.targetVariantTags) {
    const item = stats.get(tag);
    if (!item) return reject("missing-variant-stats", "No existe estadística para una variante objetivo.", { variantTag: tag });
    const counts = {
      development: item.partitions.get("development") ?? 0,
      validation: item.partitions.get("validation") ?? 0,
      test: item.partitions.get("test") ?? 0
    };
    if (item.documentCount < 3 || item.sources.size < 3 || item.sourceOwners.size < 2 || item.genres.size < 2 ||
        counts.development === 0 || counts.validation === 0 || counts.test === 0) {
      return reject(
        "variant-corpus-below-minimum",
        "Cada variante requiere al menos 3 documentos, 3 fuentes independientes, 2 géneros y documentos separados en development/validation/test.",
        { variantTag: tag }
      );
    }
    if (item.sourcePartitions.size < 3) {
      return reject("variant-source-count-below-minimum", "La variante no tiene al menos una fuente independiente por partición.", { variantTag: tag });
    }
    perVariant.push(Object.freeze({
      variantTag: tag,
      documentCount: item.documentCount,
      independentSourceCount: item.sources.size,
      distinctSourceOwnerCount: item.sourceOwners.size,
      genreCount: item.genres.size,
      developmentDocumentCount: counts.development,
      validationDocumentCount: counts.validation,
      testDocumentCount: counts.test,
      observedScripts: Object.freeze([...item.scripts].sort()),
      direction: directionFrom(item.directions)
    }));
  }

  return Object.freeze({
    schemaVersion: LANGUAGE_CORPUS_JSONL_SCHEMA_VERSION,
    status: "valid",
    baseLanguage: input.baseLanguage,
    documentCount,
    independentSourceCount: independentSources.size,
    genreCount: genres.size,
    testDocumentCount,
    variantTags: Object.freeze([...targetSet]),
    targetVariantTags: Object.freeze([...input.targetVariantTags]),
    observedScripts: Object.freeze([...allScripts].sort()),
    direction: directionFrom(allDirections),
    perVariant: Object.freeze(perVariant),
    documents: Object.freeze(documents)
  });
}
