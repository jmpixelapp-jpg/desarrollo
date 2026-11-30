import type { DocumentSnapshot } from "./contracts.js";
import type { LiteraryOperationExecutionContext } from "./literary-operation-dispatcher.js";

/**
 * Sobre de conocimiento narrativo producido por Carpeta 2.
 * payload se conserva como DTO opaco: Carpeta 3 no redefine el canon.
 */
export interface LiteraryNarrativeInput {
  readonly producerArea: "narrative-knowledge";
  readonly contractVersion: string;
  readonly projectId: string;
  readonly documentIds: readonly string[];
  readonly payload: Readonly<Record<string, unknown>>;
}

/**
 * Contexto de lectura compartido por los handlers literarios.
 * La cancelación y deadline proceden del executor; los documentos proceden
 * del resolver del anfitrión; el canon opcional procede de Carpeta 2.
 */
export interface LiteraryHandlerContext extends LiteraryOperationExecutionContext {
  readonly documents: readonly DocumentSnapshot[];
  readonly narrative?: LiteraryNarrativeInput;
}

function assertDocumentSet(
  projectId: string,
  documents: readonly DocumentSnapshot[]
): void {
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new TypeError("El contexto del handler requiere al menos un snapshot.");
  }
  const ids = new Set<string>();
  for (const document of documents) {
    if (!document || document.projectId !== projectId) {
      throw new RangeError("Todos los snapshots deben pertenecer al proyecto de la solicitud.");
    }
    if (ids.has(document.documentId)) {
      throw new RangeError("El contexto no admite snapshots duplicados.");
    }
    ids.add(document.documentId);
    if (typeof document.text !== "string" || !Number.isSafeInteger(document.revision)) {
      throw new TypeError("El contexto contiene un snapshot inválido.");
    }
  }
}

function assertNarrativeInput(
  projectId: string,
  documents: readonly DocumentSnapshot[],
  narrative: LiteraryNarrativeInput
): void {
  if (narrative.producerArea !== "narrative-knowledge") {
    throw new TypeError("El conocimiento narrativo debe proceder de Carpeta 2.");
  }
  if (narrative.projectId !== projectId) {
    throw new RangeError("El conocimiento narrativo pertenece a otro proyecto.");
  }
  if (typeof narrative.contractVersion !== "string" || !narrative.contractVersion.trim()) {
    throw new TypeError("El conocimiento narrativo debe declarar su versión de contrato.");
  }
  if (!Array.isArray(narrative.documentIds) ||
      narrative.documentIds.some(id => typeof id !== "string" || !id.trim())) {
    throw new TypeError("El conocimiento narrativo debe declarar sus documentIds.");
  }
  const available = new Set(documents.map(document => document.documentId));
  if (narrative.documentIds.some(id => !available.has(id))) {
    throw new RangeError("El conocimiento narrativo referencia documentos fuera del conjunto resuelto.");
  }
  if (!narrative.payload || typeof narrative.payload !== "object" || Array.isArray(narrative.payload)) {
    throw new TypeError("El payload narrativo debe ser un objeto DTO.");
  }
}

export function createLiteraryHandlerContext(
  execution: LiteraryOperationExecutionContext,
  documents: readonly DocumentSnapshot[],
  narrative?: LiteraryNarrativeInput
): LiteraryHandlerContext {
  if (!execution || typeof execution.requestId !== "string" ||
      typeof execution.remainingMs !== "function" ||
      typeof execution.throwIfCancelled !== "function" ||
      !execution.signal) {
    throw new TypeError("Se requiere un contexto válido del executor literario.");
  }
  assertDocumentSet(
    // Project identity is checked against the narrative envelope when present;
    // the executor context intentionally does not duplicate request metadata.
    narrative?.projectId ?? documents[0]?.projectId ?? "",
    documents
  );
  if (narrative) {
    assertNarrativeInput(narrative.projectId, documents, narrative);
  }
  const frozenDocuments = Object.freeze(documents.map(document => Object.freeze({
    projectId: document.projectId,
    documentId: document.documentId,
    revision: document.revision,
    language: document.language,
    ...(document.title === undefined ? {} : { title: document.title }),
    text: document.text,
    sourceFormat: document.sourceFormat
  })));
  const frozenNarrative = narrative === undefined ? undefined : Object.freeze({
    producerArea: narrative.producerArea,
    contractVersion: narrative.contractVersion,
    projectId: narrative.projectId,
    documentIds: Object.freeze([...narrative.documentIds]),
    // The producer owns the payload DTO. It must already be serialized and
    // immutable at the Folder 2 -> Folder 3 boundary.
    payload: narrative.payload
  });
  return Object.freeze({
    requestId: execution.requestId,
    deadlineAt: execution.deadlineAt,
    signal: execution.signal,
    remainingMs: () => execution.remainingMs(),
    throwIfCancelled: () => execution.throwIfCancelled(),
    documents: frozenDocuments,
    ...(frozenNarrative === undefined ? {} : { narrative: frozenNarrative })
  });
}
