import type { NarrativeEntity, TextEvidence } from "./narrative-knowledge";
import type { NarrativeObservationCandidate } from "./narrative-observation-discovery";

/**
 * Recupera hipótesis conservadoras de continuidad de sujeto omitido.
 * Solo enlaza acciones adyacentes cuando la anterior tiene sujeto gramatical
 * explícito y no hay otra mención de personaje entre ambas.
 */
export interface NarrativeEllipticalSubjectCandidate {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly observationId: string;
  readonly candidateEntityId: string;
  readonly antecedentSubjectEvidence: TextEvidence;
  readonly currentActionEvidence: TextEvidence;
  readonly previousActionEvidence: TextEvidence;
  readonly distance: number;
  readonly basis: "adjacent-explicit-subject-without-intervening-character-mention";
  readonly status: "candidate";
  readonly reviewStatus: "candidate";
}

export interface NarrativeEllipticalSubjectDiscoveryInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly observations: readonly NarrativeObservationCandidate[];
  readonly entities: readonly NarrativeEntity[];
  readonly baseOffset?: number;
  readonly maxDistance?: number;
}

export const DEFAULT_NARRATIVE_ELLIPTICAL_SUBJECT_DISTANCE = 300;
export const MAX_NARRATIVE_ELLIPTICAL_SUBJECT_DISTANCE = 2_000;
export const MAX_NARRATIVE_ELLIPTICAL_SUBJECT_CANDIDATES = 2_000;
export const MAX_NARRATIVE_ELLIPTICAL_SUBJECT_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_ELLIPTICAL_SUBJECT_OBSERVATIONS = 20_000;
export const MAX_NARRATIVE_ELLIPTICAL_SUBJECT_ENTITIES = 10_000;
export const MAX_NARRATIVE_ELLIPTICAL_SUBJECT_ALIASES = 100;
export const MAX_NARRATIVE_ELLIPTICAL_SUBJECT_NAME_UNITS = 256;

function escapeRegExp(value: string): string {
  const metacharacters = new Set([".", "+", "*", "?", "^", "$", "(", ")", "|", "[", "]", "{", "}"]);
  return Array.from(value, character =>
    metacharacters.has(character) || character.charCodeAt(0) === 92
      ? String.fromCharCode(92) + character
      : character
  ).join("");
}

function containsCharacterMention(text: string, entities: readonly NarrativeEntity[]): boolean {
  for (const entity of entities) {
    if (entity.kind !== "character") continue;
    for (const name of [entity.canonicalName, ...entity.aliases]) {
      if (!name.trim()) continue;
      const expression = new RegExp(
        "(?<![\\p{L}\\p{M}\\p{N}_])" + escapeRegExp(name) +
        "(?![\\p{L}\\p{M}\\p{N}_])",
        "iu"
      );
      if (expression.test(text)) return true;
    }
  }
  return false;
}

