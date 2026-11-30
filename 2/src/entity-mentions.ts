import type {
  DocumentSnapshot,
  EngineFinding,
  TextEvidence
} from "./contracts.js";
import { createTextEvidence, validateDocumentSnapshot } from "./evidence.js";

export const ENTITY_MENTION_EXTRACTOR_VERSION = "0.1.0";
export const MAX_ENTITY_CATALOG_ITEMS = 5_000;
export const MAX_ENTITY_ALIASES_PER_ENTITY = 100;
export const MAX_ENTITY_NAME_UNITS = 160;
export const MAX_ENTITY_NAME_FORMS = 10_000;
export const MAX_ENTITY_PATTERN_UNITS = 250_000;
export const MAX_ENTITY_MENTIONS = 10_000;

export interface NarrativeEntityCatalogEntry {
  readonly projectId: string;
  readonly id: string;
  readonly kind: string;
  readonly canonicalName: string;
  readonly aliases?: readonly string[];
}

export interface EntityMentionCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly matchedForm: string;
  readonly matchType: "canonical-name" | "alias";
}

export interface EntityMentionValue {
  readonly projectId: string;
  readonly surface: string;
  readonly candidates: readonly EntityMentionCandidate[];
  readonly entityIds: readonly string[];
}

export interface EntityMentionDiscoveryInput {
  readonly snapshot: DocumentSnapshot;
  readonly entities: readonly NarrativeEntityCatalogEntry[];
  readonly maxMentions?: number;
}

export interface EntityMentionDiscoveryResult {
  readonly findings: readonly EngineFinding<EntityMentionValue>[];
  readonly status: "complete" | "partial";
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedMentions: number;
}

interface FormCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly matchedForm: string;
  readonly matchType: "canonical-name" | "alias";
}

interface NormalizedText {
  readonly value: string;
  readonly originalStarts: readonly number[];
  readonly originalEnds: readonly number[];
}

function normalizeForm(value: string): string {
  return value.normalize("NFC").toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^$\\{}()|[\]\\]/gu, "\\$&");
}

function validateName(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || value.length < 1 ||
      value.length > MAX_ENTITY_NAME_UNITS || value !== value.trim() ||
      /[\r\n\u0000-\u001f]/u.test(value) || !/[\p{L}\p{N}]/u.test(value)) {
    throw new Error(label + " inválido o demasiado largo.");
  }
}

function normalizeWithSourceOffsets(text: string): NormalizedText {
  if (typeof Intl.Segmenter !== "function") {
    throw new Error("El runtime no proporciona Intl.Segmenter; no se puede garantizar el mapeo Unicode de offsets.");
  }
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const normalizedParts: string[] = [];
  const originalStarts: number[] = [];
  const originalEnds: number[] = [];

  for (const part of segmenter.segment(text)) {
    const normalized = part.segment.normalize("NFC").toLowerCase();
    normalizedParts.push(normalized);
    const originalEnd = part.index + part.segment.length;
    for (let index = 0; index < normalized.length; index += 1) {
      originalStarts.push(part.index);
      originalEnds.push(originalEnd);
    }
  }
  return {
    value: normalizedParts.join(""),
    originalStarts,
    originalEnds
  };
}

function addFormCandidate(
  groups: Map<string, FormCandidate[]>,
  normalized: string,
  candidate: FormCandidate
): void {
  const current = groups.get(normalized) ?? [];
  const previousIndex = current.findIndex(item => item.entityId === candidate.entityId);
  if (previousIndex < 0) {
    current.push(candidate);
  } else if (current[previousIndex]!.matchType === "alias" &&
      candidate.matchType === "canonical-name") {
    current[previousIndex] = candidate;
  }
  groups.set(normalized, current);
}

function buildFormGroups(
  projectId: string,
  entities: readonly NarrativeEntityCatalogEntry[]
): Map<string, FormCandidate[]> {
  if (!Array.isArray(entities) || entities.length > MAX_ENTITY_CATALOG_ITEMS) {
    throw new Error("Catálogo de entidades inválido o demasiado grande.");
  }
  const entityIds = new Set<string>();
  const groups = new Map<string, FormCandidate[]>();
  let formCount = 0;

  for (const entity of entities) {
    if (!entity || entity.projectId !== projectId ||
        typeof entity.id !== "string" || !entity.id.trim() || entity.id.length > 256 ||
        entityIds.has(entity.id) ||
        typeof entity.kind !== "string" || !entity.kind.trim() || entity.kind.length > 128) {
      throw new Error("El catálogo contiene entidades inválidas, duplicadas o de otro proyecto.");
    }
    entityIds.add(entity.id);
    validateName(entity.canonicalName, "canonicalName");

    const aliases = entity.aliases ?? [];
    if (!Array.isArray(aliases) || aliases.length > MAX_ENTITY_ALIASES_PER_ENTITY) {
      throw new Error("La lista de alias de una entidad supera el límite.");
    }

    const forms: readonly { readonly value: string; readonly matchType: FormCandidate["matchType"] }[] = [
      { value: entity.canonicalName, matchType: "canonical-name" },
      ...aliases.map(value => ({ value, matchType: "alias" as const }))
    ];
    for (const form of forms) {
      validateName(form.value, "nombre o alias");
      formCount += 1;
      if (formCount > MAX_ENTITY_NAME_FORMS) {
        throw new Error("El catálogo supera el máximo global de nombres y alias.");
      }
      const normalized = normalizeForm(form.value);
      addFormCandidate(groups, normalized, {
        entityId: entity.id,
        entityKind: entity.kind,
        matchedForm: form.value,
        matchType: form.matchType
      });
    }
  }

  for (const candidates of groups.values()) {
    candidates.sort((a, b) => a.entityId.localeCompare(b.entityId));
  }
  return groups;
}

