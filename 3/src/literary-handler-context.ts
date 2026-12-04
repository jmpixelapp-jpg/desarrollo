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
function isCanonicalId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 256 && value.trim() === value;
}

export interface LiteraryHandlerContext extends LiteraryOperationExecutionContext {
  readonly documents: readonly DocumentSnapshot[];
  readonly narrative?: LiteraryNarrativeInput;
}

function isCanonicalId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= 256 && value.trim() === value;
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
    if (!document || document.projectId !== projectId || !isCanonicalId(document.documentId)) {
      throw new RangeError("Todos los snapshots deben pertenecer al proyecto de la solicitud.");
    }
    if (ids.has(document.documentId)) {
      throw new RangeError("El contexto no admite snapshots duplicados.");
    }
    ids.add(document.documentId);
    if (typeof document.text !== "string" || !Number.isSafeInteger(document.revision) || document.revision < 0) {
      throw new TypeError("El contexto contiene un snapshot inválido.");
    }
  }
}

function cloneNarrativeDto(value: unknown, ancestors = new WeakSet<object>(), depth = 0): unknown {
  if (depth > 64) throw new RangeError("El payload narrativo supera la profundidad máxima.");
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new TypeError("El payload narrativo solo admite números finitos.");
    return value;
  }
  if (typeof value !== "object") {
    throw new TypeError("El payload narrativo debe contener únicamente valores JSON.");
  }
  if (ancestors.has(value)) throw new TypeError("El payload narrativo no admite referencias circulares.");
  const prototype = Object.getPrototypeOf(value);
  const isArray = Array.isArray(value);
  if (!isArray && prototype !== Object.prototype && prototype !== null) {
    throw new TypeError("El payload narrativo solo admite objetos DTO simples.");
  }
  if (Reflect.ownKeys(value).some(key => typeof key === "symbol")) {
    throw new TypeError("El payload narrativo no admite propiedades Symbol.");
  }
  ancestors.add(value);
  let copy: unknown;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  if (isArray) {
    const keys = Object.keys(descriptors).filter(key => key !== "length");
    if (keys.length !== value.length) throw new TypeError("El payload narrativo no admite arreglos dispersos.");
    const items: unknown[] = [];
    for (let index = 0; index < value.length; index += 1) {
      const descriptor = descriptors[String(index)];
      if (!descriptor || !("value" in descriptor) || descriptor.enumerable !== true) {
        throw new TypeError("El payload narrativo no admite accesores ni huecos.");
      }
      items.push(cloneNarrativeDto(descriptor.value, ancestors, depth + 1));
    }
    copy = items;
  } else {
    const entries: [string, unknown][] = [];
    for (const key of Object.keys(descriptors)) {
      const descriptor = descriptors[key];
      if (!descriptor || !("value" in descriptor) || descriptor.enumerable !== true) {
        throw new TypeError("El payload narrativo no admite accesores ni propiedades ocultas.");
      }
      entries.push([key, cloneNarrativeDto(descriptor.value, ancestors, depth + 1)]);
    }
    copy = Object.fromEntries(entries);
  }
  ancestors.delete(value);
  return Object.freeze(copy);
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
  if (!isCanonicalId(narrative.contractVersion)) {
    throw new TypeError("El conocimiento narrativo debe declarar su versión de contrato.");
  }
  if (!Array.isArray(narrative.documentIds) ||
      narrative.documentIds.some(id => !isCanonicalId(id)) ||
      new Set(narrative.documentIds).size !== narrative.documentIds.length) {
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
  projectId: string,
  documents: readonly DocumentSnapshot[],
  narrative?: LiteraryNarrativeInput
): LiteraryHandlerContext {
  if (!execution || !isCanonicalId(execution.requestId) ||
      !Number.isFinite(execution.deadlineAt) || execution.deadlineAt < 0 ||
      typeof execution.remainingMs !== "function" ||
      typeof execution.throwIfCancelled !== "function" ||
      !execution.signal) {
    throw new TypeError("Se requiere un contexto válido del executor literario.");
  }
  if (!isCanonicalId(projectId)) {
    throw new TypeError("El contexto requiere el projectId validado de la solicitud.");
  }
  assertDocumentSet(projectId, documents);
  if (narrative) {
    assertNarrativeInput(projectId, documents, narrative);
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
    payload: cloneNarrativeDto(narrative.payload) as Readonly<Record<string, unknown>>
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
