/**
 * Adapta el segmentador por bloque a un CanonicalTextDocumentModel completo.
 * No detecta idiomas, no modifica la fuente y mantiene offsets UTF-16 absolutos.
 */
import {
  MAX_CANONICAL_DOCUMENT_NODES,
  type CanonicalDocumentNode,
  type CanonicalDocumentNodeKind,
  type CanonicalTextDocumentModel
} from "./canonical-document-model.js";
import {
  MAX_LANGUAGE_SEGMENTATION_SEGMENTS,
  MAX_LANGUAGE_SEGMENTATION_SCOPES,
  MAX_LANGUAGE_SEGMENTATION_TEXT_UNITS,
  segmentLanguageText,
  type LanguageSegmentationGranularity,
  type LanguageSegmentationLocale,
  type LanguageSegmentKind,
  type LanguageSegmentationSpan
} from "./language-segmenter.js";
import { resolveLanguageTag } from "./language-catalog.js";
import type { LanguageLexiconJsonlEntry } from "./language-lexicon-jsonl.js";

export const CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION = "1.0.0" as const;
export const CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_ENGINE_VERSION = "0.2.4" as const;
export const MAX_CANONICAL_APPROVED_LEXICON_ENTRIES = 50_000;
export const DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_BLOCKS = 25_000;
export const MAX_CANONICAL_LANGUAGE_SEGMENTATION_BLOCKS = 100_000;
export const DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_TEXT_UNITS = 16 * 1024 * 1024;
export const MAX_CANONICAL_LANGUAGE_SEGMENTATION_TEXT_UNITS = 64 * 1024 * 1024;
export const DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_SEGMENTS = 100_000;
export const MAX_CANONICAL_LANGUAGE_SEGMENTATION_SEGMENTS = 500_000;
export const DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_BLOCK_TEXT_UNITS = 256 * 1024;
export const MAX_CANONICAL_LANGUAGE_SEGMENTATION_BLOCK_TEXT_UNITS = MAX_LANGUAGE_SEGMENTATION_TEXT_UNITS;
export const MAX_CANONICAL_LANGUAGE_SEGMENTATION_SPANS = 250_000;
export const MAX_CANONICAL_LANGUAGE_SEGMENTATION_OMISSION_DETAILS = 1_000;

export interface CanonicalDocumentLanguageSegmentationLimits {
  readonly maxBlocks?: number;
  readonly maxTotalTextUnits?: number;
  readonly maxSegments?: number;
  readonly maxTextUnitsPerBlock?: number;
}

export type CanonicalDocumentLanguageBlockStatus = "complete" | "partial" | "omitted";
export type CanonicalDocumentLanguageOmissionReason =
  | "block-budget-exceeded"
  | "document-text-budget-exceeded"
  | "block-text-budget-exceeded"
  | "segment-budget-exceeded"
  | "segmenter-unavailable";

export interface CanonicalDocumentLanguageSegment {
  readonly index: number;
  readonly blockIndex: number;
  readonly blockId: string;
  readonly blockKind: Exclude<CanonicalDocumentNodeKind, "document" | "separator">;
  readonly blockSegmentIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
  readonly kind: LanguageSegmentKind;
  readonly languageTag: string;
  readonly isWordLike?: boolean;
}

export interface CanonicalDocumentLanguageBlock {
  readonly readingOrderIndex: number;
  readonly nodeId: string;
  readonly kind: Exclude<CanonicalDocumentNodeKind, "document" | "separator">;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly textLengthUtf16: number;
  readonly status: CanonicalDocumentLanguageBlockStatus;
  readonly languageTag: string;
  readonly segmentStartIndex: number;
  readonly segmentCount: number;
  readonly locales: readonly LanguageSegmentationLocale[];
  readonly nextStartUtf16: number | null;
  readonly warnings: readonly string[];
  readonly omissionReason?: CanonicalDocumentLanguageOmissionReason;
  readonly errorCode?: string;
}

export interface CanonicalDocumentLanguageOmission {
  readonly nodeId: string;
  readonly readingOrderIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly reason: CanonicalDocumentLanguageOmissionReason;
  readonly errorCode?: string;
}

export interface CanonicalDocumentLanguageSeparator {
  readonly nodeId: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly text: string;
}

export interface CanonicalDocumentLanguageSegmentationResult {
  readonly schemaVersion: typeof CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION;
  readonly engineVersion: typeof CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_ENGINE_VERSION;
  readonly operation: "segment-canonical-document-language";
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly sourceFormat: "txt" | "md";
    readonly documentTextLengthUtf16: number;
    readonly canonicalModelStatus: "complete" | "partial";
    readonly reconstructionExact: boolean;
    readonly uncoveredTextUnitsUtf16: number;
    readonly canonicalSegmenterVersion: string;
  };
  readonly granularity: LanguageSegmentationGranularity;
  readonly language: {
    readonly tag: string;
    readonly scope: "language-neutral" | "single-locale" | "multiple-locales";
    readonly declaredByCaller: true | false;
  };
  readonly segmenter: "project-owned" | "ECMAScript Intl.Segmenter" | "project-owned+ECMAScript Intl.Segmenter";
  readonly coverage: {
    readonly readingOrderEntries: number;
    readonly terminalTextBlocks: number;
    readonly processedBlocks: number;
    readonly partialBlocks: number;
    readonly omittedBlocks: number;
    readonly segmentedTextUnitsUtf16: number;
    readonly omittedTextUnitsUtf16: number;
    readonly excludedSeparators: number;
    readonly excludedSeparatorTextUnitsUtf16: number;
    readonly uncoveredTextUnitsUtf16: number;
    readonly segmentCount: number;
    readonly structuralCoverageComplete: boolean;
  };
  readonly blocks: readonly CanonicalDocumentLanguageBlock[];
  readonly segments: readonly CanonicalDocumentLanguageSegment[];
  readonly omissions: readonly CanonicalDocumentLanguageOmission[];
  readonly omittedOmissionDetails: number;
  readonly separators: readonly CanonicalDocumentLanguageSeparator[];
  readonly warnings: readonly string[];
  readonly limitations: readonly string[];
}

