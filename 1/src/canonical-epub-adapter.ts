import {
  buildCanonicalBookModel,
  type CanonicalBookModel
} from "./canonical-book-model.js";
import type { CanonicalTextDocumentModel } from "./canonical-document-model.js";

export const MAX_CANONICAL_EPUB_ARCHIVE_BYTES = 20_000_000;
export const MAX_CANONICAL_EPUB_TEXT_UNITS = 100_000_000;
export const MAX_CANONICAL_EPUB_SPINE_DOCUMENTS = 2_000;
export const MAX_CANONICAL_EPUB_SOURCE_REFERENCES = 250_000;
export const MAX_CANONICAL_EPUB_PAGE_BREAKS = 100_000;

export interface CanonicalEpubSpineChapter {
  readonly spineIndex: number;
  readonly idref: string;
  readonly manifestId: string;
  readonly href: string;
  readonly archivePath: string;
  readonly mediaType: string;
  readonly title: string;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly paragraphCount: number;
}

export interface CanonicalEpubSourceReference {
  readonly start: number;
  readonly end: number;
  readonly archivePath: string;
  readonly spineIndex: number;
  readonly elementId?: string;
  readonly blockKind: string;
  readonly markupStart: number;
  readonly markupEnd: number;
}

export interface CanonicalEpubPageBreak {
  readonly archivePath: string;
  readonly spineIndex: number;
  readonly pageLabel?: string;
  readonly elementId?: string;
  readonly markupOffset: number;
  readonly textOffset: number;
}

export interface CanonicalEpubTextSource {
  readonly fileName: string;
  readonly mediaType: "application/epub+zip";
  readonly byteLength: number;
  readonly sourceFormat: "epub";
  readonly title: string;
  readonly language: string;
  readonly identifier: string;
  readonly text: string;
  readonly chapters: readonly CanonicalEpubSpineChapter[];
  readonly sourceReferences: readonly CanonicalEpubSourceReference[];
  readonly pageBreaks: readonly CanonicalEpubPageBreak[];
  readonly omittedNonlinearSpineItems: number;
}

export interface CanonicalEpubDocumentInput {
  readonly spineIndex: number;
  readonly model: CanonicalTextDocumentModel;
}

export interface CanonicalEpubImportInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly bookId: string;
  readonly bookRevision: number;
  /** Salida del lector EPUB existente; este adaptador no vuelve a abrir ni descomprimir el ZIP. */
  readonly source: CanonicalEpubTextSource;
  /** Un snapshot canónico TXT derivado por cada recurso lineal del spine, en UTF-8. */
  readonly documents: readonly CanonicalEpubDocumentInput[];
}

export interface CanonicalEpubSpineDocument {
  readonly documentId: string;
  readonly spineIndex: number;
  readonly idref: string;
  readonly manifestId: string;
  readonly href: string;
  readonly archivePath: string;
  readonly mediaType: "application/xhtml+xml" | "text/html";
  readonly title: string;
  readonly titleStatus: "matched-in-text" | "metadata-only";
  readonly titleEvidence?: { readonly startUtf16: number; readonly endUtf16: number; readonly excerpt: string };
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly paragraphCount: number;
  readonly textDocumentRootId: string;
  readonly textLengthUtf16: number;
  readonly derivedUtf8ByteLength: number;
}

export interface CanonicalEpubDocumentSourceReference {
  readonly documentId: string;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly archivePath: string;
  readonly spineIndex: number;
  readonly elementId?: string;
  readonly blockKind: string;
  readonly excerpt: string;
  readonly markupStartUtf16: number;
  readonly markupEndUtf16: number;
  readonly markupOffsetUnit: "utf16";
}

export interface CanonicalEpubDocumentPageBreak {
  readonly documentId: string;
  readonly textOffsetUtf16: number;
  readonly archivePath: string;
  readonly spineIndex: number;
  readonly pageLabel?: string;
  readonly elementId?: string;
  readonly markupOffsetUtf16: number;
  readonly markupOffsetUnit: "utf16";
}

