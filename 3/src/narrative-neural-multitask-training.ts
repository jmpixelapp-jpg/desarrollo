import {
  NarrativeNeuralEngine,
  type NarrativeNeuralConfig,
  type NarrativeNeuralExample,
  type NarrativeNeuralTask
} from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_REQUIRED_TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);

export interface CompleteNarrativeNeuralTrainingResult {
  readonly engine: NarrativeNeuralEngine;
  readonly taskCounts: Readonly<Record<NarrativeNeuralTask, number>>;
  readonly languages: readonly string[];
  readonly variants: readonly string[];
}

/**
 * Entrena una única red multitarea con las siete capacidades presentes en el
 * mismo lote. Rechaza lotes parciales y datos sintéticos salvo habilitación
 * explícita para pruebas; no convierte el resultado en modelo aceptado.
 */
export function trainNarrativeNeuralEngineAcrossAllTasks(
  examples: readonly NarrativeNeuralExample[],
  config: NarrativeNeuralConfig & { readonly allowSyntheticTestData?: boolean } = {}
): CompleteNarrativeNeuralTrainingResult {
  if (!Array.isArray(examples) || examples.length === 0) {
    throw new TypeError("Se requiere un lote de entrenamiento no vacío.");
  }

  const taskCounts = Object.fromEntries(
    NARRATIVE_NEURAL_REQUIRED_TASKS.map(task => [task, 0])
  ) as Record<NarrativeNeuralTask, number>;

  for (const example of examples as readonly NarrativeNeuralExample[]) {
    if (!example || !(NARRATIVE_NEURAL_REQUIRED_TASKS as readonly string[]).includes(example.task)) {
      throw new TypeError("El lote contiene una tarea neuronal no admitida.");
    }
    taskCounts[example.task] += 1;
    if (example.provenance?.origin === "synthetic-test" && config.allowSyntheticTestData !== true) {
      throw new TypeError("Los datos synthetic-test solo se admiten con allowSyntheticTestData=true en pruebas; no sirven para entrenamiento de producto.");
    }
  }

  const missing = NARRATIVE_NEURAL_REQUIRED_TASKS.filter(task => taskCounts[task] === 0);
  if (missing.length > 0) {
    throw new RangeError("Entrenamiento multitarea incompleto; faltan capacidades: " + missing.join(", "));
  }

  const { allowSyntheticTestData: _testOnly, ...modelConfig } = config;
  const engine = NarrativeNeuralEngine.train(examples, modelConfig);
  return Object.freeze({
    engine,
    taskCounts: Object.freeze(taskCounts),
    languages: Object.freeze([...new Set((examples as readonly NarrativeNeuralExample[]).map(item => item.language))].sort()),
    variants: Object.freeze([...new Set((examples as readonly NarrativeNeuralExample[]).map(item => item.variant))].sort())
  });
}