function validate(input: NarrativeEllipticalSubjectDiscoveryInput): void {
  const maxDistance = input?.maxDistance ?? DEFAULT_NARRATIVE_ELLIPTICAL_SUBJECT_DISTANCE;
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" || input.text.length > MAX_NARRATIVE_ELLIPTICAL_SUBJECT_TEXT_UNITS ||
      !Array.isArray(input.observations) || !Array.isArray(input.entities) ||
      !Number.isSafeInteger(maxDistance) || maxDistance < 1 ||
      maxDistance > MAX_NARRATIVE_ELLIPTICAL_SUBJECT_DISTANCE ||
      (input.baseOffset !== undefined &&
        (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
          input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length))) {
    throw new Error("Contexto inválido para recuperar sujetos omitidos.");
  }
  if (input.entities.length > MAX_NARRATIVE_ELLIPTICAL_SUBJECT_ENTITIES ||
      input.observations.length > MAX_NARRATIVE_ELLIPTICAL_SUBJECT_OBSERVATIONS) {
    throw new Error("Se superó el límite de entidades u observaciones para sujetos omitidos.");
  }
  const ids = new Set<string>();
  const entitiesById = new Map<string, NarrativeEntity>();
  for (const entity of input.entities) {
    if (!entity || entity.projectId !== input.projectId ||
        typeof entity.id !== "string" || !entity.id.trim() || ids.has(entity.id) ||
        typeof entity.canonicalName !== "string" || !entity.canonicalName.trim() ||
        entity.canonicalName.length > MAX_NARRATIVE_ELLIPTICAL_SUBJECT_NAME_UNITS ||
        !Array.isArray(entity.aliases) ||
        entity.aliases.length > MAX_NARRATIVE_ELLIPTICAL_SUBJECT_ALIASES ||
        entity.aliases.some((alias: string) => typeof alias !== "string" || !alias.trim() ||
          alias.length > MAX_NARRATIVE_ELLIPTICAL_SUBJECT_NAME_UNITS)) {
      throw new Error("Las entidades deben ser únicas, válidas y pertenecer al mismo proyecto.");
    }
    ids.add(entity.id);
    entitiesById.set(entity.id, entity);
  }

  const base = input.baseOffset ?? 0;
  const observationIds = new Set<string>();
  const validateEvidence = (evidence: TextEvidence, label: string): void => {
    const start = evidence?.start - base;
    const end = evidence?.end - base;
    if (!evidence || evidence.documentId !== input.documentId ||
        evidence.revision !== input.revision || evidence.status === "stale" ||
        !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
        start < 0 || end <= start || end > input.text.length ||
        input.text.slice(start, end) !== evidence.excerpt) {
      throw new Error("La evidencia de " + label + " no coincide con el texto de la revisión vigente.");
    }
  };

  for (const observation of input.observations) {
    if (!observation || observation.projectId !== input.projectId ||
        observation.documentId !== input.documentId || observation.revision !== input.revision ||
        typeof observation.id !== "string" || !observation.id.trim() ||
        observationIds.has(observation.id) || observation.kind !== "action" ||
        typeof observation.grammaticalTense !== "string" ||
        !["past-preterite", "past-imperfect", "present", "future", "infinitive",
          "gerund", "participle", "unknown"].includes(observation.grammaticalTense) ||
        !Array.isArray(observation.mentionedCharacterIds) ||
        !Array.isArray(observation.mentionedEntityIds) ||
        !Array.isArray(observation.unresolvedReferences ?? []) ||
        !["affirmed", "negated"].includes(observation.polarity) ||
        !["narrator-asserted", "character-belief", "character-memory", "character-desire",
          "reported-speech", "hypothetical"].includes(observation.epistemicFrame)) {
      throw new Error("Las observaciones deben ser únicas y pertenecer al mismo documento y revisión.");
    }
    observationIds.add(observation.id);
    validateEvidence(observation.evidence, "observación");
    validateEvidence(observation.actionEvidence, "acción");
    if (observation.actionEvidence.start < observation.evidence.start ||
        observation.actionEvidence.end > observation.evidence.end ||
        observation.actionEvidence.excerpt !== observation.surface) {
      throw new Error("La evidencia de acción debe estar contenida en la observación.");
    }
    for (const entityId of observation.mentionedCharacterIds) {
      if (typeof entityId !== "string" || entitiesById.get(entityId)?.kind !== "character") {
        throw new Error("La observación contiene un personaje mencionado inexistente o de tipo incorrecto.");
      }
    }
    for (const entityId of observation.mentionedEntityIds) {
      if (typeof entityId !== "string" || !ids.has(entityId)) {
        throw new Error("La observación contiene una entidad mencionada inexistente.");
      }
    }
    if (observation.singleMentionedCharacterId !== undefined &&
        (!observation.mentionedCharacterIds.includes(observation.singleMentionedCharacterId) ||
          observation.mentionedCharacterIds.length !== 1)) {
      throw new Error("La mención única de personaje contradice la lista de personajes mencionados.");
    }
    for (const reference of observation.unresolvedReferences ?? []) {
      if (!reference || !Array.isArray(reference.candidateEntityIds)) {
        throw new Error("Referencia pronominal no resuelta inválida.");
      }
      if (typeof reference.pronoun !== "string" || !reference.pronoun.trim()) {
        throw new Error("La referencia pronominal debe conservar la forma literal del pronombre.");
      }
      validateEvidence(reference.evidence, "referencia pronominal");
      if (reference.evidence.start < observation.evidence.start ||
          reference.evidence.end > observation.evidence.end ||
          reference.pronoun.toLocaleLowerCase() !== reference.evidence.excerpt.toLocaleLowerCase()) {
        throw new Error("La evidencia pronominal debe estar contenida en la observación y coincidir con el pronombre.");
      }
      for (const entityId of reference.candidateEntityIds) {
        if (entitiesById.get(entityId)?.kind !== "character") {
          throw new Error("La referencia pronominal contiene una entidad personaje inexistente.");
        }
      }
    }
    const subject = observation.grammaticalSubjectCandidate;
    if (subject !== undefined) {
      if (!subject || typeof subject.entityId !== "string" || !ids.has(subject.entityId) ||
          !["active", "passive"].includes(subject.voice) ||
          !observation.mentionedCharacterIds.includes(subject.entityId)) {
        throw new Error("El sujeto gramatical candidato debe identificar un personaje mencionado.");
      }
      validateEvidence(subject.evidence, "sujeto gramatical");
      const subjectEntity = input.entities.find(entity => entity.id === subject.entityId);
      const subjectNames = subjectEntity
        ? [subjectEntity.canonicalName, ...subjectEntity.aliases]
        : [];
      if (!subjectEntity || subjectEntity.kind !== "character" ||
          !subjectNames.some(name => name.toLocaleLowerCase() === subject.evidence.excerpt.toLocaleLowerCase())) {
        throw new Error("La evidencia del sujeto no coincide con el nombre o alias de la entidad candidata.");
      }
      if (subject.evidence.start !== observation.evidence.start ||
          subject.evidence.end > observation.evidence.end) {
        throw new Error("La evidencia del sujeto debe estar contenida en la observación.");
      }
    }
  }
}

