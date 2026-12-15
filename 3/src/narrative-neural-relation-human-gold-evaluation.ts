import type { NarrativeNeuralRelationPairInput, NarrativeNeuralRelationTask } from "./narrative-neural-relation-pair-adapter.js";
import {
  NarrativeNeuralRelationPairEngine,
  NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL
} from "./narrative-neural-relation-pair-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export interface IndependentHumanRelationAnnotation {
  readonly annotatorId: string;
  readonly annotatorType: "human";
  readonly independent: true;
  readonly label: string;
}
export interface HumanRelationAdjudication {
  readonly adjudicatorId: string;
  readonly adjudicatorType: "human";
  readonly decision: string;
  readonly rationale: string;
}
export interface IndependentHumanRelationGoldRecord {
  readonly documentId: string;
  readonly pair: NarrativeNeuralRelationPairInput;
  readonly annotations: readonly IndependentHumanRelationAnnotation[];
  readonly adjudication?: HumanRelationAdjudication;
}
export interface HumanRelationAgreement {
  readonly examples: number;
  readonly observedAgreement: number | null;
  readonly expectedAgreement: number | null;
  readonly cohenKappa: number | null;
}
export interface NarrativeNeuralRelationHumanGoldReport {
  readonly goldEvaluation: true;
  readonly productionEligible: false;
  readonly submittedRecords: number;
  readonly acceptedRecords: number;
  readonly unresolvedDisagreements: number;
  readonly adjudicatedDisagreements: number;
  readonly excludedRecords: number;
  readonly agreementByTask: Readonly<Record<string, HumanRelationAgreement>>;
  readonly agreementByTaskLanguageVariant: Readonly<Record<string, HumanRelationAgreement>>;
  readonly engineMetrics: ReturnType<NarrativeNeuralRelationPairEngine["evaluate"]>;
  readonly noRelationSupportByTaskLanguageVariant: Readonly<Record<string, number>>;
  readonly limitations: readonly string[];
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function canonical(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}
function agreement(records: readonly IndependentHumanRelationGoldRecord[]): HumanRelationAgreement {
  const first = new Map<string, number>();
  const second = new Map<string, number>();
  let matches = 0;
  for (const record of records) {
    const [left, right] = [...record.annotations].sort((a, b) => a.annotatorId.localeCompare(b.annotatorId));
    first.set(left!.label, (first.get(left!.label) ?? 0) + 1);
    second.set(right!.label, (second.get(right!.label) ?? 0) + 1);
    if (left!.label === right!.label) matches += 1;
  }
  const count = records.length;
  const labels = new Set([...first.keys(), ...second.keys()]);
  const expected = [...labels].reduce((sum, label) =>
    sum + ((first.get(label) ?? 0) / count) * ((second.get(label) ?? 0) / count), 0);
  const observed = matches / count;
  const denominator = 1 - expected;
  return Object.freeze({
    examples: count,
    observedAgreement: observed,
    expectedAgreement: expected,
    cohenKappa: Math.abs(denominator) < 1e-12 ? null : (observed - expected) / denominator
  });
}

function agreementAcrossReviewerPairs(records: readonly IndependentHumanRelationGoldRecord[]): HumanRelationAgreement {
  return Object.freeze({
    examples: records.length,
    observedAgreement: null,
    expectedAgreement: null,
    cohenKappa: null
  });
}
function hasSingleReviewerPair(records: readonly IndependentHumanRelationGoldRecord[]): boolean {
  const pairs = new Set(records.map(record =>
    [...record.annotations].map(annotation => annotation.annotatorId).sort().join("\u0000")));
  return pairs.size === 1;
}

/**
 * Evaluates the directed relation-pair model against independently annotated,
 * project-original human gold. Consensus is accepted; disagreement requires a
 * third human adjudicator. Weak/synthetic/external labels are never promoted.
 */
export function evaluateNarrativeNeuralRelationsAgainstIndependentHumanGold(
  engine: NarrativeNeuralRelationPairEngine,
  records: readonly IndependentHumanRelationGoldRecord[]
): NarrativeNeuralRelationHumanGoldReport {
  invariant(engine instanceof NarrativeNeuralRelationPairEngine, "Se requiere el motor neuronal relacional.");
  invariant(Array.isArray(records) && records.length > 0 && records.length <= 100_000,
    "Se requiere un conjunto gold no vacío y acotado.");
  const trainedArtifact = engine.exportArtifact();
  const trainedLabels = trainedArtifact.heads;
  const ids = new Set<string>();
  const documentIdentities = new Map<string, string>();
  const reviewerPairs = new Map<string, string>();
  const agreementByTask = new Map<NarrativeNeuralRelationTask, IndependentHumanRelationGoldRecord[]>();
  const agreementByLocale = new Map<string, IndependentHumanRelationGoldRecord[]>();
  const accepted: NarrativeNeuralRelationPairInput[] = [];
  let unresolvedDisagreements = 0;
  let adjudicatedDisagreements = 0;

  for (const record of records) {
    invariant(record && canonical(record.documentId) && record.pair &&
      record.pair.provenance?.purpose === "evaluation" &&
      record.pair.provenance.split === "test",
      "Cada relación gold debe pertenecer a una obra de test/evaluation.");
    const pair = record.pair;
    const provenance = pair.provenance;
    invariant(provenance.origin === "project-original" && provenance.rightsVerified === true &&
      provenance.licenseId === "project-created-internal" &&
      canonical(provenance.sourceId) && canonical(provenance.workId) &&
      canonical(provenance.release) && canonical(provenance.licenseId),
      "El gold relacional debe proceder de originales del proyecto con licencia interna project-created-internal y derechos verificados.");
    invariant(canonical(pair.language) && canonical(pair.variant) &&
      TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[pair.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE]
        ?.includes(pair.variant),
      "El gold debe usar una pareja exacta idioma/variante del catálogo.");
    invariant(["causal", "temporal", "coherence"].includes(pair.task),
      "Tarea relacional no admitida.");
    const identity = JSON.stringify([pair.language, pair.variant, provenance.sourceId, provenance.workId, provenance.release]);
    const established = documentIdentities.get(record.documentId);
    invariant(established === undefined || established === identity,
      "Un documentId no puede combinar obras, fuentes, releases ni variantes.");
    documentIdentities.set(record.documentId, identity);
    invariant(!ids.has(pair.id), "Identificador de relación gold duplicado.");
    ids.add(pair.id);

    invariant(Array.isArray(record.annotations) && record.annotations.length === 2,
      "Cada relación requiere exactamente dos anotaciones humanas independientes.");
    const [left, right] = record.annotations;
    invariant(left && right && canonical(left.annotatorId) && canonical(right.annotatorId) &&
      left.annotatorId !== right.annotatorId && left.annotatorType === "human" &&
      right.annotatorType === "human" && left.independent === true && right.independent === true &&
      canonical(left.label) && canonical(right.label),
      "Las anotaciones deben proceder de dos personas distintas y declararse independientes.");
    const labelSet = trainedLabels[pair.task]?.labels ?? [];
    invariant(labelSet.includes(left.label) && labelSet.includes(right.label),
      "El gold contiene una clase ausente de la cabeza entrenada.");
    const localeLabels = trainedArtifact.taskLocaleLabels[pair.task]?.[
      pair.language + "/" + pair.variant
    ] ?? [];
    invariant(localeLabels.includes(left.label) && localeLabels.includes(right.label),
      "El gold contiene una clase ausente de la cabeza entrenada para la variante exacta.");
    const reviewerPair = [left.annotatorId, right.annotatorId].sort().join("\u0000");
    const localeKey = pair.task + "/" + pair.language + "/" + pair.variant;
    const priorPair = reviewerPairs.get(localeKey);
    invariant(priorPair === undefined || priorPair === reviewerPair,
      "Cada tarea/variante debe mantener el mismo par de revisores para calcular kappa.");
    reviewerPairs.set(localeKey, reviewerPair);
    const taskRows = agreementByTask.get(pair.task) ?? [];
    taskRows.push(record);
    agreementByTask.set(pair.task, taskRows);
    const localeRows = agreementByLocale.get(localeKey) ?? [];
    localeRows.push(record);
    agreementByLocale.set(localeKey, localeRows);

    if (left.label === right.label) {
      accepted.push(Object.freeze({ ...pair, relationLabel: left.label }));
      continue;
    }
    if (!record.adjudication) {
      unresolvedDisagreements += 1;
      continue;
    }
    const decision = record.adjudication;
    invariant(canonical(decision.adjudicatorId) && decision.adjudicatorType === "human" &&
      decision.adjudicatorId !== left.annotatorId && decision.adjudicatorId !== right.annotatorId &&
      canonical(decision.decision) && canonical(decision.rationale) &&
      localeLabels.includes(decision.decision),
      "La adjudicación requiere una tercera persona y una clase admitida para la variante exacta.");
    // A genuine adjudicator may select a third, independently justified class;
    // constraining the decision to the two disputed labels biases the gold set.
    accepted.push(Object.freeze({ ...pair, relationLabel: decision.decision }));
    adjudicatedDisagreements += 1;
  }
  invariant(accepted.length > 0, "No hay relaciones gold aceptadas; adjudique los desacuerdos antes de evaluar.");
  const noRelationLabel = NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL;
  const acceptedByLocale = new Map<string, NarrativeNeuralRelationPairInput[]>();
  for (const pair of accepted) {
    const key = pair.task + "/" + pair.language + "/" + pair.variant;
    const rows = acceptedByLocale.get(key) ?? [];
    rows.push(pair);
    acceptedByLocale.set(key, rows);
  }
  const noRelationSupportByTaskLanguageVariant: Record<string, number> = {};
  for (const [key, rows] of acceptedByLocale) {
    const task = rows[0]!.task;
    const labels = trainedLabels[task]?.labels ?? [];
    invariant(labels.includes(noRelationLabel),
      "Cada cabeza evaluada debe incluir la clase no-relation para medir falsos positivos.");
    const negativeRows = rows.filter(pair => pair.relationLabel === noRelationLabel);
    const positiveRows = rows.filter(pair => pair.relationLabel !== noRelationLabel);
    const negativeSupport = negativeRows.length;
    const positiveSupport = positiveRows.length;
    invariant(negativeSupport > 0 && positiveSupport > 0,
      "Cada tarea/idioma/variante gold requiere pares positivos y no-relation.");
    const negativeWorks = new Set(negativeRows.map(pair => pair.provenance.workId));
    const positiveWorks = new Set(positiveRows.map(pair => pair.provenance.workId));
    invariant(negativeWorks.size >= 2 && positiveWorks.size >= 2,
      "Cada clase gold requiere soporte de al menos dos obras independientes por tarea/idioma/variante.");
    noRelationSupportByTaskLanguageVariant[key] = negativeSupport;
  }
  const metrics = engine.evaluate(accepted, "evaluation");
  return Object.freeze({
    goldEvaluation: true as const,
    productionEligible: false as const,
    submittedRecords: records.length,
    acceptedRecords: accepted.length,
    unresolvedDisagreements,
    adjudicatedDisagreements,
    excludedRecords: unresolvedDisagreements,
    agreementByTask: Object.freeze(Object.fromEntries([...agreementByTask].map(([task, rows]) =>
      [task, hasSingleReviewerPair(rows) ? agreement(rows) : agreementAcrossReviewerPairs(rows)]))),
    agreementByTaskLanguageVariant: Object.freeze(Object.fromEntries([...agreementByLocale].map(([key, rows]) =>
      [key, agreement(rows)]))),
    engineMetrics: metrics,
    noRelationSupportByTaskLanguageVariant: Object.freeze(noRelationSupportByTaskLanguageVariant),
    limitations: Object.freeze([
      "El evaluador no autentica identidades ni demuestra independencia efectiva de los anotadores.",
      "Solo consenso o adjudicación humana independiente se convierte en etiqueta gold aceptada.",
      "Cada tarea/idioma/variante evaluado incluye pares positivos y no-relation para medir falsos positivos.",
      "La evaluación no acredita cobertura fuera de las tareas, obras e idiomas/variantes representados.",
      "La elegibilidad de producción permanece desactivada."
    ])
  });
}
