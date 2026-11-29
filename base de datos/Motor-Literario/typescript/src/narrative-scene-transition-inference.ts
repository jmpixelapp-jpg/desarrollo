/**
 * Propone posibles transiciones entre bloques narrativos adyacentes.
 *
 * Las señales temporales/espaciales son léxicas y tentativas. Los IDs de
 * personajes/lugares solo aportan contraste cuando ambos bloques contienen
 * menciones resueltas; su ausencia nunca se interpreta como desaparición.
 * No confirma escenas, no altera la segmentación y no se ejecuta en ingesta.
 */

export interface NarrativeSceneTransitionEntityContext {
  readonly characterEntityIds?: readonly string[];
  readonly locationEntityIds?: readonly string[];
}

export interface NarrativeSceneTransitionBlock {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly context?: NarrativeSceneTransitionEntityContext;
  /** Separador editorial ya detectado y localizado entre este bloque y el anterior. */
  readonly boundaryBefore?: {
    readonly start: number;
    readonly end: number;
    readonly text: string;
  };
}

export interface NarrativeSceneTransitionInferenceInput {
  readonly blocks: readonly NarrativeSceneTransitionBlock[];
  readonly maxTransitions?: number;
}

export type NarrativeSceneTransitionSignalKind =
  | "explicit-editorial-boundary"
  | "temporal-shift"
  | "spatial-shift"
  | "character-focus-contrast"
  | "location-entity-contrast";

export interface NarrativeSceneTransitionSignal {
  readonly kind: NarrativeSceneTransitionSignalKind;
  readonly evidence: string;
  readonly source: "literal-text" | "resolved-entity-context";
}

export interface NarrativeSceneTransitionCandidate {
  readonly id: string;
  readonly previousBlockId: string;
  readonly currentBlockId: string;
  readonly offset: number;
  readonly confidence: number;
  readonly classification: "explicit-boundary" | "contextual-indication" | "weak-indication";
  readonly signals: readonly NarrativeSceneTransitionSignal[];
  readonly explanation: string;
  readonly limitations: readonly string[];
  readonly reviewStatus: "candidate";
}

export interface NarrativeSceneTransitionInferenceResult {
  readonly candidates: readonly NarrativeSceneTransitionCandidate[];
  readonly status: "complete" | "limit-reached";
  readonly inspectedBlocks: number;
}

export const MAX_NARRATIVE_SCENE_TRANSITION_BLOCKS = 1_000;
export const MAX_NARRATIVE_SCENE_TRANSITION_TEXT_UNITS = 2_000_000;
export const MAX_NARRATIVE_SCENE_TRANSITIONS = 999;
const TEMPORAL = [
  /\b(?:al día siguiente|a la mañana siguiente|el día después|esa noche|aquella mañana|más tarde|años después|meses después|semanas después|mientras tanto|al amanecer|al anochecer|al atardecer|tiempo después)\b/iu,
  /\b(?:the next morning|the following day|later that night|meanwhile|years later|months later|elsewhere in time)\b/iu,
  /\b(?:no dia seguinte|na manhã seguinte|naquela noite|mais tarde|anos depois|enquanto isso|ao amanhecer|ao anoitecer)\b/iu
];
const SPATIAL = [
  /\b(?:en otra parte|lejos de allí|al otro lado|de regreso en|en la ciudad|en el pueblo|en otra ciudad|en otro lugar|mientras en)\b/iu,
  /\b(?:elsewhere|far away|on the other side|back in|across town|in another city|meanwhile at)\b/iu,
  /\b(?:em outro lugar|do outro lado|de volta a|em outra cidade|longe dali)\b/iu
];

function validIds(value: readonly string[] | undefined): boolean {
  return value === undefined || (Array.isArray(value) &&
    value.every(item => typeof item === "string" && item.trim().length > 0) &&
    new Set(value).size === value.length);
}

function validate(input: NarrativeSceneTransitionInferenceInput): number {
  if (!input || typeof input !== "object" || !Array.isArray(input.blocks) ||
      input.blocks.length > MAX_NARRATIVE_SCENE_TRANSITION_BLOCKS ||
      (input.maxTransitions !== undefined &&
        (!Number.isSafeInteger(input.maxTransitions) || input.maxTransitions < 1 ||
         input.maxTransitions > MAX_NARRATIVE_SCENE_TRANSITIONS))) {
    throw new Error("Entrada inválida para inferir transiciones entre escenas.");
  }
  let total = 0;
  let previousEnd = -1;
  const ids = new Set<string>();
  for (const block of input.blocks) {
    if (!block || typeof block.id !== "string" || !block.id.trim() || ids.has(block.id) ||
        !Number.isSafeInteger(block.start) || block.start < 0 ||
        !Number.isSafeInteger(block.end) || block.end <= block.start ||
        typeof block.text !== "string" || block.text.length !== block.end - block.start ||
        block.start < previousEnd ||
        (block.context !== undefined && (!block.context || typeof block.context !== "object")) ||
        !validIds(block.context?.characterEntityIds) ||
        !validIds(block.context?.locationEntityIds)) {
      throw new Error("Los bloques deben tener IDs únicos, offsets ordenados y texto coherente.");
    }
    ids.add(block.id);
    previousEnd = block.end;
    total += block.text.length;
    if (total > MAX_NARRATIVE_SCENE_TRANSITION_TEXT_UNITS) {
      throw new Error("El texto supera el límite de inferencia de transiciones.");
    }
    if (block.boundaryBefore) {
      const boundary = block.boundaryBefore;
      if (!Number.isSafeInteger(boundary.start) || !Number.isSafeInteger(boundary.end) ||
          boundary.start < previousEnd || boundary.end <= boundary.start ||
          boundary.start > block.start || boundary.end > block.start ||
          typeof boundary.text !== "string" || boundary.text.length !== boundary.end - boundary.start) {
        throw new Error("El separador editorial no tiene offsets o texto válidos.");
      }
    }
  }
  return input.maxTransitions ?? MAX_NARRATIVE_SCENE_TRANSITIONS;
}

