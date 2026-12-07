import { createPrivateKey, createPublicKey, sign as signBytes, verify as verifyBytes, type KeyObject } from "node:crypto";
import {
  observeNarrativeSourceSurface,
  SOURCE_SURFACE_OBSERVATIONS_VERSION,
  type NarrativeLanguageCode,
  type NarrativeSourceSnapshot
} from "./source-surface-observations.js";
import type { SourceAcquisitionFamily } from "./source-acquisition-gold-evaluation.js";
import { assessDeclaredSourceScriptTagFit, type SourceLanguageFitResult, type SourceScriptTagFitResult, type SourceScriptTagFitStatus } from "./source-language-acquisition-profiles.js";
import { assessSourceLanguageVariant, type SourceLanguageVariantAssessment } from "./source-language-variant-acquisition.js";
import { DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS, MAX_SOURCE_PUNCTUATION_MARKS }
  from "./source-punctuation-observations.js";
import { sha256Utf8, utf8ByteLength, utf8Encode } from "./sha256-utf8.js";

export type SourceAcquisitionOrigin = "project-created";
export type SourceAcquisitionPartition = "development" | "validation" | "test";

export interface SourceAcquisitionBatchEvidence {
  readonly sourceResourceId: string;
  readonly sourceSha256: string;
  readonly sourceByteLength: number;
  readonly canonicalTextSha256: string;
  readonly canonicalTextByteLength: number;
  readonly origin: SourceAcquisitionOrigin;
  readonly creatorReference: string;
  readonly sourceReference: string;
  readonly genreId: string;
  readonly partition: SourceAcquisitionPartition;
  readonly rightsGrantReference: string;
  readonly rightsReviewReference: string;
  readonly rightsReviewStatus: "approved";
  readonly privacyReviewReference: string;
  readonly privacyReviewStatus: "approved";
  readonly originalityDeclarationReference: string;
  readonly originalityStatus: "declared-original";
  readonly humanAuthorshipDeclarationReference: string;
  readonly humanAuthorshipStatus: "human-authored";
  readonly linguisticReviewReference: string;
  readonly linguisticReviewStatus: "approved";
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
  readonly scriptTag: string;
  readonly direction: "ltr" | "rtl";
}

export interface SourceAcquisitionBatchDocument {
  readonly snapshot: NarrativeSourceSnapshot;
  readonly languageTag: string;
  readonly evidence: SourceAcquisitionBatchEvidence;
}

export interface SourceAcquisitionBatchOptions {
  readonly maxDocuments?: number;
  readonly maxTotalTextUnits?: number;
  readonly maxCodePoints?: number;
  readonly maxNumericCandidates?: number;
  readonly maxPunctuationMarks?: number;
}

export interface SourceAcquisitionBatchFamilyMetrics {
  readonly family: SourceAcquisitionFamily;
  readonly documentCount: number;
  readonly completeDocumentCount: number;
  readonly partialDocumentCount: number;
  readonly observedCount: number;
  readonly status: "not-evaluated" | "complete" | "partial";
}

export interface SourceAcquisitionBatchVariantCoverage {
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly status: "not-received" | "observed" | "partial";
  readonly documentCount: number;
  readonly distinctSourceReferenceCount: number;
  readonly distinctCreatorReferenceCount: number;
  readonly distinctGenreCount: number;
  readonly partitions: readonly SourceAcquisitionPartition[];
  readonly scriptTags: readonly string[];
  readonly directions: readonly ("ltr" | "rtl")[];
  readonly resourceIds: readonly string[];
  readonly meetsMinimumCorpusStructure: boolean;
  readonly readyForGoldAnnotation: boolean;
  readonly missingRequirements: readonly string[];
  readonly familyMetrics: readonly SourceAcquisitionBatchFamilyMetrics[];
  readonly profileFitStatusCounts: Readonly<Record<SourceLanguageFitResult["status"], number>>;
  readonly scriptTagFitStatusCounts: Readonly<Record<SourceScriptTagFitStatus, number>>;
  readonly variantAssessmentStatusCounts: Readonly<Record<SourceLanguageVariantAssessment["status"], number>>;
}

export interface SourceAcquisitionBatchLanguageCoverage {
  readonly language: NarrativeLanguageCode;
  readonly status: "not-received" | "observed" | "partial";
  readonly documentCount: number;
  readonly targetVariants: readonly string[];
  readonly missingVariants: readonly string[];
  readonly variants: readonly string[];
  readonly partialVariants: readonly string[];
  readonly variantsMeetingMinimumCorpus: number;
}

export interface SourceAcquisitionBatchDocumentReceipt {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly sourceResourceId: string;
  readonly sourceSha256: string;
  readonly canonicalTextSha256: string;
  readonly partition: SourceAcquisitionPartition;
  readonly scriptTag: string;
  readonly direction: "ltr" | "rtl";
  readonly languageFit: SourceLanguageFitResult;
  readonly scriptTagFit: SourceScriptTagFitResult;
  readonly languageVariantAssessment: SourceLanguageVariantAssessment;
  readonly extractionStatus: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly familyCounts: Readonly<Record<SourceAcquisitionFamily, number>>;
  readonly partialFamilies: readonly SourceAcquisitionFamily[];
  readonly warningCount: number;
  readonly omissionCount: number;
}

export interface SourceAcquisitionBatchResult {
  readonly intake: "narrative-intelligence/source-acquisition-batch";
  readonly version: "0.6.0";
  readonly sourceSurfaceVersion: typeof SOURCE_SURFACE_OBSERVATIONS_VERSION;
  readonly projectId: string;
  readonly status: "empty" | "complete" | "partial";
  readonly documentCount: number;
  readonly expectedVariantCount: number;
  readonly totalTextUnits: number;
  readonly variantCoverage: readonly SourceAcquisitionBatchVariantCoverage[];
  readonly languageCoverage: readonly SourceAcquisitionBatchLanguageCoverage[];
  readonly documents: readonly SourceAcquisitionBatchDocumentReceipt[];
  readonly evidenceAssurance: "caller-attested-not-authenticated";
  readonly gateEffect: "none";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

interface ValidatedBatchDocument {
  readonly snapshot: NarrativeSourceSnapshot;
  readonly languageTag: string;
  readonly evidence: SourceAcquisitionBatchEvidence;
}

interface ObservedBatchDocument {
  readonly input: ValidatedBatchDocument;
  readonly familyCounts: Readonly<Record<SourceAcquisitionFamily, number>>;
  readonly partialFamilies: readonly SourceAcquisitionFamily[];
  readonly languageFit: SourceLanguageFitResult;
  readonly scriptTagFit: SourceScriptTagFitResult;
  readonly languageVariantAssessment: SourceLanguageVariantAssessment;
  readonly extractionStatus: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly warningCount: number;
  readonly omissionCount: number;
}

interface VariantAccumulator {
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly documents: ObservedBatchDocument[];
}

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);

export const SOURCE_ACQUISITION_BATCH_FAMILIES: readonly SourceAcquisitionFamily[] = Object.freeze([
  "unicode-scalar", "script-run", "grapheme", "line", "paragraph",
  "sentence-candidate", "line-break", "blank-line", "whitespace-gap",
  "text-unit", "eojeol-candidate", "quote-span", "quote-open", "quote-delimiter", "numeric-sequence", "punctuation-mark"
]);

export const SOURCE_ACQUISITION_BATCH_VERSION = "0.6.0" as const;
export const DEFAULT_SOURCE_ACQUISITION_BATCH_DOCUMENTS = 1_000;
export const MAX_SOURCE_ACQUISITION_BATCH_DOCUMENTS = 5_000;
export const DEFAULT_SOURCE_ACQUISITION_BATCH_TEXT_UNITS = 25_000_000;
export const MAX_SOURCE_ACQUISITION_BATCH_TEXT_UNITS = 100_000_000;
export const MIN_SOURCE_ACQUISITION_DOCUMENTS_PER_VARIANT = 3;
export const MIN_SOURCE_ACQUISITION_SOURCES_PER_VARIANT = 3;
export const MIN_SOURCE_ACQUISITION_CREATORS_PER_VARIANT = 2;
export const MIN_SOURCE_ACQUISITION_GENRES_PER_VARIANT = 2;

