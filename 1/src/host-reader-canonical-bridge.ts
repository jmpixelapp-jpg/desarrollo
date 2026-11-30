/**
 * Puente de conformidad entre salidas serializables de lectores anfitriones y
 * los adaptadores canónicos de Área 1. No abre archivos, ZIP, XML ni PDF:
 * consume únicamente el texto/metadatos ya entregados por el lector.
 *
 * El mapa byte↔UTF-16 construido aquí corresponde al texto UTF-8 derivado,
 * nunca a bytes originales del EPUB/DOCX/PDF ni a markup del contenedor.
 */
import {
  MAX_TEXT_SOURCE_BYTES,
  MAX_TEXT_SOURCE_UNITS,
  readTextDocument
} from "./text-document-reader.js";
import { segmentTextDocument } from "./structural-segmenter.js";
import {
  buildCanonicalTextDocumentModel,
  type CanonicalTextDocumentModel
} from "./canonical-document-model.js";
import {
  buildCanonicalEpubImport,
  createCanonicalEpubSpineDocumentId,
  MAX_CANONICAL_EPUB_SPINE_DOCUMENTS,
  type CanonicalEpubImportBuildResult
} from "./canonical-epub-adapter.js";
import {
  buildCanonicalDocxImport,
  createCanonicalDocxDocumentId,
  type CanonicalDocxImportBuildResult
} from "./canonical-docx-adapter.js";
import {
  buildCanonicalPdfImport,
  type CanonicalPdfImportBuildResult
} from "./canonical-pdf-adapter.js";
import {
  buildCanonicalBookModel,
  type CanonicalBookModel
} from "./canonical-book-model.js";

export const HOST_READER_CANONICAL_BRIDGE_VERSION = "1.1.0" as const;
export const HOST_READER_CANONICAL_OFFSET_SCOPE = "derived-utf8-text" as const;
export const HOST_READER_CANONICAL_DERIVED_FILE_NAME = "reader-derived.txt" as const;

export interface HostReaderCanonicalIdentity {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
}

export interface HostReaderTextSource {
  /** Shape exposed by the host's TXT/Markdown reader. */
  readonly fileName: string;
  readonly mediaType: "text/plain" | "text/markdown";
  readonly byteLength: number;
  readonly text: string;
}

export interface HostReaderCanonicalDocument {
  readonly schemaVersion: "1.0.0";
  readonly status: "complete" | "partial";
  readonly identity: HostReaderCanonicalIdentity;
  readonly source: {
    readonly fileName: string;
    readonly mediaType: "text/plain" | "text/markdown" |
      "application/epub+zip" |
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document" |
      "application/pdf";
    /** Bytes reported for the original container/file by the host reader. */
    readonly originalByteLength: number;
  };
  readonly document: CanonicalTextDocumentModel;
  readonly offsetMapScope: typeof HOST_READER_CANONICAL_OFFSET_SCOPE;
  readonly warnings: readonly string[];
}

export type HostReaderCanonicalDocumentResult =
  | HostReaderCanonicalDocument
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

interface RecordValue {
  readonly [key: string]: unknown;
}

interface DerivedTextInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly derivedFileName?: string;
}

interface DerivedTextSuccess {
  readonly status: "complete" | "partial";
  readonly model: CanonicalTextDocumentModel;
  readonly warnings: readonly string[];
}

type DerivedTextResult =
  | DerivedTextSuccess
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isSafeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const isNonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function reject(code: string, message: string): { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } } {
  return Object.freeze({ status: "rejected", error: Object.freeze({ code, message }) });
}

