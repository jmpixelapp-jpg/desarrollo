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

export const MAX_CANONICAL_EPUB_NAVIGATION_ENTRIES = 100_000;

export type CanonicalEpubNavigationListKind = "toc" | "page-list" | "landmarks";
export type CanonicalEpubNavigationTargetKind =
  | "linear-spine"
  | "nonlinear-resource"
  | "unresolved"
  | "external";

export interface CanonicalEpubNavigationTargetSource {
  readonly kind: CanonicalEpubNavigationTargetKind;
  readonly archivePath?: string;
  readonly spineIndex?: number;
  readonly elementId?: string;
}

export interface CanonicalEpubNavigationEntrySource {
  readonly entryId: string;
  readonly listKind: CanonicalEpubNavigationListKind;
  readonly order: number;
  readonly parentEntryId?: string;
  readonly title: string;
  /** Original href from EPUB navigation markup; this adapter never opens it. */
  readonly href: string;
  readonly target: CanonicalEpubNavigationTargetSource;
}

export interface CanonicalEpubNavigationSource {
  readonly status: "complete" | "partial" | "not-present";
  /** Canonical ZIP path of nav.xhtml or toc.ncx; absent only for not-present. */
  readonly archivePath?: string;
  readonly entries: readonly CanonicalEpubNavigationEntrySource[];
  readonly omittedEntries: number;
}

export interface CanonicalEpubNavigationTarget {
  readonly kind: CanonicalEpubNavigationTargetKind;
  readonly archivePath?: string;
  readonly spineIndex?: number;
  readonly elementId?: string;
  /** Present only when verified against a linear spine resource. */
  readonly documentId?: string;
}

export interface CanonicalEpubNavigationEntry {
  readonly entryId: string;
  readonly listKind: CanonicalEpubNavigationListKind;
  readonly order: number;
  readonly parentEntryId?: string;
  readonly title: string;
  readonly href: string;
  readonly target: CanonicalEpubNavigationTarget;
}

export interface CanonicalEpubNavigationResult {
  readonly status: "complete" | "partial" | "not-present";
  readonly archivePath?: string;
  /** Flattened in deterministic pre-order, grouped by list kind. */
  readonly entries: readonly CanonicalEpubNavigationEntry[];
  readonly omittedEntries: number;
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
  /** Optional. Absence means navigation was not reported, not that it does not exist. */
  readonly navigation?: CanonicalEpubNavigationSource;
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
  /** Omitted when the reader did not report navigation; never inferred from spine order. */
  readonly navigation?: CanonicalEpubNavigationResult;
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

function onlyKeys(value: RecordValue, allowed: readonly string[]): boolean {
  return Object.keys(value).every(key => allowed.includes(key));
}

/** archivePath is a normalized ZIP member path, not a URI. */
function isSafeEpubArchivePath(value: unknown): value is string {
  if (!nonempty(value, 2048) || value.startsWith("/") || value.includes("\\") ||
      /^[A-Za-z]:/u.test(value) || /[\u0000-\u001f\u007f]/u.test(value)) return false;
  return value.split("/").every(segment =>
    segment.length > 0 && segment !== "." && segment !== ".."
  );
}

/** OPF hrefs are relative URI references; parent segments can be legitimate. */
function isSafeRelativeEpubHref(value: unknown): value is string {
  return nonempty(value, 2048) &&
    !value.startsWith("/") &&
    !value.startsWith("\\") &&
    !value.includes("\\") &&
    !/^[A-Za-z][A-Za-z0-9+.-]*:/u.test(value) &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value);
}

/** Only inert web/mail URI schemes are retained as external navigation metadata. */
function isSafeExternalEpubHref(value: unknown): value is string {
  return nonempty(value, 2048) &&
    /^(?:https?|mailto):/iu.test(value) &&
    !value.includes("\\") &&
    !/\s/u.test(value) &&
    !/[\u0000-\u001f\u007f]/u.test(value);
}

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

type CanonicalEpubNavigationBuildResult =
  | { readonly status: "complete" | "partial" | "not-present"; readonly navigation: CanonicalEpubNavigationResult }
  | { readonly status: "rejected"; readonly error: { readonly code: string; readonly message: string } };

interface ParsedEpubNavigationEntry {
  readonly entryId: string;
  readonly listKind: CanonicalEpubNavigationListKind;
  readonly order: number;
  readonly parentEntryId?: string;
  readonly title: string;
  readonly href: string;
  readonly target: CanonicalEpubNavigationTarget;
}

