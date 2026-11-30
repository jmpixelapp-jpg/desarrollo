import type { EngineLanguage } from "./contracts.js";
import {
  adaptCanonicalTextDocument,
  type CanonicalDocumentAdapterResult
} from "./canonical-document-adapter.js";

export const CANONICAL_BOOK_INPUT_SCHEMA_VERSION = "1.0.0" as const;
export const CANONICAL_BOOK_INPUT_CONTRACT_VERSION = "1.0.0" as const;
export const CANONICAL_BOOK_ADAPTER_VERSION = "0.1.0";
export const DEFAULT_CANONICAL_BOOK_DOCUMENT_BUDGET = 1_000;
export const MAX_CANONICAL_BOOK_DOCUMENT_BUDGET = 10_000;
export const DEFAULT_CANONICAL_BOOK_CONTAINER_BUDGET = 10_000;
export const MAX_CANONICAL_BOOK_CONTAINER_BUDGET = 250_000;
export const DEFAULT_CANONICAL_BOOK_NODE_BUDGET = 50_001;
export const MAX_CANONICAL_BOOK_NODE_BUDGET = 260_001;
export const DEFAULT_CANONICAL_BOOK_TEXT_BUDGET = 25_000_000;
export const MAX_CANONICAL_BOOK_TEXT_BUDGET = 100_000_000;

export type CanonicalBookInputNodeKind = "book" | "volume" | "part" | "chapter" | "document";
export type CanonicalBookInputContainerKind = "volume" | "part" | "chapter";

export interface CanonicalBookInputEvidence {
  readonly documentId: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: string;
}

export interface CanonicalBookInputProvenance {
  readonly type: "source-metadata" | "user-declared";
  readonly documentId: string;
  readonly locator: string;
  readonly evidence?: CanonicalBookInputEvidence;
}

export interface CanonicalBookInputDocumentReference {
  readonly documentId: string;
  readonly revision: number;
  readonly rootId: string;
  readonly schemaVersion: string;
  readonly status: "complete" | "partial";
  readonly sourceFormat: "txt" | "md";
  readonly byteLength: number;
  readonly textLengthUtf16: number;
}

export interface CanonicalBookInputNode {
  readonly id: string;
  readonly kind: CanonicalBookInputNodeKind;
  readonly order: number;
  readonly parentId?: string;
  readonly childIds: readonly string[];
  readonly title?: string;
  readonly provenance?: CanonicalBookInputProvenance;
  readonly documentRef?: CanonicalBookInputDocumentReference;
}

export interface CanonicalBookInputModel {
  readonly schemaVersion: typeof CANONICAL_BOOK_INPUT_SCHEMA_VERSION;
  readonly contractVersion: typeof CANONICAL_BOOK_INPUT_CONTRACT_VERSION;
  readonly engineVersion: string;
  readonly status: "complete" | "partial";
  readonly identity: {
    readonly projectId: string;
    readonly bookId: string;
    readonly revision: number;
  };
  readonly title?: string;
  readonly structure: {
    readonly rootId: string;
    readonly nodes: readonly CanonicalBookInputNode[];
    readonly readingOrder: readonly string[];
  };
  readonly integrity: {
    readonly documentCount: number;
    readonly containerCount: number;
    readonly nodeCount: number;
    readonly completeDocuments: number;
    readonly partialDocuments: number;
  };
}

export interface CanonicalBookDocumentSourceInput {
  readonly model: unknown;
  /** El modelo canónico no contiene idioma; se pasa explícitamente o se conserva und. */
  readonly language?: EngineLanguage;
}

export interface CanonicalBookAdapterInput {
  readonly model: unknown;
  readonly documents: readonly CanonicalBookDocumentSourceInput[];
  readonly maxDocuments?: number;
  readonly maxContainers?: number;
  readonly maxNodes?: number;
  readonly maxTotalTextUnits?: number;
}

export interface CanonicalBookAdaptedDocument {
  readonly bookNodeId: string;
  readonly parentId: string;
  readonly order: number;
  readonly title?: string;
  readonly adapted: CanonicalDocumentAdapterResult;
}

