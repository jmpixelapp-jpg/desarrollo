/**
 * Integra evidencias existentes para evaluar continuidad entre bloques.
 *
 * No vuelve a extraer acciones, fechas ni movimientos: consume candidatos de
 * los analizadores especializados y los alinea con bloques ya segmentados.
 * Un enlace ausente nunca se interpreta como interrupción de la trama.
 */
import type { NarrativeObservationCandidate } from "./narrative-observation-discovery";
import type { NarrativeEventChainLinkCandidate } from "./narrative-event-chain-discovery";
import type { NarrativeLocationTransitionCandidate } from "./narrative-location-transition-discovery";
import type { NarrativeTemporalReferenceCandidate } from "./narrative-temporal-reference-discovery";
import type { TextEvidence } from "./narrative-knowledge";

export interface NarrativeSceneContinuityBlock {
  readonly id: string;
  readonly start: number;
  readonly end: number;
}

export interface NarrativeSceneContinuityAssessmentInput {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly text: string;
  readonly baseOffset?: number;
  readonly blocks: readonly NarrativeSceneContinuityBlock[];
  readonly observations: readonly NarrativeObservationCandidate[];
  readonly eventChainLinks: readonly NarrativeEventChainLinkCandidate[];
  readonly locationTransitions: readonly NarrativeLocationTransitionCandidate[];
  readonly temporalReferences: readonly NarrativeTemporalReferenceCandidate[];
  readonly maxAssessments?: number;
}

export type NarrativeSceneContinuitySignalKind =
  | "cross-block-event-link"
  | "shared-character-mentions"
  | "explicit-location-movement"
  | "temporal-reference"
  | "unlinked-actions";

export interface NarrativeSceneContinuitySignal {
  readonly kind: NarrativeSceneContinuitySignalKind;
  readonly explanation: string;
  readonly evidence: readonly TextEvidence[];
  readonly sourceIds: readonly string[];
  readonly detail?: string;
}

export interface NarrativeSceneContinuityAssessment {
  readonly id: string;
  readonly previousBlockId: string;
  readonly currentBlockId: string;
  readonly status: "linked-evidence" | "movement-evidence" | "unlinked-actions" | "insufficient-evidence";
  readonly signals: readonly NarrativeSceneContinuitySignal[];
  readonly conclusion: string;
  readonly nonConclusions: readonly string[];
  readonly reviewStatus: "candidate";
}

export interface NarrativeSceneContinuityAssessmentResult {
  readonly assessments: readonly NarrativeSceneContinuityAssessment[];
  readonly status: "complete" | "limit-reached";
  readonly inspectedBlockPairs: number;
}

export const MAX_NARRATIVE_SCENE_CONTINUITY_BLOCKS = 1_000;
export const MAX_NARRATIVE_SCENE_CONTINUITY_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_SCENE_CONTINUITY_OBSERVATIONS = 10_000;
export const MAX_NARRATIVE_SCENE_CONTINUITY_LINKS = 2_000;

function exactEvidence(
  evidence: TextEvidence,
  input: NarrativeSceneContinuityAssessmentInput,
  base: number
): boolean {
  return !!evidence &&
    evidence.documentId === input.documentId &&
    evidence.revision === input.revision &&
    Number.isSafeInteger(evidence.start) &&
    Number.isSafeInteger(evidence.end) &&
    evidence.start >= base &&
    evidence.end > evidence.start &&
    evidence.end <= base + input.text.length &&
    typeof evidence.excerpt === "string" &&
    evidence.end - evidence.start === evidence.excerpt.length &&
    input.text.slice(evidence.start - base, evidence.end - base) === evidence.excerpt &&
    evidence.status !== "stale";
}

function inside(evidence: TextEvidence, block: NarrativeSceneContinuityBlock): boolean {
  return evidence.start >= block.start && evidence.end <= block.end;
}