export interface CanonicalDocumentLanguageSegmentationFailure {
  readonly schemaVersion: typeof CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION;
  readonly engineVersion: typeof CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_ENGINE_VERSION;
  readonly operation: "segment-canonical-document-language";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly granularity: LanguageSegmentationGranularity | null;
  readonly blocks: readonly [];
  readonly segments: readonly [];
  readonly error: { readonly code: string; readonly message: string; readonly offsetUtf16?: number };
}

export type CanonicalDocumentLanguageSegmentationOutcome =
  | CanonicalDocumentLanguageSegmentationResult
  | CanonicalDocumentLanguageSegmentationFailure;

type RecordValue = Record<string, unknown>;
interface ValidatedDocument {
  readonly model: CanonicalTextDocumentModel;
  readonly nodesById: ReadonlyMap<string, CanonicalDocumentNode>;
  readonly readingNodes: readonly CanonicalDocumentNode[];
  readonly separators: readonly CanonicalDocumentNode[];
  readonly terminalTextNodes: readonly CanonicalDocumentNode[];
  readonly reconstructionExact: boolean;
  readonly uncoveredTextUnitsUtf16: number;
}
interface ParsedInput {
  readonly document: ValidatedDocument;
  readonly granularity: LanguageSegmentationGranularity;
  readonly languageTag?: string;
  readonly languageSpans?: readonly LanguageSegmentationSpan[];
  readonly languageSpansByBlock?: ReadonlyMap<string, readonly LanguageSegmentationSpan[]>;
  readonly approvedLexiconEntriesByVariant?: ReadonlyMap<string, readonly LanguageLexiconJsonlEntry[]>;
  readonly languageScope: "language-neutral" | "single-locale" | "multiple-locales";
  readonly declaredTag: string;
  readonly limits: {
    readonly maxBlocks: number;
    readonly maxTotalTextUnits: number;
    readonly maxSegments: number;
    readonly maxTextUnitsPerBlock: number;
  };
}

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const validId = (value: unknown, maximum = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
const onlyKeys = (value: RecordValue, allowed: readonly string[]): boolean =>
  Object.keys(value).every(key => allowed.includes(key));
const NODE_KINDS = new Set<CanonicalDocumentNodeKind>([
  "document", "paragraph", "heading", "list", "list-item", "blockquote", "code", "table", "thematic-break", "separator"
]);
const LIMITATIONS = Object.freeze([
  "El idioma y las franjas mixtas deben ser declarados por el llamador; esta operación no detecta idioma ni variante.",
  "Grafemas y el fallback de palabras para chino, japonés y tailandés dependen de Intl.Segmenter/ICU-CLDR del runtime anfitrión.",
  "El tokenizador propio solo identifica unidades ortográficas por espacios/signos; las oraciones usan puntuación candidata. Ninguna capa equivale a morfología, sintaxis, cláusulas, diálogo o calidad gold.",
  "Los separadores estructurales se informan por separado y no se segmentan como bloques de contenido."
]);

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string,
  granularity: LanguageSegmentationGranularity | null = null,
  offsetUtf16?: number
): CanonicalDocumentLanguageSegmentationFailure {
  return Object.freeze({
    schemaVersion: CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION,
    engineVersion: CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_ENGINE_VERSION,
    operation: "segment-canonical-document-language",
    status,
    source: null,
    granularity,
    blocks: Object.freeze([]) as readonly [],
    segments: Object.freeze([]) as readonly [],
    error: Object.freeze({ code, message, ...(offsetUtf16 === undefined ? {} : { offsetUtf16 }) })
  });
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function findIllFormedUtf16(text: string): number | null {
  for (let offset = 0; offset < text.length; offset++) {
    const unit = text.charCodeAt(offset);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(offset + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return offset;
      offset++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return offset;
  }
  return null;
}

function validateDocument(value: unknown): ValidatedDocument | CanonicalDocumentLanguageSegmentationFailure {
  if (!isRecord(value) ||
      value.schemaVersion !== "1.0.0" || value.contractVersion !== "1.0.0" || value.engineVersion !== "0.1.0" ||
      (value.status !== "complete" && value.status !== "partial") ||
      !isRecord(value.identity) || !validId(value.identity.projectId) || !validId(value.identity.documentId) ||
      !safeInteger(value.identity.revision) || value.identity.revision < 0 ||
      !isRecord(value.source) || !validId(value.source.fileName) ||
      (value.source.sourceFormat !== "txt" && value.source.sourceFormat !== "md") ||
      !safeInteger(value.source.textLengthUtf16) || value.source.textLengthUtf16 < 0 ||
      !safeInteger(value.source.lineCount) || value.source.lineCount < 0 ||
      typeof value.text !== "string" || value.text.length !== value.source.textLengthUtf16 ||
      !isRecord(value.structure) || !validId(value.structure.rootId, 4_096) ||
      !Array.isArray(value.structure.nodes) || value.structure.nodes.length < 1 ||
      value.structure.nodes.length > MAX_CANONICAL_DOCUMENT_NODES ||
      !Array.isArray(value.structure.readingOrder) || value.structure.readingOrder.length > MAX_CANONICAL_DOCUMENT_NODES ||
      !isRecord(value.integrity) ||
      typeof value.integrity.reconstructionExact !== "boolean" ||
      !safeInteger(value.integrity.coveredUnitsUtf16) || value.integrity.coveredUnitsUtf16 < 0 ||
      !safeInteger(value.integrity.uncoveredUnitsUtf16) || value.integrity.uncoveredUnitsUtf16 < 0 ||
      !safeInteger(value.integrity.nodeCount) || value.integrity.nodeCount < 1 ||
      !safeInteger(value.integrity.blockCount) || value.integrity.blockCount < 0 ||
      !safeInteger(value.integrity.separatorCount) || value.integrity.separatorCount < 0 ||
      !safeInteger(value.integrity.listItemCount) || value.integrity.listItemCount < 0 ||
      !Array.isArray(value.issues) || !safeInteger(value.omittedIssues) || value.omittedIssues < 0 ||
      !isRecord(value.provenance) || typeof value.provenance.segmenterVersion !== "string" ||
      value.provenance.segmenterVersion.length > 64) {
    return failure("rejected", "invalid-canonical-document", "El documento canónico no cumple el esquema, identidad, métricas o límites esperados.");
  }
  const text = value.text;
  const illFormedOffset = findIllFormedUtf16(text);
  if (illFormedOffset !== null) {
    return failure("rejected", "ill-formed-canonical-utf16", "El texto canónico contiene UTF-16 malformado.", null, illFormedOffset);
  }
  const model = value as unknown as CanonicalTextDocumentModel;
  const nodesById = new Map<string, CanonicalDocumentNode>();
  const parentChildCounts = new Map<string, number>();
  const nodes = value.structure.nodes as unknown[];
  for (let index = 0; index < nodes.length; index++) {
    const raw = nodes[index];
    if (!isRecord(raw) || !validId(raw.id, 4_096) || !NODE_KINDS.has(raw.kind as CanonicalDocumentNodeKind) ||
        raw.order !== index || !Array.isArray(raw.childIds) ||
        !isRecord(raw.sourceRange) || !safeInteger(raw.sourceRange.startUtf16) ||
        !safeInteger(raw.sourceRange.endUtf16) || raw.sourceRange.startUtf16 < 0 ||
        raw.sourceRange.endUtf16 < raw.sourceRange.startUtf16 ||
        (raw.sourceRange.endUtf16 === raw.sourceRange.startUtf16 && raw.kind !== "document") ||
        raw.sourceRange.endUtf16 > text.length ||
        splitsSurrogatePair(text, raw.sourceRange.startUtf16) ||
        splitsSurrogatePair(text, raw.sourceRange.endUtf16) ||
        (raw.sourceRange.excerpt !== undefined &&
          (typeof raw.sourceRange.excerpt !== "string" ||
           raw.sourceRange.excerpt !== text.slice(raw.sourceRange.startUtf16, raw.sourceRange.endUtf16))) ||
        nodesById.has(raw.id)) {
      return failure("rejected", "invalid-canonical-node", "Un nodo canónico tiene ID, orden, rango UTF-16, extracto o tipo inválido.");
    }
    const node = raw as unknown as CanonicalDocumentNode;
    nodesById.set(node.id, node);
    const childSet = new Set<string>();
    for (const childId of node.childIds) {
      if (!validId(childId, 4_096) || childSet.has(childId)) {
        return failure("rejected", "invalid-canonical-child-reference", "Un contenedor tiene referencias hijas inválidas o duplicadas.");
      }
      childSet.add(childId);
    }
  }
  const root = nodesById.get(value.structure.rootId);
  if (!root || nodes[0] !== root && (nodes[0] as RecordValue).id !== root.id ||
      root.kind !== "document" || root.order !== 0 || root.parentId !== undefined ||
      root.sourceRange.startUtf16 !== 0 || root.sourceRange.endUtf16 !== text.length) {
    return failure("rejected", "invalid-canonical-root", "La raíz del documento no es el primer nodo documental con rango [0,text.length).");
  }
  for (const node of nodesById.values()) {
    for (const childId of node.childIds) {
      const child = nodesById.get(childId);
      if (!child || child.parentId !== node.id || child.order <= node.order) {
        return failure("rejected", "canonical-parent-child-mismatch", "La relación padre/hijo del modelo canónico no coincide en ambas direcciones.");
      }
      parentChildCounts.set(childId, (parentChildCounts.get(childId) ?? 0) + 1);
      if (child.sourceRange.startUtf16 < node.sourceRange.startUtf16 ||
          child.sourceRange.endUtf16 > node.sourceRange.endUtf16) {
        return failure("rejected", "canonical-child-outside-parent", "Un nodo hijo queda fuera del rango de su contenedor.");
      }
    }
    if (node.id !== root.id && !validId(node.parentId, 4_096)) {
      return failure("rejected", "canonical-node-without-parent", "Un nodo no raíz carece de padre.");
    }
    if (node.kind !== "document" && node.kind !== "list" && node.childIds.length > 0) {
      return failure("rejected", "unsupported-canonical-child-container", "Solo la raíz documental y las listas pueden contener hijos en este esquema.");
    }
    if (node.kind === "list" && node.childIds.some(childId => nodesById.get(childId)?.kind !== "list-item")) {
      return failure("rejected", "invalid-canonical-list-child", "Los hijos de una lista deben ser exclusivamente ítems de lista.");
    }
    if (node.kind === "list-item" && node.childIds.length > 0) {
      return failure("rejected", "nested-canonical-list-item", "El modelo actual no admite ítems de lista anidados como nodos hijos.");
    }
  }
  for (const node of nodesById.values()) {
    if (node.id !== root.id && parentChildCounts.get(node.id) !== 1) {
      return failure("rejected", "canonical-parent-reference-missing", "Un nodo no aparece exactamente una vez en la lista de hijos de su padre.");
    }
  }
  const rootChildren = root.childIds.map(id => nodesById.get(id)!);
  if (rootChildren.some(node => node.parentId !== root.id || node.kind === "document" || node.kind === "list-item")) {
    return failure("rejected", "invalid-canonical-root-child", "La raíz contiene un tipo de hijo no admitido.");
  }
  let coveredUnits = 0;
  let previousEnd = 0;
  let reconstructionExact = true;
  let blockCount = 0;
  let separatorCount = 0;
  let listItemCount = 0;
  const expectedReadingOrder: string[] = [];
  const separators: CanonicalDocumentNode[] = [];
  const terminalTextNodes: CanonicalDocumentNode[] = [];
  for (const node of rootChildren) {
    if (node.sourceRange.startUtf16 < previousEnd) {
      return failure("rejected", "overlapping-canonical-root-ranges", "Los rangos de hijos de la raíz se solapan o retroceden.");
    }
    if (node.sourceRange.startUtf16 !== previousEnd) reconstructionExact = false;
    previousEnd = node.sourceRange.endUtf16;
    coveredUnits += node.sourceRange.endUtf16 - node.sourceRange.startUtf16;
    if (node.kind === "separator") {
      separatorCount++;
      separators.push(node);
      expectedReadingOrder.push(node.id);
      continue;
    }
    blockCount++;
    if (node.kind === "list" && node.childIds.length > 0) {
      const children = node.childIds.map(id => nodesById.get(id)!);
      let itemEnd = node.sourceRange.startUtf16;
      for (const child of children) {
        if (child.sourceRange.startUtf16 !== itemEnd) {
          return failure("rejected", "non-contiguous-canonical-list-items", "Los ítems no cubren contiguamente el rango de su lista.");
        }
        itemEnd = child.sourceRange.endUtf16;
        listItemCount++;
        expectedReadingOrder.push(child.id);
        terminalTextNodes.push(child);
      }
      if (itemEnd !== node.sourceRange.endUtf16) {
        return failure("rejected", "incomplete-canonical-list-coverage", "Los ítems no cubren por completo el rango de su lista.");
      }
    } else {
      expectedReadingOrder.push(node.id);
      terminalTextNodes.push(node);
    }
  }
  if (previousEnd !== text.length) reconstructionExact = false;
  const uncoveredUnits = text.length - coveredUnits;
  if (value.integrity.nodeCount !== nodes.length ||
      value.integrity.coveredUnitsUtf16 !== coveredUnits ||
      value.integrity.uncoveredUnitsUtf16 !== uncoveredUnits ||
      value.integrity.reconstructionExact !== reconstructionExact ||
      value.integrity.blockCount !== blockCount ||
      value.integrity.separatorCount !== separatorCount ||
      value.integrity.listItemCount !== listItemCount ||
      (value.status === "complete" &&
        (!reconstructionExact || uncoveredUnits !== 0 || value.issues.length > 0 || value.omittedIssues > 0))) {
    return failure("rejected", "inconsistent-canonical-integrity", "Las métricas de integridad no coinciden con los rangos y nodos reales.");
  }
  const readingOrder = value.structure.readingOrder as unknown[];
  if (readingOrder.length !== expectedReadingOrder.length ||
      readingOrder.some((id, index) => id !== expectedReadingOrder[index])) {
    return failure("rejected", "invalid-canonical-reading-order", "El orden de lectura no coincide con los nodos terminales y separadores del árbol.");
  }
  const readingNodes = readingOrder.map(id => nodesById.get(id as string)!);
  return {
    model,
    nodesById,
    readingNodes,
    separators: Object.freeze(separators),
    terminalTextNodes: Object.freeze(terminalTextNodes),
    reconstructionExact,
    uncoveredTextUnitsUtf16: uncoveredUnits
  };
}

function parseInput(value: unknown): ParsedInput | CanonicalDocumentLanguageSegmentationFailure {
  if (!isRecord(value) || !onlyKeys(value, ["document", "granularity", "languageTag", "languageSpans", "limits", "approvedLexiconEntries"])) {
    return failure("rejected", "invalid-input", "La solicitud contiene campos ausentes o no admitidos.");
  }
  const document = validateDocument(value.document);
  if ("status" in document) return document;
  const granularity = value.granularity;
  if (granularity !== "grapheme" && granularity !== "word" && granularity !== "sentence") {
    return failure("rejected", "invalid-granularity", "La granularidad debe ser grapheme, word o sentence.");
  }
  if (value.limits !== undefined && !isRecord(value.limits)) {
    return failure("rejected", "invalid-limits", "limits debe ser un objeto.");
  }
  const rawLimits = isRecord(value.limits) ? value.limits : {};
  if (!onlyKeys(rawLimits, ["maxBlocks", "maxTotalTextUnits", "maxSegments", "maxTextUnitsPerBlock"])) {
    return failure("rejected", "invalid-limits", "limits contiene opciones no admitidas.", granularity);
  }
  const limits = {
    maxBlocks: rawLimits.maxBlocks ?? DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_BLOCKS,
    maxTotalTextUnits: rawLimits.maxTotalTextUnits ?? DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_TEXT_UNITS,
    maxSegments: rawLimits.maxSegments ?? DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_SEGMENTS,
    maxTextUnitsPerBlock: rawLimits.maxTextUnitsPerBlock ?? DEFAULT_CANONICAL_LANGUAGE_SEGMENTATION_BLOCK_TEXT_UNITS
  };
  if (!safeInteger(limits.maxBlocks) || limits.maxBlocks < 1 || limits.maxBlocks > MAX_CANONICAL_LANGUAGE_SEGMENTATION_BLOCKS ||
      !safeInteger(limits.maxTotalTextUnits) || limits.maxTotalTextUnits < 1 ||
      limits.maxTotalTextUnits > MAX_CANONICAL_LANGUAGE_SEGMENTATION_TEXT_UNITS ||
      !safeInteger(limits.maxSegments) || limits.maxSegments < 1 ||
      limits.maxSegments > MAX_CANONICAL_LANGUAGE_SEGMENTATION_SEGMENTS ||
      !safeInteger(limits.maxTextUnitsPerBlock) || limits.maxTextUnitsPerBlock < 1 ||
      limits.maxTextUnitsPerBlock > MAX_CANONICAL_LANGUAGE_SEGMENTATION_BLOCK_TEXT_UNITS) {
    return failure("rejected", "invalid-limits", "Uno o más límites quedan fuera del rango admitido.", granularity);
  }
  if (value.languageTag !== undefined && typeof value.languageTag !== "string") {
    return failure("rejected", "invalid-language-tag", "languageTag debe ser una cadena.");
  }
  const approvedLexiconEntriesRaw = value.approvedLexiconEntries;
  if (approvedLexiconEntriesRaw !== undefined) {
    if (granularity !== "word") {
      return failure("rejected", "approved-lexicon-requires-word-granularity",
        "approvedLexiconEntries solo se admite para granularidad word.", granularity);
    }
    if (!Array.isArray(approvedLexiconEntriesRaw) || approvedLexiconEntriesRaw.length === 0 ||
        approvedLexiconEntriesRaw.length > MAX_CANONICAL_APPROVED_LEXICON_ENTRIES) {
      return failure("rejected", "invalid-approved-lexicon",
        "El léxico debe ser una lista no vacía dentro del máximo de entradas.", granularity);
    }
  }
  const hasSpans = value.languageSpans !== undefined;
  let languageTag: string | undefined;
  let spans: LanguageSegmentationSpan[] | undefined;
  let languageSpansByBlock: ReadonlyMap<string, readonly LanguageSegmentationSpan[]> | undefined;
  let scope: ParsedInput["languageScope"] = "language-neutral";
  let declaredTag = "und";
  if (hasSpans) {
    if (value.languageTag !== undefined && value.languageTag !== "mul") {
      return failure("rejected", "conflicting-language-scope", "Con franjas, languageTag solo puede ser mul.", granularity);
    }
    if (!Array.isArray(value.languageSpans) ||
        value.languageSpans.length > MAX_LANGUAGE_SEGMENTATION_SCOPES ||
        value.languageSpans.length > MAX_CANONICAL_LANGUAGE_SEGMENTATION_SPANS ||
        (document.model.text.length > 0 && value.languageSpans.length === 0) ||
        (document.model.text.length === 0 && value.languageSpans.length !== 0)) {
      return failure("rejected", "invalid-language-spans", "languageSpans debe cubrir el documento completo dentro del máximo de franjas.", granularity);
    }
    spans = [];
    const uniqueTags = new Set<string>();
    const terminalRanges = document.terminalTextNodes.map(node => ({
      nodeId: node.id,
      startUtf16: node.sourceRange.startUtf16,
      endUtf16: node.sourceRange.endUtf16
    }));
    const coveredUntilByNode = new Map<string, number>();
    const spansByNode = new Map<string, LanguageSegmentationSpan[]>();
    let rangeCursor = 0;
    let previousGlobalEnd = -1;
    for (const raw of value.languageSpans as unknown[]) {
      if (!isRecord(raw) || !onlyKeys(raw, ["startUtf16", "endUtf16", "languageTag"]) ||
          !safeInteger(raw.startUtf16) || !safeInteger(raw.endUtf16) ||
          raw.startUtf16 < 0 || raw.endUtf16 <= raw.startUtf16 ||
          raw.endUtf16 > document.model.text.length || raw.startUtf16 < previousGlobalEnd ||
          typeof raw.languageTag !== "string") {
        return failure("rejected", "invalid-language-span-range", "Las franjas deben ser rangos absolutos válidos, ordenados y no solapados.", granularity, previousGlobalEnd < 0 ? 0 : previousGlobalEnd);
      }
      while (rangeCursor < terminalRanges.length &&
          raw.startUtf16 >= terminalRanges[rangeCursor]!.endUtf16) {
        rangeCursor++;
      }
      const owner = terminalRanges[rangeCursor];
      if (!owner || raw.startUtf16 < owner.startUtf16 || raw.endUtf16 > owner.endUtf16) {
        return failure("rejected", "language-span-outside-text-block", "Las franjas solo pueden cubrir nodos terminales de texto; los separadores estructurales no requieren locale.", granularity, raw.startUtf16);
      }
      const expected = coveredUntilByNode.get(owner.nodeId) ?? owner.startUtf16;
      if (raw.startUtf16 !== expected) {
        return failure("rejected", "language-span-gap-or-overlap", "Las franjas deben cubrir cada bloque terminal contiguamente, sin huecos ni solapamientos.", granularity, expected);
      }
      const resolved = resolveLanguageTag(raw.languageTag);
      if (resolved.status !== "catalogued") {
        return failure("rejected", "unsupported-language-tag", "Cada franja requiere un locale catalogado; no se reduce una variante desconocida al idioma base.", granularity, raw.startUtf16);
      }
      const normalizedSpan = Object.freeze({
        startUtf16: raw.startUtf16,
        endUtf16: raw.endUtf16,
        languageTag: resolved.canonicalTag
      });
      spans.push(normalizedSpan);
      const blockSpans = spansByNode.get(owner.nodeId) ?? [];
      blockSpans.push(normalizedSpan);
      spansByNode.set(owner.nodeId, blockSpans);
      uniqueTags.add(resolved.canonicalTag);
      coveredUntilByNode.set(owner.nodeId, raw.endUtf16);
      previousGlobalEnd = raw.endUtf16;
    }
    for (const range of terminalRanges) {
      if (coveredUntilByNode.get(range.nodeId) !== range.endUtf16) {
        const expected = coveredUntilByNode.get(range.nodeId) ?? range.startUtf16;
        return failure("rejected", "incomplete-language-span-coverage", "Las franjas deben cubrir por completo cada bloque terminal; los separadores quedan fuera del mapa lingüístico.", granularity, expected);
      }
    }
    languageSpansByBlock = new Map<string, readonly LanguageSegmentationSpan[]>(
      [...spansByNode.entries()].map(([nodeId, blockSpans]) => [nodeId, Object.freeze(blockSpans.slice())])
    );
    if (value.languageTag === "mul" && uniqueTags.size < 2) {
      return failure("rejected", "declared-mixed-language-without-mix", "mul requiere al menos dos locales distintos.", granularity);
    }
    declaredTag = uniqueTags.size > 1 ? "mul" : [...uniqueTags][0] ?? "und";
    scope = uniqueTags.size > 1 ? "multiple-locales" : uniqueTags.size === 1 ? "single-locale" : "language-neutral";
    if (granularity !== "grapheme" && uniqueTags.size === 0 && document.terminalTextNodes.length > 0) {
      return failure("rejected", "language-scope-required", "Word/sentence necesita un locale explícito para los bloques de texto.", granularity);
    }
  } else if (value.languageTag !== undefined) {
    if (value.languageTag === "und") {
      if (granularity !== "grapheme") {
        return failure("rejected", "locale-must-be-explicit", "Word/sentence no admite und sin franjas completas.", granularity);
      }
      languageTag = value.languageTag;
      declaredTag = value.languageTag;
    } else if (value.languageTag === "mul") {
      return failure("rejected", "mixed-language-spans-required", "mul requiere franjas explícitas; no se infiere la mezcla.", granularity);
    } else {
      const resolved = resolveLanguageTag(value.languageTag);
      if (resolved.status !== "catalogued") {
        return failure("rejected", "unsupported-language-tag", "languageTag no figura en el catálogo y no se aplicará fallback.", granularity);
      }
      languageTag = resolved.canonicalTag;
      declaredTag = resolved.canonicalTag;
      scope = "single-locale";
    }
  } else if (granularity !== "grapheme" && document.terminalTextNodes.length > 0) {
    return failure("rejected", "language-scope-required", "Word/sentence requiere languageTag o franjas de idioma explícitas.", granularity);
  }
  if (granularity === "grapheme" && languageTag === undefined && !spans) declaredTag = "und";
  if (!languageTag && !spans && granularity === "grapheme") languageTag = undefined;
  const approvedLexiconEntriesByVariant = new Map<string, LanguageLexiconJsonlEntry[]>();
  if (approvedLexiconEntriesRaw !== undefined) {
    const allowedVariantBases = new Map<string, string>();
    const declaredVariants = new Set(spans?.map(span => span.languageTag) ?? (languageTag ? [languageTag] : []));
    for (const variantTag of declaredVariants) {
      const resolved = resolveLanguageTag(variantTag);
      if (resolved.status === "catalogued") allowedVariantBases.set(variantTag, resolved.baseLanguage);
    }
    for (const raw of approvedLexiconEntriesRaw as readonly unknown[]) {
      if (!isRecord(raw) || typeof raw.variantTag !== "string" || typeof raw.languageTag !== "string") {
        return failure("rejected", "invalid-approved-lexicon-entry",
          "Cada entrada debe identificar explícitamente idioma base y variante.", granularity);
      }
      const expectedBaseLanguage = allowedVariantBases.get(raw.variantTag);
      if (expectedBaseLanguage === undefined || raw.languageTag !== expectedBaseLanguage) {
        return failure("rejected", "approved-lexicon-language-mismatch",
          "Cada entrada debe pertenecer a una variante exacta declarada en el documento.", granularity);
      }
      const copiedEntry: Record<string, unknown> = { ...raw };
      if (Array.isArray(raw.reviewerReferences)) {
        copiedEntry.reviewerReferences = Object.freeze([...raw.reviewerReferences]);
      }
      const immutableEntry = Object.freeze(copiedEntry) as unknown as LanguageLexiconJsonlEntry;
      const group = approvedLexiconEntriesByVariant.get(raw.variantTag) ?? [];
      group.push(immutableEntry);
      approvedLexiconEntriesByVariant.set(raw.variantTag, group);
    }
  }
  const frozenLexiconGroups = approvedLexiconEntriesByVariant.size === 0 ? undefined :
    new Map([...approvedLexiconEntriesByVariant.entries()].map(([variant, entries]) =>
      [variant, Object.freeze(entries)] as const
    ));
  return {
    document,
    granularity,
    ...(languageTag !== undefined ? { languageTag } : {}),
    ...(spans ? { languageSpans: Object.freeze(spans) } : {}),
    ...(languageSpansByBlock ? { languageSpansByBlock } : {}),
    ...(frozenLexiconGroups === undefined ? {} : { approvedLexiconEntriesByVariant: frozenLexiconGroups }),
    languageScope: scope,
    declaredTag,
    limits: Object.freeze({
      maxBlocks: limits.maxBlocks,
      maxTotalTextUnits: limits.maxTotalTextUnits,
      maxSegments: limits.maxSegments,
      maxTextUnitsPerBlock: limits.maxTextUnitsPerBlock
    })
  };
}

function languageForBlock(parsed: ParsedInput, nodeId: string, start: number, end: number):
  | { readonly languageTag?: string; readonly languageSpans?: readonly LanguageSegmentationSpan[] }
  | CanonicalDocumentLanguageSegmentationFailure {
  if (!parsed.languageSpansByBlock) {
    const languageTag = parsed.languageTag;
    return languageTag === undefined ? {} : { languageTag };
  }
  const blockSpans = parsed.languageSpansByBlock.get(nodeId) ?? [];
  if (blockSpans.length === 0 || blockSpans[0]!.startUtf16 !== start ||
      blockSpans[blockSpans.length - 1]!.endUtf16 !== end) {
    return failure("rejected", "language-spans-do-not-cover-block", "Las franjas no cubren por completo el bloque terminal.", parsed.granularity, start);
  }
  const unique = [...new Set(blockSpans.map(span => span.languageTag))];
  const singleLocale = unique[0];
  if (unique.length === 1 && singleLocale !== undefined) return { languageTag: singleLocale };
  return { languageTag: "mul", languageSpans: blockSpans };
}

function addOmission(
  target: CanonicalDocumentLanguageOmission[],
  item: CanonicalDocumentLanguageOmission
): number {
  if (target.length < MAX_CANONICAL_LANGUAGE_SEGMENTATION_OMISSION_DETAILS) {
    target.push(Object.freeze(item));
    return 0;
  }
  return 1;
}

/** Segmenta bloques terminales de un documento canónico según su readingOrder. */
export function segmentCanonicalDocumentLanguage(input: unknown): CanonicalDocumentLanguageSegmentationOutcome {
  const parsed = parseInput(input);
  if ("status" in parsed) return parsed;
  const model = parsed.document.model;
  const segments: CanonicalDocumentLanguageSegment[] = [];
  const blocks: CanonicalDocumentLanguageBlock[] = [];
  const omissions: CanonicalDocumentLanguageOmission[] = [];
  const separators: CanonicalDocumentLanguageSeparator[] = parsed.document.separators.map(node =>
    Object.freeze({
      nodeId: node.id,
      startUtf16: node.sourceRange.startUtf16,
      endUtf16: node.sourceRange.endUtf16,
      text: model.text.slice(node.sourceRange.startUtf16, node.sourceRange.endUtf16)
    })
  );
  const warnings = new Set<string>();
  const segmenterKinds = new Set<string>();
  let processedBlocks = 0;
  let partialBlocks = 0;
  let omittedBlocks = 0;
  let spentTextUnits = 0;
  let segmentedTextUnits = 0;
  let omittedTextUnits = 0;
  let omittedOmissionDetails = 0;
  let stopForSegmentBudget = false;
  let partial = model.status === "partial" || !parsed.document.reconstructionExact;
  if (!parsed.document.reconstructionExact) warnings.add("canonical-document-contains-uncovered-text-ranges");
  if (model.status === "partial") warnings.add("canonical-source-document-is-partial");
  if (separators.length > 0) warnings.add("canonical-separators-excluded-from-linguistic-segmentation");

  for (let readingOrderIndex = 0; readingOrderIndex < parsed.document.readingNodes.length; readingOrderIndex++) {
    const node = parsed.document.readingNodes[readingOrderIndex]!;
    if (node.kind === "separator" || node.kind === "document" || node.kind === "list") continue;
    const kind = node.kind as Exclude<CanonicalDocumentNodeKind, "document" | "separator">;
    const startUtf16 = node.sourceRange.startUtf16;
    const endUtf16 = node.sourceRange.endUtf16;
    const blockText = model.text.slice(startUtf16, endUtf16);
    const segmentStartIndex = segments.length;
    const baseBlock = {
      readingOrderIndex,
      nodeId: node.id,
      kind,
      startUtf16,
      endUtf16,
      textLengthUtf16: blockText.length,
      segmentStartIndex
    } as const;

    const omit = (
      reason: CanonicalDocumentLanguageOmissionReason,
      warning: string,
      errorCode?: string
    ) => {
      omittedBlocks++;
      omittedTextUnits += blockText.length;
      partial = true;
      warnings.add(warning);
      omittedOmissionDetails += addOmission(omissions, {
        nodeId: node.id,
        readingOrderIndex,
        startUtf16,
        endUtf16,
        reason,
        ...(errorCode ? { errorCode } : {})
      });
      blocks.push(Object.freeze({
        ...baseBlock,
        status: "omitted",
        languageTag: parsed.declaredTag,
        segmentCount: 0,
        locales: Object.freeze([]),
        nextStartUtf16: null,
        warnings: Object.freeze([warning]),
        omissionReason: reason,
        ...(errorCode ? { errorCode } : {})
      }));
    };

    if (processedBlocks >= parsed.limits.maxBlocks) {
      omit("block-budget-exceeded", "canonical-language-block-budget-exceeded");
      continue;
    }
    if (blockText.length > parsed.limits.maxTextUnitsPerBlock) {
      omit("block-text-budget-exceeded", "canonical-language-block-exceeds-per-block-text-limit");
      continue;
    }
    if (spentTextUnits + blockText.length > parsed.limits.maxTotalTextUnits) {
      omit("document-text-budget-exceeded", "canonical-language-document-text-budget-exceeded");
      continue;
    }
    if (segments.length >= parsed.limits.maxSegments || stopForSegmentBudget) {
      omit("segment-budget-exceeded", "canonical-language-segment-budget-exceeded");
      continue;
    }

    const blockLanguage = languageForBlock(parsed, node.id, startUtf16, endUtf16);
    if ("status" in blockLanguage) return blockLanguage;
    processedBlocks++;
    spentTextUnits += blockText.length;
    const remainingSegments = Math.min(
      MAX_LANGUAGE_SEGMENTATION_SEGMENTS,
      parsed.limits.maxSegments - segments.length
    );
    const blockLocaleTags = new Set(
      blockLanguage.languageSpans?.map(span => span.languageTag) ??
      (blockLanguage.languageTag === undefined ? [] : [blockLanguage.languageTag])
    );
    const blockApprovedLexiconEntries = blockLocaleTags.size === 1
      ? parsed.approvedLexiconEntriesByVariant?.get([...blockLocaleTags][0]!)
      : blockLocaleTags.size > 1
        ? Object.freeze([...blockLocaleTags].flatMap(tag => [
          ...(parsed.approvedLexiconEntriesByVariant?.get(tag) ?? [])
        ]))
        : undefined;
    const result = segmentLanguageText({
      projectId: model.identity.projectId,
      documentId: model.identity.documentId,
      revision: model.identity.revision,
      blockId: node.id,
      startUtf16,
      documentTextLengthUtf16: model.text.length,
      text: blockText,
      granularity: parsed.granularity,
      ...blockLanguage,
      ...(blockApprovedLexiconEntries?.length ? { approvedLexiconEntries: blockApprovedLexiconEntries } : {}),
      limits: {
        maxTextUnits: parsed.limits.maxTextUnitsPerBlock,
        maxSegments: remainingSegments,
        maxScopes: MAX_LANGUAGE_SEGMENTATION_SCOPES
      }
    });
    if (result.source === null) {
      if (result.status === "rejected") {
        return failure("rejected", "block-segmentation-rejected", result.error.message, parsed.granularity, result.error.offsetUtf16);
      }
      processedBlocks--;
      omit("segmenter-unavailable", "canonical-language-block-segmenter-unavailable", result.error.code);
      continue;
    }
    if (result.segmenter === "project-owned+ECMAScript Intl.Segmenter") {
      segmenterKinds.add("project-owned");
      segmenterKinds.add("ECMAScript Intl.Segmenter");
    } else {
      segmenterKinds.add(result.segmenter);
    }
    const blockWarnings = [...result.warnings];
    for (const warning of blockWarnings) warnings.add(warning);
    for (const piece of result.segments) {
      segments.push(Object.freeze({
        index: segments.length,
        blockIndex: blocks.length,
        blockId: node.id,
        blockKind: kind,
        blockSegmentIndex: piece.index,
        startUtf16: piece.startUtf16,
        endUtf16: piece.endUtf16,
        text: piece.text,
        kind: piece.kind,
        languageTag: piece.languageTag,
        ...(piece.isWordLike === undefined ? {} : { isWordLike: piece.isWordLike })
      }));
      segmentedTextUnits += piece.endUtf16 - piece.startUtf16;
    }
    const blockPartial = result.status === "partial";
    if (blockPartial) {
      partial = true;
      partialBlocks++;
      stopForSegmentBudget = result.nextStartUtf16 !== null;
      for (const omission of result.omissions) {
        omittedTextUnits += omission.endUtf16 - omission.startUtf16;
        omittedOmissionDetails += addOmission(omissions, {
          nodeId: node.id,
          readingOrderIndex,
          startUtf16: omission.startUtf16,
          endUtf16: omission.endUtf16,
          reason: "segment-budget-exceeded"
        });
      }
    }
    const blockStatus: CanonicalDocumentLanguageBlockStatus = blockPartial ? "partial" : "complete";
    blocks.push(Object.freeze({
      ...baseBlock,
      status: blockStatus,
      languageTag: result.languageTag,
      segmentCount: result.segments.length,
      locales: result.locales,
      nextStartUtf16: result.nextStartUtf16,
      warnings: Object.freeze(blockWarnings),
      ...(result.omissions.length > 0 ? { omissionReason: "segment-budget-exceeded" as const } : {})
    }));
  }
  const outputTag = parsed.declaredTag;
  const languageScope = parsed.languageScope;
  const structuralCoverageComplete = parsed.document.reconstructionExact &&
    parsed.document.uncoveredTextUnitsUtf16 === 0 && model.status === "complete";
  const status = partial || omittedBlocks > 0 || partialBlocks > 0 ? "partial" : "complete";
  return Object.freeze({
    schemaVersion: CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION,
    engineVersion: CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_ENGINE_VERSION,
    operation: "segment-canonical-document-language",
    status,
    source: Object.freeze({
      projectId: model.identity.projectId,
      documentId: model.identity.documentId,
      revision: model.identity.revision,
      sourceFormat: model.source.sourceFormat,
      documentTextLengthUtf16: model.text.length,
      canonicalModelStatus: model.status,
      reconstructionExact: parsed.document.reconstructionExact,
      uncoveredTextUnitsUtf16: parsed.document.uncoveredTextUnitsUtf16,
      canonicalSegmenterVersion: model.provenance.segmenterVersion
    }),
    granularity: parsed.granularity,
    language: Object.freeze({
      tag: outputTag,
      scope: languageScope,
      declaredByCaller: parsed.languageTag !== undefined || parsed.languageSpans !== undefined
    }),
    segmenter: segmenterKinds.size > 1 ? "project-owned+ECMAScript Intl.Segmenter" :
      segmenterKinds.has("project-owned") ? "project-owned" : "ECMAScript Intl.Segmenter",
    coverage: Object.freeze({
      readingOrderEntries: parsed.document.readingNodes.length,
      terminalTextBlocks: parsed.document.terminalTextNodes.length,
      processedBlocks,
      partialBlocks,
      omittedBlocks,
      segmentedTextUnitsUtf16: segmentedTextUnits,
      omittedTextUnitsUtf16: omittedTextUnits,
      excludedSeparators: separators.length,
      excludedSeparatorTextUnitsUtf16: separators.reduce((sum, item) => sum + item.endUtf16 - item.startUtf16, 0),
      uncoveredTextUnitsUtf16: parsed.document.uncoveredTextUnitsUtf16,
      segmentCount: segments.length,
      structuralCoverageComplete
    }),
    blocks: Object.freeze(blocks),
    segments: Object.freeze(segments),
    omissions: Object.freeze(omissions),
    omittedOmissionDetails,
    separators: Object.freeze(separators),
    warnings: Object.freeze([...warnings]),
    limitations: LIMITATIONS
  });
}
