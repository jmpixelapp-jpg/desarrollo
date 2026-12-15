import { createHash } from "node:crypto";
import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_GOLD_REVIEW_QUEUE_SCHEMA_VERSION = "1.0.0" as const;
export const NARRATIVE_NEURAL_GOLD_REVIEW_LABELS = Object.freeze([
  "signal-present", "signal-absent"
] as const);
export type NarrativeNeuralGoldReviewLabel = typeof NARRATIVE_NEURAL_GOLD_REVIEW_LABELS[number];
export type NarrativeNeuralGoldReviewSplit = "train" | "calibration" | "test";
export type NarrativeNeuralGoldReviewUsage =
  | "training-gold-candidate"
  | "calibration-gold-only"
  | "independent-evaluation-only";

export interface NarrativeNeuralGoldReviewDecision {
  readonly reviewerId: string;
  readonly label: NarrativeNeuralGoldReviewLabel;
  readonly evidenceStartCodePoint: number;
  readonly evidenceEndCodePoint: number;
  readonly reviewedAt: string;
}

export interface NarrativeNeuralGoldReviewQueueItem {
  readonly queueItemId: string;
  readonly exampleId: string;
  readonly task: NarrativeNeuralTask;
  readonly language: string;
  readonly variant: string;
  readonly split: NarrativeNeuralGoldReviewSplit;
  readonly usage: NarrativeNeuralGoldReviewUsage;
  readonly sourceId: string;
  readonly workId: string;
  readonly release: string;
  readonly licenseId: string;
  readonly sourceTextHash: string;
  readonly sourceTextCodePointLength: number;
  readonly continuityId?: string;
  readonly sequenceIndex?: number;
  readonly weakLabel: NarrativeNeuralGoldReviewLabel;
  readonly weakLabelRule: string | null;
  readonly priority: number;
  readonly reviewStatus: "pending" | "complete";
  readonly reviewerDecisions: readonly NarrativeNeuralGoldReviewDecision[];
  readonly adjudicator: NarrativeNeuralGoldReviewDecision | null;
  readonly adjudicatedLabel: NarrativeNeuralGoldReviewLabel | null;
  readonly trainingEligibleAfterAdjudication: boolean;
  readonly calibrationEligibleAfterAdjudication: boolean;
  readonly independentEvaluationEligible: boolean;
}

export interface NarrativeNeuralGoldReviewQueue {
  readonly schemaVersion: typeof NARRATIVE_NEURAL_GOLD_REVIEW_QUEUE_SCHEMA_VERSION;
  readonly datasetId: "DATA-77";
  readonly labelQuality: "human-gold-pending-review";
  readonly rawTextIncluded: false;
  readonly testSplitTrainingAllowed: false;
  readonly items: readonly NarrativeNeuralGoldReviewQueueItem[];
  readonly summary: Readonly<Record<string, {
    readonly items: number;
    readonly weakPositive: number;
    readonly weakNegative: number;
  }>>;
}

export interface NarrativeNeuralGoldReviewQueueConfig {
  readonly perLabelPerTaskVariantSplit?: number;
  readonly seed?: number;
}

type ExampleWithWeakRule = NarrativeNeuralExample & {
  readonly annotation?: { readonly ruleId?: string };
};

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function expectedPurpose(split: NarrativeNeuralGoldReviewSplit): "training" | "calibration" | "evaluation" {
  return split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
}

function usageForSplit(split: NarrativeNeuralGoldReviewSplit): NarrativeNeuralGoldReviewUsage {
  return split === "train" ? "training-gold-candidate"
    : split === "calibration" ? "calibration-gold-only" : "independent-evaluation-only";
}

function isGoldLabel(value: unknown): value is NarrativeNeuralGoldReviewLabel {
  return value === "signal-present" || value === "signal-absent";
}

function validateDecision(decision: NarrativeNeuralGoldReviewDecision, textLength: number): void {
  invariant(decision && typeof decision === "object" &&
    typeof decision.reviewerId === "string" && decision.reviewerId.trim().length > 0 &&
    isGoldLabel(decision.label) &&
    Number.isSafeInteger(decision.evidenceStartCodePoint) && decision.evidenceStartCodePoint >= 0 &&
    Number.isSafeInteger(decision.evidenceEndCodePoint) && decision.evidenceEndCodePoint > decision.evidenceStartCodePoint &&
    decision.evidenceEndCodePoint <= textLength &&
    typeof decision.reviewedAt === "string" && Number.isFinite(Date.parse(decision.reviewedAt)),
    "Decisión gold inválida: requiere revisor, etiqueta, evidencia y fecha verificable.");
}

