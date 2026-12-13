/**
 * Adaptador de estados recurrentes reales a grupos de recuperación.
 * Cada fragmento se consume una sola vez y en orden; el estado de cada hecho
 * candidato se captura al terminar su fragmento, antes de procesar la pregunta.
 */
import type { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import { hashNarrativeMemorySourceSequence, type NarrativeMemoryRetrievalGroup } from "./narrative-neural-memory-retrieval.js";

export interface NarrativeMemorySourceFragment {
  readonly fragmentId: string;
  readonly text: string;
  readonly sequenceIndex: number;
  readonly evidenceId?: string;
  /** Si true, el estado al final del fragmento será un hecho candidato. */
  readonly candidate?: boolean;
  readonly answer?: boolean;
}

export interface NarrativeMemoryQueryRequest {
  readonly queryId: string;
  readonly workId: string;
  readonly sourceId: string;
  /** Reviewed cross-source identity shared by translations/editions, when available. */
  readonly canonicalWorkId?: string;
  readonly language: string;
  readonly variant: string;
  readonly continuityId: string;
  readonly querySequenceIndex: number;
  readonly queryText: string;
  readonly queryEvidenceId: string;
  /** False when no preceding candidate fact answers this query. */
  readonly answerable?: boolean;
  readonly split: "train" | "calibration" | "test";
  readonly origin: "project-original" | "synthetic-test";
  readonly annotation: NarrativeMemoryRetrievalGroup["annotation"];
  readonly precedingFragments: readonly NarrativeMemorySourceFragment[];
  /** prefix-state conserva el contexto acumulado; transition-delta aísla el cambio causado por cada fragmento. */
  readonly candidateRepresentation?: "prefix-state" | "transition-delta";
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

/**
 * Genera vectores para una pregunta desde un único flujo recurrente.
 * Los fragmentos previos pueden incluir contexto no candidato; nunca se
 * reordena ni se vuelve a codificar un fragmento.
 */
export function encodeNarrativeMemoryQuery(
  engine: NarrativeNeuralSequenceEngine,
  request: NarrativeMemoryQueryRequest
): NarrativeMemoryRetrievalGroup {
  invariant(engine && typeof engine.advanceMemory === "function", "Se requiere un encoder recurrente COMPRENSIÓN-30.");
  for (const [value, label] of [
    [request.queryId, "queryId"], [request.workId, "workId"], [request.sourceId, "sourceId"],
    [request.language, "language"], [request.variant, "variant"], [request.continuityId, "continuityId"],
    [request.queryText, "queryText"], [request.queryEvidenceId, "queryEvidenceId"]
  ] as const) {
    invariant(typeof value === "string" && value.length > 0 && value.trim() === value, label + " no canónico.");
  }
  invariant(request.canonicalWorkId === undefined ||
    (typeof request.canonicalWorkId === "string" && request.canonicalWorkId.length > 0 &&
      request.canonicalWorkId.trim() === request.canonicalWorkId),
    "canonicalWorkId debe ser una identidad canónica no vacía cuando se proporciona.");
  invariant(engine.supportsLanguageVariant(request.language, request.variant),
    "El checkpoint no admite el idioma/variante solicitado.");
  invariant(Number.isSafeInteger(request.querySequenceIndex) && request.querySequenceIndex > 0,
    "querySequenceIndex inválido.");
  invariant(Array.isArray(request.precedingFragments) && request.precedingFragments.length > 0,
    "La pregunta necesita fragmentos narrativos anteriores.");
  const ordered = [...request.precedingFragments];
  let priorIndex = -1;
  const fragmentIds = new Set<string>();
  const evidenceIds = new Set<string>();
  for (const fragment of ordered) {
    invariant(fragment && typeof fragment.fragmentId === "string" && fragment.fragmentId.trim() === fragment.fragmentId &&
      fragment.fragmentId.length > 0 && !fragmentIds.has(fragment.fragmentId) &&
      typeof fragment.text === "string" && fragment.text.trim().length > 0 &&
      Number.isSafeInteger(fragment.sequenceIndex) && fragment.sequenceIndex > priorIndex &&
      fragment.sequenceIndex < request.querySequenceIndex,
      "Fragmentos vacíos, IDs duplicados o fuera del orden causal/temporal.");
    fragmentIds.add(fragment.fragmentId);
    priorIndex = fragment.sequenceIndex;
    if (fragment.candidate) {
      invariant(typeof fragment.evidenceId === "string" && fragment.evidenceId.trim() === fragment.evidenceId &&
        fragment.evidenceId.length > 0 && !evidenceIds.has(fragment.evidenceId) &&
        typeof fragment.answer === "boolean",
        "Cada hecho candidato requiere evidencia única y etiqueta answer explícita.");
      evidenceIds.add(fragment.evidenceId);
    } else {
      invariant(fragment.answer === undefined, "Un fragmento contextual no puede tener etiqueta answer.");
    }
  }
  const candidateRepresentation = request.candidateRepresentation ?? "prefix-state";
  invariant(candidateRepresentation === "prefix-state" || candidateRepresentation === "transition-delta",
    "candidateRepresentation no admitida.");
  invariant(request.answerable===undefined||typeof request.answerable==="boolean",
    "answerable debe ser booleano cuando se proporciona.");
  const candidateFragments = ordered.filter(fragment => fragment.candidate === true);
  const answerCount=candidateFragments.filter(fragment => fragment.answer === true).length;
  invariant(candidateFragments.length >= 2 && (request.answerable===false?answerCount===0:answerCount===1),
    request.answerable===false
      ?"Una pregunta no contestable requiere al menos dos candidatos y cero respuestas gold."
      :"Se requieren al menos dos hechos candidatos y exactamente una respuesta gold.");
  let state = engine.createInitialMemoryState(request.language, request.variant, request.continuityId);
  const factStates = new Map<string, readonly number[]>();
  for (const fragment of ordered) {
    const priorHiddenState = [...state.hiddenState];
    state = engine.advanceMemory(fragment.text, request.language, request.variant, state, request.continuityId);
    if (fragment.candidate) {
      const factState = candidateRepresentation === "prefix-state"
        ? [...state.hiddenState]
        : state.hiddenState.map((value, index) => (value - priorHiddenState[index]!) / 2);
      factStates.set(fragment.fragmentId, Object.freeze(factState));
    }
  }
  const queryState = engine.advanceMemory(request.queryText, request.language, request.variant, state, request.continuityId);
  return Object.freeze({
    queryId: request.queryId, workId: request.workId, sourceId: request.sourceId,
    ...(request.canonicalWorkId === undefined ? {} : { canonicalWorkId: request.canonicalWorkId }),
    language: request.language, variant: request.variant,
    encoderModelVersion: engine.encoderModelVersion,
    sourceSequenceHash: hashNarrativeMemorySourceSequence({
      sourceId:request.sourceId,workId:request.workId,
      ...(request.canonicalWorkId===undefined?{}:{canonicalWorkId:request.canonicalWorkId}),
      language:request.language,variant:request.variant,continuityId:request.continuityId,
      querySequenceIndex:request.querySequenceIndex,queryText:request.queryText,
      queryEvidenceId:request.queryEvidenceId,precedingFragments:ordered
    }),
    querySequenceIndex: request.querySequenceIndex,
    queryState: Object.freeze([...queryState.hiddenState]),
    ...(request.answerable===undefined?{}:{answerable:request.answerable}),
    split: request.split, origin: request.origin, annotation: request.annotation, candidateRepresentation,
    candidates: Object.freeze(candidateFragments.map(fragment => Object.freeze({
      factId: fragment.fragmentId, evidenceId: fragment.evidenceId!, sequenceIndex: fragment.sequenceIndex,
      factState: factStates.get(fragment.fragmentId)!, answer: fragment.answer!
    })))
  });
}
