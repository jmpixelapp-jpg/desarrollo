import type { DocumentSnapshot } from "./contracts.js";
import {
  observeNarrativeSourceSurface,
  SOURCE_SURFACE_OBSERVATIONS_VERSION,
  type NarrativeLanguageCode,
  type NarrativeSourceSnapshot
} from "./source-surface-observations.js";
import { DEFAULT_MAX_SOURCE_NUMERIC_CANDIDATES, MAX_SOURCE_NUMERIC_CANDIDATES }
  from "./source-numeric-observations.js";
import { DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS, MAX_SOURCE_PUNCTUATION_MARKS }
  from "./source-punctuation-observations.js";

export type SourceAcquisitionFamily =
  | "unicode-scalar"
  | "script-run"
  | "grapheme"
  | "line"
  | "paragraph"
  | "sentence-candidate"
  | "line-break"
  | "blank-line"
  | "whitespace-gap"
  | "text-unit"
  | "eojeol-candidate"
  | "quote-span"
  | "quote-open"
  | "quote-delimiter"
  | "numeric-sequence"
  | "punctuation-mark";

export type SourceGoldPartition = "train" | "dev" | "test";
export type SourceGoldOrigin = "project-created" | "project-commissioned";

export interface SourceAcquisitionGoldDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  /** Identificador del recurso/binario de origen verificado por Área 1. */
  readonly sourceResourceId: string;
  /** SHA-256 del recurso original, tomado de su manifiesto auditado. */
  readonly sourceSha256: string;
  readonly sourceId: string;
  readonly genreId: string;
  readonly partition: SourceGoldPartition;
  readonly textLengthUtf16: number;
}

export interface SourceAcquisitionGoldAnnotation {
  readonly annotationId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly family: SourceAcquisitionFamily;
  /** Etiqueta del contrato de extracción; las etiquetas desconocidas cuentan como discrepancias. */
  readonly kind: string;
  readonly start: number;
  readonly end: number;
  /** Debe ser exactamente el fragmento del snapshot, sin normalización. */
  readonly excerpt: string;
}

export interface SourceAcquisitionGoldCoverage {
  readonly documentId: string;
  readonly family: SourceAcquisitionFamily;
  readonly expectedAnnotationCount: number;
  /** Obligatorio cuando el revisor adjudicó que no existe ninguna señal de esa familia en el documento. */
  readonly reviewedEmpty: boolean;
}

export interface SourceAcquisitionGoldVariantReview {
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly status: "approved";
  readonly reviewerReferences: readonly string[];
  readonly reviewedAt: string;
  readonly evidenceReference: string;
  readonly adjudicationReference: string;
}

export interface SourceAcquisitionGoldCorpus {
  readonly corpusId: string;
  readonly corpusVersion: string;
  readonly projectId: string;
  readonly origin: SourceGoldOrigin;
  readonly creatorReferences: readonly string[];
  readonly rightsGrantReference: string;
  readonly provenanceReference: string;
  readonly createdAt: string;
  readonly documents: readonly SourceAcquisitionGoldDocument[];
  readonly families: readonly SourceAcquisitionFamily[];
  readonly coverage: readonly SourceAcquisitionGoldCoverage[];
  readonly annotations: readonly SourceAcquisitionGoldAnnotation[];
  /** Revisión humana aprobada e independiente para cada tag BCP 47. */
  readonly review: readonly SourceAcquisitionGoldVariantReview[];
}

export interface SourceAcquisitionGoldEvaluationOptions {
  readonly maxCodePoints?: number;
  readonly maxNumericCandidates?: number;
  readonly maxPunctuationMarks?: number;
}

export interface SourceAcquisitionFamilyMetrics {
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly family: SourceAcquisitionFamily;
  readonly status: "complete" | "partial";
  readonly documentCount: number;
  readonly completedDocumentCount: number;
  readonly goldCount: number;
  readonly predictedCount: number;
  readonly truePositive: number;
  readonly falsePositive: number;
  readonly falseNegative: number;
  readonly precision: number | null;
  readonly recall: number | null;
  readonly f1: number | null;
  readonly note: string;
}

export interface SourceAcquisitionLanguageCoverage {
  readonly language: NarrativeLanguageCode;
  readonly status: "not-evaluable" | "measured" | "partial";
  readonly testDocumentCount: number;
  readonly variants: readonly string[];
  readonly measuredFamilies: readonly SourceAcquisitionFamily[];
  readonly partialFamilies: readonly SourceAcquisitionFamily[];
}