export function buildNarrativeNeuralGoldReviewQueue(
  examples: readonly NarrativeNeuralExample[],
  config: NarrativeNeuralGoldReviewQueueConfig = {}
): NarrativeNeuralGoldReviewQueue {
  invariant(Array.isArray(examples) && examples.length > 0, "No hay ejemplos originales para crear la cola gold.");
  const perLabel = config.perLabelPerTaskVariantSplit ?? 1;
  const seed = config.seed ?? 301215;
  invariant(Number.isSafeInteger(perLabel) && perLabel >= 1 && perLabel <= 25 &&
    Number.isSafeInteger(seed), "Configuración de muestreo de cola gold inválida.");

  const ids = new Set<string>();
  const groups = new Map<string, ExampleWithWeakRule[]>();
  const positiveSupport = new Map<string, number>();
  for (const raw of examples) {
    const example = raw as ExampleWithWeakRule;
    invariant(example && typeof example === "object" && typeof example.id === "string" &&
      example.id.trim().length > 0 && !ids.has(example.id),
      "ID de ejemplo ausente o duplicado en la cola gold.");
    ids.add(example.id);
    invariant(example.provenance?.origin === "project-original" &&
      example.provenance.rightsVerified === true &&
      typeof example.provenance.sourceId === "string" && example.provenance.sourceId.trim().length > 0 &&
      typeof example.provenance.workId === "string" && example.provenance.workId.trim().length > 0 &&
      typeof example.provenance.release === "string" && example.provenance.release.trim().length > 0 &&
      typeof example.provenance.licenseId === "string" && example.provenance.licenseId.trim().length > 0,
      "La cola gold solo admite DATA-77 original con procedencia y derechos verificados.");
    invariant(example.provenance.split === "train" || example.provenance.split === "calibration" ||
      example.provenance.split === "test", "Partición inválida para revisión gold.");
    invariant(example.provenance.purpose === expectedPurpose(example.provenance.split),
      "La finalidad no coincide con la partición del ejemplo.");
    invariant(typeof example.text === "string" && example.text.trim().length > 0 &&
      typeof example.language === "string" && example.language.trim().length > 0 &&
      typeof example.variant === "string" && example.variant.trim().length > 0 &&
      isGoldLabel(example.label), "Ejemplo incompleto para revisión gold.");

    const split = example.provenance.split;
    const key = JSON.stringify([split, example.task, example.language, example.variant, example.label]);
    const group = groups.get(key) ?? [];
    group.push(example);
    groups.set(key, group);
    if (example.label === "signal-present") {
      const supportKey = JSON.stringify([split, example.task]);
      positiveSupport.set(supportKey, (positiveSupport.get(supportKey) ?? 0) + 1);
    }
  }

  const items: NarrativeNeuralGoldReviewQueueItem[] = [];
  for (const [key, group] of groups) {
    const [split, task, language, variant, label] = JSON.parse(key) as [
      NarrativeNeuralGoldReviewSplit, NarrativeNeuralTask, string, string, NarrativeNeuralGoldReviewLabel
    ];
    const supportKey = JSON.stringify([split, task]);
    const support = positiveSupport.get(supportKey) ?? 0;
    const priority = Number((1 + 10 / Math.sqrt(support + 1)).toFixed(6));
    const selected = [...group].sort((left, right) => {
      const a = sha256(seed + "|" + left.id), b = sha256(seed + "|" + right.id);
      return a.localeCompare(b) || left.id.localeCompare(right.id);
    }).slice(0, perLabel);
    for (const example of selected) {
      const usage = usageForSplit(split);
      const normalizedText = example.text.normalize("NFC");
      const sourceTextHash = sha256(normalizedText);
      const sourceTextCodePointLength = Array.from(normalizedText).length;
      const queueItemId = "c30-gold-" + sha256(seed + "|" + example.id + "|" + split).slice(0, 24);
      items.push(Object.freeze({
        queueItemId, exampleId:example.id, task, language, variant, split, usage,
        sourceId:example.provenance.sourceId, workId:example.provenance.workId,
        release:example.provenance.release, licenseId:example.provenance.licenseId,
        sourceTextHash, sourceTextCodePointLength,
        ...(example.continuity ? {continuityId:example.continuity.continuityId,
          sequenceIndex:example.continuity.sequenceIndex} : {}),
        weakLabel:label, weakLabelRule:example.annotation?.ruleId ?? null, priority,
        reviewStatus:"pending" as const, reviewerDecisions:Object.freeze([]),
        adjudicator:null, adjudicatedLabel:null,
        trainingEligibleAfterAdjudication:false, calibrationEligibleAfterAdjudication:false,
        independentEvaluationEligible:false
      }));
    }
  }
  items.sort((a,b)=>b.priority-a.priority||a.task.localeCompare(b.task)||
    a.language.localeCompare(b.language)||a.variant.localeCompare(b.variant)||
    a.split.localeCompare(b.split)||a.exampleId.localeCompare(b.exampleId));

  const summary:Record<string,{items:number;weakPositive:number;weakNegative:number}>={};
  for(const item of items){
    const key=JSON.stringify([item.split,item.task]);
    const current=summary[key]??{items:0,weakPositive:0,weakNegative:0};
    current.items+=1;
    if(item.weakLabel==="signal-present")current.weakPositive+=1;else current.weakNegative+=1;
    summary[key]=current;
  }
  return Object.freeze({
    schemaVersion:NARRATIVE_NEURAL_GOLD_REVIEW_QUEUE_SCHEMA_VERSION,datasetId:"DATA-77",
    labelQuality:"human-gold-pending-review",rawTextIncluded:false,testSplitTrainingAllowed:false,
    items:Object.freeze(items),summary:Object.freeze(summary)
  });
}