const DEFAULT_MAX_CODE_POINTS = 100_000;
const DEFAULT_MAX_NUMERIC_CANDIDATES = 100_000;
const MAX_CODE_POINTS = 250_000;
const MAX_NUMERIC_CANDIDATES = 250_000;
const MAX_TEXT_UNITS_PER_DOCUMENT = 2_000_000;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  } catch {
    return false;
  }
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (!isPlainRecord(value)) throw new TypeError(label + " debe ser un objeto plano.");
  const output: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  let keys: readonly PropertyKey[];
  try {
    keys = Reflect.ownKeys(value);
  } catch {
    throw new TypeError(label + " contiene propiedades inaccesibles.");
  }
  for (const key of keys) {
    if (typeof key !== "string") throw new TypeError(label + " no admite claves Symbol.");
    let descriptor: PropertyDescriptor | undefined;
    try {
      descriptor = Object.getOwnPropertyDescriptor(value, key);
    } catch {
      throw new TypeError(label + " contiene propiedades inaccesibles.");
    }
    if (!descriptor || descriptor.enumerable !== true || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    output[key] = descriptor.value as unknown;
  }
  return output;
}

function assertExactKeys(
  record: Record<string, unknown>,
  required: readonly string[],
  optional: readonly string[],
  label: string
): void {
  const allowed = new Set([...required, ...optional]);
  for (const key of required) {
    if (!Object.hasOwn(record, key)) throw new TypeError(label + " requiere " + key + ".");
  }
  for (const key of Object.keys(record)) {
    if (!allowed.has(key)) throw new TypeError(label + " no admite la propiedad " + key + ".");
  }
}

function readArray(value: unknown, label: string, maximum: number): readonly unknown[] {
  if (!Array.isArray(value) || value.length > maximum || Object.getPrototypeOf(value) !== Array.prototype) {
    throw new TypeError(label + " debe ser una lista ordinaria de hasta " + maximum + " elementos.");
  }
  const keys = Reflect.ownKeys(value);
  if (keys.length !== value.length + 1) throw new TypeError(label + " no admite huecos ni propiedades extra.");
  const items: unknown[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || descriptor.enumerable !== true || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError(label + " no admite getters ni huecos.");
    }
    items.push(descriptor.value as unknown);
  }
  return items;
}

function requireString(value: unknown, label: string, maximum = 512): string {
  if (typeof value !== "string" || !value.trim() || value.length > maximum) {
    throw new TypeError(label + " no es válido.");
  }
  return value;
}

/** Calcula bytes UTF-8 sin depender del TextEncoder del host; los sustitutos aislados se cuentan como U+FFFD. */
function requireInteger(value: unknown, label: string, minimum = 0, maximum = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(label + " debe ser un entero dentro del intervalo permitido.");
  }
  return value;
}

function requireSha256(value: unknown, label: string): string {
  const digest = requireString(value, label, 64);
  if (!/^[a-f0-9]{64}$/iu.test(digest)) throw new TypeError(label + " debe ser SHA-256 hexadecimal de 64 caracteres.");
  return digest.toLowerCase();
}

function requireUtcDate(value: unknown, label: string): string {
  const date = requireString(value, label, 40);
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?Z$/u.exec(date);
  if (!match) {
    throw new TypeError(label + " debe ser una fecha ISO 8601 UTC terminada en Z.");
  }
  const timestamp = Date.parse(date);
  const canonical = Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
  const expected = match[1] + "." + (match[2] ?? "").padEnd(3, "0") + "Z";
  if (canonical !== expected) {
    throw new TypeError(label + " debe representar una fecha y hora UTC reales, sin normalización de calendario.");
  }
  return date;
}
function requireLanguage(value: unknown, label: string): NarrativeLanguageCode {
  if (typeof value !== "string" || !LANGUAGE_CODES.includes(value as NarrativeLanguageCode)) {
    throw new TypeError(label + " no pertenece al catálogo canónico de 30 idiomas.");
  }
  return value as NarrativeLanguageCode;
}

function languageForTag(tag: string): NarrativeLanguageCode {
  const base = tag.split("-")[0]!.toLowerCase();
  if (base === "nb" || base === "nn") return "no";
  if (!LANGUAGE_CODES.includes(base as NarrativeLanguageCode)) {
    throw new TypeError("languageTag no pertenece al catálogo canónico ni a las variantes noruegas admitidas.");
  }
  return base as NarrativeLanguageCode;
}

function requireLanguageTag(value: unknown, language: NarrativeLanguageCode): string {
  const tag = requireString(value, "languageTag", 64);
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag) || languageForTag(tag) !== language) {
    throw new TypeError("languageTag debe ser un tag BCP 47 conservador compatible con language; nb/nn se agrupan bajo no.");
  }
  return tag;
}

function requireScriptTag(value: unknown): string {
  const tag = requireString(value, "scriptTag", 4);
  if (!/^[A-Z][a-z]{3}$/u.test(tag)) throw new TypeError("scriptTag debe usar la forma ISO 15924 de cuatro caracteres.");
  return tag;
}

function requireDirection(value: unknown, label: string): "ltr" | "rtl" {
  if (value !== "ltr" && value !== "rtl") throw new TypeError(label + " debe ser ltr o rtl.");
  return value;
}

function requirePartition(value: unknown): SourceAcquisitionPartition {
  if (value !== "development" && value !== "validation" && value !== "test") {
    throw new TypeError("partition debe ser development, validation o test.");
  }
  return value;
}

function createEmptyFamilyCounts(): Record<SourceAcquisitionFamily, number> {
  return {
    "unicode-scalar": 0,
    "script-run": 0,
    grapheme: 0,
    line: 0,
    paragraph: 0,
    "sentence-candidate": 0,
    "line-break": 0,
    "blank-line": 0,
    "whitespace-gap": 0,
    "text-unit": 0,
    "eojeol-candidate": 0,
    "quote-span": 0,
    "quote-open": 0,
    "quote-delimiter": 0,
    "numeric-sequence": 0,
    "punctuation-mark": 0
  };
}

function countFamilies(
  result: ReturnType<typeof observeNarrativeSourceSurface>
): Record<SourceAcquisitionFamily, number> {
  return {
    "unicode-scalar": result.observations.length,
    "script-run": result.scriptRuns.length,
    grapheme: result.graphemeSegmentation.clusters.length,
    line: result.sourceStructure.lines.length,
    paragraph: result.sourceStructure.paragraphs.length,
    "sentence-candidate": result.sourceStructure.sentenceCandidates.length,
    "line-break": result.sourceStructure.lineBreaks.length,
    "blank-line": result.sourceStructure.blankLines.length,
    "whitespace-gap": result.sourceStructure.whitespaceGaps.length,
    "text-unit": result.textUnits.units.length,
    "eojeol-candidate": result.textUnits.eojeolCandidates.length,
    "quote-span": result.quoteBoundaries.quotedSpans.length,
    "quote-open": result.quoteBoundaries.openCandidates.length,
    "quote-delimiter": result.quoteBoundaries.delimiters.length,
    "numeric-sequence": result.numericSequences.candidates.length,
    "punctuation-mark": result.punctuation.marks.length
  };
}

function findPartialFamilies(
  result: ReturnType<typeof observeNarrativeSourceSurface>,
  textLength: number
): readonly SourceAcquisitionFamily[] {
  const partial = new Set<SourceAcquisitionFamily>();
  if (result.counts.utf16Units !== textLength) {
    partial.add("unicode-scalar");
    partial.add("script-run");
  }
  if (result.graphemeSegmentation.status === "partial") partial.add("grapheme");
  if (result.sourceStructure.status === "partial") {
    partial.add("line");
    partial.add("paragraph");
    partial.add("sentence-candidate");
    partial.add("line-break");
    partial.add("blank-line");
    partial.add("whitespace-gap");
  }
  if (result.textUnits.status === "partial") {
    partial.add("text-unit");
    partial.add("eojeol-candidate");
  }
  if (result.quoteBoundaries.status === "partial") {
    partial.add("quote-span");
    partial.add("quote-open");
    partial.add("quote-delimiter");
  }
  if (result.numericSequences.status === "partial") partial.add("numeric-sequence");
  if (result.punctuation.status === "partial") partial.add("punctuation-mark");
  return Object.freeze(SOURCE_ACQUISITION_BATCH_FAMILIES.filter(family => partial.has(family)));
}