function localOffset(absolute: number, base: number): number {
  return absolute - base;
}

/**
 * Devuelve únicamente candidatos sin confirmar. No propaga sujetos de una
 * hipótesis previa: la acción antecedente debe contener sujeto explícito.
 */
export function discoverNarrativeEllipticalSubjects(
  input: NarrativeEllipticalSubjectDiscoveryInput
): readonly NarrativeEllipticalSubjectCandidate[] {
  validate(input);
  const base = input.baseOffset ?? 0;
  const maxDistance = input.maxDistance ?? DEFAULT_NARRATIVE_ELLIPTICAL_SUBJECT_DISTANCE;
  const characters = input.entities.filter(entity => entity.kind === "character");
  const ordered = [...input.observations].sort((a, b) =>
    a.evidence.start - b.evidence.start || a.evidence.end - b.evidence.end
  );
  const candidates: NarrativeEllipticalSubjectCandidate[] = [];

  for (let index = 1; index < ordered.length && candidates.length < MAX_NARRATIVE_ELLIPTICAL_SUBJECT_CANDIDATES; index++) {
    const previous = ordered[index - 1]!;
    const current = ordered[index]!;
    const subject = previous.grammaticalSubjectCandidate;
    if (!subject || subject.voice !== "active" ||
        previous.grammaticalTense === "infinitive" || previous.grammaticalTense === "gerund" ||
        previous.grammaticalTense === "participle" || previous.grammaticalTense === "unknown" ||
        current.grammaticalTense === "infinitive" || current.grammaticalTense === "gerund" ||
        current.grammaticalTense === "participle" || current.grammaticalTense === "unknown" ||
        previous.epistemicFrame !== "narrator-asserted" ||
        current.epistemicFrame !== "narrator-asserted" ||
        (current.unresolvedReferences?.length ?? 0) > 0 ||
        current.grammaticalSubjectCandidate ||
        current.mentionedCharacterIds.length !== 0) continue;

    const distance = current.evidence.start - previous.evidence.end;
    if (distance < 0 || distance > maxDistance) continue;

    const previousEnd = localOffset(previous.evidence.end, base);
    const currentStart = localOffset(current.evidence.start, base);
    const gap = input.text.slice(previousEnd, currentStart);
    if (/(?:\r?\n[ \t]*){2,}|\u2028\s*\u2028|\u2029/u.test(gap) ||
        containsCharacterMention(gap, characters)) continue;

    const subjectEntity = characters.find(entity => entity.id === subject.entityId);
    if (!subjectEntity) continue;

    candidates.push({
      id: "elliptical-subject:" + input.documentId + ":" + input.revision + ":" +
        current.evidence.start + ":" + subject.entityId,
      projectId: input.projectId,
      documentId: input.documentId,
      revision: input.revision,
      observationId: current.id,
      candidateEntityId: subject.entityId,
      antecedentSubjectEvidence: subject.evidence,
      currentActionEvidence: current.actionEvidence,
      previousActionEvidence: previous.actionEvidence,
      distance,
      basis: "adjacent-explicit-subject-without-intervening-character-mention",
      status: "candidate",
      reviewStatus: "candidate"
    });
  }
  return candidates;
}
