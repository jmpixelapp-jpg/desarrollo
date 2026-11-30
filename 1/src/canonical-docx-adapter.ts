import {
  buildCanonicalBookModel,
  type CanonicalBookModel
} from "./canonical-book-model.js";
import type { CanonicalTextDocumentModel } from "./canonical-document-model.js";
import {
  buildCanonicalDocxAuxiliaryContent,
  type CanonicalDocxAuxiliaryBuildSuccess,
  type CanonicalDocxAuxiliaryContent,
  type CanonicalDocxAuxiliaryCoverage,
  type CanonicalDocxAuxiliaryKind,
  type CanonicalDocxAuxiliarySource
} from "./canonical-docx-auxiliary-adapter.js";
export type {
  CanonicalDocxAuxiliaryAnchorSource,
  CanonicalDocxAuxiliaryBodyPosition,
  CanonicalDocxAuxiliaryBuildContext,
  CanonicalDocxAuxiliaryBuildResult,
  CanonicalDocxAuxiliaryCategory,
  CanonicalDocxAuxiliaryCategorySource,
  CanonicalDocxAuxiliaryCategoryStatus,
  CanonicalDocxAuxiliaryContent,
  CanonicalDocxAuxiliaryCoverage,
  CanonicalDocxAuxiliaryCoverageState,
  CanonicalDocxAuxiliaryKind,
  CanonicalDocxAuxiliarySource,
  CanonicalDocxAuxiliaryStory,
  CanonicalDocxAuxiliaryStorySource,
  CanonicalDocxAuxiliaryTextBlockSource
} from "./canonical-docx-auxiliary-adapter.js";


export const MAX_CANONICAL_DOCX_ARCHIVE_BYTES = 20_000_000;
export const MAX_CANONICAL_DOCX_TEXT_UNITS = 100_000_000;
export const MAX_CANONICAL_DOCX_PARAGRAPHS = 250_000;
export const MAX_CANONICAL_DOCX_PAGE_BREAKS = 100_000;
export const MAX_CANONICAL_DOCX_DERIVED_DOCUMENT_BYTES = 64 * 1024 * 1024;
export const MAX_CANONICAL_DOCX_DERIVED_TEXT_UNITS = 64 * 1024 * 1024;

export interface CanonicalDocxParagraph {
  readonly paragraphIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: string;
  readonly styleId?: string;
  readonly styleName?: string;
  readonly headingLevel?: number;
  readonly container: "body" | "table-cell";
  readonly tableIndex?: number;
  readonly rowIndex?: number;
  readonly cellIndex?: number;
  readonly markupStartUtf16: number;
  readonly markupEndUtf16: number;
}

export interface CanonicalDocxSourceReference {
  readonly documentId: string;
  readonly paragraphIndex: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly archivePath: string;
  readonly styleId?: string;
  readonly container: "body" | "table-cell";
  readonly excerpt: string;
  readonly markupStartUtf16: number;
  readonly markupEndUtf16: number;
  readonly markupOffsetUnit: "utf16";
}

export interface CanonicalDocxPageBreak {
  readonly documentId: string;
  readonly paragraphIndex: number;
  readonly textOffsetUtf16: number;
  readonly markupOffsetUtf16: number;
  readonly kind: "explicit-page-break" | "rendered-page-break" | "page-break-before";
  readonly markupOffsetUnit: "utf16";
}

export interface CanonicalDocxHeadingCandidate {
  readonly candidateIndex: number;
  readonly paragraphIndex: number;
  readonly headingLevel: number;
  readonly title: string;
  /** Rango UTF-16 exacto del párrafo que aporta el título del candidato. */
  readonly startUtf16: number;
  readonly endUtf16: number;
  /**
   * Intervalo lineal entregado por el lector desde este encabezado hasta el
   * siguiente encabezado reconocido. Incluye el párrafo del título y no
   * confirma que el intervalo sea un capítulo semántico.
   */
  readonly readerSpanStartUtf16: number;
  readonly readerSpanEndUtf16: number;
  readonly status: "style-backed-candidate";
  readonly styleId?: string;
  readonly styleName?: string;
}

