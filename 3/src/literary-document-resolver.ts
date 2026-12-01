import type { DocumentSnapshot, OperationRequest } from "./contracts.js";
import { validateLiteraryOperationRequest } from "./literary-operation-dispatcher.js";

/**
 * Implementación del anfitrión: obtiene snapshots para el proyecto y los IDs
 * solicitados. No debe devolver documentos de otro proyecto ni versiones
 * distintas de las que el anfitrión considera vigentes para esta lectura.
 */
export type LiteraryDocumentSnapshotProvider = (
  projectId: string,
  documentIds: readonly string[]
) => readonly DocumentSnapshot[] | Promise<readonly DocumentSnapshot[]>;

const ENGINE_LANGUAGES = new Set([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta", "und"
]);

const SOURCE_FORMATS = new Set([
  "txt", "md", "epub", "pdf", "docx", "html", "unknown"
]);

function assertSnapshot(value: unknown, projectId: string, documentId: string): asserts value is DocumentSnapshot {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("El proveedor devolvió un snapshot que no es un objeto.");
  }
  const snapshot = value as Record<string, unknown>;
  if (snapshot.projectId !== projectId) {
    throw new RangeError("El snapshot pertenece a un proyecto distinto al solicitado.");
  }
  if (snapshot.documentId !== documentId) {
    throw new RangeError("El snapshot no corresponde al documentId solicitado.");
  }
  if (!Number.isSafeInteger(snapshot.revision) || (snapshot.revision as number) < 0) {
    throw new TypeError("La revisión del snapshot debe ser un entero seguro no negativo.");
  }
  if (typeof snapshot.language !== "string" || !ENGINE_LANGUAGES.has(snapshot.language)) {
    throw new TypeError("El idioma del snapshot no pertenece al catálogo de 30 idiomas ni es und.");
  }
  if (typeof snapshot.text !== "string") {
    throw new TypeError("El texto del snapshot debe ser una cadena.");
  }
  if (!SOURCE_FORMATS.has(String(snapshot.sourceFormat))) {
    throw new TypeError("El formato de origen del snapshot no está admitido.");
  }
  if (snapshot.title !== undefined && typeof snapshot.title !== "string") {
    throw new TypeError("El título del snapshot debe ser una cadena cuando exista.");
  }
}

/**
 * Resuelve exactamente los documentos pedidos y crea DTOs inmutables
 * propiedad de Carpeta 3. No ingiere archivos ni busca documentos por sí solo.
 */
export async function resolveLiteraryDocumentSnapshots(
  request: OperationRequest,
  provider: LiteraryDocumentSnapshotProvider
): Promise<readonly DocumentSnapshot[]> {
  validateLiteraryOperationRequest(request);
  if (typeof provider !== "function") {
    throw new TypeError("Se requiere un proveedor de snapshots del anfitrión.");
  }
  const ids = [...request.documentIds];
  if (new Set(ids).size !== ids.length) {
    throw new RangeError("La solicitud contiene documentIds duplicados.");
  }

  const supplied = await provider(request.projectId, Object.freeze(ids));
  if (!Array.isArray(supplied)) {
    throw new TypeError("El proveedor debe devolver un arreglo de snapshots.");
  }
  if (supplied.length !== ids.length) {
    throw new RangeError("El proveedor no devolvió exactamente un snapshot por documentId solicitado.");
  }

  const byId = new Map<string, DocumentSnapshot>();
  for (const candidate of supplied) {
    if (typeof candidate !== "object" || candidate === null) {
      throw new TypeError("El proveedor devolvió un snapshot inválido.");
    }
    const id = (candidate as { documentId?: unknown }).documentId;
    if (typeof id !== "string" || byId.has(id)) {
      throw new RangeError("El proveedor devolvió documentIds ausentes o duplicados.");
    }
    assertSnapshot(candidate, request.projectId, id);
    byId.set(id, candidate);
  }

  const ordered = ids.map(id => {
    const snapshot = byId.get(id);
    if (!snapshot) {
      throw new RangeError("Falta el snapshot solicitado: " + id + ".");
    }
    return Object.freeze({
      projectId: snapshot.projectId,
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      language: snapshot.language,
      ...(snapshot.title === undefined ? {} : { title: snapshot.title }),
      text: snapshot.text,
      sourceFormat: snapshot.sourceFormat
    }) as DocumentSnapshot;
  });
  return Object.freeze(ordered);
}
