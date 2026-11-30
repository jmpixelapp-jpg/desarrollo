import {
  buildCanonicalBookModel,
  type CanonicalBookModel
} from "./canonical-book-model.js";
import type { CanonicalTextDocumentModel } from "./canonical-document-model.js";

export const MAX_CANONICAL_PDF_ARCHIVE_BYTES = 20_000_000;
export const MAX_CANONICAL_PDF_TEXT_UNITS = 100_000_000;
export const MAX_CANONICAL_PDF_PAGES = 20_000;
export const MAX_CANONICAL_PDF_TEXT_REFERENCES = 1_000_000;
export const MAX_CANONICAL_PDF_AUXILIARY_BLOCKS = 100_000;
export const MAX_CANONICAL_PDF_AUXILIARY_TEXT_UNITS = 10_000_000;
export const MAX_CANONICAL_PDF_NAVIGATION_REFERENCES = 100_000;
export const MAX_CANONICAL_PDF_OUTLINE_ENTRIES = 100_000;
export const MAX_CANONICAL_PDF_DERIVED_DOCUMENT_BYTES = 64 * 1024 * 1024;
export const MAX_CANONICAL_PDF_DERIVED_TEXT_UNITS = 64 * 1024 * 1024;

export interface CanonicalPdfPage {
  readonly pageNumber: number;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
  readonly text: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly lineCount: number;
  readonly columnEstimate: number;
}

export interface CanonicalPdfTextReference {
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: string;
  readonly pageNumber: number;
  readonly contentObjectNumber: number;
  readonly sourceKind: "page-content" | "form-xobject" | "annotation";
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly fontSize: number;
  readonly lineIndex: number;
  readonly coordinateSpace: "pdf-page-user-space";
}

export interface CanonicalPdfAuxiliaryContent {
  readonly kind: "annotation" | "acroform";
  /** 0 indicates a document-level AcroForm field without a page widget. */
  readonly pageNumber: number;
  readonly text: string;
  /** References are local to this auxiliary text, never to the body document. */
  readonly sourceReferences: readonly CanonicalPdfTextReference[];
}

export interface CanonicalPdfNavigationReference {
  readonly kind: "internal" | "external" | "unresolved";
  readonly pageNumber: number;
  readonly annotationObjectNumber: number;
  readonly rect?: readonly [number, number, number, number];
  readonly targetPageNumber?: number;
  readonly destinationName?: string;
  /** Inert metadata; this adapter never follows or opens the URI. */
  readonly uri?: string;
}

export interface CanonicalPdfOutlineCandidate {
  readonly title: string;
  readonly level: number;
  readonly objectNumber: number;
  readonly parentObjectNumber?: number;
  readonly targetPageNumber?: number;
  readonly destinationName?: string;
  readonly destinationKind: "internal" | "unresolved";
  readonly status: "page-backed-candidate" | "unresolved-candidate";
}

export interface CanonicalPdfTextSource {
  readonly fileName: string;
  readonly mediaType: "application/pdf";
  readonly byteLength: number;
  readonly sourceFormat: "pdf";
  readonly title: string;
  readonly language: string;
  readonly text: string;
  readonly pages: readonly {
    readonly pageNumber: number;
    readonly width: number;
    readonly height: number;
    readonly rotation: number;
    readonly text: string;
    readonly start: number;
    readonly end: number;
    readonly lineCount: number;
    readonly columnEstimate: number;
  }[];
  readonly sourceReferences: readonly {
    readonly start: number;
    readonly end: number;
    readonly pageNumber: number;
    readonly contentObjectNumber: number;
    readonly sourceKind: "page-content" | "form-xobject" | "annotation";
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly fontSize: number;
    readonly lineIndex: number;
  }[];
  readonly auxiliaryContent: readonly {
    readonly kind: "annotation" | "acroform";
    readonly pageNumber: number;
    readonly text: string;
    readonly sourceReferences: readonly {
      readonly start: number;
      readonly end: number;
      readonly pageNumber: number;
      readonly contentObjectNumber: number;
      readonly sourceKind: "page-content" | "form-xobject" | "annotation";
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly fontSize: number;
      readonly lineIndex: number;
    }[];
  }[];
  readonly navigationReferences: readonly {
    readonly kind: "internal" | "external" | "unresolved";
    readonly pageNumber: number;
    readonly annotationObjectNumber: number;
    readonly rect?: readonly [number, number, number, number];
    readonly targetPageNumber?: number;
    readonly destinationName?: string;
    readonly uri?: string;
  }[];
  readonly outline: readonly {
    readonly title: string;
    readonly level: number;
    readonly objectNumber: number;
    readonly parentObjectNumber?: number;
    readonly targetPageNumber?: number;
    readonly destinationName?: string;
    readonly destinationKind: "internal" | "unresolved";
  }[];
  readonly warnings: readonly string[];
  readonly partial: boolean;
  readonly encrypted: false;
  readonly unmappedGlyphs: number;
  readonly unsupportedStreams: number;
}

