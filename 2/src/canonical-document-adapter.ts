import { DOCUMENT_LANGUAGE_CODES } from "./contracts.js";
import type { DocumentLanguageCode, DocumentSnapshot, EngineLanguage, SourceDocumentSnapshot } from "./contracts.js";
import { MAX_DOCUMENT_TEXT_UNITS, validateDocumentSnapshot } from "./evidence.js";

export const CANONICAL_INPUT_SCHEMA_VERSION = "1.0.0" as const;
export const CANONICAL_INPUT_CONTRACT_VERSION = "1.0.0" as const;
export const CANONICAL_INPUT_ADAPTER_VERSION = "0.1.0";
export const DEFAULT_CANONICAL_NODE_BUDGET = 50_000;
export const MAX_CANONICAL_NODE_BUDGET = 100_000;
export const MAX_CANONICAL_ISSUES = 10_000;
export const MAX_CANONICAL_OFFSET_CHECKPOINTS = 262_146;

export type CanonicalInputNodeKind =
  | "document" | "paragraph" | "heading" | "list" | "list-item"
  | "blockquote" | "code" | "table" | "thematic-break" | "separator";

export interface CanonicalInputNodeAttributes {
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

export interface CanonicalInputNode {
  readonly id: string;
  readonly kind: CanonicalInputNodeKind;
  readonly order: number;
  readonly parentId?: string;
  readonly childIds: readonly string[];
  readonly sourceRange: {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly excerpt?: string;
  };
  readonly lineRange?: { readonly start: number; readonly end: number };
  readonly attributes?: CanonicalInputNodeAttributes;
}

export interface CanonicalInputIssue {
  readonly code: string;
  readonly severity: "warning" | "error";
  readonly message: string;
  readonly line: number;
  readonly offset: number;
}

export interface CanonicalInputOffsetMap {
  readonly version: 1;
  readonly encoding: "utf-8" | "utf-16le" | "utf-16be" | "windows-1252";
  readonly bomLength: number;
  readonly byteLength: number;
  readonly textLengthUtf16: number;
  readonly checkpointIntervalBytes: number;
  readonly checkpoints: readonly {
    readonly byteOffset: number;
    readonly utf16Offset: number;
  }[];
}

export interface CanonicalInputSource {
  readonly fileName: string;
  readonly sourceFormat: "txt" | "md";
  readonly encoding: CanonicalInputOffsetMap["encoding"];
  readonly bom: "none" | "utf-8" | "utf-16le" | "utf-16be";
  readonly byteLength: number;
  readonly textLengthUtf16: number;
  readonly lineCount: number;
  readonly offsetMap: CanonicalInputOffsetMap;
}

export interface CanonicalInputModel {
  readonly schemaVersion: typeof CANONICAL_INPUT_SCHEMA_VERSION;
  readonly contractVersion: typeof CANONICAL_INPUT_CONTRACT_VERSION;
  readonly engineVersion: string;
  readonly status: "complete" | "partial";
  readonly identity: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
  };
  readonly source: CanonicalInputSource;
  readonly text: string;
  readonly structure: {
    readonly rootId: string;
    readonly nodes: readonly CanonicalInputNode[];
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
  readonly issues: readonly CanonicalInputIssue[];
  readonly omittedIssues: number;
  readonly provenance: {
    readonly reader: "readTextDocument";
    readonly segmenter: "segmentTextDocument";
    readonly segmenterVersion: string;
  };
}

export interface CanonicalDocumentAdapterInput {
  readonly model: unknown;
  /** El modelo canónico 1.0.0 no declara idioma; no se infiere desde el nombre ni el texto. */
  readonly language?: EngineLanguage;
  /** Título semántico proporcionado por el consumidor; no se copia fileName como título. */
  readonly title?: string;
  readonly maxNodes?: number;
}

export interface CanonicalDocumentStructure {
  readonly rootId: string;
  readonly nodes: readonly CanonicalInputNode[];
  readonly readingOrder: readonly string[];
}

export interface CanonicalDocumentAdapterResult {
  readonly status: "complete" | "partial";
  readonly adapterVersion: string;
  readonly canonicalSchemaVersion: typeof CANONICAL_INPUT_SCHEMA_VERSION;
  readonly contractVersion: typeof CANONICAL_INPUT_CONTRACT_VERSION;
  readonly canonicalEngineVersion: string;
  readonly snapshot: DocumentSnapshot;
  readonly source: CanonicalInputSource;
  readonly structure: CanonicalDocumentStructure;
  readonly integrity: CanonicalInputModel["integrity"];
  readonly issues: readonly CanonicalInputIssue[];
  readonly omittedIssues: number;
  readonly provenance: CanonicalInputModel["provenance"];
  readonly languageSource: "caller" | "unavailable";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}


export interface CanonicalSourceDocumentAdapterInput {
  readonly model: unknown;
  /** Código de idioma de origen del catálogo de 30; no afirma soporte de interpretación. */
  readonly language: DocumentLanguageCode;
  readonly title?: string;
  readonly maxNodes?: number;
}

export interface CanonicalSourceDocumentAdapterResult extends Omit<CanonicalDocumentAdapterResult, "snapshot"> {
  readonly snapshot: SourceDocumentSnapshot;
  readonly languageSource: "caller";
}

export type CanonicalSourceDocumentAdapterOutcome =
  | CanonicalSourceDocumentAdapterResult
  | CanonicalDocumentAdapterRejection;

export interface CanonicalDocumentAdapterRejection {
  readonly status: "rejected";
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

export type CanonicalDocumentAdapterOutcome =
  | CanonicalDocumentAdapterResult
  | CanonicalDocumentAdapterRejection;

type RecordValue = Record<string, unknown>;

class AdapterValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "AdapterValidationError";
    this.code = code;
  }
}

