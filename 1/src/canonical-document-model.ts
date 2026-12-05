import type { ByteUtf16OffsetMap } from "./byte-utf16-offset-map.js";
import type { TextDocumentSnapshot } from "./text-document-reader.js";
import type {
  StructuralBlock,
  StructuralListItem,
  StructuralSegmentationResult,
  StructuralSeparator
} from "./structural-segmenter.js";

export const CANONICAL_DOCUMENT_MODEL_VERSION = "1.0.0" as const;
export const CANONICAL_DOCUMENT_CONTRACT_VERSION = "1.0.0" as const;
export const MAX_CANONICAL_DOCUMENT_NODES = 1_000_000;
export const MAX_CANONICAL_DOCUMENT_ISSUES = 10_000;

export type CanonicalDocumentNodeKind =
  | "document"
  | "paragraph"
  | "heading"
  | "list"
  | "list-item"
  | "blockquote"
  | "code"
  | "table"
  | "thematic-break"
  | "separator";

export interface CanonicalDocumentSourceRange {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt?: string;
}

export interface CanonicalDocumentLineRange {
  readonly start: number;
  readonly end: number;
}

export interface CanonicalDocumentNodeAttributes {
  readonly headingLevel?: number;
  readonly headingStyle?: "atx" | "setext";
  readonly listKind?: "ordered" | "unordered";
  readonly listMarker?: string;
  readonly itemKind?: "ordered" | "unordered";
  readonly itemMarker?: string;
  readonly indent?: number;
  readonly fenceMarker?: string;
  readonly fenceInfo?: string;
}

export interface CanonicalDocumentNode {
  readonly id: string;
  readonly kind: CanonicalDocumentNodeKind;
  readonly order: number;
  readonly parentId?: string;
  readonly childIds: readonly string[];
  readonly sourceRange: CanonicalDocumentSourceRange;
  readonly lineRange?: CanonicalDocumentLineRange;
  readonly attributes?: CanonicalDocumentNodeAttributes;
}

export interface CanonicalDocumentIssue {
  readonly code: string;
  readonly severity: "warning" | "error";
  readonly message: string;
  readonly line: number;
  readonly offset: number;
}

export interface CanonicalTextDocumentModel {
  readonly schemaVersion: typeof CANONICAL_DOCUMENT_MODEL_VERSION;
  readonly contractVersion: typeof CANONICAL_DOCUMENT_CONTRACT_VERSION;
  readonly engineVersion: "0.1.0";
  readonly status: "complete" | "partial";
  readonly identity: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
  };
  readonly source: {
    readonly fileName: string;
    readonly sourceFormat: "txt" | "md";
    readonly encoding: TextDocumentSnapshot["encoding"];
    readonly bom: TextDocumentSnapshot["bom"];
    readonly byteLength: number;
    readonly textLengthUtf16: number;
    readonly lineCount: number;
    readonly offsetMap: ByteUtf16OffsetMap;
  };
  /** Texto fuente exacto, sin normalización ni reconstrucción. */
  readonly text: string;
  readonly structure: {
    readonly rootId: string;
    /** Orden preorden: raíz, unidades top-level y sus hijos. */
    readonly nodes: readonly CanonicalDocumentNode[];
    /** Orden de lectura de unidades terminales; los contenedores list se expanden a sus ítems. */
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
  readonly issues: readonly CanonicalDocumentIssue[];
  readonly omittedIssues: number;
  readonly provenance: {
    readonly reader: "readTextDocument";
    readonly segmenter: "segmentTextDocument";
    readonly segmenterVersion: string;
  };
}

export type CanonicalDocumentBuildResult =
  | { readonly status: "complete" | "partial"; readonly model: CanonicalTextDocumentModel }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type RecordValue = Record<string, unknown>;
type TopLevelSpan =
  | { readonly type: "block"; readonly value: StructuralBlock }
  | { readonly type: "separator"; readonly value: StructuralSeparator };

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const isBom = (value: unknown): value is TextDocumentSnapshot["bom"] =>
  value === "none" || value === "utf-8" || value === "utf-16le" || value === "utf-16be" ||
  value === "utf-32le" || value === "utf-32be";
const isEncoding = (value: unknown): value is TextDocumentSnapshot["encoding"] =>
  value === "utf-8" || value === "utf-16le" || value === "utf-16be" ||
  value === "utf-32le" || value === "utf-32be" || value === "windows-1252";
