import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { NARRATIVE_NEURAL_SEQUENCE_TASKS, NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";

export interface IndependentHumanNarrativeAnnotation {
  readonly annotatorId: string;
  readonly annotatorType: "human";
  readonly independent: true;
  readonly label: string;
}

export interface HumanNarrativeAdjudication {
  readonly adjudicatorId: string;
  readonly adjudicatorType: "human";
  readonly decision: string;
  readonly rationale: string;
}

export interface IndependentHumanGoldRecord {
  readonly documentId: string;
  readonly example: NarrativeNeuralExample;
  readonly annotations: readonly IndependentHumanNarrativeAnnotation[];
  readonly adjudication?: HumanNarrativeAdjudication;
}

export interface HumanGoldAgreement {
  readonly examples: number;
  readonly observedAgreement: number;
  readonly expectedAgreement: number;
  readonly cohenKappa: number | null;
}

export interface NarrativeNeuralHumanGoldNarrativeCoverage {
  readonly documents: number;
  readonly completeDocuments: number;
  readonly incompleteDocuments: number;
  readonly byDocument: Readonly<Record<string, {
    readonly submittedTasks: readonly NarrativeNeuralTask[];
    readonly acceptedTasks: readonly NarrativeNeuralTask[];
    readonly missingTasks: readonly NarrativeNeuralTask[];
    readonly complete: boolean;
  }>>;
}

export interface NarrativeNeuralHumanGoldRecallAudit {
  readonly minimumClassSupport: number;
  readonly tasksExpected: readonly NarrativeNeuralTask[];
  readonly tasksObserved: readonly NarrativeNeuralTask[];
  readonly missingTasks: readonly NarrativeNeuralTask[];
  readonly byTask: Readonly<Record<string, {
    readonly examples: number;
    readonly byLabel: Readonly<Record<string, {
      readonly support: number;
      readonly predicted: number;
      readonly truePositive: number;
      readonly recall: number;
      readonly computable: boolean;
    }>>;
    readonly missingClasses: readonly string[];
    readonly lowSupportClasses: readonly string[];
    readonly complete: boolean;
  }>>;
  readonly completeNarratives: number;
  readonly incompleteNarratives: number;
  readonly unresolvedDisagreements: number;
  readonly ready: boolean;
  readonly limitations: readonly string[];
}

export interface NarrativeNeuralHumanGoldReport {
  readonly goldEvaluation: true;
  readonly productionEligible: false;
  readonly submittedRecords: number;
  readonly acceptedRecords: number;
  readonly unresolvedDisagreements: number;
  readonly adjudicatedDisagreements: number;
  readonly excludedRecords: number;
  readonly agreementByTask: Readonly<Record<string, HumanGoldAgreement>>;
  readonly narrativeCoverage: NarrativeNeuralHumanGoldNarrativeCoverage;
  readonly recallAudit: NarrativeNeuralHumanGoldRecallAudit;
  readonly engineMetrics: ReturnType<NarrativeNeuralSequenceEngine["evaluate"]>;
  readonly limitations: readonly string[];
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

function canonical(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}

function agreement(records: readonly IndependentHumanGoldRecord[]): HumanGoldAgreement {
  const first = new Map<string, number>();
  const second = new Map<string, number>();
  let observed = 0;
  for (const record of records) {
    // Keep the rater axes stable even when an input record lists reviewers in
    // the opposite order; otherwise Cohen's kappa can be spuriously depressed.
    const [left, right] = [...record.annotations].sort((a, b) =>
      a.annotatorId.localeCompare(b.annotatorId));
    const a = left!.label;
    const b = right!.label;
    first.set(a, (first.get(a) ?? 0) + 1);
    second.set(b, (second.get(b) ?? 0) + 1);
    if (a === b) observed += 1;
  }
  const count = records.length;
  const labels = new Set([...first.keys(), ...second.keys()]);
  const expected = [...labels].reduce((sum, label) =>
    sum + ((first.get(label) ?? 0) / count) * ((second.get(label) ?? 0) / count), 0);
  const observedRate = observed / count;
  const denominator = 1 - expected;
  return Object.freeze({
    examples: count,
    observedAgreement: observedRate,
    expectedAgreement: expected,
    cohenKappa: Math.abs(denominator) < 1e-12 ? null : (observedRate - expected) / denominator
  });
}

/**
 * Evaluates the actual sequence engine against independently declared human
 * annotations. Weak labels, synthetic examples and unresolved disagreements
 * are never silently promoted to gold.
 */
export function evaluateNarrativeNeuralAgainstIndependentHumanGold(
  engine: NarrativeNeuralSequenceEngine,
  records: readonly IndependentHumanGoldRecord[]
): NarrativeNeuralHumanGoldReport {
  invariant(engine instanceof NarrativeNeuralSequenceEngine, "Se requiere el motor secuencial COMPRENSIÓN-30.");
  invariant(Array.isArray(records) && records.length > 0 && records.length <= 100_000,
    "Se requiere un conjunto gold no vacío y acotado.");

  const trainedLabels = engine.exportArtifact().heads;
  const exampleIds = new Set<string>();
  const accepted: NarrativeNeuralExample[] = [];
  const submittedTasksByDocument = new Map<string, Set<NarrativeNeuralTask>>();
  const acceptedTasksByDocument = new Map<string, Set<NarrativeNeuralTask>>();
  const raterPairByTask = new Map<NarrativeNeuralTask, string>();
  const agreementInputs = new Map<NarrativeNeuralTask, IndependentHumanGoldRecord[]>();
  let unresolvedDisagreements = 0;
  let adjudicatedDisagreements = 0;

  for (const record of records) {
    invariant(record && canonical(record.documentId) && record.example &&
      record.example.provenance?.split === "test" &&
      record.example.provenance.purpose === "evaluation",
      "Cada registro gold debe ser una obra de test/evaluation.");
    invariant(record.example.provenance.origin !== "synthetic-test",
      "Los datos sintéticos no pueden formar parte del gold humano.");
    invariant(NARRATIVE_NEURAL_SEQUENCE_TASKS.includes(record.example.task),
      "Tarea narrativa no admitida.");
    // A complete narrative must be allowed to contribute multiple task/span
    // records. Example identity, not document identity, is the duplicate key.
    invariant(!exampleIds.has(record.example.id), "Ejemplo gold duplicado.");
    exampleIds.add(record.example.id);

    invariant(Array.isArray(record.annotations) && record.annotations.length === 2,
      "Cada ejemplo requiere exactamente dos anotaciones humanas independientes.");
    const [left, right] = record.annotations;
    invariant(left && right && canonical(left.annotatorId) && canonical(right.annotatorId) &&
      left.annotatorId !== right.annotatorId &&
      left.annotatorType === "human" && right.annotatorType === "human" &&
      left.independent === true && right.independent === true &&
      canonical(left.label) && canonical(right.label),
      "Las dos anotaciones deben proceder de personas distintas y declararse independientes.");
    const orderedRaters = [left.annotatorId, right.annotatorId].sort();
    const raterPair = orderedRaters.join("\\u0000");
    const establishedPair = raterPairByTask.get(record.example.task);
    invariant(establishedPair === undefined || establishedPair === raterPair,
      "Cada tarea debe mantener el mismo par de anotadores para calcular kappa agrupado.");
    raterPairByTask.set(record.example.task, raterPair);

    const modelLabels = trainedLabels[record.example.task]?.labels ?? [];
    invariant(modelLabels.includes(left.label) && modelLabels.includes(right.label),
      "El gold contiene una clase que no existe en la cabeza entrenada de la tarea.");
    const submittedTasks = submittedTasksByDocument.get(record.documentId) ?? new Set<NarrativeNeuralTask>();
    submittedTasks.add(record.example.task);
    submittedTasksByDocument.set(record.documentId, submittedTasks);

    const taskRecords = agreementInputs.get(record.example.task) ?? [];
    taskRecords.push(record);
    agreementInputs.set(record.example.task, taskRecords);

    if (left.label === right.label) {
      accepted.push(Object.freeze({ ...record.example, label: left.label }));
      const acceptedTasks = acceptedTasksByDocument.get(record.documentId) ?? new Set<NarrativeNeuralTask>();
      acceptedTasks.add(record.example.task);
      acceptedTasksByDocument.set(record.documentId, acceptedTasks);
      continue;
    }

    if (!record.adjudication) {
      unresolvedDisagreements += 1;
      continue;
    }
    const decision = record.adjudication;
    invariant(canonical(decision.adjudicatorId) && decision.adjudicatorType === "human" &&
      decision.adjudicatorId !== left.annotatorId && decision.adjudicatorId !== right.annotatorId &&
      canonical(decision.decision) && canonical(decision.rationale),
      "La adjudicación debe identificar a una tercera persona y justificar la decisión.");
    invariant(modelLabels.includes(decision.decision),
      "La adjudicación selecciona una clase no presente en la cabeza entrenada.");
    invariant(decision.decision === left.label || decision.decision === right.label,
      "La adjudicación debe seleccionar una de las etiquetas anotadas; no puede inventar una clase.");
    accepted.push(Object.freeze({ ...record.example, label: decision.decision }));
    const acceptedTasks = acceptedTasksByDocument.get(record.documentId) ?? new Set<NarrativeNeuralTask>();
    acceptedTasks.add(record.example.task);
    acceptedTasksByDocument.set(record.documentId, acceptedTasks);
    adjudicatedDisagreements += 1;
  }

  invariant(accepted.length > 0, "No hay ejemplos gold aceptados: todo desacuerdo debe adjudicarse por una persona.");
  const engineMetrics = engine.evaluate(accepted, "test");
  const agreementByTask: Record<string, HumanGoldAgreement> = {};
  for (const [task, taskRecords] of agreementInputs) {
    agreementByTask[task] = agreement(taskRecords);
  }
  const byDocument: Record<string, {
    submittedTasks: readonly NarrativeNeuralTask[];
    acceptedTasks: readonly NarrativeNeuralTask[];
    missingTasks: readonly NarrativeNeuralTask[];
    complete: boolean;
  }> = {};
  let completeDocuments = 0;
  for (const [documentId, submitted] of submittedTasksByDocument) {
    const acceptedForDocument = acceptedTasksByDocument.get(documentId) ?? new Set<NarrativeNeuralTask>();
    const missing = NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => !acceptedForDocument.has(task));
    const complete = missing.length === 0;
    if (complete) completeDocuments += 1;
    byDocument[documentId] = Object.freeze({
      submittedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => submitted.has(task))),
      acceptedTasks: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task => acceptedForDocument.has(task))),
      missingTasks: Object.freeze(missing),
      complete
    });
  }
  const narrativeCoverage = Object.freeze({
    documents: submittedTasksByDocument.size,
    completeDocuments,
    incompleteDocuments: submittedTasksByDocument.size - completeDocuments,
    byDocument: Object.freeze(byDocument)
  });

  // A recall figure is not decision-useful when a task is absent or one of
  // its trained classes has no independently accepted human examples.
  // Two examples/class is only a minimum computability floor, not a claim
  // of statistical power or linguistic competence.
  const minimumClassSupport = 2;
  const recallByTask: Record<string, {
    readonly examples: number;
    readonly byLabel: Readonly<Record<string, { readonly support: number; readonly predicted: number; readonly truePositive: number; readonly recall: number; readonly computable: boolean }>>;
    readonly missingClasses: readonly string[];
    readonly lowSupportClasses: readonly string[];
    readonly complete: boolean;
  }> = {};
  const missingTasks = NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task =>
    !accepted.some(example => example.task === task)
  );
  for (const task of NARRATIVE_NEURAL_SEQUENCE_TASKS) {
    const acceptedForTask = accepted.filter(example => example.task === task);
    const labels = trainedLabels[task]?.labels ?? [];
    const modelByLabel = engineMetrics.byTask[task]?.byLabel ?? {};
    const byLabel: Record<string, { support: number; predicted: number; truePositive: number; recall: number; computable: boolean }> = {};
    for (const label of labels) {
      const support = acceptedForTask.filter(example => example.label === label).length;
      const metric = modelByLabel[label];
      byLabel[label] = Object.freeze({
        support,
        predicted: metric?.predicted ?? 0,
        truePositive: metric?.truePositive ?? 0,
        recall: metric?.recall ?? 0,
        computable: support > 0 && metric !== undefined
      });
    }
    const missingClasses = labels.filter(label => (byLabel[label]?.support ?? 0) === 0);
    const lowSupportClasses = labels.filter(label => (byLabel[label]?.support ?? 0) < minimumClassSupport);
    recallByTask[task] = Object.freeze({
      examples: acceptedForTask.length,
      byLabel: Object.freeze(byLabel),
      missingClasses: Object.freeze(missingClasses),
      lowSupportClasses: Object.freeze(lowSupportClasses),
      complete: acceptedForTask.length > 0 && missingClasses.length === 0 && lowSupportClasses.length === 0
    });
  }
  const allNarrativesComplete = submittedTasksByDocument.size > 0 &&
    completeDocuments === submittedTasksByDocument.size;
  const recallAudit = Object.freeze({
    minimumClassSupport,
    tasksExpected: Object.freeze([...NARRATIVE_NEURAL_SEQUENCE_TASKS]),
    tasksObserved: Object.freeze(NARRATIVE_NEURAL_SEQUENCE_TASKS.filter(task =>
      accepted.some(example => example.task === task)
    )),
    missingTasks: Object.freeze(missingTasks),
    byTask: Object.freeze(recallByTask),
    completeNarratives: completeDocuments,
    incompleteNarratives: submittedTasksByDocument.size - completeDocuments,
    unresolvedDisagreements,
    ready: missingTasks.length === 0 &&
      NARRATIVE_NEURAL_SEQUENCE_TASKS.every(task => recallByTask[task]!.complete) &&
      allNarrativesComplete && unresolvedDisagreements === 0,
    limitations: Object.freeze([
      "El mínimo de dos ejemplos por clase permite calcular recall, pero no garantiza potencia estadística.",
      "La preparación del lote no acredita identidad, competencia lingüística ni independencia real de los anotadores.",
      "La cobertura completa de tareas en un documento no demuestra comprensión global ni generalización a 30 idiomas/97 variantes."
    ])
  });

  return Object.freeze({
    goldEvaluation: true as const,
    productionEligible: false as const,
    submittedRecords: records.length,
    acceptedRecords: accepted.length,
    unresolvedDisagreements,
    adjudicatedDisagreements,
    excludedRecords: unresolvedDisagreements,
    agreementByTask: Object.freeze(agreementByTask),
    narrativeCoverage,
    recallAudit,
    engineMetrics,
    limitations: Object.freeze([
      "El reporte solo acredita la evaluación del lote humano suministrado; no acredita por sí mismo la identidad real de los anotadores.",
      "La aceptación del producto requiere revisión independiente de la custodia, competencia lingüística y protocolo de anotación.",
      "No demuestra cobertura ni competencia en los 30 idiomas y 97 variantes."
    ])
  });
}