export interface CanonicalDocxTextSource {
  readonly fileName: string;
  readonly mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  readonly byteLength: number;
  readonly sourceFormat: "docx";
  readonly title: string;
  readonly language: string;
  readonly text: string;
  readonly paragraphs: readonly {
    readonly index: number;
    readonly text: string;
    readonly start: number;
    readonly end: number;
    readonly styleId?: string;
    readonly styleName?: string;
    readonly headingLevel?: number;
    readonly container: "body" | "table-cell";
    readonly tableIndex?: number;
    readonly rowIndex?: number;
    readonly cellIndex?: number;
    readonly markupStart: number;
    readonly markupEnd: number;
  }[];
  readonly chapters: readonly {
    readonly index: number;
    readonly title: string;
    readonly headingLevel: number;
    readonly start: number;
    readonly end: number;
    readonly headingParagraphIndex: number;
  }[];
  readonly sourceReferences: readonly {
    readonly start: number;
    readonly end: number;
    readonly archivePath: string;
    readonly paragraphIndex: number;
    readonly styleId?: string;
    readonly container: "body" | "table-cell";
    readonly markupStart: number;
    readonly markupEnd: number;
  }[];
  readonly pageBreaks: readonly {
    readonly textOffset: number;
    readonly markupOffset: number;
    readonly kind: "explicit-page-break" | "rendered-page-break" | "page-break-before";
    readonly paragraphIndex: number;
  }[];
  readonly omittedFootnotes: boolean;
  readonly omittedEndnotes: boolean;
  readonly omittedHeaders: boolean;
  readonly omittedFooters: boolean;
  readonly omittedComments: boolean;
  /** Optional sidecar already extracted by the host reader; this adapter never opens OOXML. */
  readonly auxiliaryStories?: CanonicalDocxAuxiliarySource;
}

export interface CanonicalDocxImportInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly bookId: string;
  readonly bookRevision: number;
  /** Salida del lector DOCX existente; no vuelve a abrir el ZIP/OOXML. */
  readonly source: CanonicalDocxTextSource;
  /** Snapshot canónico TXT derivado del cuerpo lineal, en UTF-8 sin BOM. */
  readonly document: CanonicalTextDocumentModel;
}

export interface CanonicalDocxImportResult {
  readonly schemaVersion: "1.1.0" | "1.2.0";
  readonly status: "complete" | "partial";
  readonly book: CanonicalBookModel;
  readonly document: CanonicalTextDocumentModel;
  readonly source: {
    readonly fileName: string;
    readonly mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    readonly byteLength: number;
    readonly sourceFormat: "docx";
    readonly title: string;
    readonly language: string;
  };
  readonly paragraphs: readonly CanonicalDocxParagraph[];
  readonly headingCandidates: readonly CanonicalDocxHeadingCandidate[];
  readonly sourceReferences: readonly CanonicalDocxSourceReference[];
  readonly pageBreaks: readonly CanonicalDocxPageBreak[];
  /** Backward-compatible booleans supplied by the upstream reader. */
  readonly omitted: {
    readonly footnotes: boolean;
    readonly endnotes: boolean;
    readonly headers: boolean;
    readonly footers: boolean;
    readonly comments: boolean;
  };
  /** Per-category extraction state; not-reported does not prove absence. */
  readonly auxiliaryCoverage: CanonicalDocxAuxiliaryCoverage;
  /** Extracted stories remain separate from the body document and its offsets. */
  readonly auxiliaryContent?: CanonicalDocxAuxiliaryContent;
  readonly warnings: readonly string[];
}

