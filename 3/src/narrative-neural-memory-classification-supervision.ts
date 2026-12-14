import type { NarrativeNeuralExample } from "./narrative-neural-engine.js";
import {
  tokenizeNarrativeWeakMemoryAnchorTokens,
  type NarrativeNeuralWeakMemoryFragment,
  type NarrativeNeuralWeakMemoryRecord,
  type NarrativeNeuralWeakMemoryRetrievalReport
} from "./narrative-neural-weak-memory-retrieval.js";
import { sampleNarrativeContextParts, type NarrativeNeuralPriorContextSamplingStrategy } from "./narrative-neural-sequence-engine.js";

/**
 * This is deliberately weak supervision: an explicit memory cue OR one
 * uniquely matched lexical anchor in an earlier ordered span. It is not
 * semantic entity resolution, coreference adjudication, or human gold.
 */
export const NARRATIVE_NEURAL_MEMORY_CLASSIFICATION_RULE_ID =
  "explicit-memory-cue-or-context-visible-ordered-paragraph-idf-anchor-v2" as const;
export const NARRATIVE_NEURAL_MEMORY_ANCHOR_RULE_ID =
  "ordered-paragraph-idf-anchor-with-split-matched-distractor-v6" as const;
export const NARRATIVE_NEURAL_MEMORY_VISIBLE_ANCHOR_RULE_ID =
  "ordered-paragraph-idf-anchor-visible-in-exact-sampled-context-v7" as const;

type Split = "train" | "calibration" | "test";
type SplitCounts = Readonly<Record<Split, number>>;

export interface NarrativeNeuralMemoryClassificationSupervisionReport {
  readonly status: "project-original-memory-weak-supervision-applied";
  readonly labelQuality: "weak-label";
  readonly ruleId: typeof NARRATIVE_NEURAL_MEMORY_CLASSIFICATION_RULE_ID;
  readonly anchorRuleId: typeof NARRATIVE_NEURAL_MEMORY_ANCHOR_RULE_ID |
    typeof NARRATIVE_NEURAL_MEMORY_VISIBLE_ANCHOR_RULE_ID;
  readonly labelCombination: "explicit-cue-or-context-visible-unique-prior-context-anchor";
  readonly contextWindow: Readonly<{maxTokens:number;strategies:readonly NarrativeNeuralPriorContextSamplingStrategy[]}>;
  readonly generatedBySplit: SplitCounts;
  readonly answerableAnchorsBySplit: SplitCounts;
  readonly visibleAnswerableAnchorsBySplit: SplitCounts;
  readonly unobservableAnswerableAnchorsBySplit: SplitCounts;
  readonly visibleAnswerableAnchorsByStrategyAndSplit: Readonly<Record<string,SplitCounts>>;
  readonly unanswerableQueriesBySplit: SplitCounts;
  readonly appliedBySplit: SplitCounts;
  readonly explicitCuePositiveBySplit: SplitCounts;
  readonly combinedPositiveBySplit: SplitCounts;
  readonly combinedNegativeBySplit: SplitCounts;
  readonly addedPositiveBySplit: SplitCounts;
  readonly ambiguousQueries: number;
  readonly goldEvaluation: false;
  readonly productionEligible: false;
  readonly rawTextPublished: false;
  readonly testUsedForGradientUpdates: false;
  readonly splitIsolation: "source-work-and-split-preserved";
  readonly limitations: readonly string[];
}

export interface NarrativeNeuralMemoryClassificationSupervisionResult {
  readonly examples: readonly NarrativeNeuralExample[];
  readonly report: NarrativeNeuralMemoryClassificationSupervisionReport;
}
export interface NarrativeNeuralMemoryContextWindow {
  /** Includes the two language/variant prefix tokens used by the RNN. */
  readonly maxTokens:number;
  /** All context-sampling strategies compared by calibration must be covered. */
  readonly strategies:readonly NarrativeNeuralPriorContextSamplingStrategy[];
}