export interface CanonicalPdfImportInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly bookId: string;
  readonly bookRevision: number;
  /** Output of the existing PDF reader. This adapter does not open or parse the PDF again. */
  readonly source: CanonicalPdfTextSource;
  /** Canonical TXT snapshot of source.text, UTF-8 without BOM. */
  readonly document: CanonicalTextDocumentModel;
}

export interface CanonicalPdfImportResult {
  readonly schemaVersion: "1.0.0";
  readonly status: "complete" | "partial";
  readonly book: CanonicalBookModel;
  readonly document: CanonicalTextDocumentModel;
  readonly source: {
    readonly fileName: string;
    readonly mediaType: "application/pdf";
    readonly byteLength: number;
    readonly sourceFormat: "pdf";
    readonly title: string;
    readonly language: string;
    readonly encrypted: false;
    readonly unmappedGlyphs: number;
    readonly unsupportedStreams: number;
  };
  readonly pages: readonly CanonicalPdfPage[];
  readonly textReferences: readonly CanonicalPdfTextReference[];
  readonly auxiliaryContent: readonly CanonicalPdfAuxiliaryContent[];
  readonly navigationReferences: readonly CanonicalPdfNavigationReference[];
  /** PDF outline entries remain candidates; they are not automatically promoted to chapters. */
  readonly outlineCandidates: readonly CanonicalPdfOutlineCandidate[];
  readonly warnings: readonly string[];
}

export type CanonicalPdfImportBuildResult =
  | { readonly status: "complete" | "partial"; readonly result: CanonicalPdfImportResult }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

type RecordValue = Record<string, unknown>;
const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const validKind = (value: unknown): value is CanonicalPdfTextReference["sourceKind"] =>
  value === "page-content" || value === "form-xobject" || value === "annotation";

function reject(code: string, message: string): CanonicalPdfImportBuildResult {
  return { status: "rejected", error: { code, message } };
}

function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    const unit = text.charCodeAt(index);
    if (unit <= 0x7f) bytes += 1;
    else if (unit <= 0x7ff) bytes += 2;
    else if (unit >= 0xd800 && unit <= 0xdbff) { bytes += 4; index += 1; }
    else bytes += 3;
  }
  return bytes;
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

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function isCanonicalDocumentShape(value: unknown): value is CanonicalTextDocumentModel {
  return isRecord(value) && value.schemaVersion === "1.0.0" && value.contractVersion === "1.0.0" &&
    isRecord(value.identity) && isRecord(value.source) && isRecord(value.source.offsetMap) &&
    isRecord(value.structure) && Array.isArray(value.structure.nodes) &&
    Array.isArray(value.structure.readingOrder) && isRecord(value.integrity) &&
    Array.isArray(value.issues) && isRecord(value.provenance);
}