function validateSnapshot(
  value: unknown,
  projectId: string,
  label: string
): NarrativeSourceSnapshot {
  const record = readRecord(value, label);
  assertExactKeys(
    record,
    ["projectId", "documentId", "revision", "language", "text", "sourceFormat"],
    ["title"],
    label
  );
  if (requireString(record.projectId, label + ".projectId", 256) !== projectId) {
    throw new Error(label + " pertenece a otro proyecto.");
  }
  requireString(record.documentId, label + ".documentId", 256);
  requireInteger(record.revision, label + ".revision");
  requireLanguage(record.language, label + ".language");
  if (typeof record.text !== "string" || record.text.length > MAX_TEXT_UNITS_PER_DOCUMENT) {
    throw new RangeError(label + ".text supera el límite de 2.000.000 unidades UTF-16.");
  }
  if (record.text.length === 0) throw new Error(label + ".text está vacío y no puede acreditar un documento original.");
  const formats = ["txt", "md", "epub", "pdf", "docx", "html", "unknown"];
  if (typeof record.sourceFormat !== "string" || !formats.includes(record.sourceFormat)) {
    throw new TypeError(label + ".sourceFormat no es compatible.");
  }
  if (Object.hasOwn(record, "title") &&
      (typeof record.title !== "string" || record.title.length > 500)) {
    throw new TypeError(label + ".title no es válido.");
  }
  return Object.freeze({
    projectId,
    documentId: record.documentId as string,
    revision: record.revision as number,
    language: record.language as NarrativeLanguageCode,
    ...(record.title === undefined ? {} : { title: record.title as string }),
    text: record.text,
    sourceFormat: record.sourceFormat as NarrativeSourceSnapshot["sourceFormat"]
  });
}

function validateEvidence(value: unknown, text: string, label: string): SourceAcquisitionBatchEvidence {
  const record = readRecord(value, label);
  assertExactKeys(record, [
    "sourceResourceId", "sourceSha256", "sourceByteLength", "canonicalTextSha256",
    "canonicalTextByteLength", "origin", "creatorReference", "sourceReference", "genreId",
    "partition", "rightsGrantReference", "rightsReviewReference", "rightsReviewStatus",
    "privacyReviewReference", "privacyReviewStatus", "originalityDeclarationReference",
    "originalityStatus", "humanAuthorshipDeclarationReference", "humanAuthorshipStatus",
    "linguisticReviewReference", "linguisticReviewStatus",
    "reviewerReferences", "reviewedAt", "scriptTag", "direction"
  ], [], label);

  const origin = record.origin;
  if (origin !== "project-created") {
    throw new TypeError(label + ".origin debe ser project-created; se rechaza material encargado o de terceros.");
  }
  if (record.rightsReviewStatus !== "approved" || record.privacyReviewStatus !== "approved" ||
      record.originalityStatus !== "declared-original" || record.humanAuthorshipStatus !== "human-authored" ||
      record.linguisticReviewStatus !== "approved") {
    throw new Error(label + " no acredita declaraciones aprobadas de derechos, privacidad, originalidad y revisión lingüística.");
  }
  const sourceByteLength = requireInteger(record.sourceByteLength, label + ".sourceByteLength", 1);
  const canonicalTextByteLength = requireInteger(record.canonicalTextByteLength, label + ".canonicalTextByteLength", 0);
  if (canonicalTextByteLength !== utf8ByteLength(text)) {
    throw new Error(label + ".canonicalTextByteLength no coincide con los bytes UTF-8 del snapshot.");
  }
  const canonicalTextSha256 = requireSha256(record.canonicalTextSha256, label + ".canonicalTextSha256");
  if (canonicalTextSha256 !== sha256Utf8(text)) {
    throw new Error(label + ".canonicalTextSha256 no coincide con el contenido UTF-8 del snapshot.");
  }
  const reviewerReferences = readArray(record.reviewerReferences, label + ".reviewerReferences", 16)
    .map((item, index) => requireString(item, label + ".reviewerReferences[" + index + "]", 256));
  if (reviewerReferences.length < 2 || new Set(reviewerReferences).size !== reviewerReferences.length) {
    throw new Error(label + " requiere al menos dos referencias distintas de revisores.");
  }
  const creatorReference = requireString(record.creatorReference, label + ".creatorReference", 256);
  if (reviewerReferences.includes(creatorReference)) {
    throw new Error(label + " no permite que el creador figure como su propio revisor.");
  }

  return Object.freeze({
    sourceResourceId: requireString(record.sourceResourceId, label + ".sourceResourceId", 256),
    sourceSha256: requireSha256(record.sourceSha256, label + ".sourceSha256"),
    sourceByteLength,
    canonicalTextSha256,
    canonicalTextByteLength,
    origin,
    creatorReference,
    sourceReference: requireString(record.sourceReference, label + ".sourceReference", 256),
    genreId: requireString(record.genreId, label + ".genreId", 128),
    partition: requirePartition(record.partition),
    rightsGrantReference: requireString(record.rightsGrantReference, label + ".rightsGrantReference", 512),
    rightsReviewReference: requireString(record.rightsReviewReference, label + ".rightsReviewReference", 512),
    rightsReviewStatus: "approved",
    privacyReviewReference: requireString(record.privacyReviewReference, label + ".privacyReviewReference", 512),
    privacyReviewStatus: "approved",
    originalityDeclarationReference: requireString(record.originalityDeclarationReference, label + ".originalityDeclarationReference", 512),
    originalityStatus: "declared-original",
    humanAuthorshipDeclarationReference: requireString(record.humanAuthorshipDeclarationReference, label + ".humanAuthorshipDeclarationReference", 512),
    humanAuthorshipStatus: "human-authored",
    linguisticReviewReference: requireString(record.linguisticReviewReference, label + ".linguisticReviewReference", 512),
    linguisticReviewStatus: "approved",
    reviewerReferences: Object.freeze(reviewerReferences),
    reviewedAt: requireUtcDate(record.reviewedAt, label + ".reviewedAt"),
    scriptTag: requireScriptTag(record.scriptTag),
    direction: requireDirection(record.direction, label + ".direction")
  });
}

function buildNotReceivedVariantCoverage(
  language: NarrativeLanguageCode,
  languageTag: string
): SourceAcquisitionBatchVariantCoverage {
  const missing = [
    "No se recibió ningún documento para esta variante.",
    "Se requieren al menos " + MIN_SOURCE_ACQUISITION_DOCUMENTS_PER_VARIANT + " documentos completos.",
    "Se requieren al menos " + MIN_SOURCE_ACQUISITION_SOURCES_PER_VARIANT + " referencias de fuente distintas.",
    "Se requieren al menos " + MIN_SOURCE_ACQUISITION_CREATORS_PER_VARIANT + " creadores distintos.",
    "Se requieren al menos " + MIN_SOURCE_ACQUISITION_GENRES_PER_VARIANT + " géneros/registros.",
    "Faltan las particiones development, validation y test."
  ];
  return Object.freeze({
    language,
    languageTag,
    status: "not-received",
    documentCount: 0,
    distinctSourceReferenceCount: 0,
    distinctCreatorReferenceCount: 0,
    distinctGenreCount: 0,
    partitions: Object.freeze([]),
    scriptTags: Object.freeze([]),
    directions: Object.freeze([]),
    resourceIds: Object.freeze([]),
    meetsMinimumCorpusStructure: false,
    readyForGoldAnnotation: false,
    missingRequirements: Object.freeze(missing),
    familyMetrics: buildFamilyMetrics([]),
    profileFitStatusCounts: Object.freeze({ consistent: 0, mixed: 0, mismatch: 0, unverifiable: 0, partial: 0 }),
    scriptTagFitStatusCounts: Object.freeze({ consistent: 0, mixed: 0, mismatch: 0, unverifiable: 0, "unsupported-tag": 0, partial: 0 }),
    variantAssessmentStatusCounts: Object.freeze({ consistent: 0, mismatch: 0, mixed: 0, unverifiable: 0, "not-applicable": 0, "not-profiled": 0 })
  });
}

function validateBatchDocument(
  value: unknown,
  projectId: string,
  label: string
): ValidatedBatchDocument {
  const record = readRecord(value, label);
  assertExactKeys(record, ["snapshot", "languageTag", "evidence"], [], label);
  const snapshot = validateSnapshot(record.snapshot, projectId, label + ".snapshot");
  const languageTag = requireLanguageTag(record.languageTag, snapshot.language);
  const evidence = validateEvidence(record.evidence, snapshot.text, label + ".evidence");
  return Object.freeze({ snapshot, languageTag, evidence });
}