function createFinding(
  snapshot: DocumentSnapshot,
  surface: string,
  candidates: readonly FormCandidate[],
  start: number,
  end: number
): EngineFinding<EntityMentionValue> {
  const orderedCandidates = candidates.map(candidate => ({
    entityId: candidate.entityId,
    entityKind: candidate.entityKind,
    matchedForm: candidate.matchedForm,
    matchType: candidate.matchType
  }));
  const entityIds = orderedCandidates.map(candidate => candidate.entityId).sort();
  const evidence: TextEvidence = createTextEvidence(snapshot, start, end);
  const status = entityIds.length > 1 ? "ambiguous" as const : "supported" as const;
  return {
    id: "entity-mention:" + JSON.stringify([
      snapshot.projectId, snapshot.documentId, snapshot.revision, start, end, entityIds
    ]),
    kind: "entity-mention",
    status,
    value: {
      projectId: snapshot.projectId,
      surface,
      candidates: orderedCandidates,
      entityIds
    },
    evidence: [evidence],
    explanation: status === "ambiguous"
      ? "La forma textual coincide exactamente con nombres o alias de varias entidades; no se elige una identidad."
      : "La forma textual coincide exactamente con un nombre o alias del catálogo del proyecto.",
    limitations: [
      "Una coincidencia nominal no confirma por sí sola identidad narrativa, presencia, acción ni correferencia.",
      "No se realizan coincidencias aproximadas, fusiones de entidades ni inferencias de nombres no catalogados."
    ],
    extractor: {
      name: "narrative-intelligence/entity-mentions",
      version: ENTITY_MENTION_EXTRACTOR_VERSION
    }
  };
}

/**
 * Vincula formas nominales explícitas del catálogo con apariciones literales en
 * una revisión documental. La normalización Unicode conserva el mapa de vuelta
 * a offsets UTF-16 originales; los homónimos permanecen como hallazgos ambiguos.
 */
export function discoverEntityMentions(
  input: EntityMentionDiscoveryInput
): EntityMentionDiscoveryResult {
  if (!input || typeof input !== "object") {
    throw new Error("Entrada inválida para descubrir menciones de entidades.");
  }
  validateDocumentSnapshot(input.snapshot);
  const maxMentions = input.maxMentions ?? MAX_ENTITY_MENTIONS;
  if (!Number.isSafeInteger(maxMentions) ||
      maxMentions < 1 || maxMentions > MAX_ENTITY_MENTIONS) {
    throw new Error("maxMentions debe estar entre 1 y el máximo permitido.");
  }

  const groups = buildFormGroups(input.snapshot.projectId, input.entities);
  if (groups.size === 0 || input.snapshot.text.length === 0) {
    return {
      findings: [],
      status: "complete",
      warnings: [],
      omissions: [],
      processedMentions: 0
    };
  }

  const forms = [...groups.keys()].sort((a, b) =>
    b.length - a.length || a.localeCompare(b)
  );
  const expression = "(?<![\\p{L}\\p{M}\\p{N}_])(?:" +
    forms.map(escapeRegExp).join("|") +
    ")(?![\\p{L}\\p{M}\\p{N}_])";
  if (expression.length > MAX_ENTITY_PATTERN_UNITS) {
    throw new Error("El catálogo genera un patrón excesivo; divídalo en grupos más pequeños.");
  }

  const normalizedText = normalizeWithSourceOffsets(input.snapshot.text);
  const matcher = new RegExp(expression, "gu");
  const findings: EngineFinding<EntityMentionValue>[] = [];
  let truncated = false;

  for (const match of normalizedText.value.matchAll(matcher)) {
    if (findings.length >= maxMentions) {
      truncated = true;
      break;
    }
    const normalizedStart = match.index;
    const normalizedEnd = normalizedStart + match[0].length;
    const start = normalizedText.originalStarts[normalizedStart];
    const end = normalizedText.originalEnds[normalizedEnd - 1];
    if (start === undefined || end === undefined || end <= start) {
      throw new Error("No se pudo recuperar el rango UTF-16 original de una coincidencia.");
    }
    const candidates = groups.get(match[0]);
    if (!candidates || candidates.length === 0) {
      throw new Error("La coincidencia no está vinculada al catálogo validado.");
    }
    findings.push(createFinding(
      input.snapshot,
      input.snapshot.text.slice(start, end),
      candidates,
      start,
      end
    ));
  }

  findings.sort((a, b) =>
    a.evidence[0]!.start - b.evidence[0]!.start ||
    a.evidence[0]!.end - b.evidence[0]!.end ||
    a.id.localeCompare(b.id)
  );
  return {
    findings,
    status: truncated ? "partial" : "complete",
    warnings: truncated
      ? ["Se alcanzó maxMentions; existen coincidencias posteriores sin procesar."]
      : [],
    omissions: truncated
      ? ["Las coincidencias posteriores al límite no se procesaron; su cantidad exacta no se calculó."]
      : [],
    processedMentions: findings.length
  };
}


