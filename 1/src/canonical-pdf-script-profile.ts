import type {
  CanonicalPdfImportResult,
  CanonicalPdfPage,
  CanonicalPdfTextReference
} from "./canonical-pdf-adapter.js";
import {
  profileCanonicalDocumentScripts
} from "./canonical-document-script-profile.js";
import {
  MAX_CANONICAL_PDF_ARCHIVE_BYTES,
  MAX_CANONICAL_PDF_AUXILIARY_BLOCKS,
  MAX_CANONICAL_PDF_AUXILIARY_TEXT_UNITS,
  MAX_CANONICAL_PDF_PAGES,
  MAX_CANONICAL_PDF_TEXT_REFERENCES
} from "./canonical-pdf-adapter.js";
import {
  MAX_SCRIPT_PROFILE_TEXT_UNITS,
  profileUnicodeScriptAndDirection
} from "./unicode-script-profile.js";
import type {
  ScriptDirection,
  UnicodeScriptCode,
  ScriptProfileComplete
} from "./unicode-script-profile.js";

export const DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_PAGES = 5_000;
export const MAX_CANONICAL_PDF_SCRIPT_PROFILE_BLOCK_TEXT_UNITS = 256 * 1024;
export const MAX_CANONICAL_PDF_SCRIPT_PROFILE_PAGES = MAX_CANONICAL_PDF_PAGES;
export const DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES = 50_000;
export const MAX_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES = MAX_CANONICAL_PDF_TEXT_REFERENCES;
export const DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT = 10_000;
export const MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT = MAX_CANONICAL_PDF_AUXILIARY_BLOCKS;
export const DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES = 50_000;
export const MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES = MAX_CANONICAL_PDF_TEXT_REFERENCES;
export const DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS = 64 * 1024 * 1024;
export const MAX_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS = 100 * 1024 * 1024;
export const MAX_CANONICAL_PDF_SCRIPT_PROFILE_OMISSIONS = 10_000;

export interface CanonicalPdfScriptProfileLimits {
  readonly maxPages?: number;
  readonly maxReferences?: number;
  readonly maxAuxiliaryContent?: number;
  readonly maxAuxiliaryReferences?: number;
  /** Shared UTF-16 work budget across page, spatial-reference and auxiliary text. */
  readonly maxTotalTextUnits?: number;
}

export interface CanonicalPdfPageScriptProfile {
  readonly pageNumber: number;
  readonly width: number;
  readonly height: number;
  readonly rotation: number;
  readonly lineCount: number;
  readonly columnEstimate: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly textLengthUtf16: number;
  readonly profile: ScriptProfileComplete;
  readonly sourceReferenceCount: number;
  readonly profiledReferenceCount: number;
  readonly omittedReferenceCount: number;
}

export interface CanonicalPdfSpatialReferenceScriptProfile {
  readonly referenceIndex: number;
  readonly pageNumber: number;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: string;
  readonly sourceKind: CanonicalPdfTextReference["sourceKind"];
  readonly contentObjectNumber: number;
  readonly coordinate: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly fontSize: number;
    readonly lineIndex: number;
    readonly coordinateSpace: "pdf-page-user-space";
  };
  readonly profile: ScriptProfileComplete;
}

export interface CanonicalPdfAuxiliaryReferenceScriptProfile {
  readonly auxiliaryIndex: number;
  readonly referenceIndex: number;
  readonly kind: "annotation" | "acroform";
  readonly pageNumber: number;
  /** Offsets are local to the auxiliary block, never to the body document. */
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly excerpt: string;
  readonly sourceKind: CanonicalPdfTextReference["sourceKind"];
  readonly contentObjectNumber: number;
  readonly coordinate: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly fontSize: number;
    readonly lineIndex: number;
    readonly coordinateSpace: "pdf-page-user-space";
  };
  readonly profile: ScriptProfileComplete;
}

export interface CanonicalPdfAuxiliaryContentScriptProfile {
  readonly auxiliaryIndex: number;
  readonly kind: "annotation" | "acroform";
  readonly pageNumber: number;
  readonly textLengthUtf16: number;
  readonly profile: ScriptProfileComplete;
  readonly sourceReferenceCount: number;
  readonly profiledReferenceCount: number;
  readonly omittedReferenceCount: number;
}