function onlyKeys(value: RecordValue, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

function firstIllFormedUtf16(text: string): number | null {
  for (let offset = 0; offset < text.length; offset++) {
    const unit = text.charCodeAt(offset);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(offset + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return offset;
      offset++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return offset;
    }
  }
  return null;
}

/** Measures UTF-8 without allocating the encoded byte array. */
function utf8ByteLength(text: string): number {
  let total = 0;
  for (const character of text) {
    const point = character.codePointAt(0)!;
    total += point <= 0x7f ? 1 : point <= 0x7ff ? 2 : point <= 0xffff ? 3 : 4;
    if (total > MAX_TEXT_SOURCE_BYTES) return total;
  }
  return total;
}

function buildDerivedTextDocument(input: DerivedTextInput): DerivedTextResult {
  if (!isNonempty(input.projectId) || !isNonempty(input.documentId) ||
      !isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string") {
    return reject("invalid-derived-text-identity", "La identidad, revisión o texto derivado no son válidos.");
  }
  if (input.text.length === 0) {
    return reject("empty-derived-text", "El lector no entregó texto lineal para construir el documento canónico.");
  }
  if (input.text.length > MAX_TEXT_SOURCE_UNITS) {
    return reject("derived-text-unit-budget-exceeded", "El texto derivado supera el máximo de unidades UTF-16.");
  }
  const illFormed = firstIllFormedUtf16(input.text);
  if (illFormed !== null) {
    return reject("ill-formed-derived-utf16", "El texto derivado contiene una unidad sustituta UTF-16 aislada en el offset " + illFormed + ".");
  }
  const fileName = input.derivedFileName ?? HOST_READER_CANONICAL_DERIVED_FILE_NAME;
  if (!isNonempty(fileName) || /[\\/\u0000]/u.test(fileName) ||
      !/\.(?:txt|md|markdown)$/iu.test(fileName)) {
    return reject("invalid-derived-file-name", "El nombre del snapshot derivado debe ser un nombre simple .txt/.md/.markdown.");
  }

  const byteLength = utf8ByteLength(input.text);
  if (byteLength < 1 || byteLength > MAX_TEXT_SOURCE_BYTES) {
    return reject("derived-utf8-byte-budget-exceeded", "El texto UTF-8 derivado supera el presupuesto de bytes del paquete.");
  }
  const bytes = new TextEncoder().encode(input.text);
  if (bytes.byteLength !== byteLength) {
    return reject("derived-utf8-length-mismatch", "El runtime produjo una longitud UTF-8 distinta a la medida previamente.");
  }

  const read = readTextDocument({
    fileName,
    bytes,
    encoding: "utf-8",
    maxBytes: MAX_TEXT_SOURCE_BYTES,
    maxTextUnits: MAX_TEXT_SOURCE_UNITS
  });
  if (read.status === "rejected") return reject(read.error.code, read.error.message);

  const segmentation = segmentTextDocument({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    document: read.document
  });
  if (segmentation.status === "rejected") {
    return reject("structural-segmentation-" + segmentation.status, "El texto derivado no pudo segmentarse: " + segmentation.issues.map(issue => issue.code).join(", "));
  }

  const canonical = buildCanonicalTextDocumentModel({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    document: read.document,
    segmentation
  });
  if (canonical.status === "rejected") return reject(canonical.error.code, canonical.error.message);

  const warnings = [
    ...read.warnings,
    "El mapa byte↔UTF-16 corresponde al texto UTF-8 derivado, no a los bytes del archivo original ni al markup ZIP/XML/PDF."
  ];
  return Object.freeze({
    status: canonical.model.status,
    model: canonical.model,
    warnings: Object.freeze(warnings)
  });
}

function validImportIdentity(value: RecordValue, includeBook: boolean): boolean {
  return isNonempty(value.projectId) && isNonempty(value.documentId, 460) &&
    isSafeInteger(value.revision) && value.revision >= 0 &&
    (!includeBook || (isNonempty(value.bookId, 460) &&
      isSafeInteger(value.bookRevision) && value.bookRevision >= 0));
}

/**
 * Turns a decoded host TXT/Markdown output into an Area 1 canonical text model.
 * The original byte count is retained as metadata, but never used to fabricate
 * a byte map: the model's map is explicitly for the UTF-8 derived snapshot.
 */
export function buildCanonicalTextDocumentFromHostReaderOutput(
  input: unknown
): HostReaderCanonicalDocumentResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "source"
  ]) || !validImportIdentity(input, false) || !isRecord(input.source)) {
    return reject("invalid-host-text-reader-input", "La salida TXT/Markdown y su identidad deben ser objetos válidos.");
  }
  const source = input.source;
  if (!onlyKeys(source, ["fileName", "mediaType", "byteLength", "text"]) ||
      !isNonempty(source.fileName, 512) ||
      (source.mediaType !== "text/plain" && source.mediaType !== "text/markdown") ||
      !isSafeInteger(source.byteLength) || source.byteLength < 1 ||
      typeof source.text !== "string") {
    return reject("invalid-host-text-reader-source", "La salida del lector de texto no cumple fileName/mediaType/byteLength/text.");
  }
  const extensionMatches =
    (source.mediaType === "text/plain" && /\.txt$/iu.test(source.fileName)) ||
    (source.mediaType === "text/markdown" && /\.(?:md|markdown)$/iu.test(source.fileName));
  if (!extensionMatches) {
    return reject("host-text-reader-format-mismatch", "La extensión del archivo no coincide con el formato MIME declarado por el lector.");
  }
  const derived = buildDerivedTextDocument({
    projectId: input.projectId as string,
    documentId: input.documentId as string,
    revision: input.revision as number,
    text: source.text,
    derivedFileName: source.mediaType === "text/markdown" ? "reader-derived.md" : "reader-derived.txt"
  });
  if (derived.status === "rejected") return derived;
  return Object.freeze({
    schemaVersion: "1.0.0",
    status: derived.status,
    identity: Object.freeze({
      projectId: input.projectId as string,
      documentId: input.documentId as string,
      revision: input.revision as number
    }),
    source: Object.freeze({
      fileName: source.fileName,
      mediaType: source.mediaType,
      originalByteLength: source.byteLength
    }),
    document: derived.model,
    offsetMapScope: HOST_READER_CANONICAL_OFFSET_SCOPE,
    warnings: derived.warnings
  });
}

