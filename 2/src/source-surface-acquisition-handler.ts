import {
  DOCUMENT_LANGUAGE_CODES,
  type SourceDocumentSnapshot,
  type SourceFormat
} from "./contracts.js";
import {
  observeNarrativeSourceSurface,
  type SourceSurfaceObservationResult
} from "./source-surface-observations.js";
import {
  assessSourceLanguageVariant,
  resolveSourceLanguageVariantProfile,
  type SourceLanguageVariantAssessment
} from "./source-language-variant-acquisition.js";
import type {
  NarrativeExecutionArtifactInput,
  NarrativeExecutionHandler,
  NarrativeExecutionHandlerContext
} from "./execution-runner.js";

export const SOURCE_SURFACE_ACQUISITION_HANDLER_VERSION = "0.1.0" as const;
export const SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION = "1.0.0" as const;
export const SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT =
  "narrative.source-document-snapshot-set" as const;
export const SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT =
  "narrative.source-surface-observations" as const;
export const DEFAULT_SOURCE_SURFACE_ACQUISITION_DOCUMENTS = 30;
export const MAX_SOURCE_SURFACE_ACQUISITION_DOCUMENTS = 100;
export const DEFAULT_SOURCE_SURFACE_ACQUISITION_TEXT_UNITS = 2_000_000;
export const MAX_SOURCE_SURFACE_ACQUISITION_TEXT_UNITS = 5_000_000;
export const DEFAULT_SOURCE_SURFACE_ACQUISITION_CODE_POINTS = 100_000;
export const MAX_SOURCE_SURFACE_ACQUISITION_CODE_POINTS = 250_000;
export const DEFAULT_SOURCE_SURFACE_ACQUISITION_NUMERIC_CANDIDATES = 5_000;
export const MAX_SOURCE_SURFACE_ACQUISITION_NUMERIC_CANDIDATES = 10_000;
export const DEFAULT_SOURCE_SURFACE_ACQUISITION_PUNCTUATION_MARKS = 10_000;
export const MAX_SOURCE_SURFACE_ACQUISITION_PUNCTUATION_MARKS = 50_000;

const SOURCE_FORMATS: readonly SourceFormat[] = Object.freeze([
  "txt", "md", "epub", "pdf", "docx", "html", "unknown"
]);

export interface SourceSurfaceAcquisitionDocumentInput extends SourceDocumentSnapshot {
  readonly languageTag: string;
}

export interface SourceSurfaceAcquisitionInputPayload {
  readonly contractVersion: typeof SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION;
  readonly documents: readonly SourceSurfaceAcquisitionDocumentInput[];
}

export interface SourceSurfaceAcquisitionDocumentResult {
  readonly documentId: string;
  readonly revision: number;
  readonly language: SourceDocumentSnapshot["language"];
  readonly languageTag: string;
  readonly status: "complete" | "partial";
  readonly observation: SourceSurfaceObservationResult;
  readonly variantAssessment: SourceLanguageVariantAssessment;
}

export interface SourceSurfaceAcquisitionArtifactPayload {
  readonly contractVersion: typeof SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION;
  readonly handlerVersion: typeof SOURCE_SURFACE_ACQUISITION_HANDLER_VERSION;
  readonly operation: "source-surface-acquisition";
  readonly baseLanguageCount: number;
  readonly documentCount: number;
  readonly completeDocumentCount: number;
  readonly partialDocumentCount: number;
  /** The stage completed; individual document observations can still be partial. */
  readonly status: "complete" | "partial";
  readonly documents: readonly SourceSurfaceAcquisitionDocumentResult[];
}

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
  const record: Record<string, unknown> = Object.create(null) as Record<string, unknown>;
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new Error(label + " no admite claves Symbol.");
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new Error(label + " no admite getters, setters ni propiedades no enumerables.");
    }
    record[key] = descriptor.value as unknown;
  }
  return record;
}

function assertExactKeys(
  record: Readonly<Record<string, unknown>>,
  required: readonly string[],
  optional: readonly string[],
  label: string
): void {
  const allowed = new Set([...required, ...optional]);
  const missing = required.filter(key => !Object.hasOwn(record, key));
  const extra = Object.keys(record).filter(key => !allowed.has(key));
  if (missing.length > 0 || extra.length > 0) {
    throw new Error(
      label + " tiene campos ausentes (" + missing.join(", ") +
      ") o no admitidos (" + extra.join(", ") + ")."
    );
  }
}

function requireString(value: unknown, label: string, maximum = 256): string {
  if (typeof value !== "string" || value.length === 0 ||
      value.trim() !== value || value.length > maximum ||
      /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " debe ser una cadena no vacía válida.");
  }
  return value;
}

