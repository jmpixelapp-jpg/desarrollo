import {
  NarrativeNeuralSequenceEngine,
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  type NarrativeNeuralSequenceConfig
} from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface CompleteNarrativeSequenceTrainingResult {
  readonly engine: NarrativeNeuralSequenceEngine;
  readonly trainingExamples: number;
  readonly holdoutExamples: number;
  readonly taskCounts: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly holdoutByTask: Readonly<Record<string, { readonly examples: number; readonly correct: number; readonly accuracy: number }>>;
  readonly languages: readonly string[];
  readonly variants: readonly string[];
  readonly productionEligible: false;
}

/**
 * Entrena y evalúa el RNN original en una única operación multitarea.
 * Exige dos clases en train y test para cada cabeza y delega la detección
 * de fuga por obra al motor. No promueve el checkpoint a producción.
 */
export function trainNarrativeSequenceEngineAcrossAllTasks(
  training: readonly NarrativeNeuralExample[],
  holdout: readonly NarrativeNeuralExample[],
  config: NarrativeNeuralSequenceConfig = {}
): CompleteNarrativeSequenceTrainingResult {
  if (!Array.isArray(training) || !Array.isArray(holdout) || training.length < 16 || holdout.length < 16) {
    throw new RangeError("Se requieren al menos 16 ejemplos de entrenamiento y 16 de holdout.");
  }
  const taskCounts = Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task => [task, 0])) as Record<NarrativeNeuralTask, number>;
  const trainLabels = new Map<NarrativeNeuralTask, Set<string>>();
  const testLabels = new Map<NarrativeNeuralTask, Set<string>>();
  const ids = new Set<string>();

  const inspect = (examples: readonly NarrativeNeuralExample[], split: "train" | "test"): void => {
    for (const example of examples) {
      if (!example || typeof example.task !== "string" ||
          !NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(example.task as NarrativeNeuralTask)) {
        throw new TypeError("El lote contiene una tarea secuencial no admitida.");
      }
      const task = example.task as NarrativeNeuralTask;
      if (ids.has(example.id)) throw new TypeError("ID duplicado entre entrenamiento y holdout: " + example.id);
      ids.add(example.id);
      const labels = split === "train" ? trainLabels : testLabels;
      const set = labels.get(task) ?? new Set<string>();
      set.add(example.label);
      labels.set(task, set);
      if (split === "train") {
        taskCounts[task] += 1;
        if (example.provenance?.origin === "synthetic-test" && config.allowSyntheticTestData !== true) {
          throw new TypeError("Datos synthetic-test solo permitidos con allowSyntheticTestData=true en pruebas.");
        }
      }
    }
  };
  inspect(training, "train");
  inspect(holdout, "test");

  const incomplete = NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task =>
    (trainLabels.get(task)?.size ?? 0) < 2 || (testLabels.get(task)?.size ?? 0) < 2
  );
  if (incomplete.length) {
    throw new RangeError("Se requieren al menos dos clases en train y test para: " + incomplete.join(", "));
  }

  const engine = NarrativeNeuralSequenceEngine.train(training, config);
  const metrics = engine.evaluate(holdout);
  const languages = [...new Set(training.map(item => item.language))].sort();
  const variants = [...new Set(training.map(item => item.variant))].sort();

  return Object.freeze({
    engine,
    trainingExamples: training.length,
    holdoutExamples: holdout.length,
    taskCounts: Object.freeze(taskCounts),
    holdoutByTask: metrics.byTask,
    languages: Object.freeze(languages),
    variants: Object.freeze(variants),
    productionEligible: false as const
  });
}
