import {
  observeNarrativeSourceSurface,
  SOURCE_SURFACE_OBSERVATIONS_VERSION,
  type NarrativeLanguageCode,
  type NarrativeSourceSnapshot
} from "./source-surface-observations.js";
import type { SourceAcquisitionFamily } from "./source-acquisition-gold-evaluation.js";
import { sha256Utf8, utf8ByteLength } from "./sha256-utf8.js";

export type SourceAcquisitionOrigin = "project-created" | "project-commissioned";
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
  readonly extractionStatus: "complete" | "partial";
  readonly processedTextUnits: number;
  readonly familyCounts: Readonly<Record<SourceAcquisitionFamily, number>>;
  readonly partialFamilies: readonly SourceAcquisitionFamily[];
  readonly warningCount: number;
  readonly omissionCount: number;
}

export interface SourceAcquisitionBatchResult {
  readonly intake: "narrative-intelligence/source-acquisition-batch";
  readonly version: "0.1.0";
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
  "text-unit", "quote-span", "quote-open", "quote-delimiter", "numeric-sequence"
]);

export const SOURCE_ACQUISITION_BATCH_VERSION = "0.1.0" as const;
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
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/u.test(date) ||
      !Number.isFinite(Date.parse(date))) {
    throw new TypeError(label + " debe ser una fecha ISO 8601 UTC terminada en Z.");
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
    "quote-span": 0,
    "quote-open": 0,
    "quote-delimiter": 0,
    "numeric-sequence": 0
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
    "quote-span": result.quoteBoundaries.quotedSpans.length,
    "quote-open": result.quoteBoundaries.openCandidates.length,
    "quote-delimiter": result.quoteBoundaries.delimiters.length,
    "numeric-sequence": result.numericSequences.candidates.length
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
  if (result.textUnits.status === "partial") partial.add("text-unit");
  if (result.quoteBoundaries.status === "partial") {
    partial.add("quote-span");
    partial.add("quote-open");
    partial.add("quote-delimiter");
  }
  if (result.numericSequences.status === "partial") partial.add("numeric-sequence");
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
  if (origin !== "project-created" && origin !== "project-commissioned") {
    throw new TypeError(label + ".origin debe ser project-created o project-commissioned.");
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
    familyMetrics: buildFamilyMetrics([])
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
} {
  const record = readRecord(value, "options");
  assertExactKeys(record, [], ["maxDocuments", "maxTotalTextUnits", "maxCodePoints", "maxNumericCandidates"], "options");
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
      : DEFAULT_MAX_NUMERIC_CANDIDATES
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
    familyMetrics: buildFamilyMetrics(documents)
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
      maxNumericCandidates: options.maxNumericCandidates
    });
    const familyCounts = Object.freeze(countFamilies(extraction));
    const partialFamilies = findPartialFamilies(extraction, document.snapshot.text.length);
    return Object.freeze({
      input: document,
      familyCounts,
      partialFamilies,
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
      extractionStatus: document.extractionStatus,
      processedTextUnits: document.processedTextUnits,
      familyCounts: document.familyCounts,
      partialFamilies: document.partialFamilies,
      warningCount: document.warningCount,
      omissionCount: document.omissionCount
    })
  );

  const anyPartial = observed.some(item => item.extractionStatus === "partial");
  return Object.freeze({
    intake: "narrative-intelligence/source-acquisition-batch",
    version: SOURCE_ACQUISITION_BATCH_VERSION,
    sourceSurfaceVersion: SOURCE_SURFACE_OBSERVATIONS_VERSION,
    projectId,
    status: observed.length === 0 ? "empty" :
      anyPartial || !variantCoverage.every(item => item.meetsMinimumCorpusStructure) ? "partial" : "complete",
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
      "sourceSha256 y canonicalTextSha256 se validan por formato; la verificación de bytes/hash corresponde al intake y auditor de Área 1. canonicalTextByteLength sí se contrasta con UTF-8 del snapshot recibido.",
      "observed significa que el extractor produjo observaciones para los documentos recibidos; no significa precisión lingüística, corpus representativo ni validación gold.",
      "readyForGoldAnnotation solo indica que una variante alcanza el mínimo estructural de documentos/fuentes/creadores/géneros/particiones y extracción completa; no equivale a anotación gold ni abre G-EXTRACT-30."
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
