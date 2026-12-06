import type { Runtime30EngineBundle } from "./language-engine-contracts.js";
import {
  Runtime30NeuralEngine,
  type Runtime30NeuralCheckpoint,
} from "./runtime30-neural-engine.js";
import {
  Runtime30CharacterNgramStatisticalEngine,
  type Runtime30StatisticalProfileEngineOptions,
} from "./runtime30-statistical-engine.js";
import {
  Runtime30LanguageDocumentSpecialistEngine,
  type Runtime30LanguageSpecialistEngineOptions,
} from "./runtime30-language-specialist-engine.js";

export interface Runtime30EngineBundleOptions {
  readonly statistical: Runtime30StatisticalProfileEngineOptions;
  readonly neuralCheckpoint: Runtime30NeuralCheckpoint;
  readonly specialist?: Runtime30LanguageSpecialistEngineOptions;
  readonly neuralTopK?: number;
}

/** Construct the three first-party engines from private, already verified assets. */
export function createRuntime30EngineBundle(options: Runtime30EngineBundleOptions): Runtime30EngineBundle {
  return Object.freeze({
    statistical: new Runtime30CharacterNgramStatisticalEngine(options.statistical),
    neural: new Runtime30NeuralEngine({
      checkpoint: options.neuralCheckpoint,
      ...(options.neuralTopK === undefined ? {} : {topK:options.neuralTopK}),
    }),
    linguisticSpecialist: new Runtime30LanguageDocumentSpecialistEngine(options.specialist),
  });
}
