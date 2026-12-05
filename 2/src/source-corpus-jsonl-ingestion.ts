import {
  observeNarrativeSourceSurface,
  type NarrativeLanguageCode,
  type NarrativeSourceSnapshot
} from "./source-surface-observations.js";
import type { SourceAcquisitionFamily } from "./source-acquisition-gold-evaluation.js";
import {
  signSourceAcquisitionPayload,
  verifySourceAcquisitionPayloadAttestations,
  type SourceAcquisitionAttestation,
  type SourceAcquisitionExpectedSigner,
  type SourceAcquisitionTrustStore
} from "./source-acquisition-batch.js";
import { sha256Bytes, sha256Utf8, utf8ByteLength } from "./sha256-utf8.js";
import { DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS, MAX_SOURCE_PUNCTUATION_MARKS }
  from "./source-punctuation-observations.js";

export type SourceCorpusFamily = "literary-corpus" | "dialogue-corpus" | "gold-evaluation";
export type SourceCorpusReviewStatus = "pending" | "approved" | "rejected";
export type SourceCorpusIcuStatus = "not-applicable" | "complete" | "partial" | "unavailable";

export interface SourceCorpusResourceManifest {
  readonly resourceId: string;
  readonly family: SourceCorpusFamily;
  readonly relativePath: string;
  readonly format: "jsonl";
  readonly byteLength: number;
  readonly sha256: string;
  readonly languageTag: string;
  readonly variantTags: readonly string[];
  readonly observedScripts: readonly string[];
  readonly direction: "ltr" | "rtl" | "mixed" | "neutral" | "partially-determined" | "unclassified";
  readonly origin: "project-authored";
  readonly rightsHolderReference: "project";
  readonly rightsGrantReference: string;
  readonly creatorReference: string;
  readonly sourceReference: string;
  readonly createdAt: string;
  readonly privacyStatus: "non-personal" | "deidentified";
  readonly review: {
    readonly status: SourceCorpusReviewStatus;
    readonly reviewerReferences: readonly string[];
    readonly evidenceReference: string;
    readonly reviewedAt?: string;
    readonly adjudicationReference?: string;
  };
}

export interface SourceCorpusJsonlIngestionOptions {
  readonly projectId: string;
  readonly baseLanguage: NarrativeLanguageCode;
  readonly targetVariantTags: readonly string[];
  readonly resource: SourceCorpusResourceManifest;
  readonly rawBytes: Uint8Array;
  readonly jsonlText: string;
  readonly maxDocuments?: number;
  readonly maxTotalTextUnits?: number;
  readonly maxCodePointsPerDocument?: number;
  readonly maxNumericCandidatesPerDocument?: number;
  readonly maxPunctuationMarksPerDocument?: number;
}

export interface SourceCorpusDocumentReceipt {
  readonly documentId: string;
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly script: string;
  readonly sourceDirection: "ltr" | "rtl" | "mixed" | "neutral";
  readonly observerDirection: "ltr" | "rtl";
  readonly genre: string;
  readonly sourceId: string;
  readonly sourceOwnerId: string;
  readonly partition: "development" | "validation" | "test";
  readonly textSha256: string;
  readonly textUtf8ByteLength: number;
  readonly textUtf16Length: number;
  readonly icuWordSegmentationStatus: SourceCorpusIcuStatus;
  readonly icuWordSegmenterLocale: string | null;
  readonly icuWordSegmentCount: number;
  readonly icuWordCandidateCount: number;
  readonly extractionStatus: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly familyCounts: Readonly<Record<SourceAcquisitionFamily, number>>;
  readonly partialFamilies: readonly SourceAcquisitionFamily[];
  readonly warningCount: number;
  readonly omissionCount: number;
}

export interface SourceCorpusVariantResult {
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly status: "observed" | "partial";
  readonly documentCount: number;
  readonly distinctSourceCount: number;
  readonly distinctSourceOwnerCount: number;
  readonly genreCount: number;
  readonly partitions: readonly string[];
  readonly resourceReviewStatus: SourceCorpusReviewStatus;
  readonly meetsStructuralMinimum: boolean;
  readonly missingRequirements: readonly string[];
  readonly familyCounts: Readonly<Record<SourceAcquisitionFamily, number>>;
  readonly icuWordSegmentationStatusCounts: Readonly<Record<SourceCorpusIcuStatus, number>>;
  readonly icuWordSegmentCount: number;
  readonly icuWordCandidateCount: number;
  readonly completeDocumentCount: number;
  readonly partialDocumentCount: number;
}

