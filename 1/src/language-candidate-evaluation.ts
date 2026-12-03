import { foldUnicodeCase } from "./unicode-case-fold.js";
/**
 * LNG-003B/C: rights-reviewed evaluation harness for candidate retrieval.
 * It measures coverage by language and evidence strata; it never assigns or calibrates a language.
 */
import { LANGUAGE_CATALOG } from "./language-catalog.js";
import type { CataloguedLanguageCode } from "./language-catalog.js";
import { collectLanguageEvidenceCandidates } from "./language-evidence-candidates.js";
import type {
  LanguageEvidenceCandidate,
  LanguageEvidenceLimits,
  LanguageEvidenceResult
} from "./language-evidence-candidates.js";

export const LANGUAGE_CANDIDATE_EVALUATION_SCHEMA_VERSION = "1.1.0" as const;
export const MAX_LANGUAGE_CANDIDATE_EVALUATION_FIXTURES = 500;
export const MAX_LANGUAGE_CANDIDATE_EVALUATION_TEXT_UNITS = 2 * 1024 * 1024;

export type LanguageCandidateFixtureKind = "single-language" | "mixed-language" | "unknown";
export type LanguageCandidateDocumentFormat = "txt" | "markdown" | "epub" | "pdf" | "docx" | "other";
export type LanguageCandidateLengthBand = "short" | "medium" | "long";
export type LanguageCandidateStratumDimension = "format" | "genre" | "length-band" | "writing-system" | "direction";

export interface LanguageCandidateFixtureStrata {
  /** Caller-supplied corpus metadata; not independently detected from the file. */
  readonly format?: LanguageCandidateDocumentFormat;
  /** Caller-supplied genre label, normalized to NFC, trimmed, whitespace-collapsed and lowercase. */
  readonly genre?: string;
}

export interface LanguageCandidateStratumMetrics {
  readonly dimension: LanguageCandidateStratumDimension;
  readonly value: string;
  readonly fixtureCount: number;
  readonly labeledFixtureCount: number;
  readonly labeledLanguageOccurrences: number;
  readonly retrievedLabeledLanguageOccurrences: number;
  readonly labeledCandidateOccurrences: number;
  readonly candidateRecall: number | null;
  readonly candidatePrecision: number | null;
  readonly unknownFixtureCount: number;
  readonly unknownFixturesWithCandidates: number;
  readonly unknownFixtureCandidateRate: number | null;
}

export interface LanguageCandidateEvaluationFixture {
  readonly id: string;
  readonly kind: LanguageCandidateFixtureKind;
  readonly source: unknown;
  readonly expectedBaseLanguages: readonly CataloguedLanguageCode[];
  /** Optional per-fixture limits forwarded to LNG-003A. */
  readonly limits?: LanguageEvidenceLimits;
  /** Optional caller-supplied corpus strata. */
  readonly strata?: LanguageCandidateFixtureStrata;
}

export interface LanguageCandidateEvaluationLimits {
  readonly maxFixtures?: number;
  readonly maxAggregateTextUnits?: number;
}

export interface LanguageCandidateEvaluationInput {
  readonly datasetId: string;
  readonly datasetVersion: string;
  readonly provenance: string;
  readonly rightsReviewed: true;
  readonly fixtures: readonly LanguageCandidateEvaluationFixture[];
  readonly limits?: LanguageCandidateEvaluationLimits;
}

export interface LanguageCandidateFixtureMetrics {
  readonly fixtureId: string;
  readonly kind: LanguageCandidateFixtureKind;
  readonly evidenceStatus: "complete" | "partial";
  readonly expectedBaseLanguages: readonly CataloguedLanguageCode[];
  readonly candidateBaseLanguages: readonly CataloguedLanguageCode[];
  readonly retrievedExpectedLanguages: readonly CataloguedLanguageCode[];
  readonly missedExpectedLanguages: readonly CataloguedLanguageCode[];
  readonly nonExpectedCandidateLanguages: readonly CataloguedLanguageCode[];
  readonly candidateRecall: number | null;
  readonly tokenCount: number;
  readonly warningCount: number;
}