export interface CanonicalBookAdapterResult {
  readonly status: "complete" | "partial";
  readonly adapterVersion: string;
  readonly canonicalBookSchemaVersion: typeof CANONICAL_BOOK_INPUT_SCHEMA_VERSION;
  readonly contractVersion: typeof CANONICAL_BOOK_INPUT_CONTRACT_VERSION;
  readonly canonicalBookEngineVersion: string;
  readonly identity: {
    readonly projectId: string;
    readonly bookId: string;
    readonly revision: number;
  };
  readonly title?: string;
  readonly structure: {
    readonly rootId: string;
    readonly nodes: readonly CanonicalBookInputNode[];
    readonly readingOrder: readonly string[];
  };
  /** Documentos adaptados en el orden editorial de structure.readingOrder. */
  readonly documents: readonly CanonicalBookAdaptedDocument[];
  readonly integrity: CanonicalBookInputModel["integrity"] & {
    readonly totalTextUnitsUtf16: number;
  };
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

export interface CanonicalBookAdapterRejection {
  readonly status: "rejected";
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

export type CanonicalBookAdapterOutcome =
  | CanonicalBookAdapterResult
  | CanonicalBookAdapterRejection;

type RecordValue = Record<string, unknown>;

class BookAdapterValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "BookAdapterValidationError";
    this.code = code;
  }
}

function fail(code: string, message: string): never {
  throw new BookAdapterValidationError(code, message);
}

