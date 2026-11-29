import type { NarrativeEntity, TextEvidence } from "./narrative-knowledge";

/** Referencia pronominal emitida por una capa previa; nunca se reconstruye desde cero aquí. */
export interface NarrativePronounReference {
  readonly role: "speaker" | "addressee";
  readonly pronoun: string;
  readonly evidence: TextEvidence;
  readonly resolutionStatus: "unresolved";
}

interface NarrativePronounAntecedentAssessmentCandidate {
  readonly entityId: string;
  readonly entityKind: string;
  readonly mentionEvidence: TextEvidence;
  readonly pronounEvidence: TextEvidence;
  readonly distanceInUtf16: number;
  /** La entidad no contiene género/número gramatical validados. */
  readonly grammaticalCompatibility: "not-assessed";
}

export interface NarrativePronounAntecedentAssessment {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly role: "speaker" | "addressee";
  readonly pronoun: string;
  readonly pronounEvidence: TextEvidence;
  readonly candidates: readonly NarrativePronounAntecedentAssessmentCandidate[];
  readonly candidateStatus: "single-candidate" | "ambiguous" | "unresolved";
  /** Una mención candidata no equivale a correferencia confirmada. */
  readonly resolutionStatus: "not-confirmed";
  readonly reviewStatus: "candidate";
}

export interface NarrativePronounAntecedentDiscoveryInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly entities: readonly NarrativeEntity[];
  readonly references: readonly NarrativePronounReference[];
  readonly baseOffset?: number;
  readonly maxLookback?: number;
  readonly maxAssessments?: number;
}

export interface NarrativePronounAntecedentDiscoveryResult {
  readonly assessments: readonly NarrativePronounAntecedentAssessment[];
  readonly status: "complete" | "limit-reached";
  readonly processedReferences: number;
}

export const DEFAULT_NARRATIVE_PRONOUN_ANTECEDENT_LOOKBACK = 1_200;
export const MAX_NARRATIVE_PRONOUN_ANTECEDENT_LOOKBACK = 20_000;
export const MAX_NARRATIVE_PRONOUN_ANTECEDENT_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_PRONOUN_ANTECEDENT_REFERENCES = 5_000;
export const MAX_NARRATIVE_PRONOUN_ANTECEDENT_ENTITIES = 10_000;
export const MAX_NARRATIVE_PRONOUN_ANTECEDENT_ASSESSMENTS = 5_000;
const SUPPORTED_PRONOUN = /^(?:él|ella|ellos|ellas|ele|ela|eles|elas|he|she|they|le|les|lhe|lhes|him|her|them)$/iu;

function escapeRegExp(value: string): string {
  return value.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}

function validateEvidence(
  item: TextEvidence,
  input: NarrativePronounAntecedentDiscoveryInput,
  base: number
): void {
  const start = item?.start - base;
  const end = item?.end - base;
  if (!item || item.status === "stale" || item.documentId !== input.documentId ||
      item.revision !== input.revision || !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) || start < 0 || end <= start ||
      end > input.text.length || input.text.slice(start, end) !== item.excerpt) {
    throw new Error("La evidencia pronominal no coincide con el texto de la revisión vigente.");
  }
}