function fail(code: string, message: string): never {
  throw new AdapterValidationError(code, message);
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

function noSplitSurrogate(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return true;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return !(before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff);
}

function lineAtCharacter(text: string, offset: number): number {
  let line = 1;
  let index = 0;
  while (index < offset) {
    const unit = text.charCodeAt(index);
    if (unit === 13) {
      if (text.charCodeAt(index + 1) === 10) {
        if (index + 1 >= offset) break;
        index += 2;
      } else {
        index++;
      }
      line++;
    } else if (unit === 10) {
      index++;
      line++;
    } else {
      index++;
    }
  }
  return line;
}

function isValidNodeKind(value: unknown): value is CanonicalInputNodeKind {
  return value === "document" || value === "paragraph" || value === "heading" ||
    value === "list" || value === "list-item" || value === "blockquote" ||
    value === "code" || value === "table" || value === "thematic-break" ||
    value === "separator";
}

function validateAttributes(value: unknown, kind: CanonicalInputNodeKind): CanonicalInputNodeAttributes | undefined {
  if (value === undefined) return undefined;
  const attributes = requireRecord(value, "invalid-node-attributes", "Los atributos de un nodo no son un objeto plano.");
  const result: {
    headingLevel?: number;
    headingStyle?: "atx" | "setext";
    listKind?: "ordered" | "unordered";
    listMarker?: string;
    itemKind?: "ordered" | "unordered";
    itemMarker?: string;
    indent?: number;
    fenceMarker?: string;
    fenceInfo?: string;
  } = {};

  for (const [key, raw] of Object.entries(attributes)) {
    switch (key) {
      case "headingLevel":
        if (kind !== "heading" || !isSafeInteger(raw) || raw < 1 || raw > 6) fail("invalid-heading-attributes", "Nivel de encabezado inválido o aplicado a otro nodo.");
        result.headingLevel = raw;
        break;
      case "headingStyle":
        if (kind !== "heading" || (raw !== "atx" && raw !== "setext")) fail("invalid-heading-attributes", "Estilo de encabezado inválido o aplicado a otro nodo.");
        result.headingStyle = raw;
        break;
      case "listKind":
        if (kind !== "list" || (raw !== "ordered" && raw !== "unordered")) fail("invalid-list-attributes", "Tipo de lista inválido o aplicado a otro nodo.");
        result.listKind = raw;
        break;
      case "listMarker":
        if (kind !== "list" || !isNonemptyString(raw, 16)) fail("invalid-list-attributes", "Marcador de lista inválido o aplicado a otro nodo.");
        result.listMarker = raw;
        break;
      case "itemKind":
        if (kind !== "list-item" || (raw !== "ordered" && raw !== "unordered")) fail("invalid-list-item-attributes", "Tipo de ítem inválido o aplicado a otro nodo.");
        result.itemKind = raw;
        break;
      case "itemMarker":
        if (kind !== "list-item" || !isNonemptyString(raw, 16)) fail("invalid-list-item-attributes", "Marcador de ítem inválido o aplicado a otro nodo.");
        result.itemMarker = raw;
        break;
      case "indent":
        if (kind !== "list-item" || !isSafeInteger(raw) || raw < 0 || raw > 256) fail("invalid-list-item-attributes", "Indentación de ítem inválida o aplicada a otro nodo.");
        result.indent = raw;
        break;
      case "fenceMarker":
        if (kind !== "code" || typeof raw !== "string" || raw.length > 32 || !/^(?:\x60{3,}|~{3,})$/u.test(raw)) fail("invalid-code-attributes", "Marcador de bloque de código inválido o aplicado a otro nodo.");
        result.fenceMarker = raw;
        break;
      case "fenceInfo":
        if (kind !== "code" || typeof raw !== "string" || raw.length > 512) fail("invalid-code-attributes", "Información del bloque de código inválida o aplicada a otro nodo.");
        result.fenceInfo = raw;
        break;
      default:
        fail("unknown-node-attribute", "El modelo contiene un atributo estructural desconocido: " + key + ".");
    }
  }
  return Object.freeze(result);
}

function validateOffsetMap(source: RecordValue, text: string): CanonicalInputOffsetMap {
  const map = requireRecord(source.offsetMap, "invalid-offset-map", "El mapa byte↔UTF-16 no es válido.");
  const encoding = source.encoding;
  const bom = source.bom;
  const byteLength = source.byteLength;
  const bomLength = bom === "none" ? 0 : bom === "utf-8" ? 3 : 2;
  if (!(encoding === "utf-8" || encoding === "utf-16le" || encoding === "utf-16be" || encoding === "windows-1252") ||
      !(bom === "none" || bom === "utf-8" || bom === "utf-16le" || bom === "utf-16be") ||
      (bom !== "none" && bom !== encoding) ||
      !isSafeInteger(byteLength) || byteLength < 0 || byteLength > 64 * 1024 * 1024 ||
      source.textLengthUtf16 !== text.length ||
      map.version !== 1 || map.encoding !== encoding || map.bomLength !== bomLength ||
      map.byteLength !== byteLength || map.textLengthUtf16 !== text.length ||
      !isSafeInteger(map.checkpointIntervalBytes) || map.checkpointIntervalBytes < 256 ||
      map.checkpointIntervalBytes > 1024 * 1024) {
    fail("invalid-offset-map", "El mapa byte↔UTF-16 no coincide con la codificación, BOM o longitudes de la fuente.");
  }
  const rawCheckpoints = requireArray(map.checkpoints, "invalid-offset-map", "Faltan puntos de control byte↔UTF-16.");
  if (rawCheckpoints.length < 1 || rawCheckpoints.length > MAX_CANONICAL_OFFSET_CHECKPOINTS) {
    fail("invalid-offset-map", "La cantidad de puntos de control byte↔UTF-16 supera los límites.");
  }
  const checkpoints: { byteOffset: number; utf16Offset: number }[] = [];
  let previousByte = -1;
  let previousUtf16 = -1;
  for (const raw of rawCheckpoints) {
    const point = requireRecord(raw, "invalid-offset-map", "Un punto de control byte↔UTF-16 está mal formado.");
    if (!isSafeInteger(point.byteOffset) || !isSafeInteger(point.utf16Offset) ||
        point.byteOffset < bomLength || point.byteOffset > byteLength ||
        point.utf16Offset < 0 || point.utf16Offset > text.length ||
        (previousByte >= 0 && (point.byteOffset <= previousByte || point.utf16Offset <= previousUtf16 ||
          point.byteOffset - previousByte > (map.checkpointIntervalBytes as number) + 4)) ||
        !noSplitSurrogate(text, point.utf16Offset)) {
      fail("invalid-offset-map", "Los puntos de control no son monótonos o parten un par sustituto.");
    }
    checkpoints.push(Object.freeze({ byteOffset: point.byteOffset, utf16Offset: point.utf16Offset }));
    previousByte = point.byteOffset;
    previousUtf16 = point.utf16Offset;
  }
  const first = checkpoints[0]!;
  const last = checkpoints[checkpoints.length - 1]!;
  if (first.byteOffset !== bomLength || first.utf16Offset !== 0 ||
      last.byteOffset !== byteLength || last.utf16Offset !== text.length) {
    fail("invalid-offset-map", "El mapa debe cubrir desde el primer byte de texto hasta el final del documento.");
  }
  return Object.freeze({
    version: 1,
    encoding,
    bomLength,
    byteLength,
    textLengthUtf16: text.length,
    checkpointIntervalBytes: map.checkpointIntervalBytes as number,
    checkpoints: Object.freeze(checkpoints)
  });
}

function validateSourceRange(value: unknown, text: string): CanonicalInputNode["sourceRange"] {
  const range = requireRecord(value, "invalid-node-range", "Un nodo contiene un rango de fuente inválido.");
  if (!isSafeInteger(range.startUtf16) || !isSafeInteger(range.endUtf16) ||
      range.startUtf16 < 0 || range.endUtf16 < range.startUtf16 ||
      range.endUtf16 > text.length || !noSplitSurrogate(text, range.startUtf16) ||
      !noSplitSurrogate(text, range.endUtf16)) {
    fail("invalid-node-range", "Un rango de nodo está fuera del texto o divide un par sustituto UTF-16.");
  }
  if (range.excerpt !== undefined &&
      (typeof range.excerpt !== "string" || range.excerpt !== text.slice(range.startUtf16, range.endUtf16))) {
    fail("invalid-node-excerpt", "El extracto de un nodo no coincide exactamente con el texto fuente.");
  }
  return Object.freeze({
    startUtf16: range.startUtf16,
    endUtf16: range.endUtf16,
    ...(range.excerpt !== undefined ? { excerpt: range.excerpt as string } : {})
  });
}

function adaptModel(modelValue: unknown, input: CanonicalDocumentAdapterInput): CanonicalDocumentAdapterResult {
  const model = requireRecord(modelValue, "invalid-canonical-model", "El modelo canónico debe ser un objeto plano.");
  if (model.schemaVersion !== CANONICAL_INPUT_SCHEMA_VERSION) {
    fail("unsupported-canonical-schema", "La versión del esquema canónico no es compatible.");
  }
  if (model.contractVersion !== CANONICAL_INPUT_CONTRACT_VERSION) {
    fail("unsupported-contract-version", "La versión de contrato del modelo canónico no es compatible.");
  }
  if (!isNonemptyString(model.engineVersion, 64) || (model.status !== "complete" && model.status !== "partial")) {
    fail("invalid-canonical-model", "La versión del motor o estado del modelo canónico no es válido.");
  }

  const identity = requireRecord(model.identity, "invalid-canonical-identity", "La identidad del modelo canónico no es válida.");
  if (!isNonemptyString(identity.projectId, 256) || !isNonemptyString(identity.documentId, 256) ||
      !isSafeInteger(identity.revision) || identity.revision < 0) {
    fail("invalid-canonical-identity", "projectId/documentId/revision no son compatibles con la instantánea narrativa.");
  }
  if (typeof model.text !== "string" || model.text.length > MAX_DOCUMENT_TEXT_UNITS) {
    fail("canonical-text-budget-exceeded", "El texto supera el límite de 2.000.000 unidades UTF-16 de Inteligencia Narrativa; no se truncó.");
  }
  const text = model.text;
  for (let offset = 0; offset < text.length; offset++) {
    const unit = text.charCodeAt(offset);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(offset + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) fail("invalid-unicode", "El texto contiene un sustituto UTF-16 aislado.");
      offset++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      fail("invalid-unicode", "El texto contiene un sustituto UTF-16 aislado.");
    }
  }

  const sourceValue = requireRecord(model.source, "invalid-canonical-source", "Los metadatos de origen no son válidos.");
  if (!isNonemptyString(sourceValue.fileName, 512) ||
      (sourceValue.sourceFormat !== "txt" && sourceValue.sourceFormat !== "md") ||
      !isSafeInteger(sourceValue.lineCount) || sourceValue.lineCount < 0 || sourceValue.lineCount > 1_000_000) {
    fail("invalid-canonical-source", "El nombre, formato o número de líneas de la fuente no es válido.");
  }
  const offsetMap = validateOffsetMap(sourceValue, text);
  if (sourceValue.textLengthUtf16 !== text.length) {
    fail("canonical-length-mismatch", "La longitud UTF-16 declarada no coincide con el texto fuente.");
  }

  const structureValue = requireRecord(model.structure, "invalid-canonical-structure", "La estructura canónica no es válida.");
  if (!isNonemptyString(structureValue.rootId, 2_048)) {
    fail("invalid-canonical-structure", "El identificador de la raíz no es válido.");
  }
  const rawNodes = requireArray(structureValue.nodes, "invalid-canonical-nodes", "La lista de nodos no es válida.");
  const maxNodes = input.maxNodes ?? DEFAULT_CANONICAL_NODE_BUDGET;
  if (!isSafeInteger(maxNodes) || maxNodes < 1 || maxNodes > MAX_CANONICAL_NODE_BUDGET) {
    fail("invalid-node-budget", "maxNodes queda fuera del presupuesto permitido.");
  }
  if (rawNodes.length < 1 || rawNodes.length > maxNodes) {
    fail("canonical-node-budget-exceeded", "La cantidad de nodos canónicos está vacía o supera el presupuesto; no se omitieron nodos silenciosamente.");
  }

  const nodes: CanonicalInputNode[] = [];
  const ids = new Set<string>();
  for (let index = 0; index < rawNodes.length; index++) {
    const raw = requireRecord(rawNodes[index], "invalid-canonical-node", "Un nodo canónico no es un objeto plano.");
    if (!isNonemptyString(raw.id, 2_048) || !isValidNodeKind(raw.kind) ||
        raw.order !== index || !Array.isArray(raw.childIds)) {
      fail("invalid-canonical-node", "Un nodo carece de ID/tipo válido, orden estable o lista de hijos.");
    }
    if (ids.has(raw.id)) fail("duplicate-canonical-node-id", "El modelo contiene IDs de nodo duplicados.");
    ids.add(raw.id);
    if (raw.childIds.length > maxNodes || raw.childIds.some(id => !isNonemptyString(id, 2_048)) ||
        new Set(raw.childIds).size !== raw.childIds.length) {
      fail("invalid-canonical-children", "Un nodo contiene IDs hijos inválidos o duplicados.");
    }
    const sourceRange = validateSourceRange(raw.sourceRange, text);
    let lineRange: { readonly start: number; readonly end: number } | undefined;
    if (raw.lineRange !== undefined) {
      const lines = requireRecord(raw.lineRange, "invalid-node-lines", "El rango de líneas no es válido.");
      if (!isSafeInteger(lines.start) || !isSafeInteger(lines.end) ||
          lines.start < 1 || lines.end < lines.start || lines.end > Math.max(1, sourceValue.lineCount as number) ||
          (sourceRange.endUtf16 > sourceRange.startUtf16 &&
            (lines.start !== lineAtCharacter(text, sourceRange.startUtf16) ||
             lines.end !== lineAtCharacter(text, sourceRange.endUtf16 - 1)))) {
        fail("invalid-node-lines", "El rango de líneas queda fuera de la fuente.");
      }
      lineRange = Object.freeze({ start: lines.start, end: lines.end });
    }
    if (raw.parentId !== undefined && !isNonemptyString(raw.parentId, 2_048)) {
      fail("invalid-node-parent", "El identificador del padre no es válido.");
    }
    const attributes = validateAttributes(raw.attributes, raw.kind);
    if ((raw.kind === "heading" && attributes?.headingLevel === undefined) ||
        (raw.kind === "list-item" &&
          (attributes?.itemKind === undefined || attributes.itemMarker === undefined || attributes.indent === undefined)) ||
        (raw.kind !== "document" && raw.kind !== "list" && raw.childIds.length > 0)) {
      fail("invalid-canonical-node-shape", "Un tipo de nodo carece de sus atributos obligatorios o contiene hijos incompatibles.");
    }
    nodes.push(Object.freeze({
      id: raw.id,
      kind: raw.kind,
      order: index,
      ...(raw.parentId !== undefined ? { parentId: raw.parentId as string } : {}),
      childIds: Object.freeze([...(raw.childIds as string[])]),
      sourceRange,
      ...(lineRange ? { lineRange } : {}),
      ...(attributes ? { attributes } : {})
    }));
  }

  if (nodes[0]!.id !== structureValue.rootId || nodes[0]!.kind !== "document" ||
      nodes[0]!.parentId !== undefined ||
      nodes[0]!.sourceRange.startUtf16 !== 0 || nodes[0]!.sourceRange.endUtf16 !== text.length) {
    fail("invalid-canonical-root", "La primera unidad debe ser la raíz documental que cubre todo el texto.");
  }
  if (nodes.filter(node => node.kind === "document").length !== 1) {
    fail("invalid-canonical-root", "El modelo debe contener exactamente una raíz documental.");
  }

  const nodeById = new Map(nodes.map(node => [node.id, node]));
  const listedAsChild = new Set<string>();
  for (const parent of nodes) {
    let previousChildEnd = -1;
    let previousChildOrder = -1;
    for (const childId of parent.childIds) {
      const child = nodeById.get(childId);
      if (!child || child.parentId !== parent.id || child.order <= parent.order ||
          child.order <= previousChildOrder ||
          (parent.kind === "list" && child.kind !== "list-item") ||
          (parent.kind === "document" && child.kind === "list-item") ||
          (parent.kind !== "document" && parent.kind !== "list") ||
          child.sourceRange.startUtf16 < parent.sourceRange.startUtf16 ||
          child.sourceRange.endUtf16 > parent.sourceRange.endUtf16 ||
          child.sourceRange.startUtf16 < previousChildEnd || listedAsChild.has(childId)) {
        fail("invalid-canonical-tree", "La relación padre/hijo o el orden de rangos estructurales es incoherente.");
      }
      previousChildEnd = child.sourceRange.endUtf16;
      previousChildOrder = child.order;
      listedAsChild.add(childId);
    }
  }
  for (const node of nodes.slice(1)) {
    if (!node.parentId || !nodeById.has(node.parentId) || !listedAsChild.has(node.id)) {
      fail("invalid-canonical-tree", "Un nodo no raíz carece de un padre válido o no está enlazado por su padre.");
    }
  }
  if (nodes[0]!.childIds.length !== nodes.filter(node => node.parentId === nodes[0]!.id).length) {
    fail("invalid-canonical-tree", "La raíz no referencia todas las unidades superiores.");
  }
  const traversal: string[] = [nodes[0]!.id];
  let preorderIndex = 0;
  while (traversal.length > 0) {
    const currentId = traversal.pop()!;
    if (nodes[preorderIndex]?.id !== currentId) {
      fail("invalid-canonical-preorder", "El array de nodos no coincide con el recorrido preorden padre-antes-de-hijos.");
    }
    preorderIndex++;
    const current = nodeById.get(currentId)!;
    for (let index = current.childIds.length - 1; index >= 0; index--) {
      traversal.push(current.childIds[index]!);
    }
  }
  if (preorderIndex !== nodes.length) {
    fail("invalid-canonical-preorder", "El recorrido preorden no alcanza todos los nodos del modelo.");
  }

  const expectedReadingOrder = nodes.filter(node => node.id !== structureValue.rootId && node.childIds.length === 0).map(node => node.id);
  const rawReadingOrder = requireArray(structureValue.readingOrder, "invalid-reading-order", "El orden de lectura no es válido.");
  if (rawReadingOrder.length !== expectedReadingOrder.length ||
      expectedReadingOrder.some((id, index) => rawReadingOrder[index] !== id)) {
    fail("invalid-reading-order", "readingOrder debe enumerar exactamente las unidades terminales en su orden estructural.");
  }

  const integrity = requireRecord(model.integrity, "invalid-canonical-integrity", "Las métricas de integridad no son válidas.");
  const countKinds = (kind: CanonicalInputNodeKind): number => nodes.filter(node => node.kind === kind).length;
  const blockCount = nodes.filter(node =>
    node.kind === "paragraph" || node.kind === "heading" || node.kind === "list" ||
    node.kind === "blockquote" || node.kind === "code" || node.kind === "table" ||
    node.kind === "thematic-break"
  ).length;
  const separatorCount = countKinds("separator");
  const listItemCount = countKinds("list-item");
  const coveredUnitsUtf16 = nodes[0]!.childIds.reduce((sum, id) => {
    const node = nodeById.get(id)!;
    return sum + node.sourceRange.endUtf16 - node.sourceRange.startUtf16;
  }, 0);
  const uncoveredUnitsUtf16 = text.length - coveredUnitsUtf16;
  if (typeof integrity.reconstructionExact !== "boolean" ||
      !isSafeInteger(integrity.coveredUnitsUtf16) || !isSafeInteger(integrity.uncoveredUnitsUtf16) ||
      !isSafeInteger(integrity.nodeCount) || !isSafeInteger(integrity.blockCount) ||
      !isSafeInteger(integrity.separatorCount) || !isSafeInteger(integrity.listItemCount) ||
      integrity.coveredUnitsUtf16 !== coveredUnitsUtf16 ||
      integrity.uncoveredUnitsUtf16 !== uncoveredUnitsUtf16 ||
      integrity.nodeCount !== nodes.length || integrity.blockCount !== blockCount ||
      integrity.separatorCount !== separatorCount || integrity.listItemCount !== listItemCount ||
      integrity.reconstructionExact !== (uncoveredUnitsUtf16 === 0)) {
    fail("inconsistent-canonical-integrity", "Las métricas declaradas no coinciden con la estructura y sus rangos reales.");
  }

  const rawIssues = requireArray(model.issues, "invalid-canonical-issues", "El registro de incidencias no es válido.");
  if (rawIssues.length > MAX_CANONICAL_ISSUES ||
      !isSafeInteger(model.omittedIssues) || (model.omittedIssues as number) < 0 ||
      (model.omittedIssues as number) > MAX_CANONICAL_ISSUES) {
    fail("canonical-issue-budget-exceeded", "El número de incidencias supera el presupuesto admitido.");
  }
  const issues: CanonicalInputIssue[] = [];
  for (const raw of rawIssues) {
    const issue = requireRecord(raw, "invalid-canonical-issue", "Una incidencia canónica está mal formada.");
    if (!isNonemptyString(issue.code, 128) ||
        (issue.severity !== "warning" && issue.severity !== "error") ||
        typeof issue.message !== "string" || issue.message.length > 2_000 ||
        !isSafeInteger(issue.line) || issue.line < 0 || issue.line > (sourceValue.lineCount as number) ||
        !isSafeInteger(issue.offset) || issue.offset < 0 || issue.offset > text.length ||
        !noSplitSurrogate(text, issue.offset)) {
      fail("invalid-canonical-issue", "Una incidencia contiene severidad, mensaje o ubicación fuera del documento.");
    }
    issues.push(Object.freeze({
      code: issue.code,
      severity: issue.severity,
      message: issue.message,
      line: issue.line,
      offset: issue.offset
    }));
  }

  const provenance = requireRecord(model.provenance, "invalid-canonical-provenance", "La procedencia del modelo no es válida.");
  if (provenance.reader !== "readTextDocument" ||
      provenance.segmenter !== "segmentTextDocument" ||
      !isNonemptyString(provenance.segmenterVersion, 64)) {
    fail("invalid-canonical-provenance", "La procedencia no identifica el lector y segmentador declarados.");
  }
  const mustBePartial = uncoveredUnitsUtf16 > 0 || issues.length > 0 ||
    model.omittedIssues > 0 || issues.some(issue => issue.severity === "error");
  if (model.status === "complete" && mustBePartial) {
    fail("invalid-canonical-status", "El modelo declara complete pese a brechas o incidencias que exigen partial.");
  }

  const language = input.language ?? "und";
  if (language !== "es" && language !== "pt" && language !== "en" && language !== "und") {
    fail("invalid-language", "El idioma debe ser es, pt, en o und; no se infiere ni se convierte automáticamente.");
  }
  const snapshotValue: DocumentSnapshot = {
    projectId: identity.projectId as string,
    documentId: identity.documentId as string,
    revision: identity.revision as number,
    language,
    ...(input.title !== undefined ? { title: input.title } : {}),
    text,
    sourceFormat: sourceValue.sourceFormat as "txt" | "md"
  };
  validateDocumentSnapshot(snapshotValue);

  const source: CanonicalInputSource = Object.freeze({
    fileName: sourceValue.fileName as string,
    sourceFormat: sourceValue.sourceFormat as "txt" | "md",
    encoding: sourceValue.encoding as CanonicalInputOffsetMap["encoding"],
    bom: sourceValue.bom as CanonicalInputSource["bom"],
    byteLength: sourceValue.byteLength as number,
    textLengthUtf16: text.length,
    lineCount: sourceValue.lineCount as number,
    offsetMap
  });
  const structure: CanonicalDocumentStructure = Object.freeze({
    rootId: structureValue.rootId as string,
    nodes: Object.freeze(nodes),
    readingOrder: Object.freeze([...(rawReadingOrder as string[])])
  });
  const safeIntegrity = Object.freeze({
    reconstructionExact: integrity.reconstructionExact as boolean,
    coveredUnitsUtf16,
    uncoveredUnitsUtf16,
    nodeCount: nodes.length,
    blockCount,
    separatorCount,
    listItemCount
  });
  const safeProvenance = Object.freeze({
    reader: "readTextDocument" as const,
    segmenter: "segmentTextDocument" as const,
    segmenterVersion: provenance.segmenterVersion as string
  });
  const warnings: string[] = [];
  const omissions: string[] = [];
  if (model.status === "partial") warnings.push("La segmentación canónica de origen declara estado partial.");
  if (uncoveredUnitsUtf16 > 0) {
    warnings.push("El modelo canónico conserva " + uncoveredUnitsUtf16 + " unidades UTF-16 sin cobertura estructural.");
    omissions.push("Las unidades sin cobertura estructural no tienen nodo de bloque/separador.");
  }
  if (issues.length > 0) warnings.push("La fuente canónica conserva " + issues.length + " incidencias.");
  if (model.omittedIssues > 0) {
    warnings.push("El segmentador omitió " + model.omittedIssues + " incidencias adicionales.");
    omissions.push("No se dispone del detalle de " + model.omittedIssues + " incidencias omitidas por el segmentador.");
  }
  if (language === "und") {
    warnings.push(input.language === undefined
      ? "El modelo canónico no declara idioma; no se infirió y se asignó und."
      : "El idioma recibido es und; las operaciones lingüísticas pueden abstenerse.");
  }
  return Object.freeze({
    status: model.status as "complete" | "partial",
    adapterVersion: CANONICAL_INPUT_ADAPTER_VERSION,
    canonicalSchemaVersion: CANONICAL_INPUT_SCHEMA_VERSION,
    contractVersion: CANONICAL_INPUT_CONTRACT_VERSION,
    canonicalEngineVersion: model.engineVersion as string,
    snapshot: Object.freeze(snapshotValue),
    source,
    structure,
    integrity: safeIntegrity,
    issues: Object.freeze(issues),
    omittedIssues: model.omittedIssues as number,
    provenance: safeProvenance,
    languageSource: input.language === undefined ? "unavailable" : "caller",
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions)
  });
}

