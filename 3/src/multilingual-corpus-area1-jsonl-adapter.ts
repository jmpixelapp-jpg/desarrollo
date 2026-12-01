import {
  TARGET_CORPUS_LANGUAGES,
  type CorpusLanguage,
  type MultilingualCorpusRecordEvidence
} from "./multilingual-corpus-readiness.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const AREA1_CORPUS_JSONL_SCHEMA_VERSION = "1.0.0" as const;

export interface Area1CorpusJsonlBatch {
  readonly schemaVersion: typeof AREA1_CORPUS_JSONL_SCHEMA_VERSION;
  readonly status: "valid";
  readonly baseLanguage: CorpusLanguage;
  /** Variantes presentes en este lote; no es el alcance total del paquete. */
  readonly targetVariantTags: readonly string[];
  readonly documents: readonly Area1CorpusJsonlDocumentEvidence[];
}

export interface Area1CorpusJsonlDocumentEvidence {
  readonly recordId: string;
  readonly sourceDocumentId: string;
  readonly sourceOwnerId: string;
  readonly sourceReference: string;
  readonly language: CorpusLanguage;
  readonly variantTag: string;
  readonly scripts: readonly string[];
  readonly genre: string;
  readonly partition: "development" | "validation" | "test";
  readonly sourceOrigin: "original";
  readonly recordKind: "single-language";
  readonly goldBaseLanguages: readonly CorpusLanguage[];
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

export interface Area1CorpusReadinessInput {
  readonly records: readonly MultilingualCorpusRecordEvidence[];
  readonly targetVariantTagsByLanguage: Readonly<Record<CorpusLanguage, readonly string[]>>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function uniqueNonEmptyStrings(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.length === 0 ||
      !value.every(item => typeof item === "string" && item.length > 0 && item.trim() === item) ||
      new Set(value).size !== value.length) {
    throw new TypeError(label + " debe ser una lista no vacía de cadenas únicas.");
  }
  return [...value] as string[];
}

/**
 * Adapta el resultado serializado de validateLanguageCorpusJsonl de Área 1.
 * El alcance total de variantes se recibe por separado desde los 30 manifiestos:
 * batch.targetVariantTags solo describe el lote incremental y nunca sustituye
 * targetVariantTagsByLanguage.
 */
export function adaptArea1CorpusJsonlBatch(
  batchInput: unknown,
  manifestTargetVariantTagsByLanguage: unknown
): Area1CorpusReadinessInput {
  if (!isRecord(batchInput) ||
      batchInput.schemaVersion !== AREA1_CORPUS_JSONL_SCHEMA_VERSION ||
      batchInput.status !== "valid") {
    throw new TypeError("Se requiere un resultado JSONL 1.0.0 válido de Área 1.");
  }
  const baseLanguage = batchInput.baseLanguage;
  if (typeof baseLanguage !== "string" ||
      !TARGET_CORPUS_LANGUAGES.includes(baseLanguage as CorpusLanguage)) {
    throw new TypeError("El lote de Área 1 declara un idioma fuera del alcance.");
  }
  const batchTags = uniqueNonEmptyStrings(batchInput.targetVariantTags, "targetVariantTags del lote");
  if (!isRecord(manifestTargetVariantTagsByLanguage)) {
    throw new TypeError("Se requiere el alcance completo derivado de los manifiestos de Área 1.");
  }
  const manifestLanguages = Object.keys(manifestTargetVariantTagsByLanguage).sort();
  const expectedLanguages = [...TARGET_CORPUS_LANGUAGES].sort();
  if (manifestLanguages.length !== expectedLanguages.length ||
      manifestLanguages.some((language, index) => language !== expectedLanguages[index])) {
    throw new TypeError("El alcance de manifiestos debe declarar exactamente los 30 idiomas objetivo.");
  }

  const fullScope = {} as Record<CorpusLanguage, readonly string[]>;
  for (const language of TARGET_CORPUS_LANGUAGES) {
    const manifestTags = uniqueNonEmptyStrings(
      manifestTargetVariantTagsByLanguage[language],
      "Variantes de manifiesto para " + language
    );
    const auditedTags = [...TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[language]];
    if (manifestTags.length !== auditedTags.length ||
        [...manifestTags].sort().some((tag, index) => tag !== [...auditedTags].sort()[index])) {
      throw new TypeError(
        "El catálogo de variantes de " + language +
        " no coincide con la instantánea auditada; reconciliar Área 1 y Área 3 antes de importar."
      );
    }
    fullScope[language] = Object.freeze(manifestTags);
  }
  const fullTagsForLanguage = fullScope[baseLanguage as CorpusLanguage];
  if (batchTags.some(tag => !fullTagsForLanguage.includes(tag))) {
    throw new TypeError("El lote declara variantes que no pertenecen al manifiesto vigente.");
  }
  if (!Array.isArray(batchInput.documents) || batchInput.documents.length === 0) {
    throw new TypeError("documents debe contener al menos una evidencia de documento; un lote vacío no acredita recepción.");
  }

  const records = batchInput.documents.map((value, index): MultilingualCorpusRecordEvidence => {
    if (!isRecord(value)) throw new TypeError("Documento de evidencia inválido en posición " + index + ".");
    if (value.language !== baseLanguage) {
      throw new TypeError("El idioma de un documento no coincide con el idioma base del lote.");
    }
    if (typeof value.variantTag !== "string" || !batchTags.includes(value.variantTag)) {
      throw new TypeError("Un documento declara una variante ausente del alcance de este lote.");
    }
    const mapped: MultilingualCorpusRecordEvidence = {
      recordId: value.recordId as string,
      sourceDocumentId: value.sourceDocumentId as string,
      sourceOwnerId: value.sourceOwnerId as string,
      sourceReference: value.sourceReference as string,
      language: value.language as CorpusLanguage,
      variantTag: value.variantTag,
      scripts: value.scripts as readonly string[],
      genre: value.genre as string,
      partition: value.partition as "development" | "validation" | "test",
      sourceOrigin: value.sourceOrigin as "original" | "translated" | "unknown",
      recordKind: value.recordKind as "single-language" | "mixed-language" | "unknown",
      goldBaseLanguages: value.goldBaseLanguages as readonly CorpusLanguage[],
      rightsBasis: value.rightsBasis as MultilingualCorpusRecordEvidence["rightsBasis"],
      dataClassification: value.dataClassification as MultilingualCorpusRecordEvidence["dataClassification"],
      piiDisposition: value.piiDisposition as MultilingualCorpusRecordEvidence["piiDisposition"],
      sourceAvailable: value.sourceAvailable as boolean,
      sourceSha256: value.sourceSha256 as string,
      sourceByteLength: value.sourceByteLength as number,
      canonicalTextSha256: value.canonicalTextSha256 as string,
      canonicalTextUtf8ByteLength: value.canonicalTextUtf8ByteLength as number,
      canonicalTextLengthUtf16: value.canonicalTextLengthUtf16 as number,
      rightsStatus: value.rightsStatus as MultilingualCorpusRecordEvidence["rightsStatus"],
      rightsReviewReference: value.rightsReviewReference as string,
      privacyStatus: value.privacyStatus as MultilingualCorpusRecordEvidence["privacyStatus"],
      privacyReviewReference: value.privacyReviewReference as string,
      goldReviewStatus: value.goldReviewStatus as MultilingualCorpusRecordEvidence["goldReviewStatus"],
      goldReviewerReferences: value.goldReviewerReferences as readonly string[],
      goldAdjudicated: value.goldAdjudicated as boolean,
      sourceDigestStatus: value.sourceDigestStatus as MultilingualCorpusRecordEvidence["sourceDigestStatus"],
      canonicalDigestStatus: value.canonicalDigestStatus as MultilingualCorpusRecordEvidence["canonicalDigestStatus"],
      extractionStatus: value.extractionStatus as MultilingualCorpusRecordEvidence["extractionStatus"],
      snapshotReference: value.snapshotReference as string,
      ...(typeof value.goldReviewReference === "string" ? { goldReviewReference: value.goldReviewReference } : {})
    };
    return Object.freeze(mapped);
  });

  // targetVariantTags describe exactamente las variantes presentes en este lote,
  // no una promesa de cobertura ni un inventario de variantes aún no recibidas.
  const observedBatchTags = [...new Set(records.map(record => record.variantTag))].sort();
  const declaredBatchTags = [...batchTags].sort();
  if (observedBatchTags.length !== declaredBatchTags.length ||
      observedBatchTags.some((tag, index) => tag !== declaredBatchTags[index])) {
    throw new TypeError("targetVariantTags debe coincidir exactamente con las variantes presentes en documents.");
  }

  return Object.freeze({
    records: Object.freeze(records),
    targetVariantTagsByLanguage: Object.freeze(fullScope)
  });
}