export interface SourceCorpusJsonlIngestionResult {
  readonly ingestion: "narrative-intelligence/source-corpus-jsonl";
  readonly version: "0.4.0";
  readonly projectId: string;
  readonly baseLanguage: NarrativeLanguageCode;
  readonly resourceId: string;
  readonly family: SourceCorpusFamily;
  readonly resourceSha256: string;
  readonly resourceByteLength: number;
  readonly resourceReviewStatus: SourceCorpusReviewStatus;
  readonly reviewAssurance: "caller-attested-not-authenticated";
  readonly status: "observed" | "partial";
  readonly documentCount: number;
  readonly totalTextUnits: number;
  readonly totalTextUtf8ByteLength: number;
  readonly variantResults: readonly SourceCorpusVariantResult[];
  readonly documents: readonly SourceCorpusDocumentReceipt[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly gateEffect: "none";
}

interface JsonRecord { readonly [key: string]: unknown; }
interface ParsedCorpusDocument {
  readonly raw: JsonRecord;
  readonly documentId: string;
  readonly variantTag: string;
  readonly script: string;
  readonly sourceDirection: "ltr" | "rtl" | "mixed" | "neutral";
  readonly genre: string;
  readonly sourceId: string;
  readonly sourceOwnerId: string;
  readonly partition: "development" | "validation" | "test";
  readonly text: string;
}

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);
const SCRIPTS = new Set(["Latn","Cyrl","Grek","Arab","Hebr","Hani","Hira","Kana","Hang","Deva","Beng","Thai","Taml"]);
const PARTITIONS = new Set(["development","validation","test"]);
const CORPUS_DOCUMENT_KEYS = new Set([
  "schemaVersion","documentId","variantTag","script","direction","genre","sourceId","sourceOwnerId",
  "rightsGrantReference","partition","text","sourceOrigin","recordKind","goldBaseLanguages","rightsBasis",
  "dataClassification","piiDisposition","sourceAvailable","rightsStatus","rightsReviewReference",
  "privacyStatus","privacyReviewReference","goldReviewStatus","goldReviewReference",
  "goldReviewerReferences","goldAdjudicated","turnCount","annotation","annotationEvidenceReference",
  "adjudicationReference"
]);
const DEFAULT_MAX_DOCUMENTS = 20_000;
const MAX_DOCUMENTS = 20_000;
const DEFAULT_MAX_TOTAL_TEXT_UNITS = 64 * 1024 * 1024;
const MAX_TOTAL_TEXT_UNITS = 64 * 1024 * 1024;
const MAX_DOCUMENT_TEXT_UNITS = 2 * 1024 * 1024;
const MIN_DOCUMENTS = 3;
const MIN_SOURCES = 3;
const MIN_OWNERS = 2;
const MIN_GENRES = 2;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}
function requiredString(value: unknown, label: string, max = 512): string {
  if (typeof value !== "string" || value.length === 0 || value.length > max ||
      value.trim() !== value || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  return value;
}
function requiredInteger(value: unknown, label: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < min || value > max) {
    throw new RangeError(label + " debe ser un entero válido.");
  }
  return value;
}
function requiredHash(value: unknown, label: string): string {
  const hash = requiredString(value, label, 64).toLowerCase();
  if (!/^[a-f0-9]{64}$/u.test(hash)) throw new TypeError(label + " debe ser SHA-256 hexadecimal.");
  return hash;
}
/**
 * JSON.parse accepts duplicate object keys and silently keeps the last value.
 * Reject them before schema validation so signatures, audits and ingestion cannot
 * disagree about which metadata value a JSONL record actually declares.
 */
function assertNoDuplicateJsonKeys(line: string, lineNumber: number): void {
  const MAX_JSON_NESTING_DEPTH = 128;
  let offset = 0;
  const whitespace = (): void => {
    while (offset < line.length && /[\t\n\r ]/u.test(line[offset]!)) offset++;
  };
  const stringToken = (): string => {
    const start = offset++;
    while (offset < line.length) {
      const character = line[offset++]!;
      if (character === "\\") {
        offset++;
      } else if (character === '"') {
        return JSON.parse(line.slice(start, offset)) as string;
      }
    }
    throw new Error("Cadena JSON incompleta en línea " + lineNumber + ".");
  };
  const value = (depth = 0): void => {
    if (depth > MAX_JSON_NESTING_DEPTH) {
      throw new RangeError("Anidamiento JSON superior a " + MAX_JSON_NESTING_DEPTH + " niveles en línea " + lineNumber + ".");
    }
    whitespace();
    const character = line[offset];
    if (character === "{") {
      offset++;
      whitespace();
      const keys = new Set<string>();
      if (line[offset] === "}") { offset++; return; }
      while (offset < line.length) {
        whitespace();
        if (line[offset] !== '"') throw new Error("Clave JSON inválida en línea " + lineNumber + ".");
        const key = stringToken();
        if (keys.has(key)) throw new Error("Clave JSON duplicada en línea " + lineNumber + ": " + key + ".");
        keys.add(key);
        whitespace();
        offset++; // colon; JSON.parse already validated the token
        value(depth + 1);
        whitespace();
        if (line[offset] === "}") { offset++; return; }
        offset++; // comma
      }
      throw new Error("Objeto JSON incompleto en línea " + lineNumber + ".");
    }
    if (character === "[") {
      offset++;
      whitespace();
      if (line[offset] === "]") { offset++; return; }
      while (offset < line.length) {
        value(depth + 1);
        whitespace();
        if (line[offset] === "]") { offset++; return; }
        offset++; // comma
      }
      throw new Error("Lista JSON incompleta en línea " + lineNumber + ".");
    }
    if (character === '"') { stringToken(); return; }
    while (offset < line.length) {
      const next = line[offset]!;
      if (/\s/u.test(next) || next === "," || next === "]" || next === "}") break;
      offset++;
    }
  };
  value();
  whitespace();
}
function isWellFormedUnicode(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) return false;
  }
  return true;
}
function languageForTag(tag: string): NarrativeLanguageCode {
  const primary = tag.split("-")[0]!.toLowerCase();
  const language = primary === "nb" || primary === "nn" ? "no" : primary;
  if (!LANGUAGE_CODES.includes(language as NarrativeLanguageCode)) {
    throw new TypeError("variantTag no pertenece al catálogo de 30 idiomas: " + tag + ".");
  }
  return language as NarrativeLanguageCode;
}
function readResource(value: unknown): SourceCorpusResourceManifest {
  if (!isRecord(value)) throw new TypeError("resource debe ser un objeto plano.");
  const requiredKeys = [
    "resourceId","family","relativePath","format","byteLength","sha256","languageTag","variantTags",
    "observedScripts","direction","origin","rightsHolderReference","rightsGrantReference",
    "creatorReference","sourceReference","createdAt","privacyStatus","review"
  ];
  if (Object.keys(value).some(key => !requiredKeys.includes(key)) ||
      requiredKeys.some(key => !Object.hasOwn(value,key))) {
    throw new TypeError("resource contiene campos ausentes o no admitidos.");
  }
  if (value.family !== "literary-corpus" && value.family !== "dialogue-corpus" &&
      value.family !== "gold-evaluation") throw new TypeError("resource.family no es una familia corpus.");
  if (value.format !== "jsonl") throw new TypeError("resource.format debe ser jsonl.");
  if (!Array.isArray(value.variantTags) || value.variantTags.length === 0 ||
      !value.variantTags.every(item => typeof item === "string") ||
      new Set(value.variantTags).size !== value.variantTags.length) {
    throw new TypeError("resource.variantTags debe ser una lista no vacía y única.");
  }
  if (!Array.isArray(value.observedScripts) || !value.observedScripts.every(item => typeof item === "string")) {
    throw new TypeError("resource.observedScripts no es válido.");
  }
  if (value.origin !== "project-authored") {
    throw new TypeError("resource.origin debe ser project-authored; se rechaza material encargado o de terceros.");
  }
  if (value.rightsHolderReference !== "project" ||
      (value.privacyStatus !== "non-personal" && value.privacyStatus !== "deidentified")) {
    throw new Error("resource no acredita titularidad o privacidad compatibles con el paquete propio.");
  }
  if (!isRecord(value.review) || Object.keys(value.review).some(key =>
      !["status","reviewerReferences","evidenceReference","reviewedAt","adjudicationReference"].includes(key)) ||
      (value.review.status !== "pending" && value.review.status !== "approved" && value.review.status !== "rejected") ||
      !Array.isArray(value.review.reviewerReferences) ||
      !value.review.reviewerReferences.every(item => typeof item === "string")) {
    throw new TypeError("resource.review no es válido.");
  }
  if (value.review.status === "approved" && value.review.reviewerReferences.length < 2) {
    throw new Error("La revisión aprobada del recurso requiere dos revisores.");
  }
  return Object.freeze({
    resourceId: requiredString(value.resourceId,"resource.resourceId",128),
    family: value.family,
    relativePath: requiredString(value.relativePath,"resource.relativePath",512),
    format: "jsonl",
    byteLength: requiredInteger(value.byteLength,"resource.byteLength",1),
    sha256: requiredHash(value.sha256,"resource.sha256"),
    languageTag: requiredString(value.languageTag,"resource.languageTag",128),
    variantTags: Object.freeze([...value.variantTags] as string[]),
    observedScripts: Object.freeze([...value.observedScripts] as string[]),
    direction: value.direction as SourceCorpusResourceManifest["direction"],
    origin: value.origin,
    rightsHolderReference: "project",
    rightsGrantReference: requiredString(value.rightsGrantReference,"resource.rightsGrantReference",256),
    creatorReference: requiredString(value.creatorReference,"resource.creatorReference",128),
    sourceReference: requiredString(value.sourceReference,"resource.sourceReference",256),
    createdAt: requiredString(value.createdAt,"resource.createdAt",40),
    privacyStatus: value.privacyStatus,
    review: Object.freeze({
      status: value.review.status,
      reviewerReferences: Object.freeze([...value.review.reviewerReferences] as string[]),
      evidenceReference: requiredString(value.review.evidenceReference,"resource.review.evidenceReference",256),
      ...(typeof value.review.reviewedAt === "string" ? { reviewedAt: value.review.reviewedAt } : {}),
      ...(typeof value.review.adjudicationReference === "string" ? { adjudicationReference: value.review.adjudicationReference } : {})
    })
  });
}