function validateOptions(value: unknown): {
  readonly maxDocuments: number;
  readonly maxTotalTextUnits: number;
  readonly maxCodePoints: number;
  readonly maxNumericCandidates: number;
  readonly maxPunctuationMarks: number;
} {
  const record = readRecord(value, "options");
  assertExactKeys(record, [], ["maxDocuments", "maxTotalTextUnits", "maxCodePoints", "maxNumericCandidates", "maxPunctuationMarks"], "options");
  return Object.freeze({
    maxDocuments: Object.hasOwn(record, "maxDocuments")
      ? requireInteger(record.maxDocuments, "options.maxDocuments", 1, MAX_SOURCE_ACQUISITION_BATCH_DOCUMENTS)
      : DEFAULT_SOURCE_ACQUISITION_BATCH_DOCUMENTS,
    maxTotalTextUnits: Object.hasOwn(record, "maxTotalTextUnits")
      ? requireInteger(record.maxTotalTextUnits, "options.maxTotalTextUnits", 1, MAX_SOURCE_ACQUISITION_BATCH_TEXT_UNITS)
      : DEFAULT_SOURCE_ACQUISITION_BATCH_TEXT_UNITS,
    maxCodePoints: Object.hasOwn(record, "maxCodePoints")
      ? requireInteger(record.maxCodePoints, "options.maxCodePoints", 1, MAX_CODE_POINTS)
      : DEFAULT_MAX_CODE_POINTS,
    maxNumericCandidates: Object.hasOwn(record, "maxNumericCandidates")
      ? requireInteger(record.maxNumericCandidates, "options.maxNumericCandidates", 1, MAX_NUMERIC_CANDIDATES)
      : DEFAULT_MAX_NUMERIC_CANDIDATES,
    maxPunctuationMarks: Object.hasOwn(record, "maxPunctuationMarks")
      ? requireInteger(record.maxPunctuationMarks, "options.maxPunctuationMarks", 1, MAX_SOURCE_PUNCTUATION_MARKS)
      : DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS
  });
}

function buildFamilyMetrics(
  documents: readonly ObservedBatchDocument[]
): readonly SourceAcquisitionBatchFamilyMetrics[] {
  return Object.freeze(SOURCE_ACQUISITION_BATCH_FAMILIES.map(family => {
    let observedCount = 0;
    let completeDocumentCount = 0;
    let partialDocumentCount = 0;
    for (const document of documents) {
      observedCount += document.familyCounts[family];
      if (document.partialFamilies.includes(family)) partialDocumentCount += 1;
      else completeDocumentCount += 1;
    }
    return Object.freeze({
      family,
      documentCount: documents.length,
      completeDocumentCount,
      partialDocumentCount,
      observedCount,
      status: documents.length === 0 ? "not-evaluated" as const :
        partialDocumentCount > 0 ? "partial" as const : "complete" as const
    });
  }));
}

function buildVariantCoverage(
  language: NarrativeLanguageCode,
  languageTag: string,
  documents: readonly ObservedBatchDocument[]
): SourceAcquisitionBatchVariantCoverage {
  const sources = new Set(documents.map(item => item.input.evidence.sourceReference));
  const creators = new Set(documents.map(item => item.input.evidence.creatorReference));
  const genres = new Set(documents.map(item => item.input.evidence.genreId));
  const partitions = [...new Set(documents.map(item => item.input.evidence.partition))].sort() as SourceAcquisitionPartition[];
  const scriptTags = [...new Set(documents.map(item => item.input.evidence.scriptTag))].sort();
  const directions = [...new Set(documents.map(item => item.input.evidence.direction))].sort() as Array<"ltr" | "rtl">;
  const resourceIds = [...new Set(documents.map(item => item.input.evidence.sourceResourceId))].sort();
  const missing: string[] = [];
  const profileFitStatusCounts: Record<SourceLanguageFitResult["status"], number> = {
    consistent: 0, mixed: 0, mismatch: 0, unverifiable: 0, partial: 0
  };
  const scriptTagFitStatusCounts: Record<SourceScriptTagFitStatus, number> = {
    consistent: 0, mixed: 0, mismatch: 0, unverifiable: 0, "unsupported-tag": 0, partial: 0
  };
  const variantAssessmentStatusCounts: Record<SourceLanguageVariantAssessment["status"], number> = {
    consistent: 0, mismatch: 0, mixed: 0, unverifiable: 0, "not-applicable": 0, "not-profiled": 0
  };
  for (const document of documents) {
    profileFitStatusCounts[document.languageFit.status] += 1;
    scriptTagFitStatusCounts[document.scriptTagFit.status] += 1;
    variantAssessmentStatusCounts[document.languageVariantAssessment.status] += 1;
    if (document.scriptTagFit.status !== "consistent") {
      missing.push("Revisión requerida para " + document.input.snapshot.documentId + ": scriptTag " + document.scriptTagFit.declaredScriptTag + " no coincide (" + document.scriptTagFit.status + ").");
    }
    if (document.languageFit.status !== "consistent") {
      missing.push("Revisión requerida para " + document.input.snapshot.documentId + ": ajuste de perfil " + document.languageFit.status + ".");
    }
    const variantAssessment = document.languageVariantAssessment;
    if (variantAssessment.profile.expectedChineseOrthography !== null && variantAssessment.status !== "consistent") {
      missing.push("Revisión requerida para " + document.input.snapshot.documentId + ": evidencia de variante " + languageTag + " " + variantAssessment.status + " (pares de contraste distintos: " + variantAssessment.distinctContrastPairCount + ").");
    }
  }
  if (documents.length < MIN_SOURCE_ACQUISITION_DOCUMENTS_PER_VARIANT) {
    missing.push("Se requieren al menos " + MIN_SOURCE_ACQUISITION_DOCUMENTS_PER_VARIANT + " documentos completos.");
  }
  if (sources.size < MIN_SOURCE_ACQUISITION_SOURCES_PER_VARIANT) {
    missing.push("Se requieren al menos " + MIN_SOURCE_ACQUISITION_SOURCES_PER_VARIANT + " referencias de fuente distintas.");
  }
  if (creators.size < MIN_SOURCE_ACQUISITION_CREATORS_PER_VARIANT) {
    missing.push("Se requieren al menos " + MIN_SOURCE_ACQUISITION_CREATORS_PER_VARIANT + " creadores distintos.");
  }
  if (genres.size < MIN_SOURCE_ACQUISITION_GENRES_PER_VARIANT) {
    missing.push("Se requieren al menos " + MIN_SOURCE_ACQUISITION_GENRES_PER_VARIANT + " géneros/registros.");
  }
  for (const partition of ["development", "validation", "test"] as const) {
    if (!partitions.includes(partition)) missing.push("Falta la partición " + partition + ".");
  }
  const extractionComplete = documents.every(item => item.extractionStatus === "complete");
  if (!extractionComplete) missing.push("Uno o más documentos tienen extracción parcial.");
  const meetsMinimumCorpusStructure = missing.length === 0;
  return Object.freeze({
    language,
    languageTag,
    status: extractionComplete && missing.length === 0 ? "observed" : "partial",
    documentCount: documents.length,
    distinctSourceReferenceCount: sources.size,
    distinctCreatorReferenceCount: creators.size,
    distinctGenreCount: genres.size,
    partitions: Object.freeze(partitions),
    scriptTags: Object.freeze(scriptTags),
    directions: Object.freeze(directions),
    resourceIds: Object.freeze(resourceIds),
    meetsMinimumCorpusStructure,
    readyForGoldAnnotation: meetsMinimumCorpusStructure,
    missingRequirements: Object.freeze(missing),
    familyMetrics: buildFamilyMetrics(documents),
    profileFitStatusCounts: Object.freeze({ ...profileFitStatusCounts }),
    scriptTagFitStatusCounts: Object.freeze({ ...scriptTagFitStatusCounts }),
    variantAssessmentStatusCounts: Object.freeze({ ...variantAssessmentStatusCounts })
  });
}

/**
 * Procesa un lote de documentos originales cuya procedencia y aprobaciones
 * vienen declaradas por Área 1. No autentica esas declaraciones ni sustituye
 * el evaluador gold; produce observaciones y recibos sin conservar el texto.
 */
