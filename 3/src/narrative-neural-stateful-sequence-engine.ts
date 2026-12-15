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
  selectNarrativeNeuralRecallAwareThreshold
} from "./narrative-neural-sequence-engine.js";
export type {
  NarrativeNeuralSequenceArtifact,
  NarrativeNeuralSequenceConfig,
  NarrativeNeuralSequenceMemoryState,
  NarrativeNeuralSequencePrediction,
  NarrativeNeuralSequenceTrainingReport,
  NarrativeNeuralPriorContextSamplingStrategy
} from "./narrative-neural-sequence-engine.js";

export {
  NarrativeNeuralJointMemoryRetriever,
  assessNarrativeMemoryCandidatePromotion,
  selectCalibrationThreshold,
  loadNarrativeNeuralJointMemory,
  trainNarrativeNeuralJointMemory
} from "./narrative-neural-joint-memory-training.js";
export type {
  NarrativeMemoryRetrievalMetrics,
  NarrativeNeuralJointMemoryArtifact,
  NarrativeNeuralJointMemoryConfig,
  NarrativeNeuralJointMemoryRecord,
  NarrativeNeuralMemoryEncoderArtifact
} from "./narrative-neural-joint-memory-training.js";
