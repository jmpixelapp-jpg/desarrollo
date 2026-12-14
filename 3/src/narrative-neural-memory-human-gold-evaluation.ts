import {
  NarrativeMemoryRetrievalEngine,
  type NarrativeMemoryRetrievalGroup
} from "./narrative-neural-memory-retrieval.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const NARRATIVE_MEMORY_HUMAN_GOLD_UNANSWERABLE = "unanswerable" as const;
export type NarrativeMemoryHumanGoldLabel = string | typeof NARRATIVE_MEMORY_HUMAN_GOLD_UNANSWERABLE;

export interface IndependentHumanMemoryAnnotation {
  readonly annotatorId:string;
  readonly annotatorType:"human";
  readonly independent:true;
  readonly label:NarrativeMemoryHumanGoldLabel;
}
export interface HumanMemoryAdjudication {
  readonly adjudicatorId:string;
  readonly adjudicatorType:"human";
  readonly decision:NarrativeMemoryHumanGoldLabel;
  readonly rationale:string;
}
export interface IndependentHumanMemoryGoldRecord {
  readonly group:NarrativeMemoryRetrievalGroup;
  readonly annotations:readonly IndependentHumanMemoryAnnotation[];
  readonly adjudication?:HumanMemoryAdjudication;
}
export interface HumanMemoryAgreement {
  readonly examples:number;
  readonly observedAgreement:number|null;
  readonly expectedAgreement:number|null;
  readonly cohenKappa:number|null;
  readonly reviewerPairCount:number;
}
export interface NarrativeMemoryHumanGoldReport {
  readonly goldEvaluation:true;
  readonly productionEligible:false;
  readonly submittedQueries:number;
  readonly acceptedQueries:number;
  readonly unresolvedDisagreements:number;
  readonly adjudicatedDisagreements:number;
  readonly excludedQueries:number;
  readonly agreement:HumanMemoryAgreement;
  readonly agreementByLanguageVariant:Readonly<Record<string,HumanMemoryAgreement>>;
  readonly metrics:ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>|null;
  readonly metricsByLanguageVariant:Readonly<Record<string,ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>>>;
  readonly limitations:readonly string[];
}

function invariant(condition:unknown,message:string):asserts condition{
  if(!condition)throw new TypeError(message);
}
function canonical(value:unknown):value is string{
  return typeof value==="string"&&value.length>0&&value.trim()===value;
}
function agreement(records:readonly {readonly annotations:readonly IndependentHumanMemoryAnnotation[]}[]):HumanMemoryAgreement{
  if(records.length===0)return Object.freeze({examples:0,observedAgreement:null,expectedAgreement:null,cohenKappa:null,reviewerPairCount:0});
  const pairs=new Set(records.map(record=>record.annotations.map(item=>item.annotatorId).sort().join("\u0000")));
  if(pairs.size!==1)return Object.freeze({examples:records.length,observedAgreement:null,expectedAgreement:null,cohenKappa:null,reviewerPairCount:pairs.size});
  const first=new Map<string,number>(),second=new Map<string,number>();
  let observed=0;
  for(const record of records){
    const [left,right]=[...record.annotations].sort((a,b)=>a.annotatorId.localeCompare(b.annotatorId));
    first.set(left!.label,(first.get(left!.label)??0)+1);
    second.set(right!.label,(second.get(right!.label)??0)+1);
    if(left!.label===right!.label)observed+=1;
  }
  const count=records.length;
  const labels=new Set([...first.keys(),...second.keys()]);
  const expected=[...labels].reduce((sum,label)=>
    sum+((first.get(label)??0)/count)*((second.get(label)??0)/count),0);
  const observedRate=observed/count,denominator=1-expected;
  return Object.freeze({examples:count,observedAgreement:observedRate,expectedAgreement:expected,
    cohenKappa:Math.abs(denominator)<1e-12?null:(observedRate-expected)/denominator,reviewerPairCount:1});
}

/**
 * Runs the real retrieval engine against two independent human judgments.
 * Weak labels remain training metadata; only the outer adjudicated human
 * labels define the evaluation targets. Unresolved disagreements are excluded,
 * never silently converted into unanswerable queries.
 */
