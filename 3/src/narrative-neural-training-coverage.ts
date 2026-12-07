import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";

const TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);

export interface NarrativeNeuralCoverageGroup {
  readonly examples: number;
  readonly works: number;
  readonly taskCounts: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly labelCountsByTask: Readonly<Record<NarrativeNeuralTask, Readonly<Record<string, number>>>>;
}

export interface NarrativeNeuralTrainingCoverageBreakdown {
  readonly totalExamples: number;
  readonly byLanguage: Readonly<Record<string, NarrativeNeuralCoverageGroup>>;
  readonly byVariant: Readonly<Record<string, NarrativeNeuralCoverageGroup>>;
  readonly byLanguageVariant: Readonly<Record<string, NarrativeNeuralCoverageGroup>>;
  readonly taskLabelCounts: Readonly<Record<NarrativeNeuralTask, Readonly<Record<string, number>>>>;
}

interface MutableGroup {
  examples: number;
  works: Set<string>;
  taskCounts: Record<NarrativeNeuralTask, number>;
  labelCountsByTask: Record<NarrativeNeuralTask, Record<string, number>>;
}

function createGroup(): MutableGroup {
  return {
    examples: 0,
    works: new Set<string>(),
    taskCounts: Object.fromEntries(TASKS.map(task => [task, 0])) as Record<NarrativeNeuralTask, number>,
    labelCountsByTask: Object.fromEntries(TASKS.map(task => [task, {}])) as Record<NarrativeNeuralTask, Record<string, number>>
  };
}

function addExample(group: MutableGroup, example: NarrativeNeuralExample): void {
  group.examples += 1;
  group.works.add(example.provenance.workId);
  group.taskCounts[example.task] += 1;
  const labels = group.labelCountsByTask[example.task];
  labels[example.label] = (labels[example.label] ?? 0) + 1;
}

