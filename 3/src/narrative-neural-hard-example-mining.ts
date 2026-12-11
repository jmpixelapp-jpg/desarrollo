import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeNeuralHardExampleLoss {
  readonly task: NarrativeNeuralTask;
  readonly label: string;
  readonly loss: number;
  /** Exact locale tags; omitted only by legacy callers and isolated unit fixtures. */
  readonly language?: string;
  readonly variant?: string;
}

export interface NarrativeNeuralHardExampleOptions {
  readonly minWeight?: number;
  readonly maxWeight?: number;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

/**
 * Reweights difficult train examples inside each task/label and balances
 * their feedback across exact language/variant cells with bounded square-root
 * inverse-support weights. It uses previous-epoch train loss only; calibration
 * and test never contribute to these weights.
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
    const localeCounts = new Map<string, number>();
    for (const index of indexes) {
      const row = rows[index]!;
      invariant((row.language === undefined) === (row.variant === undefined) &&
        (row.language === undefined || (row.language.length > 0 && row.variant!.length > 0)),
        "El balanceo por locale requiere idioma y variante exactos.");
      if (row.language !== undefined) {
        const locale = row.language + "/" + row.variant;
        localeCounts.set(locale, (localeCounts.get(locale) ?? 0) + 1);
      }
    }
    const meanLocaleCount = indexes.length / Math.max(1, localeCounts.size);
    const raw = indexes.map(index => {
      const row = rows[index]!;
      const difficulty = Math.sqrt((row.loss + 1e-8) / scale);
      const locale = row.language === undefined ? undefined : row.language + "/" + row.variant;
      const localeCount = locale === undefined ? meanLocaleCount : localeCounts.get(locale)!;
      const localeBalance = locale === undefined ? 1 : Math.sqrt(meanLocaleCount / localeCount);
      return Math.max(minWeight, Math.min(maxWeight, difficulty * localeBalance));
    });
    // Bounded mean-one normalization by monotone bisection. Dividing by
    // the mean and clipping afterward changes the task/label loss scale.
    let lowerScale = 0;
    let upperScale = maxWeight / Math.max(1e-12, Math.min(...raw));
    for (let iteration = 0; iteration < 80; iteration += 1) {
      const scaleFactor = (lowerScale + upperScale) / 2;
      const mean = raw.reduce((sum, value) =>
        sum + Math.max(minWeight, Math.min(maxWeight, value * scaleFactor)), 0) / raw.length;
      if (mean < 1) lowerScale = scaleFactor;
      else upperScale = scaleFactor;
    }
    const normalizationScale = (lowerScale + upperScale) / 2;
    for (let offset = 0; offset < indexes.length; offset += 1) {
      weights[indexes[offset]!] = Math.max(minWeight, Math.min(maxWeight, raw[offset]! * normalizationScale));
    }
  }
  return Object.freeze(weights);
}
