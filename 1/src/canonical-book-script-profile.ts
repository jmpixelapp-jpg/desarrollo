import type {
  CanonicalBookModel,
  CanonicalBookNode,
  CanonicalBookNodeKind
} from "./canonical-book-model.js";
import type { CanonicalTextDocumentModel } from "./canonical-document-model.js";
import {
  DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS,
  DEFAULT_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS,
  MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS,
  MAX_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS,
  profileCanonicalDocumentScripts
} from "./canonical-document-script-profile.js";
import type {
  CanonicalDocumentScriptProfileResult
} from "./canonical-document-script-profile.js";
import type {
  ScriptDirection,
  UnicodeScriptCode
} from "./unicode-script-profile.js";

export const DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS = 2_000;
export const MAX_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS = 100_000;
export const DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS = DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS;
export const MAX_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS = MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS;
export const DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS = 64 * 1024 * 1024;
export const MAX_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS = 100 * 1024 * 1024;
export const MAX_CANONICAL_BOOK_SCRIPT_PROFILE_NODES = 500_001;
export const MAX_CANONICAL_BOOK_SCRIPT_PROFILE_OMISSIONS = 10_000;

export interface CanonicalBookScriptProfileLimits {
  readonly maxDocuments?: number;
  readonly maxTotalBlocks?: number;
  readonly maxTotalTextUnits?: number;
}

export type CanonicalBookScriptProfileInput =
  | {
      readonly book: CanonicalBookModel;
      readonly documents: readonly CanonicalTextDocumentModel[];
      readonly document?: never;
    }
  | {
      readonly book: CanonicalBookModel;
      readonly document: CanonicalTextDocumentModel;
      readonly documents?: never;
    };

export interface CanonicalBookDocumentScriptProfile {
  readonly bookReadingOrderIndex: number;
  readonly bookNodeId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly title?: string;
  readonly canonicalTextFormat: "txt" | "md";
  readonly profile: CanonicalDocumentScriptProfileResult;
}

export interface CanonicalBookScriptProfileResult {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-canonical-book-scripts";
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly bookId: string;
    readonly revision: number;
    readonly schemaVersion: "1.0.0";
    readonly bookStatus: "complete" | "partial";
    readonly title?: string;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "script-profile-does-not-detect-language";
  };
  readonly coverage: {
    readonly bookDocuments: number;
    readonly profiledDocuments: number;
    readonly omittedDocuments: number;
    readonly sourcePartialDocuments: number;
    readonly profilePartialDocuments: number;
    readonly terminalTextBlocks: number;
    readonly uncoveredSourceUnitsUtf16: number;
    readonly profiledBlocks: number;
    readonly omittedBlocks: number;
    readonly sourceTextUnitsUtf16: number;
    readonly profiledTextUnitsUtf16: number;
    readonly omittedTextUnitsUtf16: number;
    readonly documentCoverageComplete: boolean;
    readonly structuralCoverageComplete: boolean;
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
    readonly documentsWithLetters: number;
    readonly documentsWithoutLetters: number;
    readonly documentsWithIncompleteLetterCoverage: number;
    readonly coverageComplete: boolean;
  };
  readonly direction: {
    readonly observedFlow: "ltr" | "rtl" | "mixed" | "neutral" | "partially-determined" | "unclassified";
    readonly firstStrong: "ltr" | "rtl" | "none";
    readonly firstStrongScope: "complete-book" | "observed-documents-only";
    readonly ltrLetterCount: number;
    readonly rtlLetterCount: number;
    readonly blocksPartiallyDetermined: number;
    readonly blocksUnclassified: number;
    readonly hasUnprocessedDocuments: boolean;
    readonly limitation: "aggregated-first-strong-script-heuristic-not-full-bidi";
  };
  readonly documents: readonly CanonicalBookDocumentScriptProfile[];
  readonly omissions: readonly {
    readonly bookNodeId: string;
    readonly documentId: string;
    readonly reason: "document-budget-exceeded" | "profile-unavailable";
  }[];
  readonly omittedOmissionDetails: number;
  readonly warnings: readonly string[];
}

export interface CanonicalBookScriptProfileFailure {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-canonical-book-scripts";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly error: { readonly code: string; readonly message: string };
}