/** Consumes the already-decoded EPUB reader output; never reopens the ZIP. */
export function buildCanonicalEpubImportFromHostReader(
  input: unknown
): CanonicalEpubImportBuildResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "bookId", "bookRevision", "source"
  ]) || !validImportIdentity(input, true) || !isRecord(input.source) ||
      !Array.isArray(input.source.chapters) ||
      input.source.chapters.length > MAX_CANONICAL_EPUB_SPINE_DOCUMENTS) {
    return reject("invalid-host-epub-reader-input", "La salida EPUB debe incluir identidad y una lista válida de capítulos lineales.");
  }
  const documents: { readonly spineIndex: number; readonly model: CanonicalTextDocumentModel }[] = [];
  for (const raw of input.source.chapters as readonly unknown[]) {
    if (!isRecord(raw) || !isSafeInteger(raw.spineIndex) || raw.spineIndex < 0 ||
        typeof raw.text !== "string") {
      return reject("invalid-host-epub-chapter", "Un capítulo EPUB no contiene spineIndex y texto válidos.");
    }
    let derivedDocumentId: string;
    try {
      derivedDocumentId = createCanonicalEpubSpineDocumentId(input.documentId as string, raw.spineIndex);
    } catch {
      return reject("invalid-host-epub-spine-identity", "Un índice del spine o la identidad del libro no es válido.");
    }
    const derived = buildDerivedTextDocument({
      projectId: input.projectId as string,
      documentId: derivedDocumentId,
      revision: input.revision as number,
      text: raw.text,
      derivedFileName: "epub-spine-" + raw.spineIndex + ".txt"
    });
    if (derived.status === "rejected") return derived;
    documents.push(Object.freeze({ spineIndex: raw.spineIndex, model: derived.model }));
  }
  return buildCanonicalEpubImport({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    bookId: input.bookId,
    bookRevision: input.bookRevision,
    source: input.source,
    documents: Object.freeze(documents)
  });
}

/** Consumes the decoded WordprocessingML reader output; never reopens DOCX/ZIP. */
export function buildCanonicalDocxImportFromHostReader(
  input: unknown
): CanonicalDocxImportBuildResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "bookId", "bookRevision", "source"
  ]) || !validImportIdentity(input, true) || !isRecord(input.source) ||
      typeof input.source.text !== "string") {
    return reject("invalid-host-docx-reader-input", "La salida DOCX debe incluir identidad y texto lineal.");
  }
  let derivedDocumentId: string;
  try {
    derivedDocumentId = createCanonicalDocxDocumentId(input.documentId as string);
  } catch {
    return reject("invalid-host-docx-document-identity", "La identidad del cuerpo DOCX no es válida.");
  }
  const derived = buildDerivedTextDocument({
    projectId: input.projectId as string,
    documentId: derivedDocumentId,
    revision: input.revision as number,
    text: input.source.text,
    derivedFileName: "docx-body.txt"
  });
  if (derived.status === "rejected") return derived;
  return buildCanonicalDocxImport({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    bookId: input.bookId,
    bookRevision: input.bookRevision,
    source: input.source,
    document: derived.model
  });
}