export interface CanonicalPdfScriptProfileResult {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-canonical-pdf-pages-and-spatial-text";
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly bookId: string;
    readonly bookRevision: number;
    readonly fileName: string;
    readonly sourceFormat: "pdf";
    readonly canonicalTextFormat: "txt";
    readonly importStatus: "complete" | "partial";
    readonly documentStatus: "complete" | "partial";
    readonly documentTextLengthUtf16: number;
    readonly pageCount: number;
    readonly sourceReferenceCount: number;
    readonly auxiliaryContentCount: number;
    readonly auxiliaryTextUnitsUtf16: number;
    readonly auxiliaryReferenceCount: number;
    readonly auxiliaryReferenceTextUnitsUtf16: number;
    readonly unmappedGlyphs: number;
    readonly unsupportedStreams: number;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "script-profile-does-not-detect-language";
  };
  readonly coverage: {
    readonly sourcePages: number;
    readonly profiledPages: number;
    readonly omittedPages: number;
    readonly pageTextUnitsUtf16: number;
    readonly profiledPageTextUnitsUtf16: number;
    readonly omittedPageTextUnitsUtf16: number;
    readonly unassignedInterPageUnitsUtf16: number;
    readonly sourceSpatialReferences: number;
    readonly profiledSpatialReferences: number;
    readonly omittedSpatialReferences: number;
    readonly spatialReferenceTextUnitsUtf16: number;
    readonly profiledSpatialReferenceTextUnitsUtf16: number;
    readonly omittedSpatialReferenceTextUnitsUtf16: number;
    readonly totalProcessedTextUnitsUtf16: number;
    readonly pageCoverageComplete: boolean;
    readonly spatialReferenceCoverageComplete: boolean;
    readonly sourceExtractionComplete: boolean;
    readonly layoutInterpretationComplete: boolean;
    readonly spatialEvidenceAvailable: boolean;
    readonly spatialEvidenceCoverageComplete: boolean;
    readonly sourceAuxiliaryContents: number;
    readonly profiledAuxiliaryContents: number;
    readonly omittedAuxiliaryContents: number;
    readonly auxiliaryContentTextUnitsUtf16: number;
    readonly profiledAuxiliaryContentTextUnitsUtf16: number;
    readonly omittedAuxiliaryContentTextUnitsUtf16: number;
    readonly sourceAuxiliaryReferences: number;
    readonly profiledAuxiliaryReferences: number;
    readonly omittedAuxiliaryReferences: number;
    readonly auxiliaryReferenceTextUnitsUtf16: number;
    readonly profiledAuxiliaryReferenceTextUnitsUtf16: number;
    readonly omittedAuxiliaryReferenceTextUnitsUtf16: number;
    readonly auxiliaryContentCoverageComplete: boolean;
  };
  readonly writingSystem: {
    readonly status: "single-script" | "mixed-script" | "unclassified" | "no-letters" | "not-profiled" | "coverage-incomplete";
    readonly scripts: readonly {
      readonly code: UnicodeScriptCode;
      readonly count: number;
      readonly direction: ScriptDirection;
    }[];
    readonly unclassifiedLetterCount: number;
    readonly letterCount: number;
    readonly codePointCount: number;
    readonly pagesWithLetters: number;
    readonly pagesWithoutLetters: number;
    readonly coverageComplete: boolean;
  };
  readonly direction: {
    readonly observedFlow: "ltr" | "rtl" | "mixed" | "neutral" | "partially-determined" | "unclassified";
    readonly firstStrong: "ltr" | "rtl" | "none";
    readonly firstStrongScope: "complete-pdf-body" | "profiled-pages-only";
    readonly ltrLetterCount: number;
    readonly rtlLetterCount: number;
    readonly pagesPartiallyDetermined: number;
    readonly pagesUnclassified: number;
    readonly hasUnprocessedPages: boolean;
    readonly limitation: "first-strong-script-heuristic-not-full-bidi";
  };
  readonly pages: readonly CanonicalPdfPageScriptProfile[];
  readonly spatialReferences: readonly CanonicalPdfSpatialReferenceScriptProfile[];
  readonly auxiliaryContent: readonly CanonicalPdfAuxiliaryContentScriptProfile[];
  readonly auxiliaryReferences: readonly CanonicalPdfAuxiliaryReferenceScriptProfile[];
  readonly pageOmissions: readonly {
    readonly pageNumber: number;
    readonly reason: "page-budget-exceeded" | "page-text-exceeds-profile-limit" | "total-text-budget-exceeded" | "page-profile-unavailable";
  }[];
  readonly spatialReferenceOmissions: readonly {
    readonly referenceIndex: number;
    readonly pageNumber: number;
    readonly reason: "parent-page-not-profiled" | "reference-budget-exceeded" | "reference-text-exceeds-profile-limit" | "total-text-budget-exceeded" | "reference-profile-unavailable";
  }[];
  readonly auxiliaryContentOmissions: readonly {
    readonly auxiliaryIndex: number;
    readonly kind: "annotation" | "acroform";
    readonly pageNumber: number;
    readonly reason: "auxiliary-content-budget-exceeded" | "auxiliary-text-exceeds-profile-limit" | "total-text-budget-exceeded" | "auxiliary-profile-unavailable";
  }[];
  readonly auxiliaryReferenceOmissions: readonly {
    readonly auxiliaryIndex: number;
    readonly referenceIndex: number;
    readonly kind: "annotation" | "acroform";
    readonly pageNumber: number;
    readonly reason: "parent-auxiliary-content-not-profiled" | "auxiliary-reference-budget-exceeded" | "reference-text-exceeds-profile-limit" | "total-text-budget-exceeded" | "reference-profile-unavailable";
  }[];
  readonly omittedPageOmissionDetails: number;
  readonly omittedSpatialReferenceOmissionDetails: number;
  readonly omittedAuxiliaryContentOmissionDetails: number;
  readonly omittedAuxiliaryReferenceOmissionDetails: number;
  readonly warnings: readonly string[];
}

export interface CanonicalPdfScriptProfileFailure {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-canonical-pdf-pages-and-spatial-text";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly error: { readonly code: string; readonly message: string };
}

export type CanonicalPdfScriptProfileOutcome =
  | CanonicalPdfScriptProfileResult
  | CanonicalPdfScriptProfileFailure;

type RecordValue = Record<string, unknown>;
type PageOmission = CanonicalPdfScriptProfileResult["pageOmissions"][number];
type ReferenceOmission = CanonicalPdfScriptProfileResult["spatialReferenceOmissions"][number];
type AuxiliaryContentOmission = CanonicalPdfScriptProfileResult["auxiliaryContentOmissions"][number];
type AuxiliaryReferenceOmission = CanonicalPdfScriptProfileResult["auxiliaryReferenceOmissions"][number];

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const finite = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const nonempty = (value: unknown, max = 2048): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string
): CanonicalPdfScriptProfileFailure {
  return {
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-canonical-pdf-pages-and-spatial-text",
    status,
    source: null,
    error: { code, message }
  };
}

function splitsSurrogatePair(text: string, offset: number): boolean {
  if (offset <= 0 || offset >= text.length) return false;
  const before = text.charCodeAt(offset - 1);
  const after = text.charCodeAt(offset);
  return before >= 0xd800 && before <= 0xdbff && after >= 0xdc00 && after <= 0xdfff;
}