const navigationListKinds = new Set<CanonicalEpubNavigationListKind>(["toc", "page-list", "landmarks"]);
const navigationTargetKinds = new Set<CanonicalEpubNavigationTargetKind>([
  "linear-spine", "nonlinear-resource", "unresolved", "external"
]);

function rejectNavigation(code: string, message: string): CanonicalEpubNavigationBuildResult {
  return { status: "rejected", error: { code, message } };
}

/**
 * Validates and preserves an already-normalized EPUB3 nav / EPUB2 NCX result.
 * This function does not parse XHTML/NCX or resolve hrefs; the host reader must
 * provide canonical ZIP paths and its resolution status.
 */
function buildCanonicalEpubNavigation(
  value: unknown,
  chapterBySpine: ReadonlyMap<number, CanonicalEpubSpineDocument>
): CanonicalEpubNavigationBuildResult {
  if (!isRecord(value) || !onlyKeys(value, ["status", "archivePath", "entries", "omittedEntries"]) ||
      (value.status !== "complete" && value.status !== "partial" && value.status !== "not-present") ||
      !Array.isArray(value.entries) || value.entries.length > MAX_CANONICAL_EPUB_NAVIGATION_ENTRIES ||
      !safeInteger(value.omittedEntries) || value.omittedEntries < 0 ||
      value.omittedEntries > MAX_CANONICAL_EPUB_NAVIGATION_ENTRIES) {
    return rejectNavigation("invalid-epub-navigation", "La navegación EPUB debe declarar estado, entradas y omisiones dentro de los límites.");
  }

  const navigationStatus = value.status;
  const sourceEntries = value.entries;
  const omittedEntries = value.omittedEntries;

  if (navigationStatus === "not-present") {
    if (value.archivePath !== undefined || sourceEntries.length !== 0 || omittedEntries !== 0) {
      return rejectNavigation("invalid-epub-navigation-absence", "La ausencia confirmada de navegación no puede incluir archivo, entradas ni omisiones.");
    }
    return {
      status: "not-present",
      navigation: Object.freeze({
        status: "not-present",
        entries: Object.freeze([]),
        omittedEntries: 0
      })
    };
  }

  const navigationArchivePath = value.archivePath;
  if (!isSafeEpubArchivePath(navigationArchivePath)) {
    return rejectNavigation("invalid-epub-navigation-path", "El archivo de navegación debe ser una ruta ZIP canónica y relativa.");
  }

  const parsed: ParsedEpubNavigationEntry[] = [];
  const byId = new Map<string, ParsedEpubNavigationEntry>();
  const siblingOrders = new Set<string>();
  let unresolvedCount = 0;
  const linearArchivePaths = new Set(
    [...chapterBySpine.values()].map(chapter => chapter.archivePath)
  );

  for (const raw of sourceEntries as readonly unknown[]) {
    if (!isRecord(raw)) {
      return rejectNavigation("invalid-epub-navigation-entry", "Cada entrada de navegación debe ser un objeto.");
    }
    const entryId = raw.entryId;
    const listKind = raw.listKind;
    const order = raw.order;
    const parentEntryId = raw.parentEntryId;
    const title = raw.title;
    const href = raw.href;
    const targetValue = raw.target;
    if (!onlyKeys(raw, ["entryId", "listKind", "order", "parentEntryId", "title", "href", "target"]) ||
        !nonempty(entryId, 512) ||
        !navigationListKinds.has(listKind as CanonicalEpubNavigationListKind) ||
        !safeInteger(order) || order < 0 ||
        (parentEntryId !== undefined && !nonempty(parentEntryId, 512)) ||
        !nonempty(title, 1024) || !nonempty(href, 2048) || !isRecord(targetValue) ||
        !onlyKeys(targetValue, ["kind", "archivePath", "spineIndex", "elementId"]) ||
        !navigationTargetKinds.has(targetValue.kind as CanonicalEpubNavigationTargetKind)) {
      return rejectNavigation("invalid-epub-navigation-entry", "Una entrada del mapa EPUB contiene campos, orden, título o destino inválido.");
    }

    if (byId.has(entryId)) {
      return rejectNavigation("duplicate-epub-navigation-id", "El identificador de una entrada EPUB está repetido.");
    }
    const listKindValue = listKind as CanonicalEpubNavigationListKind;
    const targetKind = targetValue.kind as CanonicalEpubNavigationTargetKind;
    const parentIdValue = parentEntryId as string | undefined;
    const orderKey = JSON.stringify([listKindValue, parentIdValue ?? null, order]);
    if (siblingOrders.has(orderKey)) {
      return rejectNavigation("duplicate-epub-navigation-order", "Dos entradas hermanas del mismo mapa EPUB comparten orden.");
    }
    siblingOrders.add(orderKey);

    const elementId = targetValue.elementId;
    if (elementId !== undefined && !nonempty(elementId, 512)) {
      return rejectNavigation("invalid-epub-navigation-target", "El fragmento de destino EPUB no es válido.");
    }

    let target: CanonicalEpubNavigationTarget;
    if (targetKind === "linear-spine") {
      const targetArchivePath = targetValue.archivePath;
      const targetSpineIndex = targetValue.spineIndex;
      if (!isSafeEpubArchivePath(targetArchivePath) ||
          !safeInteger(targetSpineIndex) || targetSpineIndex < 0 ||
          targetSpineIndex >= MAX_CANONICAL_EPUB_SPINE_DOCUMENTS ||
          !isSafeRelativeEpubHref(href)) {
        return rejectNavigation("invalid-epub-navigation-target", "Un destino lineal debe incluir ruta ZIP, índice de spine y href relativo válidos.");
      }
      const chapter = chapterBySpine.get(targetSpineIndex);
      if (!chapter || chapter.archivePath !== targetArchivePath) {
        return rejectNavigation("epub-navigation-linear-target-mismatch", "El destino declarado como lineal no coincide con un recurso del spine canónico.");
      }
      target = Object.freeze({
        kind: targetKind,
        archivePath: targetArchivePath,
        spineIndex: targetSpineIndex,
        ...(elementId !== undefined ? { elementId: elementId as string } : {}),
        documentId: chapter.documentId
      });
    } else if (targetKind === "nonlinear-resource") {
      const targetArchivePath = targetValue.archivePath;
      const targetSpineIndex = targetValue.spineIndex;
      if (!isSafeEpubArchivePath(targetArchivePath) ||
          (targetSpineIndex !== undefined &&
            (!safeInteger(targetSpineIndex) || targetSpineIndex < 0 ||
             targetSpineIndex >= MAX_CANONICAL_EPUB_SPINE_DOCUMENTS ||
             chapterBySpine.has(targetSpineIndex))) ||
          linearArchivePaths.has(targetArchivePath) ||
          !isSafeRelativeEpubHref(href)) {
        return rejectNavigation("invalid-epub-navigation-target", "Un destino no lineal debe ser una ruta ZIP válida que no pertenezca al spine lineal.");
      }
      target = Object.freeze({
        kind: targetKind,
        archivePath: targetArchivePath,
        ...(targetSpineIndex !== undefined ? { spineIndex: targetSpineIndex as number } : {}),
        ...(elementId !== undefined ? { elementId: elementId as string } : {})
      });
    } else if (targetKind === "unresolved") {
      if (targetValue.archivePath !== undefined || targetValue.spineIndex !== undefined ||
          elementId !== undefined || !isSafeRelativeEpubHref(href)) {
        return rejectNavigation("invalid-epub-navigation-target", "Un destino no resuelto no puede afirmar una ruta, spine ni fragmento verificados.");
      }
      unresolvedCount++;
      target = Object.freeze({ kind: targetKind });
    } else {
      if (targetValue.archivePath !== undefined || targetValue.spineIndex !== undefined ||
          elementId !== undefined || !isSafeExternalEpubHref(href)) {
        return rejectNavigation("invalid-epub-navigation-target", "Un destino externo debe conservar únicamente un URI http, https o mailto; nunca se resuelve dentro del EPUB.");
      }
      target = Object.freeze({ kind: targetKind });
    }

    const entry: ParsedEpubNavigationEntry = Object.freeze({
      entryId,
      listKind: listKindValue,
      order,
      ...(parentIdValue !== undefined ? { parentEntryId: parentIdValue } : {}),
      title,
      href,
      target
    });
    parsed.push(entry);
    byId.set(entry.entryId, entry);
  }

  for (const entry of parsed) {
    if (entry.parentEntryId !== undefined) {
      const parent = byId.get(entry.parentEntryId);
      if (!parent || parent.listKind !== entry.listKind || parent.entryId === entry.entryId) {
        return rejectNavigation("invalid-epub-navigation-parent", "Una entrada de navegación referencia un padre inexistente, de otro tipo o a sí misma.");
      }
    }
  }

  const children = new Map<string, ParsedEpubNavigationEntry[]>();
  const rootEntries = new Map<CanonicalEpubNavigationListKind, ParsedEpubNavigationEntry[]>();
  for (const entry of parsed) {
    if (entry.parentEntryId === undefined) {
      const roots = rootEntries.get(entry.listKind) ?? [];
      roots.push(entry);
      rootEntries.set(entry.listKind, roots);
    } else {
      const key = JSON.stringify([entry.listKind, entry.parentEntryId]);
      const siblings = children.get(key) ?? [];
      siblings.push(entry);
      children.set(key, siblings);
    }
  }
  const sortByOrder = (left: ParsedEpubNavigationEntry, right: ParsedEpubNavigationEntry): number =>
    left.order - right.order || (left.entryId < right.entryId ? -1 : left.entryId > right.entryId ? 1 : 0);
  for (const siblings of rootEntries.values()) siblings.sort(sortByOrder);
  for (const siblings of children.values()) siblings.sort(sortByOrder);

  const flattened: CanonicalEpubNavigationEntry[] = [];
  const listKindOrder: readonly CanonicalEpubNavigationListKind[] = ["toc", "page-list", "landmarks"];
  for (const listKindValue of listKindOrder) {
    const roots = rootEntries.get(listKindValue) ?? [];
    const stack: { readonly entry: ParsedEpubNavigationEntry; readonly depth: number }[] =
      roots.slice().reverse().map(entry => ({ entry, depth: 0 }));
    while (stack.length > 0) {
      const current = stack.pop()!;
      if (current.depth > 128) {
        return rejectNavigation("epub-navigation-depth-exceeded", "La jerarquía de navegación EPUB supera 128 niveles.");
      }
      flattened.push(current.entry);
      const key = JSON.stringify([current.entry.listKind, current.entry.entryId]);
      const descendants = children.get(key) ?? [];
      for (let index = descendants.length - 1; index >= 0; index--) {
        stack.push({ entry: descendants[index]!, depth: current.depth + 1 });
      }
    }
  }
  if (flattened.length !== parsed.length) {
    return rejectNavigation("epub-navigation-cycle-or-orphan", "El árbol de navegación contiene ciclos o entradas que no alcanzan una raíz.");
  }
  if (navigationStatus === "complete" && (omittedEntries > 0 || unresolvedCount > 0)) {
    return rejectNavigation("inconsistent-epub-navigation-status", "Una navegación declarada completa no puede incluir omisiones ni destinos sin resolver.");
  }

  const navigation: CanonicalEpubNavigationResult = Object.freeze({
    status: navigationStatus,
    archivePath: navigationArchivePath,
    entries: Object.freeze(flattened),
    omittedEntries
  });
  return { status: navigationStatus, navigation };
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
    if (!isRecord(raw)) {
      return reject("invalid-epub-spine-chapter", "Un recurso lineal del spine debe ser un objeto.");
    }
    if (!isSafeEpubArchivePath(raw.archivePath) || !isSafeRelativeEpubHref(raw.href)) {
      return reject("invalid-epub-spine-locator", "El locator EPUB debe usar una ruta ZIP relativa normalizada y un href relativo sin esquema ni separadores de plataforma.");
    }
    if (!safeInteger(raw.spineIndex) || raw.spineIndex < 0 ||
        raw.spineIndex <= previousSpineIndex || !nonempty(raw.idref, 512) ||
        !nonempty(raw.manifestId, 512) ||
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

  let navigation: CanonicalEpubNavigationResult | undefined;
  if (source.navigation !== undefined) {
    const navigationBuild = buildCanonicalEpubNavigation(source.navigation, chapterBySpine);
    if (navigationBuild.status === "rejected") return navigationBuild;
    navigation = navigationBuild.navigation;
    if (navigation.status === "partial") {
      const unresolved = navigation.entries.filter(entry => entry.target.kind === "unresolved").length;
      warnings.push(
        "El lector declaró navegación EPUB parcial: " + navigation.omittedEntries +
        " entrada(s) omitida(s) y " + unresolved + " destino(s) sin resolver."
      );
    }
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

  const status = book.status === "partial" || source.omittedNonlinearSpineItems > 0 ||
    navigation?.status === "partial" ? "partial" : "complete";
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
    ...(navigation ? { navigation } : {}),
    warnings: Object.freeze(warnings)
  });
  return { status, result };
}