export const ASSERTION_RECURRENCE_PRODUCER_VERSION = "0.1.0";
export const DEFAULT_ASSERTION_RECURRENCE_REFERENCE_BUDGET = 2_000;
export const MAX_ASSERTION_RECURRENCE_REFERENCE_BUDGET = 10_000;
export const MIN_ASSERTION_SENTENCE_UNITS = 12;

export interface AssertionRecurrenceReference {
  readonly assertionId: string;
  readonly assertionKind: "other";
  readonly status: "supported";
  readonly relation: "initial" | "repetition";
  readonly evidence: TextEvidence & { readonly projectId: string };
}
export interface AssertionRecurrenceDiscovery {
  readonly status: "complete" | "partial";
  readonly references: readonly AssertionRecurrenceReference[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly processedSentences: number;
}

function stableVerbatimAssertionId(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return "verbatim-sentence:" + (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Productor conservador: agrupa solo oraciones repetidas literalmente tras
 * normalizar Unicode, mayúsculas y espacios. No infiere paráfrasis ni semántica.
 */
export function discoverVerbatimAssertionRecurrence(input: {
  readonly snapshot: DocumentSnapshot;
  readonly maxReferences?: number;
}): AssertionRecurrenceDiscovery {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  validateDocumentSnapshot(input.snapshot);
  const maxReferences = input.maxReferences ?? DEFAULT_ASSERTION_RECURRENCE_REFERENCE_BUDGET;
  if (!Number.isSafeInteger(maxReferences) || maxReferences < 1 ||
      maxReferences > MAX_ASSERTION_RECURRENCE_REFERENCE_BUDGET) {
    throw new RangeError("maxReferences está fuera del presupuesto permitido.");
  }

  const groups = new Map<string, Array<{ start: number; end: number; excerpt: string }>>();
  const sentencePattern = /[^.!?。！？]+[.!?。！？]?/gu;
  let processedSentences = 0;
  let truncated = false;
  for (const match of input.snapshot.text.matchAll(sentencePattern)) {
    const raw = match[0];
    const leading = raw.length - raw.trimStart().length;
    const trailing = raw.length - raw.trimEnd().length;
    const excerpt = raw.slice(leading, raw.length - trailing);
    const start = (match.index ?? 0) + leading;
    const normalized = excerpt.normalize("NFC").toLocaleLowerCase().replace(/\s+/gu, " ").trim();
    if (normalized.length < MIN_ASSERTION_SENTENCE_UNITS) continue;
    processedSentences += 1;
    const occurrences = groups.get(normalized) ?? [];
    occurrences.push({ start, end: start + excerpt.length, excerpt });
    groups.set(normalized, occurrences);
    if (processedSentences >= maxReferences * 4) {
      truncated = true;
      break;
    }
  }

  const references: AssertionRecurrenceReference[] = [];
  for (const [normalized, occurrences] of groups) {
    if (occurrences.length < 2) continue;
    const assertionId = stableVerbatimAssertionId(normalized);
    for (let index = 0; index < occurrences.length; index += 1) {
      if (references.length >= maxReferences) {
        truncated = true;
        break;
      }
      const occurrence = occurrences[index]!;
      references.push(Object.freeze({
        assertionId,
        assertionKind: "other",
        status: "supported",
        relation: index === 0 ? "initial" : "repetition",
        evidence: Object.freeze({
          projectId: input.snapshot.projectId,
          documentId: input.snapshot.documentId,
          revision: input.snapshot.revision,
          start: occurrence.start,
          end: occurrence.end,
          excerpt: occurrence.excerpt
        })
      }));
    }
    if (references.length >= maxReferences) break;
  }

  return Object.freeze({
    status: truncated ? "partial" : "complete",
    references: Object.freeze(references),
    warnings: Object.freeze(truncated ? ["El productor alcanzó el límite de análisis o referencias."] : []),
    omissions: Object.freeze(truncated ? ["Pueden existir oraciones repetidas fuera del presupuesto procesado."] : []),
    processedSentences
  });
}