export type CanonicalBookScriptProfileOutcome =
  | CanonicalBookScriptProfileResult
  | CanonicalBookScriptProfileFailure;

type RecordValue = Record<string, unknown>;
type BookNode = CanonicalBookModel["structure"]["nodes"][number];
type Omission = CanonicalBookScriptProfileResult["omissions"][number];

const BOOK_NODE_KINDS = new Set<CanonicalBookNodeKind>(["book", "volume", "part", "chapter", "document"]);
const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const nonempty = (value: unknown, max = 2048): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string
): CanonicalBookScriptProfileFailure {
  return {
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-canonical-book-scripts",
    status,
    source: null,
    error: { code, message }
  };
}

function parentAllows(parent: CanonicalBookNodeKind, child: CanonicalBookNodeKind): boolean {
  if (parent === "book") return child === "volume" || child === "part" || child === "chapter" || child === "document";
  if (parent === "volume") return child === "part" || child === "chapter" || child === "document";
  if (parent === "part") return child === "chapter" || child === "document";
  if (parent === "chapter") return child === "document";
  return false;
}

interface ValidatedBook {
  readonly book: CanonicalBookModel;
  readonly nodesById: ReadonlyMap<string, BookNode>;
  readonly documentsById: ReadonlyMap<string, BookNode>;
}

