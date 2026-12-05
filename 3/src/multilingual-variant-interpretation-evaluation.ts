import {
  TARGET_CORPUS_LANGUAGES,
  type CorpusLanguage
} from "./multilingual-corpus-readiness.js";
import {
  TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE,
  TARGET_CORPUS_VARIANT_TAG_COUNT
} from "./multilingual-corpus-target-variants.js";
import {
  evaluateMultilingualInterpretation,
  MAX_MULTILINGUAL_EVALUATION_RECORDS,
  MAX_MULTILINGUAL_EVALUATION_ANNOTATIONS,
  type InterpretationEvaluationRecord,
  type InterpretationGoldAnnotation,
  type InterpretationSystemFinding,
  type InterpretationEvaluationUnit,
  type MultilingualInterpretationEvaluationReport
} from "./multilingual-interpretation-evaluation.js";

export const MULTILINGUAL_VARIANT_INTERPRETATION_EVALUATION_VERSION = "1.0.0" as const;

export interface VariantInterpretationEvaluationRecord extends InterpretationEvaluationRecord {
  readonly variantTag: string;
}

export interface MultilingualVariantInterpretationEvaluationInput {
  readonly records: readonly VariantInterpretationEvaluationRecord[];
  readonly goldAnnotations: readonly InterpretationGoldAnnotation[];
  readonly systemFindings: readonly InterpretationSystemFinding[];
  readonly units: readonly InterpretationEvaluationUnit[];
}

export interface InterpretationVariantCoverage {
  readonly language: CorpusLanguage;
  readonly variantTag: string;
  readonly status: "not-evaluated" | "partial" | "measured";
  readonly testDocumentCount: number;
  readonly evaluatedDocumentCount: number;
  readonly goldReviewedUnitCount: number;
  readonly goldPendingUnitCount: number;
  readonly evaluation: MultilingualInterpretationEvaluationReport | null;
}

export interface InterpretationLanguageVariantCoverage {
  readonly language: CorpusLanguage;
  readonly status: "not-evaluated" | "partial" | "measured";
  readonly targetVariantCount: number;
  readonly measuredVariantCount: number;
  readonly partialVariantCount: number;
  readonly notEvaluatedVariantCount: number;
}

export interface MultilingualVariantInterpretationEvaluationReport {
  readonly version: typeof MULTILINGUAL_VARIANT_INTERPRETATION_EVALUATION_VERSION;
  readonly status: "complete" | "partial" | "not-evaluated";
  readonly languageCount: 30;
  readonly variantCount: 97;
  readonly measuredVariantCount: number;
  readonly partialVariantCount: number;
  readonly notEvaluatedVariantCount: number;
  readonly languages: readonly InterpretationLanguageVariantCoverage[];
  readonly variants: readonly InterpretationVariantCoverage[];
  readonly limitations: readonly string[];
}

function nonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function isCorpusLanguage(value: unknown): value is CorpusLanguage {
  return typeof value === "string" &&
    (TARGET_CORPUS_LANGUAGES as readonly string[]).includes(value);
}

function variantKey(language: string, tag: string): string {
  return language + "\u0000" + tag;
}

/**
 * Runs the existing adjudicated-gold evaluator independently for each exact
 * target language/variant pair. Records are never pooled across variant tags.
 * Missing variants remain visible as not-evaluated; synthetic fixtures do not
 * become human gold and this report does not authenticate reviewer identities.
 */
