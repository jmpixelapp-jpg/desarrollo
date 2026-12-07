import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { NarrativePronounContinuityContextReport } from "./narrative-pronoun-continuity-context.js";
import type { NarrativePronounEventContextReport } from "./narrative-pronoun-event-context.js";
import type { NarrativePronounDialogueBridgeReport } from "./narrative-pronoun-dialogue-bridge.js";

export const NARRATIVE_PRONOUN_CONTEXT_FUSION_VERSION = "0.1.0" as const;

export interface NarrativePronounFusedCandidate {
  readonly entityId: string;
  readonly matchedForm: string;
  readonly mentionEvidence: NarrativePronounReference["candidates"][number]["mentionEvidence"];
  readonly continuityRecurrence: boolean;
  readonly continuityDocumentCount: number;
  readonly continuityObservedForms: readonly string[];
  readonly eventCoLocation: boolean;
  readonly eventIds: readonly string[];
  readonly dialogueParticipantMatch: boolean;
  readonly dialogueUtteranceIds: readonly string[];
  readonly independentContextCount: number;
  readonly evidenceStrength: "multiple-context-signals" | "single-context-signal" | "no-context-signal";
}
export interface NarrativePronounFusedItem {
  readonly findingId: string;
  readonly pronoun: string;
  readonly role: NarrativePronounReference["role"];
  readonly pronounEvidence: NarrativePronounReference["pronounEvidence"];
  readonly candidateEntityIds: readonly string[];
  readonly candidates: readonly NarrativePronounFusedCandidate[];
  readonly contextAgreement: "convergent" | "partial" | "no-agreement" | "ambiguous-source";
  readonly resolutionStatus: "not-confirmed";
}
export interface NarrativePronounContextFusionReport {
  readonly version: typeof NARRATIVE_PRONOUN_CONTEXT_FUSION_VERSION;
  readonly items: readonly NarrativePronounFusedItem[];
  readonly convergentContextCount: number;
  readonly partialContextCount: number;
  readonly noAgreementCount: number;
  readonly ambiguousSourceCount: number;
  readonly limitations: readonly string[];
}

function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}

function canonicalUniqueIds(value: unknown, label: string): string[] {
  if (!Array.isArray(value)) throw new TypeError(label + " debe ser una lista de identificadores.");
  const seen = new Set<string>();
  for (const id of value) {
    canonicalId(id, label + "[]");
    if (seen.has(id)) throw new RangeError(label + " contiene identificadores duplicados.");
    seen.add(id);
  }
  return value;
}

/**
 * Consolida señales ya calculadas por continuidad, co-localización de eventos y diálogo.
 * No vuelve a interpretar el texto, no crea candidatos y nunca resuelve correferencia.
 */