export function observeSourceAcquisitionBatch(
  inputValue: unknown,
  optionsValue: unknown = {}
): SourceAcquisitionBatchResult {
  const input = readRecord(inputValue, "input");
  assertExactKeys(input, ["projectId", "targetVariantTags", "documents"], [], "input");
  const projectId = requireString(input.projectId, "input.projectId", 256);
  const options = validateOptions(optionsValue);
  const rawTargetTags = readArray(input.targetVariantTags, "input.targetVariantTags", 500)
    .map((item, index) => requireString(item, "input.targetVariantTags[" + index + "]", 64));
  if (rawTargetTags.length === 0) throw new Error("input.targetVariantTags no puede estar vacío.");
  const targetVariants = new Map<string, { language: NarrativeLanguageCode; languageTag: string }>();
  for (const rawTag of rawTargetTags) {
    if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(rawTag)) {
      throw new TypeError("Un targetVariantTag no tiene forma BCP 47 conservadora: " + rawTag + ".");
    }
    const language = languageForTag(rawTag);
    const key = rawTag.toLowerCase();
    if (targetVariants.has(key)) throw new Error("input.targetVariantTags contiene variantes duplicadas.");
    targetVariants.set(key, { language, languageTag: rawTag });
  }
  const coveredLanguages = new Set([...targetVariants.values()].map(item => item.language));
  if (coveredLanguages.size !== LANGUAGE_CODES.length) {
    throw new Error("targetVariantTags debe incluir al menos una variante objetivo para cada uno de los 30 idiomas.");
  }
  const validated: ValidatedBatchDocument[] = [];
  const rawDocuments = readArray(input.documents, "input.documents", options.maxDocuments);
  const documentIds = new Set<string>();
  const sourcePartitions = new Map<string, SourceAcquisitionPartition>();
  let totalTextUnits = 0;

  for (let index = 0; index < rawDocuments.length; index += 1) {
    const document = validateBatchDocument(rawDocuments[index], projectId, "input.documents[" + index + "]");
    if (!targetVariants.has(document.languageTag.toLowerCase())) {
      throw new Error("La variante " + document.languageTag + " no pertenece al catálogo targetVariantTags recibido de Área 1.");
    }
    const id = document.snapshot.documentId;
    if (documentIds.has(id)) throw new Error("El lote contiene documentIds duplicados.");
    documentIds.add(id);
    const previousPartition = sourcePartitions.get(document.evidence.sourceReference);
    if (previousPartition && previousPartition !== document.evidence.partition) {
      throw new Error("Una misma sourceReference no puede cruzar particiones train/dev/test.");
    }
    sourcePartitions.set(document.evidence.sourceReference, document.evidence.partition);
    totalTextUnits += document.snapshot.text.length;
    if (totalTextUnits > options.maxTotalTextUnits) {
      throw new RangeError("El lote supera maxTotalTextUnits; no se publicó ningún informe parcial.");
    }
    validated.push(document);
  }

  const observed: ObservedBatchDocument[] = validated.map(document => {
    const extraction = observeNarrativeSourceSurface(document.snapshot, {
      maxCodePoints: options.maxCodePoints,
      maxNumericCandidates: options.maxNumericCandidates,
      maxPunctuationMarks: options.maxPunctuationMarks
    });
    const familyCounts = Object.freeze(countFamilies(extraction));
    const partialFamilies = findPartialFamilies(extraction, document.snapshot.text.length);
    return Object.freeze({
      input: document,
      familyCounts,
      partialFamilies,
      languageFit: extraction.languageFit,
      scriptTagFit: assessDeclaredSourceScriptTagFit(document.evidence.scriptTag, extraction.observations, extraction.status === "complete"),
      languageVariantAssessment: assessSourceLanguageVariant(document.snapshot.language, document.languageTag, document.snapshot.text),
      extractionStatus: extraction.status,
      processedTextUnits: extraction.processedTextUnits,
      warningCount: extraction.warnings.length,
      omissionCount: extraction.omissions.length
    });
  });

  const variants = new Map<string, VariantAccumulator>();
  for (const document of observed) {
    const key = document.input.languageTag.toLowerCase();
    let group = variants.get(key);
    if (!group) {
      group = {
        language: document.input.snapshot.language,
        languageTag: document.input.languageTag,
        documents: []
      };
      variants.set(key, group);
    }
    group.documents.push(document);
  }

  const variantCoverage = [...targetVariants.values()].map(target => {
    const group = variants.get(target.languageTag.toLowerCase());
    return group
      ? buildVariantCoverage(group.language, group.languageTag, group.documents)
      : buildNotReceivedVariantCoverage(target.language, target.languageTag);
  }).sort((a, b) => a.language < b.language ? -1 :
    a.language > b.language ? 1 : a.languageTag < b.languageTag ? -1 :
    a.languageTag > b.languageTag ? 1 : 0);

  const languageCoverage: SourceAcquisitionBatchLanguageCoverage[] = LANGUAGE_CODES.map(language => {
    const languageDocuments = observed.filter(item => item.input.snapshot.language === language);
    const variantsForLanguage = variantCoverage.filter(item => item.language === language);
    const missingVariants = variantsForLanguage.filter(item => item.status === "not-received").map(item => item.languageTag);
    const partialVariants = variantsForLanguage.filter(item => item.status === "partial").map(item => item.languageTag);
    const readyVariants = variantsForLanguage.filter(item => item.meetsMinimumCorpusStructure).length;
    const languageStatus: SourceAcquisitionBatchLanguageCoverage["status"] =
      languageDocuments.length === 0 ? "not-received" :
      missingVariants.length > 0 || partialVariants.length > 0 ? "partial" : "observed";
    return Object.freeze({
      language,
      status: languageStatus,
      documentCount: languageDocuments.length,
      targetVariants: Object.freeze(variantsForLanguage.map(item => item.languageTag)),
      missingVariants: Object.freeze(missingVariants),
      variants: Object.freeze([...new Set(languageDocuments.map(item => item.input.languageTag))].sort()),
      partialVariants: Object.freeze(partialVariants),
      variantsMeetingMinimumCorpus: readyVariants
    });
  });

  const documentReceipts: SourceAcquisitionBatchDocumentReceipt[] = observed.map(document =>
    Object.freeze({
      projectId,
      documentId: document.input.snapshot.documentId,
      revision: document.input.snapshot.revision,
      language: document.input.snapshot.language,
      languageTag: document.input.languageTag,
      sourceResourceId: document.input.evidence.sourceResourceId,
      sourceSha256: document.input.evidence.sourceSha256,
      canonicalTextSha256: document.input.evidence.canonicalTextSha256,
      partition: document.input.evidence.partition,
      scriptTag: document.input.evidence.scriptTag,
      direction: document.input.evidence.direction,
      languageFit: document.languageFit,
      scriptTagFit: document.scriptTagFit,
      languageVariantAssessment: document.languageVariantAssessment,
      extractionStatus: document.extractionStatus,
      processedTextUnits: document.processedTextUnits,
      familyCounts: document.familyCounts,
      partialFamilies: document.partialFamilies,
      warningCount: document.warningCount,
      omissionCount: document.omissionCount
    })
  );

  const anyPartial = observed.some(item => item.extractionStatus === "partial");
  const anyProfileFitNeedsReview = observed.some(item => item.languageFit.status !== "consistent" || item.scriptTagFit.status !== "consistent");
  const anyVariantAssessmentNeedsReview = observed.some(item =>
    item.languageVariantAssessment.profile.expectedChineseOrthography !== null &&
    item.languageVariantAssessment.status !== "consistent"
  );
  return Object.freeze({
    intake: "narrative-intelligence/source-acquisition-batch",
    version: SOURCE_ACQUISITION_BATCH_VERSION,
    sourceSurfaceVersion: SOURCE_SURFACE_OBSERVATIONS_VERSION,
    projectId,
    status: observed.length === 0 ? "empty" :
      anyPartial || anyProfileFitNeedsReview || anyVariantAssessmentNeedsReview || !variantCoverage.every(item => item.meetsMinimumCorpusStructure) ? "partial" : "complete",
    documentCount: observed.length,
    expectedVariantCount: targetVariants.size,
    totalTextUnits,
    variantCoverage: Object.freeze(variantCoverage),
    languageCoverage: Object.freeze(languageCoverage),
    documents: Object.freeze(documentReceipts),
    evidenceAssurance: "caller-attested-not-authenticated",
    gateEffect: "none",
    warnings: Object.freeze([
      "El lote solo procesa snapshots con referencias de derechos, privacidad, originalidad y revisión declaradas; Área 2 no autentica contratos, identidades ni competencia de revisores.",
      "sourceSha256 y canonicalTextSha256 se validan por formato; el ingreso del recurso debe verificar sus bytes y hash antes de esta observación. canonicalTextByteLength sí se contrasta con UTF-8 del snapshot recibido.",
      "observed significa que el extractor produjo observaciones para los documentos recibidos; no significa precisión lingüística, corpus representativo ni validación gold.",
      "readyForGoldAnnotation solo indica que una variante alcanza mínimos estructurales, extracción completa y perfil de escritura consistente; no equivale a anotación gold ni abre G-EXTRACT-30.",
      "languageFit compara la escritura y dirección observadas con el perfil del idioma base. scriptTagFit compara el tag ISO 15924 declarado con las letras observadas. mixed, mismatch, unverifiable, unsupported-tag o partial exigen revisión y bloquean readyForGoldAnnotation; no se corrige ni descarta el texto automáticamente.",
      "languageVariantAssessment es una señal diagnóstica limitada, no una validación dialectal completa. En esta versión solo hay contraste ortográfico acotado para zh-Hans/zh-Hant; exige al menos dos pares distintos. Los tags regionales sin reglas siguen not-profiled y no se certifican por heredar el perfil base.",
      ...observed.filter(item => item.scriptTagFit.status !== "consistent").map(item => item.input.snapshot.documentId + ": scriptTag " + item.scriptTagFit.declaredScriptTag + " " + item.scriptTagFit.status + "."),
      ...observed.filter(item => item.languageFit.status !== "consistent")
        .map(item => item.input.snapshot.documentId + ": ajuste de perfil " + item.languageFit.status + " (" + item.languageFit.profileId + ")."),
      ...observed.filter(item => item.languageVariantAssessment.profile.expectedChineseOrthography !== null && item.languageVariantAssessment.status !== "consistent")
        .map(item => item.input.snapshot.documentId + ": variante " + item.input.languageTag + " " + item.languageVariantAssessment.status + " (" + item.languageVariantAssessment.distinctContrastPairCount + " pares distintos).")
    ]),
    omissions: Object.freeze(observed.length === 0
      ? ["No se recibieron documentos; las 30 filas de languageCoverage y todas las variantes objetivo permanecen not-received."]
      : [
          ...variantCoverage.filter(item => item.status === "not-received")
            .map(item => "No se recibió ningún documento para " + item.languageTag + "."),
          ...variantCoverage.filter(item => item.status === "partial")
            .map(item => item.languageTag + " no alcanza todavía el mínimo estructural o tiene extracción parcial."),
          ...(anyPartial ? ["Una o más capas alcanzaron un presupuesto; consulte los recibos y partialFamilies por documento/variante."] : [])
        ])
  });
}