const isBlockKind = (value: unknown): value is StructuralBlock["kind"] =>
  value === "paragraph" || value === "heading" || value === "list" || value === "blockquote" ||
  value === "code" || value === "table" || value === "thematic-break";

function reject(code: string, message: string): CanonicalDocumentBuildResult {
  return { status: "rejected", error: { code, message } };
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function hasUnpairedSurrogate(text: string): boolean {
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return true;
  }
  return false;
}

function validateOffsetMap(value: unknown, document: TextDocumentSnapshot): value is ByteUtf16OffsetMap {
  if (!isRecord(value)) return false;
  const expectedBom = document.bom === "none" ? 0 :
    document.bom === "utf-8" ? 3 :
    document.bom === "utf-32le" || document.bom === "utf-32be" ? 4 : 2;
  if ((document.bom !== "none" && document.encoding !== document.bom) ||
      value.version !== 1 || value.encoding !== document.encoding || value.bomLength !== expectedBom ||
      value.byteLength !== document.byteLength || value.textLengthUtf16 !== document.text.length ||
      !safeInteger(value.checkpointIntervalBytes) || value.checkpointIntervalBytes < 256 ||
      value.checkpointIntervalBytes > 1024 * 1024 || !Array.isArray(value.checkpoints) ||
      value.checkpoints.length < 1 || value.checkpoints.length > 262_146) return false;
  let previousByte = -1;
  let previousUtf16 = -1;
  for (const checkpoint of value.checkpoints as unknown[]) {
    if (!isRecord(checkpoint) || !safeInteger(checkpoint.byteOffset) || !safeInteger(checkpoint.utf16Offset) ||
        checkpoint.byteOffset < expectedBom || checkpoint.byteOffset > document.byteLength ||
        checkpoint.utf16Offset < 0 || checkpoint.utf16Offset > document.text.length ||
        (previousByte >= 0 && (checkpoint.byteOffset <= previousByte || checkpoint.utf16Offset <= previousUtf16 ||
          checkpoint.byteOffset - previousByte > value.checkpointIntervalBytes + 4)) ||
        splitsSurrogatePair(document.text, checkpoint.utf16Offset)) return false;
    previousByte = checkpoint.byteOffset;
    previousUtf16 = checkpoint.utf16Offset;
  }
  const first = value.checkpoints[0] as RecordValue;
  const last = value.checkpoints[value.checkpoints.length - 1] as RecordValue;
  return first.byteOffset === expectedBom && first.utf16Offset === 0 &&
    last.byteOffset === document.byteLength && last.utf16Offset === document.text.length;
}

function createLineStartOffsets(text: string): number[] {
  const starts = [0];
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    if (unit === 13) {
      if (text.charCodeAt(index + 1) === 10) index++;
      starts.push(index + 1);
    } else if (unit === 10) {
      starts.push(index + 1);
    }
  }
  return starts;
}

function lineAtCharacter(lineStarts: readonly number[], offset: number): number {
  let low = 0;
  let high = lineStarts.length;
  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    if (lineStarts[middle]! <= offset) low = middle + 1;
    else high = middle;
  }
  return low;
}

function validateRange(
  text: string,
  lineStarts: readonly number[],
  raw: unknown,
  lineCount: number
): boolean {
  if (!isRecord(raw) || !safeInteger(raw.start) || !safeInteger(raw.end) ||
      !safeInteger(raw.lineStart) || !safeInteger(raw.lineEnd) || typeof raw.excerpt !== "string") return false;
  return raw.start >= 0 && raw.end > raw.start && raw.end <= text.length &&
    raw.lineStart >= 1 && raw.lineEnd >= raw.lineStart && raw.lineEnd <= lineCount &&
    !splitsSurrogatePair(text, raw.start) && !splitsSurrogatePair(text, raw.end) &&
    raw.lineStart === lineAtCharacter(lineStarts, raw.start) &&
    raw.lineEnd === lineAtCharacter(lineStarts, raw.end - 1) &&
    text.slice(raw.start, raw.end) === raw.excerpt;
}

function cloneOffsetMap(map: ByteUtf16OffsetMap): ByteUtf16OffsetMap {
  const checkpoints = Object.freeze(map.checkpoints.map(point => Object.freeze({
    byteOffset: point.byteOffset,
    utf16Offset: point.utf16Offset
  })));
  return Object.freeze({
    version: map.version,
    encoding: map.encoding,
    bomLength: map.bomLength,
    byteLength: map.byteLength,
    textLengthUtf16: map.textLengthUtf16,
    checkpointIntervalBytes: map.checkpointIntervalBytes,
    checkpoints
  });
}