function parseDocument(
  rawValue: unknown,
  lineNumber: number,
  baseLanguage: NarrativeLanguageCode,
  targetTags: ReadonlySet<string>,
  resourceTags: ReadonlySet<string>,
  resourceScripts: ReadonlySet<string>,
  family: SourceCorpusFamily
): ParsedCorpusDocument {
  if (!isRecord(rawValue)) throw new TypeError("Línea " + lineNumber + ": cada registro debe ser un objeto JSON.");
  if (Object.keys(rawValue).some(key => !CORPUS_DOCUMENT_KEYS.has(key))) {
    throw new Error("Línea " + lineNumber + ": el documento contiene campos inesperados.");
  }
  const raw = rawValue;
  const documentId = requiredString(raw.documentId,"documentId",128);
  if (raw.schemaVersion !== "1.0.0") throw new Error("Línea " + lineNumber + ": schemaVersion no soportada.");
  const variantTag = requiredString(raw.variantTag,"variantTag",128);
  if (!targetTags.has(variantTag) || !resourceTags.has(variantTag) ||
      languageForTag(variantTag) !== baseLanguage) {
    throw new Error("Línea " + lineNumber + ": variantTag no pertenece al manifiesto/recurso/idioma base.");
  }
  const script = requiredString(raw.script,"script",8);
  if (!SCRIPTS.has(script)) throw new Error("Línea " + lineNumber + ": script no admitido.");
  if (!resourceScripts.has(script)) throw new Error("Línea " + lineNumber + ": script no está declarado por el recurso.");
  const direction = raw.direction;
  if (direction !== "ltr" && direction !== "rtl" && direction !== "mixed" && direction !== "neutral") {
    throw new Error("Línea " + lineNumber + ": direction no válida.");
  }
  const rtlScript = script === "Arab" || script === "Hebr";
  if ((direction === "rtl" && !rtlScript) || (direction === "ltr" && rtlScript)) {
    throw new Error("Línea " + lineNumber + ": direction no coincide con la escritura declarada.");
  }
  const text = raw.text;
  if (typeof text !== "string" || text.trim().length === 0 || text.length > MAX_DOCUMENT_TEXT_UNITS ||
      !isWellFormedUnicode(text)) {
    throw new Error("Línea " + lineNumber + ": text vacío, mal formado o fuera del límite.");
  }
  const genre = requiredString(raw.genre,"genre",128);
  const sourceId = requiredString(raw.sourceId,"sourceId",128);
  const sourceOwnerId = requiredString(raw.sourceOwnerId,"sourceOwnerId",128);
  if (raw.sourceOrigin !== "original" || raw.recordKind !== "single-language" ||
      !Array.isArray(raw.goldBaseLanguages) || raw.goldBaseLanguages.length !== 1 ||
      raw.goldBaseLanguages[0] !== baseLanguage) {
    throw new Error("Línea " + lineNumber + ": el documento no declara origen original monolingüe del idioma base.");
  }
  if (raw.rightsBasis !== "author-owned") {
    throw new Error("Línea " + lineNumber + ": solo se admite titularidad original del proyecto; no se admite permiso/licencia de terceros.");
  }
  if (raw.dataClassification !== "owned-nonpersonal" && raw.dataClassification !== "deidentified") {
    throw new Error("Línea " + lineNumber + ": dataClassification no es válida.");
  }
  if (raw.piiDisposition !== "none-identified" && raw.piiDisposition !== "redacted") {
    throw new Error("Línea " + lineNumber + ": piiDisposition no es válida.");
  }
  if (raw.dataClassification === "deidentified" && raw.piiDisposition !== "redacted") {
    throw new Error("Línea " + lineNumber + ": deidentified requiere redacted.");
  }
  if (raw.sourceAvailable !== true || raw.rightsStatus !== "approved" ||
      raw.privacyStatus !== "approved") {
    throw new Error("Línea " + lineNumber + ": falta original, derechos o privacidad aprobados.");
  }
  const rightsGrantReference = requiredString(raw.rightsGrantReference,"rightsGrantReference",256);
  requiredString(raw.rightsReviewReference,"rightsReviewReference",256);
  requiredString(raw.privacyReviewReference,"privacyReviewReference",256);
  const partition = raw.partition;
  if (typeof partition !== "string" || !PARTITIONS.has(partition)) {
    throw new Error("Línea " + lineNumber + ": partition no válida.");
  }
  if (family === "dialogue-corpus") requiredInteger(raw.turnCount,"turnCount",2,Number.MAX_SAFE_INTEGER);
  if (family !== "dialogue-corpus" && Object.hasOwn(raw,"turnCount")) {
    throw new Error("Línea " + lineNumber + ": turnCount solo se admite en dialogue-corpus.");
  }
  if (family === "gold-evaluation") {
    if (!isRecord(raw.annotation) || Object.keys(raw.annotation).length === 0) {
      throw new Error("Línea " + lineNumber + ": gold sin annotation.");
    }
    requiredString(raw.annotationEvidenceReference,"annotationEvidenceReference",256);
    requiredString(raw.adjudicationReference,"adjudicationReference",256);
    requiredString(raw.goldReviewReference,"goldReviewReference",256);
    if (raw.goldReviewStatus !== "approved" || raw.goldAdjudicated !== true ||
        !Array.isArray(raw.goldReviewerReferences) || raw.goldReviewerReferences.length < 2 ||
        !raw.goldReviewerReferences.every(item => typeof item === "string") ||
        new Set(raw.goldReviewerReferences).size !== raw.goldReviewerReferences.length) {
      throw new Error("Línea " + lineNumber + ": gold no revisado/adjudicado.");
    }
  } else if (raw.goldReviewStatus !== "pending" || raw.goldAdjudicated !== false ||
      Object.hasOwn(raw,"annotation") || Object.hasOwn(raw,"annotationEvidenceReference") ||
      Object.hasOwn(raw,"adjudicationReference") || Object.hasOwn(raw,"goldReviewReference") ||
      (Array.isArray(raw.goldReviewerReferences) && raw.goldReviewerReferences.length > 0)) {
    throw new Error("Línea " + lineNumber + ": literatura/diálogo no puede incluir gold adjudicado.");
  }
  return Object.freeze({
    raw,
    documentId,
    variantTag,
    script,
    sourceDirection: direction,
    genre,
    sourceId,
    sourceOwnerId,
    partition: partition as ParsedCorpusDocument["partition"],
    text
  });
}

