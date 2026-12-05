import type { EngineLanguage } from "./contracts.js";
import { TARGET_CORPUS_LANGUAGES } from "./multilingual-corpus-readiness.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE, TARGET_CORPUS_VARIANT_TAG_COUNT } from "./multilingual-corpus-target-variants.js";

export const MULTILINGUAL_INTERPRETATION_EVALUATION_VERSION = "0.3.0";
export const MAX_MULTILINGUAL_EVALUATION_RECORDS = 5_000;
export const MAX_MULTILINGUAL_EVALUATION_ANNOTATIONS = 500_000;
export const MAX_MULTILINGUAL_EVALUATION_UNITS = 500_000;

export type InterpretationFindingStatus = "supported" | "candidate" | "ambiguous" | "insufficient-evidence";
export type InterpretationUnitStatus = "analyzed" | "abstained";

export interface InterpretationEvaluationRecord {
  readonly recordId: string;
  readonly sourceDocumentId: string;
  readonly language: Exclude<EngineLanguage, "und">;
  /** Etiqueta regional/variante exacta; omisión significa el tag base del idioma. */
  readonly variantTag?: string;
  readonly partition: "test";
  readonly textLengthUtf16: number;
  readonly sourceSha256: string;
  readonly canonicalTextSha256: string;
  readonly sourceIntegrityVerified: boolean;
  readonly canonicalIntegrityVerified: boolean;
  readonly sourceOriginalLanguage: boolean;
  readonly rightsApproved: boolean;
  readonly privacyApproved: boolean;
}

export interface InterpretationGoldAnnotation {
  readonly annotationId: string;
  readonly recordId: string;
  readonly language: Exclude<EngineLanguage, "und">;
  readonly variantTag?: string;
  readonly phenomenon: string;
  readonly label: string;
  readonly start: number;
  readonly end: number;
  readonly reviewerReferences: readonly string[];
  readonly adjudicated: boolean;
}

export interface InterpretationSystemFinding {
  readonly findingId: string;
  readonly recordId: string;
  readonly language: Exclude<EngineLanguage, "und">;
  readonly variantTag?: string;
  readonly phenomenon: string;
  readonly label: string;
  readonly start: number;
  readonly end: number;
  readonly status: InterpretationFindingStatus;
}

export interface InterpretationEvaluationUnit {
  readonly recordId: string;
  readonly language: Exclude<EngineLanguage, "und">;
  readonly variantTag?: string;
  readonly phenomenon: string;
  readonly status: InterpretationUnitStatus;
  readonly goldReviewStatus: "adjudicated" | "pending";
  readonly goldReviewerReferences: readonly string[];
  readonly goldAdjudicated: boolean;
  readonly abstentionReason?: string;
}

export interface MultilingualInterpretationEvaluationInput {
  readonly records: readonly InterpretationEvaluationRecord[];
  readonly goldAnnotations: readonly InterpretationGoldAnnotation[];
  readonly systemFindings: readonly InterpretationSystemFinding[];
  readonly units: readonly InterpretationEvaluationUnit[];
}

export interface InterpretationPhenomenonMetrics {
  readonly language: Exclude<EngineLanguage, "und">;
  readonly variantTag: string;
  readonly phenomenon: string;
  readonly testDocumentCount: number;
  readonly analyzedUnitCount: number;
  readonly abstainedUnitCount: number;
  readonly coverage: number | null;
  readonly goldPositiveCount: number;
  readonly goldReviewedUnitCount: number;
  readonly goldPendingUnitCount: number;
  readonly predictedPositiveCount: number;
  readonly supportedPredictionCount: number;
  readonly candidatePredictionCount: number;
  readonly truePositiveCount: number;
  readonly falsePositiveCount: number;
  readonly falseNegativeCount: number;
  readonly ambiguousFindingCount: number;
  readonly insufficientEvidenceFindingCount: number;
  readonly precision: number | null;
  readonly recall: number | null;
  readonly f1: number | null;
}