function isRecord(value: unknown): value is RecordValue {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  try {
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) return false;
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !("value" in descriptor)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function isNonemptyString(value: unknown, max: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= max;
}

function requireRecord(value: unknown, code: string, message: string): RecordValue {
  if (!isRecord(value)) fail(code, message);
  return value;
}

function requireArray(value: unknown, code: string, message: string): readonly unknown[] {
  if (!Array.isArray(value)) fail(code, message);
  return value;
}

function lengthPrefixed(value: string): string {
  return String(value.length) + ":" + value;
}

function validNodeKind(value: unknown): value is CanonicalBookInputNodeKind {
  return value === "book" || value === "volume" || value === "part" ||
    value === "chapter" || value === "document";
}

function validContainerKind(value: unknown): value is CanonicalBookInputContainerKind {
  return value === "volume" || value === "part" || value === "chapter";
}

function parentAllows(parent: CanonicalBookInputNodeKind, child: CanonicalBookInputNodeKind): boolean {
  if (parent === "book") return child === "volume" || child === "part" || child === "chapter" || child === "document";
  if (parent === "volume") return child === "part" || child === "chapter" || child === "document";
  if (parent === "part") return child === "chapter" || child === "document";
  if (parent === "chapter") return child === "document";
  return false;
}

function noSplitSurrogate(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return true;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return !(before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff);
}

function readBudget(
  value: unknown,
  defaultValue: number,
  maximum: number,
  label: string
): number {
  const budget = value === undefined ? defaultValue : value;
  if (!isSafeInteger(budget) || budget < 1 || budget > maximum) {
    fail("invalid-book-budget", label + " está fuera del rango permitido.");
  }
  return budget;
}

function checkArraySlots(values: readonly unknown[], label: string): void {
  for (let index = 0; index < values.length; index++) {
    const descriptor = Object.getOwnPropertyDescriptor(values, String(index));
    if (!descriptor || !("value" in descriptor)) {
      fail("sparse-book-array", label + " contiene una posición vacía o un acceso calculado.");
    }
  }
}

function validateProvenance(
  value: unknown,
  documents: Map<string, CanonicalDocumentAdapterResult>
): CanonicalBookInputProvenance {
  const raw = requireRecord(value, "invalid-book-provenance", "Un contenedor carece de procedencia estructurada.");
  if ((raw.type !== "source-metadata" && raw.type !== "user-declared") ||
      !isNonemptyString(raw.documentId, 256) ||
      !isNonemptyString(raw.locator, 2_048)) {
    fail("invalid-book-provenance", "La procedencia debe identificar tipo, documento y localizador no vacío.");
  }
  const document = documents.get(raw.documentId);
  if (!document) {
    fail("missing-book-provenance-document", "La procedencia referencia un documento que no fue suministrado al adaptador.");
  }

  let evidence: CanonicalBookInputEvidence | undefined;
  if (raw.evidence !== undefined) {
    const item = requireRecord(raw.evidence, "invalid-book-container-evidence", "La evidencia de procedencia no es un objeto plano.");
    const text = document.snapshot.text;
    if (item.documentId !== raw.documentId ||
        !isSafeInteger(item.startUtf16) || !isSafeInteger(item.endUtf16) ||
        item.startUtf16 < 0 || item.endUtf16 <= item.startUtf16 ||
        item.endUtf16 > text.length || !noSplitSurrogate(text, item.startUtf16) ||
        !noSplitSurrogate(text, item.endUtf16) ||
        typeof item.excerpt !== "string" ||
        item.excerpt !== text.slice(item.startUtf16, item.endUtf16)) {
      fail("invalid-book-container-evidence", "La evidencia del contenedor no coincide con el texto exacto o sus límites UTF-16.");
    }
    evidence = Object.freeze({
      documentId: raw.documentId,
      startUtf16: item.startUtf16,
      endUtf16: item.endUtf16,
      excerpt: item.excerpt
    });
  }

  return Object.freeze({
    type: raw.type,
    documentId: raw.documentId,
    locator: raw.locator,
    ...(evidence ? { evidence } : {})
  });
}

function validateDocumentReference(
  value: unknown,
  documents: Map<string, CanonicalDocumentAdapterResult>
): CanonicalDocumentAdapterResult {
  const reference = requireRecord(value, "invalid-book-document-reference", "Un nodo documental carece de documentRef válido.");
  if (!isNonemptyString(reference.documentId, 256) ||
      !isSafeInteger(reference.revision) || reference.revision < 0 ||
      !isNonemptyString(reference.rootId, 2_048) ||
      reference.schemaVersion !== "1.0.0" ||
      (reference.status !== "complete" && reference.status !== "partial") ||
      (reference.sourceFormat !== "txt" && reference.sourceFormat !== "md") ||
      !isSafeInteger(reference.byteLength) || reference.byteLength < 0 ||
      !isSafeInteger(reference.textLengthUtf16) || reference.textLengthUtf16 < 0) {
    fail("invalid-book-document-reference", "documentRef tiene versión, identidad, formato o contadores inválidos.");
  }

  const adapted = documents.get(reference.documentId);
  if (!adapted) {
    fail("missing-book-document", "El libro referencia un documento que no se suministró al adaptador.");
  }
  const snapshot = adapted.snapshot;
  if (snapshot.documentId !== reference.documentId ||
      snapshot.revision !== reference.revision ||
      adapted.structure.rootId !== reference.rootId ||
      adapted.canonicalSchemaVersion !== reference.schemaVersion ||
      adapted.status !== reference.status ||
      adapted.source.sourceFormat !== reference.sourceFormat ||
      adapted.source.byteLength !== reference.byteLength ||
      adapted.source.textLengthUtf16 !== reference.textLengthUtf16) {
    fail("book-document-reference-mismatch", "documentRef no coincide exactamente con el modelo documental adaptado.");
  }
  return adapted;
}

function isCanonicalContainerNodeId(
  id: string,
  kind: CanonicalBookInputContainerKind,
  projectId: string,
  bookId: string,
  revision: number
): boolean {
  const prefix = kind + "/" + lengthPrefixed(projectId) + "/" +
    lengthPrefixed(bookId) + "/r" + String(revision) + "/";
  if (!id.startsWith(prefix)) return false;
  const suffix = id.slice(prefix.length);
  const separator = suffix.indexOf(":");
  if (separator <= 0) return false;
  const declaredLength = Number(suffix.slice(0, separator));
  const opaqueId = suffix.slice(separator + 1);
  return Number.isSafeInteger(declaredLength) && declaredLength > 0 &&
    declaredLength === opaqueId.length && opaqueId.trim().length > 0;
}

function canonicalDocumentNodeId(
  projectId: string,
  bookId: string,
  bookRevision: number,
  documentId: string,
  documentRevision: number
): string {
  return "document/" + lengthPrefixed(projectId) + "/" + lengthPrefixed(bookId) +
    "/r" + String(bookRevision) + "/" + lengthPrefixed(documentId) +
    "/r" + String(documentRevision);
}

function validateAndAdapt(input: CanonicalBookAdapterInput): CanonicalBookAdapterResult {
  const model = requireRecord(input.model, "invalid-book-model", "El modelo canónico de libro debe ser un objeto plano.");
  if (model.schemaVersion !== CANONICAL_BOOK_INPUT_SCHEMA_VERSION) {
    fail("unsupported-book-schema", "La versión del esquema canónico de libro no está soportada.");
  }
  if (model.contractVersion !== CANONICAL_BOOK_INPUT_CONTRACT_VERSION) {
    fail("unsupported-contract-version", "La versión del contrato del libro no está soportada.");
  }
  if (!isNonemptyString(model.engineVersion, 64) ||
      (model.status !== "complete" && model.status !== "partial")) {
    fail("invalid-book-model", "La versión del motor o el estado del libro no son válidos.");
  }

  const identity = requireRecord(model.identity, "invalid-book-identity", "La identidad del libro no es válida.");
  if (!isNonemptyString(identity.projectId, 256) ||
      !isNonemptyString(identity.bookId, 256) ||
      !isSafeInteger(identity.revision) || identity.revision < 0) {
    fail("invalid-book-identity", "projectId, bookId o revision no cumplen el contrato.");
  }
  if (model.title !== undefined && !isNonemptyString(model.title, 1_024)) {
    fail("invalid-book-title", "El título del libro debe ser texto no vacío de hasta 1.024 unidades.");
  }

  const structure = requireRecord(model.structure, "invalid-book-structure", "La estructura del libro no es válida.");
  if (!isNonemptyString(structure.rootId, 2_048)) {
    fail("invalid-book-root", "rootId no es válido.");
  }
  const expectedRootId = "book/" + lengthPrefixed(identity.projectId) + "/" +
    lengthPrefixed(identity.bookId) + "/r" + String(identity.revision);
  if (structure.rootId !== expectedRootId) {
    fail("invalid-book-root", "rootId no coincide con la identidad versionada del libro.");
  }

  const rawNodes = requireArray(structure.nodes, "invalid-book-nodes", "La lista de nodos del libro no es válida.");
  const maxNodes = readBudget(input.maxNodes, DEFAULT_CANONICAL_BOOK_NODE_BUDGET, MAX_CANONICAL_BOOK_NODE_BUDGET, "maxNodes");
  if (rawNodes.length < 1 || rawNodes.length > maxNodes) {
    fail("book-node-budget-exceeded", "La cantidad de nodos supera el presupuesto; no se omiten nodos.");
  }
  checkArraySlots(rawNodes, "structure.nodes");

  const integrityInput = requireRecord(model.integrity, "invalid-book-integrity", "La integridad del libro no es válida.");
  const declaredDocumentCount = integrityInput.documentCount;
  const declaredContainerCount = integrityInput.containerCount;
  const declaredNodeCount = integrityInput.nodeCount;
  const declaredCompleteDocuments = integrityInput.completeDocuments;
  const declaredPartialDocuments = integrityInput.partialDocuments;
  for (const [value, label] of [
    [declaredDocumentCount, "documentCount"],
    [declaredContainerCount, "containerCount"],
    [declaredNodeCount, "nodeCount"],
    [declaredCompleteDocuments, "completeDocuments"],
    [declaredPartialDocuments, "partialDocuments"]
  ] as const) {
    if (!isSafeInteger(value) || value < 0) fail("invalid-book-integrity", label + " debe ser un entero seguro no negativo.");
  }
  if (declaredNodeCount !== rawNodes.length) {
    fail("inconsistent-book-integrity", "nodeCount no coincide con structure.nodes.");
  }

  const rawReadingOrder = requireArray(structure.readingOrder, "invalid-book-reading-order", "readingOrder no es un arreglo válido.");
  checkArraySlots(rawReadingOrder, "structure.readingOrder");

  const maxDocuments = readBudget(input.maxDocuments, DEFAULT_CANONICAL_BOOK_DOCUMENT_BUDGET, MAX_CANONICAL_BOOK_DOCUMENT_BUDGET, "maxDocuments");
  const maxContainers = readBudget(input.maxContainers, DEFAULT_CANONICAL_BOOK_CONTAINER_BUDGET, MAX_CANONICAL_BOOK_CONTAINER_BUDGET, "maxContainers");
  const maxTotalTextUnits = readBudget(input.maxTotalTextUnits, DEFAULT_CANONICAL_BOOK_TEXT_BUDGET, MAX_CANONICAL_BOOK_TEXT_BUDGET, "maxTotalTextUnits");

  const rawDocumentInputs = requireArray(input.documents, "invalid-book-document-inputs", "Se deben suministrar los modelos documentales del libro.");
  checkArraySlots(rawDocumentInputs, "documents");
  if (rawDocumentInputs.length < 1 || rawDocumentInputs.length > maxDocuments) {
    fail("book-document-budget-exceeded", "La cantidad de modelos documentales está vacía o supera maxDocuments.");
  }

  const rawNodeRecords: RecordValue[] = [];
  const nodeById = new Map<string, RecordValue>();
  const childRelations = new Map<string, readonly string[]>();
  const documentNodeByDocumentId = new Map<string, RecordValue>();
  let bookNodeCount = 0;
  let containerCount = 0;
  let documentNodeCount = 0;

  for (let index = 0; index < rawNodes.length; index++) {
    const node = requireRecord(rawNodes[index], "invalid-book-node", "Un nodo del libro no es un objeto plano.");
    if (!isNonemptyString(node.id, 2_048) || !validNodeKind(node.kind) ||
        !isSafeInteger(node.order) || node.order < 0) {
      fail("invalid-book-node", "Un nodo carece de ID, tipo u orden válido.");
    }
    if (nodeById.has(node.id)) fail("duplicate-book-node-id", "El modelo contiene IDs de nodo repetidos.");
    if (node.title !== undefined && !isNonemptyString(node.title, 1_024)) {
      fail("invalid-book-node-title", "El título de un nodo debe ser texto no vacío de hasta 1.024 unidades.");
    }

    const childIds = requireArray(node.childIds, "invalid-book-node-children", "childIds debe ser un arreglo.");
    checkArraySlots(childIds, "node.childIds");
    const seenChildren = new Set<string>();
    const safeChildIds: string[] = [];
    for (const childId of childIds) {
      if (!isNonemptyString(childId, 2_048) || seenChildren.has(childId)) {
        fail("invalid-book-node-children", "childIds contiene identificadores inválidos o duplicados.");
      }
      seenChildren.add(childId);
      safeChildIds.push(childId);
    }

    if (index === 0) {
      if (node.id !== structure.rootId || node.kind !== "book" ||
          node.order !== 0 || node.parentId !== undefined ||
          node.provenance !== undefined || node.documentRef !== undefined) {
        fail("invalid-book-root", "El primer nodo debe ser la raíz book y no puede tener padre ni referencias externas.");
      }
      bookNodeCount++;
    } else {
      if (node.kind === "book" || !isNonemptyString(node.parentId, 2_048)) {
        fail("invalid-book-node-parent", "Cada nodo no raíz debe tener un padre explícito y no puede ser otra raíz book.");
      }
      if (node.kind === "document") {
        if (childIds.length !== 0 || node.provenance !== undefined || node.documentRef === undefined) {
          fail("invalid-book-document-node", "Un nodo document debe ser hoja y contener únicamente documentRef, no procedencia de contenedor.");
        }
        documentNodeCount++;
      } else {
        if (!validContainerKind(node.kind) || !isNonemptyString(node.title, 1_024) ||
            node.documentRef !== undefined || node.provenance === undefined ||
            !isCanonicalContainerNodeId(
              node.id,
              node.kind,
              identity.projectId as string,
              identity.bookId as string,
              identity.revision as number
            )) {
          fail("invalid-book-container-node", "Un volumen/parte/capítulo necesita ID versionado, título y procedencia; no puede contener documentRef.");
        }
        containerCount++;
      }
    }

    const normalized = Object.freeze(safeChildIds.slice());
    rawNodeRecords.push(node);
    nodeById.set(node.id, node);
    childRelations.set(node.id, normalized);
    if (node.kind === "document") {
      const reference = requireRecord(
        node.documentRef,
        "invalid-book-document-reference",
        "Un nodo documental necesita documentRef."
      );
      if (!isNonemptyString(reference.documentId, 256)) {
        fail("invalid-book-document-reference", "documentRef.documentId debe ser un identificador no vacío.");
      }
      if (documentNodeByDocumentId.has(reference.documentId)) {
        fail("duplicate-book-document-reference", "El mismo documento aparece en más de un nodo del libro.");
      }
      documentNodeByDocumentId.set(reference.documentId, node);
    }
  }

  if (containerCount > maxContainers) {
    fail("book-container-budget-exceeded", "La cantidad de contenedores supera maxContainers.");
  }
  if (bookNodeCount !== 1 || documentNodeCount < 1) {
    fail("invalid-book-node-counts", "El libro debe contener una raíz y al menos un documento.");
  }
  if (declaredDocumentCount !== documentNodeCount ||
      declaredContainerCount !== containerCount) {
    fail("inconsistent-book-integrity", "Los contadores de documentos/contenedores no coinciden con los nodos.");
  }

  if (documentNodeByDocumentId.size !== documentNodeCount) {
    fail("invalid-book-document-count", "No se pudo indexar una referencia documental por cada nodo document.");
  }
  const rawDocuments = new Map<string, RecordValue>();
  let totalTextUnitsUtf16 = 0;
  for (let index = 0; index < rawDocumentInputs.length; index++) {
    const entry = requireRecord(rawDocumentInputs[index], "invalid-book-document-input", "Una entrada documental no es un objeto plano.");
    if (!Object.prototype.hasOwnProperty.call(entry, "model")) {
      fail("invalid-book-document-input", "Cada entrada documental debe incluir model.");
    }
    const canonicalModel = requireRecord(entry.model, "invalid-canonical-document", "El modelo documental no es un objeto plano.");
    const docIdentity = requireRecord(canonicalModel.identity, "invalid-canonical-document-identity", "La identidad del documento no es válida.");
    if (!isNonemptyString(docIdentity.documentId, 256)) {
      fail("invalid-canonical-document-identity", "documentId del modelo documental no es válido.");
    }
    if (rawDocuments.has(docIdentity.documentId)) {
      fail("duplicate-book-document-input", "Se suministró dos veces el mismo documento.");
    }
    if (canonicalModel.text !== undefined && typeof canonicalModel.text === "string") {
      totalTextUnitsUtf16 += canonicalModel.text.length;
      if (totalTextUnitsUtf16 > maxTotalTextUnits) {
        fail("book-total-text-budget-exceeded", "El total de texto documental supera maxTotalTextUnits; no se truncó.");
      }
    }
    rawDocuments.set(docIdentity.documentId, entry);
  }

  const adaptedDocuments = new Map<string, CanonicalDocumentAdapterResult>();
  for (const [documentId] of documentNodeByDocumentId) {
    if (!rawDocuments.has(documentId)) {
      fail("missing-book-document", "Falta el modelo documental referenciado por el libro: " + documentId + ".");
    }
  }

  for (const [documentId, entry] of rawDocuments) {
    const bookDocumentNode = documentNodeByDocumentId.get(documentId);
    if (!bookDocumentNode) {
      fail("extra-book-document-input", "Se suministró un documento que no está referenciado por ningún nodo del libro.");
    }
    const language = entry.language;
    const adapted = adaptCanonicalTextDocument({
      model: entry.model,
      ...(language !== undefined ? { language: language as EngineLanguage } : {}),
      ...(bookDocumentNode.title !== undefined ? { title: bookDocumentNode.title as string } : {})
    });
    if (adapted.status === "rejected") {
      fail("invalid-canonical-document-" + adapted.error.code, "No se pudo adaptar el documento " + documentId + ": " + adapted.error.message);
    }
    if (adapted.snapshot.projectId !== identity.projectId) {
      fail("cross-project-book-document", "El documento " + documentId + " pertenece a otro proyecto.");
    }
    adaptedDocuments.set(documentId, adapted);
  }

  if (rawDocuments.size !== documentNodeCount) {
    fail("book-document-set-mismatch", "La cantidad de modelos documentales no coincide con los nodos document de la estructura.");
  }

  const normalizedNodes: CanonicalBookInputNode[] = [];
  for (const raw of rawNodeRecords) {
    const kind = raw.kind as CanonicalBookInputNodeKind;
    const id = raw.id as string;
    const order = raw.order as number;
    const childIds = childRelations.get(id)!;
    if (kind === "book") {
      normalizedNodes.push(Object.freeze({
        id, kind, order,
        childIds,
        ...(raw.title !== undefined ? { title: raw.title as string } : {})
      }));
      continue;
    }
    const parentId = raw.parentId as string;
    if (kind === "document") {
      const adapted = validateDocumentReference(raw.documentRef, adaptedDocuments);
      if (raw.id !== canonicalDocumentNodeId(
        identity.projectId as string,
        identity.bookId as string,
        identity.revision as number,
        adapted.snapshot.documentId,
        adapted.snapshot.revision
      )) {
        fail("invalid-book-document-node-id", "El ID del nodo document no coincide con libro, documento y revisiones.");
      }
      const normalized: CanonicalBookInputNode = Object.freeze({
        id, kind, order, parentId, childIds,
        ...(raw.title !== undefined ? { title: raw.title as string } : {}),
        documentRef: Object.freeze({
          documentId: adapted.snapshot.documentId,
          revision: adapted.snapshot.revision,
          rootId: adapted.structure.rootId,
          schemaVersion: adapted.canonicalSchemaVersion,
          status: adapted.status,
          sourceFormat: adapted.source.sourceFormat,
          byteLength: adapted.source.byteLength,
          textLengthUtf16: adapted.source.textLengthUtf16
        })
      });
      normalizedNodes.push(normalized);
    } else {
      const provenance = validateProvenance(raw.provenance, adaptedDocuments);
      normalizedNodes.push(Object.freeze({
        id, kind, order, parentId, childIds,
        title: raw.title as string,
        provenance
      }));
    }
  }

  const normalizedNodeById = new Map(normalizedNodes.map(node => [node.id, node]));
  const childSeen = new Set<string>();
  const siblingOrders = new Map<string, Set<number>>();
  const documentOrder: string[] = [];
  for (const node of normalizedNodes) {
    if (node.kind === "document") documentOrder.push(node.id);
    let previousOrder = -1;
    const orders = siblingOrders.get(node.id) ?? new Set<number>();
    for (const childId of node.childIds) {
      const child = normalizedNodeById.get(childId);
      if (!child || child.parentId !== node.id ||
          !parentAllows(node.kind, child.kind) ||
          child.order <= previousOrder || orders.has(child.order) ||
          childSeen.has(childId)) {
        fail("invalid-book-tree", "Los enlaces padre/hijo, la jerarquía o el orden editorial de hermanos son inválidos.");
      }
      previousOrder = child.order;
      orders.add(child.order);
      childSeen.add(childId);
    }
    siblingOrders.set(node.id, orders);
  }

  const root = normalizedNodes[0]!;
  if (root.childIds.length !== normalizedNodes.filter(node => node.parentId === root.id).length) {
    fail("invalid-book-tree", "La raíz no referencia todos los nodos superiores.");
  }
  for (const node of normalizedNodes.slice(1)) {
    if (!node.parentId || !normalizedNodeById.has(node.parentId) || !childSeen.has(node.id)) {
      fail("invalid-book-tree", "Un nodo queda huérfano o no está enlazado por su padre.");
    }
  }

  const traversal: string[] = [root.id];
  let preorderIndex = 0;
  while (traversal.length > 0) {
    const nodeId = traversal.pop()!;
    if (normalizedNodes[preorderIndex]?.id !== nodeId) {
      fail("invalid-book-preorder", "La lista de nodos no respeta el recorrido preorden padre-antes-de-hijos.");
    }
    preorderIndex++;
    const parent = normalizedNodeById.get(nodeId)!;
    for (let index = parent.childIds.length - 1; index >= 0; index--) {
      traversal.push(parent.childIds[index]!);
    }
  }
  if (preorderIndex !== normalizedNodes.length) {
    fail("invalid-book-preorder", "El recorrido desde la raíz no alcanza todos los nodos del libro.");
  }

  const expectedReadingOrder = documentOrder;
  if (rawReadingOrder.length !== expectedReadingOrder.length) {
    fail("invalid-book-reading-order", "readingOrder no contiene exactamente todos los documentos.");
  }
  for (let index = 0; index < expectedReadingOrder.length; index++) {
    if (rawReadingOrder[index] !== expectedReadingOrder[index]) {
      fail("invalid-book-reading-order", "readingOrder no coincide con el orden editorial de los nodos documentales.");
    }
  }

  const completeDocuments = normalizedNodes.filter(node =>
    node.kind === "document" && node.documentRef?.status === "complete"
  ).length;
  const partialDocuments = documentNodeCount - completeDocuments;
  const minimumStatus = partialDocuments > 0 ? "partial" : "complete";
  if (declaredCompleteDocuments !== completeDocuments ||
      declaredPartialDocuments !== partialDocuments ||
      (minimumStatus === "partial" && model.status !== "partial")) {
    fail("inconsistent-book-integrity", "Los contadores de documentos no coinciden o el libro oculta parcialidad documental.");
  }

  const normalizedStructure = Object.freeze({
    rootId: structure.rootId as string,
    nodes: Object.freeze(normalizedNodes.slice()),
    readingOrder: Object.freeze(expectedReadingOrder.slice())
  });
  const orderedDocuments: CanonicalBookAdaptedDocument[] = [];
  const warnings: string[] = [];
  const omissions: string[] = [];

  for (const nodeId of expectedReadingOrder) {
    const node = normalizedNodeById.get(nodeId)!;
    const documentId = node.documentRef!.documentId;
    const adapted = adaptedDocuments.get(documentId)!;
    const parentId = node.parentId!;
    orderedDocuments.push(Object.freeze({
      bookNodeId: node.id,
      parentId,
      order: node.order,
      ...(node.title !== undefined ? { title: node.title } : {}),
      adapted
    }));
    for (const warning of adapted.warnings) warnings.push(documentId + ": " + warning);
    for (const omission of adapted.omissions) omissions.push(documentId + ": " + omission);
  }

  if (model.status === "partial") {
    warnings.unshift(partialDocuments > 0
      ? "El libro canónico contiene uno o más documentos parciales; no se eleva el estado global."
      : "El libro canónico declara partial aunque todos los documentos referenciados estén completos; la causa global no está detallada en el esquema 1.0.0.");
    if (partialDocuments === 0) {
      omissions.push("No se dispone de detalle estructurado de la omisión o causa global que dejó partial al libro.");
    }
  }
  return Object.freeze({
    status: model.status as "complete" | "partial",
    adapterVersion: CANONICAL_BOOK_ADAPTER_VERSION,
    canonicalBookSchemaVersion: CANONICAL_BOOK_INPUT_SCHEMA_VERSION,
    contractVersion: CANONICAL_BOOK_INPUT_CONTRACT_VERSION,
    canonicalBookEngineVersion: model.engineVersion as string,
    identity: Object.freeze({
      projectId: identity.projectId as string,
      bookId: identity.bookId as string,
      revision: identity.revision as number
    }),
    ...(model.title !== undefined ? { title: model.title as string } : {}),
    structure: normalizedStructure,
    documents: Object.freeze(orderedDocuments),
    integrity: Object.freeze({
      documentCount: documentNodeCount,
      containerCount,
      nodeCount: normalizedNodes.length,
      completeDocuments,
      partialDocuments,
      totalTextUnitsUtf16
    }),
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions)
  });
}

/**
 * Adapta un CanonicalBookModel 1.0.0 junto con todos sus modelos documentales.
 * Verifica cada documentRef, la jerarquía editorial y la procedencia; nunca
 * infiere capítulos ni usa el orden de entrada como sustituto de readingOrder.
 */
export function adaptCanonicalBook(input: CanonicalBookAdapterInput): CanonicalBookAdapterOutcome {
  if (!isRecord(input)) {
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({
        code: "invalid-book-adapter-input",
        message: "La entrada del adaptador de libro debe ser un objeto plano."
      })
    });
  }
  try {
    return validateAndAdapt(input as unknown as CanonicalBookAdapterInput);
  } catch (error) {
    if (error instanceof BookAdapterValidationError) {
      return Object.freeze({
        status: "rejected",
        error: Object.freeze({ code: error.code, message: error.message })
      });
    }
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({
        code: "invalid-canonical-book-model",
        message: "No se pudo validar el modelo canónico de libro recibido."
      })
    });
  }
}