function validateDocument(input: CanonicalPdfImportInput, source: CanonicalPdfTextSource): boolean {
  const document = input.document;
  if (!isCanonicalDocumentShape(document) || document.status !== "complete" ||
      document.identity.projectId !== input.projectId || document.identity.documentId !== input.documentId ||
      document.identity.revision !== input.revision || document.source.sourceFormat !== "txt" ||
      document.source.encoding !== "utf-8" || document.source.bom !== "none" ||
      document.source.textLengthUtf16 !== source.text.length || document.text !== source.text ||
      document.source.byteLength !== utf8ByteLength(source.text) ||
      document.source.byteLength > MAX_CANONICAL_PDF_DERIVED_DOCUMENT_BYTES ||
      document.text.length > MAX_CANONICAL_PDF_DERIVED_TEXT_UNITS ||
      document.integrity.reconstructionExact !== true || document.integrity.uncoveredUnitsUtf16 !== 0 ||
      document.issues.length > 0 || document.omittedIssues !== 0) return false;
  return true;
}

function validateSourceReference(
  raw: unknown,
  text: string,
  pageByNumber: Map<number, CanonicalPdfPage>,
  previousEndByPage: Map<number, number>
): CanonicalPdfTextReference | null {
  if (!isRecord(raw) || !safeInteger(raw.start) || !safeInteger(raw.end) ||
      !safeInteger(raw.pageNumber) || !safeInteger(raw.contentObjectNumber) || raw.contentObjectNumber < 0 ||
      !validKind(raw.sourceKind) || !finite(raw.x) || !finite(raw.y) || !finite(raw.width) || raw.width < 0 ||
      !finite(raw.height) || raw.height <= 0 || !finite(raw.fontSize) || raw.fontSize < 0 ||
      !safeInteger(raw.lineIndex) || raw.lineIndex < 0) return null;
  const page = pageByNumber.get(raw.pageNumber);
  if (!page || raw.start < page.startUtf16 || raw.end <= raw.start || raw.end > page.endUtf16 ||
      raw.lineIndex >= page.lineCount || splitsSurrogatePair(text, raw.start) ||
      splitsSurrogatePair(text, raw.end)) return null;
  if (raw.start < (previousEndByPage.get(raw.pageNumber) ?? page.startUtf16)) return null;
  const excerpt = text.slice(raw.start, raw.end);
  if (!excerpt) return null;
  previousEndByPage.set(raw.pageNumber, raw.end);
  return Object.freeze({
    startUtf16: raw.start,
    endUtf16: raw.end,
    excerpt,
    pageNumber: raw.pageNumber,
    contentObjectNumber: raw.contentObjectNumber,
    sourceKind: raw.sourceKind,
    x: raw.x,
    y: raw.y,
    width: raw.width,
    height: raw.height,
    fontSize: raw.fontSize,
    lineIndex: raw.lineIndex,
    coordinateSpace: "pdf-page-user-space"
  });
}

function validateAuxiliaryReference(
  raw: unknown,
  text: string,
  pageNumber: number,
  pageCount: number
): CanonicalPdfTextReference | null {
  if (!isRecord(raw) || !safeInteger(raw.start) || !safeInteger(raw.end) ||
      !safeInteger(raw.pageNumber) || raw.pageNumber !== pageNumber || pageNumber < 0 || pageNumber > pageCount ||
      !safeInteger(raw.contentObjectNumber) || raw.contentObjectNumber < 0 || !validKind(raw.sourceKind) ||
      !finite(raw.x) || !finite(raw.y) || !finite(raw.width) || raw.width < 0 ||
      !finite(raw.height) || raw.height <= 0 || !finite(raw.fontSize) || raw.fontSize < 0 ||
      !safeInteger(raw.lineIndex) || raw.lineIndex < 0 || raw.start < 0 || raw.end <= raw.start ||
      raw.end > text.length || splitsSurrogatePair(text, raw.start) || splitsSurrogatePair(text, raw.end)) return null;
  return Object.freeze({
    startUtf16: raw.start,
    endUtf16: raw.end,
    excerpt: text.slice(raw.start, raw.end),
    pageNumber: raw.pageNumber,
    contentObjectNumber: raw.contentObjectNumber,
    sourceKind: raw.sourceKind,
    x: raw.x,
    y: raw.y,
    width: raw.width,
    height: raw.height,
    fontSize: raw.fontSize,
    lineIndex: raw.lineIndex,
    coordinateSpace: "pdf-page-user-space"
  });
}

