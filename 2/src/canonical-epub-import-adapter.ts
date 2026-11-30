import type { EngineLanguage } from "./contracts.js";
import {
  adaptCanonicalBook,
  type CanonicalBookAdapterResult,
  type CanonicalBookAdapterRejection
} from "./canonical-book-adapter.js";
import type { CanonicalDocumentAdapterResult } from "./canonical-document-adapter.js";

export const CANONICAL_EPUB_IMPORT_SCHEMA_VERSION = "1.0.0" as const;
export const CANONICAL_EPUB_IMPORT_ADAPTER_VERSION = "0.1.0";
export const DEFAULT_CANONICAL_EPUB_DOCUMENT_BUDGET = 2_000;
export const MAX_CANONICAL_EPUB_DOCUMENT_BUDGET = 2_000;
export const DEFAULT_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET = 250_000;
export const MAX_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET = 250_000;
export const DEFAULT_CANONICAL_EPUB_PAGE_BREAK_BUDGET = 100_000;
export const MAX_CANONICAL_EPUB_PAGE_BREAK_BUDGET = 100_000;
export const DEFAULT_CANONICAL_EPUB_SEPARATOR_BUDGET = 2_000;
export const MAX_CANONICAL_EPUB_SEPARATOR_BUDGET = 2_000;
export const DEFAULT_CANONICAL_EPUB_TEXT_BUDGET = 25_000_000;
export const MAX_CANONICAL_EPUB_TEXT_BUDGET = 100_000_000;

export interface CanonicalEpubLanguageOverrides {
  readonly [documentId: string]: EngineLanguage;
}

export interface CanonicalEpubImportAdapterInput {
  /** CanonicalEpubImportResult retornado por el adaptador EPUB de Carpeta 1. */
  readonly importResult: unknown;
  /** Overrides explícitos por documento; prevalecen sobre la etiqueta global declarada del EPUB. */
  readonly languagesByDocument?: CanonicalEpubLanguageOverrides;
  readonly maxDocuments?: number;
  readonly maxSourceReferences?: number;
  readonly maxPageBreaks?: number;
  readonly maxSeparators?: number;
  readonly maxTotalTextUnits?: number;
}

export interface CanonicalEpubSourceMetadata {
  readonly fileName: string;
  readonly mediaType: "application/epub+zip";
  readonly byteLength: number;
  readonly sourceFormat: "epub";
  readonly title: string;
  readonly declaredLanguage: string;
  readonly identifier: string;
}

export interface CanonicalEpubAdaptedSpineDocument {
  readonly documentId: string;
  readonly spineIndex: number;
  readonly idref: string;
  readonly manifestId: string;
  readonly href: string;
  readonly archivePath: string;
  readonly mediaType: "application/xhtml+xml" | "text/html";
  readonly title: string;
  readonly titleStatus: "matched-in-text" | "metadata-only";
  readonly titleEvidence?: {
    readonly startUtf16: number;
    readonly endUtf16: number;
    readonly excerpt: string;
  };
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly paragraphCount: number;
  readonly textDocumentRootId: string;
  readonly textLengthUtf16: number;
  readonly derivedUtf8ByteLength: number;
  readonly adapted: CanonicalDocumentAdapterResult;
}

