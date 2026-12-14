export type NarrativeWeakLabel = "signal-present" | "signal-absent";

export interface NarrativeMemoryAblationExample {
  readonly id: string;
  readonly task: string;
  readonly label: NarrativeWeakLabel;
  readonly text: string;
  readonly annotationProvenance?: {
    readonly ruleId?: string;
    readonly [key: string]: unknown;
  };
}

export interface NarrativeMemoryCueOnlyAblation {
  readonly labelsByExampleId: ReadonlyMap<string, NarrativeWeakLabel>;
  readonly eligibleExamples: number;
  readonly changedExamples: number;
  readonly combinedPositiveExamples: number;
  readonly cueOnlyPositiveExamples: number;
}

/**
 * Reconstruct the cue-only training labels for a paired memory ablation.
 * Only v2 prior-context weak labels are changed; calibration/test are never
 * passed here, and all other tasks and provenance remain untouched.
 */
export function buildNarrativeMemoryCueOnlyAblation(
  examples: readonly NarrativeMemoryAblationExample[],
  signalDetector: (task: "memory", text: string) => boolean
): NarrativeMemoryCueOnlyAblation {
  if (!Array.isArray(examples) || typeof signalDetector !== "function") {
    throw new TypeError("Memory ablation requires training examples and a signal detector.");
  }
  const labelsByExampleId = new Map<string, NarrativeWeakLabel>();
  let eligibleExamples = 0;
  let changedExamples = 0;
  let combinedPositiveExamples = 0;
  let cueOnlyPositiveExamples = 0;
  const seenIds = new Set<string>();

  for (const example of examples) {
    if (!example || typeof example.id !== "string" || !example.id || seenIds.has(example.id)) {
      throw new TypeError("Memory ablation requires unique, non-empty training example IDs.");
    }
    seenIds.add(example.id);
    if (example.task !== "memory" ||
        example.annotationProvenance?.ruleId !== "memory-prior-context-lexical-anchor-v2") continue;
    eligibleExamples += 1;
    if (example.label === "signal-present") combinedPositiveExamples += 1;
    const cueOnlyLabel: NarrativeWeakLabel = signalDetector("memory", example.text)
      ? "signal-present"
      : "signal-absent";
    if (cueOnlyLabel === "signal-present") cueOnlyPositiveExamples += 1;
    if (cueOnlyLabel !== example.label) changedExamples += 1;
    labelsByExampleId.set(example.id, cueOnlyLabel);
  }

  return Object.freeze({
    labelsByExampleId,
    eligibleExamples,
    changedExamples,
    combinedPositiveExamples,
    cueOnlyPositiveExamples
  });
}
