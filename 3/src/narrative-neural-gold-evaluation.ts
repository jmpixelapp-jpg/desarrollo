import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";

export interface NarrativeHumanGoldAnnotation {
  readonly annotatorId: string;
  readonly method: "independent-human";
  readonly independent: true;
  readonly label: string;
}

export interface NarrativeHumanGoldAdjudication {
  readonly adjudicatorId: string;
  readonly method: "human-adjudication";
  readonly label: string;
}

export interface NarrativeHumanGoldRow {
  readonly example: NarrativeNeuralExample;
  readonly annotations: readonly NarrativeHumanGoldAnnotation[];
  readonly adjudication?: NarrativeHumanGoldAdjudication;
}

export interface NarrativeHumanGoldAgreement {
  readonly task: NarrativeNeuralTask;
  readonly examples: number;
  readonly observedAgreement: number;
  readonly cohenKappa: number;
  readonly annotatorPair: readonly [string, string];
}

export interface NarrativeHumanGoldPreparation {
  readonly examples: readonly NarrativeNeuralExample[];
  readonly consensusExamples: number;
  readonly adjudicatedExamples: number;
  readonly excludedDisagreements: number;
  readonly agreementByTask: Readonly<Record<string, NarrativeHumanGoldAgreement>>;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

function agreement(task: NarrativeNeuralTask, rows: readonly NarrativeHumanGoldRow[]): NarrativeHumanGoldAgreement | undefined {
  const usable = rows.filter(row => row.annotations.length >= 2);
  if (!usable.length) return undefined;
  const pairCounts = new Map<string, { ids: [string, string]; rows: NarrativeHumanGoldRow[] }>();
  for (const row of usable) {
    const ids = row.annotations.map(item => item.annotatorId).sort().slice(0, 2) as [string, string];
    const key = ids.join("|");
    const group = pairCounts.get(key) ?? { ids, rows: [] };
    group.rows.push(row);
    pairCounts.set(key, group);
  }
  const selected = [...pairCounts.values()].sort((a, b) => b.rows.length - a.rows.length || a.ids.join("|").localeCompare(b.ids.join("|")))[0]!;
  const categories = new Set<string>();
  let observed = 0;
  const leftCounts = new Map<string, number>(), rightCounts = new Map<string, number>();
  for (const row of selected.rows) {
    const left = row.annotations.find(item => item.annotatorId === selected.ids[0])!.label;
    const right = row.annotations.find(item => item.annotatorId === selected.ids[1])!.label;
    categories.add(left); categories.add(right);
    leftCounts.set(left, (leftCounts.get(left) ?? 0) + 1);
    rightCounts.set(right, (rightCounts.get(right) ?? 0) + 1);
    if (left === right) observed += 1;
  }
  const n = selected.rows.length;
  const observedAgreement = observed / n;
  let expectedAgreement = 0;
  for (const label of categories) expectedAgreement += ((leftCounts.get(label) ?? 0) / n) * ((rightCounts.get(label) ?? 0) / n);
  const denominator = 1 - expectedAgreement;
  const cohenKappa = Math.abs(denominator) < 1e-12
    ? (observedAgreement === 1 ? 1 : 0)
    : (observedAgreement - expectedAgreement) / denominator;
  return Object.freeze({ task, examples: n, observedAgreement, cohenKappa, annotatorPair: Object.freeze(selected.ids) as readonly [string, string] });
}

export function prepareNarrativeHumanGoldExamples(rows: readonly NarrativeHumanGoldRow[]): NarrativeHumanGoldPreparation {
  invariant(Array.isArray(rows) && rows.length > 0, "El conjunto gold humano está vacío.");
  const ids = new Set<string>();
  const accepted: NarrativeNeuralExample[] = [];
  const adjudicated = new Set<string>();
  let excludedDisagreements = 0;
  for (const row of rows) {
    const example = row.example;
    invariant(example && typeof example.id === "string" && example.id.length > 0 && !ids.has(example.id),
      "Identificador de ejemplo gold vacío o duplicado.");
    ids.add(example.id);
    invariant(example.provenance?.purpose === "evaluation" && example.provenance?.split === "test",
      "El gold humano debe pertenecer exclusivamente al split de evaluación.");
    invariant(Array.isArray(row.annotations) && row.annotations.length >= 2,
      "Cada ejemplo gold requiere al menos dos anotaciones humanas independientes.");
    const annotators = new Set<string>();
    for (const item of row.annotations) {
      invariant(item.method === "independent-human" && item.independent === true &&
        typeof item.annotatorId === "string" && /^[A-Za-z0-9._-]{1,64}$/u.test(item.annotatorId) &&
        typeof item.label === "string" && item.label.trim() === item.label && item.label.length > 0 &&
        !annotators.has(item.annotatorId),
        "Anotación humana inválida, no independiente o con identificador duplicado.");
      annotators.add(item.annotatorId);
    }
    const labels = new Set(row.annotations.map(item => item.label));
    let finalLabel: string | undefined;
    if (labels.size === 1) finalLabel = row.annotations[0]!.label;
    else if (row.adjudication) {
      invariant(row.adjudication.method === "human-adjudication" &&
        typeof row.adjudication.adjudicatorId === "string" &&
        /^[A-Za-z0-9._-]{1,64}$/u.test(row.adjudication.adjudicatorId) &&
        !annotators.has(row.adjudication.adjudicatorId) &&
        typeof row.adjudication.label === "string" &&
        row.adjudication.label.trim() === row.adjudication.label && row.adjudication.label.length > 0,
        "Adjudicación humana inválida o no independiente.");
      finalLabel = row.adjudication.label;
      adjudicated.add(example.id);
    } else excludedDisagreements += 1;
    if (finalLabel) accepted.push(Object.freeze({ ...example, label: finalLabel }));
  }
  invariant(accepted.length > 0, "No quedan ejemplos gold con consenso o adjudicación humana.");
  const agreementByTask: Record<string, NarrativeHumanGoldAgreement> = {};
  for (const task of [...new Set(rows.map(row => row.example.task))]) {
    const metric = agreement(task, rows.filter(row => row.example.task === task));
    if (metric) agreementByTask[task] = metric;
  }
  return Object.freeze({
    examples: Object.freeze(accepted),
    consensusExamples: accepted.length - adjudicated.size,
    adjudicatedExamples: adjudicated.size,
    excludedDisagreements,
    agreementByTask: Object.freeze(agreementByTask)
  });
}

export function evaluateNarrativeNeuralHumanGold(
  engine: NarrativeNeuralSequenceEngine,
  rows: readonly NarrativeHumanGoldRow[]
): Readonly<{
  goldEvaluation: true;
  productionEligible: false;
  preparation: NarrativeHumanGoldPreparation;
  metrics: ReturnType<NarrativeNeuralSequenceEngine["evaluate"]>;
}> {
  invariant(engine instanceof NarrativeNeuralSequenceEngine, "Se requiere el motor neuronal secuencial COMPRENSIÓN-30.");
  const preparation = prepareNarrativeHumanGoldExamples(rows);
  const metrics = engine.evaluate(preparation.examples, "test");
  return Object.freeze({ goldEvaluation: true, productionEligible: false, preparation, metrics });
}
