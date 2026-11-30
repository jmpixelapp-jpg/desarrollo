import type { CanonicalTextDocumentModel } from "./canonical-document-model.js";

export const CANONICAL_BOOK_MODEL_VERSION = "1.0.0" as const;
export const MAX_CANONICAL_BOOK_DOCUMENTS = 100_000;
export const MAX_CANONICAL_BOOK_CONTAINERS = 250_000;
export const MAX_CANONICAL_BOOK_NODES = 500_001;

export type CanonicalBookNodeKind = "book" | "volume" | "part" | "chapter" | "document";
export type CanonicalBookContainerKind = "volume" | "part" | "chapter";

export interface CanonicalBookEvidence {
  readonly documentId: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: string;
}

export interface CanonicalBookProvenance {
  readonly type: "source-metadata" | "user-declared";
  readonly documentId: string;
  /** Ruta o identificador de origen: por ejemplo TOC, OPF/spine o declaración de usuario. */
  readonly locator: string;
  readonly evidence?: CanonicalBookEvidence;
}

export interface CanonicalBookNode {
  readonly id: string;
  readonly kind: CanonicalBookNodeKind;
  readonly order: number;
  readonly parentId?: string;
  readonly childIds: readonly string[];
  readonly title?: string;
  readonly provenance?: CanonicalBookProvenance;
  readonly documentRef?: {
    readonly documentId: string;
    readonly revision: number;
    readonly rootId: string;
    readonly schemaVersion: string;
    readonly status: "complete" | "partial";
    readonly sourceFormat: "txt" | "md";
    readonly byteLength: number;
    readonly textLengthUtf16: number;
  };
}