/** Consumes decoded PDF digital-text output; never reparses the PDF or opens links. */
export function buildCanonicalPdfImportFromHostReader(
  input: unknown
): CanonicalPdfImportBuildResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "bookId", "bookRevision", "source"
  ]) || !validImportIdentity(input, true) || !isRecord(input.source) ||
      typeof input.source.text !== "string") {
    return reject("invalid-host-pdf-reader-input", "La salida PDF debe incluir identidad y texto lineal.");
  }
  const derived = buildDerivedTextDocument({
    projectId: input.projectId as string,
    documentId: input.documentId as string,
    revision: input.revision as number,
    text: input.source.text,
    derivedFileName: "pdf-body.txt"
  });
  if (derived.status === "rejected") return derived;
  return buildCanonicalPdfImport({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    bookId: input.bookId,
    bookRevision: input.bookRevision,
    source: input.source,
    document: derived.model
  });
}


export interface HostReaderCanonicalTextBook {
  readonly schemaVersion: "1.0.0";
  readonly status: "complete" | "partial";
  readonly identity: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly bookId: string;
    readonly bookRevision: number;
  };
  readonly source: HostReaderCanonicalDocument["source"];
  readonly document: CanonicalTextDocumentModel;
  readonly book: CanonicalBookModel;
  readonly offsetMapScope: typeof HOST_READER_CANONICAL_OFFSET_SCOPE;
  readonly warnings: readonly string[];
}

export type HostReaderCanonicalTextBookResult =
  | HostReaderCanonicalTextBook
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

/**
 * Converts a decoded TXT/Markdown host-reader result into both a canonical
 * document and a one-document canonical book. No chapter/part structure is
 * inferred from headings; the reader provides only a linear text source.
 */
export function buildCanonicalTextBookFromHostReaderOutput(
  input: unknown
): HostReaderCanonicalTextBookResult {
  if (!isRecord(input) || !onlyKeys(input, [
    "projectId", "documentId", "revision", "bookId", "bookRevision", "title", "source"
  ]) || !validImportIdentity(input, true) || !isRecord(input.source) ||
      (input.title !== undefined && !isNonempty(input.title, 1024))) {
    return reject("invalid-host-text-book-input", "El libro TXT/Markdown requiere identidad de proyecto, documento y libro válidas.");
  }
  const documentResult = buildCanonicalTextDocumentFromHostReaderOutput({
    projectId: input.projectId,
    documentId: input.documentId,
    revision: input.revision,
    source: input.source
  });
  if (documentResult.status === "rejected") return documentResult;

  const documentTitle = documentResult.source.fileName
    .replace(/\.(?:txt|md|markdown)$/iu, "")
    .trim();
  const bookTitle = input.title === undefined ? documentTitle : (input.title as string).trim();
  const bookResult = buildCanonicalBookModel({
    projectId: input.projectId,
    bookId: input.bookId,
    revision: input.bookRevision,
    ...(bookTitle.length > 0 ? { title: bookTitle } : {}),
    documents: [{
      model: documentResult.document,
      order: 0,
      ...(documentTitle.length > 0 ? { title: documentTitle } : {})
    }],
    containers: []
  });
  if (bookResult.status === "rejected") {
    return reject("canonical-text-book-" + bookResult.error.code, bookResult.error.message);
  }
  return Object.freeze({
    schemaVersion: "1.0.0",
    status: bookResult.status,
    identity: Object.freeze({
      projectId: input.projectId as string,
      documentId: input.documentId as string,
      revision: input.revision as number,
      bookId: input.bookId as string,
      bookRevision: input.bookRevision as number
    }),
    source: documentResult.source,
    document: documentResult.document,
    book: bookResult.model,
    offsetMapScope: HOST_READER_CANONICAL_OFFSET_SCOPE,
    warnings: documentResult.warnings
  });
}