export interface InterpretationLanguageCoverage {
  readonly language: Exclude<EngineLanguage, "und">;
  readonly status: "not-evaluated" | "partial" | "measured";
  readonly testDocumentCount: number;
  readonly evaluatedDocumentCount: number;
  readonly phenomenonCount: number;
  readonly goldPositiveCount: number;
  readonly goldReviewedUnitCount: number;
  readonly goldPendingUnitCount: number;
  readonly analyzedUnitCount: number;
  readonly abstainedUnitCount: number;
  readonly coverage: number | null;
}

export interface InterpretationVariantCoverage {
  readonly language: Exclude<EngineLanguage, "und">;
  readonly variantTag: string;
  readonly status: "not-evaluated" | "partial" | "measured";
  readonly testDocumentCount: number;
  readonly evaluatedDocumentCount: number;
  readonly phenomenonCount: number;
  readonly goldPositiveCount: number;
  readonly goldReviewedUnitCount: number;
  readonly goldPendingUnitCount: number;
  readonly analyzedUnitCount: number;
  readonly abstainedUnitCount: number;
  readonly coverage: number | null;
}

export interface MultilingualInterpretationEvaluationReport {
  readonly version: string;
  readonly status: "complete" | "partial" | "not-evaluated";
  readonly metrics: readonly InterpretationPhenomenonMetrics[];
  readonly languageCoverage: readonly InterpretationLanguageCoverage[];
  readonly variantCoverage: readonly InterpretationVariantCoverage[];
  readonly languageCount: 30;
  readonly variantCount: 97;
  readonly languagesWithGoldCount: number;
  readonly languagesNotEvaluatedCount: number;
  readonly variantsWithGoldCount: number;
  readonly variantsNotEvaluatedCount: number;
  readonly limitations: readonly string[];
}

const HASH_PATTERN = /^[a-f0-9]{64}$/u;