export interface SourceAcquisitionGoldEvaluationResult {
  readonly evaluator: "narrative-intelligence/source-acquisition-gold-evaluation";
  readonly version: "0.4.0";
  readonly sourceSurfaceVersion: typeof SOURCE_SURFACE_OBSERVATIONS_VERSION;
  readonly projectId: string;
  readonly corpusId: string;
  readonly corpusVersion: string;
  readonly evaluatedPartition: "test";
  readonly status: "complete" | "partial";
  readonly evaluationMode: "exact-span-and-kind";
  readonly languageCoverage: readonly SourceAcquisitionLanguageCoverage[];
  readonly metrics: readonly SourceAcquisitionFamilyMetrics[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly gateEffect: "none";
}

interface EvaluationSnapshot extends Omit<DocumentSnapshot, "language"> {
  readonly language: NarrativeLanguageCode;
  readonly languageTag: string;
  readonly sourceResourceId: string;
  readonly sourceSha256: string;
}

interface PredictedSpan {
  readonly documentId: string;
  readonly family: SourceAcquisitionFamily;
  readonly kind: string;
  readonly start: number;
  readonly end: number;
}

interface EvaluatedDocument {
  readonly source: EvaluationSnapshot;
  readonly languageTag: string;
  readonly predictions: readonly PredictedSpan[];
  readonly familyComplete: Readonly<Record<SourceAcquisitionFamily, boolean>>;
}

const LANGUAGE_CODES: readonly NarrativeLanguageCode[] = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);

const FAMILIES: readonly SourceAcquisitionFamily[] = Object.freeze([
  "unicode-scalar", "script-run", "grapheme", "line", "paragraph",
  "sentence-candidate", "line-break", "blank-line", "whitespace-gap",
  "text-unit", "eojeol-candidate", "quote-span", "quote-open", "quote-delimiter", "numeric-sequence", "punctuation-mark"
]);

export const SOURCE_ACQUISITION_GOLD_EVALUATION_VERSION = "0.4.0" as const;
export const DEFAULT_MAX_SOURCE_ACQUISITION_CODE_POINTS = 100_000;
export const MAX_SOURCE_ACQUISITION_CODE_POINTS = 250_000;
export const MAX_SOURCE_ACQUISITION_DOCUMENTS = 1_000;
export const MAX_SOURCE_ACQUISITION_CORPUS_DOCUMENTS = 100_000;
export const MAX_SOURCE_ACQUISITION_VARIANTS = 500;
export const MAX_SOURCE_ACQUISITION_ANNOTATIONS = 250_000;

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
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new TypeError(label + " no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || descriptor.enumerable !== true || !Object.hasOwn(descriptor, "value")) {
      throw new TypeError(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    output[key] = descriptor.value as unknown;
  }
  return output;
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

function requireString(value: unknown, label: string, maximum = 512, allowBlank = false): string {
  if (typeof value !== "string" || (!allowBlank && !value.trim()) || value.length > maximum) {
    throw new TypeError(label + " no es válido.");
  }
  return value;
}

function requireInteger(value: unknown, label: string, minimum = 0, maximum = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(label + " debe ser un entero dentro del intervalo permitido.");
  }
  return value;
}

function requireUtcDate(value: unknown, label: string): string {
  const text = requireString(value, label, 40);
  if (!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,3})?Z$/u.test(text)) {
    throw new TypeError(label + " debe ser una fecha ISO 8601 UTC terminada en Z.");
  }
  const timestamp = Date.parse(text);
  if (!Number.isFinite(timestamp)) {
    throw new TypeError(label + " debe ser una fecha ISO 8601 UTC terminada en Z.");
  }
  const fraction = /\\.(\\d{1,3})Z$/u.exec(text)?.[1];
  const isoTimestamp = new Date(timestamp).toISOString();
  const canonical = fraction === undefined
    ? isoTimestamp.replace(/\\.000Z$/u, "Z")
    : isoTimestamp.slice(0, -4) + isoTimestamp.slice(-4, -4 + fraction.length) + "Z";
  if (canonical !== text) {
    throw new TypeError(label + " contiene una fecha de calendario inexistente o no canónica.");
  }
  return text;
}

function requireSha256(value: unknown, label: string): string {
  const digest = requireString(value, label, 64);
  if (!/^[a-f0-9]{64}$/iu.test(digest)) throw new TypeError(label + " debe ser SHA-256 hexadecimal de 64 caracteres.");
  return digest.toLowerCase();
}

function requireLanguage(value: unknown, label: string): NarrativeLanguageCode {
  if (typeof value !== "string" || !LANGUAGE_CODES.includes(value as NarrativeLanguageCode)) {
    throw new TypeError(label + " no pertenece al catálogo de 30 idiomas.");
  }
  return value as NarrativeLanguageCode;
}

function requireLanguageTag(value: unknown, language: NarrativeLanguageCode, label: string): string {
  const tag = requireString(value, label, 64);
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(tag) ||
      tag.split("-")[0]!.toLowerCase() !== language) {
    throw new TypeError(label + " debe ser un tag BCP 47 sintácticamente conservador y coincidir con el idioma base.");
  }
  return tag;
}

function requireFamily(value: unknown, label: string): SourceAcquisitionFamily {
  if (typeof value !== "string" || !FAMILIES.includes(value as SourceAcquisitionFamily)) {
    throw new TypeError(label + " no pertenece a las familias evaluables.");
  }
  return value as SourceAcquisitionFamily;
}

