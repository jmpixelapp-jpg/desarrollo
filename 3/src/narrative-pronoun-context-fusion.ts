import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { NarrativePronounContinuityContextReport } from "./narrative-pronoun-continuity-context.js";
import type { NarrativePronounEventContextReport } from "./narrative-pronoun-event-context.js";
import type { NarrativePronounDialogueBridgeReport } from "./narrative-pronoun-dialogue-bridge.js";

export const NARRATIVE_PRONOUN_CONTEXT_FUSION_VERSION = "0.1.0" as const;

export interface NarrativePronounFusedCandidate {
  readonly entityId: string;
  readonly continuityRecurrence: boolean;
  readonly eventCoLocation: boolean;
  readonly dialogueParticipantMatch: boolean;
  readonly independentContextCount: number;
  readonly evidenceStrength: "multiple-context-signals" | "single-context-signal" | "no-context-signal";
}
export interface NarrativePronounFusedItem {
  readonly findingId: string;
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
  const orderedReferences = [...input.references];
  for (const reference of orderedReferences) {
    if (!reference || !Array.isArray(reference.candidates) ||
        reference.resolutionStatus !== "not-confirmed") {
      throw new TypeError("Referencia inválida: la fusión exige candidatos adaptados y no confirmados.");
    }
    canonicalId(reference.findingId, "reference.findingId");
  }
  // References have no ranking contract; keep report item order stable across input permutations.
  orderedReferences.sort((a, b) => a.findingId < b.findingId ? -1 : a.findingId > b.findingId ? 1 : 0);

  const seen = new Set<string>();
  let convergentContextCount = 0, partialContextCount = 0;
  let noAgreementCount = 0, ambiguousSourceCount = 0;

  const items = orderedReferences.map(reference => {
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
    // Candidate lists carry no ranking contract; canonicalize them for reproducible reports.
    candidateIds.sort((a: string, b: string) => a < b ? -1 : a > b ? 1 : 0);

    const assertCandidateSubset = (ids: readonly string[], label: string): Set<string> => {
      if (!Array.isArray(ids)) throw new TypeError(label + " debe ser una lista.");
      const result = new Set<string>();
      for (const id of ids) {
        canonicalId(id, label + ".entityId");
        if (result.has(id)) throw new RangeError(label + " contiene entityId duplicado.");
        if (!candidateIds.includes(id)) throw new RangeError(label + " introduce un candidato ajeno a la referencia pronominal.");
        result.add(id);
      }
      return result;
    };
    const continuityCandidateIds = assertCandidateSubset(
      continuity.candidates.map((candidate: NarrativePronounContinuityContextReport["contexts"][number]["candidates"][number]) => candidate.entityId), "continuity.candidates"
    );
    const eventCandidateIds = assertCandidateSubset(event.candidateEntityIds, "event.candidateEntityIds");
    const eventCoLocatedIds = assertCandidateSubset(event.coLocatedCandidateEntityIds, "event.coLocatedCandidateEntityIds");
    for (const id of eventCoLocatedIds) {
      if (!eventCandidateIds.has(id)) throw new RangeError("Un candidato co-localizado no figura en la lista de candidatos del evento.");
    }
    const dialogueCandidateIds = assertCandidateSubset(dialogue.candidateEntityIds, "dialogue.candidateEntityIds");
    if (dialogue.participantCandidateMatch) {
      canonicalId(dialogue.participantId, "dialogue.participantId");
      if (!dialogueCandidateIds.has(dialogue.participantId)) {
        throw new RangeError("El participante de diálogo marcado como candidato no pertenece a la lista de candidatos.");
      }
    }
    if (candidateIds.some((id: string) => !continuityCandidateIds.has(id)) ||
        candidateIds.some((id: string) => !eventCandidateIds.has(id)) ||
        candidateIds.some((id: string) => !dialogueCandidateIds.has(id))) {
      throw new RangeError("Los tres contextos deben conservar todos los candidatos de la referencia.");
    }

    const continuityIds = new Set(continuity.candidates
      .filter((candidate: NarrativePronounContinuityContextReport["contexts"][number]["candidates"][number]) => candidate.continuityOccurrenceVerified &&
        candidate.identityStatus === "upstream-id-unverified")
      .map((candidate: NarrativePronounContinuityContextReport["contexts"][number]["candidates"][number]) => candidate.entityId));
    const eventIds = eventCoLocatedIds;
    const dialogueIds = new Set(dialogue.participantCandidateMatch && dialogue.participantId
      ? [dialogue.participantId] : []);
    const ambiguous = event.status === "ambiguous" || dialogue.status === "ambiguous";
    const candidates = candidateIds.map((entityId:string) => {
      const continuityRecurrence = continuityIds.has(entityId);
      const eventCoLocation = eventIds.has(entityId);
      const dialogueParticipantMatch = dialogueIds.has(entityId);
      const independentContextCount = Number(continuityRecurrence) +
        Number(eventCoLocation) + Number(dialogueParticipantMatch);
      return Object.freeze({
        entityId, continuityRecurrence, eventCoLocation, dialogueParticipantMatch,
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
      "Las tres señales pueden depender de la misma anotación upstream y no son necesariamente estadísticamente independientes.",
      "No se asignan puntuaciones probabilísticas, no se ordenan candidatos y no se crean candidatos nuevos.",
      "Una fuente ambigua mantiene el resultado ambiguous-source aunque otras señales coincidan.",
      "La ausencia de señal no descarta un antecedente; puede reflejar falta de cobertura o anotaciones.",
      "Todas las salidas conservan resolutionStatus not-confirmed. La confirmación requiere evaluación lingüística y evidencia adicional."
    ])
  });
}