function emptyFamilyCounts(): Record<SourceAcquisitionFamily, number> {
  return {
    "unicode-scalar":0,"script-run":0,grapheme:0,line:0,paragraph:0,
    "sentence-candidate":0,"line-break":0,"blank-line":0,"whitespace-gap":0,
    "text-unit":0,"eojeol-candidate":0,"quote-span":0,"quote-open":0,"quote-delimiter":0,"numeric-sequence":0,
    "punctuation-mark":0
  };
}
function countFamilies(result: ReturnType<typeof observeNarrativeSourceSurface>): Record<SourceAcquisitionFamily, number> {
  return {
    "unicode-scalar":result.observations.length,
    "script-run":result.scriptRuns.length,
    grapheme:result.graphemeSegmentation.clusters.length,
    line:result.sourceStructure.lines.length,
    paragraph:result.sourceStructure.paragraphs.length,
    "sentence-candidate":result.sourceStructure.sentenceCandidates.length,
    "line-break":result.sourceStructure.lineBreaks.length,
    "blank-line":result.sourceStructure.blankLines.length,
    "whitespace-gap":result.sourceStructure.whitespaceGaps.length,
    "text-unit":result.textUnits.units.length,
    "eojeol-candidate":result.textUnits.eojeolCandidates.length,
    "quote-span":result.quoteBoundaries.quotedSpans.length,
    "quote-open":result.quoteBoundaries.openCandidates.length,
    "quote-delimiter":result.quoteBoundaries.delimiters.length,
    "numeric-sequence":result.numericSequences.candidates.length,
    "punctuation-mark":result.punctuation.marks.length
  };
}
function partialFamilies(result: ReturnType<typeof observeNarrativeSourceSurface>, textLength: number): readonly SourceAcquisitionFamily[] {
  const partial = new Set<SourceAcquisitionFamily>();
  if (result.counts.utf16Units !== textLength) { partial.add("unicode-scalar"); partial.add("script-run"); }
  if (result.graphemeSegmentation.status === "partial") partial.add("grapheme");
  if (result.sourceStructure.status === "partial") {
    for (const family of ["line","paragraph","sentence-candidate","line-break","blank-line","whitespace-gap"] as const) partial.add(family);
  }
  if (result.textUnits.status === "partial") { partial.add("text-unit"); partial.add("eojeol-candidate"); }
  if (result.quoteBoundaries.status === "partial") {
    partial.add("quote-span"); partial.add("quote-open"); partial.add("quote-delimiter");
  }
  if (result.numericSequences.status === "partial") partial.add("numeric-sequence");
  if (result.punctuation.status === "partial") partial.add("punctuation-mark");
  return Object.freeze([...partial]);
}