export function evaluateNarrativeMemoryAgainstIndependentHumanGold(
  engine:NarrativeMemoryRetrievalEngine,
  records:readonly IndependentHumanMemoryGoldRecord[]
):NarrativeMemoryHumanGoldReport{
  invariant(engine instanceof NarrativeMemoryRetrievalEngine,"Se requiere el recuperador neuronal COMPRENSIÓN-30.");
  invariant(Array.isArray(records)&&records.length>0&&records.length<=100_000,
    "Se requiere un conjunto de consultas gold humanas no vacío y acotado.");
  const queryIds=new Set<string>();
  const acceptedGroups:NarrativeMemoryRetrievalGroup[]=[];
  const acceptedRecords:IndependentHumanMemoryGoldRecord[]=[];
  const agreementByLocale=new Map<string,IndependentHumanMemoryGoldRecord[]>();
  let unresolvedDisagreements=0,adjudicatedDisagreements=0;

  for(const record of records){
    invariant(record&&record.group&&record.group.split==="test"&&record.group.origin!=="synthetic-test",
      "Cada consulta gold debe proceder de una obra real reservada para test.");
    const group=record.group;
    invariant(canonical(group.queryId)&&canonical(group.sourceId)&&canonical(group.workId)&&
      canonical(group.language)&&canonical(group.variant)&&
      group.candidates.length>=2&&group.candidates.every(candidate=>canonical(candidate.factId)&&canonical(candidate.evidenceId)),
      "La consulta gold requiere identidad de obra, variante exacta y candidatos trazables.");
    const variants=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[group.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    invariant(Array.isArray(variants)&&variants.includes(group.variant),
      "La evaluación gold debe respetar el par exacto idioma/variante del catálogo 30/97.");
    invariant(group.origin==="project-original"||
      (group.origin==="external-corpus"&&group.rightsVerified===true&&
        typeof group.rightsEvidenceUrl==="string"&&group.rightsEvidenceUrl.startsWith("https://")),
      "La evaluación gold exige texto original del proyecto o corpus externo con derechos verificados.");
    invariant(!queryIds.has(group.queryId),"queryId gold duplicado.");
    queryIds.add(group.queryId);
    invariant(Array.isArray(record.annotations)&&record.annotations.length===2,
      "Cada consulta requiere exactamente dos juicios humanos independientes.");
    const [left,right]=record.annotations;
    invariant(left&&right&&canonical(left.annotatorId)&&canonical(right.annotatorId)&&
      left.annotatorId!==right.annotatorId&&left.annotatorType==="human"&&right.annotatorType==="human"&&
      left.independent===true&&right.independent===true,
      "Los dos anotadores deben ser humanos, distintos e independientes.");
    const candidateIds=new Set(group.candidates.map(candidate=>candidate.factId));
    const validLabel=(label:NarrativeMemoryHumanGoldLabel)=>
      label===NARRATIVE_MEMORY_HUMAN_GOLD_UNANSWERABLE||candidateIds.has(label);
    invariant(validLabel(left.label)&&validLabel(right.label),
      "Cada etiqueta humana debe identificar un candidato real o declarar unanswerable.");
    let decision:NarrativeMemoryHumanGoldLabel;
    if(left.label===right.label){
      decision=left.label;
      if(record.adjudication){
        const adjudication=record.adjudication;
        invariant(canonical(adjudication.adjudicatorId)&&adjudication.adjudicatorType==="human"&&
          adjudication.adjudicatorId!==left.annotatorId&&adjudication.adjudicatorId!==right.annotatorId&&
          adjudication.decision===decision&&typeof adjudication.rationale==="string"&&adjudication.rationale.trim().length>=10,
          "La adjudicación opcional de consenso debe ser humana, independiente y coherente.");
      }
    }else{
      if(!record.adjudication){unresolvedDisagreements+=1;continue;}
      const adjudication=record.adjudication;
      invariant(canonical(adjudication.adjudicatorId)&&adjudication.adjudicatorType==="human"&&
        adjudication.adjudicatorId!==left.annotatorId&&adjudication.adjudicatorId!==right.annotatorId&&
        validLabel(adjudication.decision)&&
        (adjudication.decision===left.label||adjudication.decision===right.label)&&
        typeof adjudication.rationale==="string"&&adjudication.rationale.trim().length>=10,
        "El desacuerdo requiere tercera persona independiente y una decisión justificada entre las etiquetas observadas.");
      decision=adjudication.decision;
      adjudicatedDisagreements+=1;
    }
    const answerable=decision!==NARRATIVE_MEMORY_HUMAN_GOLD_UNANSWERABLE;
    const goldCandidates=group.candidates.map(candidate=>Object.freeze({
      ...candidate,answer:answerable&&candidate.factId===decision
    }));
    acceptedGroups.push(Object.freeze({...group,answerable,candidates:Object.freeze(goldCandidates)}));
    acceptedRecords.push(record);
    const localeKey=group.language+"/"+group.variant;
    const localeRecords=agreementByLocale.get(localeKey)??[];
    localeRecords.push(record);
    agreementByLocale.set(localeKey,localeRecords);
  }

  const metrics=acceptedGroups.length?engine.evaluate(acceptedGroups,"test"):null;
  const metricsByLanguageVariant:Record<string,ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>>={};
  const agreementByLanguageVariant:Record<string,HumanMemoryAgreement>={};
  for(const [locale,localeRecords] of agreementByLocale){
    agreementByLanguageVariant[locale]=agreement(localeRecords);
    const acceptedForLocale=acceptedGroups.filter(group=>group.language+"/"+group.variant===locale);
    if(acceptedForLocale.length)metricsByLanguageVariant[locale]=engine.evaluate(acceptedForLocale,"test");
  }
  return Object.freeze({
    goldEvaluation:true,productionEligible:false,
    submittedQueries:records.length,acceptedQueries:acceptedGroups.length,
    unresolvedDisagreements,adjudicatedDisagreements,
    excludedQueries:records.length-acceptedGroups.length,
    agreement:agreement(acceptedRecords),
    agreementByLanguageVariant:Object.freeze(agreementByLanguageVariant),
    metrics,metricsByLanguageVariant:Object.freeze(metricsByLanguageVariant),
    limitations:Object.freeze([
      "El gold humano evalúa consultas de recuperación; no demuestra por sí solo comprensión narrativa integral.",
      "La identidad, competencia e independencia real de los anotadores requieren custodia y revisión externa.",
      "Las métricas solo son válidas para las obras, idiomas, variantes y distribución representados en este conjunto.",
      "La aceptación de producción permanece desactivada aunque el evaluador se ejecute correctamente."
    ])
  });
}