function requireBudget(context: NarrativeExecutionHandlerContext, key: string): number {
  const value = context.stage.effectiveBudgets[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1) {
    throw new Error("El presupuesto de source-surface-acquisition." + key + " no es válido.");
  }
  return value;
}

function readDocumentArray(value: unknown): readonly unknown[] {
  if (!Array.isArray(value) || value.length < 1 ||
      value.length > MAX_SOURCE_SURFACE_ACQUISITION_DOCUMENTS) {
    throw new RangeError("source snapshot documents debe contener entre 1 y " +
      MAX_SOURCE_SURFACE_ACQUISITION_DOCUMENTS + " documentos.");
  }
  const result: unknown[] = [];
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) ||
        Number(key) >= value.length) {
      throw new Error("source snapshot documents no admite propiedades adicionales.");
    }
  }
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !Object.hasOwn(descriptor, "value")) {
      throw new Error("source snapshot documents no admite huecos ni accesores.");
    }
    result.push(descriptor.value as unknown);
  }
  return Object.freeze(result);
}

function parseSourceDocument(
  value: unknown,
  context: NarrativeExecutionHandlerContext,
  seen: Set<string>
): SourceSurfaceAcquisitionDocumentInput {
  const record = readRecord(value, "SourceDocumentSnapshot");
  assertExactKeys(
    record,
    ["projectId", "documentId", "revision", "language", "text", "sourceFormat", "languageTag"],
    ["title"],
    "SourceDocumentSnapshot"
  );

  const projectId = requireString(record.projectId, "source snapshot projectId");
  const documentId = requireString(record.documentId, "source snapshot documentId");
  const revision = record.revision;
  const language = record.language;
  const text = record.text;
  const sourceFormat = record.sourceFormat;
  const languageTag = requireString(record.languageTag, "source snapshot languageTag", 128);

  if (projectId !== context.projectId) {
    throw new Error("El source snapshot " + documentId + " pertenece a otro proyecto.");
  }
  if (typeof revision !== "number" || !Number.isSafeInteger(revision) || revision < 0) {
    throw new TypeError("source snapshot revision debe ser un entero seguro no negativo.");
  }
  if (typeof language !== "string" ||
      !DOCUMENT_LANGUAGE_CODES.includes(language as SourceDocumentSnapshot["language"])) {
    throw new TypeError("source snapshot language no pertenece a los 30 idiomas base.");
  }
  if (typeof text !== "string" || text.length > 2_000_000) {
    throw new RangeError("source snapshot text debe tener como máximo 2.000.000 unidades UTF-16.");
  }
  if (typeof sourceFormat !== "string" || !SOURCE_FORMATS.includes(sourceFormat as SourceFormat)) {
    throw new TypeError("source snapshot sourceFormat no es válido.");
  }
  if (Object.hasOwn(record, "title") &&
      (typeof record.title !== "string" || record.title.length > 500)) {
    throw new TypeError("source snapshot title debe ser una cadena de hasta 500 unidades.");
  }
  if (!context.documentIds.includes(documentId) ||
      context.documentRevisions[documentId] !== revision) {
    throw new Error("El source snapshot " + documentId + " no coincide con los documentos/revisiones del plan.");
  }
  if (seen.has(documentId)) throw new Error("source snapshot documents contiene documentos duplicados.");
  seen.add(documentId);

  // Resolve before execution so a forged regional tag cannot silently fall back.
  resolveSourceLanguageVariantProfile(language as SourceDocumentSnapshot["language"], languageTag);

  return Object.freeze({
    projectId,
    documentId,
    revision,
    language: language as SourceDocumentSnapshot["language"],
    text,
    sourceFormat: sourceFormat as SourceFormat,
    languageTag,
    ...(record.title === undefined ? {} : { title: record.title as string })
  });
}

function readSourceDocumentSnapshots(
  context: NarrativeExecutionHandlerContext
): readonly SourceSurfaceAcquisitionDocumentInput[] {
  const artifact = context.inputArtifacts[SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT];
  if (!artifact ||
      artifact.artifactId !== SOURCE_SURFACE_ACQUISITION_INPUT_ARTIFACT ||
      artifact.projectId !== context.projectId ||
      artifact.producedBy !== "caller") {
    throw new Error("El set de snapshots de adquisición debe ser suministrado explícitamente por el caller.");
  }
  if (Object.keys(artifact.documentRevisions).length !== context.documentIds.length ||
      context.documentIds.some(id => artifact.documentRevisions[id] !== context.documentRevisions[id])) {
    throw new Error("El artefacto de snapshots no cubre exactamente las revisiones del plan.");
  }

  const payload = readRecord(artifact.payload, "SourceDocumentSnapshotSet payload");
  assertExactKeys(payload, ["contractVersion", "documents"], [], "SourceDocumentSnapshotSet payload");
  if (payload.contractVersion !== SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION) {
    throw new Error("SourceDocumentSnapshotSet usa una versión de contrato no admitida.");
  }
  const rawDocuments = readDocumentArray(payload.documents);
  if (rawDocuments.length !== context.documentIds.length) {
    throw new Error("SourceDocumentSnapshotSet debe contener exactamente los documentos del plan.");
  }

  const seen = new Set<string>();
  const documents = rawDocuments.map(value => parseSourceDocument(value, context, seen));
  const ordered = [...documents].sort((left, right) =>
    context.documentIds.indexOf(left.documentId) - context.documentIds.indexOf(right.documentId)
  );
  if (ordered.some((document, index) => document.documentId !== context.documentIds[index])) {
    throw new Error("SourceDocumentSnapshotSet no cubre todos los documentos en el orden del plan.");
  }
  return Object.freeze(ordered);
}

