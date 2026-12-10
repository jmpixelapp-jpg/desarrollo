import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeNeuralHardExampleLoss {
  readonly task: NarrativeNeuralTask;
  readonly label: string;
  readonly loss: number;
}

export interface NarrativeNeuralHardExampleOptions {
  readonly minWeight?: number;
  readonly maxWeight?: number;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

/**
 * Reweights difficult train examples independently inside each task/label.
 * It uses the previous epoch's unweighted per-example loss, so class/task
 * priors remain controlled by the existing sampler and loss weights.
 */
export function calculateNarrativeNeuralHardExampleWeights(
  rows: readonly NarrativeNeuralHardExampleLoss[],
  options: NarrativeNeuralHardExampleOptions = {}
): readonly number[] {
  invariant(Array.isArray(rows) && rows.length > 0 && rows.length <= 100_000,
    "Se requiere una lista train de pérdidas no vacía y acotada.");
  const minWeight = options.minWeight ?? 0.5;
  const maxWeight = options.maxWeight ?? 2;
  invariant(Number.isFinite(minWeight) && Number.isFinite(maxWeight) &&
    minWeight > 0 && maxWeight >= minWeight && maxWeight <= 8,
    "Límites de ponderación de ejemplos difíciles inválidos.");
  const groups = new Map<string, number[]>();
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index]!;
    invariant(row && typeof row.task === "string" && row.task.length > 0 &&
      typeof row.label === "string" && row.label.length > 0 &&
      Number.isFinite(row.loss) && row.loss >= 0,
      "Pérdida de ejemplo difícil inválida.");
    const key = row.task + ":" + row.label;
    const group = groups.get(key) ?? [];
    group.push(index);
    groups.set(key, group);
  }
  const weights = new Array<number>(rows.length).fill(1);
  for (const indexes of groups.values()) {
    const meanLoss = indexes.reduce((sum, index) => sum + rows[index]!.loss, 0) / indexes.length;
    const scale = Math.max(meanLoss, 1e-8);
    const raw = indexes.map(index => Math.max(minWeight, Math.min(maxWeight,
      Math.sqrt((rows[index]!.loss + 1e-8) / scale))));
    const meanWeight = raw.reduce((sum, value) => sum + value, 0) / raw.length;
    for (let offset = 0; offset < indexes.length; offset += 1) {
      weights[indexes[offset]!] = Math.max(minWeight, Math.min(maxWeight, raw[offset]! / meanWeight));
    }
  }
  return Object.freeze(weights);
}
