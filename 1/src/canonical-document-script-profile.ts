import type {
  CanonicalDocumentNodeKind,
  CanonicalTextDocumentModel
} from "./canonical-document-model.js";
import {
  MAX_SCRIPT_PROFILE_TEXT_UNITS,
  profileUnicodeScriptAndDirection
} from "./unicode-script-profile.js";
import type {
  ScriptDirection,
  UnicodeScriptCode
} from "./unicode-script-profile.js";

export const MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS = 100_000;
export const MAX_CANONICAL_SCRIPT_PROFILE_BLOCK_TEXT_UNITS = 256 * 1024;
export const DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS = 25_000;
export const MAX_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS = 16 * 1024 * 1024;
export const DEFAULT_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS = 16 * 1024 * 1024;
export const MAX_CANONICAL_SCRIPT_PROFILE_NODES = 1_000_000;
export const MAX_CANONICAL_SCRIPT_PROFILE_OMISSION_DETAILS = 1_000;

export interface CanonicalDocumentScriptProfileLimits {
  readonly maxBlocks?: number;
  readonly maxTotalTextUnits?: number;
}

export interface CanonicalDocumentScriptBlockProfile {
  readonly readingOrderIndex: number;
  readonly nodeId: string;
  readonly kind: Exclude<CanonicalDocumentNodeKind, "document" | "separator">;
  readonly startUtf16: number;
  readonly endUtf16: number;
  readonly profile: Extract<ReturnType<typeof profileUnicodeScriptAndDirection>, { status: "complete" }>;
}

export interface CanonicalDocumentScriptProfileResult {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-canonical-document-scripts";
  readonly status: "complete" | "partial";
  readonly source: {
    readonly projectId: string;
    readonly documentId: string;
    readonly revision: number;
    readonly sourceFormat: "txt" | "md";
    readonly documentTextLengthUtf16: number;
    readonly canonicalModelStatus: "complete" | "partial";
    readonly reconstructionExact: boolean;
    readonly uncoveredUnitsUtf16: number;
    readonly segmenterVersion: string;
  };
  readonly language: {
    readonly tag: "und";
    readonly status: "undetermined";
    readonly reason: "script-profile-does-not-detect-language";
  };
  readonly coverage: {
    readonly readingOrderEntries: number;
    readonly terminalTextBlocks: number;
    readonly profiledBlocks: number;
    readonly omittedBlocks: number;
    readonly profiledTextUnitsUtf16: number;
    readonly omittedTextUnitsUtf16: number;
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
    readonly blocksWithLetters: number;
    readonly blocksWithoutLetters: number;
  };
  readonly direction: {
    /** Direction observed in the profiled blocks only, not a layout instruction. */
    readonly observedFlow: "ltr" | "rtl" | "mixed" | "neutral" | "partially-determined" | "unclassified";
    readonly firstStrong: "ltr" | "rtl" | "none";
    readonly ltrLetterCount: number;
    readonly rtlLetterCount: number;
    readonly blocksPartiallyDetermined: number;
    readonly blocksUnclassified: number;
    readonly hasUnprocessedBlocks: boolean;
    readonly limitation: "aggregated-first-strong-script-heuristic-not-full-bidi";
  };
  readonly blocks: readonly CanonicalDocumentScriptBlockProfile[];
  readonly omissions: readonly {
    readonly nodeId: string;
    readonly reason: "block-exceeds-profile-limit" | "document-text-budget-exceeded" | "block-budget-exceeded" | "profile-unavailable";
  }[];
  readonly omittedOmissionDetails: number;
  readonly warnings: readonly string[];
}

export interface CanonicalDocumentScriptProfileFailure {
  readonly contractVersion: "1.0.0";
  readonly engineVersion: "0.1.0";
  readonly operation: "profile-canonical-document-scripts";
  readonly status: "rejected" | "unavailable";
  readonly source: null;
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
}

export type CanonicalDocumentScriptProfileOutcome =
  | CanonicalDocumentScriptProfileResult
  | CanonicalDocumentScriptProfileFailure;

type RecordValue = Record<string, unknown>;
type ProfiledBlock = CanonicalDocumentScriptBlockProfile;
type OmissionReason = CanonicalDocumentScriptProfileResult["omissions"][number]["reason"];

const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const nonempty = (value: unknown, max = 2048): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

const NODE_KINDS = new Set<CanonicalDocumentNodeKind>([
  "document", "paragraph", "heading", "list", "list-item", "blockquote",
  "code", "table", "thematic-break", "separator"
]);