function blockAttributes(block: StructuralBlock): CanonicalDocumentNodeAttributes | undefined {
  const attributes: {
    headingLevel?: number;
    headingStyle?: "atx" | "setext";
    listKind?: "ordered" | "unordered";
    listMarker?: string;
    fenceMarker?: string;
    fenceInfo?: string;
  } = {};
  if (block.headingLevel !== undefined) attributes.headingLevel = block.headingLevel;
  if (block.headingStyle !== undefined) attributes.headingStyle = block.headingStyle;
  if (block.listKind !== undefined) attributes.listKind = block.listKind;
  if (block.listMarker !== undefined) attributes.listMarker = block.listMarker;
  if (block.fenceMarker !== undefined) attributes.fenceMarker = block.fenceMarker;
  if (block.fenceInfo !== undefined) attributes.fenceInfo = block.fenceInfo;
  return Object.keys(attributes).length ? Object.freeze(attributes) : undefined;
}

function listItemAttributes(item: StructuralListItem): CanonicalDocumentNodeAttributes {
  return Object.freeze({
    itemKind: item.kind,
    itemMarker: item.marker,
    indent: item.indent
  });
}

function freezeIssue(issue: CanonicalDocumentIssue): CanonicalDocumentIssue {
  return Object.freeze({
    code: issue.code,
    severity: issue.severity,
    message: issue.message,
    line: issue.line,
    offset: issue.offset
  });
}

/**
 * Construye un manifiesto estructural por documento. No deduce capítulos, escenas,
 * páginas ni semántica narrativa: conserva únicamente estructuras respaldadas por el extractor.
 */