/* DATA-14.2 — Atestaciones propias firmadas con Ed25519.
 * Las firmas autentican la posesión de una clave inscrita en el trust store del
 * proyecto; no prueban por sí solas identidad civil ni competencia profesional.
 */
export type SourceAcquisitionAttestationRole = "creator" | "reviewer";

export interface SourceAcquisitionAttestation {
  readonly keyId: string;
  readonly signerReference: string;
  readonly role: SourceAcquisitionAttestationRole;
  readonly algorithm: "Ed25519";
  readonly signatureBase64: string;
}

export interface SourceAcquisitionTrustedKey {
  readonly keyId: string;
  readonly signerReference: string;
  readonly algorithm: "Ed25519";
  readonly publicKeyPem: string;
  readonly roles: readonly SourceAcquisitionAttestationRole[];
  readonly status: "active" | "revoked";
}

export interface SourceAcquisitionTrustStore {
  readonly version: "1";
  readonly projectId: string;
  readonly keys: readonly SourceAcquisitionTrustedKey[];
}

export interface SourceAcquisitionVerifiedBatchResult
  extends Omit<SourceAcquisitionBatchResult, "evidenceAssurance"> {
  readonly evidenceAssurance: "first-party-ed25519-signatures-verified";
  readonly authenticatedDocumentCount: number;
  readonly authenticatedSignerCount: number;
  readonly trustStoreVersion: "1";
}

interface ValidatedTrustedKey {
  readonly keyId: string;
  readonly signerReference: string;
  readonly roles: readonly SourceAcquisitionAttestationRole[];
  readonly status: "active" | "revoked";
  readonly publicKey: KeyObject;
}

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function encodeBase64(bytes: Uint8Array): string {
  let output = "";
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index]!;
    const hasSecond = index + 1 < bytes.length;
    const hasThird = index + 2 < bytes.length;
    const second = hasSecond ? bytes[index + 1]! : 0;
    const third = hasThird ? bytes[index + 2]! : 0;
    const combined = (first << 16) | (second << 8) | third;
    output += BASE64_ALPHABET[(combined >>> 18) & 63]!;
    output += BASE64_ALPHABET[(combined >>> 12) & 63]!;
    output += hasSecond ? BASE64_ALPHABET[(combined >>> 6) & 63]! : "=";
    output += hasThird ? BASE64_ALPHABET[combined & 63]! : "=";
  }
  return output;
}

function decodeBase64(value: string, label: string): Uint8Array {
  if (value.length === 0 || value.length > 128 || value.length % 4 !== 0 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(value)) {
    throw new TypeError(label + " debe ser Base64 canónico.");
  }
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  const output = new Uint8Array((value.length / 4) * 3 - padding);
  let offset = 0;
  for (let index = 0; index < value.length; index += 4) {
    const a = BASE64_ALPHABET.indexOf(value[index]!);
    const b = BASE64_ALPHABET.indexOf(value[index + 1]!);
    const c = value[index + 2] === "=" ? 0 : BASE64_ALPHABET.indexOf(value[index + 2]!);
    const d = value[index + 3] === "=" ? 0 : BASE64_ALPHABET.indexOf(value[index + 3]!);
    const combined = (a << 18) | (b << 12) | (c << 6) | d;
    if (offset < output.length) output[offset++] = (combined >>> 16) & 0xff;
    if (offset < output.length) output[offset++] = (combined >>> 8) & 0xff;
    if (offset < output.length) output[offset++] = combined & 0xff;
  }
  if (encodeBase64(output) !== value) throw new TypeError(label + " no tiene una codificación Base64 canónica.");
  return output;
}

function validateSignableDocument(value: unknown, label: string): ValidatedBatchDocument {
  const record = readRecord(value, label);
  assertExactKeys(record, ["snapshot", "languageTag", "evidence"], [], label);
  const rawSnapshot = readRecord(record.snapshot, label + ".snapshot");
  const projectId = requireString(rawSnapshot.projectId, label + ".snapshot.projectId", 256);
  return validateBatchDocument(record, projectId, label);
}

function buildSourceAcquisitionAttestationPayload(document: ValidatedBatchDocument): string {
  const snapshot = document.snapshot;
  const evidence = document.evidence;
  return JSON.stringify({
    schema: "motor-literario/source-acquisition-attestation/v1",
    projectId: snapshot.projectId,
    document: {
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      language: snapshot.language,
      languageTag: document.languageTag,
      title: snapshot.title ?? null,
      sourceFormat: snapshot.sourceFormat,
      canonicalTextSha256: evidence.canonicalTextSha256,
      canonicalTextByteLength: evidence.canonicalTextByteLength
    },
    evidence: {
      sourceResourceId: evidence.sourceResourceId,
      sourceSha256: evidence.sourceSha256,
      sourceByteLength: evidence.sourceByteLength,
      canonicalTextSha256: evidence.canonicalTextSha256,
      canonicalTextByteLength: evidence.canonicalTextByteLength,
      origin: evidence.origin,
      creatorReference: evidence.creatorReference,
      sourceReference: evidence.sourceReference,
      genreId: evidence.genreId,
      partition: evidence.partition,
      rightsGrantReference: evidence.rightsGrantReference,
      rightsReviewReference: evidence.rightsReviewReference,
      rightsReviewStatus: evidence.rightsReviewStatus,
      privacyReviewReference: evidence.privacyReviewReference,
      privacyReviewStatus: evidence.privacyReviewStatus,
      originalityDeclarationReference: evidence.originalityDeclarationReference,
      originalityStatus: evidence.originalityStatus,
      humanAuthorshipDeclarationReference: evidence.humanAuthorshipDeclarationReference,
      humanAuthorshipStatus: evidence.humanAuthorshipStatus,
      linguisticReviewReference: evidence.linguisticReviewReference,
      linguisticReviewStatus: evidence.linguisticReviewStatus,
      reviewerReferences: evidence.reviewerReferences,
      reviewedAt: evidence.reviewedAt,
      scriptTag: evidence.scriptTag,
      direction: evidence.direction
    }
  });
}

/** Devuelve el payload UTF-8 canónico que deben firmar creador y revisores. */
export function createSourceAcquisitionAttestationPayload(documentValue: unknown): string {
  return buildSourceAcquisitionAttestationPayload(
    validateSignableDocument(documentValue, "document")
  );
}

/**
 * Firma una declaración de documento con una clave privada Ed25519.
 * La clave privada solo se recibe en memoria y nunca se incluye en la salida.
 */