/**
 * Entrada directa para recursos JSONL ya staged por Área 1. Recalcula el hash
 * del recurso y del texto de cada documento, conserva la variante y no devuelve
 * los cuerpos. No acredita derechos humanos ni aprueba un recurso pending.
 */
interface ValidatedSourceCorpusEnvelope {
  readonly projectId: string;
  readonly baseLanguage: NarrativeLanguageCode;
  readonly resource: SourceCorpusResourceManifest;
  readonly targetTags: ReadonlySet<string>;
  readonly resourceTags: ReadonlySet<string>;
}

/**
 * Verifica el sobre de bytes/manifiesto sin parsear ni extraer documentos.
 * Se usa antes de la autenticación para que el cuerpo solo se procese después
 * de comprobar las atestaciones de creador y revisores.
 */
function validateSourceCorpusEnvelope(
  input: SourceCorpusJsonlIngestionOptions
): ValidatedSourceCorpusEnvelope {
  if (!isRecord(input)) throw new TypeError("input debe ser un objeto.");
  const projectId = requiredString(input.projectId,"projectId",256);
  const baseLanguage = input.baseLanguage;
  if (typeof baseLanguage !== "string" || !LANGUAGE_CODES.includes(baseLanguage)) {
    throw new TypeError("baseLanguage no pertenece al catálogo de 30 idiomas.");
  }
  if (!(input.rawBytes instanceof Uint8Array)) throw new TypeError("rawBytes debe conservar los bytes originales del recurso.");
  if (typeof input.jsonlText !== "string" || input.jsonlText.length === 0 ||
      input.jsonlText.length > DEFAULT_MAX_TOTAL_TEXT_UNITS || !isWellFormedUnicode(input.jsonlText)) {
    throw new RangeError("jsonlText está vacío, mal formado o supera el presupuesto del recurso.");
  }
  const resource = readResource(input.resource);
  if (resource.review.status === "rejected") throw new Error("No se procesan recursos rechazados por revisión.");
  if (resource.sha256 !== sha256Bytes(input.rawBytes) || resource.byteLength !== input.rawBytes.byteLength) {
    throw new Error("El JSONL local no coincide con byteLength/SHA-256 declarados en el manifiesto de Área 1.");
  }
  if (resource.sha256 !== sha256Utf8(input.jsonlText) || resource.byteLength !== utf8ByteLength(input.jsonlText)) {
    throw new Error("La decodificación UTF-8 del JSONL no representa exactamente sus bytes originales.");
  }
  if (resource.family !== "literary-corpus" && resource.family !== "dialogue-corpus" &&
      resource.family !== "gold-evaluation") throw new Error("Familia corpus inválida.");
  if (!Array.isArray(input.targetVariantTags) || input.targetVariantTags.length === 0 ||
      input.targetVariantTags.length > 64 ||
      !input.targetVariantTags.every(tag => typeof tag === "string" && tag.length > 0) ||
      new Set(input.targetVariantTags).size !== input.targetVariantTags.length) {
    throw new TypeError("targetVariantTags debe copiar el alcance completo y único del manifiesto.");
  }
  for (const tag of input.targetVariantTags) {
    if (languageForTag(tag) !== baseLanguage) throw new Error("Una variante objetivo no pertenece al idioma base.");
  }
  const targetTags = new Set(input.targetVariantTags);
  const resourceTags = new Set(resource.variantTags);
  if (resource.variantTags.some(tag => !targetTags.has(tag)) ||
      !resource.variantTags.includes(resource.languageTag) ||
      languageForTag(resource.languageTag) !== baseLanguage ||
      resource.variantTags.some(tag => languageForTag(tag) !== baseLanguage)) {
    throw new Error("El recurso contiene variantes que no pertenecen al manifiesto o al idioma base.");
  }
  if (resource.rightsHolderReference !== "project") throw new Error("El titular del recurso no es el proyecto.");
  return Object.freeze({ projectId, baseLanguage, resource, targetTags, resourceTags });
}