export function buildCanonicalTextDocumentModel(input: unknown): CanonicalDocumentBuildResult {
  if (!isRecord(input)) return reject("invalid-input", "La solicitud debe ser un objeto.");
  const { projectId, documentId, revision, document, segmentation } = input;
  if (!nonempty(projectId) || !nonempty(documentId) || !safeInteger(revision) || revision < 0) {
    return reject("invalid-document-identity", "Se requiere projectId, documentId y una revisión entera no negativa.");
  }
  if (!isRecord(document) || !nonempty(document.fileName) ||
      (document.sourceFormat !== "txt" && document.sourceFormat !== "md") ||
      typeof document.text !== "string" || document.text.length > 64 * 1024 * 1024 ||
      hasUnpairedSurrogate(document.text) || !isEncoding(document.encoding) || !isBom(document.bom) ||
      !safeInteger(document.byteLength) || document.byteLength < 0 || document.byteLength > 64 * 1024 * 1024 ||
      document.textLengthUtf16 !== document.text.length ||
      !validateOffsetMap(document.offsetMap, document as unknown as TextDocumentSnapshot)) {
    return reject("invalid-text-document-snapshot", "El snapshot TXT/Markdown, sus límites o su mapa byte↔UTF-16 no son válidos.");
  }
  if (!isRecord(segmentation) || segmentation.contractVersion !== "1.0.0" ||
      segmentation.operation !== "segment-structural-text" ||
      typeof segmentation.engineVersion !== "string" || !nonempty(segmentation.engineVersion, 64) ||
      (segmentation.status !== "complete" && segmentation.status !== "partial") ||
      !isRecord(segmentation.source) || !Array.isArray(segmentation.blocks) ||
      !Array.isArray(segmentation.separators) || !Array.isArray(segmentation.issues) ||
      !safeInteger(segmentation.omittedIssues) || segmentation.omittedIssues < 0 ||
      !isRecord(segmentation.reconstruction)) {
    return reject("invalid-structural-segmentation", "El resultado de segmentación no cumple el contrato estructural esperado.");
  }
  const source = segmentation.source;
  if (source.projectId !== projectId || source.documentId !== documentId || source.revision !== revision ||
      source.sourceFormat !== document.sourceFormat || source.textLengthUtf16 !== document.text.length ||
      !safeInteger(source.lineCount) || source.lineCount < 0 || source.lineCount > 1_000_000) {
    return reject("segmentation-source-mismatch", "La segmentación no corresponde al mismo documento, revisión, formato y texto.");
  }
  const reconstruction = segmentation.reconstruction;
  if (typeof reconstruction.exact !== "boolean" ||
      !safeInteger(reconstruction.coveredUnitsUtf16) || reconstruction.coveredUnitsUtf16 < 0 ||
      !safeInteger(reconstruction.uncoveredUnitsUtf16) || reconstruction.uncoveredUnitsUtf16 < 0 ||
      reconstruction.coveredUnitsUtf16 + reconstruction.uncoveredUnitsUtf16 !== document.text.length) {
    return reject("invalid-reconstruction-metrics", "Las métricas de reconstrucción no son coherentes con la longitud del texto.");
  }
  if (segmentation.blocks.length + segmentation.separators.length > MAX_CANONICAL_DOCUMENT_NODES) {
    return reject("canonical-node-budget-exceeded", "La cantidad de bloques y separadores supera el máximo del modelo canónico.");
  }
  if (segmentation.issues.length > MAX_CANONICAL_DOCUMENT_ISSUES || segmentation.omittedIssues > MAX_CANONICAL_DOCUMENT_ISSUES) {
    return reject("canonical-issue-budget-exceeded", "El catálogo de incidencias supera el máximo del modelo canónico.");
  }

  const text = document.text as string;
  const lineStarts = createLineStartOffsets(text);
  const topLevel: TopLevelSpan[] = [];
  const blockIds = new Set<string>();
  for (const raw of segmentation.blocks as unknown[]) {
    if (!isRecord(raw) || !isBlockKind(raw.kind) || !validateRange(text, lineStarts, raw, source.lineCount) ||
        typeof raw.id !== "string" || !raw.id || raw.id.length > 200) {
      return reject("invalid-structural-block", "Un bloque estructural tiene campos, rango u offsets inválidos.");
    }
    if (blockIds.has(raw.id)) return reject("duplicate-structural-block-id", "La segmentación contiene identificadores de bloque duplicados.");
    blockIds.add(raw.id);
    if ((raw.headingLevel !== undefined || raw.headingStyle !== undefined) && raw.kind !== "heading") {
      return reject("heading-attributes-on-non-heading", "Los atributos de encabezado solo pueden pertenecer a un bloque heading.");
    }
    if ((raw.listKind !== undefined || raw.listMarker !== undefined || raw.listItems !== undefined) && raw.kind !== "list") {
      return reject("list-attributes-on-non-list", "Los atributos e ítems de lista solo pueden pertenecer a un bloque list.");
    }
    if ((raw.fenceMarker !== undefined || raw.fenceInfo !== undefined) && raw.kind !== "code") {
      return reject("fence-attributes-on-non-code", "Los atributos de cerca solo pueden pertenecer a un bloque code.");
    }
    if (raw.kind === "heading" && raw.headingLevel === undefined) {
      return reject("missing-heading-level", "Un bloque heading debe conservar su nivel estructural.");
    }
    if (raw.headingLevel !== undefined && (!safeInteger(raw.headingLevel) || raw.headingLevel < 1 || raw.headingLevel > 6)) {
      return reject("invalid-heading-level", "Un nivel de encabezado queda fuera de 1–6.");
    }
    if (raw.headingStyle !== undefined && raw.headingStyle !== "atx" && raw.headingStyle !== "setext") {
      return reject("invalid-heading-style", "Un estilo de encabezado no está reconocido.");
    }
    if (raw.listKind !== undefined && raw.listKind !== "ordered" && raw.listKind !== "unordered") {
      return reject("invalid-list-kind", "El tipo de lista no está reconocido.");
    }
    if (raw.listMarker !== undefined && !nonempty(raw.listMarker, 16)) {
      return reject("invalid-list-marker", "El marcador de lista no es válido.");
    }
    if (raw.fenceMarker !== undefined &&
        (typeof raw.fenceMarker !== "string" || raw.fenceMarker.length > 32 || !/^(?:`{3,}|~{3,})$/u.test(raw.fenceMarker))) {
      return reject("invalid-code-fence-marker", "El marcador del bloque de código no es válido.");
    }
    if (raw.fenceInfo !== undefined && (typeof raw.fenceInfo !== "string" || raw.fenceInfo.length > 512)) {
      return reject("invalid-code-fence-info", "La información del bloque de código supera el límite.");
    }
    if (raw.listItems !== undefined && !Array.isArray(raw.listItems)) {
      return reject("invalid-list-items", "La lista de ítems estructurales debe ser un arreglo.");
    }
    topLevel.push({ type: "block", value: raw as unknown as StructuralBlock });
  }
  for (const raw of segmentation.separators as unknown[]) {
    if (!isRecord(raw) || !validateRange(text, lineStarts, raw, source.lineCount) ||
        typeof raw.id !== "string" || !raw.id || raw.id.length > 200) {
      return reject("invalid-structural-separator", "Un separador tiene campos, rango u offsets inválidos.");
    }
    topLevel.push({ type: "separator", value: raw as unknown as StructuralSeparator });
  }
  topLevel.sort((a, b) => a.value.start - b.value.start || a.value.end - b.value.end || (a.type === b.type ? 0 : a.type < b.type ? -1 : 1));
  let previousEnd = 0;
  let actualCoveredUnits = 0;
  let actualExact = true;
  for (const span of topLevel) {
    if (span.value.start < previousEnd) return reject("overlapping-canonical-source-ranges", "Los rangos top-level de la segmentación se solapan.");
    if (span.value.start !== previousEnd) actualExact = false;
    actualCoveredUnits += span.value.end - span.value.start;
    previousEnd = span.value.end;
  }
  if (previousEnd !== text.length) actualExact = false;
  const actualUncoveredUnits = text.length - actualCoveredUnits;
  if (reconstruction.exact !== actualExact || reconstruction.coveredUnitsUtf16 !== actualCoveredUnits ||
      reconstruction.uncoveredUnitsUtf16 !== actualUncoveredUnits) {
    return reject("inconsistent-reconstruction-metrics", "Las métricas declaradas no coinciden con la cobertura comprobada de bloques y separadores.");
  }

  // Length-prefix both opaque IDs so project/document separators cannot collide.
  const identityPath = `${projectId.length}:${projectId}/${documentId.length}:${documentId}/r${revision}`;
  const documentRootId = `document/${identityPath}`;
  const nodes: CanonicalDocumentNode[] = [];
  const rootChildren: string[] = [];
  const readingOrder: string[] = [];
  const usedNodeIds = new Set<string>([documentRootId]);
  let blockCount = 0;
  let separatorCount = 0;
  let listItemCount = 0;
  const pushNode = (node: CanonicalDocumentNode): boolean => {
    if (nodes.length >= MAX_CANONICAL_DOCUMENT_NODES) return false;
    if (usedNodeIds.has(node.id)) return false;
    usedNodeIds.add(node.id);
    nodes.push(Object.freeze(node));
    return true;
  };

  const root: CanonicalDocumentNode = Object.freeze({
    id: documentRootId,
    kind: "document",
    order: 0,
    childIds: [],
    sourceRange: Object.freeze({ startUtf16: 0, endUtf16: text.length }),
    ...(source.lineCount > 0 ? { lineRange: Object.freeze({ start: 1, end: source.lineCount }) } : {})
  });
  nodes.push(root);

  for (const span of topLevel) {
    const value = span.value;
    const isBlock = span.type === "block";
    const kind: CanonicalDocumentNodeKind = span.type === "block" ? (value as StructuralBlock).kind : "separator";
    const id = `${kind}/${identityPath}/${value.start}-${value.end}`;
    const childIds: string[] = [];
    const attrs = isBlock ? blockAttributes(value as StructuralBlock) : undefined;
    const node: CanonicalDocumentNode = {
      id,
      kind,
      order: nodes.length,
      parentId: documentRootId,
      childIds,
      sourceRange: Object.freeze({ startUtf16: value.start, endUtf16: value.end, excerpt: value.excerpt }),
      lineRange: Object.freeze({ start: value.lineStart, end: value.lineEnd }),
      ...(attrs ? { attributes: attrs } : {})
    };
    if (!pushNode(node)) return reject("duplicate-or-excessive-canonical-node", "Los identificadores de nodos canónicos colisionan o superan el límite.");
    rootChildren.push(id);
    if (!isBlock) {
      separatorCount++;
      readingOrder.push(id);
      continue;
    }
    blockCount++;
    const block = value as StructuralBlock;
    const items = block.listItems ?? [];
    if (items.length > 0 && block.kind !== "list") return reject("list-items-on-non-list-block", "Solo un bloque de lista puede contener ítems hijos.");
    let itemEnd = block.start;
    for (const rawItem of items as readonly StructuralListItem[]) {
      if (!validateRange(text, lineStarts, rawItem, source.lineCount) || rawItem.start !== itemEnd || rawItem.end > block.end ||
          rawItem.lineStart < block.lineStart || rawItem.lineEnd > block.lineEnd || !nonempty(rawItem.marker, 16) ||
          (rawItem.kind !== "ordered" && rawItem.kind !== "unordered") ||
          !safeInteger(rawItem.indent) || rawItem.indent < 0 || rawItem.indent > 256) {
        return reject("invalid-list-item-range", "Un ítem de lista está fuera de su contenedor o contiene offsets inválidos.");
      }
      const itemId = `list-item/${identityPath}/${rawItem.start}-${rawItem.end}`;
      const itemNode: CanonicalDocumentNode = {
        id: itemId,
        kind: "list-item",
        order: nodes.length,
        parentId: id,
        childIds: Object.freeze([]),
        sourceRange: Object.freeze({ startUtf16: rawItem.start, endUtf16: rawItem.end, excerpt: rawItem.excerpt }),
        lineRange: Object.freeze({ start: rawItem.lineStart, end: rawItem.lineEnd }),
        attributes: listItemAttributes(rawItem)
      };
      if (!pushNode(itemNode)) return reject("duplicate-or-excessive-canonical-node", "Los identificadores de ítems canónicos colisionan o superan el límite.");
      childIds.push(itemId);
      readingOrder.push(itemId);
      itemEnd = rawItem.end;
      listItemCount++;
    }
    if (items.length > 0 && itemEnd !== block.end) {
      return reject("incomplete-list-item-coverage", "Los ítems no cubren completamente el bloque de lista.");
    }
    if (items.length === 0) readingOrder.push(id);
  }

  const issues: CanonicalDocumentIssue[] = [];
  for (const raw of segmentation.issues as unknown[]) {
    if (!isRecord(raw) || !nonempty(raw.code, 128) ||
        (raw.severity !== "warning" && raw.severity !== "error") ||
        typeof raw.message !== "string" || raw.message.length > 2_000 ||
        !safeInteger(raw.line) || raw.line < 0 || raw.line > source.lineCount || !safeInteger(raw.offset) ||
        raw.offset < 0 || raw.offset > text.length || splitsSurrogatePair(text, raw.offset)) {
      return reject("invalid-structural-issue", "Una incidencia de segmentación contiene ubicación o datos inválidos.");
    }
    issues.push(freezeIssue(raw as unknown as CanonicalDocumentIssue));
  }
  const frozenRoot = Object.freeze({ ...root, childIds: Object.freeze([...rootChildren]) });
  nodes[0] = frozenRoot;
  for (let index = 0; index < nodes.length; index++) {
    const node = nodes[index]!;
    if (node.childIds.length && !Object.isFrozen(node.childIds)) {
      nodes[index] = Object.freeze({ ...node, childIds: Object.freeze([...node.childIds]) });
    }
  }

  const partial = segmentation.status === "partial" || !actualExact || issues.length > 0 ||
    segmentation.omittedIssues > 0 || issues.some(issue => issue.severity === "error");
  const frozenNodes = Object.freeze(nodes.slice());
  const model: CanonicalTextDocumentModel = Object.freeze({
    schemaVersion: CANONICAL_DOCUMENT_MODEL_VERSION,
    contractVersion: CANONICAL_DOCUMENT_CONTRACT_VERSION,
    engineVersion: "0.1.0",
    status: partial ? "partial" : "complete",
    identity: Object.freeze({ projectId, documentId, revision }),
    source: Object.freeze({
      fileName: document.fileName as string,
      sourceFormat: document.sourceFormat as "txt" | "md",
      encoding: document.encoding as TextDocumentSnapshot["encoding"],
      bom: document.bom as TextDocumentSnapshot["bom"],
      byteLength: document.byteLength as number,
      textLengthUtf16: text.length,
      lineCount: source.lineCount as number,
      offsetMap: cloneOffsetMap(document.offsetMap as ByteUtf16OffsetMap)
    }),
    text,
    structure: Object.freeze({
      rootId: documentRootId,
      nodes: frozenNodes,
      readingOrder: Object.freeze(readingOrder)
    }),
    integrity: Object.freeze({
      reconstructionExact: actualExact,
      coveredUnitsUtf16: actualCoveredUnits,
      uncoveredUnitsUtf16: actualUncoveredUnits,
      nodeCount: nodes.length,
      blockCount,
      separatorCount,
      listItemCount
    }),
    issues: Object.freeze(issues),
    omittedIssues: segmentation.omittedIssues as number,
    provenance: Object.freeze({
      reader: "readTextDocument",
      segmenter: "segmentTextDocument",
      segmenterVersion: String(segmentation.engineVersion ?? "unknown")
    })
  });
  return { status: model.status, model };
}