export type CanonicalDocxImportBuildResult =
  | { readonly status: "complete" | "partial"; readonly result: CanonicalDocxImportResult }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const isCanonicalDocumentShape = (value: unknown): value is CanonicalTextDocumentModel =>
  isRecord(value) && isRecord(value.identity) && isRecord(value.source) &&
  isRecord(value.source.offsetMap) && isRecord(value.structure) &&
  Array.isArray(value.structure.nodes) && Array.isArray(value.structure.readingOrder) &&
  isRecord(value.integrity) && Array.isArray(value.issues) && isRecord(value.provenance);

function reject(code: string, message: string): CanonicalDocxImportBuildResult {
  return { status: "rejected", error: { code, message } };
}

function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    if (unit <= 0x7f) bytes += 1;
    else if (unit <= 0x7ff) bytes += 2;
    else if (unit >= 0xd800 && unit <= 0xdbff) { bytes += 4; index++; }
    else bytes += 3;
  }
  return bytes;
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

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

export function createCanonicalDocxDocumentId(documentId: string): string {
  if (!nonempty(documentId, 480)) throw new TypeError("La identidad del documento DOCX no es válida.");
  const result = `${documentId}:body`;
  if (result.length > 512) throw new TypeError("La identidad derivada del cuerpo DOCX supera 512 caracteres.");
  return result;
}

