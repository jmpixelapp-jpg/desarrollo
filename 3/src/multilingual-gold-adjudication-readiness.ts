import {MULTILINGUAL_GOLD_TASKS} from "./multilingual-gold-annotation.js";
import type {GoldAnnotationAgreementState,MultilingualGoldDisagreementReport} from "./multilingual-gold-disagreement-audit.js";

export const MULTILINGUAL_GOLD_ADJUDICATION_READINESS_VERSION="0.1.0" as const;
export type GoldAdjudicationNextStep="collect-independent-judgment"|"human-adjudication-required";
export interface GoldAdjudicationReadinessItem {
 readonly reviewUnitId:string;readonly recordId:string;readonly language:string;readonly variantTag:string;
 readonly task:MultilingualGoldDisagreementReport["reviewUnits"][number]["task"];
 readonly spanStartUtf16:number;readonly spanEndUtf16:number;
 readonly annotationIds:readonly string[];readonly annotatorReferences:readonly string[];readonly observedLabels:readonly string[];
 readonly conflictingAnnotatorReferences:readonly string[];readonly hasWithinAnnotatorLabelConflict:boolean;
 readonly agreementState:GoldAnnotationAgreementState;readonly nextStep:GoldAdjudicationNextStep;
}
function nonEmpty(value:unknown):value is string{return typeof value==="string"&&value.length>0&&value.trim()===value;}
function uniqueNonEmpty(values:unknown):values is string[]{return Array.isArray(values)&&values.every(nonEmpty)&&new Set(values).size===values.length;}

export interface MultilingualGoldAdjudicationReadinessQueue {
 readonly version:typeof MULTILINGUAL_GOLD_ADJUDICATION_READINESS_VERSION;
 readonly items:readonly GoldAdjudicationReadinessItem[];
 readonly counts:Readonly<{items:number;collectIndependentJudgment:number;humanAdjudicationRequired:number;reviewerAgreement:number;reviewerDisagreement:number}>;
 readonly limitations:readonly string[];
}

/** Converts an annotation-disagreement report into a work queue; it never adjudicates. */
export function buildMultilingualGoldAdjudicationReadinessQueue(input:{readonly report:MultilingualGoldDisagreementReport}):MultilingualGoldAdjudicationReadinessQueue{
 const report=input?.report;
 if(!report||report.version!=="0.1.0"||!Array.isArray(report.reviewUnits))throw new TypeError("Se requiere un informe de desacuerdos gold compatible.");
 const seen=new Set<string>();let collect=0,adjudicate=0,agreement=0,disagreement=0;
 const items=report.reviewUnits.map(unit=>{
  if(!unit||!nonEmpty(unit.reviewUnitId)||!nonEmpty(unit.recordId)||!nonEmpty(unit.language)||
   !nonEmpty(unit.variantTag)||!MULTILINGUAL_GOLD_TASKS.includes(unit.task)||
   !uniqueNonEmpty(unit.annotationIds)||unit.annotationIds.length===0||
   !uniqueNonEmpty(unit.annotatorReferences)||unit.annotatorReferences.length===0||
   !uniqueNonEmpty(unit.labels)||unit.labels.length===0||
   !uniqueNonEmpty(unit.conflictingAnnotatorReferences)||typeof unit.hasWithinAnnotatorLabelConflict!=="boolean"||
   unit.conflictingAnnotatorReferences.some((reference:string)=>!unit.annotatorReferences.includes(reference))||
   unit.hasWithinAnnotatorLabelConflict!==(unit.conflictingAnnotatorReferences.length>0)||
   !["insufficient-independent-judgments","reviewer-agreement","reviewer-disagreement"].includes(unit.agreementState)||
   !Number.isSafeInteger(unit.spanStartUtf16)||!Number.isSafeInteger(unit.spanEndUtf16)||unit.spanStartUtf16<0||unit.spanEndUtf16<=unit.spanStartUtf16)
   throw new TypeError("Unidad de revisión incompleta o inválida.");
  if((unit.agreementState==="insufficient-independent-judgments"&&unit.annotatorReferences.length>=2)||
   (unit.agreementState==="reviewer-agreement"&&(unit.annotatorReferences.length<2||unit.labels.length!==1))||
   (unit.agreementState==="reviewer-disagreement"&&(unit.annotatorReferences.length<2||unit.labels.length<2)))
   throw new TypeError("El estado de acuerdo no concuerda con los juicios y etiquetas informados.");
  const key=JSON.stringify([unit.reviewUnitId,unit.recordId,unit.language,unit.variantTag,unit.task,unit.spanStartUtf16,unit.spanEndUtf16]);
  if(seen.has(key))throw new TypeError("Unidad de revisión duplicada en el informe.");
  seen.add(key);
  const state=unit.agreementState;
  const nextStep:GoldAdjudicationNextStep=state==="insufficient-independent-judgments"?"collect-independent-judgment":"human-adjudication-required";
  if(nextStep==="collect-independent-judgment")collect++;else adjudicate++;
  if(state==="reviewer-agreement")agreement++;if(state==="reviewer-disagreement")disagreement++;
  return Object.freeze({reviewUnitId:unit.reviewUnitId,recordId:unit.recordId,language:unit.language,variantTag:unit.variantTag,
   task:unit.task,spanStartUtf16:unit.spanStartUtf16,spanEndUtf16:unit.spanEndUtf16,
   annotationIds:Object.freeze([...unit.annotationIds]),annotatorReferences:Object.freeze([...unit.annotatorReferences]),
   observedLabels:Object.freeze([...unit.labels]),conflictingAnnotatorReferences:Object.freeze([...unit.conflictingAnnotatorReferences]),
   hasWithinAnnotatorLabelConflict:unit.hasWithinAnnotatorLabelConflict,agreementState:state,nextStep});
 }).sort((a,b)=>a.recordId.localeCompare(b.recordId)||a.reviewUnitId.localeCompare(b.reviewUnitId)||a.spanStartUtf16-b.spanStartUtf16);
 return Object.freeze({version:MULTILINGUAL_GOLD_ADJUDICATION_READINESS_VERSION,items:Object.freeze(items),
  counts:Object.freeze({items:items.length,collectIndependentJudgment:collect,humanAdjudicationRequired:adjudicate,reviewerAgreement:agreement,reviewerDisagreement:disagreement}),
  limitations:Object.freeze(["La cola organiza trabajo pendiente y no constituye una adjudicación ni produce etiquetas gold.",
   "El acuerdo literal entre revisores también requiere revisión humana y aprobación de guía; no se trata como verdad.",
   "Las referencias de anotador no autentican identidad ni independencia humana real.",
   "Los desacuerdos conservan todas las etiquetas observadas; ninguna se elige como ganadora.",
   "Antes de adjudicar, las anotaciones fuente deben validarse contra el snapshot, la variante y la versión de guía aplicable."])});
}