export interface CanonicalEpubAdaptedSourceReference {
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

export interface CanonicalEpubAdaptedPageBreak {
  readonly documentId: string;
  readonly textOffsetUtf16: number;
  readonly archivePath: string;
  readonly spineIndex: number;
  readonly pageLabel?: string;
  readonly elementId?: string;
  readonly markupOffsetUtf16: number;
  readonly markupOffsetUnit: "utf16";
}

export interface CanonicalEpubInterChapterSeparator {
  /** Offset en el texto combinado del lector EPUB; no es un offset de un DocumentSnapshot. */
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: string;
  readonly offsetScope: "combined-epub-text";
}

export interface CanonicalEpubImportAdapterResult {
  readonly status: "complete" | "partial";
  readonly adapterVersion: string;
  readonly canonicalImportSchemaVersion: typeof CANONICAL_EPUB_IMPORT_SCHEMA_VERSION;
  readonly book: CanonicalBookAdapterResult;
  readonly source: CanonicalEpubSourceMetadata;
  readonly spineDocuments: readonly CanonicalEpubAdaptedSpineDocument[];
  readonly sourceReferences: readonly CanonicalEpubAdaptedSourceReference[];
  readonly pageBreaks: readonly CanonicalEpubAdaptedPageBreak[];
  readonly interChapterSeparators: readonly CanonicalEpubInterChapterSeparator[];
  readonly omittedNonlinearSpineItems: number;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
}

export type CanonicalEpubImportAdapterOutcome =
  | CanonicalEpubImportAdapterResult
  | CanonicalBookAdapterRejection;

type RecordValue = Record<string, unknown>;

class EpubAdapterValidationError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "EpubAdapterValidationError";
    this.code = code;
  }
}

function fail(code: string, message: string): never {
  throw new EpubAdapterValidationError(code, message);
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

function requireRecord(value: unknown, code: string, message: string): RecordValue {
  if (!isRecord(value)) fail(code, message);
  return value;
}

function requireArray(value: unknown, code: string, message: string): readonly unknown[] {
  if (!Array.isArray(value)) fail(code, message);
  return value;
}

function safeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value);
}

function nonempty(value: unknown, maximum: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maximum;
}

function validLanguage(value: unknown): value is EngineLanguage {
  return value === "es" || value === "pt" || value === "en" || value === "und";
}

function hasUnpairedSurrogate(text: string): boolean {
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return true;
    }
  }
  return false;
}

function noSplitSurrogate(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return true;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return !(before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff);
}

function readBudget(value: unknown, defaultValue: number, maximum: number, name: string): number {
  const budget = value === undefined ? defaultValue : value;
  if (!safeInteger(budget) || budget < 1 || budget > maximum) {
    fail("invalid-epub-adapter-budget", name + " queda fuera del presupuesto permitido.");
  }
  return budget;
}

function checkArray(values: readonly unknown[], maximum: number, name: string): void {
  if (values.length > maximum) fail("epub-adapter-budget-exceeded", name + " supera el presupuesto; no se truncó.");
  for (let index = 0; index < values.length; index++) {
    const descriptor = Object.getOwnPropertyDescriptor(values, String(index));
    if (!descriptor || !("value" in descriptor)) {
      fail("invalid-epub-adapter-array", name + " contiene una posición vacía o un acceso calculado.");
    }
  }
}

function findWholeLineEvidence(
  text: string,
  title: string
): { readonly startUtf16: number; readonly endUtf16: number } | undefined {
  if (!title.trim()) return undefined;
  let start = 0;
  while (start <= text.length) {
    let end = start;
    while (end < text.length && text.charCodeAt(end) !== 10 && text.charCodeAt(end) !== 13) end++;
    if (text.slice(start, end) === title) return { startUtf16: start, endUtf16: end };
    if (end >= text.length) break;
    if (text.charCodeAt(end) === 13 && text.charCodeAt(end + 1) === 10) start = end + 2;
    else start = end + 1;
  }
  return undefined;
}

function exactLocalEvidence(
  document: CanonicalDocumentAdapterResult,
  start: unknown,
  end: unknown,
  excerpt: unknown,
  allowEmpty = false
): boolean {
  const text = document.snapshot.text;
  return safeInteger(start) && safeInteger(end) &&
    start >= 0 && (allowEmpty ? end >= start : end > start) &&
    end <= text.length && noSplitSurrogate(text, start) &&
    noSplitSurrogate(text, end) && typeof excerpt === "string" &&
    excerpt === text.slice(start, end);
}

