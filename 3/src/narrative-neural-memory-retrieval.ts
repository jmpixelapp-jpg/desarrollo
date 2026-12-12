/**
 * COMPRENSIÓN-30 — cabeza neuronal de recuperación relacional condicionada por pregunta.
 *
 * Consume estados ocultos del RNN narrativo; aprende a puntuar hechos anteriores
 * candidatos mediante una transformación bilineal query×fact. No extrae hechos,
 * no resuelve entidades y no convierte fixtures sintéticos en evidencia lingüística.
 */
export const NARRATIVE_MEMORY_RETRIEVAL_VERSION = "0.2.0" as const;
export const NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE =
  "query-conditioned-bilinear-fact-transition-retrieval-v2" as const;

export interface NarrativeMemoryRetrievalGroup {
  readonly queryId: string;
  readonly workId: string;
  readonly sourceId: string;
  readonly language: string;
  readonly variant: string;
  /** Exact recurrent checkpoint identity shared by every query/fact vector in this group. */
  readonly encoderModelVersion: string;
  readonly querySequenceIndex: number;
  /** Missing legacy values mean prefix-state; transition-delta is normalized (after-before)/2. */
  readonly candidateRepresentation?: "prefix-state" | "transition-delta";
  readonly queryState: readonly number[];
  readonly split: "train" | "calibration" | "test";
  readonly origin: "project-original" | "synthetic-test" | "external-corpus";
  readonly annotation: {
    readonly status: "human-adjudicated" | "synthetic-fixture";
    readonly queryEvidenceId: string;
    readonly reviewerReferences: readonly string[];
    readonly adjudicationId?: string;
  };
  readonly candidates: readonly {
    readonly factId: string;
    readonly evidenceId: string;
    readonly sequenceIndex: number;
    readonly factState: readonly number[];
    readonly answer: boolean;
  }[];
  /** Required for externally sourced annotations; this version still blocks external training pending package-level review. */
  readonly rightsVerified?: boolean;
  readonly rightsEvidenceUrl?: string;
}

export interface NarrativeMemoryRetrievalConfig {
  readonly hiddenSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly seed?: number;
  readonly allowSyntheticTestData?: boolean;
}

export interface NarrativeMemoryRetrievalArtifact {
  readonly format: "comprension30-memory-retrieval-model";
  readonly version: typeof NARRATIVE_MEMORY_RETRIEVAL_VERSION;
  readonly architecture: typeof NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE;
  readonly hiddenSize: number;
  readonly encoderModelVersion: string;
  readonly candidateRepresentation: "prefix-state" | "transition-delta";
  readonly temperature: number;
  readonly trainingWorkHashes: readonly string[];
  readonly weights: readonly (readonly number[])[];
  readonly training: {
    readonly queryGroups: number;
    readonly candidateFacts: number;
    readonly epochs: number;
    readonly initialLoss: number;
    readonly finalLoss: number;
    readonly originCounts: Readonly<Record<string, number>>;
  };
}

