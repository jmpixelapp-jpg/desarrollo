import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";

export const LITERARY_CANONICAL_DOCUMENT_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_LITERARY_CANONICAL_DOCUMENT_NODES = 1_000_000;
export const MAX_LITERARY_CANONICAL_DOCUMENT_TEXT_UNITS = 64 * 1024 * 1024;

export type LiteraryStructureNodeKind =
  | "document" | "paragraph" | "heading" | "list" | "list-item"
  | "blockquote" | "code" | "table" | "thematic-break" | "separator";

export interface LiteraryStructureNode {
  readonly id: string;
  readonly kind: LiteraryStructureNodeKind;
  readonly order: number;
  readonly parentId?: string;
  readonly childIds: readonly string[];
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly evidence?: TextEvidence;
}

export interface CanonicalDocumentSnapshotAdapterInput {
  readonly model: unknown;
  /** El modelo canónico no declara idioma; el anfitrión debe suministrarlo. */
  readonly language: EngineLanguage;
  readonly title?: string;
}

export interface CanonicalDocumentSnapshotAdapterResult {
  readonly status: "complete" | "partial";
  readonly adapterVersion: typeof LITERARY_CANONICAL_DOCUMENT_ADAPTER_VERSION;
  readonly canonicalSchemaVersion: "1.0.0";
  readonly contractVersion: "1.0.0";
  readonly snapshot: DocumentSnapshot;
  readonly structure: {
    readonly rootId: string;
    readonly nodes: readonly LiteraryStructureNode[];
    readonly readingOrder: readonly string[];
  };
  readonly integrity: {
    readonly reconstructionExact: boolean;
    readonly coveredUnitsUtf16: number;
    readonly uncoveredUnitsUtf16: number;
    readonly nodeCount: number;
    readonly blockCount: number;
    readonly separatorCount: number;
    readonly listItemCount: number;
  };
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly languageSource: "caller";
}