export function evaluateMultilingualInterpretationByVariant(
  input: MultilingualVariantInterpretationEvaluationInput
): MultilingualVariantInterpretationEvaluationReport {
  if (!input || typeof input !== "object" ||
      !Array.isArray(input.records) ||
      !Array.isArray(input.goldAnnotations) ||
      !Array.isArray(input.systemFindings) ||
      !Array.isArray(input.units)) {
    throw new TypeError("La evaluación por variante requiere cuatro listas explícitas.");
  }

  if (input.records.length > MAX_MULTILINGUAL_EVALUATION_RECORDS) {
    throw new RangeError("La evaluación global supera el límite de documentos de test.");
  }
  if (input.goldAnnotations.length + input.systemFindings.length > MAX_MULTILINGUAL_EVALUATION_ANNOTATIONS) {
    throw new RangeError("La evaluación global supera el límite de anotaciones y predicciones.");
  }

  const recordIds = new Set<string>();
  const sourceDocumentIds = new Set<string>();
  const recordsByVariant = new Map<string, VariantInterpretationEvaluationRecord[]>();

  for (const record of input.records) {
    const recordLanguage: unknown = record && typeof record === "object" ? record.language : undefined;
    if (!record || typeof record !== "object" || !nonEmpty(record.variantTag) ||
        !isCorpusLanguage(recordLanguage) ||
        !TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[recordLanguage].includes(record.variantTag)) {
      throw new TypeError("Cada documento debe declarar una variante exacta del catálogo objetivo para su idioma.");
    }
    if (recordIds.has(record.recordId)) throw new TypeError("recordId duplicado entre variantes.");
    if (sourceDocumentIds.has(record.sourceDocumentId)) {
      throw new TypeError("Un documento fuente no puede contabilizarse en más de una variante.");
    }
    recordIds.add(record.recordId);
    sourceDocumentIds.add(record.sourceDocumentId);
    const key = variantKey(record.language, record.variantTag);
    const group = recordsByVariant.get(key) ?? [];
    group.push(record);
    recordsByVariant.set(key, group);
  }

  const recordById = new Map(input.records.map(record => [record.recordId, record]));
  const goldByVariant = new Map<string, InterpretationGoldAnnotation[]>();
  const findingsByVariant = new Map<string, InterpretationSystemFinding[]>();
  const unitsByVariant = new Map<string, InterpretationEvaluationUnit[]>();
  const goldIds = new Set<string>();
  for (const item of input.goldAnnotations) {
    const record = item && typeof item === "object" ? recordById.get(item.recordId) : undefined;
    if (!record || item.language !== record.language || !nonEmpty(item.annotationId) || goldIds.has(item.annotationId)) {
      throw new TypeError("Cada anotación gold debe pertenecer a un registro declarado, conservar su idioma y tener un annotationId global único.");
    }
    goldIds.add(item.annotationId);
    const key = variantKey(record.language, record.variantTag);
    const group = goldByVariant.get(key) ?? [];
    group.push(item);
    goldByVariant.set(key, group);
  }
  const findingIds = new Set<string>();
  for (const item of input.systemFindings) {
    const record = item && typeof item === "object" ? recordById.get(item.recordId) : undefined;
    if (!record || item.language !== record.language || !nonEmpty(item.findingId) || findingIds.has(item.findingId)) {
      throw new TypeError("Cada predicción debe pertenecer a un registro declarado, conservar su idioma y tener un findingId global único.");
    }
    findingIds.add(item.findingId);
    const key = variantKey(record.language, record.variantTag);
    const group = findingsByVariant.get(key) ?? [];
    group.push(item);
    findingsByVariant.set(key, group);
  }
  const unitKeys = new Set<string>();
  for (const item of input.units) {
    const record = item && typeof item === "object" ? recordById.get(item.recordId) : undefined;
    const key = record && nonEmpty(item.phenomenon)
      ? [item.recordId, item.language, item.phenomenon].join("\u0000")
      : "";
    if (!record || item.language !== record.language || !key || unitKeys.has(key)) {
      throw new TypeError("Cada unidad debe pertenecer a un registro declarado, conservar su idioma y ser globalmente única.");
    }
    unitKeys.add(key);
    const scopedKey = variantKey(record.language, record.variantTag);
    const group = unitsByVariant.get(scopedKey) ?? [];
    group.push(item);
    unitsByVariant.set(scopedKey, group);
  }

  const variants: InterpretationVariantCoverage[] = [];
  for (const language of TARGET_CORPUS_LANGUAGES) {
    for (const variantTag of TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language]) {
      const scopedRecords = recordsByVariant.get(variantKey(language, variantTag)) ?? [];
      if (scopedRecords.length === 0) {
        variants.push(Object.freeze({
          language,
          variantTag,
          status: "not-evaluated",
          testDocumentCount: 0,
          evaluatedDocumentCount: 0,
          goldReviewedUnitCount: 0,
          goldPendingUnitCount: 0,
          evaluation: null
        }));
        continue;
      }

      const key = variantKey(language, variantTag);
      const evaluation = evaluateMultilingualInterpretation({
        records: scopedRecords.map(({ variantTag: _variantTag, ...record }) => record),
        goldAnnotations: goldByVariant.get(key) ?? [],
        systemFindings: findingsByVariant.get(key) ?? [],
        units: unitsByVariant.get(key) ?? []
      });
      const languageResult = evaluation.languageCoverage.find(item => item.language === language);
      if (!languageResult) throw new Error("El evaluador base no devolvió el idioma de la variante.");
      const goldReviewedUnitCount = languageResult.goldReviewedUnitCount;
      const goldPendingUnitCount = languageResult.goldPendingUnitCount;
      const status = goldReviewedUnitCount === 0 && goldPendingUnitCount === 0
        ? "not-evaluated" as const
        : goldPendingUnitCount > 0 ||
            languageResult.evaluatedDocumentCount < scopedRecords.length ||
            languageResult.status !== "measured"
          ? "partial" as const
          : "measured" as const;
      variants.push(Object.freeze({
        language,
        variantTag,
        status,
        testDocumentCount: scopedRecords.length,
        evaluatedDocumentCount: languageResult.evaluatedDocumentCount,
        goldReviewedUnitCount,
        goldPendingUnitCount,
        evaluation
      }));
    }
  }

  if (variants.length !== TARGET_CORPUS_VARIANT_TAG_COUNT || variants.length !== 97) {
    throw new Error("El catálogo de variantes objetivo debe contener exactamente 97 etiquetas.");
  }

  const languages: InterpretationLanguageVariantCoverage[] = TARGET_CORPUS_LANGUAGES.map(language => {
    const scoped = variants.filter(variant => variant.language === language);
    const measuredVariantCount = scoped.filter(variant => variant.status === "measured").length;
    const partialVariantCount = scoped.filter(variant => variant.status === "partial").length;
    const notEvaluatedVariantCount = scoped.filter(variant => variant.status === "not-evaluated").length;
    return Object.freeze({
      language,
      status: measuredVariantCount === 0 && partialVariantCount === 0
        ? "not-evaluated" as const
        : measuredVariantCount === scoped.length
          ? "measured" as const
          : "partial" as const,
      targetVariantCount: scoped.length,
      measuredVariantCount,
      partialVariantCount,
      notEvaluatedVariantCount
    });
  });

  const measuredVariantCount = variants.filter(variant => variant.status === "measured").length;
  const partialVariantCount = variants.filter(variant => variant.status === "partial").length;
  const notEvaluatedVariantCount = variants.filter(variant => variant.status === "not-evaluated").length;
  const status = measuredVariantCount === 0 && partialVariantCount === 0
    ? "not-evaluated" as const
    : measuredVariantCount === 97
      ? "complete" as const
      : "partial" as const;

  return Object.freeze({
    version: MULTILINGUAL_VARIANT_INTERPRETATION_EVALUATION_VERSION,
    status,
    languageCount: 30 as const,
    variantCount: 97 as const,
    measuredVariantCount,
    partialVariantCount,
    notEvaluatedVariantCount,
    languages: Object.freeze(languages),
    variants: Object.freeze(variants),
    limitations: Object.freeze([
      "Cada variante se evalúa por separado; nunca se agregan documentos de etiquetas regionales o de escritura distintas.",
      "Las etiquetas objetivo proceden del snapshot versionado de 97 targetVariantTags y deben reconciliarse con el catálogo productor vigente.",
      "Una variante sin documentos o sin unidades gold adjudicadas permanece not-evaluated; no hereda resultados del idioma base ni de otra variante.",
      "La evaluación base exige partición test, integridad, originalidad, derechos, privacidad, doble revisión y adjudicación explícitas.",
      "El evaluador no autentica hashes, licencias, privacidad, identidades ni credenciales de revisores.",
      "Las pruebas sintéticas verifican contratos y comportamiento del evaluador; no constituyen gold humano ni aceptación lingüística.",
      "complete significa que las 97 variantes tienen cobertura gold adjudicada en las unidades incluidas, no que todos los fenómenos narrativos estén validados."
    ])
  });
}