export function adjudicateNarrativeNeuralGoldReviewItem(
  item: NarrativeNeuralGoldReviewQueueItem,
  reviewerA: NarrativeNeuralGoldReviewDecision,
  reviewerB: NarrativeNeuralGoldReviewDecision,
  adjudicator?: NarrativeNeuralGoldReviewDecision
): NarrativeNeuralGoldReviewQueueItem {
  invariant(item && item.reviewStatus==="pending" && item.adjudicatedLabel===null,
    "Solo se pueden adjudicar elementos pendientes.");
  validateDecision(reviewerA,item.sourceTextCodePointLength);validateDecision(reviewerB,item.sourceTextCodePointLength);
  invariant(reviewerA.reviewerId!==reviewerB.reviewerId,
    "La revisión requiere dos personas independientes.");
  let adjudicatedLabel:NarrativeNeuralGoldReviewLabel;
  if(reviewerA.label===reviewerB.label){
    invariant(adjudicator===undefined,"No se requiere adjudicador cuando ambas revisiones coinciden.");
    adjudicatedLabel=reviewerA.label;
  }else{
    invariant(adjudicator!==undefined,"Las discrepancias requieren adjudicación independiente.");
    validateDecision(adjudicator,item.sourceTextCodePointLength);
    invariant(adjudicator.reviewerId!==reviewerA.reviewerId&&adjudicator.reviewerId!==reviewerB.reviewerId,
      "El adjudicador debe ser independiente de los dos revisores.");
    adjudicatedLabel=adjudicator.label;
  }
  const trainingEligible=item.split==="train";
  const calibrationEligible=item.split==="calibration";
  const evaluationEligible=item.split==="test";
  return Object.freeze({...item,reviewStatus:"complete" as const,
    reviewerDecisions:Object.freeze([reviewerA,reviewerB]),adjudicator:adjudicator??null,
    adjudicatedLabel,trainingEligibleAfterAdjudication:trainingEligible,
    calibrationEligibleAfterAdjudication:calibrationEligible,
    independentEvaluationEligible:evaluationEligible});
}

export interface NarrativeNeuralGoldLabeledExample extends NarrativeNeuralExample {
  readonly goldReview: {
    readonly label: NarrativeNeuralGoldReviewLabel;
    readonly weakLabel: NarrativeNeuralGoldReviewLabel;
    readonly reviewerIds: readonly string[];
    readonly adjudicatorId: string | null;
    readonly sourceTextHash: string;
  };
}

export interface NarrativeNeuralGoldReviewApplication {
  readonly training: readonly NarrativeNeuralGoldLabeledExample[];
  readonly calibration: readonly NarrativeNeuralGoldLabeledExample[];
  readonly evaluation: readonly NarrativeNeuralGoldLabeledExample[];
  readonly appliedItems: number;
  readonly pendingReviewItems: number;
}

