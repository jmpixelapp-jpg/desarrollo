import type { Runtime30NeuralCheckpoint } from "./runtime30-neural-engine.js";
import { predictRuntime30NextCodePoint } from "./runtime30-neural-engine.js";

export const RUNTIME30_NEURAL_GENERATION_VERSION = "0.1.0" as const;

export interface Runtime30NeuralGenerationOptions {
  readonly languageTag: string;
  readonly maxNewCodePoints?: number;
  readonly topK?: number;
  /** 0 is deterministic greedy decoding; values above 0 sample from top-K scores. */
  readonly temperature?: number;
  readonly seed?: number;
}

export interface Runtime30NeuralGenerationResult {
  readonly version: typeof RUNTIME30_NEURAL_GENERATION_VERSION;
  readonly modelId: string;
  readonly modelVersion: string;
  readonly languageTag: string;
  readonly generatedText: string;
  readonly continuation: string;
  readonly generatedCodePointCount: number;
  readonly finishReason: "max-code-points" | "no-known-candidate";
  readonly decoding: {
    readonly strategy: "greedy" | "seeded-top-k";
    readonly topK: number;
    readonly temperature: number;
    readonly seed: number;
  };
  readonly warning: string;
}

function makeRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
}

function chooseCandidate(
  candidates: readonly { readonly codePoint: string; readonly score: number }[],
  temperature: number,
  random: () => number
): string | null {
  if (candidates.length === 0) return null;
  if (temperature === 0 || candidates.length === 1) return candidates[0]!.codePoint;

  const weights = candidates.map(candidate => Math.pow(Math.max(candidate.score, Number.MIN_VALUE), 1 / temperature));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (!Number.isFinite(total) || total <= 0) return candidates[0]!.codePoint;
  let target = random() * total;
  for (let index = 0; index < candidates.length; index += 1) {
    target -= weights[index]!;
    if (target <= 0) return candidates[index]!.codePoint;
  }
  return candidates[candidates.length - 1]!.codePoint;
}

/**
 * Produces a bounded autoregressive continuation from the project's own
 * next-code-point checkpoint. This is a decoding primitive, not a claim of
 * grammatical, semantic, factual or literary quality.
 */
export function generateRuntime30NeuralText(
  checkpoint: Runtime30NeuralCheckpoint,
  context: string,
  options: Runtime30NeuralGenerationOptions
): Runtime30NeuralGenerationResult {
  if (typeof context !== "string" || context.trim().length === 0) {
    throw new TypeError("Generation requires a non-empty context string.");
  }
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("Generation options must be an object.");
  }
  const languageTag = options.languageTag;
  if (typeof languageTag !== "string" || !checkpoint.languageTags.includes(languageTag)) {
    throw new Error("Generation requires an exact language tag present in the trained checkpoint; sibling-locale fallback is not allowed.");
  }
  const maxNewCodePoints = options.maxNewCodePoints ?? 64;
  const topK = options.topK ?? 16;
  const temperature = options.temperature ?? 0.8;
  const seed = options.seed ?? 30_120_627;
  if (!Number.isInteger(maxNewCodePoints) || maxNewCodePoints < 1 || maxNewCodePoints > 4096) {
    throw new RangeError("maxNewCodePoints must be between 1 and 4096.");
  }
  if (!Number.isInteger(topK) || topK < 1 || topK > 32) {
    throw new RangeError("topK must be between 1 and 32.");
  }
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 3) {
    throw new RangeError("temperature must be between 0 and 3.");
  }
  if (!Number.isSafeInteger(seed)) throw new RangeError("seed must be a safe integer.");

  const random = makeRandom(seed);
  let continuation = context;
  let generatedText = "";
  let finishReason: Runtime30NeuralGenerationResult["finishReason"] = "max-code-points";
  for (let index = 0; index < maxNewCodePoints; index += 1) {
    const predictions = predictRuntime30NextCodePoint(checkpoint, continuation, topK, languageTag);
    // The model's final vocabulary entry is <unk>; the predictor surfaces it as U+FFFD.
    // Do not turn that sentinel into literal generated text.
    const candidates = predictions.filter(item => item.codePoint !== "�" && item.codePoint.length > 0);
    const next = chooseCandidate(candidates, temperature, random);
    if (next === null) {
      finishReason = "no-known-candidate";
      break;
    }
    generatedText += next;
    continuation += next;
  }

  return Object.freeze({
    version: RUNTIME30_NEURAL_GENERATION_VERSION,
    modelId: checkpoint.modelId,
    modelVersion: checkpoint.modelVersion,
    languageTag,
    generatedText,
    continuation,
    generatedCodePointCount: Array.from(generatedText).length,
    finishReason,
    decoding: Object.freeze({
      strategy: temperature === 0 ? "greedy" : "seeded-top-k",
      topK,
      temperature,
      seed
    }),
    warning: "Bounded next-code-point continuation only. The checkpoint has no end-of-sequence head; this output is not evidence of grammaticality, semantic understanding, factuality or literary fluency."
  });
}