function validateBookModel(input: unknown):
  | { readonly ok: true; readonly value: ValidatedBook }
  | { readonly ok: false; readonly code: string; readonly message: string } {
  if (!isRecord(input)) {
    return { ok: false, code: "invalid-canonical-book", message: "El libro canónico debe ser un objeto." };
  }
  const identity = input.identity;
  const structure = input.structure;
  const integrity = input.integrity;
  if (input.schemaVersion !== "1.0.0" || input.contractVersion !== "1.0.0" ||
      input.engineVersion !== "0.1.0" ||
      (input.status !== "complete" && input.status !== "partial") ||
      !isRecord(identity) || !nonempty(identity.projectId, 512) ||
      !nonempty(identity.bookId, 512) || !safeInteger(identity.revision) || identity.revision < 0 ||
      !isRecord(structure) || !nonempty(structure.rootId, 2048) ||
      !Array.isArray(structure.nodes) || structure.nodes.length < 1 ||
      structure.nodes.length > MAX_CANONICAL_BOOK_SCRIPT_PROFILE_NODES ||
      !Array.isArray(structure.readingOrder) || structure.readingOrder.length > MAX_CANONICAL_BOOK_SCRIPT_PROFILE_NODES ||
      !isRecord(integrity) ||
      !safeInteger(integrity.documentCount) || integrity.documentCount < 1 ||
      !safeInteger(integrity.containerCount) || integrity.containerCount < 0 ||
      !safeInteger(integrity.nodeCount) || integrity.nodeCount !== structure.nodes.length ||
      !safeInteger(integrity.completeDocuments) || integrity.completeDocuments < 0 ||
      !safeInteger(integrity.partialDocuments) || integrity.partialDocuments < 0 ||
      integrity.completeDocuments + integrity.partialDocuments !== integrity.documentCount ||
      (input.title !== undefined && !nonempty(input.title, 1024))) {
    return { ok: false, code: "invalid-canonical-book", message: "El esquema, identidad, estructura o integridad del libro canónico no cumple el contrato." };
  }

  const validatedStructure = structure as {
    readonly rootId: string;
    readonly nodes: readonly unknown[];
    readonly readingOrder: readonly string[];
  };
  const nodesById = new Map<string, BookNode>();
  const documentsById = new Map<string, BookNode>();
  for (const raw of validatedStructure.nodes) {
    if (!isRecord(raw) || !nonempty(raw.id) ||
        !BOOK_NODE_KINDS.has(raw.kind as CanonicalBookNodeKind) ||
        !safeInteger(raw.order) || raw.order < 0 ||
        !Array.isArray(raw.childIds) ||
        (raw.parentId !== undefined && !nonempty(raw.parentId, 2048)) ||
        (raw.title !== undefined && !nonempty(raw.title, 1024))) {
      return { ok: false, code: "invalid-canonical-book-node", message: "Un nodo del libro contiene campos inválidos." };
    }
    if (nodesById.has(raw.id)) {
      return { ok: false, code: "duplicate-canonical-book-node", message: "El libro contiene IDs de nodo duplicados." };
    }
    if (raw.kind === "document") {
      if (!isRecord(raw.documentRef) ||
          !nonempty(raw.documentRef.documentId, 512) ||
          !safeInteger(raw.documentRef.revision) || raw.documentRef.revision < 0 ||
          !nonempty(raw.documentRef.rootId, 2048) ||
          raw.documentRef.schemaVersion !== "1.0.0" ||
          (raw.documentRef.status !== "complete" && raw.documentRef.status !== "partial") ||
          (raw.documentRef.sourceFormat !== "txt" && raw.documentRef.sourceFormat !== "md") ||
          !safeInteger(raw.documentRef.byteLength) || raw.documentRef.byteLength < 0 ||
          !safeInteger(raw.documentRef.textLengthUtf16) || raw.documentRef.textLengthUtf16 < 0 ||
          documentsById.has(raw.documentRef.documentId)) {
        return { ok: false, code: "invalid-canonical-book-document-reference", message: "Una referencia documental del libro está incompleta, duplicada o no es válida." };
      }
      documentsById.set(raw.documentRef.documentId, raw as unknown as BookNode);
    } else if (raw.documentRef !== undefined) {
      return { ok: false, code: "document-reference-on-container", message: "Solo un nodo document puede contener documentRef." };
    }
    nodesById.set(raw.id, raw as unknown as BookNode);
  }

  const root = nodesById.get(validatedStructure.rootId);
  if (!root || root.kind !== "book" || root.order !== 0 || root.parentId !== undefined ||
      validatedStructure.nodes[0] === undefined || (validatedStructure.nodes[0] as RecordValue).id !== validatedStructure.rootId ||
      root.childIds.length === 0 && integrity.documentCount > 0) {
    return { ok: false, code: "invalid-canonical-book-root", message: "La raíz del libro debe ser el primer nodo, raíz de tipo book y sin padre." };
  }

  const childReferences = new Set<string>();
  for (const node of nodesById.values()) {
    const siblings = new Set<number>();
    let previousOrder = -1;
    for (const childId of node.childIds) {
      if (typeof childId !== "string" || childReferences.has(childId)) {
        return { ok: false, code: "invalid-canonical-book-child", message: "Un hijo aparece más de una vez o su ID no es una cadena." };
      }
      const child = nodesById.get(childId);
      if (!child || child.parentId !== node.id || !parentAllows(node.kind, child.kind)) {
        return { ok: false, code: "invalid-canonical-book-child", message: "La jerarquía padre/hijo del libro es inválida." };
      }
      if (siblings.has(child.order) || child.order <= previousOrder) {
        return { ok: false, code: "invalid-canonical-book-sibling-order", message: "El orden de los hermanos no es único y estrictamente creciente." };
      }
      siblings.add(child.order);
      previousOrder = child.order;
      childReferences.add(childId);
    }
  }
  for (const node of nodesById.values()) {
    if (node.id !== root.id && (!node.parentId || !nodesById.has(node.parentId) || !childReferences.has(node.id))) {
      return { ok: false, code: "orphan-canonical-book-node", message: "El libro contiene un nodo huérfano." };
    }
  }

  const expectedPreorder: string[] = [];
  const expectedReadingOrder: string[] = [];
  const visited = new Set<string>();
  const pending: string[] = [root.id];
  // Iterative depth-first pre-order prevents recursion depth failures on adversarial books.
  while (pending.length > 0) {
    const nodeId = pending.pop()!;
    if (visited.has(nodeId)) {
      return { ok: false, code: "cyclic-canonical-book", message: "La jerarquía del libro contiene ciclos o nodos repetidos." };
    }
    const node = nodesById.get(nodeId);
    if (!node) return { ok: false, code: "invalid-canonical-book-child", message: "La jerarquía referencia un nodo inexistente." };
    visited.add(nodeId);
    expectedPreorder.push(nodeId);
    if (node.kind === "document") expectedReadingOrder.push(nodeId);
    for (let index = node.childIds.length - 1; index >= 0; index--) pending.push(node.childIds[index]!);
  }
  if (visited.size !== nodesById.size || expectedPreorder.length !== validatedStructure.nodes.length ||
      expectedPreorder.some((nodeId, index) => (validatedStructure.nodes[index] as RecordValue).id !== nodeId)) {
    return { ok: false, code: "invalid-canonical-book-preorder", message: "El array de nodos no coincide con el recorrido preorden de la raíz." };
  }
  if (expectedReadingOrder.length !== validatedStructure.readingOrder.length ||
      expectedReadingOrder.some((nodeId, index) => validatedStructure.readingOrder[index] !== nodeId)) {
    return { ok: false, code: "invalid-canonical-book-reading-order", message: "El orden de lectura no coincide con los documentos hoja del árbol." };
  }

  const actualContainers = nodesById.size - documentsById.size - 1;
  const actualComplete = [...documentsById.values()].filter(node => node.documentRef?.status === "complete").length;
  const actualPartial = documentsById.size - actualComplete;
  if (documentsById.size !== integrity.documentCount ||
      actualContainers !== integrity.containerCount ||
      actualComplete !== integrity.completeDocuments ||
      actualPartial !== integrity.partialDocuments ||
      (input.status === "complete" && actualPartial > 0)) {
    return { ok: false, code: "canonical-book-integrity-mismatch", message: "Las métricas declaradas no coinciden con los nodos y referencias documentales del libro." };
  }

  return {
    ok: true,
    value: {
      book: input as unknown as CanonicalBookModel,
      nodesById,
      documentsById
    }
  };
}