function sourceSpanKey(documentId: string, family: SourceAcquisitionFamily, kind: string, start: number, end: number): string {
  return JSON.stringify([documentId, family, kind, start, end]);
}

function documentFamilyKey(documentId: string, family: SourceAcquisitionFamily): string {
  return JSON.stringify([documentId, family]);
}

function annotationKey(annotation: SourceAcquisitionGoldAnnotation): string {
  return sourceSpanKey(annotation.documentId, annotation.family, annotation.kind, annotation.start, annotation.end);
}

function createEmptyFamilyStatus(): Record<SourceAcquisitionFamily, boolean> {
  return {
    "unicode-scalar": true, "script-run": true, "grapheme": true, line: true,
    paragraph: true, "sentence-candidate": true, "line-break": true,
    "blank-line": true, "whitespace-gap": true, "text-unit": true,
    "eojeol-candidate": true, "quote-span": true, "quote-open": true, "quote-delimiter": true,
    "numeric-sequence": true, "punctuation-mark": true
  };
}

function appendSpan(
  output: PredictedSpan[],
  documentId: string,
  family: SourceAcquisitionFamily,
  kind: string,
  start: number,
  end: number
): void {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start) return;
  output.push({ documentId, family, kind, start, end });
}

function collectPredictions(
  snapshot: EvaluationSnapshot,
  families: ReadonlySet<SourceAcquisitionFamily>,
  maxCodePoints: number,
  maxNumericCandidates: number,
  maxPunctuationMarks: number
): { predictions: readonly PredictedSpan[]; familyComplete: Readonly<Record<SourceAcquisitionFamily, boolean>> } {
  const result = observeNarrativeSourceSurface(snapshot as NarrativeSourceSnapshot, {
    maxCodePoints, maxNumericCandidates, maxPunctuationMarks
  });
  const predictions: PredictedSpan[] = [];
  const complete = createEmptyFamilyStatus();
  for (const family of families) {
    switch (family) {
      case "unicode-scalar":
        for (const item of result.observations) {
          appendSpan(predictions, snapshot.documentId, family,
            item.script + ":" + item.category + ":" + (item.wellFormedUnicodeScalar ? "valid" : "malformed"),
            item.start, item.end);
        }
        complete[family] = result.counts.utf16Units === snapshot.text.length;
        break;
      case "script-run":
        for (const item of result.scriptRuns) appendSpan(predictions, snapshot.documentId, family, item.script, item.start, item.end);
        complete[family] = result.counts.utf16Units === snapshot.text.length;
        break;
      case "grapheme":
        for (const item of result.graphemeSegmentation.clusters) appendSpan(predictions, snapshot.documentId, family, "grapheme", item.start, item.end);
        complete[family] = result.graphemeSegmentation.status === "complete";
        break;
      case "line":
        for (const item of result.sourceStructure.lines) appendSpan(predictions, snapshot.documentId, family, item.kind, item.start, item.end);
        complete[family] = result.sourceStructure.status === "complete";
        break;
      case "paragraph":
        for (const item of result.sourceStructure.paragraphs) appendSpan(predictions, snapshot.documentId, family, item.kind, item.start, item.end);
        complete[family] = result.sourceStructure.status === "complete";
        break;
      case "sentence-candidate":
        for (const item of result.sourceStructure.sentenceCandidates) {
          appendSpan(predictions, snapshot.documentId, family, item.boundaryKind, item.start, item.end);
        }
        complete[family] = result.sourceStructure.status === "complete";
        break;
      case "line-break":
        for (const item of result.sourceStructure.lineBreaks) appendSpan(predictions, snapshot.documentId, family, "line-break", item.start, item.end);
        complete[family] = result.sourceStructure.status === "complete";
        break;
      case "blank-line":
        for (const item of result.sourceStructure.blankLines) appendSpan(predictions, snapshot.documentId, family, "blank-line", item.start, item.end);
        complete[family] = result.sourceStructure.status === "complete";
        break;
      case "whitespace-gap":
        for (const item of result.sourceStructure.whitespaceGaps) appendSpan(predictions, snapshot.documentId, family, "whitespace-gap", item.start, item.end);
        complete[family] = result.sourceStructure.status === "complete";
        break;
      case "text-unit":
        for (const item of result.textUnits.units) {
          appendSpan(predictions, snapshot.documentId, family, item.kind + ":" + item.basis, item.start, item.end);
        }
        complete[family] = result.textUnits.status === "complete";
        break;
      case "eojeol-candidate":
        for (const item of result.textUnits.eojeolCandidates) {
          appendSpan(predictions, snapshot.documentId, family, "eojeol", item.start, item.end);
        }
        complete[family] = result.textUnits.status === "complete";
        break;
      case "quote-span":
        for (const item of result.quoteBoundaries.quotedSpans) {
          appendSpan(predictions, snapshot.documentId, family, item.style, item.start, item.end);
        }
        complete[family] = result.quoteBoundaries.status === "complete";
        break;
      case "quote-open":
        for (const item of result.quoteBoundaries.openCandidates) {
          appendSpan(predictions, snapshot.documentId, family, item.style + ":" + item.status, item.start, item.observedEnd);
        }
        complete[family] = result.quoteBoundaries.status === "complete";
        break;
      case "quote-delimiter":
        for (const item of result.quoteBoundaries.delimiters) {
          appendSpan(predictions, snapshot.documentId, family, item.role + ":" + item.style, item.start, item.end);
        }
        complete[family] = result.quoteBoundaries.status === "complete";
        break;
      case "numeric-sequence":
        for (const item of result.numericSequences.candidates) {
          appendSpan(predictions, snapshot.documentId, family, item.digitSystems.join("+"), item.start, item.end);
        }
        complete[family] = result.numericSequences.status === "complete";
        break;
      case "punctuation-mark":
        for (const item of result.punctuation.marks) {
          appendSpan(predictions, snapshot.documentId, family, item.role, item.start, item.end);
        }
        complete[family] = result.punctuation.status === "complete";
        break;
    }
  }
  return { predictions: Object.freeze(predictions), familyComplete: Object.freeze(complete) };
}