/**
 * Adapts the versioned TXT/Markdown canonical model into the local narrative
 * snapshot contract. No code from another package is imported. Language is
 * always supplied by the caller or left as und; it is never guessed.
 */
export function adaptCanonicalTextDocument(
  input: CanonicalDocumentAdapterInput
): CanonicalDocumentAdapterOutcome {
  if (!isRecord(input)) {
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({ code: "invalid-adapter-input", message: "La entrada del adaptador debe ser un objeto plano." })
    });
  }
  try {
    if (input.title !== undefined &&
        (typeof input.title !== "string" || !input.title.trim() || input.title.length > 500)) {
      fail("invalid-title", "El título proporcionado supera el límite o no es una cadena.");
    }
    return adaptModel(input.model, input as unknown as CanonicalDocumentAdapterInput);
  } catch (error) {
    if (error instanceof AdapterValidationError) {
      return Object.freeze({
        status: "rejected",
        error: Object.freeze({ code: error.code, message: error.message })
      });
    }
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({ code: "invalid-canonical-model", message: "No se pudo validar el modelo canónico recibido." })
    });
  }
}

/**
 * Adapts a canonical source document while preserving any of the 30 catalogued
 * language codes. This is a source snapshot adapter, not a claim that legacy
 * semantic extractors support or interpret every language.
 */