export function ingestSourceCorpusJsonlResource(input: SourceCorpusJsonlIngestionOptions): SourceCorpusJsonlIngestionResult {
  const { projectId, baseLanguage, resource, targetTags, resourceTags } = validateSourceCorpusEnvelope(input);
  const maxDocuments = requiredInteger(input.maxDocuments ?? DEFAULT_MAX_DOCUMENTS,"maxDocuments",1,MAX_DOCUMENTS);
  const maxTotalTextUnits = requiredInteger(input.maxTotalTextUnits ?? DEFAULT_MAX_TOTAL_TEXT_UNITS,
    "maxTotalTextUnits",1,MAX_TOTAL_TEXT_UNITS);
  const maxCodePoints = requiredInteger(input.maxCodePointsPerDocument ?? 100_000,
    "maxCodePointsPerDocument",1,250_000);
  const maxNumericCandidates = requiredInteger(input.maxNumericCandidatesPerDocument ?? 100_000,
    "maxNumericCandidatesPerDocument",1,250_000);
  const maxPunctuationMarks = requiredInteger(input.maxPunctuationMarksPerDocument ?? DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS,
    "maxPunctuationMarksPerDocument",1,MAX_SOURCE_PUNCTUATION_MARKS);
  const lines = input.jsonlText.split(String.fromCharCode(10));
  if (lines.length > maxDocuments + 1) throw new RangeError("JSONL excede el máximo de documentos.");
  const parsed: ParsedCorpusDocument[] = [];
  const documentIds = new Set<string>();
  const normalizedTextDigests = new Set<string>();
  const sourcePartitions = new Map<string,string>();
  const sourceOwners = new Map<string,string>();
  let totalTextUnits = 0;
  for (let index = 0; index < lines.length; index += 1) {
    let line = lines[index]!;
    if (index === lines.length - 1 && line === "") continue;
    if (line.endsWith("\r")) line = line.slice(0,-1);
    if (line.length === 0 || line.trim().length === 0) throw new Error("Línea JSONL vacía en posición " + (index+1) + ".");
    if (line.length > MAX_DOCUMENT_TEXT_UNITS + 16_384) {
      throw new RangeError("La línea JSONL " + (index+1) + " supera el límite por documento.");
    }
    let raw: unknown;
    try { raw = JSON.parse(line) as unknown; }
    catch { throw new Error("JSON inválido en la línea " + (index+1) + "."); }
    assertNoDuplicateJsonKeys(line,index+1);
    const document = parseDocument(raw,index+1,baseLanguage,targetTags,resourceTags,
      new Set(resource.observedScripts),resource.family);
    if (documentIds.has(document.documentId)) throw new Error("documentId duplicado: " + document.documentId + ".");
    documentIds.add(document.documentId);
    // Huella de comparación temporal: NFKC + saltos de línea canónicos +
    // colapso de espacios. El texto original y su hash de recibo no se modifican.
    const duplicateComparisonText = document.text.normalize("NFKC")
      .replace(/\r\n?/gu, "\n")
      .replace(/\s+/gu, " ")
      .trim();
    const textDigest = sha256Utf8(duplicateComparisonText);
    const variantDigest = document.variantTag + ":" + textDigest;
    if (normalizedTextDigests.has(variantDigest)) {
      throw new Error("Texto duplicado tras normalización Unicode/espacios en variante " + document.variantTag + ".");
    }
    normalizedTextDigests.add(variantDigest);
    const previousPartition = sourcePartitions.get(document.sourceId);
    if (previousPartition !== undefined && previousPartition !== document.partition) {
      throw new Error("Fuga de partición: sourceId " + document.sourceId + " aparece en varias particiones.");
    }
    sourcePartitions.set(document.sourceId,document.partition);
    const previousOwner = sourceOwners.get(document.sourceId);
    if (previousOwner !== undefined && previousOwner !== document.sourceOwnerId) {
      throw new Error("sourceId cambió de sourceOwnerId.");
    }
    sourceOwners.set(document.sourceId,document.sourceOwnerId);
    totalTextUnits += document.text.length;
    if (totalTextUnits > maxTotalTextUnits) throw new RangeError("El lote excede el presupuesto total de texto.");
    parsed.push(document);
  }
  if (parsed.length === 0) throw new Error("El recurso JSONL no contiene documentos.");

  const receipts: SourceCorpusDocumentReceipt[] = [];
  for (const document of parsed) {
    const observerDirection: "ltr" | "rtl" =
      ["ar","ur","fa","he"].includes(baseLanguage) ? "rtl" : "ltr";
    const snapshot: NarrativeSourceSnapshot = {
      projectId,
      documentId: document.documentId,
      revision: 1,
      language: baseLanguage,
      text: document.text,
      sourceFormat: "txt"
    };
    const extraction = observeNarrativeSourceSurface(snapshot, {
      maxCodePoints,
      maxNumericCandidates,
      maxPunctuationMarks
    });
    receipts.push(Object.freeze({
      documentId: document.documentId,
      language: baseLanguage,
      languageTag: document.variantTag,
      script: document.script,
      sourceDirection: document.sourceDirection,
      observerDirection,
      genre: document.genre,
      sourceId: document.sourceId,
      sourceOwnerId: document.sourceOwnerId,
      partition: document.partition,
      textSha256: sha256Utf8(document.text),
      textUtf8ByteLength: utf8ByteLength(document.text),
      textUtf16Length: document.text.length,
      icuWordSegmentationStatus: extraction.textUnits.icuWordSegmentationStatus,
      icuWordSegmenterLocale: extraction.textUnits.icuWordSegmenterLocale,
      icuWordSegmentCount: extraction.textUnits.icuWordSegments.length,
      icuWordCandidateCount: extraction.textUnits.icuWordCandidates.length,
      extractionStatus: extraction.status,
      processedTextUnits: extraction.processedTextUnits,
      familyCounts: Object.freeze(countFamilies(extraction)),
      partialFamilies: partialFamilies(extraction,document.text.length),
      warningCount: extraction.warnings.length,
      omissionCount: extraction.omissions.length
    }));
  }

  const variants = [...resource.variantTags].map(tag => {
    const documents = receipts.filter(item => item.languageTag === tag);
    const sources = new Set(documents.map(item => item.sourceId));
    const owners = new Set(documents.map(item => item.sourceOwnerId));
    const genres = new Set(documents.map(item => item.genre));
    const partitions: ParsedCorpusDocument["partition"][] =
      [...new Set(documents.map(item => item.partition))].sort();
    const missing: string[] = [];
    if (documents.length < MIN_DOCUMENTS) missing.push("Faltan documentos: mínimo " + MIN_DOCUMENTS + ".");
    if (sources.size < MIN_SOURCES) missing.push("Faltan fuentes independientes: mínimo " + MIN_SOURCES + ".");
    if (owners.size < MIN_OWNERS) missing.push("Faltan titulares distintos: mínimo " + MIN_OWNERS + ".");
    if (genres.size < MIN_GENRES) missing.push("Faltan géneros/registros: mínimo " + MIN_GENRES + ".");
    for (const partition of ["development","validation","test"] as const) {
      if (!partitions.includes(partition)) missing.push("Falta partición " + partition + ".");
    }
    const complete = documents.filter(item => item.extractionStatus === "complete").length;
    const partial = documents.length - complete;
    if (partial > 0) missing.push("Hay documentos con extracción parcial.");
    const familyCounts = emptyFamilyCounts();
    const icuWordSegmentationStatusCounts: Record<SourceCorpusIcuStatus, number> = {
      "not-applicable": 0, complete: 0, partial: 0, unavailable: 0
    };
    let icuWordSegmentCount = 0;
    let icuWordCandidateCount = 0;
    for (const doc of documents) {
      for (const family of Object.keys(familyCounts) as SourceAcquisitionFamily[]) {
        familyCounts[family] += doc.familyCounts[family];
      }
      icuWordSegmentationStatusCounts[doc.icuWordSegmentationStatus] += 1;
      icuWordSegmentCount += doc.icuWordSegmentCount;
      icuWordCandidateCount += doc.icuWordCandidateCount;
    }
    return Object.freeze({
      language: baseLanguage,
      languageTag: tag,
      status: missing.length === 0 ? "observed" as const : "partial" as const,
      documentCount: documents.length,
      distinctSourceCount: sources.size,
      distinctSourceOwnerCount: owners.size,
      genreCount: genres.size,
      partitions: Object.freeze(partitions),
      resourceReviewStatus: resource.review.status,
      meetsStructuralMinimum: missing.length === 0,
      missingRequirements: Object.freeze(missing),
      familyCounts: Object.freeze(familyCounts),
      icuWordSegmentationStatusCounts: Object.freeze({ ...icuWordSegmentationStatusCounts }),
      icuWordSegmentCount,
      icuWordCandidateCount,
      completeDocumentCount: complete,
      partialDocumentCount: partial
    });
  });
  const anyPartial = receipts.some(item => item.extractionStatus === "partial") ||
    variants.some(item => !item.meetsStructuralMinimum);
  return Object.freeze({
    ingestion: "narrative-intelligence/source-corpus-jsonl",
    version: "0.3.0",
    projectId,
    baseLanguage,
    resourceId: resource.resourceId,
    family: resource.family,
    resourceSha256: resource.sha256,
    resourceByteLength: resource.byteLength,
    resourceReviewStatus: resource.review.status,
    reviewAssurance: "caller-attested-not-authenticated",
    status: anyPartial ? "partial" : "observed",
    documentCount: receipts.length,
    totalTextUnits,
    totalTextUtf8ByteLength: receipts.reduce((sum,item) => sum + item.textUtf8ByteLength,0),
    variantResults: Object.freeze(variants),
    documents: Object.freeze(receipts),
    warnings: Object.freeze([
      "Los textos se procesaron en memoria y no se incluyen en el informe.",
      "La extracción observa superficie textual y no interpreta hechos narrativos ni valida calidad lingüística.",
      "La dirección mixed/neutral se conserva en el recibo; el observador de superficie aún requiere un baseline ltr/rtl basado en la escritura.",
      resource.review.status === "pending"
        ? "El recurso de Área 1 está pendiente de revisión; la extracción es observable, pero el recurso no cuenta como aprobado."
        : "El recurso declara revisión aprobada, pero este importador no autentica las referencias ni firmas de autor/revisores."
    ]),
    omissions: Object.freeze([
      ...(resource.review.status === "pending" ? ["Recurso pendiente de revisión; no suma cobertura aprobada de Área 1."] : []),
      ...variants.flatMap(item => item.missingRequirements.map(reason => item.languageTag + ": " + reason))
    ]),
    gateEffect: "none"
  });
}