export interface NarrativeMemoryRetrievalResult {
  readonly queryId: string;
  readonly ranked: readonly { readonly factId: string; readonly probability: number }[];
  readonly selectedFactId: string | null;
  readonly confidence: number;
  readonly abstained: boolean;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function hash(value: string): string {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) { h ^= value.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0");
}
function random(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) / 4294967296; };
}
function softmax(values: readonly number[]): number[] {
  const max = Math.max(...values);
  const exps = values.map(value => Math.exp(Math.max(-40, Math.min(40, value - max))));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map(value => value / sum);
}
function representationOf(group: NarrativeMemoryRetrievalGroup): "prefix-state" | "transition-delta" {
  const representation = group.candidateRepresentation ?? "prefix-state";
  invariant(representation === "prefix-state" || representation === "transition-delta", "Representación de candidato inválida.");
  return representation;
}
function validateGroup(group: NarrativeMemoryRetrievalGroup, hiddenSize: number, split: "train" | "calibration" | "test",
  allowSynthetic: boolean): void {
  invariant(group && typeof group === "object", "Grupo de recuperación inválido.");
  for (const [value, name] of [[group.queryId, "queryId"], [group.workId, "workId"], [group.sourceId, "sourceId"],
    [group.language, "language"], [group.variant, "variant"], [group.encoderModelVersion, "encoderModelVersion"]] as const) {
    invariant(typeof value === "string" && value.length > 0 && value.trim() === value, name + " no canónico.");
  }
  invariant(group.split === split, "Partición incorrecta para el grupo de recuperación.");
  representationOf(group);
  invariant(group.origin === "project-original" || (allowSynthetic && group.origin === "synthetic-test"),
    "Origen no admitido; los datos sintéticos requieren autorización explícita y el corpus externo requiere un adaptador de derechos revisados.");
  invariant(group.annotation && typeof group.annotation.queryEvidenceId === "string" &&
    group.annotation.queryEvidenceId.trim() === group.annotation.queryEvidenceId &&
    group.annotation.queryEvidenceId.length > 0 && Array.isArray(group.annotation.reviewerReferences),
    "Falta la trazabilidad de evidencia y anotación de la pregunta.");
  if (group.origin === "synthetic-test") {
    invariant(group.annotation.status === "synthetic-fixture" && group.annotation.reviewerReferences.length === 0,
      "Un fixture sintético no puede presentarse como anotación humana.");
  } else {
    invariant(group.annotation.status === "human-adjudicated" &&
      group.annotation.reviewerReferences.length >= 2 &&
      group.annotation.reviewerReferences.every((value: string) => typeof value === "string" && value.trim() === value && value.length > 0) &&
      new Set(group.annotation.reviewerReferences).size === group.annotation.reviewerReferences.length &&
      typeof group.annotation.adjudicationId === "string" && group.annotation.adjudicationId.trim() === group.annotation.adjudicationId &&
      group.annotation.adjudicationId.length > 0,
      "Los grupos originales requieren dos revisiones humanas independientes y adjudicación registrada.");
  }
  invariant(Number.isSafeInteger(group.querySequenceIndex) && group.querySequenceIndex > 0,
    "La pregunta debe tener un índice de secuencia posterior a los hechos candidatos.");
  invariant(Array.isArray(group.queryState) && group.queryState.length === hiddenSize &&
    group.queryState.every((value: number) => Number.isFinite(value) && Math.abs(value) <= 1),
    "Estado oculto de pregunta inválido.");
  invariant(Array.isArray(group.candidates) && group.candidates.length >= 2,
    "Cada pregunta necesita al menos dos hechos candidatos, incluido un distractor.");
  const ids = new Set<string>();
  let answers = 0;
  for (const candidate of group.candidates) {
    invariant(candidate && typeof candidate.factId === "string" && candidate.factId.length > 0 &&
      candidate.factId.trim() === candidate.factId && typeof candidate.evidenceId === "string" &&
      candidate.evidenceId.length > 0 && candidate.evidenceId.trim() === candidate.evidenceId && !ids.has(candidate.factId),
      "ID de hecho/evidencia candidato vacío, no canónico o duplicado.");
    ids.add(candidate.factId);
    invariant(Number.isSafeInteger(candidate.sequenceIndex) && candidate.sequenceIndex >= 0 &&
      candidate.sequenceIndex < group.querySequenceIndex,
      "Un hecho candidato no precede a la pregunta; no se permite recuperar información futura.");
    invariant(Array.isArray(candidate.factState) && candidate.factState.length === hiddenSize &&
      candidate.factState.every((value: number) => Number.isFinite(value) && Math.abs(value) <= 1),
      "Estado oculto de hecho inválido.");
    if (candidate.answer) answers += 1;
  }
  invariant(answers === 1, "Cada pregunta debe tener exactamente un hecho gold entre sus candidatos.");
}
function logits(group: NarrativeMemoryRetrievalGroup, weights: readonly (readonly number[])[]): number[] {
  const dimension = weights.length;
  const scale = 1 / Math.sqrt(dimension);
  return group.candidates.map(candidate => {
    let score = 0;
    for (let i = 0; i < dimension; i += 1) {
      for (let j = 0; j < dimension; j += 1) {
        score += group.queryState[i]! * weights[i]![j]! * candidate.factState[j]!;
      }
    }
    return score * scale;
  });
}
function lossFor(groups: readonly NarrativeMemoryRetrievalGroup[], weights: readonly (readonly number[])[]): number {
  let loss = 0;
  for (const group of groups) {
    const probabilities = softmax(logits(group, weights));
    const target = group.candidates.findIndex(candidate => candidate.answer);
    loss -= Math.log(Math.max(probabilities[target]!, 1e-12));
  }
  return loss / groups.length;
}