function readCorpus(value: unknown): {
  readonly corpus: SourceAcquisitionGoldCorpus;
  readonly documents: readonly SourceAcquisitionGoldDocument[];
  readonly families: readonly SourceAcquisitionFamily[];
  readonly coverage: readonly SourceAcquisitionGoldCoverage[];
  readonly annotations: readonly SourceAcquisitionGoldAnnotation[];
} {
  const record = readRecord(value, "goldCorpus");
  const corpusId = requireString(record.corpusId, "corpusId", 128);
  const corpusVersion = requireString(record.corpusVersion, "corpusVersion", 64);
  const projectId = requireString(record.projectId, "goldCorpus.projectId", 256);
  const origin = record.origin;
  if (origin !== "project-created" && origin !== "project-commissioned") {
    throw new TypeError("El corpus gold debe ser creado por el proyecto o encargado con derechos al proyecto.");
  }
  const creatorReferences = readArray(record.creatorReferences, "creatorReferences", 32)
    .map((item, index) => requireString(item, "creatorReferences[" + index + "]", 256));
  if (creatorReferences.length === 0 || new Set(creatorReferences).size !== creatorReferences.length) {
    throw new Error("El corpus debe documentar al menos un creador único.");
  }
  const rightsGrantReference = requireString(record.rightsGrantReference, "rightsGrantReference", 512);
  const provenanceReference = requireString(record.provenanceReference, "provenanceReference", 512);
  const createdAt = requireUtcDate(record.createdAt, "createdAt");
  const rawDocuments = readArray(record.documents, "goldCorpus.documents", MAX_SOURCE_ACQUISITION_CORPUS_DOCUMENTS);
  if (rawDocuments.length < 3) throw new Error("El corpus requiere al menos tres documentos auténticos declarados.");
  const documents: SourceAcquisitionGoldDocument[] = [];
  const documentIds = new Set<string>();
  const sourceIds = new Set<string>();
  const genreIds = new Set<string>();
  for (let index = 0; index < rawDocuments.length; index += 1) {
    const item = readRecord(rawDocuments[index], "goldCorpus.documents[" + index + "]");
    const documentId = requireString(item.documentId, "gold documentId", 256);
    if (documentIds.has(documentId)) throw new Error("El corpus contiene documentIds duplicados.");
    documentIds.add(documentId);
    const language = requireLanguage(item.language, "gold document language");
    const languageTag = requireLanguageTag(item.languageTag, language, "gold document languageTag");
    const sourceResourceId = requireString(item.sourceResourceId, "gold sourceResourceId", 256);
    const sourceSha256 = requireSha256(item.sourceSha256, "gold sourceSha256");
    const partition = item.partition;
    if (partition !== "train" && partition !== "dev" && partition !== "test") {
      throw new Error("Cada documento gold debe pertenecer a train, dev o test.");
    }
    const sourceId = requireString(item.sourceId, "gold sourceId", 256);
    const genreId = requireString(item.genreId, "gold genreId", 256);
    sourceIds.add(sourceId);
    genreIds.add(genreId);
    documents.push(Object.freeze({
      documentId,
      revision: requireInteger(item.revision, "gold document revision"),
      language,
      languageTag,
      sourceResourceId,
      sourceSha256,
      sourceId,
      genreId,
      partition: partition as SourceGoldPartition,
      textLengthUtf16: requireInteger(item.textLengthUtf16, "gold textLengthUtf16", 0, 2_000_000)
    }));
  }
  const testDocuments = documents.filter(item => item.partition === "test");
  if (testDocuments.length === 0 || testDocuments.length === documents.length) {
    throw new Error("El corpus necesita un test separado y documentos no-test; no se admite evaluar sobre todo el corpus.");
  }
  if (testDocuments.length > MAX_SOURCE_ACQUISITION_DOCUMENTS) {
    throw new RangeError("La partición test supera el máximo de documentos por evaluación.");
  }
  if (sourceIds.size < 2 || genreIds.size < 2) {
    throw new Error("El corpus requiere al menos dos fuentes independientes y dos géneros/registros.");
  }
  const documentsByVariant = new Map<string, SourceAcquisitionGoldDocument[]>();
  for (const document of documents) {
    const key = document.languageTag.toLowerCase();
    const group = documentsByVariant.get(key) ?? [];
    group.push(document);
    documentsByVariant.set(key, group);
  }
  if (documentsByVariant.size > MAX_SOURCE_ACQUISITION_VARIANTS) {
    throw new RangeError("El corpus supera el máximo de variantes BCP 47 evaluables.");
  }
  for (const [languageTag, group] of documentsByVariant) {
    const variantSources = new Set(group.map(item => item.sourceId));
    const variantGenres = new Set(group.map(item => item.genreId));
    if (group.length < 3 || variantSources.size < 2 || variantGenres.size < 2 ||
        !group.some(item => item.partition === "test") ||
        !group.some(item => item.partition !== "test")) {
      throw new Error("Cada variante " + languageTag +
        " requiere al menos tres documentos, dos fuentes, dos géneros y un test separado.");
    }
  }
  const rawFamilies = readArray(record.families, "goldCorpus.families", FAMILIES.length);
  if (rawFamilies.length === 0) throw new Error("El corpus debe declarar al menos una familia evaluada.");
  const families = rawFamilies.map((item, index) => requireFamily(item, "families[" + index + "]"));
  if (new Set(families).size !== families.length) throw new Error("goldCorpus.families contiene duplicados.");

  const rawReviews = readArray(record.review, "goldCorpus.review", MAX_SOURCE_ACQUISITION_VARIANTS);
  const reviews: SourceAcquisitionGoldVariantReview[] = [];
  const reviewedTags = new Set<string>();
  for (let index = 0; index < rawReviews.length; index += 1) {
    const review = readRecord(rawReviews[index], "goldCorpus.review[" + index + "]");
    const language = requireLanguage(review.language, "review.language");
    const languageTag = requireLanguageTag(review.languageTag, language, "review.languageTag");
    const key = languageTag.toLowerCase();
    const variantDocuments = documentsByVariant.get(key);
    if (!variantDocuments || variantDocuments[0]!.language !== language) {
      throw new Error("La revisión cita una variante que no existe en el corpus.");
    }
    if (reviewedTags.has(key)) throw new Error("El corpus contiene revisiones duplicadas para una variante.");
    reviewedTags.add(key);
    if (review.status !== "approved") throw new Error("Cada variante requiere una revisión gold aprobada.");
    const reviewers = readArray(review.reviewerReferences, "reviewerReferences", 32)
      .map((item, reviewerIndex) => requireString(item, "reviewerReferences[" + reviewerIndex + "]", 256));
    if (reviewers.length < 2 || new Set(reviewers).size !== reviewers.length) {
      throw new Error("Cada variante requiere al menos dos revisores independientes con referencias distintas.");
    }
    const reviewedAt = requireUtcDate(review.reviewedAt, "reviewedAt");
    const evidenceReference = requireString(review.evidenceReference, "review.evidenceReference", 512);
    const adjudicationReference = requireString(review.adjudicationReference, "review.adjudicationReference", 512);
    reviews.push(Object.freeze({
      language, languageTag, status: "approved", reviewerReferences: Object.freeze(reviewers),
      reviewedAt, evidenceReference, adjudicationReference
    }));
  }
  if (reviewedTags.size !== documentsByVariant.size) {
    throw new Error("Cada variante BCP 47 del corpus necesita su propia revisión y adjudicación.");
  }

  const rawAnnotations = readArray(record.annotations, "goldCorpus.annotations", MAX_SOURCE_ACQUISITION_ANNOTATIONS);
  const annotations: SourceAcquisitionGoldAnnotation[] = [];
  const annotationIds = new Set<string>();
  const annotationKeys = new Set<string>();
  for (let index = 0; index < rawAnnotations.length; index += 1) {
    const item = readRecord(rawAnnotations[index], "goldCorpus.annotations[" + index + "]");
    const annotationId = requireString(item.annotationId, "annotationId", 256);
    if (annotationIds.has(annotationId)) throw new Error("El corpus contiene annotationIds duplicados.");
    annotationIds.add(annotationId);
    const documentId = requireString(item.documentId, "annotation.documentId", 256);
    const document = documents.find(value => value.documentId === documentId);
    if (!document || document.partition !== "test") throw new Error("Las anotaciones evaluadas deben pertenecer solo a documentos test del corpus.");
    const language = requireLanguage(item.language, "annotation.language");
    const languageTag = requireLanguageTag(item.languageTag, language, "annotation.languageTag");
    if (document.language !== language || document.languageTag.toLowerCase() !== languageTag.toLowerCase()) {
      throw new Error("El idioma/variante de una anotación no coincide con los metadatos de su documento.");
    }
    const family = requireFamily(item.family, "annotation.family");
    if (!families.includes(family)) throw new Error("Una anotación utiliza una familia no declarada por el corpus.");
    const revision = requireInteger(item.revision, "annotation.revision");
    if (revision !== document.revision) throw new Error("Una anotación pertenece a otra revisión documental.");
    const start = requireInteger(item.start, "annotation.start", 0, 2_000_000);
    const end = requireInteger(item.end, "annotation.end", 1, 2_000_000);
    if (end <= start) throw new Error("Una anotación gold tiene un span vacío o invertido.");
    const kind = requireString(item.kind, "annotation.kind", 128);
    const excerpt = requireString(item.excerpt, "annotation.excerpt", 10_000, true);
    const annotation: SourceAcquisitionGoldAnnotation = Object.freeze({
      annotationId, documentId, revision, language, languageTag, family, kind, start, end, excerpt
    });
    const key = annotationKey(annotation);
    if (annotationKeys.has(key)) throw new Error("El corpus contiene anotaciones gold duplicadas.");
    annotationKeys.add(key);
    annotations.push(annotation);
  }

  const rawCoverage = readArray(record.coverage, "goldCorpus.coverage", MAX_SOURCE_ACQUISITION_DOCUMENTS * FAMILIES.length);
  const coverage: SourceAcquisitionGoldCoverage[] = [];
  const coverageKeys = new Set<string>();
  const annotationCountByDocumentFamily = new Map<string, number>();
  for (const annotation of annotations) {
    const key = documentFamilyKey(annotation.documentId, annotation.family);
    annotationCountByDocumentFamily.set(key, (annotationCountByDocumentFamily.get(key) ?? 0) + 1);
  }
  for (let index = 0; index < rawCoverage.length; index += 1) {
    const item = readRecord(rawCoverage[index], "goldCorpus.coverage[" + index + "]");
    const documentId = requireString(item.documentId, "coverage.documentId", 256);
    const document = testDocuments.find(value => value.documentId === documentId);
    if (!document) throw new Error("La cobertura gold solo puede referir documentos test.");
    const family = requireFamily(item.family, "coverage.family");
    if (!families.includes(family)) throw new Error("La cobertura declara una familia no incluida en el corpus.");
    const key = documentFamilyKey(documentId, family);
    if (coverageKeys.has(key)) throw new Error("La cobertura contiene pares documento/familia duplicados.");
    coverageKeys.add(key);
    const expectedAnnotationCount = requireInteger(item.expectedAnnotationCount, "expectedAnnotationCount", 0, MAX_SOURCE_ACQUISITION_ANNOTATIONS);
    if (expectedAnnotationCount !== (annotationCountByDocumentFamily.get(key) ?? 0)) {
      throw new Error("El conteo de anotaciones no coincide con la cobertura adjudicada para " + documentId + "/" + family + ".");
    }
    if (typeof item.reviewedEmpty !== "boolean" ||
        item.reviewedEmpty !== (expectedAnnotationCount === 0)) {
      throw new Error("Una familia vacía debe estar marcada reviewedEmpty y una familia no vacía no puede estarlo.");
    }
    coverage.push(Object.freeze({ documentId, family, expectedAnnotationCount, reviewedEmpty: item.reviewedEmpty }));
  }
  if (coverageKeys.size !== testDocuments.length * families.length) {
    throw new Error("La matriz gold debe adjudicar cada familia para cada documento test, incluidos los resultados vacíos.");
  }

  const corpus: SourceAcquisitionGoldCorpus = Object.freeze({
    corpusId, corpusVersion, projectId, origin: origin as SourceGoldOrigin,
    creatorReferences: Object.freeze(creatorReferences),
    rightsGrantReference, provenanceReference, createdAt,
    documents: Object.freeze(documents), families: Object.freeze(families),
    coverage: Object.freeze(coverage), annotations: Object.freeze(annotations),
    review: Object.freeze(reviews)
  });
  return { corpus, documents: Object.freeze(documents), families: Object.freeze(families),
    coverage: Object.freeze(coverage), annotations: Object.freeze(annotations) };
}