interface DocumentEnvelope {
  readonly model: CanonicalTextDocumentModel;
  readonly sourceTextLength: number;
}

function validateDocumentEnvelope(
  value: unknown,
  book: CanonicalBookModel,
  documentNode: BookNode,
  allowAdapterPartialPromotion: boolean
): DocumentEnvelope | null {
  if (!isRecord(value) || value.schemaVersion !== "1.0.0" ||
      value.contractVersion !== "1.0.0" || value.engineVersion !== "0.1.0" ||
      (value.status !== "complete" && value.status !== "partial") ||
      !isRecord(value.identity) || !isRecord(value.source) ||
      !isRecord(value.structure) || !isRecord(value.integrity) ||
      typeof value.text !== "string" ||
      value.identity.projectId !== book.identity.projectId ||
      value.identity.documentId !== documentNode.documentRef?.documentId ||
      value.identity.revision !== documentNode.documentRef?.revision ||
      value.structure.rootId !== documentNode.documentRef?.rootId ||
      value.schemaVersion !== documentNode.documentRef?.schemaVersion ||
      (value.status !== documentNode.documentRef?.status &&
        !(allowAdapterPartialPromotion && value.status === "complete" && documentNode.documentRef?.status === "partial")) ||
      value.source.sourceFormat !== documentNode.documentRef?.sourceFormat ||
      value.source.byteLength !== documentNode.documentRef?.byteLength ||
      value.text.length !== documentNode.documentRef?.textLengthUtf16 ||
      value.source.textLengthUtf16 !== value.text.length) {
    return null;
  }
  return {
    model: value as unknown as CanonicalTextDocumentModel,
    sourceTextLength: value.text.length
  };
}

function resolveLimits(input: unknown):
  | { readonly ok: true; readonly maxDocuments: number; readonly maxTotalBlocks: number; readonly maxTotalTextUnits: number }
  | { readonly ok: false } {
  if (input === undefined) {
    return {
      ok: true,
      maxDocuments: DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS,
      maxTotalBlocks: DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS,
      maxTotalTextUnits: DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS
    };
  }
  if (!isRecord(input)) return { ok: false };
  const maxDocuments = input.maxDocuments === undefined
    ? DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS : input.maxDocuments;
  const maxTotalBlocks = input.maxTotalBlocks === undefined
    ? DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS : input.maxTotalBlocks;
  const maxTotalTextUnits = input.maxTotalTextUnits === undefined
    ? DEFAULT_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS : input.maxTotalTextUnits;
  if (!safeInteger(maxDocuments) || maxDocuments < 0 || maxDocuments > MAX_CANONICAL_BOOK_SCRIPT_PROFILE_DOCUMENTS ||
      !safeInteger(maxTotalBlocks) || maxTotalBlocks < 0 || maxTotalBlocks > MAX_CANONICAL_BOOK_SCRIPT_PROFILE_BLOCKS ||
      !safeInteger(maxTotalTextUnits) || maxTotalTextUnits < 0 || maxTotalTextUnits > MAX_CANONICAL_BOOK_SCRIPT_PROFILE_TEXT_UNITS) {
    return { ok: false };
  }
  return { ok: true, maxDocuments, maxTotalBlocks, maxTotalTextUnits };
}