function freezeGroups(groups: Map<string, MutableGroup>): Readonly<Record<string, NarrativeNeuralCoverageGroup>> {
  const result: Record<string, NarrativeNeuralCoverageGroup> = {};
  for (const [key, group] of [...groups.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const taskCounts = Object.freeze({ ...group.taskCounts });
    const labelCountsByTask = Object.freeze(Object.fromEntries(
      TASKS.map(task => [task, Object.freeze(Object.fromEntries(
        Object.entries(group.labelCountsByTask[task]).sort(([left], [right]) => left.localeCompare(right))
      ))])
    ) as Record<NarrativeNeuralTask, Readonly<Record<string, number>>>);
    result[key] = Object.freeze({
      examples: group.examples,
      works: group.works.size,
      taskCounts,
      labelCountsByTask
    });
  }
  return Object.freeze(result);
}

export interface NarrativeNeuralTrainingPairSufficiency {
  readonly exactLanguageVariantPairs: number;
  readonly minimumExamplesPerPair: number;
  readonly medianExamplesPerPair: number;
  readonly maximumExamplesPerPair: number;
  readonly pairsBelowTenExamples: number;
  readonly minimumIndependentWorksPerPair: number;
  readonly medianIndependentWorksPerPair: number;
  readonly maximumIndependentWorksPerPair: number;
  readonly pairsBelowTwoIndependentWorks: number;
  readonly pairsBelowEightIndependentWorks: number;
  readonly pairsWithAtLeastEightIndependentWorks: number;
  readonly lowestIndependentWorkCoveragePairs: readonly {
    readonly pair: string; readonly examples: number; readonly works: number;
  }[];
}
function median(values: readonly number[]): number {
  if (!values.length) return 0;
  const middle = Math.floor(values.length / 2);
  const right = values[middle] ?? 0;
  return values.length % 2 ? right : ((values[middle - 1] ?? 0) + right) / 2;
}
/** Reports whether each exact locale has enough independent source works, not merely task rows. */
export function summarizeNarrativeNeuralTrainingPairSufficiency(
  byLanguageVariant: Readonly<Record<string, NarrativeNeuralCoverageGroup>>
): NarrativeNeuralTrainingPairSufficiency {
  if (!byLanguageVariant || typeof byLanguageVariant !== "object" || Array.isArray(byLanguageVariant)) {
    throw new TypeError("Se requiere cobertura agregada por pareja idioma/variante.");
  }
  const pairs = Object.entries(byLanguageVariant)
    .map(([pair, group]) => {
      if (!pair.trim() || !group || !Number.isSafeInteger(group.examples) || group.examples < 0 ||
          !Number.isSafeInteger(group.works) || group.works < 0) {
        throw new TypeError("Cobertura por pareja idioma/variante inválida.");
      }
      return Object.freeze({ pair, examples: group.examples, works: group.works });
    })
    .sort((a, b) => a.works - b.works || a.examples - b.examples || a.pair.localeCompare(b.pair));
  const exampleCounts = pairs.map(group => group.examples).sort((a, b) => a - b);
  const workCounts = pairs.map(group => group.works).sort((a, b) => a - b);
  return Object.freeze({
    exactLanguageVariantPairs: pairs.length,
    minimumExamplesPerPair: exampleCounts[0] ?? 0,
    medianExamplesPerPair: median(exampleCounts),
    maximumExamplesPerPair: exampleCounts.at(-1) ?? 0,
    pairsBelowTenExamples: pairs.filter(group => group.examples < 10).length,
    minimumIndependentWorksPerPair: workCounts[0] ?? 0,
    medianIndependentWorksPerPair: median(workCounts),
    maximumIndependentWorksPerPair: workCounts.at(-1) ?? 0,
    pairsBelowTwoIndependentWorks: pairs.filter(group => group.works < 2).length,
    pairsBelowEightIndependentWorks: pairs.filter(group => group.works < 8).length,
    pairsWithAtLeastEightIndependentWorks: pairs.filter(group => group.works >= 8).length,
    lowestIndependentWorkCoveragePairs: Object.freeze(pairs.slice(0, 20))
  });
}

/** Returns privacy-safe per-language/variant counts and weak-label class distributions. */
export function summarizeNarrativeNeuralTrainingCoverage(
  examples: readonly NarrativeNeuralExample[]
): NarrativeNeuralTrainingCoverageBreakdown {
  if (!Array.isArray(examples) || examples.length === 0) {
    throw new TypeError("Se requieren ejemplos de entrenamiento para resumir cobertura.");
  }
  const byLanguage = new Map<string, MutableGroup>();
  const byVariant = new Map<string, MutableGroup>();
  const byLanguageVariant = new Map<string, MutableGroup>();
  const taskLabelCounts = Object.fromEntries(TASKS.map(task => [task, {}])) as
    Record<NarrativeNeuralTask, Record<string, number>>;
  for (const example of examples) {
    if (!example || !example.language?.trim() || !example.variant?.trim() ||
        !example.provenance?.workId?.trim() || !TASKS.includes(example.task) ||
        typeof example.label !== "string" || !example.label.trim()) {
      throw new TypeError("Ejemplo incompleto para el desglose de cobertura.");
    }
    const languageGroup = byLanguage.get(example.language) ?? createGroup();
    addExample(languageGroup, example);
    byLanguage.set(example.language, languageGroup);
    const variantGroup = byVariant.get(example.variant) ?? createGroup();
    addExample(variantGroup, example);
    byVariant.set(example.variant, variantGroup);
    const pair = example.language + "/" + example.variant;
    const pairGroup = byLanguageVariant.get(pair) ?? createGroup();
    addExample(pairGroup, example);
    byLanguageVariant.set(pair, pairGroup);
    const task = example.task as NarrativeNeuralTask;
    const labels = taskLabelCounts[task];
    labels[example.label] = (labels[example.label] ?? 0) + 1;
  }
  return Object.freeze({
    totalExamples: examples.length,
    byLanguage: freezeGroups(byLanguage),
    byVariant: freezeGroups(byVariant),
    byLanguageVariant: freezeGroups(byLanguageVariant),
    taskLabelCounts: Object.freeze(Object.fromEntries(TASKS.map(task => [
      task,
      Object.freeze(Object.fromEntries(Object.entries(taskLabelCounts[task]).sort(([left], [right]) => left.localeCompare(right))))
    ])) as Record<NarrativeNeuralTask, Readonly<Record<string, number>>>)
  });
}