function key(
  sourceId: string,
  workId: string,
  split: Split,
  language: string,
  variant: string,
  sequenceIndex: number
): string {
  return [sourceId, workId, split, language, variant, sequenceIndex].join("\u0000");
}
function counts(): Record<Split, number> {
  return { train: 0, calibration: 0, test: 0 };
}
function invariant(ok: unknown, message: string): asserts ok {
  if (!ok) throw new TypeError(message);
}

/**
 * Reuses the already generated, work-isolated retrieval queries to strengthen
 * only the existing "memory" classification examples. A retrieved positive
 * is merged with (not substituted for) the explicit lexical memory cue.
 *
 * query.sequenceIndex is the position immediately after the query span in
 * the retrieval contract, so the source span index is query.sequenceIndex - 1.
 */
export function applyNarrativeNeuralMemoryClassificationWeakLabels(
  examples: readonly NarrativeNeuralExample[],
  records: readonly NarrativeNeuralWeakMemoryRecord[],
  retrievalReport: NarrativeNeuralWeakMemoryRetrievalReport,
  contextWindow?:NarrativeNeuralMemoryContextWindow
): NarrativeNeuralMemoryClassificationSupervisionResult {
  invariant(Array.isArray(examples) && Array.isArray(records),
    "Los ejemplos y registros de supervisión de memoria deben ser listas.");
  invariant(retrievalReport && retrievalReport.goldEvaluation === false &&
    retrievalReport.productionEligible === false && retrievalReport.rawTextPublished === false,
    "La supervisión de memoria debe conservar su estado weak-label y no publicable.");

  if(contextWindow){
    invariant(Number.isSafeInteger(contextWindow.maxTokens)&&contextWindow.maxTokens>=8&&contextWindow.maxTokens<=256&&
      Array.isArray(contextWindow.strategies)&&contextWindow.strategies.length>0&&
      contextWindow.strategies.every(strategy=>strategy==="recent-tail-v1"||strategy==="global-plus-recent-v2"),
      "Ventana de visibilidad weak-label inválida.");
    invariant(new Set(contextWindow.strategies).size===contextWindow.strategies.length,
      "La lista de estrategias de contexto contiene duplicados.");
  }
  const memoryBySpan = new Map<string, NarrativeNeuralExample>();
  for (const example of examples) {
    if (example.task !== "memory") continue;
    invariant(example.continuity &&
      example.continuity.continuityId === example.provenance.workId,
      "Cada ejemplo de memoria necesita una continuidad alineada con la identidad de obra.");
    const spanKey = key(example.provenance.sourceId, example.provenance.workId,
      example.provenance.split, example.language, example.variant,
      example.continuity.sequenceIndex);
    invariant(!memoryBySpan.has(spanKey),
      "Hay más de un ejemplo de memoria para el mismo span de origen.");
    memoryBySpan.set(spanKey, example);
  }

  const anchorBySpan = new Map<string, boolean>();
  const visibleAnswerableAnchorsBySplit=counts();
  const unobservableAnswerableAnchorsBySplit=counts();
  const visibleAnswerableAnchorsByStrategyAndSplit:Record<string,Record<Split,number>>={};
  for(const strategy of contextWindow?.strategies??[])visibleAnswerableAnchorsByStrategyAndSplit[strategy]=counts();
  for (const record of records) {
    const recordSplit: Split = record.split as Split;
    invariant(recordSplit === "train" || recordSplit === "calibration" || recordSplit === "test",
      "Partición del registro weak-label no admitida.");
    invariant(record.origin === "project-original" &&
      record.sourceId === "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS" &&
      record.licenseId === "project-created-internal" && record.rightsVerified === true,
      "La cabeza de memoria solo admite supervisión débil original del proyecto.");
    invariant(record.annotation.status === "weak-label" &&
      record.annotation.ruleId === NARRATIVE_NEURAL_MEMORY_ANCHOR_RULE_ID,
      "La regla de anclaje léxico no coincide con la versión admitida.");
    invariant(Number.isSafeInteger(record.query.sequenceIndex) && record.query.sequenceIndex >= 2,
      "La posición de consulta no puede reconciliarse con el span de origen.");
    const sourceSequenceIndex = record.query.sequenceIndex - 1;
    const spanKey = key(record.sourceId, record.workId, recordSplit,
      record.language, record.variant, sourceSequenceIndex);
    const source = memoryBySpan.get(spanKey);
    invariant(source && source.text === record.query.text,
      "La consulta de memoria no coincide con un span de origen del mismo trabajo y partición.");
    invariant(!anchorBySpan.has(spanKey),
      "Hay más de un juicio de anclaje para el mismo span de memoria.");
    let contextVisible=record.answerable;
    if(record.answerable&&contextWindow){
      const priorSpans=[...memoryBySpan.values()].filter(candidate=>
        candidate.provenance.sourceId===record.sourceId&&candidate.provenance.workId===record.workId&&
        candidate.provenance.split===record.split&&candidate.language===record.language&&candidate.variant===record.variant&&
        candidate.continuity!==undefined&&candidate.continuity.continuityId===record.continuityId&&
        candidate.continuity.sequenceIndex<sourceSequenceIndex
      ).sort((a,b)=>a.continuity!.sequenceIndex-b.continuity!.sequenceIndex||
        (a.continuity!.sequenceOffset??0)-(b.continuity!.sequenceOffset??0));
      const priorText=priorSpans.map(candidate=>candidate.text).join(" ");
      const fragments: readonly NarrativeNeuralWeakMemoryFragment[] = record.fragments;
      const positiveFragment=fragments.find((fragment: NarrativeNeuralWeakMemoryFragment)=>fragment.answer);
      invariant(positiveFragment,"Consulta answerable sin fragmento positivo.");
      const queryTokens=new Set(tokenizeNarrativeWeakMemoryAnchorTokens(record.query.text,record.variant));
      const anchorTokens=tokenizeNarrativeWeakMemoryAnchorTokens(positiveFragment.text,record.variant)
        .filter(token=>queryTokens.has(token));
      invariant(anchorTokens.length>0,"La evidencia positiva no comparte tokens con la consulta.");
      contextVisible=true;
      for(const strategy of contextWindow.strategies){
        const sampled=sampleNarrativeContextParts(priorText,source.text,contextWindow.maxTokens-2,record.variant,strategy);
        const visiblePriorTokens=new Set(tokenizeNarrativeWeakMemoryAnchorTokens(sampled.priorTokens.join(" "),record.variant));
        const strategyVisible=anchorTokens.some(token=>visiblePriorTokens.has(token));
        if(strategyVisible)visibleAnswerableAnchorsByStrategyAndSplit[strategy]![recordSplit]+=1;
        else contextVisible=false;
      }
      if(contextVisible)visibleAnswerableAnchorsBySplit[recordSplit]+=1;
      else unobservableAnswerableAnchorsBySplit[recordSplit]+=1;
    }
    anchorBySpan.set(spanKey,record.answerable&&(!contextWindow||contextVisible));
  }

  const appliedBySplit = counts();
  const explicitCuePositiveBySplit = counts();
  const combinedPositiveBySplit = counts();
  const combinedNegativeBySplit = counts();
  const addedPositiveBySplit = counts();
  const output = examples.map(example => {
    if (example.task !== "memory" || !example.continuity) return example;
    const split = example.provenance.split as Split;
    invariant(split === "train" || split === "calibration" || split === "test",
      "Partición weak-label no admitida.");
    const spanKey = key(example.provenance.sourceId, example.provenance.workId,
      split, example.language, example.variant, example.continuity.sequenceIndex);
    if (!anchorBySpan.has(spanKey)) return example;

    const lexicalAnchor = anchorBySpan.get(spanKey) === true;
    const explicitCue = example.label === "signal-present";
    const positive = explicitCue || lexicalAnchor;
    appliedBySplit[split] += 1;
    if (explicitCue) explicitCuePositiveBySplit[split] += 1;
    if (positive) combinedPositiveBySplit[split] += 1;
    else combinedNegativeBySplit[split] += 1;
    if (!explicitCue && lexicalAnchor) addedPositiveBySplit[split] += 1;

    return Object.freeze({
      ...example,
      label: positive ? "signal-present" : "signal-absent",
      provenance: Object.freeze({
        ...example.provenance,
        weakLabelRuleId: NARRATIVE_NEURAL_MEMORY_CLASSIFICATION_RULE_ID
      })
    });
  });

  const generatedBySplit = { ...retrievalReport.generatedBySplit };
  const answerableAnchorsBySplit = { ...retrievalReport.answerableBySplit };
  const unanswerableQueriesBySplit = { ...retrievalReport.unanswerableBySplit };
  for (const split of ["train", "calibration", "test"] as const) {
    invariant(appliedBySplit[split] === generatedBySplit[split],
      "No todos los registros weak-label pudieron aplicarse a su span de origen en " + split + ".");
  }

  return Object.freeze({
    examples: Object.freeze(output),
    report: Object.freeze({
      status: "project-original-memory-weak-supervision-applied",
      labelQuality: "weak-label",
      ruleId: NARRATIVE_NEURAL_MEMORY_CLASSIFICATION_RULE_ID,
      anchorRuleId: contextWindow?NARRATIVE_NEURAL_MEMORY_VISIBLE_ANCHOR_RULE_ID:NARRATIVE_NEURAL_MEMORY_ANCHOR_RULE_ID,
      labelCombination: "explicit-cue-or-context-visible-unique-prior-context-anchor",
      contextWindow:Object.freeze({
        maxTokens:contextWindow?.maxTokens??0,
        strategies:Object.freeze([...(contextWindow?.strategies??[])])
      }),
      generatedBySplit: Object.freeze(generatedBySplit),
      answerableAnchorsBySplit: Object.freeze(answerableAnchorsBySplit),
      visibleAnswerableAnchorsBySplit:Object.freeze(visibleAnswerableAnchorsBySplit),
      unobservableAnswerableAnchorsBySplit:Object.freeze(unobservableAnswerableAnchorsBySplit),
      visibleAnswerableAnchorsByStrategyAndSplit:Object.freeze(Object.fromEntries(
        Object.entries(visibleAnswerableAnchorsByStrategyAndSplit).map(([strategy,values])=>[strategy,Object.freeze(values)])
      )),
      unanswerableQueriesBySplit: Object.freeze(unanswerableQueriesBySplit),
      appliedBySplit: Object.freeze(appliedBySplit),
      explicitCuePositiveBySplit: Object.freeze(explicitCuePositiveBySplit),
      combinedPositiveBySplit: Object.freeze(combinedPositiveBySplit),
      combinedNegativeBySplit: Object.freeze(combinedNegativeBySplit),
      addedPositiveBySplit: Object.freeze(addedPositiveBySplit),
      ambiguousQueries: retrievalReport.ambiguousQueries,
      goldEvaluation: false,
      productionEligible: false,
      rawTextPublished: false,
      testUsedForGradientUpdates: false,
      splitIsolation: "source-work-and-split-preserved",
      limitations: Object.freeze([
        "Las anclas se originan en coincidencias léxicas únicas del historial, no en resolución semántica de entidades ni memoria humana.",
        "Solo se añaden como positivas las anclas presentes en la ventana exacta de todos los samplers candidatos.",
        "Las anclas del historial completo ausentes del contexto muestreado quedan sin señal nueva y se contabilizan como no observables.",
        "Las consultas ambiguas se excluyen de la nueva señal y conservan únicamente la etiqueta explícita previa.",
        "Las particiones calibration y test reciben etiquetas weak-label solo para medir concordancia; nunca actualizan gradientes."
      ])
    })
  });
}