function validText(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function validOffset(start: unknown, end: unknown, length: number): boolean {
  return typeof start === "number" && Number.isSafeInteger(start) &&
    typeof end === "number" && Number.isSafeInteger(end) &&
    start >= 0 && end > start && end <= length;
}

function unitKey(recordId: string, language: string, phenomenon: string): string {
  return recordId + "\u0000" + language + "\u0000" + phenomenon;
}

function findingKey(recordId: string, language: string, phenomenon: string, label: string, start: number, end: number): string {
  return [recordId, language, phenomenon, label, String(start), String(end)].join("\u0000");
}

function ratio(numerator: number, denominator: number): number | null {
  return denominator === 0 ? null : numerator / denominator;
}

function f1(precision: number | null, recall: number | null): number | null {
  if (precision === null || recall === null || precision + recall === 0) return null;
  return 2 * precision * recall / (precision + recall);
}

/**
 * Evaluates interpretation findings against adjudicated gold on an explicitly
 * reserved test partition. Exact UTF-16 spans are required. It does not infer
 * missing gold, align approximate spans, train a model or authenticate evidence.
 */
export function evaluateMultilingualInterpretation(
  input: MultilingualInterpretationEvaluationInput
): MultilingualInterpretationEvaluationReport {
  if (!input || typeof input !== "object") throw new TypeError("La evaluación requiere una entrada.");
  const { records, goldAnnotations, systemFindings, units } = input;
  if (!Array.isArray(records) || records.length === 0 || records.length > MAX_MULTILINGUAL_EVALUATION_RECORDS) {
    throw new TypeError("records debe contener entre 1 y 5.000 documentos de test.");
  }
  if (!Array.isArray(goldAnnotations) || !Array.isArray(systemFindings) || !Array.isArray(units) ||
      goldAnnotations.length + systemFindings.length > MAX_MULTILINGUAL_EVALUATION_ANNOTATIONS ||
      units.length > MAX_MULTILINGUAL_EVALUATION_UNITS) {
    throw new TypeError("Las anotaciones, predicciones y unidades deben ser listas dentro del límite.");
  }

  const recordMap = new Map<string, InterpretationEvaluationRecord>();
  const documentIds = new Set<string>();
  for (const record of records) {
    if (!record || typeof record !== "object" || !validText(record.recordId) ||
        !validText(record.sourceDocumentId) || !TARGET_CORPUS_LANGUAGES.includes(record.language) ||
        (record.variantTag !== undefined && (!validText(record.variantTag) || !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE].includes(record.variantTag))) ||
        record.partition !== "test" || !Number.isSafeInteger(record.textLengthUtf16) ||
        record.textLengthUtf16 < 0 || !HASH_PATTERN.test(record.sourceSha256) ||
        !HASH_PATTERN.test(record.canonicalTextSha256) || record.sourceIntegrityVerified !== true ||
        record.canonicalIntegrityVerified !== true || record.sourceOriginalLanguage !== true ||
        record.rightsApproved !== true || record.privacyApproved !== true) {
      throw new TypeError("Documento de test inválido o sin evidencia de integridad, originalidad, derechos y privacidad.");
    }
    if (recordMap.has(record.recordId)) throw new TypeError("recordId duplicado: " + record.recordId);
    if (documentIds.has(record.sourceDocumentId)) throw new TypeError("El mismo documento fuente aparece más de una vez en test.");
    recordMap.set(record.recordId, record);
    documentIds.add(record.sourceDocumentId);
  }

  const unitMap = new Map<string, InterpretationEvaluationUnit>();
  for (const unit of units) {
    if (!unit || typeof unit !== "object" || !validText(unit.phenomenon) ||
        !TARGET_CORPUS_LANGUAGES.includes(unit.language) ||
        !recordMap.has(unit.recordId) || recordMap.get(unit.recordId)!.language !== unit.language ||
        (unit.variantTag ?? unit.language) !== (recordMap.get(unit.recordId)!.variantTag ?? unit.language) ||
        (unit.status !== "analyzed" && unit.status !== "abstained") ||
        (unit.goldReviewStatus !== "adjudicated" && unit.goldReviewStatus !== "pending") ||
        !Array.isArray(unit.goldReviewerReferences) ||
        unit.goldReviewerReferences.length < 2 ||
        !unit.goldReviewerReferences.every(validText) ||
        new Set(unit.goldReviewerReferences).size !== unit.goldReviewerReferences.length ||
        unit.goldAdjudicated !== (unit.goldReviewStatus === "adjudicated") ||
        (unit.status === "abstained" && !validText(unit.abstentionReason))) {
      throw new TypeError("Unidad de evaluación inválida o sin razón explícita de abstención.");
    }
    const key = unitKey(unit.recordId, unit.language, unit.phenomenon);
    if (unitMap.has(key)) throw new TypeError("Unidad de evaluación duplicada.");
    unitMap.set(key, unit);
  }

  const goldKeys = new Set<string>();
  const goldIds = new Set<string>();
  const goldCounts = new Map<string, number>();
  for (const gold of goldAnnotations) {
    const record = recordMap.get(gold.recordId);
    if (!record || !validText(gold.annotationId) || goldIds.has(gold.annotationId) ||
        record.language !== gold.language || (gold.variantTag ?? gold.language) !== (record.variantTag ?? record.language) || !validText(gold.phenomenon) ||
        !validText(gold.label) || !validOffset(gold.start, gold.end, record.textLengthUtf16) ||
        gold.adjudicated !== true || !Array.isArray(gold.reviewerReferences) ||
        gold.reviewerReferences.length < 2 ||
        !gold.reviewerReferences.every(validText) ||
        new Set(gold.reviewerReferences).size !== gold.reviewerReferences.length ||
        !unitMap.has(unitKey(gold.recordId, gold.language, gold.phenomenon)) ||
        unitMap.get(unitKey(gold.recordId, gold.language, gold.phenomenon))!.goldReviewStatus !== "adjudicated" ||
        !gold.reviewerReferences.every((reviewer: string) =>
          unitMap.get(unitKey(gold.recordId, gold.language, gold.phenomenon))!.goldReviewerReferences.includes(reviewer))) {
      throw new TypeError("Gold inválido: exige test, offsets UTF-16 válidos, doble revisión adjudicada y unidad declarada.");
    }
    goldIds.add(gold.annotationId);
    const key = findingKey(gold.recordId, gold.language, gold.phenomenon, gold.label, gold.start, gold.end);
    if (goldKeys.has(key)) throw new TypeError("Anotación gold duplicada.");
    goldKeys.add(key);
    const group = unitKey(gold.recordId, gold.language, gold.phenomenon);
    goldCounts.set(group, (goldCounts.get(group) ?? 0) + 1);
  }

  const predictionIds = new Set<string>();
  const predictionKeys = new Set<string>();
  const predictionCounts = new Map<string, { supported: number; candidate: number; ambiguous: number; insufficient: number; truePositive: number; falsePositive: number }>();
  for (const finding of systemFindings) {
    const record = recordMap.get(finding.recordId);
    if (!record || record.language !== finding.language || (finding.variantTag ?? finding.language) !== (record.variantTag ?? record.language) || !validText(finding.phenomenon) ||
        !validText(finding.label) || !validText(finding.findingId) ||
        !validOffset(finding.start, finding.end, record.textLengthUtf16) ||
        !unitMap.has(unitKey(finding.recordId, finding.language, finding.phenomenon))) {
      throw new TypeError("Predicción inválida: documento, idioma, fenómeno, unidad u offsets no coinciden.");
    }
    if (predictionIds.has(finding.findingId)) throw new TypeError("findingId duplicado.");
    predictionIds.add(finding.findingId);
    const group = unitKey(finding.recordId, finding.language, finding.phenomenon);
    const unit = unitMap.get(group)!;
    if (unit.goldReviewStatus !== "adjudicated") {
      throw new TypeError("No se pueden evaluar predicciones contra una unidad cuyo gold sigue pendiente de adjudicación.");
    }
    if (unit.status === "abstained") throw new TypeError("Una unidad abstendida no puede incluir predicciones.");
    const counts = predictionCounts.get(group) ?? {
      supported: 0, candidate: 0, ambiguous: 0, insufficient: 0, truePositive: 0, falsePositive: 0
    };
    const key = findingKey(finding.recordId, finding.language, finding.phenomenon, finding.label, finding.start, finding.end);
    if (finding.status === "supported" || finding.status === "candidate") {
      if (predictionKeys.has(key)) throw new TypeError("Predicción positiva duplicada.");
      predictionKeys.add(key);
      if (finding.status === "supported") counts.supported++;
      else counts.candidate++;
      if (goldKeys.has(key)) counts.truePositive++;
      else counts.falsePositive++;
    } else if (finding.status === "ambiguous") {
      counts.ambiguous++;
    } else if (finding.status === "insufficient-evidence") {
      counts.insufficient++;
    } else {
      throw new TypeError("Estado de predicción no admitido.");
    }
    predictionCounts.set(group, counts);
  }

  const groups = new Map<string, { language: InterpretationEvaluationUnit["language"]; variantTag: string; phenomenon: string; units: InterpretationEvaluationUnit[] }>();
  for (const unit of units) {
    const key = unitKey(unit.recordId, unit.language, unit.phenomenon);
    const variantTag = unit.variantTag ?? unit.language;
    const groupKey = unit.language + "\u0000" + variantTag + "\u0000" + unit.phenomenon;
    const group: { language: InterpretationEvaluationUnit["language"]; variantTag: string; phenomenon: string; units: InterpretationEvaluationUnit[] } =
      groups.get(groupKey) ?? { language: unit.language, variantTag, phenomenon: unit.phenomenon, units: [] };
    group.units.push(unit);
    groups.set(groupKey, group);
    if (unit.status === "abstained" && predictionCounts.has(key)) throw new TypeError("Una unidad abstendida contiene conteos de predicción.");
  }

  const metrics = [...groups.values()].map((group): InterpretationPhenomenonMetrics => {
    let goldPositiveCount = 0;
    let goldReviewedUnitCount = 0;
    let goldPendingUnitCount = 0;
    let predictedPositiveCount = 0;
    let supportedPredictionCount = 0;
    let candidatePredictionCount = 0;
    let truePositiveCount = 0;
    let falsePositiveCount = 0;
    let ambiguousFindingCount = 0;
    let insufficientEvidenceFindingCount = 0;
    for (const unit of group.units) {
      const key = unitKey(unit.recordId, unit.language, unit.phenomenon);
      goldPositiveCount += goldCounts.get(key) ?? 0;
      if (unit.goldReviewStatus === "adjudicated") goldReviewedUnitCount++;
      else goldPendingUnitCount++;
      const counts = predictionCounts.get(key);
      if (!counts) continue;
      supportedPredictionCount += counts.supported;
      candidatePredictionCount += counts.candidate;
      predictedPositiveCount += counts.supported + counts.candidate;
      truePositiveCount += counts.truePositive;
      falsePositiveCount += counts.falsePositive;
      ambiguousFindingCount += counts.ambiguous;
      insufficientEvidenceFindingCount += counts.insufficient;
    }
    const falseNegativeCount = goldPositiveCount - truePositiveCount;
    const precision = ratio(truePositiveCount, predictedPositiveCount);
    const recall = ratio(truePositiveCount, goldPositiveCount);
    const analyzedUnitCount = group.units.filter((unit) => unit.status === "analyzed").length;
    const abstainedUnitCount = group.units.length - analyzedUnitCount;
    return Object.freeze({
      language: group.language,
      variantTag: group.variantTag,
      phenomenon: group.phenomenon,
      testDocumentCount: new Set(group.units.map((unit) => unit.recordId)).size,
      analyzedUnitCount,
      abstainedUnitCount,
      coverage: ratio(analyzedUnitCount, group.units.length),
      goldPositiveCount,
      goldReviewedUnitCount,
      goldPendingUnitCount,
      predictedPositiveCount,
      supportedPredictionCount,
      candidatePredictionCount,
      truePositiveCount,
      falsePositiveCount,
      falseNegativeCount,
      ambiguousFindingCount,
      insufficientEvidenceFindingCount,
      precision,
      recall,
      f1: f1(precision, recall)
    });
  }).sort((left, right) => left.language.localeCompare(right.language) || left.variantTag.localeCompare(right.variantTag) || left.phenomenon.localeCompare(right.phenomenon));

  const languageCoverage: InterpretationLanguageCoverage[] = TARGET_CORPUS_LANGUAGES.map((language) => {
    const languageMetrics = metrics.filter((metric) => metric.language === language);
    const languageUnits = units.filter((unit) => unit.language === language);
    const goldPositiveCount = languageMetrics.reduce((sum, metric) => sum + metric.goldPositiveCount, 0);
    const goldReviewedUnitCount = languageMetrics.reduce((sum, metric) => sum + metric.goldReviewedUnitCount, 0);
    const goldPendingUnitCount = languageMetrics.reduce((sum, metric) => sum + metric.goldPendingUnitCount, 0);
    const analyzedUnitCount = languageMetrics.reduce((sum, metric) => sum + metric.analyzedUnitCount, 0);
    const abstainedUnitCount = languageMetrics.reduce((sum, metric) => sum + metric.abstainedUnitCount, 0);
    const unitCount = analyzedUnitCount + abstainedUnitCount;
    const evaluatedDocumentCount = new Set(languageUnits.map((unit) => unit.recordId)).size;
    const status = goldReviewedUnitCount === 0
      ? "not-evaluated" as const
      : goldPendingUnitCount > 0 || languageMetrics.some((metric) => metric.coverage !== 1)
        ? "partial" as const
        : "measured" as const;
    return Object.freeze({
      language,
      status,
      testDocumentCount: [...recordMap.values()].filter((record) => record.language === language).length,
      evaluatedDocumentCount,
      phenomenonCount: languageMetrics.length,
      goldPositiveCount,
      goldReviewedUnitCount,
      goldPendingUnitCount,
      analyzedUnitCount,
      abstainedUnitCount,
      coverage: ratio(analyzedUnitCount, unitCount)
    });
  });
  const variantCoverage: InterpretationVariantCoverage[] = TARGET_CORPUS_LANGUAGES.flatMap((language) =>
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language].map((variantTag) => {
      const variantMetrics = metrics.filter((metric) => metric.language === language && metric.variantTag === variantTag);
      const variantUnits = units.filter((unit) => unit.language === language && (unit.variantTag ?? unit.language) === variantTag);
      const goldPositiveCount = variantMetrics.reduce((sum, metric) => sum + metric.goldPositiveCount, 0);
      const goldReviewedUnitCount = variantMetrics.reduce((sum, metric) => sum + metric.goldReviewedUnitCount, 0);
      const goldPendingUnitCount = variantMetrics.reduce((sum, metric) => sum + metric.goldPendingUnitCount, 0);
      const analyzedUnitCount = variantMetrics.reduce((sum, metric) => sum + metric.analyzedUnitCount, 0);
      const abstainedUnitCount = variantMetrics.reduce((sum, metric) => sum + metric.abstainedUnitCount, 0);
      const unitCount = analyzedUnitCount + abstainedUnitCount;
      const evaluatedDocumentCount = new Set(variantUnits.map((unit) => unit.recordId)).size;
      const status = goldReviewedUnitCount === 0
        ? "not-evaluated" as const
        : goldPendingUnitCount > 0 || variantMetrics.some((metric) => metric.coverage !== 1)
          ? "partial" as const
          : "measured" as const;
      return Object.freeze({
        language, variantTag, status,
        testDocumentCount: [...recordMap.values()].filter((record) => record.language === language && (record.variantTag ?? record.language) === variantTag).length,
        evaluatedDocumentCount, phenomenonCount: variantMetrics.length, goldPositiveCount,
        goldReviewedUnitCount, goldPendingUnitCount, analyzedUnitCount, abstainedUnitCount,
        coverage: ratio(analyzedUnitCount, unitCount)
      });
    })
  );
  const languagesWithGoldCount = languageCoverage.filter((entry) => entry.goldReviewedUnitCount > 0).length;
  const variantsWithGoldCount = variantCoverage.filter((entry) => entry.goldReviewedUnitCount > 0).length;
  // Completion requires independent adjudicated coverage for every one of the
  // 97 declared locale tags, not merely one representative sample per language.
  const status = languagesWithGoldCount === 0
    ? "not-evaluated" as const
    : languageCoverage.every((entry) => entry.status === "measured") &&
      variantCoverage.length === TARGET_CORPUS_VARIANT_TAG_COUNT &&
      variantCoverage.every((entry) => entry.status === "measured")
      ? "complete" as const
      : "partial" as const;
  return Object.freeze({
    version: MULTILINGUAL_INTERPRETATION_EVALUATION_VERSION,
    status,
    metrics: Object.freeze(metrics),
    languageCoverage: Object.freeze(languageCoverage),
    variantCoverage: Object.freeze(variantCoverage),
    languageCount: 30 as const,
    variantCount: 97 as const,
    languagesWithGoldCount,
    languagesNotEvaluatedCount: 30 - languagesWithGoldCount,
    variantsWithGoldCount,
    variantsNotEvaluatedCount: 97 - variantsWithGoldCount,
    limitations: Object.freeze([
      "La evaluación exige documentos originales en partición test, integridad, derechos y privacidad declarados y gold adjudicado por al menos dos revisores.",
      "El emparejamiento exige fenómeno, etiqueta y offsets UTF-16 exactos; no se alinean spans aproximados.",
      "El alcance gold se declara por unidad con dos revisores distintos y adjudicación explícita; cero positivos puede ser un negativo exhaustivamente revisado y no ausencia de revisión.",
      "El resumen languageCoverage enumera los 30 idiomas y variantCoverage las 97 etiquetas objetivo; complete exige gold adjudicado y cobertura completa por separado en cada variante.",
      "Las métricas se separan por idioma, variantTag y fenómeno; la omisión de variantTag se interpreta únicamente como el tag base del idioma. No se extrapolan a variantes no evaluadas.",
      "candidate se cuenta como predicción positiva y se informa por separado de supported.",
      "ambiguous e insufficient-evidence se informan como salidas no positivas; la cobertura se mide con unidades analizadas/abstenidas.",
      "El evaluador no autentica hashes, licencias, privacidad, revisores ni procedencia; depende de la evidencia ya verificada por el productor y la revisión humana.",
      "Las pruebas del evaluador usan fixtures sintéticos y no constituyen resultados de calidad lingüística."
    ])
  });
}