function validate(input: NarrativeSceneContinuityAssessmentInput): number {
  if (!input || typeof input !== "object" ||
      typeof input.projectId !== "string" || !input.projectId.trim() ||
      typeof input.documentId !== "string" || !input.documentId.trim() ||
      !Number.isSafeInteger(input.revision) || input.revision < 0 ||
      typeof input.text !== "string" ||
      input.text.length > MAX_NARRATIVE_SCENE_CONTINUITY_TEXT_UNITS ||
      !Array.isArray(input.blocks) ||
      input.blocks.length > MAX_NARRATIVE_SCENE_CONTINUITY_BLOCKS ||
      !Array.isArray(input.observations) ||
      input.observations.length > MAX_NARRATIVE_SCENE_CONTINUITY_OBSERVATIONS ||
      !Array.isArray(input.eventChainLinks) ||
      !Array.isArray(input.locationTransitions) ||
      !Array.isArray(input.temporalReferences) ||
      input.eventChainLinks.length + input.locationTransitions.length +
        input.temporalReferences.length > MAX_NARRATIVE_SCENE_CONTINUITY_LINKS ||
      (input.baseOffset !== undefined &&
        (!Number.isSafeInteger(input.baseOffset) || input.baseOffset < 0 ||
         input.baseOffset > Number.MAX_SAFE_INTEGER - input.text.length)) ||
      (input.maxAssessments !== undefined &&
        (!Number.isSafeInteger(input.maxAssessments) || input.maxAssessments < 1 ||
         input.maxAssessments > MAX_NARRATIVE_SCENE_CONTINUITY_BLOCKS - 1))) {
    throw new Error("Contexto inválido para evaluar continuidad entre bloques.");
  }
  const base = input.baseOffset ?? 0;
  const blockIds = new Set<string>();
  let previousEnd = base;
  for (const block of input.blocks) {
    if (!block || typeof block.id !== "string" || !block.id.trim() ||
        blockIds.has(block.id) ||
        !Number.isSafeInteger(block.start) || !Number.isSafeInteger(block.end) ||
        block.start < previousEnd || block.end <= block.start ||
        block.start < base || block.end > base + input.text.length) {
      throw new Error("Los bloques deben tener IDs únicos y offsets ordenados dentro del texto.");
    }
    blockIds.add(block.id);
    previousEnd = block.end;
  }

  const actionIds = new Set<string>();
  for (const action of input.observations) {
    if (!action || action.projectId !== input.projectId ||
        action.documentId !== input.documentId || action.revision !== input.revision ||
        action.kind !== "action" || typeof action.id !== "string" ||
        !action.id.trim() || actionIds.has(action.id) ||
        !exactEvidence(action.actionEvidence, input, base) ||
        !Array.isArray(action.mentionedCharacterIds) ||
        action.mentionedCharacterIds.some((id: string) => typeof id !== "string" || !id.trim())) {
      throw new Error("Las observaciones de acción deben ser únicas y conservar evidencia exacta.");
    }
    actionIds.add(action.id);
  }

  const linkIds = new Set<string>();
  for (const link of input.eventChainLinks) {
    if (!link || link.projectId !== input.projectId ||
        link.documentId !== input.documentId || link.revision !== input.revision ||
        typeof link.id !== "string" || !link.id.trim() || linkIds.has(link.id) ||
        !actionIds.has(link.fromActionId) || !actionIds.has(link.toActionId) ||
        !exactEvidence(link.markerEvidence, input, base) ||
        !exactEvidence(link.bridgeEvidence, input, base) ||
        !["temporal", "causal", "contrast"].includes(link.markerKind)) {
      throw new Error("Los enlaces de acontecimientos deben referir acciones y evidencia vigente.");
    }
    linkIds.add(link.id);
  }

  const transitionIds = new Set<string>();
  for (const transition of input.locationTransitions) {
    if (!transition || transition.projectId !== input.projectId ||
        transition.documentId !== input.documentId || transition.revision !== input.revision ||
        typeof transition.id !== "string" || !transition.id.trim() ||
        transitionIds.has(transition.id) || !actionIds.has(transition.observationId) ||
        typeof transition.locationEntityId !== "string" || !transition.locationEntityId.trim() ||
        !exactEvidence(transition.actionEvidence, input, base) ||
        !exactEvidence(transition.locationEvidence, input, base) ||
        !exactEvidence(transition.relationEvidence, input, base) ||
        !["candidate", "prospective", "not-applied", "unresolved"].includes(transition.effectStatus)) {
      throw new Error("Los movimientos de ubicación deben referir acciones y evidencia vigente.");
    }
    transitionIds.add(transition.id);
  }

  const temporalIds = new Set<string>();
  for (const reference of input.temporalReferences) {
    if (!reference || reference.projectId !== input.projectId ||
        reference.documentId !== input.documentId || reference.revision !== input.revision ||
        typeof reference.id !== "string" || !reference.id.trim() ||
        temporalIds.has(reference.id) ||
        !exactEvidence(reference.evidence, input, base)) {
      throw new Error("Las referencias temporales deben conservar identidad y evidencia vigente.");
    }
    temporalIds.add(reference.id);
  }
  return input.maxAssessments ?? MAX_NARRATIVE_SCENE_CONTINUITY_BLOCKS - 1;
}