export function buildCanonicalDocxImport(input: unknown): CanonicalDocxImportBuildResult {
  if (!isRecord(input) || !nonempty(input.projectId) || !nonempty(input.documentId, 480) ||
      !safeInteger(input.revision) || input.revision < 0 || !nonempty(input.bookId, 460) ||
      !safeInteger(input.bookRevision) || input.bookRevision < 0) {
    return reject("invalid-docx-import-identity", "Se requiere proyecto, documento, libro y revisiones válidas.");
  }
  const source = input.source;
  if (!isRecord(source) || !nonempty(source.fileName) || source.sourceFormat !== "docx" ||
      source.mediaType !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      !safeInteger(source.byteLength) || source.byteLength < 1 || source.byteLength > MAX_CANONICAL_DOCX_ARCHIVE_BYTES ||
      !nonempty(source.title, 1024) || typeof source.language !== "string" || source.language.length > 64 ||
      typeof source.text !== "string" || source.text.length < 1 || source.text.length > MAX_CANONICAL_DOCX_TEXT_UNITS ||
      hasUnpairedSurrogate(source.text) || !Array.isArray(source.paragraphs) || source.paragraphs.length < 1 ||
      source.paragraphs.length > MAX_CANONICAL_DOCX_PARAGRAPHS || !Array.isArray(source.chapters) ||
      source.chapters.length > MAX_CANONICAL_DOCX_PARAGRAPHS || !Array.isArray(source.sourceReferences) ||
      source.sourceReferences.length !== source.paragraphs.length || !Array.isArray(source.pageBreaks) ||
      source.pageBreaks.length > MAX_CANONICAL_DOCX_PAGE_BREAKS ||
      typeof source.omittedFootnotes !== "boolean" || typeof source.omittedEndnotes !== "boolean" ||
      typeof source.omittedHeaders !== "boolean" || typeof source.omittedFooters !== "boolean" ||
      typeof source.omittedComments !== "boolean") {
    return reject("invalid-docx-text-source", "La salida DOCX es inválida o supera los límites del adaptador.");
  }
  const text = source.text as string;
  const derivedByteLength = utf8ByteLength(text);
  if (text.length > MAX_CANONICAL_DOCX_DERIVED_TEXT_UNITS || derivedByteLength > MAX_CANONICAL_DOCX_DERIVED_DOCUMENT_BYTES) {
    return reject("canonical-docx-derived-document-budget-exceeded", "El texto extraído supera el presupuesto del modelo canónico por documento; divida el archivo en documentos menores.");
  }
  const document = input.document;
  if (!isCanonicalDocumentShape(document)) {
    return reject("invalid-docx-document-input", "El snapshot canónico derivado tiene una estructura interna inválida.");
  }
  const derivedId = createCanonicalDocxDocumentId(input.documentId as string);
  if (document.identity.projectId !== input.projectId || document.identity.documentId !== derivedId ||
      document.identity.revision !== input.revision || document.source.sourceFormat !== "txt" ||
      document.source.encoding !== "utf-8" || document.source.bom !== "none" || document.text !== text ||
      document.source.textLengthUtf16 !== text.length || document.source.byteLength !== derivedByteLength ||
      document.source.offsetMap.encoding !== "utf-8" || document.source.offsetMap.bomLength !== 0) {
    return reject("docx-canonical-document-mismatch", "El snapshot canónico no corresponde al texto o a la identidad derivados del DOCX.");
  }

  const firstReference = source.sourceReferences[0];
  if (!isRecord(firstReference) || !nonempty(firstReference.archivePath, 2048)) {
    return reject("invalid-docx-source-reference", "El lector DOCX no proporciona una ruta OOXML válida para el documento principal.");
  }
  const archivePath = firstReference.archivePath;
  const paragraphs: CanonicalDocxParagraph[] = [];
  let previousEnd = 0;
  let previousMarkupEnd = -1;
  const paragraphByIndex = new Map<number, CanonicalDocxParagraph>();
  for (let position = 0; position < source.paragraphs.length; position++) {
    const raw = source.paragraphs[position];
    if (!isRecord(raw) || !safeInteger(raw.index) || raw.index < 0 ||
        !safeInteger(raw.start) || !safeInteger(raw.end) || raw.start < previousEnd || raw.end <= raw.start ||
        raw.end > text.length || typeof raw.text !== "string" || raw.text !== text.slice(raw.start, raw.end) ||
        !safeInteger(raw.markupStart) || !safeInteger(raw.markupEnd) || raw.markupStart < 0 ||
        raw.markupEnd <= raw.markupStart || raw.markupStart < previousMarkupEnd ||
        (raw.container !== "body" && raw.container !== "table-cell") ||
        (raw.styleId !== undefined && (typeof raw.styleId !== "string" || raw.styleId.length > 256)) ||
        (raw.styleName !== undefined && (typeof raw.styleName !== "string" || raw.styleName.length > 512)) ||
        (raw.headingLevel !== undefined && (!safeInteger(raw.headingLevel) || raw.headingLevel < 1 || raw.headingLevel > 9)) ||
        (raw.tableIndex !== undefined && (!safeInteger(raw.tableIndex) || raw.tableIndex < 0)) ||
        (raw.rowIndex !== undefined && (!safeInteger(raw.rowIndex) || raw.rowIndex < 0)) ||
        (raw.cellIndex !== undefined && (!safeInteger(raw.cellIndex) || raw.cellIndex < 0)) ||
        (raw.container === "body" && (raw.tableIndex !== undefined || raw.rowIndex !== undefined || raw.cellIndex !== undefined)) ||
        (raw.container === "table-cell" && (raw.tableIndex === undefined || raw.rowIndex === undefined || raw.cellIndex === undefined)) ||
        splitsSurrogatePair(text, raw.start) || splitsSurrogatePair(text, raw.end)) {
      return reject("invalid-docx-paragraph", "Un párrafo DOCX contiene metadatos, orden, rangos o estructura de tabla inválidos.");
    }
    if (position === 0 && raw.start !== 0) return reject("docx-leading-text-outside-paragraphs", "Hay texto inicial sin atribuir a un párrafo DOCX.");
    if (raw.start > previousEnd && text.slice(previousEnd, raw.start) !== "\n\n") {
      return reject("unexpected-docx-paragraph-gap", "El separador entre párrafos DOCX no coincide con el generado por el lector.");
    }
    if (paragraphByIndex.has(raw.index)) return reject("duplicate-docx-paragraph-index", "Hay índices de párrafo DOCX repetidos.");
    const paragraph: CanonicalDocxParagraph = Object.freeze({
      paragraphIndex: raw.index,
      startUtf16: raw.start,
      endUtf16: raw.end,
      excerpt: raw.text,
      ...(raw.styleId !== undefined ? { styleId: raw.styleId as string } : {}),
      ...(raw.styleName !== undefined ? { styleName: raw.styleName as string } : {}),
      ...(raw.headingLevel !== undefined ? { headingLevel: raw.headingLevel as number } : {}),
      container: raw.container,
      ...(raw.tableIndex !== undefined ? { tableIndex: raw.tableIndex as number } : {}),
      ...(raw.rowIndex !== undefined ? { rowIndex: raw.rowIndex as number } : {}),
      ...(raw.cellIndex !== undefined ? { cellIndex: raw.cellIndex as number } : {}),
      markupStartUtf16: raw.markupStart,
      markupEndUtf16: raw.markupEnd
    });
    paragraphs.push(paragraph);
    paragraphByIndex.set(raw.index, paragraph);
    previousEnd = raw.end;
    previousMarkupEnd = raw.markupEnd;
  }
  if (previousEnd !== text.length) return reject("docx-trailing-text-outside-paragraphs", "Hay texto final sin atribuir a un párrafo DOCX.");

  const sourceReferences: CanonicalDocxSourceReference[] = [];
  const seenReferences = new Set<number>();
  for (const raw of source.sourceReferences as unknown[]) {
    if (!isRecord(raw) || !safeInteger(raw.paragraphIndex) || !safeInteger(raw.start) || !safeInteger(raw.end) ||
        !nonempty(raw.archivePath, 2048) || !safeInteger(raw.markupStart) || !safeInteger(raw.markupEnd) ||
        raw.markupStart < 0 || raw.markupEnd <= raw.markupStart ||
        (raw.styleId !== undefined && (typeof raw.styleId !== "string" || raw.styleId.length > 256)) ||
        (raw.container !== "body" && raw.container !== "table-cell")) {
      return reject("invalid-docx-source-reference", "Una referencia DOCX contiene un localizador o rango inválido.");
    }
    const paragraph = paragraphByIndex.get(raw.paragraphIndex);
    if (!paragraph || seenReferences.has(raw.paragraphIndex) || raw.start !== paragraph.startUtf16 ||
        raw.end !== paragraph.endUtf16 || raw.archivePath !== archivePath ||
        raw.markupStart !== paragraph.markupStartUtf16 || raw.markupEnd !== paragraph.markupEndUtf16 ||
        raw.container !== paragraph.container || raw.styleId !== paragraph.styleId) {
      return reject("docx-source-reference-mismatch", "Una referencia no coincide con el párrafo y el recurso OOXML declarado.");
    }
    seenReferences.add(raw.paragraphIndex);
    sourceReferences.push(Object.freeze({
      documentId: derivedId,
      paragraphIndex: raw.paragraphIndex,
      startUtf16: raw.start,
      endUtf16: raw.end,
      archivePath: raw.archivePath,
      ...(raw.styleId !== undefined ? { styleId: raw.styleId as string } : {}),
      container: raw.container,
      excerpt: text.slice(raw.start, raw.end),
      markupStartUtf16: raw.markupStart,
      markupEndUtf16: raw.markupEnd,
      markupOffsetUnit: "utf16"
    }));
  }
  if (seenReferences.size !== paragraphs.length) return reject("docx-source-reference-coverage-gap", "No todos los párrafos DOCX tienen una referencia de origen.");

  const expectedHeadingParagraphs = paragraphs.filter(item => item.headingLevel !== undefined);
  const rawChapters = source.chapters as unknown[];
  if (expectedHeadingParagraphs.length === 0) {
    // El lector emite un único registro de cobertura para documentos sin estilos de encabezado.
    const fallback = rawChapters[0];
    const firstParagraph = paragraphs[0]!;
    if (rawChapters.length !== 1 || !isRecord(fallback) ||
        fallback.index !== 0 || fallback.title !== source.title || fallback.headingLevel !== 0 ||
        fallback.start !== 0 || fallback.end !== text.length ||
        fallback.headingParagraphIndex !== firstParagraph.paragraphIndex) {
      return reject("docx-heading-scope-mismatch", "El registro de cobertura DOCX sin encabezados no coincide con el texto documental.");
    }
  } else {
    if (rawChapters.length !== expectedHeadingParagraphs.length) {
      return reject("docx-heading-scope-mismatch", "La lista de intervalos DOCX no contiene exactamente un candidato por párrafo con estilo de encabezado.");
    }
    for (let index = 0; index < expectedHeadingParagraphs.length; index += 1) {
      const raw = rawChapters[index];
      const paragraph = expectedHeadingParagraphs[index]!;
      const expectedEnd = expectedHeadingParagraphs[index + 1]?.startUtf16 ?? text.length;
      if (!isRecord(raw) || !safeInteger(raw.index) || raw.index !== index ||
          typeof raw.title !== "string" || raw.title !== paragraph.excerpt ||
          !safeInteger(raw.headingLevel) || raw.headingLevel !== paragraph.headingLevel ||
          !safeInteger(raw.start) || !safeInteger(raw.end) ||
          raw.start !== paragraph.startUtf16 || raw.end !== expectedEnd ||
          raw.end <= raw.start || raw.end > text.length ||
          raw.headingParagraphIndex !== paragraph.paragraphIndex ||
          splitsSurrogatePair(text, raw.start) || splitsSurrogatePair(text, raw.end)) {
        return reject("docx-heading-scope-mismatch", "Un intervalo de encabezado DOCX no coincide con su párrafo, orden o límite UTF-16 de la fuente.");
      }
    }
  }

  const headingCandidates: CanonicalDocxHeadingCandidate[] = expectedHeadingParagraphs.map((paragraph, index) => {
    const raw = rawChapters[index] as RecordValue;
    return Object.freeze({
      candidateIndex: index,
      paragraphIndex: paragraph.paragraphIndex,
      headingLevel: paragraph.headingLevel!,
      title: paragraph.excerpt,
      startUtf16: paragraph.startUtf16,
      endUtf16: paragraph.endUtf16,
      readerSpanStartUtf16: raw.start as number,
      readerSpanEndUtf16: raw.end as number,
      status: "style-backed-candidate" as const,
      ...(paragraph.styleId ? { styleId: paragraph.styleId } : {}),
      ...(paragraph.styleName ? { styleName: paragraph.styleName } : {})
    });
  });

  const pageBreaks: CanonicalDocxPageBreak[] = [];
  let previousBreakOffset = -1;
  let previousBreakMarkup = -1;
  for (const raw of source.pageBreaks as unknown[]) {
    if (!isRecord(raw) || !safeInteger(raw.paragraphIndex) || !safeInteger(raw.textOffset) ||
        !safeInteger(raw.markupOffset) || raw.markupOffset < 0 ||
        (raw.kind !== "explicit-page-break" && raw.kind !== "rendered-page-break" && raw.kind !== "page-break-before")) {
      return reject("invalid-docx-page-break", "Un salto de página DOCX contiene metadatos inválidos.");
    }
    const paragraph = paragraphByIndex.get(raw.paragraphIndex);
    if (!paragraph || raw.textOffset < paragraph.startUtf16 || raw.textOffset > paragraph.endUtf16 ||
        raw.markupOffset < paragraph.markupStartUtf16 || raw.markupOffset > paragraph.markupEndUtf16 ||
        raw.textOffset < previousBreakOffset || raw.markupOffset < previousBreakMarkup ||
        splitsSurrogatePair(text, raw.textOffset)) {
      return reject("docx-page-break-outside-paragraph", "Un salto de página no corresponde a la posición y el párrafo DOCX indicados.");
    }
    pageBreaks.push(Object.freeze({
      documentId: derivedId,
      paragraphIndex: raw.paragraphIndex,
      textOffsetUtf16: raw.textOffset,
      markupOffsetUtf16: raw.markupOffset,
      kind: raw.kind,
      markupOffsetUnit: "utf16"
    }));
    previousBreakOffset = raw.textOffset;
    previousBreakMarkup = raw.markupOffset;
  }

  const omitted = Object.freeze({
    footnotes: source.omittedFootnotes as boolean,
    endnotes: source.omittedEndnotes as boolean,
    headers: source.omittedHeaders as boolean,
    footers: source.omittedFooters as boolean,
    comments: source.omittedComments as boolean
  });
  const warnings: string[] = [];
  for (const [key, value] of Object.entries(omitted)) {
    if (value) warnings.push(`El lector DOCX declaró contenido omitido: ${key}.`);
  }

  let auxiliaryBuild: CanonicalDocxAuxiliaryBuildSuccess | undefined;
  if (source.auxiliaryStories !== undefined) {
    const builtAuxiliary = buildCanonicalDocxAuxiliaryContent(source.auxiliaryStories, {
      sourceDocumentId: input.documentId as string,
      bodyDocumentId: derivedId,
      revision: input.revision as number,
      bodyText: text,
      paragraphs: paragraphs.map(paragraph => ({
        paragraphIndex: paragraph.paragraphIndex,
        startUtf16: paragraph.startUtf16,
        endUtf16: paragraph.endUtf16,
        markupStartUtf16: paragraph.markupStartUtf16,
        markupEndUtf16: paragraph.markupEndUtf16
      })),
      legacyOmitted: omitted
    });
    if (builtAuxiliary.status === "rejected") {
      return reject(builtAuxiliary.error.code, builtAuxiliary.error.message);
    }
    auxiliaryBuild = builtAuxiliary;
    warnings.push(...auxiliaryBuild.warnings);
  }

  const auxiliaryCoverage: CanonicalDocxAuxiliaryCoverage = auxiliaryBuild?.coverage ??
    Object.freeze({
      footnotes: omitted.footnotes ? "omitted" : "not-reported",
      endnotes: omitted.endnotes ? "omitted" : "not-reported",
      headers: omitted.headers ? "omitted" : "not-reported",
      footers: omitted.footers ? "omitted" : "not-reported",
      comments: omitted.comments ? "omitted" : "not-reported"
    });
  const book = buildCanonicalBookModel({
    projectId: input.projectId,
    bookId: input.bookId,
    revision: input.bookRevision,
    title: source.title,
    containers: [],
    documents: [{ model: document, order: 0, title: source.title }]
  });
  if (book.status === "rejected") return reject("canonical-docx-book-rejected", book.error.message);
  const partial = book.status === "partial" || Object.values(omitted).some(Boolean) ||
    auxiliaryBuild?.status === "partial";
  const canonicalBook = partial && book.model.status !== "partial"
    ? Object.freeze({ ...book.model, status: "partial" as const })
    : book.model;
  const result: CanonicalDocxImportResult = Object.freeze({
    schemaVersion: auxiliaryBuild ? "1.2.0" : "1.1.0",
    status: partial ? "partial" : "complete",
    book: canonicalBook,
    document,
    source: Object.freeze({
      fileName: source.fileName as string,
      mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      byteLength: source.byteLength as number,
      sourceFormat: "docx",
      title: source.title as string,
      language: source.language as string
    }),
    paragraphs: Object.freeze(paragraphs),
    headingCandidates: Object.freeze(headingCandidates),
    sourceReferences: Object.freeze(sourceReferences),
    pageBreaks: Object.freeze(pageBreaks),
    omitted,
    auxiliaryCoverage,
    ...(auxiliaryBuild ? { auxiliaryContent: auxiliaryBuild.content } : {}),
    warnings: Object.freeze(warnings)
  });
  return { status: result.status, result };
}