function overlap(a: readonly string[], b: readonly string[]): boolean {
  const set = new Set(a);
  return b.some(item => set.has(item));
}

function entityContrast(
  previous: readonly string[] | undefined,
  current: readonly string[] | undefined
): boolean {
  return !!previous?.length && !!current?.length && !overlap(previous, current);
}

/** Analiza exclusivamente los bloques que el llamador entrega tras una acción explícita. */
export function inferNarrativeSceneTransitions(
  input: NarrativeSceneTransitionInferenceInput
): NarrativeSceneTransitionInferenceResult {
  const limit = validate(input);
  const candidates: NarrativeSceneTransitionCandidate[] = [];
  let status: NarrativeSceneTransitionInferenceResult["status"] = "complete";

  for (let index = 1; index < input.blocks.length; index += 1) {
    const previous = input.blocks[index - 1]!;
    const current = input.blocks[index]!;
    const signals: NarrativeSceneTransitionSignal[] = [];
    if (current.boundaryBefore) {
      signals.push({
        kind: "explicit-editorial-boundary",
        evidence: current.boundaryBefore.text,
        source: "literal-text"
      });
    }
    const temporal = TEMPORAL.find(expression => expression.test(current.text));
    if (temporal) {
      const match = current.text.match(temporal);
      signals.push({ kind: "temporal-shift", evidence: match?.[0] ?? "Indicador temporal", source: "literal-text" });
    }
    const spatial = SPATIAL.find(expression => expression.test(current.text));
    if (spatial) {
      const match = current.text.match(spatial);
      signals.push({ kind: "spatial-shift", evidence: match?.[0] ?? "Indicador espacial", source: "literal-text" });
    }
    if (entityContrast(previous.context?.characterEntityIds, current.context?.characterEntityIds)) {
      signals.push({
        kind: "character-focus-contrast",
        evidence: "Los conjuntos de personajes mencionados y resueltos en ambos bloques no se solapan.",
        source: "resolved-entity-context"
      });
    }
    if (entityContrast(previous.context?.locationEntityIds, current.context?.locationEntityIds)) {
      signals.push({
        kind: "location-entity-contrast",
        evidence: "Los conjuntos de lugares mencionados y resueltos en ambos bloques no se solapan.",
        source: "resolved-entity-context"
      });
    }
    if (signals.length === 0) continue;
    if (candidates.length >= limit) {
      status = "limit-reached";
      break;
    }

    const explicit = signals.some(signal => signal.kind === "explicit-editorial-boundary");
    const temporalOrSpatial = signals.some(signal =>
      signal.kind === "temporal-shift" || signal.kind === "spatial-shift");
    const entityOnly = signals.every(signal =>
      signal.source === "resolved-entity-context");
    const confidence = explicit ? Math.min(0.96, 0.76 + (signals.length - 1) * 0.04)
      : temporalOrSpatial ? Math.min(0.78, 0.58 + (signals.length - 1) * 0.06)
      : Math.min(0.48, 0.38 + (signals.length - 1) * 0.04);
    candidates.push({
      id: "scene-transition:" + previous.id + ":" + current.id,
      previousBlockId: previous.id,
      currentBlockId: current.id,
      offset: current.start,
      confidence,
      classification: explicit ? "explicit-boundary"
        : entityOnly ? "weak-indication" : "contextual-indication",
      signals,
      explanation: explicit
        ? "Existe un separador editorial explícito entre los bloques; aun así, puede representar una pausa y no necesariamente una escena nueva."
        : entityOnly
          ? "El contraste de entidades resueltas sugiere un posible cambio de foco, pero no demuestra una transición de escena."
          : "El bloque posterior contiene indicios temporales o espaciales compatibles con una transición; requieren contexto narrativo adicional.",
      limitations: [
        "Una transición temporal o espacial no implica necesariamente un cambio de escena.",
        "La falta de menciones no se interpreta como ausencia de personajes ni como cambio de ubicación.",
        "Los cambios de personajes o lugares solo se comparan cuando ambos bloques tienen entidades resueltas.",
        "No se analizan aquí causalidad, continuidad de acción, focalización ni tiempo verbal.",
        "La segmentación de entrada condiciona el resultado: los bloques deben proceder de una fuente identificada."
      ],
      reviewStatus: "candidate"
    });
  }

  return { candidates, status, inspectedBlocks: input.blocks.length };
}