/** Composes an already-extracted PDF. It never reparses PDF objects or follows PDF links. */
export function buildCanonicalPdfImport(input: unknown): CanonicalPdfImportBuildResult {
  if (!isRecord(input) || !nonempty(input.projectId) || !nonempty(input.documentId) ||
      !safeInteger(input.revision) || input.revision < 0 || !nonempty(input.bookId) ||
      !safeInteger(input.bookRevision) || input.bookRevision < 0) {
    return reject("invalid-pdf-import-identity", "Se requiere proyecto, documento, libro y revisiones válidas.");
  }
  const source = input.source;
  if (!isRecord(source) || !nonempty(source.fileName) || source.sourceFormat !== "pdf" ||
      source.mediaType !== "application/pdf" || !safeInteger(source.byteLength) ||
      source.byteLength < 8 || source.byteLength > MAX_CANONICAL_PDF_ARCHIVE_BYTES ||
      typeof source.title !== "string" || source.title.length > 1024 ||
      typeof source.language !== "string" || source.language.length > 64 ||
      typeof source.text !== "string" || source.text.length < 1 || source.text.length > MAX_CANONICAL_PDF_TEXT_UNITS ||
      hasUnpairedSurrogate(source.text) || source.encrypted !== false || typeof source.partial !== "boolean" ||
      !Array.isArray(source.pages) || source.pages.length < 1 || source.pages.length > MAX_CANONICAL_PDF_PAGES ||
      !Array.isArray(source.sourceReferences) || source.sourceReferences.length > MAX_CANONICAL_PDF_TEXT_REFERENCES ||
      !Array.isArray(source.auxiliaryContent) || source.auxiliaryContent.length > MAX_CANONICAL_PDF_AUXILIARY_BLOCKS ||
      !Array.isArray(source.navigationReferences) || source.navigationReferences.length > MAX_CANONICAL_PDF_NAVIGATION_REFERENCES ||
      !Array.isArray(source.outline) || source.outline.length > MAX_CANONICAL_PDF_OUTLINE_ENTRIES ||
      !Array.isArray(source.warnings) || !safeInteger(source.unmappedGlyphs) || source.unmappedGlyphs < 0 ||
      !safeInteger(source.unsupportedStreams) || source.unsupportedStreams < 0) {
    return reject("invalid-pdf-text-source", "La salida del lector PDF no cumple el esquema o los presupuestos.");
  }
  const text = source.text as string;
  if (text.length > MAX_CANONICAL_PDF_DERIVED_TEXT_UNITS ||
      utf8ByteLength(text) > MAX_CANONICAL_PDF_DERIVED_DOCUMENT_BYTES) {
    return reject("pdf-derived-document-budget-exceeded", "El texto UTF-8 derivado supera el presupuesto del modelo canónico (64 MiB). Divida el PDF por rangos antes de canonizarlo.");
  }
  for (const warning of source.warnings as unknown[]) {
    if (typeof warning !== "string" || warning.length > 4_000) {
      return reject("invalid-pdf-warning", "Una advertencia del lector PDF contiene datos inválidos.");
    }
  }
  const pages: CanonicalPdfPage[] = [];
  const pageByNumber = new Map<number, CanonicalPdfPage>();
  let expectedOffset = 0;
  let seenTextPage = false;
  for (let index = 0; index < source.pages.length; index += 1) {
    const raw = source.pages[index];
    if (!isRecord(raw) || raw.pageNumber !== index + 1 ||
        !finite(raw.width) || raw.width <= 0 || !finite(raw.height) || raw.height <= 0 ||
        !finite(raw.rotation) || typeof raw.text !== "string" || raw.text.length > MAX_CANONICAL_PDF_TEXT_UNITS ||
        !safeInteger(raw.start) || !safeInteger(raw.end) || raw.start < 0 || raw.end < raw.start ||
        raw.end > text.length || !safeInteger(raw.lineCount) || raw.lineCount < 0 ||
        raw.lineCount > 1_000_000 || !safeInteger(raw.columnEstimate) || raw.columnEstimate < 1 || raw.columnEstimate > 100) {
      return reject("invalid-pdf-page", "Una página contiene geometría, orden, texto o rangos inválidos.");
    }
    if (raw.end - raw.start !== raw.text.length || text.slice(raw.start, raw.end) !== raw.text) {
      return reject("pdf-page-text-mismatch", "El texto de una página no coincide con su rango en el texto lineal.");
    }
    if (raw.text.length > 0) {
      if (seenTextPage) expectedOffset += 2;
      if (raw.start !== expectedOffset) return reject("pdf-page-order-gap", "Los rangos de páginas no reconstruyen el texto lineal en orden con separadores exactos.");
      expectedOffset = raw.end;
      seenTextPage = true;
    } else if (raw.start !== expectedOffset || raw.end !== expectedOffset) {
      return reject("pdf-empty-page-offset-mismatch", "Una página vacía debe apuntar al siguiente offset de texto sin inventar contenido.");
    }
    const page: CanonicalPdfPage = Object.freeze({
      pageNumber: raw.pageNumber,
      width: raw.width,
      height: raw.height,
      rotation: raw.rotation,
      text: raw.text,
      startUtf16: raw.start,
      endUtf16: raw.end,
      lineCount: raw.lineCount,
      columnEstimate: raw.columnEstimate
    });
    pages.push(page);
    pageByNumber.set(page.pageNumber, page);
  }
  if (!seenTextPage || expectedOffset !== text.length) {
    return reject("pdf-pages-do-not-cover-text", "Las páginas no cubren exactamente el texto lineal extraído.");
  }

  const previousEndByPage = new Map<number, number>();
  const textReferences: CanonicalPdfTextReference[] = [];
  let previousPageNumber = 0;
  let previousStart = -1;
  for (const raw of source.sourceReferences as unknown[]) {
    const reference = validateSourceReference(raw, text, pageByNumber, previousEndByPage);
    if (!reference || reference.pageNumber < previousPageNumber ||
        (reference.pageNumber === previousPageNumber && reference.startUtf16 < previousStart)) {
      return reject("invalid-pdf-text-reference", "Una referencia de texto está fuera de su página, se solapa o pierde el orden de lectura extraído.");
    }
    textReferences.push(reference);
    previousPageNumber = reference.pageNumber;
    previousStart = reference.startUtf16;
  }

  const auxiliaryContent: CanonicalPdfAuxiliaryContent[] = [];
  let auxiliaryUnits = 0;
  for (const raw of source.auxiliaryContent as unknown[]) {
    if (!isRecord(raw) || (raw.kind !== "annotation" && raw.kind !== "acroform") ||
        !safeInteger(raw.pageNumber) || raw.pageNumber < 0 || raw.pageNumber > pages.length ||
        typeof raw.text !== "string" || raw.text.length === 0 || !Array.isArray(raw.sourceReferences) ||
        raw.sourceReferences.length > MAX_CANONICAL_PDF_TEXT_REFERENCES) {
      return reject("invalid-pdf-auxiliary-content", "Un bloque auxiliar PDF está malformado.");
    }
    auxiliaryUnits += raw.text.length;
    if (auxiliaryUnits > MAX_CANONICAL_PDF_AUXILIARY_TEXT_UNITS) {
      return reject("pdf-auxiliary-budget-exceeded", "El contenido auxiliar supera el presupuesto de texto.");
    }
    const refs: CanonicalPdfTextReference[] = [];
    let end = 0;
    for (const rawReference of raw.sourceReferences as unknown[]) {
      const reference = validateAuxiliaryReference(rawReference, raw.text, raw.pageNumber, pages.length);
      if (!reference || reference.startUtf16 < end) {
        return reject("invalid-pdf-auxiliary-reference", "Una referencia de contenido auxiliar no coincide con su texto local o página.");
      }
      refs.push(reference);
      end = reference.endUtf16;
    }
    auxiliaryContent.push(Object.freeze({
      kind: raw.kind,
      pageNumber: raw.pageNumber,
      text: raw.text,
      sourceReferences: Object.freeze(refs)
    }));
  }

  const navigationReferences: CanonicalPdfNavigationReference[] = [];
  for (const raw of source.navigationReferences as unknown[]) {
    if (!isRecord(raw) ||
        (raw.kind !== "internal" && raw.kind !== "external" && raw.kind !== "unresolved") ||
        !safeInteger(raw.pageNumber) || raw.pageNumber < 1 || raw.pageNumber > pages.length ||
        !safeInteger(raw.annotationObjectNumber) || raw.annotationObjectNumber < 0 ||
        (raw.targetPageNumber !== undefined && (!safeInteger(raw.targetPageNumber) || raw.targetPageNumber < 1 || raw.targetPageNumber > pages.length)) ||
        (raw.destinationName !== undefined && (typeof raw.destinationName !== "string" || raw.destinationName.length > 2_048)) ||
        (raw.uri !== undefined && (typeof raw.uri !== "string" || raw.uri.length > 4_096)) ||
        (raw.rect !== undefined && (!Array.isArray(raw.rect) || raw.rect.length !== 4 || !raw.rect.every(finite))) ||
        (raw.kind === "internal" && raw.targetPageNumber === undefined && !raw.destinationName)) {
      return reject("invalid-pdf-navigation-reference", "Una referencia de navegación PDF está malformada o apunta fuera del documento.");
    }
    navigationReferences.push(Object.freeze({
      kind: raw.kind,
      pageNumber: raw.pageNumber,
      annotationObjectNumber: raw.annotationObjectNumber,
      ...(raw.rect ? { rect: Object.freeze([...raw.rect]) as unknown as readonly [number, number, number, number] } : {}),
      ...(raw.targetPageNumber !== undefined ? { targetPageNumber: raw.targetPageNumber } : {}),
      ...(raw.destinationName !== undefined ? { destinationName: raw.destinationName } : {}),
      ...(raw.uri !== undefined ? { uri: raw.uri } : {})
    }));
  }

  const outlineCandidates: CanonicalPdfOutlineCandidate[] = [];
  const outlineObjectNumbers = new Set<number>();
  const outlineParents = new Map<number, number>();
  for (const raw of source.outline as unknown[]) {
    if (!isRecord(raw) || !nonempty(raw.title, 2_048) || !safeInteger(raw.level) || raw.level < 1 || raw.level > 100 ||
        !safeInteger(raw.objectNumber) || raw.objectNumber < 1 || outlineObjectNumbers.has(raw.objectNumber) ||
        (raw.parentObjectNumber !== undefined && (!safeInteger(raw.parentObjectNumber) || raw.parentObjectNumber < 1)) ||
        (raw.targetPageNumber !== undefined && (!safeInteger(raw.targetPageNumber) || raw.targetPageNumber < 1 || raw.targetPageNumber > pages.length)) ||
        (raw.destinationName !== undefined && (typeof raw.destinationName !== "string" || raw.destinationName.length > 2_048)) ||
        (raw.destinationKind !== "internal" && raw.destinationKind !== "unresolved") ||
        (raw.destinationKind === "internal" && raw.targetPageNumber === undefined && !raw.destinationName)) {
      return reject("invalid-pdf-outline-entry", "Una entrada outline PDF está malformada, duplicada o apunta fuera del documento.");
    }
    outlineObjectNumbers.add(raw.objectNumber);
    if (raw.parentObjectNumber !== undefined) outlineParents.set(raw.objectNumber, raw.parentObjectNumber);
    outlineCandidates.push(Object.freeze({
      title: raw.title,
      level: raw.level,
      objectNumber: raw.objectNumber,
      ...(raw.parentObjectNumber !== undefined ? { parentObjectNumber: raw.parentObjectNumber } : {}),
      ...(raw.targetPageNumber !== undefined ? { targetPageNumber: raw.targetPageNumber } : {}),
      ...(raw.destinationName !== undefined ? { destinationName: raw.destinationName } : {}),
      destinationKind: raw.destinationKind,
      status: raw.destinationKind === "internal" && raw.targetPageNumber !== undefined
        ? "page-backed-candidate" : "unresolved-candidate"
    }));
  }
  for (const [child, parent] of outlineParents) {
    if (!outlineObjectNumbers.has(parent)) return reject("missing-pdf-outline-parent", "Una entrada outline referencia un padre no incluido.");
    const seen = new Set<number>([child]);
    let cursor = parent;
    while (outlineParents.has(cursor)) {
      if (seen.has(cursor)) return reject("pdf-outline-cycle", "El outline PDF contiene un ciclo.");
      seen.add(cursor);
      cursor = outlineParents.get(cursor)!;
    }
    if (seen.has(cursor)) return reject("pdf-outline-cycle", "El outline PDF contiene un ciclo.");
  }

  const warnings = [...source.warnings as string[]];
  if (source.unmappedGlyphs > 0 && !warnings.some(item => item.includes("glifo"))) {
    warnings.push("El lector detectó glifos sin correspondencia Unicode; revisar los caracteres sustituidos.");
  }
  if (source.unsupportedStreams > 0 && !warnings.some(item => item.includes("stream"))) {
    warnings.push("El lector no pudo recuperar uno o más streams PDF.");
  }
  const unresolvedNavigation = navigationReferences.some(reference => reference.kind === "unresolved");
  const partial = source.partial || source.unmappedGlyphs > 0 || source.unsupportedStreams > 0 ||
    unresolvedNavigation || warnings.length > 0 || pages.some(page => page.columnEstimate > 1 || page.rotation % 360 !== 0);
  if (!validateDocument(input as unknown as CanonicalPdfImportInput, source as unknown as CanonicalPdfTextSource)) {
    return reject("invalid-pdf-canonical-document", "El snapshot TXT derivado no coincide exactamente con el texto PDF, la identidad, UTF-8/BOM o los límites canónicos.");
  }
  const document = input.document as unknown as CanonicalTextDocumentModel;
  const title = (source.title as string).trim() || (source.fileName as string);
  const bookDocument = partial && document.status === "complete"
    ? { ...document, status: "partial" as const }
    : document;
  const bookResult = buildCanonicalBookModel({
    projectId: input.projectId,
    bookId: input.bookId,
    revision: input.bookRevision,
    title,
    containers: [],
    documents: [{ model: bookDocument, order: 0, title }]
  });
  if (bookResult.status === "rejected") {
    return reject("pdf-canonical-book-rejected", bookResult.error.message);
  }
  const result: CanonicalPdfImportResult = Object.freeze({
    schemaVersion: "1.0.0",
    status: partial || bookResult.status === "partial" ? "partial" : "complete",
    book: bookResult.model,
    document,
    source: Object.freeze({
      fileName: source.fileName as string,
      mediaType: "application/pdf",
      byteLength: source.byteLength as number,
      sourceFormat: "pdf",
      title,
      language: source.language as string,
      encrypted: false,
      unmappedGlyphs: source.unmappedGlyphs as number,
      unsupportedStreams: source.unsupportedStreams as number
    }),
    pages: Object.freeze(pages),
    textReferences: Object.freeze(textReferences),
    auxiliaryContent: Object.freeze(auxiliaryContent),
    navigationReferences: Object.freeze(navigationReferences),
    outlineCandidates: Object.freeze(outlineCandidates),
    warnings: Object.freeze(warnings)
  });
  return { status: result.status, result };
}