export interface CanonicalBookModel {
  readonly schemaVersion: typeof CANONICAL_BOOK_MODEL_VERSION;
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly status: "complete" | "partial";
  readonly identity: {
    readonly projectId: string;
    readonly bookId: string;
    readonly revision: number;
  };
  readonly title?: string;
  readonly structure: {
    readonly rootId: string;
    /** Nodos en orden preorden; cada padre precede a sus hijos. */
    readonly nodes: readonly CanonicalBookNode[];
    /** Documentos hoja en el orden editorial declarado. */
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

export type CanonicalBookBuildResult =
  | { readonly status: "complete" | "partial"; readonly model: CanonicalBookModel }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type Obj = Record<string, unknown>;
type ContainerInput = {
  id: string;
  kind: CanonicalBookContainerKind;
  title: string;
  order: number;
  parentId?: string;
  provenance: CanonicalBookProvenance;
};
type DocumentInput = {
  model: CanonicalTextDocumentModel;
  order: number;
  parentId?: string;
  title?: string;
};
type DraftNode = {
  id: string;
  kind: CanonicalBookNodeKind;
  order: number;
  childIds: string[];
  title?: string;
  provenance?: CanonicalBookProvenance;
  documentRef?: CanonicalBookNode["documentRef"];
};

const record = (value: unknown): value is Obj => typeof value === "object" && value !== null && !Array.isArray(value);
const safe = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const containerKinds = new Set<CanonicalBookContainerKind>(["volume", "part", "chapter"]);

function rejected(code: string, message: string): CanonicalBookBuildResult {
  return { status: "rejected", error: { code, message } };
}

function lengthPrefixed(value: string): string {
  return \`\${value.length}:\${value}\`;
}

function validDocumentModel(value: unknown): value is CanonicalTextDocumentModel {
  if (!record(value) || value.schemaVersion !== "1.0.0" || value.contractVersion !== "1.0.0" ||
      value.engineVersion !== "0.1.0" || (value.status !== "complete" && value.status !== "partial") ||
      !record(value.identity) || !nonempty(value.identity.projectId) || !nonempty(value.identity.documentId) ||
      !safe(value.identity.revision) || value.identity.revision < 0 || !record(value.source) ||
      !nonempty(value.source.fileName) || (value.source.sourceFormat !== "txt" && value.source.sourceFormat !== "md") ||
      !["utf-8", "utf-16le", "utf-16be", "windows-1252"].includes(String(value.source.encoding)) ||
      !["none", "utf-8", "utf-16le", "utf-16be"].includes(String(value.source.bom)) ||
      (value.source.bom !== "none" && value.source.encoding !== value.source.bom) ||
      typeof value.text !== "string" || value.text.length > 64 * 1024 * 1024 ||
      value.source.textLengthUtf16 !== value.text.length || !safe(value.source.byteLength) ||
      value.source.byteLength < 0 || value.source.byteLength > 64 * 1024 * 1024 ||
      !record(value.source.offsetMap) || !record(value.structure) ||
      !nonempty(value.structure.rootId, 2048) || !Array.isArray(value.structure.nodes) ||
      value.structure.nodes.length < 1 || value.structure.nodes.length > 1_000_000 ||
      !Array.isArray(value.structure.readingOrder) || !record(value.integrity) ||
      !safe(value.integrity.nodeCount) || value.integrity.nodeCount !== value.structure.nodes.length ||
      !safe(value.integrity.coveredUnitsUtf16) || !safe(value.integrity.uncoveredUnitsUtf16) ||
      value.integrity.coveredUnitsUtf16 + value.integrity.uncoveredUnitsUtf16 !== value.text.length ||
      typeof value.integrity.reconstructionExact !== "boolean" ||
      !Array.isArray(value.issues) || !safe(value.omittedIssues) || value.omittedIssues < 0) return false;

  const expectedRootId = \`document/\${value.identity.projectId.length}:\${value.identity.projectId}/\${value.identity.documentId.length}:\${value.identity.documentId}/r\${value.identity.revision}\`;
  if (value.structure.rootId !== expectedRootId) return false;
  const source = value.source.offsetMap;
  const expectedBom = value.source.bom === "none" ? 0 : value.source.bom === "utf-8" ? 3 : 2;
  if (source.version !== 1 || source.encoding !== value.source.encoding || source.bomLength !== expectedBom ||
      source.byteLength !== value.source.byteLength || source.textLengthUtf16 !== value.text.length ||
      !safe(source.checkpointIntervalBytes) || source.checkpointIntervalBytes < 256 ||
      source.checkpointIntervalBytes > 1024 * 1024 || !Array.isArray(source.checkpoints) ||
      source.checkpoints.length < 1 || source.checkpoints.length > 262_146) return false;
  let previousByte = -1;
  let previousUtf16 = -1;
  for (const point of source.checkpoints as unknown[]) {
    if (!record(point) || !safe(point.byteOffset) || !safe(point.utf16Offset) ||
        point.byteOffset < expectedBom || point.byteOffset > value.source.byteLength ||
        point.utf16Offset < 0 || point.utf16Offset > value.text.length ||
        (previousByte >= 0 && (point.byteOffset <= previousByte || point.utf16Offset <= previousUtf16 ||
          point.byteOffset - previousByte > source.checkpointIntervalBytes + 4))) return false;
    previousByte = point.byteOffset;
    previousUtf16 = point.utf16Offset;
  }
  const first = source.checkpoints[0];
  const last = source.checkpoints[source.checkpoints.length - 1];
  if (!record(first) || !record(last) || first.byteOffset !== expectedBom || first.utf16Offset !== 0 ||
      last.byteOffset !== value.source.byteLength || last.utf16Offset !== value.text.length) return false;

  if (value.status === "complete" &&
      (value.integrity.reconstructionExact !== true || value.integrity.uncoveredUnitsUtf16 !== 0 ||
       value.issues.length !== 0 || value.omittedIssues !== 0)) return false;
  const root = value.structure.nodes[0];
  if (!record(root) || root.id !== value.structure.rootId || root.kind !== "document" || root.parentId !== undefined ||
      !record(root.sourceRange) || root.sourceRange.startUtf16 !== 0 || root.sourceRange.endUtf16 !== value.text.length) return false;
  const nodeIds = new Set<string>();
  for (const node of value.structure.nodes as unknown[]) {
    if (!record(node) || !nonempty(node.id, 2048) || nodeIds.has(node.id) ||
        !Array.isArray(node.childIds) || typeof node.kind !== "string") return false;
    nodeIds.add(node.id);
  }
  const reading = new Set<string>();
  for (const id of value.structure.readingOrder as unknown[]) {
    if (typeof id !== "string" || !nodeIds.has(id) || reading.has(id)) return false;
    reading.add(id);
  }
  return true;
}

function validateProvenance(value: unknown, docs: Map<string, CanonicalTextDocumentModel>): CanonicalBookProvenance | null {
  if (!record(value) || (value.type !== "source-metadata" && value.type !== "user-declared") ||
      !nonempty(value.documentId) || !nonempty(value.locator, 2048)) return null;
  const doc = docs.get(value.documentId);
  if (!doc) return null;
  let evidence: CanonicalBookEvidence | undefined;
  if (value.evidence !== undefined) {
    const raw = value.evidence;
    if (!record(raw) || raw.documentId !== value.documentId || !safe(raw.startUtf16) ||
        !safe(raw.endUtf16) || raw.startUtf16 < 0 || raw.endUtf16 <= raw.startUtf16 ||
        raw.endUtf16 > doc.text.length || typeof raw.excerpt !== "string" ||
        raw.excerpt !== doc.text.slice(raw.startUtf16, raw.endUtf16)) return null;
    if (raw.startUtf16 > 0 && raw.startUtf16 < doc.text.length) {
      const before = doc.text.charCodeAt(raw.startUtf16 - 1);
      const at = doc.text.charCodeAt(raw.startUtf16);
      if (before >= 0xd800 && before <= 0xdbff && at >= 0xdc00 && at <= 0xdfff) return null;
    }
    if (raw.endUtf16 > 0 && raw.endUtf16 < doc.text.length) {
      const before = doc.text.charCodeAt(raw.endUtf16 - 1);
      const at = doc.text.charCodeAt(raw.endUtf16);
      if (before >= 0xd800 && before <= 0xdbff && at >= 0xdc00 && at <= 0xdfff) return null;
    }
    evidence = Object.freeze({
      documentId: value.documentId,
      startUtf16: raw.startUtf16,
      endUtf16: raw.endUtf16,
      excerpt: raw.excerpt
    });
  }
  return Object.freeze({
    type: value.type,
    documentId: value.documentId,
    locator: value.locator,
    ...(evidence ? { evidence } : {})
  });
}

function parentAllows(parentKind: CanonicalBookNodeKind, childKind: CanonicalBookNodeKind): boolean {
  if (parentKind === "book") return childKind === "volume" || childKind === "part" || childKind === "chapter" || childKind === "document";
  if (parentKind === "volume") return childKind === "part" || childKind === "chapter" || childKind === "document";
  if (parentKind === "part") return childKind === "chapter" || childKind === "document";
  if (parentKind === "chapter") return childKind === "document";
  return false;
}

/** Compone documentos ya canónicos. Solo conserva agrupaciones declaradas por la fuente o el usuario. */
export function buildCanonicalBookModel(input: unknown): CanonicalBookBuildResult {
  if (!record(input)) return rejected("invalid-input", "La solicitud del libro debe ser un objeto.");
  const { projectId, bookId, revision, documents, containers } = input;
  if (!nonempty(projectId) || !nonempty(bookId) || !safe(revision) || revision < 0) {
    return rejected("invalid-book-identity", "Se requiere projectId, bookId y revisión entera no negativa.");
  }
  if (!Array.isArray(documents) || documents.length < 1 || documents.length > MAX_CANONICAL_BOOK_DOCUMENTS) {
    return rejected("invalid-book-documents", "El libro debe contener entre 1 y 100.000 documentos.");
  }
  const rawContainers: unknown[] = containers === undefined ? [] : containers as unknown[];
  if (!Array.isArray(rawContainers) || rawContainers.length > MAX_CANONICAL_BOOK_CONTAINERS ||
      documents.length + rawContainers.length + 1 > MAX_CANONICAL_BOOK_NODES) {
    return rejected("canonical-book-node-budget-exceeded", "Los contenedores superan el presupuesto del libro.");
  }
  const title = input.title;
  if (title !== undefined && !nonempty(title, 1024)) return rejected("invalid-book-title", "El título del libro debe ser texto no vacío de hasta 1.024 unidades.");

  const docs = new Map<string, CanonicalTextDocumentModel>();
  const docInputs: DocumentInput[] = [];
  for (const raw of documents as unknown[]) {
    if (!record(raw) || !validDocumentModel(raw.model) || !safe(raw.order) || raw.order < 0 ||
        (raw.parentId !== undefined && !nonempty(raw.parentId, 512)) ||
        (raw.title !== undefined && !nonempty(raw.title, 1024))) {
      return rejected("invalid-book-document-entry", "Una entrada documental contiene modelo, orden, padre o título inválido.");
    }
    const model = raw.model;
    if (model.identity.projectId !== projectId) return rejected("cross-project-document", "El libro no puede mezclar documentos de proyectos diferentes.");
    if (docs.has(model.identity.documentId)) return rejected("duplicate-book-document", "Un documento no puede agregarse más de una vez al mismo libro.");
    docs.set(model.identity.documentId, model);
    docInputs.push({
      model,
      order: raw.order,
      ...(raw.parentId !== undefined ? { parentId: raw.parentId as string } : {}),
      ...(raw.title !== undefined ? { title: raw.title as string } : {})
    });
  }

  const parsedContainers: ContainerInput[] = [];
  const containerById = new Map<string, ContainerInput>();
  for (const raw of rawContainers) {
    if (!record(raw) || !nonempty(raw.id, 512) || !containerKinds.has(raw.kind as CanonicalBookContainerKind) ||
        !nonempty(raw.title, 1024) || !safe(raw.order) || raw.order < 0 ||
        (raw.parentId !== undefined && !nonempty(raw.parentId, 512))) {
      return rejected("invalid-book-container", "Un contenedor debe tener ID, tipo, título y orden válidos.");
    }
    if (containerById.has(raw.id)) return rejected("duplicate-book-container-id", "Hay identificadores de contenedor repetidos.");
    const provenance = validateProvenance(raw.provenance, docs);
    if (!provenance) return rejected("invalid-book-container-provenance", "Cada parte/volumen/capítulo debe señalar metadatos o declaración y documento fuente válidos.");
    const item: ContainerInput = {
      id: raw.id,
      kind: raw.kind as CanonicalBookContainerKind,
      title: raw.title,
      order: raw.order,
      ...(raw.parentId !== undefined ? { parentId: raw.parentId as string } : {}),
      provenance
    };
    parsedContainers.push(item);
    containerById.set(item.id, item);
  }

  const rootId = \`book/\${lengthPrefixed(projectId)}/\${lengthPrefixed(bookId)}/r\${revision}\`;
  const nodeById = new Map<string, DraftNode>();
  const containerNodeId = new Map<string, string>();
  const documentNodeId = new Map<string, string>();
  const root: DraftNode = { id: rootId, kind: "book", order: 0, childIds: [] };
  nodeById.set(rootId, root);

  for (const container of parsedContainers) {
    const id = \`\${container.kind}/\${lengthPrefixed(projectId)}/\${lengthPrefixed(bookId)}/r\${revision}/\${lengthPrefixed(container.id)}\`;
    containerNodeId.set(container.id, id);
    nodeById.set(id, {
      id,
      kind: container.kind,
      order: container.order,
      childIds: [],
      title: container.title,
      provenance: container.provenance
    });
  }
  for (const entry of docInputs) {
    const model = entry.model;
    const id = \`document/\${lengthPrefixed(projectId)}/\${lengthPrefixed(bookId)}/r\${revision}/\${lengthPrefixed(model.identity.documentId)}/r\${model.identity.revision}\`;
    documentNodeId.set(model.identity.documentId, id);
    nodeById.set(id, {
      id,
      kind: "document",
      order: entry.order,
      childIds: [],
      ...(entry.title ? { title: entry.title } : {}),
      documentRef: Object.freeze({
        documentId: model.identity.documentId,
        revision: model.identity.revision,
        rootId: model.structure.rootId,
        schemaVersion: model.schemaVersion,
        status: model.status,
        sourceFormat: model.source.sourceFormat,
        byteLength: model.source.byteLength,
        textLengthUtf16: model.source.textLengthUtf16
      })
    });
  }

  const parentMap = new Map<string, string>();
  for (const container of parsedContainers) {
    const childId = containerNodeId.get(container.id)!;
    let parentNodeId = rootId;
    let parentKind: CanonicalBookNodeKind = "book";
    if (container.parentId) {
      const parentContainer = containerById.get(container.parentId);
      if (!parentContainer) return rejected("missing-book-container-parent", "Un contenedor referencia un padre inexistente.");
      parentNodeId = containerNodeId.get(container.parentId)!;
      parentKind = parentContainer.kind;
    }
    if (!parentAllows(parentKind, container.kind)) return rejected("invalid-book-container-hierarchy", "La jerarquía volumen/parte/capítulo no está permitida.");
    parentMap.set(childId, parentNodeId);
  }
  for (const entry of docInputs) {
    const childId = documentNodeId.get(entry.model.identity.documentId)!;
    let parentNodeId = rootId;
    let parentKind: CanonicalBookNodeKind = "book";
    if (entry.parentId) {
      const parentContainer = containerById.get(entry.parentId);
      if (!parentContainer) return rejected("missing-book-document-parent", "Un documento referencia un contenedor inexistente.");
      parentNodeId = containerNodeId.get(entry.parentId)!;
      parentKind = parentContainer.kind;
    }
    if (!parentAllows(parentKind, "document")) return rejected("invalid-book-document-hierarchy", "El documento no puede ubicarse bajo ese tipo de contenedor.");
    parentMap.set(childId, parentNodeId);
  }

  // Detect parent cycles and attach each node exactly once.
  for (const [childId, parentId] of parentMap) {
    let cursor = parentId;
    const visited = new Set<string>([childId]);
    while (cursor !== rootId) {
      if (visited.has(cursor)) return rejected("book-container-cycle", "La jerarquía del libro contiene un ciclo.");
      visited.add(cursor);
      const next = parentMap.get(cursor);
      if (!next) return rejected("missing-book-container-parent", "La jerarquía del libro contiene un padre huérfano.");
      cursor = next;
    }
    const parent = nodeById.get(parentId);
    const child = nodeById.get(childId);
    if (!parent || !child) return rejected("invalid-book-node-reference", "No se pudo resolver la relación padre-hijo.");
    if (parent.childIds.includes(childId)) return rejected("duplicate-book-child", "Un nodo aparece dos veces bajo el mismo padre.");
    parent.childIds.push(childId);
  }

  // Sibling order must be explicit and unique; input array order is never a hidden fallback.
  for (const node of nodeById.values()) {
    const orders = new Set<number>();
    for (const childId of node.childIds) {
      const child = nodeById.get(childId)!;
      if (orders.has(child.order)) return rejected("duplicate-book-sibling-order", "Dos elementos comparten orden bajo el mismo contenedor.");
      orders.add(child.order);
    }
    node.childIds.sort((a, b) => nodeById.get(a)!.order - nodeById.get(b)!.order || (a < b ? -1 : a > b ? 1 : 0));
  }

  const resultNodes: CanonicalBookNode[] = [];
  const readingOrder: string[] = [];
  const visited = new Set<string>();
  const walk = (id: string, parentId?: string) => {
    const draft = nodeById.get(id)!;
    if (visited.has(id)) throw new Error("duplicate node visit");
    visited.add(id);
    const node: CanonicalBookNode = Object.freeze({
      id: draft.id,
      kind: draft.kind,
      order: draft.order,
      ...(parentId ? { parentId } : {}),
      childIds: Object.freeze([...draft.childIds]),
      ...(draft.title !== undefined ? { title: draft.title } : {}),
      ...(draft.provenance ? { provenance: draft.provenance } : {}),
      ...(draft.documentRef ? { documentRef: draft.documentRef } : {})
    });
    resultNodes.push(node);
    if (draft.kind === "document") readingOrder.push(id);
    for (const childId of draft.childIds) walk(childId, id);
  };
  try { walk(rootId); } catch { return rejected("invalid-book-tree", "No se pudo serializar la estructura jerárquica del libro."); }
  if (visited.size !== nodeById.size) return rejected("orphaned-book-nodes", "Existen nodos que no pertenecen a la raíz del libro.");
  const status = docInputs.some(entry => entry.model.status === "partial") ? "partial" : "complete";
  const model: CanonicalBookModel = Object.freeze({
    schemaVersion: CANONICAL_BOOK_MODEL_VERSION,
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status,
    identity: Object.freeze({ projectId, bookId, revision }),
    ...(title !== undefined ? { title: title as string } : {}),
    structure: Object.freeze({
      rootId,
      nodes: Object.freeze(resultNodes),
      readingOrder: Object.freeze(readingOrder)
    }),
    integrity: Object.freeze({
      documentCount: docInputs.length,
      containerCount: parsedContainers.length,
      nodeCount: resultNodes.length,
      completeDocuments: docInputs.filter(entry => entry.model.status === "complete").length,
      partialDocuments: docInputs.filter(entry => entry.model.status === "partial").length
    })
  });
  return { status: model.status, model };
}