export function adaptCanonicalSourceDocument(
  input: CanonicalSourceDocumentAdapterInput
): CanonicalSourceDocumentAdapterOutcome {
  if (!isRecord(input)) {
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({ code: "invalid-adapter-input", message: "La entrada del adaptador de fuente debe ser un objeto plano." })
    });
  }
  const sourceInput = input as unknown as CanonicalSourceDocumentAdapterInput;
  if (typeof sourceInput.language !== "string" ||
      !DOCUMENT_LANGUAGE_CODES.includes(sourceInput.language as DocumentLanguageCode)) {
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({ code: "invalid-source-language", message: "El idioma de origen debe pertenecer al catálogo de 30 códigos base." })
    });
  }
  const engineInput: CanonicalDocumentAdapterInput = {
    model: sourceInput.model,
    language: "und",
    ...(sourceInput.title === undefined ? {} : { title: sourceInput.title }),
    ...(sourceInput.maxNodes === undefined ? {} : { maxNodes: sourceInput.maxNodes })
  };
  const adapted = adaptCanonicalTextDocument(engineInput);
  if (adapted.status === "rejected") return adapted;
  const warnings = adapted.warnings.filter(warning =>
    warning !== "El idioma recibido es und; las operaciones lingüísticas pueden abstenerse.");
  warnings.push("El idioma de origen se conserva como metadato; no implica soporte de interpretación lingüística.");
  return Object.freeze({
    ...adapted,
    snapshot: Object.freeze({ ...adapted.snapshot, language: sourceInput.language }),
    languageSource: "caller",
    warnings: Object.freeze(warnings)
  });
}