function actionBlock(
  action: NarrativeObservationCandidate,
  blocks: readonly NarrativeSceneContinuityBlock[]
): NarrativeSceneContinuityBlock | undefined {
  return blocks.find(block => inside(action.actionEvidence, block));
}

/**
 * Cruza exclusivamente resultados existentes. La falta de enlace entre dos
 * acciones se informa como dato no resuelto, nunca como trama rota.
 */
export function assessNarrativeSceneContinuity(
  input: NarrativeSceneContinuityAssessmentInput
): NarrativeSceneContinuityAssessmentResult {
  const limit = validate(input);
  const blocks = input.blocks;
  const actionById = new Map(input.observations.map(action => [action.id, action]));
  const actionsByBlock = new Map<string, NarrativeObservationCandidate[]>();
  for (const action of input.observations) {
    const block = actionBlock(action, blocks);
    if (!block) continue;
    const list = actionsByBlock.get(block.id) ?? [];
    list.push(action);
    actionsByBlock.set(block.id, list);
  }

  const assessments: NarrativeSceneContinuityAssessment[] = [];
  let status: NarrativeSceneContinuityAssessmentResult["status"] = "complete";
  for (let index = 1; index < blocks.length; index += 1) {
    const previous = blocks[index - 1]!;
    const current = blocks[index]!;
    const previousActions = actionsByBlock.get(previous.id) ?? [];
    const currentActions = actionsByBlock.get(current.id) ?? [];
    const signals: NarrativeSceneContinuitySignal[] = [];

    const crossLinks = input.eventChainLinks.filter(link => {
      const from = actionById.get(link.fromActionId);
      const to = actionById.get(link.toActionId);
      return !!from && !!to &&
        actionBlock(from, blocks)?.id === previous.id &&
        actionBlock(to, blocks)?.id === current.id;
    });
    if (crossLinks.length) {
      signals.push({
        kind: "cross-block-event-link",
        explanation: "El analizador de cadenas encontró un conector textual entre acciones situadas en bloques consecutivos; el tipo de marcador se conserva sin afirmar causalidad real.",
        evidence: crossLinks.flatMap(link => [link.markerEvidence, link.bridgeEvidence]),
        sourceIds: crossLinks.map(link => link.id),
        detail: [...new Set(crossLinks.map(link => link.markerKind))].join(", ")
      });
    }

    const previousCharacters = new Set(previousActions.flatMap(action => action.mentionedCharacterIds));
    const sharedCharacters = [...new Set(currentActions.flatMap(action => action.mentionedCharacterIds))]
      .filter(id => previousCharacters.has(id)).sort();
    if (sharedCharacters.length) {
      signals.push({
        kind: "shared-character-mentions",
        explanation: "Hay personajes mencionados en acciones de ambos bloques; la coincidencia aporta continuidad de referencias, no demuestra que la acción o la escena continúen sin interrupción.",
        evidence: [...previousActions, ...currentActions]
          .filter(action => action.mentionedCharacterIds.some(id => sharedCharacters.includes(id)))
          .map(action => action.actionEvidence),
        sourceIds: [...previousActions, ...currentActions]
          .filter(action => action.mentionedCharacterIds.some(id => sharedCharacters.includes(id)))
          .map(action => action.id),
        detail: sharedCharacters.join(", ")
      });
    }

    const transitions = input.locationTransitions.filter(transition => {
      const action = actionById.get(transition.observationId);
      const owner = action ? actionBlock(action, blocks) : undefined;
      return owner?.id === previous.id || owner?.id === current.id;
    });
    if (transitions.length) {
      signals.push({
        kind: "explicit-location-movement",
        explanation: "Existen candidatos de movimiento construidos a partir de una acción y una relación textual explícita con un lugar; se conserva su estado de efecto para no confundir planes, negaciones o formas no resueltas con desplazamientos realizados.",
        evidence: transitions.flatMap(item => [item.actionEvidence, item.relationEvidence, item.locationEvidence]),
        sourceIds: transitions.map(item => item.id),
        detail: [...new Set(transitions.map(item => item.transition + ":" + item.effectStatus))].join(", ")
      });
    }

    const temporal = input.temporalReferences.filter(reference =>
      inside(reference.evidence, current)
    );
    if (temporal.length) {
      signals.push({
        kind: "temporal-reference",
        explanation: "El bloque posterior contiene referencias temporales literales. Las relativas permanecen sin ancla absoluta cuando el extractor no pudo resolverlas.",
        evidence: temporal.map(item => item.evidence),
        sourceIds: temporal.map(item => item.id),
        detail: [...new Set(temporal.map(item => item.surface + ":" + item.relation))].join(", ")
      });
    }

    if (previousActions.length && currentActions.length && crossLinks.length === 0) {
      signals.push({
        kind: "unlinked-actions",
        explanation: "Hay acciones observadas a ambos lados, pero los resultados suministrados no contienen un enlace textual reconocido entre ellas. Esto es una laguna de evidencia del análisis, no prueba de interrupción, contradicción ni trama inconclusa.",
        evidence: [...previousActions, ...currentActions].map(action => action.actionEvidence),
        sourceIds: [...previousActions, ...currentActions].map(action => action.id)
      });
    }

    if (signals.length === 0) continue;
    if (assessments.length >= limit) {
      status = "limit-reached";
      break;
    }
    const hasLink = crossLinks.length > 0;
    const hasMovement = transitions.some(item => item.effectStatus === "candidate");
    const hasUnlinked = previousActions.length > 0 && currentActions.length > 0 && !hasLink;
    assessments.push({
      id: "scene-continuity:" + previous.id + ":" + current.id,
      previousBlockId: previous.id,
      currentBlockId: current.id,
      status: hasLink ? "linked-evidence"
        : hasMovement ? "movement-evidence"
        : hasUnlinked ? "unlinked-actions" : "insufficient-evidence",
      signals,
      conclusion: hasLink
        ? "Existe al menos un enlace textual candidato entre acciones de los dos bloques; debe revisarse su contexto."
        : hasMovement
          ? "Hay evidencia candidata de movimiento explícito en uno de los bloques, pero no basta para establecer continuidad de escena."
          : hasUnlinked
            ? "Se observan acciones en ambos bloques sin enlace detectado; la continuidad permanece sin resolver."
            : "Hay indicios parciales, pero no suficientes para establecer cómo se relacionan narrativamente ambos bloques.",
      nonConclusions: [
        "No confirma que ambos bloques pertenezcan a la misma escena.",
        "No declara que una trama esté cerrada, rota o inconclusa.",
        "La falta de enlace no demuestra que una acción haya sido abandonada.",
        "La mención compartida de personajes no demuestra presencia física continua.",
        "Un movimiento candidato no establece por sí solo el lugar final ni la duración del desplazamiento.",
        "Un marcador causal es evidencia lingüística, no demostración de causalidad en el mundo narrado."
      ],
      reviewStatus: "candidate"
    });
  }
  return { assessments, status, inspectedBlockPairs: Math.max(0, blocks.length - 1) };
}