export interface SourceCorpusJsonlVerifiedIngestionResult
  extends Omit<SourceCorpusJsonlIngestionResult, "reviewAssurance"> {
  readonly reviewAssurance: "first-party-ed25519-signatures-verified";
  readonly authenticatedSignerCount: number;
}

function requireApprovedCorpusReview(resource: SourceCorpusResourceManifest): {
  readonly reviewedAt: string;
  readonly adjudicationReference: string;
  readonly expectedSigners: readonly SourceAcquisitionExpectedSigner[];
} {
  if (resource.review.status !== "approved") {
    throw new Error("La ingesta firmada requiere resource.review.status = approved.");
  }
  const reviewerReferences = resource.review.reviewerReferences.map((reference, index) =>
    requiredString(reference, "resource.review.reviewerReferences[" + index + "]", 256)
  );
  if (reviewerReferences.length < 2 || reviewerReferences.length > 16 ||
      new Set(reviewerReferences).size !== reviewerReferences.length) {
    throw new Error("La ingesta firmada requiere entre dos y dieciséis revisores distintos.");
  }
  if (reviewerReferences.includes(resource.creatorReference)) {
    throw new Error("El creador del recurso no puede figurar como su propio revisor.");
  }
  const reviewedAt = requiredString(resource.review.reviewedAt, "resource.review.reviewedAt", 40);
  const parsedTime = Date.parse(reviewedAt);
  if (!Number.isFinite(parsedTime) || new Date(parsedTime).toISOString() !== reviewedAt) {
    throw new TypeError("resource.review.reviewedAt debe ser una fecha UTC ISO 8601 canónica.");
  }
  const adjudicationReference = requiredString(
    resource.review.adjudicationReference,
    "resource.review.adjudicationReference",
    256
  );
  const expectedSigners: SourceAcquisitionExpectedSigner[] = [
    Object.freeze({ signerReference: resource.creatorReference, role: "creator" }),
    ...reviewerReferences.map(signerReference => Object.freeze({
      signerReference,
      role: "reviewer" as const
    }))
  ];
  return Object.freeze({
    reviewedAt,
    adjudicationReference,
    expectedSigners: Object.freeze(expectedSigners)
  });
}