export function signSourceAcquisitionBatchDocument(
  documentValue: unknown,
  signerReferenceValue: unknown,
  keyIdValue: unknown,
  roleValue: unknown,
  privateKeyPemValue: unknown
): SourceAcquisitionAttestation {
  const document = validateSignableDocument(documentValue, "document");
  const signerReference = requireString(signerReferenceValue, "signerReference", 256);
  const keyId = requireString(keyIdValue, "keyId", 128);
  if (!/^[A-Za-z0-9._:-]+$/u.test(keyId)) throw new TypeError("keyId contiene caracteres no permitidos.");
  if (roleValue !== "creator" && roleValue !== "reviewer") {
    throw new TypeError("role debe ser creator o reviewer.");
  }
  if (roleValue === "creator" && signerReference !== document.evidence.creatorReference) {
    throw new Error("La referencia del firmante no coincide con el creador declarado.");
  }
  if (roleValue === "reviewer" && !document.evidence.reviewerReferences.includes(signerReference)) {
    throw new Error("El revisor no figura en reviewerReferences.");
  }
  const privateKeyPem = requireString(privateKeyPemValue, "privateKeyPem", 8_192);
  let privateKey: KeyObject;
  try {
    privateKey = createPrivateKey(privateKeyPem);
  } catch {
    throw new TypeError("privateKeyPem no contiene una clave privada válida.");
  }
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw new TypeError("La clave privada debe ser Ed25519.");
  }
  let signature: Uint8Array;
  try {
    signature = signBytes(null, utf8Encode(buildSourceAcquisitionAttestationPayload(document)), privateKey);
  } catch {
    throw new Error("No se pudo firmar la atestación Ed25519.");
  }
  if (signature.length !== 64) throw new Error("La firma Ed25519 generada tiene una longitud inesperada.");
  return Object.freeze({
    keyId,
    signerReference,
    role: roleValue,
    algorithm: "Ed25519",
    signatureBase64: encodeBase64(signature)
  });
}

function validateAttestation(value: unknown, label: string): SourceAcquisitionAttestation {
  const record = readRecord(value, label);
  assertExactKeys(record, ["keyId", "signerReference", "role", "algorithm", "signatureBase64"], [], label);
  if (record.role !== "creator" && record.role !== "reviewer") {
    throw new TypeError(label + ".role debe ser creator o reviewer.");
  }
  if (record.algorithm !== "Ed25519") throw new TypeError(label + ".algorithm debe ser Ed25519.");
  const keyId = requireString(record.keyId, label + ".keyId", 128);
  if (!/^[A-Za-z0-9._:-]+$/u.test(keyId)) throw new TypeError(label + ".keyId contiene caracteres no permitidos.");
  const signerReference = requireString(record.signerReference, label + ".signerReference", 256);
  const signatureBase64 = requireString(record.signatureBase64, label + ".signatureBase64", 128);
  const signature = decodeBase64(signatureBase64, label + ".signatureBase64");
  if (signature.length !== 64) throw new TypeError(label + ".signatureBase64 debe codificar 64 bytes Ed25519.");
  return Object.freeze({
    keyId,
    signerReference,
    role: record.role,
    algorithm: "Ed25519",
    signatureBase64
  });
}

function validateSourceAcquisitionTrustStore(
  value: unknown,
  projectId: string
): ReadonlyMap<string, ValidatedTrustedKey> {
  const record = readRecord(value, "trustStore");
  assertExactKeys(record, ["version", "projectId", "keys"], [], "trustStore");
  if (record.version !== "1") throw new Error("trustStore.version debe ser 1.");
  if (requireString(record.projectId, "trustStore.projectId", 256) !== projectId) {
    throw new Error("El trust store pertenece a otro proyecto.");
  }
  const rawKeys = readArray(record.keys, "trustStore.keys", 512);
  if (rawKeys.length === 0) throw new Error("trustStore.keys no puede estar vacío.");
  const keys = new Map<string, ValidatedTrustedKey>();
  const normalizedPublicKeys = new Set<string>();
  for (let index = 0; index < rawKeys.length; index += 1) {
    const label = "trustStore.keys[" + index + "]";
    const key = readRecord(rawKeys[index], label);
    assertExactKeys(key, ["keyId", "signerReference", "algorithm", "publicKeyPem", "roles", "status"], [], label);
    const keyId = requireString(key.keyId, label + ".keyId", 128);
    if (!/^[A-Za-z0-9._:-]+$/u.test(keyId)) throw new TypeError(label + ".keyId contiene caracteres no permitidos.");
    if (keys.has(keyId)) throw new Error("trustStore contiene keyId duplicados.");
    const signerReference = requireString(key.signerReference, label + ".signerReference", 256);
    if (key.algorithm !== "Ed25519") throw new TypeError(label + ".algorithm debe ser Ed25519.");
    const publicKeyPem = requireString(key.publicKeyPem, label + ".publicKeyPem", 4_096);
    if (!publicKeyPem.includes("-----BEGIN PUBLIC KEY-----") ||
        !publicKeyPem.includes("-----END PUBLIC KEY-----")) {
      throw new TypeError(label + ".publicKeyPem debe ser PEM SPKI público; nunca se admite una clave privada.");
    }
    const normalizedPem = publicKeyPem.replace(/\s+/gu, "");
    if (normalizedPublicKeys.has(normalizedPem)) {
      throw new Error("trustStore no puede registrar la misma clave pública más de una vez.");
    }
    normalizedPublicKeys.add(normalizedPem);
    const rawRoles = readArray(key.roles, label + ".roles", 2);
    const roles = rawRoles.map((role, roleIndex) => {
      if (role !== "creator" && role !== "reviewer") {
        throw new TypeError(label + ".roles[" + roleIndex + "] debe ser creator o reviewer.");
      }
      return role;
    });
    if (roles.length === 0 || new Set(roles).size !== roles.length) {
      throw new Error(label + ".roles debe contener al menos un rol sin duplicados.");
    }
    if (key.status !== "active" && key.status !== "revoked") {
      throw new TypeError(label + ".status debe ser active o revoked.");
    }
    let publicKey: KeyObject;
    try {
      publicKey = createPublicKey(publicKeyPem);
    } catch {
      throw new TypeError(label + ".publicKeyPem no es una clave pública válida.");
    }
    if (publicKey.asymmetricKeyType !== "ed25519") {
      throw new TypeError(label + ".publicKeyPem no contiene una clave Ed25519.");
    }
    keys.set(keyId, Object.freeze({
      keyId,
      signerReference,
      roles: Object.freeze(roles),
      status: key.status,
      publicKey
    }));
  }
  return keys;
}


export interface SourceAcquisitionExpectedSigner {
  readonly signerReference: string;
  readonly role: SourceAcquisitionAttestationRole;
}

/**
 * Firma un payload UTF-8 canónico suministrado por un módulo de adquisición.
 * Permite que los formatos de corpus vinculen sus bytes y manifiestos sin
 * duplicar la implementación Ed25519.
 */
export function signSourceAcquisitionPayload(
  payloadValue: unknown,
  signerReferenceValue: unknown,
  keyIdValue: unknown,
  roleValue: unknown,
  privateKeyPemValue: unknown
): SourceAcquisitionAttestation {
  if (typeof payloadValue !== "string" || payloadValue.length === 0 || payloadValue.length > 1_000_000) {
    throw new TypeError("payload debe ser una cadena UTF-8 no vacía de hasta 1.000.000 unidades.");
  }
  const signerReference = requireString(signerReferenceValue, "signerReference", 256);
  const keyId = requireString(keyIdValue, "keyId", 128);
  if (!/^[A-Za-z0-9._:-]+$/u.test(keyId)) throw new TypeError("keyId contiene caracteres no permitidos.");
  if (roleValue !== "creator" && roleValue !== "reviewer") {
    throw new TypeError("role debe ser creator o reviewer.");
  }
  const privateKeyPem = requireString(privateKeyPemValue, "privateKeyPem", 8_192);
  let privateKey: KeyObject;
  try {
    privateKey = createPrivateKey(privateKeyPem);
  } catch {
    throw new TypeError("privateKeyPem no contiene una clave privada válida.");
  }
  if (privateKey.asymmetricKeyType !== "ed25519") {
    throw new TypeError("La clave privada debe ser Ed25519.");
  }
  let signature: Uint8Array;
  try {
    signature = signBytes(null, utf8Encode(payloadValue), privateKey);
  } catch {
    throw new Error("No se pudo firmar el payload Ed25519.");
  }
  if (signature.length !== 64) throw new Error("La firma Ed25519 generada tiene una longitud inesperada.");
  return Object.freeze({
    keyId,
    signerReference,
    role: roleValue,
    algorithm: "Ed25519",
    signatureBase64: encodeBase64(signature)
  });
}