function failure(
  status: "rejected" | "unavailable",
  code: string,
  message: string
): CanonicalDocumentScriptProfileFailure {
  return {
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-canonical-document-scripts",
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
  for (let index = 0; index < text.length; index++) {
    const current = text.charCodeAt(index);
    if (current >= 0xd800 && current <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      index++;
    } else if (current >= 0xdc00 && current <= 0xdfff) {
      return true;
    }
  }
  return false;
}

interface ValidatedCanonicalDocument {
  readonly model: CanonicalTextDocumentModel;
  readonly nodesById: ReadonlyMap<string, CanonicalTextDocumentModel["structure"]["nodes"][number]>;
}

function validateCanonicalModel(input: unknown):
  | { readonly ok: true; readonly value: ValidatedCanonicalDocument }
  | { readonly ok: false; readonly code: string; readonly message: string } {
  if (!isRecord(input)) {
    return { ok: false, code: "invalid-canonical-model", message: "El modelo canónico debe ser un objeto." };
  }
  const identity = input.identity;
  const source = input.source;
  const integrity = input.integrity;
  const structure = input.structure;
  const text = input.text;

  if (input.schemaVersion !== "1.0.0" || input.contractVersion !== "1.0.0" ||
      input.engineVersion !== "0.1.0" ||
      (input.status !== "complete" && input.status !== "partial") ||
      !isRecord(identity) || !nonempty(identity.projectId, 512) ||
      !nonempty(identity.documentId, 512) || !safeInteger(identity.revision) || identity.revision < 0 ||
      !isRecord(source) || (source.sourceFormat !== "txt" && source.sourceFormat !== "md") ||
      !safeInteger(source.textLengthUtf16) || typeof text !== "string" ||
      text.length > 64 * 1024 * 1024 || source.textLengthUtf16 !== text.length ||
      hasIllFormedUtf16(text) ||
      !isRecord(integrity) || typeof integrity.reconstructionExact !== "boolean" ||
      !safeInteger(integrity.coveredUnitsUtf16) || integrity.coveredUnitsUtf16 < 0 ||
      !safeInteger(integrity.uncoveredUnitsUtf16) || integrity.uncoveredUnitsUtf16 < 0 ||
      integrity.coveredUnitsUtf16 + integrity.uncoveredUnitsUtf16 !== text.length ||
      typeof input.omittedIssues !== "number" || !Number.isSafeInteger(input.omittedIssues) || input.omittedIssues < 0 ||
      !isRecord(structure) || !nonempty(structure.rootId) ||
      !Array.isArray(structure.nodes) || !Array.isArray(structure.readingOrder) ||
      structure.nodes.length === 0 || structure.nodes.length > MAX_CANONICAL_SCRIPT_PROFILE_NODES ||
      structure.readingOrder.length > MAX_CANONICAL_SCRIPT_PROFILE_NODES ||
      !isRecord(input.provenance) || !nonempty(input.provenance.segmenterVersion, 64)) {
    return { ok: false, code: "invalid-canonical-model", message: "El esquema, identidad, revisión, texto, integridad o estructura del modelo canónico no es válido." };
  }

  const model = input as unknown as CanonicalTextDocumentModel;
  const nodesById = new Map<string, CanonicalTextDocumentModel["structure"]["nodes"][number]>();
  const nodeOrders = new Set<number>();
  for (const raw of structure.nodes as unknown[]) {
    if (!isRecord(raw) || !nonempty(raw.id) || !NODE_KINDS.has(raw.kind as CanonicalDocumentNodeKind) ||
        !safeInteger(raw.order) || raw.order < 0 || !Array.isArray(raw.childIds) ||
        !isRecord(raw.sourceRange) || !safeInteger(raw.sourceRange.startUtf16) ||
        !safeInteger(raw.sourceRange.endUtf16) || raw.sourceRange.startUtf16 < 0 ||
        raw.sourceRange.endUtf16 < raw.sourceRange.startUtf16 ||
        (raw.kind !== "document" && raw.sourceRange.endUtf16 === raw.sourceRange.startUtf16) ||
        raw.sourceRange.endUtf16 > text.length ||
        splitsSurrogatePair(text, raw.sourceRange.startUtf16) ||
        splitsSurrogatePair(text, raw.sourceRange.endUtf16) ||
        (raw.sourceRange.excerpt !== undefined &&
          (typeof raw.sourceRange.excerpt !== "string" ||
           raw.sourceRange.excerpt !== text.slice(raw.sourceRange.startUtf16, raw.sourceRange.endUtf16)))) {
      return { ok: false, code: "invalid-canonical-node", message: "Un nodo canónico tiene tipo, ID, rango, extracto u offsets UTF-16 inválidos." };
    }
    if (nodesById.has(raw.id)) {
      return { ok: false, code: "duplicate-canonical-node-id", message: "El modelo contiene IDs de nodo duplicados." };
    }
    if (nodeOrders.has(raw.order)) {
      return { ok: false, code: "duplicate-canonical-node-order", message: "El orden interno de nodos canónicos contiene posiciones duplicadas." };
    }
    if (raw.order !== nodeOrders.size) {
      return { ok: false, code: "invalid-canonical-node-order", message: "El orden de los nodos no coincide con su posición preorden en el modelo canónico." };
    }
    nodeOrders.add(raw.order);
    nodesById.set(raw.id, raw as unknown as CanonicalTextDocumentModel["structure"]["nodes"][number]);
  }

  const root = nodesById.get(structure.rootId);
  if (!root || root.kind !== "document" || root.order !== 0 || root.parentId !== undefined ||
      structure.nodes[0] === undefined || (structure.nodes[0] as RecordValue).id !== structure.rootId ||
      root.sourceRange.startUtf16 !== 0 || root.sourceRange.endUtf16 !== text.length ||
      !Array.isArray(root.childIds)) {
    return { ok: false, code: "invalid-canonical-root", message: "La raíz canónica no cubre exactamente el texto del documento." };
  }

  if (nodeOrders.size !== nodesById.size ||
      [...nodeOrders].some(order => order >= nodesById.size)) {
    return { ok: false, code: "invalid-canonical-node-order", message: "El orden interno de nodos canónicos no es continuo." };
  }

  const childReferences = new Set<string>();
  for (const node of nodesById.values()) {
    for (const childId of node.childIds) {
      if (typeof childId !== "string" || childReferences.has(childId)) {
        return { ok: false, code: "invalid-canonical-child-reference", message: "Un ID de hijo se repite o no es una cadena." };
      }
      const child = nodesById.get(childId);
      if (!child || child.parentId !== node.id ||
          child.sourceRange.startUtf16 < node.sourceRange.startUtf16 ||
          child.sourceRange.endUtf16 > node.sourceRange.endUtf16) {
        return { ok: false, code: "invalid-canonical-child-reference", message: "La relación padre/hijo o los rangos estructurales no son coherentes." };
      }
      childReferences.add(childId);
    }
  }
  for (const node of nodesById.values()) {
    if (node.id === root.id) continue;
    if (!node.parentId || !nodesById.has(node.parentId) || !childReferences.has(node.id)) {
      return { ok: false, code: "orphan-canonical-node", message: "El modelo contiene un nodo sin padre estructural verificable." };
    }
  }


  // A container's terminal children must account for its complete source span.
  for (const node of nodesById.values()) {
    if (node.id === root.id || node.childIds.length === 0) continue;
    let childCursor = node.sourceRange.startUtf16;
    for (const childId of node.childIds) {
      const child = nodesById.get(childId);
      if (!child || child.sourceRange.startUtf16 !== childCursor) {
        return { ok: false, code: "incomplete-canonical-container-coverage", message: "Los hijos de un contenedor no cubren su rango fuente de forma contigua." };
      }
      childCursor = child.sourceRange.endUtf16;
    }
    if (childCursor !== node.sourceRange.endUtf16) {
      return { ok: false, code: "incomplete-canonical-container-coverage", message: "Los hijos de un contenedor no cubren el final de su rango fuente." };
    }
  }

  // Recompute top-level coverage from the root children instead of trusting declared metrics.
  let coveredUnitsUtf16 = 0;
  let rootCursor = 0;
  let reconstructionExact = true;
  for (const childId of root.childIds) {
    const child = nodesById.get(childId);
    if (!child || child.sourceRange.startUtf16 < rootCursor) {
      return { ok: false, code: "overlapping-canonical-root-children", message: "Los rangos de los hijos raíz se solapan o están fuera de orden." };
    }
    if (child.sourceRange.startUtf16 !== rootCursor) reconstructionExact = false;
    coveredUnitsUtf16 += child.sourceRange.endUtf16 - child.sourceRange.startUtf16;
    rootCursor = child.sourceRange.endUtf16;
  }
  if (rootCursor !== text.length) reconstructionExact = false;
  const uncoveredUnitsUtf16 = text.length - coveredUnitsUtf16;
  if (integrity.coveredUnitsUtf16 !== coveredUnitsUtf16 ||
      integrity.uncoveredUnitsUtf16 !== uncoveredUnitsUtf16 ||
      integrity.reconstructionExact !== reconstructionExact) {
    return { ok: false, code: "canonical-integrity-mismatch", message: "Las métricas de integridad declaradas no coinciden con la cobertura recalculada desde los nodos raíz." };
  }

  const reachable = new Set<string>([root.id]);
  const pendingNodeIds = [...root.childIds];
  while (pendingNodeIds.length > 0) {
    const nodeId = pendingNodeIds.pop()!;
    if (reachable.has(nodeId)) {
      return { ok: false, code: "cyclic-canonical-structure", message: "La jerarquía canónica contiene un ciclo o un hijo repetido." };
    }
    const node = nodesById.get(nodeId);
    if (!node) {
      return { ok: false, code: "invalid-canonical-child-reference", message: "La jerarquía referencia un nodo inexistente." };
    }
    reachable.add(nodeId);
    for (const childId of node.childIds) pendingNodeIds.push(childId);
  }
  if (reachable.size !== nodesById.size) {
    return { ok: false, code: "disconnected-canonical-structure", message: "El modelo contiene nodos no alcanzables desde la raíz del documento." };
  }

  const orderIds = new Set<string>();
  let previousEnd = 0;
  for (const rawId of structure.readingOrder as unknown[]) {
    if (typeof rawId !== "string" || orderIds.has(rawId)) {
      return { ok: false, code: "invalid-canonical-reading-order", message: "El orden de lectura contiene un ID inválido o duplicado." };
    }
    const node = nodesById.get(rawId);
    if (!node || node.kind === "document" || node.childIds.length !== 0 ||
        node.sourceRange.startUtf16 < previousEnd) {
      return { ok: false, code: "invalid-canonical-reading-order", message: "El orden de lectura referencia nodos ausentes, contenedores, rangos solapados o posiciones fuera de secuencia." };
    }
    previousEnd = node.sourceRange.endUtf16;
    orderIds.add(rawId);
  }

  for (const node of nodesById.values()) {
    if (node.id === root.id) continue;
    if (node.childIds.length === 0 && !orderIds.has(node.id)) {
      return { ok: false, code: "incomplete-canonical-reading-order", message: "Un nodo terminal no aparece en el orden de lectura." };
    }
    if (node.childIds.length > 0 && orderIds.has(node.id)) {
      return { ok: false, code: "container-in-canonical-reading-order", message: "Un contenedor con hijos no debe perfilarse además de sus elementos terminales." };
    }
  }

  return { ok: true, value: { model, nodesById } };
}

function resolveLimits(input: unknown):
  | { readonly ok: true; readonly maxBlocks: number; readonly maxTotalTextUnits: number }
  | { readonly ok: false } {
  if (input === undefined) {
    return {
      ok: true,
      maxBlocks: DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS,
      maxTotalTextUnits: DEFAULT_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS
    };
  }
  if (!isRecord(input)) return { ok: false };
  const maxBlocks = input.maxBlocks === undefined
    ? DEFAULT_CANONICAL_SCRIPT_PROFILE_BLOCKS : input.maxBlocks;
  const maxTotalTextUnits = input.maxTotalTextUnits === undefined
    ? DEFAULT_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS : input.maxTotalTextUnits;
  if (!safeInteger(maxBlocks) || maxBlocks < 0 || maxBlocks > MAX_CANONICAL_SCRIPT_PROFILE_BLOCKS ||
      !safeInteger(maxTotalTextUnits) || maxTotalTextUnits < 0 ||
      maxTotalTextUnits > MAX_CANONICAL_SCRIPT_PROFILE_TEXT_UNITS) {
    return { ok: false };
  }
  return { ok: true, maxBlocks, maxTotalTextUnits };
}

function addOmission(
  omissions: { nodeId: string; reason: OmissionReason }[],
  omittedOmissionDetails: { value: number },
  nodeId: string,
  reason: OmissionReason
): void {
  if (omissions.length < MAX_CANONICAL_SCRIPT_PROFILE_OMISSION_DETAILS) {
    omissions.push(Object.freeze({ nodeId, reason }));
  } else {
    omittedOmissionDetails.value++;
  }
}

export function profileCanonicalDocumentScripts(
  canonicalDocument: unknown,
  limits?: CanonicalDocumentScriptProfileLimits
): CanonicalDocumentScriptProfileOutcome {
  const validated = validateCanonicalModel(canonicalDocument);
  if (!validated.ok) return failure("rejected", validated.code, validated.message);
  const resolvedLimits = resolveLimits(limits);
  if (!resolvedLimits.ok) {
    return failure("rejected", "invalid-profile-limits", "Los límites deben ser enteros no negativos y no superar los máximos.");
  }

  const { model, nodesById } = validated.value;
  const profiles: ProfiledBlock[] = [];
  const omissions: { nodeId: string; reason: OmissionReason }[] = [];
  const omittedOmissionDetails = { value: 0 };
  let terminalTextBlocks = 0;
  let attemptedBlocks = 0;
  let omittedBlocks = 0;
  let profiledTextUnitsUtf16 = 0;
  let omittedTextUnitsUtf16 = 0;
  let ltrLetterCount = 0;
  let rtlLetterCount = 0;
  let unclassifiedLetterCount = 0;
  let letterCount = 0;
  let codePointCount = 0;
  let blocksWithLetters = 0;
  let blocksWithoutLetters = 0;
  let blocksPartiallyDetermined = 0;
  let blocksUnclassified = 0;
  let firstStrong: "ltr" | "rtl" | "none" = "none";
  const scriptCounts = new Map<UnicodeScriptCode, { count: number; direction: ScriptDirection }>();

  const skip = (nodeId: string, textUnits: number, reason: OmissionReason) => {
    omittedBlocks++;
    omittedTextUnitsUtf16 += textUnits;
    addOmission(omissions, omittedOmissionDetails, nodeId, reason);
  };

  const readingOrder = model.structure.readingOrder;
  for (let readingOrderIndex = 0; readingOrderIndex < readingOrder.length; readingOrderIndex++) {
    const nodeId = readingOrder[readingOrderIndex]!;
    const node = nodesById.get(nodeId)!;
    if (node.kind === "separator") continue;
    terminalTextBlocks++;

    const startUtf16 = node.sourceRange.startUtf16;
    const endUtf16 = node.sourceRange.endUtf16;
    const textUnits = endUtf16 - startUtf16;

    if (attemptedBlocks >= resolvedLimits.maxBlocks) {
      skip(nodeId, textUnits, "block-budget-exceeded");
      continue;
    }
    attemptedBlocks++;
    if (textUnits > MAX_CANONICAL_SCRIPT_PROFILE_BLOCK_TEXT_UNITS) {
      skip(nodeId, textUnits, "block-exceeds-profile-limit");
      continue;
    }
    if (profiledTextUnitsUtf16 + textUnits > resolvedLimits.maxTotalTextUnits) {
      skip(nodeId, textUnits, "document-text-budget-exceeded");
      continue;
    }

    const blockText = model.text.slice(startUtf16, endUtf16);
    const profile = profileUnicodeScriptAndDirection({
      projectId: model.identity.projectId,
      documentId: model.identity.documentId,
      revision: model.identity.revision,
      blockId: node.id,
      startUtf16,
      documentTextLengthUtf16: model.text.length,
      text: blockText
    });
    if (profile.status !== "complete") {
      skip(nodeId, textUnits, "profile-unavailable");
      continue;
    }

    const blockProfile: ProfiledBlock = Object.freeze({
      readingOrderIndex,
      nodeId,
      kind: node.kind as Exclude<CanonicalDocumentNodeKind, "document" | "separator">,
      startUtf16,
      endUtf16,
      profile
    });
    profiles.push(blockProfile);
    profiledTextUnitsUtf16 += textUnits;
    ltrLetterCount += profile.direction.ltrLetterCount;
    rtlLetterCount += profile.direction.rtlLetterCount;
    unclassifiedLetterCount += profile.writingSystem.unclassifiedLetterCount;
    letterCount += profile.writingSystem.letterCount;
    codePointCount += profile.writingSystem.codePointCount;
    if (profile.writingSystem.letterCount > 0) blocksWithLetters++;
    else blocksWithoutLetters++;
    if (profile.direction.flow === "partially-determined" || profile.writingSystem.unclassifiedLetterCount > 0) blocksPartiallyDetermined++;
    if (profile.direction.flow === "unclassified") blocksUnclassified++;
    if (firstStrong === "none" && profile.direction.firstStrong !== "none") {
      firstStrong = profile.direction.firstStrong;
    }
    for (const script of profile.writingSystem.scripts) {
      const existing = scriptCounts.get(script.code);
      if (existing) existing.count += script.count;
      else scriptCounts.set(script.code, { count: script.count, direction: script.direction });
    }
  }

  const scripts = [...scriptCounts.entries()]
    .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
    .map(([code, count]) => Object.freeze({ code, count: count.count, direction: count.direction }));
  const structuralCoverageComplete = model.status === "complete" &&
    model.integrity.reconstructionExact && model.integrity.uncoveredUnitsUtf16 === 0;
  const writingStatus: CanonicalDocumentScriptProfileResult["writingSystem"]["status"] =
    letterCount === 0
      ? (omittedBlocks > 0 || !structuralCoverageComplete
        ? (profiles.length === 0 ? "not-profiled" : "coverage-incomplete")
        : unclassifiedLetterCount > 0 ? "unclassified" : "no-letters")
      : scripts.length === 0 ? "unclassified"
      : scripts.length === 1 && unclassifiedLetterCount === 0 ? "single-script" : "mixed-script";

  const observedFlow: CanonicalDocumentScriptProfileResult["direction"]["observedFlow"] =
    ltrLetterCount > 0 && rtlLetterCount > 0 ? "mixed" :
    unclassifiedLetterCount > 0 && (ltrLetterCount > 0 || rtlLetterCount > 0) ? "partially-determined" :
    rtlLetterCount > 0 ? "rtl" :
    ltrLetterCount > 0 ? "ltr" :
    unclassifiedLetterCount > 0 ? "unclassified" :
    omittedBlocks > 0 || !structuralCoverageComplete ? "partially-determined" : "neutral";
  const status: "complete" | "partial" =
    structuralCoverageComplete && omittedBlocks === 0 ? "complete" : "partial";
  const warnings: string[] = [];
  if (!structuralCoverageComplete) warnings.push("canonical-document-structure-is-partial");
  if (omittedBlocks > 0) warnings.push("one-or-more-text-blocks-were-not-profiled");
  if (unclassifiedLetterCount > 0) warnings.push("one-or-more-letters-use-unclassified-scripts");

  const frozenProfiles = Object.freeze(profiles.slice());
  const frozenOmissions = Object.freeze(omissions.slice());
  return Object.freeze({
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "profile-canonical-document-scripts",
    status,
    source: Object.freeze({
      projectId: model.identity.projectId,
      documentId: model.identity.documentId,
      revision: model.identity.revision,
      sourceFormat: model.source.sourceFormat,
      documentTextLengthUtf16: model.text.length,
      canonicalModelStatus: model.status,
      reconstructionExact: model.integrity.reconstructionExact,
      uncoveredUnitsUtf16: model.integrity.uncoveredUnitsUtf16,
      segmenterVersion: model.provenance.segmenterVersion
    }),
    language: Object.freeze({
      tag: "und",
      status: "undetermined",
      reason: "script-profile-does-not-detect-language"
    }),
    coverage: Object.freeze({
      readingOrderEntries: readingOrder.length,
      terminalTextBlocks,
      profiledBlocks: profiles.length,
      omittedBlocks,
      profiledTextUnitsUtf16,
      omittedTextUnitsUtf16,
      structuralCoverageComplete
    }),
    writingSystem: Object.freeze({
      status: writingStatus,
      scripts: Object.freeze(scripts),
      unclassifiedLetterCount,
      letterCount,
      codePointCount,
      blocksWithLetters,
      blocksWithoutLetters,
      coverageComplete: structuralCoverageComplete && omittedBlocks === 0
    }),
    direction: Object.freeze({
      observedFlow,
      firstStrong,
      ltrLetterCount,
      rtlLetterCount,
      blocksPartiallyDetermined,
      blocksUnclassified,
      hasUnprocessedBlocks: omittedBlocks > 0 || !structuralCoverageComplete,
      limitation: "aggregated-first-strong-script-heuristic-not-full-bidi"
    }),
    blocks: frozenProfiles,
    omissions: frozenOmissions,
    omittedOmissionDetails: omittedOmissionDetails.value,
    warnings: Object.freeze(warnings)
  });
}