export interface LanguageCandidatePerLanguageMetrics {
  readonly baseLanguage: CataloguedLanguageCode;
  readonly examples: number;
  readonly candidateRetrievedExamples: number;
  readonly candidateMissedExamples: number;
  readonly candidateRecall: number | null;
  readonly candidateAdditionalExamples: number;
  readonly candidatePrecision: number | null;
  readonly scriptCompatibleHits: number;
  readonly lexicalMarkerHits: number;
}

export interface LanguageCandidateEvaluationSuccess {
  readonly schemaVersion: typeof LANGUAGE_CANDIDATE_EVALUATION_SCHEMA_VERSION;
  readonly status: "complete" | "partial";
  readonly dataset: {
    readonly datasetId: string;
    readonly datasetVersion: string;
    readonly provenance: string;
    readonly rightsReviewed: true;
  };
  readonly metrics: {
    readonly fixtureCount: number;
    readonly singleLanguageFixtureCount: number;
    readonly mixedLanguageFixtureCount: number;
    readonly unknownFixtureCount: number;
    readonly labeledLanguageOccurrences: number;
    readonly retrievedLabeledLanguageOccurrences: number;
    readonly labeledCandidateOccurrences: number;
    readonly candidateRecall: number | null;
    readonly candidatePrecision: number | null;
    readonly macroCandidateRecall: number | null;
    readonly meanCandidatesPerFixture: number;
    readonly nonExpectedCandidateOccurrences: number;
    readonly meanNonExpectedCandidatesPerLabeledFixture: number | null;
    readonly mixedFixturesFullyRetrieved: number;
    readonly mixedCompleteRetrievalRate: number | null;
    readonly unknownFixturesWithCandidates: number;
    readonly unknownFixtureCandidateRate: number | null;
    readonly exactCandidateSetMatches: number;
    readonly exactCandidateSetMatchRate: number | null;
    readonly languageAssignmentCount: 0;
  };
  readonly perLanguage: readonly LanguageCandidatePerLanguageMetrics[];
  readonly strata: readonly LanguageCandidateStratumMetrics[];
  readonly fixtures: readonly LanguageCandidateFixtureMetrics[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface LanguageCandidateEvaluationFailure {
  readonly schemaVersion: typeof LANGUAGE_CANDIDATE_EVALUATION_SCHEMA_VERSION;
  readonly status: "rejected" | "unavailable";
  readonly datasetId: string | null;
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly fixtureId?: string;
  };
}

export type LanguageCandidateEvaluationResult =
  | LanguageCandidateEvaluationSuccess
  | LanguageCandidateEvaluationFailure;

interface MutableLanguageMetrics {
  examples: number;
  retrieved: number;
  predicted: number;
  scriptCompatibleHits: number;
  lexicalMarkerHits: number;
}

interface MutableStratumMetrics {
  readonly dimension: LanguageCandidateStratumDimension;
  readonly value: string;
  fixtureCount: number;
  labeledFixtureCount: number;
  labeledLanguageOccurrences: number;
  retrievedLabeledLanguageOccurrences: number;
  labeledCandidateOccurrences: number;
  unknownFixtureCount: number;
  unknownFixturesWithCandidates: number;
}

const LANGUAGE_CODES = new Set<CataloguedLanguageCode>(LANGUAGE_CATALOG.map((entry) => entry.tag));
const DOCUMENT_FORMATS = new Set<LanguageCandidateDocumentFormat>([
  "txt", "markdown", "epub", "pdf", "docx", "other"
]);
const STRATUM_DIMENSION_ORDER: readonly LanguageCandidateStratumDimension[] = Object.freeze([
  "format", "genre", "length-band", "writing-system", "direction"
]);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validLimit = (value: unknown, min: number, max: number): value is number =>
  isSafeInteger(value) && value >= min && value <= max;
const validLabel = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const isLanguageCode = (value: unknown): value is CataloguedLanguageCode =>
  typeof value === "string" && LANGUAGE_CODES.has(value as CataloguedLanguageCode);

const LIMITATIONS = Object.freeze([
  "El recall mide si la etiqueta gold aparece entre los candidatos; no mide identificación final ni exactitud de idioma.",
  "Los candidatos adicionales no se cuentan como falsos positivos definitivos: el preclasificador conserva ambigüedades.",
  "Las métricas dependen de las etiquetas y de la representatividad del corpus aportado por el llamador.",
  "No se aprende ni se modifica ningún umbral con este evaluador; el resultado no cambia el comportamiento del preclasificador.",
  "La revisión de derechos es una declaración del llamador y debe corresponder a documentación externa del corpus."
]);

function fail(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  datasetId: string | null,
  fixtureId?: string
): LanguageCandidateEvaluationFailure {
  return Object.freeze({
    schemaVersion: LANGUAGE_CANDIDATE_EVALUATION_SCHEMA_VERSION,
    status,
    datasetId,
    error: Object.freeze({
      code,
      message,
      ...(fixtureId === undefined ? {} : { fixtureId })
    })
  });
}

function sortedCodes(values: Iterable<CataloguedLanguageCode>): readonly CataloguedLanguageCode[] {
  return Object.freeze([...values].sort());
}

function lengthBand(textLengthUtf16: number): LanguageCandidateLengthBand {
  if (textLengthUtf16 <= 1_024) return "short";
  if (textLengthUtf16 <= 10_240) return "medium";
  return "long";
}

function normalizeGenre(value: string): string {
  return foldUnicodeCase(value.trim().replace(/\s+/gu, " "));
}

function writingSystemStratum(
  scripts: readonly { readonly code: string }[],
  unclassifiedLetterCount: number,
  letterCount: number
): string {
  const observed = scripts.map((script) => script.code).sort();
  if (unclassifiedLetterCount > 0) observed.push("unclassified");
  if (observed.length > 0) return observed.join("+");
  return letterCount === 0 ? "no-letters" : "unclassified";
}

/** Evaluates candidate retrieval against caller-labelled, rights-reviewed fixtures. */
export function evaluateLanguageCandidateDataset(input: unknown): LanguageCandidateEvaluationResult {
  if (!isRecord(input)) return fail("rejected", "invalid-input", "La solicitud debe ser un objeto.", null);

  const datasetId = input.datasetId;
  if (!validLabel(datasetId, 128)) {
    return fail("rejected", "invalid-dataset-id", "datasetId debe ser una cadena no vacía de hasta 128 caracteres.", null);
  }
  const datasetVersion = input.datasetVersion;
  if (!validLabel(datasetVersion, 64)) {
    return fail("rejected", "invalid-dataset-version", "datasetVersion debe ser una cadena no vacía de hasta 64 caracteres.", datasetId);
  }
  const provenance = input.provenance;
  if (!validLabel(provenance, 512)) {
    return fail("rejected", "invalid-dataset-provenance", "provenance debe describir la procedencia del conjunto.", datasetId);
  }
  if (input.rightsReviewed !== true) {
    return fail("rejected", "dataset-rights-not-reviewed", "El corpus debe tener revisión de derechos y autorización de uso declaradas.", datasetId);
  }
  if (!Array.isArray(input.fixtures) || input.fixtures.length === 0) {
    return fail("rejected", "invalid-fixtures", "Se requiere una lista no vacía de fixtures etiquetados.", datasetId);
  }
  const fixtures = input.fixtures as readonly unknown[];
  if (input.limits !== undefined && !isRecord(input.limits)) {
    return fail("rejected", "invalid-limits", "Los límites deben formar un objeto.", datasetId);
  }

  const limits = isRecord(input.limits) ? input.limits : {};
  const maxFixtures = limits.maxFixtures ?? MAX_LANGUAGE_CANDIDATE_EVALUATION_FIXTURES;
  const maxAggregateTextUnits = limits.maxAggregateTextUnits ?? MAX_LANGUAGE_CANDIDATE_EVALUATION_TEXT_UNITS;
  if (!validLimit(maxFixtures, 1, MAX_LANGUAGE_CANDIDATE_EVALUATION_FIXTURES) ||
      !validLimit(maxAggregateTextUnits, 1, MAX_LANGUAGE_CANDIDATE_EVALUATION_TEXT_UNITS) ||
      fixtures.length > maxFixtures) {
    return fail("rejected", "invalid-evaluation-budget", "La cantidad de fixtures o el presupuesto global excede los límites admitidos.", datasetId);
  }

  const fixtureIds = new Set<string>();
  const mutableMetrics = new Map<CataloguedLanguageCode, MutableLanguageMetrics>(
    LANGUAGE_CATALOG.map((entry) => [entry.tag, {
      examples: 0,
      retrieved: 0,
      predicted: 0,
      scriptCompatibleHits: 0,
      lexicalMarkerHits: 0
    }])
  );
  const fixtureResults: LanguageCandidateFixtureMetrics[] = [];
  const mutableStrata = new Map<string, MutableStratumMetrics>();
  let aggregateTextUnits = 0;
  let partial = false;
  let singleLanguageFixtureCount = 0;
  let mixedLanguageFixtureCount = 0;
  let unknownFixtureCount = 0;
  let labeledLanguageOccurrences = 0;
  let retrievedLabeledLanguageOccurrences = 0;
  let labeledCandidateOccurrences = 0;
  let totalCandidates = 0;
  let nonExpectedCandidateOccurrences = 0;
  let mixedFixturesFullyRetrieved = 0;
  let unknownFixturesWithCandidates = 0;
  let exactCandidateSetMatches = 0;
  let labeledFixtureCount = 0;

  for (const rawFixture of fixtures) {
    if (!isRecord(rawFixture)) {
      return fail("rejected", "invalid-fixture", "Cada fixture debe ser un objeto.", datasetId);
    }
    const fixtureId = rawFixture.id;
    if (!validLabel(fixtureId, 128)) {
      return fail("rejected", "invalid-fixture-id", "Cada fixture debe tener un id no vacío de hasta 128 caracteres.", datasetId);
    }
    if (fixtureIds.has(fixtureId)) {
      return fail("rejected", "duplicate-fixture-id", "Los IDs de fixtures deben ser únicos.", datasetId, fixtureId);
    }
    fixtureIds.add(fixtureId);

    const kind = rawFixture.kind;
    if (kind !== "single-language" && kind !== "mixed-language" && kind !== "unknown") {
      return fail("rejected", "invalid-fixture-kind", "El tipo de fixture debe ser single-language, mixed-language o unknown.", datasetId, fixtureId);
    }
    const expectedRaw = rawFixture.expectedBaseLanguages;
    if (!Array.isArray(expectedRaw)) {
      return fail("rejected", "invalid-expected-languages", "expectedBaseLanguages debe ser una lista.", datasetId, fixtureId);
    }
    const expectedValues: readonly unknown[] = expectedRaw;
    const expected: CataloguedLanguageCode[] = [];
    const expectedSet = new Set<CataloguedLanguageCode>();
    for (const rawCode of expectedValues) {
      if (!isLanguageCode(rawCode)) {
        return fail("rejected", "unsupported-gold-language", "La etiqueta gold debe ser uno de los 30 idiomas base catalogados.", datasetId, fixtureId);
      }
      if (expectedSet.has(rawCode)) {
        return fail("rejected", "duplicate-gold-language", "No se permiten idiomas gold duplicados dentro de un fixture.", datasetId, fixtureId);
      }
      expected.push(rawCode);
      expectedSet.add(rawCode);
    }
    if ((kind === "single-language" && expected.length !== 1) ||
        (kind === "mixed-language" && expected.length < 2) ||
        (kind === "unknown" && expected.length !== 0)) {
      return fail("rejected", "fixture-kind-label-mismatch", "La cantidad de idiomas gold no coincide con el tipo de fixture.", datasetId, fixtureId);
    }

    const rawStrata = rawFixture.strata;
    if (rawStrata !== undefined && !isRecord(rawStrata)) {
      return fail("rejected", "invalid-fixture-strata", "strata debe ser un objeto.", datasetId, fixtureId);
    }
    const strata = isRecord(rawStrata) ? rawStrata : {};
    if (Object.keys(strata).some((key) => key !== "format" && key !== "genre")) {
      return fail("rejected", "unsupported-fixture-stratum", "strata solo admite format y genre.", datasetId, fixtureId);
    }
    const formatValue = strata.format;
    if (formatValue !== undefined &&
        (typeof formatValue !== "string" || !DOCUMENT_FORMATS.has(formatValue as LanguageCandidateDocumentFormat))) {
      return fail("rejected", "invalid-fixture-format", "format debe ser txt, markdown, epub, pdf, docx u other.", datasetId, fixtureId);
    }
    const genreValue = strata.genre;
    if (genreValue !== undefined && (typeof genreValue !== "string" || !validLabel(genreValue, 64))) {
      return fail("rejected", "invalid-fixture-genre", "genre debe ser una etiqueta no vacía de hasta 64 unidades.", datasetId, fixtureId);
    }
    const normalizedGenre = typeof genreValue === "string" ? normalizeGenre(genreValue) : undefined;
    if (normalizedGenre !== undefined && normalizedGenre.length === 0) {
      return fail("rejected", "invalid-fixture-genre", "genre no puede quedar vacío tras normalizarse.", datasetId, fixtureId);
    }

    const source = rawFixture.source;
    if (!isRecord(source) || typeof source.text !== "string") {
      return fail("rejected", "invalid-fixture-source", "Cada fixture debe incluir una fuente textual válida.", datasetId, fixtureId);
    }
    aggregateTextUnits += source.text.length;
    if (aggregateTextUnits > maxAggregateTextUnits) {
      return fail("rejected", "aggregate-text-budget-exceeded", "El texto agregado excede el presupuesto del conjunto.", datasetId, fixtureId);
    }

    const evidenceInput = rawFixture.limits === undefined
      ? source
      : { ...source, limits: rawFixture.limits };
    const evidenceResult: LanguageEvidenceResult = collectLanguageEvidenceCandidates(evidenceInput);
    if ("error" in evidenceResult) {
      return fail(evidenceResult.status, evidenceResult.error.code, evidenceResult.error.message, datasetId, fixtureId);
    }
    if (evidenceResult.status === "partial") partial = true;

    const candidateByLanguage = new Map<CataloguedLanguageCode, LanguageEvidenceCandidate>(
      evidenceResult.candidates.map((candidate) => [candidate.baseLanguage, candidate])
    );
    const candidateCodes = sortedCodes(candidateByLanguage.keys());
    const retrievedExpected = expected.filter((code) => candidateByLanguage.has(code));
    const missedExpected = expected.filter((code) => !candidateByLanguage.has(code));
    const nonExpected = candidateCodes.filter((code) => !expectedSet.has(code));
    const candidateRecall = expected.length === 0 ? null : retrievedExpected.length / expected.length;

    totalCandidates += candidateCodes.length;
    labeledLanguageOccurrences += expected.length;
    retrievedLabeledLanguageOccurrences += retrievedExpected.length;
    if (expected.length > 0) {
      labeledFixtureCount++;
      labeledCandidateOccurrences += candidateCodes.length;
      nonExpectedCandidateOccurrences += nonExpected.length;
      for (const candidate of candidateByLanguage.values()) {
        const metric = mutableMetrics.get(candidate.baseLanguage);
        if (!metric) throw new Error("El mapa de métricas no contiene una lengua candidata del catálogo.");
        metric.predicted++;
      }
    }

    for (const expectedCode of expected) {
      const metric = mutableMetrics.get(expectedCode);
      if (!metric) throw new Error("El mapa de métricas no contiene una lengua del catálogo.");
      metric.examples++;
      const candidate = candidateByLanguage.get(expectedCode);
      if (candidate) {
        metric.retrieved++;
        if (candidate.scriptCompatible) metric.scriptCompatibleHits++;
        if (candidate.evidenceKinds.includes("lexical-marker")) metric.lexicalMarkerHits++;
      }
    }

    if (kind === "single-language") singleLanguageFixtureCount++;
    if (kind === "mixed-language") {
      mixedLanguageFixtureCount++;
      if (missedExpected.length === 0) mixedFixturesFullyRetrieved++;
    }
    if (kind === "unknown") {
      unknownFixtureCount++;
      if (candidateCodes.length > 0) unknownFixturesWithCandidates++;
    }
    if (expected.length > 0 && candidateCodes.length === expected.length &&
        expected.every((code) => candidateByLanguage.has(code))) {
      exactCandidateSetMatches++;
    }

    const derivedStrata: { dimension: LanguageCandidateStratumDimension; value: string }[] = [
      { dimension: "length-band", value: lengthBand(source.text.length) },
      {
        dimension: "writing-system",
        value: writingSystemStratum(
          evidenceResult.writingSystem.scripts,
          evidenceResult.writingSystem.unclassifiedLetterCount,
          evidenceResult.writingSystem.letterCount
        )
      },
      { dimension: "direction", value: evidenceResult.direction.flow }
    ];
    if (typeof formatValue === "string") derivedStrata.push({ dimension: "format", value: formatValue });
    if (normalizedGenre !== undefined) derivedStrata.push({ dimension: "genre", value: normalizedGenre });

    for (const stratum of derivedStrata) {
      const key = JSON.stringify([stratum.dimension, stratum.value]);
      let metric = mutableStrata.get(key);
      if (!metric) {
        metric = {
          dimension: stratum.dimension,
          value: stratum.value,
          fixtureCount: 0,
          labeledFixtureCount: 0,
          labeledLanguageOccurrences: 0,
          retrievedLabeledLanguageOccurrences: 0,
          labeledCandidateOccurrences: 0,
          unknownFixtureCount: 0,
          unknownFixturesWithCandidates: 0
        };
        mutableStrata.set(key, metric);
      }
      metric.fixtureCount++;
      if (kind === "unknown") {
        metric.unknownFixtureCount++;
        if (candidateCodes.length > 0) metric.unknownFixturesWithCandidates++;
      } else {
        metric.labeledFixtureCount++;
        metric.labeledLanguageOccurrences += expected.length;
        metric.retrievedLabeledLanguageOccurrences += retrievedExpected.length;
        metric.labeledCandidateOccurrences += candidateCodes.length;
      }
    }

    fixtureResults.push(Object.freeze({
      fixtureId,
      kind,
      evidenceStatus: evidenceResult.status,
      expectedBaseLanguages: sortedCodes(expected),
      candidateBaseLanguages: candidateCodes,
      retrievedExpectedLanguages: sortedCodes(retrievedExpected),
      missedExpectedLanguages: sortedCodes(missedExpected),
      nonExpectedCandidateLanguages: nonExpected,
      candidateRecall,
      tokenCount: evidenceResult.metrics.tokensExamined,
      warningCount: evidenceResult.warnings.length
    }));
  }

  const perLanguage: LanguageCandidatePerLanguageMetrics[] = LANGUAGE_CATALOG.map((entry) => {
    const metric = mutableMetrics.get(entry.tag);
    if (!metric) throw new Error("Falta una métrica de idioma catalogado.");
    return Object.freeze({
      baseLanguage: entry.tag,
      examples: metric.examples,
      candidateRetrievedExamples: metric.retrieved,
      candidateMissedExamples: metric.examples - metric.retrieved,
      candidateRecall: metric.examples === 0 ? null : metric.retrieved / metric.examples,
      candidateAdditionalExamples: metric.predicted - metric.retrieved,
      candidatePrecision: metric.predicted === 0 ? null : metric.retrieved / metric.predicted,
      scriptCompatibleHits: metric.scriptCompatibleHits,
      lexicalMarkerHits: metric.lexicalMarkerHits
    });
  });

  const strataMetrics: LanguageCandidateStratumMetrics[] = [...mutableStrata.values()]
    .sort((a, b) => {
      const dimensionOrder = STRATUM_DIMENSION_ORDER.indexOf(a.dimension) -
        STRATUM_DIMENSION_ORDER.indexOf(b.dimension);
      if (dimensionOrder !== 0) return dimensionOrder;
      return a.value < b.value ? -1 : a.value > b.value ? 1 : 0;
    })
    .map((metric) => Object.freeze({
      dimension: metric.dimension,
      value: metric.value,
      fixtureCount: metric.fixtureCount,
      labeledFixtureCount: metric.labeledFixtureCount,
      labeledLanguageOccurrences: metric.labeledLanguageOccurrences,
      retrievedLabeledLanguageOccurrences: metric.retrievedLabeledLanguageOccurrences,
      labeledCandidateOccurrences: metric.labeledCandidateOccurrences,
      candidateRecall: metric.labeledLanguageOccurrences === 0
        ? null
        : metric.retrievedLabeledLanguageOccurrences / metric.labeledLanguageOccurrences,
      candidatePrecision: metric.labeledCandidateOccurrences === 0
        ? null
        : metric.retrievedLabeledLanguageOccurrences / metric.labeledCandidateOccurrences,
      unknownFixtureCount: metric.unknownFixtureCount,
      unknownFixturesWithCandidates: metric.unknownFixturesWithCandidates,
      unknownFixtureCandidateRate: metric.unknownFixtureCount === 0
        ? null
        : metric.unknownFixturesWithCandidates / metric.unknownFixtureCount
    }));

  const supportedLanguageRecalls = perLanguage
    .filter((metric) => metric.candidateRecall !== null)
    .map((metric) => metric.candidateRecall as number);
  const candidateRecall = labeledLanguageOccurrences === 0
    ? null
    : retrievedLabeledLanguageOccurrences / labeledLanguageOccurrences;
  const macroCandidateRecall = supportedLanguageRecalls.length === 0
    ? null
    : supportedLanguageRecalls.reduce((sum, value) => sum + value, 0) / supportedLanguageRecalls.length;
  const mixedCompleteRetrievalRate = mixedLanguageFixtureCount === 0
    ? null
    : mixedFixturesFullyRetrieved / mixedLanguageFixtureCount;
  const unknownFixtureCandidateRate = unknownFixtureCount === 0
    ? null
    : unknownFixturesWithCandidates / unknownFixtureCount;
  const exactCandidateSetMatchRate = labeledFixtureCount === 0
    ? null
    : exactCandidateSetMatches / labeledFixtureCount;
  const meanNonExpectedCandidatesPerLabeledFixture = labeledFixtureCount === 0
    ? null
    : nonExpectedCandidateOccurrences / labeledFixtureCount;

  const warnings = [
    "El recall mide recuperación de candidatos, no identificación final ni confianza.",
    "Los candidatos no esperados describen sobreinclusión, no falsos positivos definitivos."
  ];
  if (unknownFixturesWithCandidates > 0) {
    warnings.push("Hay fixtures unknown con candidatos; deben revisarse como ambigüedad o sobreinclusión.");
  }
  if (partial) warnings.push("Uno o más fixtures alcanzaron límites internos y produjeron evidencia parcial.");

  return Object.freeze({
    schemaVersion: LANGUAGE_CANDIDATE_EVALUATION_SCHEMA_VERSION,
    status: partial ? "partial" : "complete",
    dataset: Object.freeze({
      datasetId,
      datasetVersion,
      provenance,
      rightsReviewed: true
    }),
    metrics: Object.freeze({
      fixtureCount: fixtureResults.length,
      singleLanguageFixtureCount,
      mixedLanguageFixtureCount,
      unknownFixtureCount,
      labeledLanguageOccurrences,
      retrievedLabeledLanguageOccurrences,
      labeledCandidateOccurrences,
      candidateRecall,
      candidatePrecision: labeledCandidateOccurrences === 0
        ? null
        : retrievedLabeledLanguageOccurrences / labeledCandidateOccurrences,
      macroCandidateRecall,
      meanCandidatesPerFixture: totalCandidates / fixtureResults.length,
      nonExpectedCandidateOccurrences,
      meanNonExpectedCandidatesPerLabeledFixture,
      mixedFixturesFullyRetrieved,
      mixedCompleteRetrievalRate,
      unknownFixturesWithCandidates,
      unknownFixtureCandidateRate,
      exactCandidateSetMatches,
      exactCandidateSetMatchRate,
      languageAssignmentCount: 0 as const
    }),
    perLanguage: Object.freeze(perLanguage),
    strata: Object.freeze(strataMetrics),
    fixtures: Object.freeze(fixtureResults),
    warnings: Object.freeze(warnings),
    limitations: LIMITATIONS
  });
}