function verifyPayloadAttestations(
  payloadValue: string,
  expectedSignerValues: readonly SourceAcquisitionExpectedSigner[],
  rawAttestations: unknown,
  trustKeys: ReadonlyMap<string, ValidatedTrustedKey>,
  label: string
): number {
  if (expectedSignerValues.length === 0 || expectedSignerValues.length > 17) {
    throw new RangeError(label + " requiere entre 1 y 17 firmantes declarados.");
  }
  const expectedSigners = new Map<string, SourceAcquisitionAttestationRole>();
  for (let index = 0; index < expectedSignerValues.length; index += 1) {
    const item = expectedSignerValues[index]!;
    const signerReference = requireString(item.signerReference, label + ".expectedSigners[" + index + "].signerReference", 256);
    if (item.role !== "creator" && item.role !== "reviewer") {
      throw new TypeError(label + ".expectedSigners[" + index + "].role no es válido.");
    }
    if (expectedSigners.has(signerReference)) {
      throw new Error(label + " contiene referencias de firmante duplicadas.");
    }
    expectedSigners.set(signerReference, item.role);
  }
  const rawItems = readArray(rawAttestations, label + ".attestations", 17);
  if (rawItems.length !== expectedSigners.size) {
    throw new Error(label + " requiere exactamente una firma por cada firmante declarado.");
  }
  const attestations = rawItems.map((item, index) => validateAttestation(item, label + ".attestations[" + index + "]"));
  const seenSigners = new Set<string>();
  const seenKeyIds = new Set<string>();
  const payload = utf8Encode(payloadValue);
  for (const attestation of attestations) {
    if (seenSigners.has(attestation.signerReference)) {
      throw new Error(label + " contiene firmas duplicadas para una misma referencia de firmante.");
    }
    if (seenKeyIds.has(attestation.keyId)) {
      throw new Error(label + " contiene keyId repetidos en sus atestaciones.");
    }
    seenSigners.add(attestation.signerReference);
    seenKeyIds.add(attestation.keyId);
    if (expectedSigners.get(attestation.signerReference) !== attestation.role) {
      throw new Error(label + " contiene una firma cuyo rol o referencia no corresponde a la declaración.");
    }
    const trusted = trustKeys.get(attestation.keyId);
    if (!trusted || trusted.signerReference !== attestation.signerReference) {
      throw new Error(label + " contiene una clave no inscrita para el firmante declarado.");
    }
    if (trusted.status !== "active") throw new Error(label + " contiene una clave revocada.");
    if (!trusted.roles.includes(attestation.role)) {
      throw new Error(label + " contiene una clave sin autorización para el rol declarado.");
    }
    let valid = false;
    try {
      valid = verifyBytes(null, payload, trusted.publicKey, decodeBase64(attestation.signatureBase64, label));
    } catch {
      valid = false;
    }
    if (!valid) throw new Error(label + " contiene una firma inválida o un payload alterado.");
  }
  for (const signerReference of expectedSigners.keys()) {
    if (!seenSigners.has(signerReference)) {
      throw new Error(label + " no contiene la firma obligatoria de " + signerReference + ".");
    }
  }
  return attestations.length;
}

/**
 * Verifica firmas sobre un payload de otro módulo del proyecto contra el mismo
 * trust store Ed25519; el payload no se acepta como dato del trust store.
 */
export function verifySourceAcquisitionPayloadAttestations(
  payloadValue: unknown,
  expectedSignerValues: readonly SourceAcquisitionExpectedSigner[],
  rawAttestations: unknown,
  trustStoreValue: unknown,
  projectIdValue: unknown
): number {
  if (typeof payloadValue !== "string" || payloadValue.length === 0 || payloadValue.length > 1_000_000) {
    throw new TypeError("payload debe ser una cadena UTF-8 no vacía de hasta 1.000.000 unidades.");
  }
  const projectId = requireString(projectIdValue, "projectId", 256);
  const trustKeys = validateSourceAcquisitionTrustStore(trustStoreValue, projectId);
  return verifyPayloadAttestations(
    payloadValue,
    expectedSignerValues,
    rawAttestations,
    trustKeys,
    "payload"
  );
}

function verifyDocumentAttestations(
  document: ValidatedBatchDocument,
  rawAttestations: unknown,
  trustKeys: ReadonlyMap<string, ValidatedTrustedKey>,
  label: string
): number {
  const rawItems = readArray(rawAttestations, label + ".attestations", 17);
  const expectedSigners = new Map<string, SourceAcquisitionAttestationRole>([
    [document.evidence.creatorReference, "creator"],
    ...document.evidence.reviewerReferences.map(reference => [reference, "reviewer"] as const)
  ]);
  if (rawItems.length !== expectedSigners.size) {
    throw new Error(label + " requiere exactamente una firma del creador y una de cada revisor declarado.");
  }
  const attestations = rawItems.map((item, index) => validateAttestation(item, label + ".attestations[" + index + "]"));
  const seenSigners = new Set<string>();
  const seenKeyIds = new Set<string>();
  const payload = utf8Encode(buildSourceAcquisitionAttestationPayload(document));
  for (const attestation of attestations) {
    if (seenSigners.has(attestation.signerReference)) {
      throw new Error(label + " contiene firmas duplicadas para una misma referencia de firmante.");
    }
    if (seenKeyIds.has(attestation.keyId)) {
      throw new Error(label + " contiene keyId repetidos en sus atestaciones.");
    }
    seenSigners.add(attestation.signerReference);
    seenKeyIds.add(attestation.keyId);
    if (expectedSigners.get(attestation.signerReference) !== attestation.role) {
      throw new Error(label + " contiene una firma cuyo rol o referencia no corresponde a la declaración.");
    }
    const trusted = trustKeys.get(attestation.keyId);
    if (!trusted || trusted.signerReference !== attestation.signerReference) {
      throw new Error(label + " contiene una clave no inscrita para el firmante declarado.");
    }
    if (trusted.status !== "active") throw new Error(label + " contiene una clave revocada.");
    if (!trusted.roles.includes(attestation.role)) {
      throw new Error(label + " contiene una clave sin autorización para el rol declarado.");
    }
    let valid = false;
    try {
      valid = verifyBytes(null, payload, trusted.publicKey, decodeBase64(attestation.signatureBase64, label));
    } catch {
      valid = false;
    }
    if (!valid) throw new Error(label + " contiene una firma inválida o un payload alterado.");
  }
  for (const signerReference of expectedSigners.keys()) {
    if (!seenSigners.has(signerReference)) {
      throw new Error(label + " no contiene la firma obligatoria de " + signerReference + ".");
    }
  }
  return attestations.length;
}

/**
 * Variante fail-closed del intake. Exige firmas Ed25519 verificadas contra un
 * trust store externo y controlado por el proyecto antes de observar el texto.
 */
export function observeVerifiedSourceAcquisitionBatch(
  inputValue: unknown,
  trustStoreValue: unknown,
  optionsValue: unknown = {}
): SourceAcquisitionVerifiedBatchResult {
  const input = readRecord(inputValue, "input");
  assertExactKeys(input, ["projectId", "targetVariantTags", "documents"], [], "input");
  const projectId = requireString(input.projectId, "input.projectId", 256);
  const options = validateOptions(optionsValue);
  const trustKeys = validateSourceAcquisitionTrustStore(trustStoreValue, projectId);
  const rawDocuments = readArray(input.documents, "input.documents", options.maxDocuments);
  const normalizedDocuments: SourceAcquisitionBatchDocument[] = [];
  let authenticatedSignerCount = 0;

  for (let index = 0; index < rawDocuments.length; index += 1) {
    const label = "input.documents[" + index + "]";
    const record = readRecord(rawDocuments[index], label);
    assertExactKeys(record, ["snapshot", "languageTag", "evidence", "attestations"], [], label);
    const validated = validateBatchDocument({
      snapshot: record.snapshot,
      languageTag: record.languageTag,
      evidence: record.evidence
    }, projectId, label);
    authenticatedSignerCount += verifyDocumentAttestations(
      validated,
      record.attestations,
      trustKeys,
      label
    );
    normalizedDocuments.push({
      snapshot: validated.snapshot,
      languageTag: validated.languageTag,
      evidence: validated.evidence
    });
  }

  const observed = observeSourceAcquisitionBatch({
    projectId,
    targetVariantTags: input.targetVariantTags,
    documents: normalizedDocuments
  }, options);
  return Object.freeze({
    ...observed,
    evidenceAssurance: "first-party-ed25519-signatures-verified",
    authenticatedDocumentCount: normalizedDocuments.length,
    authenticatedSignerCount,
    trustStoreVersion: "1",
    warnings: Object.freeze([
      "Las firmas Ed25519 se verificaron contra un trust store de primera parte. Esto demuestra posesión de las claves inscritas y consentimiento criptográfico sobre las declaraciones; no acredita por sí solo identidad civil, competencia del revisor ni veracidad material de la obra.",
      "El trust store debe cargarse desde configuración controlada por el proyecto; no debe aceptarse desde el mismo lote de documentos. Las claves privadas permanecen fuera de Git y solo se usan en memoria al firmar.",
      "Las firmas vinculan los hashes y metadatos declarados. Para probar sourceSha256 contra el archivo original, el intake debe recibir y hashear esos bytes por separado.",
      ...observed.warnings.slice(1)
    ])
  });
}