export function fuseNarrativePronounContexts(input: {
  readonly references: readonly NarrativePronounReference[];
  readonly continuity: NarrativePronounContinuityContextReport;
  readonly events: NarrativePronounEventContextReport;
  readonly dialogue: NarrativePronounDialogueBridgeReport;
}): NarrativePronounContextFusionReport {
  if (!input || !Array.isArray(input.references) || input.references.length > 50_000 ||
      !input.continuity || input.continuity.version !== "0.3.0" ||
      !Array.isArray(input.continuity.contexts) ||
      !input.events || input.events.version !== "0.2.0" ||
      !Array.isArray(input.events.items) ||
      !input.dialogue || input.dialogue.version !== "0.2.0" ||
      !Array.isArray(input.dialogue.matches)) {
    throw new TypeError("Se requieren referencias y los tres informes contextuales compatibles.");
  }

  const indexByFinding = <T extends { readonly findingId: string }>(
    values: readonly T[], label: string
  ): Map<string, T> => {
    const result = new Map<string, T>();
    for (const value of values) {
      if (!value || typeof value !== "object") throw new TypeError(label + " contiene un elemento inválido.");
      canonicalId(value.findingId, label + ".findingId");
      if (result.has(value.findingId)) throw new RangeError(label + " contiene findingId duplicado.");
      result.set(value.findingId, value);
    }
    return result;
  };

  const continuityById = indexByFinding(input.continuity.contexts, "continuity.contexts");
  const eventsById = indexByFinding(input.events.items, "events.items");
  const dialogueById = indexByFinding(input.dialogue.matches, "dialogue.matches");
  const seen = new Set<string>();
  let convergentContextCount = 0, partialContextCount = 0;
  let noAgreementCount = 0, ambiguousSourceCount = 0;

  const items = input.references.map(reference => {
    if (!reference || !Array.isArray(reference.candidates) ||
        reference.resolutionStatus !== "not-confirmed") {
      throw new TypeError("Referencia inválida: la fusión exige candidatos adaptados y no confirmados.");
    }
    canonicalId(reference.findingId, "reference.findingId");
    if (seen.has(reference.findingId)) throw new RangeError("La lista de referencias repite findingId.");
    seen.add(reference.findingId);

    const continuity = continuityById.get(reference.findingId);
    const event = eventsById.get(reference.findingId);
    const dialogue = dialogueById.get(reference.findingId);
    if (!continuity || !event || !dialogue) {
      throw new RangeError("Cada referencia debe tener exactamente un resultado de continuidad, eventos y diálogo.");
    }
    if (continuity.resolutionStatus !== "not-confirmed" ||
        event.resolutionStatus !== "not-confirmed" ||
        dialogue.resolutionStatus !== "not-confirmed") {
      throw new RangeError("Ningún contexto de entrada puede llegar con resolución confirmada.");
    }

    const candidateIds = reference.candidates.map((candidate: NarrativePronounReference["candidates"][number]) => {
      if (!candidate || candidate.entityKind !== "character") {
        throw new TypeError("La fusión solo admite candidatos de personaje.");
      }
      canonicalId(candidate.entityId, "candidate.entityId");
      return candidate.entityId;
    });
    if (new Set(candidateIds).size !== candidateIds.length) {
      throw new RangeError("La referencia contiene candidatos duplicados.");
    }

    if (!Array.isArray(continuity.candidates)) {
      throw new TypeError("continuity.candidates debe ser una lista.");
    }
    if (!Array.isArray(event.eventIds) || !Array.isArray(event.candidateEntityIds) ||
        !Array.isArray(event.coLocatedCandidateEntityIds)) {
      throw new TypeError("events.items debe conservar listas explícitas de eventos y candidatos.");
    }
    const eventIdsValidated = canonicalUniqueIds(event.eventIds, "events.eventIds");
    const eventCandidateIds = new Set(canonicalUniqueIds(event.candidateEntityIds, "events.candidateEntityIds"));
    const eventCoLocatedIds = canonicalUniqueIds(event.coLocatedCandidateEntityIds, "events.coLocatedCandidateEntityIds");
    for (const entityId of eventCoLocatedIds) {
      if (!eventCandidateIds.has(entityId) || !candidateIds.includes(entityId)) {
        throw new RangeError("events.coLocatedCandidateEntityIds debe ser subconjunto de los candidatos declarados.");
      }
    }
    if (!Array.isArray(dialogue.utteranceIds) || !Array.isArray(dialogue.candidateEntityIds)) {
      throw new TypeError("dialogue.matches debe conservar listas explícitas de intervenciones y candidatos.");
    }
    canonicalUniqueIds(dialogue.utteranceIds, "dialogue.utteranceIds");
    const dialogueCandidateIds = new Set(canonicalUniqueIds(dialogue.candidateEntityIds, "dialogue.candidateEntityIds"));
    for (const entityId of dialogueCandidateIds) {
      if (!candidateIds.includes(entityId)) {
        throw new RangeError("dialogue.candidateEntityIds debe ser subconjunto de los candidatos de la referencia.");
      }
    }
    if (dialogue.participantCandidateMatch) {
      canonicalId(dialogue.participantId, "dialogue.participantId");
      if (!dialogueCandidateIds.has(dialogue.participantId) || !candidateIds.includes(dialogue.participantId)) {
        throw new RangeError("El participante de diálogo debe pertenecer a los candidatos de la referencia.");
      }
    }
    const continuityEntityIds = new Set<string>();
    for (const candidate of continuity.candidates) {
      if (!candidate || typeof candidate !== "object") {
        throw new TypeError("continuity contiene un candidato inválido.");
      }
      canonicalId(candidate.entityId, "continuity.candidate.entityId");
      if (continuityEntityIds.has(candidate.entityId)) {
        throw new RangeError("continuity contiene entityId duplicado para el mismo findingId.");
      }
      if (!candidateIds.includes(candidate.entityId)) {
        throw new RangeError("continuity.candidates debe ser subconjunto de los candidatos de la referencia.");
      }
      continuityEntityIds.add(candidate.entityId);
    }
    const continuityByEntity = new Map<string, NarrativePronounContinuityContextReport["contexts"][number]["candidates"][number]>(
      continuity.candidates
        .filter((candidate: NarrativePronounContinuityContextReport["contexts"][number]["candidates"][number]) =>
          candidate.continuityOccurrenceVerified && candidate.identityStatus === "upstream-id-unverified")
        .map((candidate: NarrativePronounContinuityContextReport["contexts"][number]["candidates"][number]) =>
          [candidate.entityId, candidate])
    );
    const eventIds = new Set(eventCoLocatedIds);
    const dialogueIds = new Set(dialogue.participantCandidateMatch && dialogue.participantId
      ? [dialogue.participantId] : []);
    const ambiguous = event.status === "ambiguous" || dialogue.status === "ambiguous";
    const candidates = reference.candidates.map((sourceCandidate: NarrativePronounReference["candidates"][number]) => {
      const entityId = sourceCandidate.entityId;
      const continuity = continuityByEntity.get(entityId);
      const continuityRecurrence = continuity !== undefined;
      const eventCoLocation = eventIds.has(entityId);
      const dialogueParticipantMatch = dialogueIds.has(entityId);
      const independentContextCount = Number(continuityRecurrence) +
        Number(eventCoLocation) + Number(dialogueParticipantMatch);
      return Object.freeze({
        entityId,
        matchedForm: sourceCandidate.matchedForm,
        mentionEvidence: sourceCandidate.mentionEvidence,
        continuityRecurrence,
        continuityDocumentCount: continuity?.recurringDocumentCount ?? 0,
        continuityObservedForms: Object.freeze([...(continuity?.observedForms ?? [])]),
        eventCoLocation,
        // The upstream event report flattens event IDs and candidate IDs separately.
        // Attribute an event ID only when that flattened relation is unambiguous:
        // exactly one containing event and exactly one co-located candidate.
        eventIds: Object.freeze(eventCoLocation && event.eventIds.length === 1 &&
          event.coLocatedCandidateEntityIds.length === 1 ? [...event.eventIds] : []),
        dialogueParticipantMatch,
        dialogueUtteranceIds: Object.freeze(dialogueParticipantMatch ? [...dialogue.utteranceIds] : []),
        independentContextCount,
        evidenceStrength: independentContextCount >= 2 ? "multiple-context-signals" as const :
          independentContextCount === 1 ? "single-context-signal" as const : "no-context-signal" as const
      });
    });
    const hasConvergence = candidates.some((candidate: NarrativePronounFusedCandidate) => candidate.independentContextCount >= 2);
    const hasAnySignal = candidates.some((candidate:NarrativePronounFusedCandidate) => candidate.independentContextCount > 0);
    const contextAgreement = ambiguous ? "ambiguous-source" as const :
      hasConvergence ? "convergent" as const :
      hasAnySignal ? "partial" as const : "no-agreement" as const;
    if (contextAgreement === "convergent") convergentContextCount += 1;
    else if (contextAgreement === "partial") partialContextCount += 1;
    else if (contextAgreement === "ambiguous-source") ambiguousSourceCount += 1;
    else noAgreementCount += 1;
    return Object.freeze({
      findingId: reference.findingId,
      pronoun: reference.pronoun,
      role: reference.role,
      pronounEvidence: reference.pronounEvidence,
      candidateEntityIds: Object.freeze(candidateIds),
      candidates: Object.freeze(candidates),
      contextAgreement,
      resolutionStatus: "not-confirmed" as const
    });
  });

  for (const [label, index] of [["continuity", continuityById], ["events", eventsById], ["dialogue", dialogueById]] as const) {
    for (const findingId of index.keys()) {
      if (!seen.has(findingId)) throw new RangeError(label + " contiene un findingId sin referencia de entrada.");
    }
  }

  return Object.freeze({
    version: NARRATIVE_PRONOUN_CONTEXT_FUSION_VERSION,
    items: Object.freeze(items),
    convergentContextCount, partialContextCount, noAgreementCount, ambiguousSourceCount,
    limitations: Object.freeze([
      "La convergencia significa coincidencia de señales contextuales preexistentes, no correferencia demostrada.",
      "Continuidad usa IDs upstream no verificados; eventos usan co-localización en una oración; diálogo usa IDs de participantes upstream y contención textual.",
      "Los IDs de evento solo se atribuyen a un candidato cuando el informe aplanado contiene exactamente un evento y un candidato co-localizado; en relaciones múltiples se conserva el indicador de co-localización pero se omiten IDs no atribuibles.",
      "Las tres señales pueden depender de la misma anotación upstream y no son necesariamente estadísticamente independientes.",
      "No se asignan puntuaciones probabilísticas, no se ordenan candidatos y no se crean candidatos nuevos.",
      "Una fuente ambigua mantiene el resultado ambiguous-source aunque otras señales coincidan.",
      "La ausencia de señal no descarta un antecedente; puede reflejar falta de cobertura o anotaciones.",
      "Todas las salidas conservan resolutionStatus not-confirmed. La confirmación requiere evaluación lingüística y evidencia adicional."
    ])
  });
}