function metricValue(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

/**
 * Evalúa límites y clases observables contra anotaciones gold aprobadas en
 * partición test. El resultado mide adquisición; nunca interpreta narrativa.
 */
export function evaluateSourceAcquisitionGold(
  inputValue: unknown,
  optionsValue: SourceAcquisitionGoldEvaluationOptions = {}
): SourceAcquisitionGoldEvaluationResult {
  const input = readRecord(inputValue, "input");
  const projectId = requireString(input.projectId, "input.projectId", 256);
  const corpusInfo = readCorpus(input.goldCorpus);
  if (corpusInfo.corpus.projectId !== projectId) throw new Error("El corpus gold pertenece a otro proyecto.");
  if (!isPlainRecord(optionsValue)) throw new TypeError("options debe ser un objeto plano.");
  const options = readRecord(optionsValue, "options");
  const maxCodePoints = Object.hasOwn(options, "maxCodePoints")
    ? requireInteger(options.maxCodePoints, "maxCodePoints", 1, MAX_SOURCE_ACQUISITION_CODE_POINTS)
    : DEFAULT_MAX_SOURCE_ACQUISITION_CODE_POINTS;
  const maxNumericCandidates=Object.hasOwn(options,"maxNumericCandidates")
    ?requireInteger(options.maxNumericCandidates,"maxNumericCandidates",1,MAX_SOURCE_NUMERIC_CANDIDATES)
    :DEFAULT_MAX_SOURCE_NUMERIC_CANDIDATES;
  const maxPunctuationMarks = Object.hasOwn(options, "maxPunctuationMarks")
    ? requireInteger(options.maxPunctuationMarks, "maxPunctuationMarks", 1, MAX_SOURCE_PUNCTUATION_MARKS)
    : DEFAULT_MAX_SOURCE_PUNCTUATION_MARKS;

  const testDocuments = corpusInfo.documents.filter(item => item.partition === "test");
  const rawSnapshots = readArray(input.snapshots, "input.snapshots", MAX_SOURCE_ACQUISITION_DOCUMENTS);
  if (rawSnapshots.length !== testDocuments.length) {
    throw new Error("Se debe proporcionar exactamente el conjunto completo de snapshots de la partición test.");
  }
  const snapshotsById = new Map<string, EvaluationSnapshot>();
  for (let index = 0; index < rawSnapshots.length; index += 1) {
    const snapshot = readRecord(rawSnapshots[index], "input.snapshots[" + index + "]");
    const documentId = requireString(snapshot.documentId, "snapshot.documentId", 256);
    if (snapshotsById.has(documentId)) throw new Error("Los snapshots test contienen documentIds duplicados.");
    const language = requireLanguage(snapshot.language, "snapshot.language");
    const languageTag = requireLanguageTag(snapshot.languageTag, language, "snapshot.languageTag");
    const sourceResourceId = requireString(snapshot.sourceResourceId, "snapshot.sourceResourceId", 256);
    const sourceSha256 = requireSha256(snapshot.sourceSha256, "snapshot.sourceSha256");
    const document = testDocuments.find(item => item.documentId === documentId);
    if (!document) throw new Error("Se entregó un snapshot ajeno a la partición test.");
    if (requireString(snapshot.projectId, "snapshot.projectId", 256) !== projectId ||
        requireInteger(snapshot.revision, "snapshot.revision") !== document.revision ||
        language !== document.language ||
        languageTag.toLowerCase() !== document.languageTag.toLowerCase() ||
        sourceResourceId !== document.sourceResourceId ||
        sourceSha256 !== document.sourceSha256 ||
        requireString(snapshot.text, "snapshot.text", 2_000_000, true).length !== document.textLengthUtf16) {
      throw new Error("Identidad, revisión, idioma o longitud del snapshot no coincide con el manifiesto gold.");
    }
    const evaluationSnapshot: EvaluationSnapshot = Object.freeze({
      projectId,
      documentId,
      revision: document.revision,
      language,
      languageTag,
      sourceResourceId,
      sourceSha256,
      ...(snapshot.title === undefined ? {} : { title: requireString(snapshot.title, "snapshot.title", 500) }),
      text: snapshot.text as string,
      sourceFormat: snapshot.sourceFormat as EvaluationSnapshot["sourceFormat"]
    });
    if (evaluationSnapshot.sourceFormat !== "txt" && evaluationSnapshot.sourceFormat !== "md" &&
        evaluationSnapshot.sourceFormat !== "epub" && evaluationSnapshot.sourceFormat !== "pdf" &&
        evaluationSnapshot.sourceFormat !== "docx" && evaluationSnapshot.sourceFormat !== "html" &&
        evaluationSnapshot.sourceFormat !== "unknown") {
      throw new Error("snapshot.sourceFormat no es compatible.");
    }
    snapshotsById.set(documentId, evaluationSnapshot);
  }
  for (const document of testDocuments) {
    if (!snapshotsById.has(document.documentId)) throw new Error("Falta el snapshot test " + document.documentId + ".");
  }

  for (const annotation of corpusInfo.annotations) {
    const snapshot = snapshotsById.get(annotation.documentId);
    if (!snapshot || annotation.end > snapshot.text.length ||
        snapshot.text.slice(annotation.start, annotation.end) !== annotation.excerpt) {
      throw new Error("La evidencia gold no coincide exactamente con el texto original en " + annotation.annotationId + ".");
    }
  }

  const familySet = new Set(corpusInfo.families);
  const evaluated: EvaluatedDocument[] = [];
  for (const document of testDocuments) {
    const snapshot = snapshotsById.get(document.documentId)!;
    const extracted = collectPredictions(snapshot, familySet, maxCodePoints, maxNumericCandidates, maxPunctuationMarks);
    evaluated.push(Object.freeze({
      source: snapshot,
      languageTag: document.languageTag,
      predictions: extracted.predictions,
      familyComplete: extracted.familyComplete
    }));
  }

  const metrics: SourceAcquisitionFamilyMetrics[] = [];
  const tagKeys = new Map<string, { language: NarrativeLanguageCode; languageTag: string }>();
  for (const document of testDocuments) {
    const key = document.languageTag.toLowerCase();
    if (!tagKeys.has(key)) tagKeys.set(key, { language: document.language, languageTag: document.languageTag });
  }
  for (const [tagKey, tag] of tagKeys) {
    const languageDocuments = evaluated.filter(item => item.languageTag.toLowerCase() === tagKey);
    for (const family of corpusInfo.families) {
      const documentIds = new Set(languageDocuments.map(item => item.source.documentId));
      const gold = corpusInfo.annotations.filter(item => documentIds.has(item.documentId) && item.family === family);
      const predicted = languageDocuments.flatMap(item => item.predictions.filter(value => value.family === family));
      const goldKeys = new Set(gold.map(annotationKey));
      const matched = new Set<string>();
      let truePositive = 0;
      let falsePositive = 0;
      for (const item of predicted) {
        const key = sourceSpanKey(item.documentId, item.family, item.kind, item.start, item.end);
        if (goldKeys.has(key) && !matched.has(key)) {
          matched.add(key);
          truePositive += 1;
        } else {
          falsePositive += 1;
        }
      }
      const falseNegative = gold.length - truePositive;
      const denominator = (2 * truePositive) + falsePositive + falseNegative;
      const partialDocuments = languageDocuments.filter(item => !item.familyComplete[family]);
      metrics.push(Object.freeze({
        language: tag.language,
        languageTag: tag.languageTag,
        family,
        status: (partialDocuments.length > 0 ? "partial" : "complete") as "partial" | "complete",
        documentCount: languageDocuments.length,
        completedDocumentCount: languageDocuments.length - partialDocuments.length,
        goldCount: gold.length,
        predictedCount: predicted.length,
        truePositive,
        falsePositive,
        falseNegative,
        precision: metricValue(truePositive, predicted.length),
        recall: metricValue(truePositive, gold.length),
        f1: denominator === 0 ? null : (2 * truePositive) / denominator,
        note: denominator === 0
          ? "Sin positivos gold ni predicciones; el resultado vacío quedó adjudicado explícitamente."
          : "Coincidencia estricta por documento, familia, etiqueta y span UTF-16 exacto."
      }));
    }
  }

  const languageCoverage: SourceAcquisitionLanguageCoverage[] = LANGUAGE_CODES.map(language => {
    const languageMetrics = metrics.filter(item => item.language === language);
    const testDocumentCount = testDocuments.filter(item => item.language === language).length;
    const variants = [...new Set(testDocuments.filter(item => item.language === language).map(item => item.languageTag))].sort();
    const measuredFamilies = languageMetrics.map(item => item.family);
    const partialFamilies = languageMetrics.filter(item => item.status === "partial").map(item => item.family);
    const coverageStatus: SourceAcquisitionLanguageCoverage["status"] =
      testDocumentCount === 0 ? "not-evaluable" : partialFamilies.length > 0 ? "partial" : "measured";
    return Object.freeze({
      language,
      status: coverageStatus,
      testDocumentCount,
      variants: Object.freeze(variants),
      measuredFamilies: Object.freeze(measuredFamilies),
      partialFamilies: Object.freeze(partialFamilies)
    });
  });
  const partial = metrics.some(item => item.status === "partial");
  return Object.freeze({
    evaluator: "narrative-intelligence/source-acquisition-gold-evaluation",
    version: SOURCE_ACQUISITION_GOLD_EVALUATION_VERSION,
    sourceSurfaceVersion: SOURCE_SURFACE_OBSERVATIONS_VERSION,
    projectId,
    corpusId: corpusInfo.corpus.corpusId,
    corpusVersion: corpusInfo.corpus.corpusVersion,
    evaluatedPartition: "test",
    status: (partial ? "partial" : "complete") as "partial" | "complete",
    evaluationMode: "exact-span-and-kind",
    languageCoverage: Object.freeze(languageCoverage),
    metrics: Object.freeze(metrics),
    warnings: Object.freeze([
      "El estado measured solo indica que se ejecutó la comparación gold; no significa que se haya superado un umbral lingüístico.",
      "Derechos, autoría, independencia y competencia de los revisores son referencias declaradas por quien aporta el corpus; este evaluador no autentica personas ni contratos.",
      "sourceResourceId y sourceSha256 se contrastan con el manifiesto declarado; el hash debe haber sido calculado y auditado previamente por el intake de Área 1, no por esta API.",
      "Cada variante requiere su propio registro de revisión con dos referencias de revisor y adjudicación; las referencias no autentican competencia profesional.",
      "El informe no contiene texto del manuscrito y no calcula promedios globales entre idiomas; cada variante y familia se informa por separado."
    ]),
    omissions: partial
      ? Object.freeze(["Una o más familias alcanzaron límites de extracción; consulte el estado parcial por idioma/variante/familia."])
      : Object.freeze([]),
    gateEffect: "none"
  });
}