export function profileCanonicalBookScripts(
  input: unknown,
  limits?: CanonicalBookScriptProfileLimits
): CanonicalBookScriptProfileOutcome {
  if (!isRecord(input)) {
    return failure("rejected", "invalid-book-profile-input", "Se requiere un objeto con el libro canónico y sus documentos canónicos.");
  }
  const validated = validateBookModel(input.book);
  if (!validated.ok) return failure("rejected", validated.code, validated.message);
  const resolvedLimits = resolveLimits(limits);
  if (!resolvedLimits.ok) {
    return failure("rejected", "invalid-book-profile-limits", "Los límites deben ser enteros no negativos y no superar los máximos.");
  }

  const { book, documentsById } = validated.value;
  const suppliedDocuments = input.documents === undefined && input.document !== undefined
    ? [input.document] : input.documents;
  if (!Array.isArray(suppliedDocuments)) {
    return failure("rejected", "invalid-book-profile-input", "Se requiere documents[] o un document canónico singular.");
  }
  if (suppliedDocuments.length !== documentsById.size) {
    return failure("rejected", "book-document-set-mismatch", "La cantidad de documentos suministrados no coincide con las referencias del libro.");
  }

  const allowAdapterPartialPromotion = input.status === "partial";
  const documents = new Map<string, DocumentEnvelope>();
  for (const raw of suppliedDocuments as unknown[]) {
    if (!isRecord(raw) || !isRecord(raw.identity) || !nonempty(raw.identity.documentId, 512)) {
      return failure("rejected", "invalid-book-document", "Un documento suministrado no contiene una identidad documental válida.");
    }
    const node = documentsById.get(raw.identity.documentId);
    if (!node) {
      return failure("rejected", "unreferenced-book-document", "Se suministró un documento que no pertenece al libro.");
    }
    const envelope = validateDocumentEnvelope(raw, book, node, allowAdapterPartialPromotion);
    if (!envelope) {
      return failure("rejected", "book-document-reference-mismatch", "La revisión, raíz, formato o longitud del documento no coincide con la referencia del libro.");
    }
    if (documents.has(raw.identity.documentId)) {
      return failure("rejected", "duplicate-book-document", "Un documento aparece más de una vez en el conjunto de entrada.");
    }
    documents.set(raw.identity.documentId, envelope);
  }
  if (documents.size !== documentsById.size) {
    return failure("rejected", "book-document-set-mismatch", "Falta uno o más documentos referenciados por el libro.");
  }

  const results: CanonicalBookDocumentScriptProfile[] = [];
  const omissions: Omission[] = [];
  let omittedOmissionDetails = 0;
  let omittedDocuments = 0;
  let partialDocuments = 0;
  let terminalTextBlocks = 0;
  let profiledBlocks = 0;
  let omittedBlocks = 0;
  let sourceTextUnitsUtf16 = 0;
  let profiledTextUnitsUtf16 = 0;
  let omittedTextUnitsUtf16 = 0;
  let ltrLetterCount = 0;
  let rtlLetterCount = 0;
  let unclassifiedLetterCount = 0;
  let letterCount = 0;
  let codePointCount = 0;
  let documentsWithLetters = 0;
  let documentsWithoutLetters = 0;
  let documentsWithIncompleteLetterCoverage = 0;
  let uncoveredSourceUnitsUtf16 = 0;
  let blocksPartiallyDetermined = 0;
  let blocksUnclassified = 0;
  let firstStrong: "ltr" | "rtl" | "none" = "none";
  let processedDocuments = 0;
  let remainingBlocks = resolvedLimits.maxTotalBlocks;
  let remainingTextUnits = resolvedLimits.maxTotalTextUnits;
  const scriptCounts = new Map<UnicodeScriptCode, { count: number; direction: ScriptDirection }>();

  const addOmission = (bookNodeId: string, documentId: string, reason: Omission["reason"]) => {
    omittedDocuments++;
    if (omissions.length < MAX_CANONICAL_BOOK_SCRIPT_PROFILE_OMISSIONS) {
      omissions.push(Object.freeze({ bookNodeId, documentId, reason }));
    } else {
      omittedOmissionDetails++;
    }
  };

  const bookReadingOrder = book.structure.readingOrder;
  for (let index = 0; index < bookReadingOrder.length; index++) {
    const bookNodeId = bookReadingOrder[index]!;
    const bookNode = validated.value.nodesById.get(bookNodeId)!;
    const reference = bookNode.documentRef!;
    const document = documents.get(reference.documentId)!;
    const model = document.model;
    sourceTextUnitsUtf16 += document.sourceTextLength;

    if (processedDocuments >= resolvedLimits.maxDocuments) {
      addOmission(bookNodeId, reference.documentId, "document-budget-exceeded");
      omittedTextUnitsUtf16 += document.sourceTextLength;
      continue;
    }
    processedDocuments++;

    const result = profileCanonicalDocumentScripts(model, {
      maxBlocks: Math.min(remainingBlocks, MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS),
      maxTotalTextUnits: Math.min(remainingTextUnits, MAX_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS)
    });
    if (result.status === "rejected") {
      return failure("rejected", "canonical-document-profile-rejected", result.error.message);
    }
    if (result.status === "unavailable") {
      addOmission(bookNodeId, reference.documentId, "profile-unavailable");
      omittedTextUnitsUtf16 += document.sourceTextLength;
      continue;
    }
    if (result.status !== "complete" && result.status !== "partial") {
      return failure("rejected", "canonical-document-profile-invalid-status", "El perfil documental devolvió un estado no reconocido.");
    }
    const profile = result as CanonicalDocumentScriptProfileResult;

    results.push(Object.freeze({
      bookReadingOrderIndex: index,
      bookNodeId,
      documentId: reference.documentId,
      revision: reference.revision,
      ...(bookNode.title !== undefined ? { title: bookNode.title } : {}),
      canonicalTextFormat: model.source.sourceFormat,
      profile
    }));

    terminalTextBlocks += profile.coverage.terminalTextBlocks;
    profiledBlocks += profile.coverage.profiledBlocks;
    omittedBlocks += profile.coverage.omittedBlocks;
    profiledTextUnitsUtf16 += profile.coverage.profiledTextUnitsUtf16;
    omittedTextUnitsUtf16 += profile.coverage.omittedTextUnitsUtf16;
    remainingBlocks = Math.max(0, remainingBlocks - profile.coverage.terminalTextBlocks);
    remainingTextUnits = Math.max(0, remainingTextUnits - profile.coverage.profiledTextUnitsUtf16);
    if (profile.status === "partial") partialDocuments++;
    if (profile.writingSystem.letterCount > 0) documentsWithLetters++;
    else if (profile.status === "complete") documentsWithoutLetters++;
    if (profile.status !== "complete") documentsWithIncompleteLetterCoverage++;
    uncoveredSourceUnitsUtf16 += profile.source.uncoveredUnitsUtf16;
    ltrLetterCount += profile.direction.ltrLetterCount;
    rtlLetterCount += profile.direction.rtlLetterCount;
    unclassifiedLetterCount += profile.writingSystem.unclassifiedLetterCount;
    letterCount += profile.writingSystem.letterCount;
    codePointCount += profile.writingSystem.codePointCount;
    blocksPartiallyDetermined += profile.direction.blocksPartiallyDetermined;
    blocksUnclassified += profile.direction.blocksUnclassified;
    if (firstStrong === "none" && profile.direction.firstStrong !== "none") {
      firstStrong = profile.direction.firstStrong;
    }
    for (const script of profile.writingSystem.scripts) {
      const existing = scriptCounts.get(script.code);
      if (existing) existing.count += script.count;
      else scriptCounts.set(script.code, { count: script.count, direction: script.direction });
    }
  }

  const bookStructureComplete = book.status === "complete" &&
    book.integrity.partialDocuments === 0 &&
    book.integrity.documentCount === book.structure.readingOrder.length;
  const documentCoverageComplete = omittedDocuments === 0;
  const structuralCoverageComplete = bookStructureComplete &&
    results.length === book.structure.readingOrder.length &&
    results.every(item => item.profile.coverage.structuralCoverageComplete);
  const coverageComplete = documentCoverageComplete && structuralCoverageComplete && omittedBlocks === 0;
  const scripts = [...scriptCounts.entries()]
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([code, count]) => Object.freeze({ code, count: count.count, direction: count.direction }));
  const writingStatus: CanonicalBookScriptProfileResult["writingSystem"]["status"] =
    letterCount === 0
      ? (profiledBlocks === 0 && (omittedBlocks > 0 || omittedDocuments > 0 || !coverageComplete)
        ? "not-profiled"
        : coverageComplete ? "no-letters" : "coverage-incomplete")
      : !coverageComplete ? "coverage-incomplete"
      : scripts.length === 0 ? "unclassified"
      : scripts.length === 1 && unclassifiedLetterCount === 0 ? "single-script"
      : "mixed-script";
  const observedFlow: CanonicalBookScriptProfileResult["direction"]["observedFlow"] =
    ltrLetterCount > 0 && rtlLetterCount > 0 ? "mixed" :
    unclassifiedLetterCount > 0 && (ltrLetterCount > 0 || rtlLetterCount > 0) ? "partially-determined" :
    rtlLetterCount > 0 ? "rtl" :
    ltrLetterCount > 0 ? "ltr" :
    unclassifiedLetterCount > 0 ? "unclassified" :
    coverageComplete ? "neutral" : "partially-determined";

  const status: "complete" | "partial" = coverageComplete ? "complete" : "partial";
  const warnings: string[] = [];
  if (!bookStructureComplete) warnings.push("canonical-book-is-partial");
  if (omittedDocuments > 0) warnings.push("one-or-more-book-documents-were-not-profiled");
  if (omittedBlocks > 0) warnings.push("one-or-more-document-blocks-were-not-profiled");
  if (unclassifiedLetterCount > 0) warnings.push("one-or-more-letters-use-unclassified-scripts");

  return Object.freeze({
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-canonical-book-scripts",
    status,
    source: Object.freeze({
      projectId: book.identity.projectId,
      bookId: book.identity.bookId,
      revision: book.identity.revision,
      schemaVersion: book.schemaVersion,
      bookStatus: book.status,
      ...(book.title !== undefined ? { title: book.title } : {})
    }),
    language: Object.freeze({
      tag: "und",
      status: "undetermined",
      reason: "script-profile-does-not-detect-language"
    }),
    coverage: Object.freeze({
      bookDocuments: book.integrity.documentCount,
      profiledDocuments: results.length,
      omittedDocuments,
      sourcePartialDocuments: book.integrity.partialDocuments,
      profilePartialDocuments: partialDocuments,
      uncoveredSourceUnitsUtf16,
      terminalTextBlocks,
      profiledBlocks,
      omittedBlocks,
      sourceTextUnitsUtf16,
      profiledTextUnitsUtf16,
      omittedTextUnitsUtf16,
      documentCoverageComplete,
      structuralCoverageComplete
    }),
    writingSystem: Object.freeze({
      status: writingStatus,
      scripts: Object.freeze(scripts),
      unclassifiedLetterCount,
      letterCount,
      codePointCount,
      documentsWithLetters,
      documentsWithoutLetters,
      documentsWithIncompleteLetterCoverage,
      coverageComplete
    }),
    direction: Object.freeze({
      observedFlow,
      firstStrong,
      firstStrongScope: coverageComplete ? "complete-book" : "observed-documents-only",
      ltrLetterCount,
      rtlLetterCount,
      blocksPartiallyDetermined,
      blocksUnclassified,
      hasUnprocessedDocuments: !coverageComplete,
      limitation: "aggregated-first-strong-script-heuristic-not-full-bidi"
    }),
    documents: Object.freeze(results.slice()),
    omissions: Object.freeze(omissions.slice()),
    omittedOmissionDetails,
    warnings: Object.freeze(warnings)
  });
}