function buildSourceCorpusJsonlAttestationPayload(
  input: SourceCorpusJsonlIngestionOptions,
  resource: SourceCorpusResourceManifest
): string {
  const review = requireApprovedCorpusReview(resource);
  return JSON.stringify({
    schema: "motor-literario/source-corpus-jsonl-attestation/v1",
    projectId: input.projectId,
    baseLanguage: input.baseLanguage,
    targetVariantTags: [...input.targetVariantTags].slice().sort(),
    resource: {
      resourceId: resource.resourceId,
      family: resource.family,
      relativePath: resource.relativePath,
      format: resource.format,
      byteLength: input.rawBytes.byteLength,
      sha256: sha256Bytes(input.rawBytes),
      languageTag: resource.languageTag,
      variantTags: [...resource.variantTags].sort(),
      observedScripts: [...resource.observedScripts].sort(),
      direction: resource.direction,
      origin: resource.origin,
      rightsHolderReference: resource.rightsHolderReference,
      rightsGrantReference: resource.rightsGrantReference,
      creatorReference: resource.creatorReference,
      sourceReference: resource.sourceReference,
      createdAt: resource.createdAt,
      privacyStatus: resource.privacyStatus,
      review: {
        status: resource.review.status,
        reviewerReferences: [...resource.review.reviewerReferences].sort(),
        evidenceReference: resource.review.evidenceReference,
        reviewedAt: review.reviewedAt,
        adjudicationReference: review.adjudicationReference
      }
    },
    canonicalJsonl: {
      sha256: sha256Utf8(input.jsonlText),
      utf8ByteLength: utf8ByteLength(input.jsonlText),
      rawByteLength: input.rawBytes.byteLength
    }
  });
}

/**
 * Produce el payload canónico firmado del recurso JSONL completo.
 * El cuerpo de los documentos no aparece: el payload vincula hash y longitud
 * de los bytes originales y el manifiesto validado del recurso.
 */
export function createSourceCorpusJsonlAttestationPayload(
  input: SourceCorpusJsonlIngestionOptions
): string {
  ingestSourceCorpusJsonlResource(input);
  const resource = readResource(input.resource);
  return buildSourceCorpusJsonlAttestationPayload(input, resource);
}

/** Firma el recurso corpus como creador o como uno de sus revisores declarados. */
export function signSourceCorpusJsonlResource(
  input: SourceCorpusJsonlIngestionOptions,
  signerReferenceValue: unknown,
  keyIdValue: unknown,
  roleValue: unknown,
  privateKeyPemValue: unknown
): SourceAcquisitionAttestation {
  ingestSourceCorpusJsonlResource(input);
  const resource = readResource(input.resource);
  const review = requireApprovedCorpusReview(resource);
  const signerReference = requiredString(signerReferenceValue, "signerReference", 256);
  if (roleValue === "creator" && signerReference !== resource.creatorReference) {
    throw new Error("La referencia de firma no coincide con creatorReference del recurso.");
  }
  if (roleValue === "reviewer" && !resource.review.reviewerReferences.includes(signerReference)) {
    throw new Error("La referencia de firma no figura entre los revisores del recurso.");
  }
  if (roleValue !== "creator" && roleValue !== "reviewer") {
    throw new TypeError("role debe ser creator o reviewer.");
  }
  const payload = buildSourceCorpusJsonlAttestationPayload(input, resource);
  return signSourceAcquisitionPayload(
    payload,
    signerReference,
    keyIdValue,
    roleValue,
    privateKeyPemValue
  );
}

/**
 * Ingesta JSONL con verificación criptográfica fail-closed. Primero valida los
 * bytes y documentos; luego exige firmas de creador y de todos los revisores.
 * Solo la salida de esta API declara autenticación por claves del trust store.
 */
export function ingestVerifiedSourceCorpusJsonlResource(
  input: SourceCorpusJsonlIngestionOptions,
  trustStoreValue: SourceAcquisitionTrustStore,
  attestationsValue: readonly SourceAcquisitionAttestation[]
): SourceCorpusJsonlVerifiedIngestionResult {
  const envelope = validateSourceCorpusEnvelope(input);
  const review = requireApprovedCorpusReview(envelope.resource);
  const payload = buildSourceCorpusJsonlAttestationPayload(input, envelope.resource);
  const authenticatedSignerCount = verifySourceAcquisitionPayloadAttestations(
    payload,
    review.expectedSigners,
    attestationsValue,
    trustStoreValue,
    envelope.projectId
  );
  // La extracción completa solo comienza después de autenticar el recurso.
  const observed = ingestSourceCorpusJsonlResource(input);
  return Object.freeze({
    ...observed,
    reviewAssurance: "first-party-ed25519-signatures-verified",
    authenticatedSignerCount,
    warnings: Object.freeze([
      "Las firmas Ed25519 autentican la posesión de claves inscritas y firman el hash de los bytes originales y el manifiesto del corpus.",
      "El trust store debe proceder de configuración controlada por el proyecto y no del mismo lote JSONL. Las claves privadas se mantienen fuera de Git.",
      "La firma no demuestra por sí sola identidad civil, competencia lingüística ni veracidad material; esos controles requieren alta y revisión administrativa de claves.",
      "Este importador recalculó SHA-256 y longitud UTF-8 desde rawBytes y comprobó que coincidan con el texto JSONL decodificado antes de verificar las firmas.",
      ...observed.warnings.filter(message => !message.includes("no autentica las referencias"))
    ])
  });
}