type Obj = Record<string, unknown>;
function record(v: unknown): v is Obj {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return false;
  try {
    const prototype = Object.getPrototypeOf(v);
    if (prototype !== Object.prototype && prototype !== null) return false;
    for (const key of Reflect.ownKeys(v)) {
      if (typeof key !== "string") return false;
      const descriptor = Object.getOwnPropertyDescriptor(v, key);
      if (!descriptor || !("value" in descriptor)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
const safe = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v);
const nonempty = (v: unknown, max = 512): v is string =>
  typeof v === "string" && v.trim().length > 0 && v.length <= max;
const languages: readonly EngineLanguage[] = ["es", "pt", "en", "und"];
const kinds: readonly LiteraryStructureNodeKind[] = [
  "document", "paragraph", "heading", "list", "list-item",
  "blockquote", "code", "table", "thematic-break", "separator"
];

function fail(message: string): never {
  throw new TypeError("CanonicalDocumentSnapshotAdapter: " + message);
}
function splitsPair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const a = text.charCodeAt(offset - 1), b = text.charCodeAt(offset);
  return a >= 0xd800 && a <= 0xdbff && b >= 0xdc00 && b <= 0xdfff;
}
function hasUnpairedSurrogate(text: string): boolean {
  for (let index = 0; index < text.length; index += 1) {
    const unit = text.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index += 1;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return true;
  }
  return false;
}

/** Adapta el modelo canónico de Carpeta 1 sin importar su código ni volver a segmentar el texto. */
export function adaptCanonicalDocumentToLiterarySnapshot(
  input: CanonicalDocumentSnapshotAdapterInput
): CanonicalDocumentSnapshotAdapterResult {
  if (!input || typeof input !== "object") fail("input es obligatorio.");
  if (!languages.includes(input.language)) fail("language debe declararse explícitamente.");
  if (input.title !== undefined && !nonempty(input.title, 1_024)) fail("title no es válido.");
  const model = input.model;
  if (!record(model) || model.schemaVersion !== "1.0.0" ||
      model.contractVersion !== "1.0.0" ||
      (model.status !== "complete" && model.status !== "partial")) {
    fail("modelo o versión canónica no admitidos.");
  }
  const identity = model.identity, source = model.source;
  const structure = model.structure, integrity = model.integrity;
  if (!record(identity) || !nonempty(identity.projectId) ||
      !nonempty(identity.documentId) || !safe(identity.revision) || identity.revision < 0) {
    fail("identity inválida.");
  }
  if (!record(source) || !nonempty(source.fileName, 1_024) ||
      (source.sourceFormat !== "txt" && source.sourceFormat !== "md") ||
      !["utf-8", "utf-16le", "utf-16be", "windows-1252"].includes(String(source.encoding)) ||
      !["none", "utf-8", "utf-16le", "utf-16be"].includes(String(source.bom)) ||
      (source.bom !== "none" && source.encoding !== source.bom) ||
      !safe(source.byteLength) || source.byteLength < 0 ||
      !safe(source.textLengthUtf16) || source.textLengthUtf16 < 0 ||
      !safe(source.lineCount) || source.lineCount < 0 ||
      !record(source.offsetMap) || source.offsetMap.version !== 1 ||
      source.offsetMap.encoding !== source.encoding ||
      source.offsetMap.byteLength !== source.byteLength ||
      source.offsetMap.textLengthUtf16 !== source.textLengthUtf16) {
    fail("source o mapa de offsets inválido: textLengthUtf16 y byteLength deben coincidir.");
  }
  if (typeof model.text !== "string" ||
      model.text.length > MAX_LITERARY_CANONICAL_DOCUMENT_TEXT_UNITS ||
      model.text.length !== source.textLengthUtf16 || hasUnpairedSurrogate(model.text)) fail("text no coincide con textLengthUtf16, contiene sustitutos Unicode inválidos o supera el límite.");
  const offsetMap = source.offsetMap;
  const expectedBomLength = source.bom === "none" ? 0 : source.bom === "utf-8" ? 3 : 2;
  if (offsetMap.bomLength !== expectedBomLength ||
      !safe(offsetMap.checkpointIntervalBytes) ||
      offsetMap.checkpointIntervalBytes < 256 ||
      offsetMap.checkpointIntervalBytes > 1_048_576 ||
      !Array.isArray(offsetMap.checkpoints) ||
      offsetMap.checkpoints.length < 1 || offsetMap.checkpoints.length > 262_146) {
    fail("el mapa de offsets no cumple los límites del contrato.");
  }
  const checkpoints: readonly unknown[] = offsetMap.checkpoints;
  let previousByte = -1, previousUtf16 = -1;
  for (const point of checkpoints) {
    if (!record(point) || !safe(point.byteOffset) || !safe(point.utf16Offset) ||
        point.byteOffset < expectedBomLength || point.byteOffset > source.byteLength ||
        point.utf16Offset < 0 || point.utf16Offset > model.text.length ||
        (previousByte >= 0 && (point.byteOffset <= previousByte ||
          point.utf16Offset <= previousUtf16 ||
          point.byteOffset - previousByte > offsetMap.checkpointIntervalBytes + 4)) ||
        splitsPair(model.text, point.utf16Offset)) {
      fail("el mapa de offsets contiene checkpoints inválidos.");
    }
    previousByte = point.byteOffset;
    previousUtf16 = point.utf16Offset;
  }
  const firstCheckpoint = checkpoints[0], lastCheckpoint = checkpoints[checkpoints.length - 1];
  if (!record(firstCheckpoint) || !record(lastCheckpoint) ||
      firstCheckpoint.byteOffset !== expectedBomLength || firstCheckpoint.utf16Offset !== 0 ||
      lastCheckpoint.byteOffset !== source.byteLength ||
      lastCheckpoint.utf16Offset !== model.text.length) {
    fail("los checkpoints inicial y final no cubren exactamente el documento.");
  }
  if (!record(structure) || !nonempty(structure.rootId, 2_048) ||
      !Array.isArray(structure.nodes) || structure.nodes.length < 1 ||
      structure.nodes.length > MAX_LITERARY_CANONICAL_DOCUMENT_NODES ||
      !Array.isArray(structure.readingOrder)) fail("structure inválida o fuera de presupuesto.");
  if (!record(integrity) || typeof integrity.reconstructionExact !== "boolean" ||
      !safe(integrity.coveredUnitsUtf16) || integrity.coveredUnitsUtf16 < 0 ||
      !safe(integrity.uncoveredUnitsUtf16) || integrity.uncoveredUnitsUtf16 < 0 ||
      integrity.coveredUnitsUtf16 + integrity.uncoveredUnitsUtf16 !== model.text.length ||
      !safe(integrity.nodeCount) || integrity.nodeCount !== structure.nodes.length ||
      !safe(integrity.blockCount) || integrity.blockCount < 0 ||
      !safe(integrity.separatorCount) || integrity.separatorCount < 0 ||
      !safe(integrity.listItemCount) || integrity.listItemCount < 0) fail("integrity no coincide con el modelo.");
  if (model.status === "complete" &&
      (!integrity.reconstructionExact || integrity.uncoveredUnitsUtf16 !== 0)) {
    fail("un modelo complete debe declarar reconstrucción exacta y cobertura total.");
  }

  const rawNodes: readonly unknown[] = structure.nodes;
  const nodes: LiteraryStructureNode[] = [];
  const byId = new Map<string, LiteraryStructureNode>();
  const orders = new Set<number>();
  for (let i = 0; i < rawNodes.length; i++) {
    const raw = rawNodes[i];
    if (!record(raw) || !nonempty(raw.id, 2_048) ||
        typeof raw.kind !== "string" || !kinds.includes(raw.kind as LiteraryStructureNodeKind) ||
        !safe(raw.order) || raw.order < 0 ||
        !Array.isArray(raw.childIds) || !record(raw.sourceRange)) fail("nodo inválido en índice " + i + ".");
    if (byId.has(raw.id) || orders.has(raw.order)) fail("IDs u órdenes de nodo duplicados.");
    const start = raw.sourceRange.startUtf16, end = raw.sourceRange.endUtf16;
    if (!safe(start) || !safe(end) || start < 0 || end < start ||
        end > model.text.length || splitsPair(model.text, start) || splitsPair(model.text, end)) {
      fail("offset UTF-16 inválido en nodo " + raw.id + ".");
    }
    if (raw.sourceRange.excerpt !== undefined &&
        (typeof raw.sourceRange.excerpt !== "string" ||
         raw.sourceRange.excerpt !== model.text.slice(start, end))) {
      fail("excerpt del nodo " + raw.id + " no coincide con el texto original.");
    }
    const childIds: string[] = [], childSet = new Set<string>();
    for (const child of raw.childIds as unknown[]) {
      if (!nonempty(child, 2_048) || childSet.has(child)) fail("childIds inválidos o duplicados.");
      childSet.add(child); childIds.push(child);
    }
    const parentId = raw.parentId;
    if (parentId !== undefined && !nonempty(parentId, 2_048)) fail("parentId inválido.");
    const evidence: TextEvidence | undefined = end > start
      ? Object.freeze({
          projectId: identity.projectId, documentId: identity.documentId,
          revision: identity.revision, start, end,
          excerpt: model.text.slice(start, end)
        })
      : undefined;
    const node: LiteraryStructureNode = Object.freeze({
      id: raw.id, kind: raw.kind as LiteraryStructureNodeKind, order: raw.order,
      ...(parentId === undefined ? {} : { parentId }),
      childIds: Object.freeze(childIds), startUtf16: start, endUtf16: end,
      ...(evidence === undefined ? {} : { evidence })
    });
    byId.set(node.id, node); orders.add(node.order); nodes.push(node);
  }

  const expectedRootId = "document/" + identity.projectId.length + ":" + identity.projectId +
    "/" + identity.documentId.length + ":" + identity.documentId + "/r" + identity.revision;
  const root = byId.get(structure.rootId);
  if (structure.rootId !== expectedRootId || !root ||
      root.kind !== "document" || root.parentId !== undefined ||
      root.startUtf16 !== 0 || root.endUtf16 !== model.text.length) {
    fail("rootId no coincide con la identidad canónica o no cubre el texto completo.");
  }
  for (const node of nodes) {
    if (node.parentId !== undefined) {
      const parent = byId.get(node.parentId);
      if (!parent || !parent.childIds.includes(node.id)) fail("parentId/childIds no son recíprocos.");
    }
    for (const childId of node.childIds) {
      const child = byId.get(childId);
      if (!child || child.parentId !== node.id) fail("parentId/childIds y childIds/parentId no son recíprocos.");
    }
  }
  const readingOrder: string[] = [], seenReadingOrder = new Set<string>();
  for (const id of structure.readingOrder as unknown[]) {
    if (!nonempty(id, 2_048) || !byId.has(id) || seenReadingOrder.has(id)) fail("readingOrder contiene nodos desconocidos o duplicados.");
    seenReadingOrder.add(id); readingOrder.push(id);
  }

  const snapshot: DocumentSnapshot = Object.freeze({
    projectId: identity.projectId, documentId: identity.documentId,
    revision: identity.revision, language: input.language,
    ...(input.title === undefined ? {} : { title: input.title }),
    text: model.text, sourceFormat: source.sourceFormat
  });
  const issues: readonly unknown[] = Array.isArray(model.issues) ? model.issues as unknown[] : [];
  const warnings = issues.flatMap(issue =>
    record(issue) && typeof issue.message === "string" ? [issue.message] : []
  );
  if (model.status === "partial") warnings.unshift("El modelo canónico de origen está marcado como partial.");
  if (!integrity.reconstructionExact) warnings.unshift("La reconstrucción estructural no está certificada como exacta.");
  const omitted = safe(model.omittedIssues) && model.omittedIssues > 0 ? model.omittedIssues : 0;

  return Object.freeze({
    status: model.status,
    adapterVersion: LITERARY_CANONICAL_DOCUMENT_ADAPTER_VERSION,
    canonicalSchemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    snapshot,
    structure: Object.freeze({
      rootId: structure.rootId, nodes: Object.freeze(nodes),
      readingOrder: Object.freeze(readingOrder)
    }),
    integrity: Object.freeze({
      reconstructionExact: integrity.reconstructionExact,
      coveredUnitsUtf16: integrity.coveredUnitsUtf16,
      uncoveredUnitsUtf16: integrity.uncoveredUnitsUtf16,
      nodeCount: integrity.nodeCount, blockCount: integrity.blockCount,
      separatorCount: integrity.separatorCount, listItemCount: integrity.listItemCount
    }),
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omitted > 0
      ? [String(omitted) + " incidencias canónicas omitidas por el límite de salida."]
      : []),
    languageSource: "caller"
  });
}