function makeArtifact(
  context: NarrativeExecutionHandlerContext,
  payload: SourceSurfaceAcquisitionArtifactPayload
): NarrativeExecutionArtifactInput {
  return Object.freeze({
    artifactId: SOURCE_SURFACE_ACQUISITION_OUTPUT_ARTIFACT,
    projectId: context.projectId,
    documentRevisions: context.documentRevisions,
    payload
  });
}

/**
 * Runtime handler para adquisición de superficie, conectado al planificador
 * canónico pero separado del contrato legacy EngineLanguage (es/pt/en/und).
 */
export function createSourceSurfaceAcquisitionHandler(): NarrativeExecutionHandler {
  return context => {
    const documents = readSourceDocumentSnapshots(context);
    const maxDocuments = requireBudget(context, "documents");
    const maxTextUnits = requireBudget(context, "textUnits");
    const maxCodePoints = requireBudget(context, "codePoints");
    const maxNumericCandidates = requireBudget(context, "numericCandidates");
    const maxPunctuationMarks = requireBudget(context, "punctuationMarks");

    if (documents.length > maxDocuments) {
      throw new RangeError("SourceDocumentSnapshotSet supera el presupuesto de documentos.");
    }
    const totalTextUnits = documents.reduce((sum, document) => sum + document.text.length, 0);
    if (totalTextUnits > maxTextUnits) {
      throw new RangeError("SourceDocumentSnapshotSet supera el presupuesto total de texto UTF-16.");
    }

    const results: SourceSurfaceAcquisitionDocumentResult[] = [];
    const warnings = new Set<string>();
    const omissions: string[] = [];

    for (const snapshot of documents) {
      if (context.shouldStop()) {
        return {
          status: "partial",
          artifacts: [],
          warnings: ["La adquisición se detuvo antes de completar todos los documentos."],
          omissions: ["No se publicó un artefacto con una cobertura de documentos incompleta."]
        };
      }

      const observation = observeNarrativeSourceSurface(snapshot, {
        maxCodePoints,
        maxNumericCandidates,
        maxPunctuationMarks
      });
      const variantAssessment = assessSourceLanguageVariant(
        snapshot.language,
        snapshot.languageTag,
        snapshot.text
      );
      observation.warnings.forEach(warning => warnings.add(warning));
      if (observation.status === "partial") {
        omissions.push(
          snapshot.documentId + "@" + String(snapshot.revision) +
          ": procesamiento parcial; rango UTF-16 pendiente " +
          (observation.unprocessedRange
            ? observation.unprocessedRange.start + ".." + observation.unprocessedRange.end
            : "no localizado") + "."
        );
      }
      results.push(Object.freeze({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        language: snapshot.language,
        languageTag: snapshot.languageTag,
        status: observation.status,
        observation,
        variantAssessment
      }));
    }

    const completeDocumentCount = results.filter(item => item.status === "complete").length;
    const partialDocumentCount = results.length - completeDocumentCount;
    const payload: SourceSurfaceAcquisitionArtifactPayload = Object.freeze({
      contractVersion: SOURCE_SURFACE_ACQUISITION_CONTRACT_VERSION,
      handlerVersion: SOURCE_SURFACE_ACQUISITION_HANDLER_VERSION,
      operation: "source-surface-acquisition",
      baseLanguageCount: new Set(results.map(item => item.language)).size,
      documentCount: results.length,
      completeDocumentCount,
      partialDocumentCount,
      status: partialDocumentCount > 0 ? "partial" : "complete",
      documents: Object.freeze(results)
    });

    // A handler-complete stage can carry explicitly partial per-document outcomes.
    // This keeps the artifact available to downstream consumers without hiding gaps.
    return {
      status: "complete",
      artifacts: [makeArtifact(context, payload)],
      warnings: Object.freeze([...warnings]),
      omissions: Object.freeze(omissions)
    };
  };
}