function validate(input: NarrativePronounAntecedentDiscoveryInput): void {
  const lookback = input?.maxLookback ?? DEFAULT_NARRATIVE_PRONOUN_ANTECEDENT_LOOKBACK;
  const max = input?.maxAssessments ?? MAX_NARRATIVE_PRONOUN_ANTECEDENT_ASSESSMENTS;
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_PRONOUN_ANTECEDENT_TEXT_UNITS ||
      !Array.isArray(input.entities) || input.entities.length > MAX_NARRATIVE_PRONOUN_ANTECEDENT_ENTITIES ||
      !Array.isArray(input.references) || input.references.length > MAX_NARRATIVE_PRONOUN_ANTECEDENT_REFERENCES ||
      !Number.isSafeInteger(lookback) || lookback < 1 || lookback > MAX_NARRATIVE_PRONOUN_ANTECEDENT_LOOKBACK ||
      !Number.isSafeInteger(max) || max < 1 || max > MAX_NARRATIVE_PRONOUN_ANTECEDENT_ASSESSMENTS ||
      (input.baseOffset !== undefined && (!Number.isSafeInteger(input.baseOffset) ||
        input.baseOffset < 0 || input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para descubrir antecedentes pronominales.");
  }
  const base = input.baseOffset ?? 0;
  const entityIds = new Set<string>();
  for (const entity of input.entities) {
    if (!entity || entity.projectId !== input.projectId || !entity.id ||
        entityIds.has(entity.id) || typeof entity.canonicalName !== "string" ||
        !entity.canonicalName.trim() || !Array.isArray(entity.aliases) ||
        entity.aliases.some((alias: string) => typeof alias !== "string" || !alias.trim())) {
      throw new Error("Las entidades para correferencia deben ser únicas, válidas y del mismo proyecto.");
    }
    entityIds.add(entity.id);
  }
  const referenceKeys = new Set<string>();
  for (const reference of input.references) {
    if (!reference || (reference.role !== "speaker" && reference.role !== "addressee") ||
        typeof reference.pronoun !== "string" || !SUPPORTED_PRONOUN.test(reference.pronoun) ||
        reference.resolutionStatus !== "unresolved") {
      throw new Error("La referencia pronominal no tiene un rol, pronombre o estado admitido.");
    }
    validateEvidence(reference.evidence, input, base);
    if (reference.evidence.excerpt.toLocaleLowerCase() !== reference.pronoun.toLocaleLowerCase()) {
      throw new Error("El pronombre declarado no coincide con su evidencia literal.");
    }
    const key = [reference.role, reference.evidence.start, reference.evidence.end].join(":");
    if (referenceKeys.has(key)) throw new Error("Referencia pronominal duplicada.");
    referenceKeys.add(key);
  }
}

interface Mention {
  readonly entity: NarrativeEntity;
  readonly start: number;
  readonly end: number;
  readonly excerpt: string;
}

function precedingMentions(
  input: NarrativePronounAntecedentDiscoveryInput,
  reference: NarrativePronounReference,
  lookback: number
): readonly Mention[] {
  const base = input.baseOffset ?? 0;
  const pronounStart = reference.evidence.start - base;
  const paragraphBreak = input.text.lastIndexOf("\n\n", Math.max(0, pronounStart - 1));
  const paragraphStart = paragraphBreak < 0 ? 0 : paragraphBreak + 2;
  const start = Math.max(paragraphStart, pronounStart - lookback);
  const window = input.text.slice(start, pronounStart);
  const found: Mention[] = [];
  for (const entity of input.entities) {
    if (entity.kind !== "character") continue;
    for (const name of [entity.canonicalName, ...entity.aliases]) {
      const expression = new RegExp("(?<![\\p{L}\\p{M}\\p{N}_])(" +
        escapeRegExp(name) + ")(?![\\p{L}\\p{M}\\p{N}_])", "giu");
      for (const match of window.matchAll(expression)) {
        const localStart = match.index!;
        found.push({
          entity, start: start + localStart, end: start + localStart + match[1]!.length,
          excerpt: match[1]!
        });
      }
    }
  }
  // Keep the closest explicit mention for each entity, not an arbitrary alias match.
  const closest = new Map<string, Mention>();
  for (const mention of found.sort((a, b) => b.end - a.end || a.start - b.start)) {
    if (!closest.has(mention.entity.id)) closest.set(mention.entity.id, mention);
  }
  return [...closest.values()].sort((a, b) => b.end - a.end || a.entity.id.localeCompare(b.entity.id));
}

/**
 * Enumera posibles antecedentes textuales anteriores a cada pronombre.
 * No confirma correferencia: el esquema de entidades no registra género,
 * número ni rasgos sintácticos suficientes para hacerlo de forma fiable.
 */
export function discoverNarrativePronounAntecedents(
  input: NarrativePronounAntecedentDiscoveryInput
): NarrativePronounAntecedentDiscoveryResult {
  validate(input);
  const base = input.baseOffset ?? 0;
  const lookback = input.maxLookback ?? DEFAULT_NARRATIVE_PRONOUN_ANTECEDENT_LOOKBACK;
  const max = input.maxAssessments ?? MAX_NARRATIVE_PRONOUN_ANTECEDENT_ASSESSMENTS;
  const processed = input.references.slice(0, max);
  const assessments = processed.map((reference, index) => {
    const mentions = precedingMentions(input, reference, lookback);
    const candidates = mentions.map(mention => ({
      entityId: mention.entity.id,
      entityKind: mention.entity.kind,
      mentionEvidence: {
        documentId: input.documentId, revision: input.revision,
        start: base + mention.start, end: base + mention.end, excerpt: mention.excerpt
      },
      pronounEvidence: reference.evidence,
      distanceInUtf16: reference.evidence.start - (base + mention.end),
      grammaticalCompatibility: "not-assessed" as const
    }));
    return {
      id: "pronoun-antecedent:" + input.documentId + ":" + input.revision + ":" +
        reference.evidence.start + ":" + index,
      projectId: input.projectId, documentId: input.documentId, revision: input.revision,
      role: reference.role, pronoun: reference.pronoun, pronounEvidence: reference.evidence,
      candidates,
      candidateStatus: candidates.length === 0 ? "unresolved" as const :
        candidates.length === 1 ? "single-candidate" as const : "ambiguous" as const,
      resolutionStatus: "not-confirmed" as const,
      reviewStatus: "candidate" as const
    };
  });
  return {
    assessments,
    status: input.references.length > max ? "limit-reached" : "complete",
    processedReferences: processed.length
  };
}