export class NarrativeMemoryRetrievalEngine {
  readonly #artifact: NarrativeMemoryRetrievalArtifact;
  private constructor(artifact: NarrativeMemoryRetrievalArtifact) { this.#artifact = Object.freeze(artifact); }

  static train(groups: readonly NarrativeMemoryRetrievalGroup[], config: NarrativeMemoryRetrievalConfig = {}):
    NarrativeMemoryRetrievalEngine {
    invariant(Array.isArray(groups) && groups.length >= 8 && groups.length <= 50000,
      "Se requieren entre 8 y 50.000 preguntas de entrenamiento.");
    const hiddenSize = config.hiddenSize ?? groups[0]?.queryState.length ?? 0;
    const epochs = config.epochs ?? 80;
    const learningRate = config.learningRate ?? 0.03;
    const seed = config.seed ?? 301212;
    invariant(Number.isSafeInteger(hiddenSize) && hiddenSize >= 2 && hiddenSize <= 256,
      "hiddenSize fuera de rango.");
    invariant(Number.isSafeInteger(epochs) && epochs >= 1 && epochs <= 1000, "epochs fuera de rango.");
    invariant(Number.isFinite(learningRate) && learningRate > 0 && learningRate <= 1, "learningRate fuera de rango.");
    const ids = new Set<string>(), works = new Set<string>(), origins: Record<string, number> = {};
    let encoderModelVersion: string | undefined;
    let candidateRepresentation: "prefix-state" | "transition-delta" | undefined;
    for (const group of groups) {
      validateGroup(group, hiddenSize, "train", config.allowSyntheticTestData === true);
      invariant(!ids.has(group.queryId), "queryId de entrenamiento duplicado.");
      ids.add(group.queryId); works.add(group.workId); origins[group.origin] = (origins[group.origin] ?? 0) + 1;
      invariant(encoderModelVersion === undefined || encoderModelVersion === group.encoderModelVersion,
        "No se pueden mezclar estados ocultos de checkpoints recurrentes distintos.");
      encoderModelVersion = group.encoderModelVersion;
      const currentRepresentation = representationOf(group);
      invariant(candidateRepresentation === undefined || candidateRepresentation === currentRepresentation,
        "No se pueden mezclar representaciones prefix-state y transition-delta en el mismo entrenamiento.");
      candidateRepresentation = currentRepresentation;
    }
    const rng = random(seed);
    const weights = Array.from({ length: hiddenSize }, (_, i) =>
      Array.from({ length: hiddenSize }, (_, j) => (i === j ? 0.05 : 0) + (rng() * 2 - 1) * 0.01));
    const initialLoss = lossFor(groups, weights);
    for (let epoch = 0; epoch < epochs; epoch += 1) {
      const gradient = Array.from({ length: hiddenSize }, () => new Array<number>(hiddenSize).fill(0));
      for (const group of groups) {
        const probabilities = softmax(logits(group, weights));
        const scale = 1 / Math.sqrt(hiddenSize);
        for (let candidateIndex = 0; candidateIndex < group.candidates.length; candidateIndex += 1) {
          const candidate = group.candidates[candidateIndex]!;
          const delta = probabilities[candidateIndex]! - (candidate.answer ? 1 : 0);
          for (let i = 0; i < hiddenSize; i += 1) {
            for (let j = 0; j < hiddenSize; j += 1) {
              gradient[i]![j] = gradient[i]![j]! +
                delta * scale * group.queryState[i]! * candidate.factState[j]!;
            }
          }
        }
      }
      const step = learningRate / groups.length;
      for (let i = 0; i < hiddenSize; i += 1) {
        for (let j = 0; j < hiddenSize; j += 1) weights[i]![j] = weights[i]![j]! - step * gradient[i]![j]!;
      }
    }
    const finalLoss = lossFor(groups, weights);
    invariant(Number.isFinite(finalLoss) && finalLoss < initialLoss,
      "La cabeza de recuperación no redujo la pérdida de entrenamiento; se rechaza el artefacto.");
    return new NarrativeMemoryRetrievalEngine({
      format: "comprension30-memory-retrieval-model", version: NARRATIVE_MEMORY_RETRIEVAL_VERSION,
      architecture: NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE, hiddenSize, encoderModelVersion: encoderModelVersion!,
      candidateRepresentation: candidateRepresentation!, temperature: 1,
      trainingWorkHashes: [...works].map(hash).sort(), weights,
      training: Object.freeze({ queryGroups: groups.length,
        candidateFacts: groups.reduce((sum, group) => sum + group.candidates.length, 0),
        epochs, initialLoss, finalLoss, originCounts: Object.freeze(origins) })
    });
  }

  static fromArtifact(artifact: NarrativeMemoryRetrievalArtifact): NarrativeMemoryRetrievalEngine {
    invariant(artifact?.format === "comprension30-memory-retrieval-model" &&
      artifact.version === NARRATIVE_MEMORY_RETRIEVAL_VERSION &&
      artifact.architecture === NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE,
      "Artefacto de recuperación incompatible.");
    invariant((artifact.candidateRepresentation === "prefix-state" || artifact.candidateRepresentation === "transition-delta") &&
      typeof artifact.encoderModelVersion === "string" && artifact.encoderModelVersion.length > 0 &&
      artifact.encoderModelVersion.trim() === artifact.encoderModelVersion &&
      Number.isSafeInteger(artifact.hiddenSize) && artifact.hiddenSize >= 2 && artifact.hiddenSize <= 256 &&
      Number.isFinite(artifact.temperature) && artifact.temperature > 0 && artifact.temperature <= 100,
      "Dimensiones o temperatura del artefacto inválidas.");
    invariant(Array.isArray(artifact.weights) && artifact.weights.length === artifact.hiddenSize &&
      artifact.weights.every(row => Array.isArray(row) && row.length === artifact.hiddenSize &&
        row.every(value => Number.isFinite(value) && Math.abs(value) <= 100)),
      "Matriz bilineal inválida.");
    invariant(Array.isArray(artifact.trainingWorkHashes) &&
      artifact.trainingWorkHashes.every(value => /^[0-9a-f]{8}$/u.test(value)) &&
      new Set(artifact.trainingWorkHashes).size === artifact.trainingWorkHashes.length,
      "Hashes de obras de entrenamiento inválidos.");
    return new NarrativeMemoryRetrievalEngine(artifact);
  }

  retrieve(group: NarrativeMemoryRetrievalGroup, minimumConfidence = 0): NarrativeMemoryRetrievalResult {
    validateGroup(group, this.#artifact.hiddenSize, group.split, group.origin === "synthetic-test");
    invariant(representationOf(group) === this.#artifact.candidateRepresentation,
      "La representación de candidatos no coincide con la cabeza de recuperación entrenada.");
    invariant(group.encoderModelVersion === this.#artifact.encoderModelVersion,
      "Los estados de pregunta/hecho no pertenecen al checkpoint recurrente entrenado por esta cabeza.");
    invariant(Number.isFinite(minimumConfidence) && minimumConfidence >= 0 && minimumConfidence <= 1,
      "minimumConfidence fuera de rango.");
    const probabilities = softmax(logits(group, this.#artifact.weights).map(value => value / this.#artifact.temperature));
    const ranked = group.candidates.map((candidate, index) => ({
      factId: candidate.factId, probability: probabilities[index]!
    })).sort((a, b) => b.probability - a.probability || (a.factId < b.factId ? -1 : a.factId > b.factId ? 1 : 0));
    const best = ranked[0]!;
    const abstained = best.probability < minimumConfidence;
    return Object.freeze({ queryId: group.queryId, ranked: Object.freeze(ranked),
      selectedFactId: abstained ? null : best.factId, confidence: best.probability, abstained });
  }

  evaluate(groups: readonly NarrativeMemoryRetrievalGroup[], split: "calibration" | "test" = "test",
    minimumConfidence = 0): Readonly<{ queries: number; correct: number; accuracy: number; meanReciprocalRank: number;
      recallAtK: Readonly<Record<string, number>>; abstained: number; coverage: number }> {
    invariant(Array.isArray(groups) && groups.length > 0, "Evaluación de recuperación vacía.");
    const trainWorks = new Set(this.#artifact.trainingWorkHashes), queryIds = new Set<string>();
    let correct = 0, reciprocalRank = 0, abstained = 0;
    const recall: Record<string, number> = { "1": 0, "3": 0, "5": 0 };
    for (const group of groups) {
      validateGroup(group, this.#artifact.hiddenSize, split, group.origin === "synthetic-test");
      invariant(!trainWorks.has(hash(group.workId)), "Fuga de obra entre entrenamiento y evaluación.");
      invariant(!queryIds.has(group.queryId), "queryId de evaluación duplicado.");
      queryIds.add(group.queryId);
      const result = this.retrieve(group, minimumConfidence);
      const gold = group.candidates.find((candidate: NarrativeMemoryRetrievalGroup["candidates"][number]) => candidate.answer)!.factId;
      const rank = result.ranked.findIndex(candidate => candidate.factId === gold) + 1;
      if (rank === 1 && !result.abstained) correct += 1;
      if (result.abstained) abstained += 1;
      reciprocalRank += 1 / rank;
      for (const k of [1, 3, 5]) if (rank <= k) recall[String(k)] = recall[String(k)]! + 1;
    }
    const count = groups.length;
    return Object.freeze({ queries: count, correct, accuracy: correct / count,
      meanReciprocalRank: reciprocalRank / count,
      recallAtK: Object.freeze(Object.fromEntries(Object.entries(recall).map(([key, value]) => [key, value / count]))),
      abstained, coverage: (count - abstained) / count });
  }

  exportArtifact(): NarrativeMemoryRetrievalArtifact { return this.#artifact; }
}