export function applyNarrativeNeuralGoldReviewsToExamples(
  examples: readonly NarrativeNeuralExample[],
  queue: NarrativeNeuralGoldReviewQueue
): NarrativeNeuralGoldReviewApplication {
  invariant(Array.isArray(examples)&&queue?.schemaVersion===NARRATIVE_NEURAL_GOLD_REVIEW_QUEUE_SCHEMA_VERSION&&
    queue.datasetId==="DATA-77"&&queue.rawTextIncluded===false&&queue.testSplitTrainingAllowed===false&&
    Array.isArray(queue.items),"Cola gold DATA-77 inválida.");
  const byId=new Map<string,NarrativeNeuralExample>();
  for(const example of examples){
    invariant(example.provenance?.origin==="project-original"&&typeof example.id==="string"&&
      !byId.has(example.id),"Los originales DATA-77 deben tener IDs únicos y procedencia de proyecto.");
    byId.set(example.id,example);
  }
  const seen=new Set<string>();
  const training:NarrativeNeuralGoldLabeledExample[]=[];
  const calibration:NarrativeNeuralGoldLabeledExample[]=[];
  const evaluation:NarrativeNeuralGoldLabeledExample[]=[];
  let appliedItems=0,pendingReviewItems=0;
  for(const item of queue.items){
    invariant(!seen.has(item.exampleId),"La cola gold contiene el mismo ejemplo más de una vez.");
    seen.add(item.exampleId);
    if(item.reviewStatus==="pending"){pendingReviewItems+=1;continue;}
    invariant(item.reviewStatus==="complete"&&item.adjudicatedLabel!==null,
      "Estado de revisión gold desconocido.");
    const source=byId.get(item.exampleId);
    invariant(source!==undefined,"El ejemplo original de la cola gold no existe en DATA-77.");
    invariant(source.provenance.origin==="project-original"&&source.provenance.rightsVerified===true&&
      source.provenance.split===item.split&&source.provenance.workId===item.workId&&
      source.provenance.sourceId===item.sourceId&&source.provenance.release===item.release&&
      source.provenance.licenseId===item.licenseId&&source.language===item.language&&
      source.variant===item.variant&&source.task===item.task&&source.label===item.weakLabel&&
      (item.continuityId===undefined||source.continuity?.continuityId===item.continuityId)&&
      (item.sequenceIndex===undefined||source.continuity?.sequenceIndex===item.sequenceIndex),
      "La procedencia, partición, secuencia o etiqueta débil no coincide con el original.");
    const normalizedText=source.text.normalize("NFC");
    invariant(sha256(normalizedText)===item.sourceTextHash&&
      Array.from(normalizedText).length===item.sourceTextCodePointLength,
      "El texto original cambió desde la revisión gold.");
    assertNarrativeNeuralGoldReviewUsage(item,
      item.split==="train"?"training":item.split==="calibration"?"calibration":"evaluation");
    const gold=Object.freeze({...source,label:item.adjudicatedLabel,
      goldReview:Object.freeze({label:item.adjudicatedLabel,weakLabel:item.weakLabel,
        reviewerIds:Object.freeze(item.reviewerDecisions.map((decision:NarrativeNeuralGoldReviewDecision)=>decision.reviewerId)),
        adjudicatorId:item.adjudicator?.reviewerId??null,sourceTextHash:item.sourceTextHash})});
    if(item.split==="train")training.push(gold);
    else if(item.split==="calibration")calibration.push(gold);
    else evaluation.push(gold);
    appliedItems+=1;
  }
  return Object.freeze({training:Object.freeze(training),calibration:Object.freeze(calibration),
    evaluation:Object.freeze(evaluation),appliedItems,pendingReviewItems});
}

export function assertNarrativeNeuralGoldReviewUsage(
  item: NarrativeNeuralGoldReviewQueueItem,
  target: "training" | "calibration" | "evaluation"
): void {
  invariant(item.reviewStatus==="complete"&&item.adjudicatedLabel!==null&&
    item.usage===usageForSplit(item.split)&&item.reviewerDecisions.length===2,
    "Las etiquetas weak-label pendientes o alteradas no son gold utilizable.");
  const [reviewerA,reviewerB]=item.reviewerDecisions;
  invariant(reviewerA!==undefined&&reviewerB!==undefined,"Faltan las dos revisiones independientes.");
  validateDecision(reviewerA,item.sourceTextCodePointLength);validateDecision(reviewerB,item.sourceTextCodePointLength);
  invariant(reviewerA.reviewerId!==reviewerB.reviewerId,
    "La revisión gold debe conservar dos revisores independientes.");
  if(reviewerA.label===reviewerB.label){
    invariant(item.adjudicator===null&&item.adjudicatedLabel===reviewerA.label,
      "La etiqueta adjudicada no coincide con el acuerdo de revisores.");
  }else{
    invariant(item.adjudicator!==null,"Falta adjudicación para el desacuerdo.");
    validateDecision(item.adjudicator,item.sourceTextCodePointLength);
    invariant(item.adjudicator.reviewerId!==reviewerA.reviewerId&&
      item.adjudicator.reviewerId!==reviewerB.reviewerId&&
      item.adjudicatedLabel===item.adjudicator.label,
      "La adjudicación debe proceder de una tercera persona independiente.");
  }
  invariant(item.trainingEligibleAfterAdjudication===(item.split==="train")&&
    item.calibrationEligibleAfterAdjudication===(item.split==="calibration")&&
    item.independentEvaluationEligible===(item.split==="test"),
    "Las capacidades de uso gold no coinciden con la partición original.");
  if(target==="training")invariant(item.split==="train"&&item.trainingEligibleAfterAdjudication,
    "El split calibration/test no puede entrar al entrenamiento.");
  if(target==="calibration")invariant(item.split==="calibration"&&item.calibrationEligibleAfterAdjudication,
    "Solo gold de calibration puede calibrar umbrales.");
  if(target==="evaluation")invariant(item.split==="test"&&item.independentEvaluationEligible,
    "Solo gold del split test puede medir evaluación independiente.");
}