function adaptImportResult(input: CanonicalEpubImportAdapterInput): CanonicalEpubImportAdapterResult {
  const result = requireRecord(
    input.importResult,
    "invalid-epub-import-result",
    "La entrada debe ser un CanonicalEpubImportResult serializable de Carpeta 1."
  );
  if (result.schemaVersion !== CANONICAL_EPUB_IMPORT_SCHEMA_VERSION ||
      (result.status !== "complete" && result.status !== "partial")) {
    fail("unsupported-epub-import-schema", "El esquema o estado del resultado EPUB no es compatible.");
  }

  const source = requireRecord(result.source, "invalid-epub-source-metadata", "Los metadatos del EPUB no son válidos.");
  if (!nonempty(source.fileName, 1_024) ||
      source.mediaType !== "application/epub+zip" ||
      source.sourceFormat !== "epub" ||
      !safeInteger(source.byteLength) || source.byteLength < 1 ||
      source.byteLength > 20_000_000 ||
      !nonempty(source.title, 1_024) ||
      typeof source.language !== "string" || source.language.length > 64 ||
      !nonempty(source.identifier, 2_048)) {
    fail("invalid-epub-source-metadata", "La fuente EPUB contiene un nombre, tipo, tamaño, título o identificador inválido.");
  }

  const maxDocuments = readBudget(
    input.maxDocuments,
    DEFAULT_CANONICAL_EPUB_DOCUMENT_BUDGET,
    MAX_CANONICAL_EPUB_DOCUMENT_BUDGET,
    "maxDocuments"
  );
  const maxSourceReferences = readBudget(
    input.maxSourceReferences,
    DEFAULT_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET,
    MAX_CANONICAL_EPUB_SOURCE_REFERENCE_BUDGET,
    "maxSourceReferences"
  );
  const maxPageBreaks = readBudget(
    input.maxPageBreaks,
    DEFAULT_CANONICAL_EPUB_PAGE_BREAK_BUDGET,
    MAX_CANONICAL_EPUB_PAGE_BREAK_BUDGET,
    "maxPageBreaks"
  );
  const maxSeparators = readBudget(
    input.maxSeparators,
    DEFAULT_CANONICAL_EPUB_SEPARATOR_BUDGET,
    MAX_CANONICAL_EPUB_SEPARATOR_BUDGET,
    "maxSeparators"
  );
  const maxTotalTextUnits = readBudget(
    input.maxTotalTextUnits,
    DEFAULT_CANONICAL_EPUB_TEXT_BUDGET,
    MAX_CANONICAL_EPUB_TEXT_BUDGET,
    "maxTotalTextUnits"
  );

  const documents = requireArray(result.documents, "invalid-epub-documents", "Falta la lista de documentos del spine.");
  const spineDocuments = requireArray(result.spineDocuments, "invalid-epub-spine-documents", "Falta la lista de referencias del spine.");
  const sourceReferences = requireArray(result.sourceReferences, "invalid-epub-source-references", "Las referencias XHTML no son válidas.");
  const pageBreaks = requireArray(result.pageBreaks, "invalid-epub-page-breaks", "Los saltos de página no son válidos.");
  const interChapterSeparators = requireArray(result.interChapterSeparators, "invalid-epub-separators", "Los separadores entre capítulos no son válidos.");
  const warningsInput = requireArray(result.warnings, "invalid-epub-warnings", "Las advertencias EPUB no son válidas.");
  checkArray(documents, maxDocuments, "documents");
  checkArray(spineDocuments, maxDocuments, "spineDocuments");
  checkArray(sourceReferences, maxSourceReferences, "sourceReferences");
  checkArray(pageBreaks, maxPageBreaks, "pageBreaks");
  checkArray(interChapterSeparators, maxSeparators, "interChapterSeparators");
  checkArray(warningsInput, 10_000, "warnings");

  if (documents.length < 1 || documents.length !== spineDocuments.length) {
    fail("epub-document-count-mismatch", "Cada documento derivado del spine necesita exactamente una referencia spineDocument.");
  }

  const languageOverrides = input.languagesByDocument === undefined
    ? undefined
    : requireRecord(input.languagesByDocument, "invalid-epub-language-overrides", "languagesByDocument debe ser un objeto plano.");
  const documentEntries: { model: unknown; language: EngineLanguage }[] = [];
  const documentIds = new Set<string>();
  const languageWarnings: string[] = [];
  const declaredLanguage = source.language as string;
  const baseLanguage: EngineLanguage = validLanguage(declaredLanguage) ? declaredLanguage : "und";

  for (let index = 0; index < documents.length; index++) {
    const model = documents[index];
    const document = requireRecord(model, "invalid-epub-document", "Un modelo documental EPUB no es un objeto plano.");
    const identity = requireRecord(document.identity, "invalid-epub-document-identity", "Un modelo documental carece de identidad.");
    if (!nonempty(identity.documentId, 256) || documentIds.has(identity.documentId)) {
      fail("duplicate-or-invalid-epub-document-id", "Los documentos EPUB contienen un ID vacío o duplicado.");
    }
    documentIds.add(identity.documentId);

    let language = baseLanguage;
    if (languageOverrides && Object.prototype.hasOwnProperty.call(languageOverrides, identity.documentId)) {
      const override = languageOverrides[identity.documentId];
      if (!validLanguage(override)) {
        fail("invalid-epub-language-override", "Un override de idioma debe usar es, pt, en o und.");
      }
      language = override;
    } else if (baseLanguage === "und") {
      languageWarnings.push("EPUB: el idioma declarado «" + declaredLanguage + "» no coincide con el contrato lingüístico; se conserva und.");
    }
    documentEntries.push({ model, language });
  }
  if (languageOverrides) {
    for (const key of Object.keys(languageOverrides)) {
      if (!documentIds.has(key)) fail("unknown-epub-language-override", "Se proporcionó idioma para un documento que no pertenece a este EPUB: " + key + ".");
    }
  }

  const book = adaptCanonicalBook({
    model: result.book,
    documents: documentEntries,
    maxDocuments,
    maxTotalTextUnits
  });
  if (book.status === "rejected") {
    fail("invalid-epub-canonical-book-" + book.error.code, book.error.message);
  }

  if (book.title !== source.title) {
    fail("epub-book-title-mismatch", "El título del libro canónico no coincide con los metadatos del importador EPUB.");
  }
  if (result.status === "complete" && (book.status !== "complete" || result.omittedNonlinearSpineItems !== 0)) {
    fail("inconsistent-epub-import-status", "El resultado EPUB declara complete con documentos parciales u omisiones del spine.");
  }
  if (result.status === "partial" && book.status !== "partial") {
    fail("inconsistent-epub-import-status", "El resultado EPUB declara partial pero su libro canónico no conserva ese estado.");
  }

  const adaptedById = new Map(book.documents.map(entry => [entry.adapted.snapshot.documentId, entry.adapted]));
  const normalizedSpine: CanonicalEpubAdaptedSpineDocument[] = [];
  const spineByIndex = new Map<number, CanonicalEpubAdaptedSpineDocument>();
  const spineByDocumentId = new Map<string, CanonicalEpubAdaptedSpineDocument>();
  let previousSpineIndex = -1;
  let previousCombinedEnd = -1;

  for (let index = 0; index < spineDocuments.length; index++) {
    const raw = requireRecord(spineDocuments[index], "invalid-epub-spine-document", "Una entrada spineDocument no es un objeto plano.");
    const adapted = adaptedById.get(String(raw.documentId));
    const bookDocument = book.documents.find(entry =>
      entry.adapted.snapshot.documentId === raw.documentId
    );
    if (!nonempty(raw.documentId, 256) || !adapted || !bookDocument ||
        bookDocument.title !== raw.title ||
        (index === 0 && raw.startUtf16 !== 0) ||
        !safeInteger(raw.spineIndex) || raw.spineIndex < 0 || raw.spineIndex >= 2_000 ||
        raw.spineIndex <= previousSpineIndex ||
        !nonempty(raw.idref, 512) || !nonempty(raw.manifestId, 512) ||
        !nonempty(raw.href, 2_048) || !nonempty(raw.archivePath, 2_048) ||
        (raw.mediaType !== "application/xhtml+xml" && raw.mediaType !== "text/html") ||
        !nonempty(raw.title, 1_024) ||
        (raw.titleStatus !== "matched-in-text" && raw.titleStatus !== "metadata-only") ||
        !safeInteger(raw.startUtf16) || !safeInteger(raw.endUtf16) ||
        raw.startUtf16 < 0 || raw.endUtf16 < raw.startUtf16 ||
        !safeInteger(raw.paragraphCount) || raw.paragraphCount < 1 ||
        raw.paragraphCount > 250_000 ||
        raw.textDocumentRootId !== adapted.structure.rootId ||
        raw.textLengthUtf16 !== adapted.source.textLengthUtf16 ||
        raw.derivedUtf8ByteLength !== adapted.source.byteLength ||
        raw.endUtf16 - raw.startUtf16 !== adapted.source.textLengthUtf16 ||
        raw.startUtf16 < previousCombinedEnd) {
      fail(
        "epub-spine-document-mismatch",
        "Una referencia spineDocument no coincide con el texto documental, el orden o los offsets globales: " +
          JSON.stringify({
            index,
            documentId: raw.documentId,
            bookDocumentTitle: bookDocument?.title,
            title: raw.title,
            spineIndex: raw.spineIndex,
            previousSpineIndex,
            startUtf16: raw.startUtf16,
            endUtf16: raw.endUtf16,
            previousCombinedEnd,
            textDocumentRootId: raw.textDocumentRootId,
            expectedRootId: adapted?.structure.rootId,
            textLengthUtf16: raw.textLengthUtf16,
            expectedTextLengthUtf16: adapted?.source.textLengthUtf16,
            derivedUtf8ByteLength: raw.derivedUtf8ByteLength,
            expectedByteLength: adapted?.source.byteLength
          })
      );
    }
    const wholeLineTitle = findWholeLineEvidence(adapted.snapshot.text, raw.title as string);
    if (raw.titleStatus === "matched-in-text") {
      const evidence = requireRecord(raw.titleEvidence, "invalid-epub-title-evidence", "Un título matched-in-text necesita evidencia literal.");
      if (!wholeLineTitle ||
          evidence.startUtf16 !== wholeLineTitle.startUtf16 ||
          evidence.endUtf16 !== wholeLineTitle.endUtf16 ||
          evidence.excerpt !== raw.title ||
          !exactLocalEvidence(adapted, evidence.startUtf16, evidence.endUtf16, evidence.excerpt)) {
        fail("invalid-epub-title-evidence", "La evidencia del título debe ser la primera coincidencia de línea completa en el texto local del documento.");
      }
    } else if (raw.titleEvidence !== undefined || wholeLineTitle !== undefined) {
      fail("invalid-epub-title-evidence", "Un título metadata-only no puede tener evidencia y no debe existir una línea completa coincidente.");
    }

    const safeSpine: CanonicalEpubAdaptedSpineDocument = Object.freeze({
      documentId: raw.documentId,
      spineIndex: raw.spineIndex,
      idref: raw.idref,
      manifestId: raw.manifestId,
      href: raw.href,
      archivePath: raw.archivePath,
      mediaType: raw.mediaType,
      title: raw.title,
      titleStatus: raw.titleStatus,
      ...(raw.titleEvidence !== undefined ? {
        titleEvidence: Object.freeze({
          startUtf16: (raw.titleEvidence as RecordValue).startUtf16 as number,
          endUtf16: (raw.titleEvidence as RecordValue).endUtf16 as number,
          excerpt: (raw.titleEvidence as RecordValue).excerpt as string
        })
      } : {}),
      startUtf16: raw.startUtf16,
      endUtf16: raw.endUtf16,
      paragraphCount: raw.paragraphCount,
      textDocumentRootId: raw.textDocumentRootId,
      textLengthUtf16: raw.textLengthUtf16,
      derivedUtf8ByteLength: raw.derivedUtf8ByteLength,
      adapted
    });
    normalizedSpine.push(safeSpine);
    spineByIndex.set(safeSpine.spineIndex, safeSpine);
    spineByDocumentId.set(safeSpine.documentId, safeSpine);
    previousSpineIndex = safeSpine.spineIndex;
    previousCombinedEnd = safeSpine.endUtf16;
  }

  if (spineByDocumentId.size !== documents.length ||
      book.documents.some(entry => !spineByDocumentId.has(entry.adapted.snapshot.documentId))) {
    fail("epub-spine-document-set-mismatch", "Los documentos, el spine y el libro no contienen exactamente el mismo conjunto.");
  }
  for (let index = 0; index < book.documents.length; index++) {
    if (book.documents[index]!.adapted.snapshot.documentId !== normalizedSpine[index]!.documentId) {
      fail("epub-book-spine-order-mismatch", "El readingOrder del libro no coincide con el orden del spine.");
    }
  }

  const normalizedReferences: CanonicalEpubAdaptedSourceReference[] = [];
  let previousReferenceSpine = -1;
  const previousReferenceEndBySpine = new Map<number, number>();
  const previousReferenceStartBySpine = new Map<number, number>();
  const previousMarkupEndBySpine = new Map<number, number>();
  for (const value of sourceReferences) {
    const raw = requireRecord(value, "invalid-epub-source-reference", "Una referencia XHTML no es un objeto plano.");
    const spine = spineByIndex.get(raw.spineIndex as number);
    const adapted = spine && adaptedById.get(String(raw.documentId));
    if (!spine || !adapted || raw.documentId !== spine.documentId ||
        !safeInteger(raw.spineIndex) ||
        !safeInteger(raw.startUtf16) || !safeInteger(raw.endUtf16) ||
        !exactLocalEvidence(adapted, raw.startUtf16, raw.endUtf16, raw.excerpt) ||
        raw.archivePath !== spine.archivePath || raw.spineIndex !== spine.spineIndex ||
        !nonempty(raw.blockKind, 64) ||
        !safeInteger(raw.markupStartUtf16) || !safeInteger(raw.markupEndUtf16) ||
        raw.markupStartUtf16 < 0 || raw.markupEndUtf16 <= raw.markupStartUtf16 ||
        raw.markupOffsetUnit !== "utf16" ||
        (raw.elementId !== undefined && (typeof raw.elementId !== "string" || raw.elementId.length > 512)) ||
        raw.spineIndex < previousReferenceSpine ||
        (previousReferenceStartBySpine.has(raw.spineIndex) &&
          raw.startUtf16 < previousReferenceStartBySpine.get(raw.spineIndex)!) ||
        (previousReferenceEndBySpine.has(raw.spineIndex) &&
          raw.startUtf16 < previousReferenceEndBySpine.get(raw.spineIndex)!) ||
        (previousMarkupEndBySpine.has(raw.spineIndex) &&
          raw.markupStartUtf16 < previousMarkupEndBySpine.get(raw.spineIndex)!)) {
      fail("invalid-epub-source-reference", "Una referencia XHTML no coincide con su documento, locator, orden o evidencia textual.");
    }
    normalizedReferences.push(Object.freeze({
      documentId: raw.documentId as string,
      startUtf16: raw.startUtf16 as number,
      endUtf16: raw.endUtf16 as number,
      archivePath: raw.archivePath as string,
      spineIndex: raw.spineIndex as number,
      ...(raw.elementId !== undefined ? { elementId: raw.elementId as string } : {}),
      blockKind: raw.blockKind as string,
      excerpt: raw.excerpt as string,
      markupStartUtf16: raw.markupStartUtf16 as number,
      markupEndUtf16: raw.markupEndUtf16 as number,
      markupOffsetUnit: "utf16"
    }));
    previousReferenceSpine = raw.spineIndex as number;
    previousReferenceStartBySpine.set(raw.spineIndex as number, raw.startUtf16 as number);
    previousReferenceEndBySpine.set(raw.spineIndex as number, raw.endUtf16 as number);
    previousMarkupEndBySpine.set(raw.spineIndex as number, raw.markupEndUtf16 as number);
  }

  const normalizedPageBreaks: CanonicalEpubAdaptedPageBreak[] = [];
  let previousPageSpine = -1;
  const previousPageOffsetBySpine = new Map<number, number>();
  const previousPageMarkupOffsetBySpine = new Map<number, number>();
  for (const value of pageBreaks) {
    const raw = requireRecord(value, "invalid-epub-page-break", "Un salto de página no es un objeto plano.");
    const spine = spineByIndex.get(raw.spineIndex as number);
    const adapted = spine && adaptedById.get(String(raw.documentId));
    if (!spine || !adapted || raw.documentId !== spine.documentId ||
        !safeInteger(raw.spineIndex) ||
        !safeInteger(raw.textOffsetUtf16) || raw.textOffsetUtf16 < 0 ||
        raw.textOffsetUtf16 > adapted.snapshot.text.length ||
        !noSplitSurrogate(adapted.snapshot.text, raw.textOffsetUtf16) ||
        raw.archivePath !== spine.archivePath || raw.spineIndex !== spine.spineIndex ||
        !safeInteger(raw.markupOffsetUtf16) || raw.markupOffsetUtf16 < 0 ||
        raw.markupOffsetUnit !== "utf16" ||
        (raw.pageLabel !== undefined && (typeof raw.pageLabel !== "string" || raw.pageLabel.length > 120)) ||
        (raw.elementId !== undefined && (typeof raw.elementId !== "string" || raw.elementId.length > 512)) ||
        raw.spineIndex < previousPageSpine ||
        (previousPageOffsetBySpine.has(raw.spineIndex) &&
          raw.textOffsetUtf16 < previousPageOffsetBySpine.get(raw.spineIndex)!) ||
        (previousPageMarkupOffsetBySpine.has(raw.spineIndex) &&
          raw.markupOffsetUtf16 < previousPageMarkupOffsetBySpine.get(raw.spineIndex)!)) {
      fail("invalid-epub-page-break", "Un salto de página no coincide con el documento, orden o locator XHTML.");
    }
    normalizedPageBreaks.push(Object.freeze({
      documentId: raw.documentId as string,
      textOffsetUtf16: raw.textOffsetUtf16 as number,
      archivePath: raw.archivePath as string,
      spineIndex: raw.spineIndex as number,
      ...(raw.pageLabel !== undefined ? { pageLabel: raw.pageLabel as string } : {}),
      ...(raw.elementId !== undefined ? { elementId: raw.elementId as string } : {}),
      markupOffsetUtf16: raw.markupOffsetUtf16 as number,
      markupOffsetUnit: "utf16"
    }));
    previousPageSpine = raw.spineIndex as number;
    previousPageOffsetBySpine.set(raw.spineIndex as number, raw.textOffsetUtf16 as number);
    previousPageMarkupOffsetBySpine.set(raw.spineIndex as number, raw.markupOffsetUtf16 as number);
  }

  const normalizedSeparators: CanonicalEpubInterChapterSeparator[] = [];
  let previousSeparatorEnd = -1;
  for (const value of interChapterSeparators) {
    const raw = requireRecord(value, "invalid-epub-separator", "Un separador entre capítulos no es un objeto plano.");
    if (!safeInteger(raw.startUtf16) || !safeInteger(raw.endUtf16) ||
        raw.startUtf16 < 0 || raw.endUtf16 <= raw.startUtf16 ||
        raw.endUtf16 - raw.startUtf16 !== (typeof raw.excerpt === "string" ? raw.excerpt.length : -1) ||
        typeof raw.excerpt !== "string" || raw.excerpt !== "\n\n" ||
        hasUnpairedSurrogate(raw.excerpt) ||
        raw.startUtf16 < previousSeparatorEnd) {
      fail("invalid-epub-separator", "Un separador contiene rangos globales o extracto incoherentes.");
    }
    normalizedSeparators.push(Object.freeze({
      startUtf16: raw.startUtf16,
      endUtf16: raw.endUtf16,
      excerpt: raw.excerpt,
      offsetScope: "combined-epub-text"
    }));
    previousSeparatorEnd = raw.endUtf16;
  }
  for (let index = 1; index < normalizedSpine.length; index++) {
    const previous = normalizedSpine[index - 1]!;
    const current = normalizedSpine[index]!;
    const gapStart = previous.endUtf16;
    const gapEnd = current.startUtf16;
    const separatorsForGap = normalizedSeparators.filter(item =>
      item.startUtf16 === gapStart && item.endUtf16 === gapEnd
    );
    if (gapEnd > gapStart && separatorsForGap.length !== 1) {
      fail("missing-epub-interchapter-separator", "El espacio entre dos recursos del spine no tiene exactamente un separador global asociado.");
    }
    if (gapEnd === gapStart && separatorsForGap.length !== 0) {
      fail("unexpected-epub-interchapter-separator", "Se declaró un separador cuando los rangos globales de los recursos son contiguos.");
    }
  }
  if (normalizedSeparators.some(separator =>
    !normalizedSpine.some((spine, index) =>
      index > 0 && normalizedSpine[index - 1]!.endUtf16 === separator.startUtf16 &&
      spine.startUtf16 === separator.endUtf16
    )
  )) {
    fail("orphaned-epub-interchapter-separator", "Un separador no coincide con la brecha entre dos recursos consecutivos del spine.");
  }

  const omitted = result.omittedNonlinearSpineItems;
  if (!safeInteger(omitted) || omitted < 0 || omitted > 2_000 ||
      (omitted > 0 && result.status !== "partial") ||
      !warningsInput.every(warning => typeof warning === "string" && warning.length <= 2_000)) {
    fail("invalid-epub-omissions", "El contador de recursos no lineales o las advertencias no son válidos.");
  }

  const warnings = [
    ...warningsInput as string[],
    ...book.warnings,
    ...languageWarnings
  ];
  const omissions = [
    ...book.omissions,
    ...(omitted > 0
      ? [omitted + " recurso(s) no lineales del spine se omitieron en Carpeta 1; el esquema no entrega sus documentos a Inteligencia Narrativa."]
      : [])
  ];

  return Object.freeze({
    status: result.status as "complete" | "partial",
    adapterVersion: CANONICAL_EPUB_IMPORT_ADAPTER_VERSION,
    canonicalImportSchemaVersion: CANONICAL_EPUB_IMPORT_SCHEMA_VERSION,
    book,
    source: Object.freeze({
      fileName: source.fileName as string,
      mediaType: "application/epub+zip",
      byteLength: source.byteLength as number,
      sourceFormat: "epub",
      title: source.title as string,
      declaredLanguage,
      identifier: source.identifier as string
    }),
    spineDocuments: Object.freeze(normalizedSpine),
    sourceReferences: Object.freeze(normalizedReferences),
    pageBreaks: Object.freeze(normalizedPageBreaks),
    interChapterSeparators: Object.freeze(normalizedSeparators),
    omittedNonlinearSpineItems: omitted as number,
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions)
  });
}

/**
 * Adapta el resultado íntegro del importador EPUB de Carpeta 1.
 * No abre ZIP/XHTML; verifica los metadatos, el mapa de documentos y las
 * evidencias que Carpeta 1 ya extrajo y vincula a los snapshots derivados.
 */
export function adaptCanonicalEpubImport(
  input: CanonicalEpubImportAdapterInput
): CanonicalEpubImportAdapterOutcome {
  if (!isRecord(input)) {
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({
        code: "invalid-epub-adapter-input",
        message: "La entrada del adaptador EPUB debe ser un objeto plano."
      })
    });
  }
  try {
    return adaptImportResult(input);
  } catch (error) {
    if (error instanceof EpubAdapterValidationError) {
      return Object.freeze({
        status: "rejected",
        error: Object.freeze({ code: error.code, message: error.message })
      });
    }
    return Object.freeze({
      status: "rejected",
      error: Object.freeze({
        code: "invalid-canonical-epub-import",
        message: "No se pudo validar el resultado EPUB recibido."
      })
    });
  }
}