function hasIllFormedUtf16(text: string): boolean {
  for (let offset = 0; offset < text.length; offset++) {
    const unit = text.charCodeAt(offset);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = text.charCodeAt(offset + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      offset++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return true;
  }
  return false;
}

interface ValidatedPdfImport {
  readonly result: CanonicalPdfImportResult;
  readonly pageByNumber: ReadonlyMap<number, CanonicalPdfPage>;
  readonly sourceReferenceCounts: ReadonlyMap<number, number>;
}

function validatePdfImport(input: unknown):
  | { readonly ok: true; readonly value: ValidatedPdfImport }
  | { readonly ok: false; readonly code: string; readonly message: string } {
  if (!isRecord(input) || input.schemaVersion !== "1.0.0" ||
      (input.status !== "complete" && input.status !== "partial") ||
      !isRecord(input.source) || input.source.sourceFormat !== "pdf" ||
      input.source.mediaType !== "application/pdf" ||
      !nonempty(input.source.fileName, 1024) ||
      !safeInteger(input.source.byteLength) || input.source.byteLength < 8 ||
      input.source.byteLength > MAX_CANONICAL_PDF_ARCHIVE_BYTES ||
      typeof input.source.title !== "string" || input.source.title.length > 1024 ||
      typeof input.source.language !== "string" || input.source.language.length > 64 ||
      !safeInteger(input.source.unmappedGlyphs) || input.source.unmappedGlyphs < 0 ||
      !safeInteger(input.source.unsupportedStreams) || input.source.unsupportedStreams < 0 ||
      !isRecord(input.document) || !isRecord(input.document.identity) ||
      !isRecord(input.document.source) || !isRecord(input.document.integrity) ||
      !isRecord(input.document.structure) || !isRecord(input.document.provenance) ||
      input.document.schemaVersion !== "1.0.0" || input.document.contractVersion !== "1.0.0" ||
      input.document.engineVersion !== "0.1.0" ||
      (input.document.status !== "complete" && input.document.status !== "partial") ||
      !nonempty(input.document.identity.projectId, 512) ||
      !nonempty(input.document.identity.documentId, 512) ||
      !safeInteger(input.document.identity.revision) || input.document.identity.revision < 0 ||
      !safeInteger(input.document.source.byteLength) || input.document.source.byteLength < 0 ||
      input.document.source.sourceFormat !== "txt" ||
      input.document.source.encoding !== "utf-8" || input.document.source.bom !== "none" ||
      typeof input.document.text !== "string" ||
      input.document.text.length > MAX_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS ||
      hasIllFormedUtf16(input.document.text) ||
      input.document.source.textLengthUtf16 !== input.document.text.length ||
      !isRecord(input.book) || input.book.schemaVersion !== "1.0.0" ||
      input.book.contractVersion !== "1.0.0" || input.book.engineVersion !== "0.1.0" ||
      (input.book.status !== "complete" && input.book.status !== "partial") ||
      !isRecord(input.book.integrity) ||
      !safeInteger(input.book.integrity.documentCount) ||
      input.book.integrity.documentCount !== 1 ||
      !safeInteger(input.book.integrity.nodeCount) ||
      input.book.integrity.nodeCount !== 2 ||
      !isRecord(input.book.identity) ||
      !nonempty(input.book.identity.projectId, 512) ||
      !nonempty(input.book.identity.bookId, 512) ||
      !safeInteger(input.book.identity.revision) || input.book.identity.revision < 0 ||
      !isRecord(input.book.structure) || !Array.isArray(input.book.structure.nodes) ||
      !Array.isArray(input.book.structure.readingOrder) ||
      input.book.structure.readingOrder.length !== 1 ||
      !Array.isArray(input.pages) || input.pages.length < 1 ||
      input.pages.length > MAX_CANONICAL_PDF_PAGES ||
      !Array.isArray(input.textReferences) || input.textReferences.length > MAX_CANONICAL_PDF_TEXT_REFERENCES ||
      !Array.isArray(input.auxiliaryContent) ||
      input.auxiliaryContent.length > MAX_CANONICAL_PDF_AUXILIARY_BLOCKS ||
      !Array.isArray(input.warnings) ||
      input.warnings.length > 10_000 ||
      !Array.isArray(input.book.structure.nodes) ||
      input.book.structure.nodes.length !== 2) {
    return { ok: false, code: "invalid-canonical-pdf-import", message: "La importación PDF no cumple el esquema, identidad o los límites básicos." };
  }

  const result = input as unknown as CanonicalPdfImportResult;
  const { document, book, source } = result;

  const documentStructureAudit = profileCanonicalDocumentScripts(document, {
    maxBlocks: 0,
    maxTotalTextUnits: 0
  });
  if (documentStructureAudit.status === "rejected") {
    return {
      ok: false,
      code: "invalid-canonical-pdf-document-model",
      message: documentStructureAudit.error.message
    };
  }
  if (document.identity.projectId !== book.identity.projectId ||
      document.source.textLengthUtf16 !== document.text.length ||
      source.byteLength < 8 ||
      (result.status === "complete" && (document.status !== "complete" || book.status !== "complete")) ||
      typeof document.integrity.reconstructionExact !== "boolean" ||
      !safeInteger(document.integrity.uncoveredUnitsUtf16) || document.integrity.uncoveredUnitsUtf16 < 0 ||
      !nonempty(document.structure.rootId, 2048)) {
    return { ok: false, code: "pdf-canonical-identity-mismatch", message: "El libro y el documento PDF canónico no son coherentes." };
  }

  const bookRoot = book.structure.nodes[0];
  if (!isRecord(bookRoot) || bookRoot.kind !== "book" || bookRoot.order !== 0 ||
      !nonempty(bookRoot.id, 2048) || bookRoot.parentId !== undefined ||
      !Array.isArray(bookRoot.childIds) || bookRoot.childIds.length !== 1 ||
      typeof bookRoot.childIds[0] !== "string") {
    return { ok: false, code: "invalid-pdf-canonical-book-root", message: "La raíz del libro PDF debe ser el primer nodo sin padre y tener un único documento hijo." };
  }
  const bookDocumentNodes = book.structure.nodes.filter(node =>
    isRecord(node) && node.kind === "document" &&
    isRecord(node.documentRef) &&
    node.documentRef.documentId === document.identity.documentId
  );
  const pdfDocumentNode = bookDocumentNodes[0];
  if (bookDocumentNodes.length !== 1 || book.structure.nodes.length !== 2 ||
      !nonempty(pdfDocumentNode?.id, 2048) ||
      book.structure.readingOrder[0] !== pdfDocumentNode?.id ||
      bookRoot.childIds[0] !== pdfDocumentNode?.id ||
      pdfDocumentNode?.parentId !== bookRoot.id || pdfDocumentNode.order !== 0 ||
      book.integrity.containerCount !== 0 ||
      !safeInteger(book.integrity.completeDocuments) ||
      !safeInteger(book.integrity.partialDocuments) ||
      book.integrity.completeDocuments + book.integrity.partialDocuments !== 1 ||
      book.integrity.completeDocuments !== (pdfDocumentNode.documentRef?.status === "complete" ? 1 : 0) ||
      book.integrity.partialDocuments !== (pdfDocumentNode.documentRef?.status === "partial" ? 1 : 0)) {
    return { ok: false, code: "pdf-book-document-reference-mismatch", message: "El libro debe referenciar exactamente una vez el documento PDF en su orden de lectura y métricas." };
  }
  const documentRef = bookDocumentNodes[0]!.documentRef;
  if (!isRecord(documentRef) ||
      documentRef.revision !== document.identity.revision ||
      documentRef.rootId !== document.structure.rootId ||
      documentRef.schemaVersion !== document.schemaVersion ||
      documentRef.sourceFormat !== document.source.sourceFormat ||
      documentRef.byteLength !== document.source.byteLength ||
      documentRef.textLengthUtf16 !== document.text.length ||
      (documentRef.status !== document.status &&
        !(result.status === "partial" && document.status === "complete" && documentRef.status === "partial"))) {
    return { ok: false, code: "pdf-book-document-reference-mismatch", message: "La referencia documental del libro no coincide con el snapshot PDF adjunto." };
  }

  for (const warning of result.warnings) {
    if (typeof warning !== "string" || warning.length > 4_000) {
      return { ok: false, code: "invalid-pdf-profile-warning", message: "Una advertencia PDF contiene datos inválidos." };
    }
  }

  const text = document.text;
  const pageByNumber = new Map<number, CanonicalPdfPage>();
  let expectedOffset = 0;
  let seenTextPage = false;
  for (let index = 0; index < result.pages.length; index++) {
    const page = result.pages[index]!;
    if (!isRecord(page) || page.pageNumber !== index + 1 ||
        !finite(page.width) || page.width <= 0 ||
        !finite(page.height) || page.height <= 0 ||
        !finite(page.rotation) ||
        typeof page.text !== "string" || page.text.length > MAX_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS ||
        !safeInteger(page.startUtf16) || !safeInteger(page.endUtf16) ||
        page.startUtf16 < 0 || page.endUtf16 < page.startUtf16 ||
        page.endUtf16 > text.length ||
        page.endUtf16 - page.startUtf16 !== page.text.length ||
        text.slice(page.startUtf16, page.endUtf16) !== page.text ||
        splitsSurrogatePair(text, page.startUtf16) ||
        splitsSurrogatePair(text, page.endUtf16) ||
        !safeInteger(page.lineCount) || page.lineCount < 0 ||
        !safeInteger(page.columnEstimate) || page.columnEstimate < 1 || page.columnEstimate > 100) {
      return { ok: false, code: "invalid-canonical-pdf-page", message: "Una página tiene identidad, geometría, texto u offsets UTF-16 inválidos." };
    }
    if (page.text.length > 0) {
      if (seenTextPage) expectedOffset += 2;
      if (page.startUtf16 !== expectedOffset) {
        return { ok: false, code: "pdf-page-text-order-mismatch", message: "Los rangos de páginas no reconstruyen el texto lineal en el orden esperado." };
      }
      expectedOffset = page.endUtf16;
      seenTextPage = true;
    } else if (page.startUtf16 !== expectedOffset || page.endUtf16 !== expectedOffset) {
      return { ok: false, code: "pdf-empty-page-offset-mismatch", message: "Una página vacía debe apuntar al siguiente offset sin inventar texto." };
    }
    pageByNumber.set(page.pageNumber, page as CanonicalPdfPage);
  }
  if (!seenTextPage || expectedOffset !== text.length) {
    return { ok: false, code: "pdf-pages-do-not-cover-canonical-text", message: "Las páginas no cubren el texto canónico completo." };
  }

  let previousPageNumber = 0;
  let previousStart = -1;
  const previousEndByPage = new Map<number, number>();
  const sourceReferenceCounts = new Map<number, number>();
  for (const reference of result.textReferences) {
    if (!isRecord(reference) ||
        !safeInteger(reference.startUtf16) || !safeInteger(reference.endUtf16) ||
        reference.startUtf16 < 0 || reference.endUtf16 <= reference.startUtf16 ||
        reference.endUtf16 > text.length ||
        splitsSurrogatePair(text, reference.startUtf16) ||
        splitsSurrogatePair(text, reference.endUtf16) ||
        !safeInteger(reference.pageNumber) ||
        !safeInteger(reference.contentObjectNumber) || reference.contentObjectNumber < 0 ||
        (reference.sourceKind !== "page-content" && reference.sourceKind !== "form-xobject" && reference.sourceKind !== "annotation") ||
        !finite(reference.x) || !finite(reference.y) ||
        !finite(reference.width) || reference.width < 0 ||
        !finite(reference.height) || reference.height <= 0 ||
        !finite(reference.fontSize) || reference.fontSize < 0 ||
        !safeInteger(reference.lineIndex) || reference.lineIndex < 0 ||
        reference.coordinateSpace !== "pdf-page-user-space" ||
        typeof reference.excerpt !== "string") {
      return { ok: false, code: "invalid-canonical-pdf-spatial-reference", message: "Una referencia espacial tiene campos inválidos." };
    }
    const page = pageByNumber.get(reference.pageNumber);
    if (!page || reference.startUtf16 < page.startUtf16 || reference.endUtf16 > page.endUtf16 ||
        reference.lineIndex >= page.lineCount ||
        reference.excerpt !== text.slice(reference.startUtf16, reference.endUtf16) ||
        reference.startUtf16 < (previousEndByPage.get(reference.pageNumber) ?? page.startUtf16) ||
        reference.pageNumber < previousPageNumber ||
        (reference.pageNumber === previousPageNumber && reference.startUtf16 < previousStart)) {
      return { ok: false, code: "canonical-pdf-spatial-reference-mismatch", message: "Una referencia espacial no coincide con el texto, la página o el orden de lectura." };
    }
    previousEndByPage.set(reference.pageNumber, reference.endUtf16);
    sourceReferenceCounts.set(reference.pageNumber, (sourceReferenceCounts.get(reference.pageNumber) ?? 0) + 1);
    previousPageNumber = reference.pageNumber;
    previousStart = reference.startUtf16;
  }

  let auxiliaryTextUnits = 0;
  let auxiliaryReferenceCount = 0;
  for (const item of result.auxiliaryContent) {
    if (!isRecord(item) || (item.kind !== "annotation" && item.kind !== "acroform") ||
        !safeInteger(item.pageNumber) || item.pageNumber < 0 || item.pageNumber > result.pages.length ||
        typeof item.text !== "string" || hasIllFormedUtf16(item.text) ||
        !Array.isArray(item.sourceReferences)) {
      return { ok: false, code: "invalid-pdf-auxiliary-scope", message: "El contenido auxiliar tiene un ámbito de página u offsets inválidos." };
    }
    auxiliaryTextUnits += item.text.length;
    if (auxiliaryTextUnits > MAX_CANONICAL_PDF_AUXILIARY_TEXT_UNITS) {
      return { ok: false, code: "pdf-auxiliary-profile-budget-exceeded", message: "El contenido auxiliar excede el presupuesto de validación." };
    }
    let previousEnd = 0;
    for (const reference of item.sourceReferences) {
      auxiliaryReferenceCount++;
      if (auxiliaryReferenceCount > MAX_CANONICAL_PDF_TEXT_REFERENCES ||
          !isRecord(reference) || reference.pageNumber !== item.pageNumber ||
          !safeInteger(reference.startUtf16) || !safeInteger(reference.endUtf16) ||
          reference.startUtf16 < previousEnd || reference.endUtf16 <= reference.startUtf16 ||
          reference.endUtf16 > item.text.length ||
          splitsSurrogatePair(item.text, reference.startUtf16) ||
          splitsSurrogatePair(item.text, reference.endUtf16) ||
          !safeInteger(reference.contentObjectNumber) || reference.contentObjectNumber < 0 ||
          (reference.sourceKind !== "page-content" && reference.sourceKind !== "form-xobject" && reference.sourceKind !== "annotation") ||
          !finite(reference.x) || !finite(reference.y) ||
          !finite(reference.width) || reference.width < 0 ||
          !finite(reference.height) || reference.height <= 0 ||
          !finite(reference.fontSize) || reference.fontSize < 0 ||
          !safeInteger(reference.lineIndex) || reference.lineIndex < 0 ||
          reference.coordinateSpace !== "pdf-page-user-space" ||
          typeof reference.excerpt !== "string" ||
          reference.excerpt !== item.text.slice(reference.startUtf16, reference.endUtf16)) {
        return { ok: false, code: "invalid-pdf-auxiliary-reference", message: "Una referencia auxiliar no coincide con su texto local o geometría." };
      }
      previousEnd = reference.endUtf16;
    }
  }

  return { ok: true, value: { result, pageByNumber, sourceReferenceCounts } };
}

function resolveLimits(input: unknown):
  | {
      readonly ok: true;
      readonly maxPages: number;
      readonly maxReferences: number;
      readonly maxAuxiliaryContent: number;
      readonly maxAuxiliaryReferences: number;
      readonly maxTotalTextUnits: number;
    }
  | { readonly ok: false } {
  if (input === undefined) {
    return {
      ok: true,
      maxPages: DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_PAGES,
      maxReferences: DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES,
      maxAuxiliaryContent: DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT,
      maxAuxiliaryReferences: DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES,
      maxTotalTextUnits: DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS
    };
  }
  if (!isRecord(input)) return { ok: false };
  const maxPages = input.maxPages === undefined ? DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_PAGES : input.maxPages;
  const maxReferences = input.maxReferences === undefined ? DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES : input.maxReferences;
  const maxAuxiliaryContent = input.maxAuxiliaryContent === undefined
    ? DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT : input.maxAuxiliaryContent;
  const maxAuxiliaryReferences = input.maxAuxiliaryReferences === undefined
    ? DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES : input.maxAuxiliaryReferences;
  const maxTotalTextUnits = input.maxTotalTextUnits === undefined ? DEFAULT_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS : input.maxTotalTextUnits;
  if (!safeInteger(maxPages) || maxPages < 0 || maxPages > MAX_CANONICAL_PDF_SCRIPT_PROFILE_PAGES ||
      !safeInteger(maxReferences) || maxReferences < 0 || maxReferences > MAX_CANONICAL_PDF_SCRIPT_PROFILE_REFERENCES ||
      !safeInteger(maxAuxiliaryContent) || maxAuxiliaryContent < 0 || maxAuxiliaryContent > MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_CONTENT ||
      !safeInteger(maxAuxiliaryReferences) || maxAuxiliaryReferences < 0 || maxAuxiliaryReferences > MAX_CANONICAL_PDF_SCRIPT_PROFILE_AUXILIARY_REFERENCES ||
      !safeInteger(maxTotalTextUnits) || maxTotalTextUnits < 0 || maxTotalTextUnits > MAX_CANONICAL_PDF_SCRIPT_PROFILE_TEXT_UNITS) {
    return { ok: false };
  }
  return { ok: true, maxPages, maxReferences, maxAuxiliaryContent, maxAuxiliaryReferences, maxTotalTextUnits };
}

export function profileCanonicalPdfPagesAndSpatialText(
  input: unknown,
  limits?: CanonicalPdfScriptProfileLimits
): CanonicalPdfScriptProfileOutcome {
  const validated = validatePdfImport(input);
  if (!validated.ok) return failure("rejected", validated.code, validated.message);
  const resolved = resolveLimits(limits);
  if (!resolved.ok) {
    return failure("rejected", "invalid-pdf-script-profile-limits", "Los límites deben ser enteros no negativos y no superar los máximos.");
  }

  const { result, sourceReferenceCounts } = validated.value;
  const document = result.document;
  const pageProfiles: CanonicalPdfPageScriptProfile[] = [];
  const spatialProfiles: CanonicalPdfSpatialReferenceScriptProfile[] = [];
  const auxiliaryProfiles: CanonicalPdfAuxiliaryContentScriptProfile[] = [];
  const auxiliaryReferenceProfiles: CanonicalPdfAuxiliaryReferenceScriptProfile[] = [];
  const pageOmissions: PageOmission[] = [];
  const spatialReferenceOmissions: ReferenceOmission[] = [];
  const auxiliaryContentOmissions: AuxiliaryContentOmission[] = [];
  const auxiliaryReferenceOmissions: AuxiliaryReferenceOmission[] = [];
  let omittedPageOmissionDetails = 0;
  let omittedSpatialReferenceOmissionDetails = 0;
  let omittedAuxiliaryContentOmissionDetails = 0;
  let omittedAuxiliaryReferenceOmissionDetails = 0;
  let attemptedPages = 0;
  let attemptedReferences = 0;
  let attemptedAuxiliaryContent = 0;
  let attemptedAuxiliaryReferences = 0;
  let omittedPages = 0;
  let omittedReferences = 0;
  let omittedAuxiliaryContents = 0;
  let omittedAuxiliaryReferences = 0;
  let pageTextUnitsUtf16 = 0;
  let profiledPageTextUnitsUtf16 = 0;
  let omittedPageTextUnitsUtf16 = 0;
  let spatialReferenceTextUnitsUtf16 = 0;
  let profiledSpatialReferenceTextUnitsUtf16 = 0;
  let omittedSpatialReferenceTextUnitsUtf16 = 0;
  let auxiliaryContentTextUnitsUtf16 = 0;
  let profiledAuxiliaryContentTextUnitsUtf16 = 0;
  let omittedAuxiliaryContentTextUnitsUtf16 = 0;
  let auxiliaryReferenceTextUnitsUtf16 = 0;
  let profiledAuxiliaryReferenceTextUnitsUtf16 = 0;
  let omittedAuxiliaryReferenceTextUnitsUtf16 = 0;
  let totalProcessedTextUnitsUtf16 = 0;
  let letterCount = 0;
  let unclassifiedLetterCount = 0;
  let codePointCount = 0;
  let ltrLetterCount = 0;
  let rtlLetterCount = 0;
  let pagesWithLetters = 0;
  let pagesWithoutLetters = 0;
  let pagesPartiallyDetermined = 0;
  let pagesUnclassified = 0;
  let firstStrong: "ltr" | "rtl" | "none" = "none";
  const scriptCounts = new Map<UnicodeScriptCode, { count: number; direction: ScriptDirection }>();
  const profiledPageNumbers = new Set<number>();
  let remainingTextUnits = resolved.maxTotalTextUnits;

  const addPageOmission = (pageNumber: number, reason: PageOmission["reason"]) => {
    omittedPages++;
    if (pageOmissions.length < MAX_CANONICAL_PDF_SCRIPT_PROFILE_OMISSIONS) {
      pageOmissions.push(Object.freeze({ pageNumber, reason }));
    } else omittedPageOmissionDetails++;
  };
  const addReferenceOmission = (
    referenceIndex: number,
    pageNumber: number,
    reason: ReferenceOmission["reason"],
    units: number
  ) => {
    omittedReferences++;
    omittedSpatialReferenceTextUnitsUtf16 += units;
    if (spatialReferenceOmissions.length < MAX_CANONICAL_PDF_SCRIPT_PROFILE_OMISSIONS) {
      spatialReferenceOmissions.push(Object.freeze({ referenceIndex, pageNumber, reason }));
    } else omittedSpatialReferenceOmissionDetails++;
  };
  const addAuxiliaryContentOmission = (
    auxiliaryIndex: number, kind: "annotation" | "acroform", pageNumber: number,
    reason: AuxiliaryContentOmission["reason"], units: number
  ) => {
    omittedAuxiliaryContents++;
    omittedAuxiliaryContentTextUnitsUtf16 += units;
    if (auxiliaryContentOmissions.length < MAX_CANONICAL_PDF_SCRIPT_PROFILE_OMISSIONS) {
      auxiliaryContentOmissions.push(Object.freeze({ auxiliaryIndex, kind, pageNumber, reason }));
    } else omittedAuxiliaryContentOmissionDetails++;
  };
  const addAuxiliaryReferenceOmission = (
    auxiliaryIndex: number, referenceIndex: number, kind: "annotation" | "acroform",
    pageNumber: number, reason: AuxiliaryReferenceOmission["reason"], units: number
  ) => {
    omittedAuxiliaryReferences++;
    omittedAuxiliaryReferenceTextUnitsUtf16 += units;
    if (auxiliaryReferenceOmissions.length < MAX_CANONICAL_PDF_SCRIPT_PROFILE_OMISSIONS) {
      auxiliaryReferenceOmissions.push(Object.freeze({ auxiliaryIndex, referenceIndex, kind, pageNumber, reason }));
    } else omittedAuxiliaryReferenceOmissionDetails++;
  };

  for (const page of result.pages) pageTextUnitsUtf16 += page.text.length;
  for (const reference of result.textReferences) spatialReferenceTextUnitsUtf16 += reference.excerpt.length;
  for (const item of result.auxiliaryContent) {
    auxiliaryContentTextUnitsUtf16 += item.text.length;
    for (const reference of item.sourceReferences) auxiliaryReferenceTextUnitsUtf16 += reference.excerpt.length;
  }

  for (let pageIndex = 0; pageIndex < result.pages.length; pageIndex++) {
    const page = result.pages[pageIndex]!;
    let omissionReason: PageOmission["reason"] | null = null;
    if (attemptedPages >= resolved.maxPages) omissionReason = "page-budget-exceeded";
    else {
      attemptedPages++;
      if (page.text.length > MAX_CANONICAL_PDF_SCRIPT_PROFILE_BLOCK_TEXT_UNITS) omissionReason = "page-text-exceeds-profile-limit";
      else if (page.text.length > remainingTextUnits) omissionReason = "total-text-budget-exceeded";
    }
    if (omissionReason !== null) {
      addPageOmission(page.pageNumber, omissionReason);
      omittedPageTextUnitsUtf16 += page.text.length;
      continue;
    }

    const profile = profileUnicodeScriptAndDirection({
      projectId: document.identity.projectId,
      documentId: document.identity.documentId,
      revision: document.identity.revision,
      blockId: "pdf-page/" + document.identity.documentId.length + ":" + document.identity.documentId +
        "/r" + document.identity.revision + "/p" + page.pageNumber,
      startUtf16: page.startUtf16,
      documentTextLengthUtf16: document.text.length,
      text: page.text
    });
    if (profile.status !== "complete") {
      addPageOmission(page.pageNumber, "page-profile-unavailable");
      omittedPageTextUnitsUtf16 += page.text.length;
      continue;
    }

    pageProfiles.push(Object.freeze({
      pageNumber: page.pageNumber,
      width: page.width,
      height: page.height,
      rotation: page.rotation,
      lineCount: page.lineCount,
      columnEstimate: page.columnEstimate,
      startUtf16: page.startUtf16,
      endUtf16: page.endUtf16,
      textLengthUtf16: page.text.length,
      profile,
      sourceReferenceCount: sourceReferenceCounts.get(page.pageNumber) ?? 0,
      profiledReferenceCount: 0,
      omittedReferenceCount: 0
    }));
    profiledPageNumbers.add(page.pageNumber);
    profiledPageTextUnitsUtf16 += page.text.length;
    totalProcessedTextUnitsUtf16 += page.text.length;
    remainingTextUnits -= page.text.length;
    letterCount += profile.writingSystem.letterCount;
    unclassifiedLetterCount += profile.writingSystem.unclassifiedLetterCount;
    codePointCount += profile.writingSystem.codePointCount;
    ltrLetterCount += profile.direction.ltrLetterCount;
    rtlLetterCount += profile.direction.rtlLetterCount;
    if (profile.writingSystem.letterCount > 0) pagesWithLetters++;
    else pagesWithoutLetters++;
    if (profile.direction.flow === "partially-determined") pagesPartiallyDetermined++;
    if (profile.direction.flow === "unclassified") pagesUnclassified++;
    if (firstStrong === "none" && profile.direction.firstStrong !== "none") firstStrong = profile.direction.firstStrong;
    for (const script of profile.writingSystem.scripts) {
      const current = scriptCounts.get(script.code);
      if (current) current.count += script.count;
      else scriptCounts.set(script.code, { count: script.count, direction: script.direction });
    }
  }

  const pageReferenceProfiles = new Map<number, { profiled: number; omitted: number }>();
  const referencePageOmitted = new Set<number>();
  for (const page of result.pages) {
    if (!profiledPageNumbers.has(page.pageNumber)) referencePageOmitted.add(page.pageNumber);
  }

  for (let referenceIndex = 0; referenceIndex < result.textReferences.length; referenceIndex++) {
    const reference = result.textReferences[referenceIndex]!;
    let reason: ReferenceOmission["reason"] | null = null;
    if (referencePageOmitted.has(reference.pageNumber)) reason = "parent-page-not-profiled";
    else if (attemptedReferences >= resolved.maxReferences) reason = "reference-budget-exceeded";
    else {
      attemptedReferences++;
      if (reference.excerpt.length > MAX_CANONICAL_PDF_SCRIPT_PROFILE_BLOCK_TEXT_UNITS) reason = "reference-text-exceeds-profile-limit";
      else if (reference.excerpt.length > remainingTextUnits) reason = "total-text-budget-exceeded";
    }
    if (reason !== null) {
      addReferenceOmission(referenceIndex, reference.pageNumber, reason, reference.excerpt.length);
      const count = pageReferenceProfiles.get(reference.pageNumber) ?? { profiled: 0, omitted: 0 };
      count.omitted++;
      pageReferenceProfiles.set(reference.pageNumber, count);
      continue;
    }

    const profile = profileUnicodeScriptAndDirection({
      projectId: document.identity.projectId,
      documentId: document.identity.documentId,
      revision: document.identity.revision,
      blockId: "pdf-reference/" + document.identity.documentId.length + ":" + document.identity.documentId +
        "/r" + document.identity.revision + "/p" + reference.pageNumber + "/i" + referenceIndex,
      startUtf16: reference.startUtf16,
      documentTextLengthUtf16: document.text.length,
      text: reference.excerpt
    });
    if (profile.status !== "complete") {
      addReferenceOmission(referenceIndex, reference.pageNumber, "reference-profile-unavailable", reference.excerpt.length);
      const count = pageReferenceProfiles.get(reference.pageNumber) ?? { profiled: 0, omitted: 0 };
      count.omitted++;
      pageReferenceProfiles.set(reference.pageNumber, count);
      continue;
    }

    spatialProfiles.push(Object.freeze({
      referenceIndex,
      pageNumber: reference.pageNumber,
      startUtf16: reference.startUtf16,
      endUtf16: reference.endUtf16,
      excerpt: reference.excerpt,
      sourceKind: reference.sourceKind,
      contentObjectNumber: reference.contentObjectNumber,
      coordinate: Object.freeze({
        x: reference.x,
        y: reference.y,
        width: reference.width,
        height: reference.height,
        fontSize: reference.fontSize,
        lineIndex: reference.lineIndex,
        coordinateSpace: reference.coordinateSpace
      }),
      profile
    }));
    profiledSpatialReferenceTextUnitsUtf16 += reference.excerpt.length;
    totalProcessedTextUnitsUtf16 += reference.excerpt.length;
    remainingTextUnits -= reference.excerpt.length;
    const count = pageReferenceProfiles.get(reference.pageNumber) ?? { profiled: 0, omitted: 0 };
    count.profiled++;
    pageReferenceProfiles.set(reference.pageNumber, count);
  }

  for (let auxiliaryIndex = 0; auxiliaryIndex < result.auxiliaryContent.length; auxiliaryIndex++) {
    const item = result.auxiliaryContent[auxiliaryIndex]!;
    let omissionReason: AuxiliaryContentOmission["reason"] | null = null;
    if (attemptedAuxiliaryContent >= resolved.maxAuxiliaryContent) {
      omissionReason = "auxiliary-content-budget-exceeded";
    } else {
      attemptedAuxiliaryContent++;
      if (item.text.length > MAX_CANONICAL_PDF_SCRIPT_PROFILE_BLOCK_TEXT_UNITS) omissionReason = "auxiliary-text-exceeds-profile-limit";
      else if (item.text.length > remainingTextUnits) omissionReason = "total-text-budget-exceeded";
    }
    if (omissionReason !== null) {
      addAuxiliaryContentOmission(auxiliaryIndex, item.kind, item.pageNumber, omissionReason, item.text.length);
      for (let referenceIndex = 0; referenceIndex < item.sourceReferences.length; referenceIndex++) {
        const reference = item.sourceReferences[referenceIndex]!;
        addAuxiliaryReferenceOmission(auxiliaryIndex, referenceIndex, item.kind, item.pageNumber,
          "parent-auxiliary-content-not-profiled", reference.excerpt.length);
      }
      continue;
    }
    const auxiliaryProfile = profileUnicodeScriptAndDirection({
      projectId: document.identity.projectId, documentId: document.identity.documentId,
      revision: document.identity.revision,
      blockId: "pdf-auxiliary/" + document.identity.documentId.length + ":" + document.identity.documentId +
        "/r" + document.identity.revision + "/a" + auxiliaryIndex,
      startUtf16: 0, documentTextLengthUtf16: item.text.length, text: item.text
    });
    if (auxiliaryProfile.status !== "complete") {
      addAuxiliaryContentOmission(auxiliaryIndex, item.kind, item.pageNumber, "auxiliary-profile-unavailable", item.text.length);
      for (let referenceIndex = 0; referenceIndex < item.sourceReferences.length; referenceIndex++) {
        const reference = item.sourceReferences[referenceIndex]!;
        addAuxiliaryReferenceOmission(auxiliaryIndex, referenceIndex, item.kind, item.pageNumber,
          "parent-auxiliary-content-not-profiled", reference.excerpt.length);
      }
      continue;
    }
    const blockReferenceProfiles: CanonicalPdfAuxiliaryReferenceScriptProfile[] = [];
    let blockOmittedReferences = 0;
    for (let referenceIndex = 0; referenceIndex < item.sourceReferences.length; referenceIndex++) {
      const reference = item.sourceReferences[referenceIndex]!;
      let referenceReason: AuxiliaryReferenceOmission["reason"] | null = null;
      if (attemptedAuxiliaryReferences >= resolved.maxAuxiliaryReferences) {
        referenceReason = "auxiliary-reference-budget-exceeded";
      } else {
        attemptedAuxiliaryReferences++;
        if (reference.excerpt.length > MAX_CANONICAL_PDF_SCRIPT_PROFILE_BLOCK_TEXT_UNITS) referenceReason = "reference-text-exceeds-profile-limit";
        else if (reference.excerpt.length > remainingTextUnits) referenceReason = "total-text-budget-exceeded";
      }
      if (referenceReason !== null) {
        addAuxiliaryReferenceOmission(auxiliaryIndex, referenceIndex, item.kind, item.pageNumber,
          referenceReason, reference.excerpt.length);
        blockOmittedReferences++;
        continue;
      }
      const referenceProfile = profileUnicodeScriptAndDirection({
        projectId: document.identity.projectId, documentId: document.identity.documentId,
        revision: document.identity.revision,
        blockId: "pdf-auxiliary-reference/" + document.identity.documentId.length + ":" + document.identity.documentId +
          "/r" + document.identity.revision + "/a" + auxiliaryIndex + "/i" + referenceIndex,
        startUtf16: reference.startUtf16,
        documentTextLengthUtf16: item.text.length,
        text: reference.excerpt
      });
      if (referenceProfile.status !== "complete") {
        addAuxiliaryReferenceOmission(auxiliaryIndex, referenceIndex, item.kind, item.pageNumber,
          "reference-profile-unavailable", reference.excerpt.length);
        blockOmittedReferences++;
        continue;
      }
      blockReferenceProfiles.push(Object.freeze({
        auxiliaryIndex, referenceIndex, kind: item.kind, pageNumber: item.pageNumber,
        startUtf16: reference.startUtf16, endUtf16: reference.endUtf16, excerpt: reference.excerpt,
        sourceKind: reference.sourceKind, contentObjectNumber: reference.contentObjectNumber,
        coordinate: Object.freeze({
          x: reference.x, y: reference.y, width: reference.width, height: reference.height,
          fontSize: reference.fontSize, lineIndex: reference.lineIndex, coordinateSpace: reference.coordinateSpace
        }),
        profile: referenceProfile
      }));
      profiledAuxiliaryReferenceTextUnitsUtf16 += reference.excerpt.length;
      totalProcessedTextUnitsUtf16 += reference.excerpt.length;
      remainingTextUnits -= reference.excerpt.length;
    }
    auxiliaryProfiles.push(Object.freeze({
      auxiliaryIndex, kind: item.kind, pageNumber: item.pageNumber,
      textLengthUtf16: item.text.length, profile: auxiliaryProfile,
      sourceReferenceCount: item.sourceReferences.length,
      profiledReferenceCount: blockReferenceProfiles.length,
      omittedReferenceCount: blockOmittedReferences
    }));
    auxiliaryReferenceProfiles.push(...blockReferenceProfiles);
    profiledAuxiliaryContentTextUnitsUtf16 += item.text.length;
    totalProcessedTextUnitsUtf16 += item.text.length;
    remainingTextUnits -= item.text.length;
  }

  const pagesWithUpdatedReferenceCounts = pageProfiles.map(page => {
    const counts = pageReferenceProfiles.get(page.pageNumber) ?? { profiled: 0, omitted: 0 };
    return Object.freeze({
      ...page,
      profiledReferenceCount: counts.profiled,
      omittedReferenceCount: counts.omitted
    });
  });

  const scripts = [...scriptCounts.entries()]
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([code, count]) => Object.freeze({ code, count: count.count, direction: count.direction }));

  const pageCoverageComplete = omittedPages === 0 && pageProfiles.length === result.pages.length;
  const spatialReferenceCoverageComplete = omittedReferences === 0 &&
    spatialProfiles.length === result.textReferences.length;
  const sourceExtractionComplete = document.status === "complete" &&
    document.integrity.reconstructionExact &&
    document.integrity.uncoveredUnitsUtf16 === 0 &&
    result.source.unmappedGlyphs === 0 && result.source.unsupportedStreams === 0;
  const writingCoverageComplete = pageCoverageComplete && sourceExtractionComplete;
  const layoutInterpretationComplete = !result.pages.some(page =>
    page.columnEstimate > 1 || page.rotation % 360 !== 0
  );
  const spatialEvidenceAvailable = result.textReferences.length > 0;
  const spatialEvidenceCoverageComplete = spatialEvidenceAvailable && spatialReferenceCoverageComplete &&
    pageCoverageComplete && sourceExtractionComplete;
  const sourceAuxiliaryReferenceCount = result.auxiliaryContent.reduce(
    (sum, item) => sum + item.sourceReferences.length, 0
  );
  const auxiliaryContentCoverageComplete =
    omittedAuxiliaryContents === 0 && omittedAuxiliaryReferences === 0 &&
    auxiliaryProfiles.length === result.auxiliaryContent.length &&
    auxiliaryReferenceProfiles.length === sourceAuxiliaryReferenceCount;
  const writingStatus: CanonicalPdfScriptProfileResult["writingSystem"]["status"] =
    letterCount === 0
      ? (pageProfiles.length === 0 && result.pages.some(page => page.text.length > 0)
        ? "not-profiled"
        : writingCoverageComplete ? "no-letters" : "coverage-incomplete")
      : !writingCoverageComplete ? "coverage-incomplete"
      : scripts.length === 0 ? "unclassified"
      : scripts.length === 1 && unclassifiedLetterCount === 0 ? "single-script"
      : "mixed-script";
  const observedFlow: CanonicalPdfScriptProfileResult["direction"]["observedFlow"] =
    ltrLetterCount > 0 && rtlLetterCount > 0 ? "mixed" :
    unclassifiedLetterCount > 0 && (ltrLetterCount > 0 || rtlLetterCount > 0) ? "partially-determined" :
    rtlLetterCount > 0 ? "rtl" :
    ltrLetterCount > 0 ? "ltr" :
    unclassifiedLetterCount > 0 ? "unclassified" :
    writingCoverageComplete ? "neutral" : "partially-determined";
  const status: "complete" | "partial" =
    writingCoverageComplete && spatialEvidenceCoverageComplete &&
    layoutInterpretationComplete && auxiliaryContentCoverageComplete
      ? "complete" : "partial";

  const warnings: string[] = [];
  if (!sourceExtractionComplete) warnings.push("pdf-source-extraction-is-partial-or-not-fully-reconstructable");
  if (omittedPages > 0) warnings.push("one-or-more-pdf-pages-were-not-profiled");
  if (omittedReferences > 0) warnings.push("one-or-more-pdf-spatial-references-were-not-profiled");
  if (!spatialEvidenceAvailable) warnings.push("pdf-reader-provided-no-spatial-text-references");
  if (!auxiliaryContentCoverageComplete) warnings.push("pdf-auxiliary-annotations-and-acroform-fields-were-not-fully-profiled");
  if (omittedAuxiliaryContents > 0) warnings.push("one-or-more-pdf-auxiliary-content-blocks-were-not-profiled");
  if (omittedAuxiliaryReferences > 0) warnings.push("one-or-more-pdf-auxiliary-references-were-not-profiled");
  if (result.pages.some(page => page.columnEstimate > 1 || page.rotation % 360 !== 0)) {
    warnings.push("pdf-page-columns-or-rotation-require-layout-aware-interpretation");
  }
  if (unclassifiedLetterCount > 0) warnings.push("one-or-more-pdf-page-letters-use-unclassified-scripts");

  const pageTextUnits = result.pages.reduce((sum, page) => sum + page.text.length, 0);
  const coverage: CanonicalPdfScriptProfileResult["coverage"] = Object.freeze({
    sourcePages: result.pages.length,
    profiledPages: pageProfiles.length,
    omittedPages,
    pageTextUnitsUtf16: pageTextUnits,
    profiledPageTextUnitsUtf16,
    omittedPageTextUnitsUtf16,
    unassignedInterPageUnitsUtf16: Math.max(0, document.text.length - pageTextUnits),
    sourceSpatialReferences: result.textReferences.length,
    profiledSpatialReferences: spatialProfiles.length,
    omittedSpatialReferences: omittedReferences,
    spatialReferenceTextUnitsUtf16: spatialReferenceTextUnitsUtf16,
    profiledSpatialReferenceTextUnitsUtf16,
    omittedSpatialReferenceTextUnitsUtf16,
    totalProcessedTextUnitsUtf16,
    pageCoverageComplete,
    spatialReferenceCoverageComplete,
    sourceExtractionComplete,
    layoutInterpretationComplete,
    spatialEvidenceAvailable,
    spatialEvidenceCoverageComplete,
    sourceAuxiliaryContents: result.auxiliaryContent.length,
    profiledAuxiliaryContents: auxiliaryProfiles.length,
    omittedAuxiliaryContents,
    auxiliaryContentTextUnitsUtf16,
    profiledAuxiliaryContentTextUnitsUtf16,
    omittedAuxiliaryContentTextUnitsUtf16,
    sourceAuxiliaryReferences: sourceAuxiliaryReferenceCount,
    profiledAuxiliaryReferences: auxiliaryReferenceProfiles.length,
    omittedAuxiliaryReferences,
    auxiliaryReferenceTextUnitsUtf16,
    profiledAuxiliaryReferenceTextUnitsUtf16,
    omittedAuxiliaryReferenceTextUnitsUtf16,
    auxiliaryContentCoverageComplete
  });

  return Object.freeze({
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-canonical-pdf-pages-and-spatial-text",
    status,
    source: Object.freeze({
      projectId: document.identity.projectId,
      documentId: document.identity.documentId,
      revision: document.identity.revision,
      bookId: result.book.identity.bookId,
      bookRevision: result.book.identity.revision,
      fileName: result.source.fileName,
      sourceFormat: "pdf",
      canonicalTextFormat: "txt",
      importStatus: result.status,
      documentStatus: document.status,
      documentTextLengthUtf16: document.text.length,
      pageCount: result.pages.length,
      sourceReferenceCount: result.textReferences.length,
      auxiliaryContentCount: result.auxiliaryContent.length,
      auxiliaryTextUnitsUtf16: auxiliaryContentTextUnitsUtf16,
      auxiliaryReferenceCount: sourceAuxiliaryReferenceCount,
      auxiliaryReferenceTextUnitsUtf16: auxiliaryReferenceTextUnitsUtf16,
      unmappedGlyphs: result.source.unmappedGlyphs,
      unsupportedStreams: result.source.unsupportedStreams
    }),
    language: Object.freeze({
      tag: "und",
      status: "undetermined",
      reason: "script-profile-does-not-detect-language"
    }),
    coverage,
    writingSystem: Object.freeze({
      status: writingStatus,
      scripts: Object.freeze(scripts),
      unclassifiedLetterCount,
      letterCount,
      codePointCount,
      pagesWithLetters,
      pagesWithoutLetters,
      coverageComplete: writingCoverageComplete
    }),
    direction: Object.freeze({
      observedFlow,
      firstStrong,
      firstStrongScope: writingCoverageComplete ? "complete-pdf-body" : "profiled-pages-only",
      ltrLetterCount,
      rtlLetterCount,
      pagesPartiallyDetermined,
      pagesUnclassified,
      hasUnprocessedPages: !writingCoverageComplete,
      limitation: "first-strong-script-heuristic-not-full-bidi"
    }),
    pages: Object.freeze(pagesWithUpdatedReferenceCounts),
    spatialReferences: Object.freeze(spatialProfiles.slice()),
    auxiliaryContent: Object.freeze(auxiliaryProfiles.slice()),
    auxiliaryReferences: Object.freeze(auxiliaryReferenceProfiles.slice()),
    pageOmissions: Object.freeze(pageOmissions.slice()),
    spatialReferenceOmissions: Object.freeze(spatialReferenceOmissions.slice()),
    auxiliaryContentOmissions: Object.freeze(auxiliaryContentOmissions.slice()),
    auxiliaryReferenceOmissions: Object.freeze(auxiliaryReferenceOmissions.slice()),
    omittedPageOmissionDetails,
    omittedSpatialReferenceOmissionDetails,
    omittedAuxiliaryContentOmissionDetails,
    omittedAuxiliaryReferenceOmissionDetails,
    warnings: Object.freeze(warnings)
  });
}
