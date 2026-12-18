/**
 * Stateful narrative sequence engine public entry point.
 * The sequence engine already exposes explicit recurrent memory states;
 * this module preserves a stable import path for memory-training consumers.
 */
export {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  NARRATIVE_NEURAL_SEQUENCE_VERSION,
  NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE,
  sampleNarrativeContextTokens,
  sampleNarrativeSequenceTokens,
  correctClassWeightedProbabilities,
  selectNarrativeNeuralRecallAwareThreshold,
  orderNarrativeNeuralTrainingSpans,
  buildNarrativeNeuralBpttWindows
} from "./narrative-neural-sequence-engine.js";
export type {
  NarrativeNeuralSequenceArtifact,
  NarrativeNeuralSequenceConfig,
  NarrativeNeuralSequenceMemoryState,
  NarrativeNeuralSequencePrediction,
  NarrativeNeuralSequenceTrainingReport,
  NarrativeNeuralPriorContextSamplingStrategy,
  NarrativeNeuralOrderedSpan,
  NarrativeNeuralBpttWindow
} from "./narrative-neural-sequence-engine.js";

export {
  NarrativeNeuralJointMemoryRetriever,
  loadNarrativeNeuralJointMemory,
  trainNarrativeNeuralJointMemory
} from "./narrative-neural-joint-memory-training.js";
export type {
  NarrativeNeuralJointMemoryArtifact,
  NarrativeNeuralJointMemoryConfig,
  NarrativeNeuralJointMemoryRecord,
  NarrativeNeuralMemoryEncoderArtifact
} from "./narrative-neural-joint-memory-training.js";