export interface CanonicalEpubImportResult {
  readonly schemaVersion: "1.0.0";
  readonly status: "complete" | "partial";
  readonly book: CanonicalBookModel;
  readonly documents: readonly CanonicalTextDocumentModel[];
  readonly spineDocuments: readonly CanonicalEpubSpineDocument[];
  readonly source: {
    readonly fileName: string;
    readonly mediaType: "application/epub+zip";
    readonly byteLength: number;
    readonly sourceFormat: "epub";
    readonly title: string;
    readonly language: string;
    readonly identifier: string;
  };
  readonly sourceReferences: readonly CanonicalEpubDocumentSourceReference[];
  readonly pageBreaks: readonly CanonicalEpubDocumentPageBreak[];
  readonly interChapterSeparators: readonly {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly excerpt: string;
  }[];
  readonly omittedNonlinearSpineItems: number;
  readonly warnings: readonly string[];
}

export type CanonicalEpubImportBuildResult =
  | { readonly status: "complete" | "partial"; readonly result: CanonicalEpubImportResult }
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

function reject(code: string, message: string): CanonicalEpubImportBuildResult {
  return { status: "rejected", error: { code, message } };
}

function utf8ByteLength(text: string): number {
  let bytes = 0;
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    if (unit <= 0x7f) bytes += 1;
    else if (unit <= 0x7ff) bytes += 2;
    else if (unit >= 0xd800 && unit <= 0xdbff) {
      bytes += 4;
      index++;
    } else bytes += 3;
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

export function createCanonicalEpubSpineDocumentId(documentId: string, spineIndex: number): string {
  if (!nonempty(documentId, 460) || !safeInteger(spineIndex) || spineIndex < 0 ||
      spineIndex >= MAX_CANONICAL_EPUB_SPINE_DOCUMENTS) {
    throw new TypeError("La identidad del recurso EPUB del spine no es válida.");
  }
  return `${documentId}:spine:${spineIndex}`;
}

function findWholeLineEvidence(text: string, title: string): { readonly startUtf16: number; readonly endUtf16: number; readonly excerpt: string } | undefined {
  if (!title.trim()) return undefined;
  let start = 0;
  while (start <= text.length) {
    let end = start;
    while (end < text.length && text.charCodeAt(end) !== 10 && text.charCodeAt(end) !== 13) end++;
    if (text.slice(start, end) === title) {
      return Object.freeze({ startUtf16: start, endUtf16: end, excerpt: title });
    }
    if (end >= text.length) break;
    if (text.charCodeAt(end) === 13 && text.charCodeAt(end + 1) === 10) start = end + 2;
    else start = end + 1;
  }
  return undefined;
}

/**
 * Adapta la salida del lector EPUB anfitrión al modelo canónico del área 1.
 * No vuelve a abrir ZIP ni analiza XML: consume los capítulos/spine, referencias
 * y saltos ya obtenidos por el lector existente.
 */
export function buildCanonicalEpubImport(input: unknown): CanonicalEpubImportBuildResult {
  if (!isRecord(input) || !nonempty(input.projectId) || !nonempty(input.documentId, 460) ||
      !safeInteger(input.revision) || input.revision < 0 || !nonempty(input.bookId, 460) ||
      !safeInteger(input.bookRevision) || input.bookRevision < 0) {
    return reject("invalid-epub-import-identity", "Se requiere proyecto, documento, libro y revisiones válidas.");
  }
  const source = input.source;
  if (!isRecord(source) || !nonempty(source.fileName) || source.sourceFormat !== "epub" ||
      source.mediaType !== "application/epub+zip" || !safeInteger(source.byteLength) ||
      source.byteLength < 1 || source.byteLength > MAX_CANONICAL_EPUB_ARCHIVE_BYTES ||
      !nonempty(source.title, 1024) || typeof source.language !== "string" ||
      source.language.length > 64 || typeof source.identifier !== "string" ||
      source.identifier.length > 1024 || typeof source.text !== "string" ||
      source.text.length < 1 || source.text.length > MAX_CANONICAL_EPUB_TEXT_UNITS ||
      hasUnpairedSurrogate(source.text) ||
      !Array.isArray(source.chapters) || source.chapters.length < 1 ||
      source.chapters.length > MAX_CANONICAL_EPUB_SPINE_DOCUMENTS ||
      !Array.isArray(source.sourceReferences) ||
      source.sourceReferences.length > MAX_CANONICAL_EPUB_SOURCE_REFERENCES ||
      !Array.isArray(source.pageBreaks) || source.pageBreaks.length > MAX_CANONICAL_EPUB_PAGE_BREAKS ||
      !safeInteger(source.omittedNonlinearSpineItems) || source.omittedNonlinearSpineItems < 0) {
    return reject("invalid-epub-text-source", "La salida EPUB es inválida o supera los límites del adaptador.");
  }
  if (!Array.isArray(input.documents)) {
    return reject("invalid-epub-document-input", "Los modelos canónicos derivados deben entregarse como arreglo.");
  }
  if (input.documents.length !== source.chapters.length) {
    return reject("epub-document-count-mismatch", "Debe existir exactamente un modelo canónico derivado por recurso lineal del spine.");
  }

  const sourceText = source.text as string;
  const chapters = source.chapters as unknown[];
  const inputDocuments = input.documents as unknown[];
  const documentBySpine = new Map<number, CanonicalTextDocumentModel>();
  for (const raw of inputDocuments) {
    if (!isRecord(raw) || !safeInteger(raw.spineIndex) || raw.spineIndex < 0 ||
        !isCanonicalDocumentShape(raw.model) || documentBySpine.has(raw.spineIndex)) {
      return reject("invalid-epub-document-input", "Cada documento derivado debe indicar un spineIndex único y un modelo canónico.");
    }
    documentBySpine.set(raw.spineIndex, raw.model as unknown as CanonicalTextDocumentModel);
  }

  const documents: CanonicalTextDocumentModel[] = [];
  const spineDocuments: CanonicalEpubSpineDocument[] = [];
  const interChapterSeparators: { startUtf16: number; endUtf16: number; excerpt: string }[] = [];
  const warnings: string[] = [];
  const chapterBySpine = new Map<number, CanonicalEpubSpineDocument>();
  let previousSpineIndex = -1;
  let previousEnd = 0;

  for (const raw of chapters) {
    if (!isRecord(raw) || !safeInteger(raw.spineIndex) || raw.spineIndex < 0 ||
        raw.spineIndex <= previousSpineIndex || !nonempty(raw.idref, 512) ||
        !nonempty(raw.manifestId, 512) || !nonempty(raw.href, 2048) ||
        !nonempty(raw.archivePath, 2048) ||
        (raw.mediaType !== "application/xhtml+xml" && raw.mediaType !== "text/html") ||
        !nonempty(raw.title, 1024) || !safeInteger(raw.start) || !safeInteger(raw.end) ||
        raw.spineIndex >= MAX_CANONICAL_EPUB_SPINE_DOCUMENTS ||
        raw.start < previousEnd || raw.end <= raw.start || raw.end > sourceText.length ||
        typeof raw.text !== "string" || raw.text !== sourceText.slice(raw.start, raw.end) ||
        (raw.start > 0 && splitsSurrogatePair(sourceText, raw.start)) ||
        splitsSurrogatePair(sourceText, raw.end) ||
        !safeInteger(raw.paragraphCount) || raw.paragraphCount < 1 ||
        raw.paragraphCount > MAX_CANONICAL_EPUB_SOURCE_REFERENCES) {
      return reject("invalid-epub-spine-chapter", "Un recurso lineal del spine contiene metadatos, rango u orden inválido.");
    }

    if (previousSpineIndex === -1 && raw.start !== 0) {
      return reject("epub-leading-text-outside-spine", "El texto EPUB contiene un prefijo no asociado a un recurso lineal del spine.");
    }
    if (raw.start > previousEnd) {
      const gap = sourceText.slice(previousEnd, raw.start);
      if (gap !== "\n\n") {
        return reject("unexpected-epub-inter-chapter-gap", "El texto entre recursos EPUB no coincide con el separador generado por el lector; no se omitirá contenido silenciosamente.");
      }
      interChapterSeparators.push(Object.freeze({
        startUtf16: previousEnd,
        endUtf16: raw.start,
        excerpt: gap
      }));
    }

    const documentId = createCanonicalEpubSpineDocumentId(input.documentId as string, raw.spineIndex);
    if (documentId.length > 512) {
      return reject("derived-document-id-too-long", "El identificador derivado del spine supera 512 caracteres.");
    }
    const model = documentBySpine.get(raw.spineIndex);
    if (!model || model.identity.projectId !== input.projectId ||
        model.identity.documentId !== documentId || model.identity.revision !== input.revision ||
        model.source.sourceFormat !== "txt" || model.source.encoding !== "utf-8" || model.source.bom !== "none" ||
        model.text !== raw.text || model.source.textLengthUtf16 !== raw.text.length ||
        model.source.byteLength !== utf8ByteLength(raw.text) ||
        model.source.offsetMap.encoding !== "utf-8" || model.source.offsetMap.bomLength !== 0) {
      return reject("epub-canonical-document-mismatch", "El snapshot canónico no corresponde exactamente al texto ni a la identidad del recurso EPUB.");
    }

    const titleEvidence = findWholeLineEvidence(raw.text as string, raw.title as string);
    const spineDocument: CanonicalEpubSpineDocument = Object.freeze({
      documentId,
      spineIndex: raw.spineIndex,
      idref: raw.idref,
      manifestId: raw.manifestId,
      href: raw.href,
      archivePath: raw.archivePath,
      mediaType: raw.mediaType,
      title: raw.title,
      titleStatus: titleEvidence ? "matched-in-text" : "metadata-only",
      ...(titleEvidence ? { titleEvidence } : {}),
      startUtf16: raw.start,
      endUtf16: raw.end,
      paragraphCount: raw.paragraphCount,
      textDocumentRootId: model.structure.rootId,
      textLengthUtf16: model.source.textLengthUtf16,
      derivedUtf8ByteLength: model.source.byteLength
    });
    documents.push(model);
    spineDocuments.push(spineDocument);
    chapterBySpine.set(raw.spineIndex, spineDocument);
    previousSpineIndex = raw.spineIndex;
    previousEnd = raw.end;
  }
  if (previousEnd !== sourceText.length) {
    return reject("epub-trailing-text-outside-spine", "El texto EPUB contiene un sufijo no asociado a un recurso lineal del spine.");
  }

  const sourceReferences: CanonicalEpubDocumentSourceReference[] = [];
  let previousReferenceSpine = -1;
  let previousReferenceEnd = -1;
  const previousMarkupEndBySpine = new Map<number, number>();
  for (const raw of source.sourceReferences as unknown[]) {
    if (!isRecord(raw) || !safeInteger(raw.start) || !safeInteger(raw.end) ||
        raw.start < 0 || raw.end <= raw.start || raw.end > sourceText.length ||
        !nonempty(raw.archivePath, 2048) || !safeInteger(raw.spineIndex) ||
        !nonempty(raw.blockKind, 64) || !safeInteger(raw.markupStart) ||
        !safeInteger(raw.markupEnd) || raw.markupStart < 0 || raw.markupEnd <= raw.markupStart ||
        (raw.elementId !== undefined && (typeof raw.elementId !== "string" || raw.elementId.length > 512))) {
      return reject("invalid-epub-source-reference", "Una referencia al XHTML original contiene un rango o locator inválido.");
    }
    const chapter = chapterBySpine.get(raw.spineIndex);
    const previousMarkupEnd = previousMarkupEndBySpine.get(raw.spineIndex);
    if (!chapter || raw.spineIndex < previousReferenceSpine ||
        (raw.spineIndex === previousReferenceSpine && raw.start < previousReferenceEnd) ||
        (previousMarkupEnd !== undefined && raw.markupStart < previousMarkupEnd) ||
        chapter.archivePath !== raw.archivePath ||
        raw.start < chapter.startUtf16 || raw.end > chapter.endUtf16 ||
        splitsSurrogatePair(sourceText, raw.start) || splitsSurrogatePair(sourceText, raw.end) ||
        hasUnpairedSurrogate(sourceText.slice(raw.start, raw.end))) {
      return reject("epub-source-reference-outside-spine", "Una referencia de texto no corresponde al recurso del spine indicado.");
    }
    sourceReferences.push(Object.freeze({
      documentId: chapter.documentId,
      startUtf16: raw.start - chapter.startUtf16,
      endUtf16: raw.end - chapter.startUtf16,
      archivePath: raw.archivePath,
      spineIndex: raw.spineIndex,
      ...(raw.elementId !== undefined ? { elementId: raw.elementId as string } : {}),
      blockKind: raw.blockKind,
      excerpt: sourceText.slice(raw.start, raw.end),
      markupStartUtf16: raw.markupStart,
      markupEndUtf16: raw.markupEnd,
      markupOffsetUnit: "utf16"
    }));
    previousReferenceSpine = raw.spineIndex;
    previousReferenceEnd = raw.end;
    previousMarkupEndBySpine.set(raw.spineIndex, raw.markupEnd);
  }

  const pageBreaks: CanonicalEpubDocumentPageBreak[] = [];
  const previousPageOffsetBySpine = new Map<number, number>();
  const previousPageMarkupOffsetBySpine = new Map<number, number>();
  let previousPageSpine = -1;
  for (const raw of source.pageBreaks as unknown[]) {
    if (!isRecord(raw) || !nonempty(raw.archivePath, 2048) || !safeInteger(raw.spineIndex) ||
        !safeInteger(raw.textOffset) || !safeInteger(raw.markupOffset) || raw.markupOffset < 0 ||
        (raw.pageLabel !== undefined && (typeof raw.pageLabel !== "string" || raw.pageLabel.length > 120)) ||
        (raw.elementId !== undefined && (typeof raw.elementId !== "string" || raw.elementId.length > 512))) {
      return reject("invalid-epub-page-break", "Una referencia de salto de página contiene metadatos inválidos.");
    }
    const chapter = chapterBySpine.get(raw.spineIndex);
    const previousPageOffset = previousPageOffsetBySpine.get(raw.spineIndex);
    const previousPageMarkupOffset = previousPageMarkupOffsetBySpine.get(raw.spineIndex);
    if (!chapter || raw.spineIndex < previousPageSpine ||
        (previousPageOffset !== undefined && raw.textOffset < previousPageOffset) ||
        (previousPageMarkupOffset !== undefined && raw.markupOffset < previousPageMarkupOffset) ||
        chapter.archivePath !== raw.archivePath ||
        raw.textOffset < chapter.startUtf16 || raw.textOffset > chapter.endUtf16 ||
        splitsSurrogatePair(sourceText, raw.textOffset)) {
      return reject("epub-page-break-outside-spine", "Un salto de página no corresponde al recurso del spine indicado.");
    }
    pageBreaks.push(Object.freeze({
      documentId: chapter.documentId,
      textOffsetUtf16: raw.textOffset - chapter.startUtf16,
      archivePath: raw.archivePath,
      spineIndex: raw.spineIndex,
      ...(raw.pageLabel !== undefined ? { pageLabel: raw.pageLabel as string } : {}),
      ...(raw.elementId !== undefined ? { elementId: raw.elementId as string } : {}),
      markupOffsetUtf16: raw.markupOffset,
      markupOffsetUnit: "utf16"
    }));
    previousPageSpine = raw.spineIndex;
    previousPageOffsetBySpine.set(raw.spineIndex, raw.textOffset);
    previousPageMarkupOffsetBySpine.set(raw.spineIndex, raw.markupOffset);
  }

  const book = buildCanonicalBookModel({
    projectId: input.projectId,
    bookId: input.bookId,
    revision: input.bookRevision,
    title: source.title,
    containers: [],
    documents: spineDocuments.map((spine, index) => ({
      model: documents[index]!,
      order: spine.spineIndex,
      title: spine.title
    }))
  });
  if (book.status === "rejected") return reject("canonical-epub-book-rejected", book.error.message);

  const status = book.status === "partial" || source.omittedNonlinearSpineItems > 0 ? "partial" : "complete";
  const canonicalBook = status === "partial" && book.model.status !== "partial"
    ? Object.freeze({ ...book.model, status: "partial" as const })
    : book.model;
  if (source.omittedNonlinearSpineItems > 0) {
    warnings.push(`${source.omittedNonlinearSpineItems} recurso(s) no lineales del spine se omitieron conforme a la lectura lineal EPUB.`);
  }
  if (spineDocuments.some(chapter => chapter.titleStatus === "metadata-only")) {
    warnings.push("Algunos títulos del spine no aparecen como línea literal completa; se conservan como metadatos, no como evidencia textual.");
  }
  const result: CanonicalEpubImportResult = Object.freeze({
    schemaVersion: "1.0.0",
    status,
    book: canonicalBook,
    documents: Object.freeze(documents),
    spineDocuments: Object.freeze(spineDocuments),
    source: Object.freeze({
      fileName: source.fileName as string,
      mediaType: "application/epub+zip",
      byteLength: source.byteLength as number,
      sourceFormat: "epub",
      title: source.title as string,
      language: source.language as string,
      identifier: source.identifier as string
    }),
    sourceReferences: Object.freeze(sourceReferences),
    pageBreaks: Object.freeze(pageBreaks),
    interChapterSeparators: Object.freeze(interChapterSeparators),
    omittedNonlinearSpineItems: source.omittedNonlinearSpineItems as number,
    warnings: Object.freeze(warnings)
  });
  return { status, result };
}