import {MULTILINGUAL_GOLD_TASKS,type MultilingualGoldAnnotation} from "./multilingual-gold-annotation.js";

export const MULTILINGUAL_GOLD_DISAGREEMENT_AUDIT_VERSION="0.1.0" as const;
export type GoldAnnotationAgreementState="insufficient-independent-judgments"|"reviewer-agreement"|"reviewer-disagreement";
export interface GoldAnnotationReviewUnitAudit {
 readonly reviewUnitId:string;readonly recordId:string;readonly language:string;readonly variantTag:string;readonly task:MultilingualGoldAnnotation["task"];
 readonly spanStartUtf16:number;readonly spanEndUtf16:number;
 readonly annotationIds:readonly string[];readonly annotatorReferences:readonly string[];readonly labels:readonly string[];
 readonly independentAnnotatorCount:number;readonly conflictingAnnotatorReferences:readonly string[];readonly hasWithinAnnotatorLabelConflict:boolean;readonly agreementState:GoldAnnotationAgreementState;
}
export interface MultilingualGoldDisagreementReport {
 readonly version:typeof MULTILINGUAL_GOLD_DISAGREEMENT_AUDIT_VERSION;
 readonly reviewUnits:readonly GoldAnnotationReviewUnitAudit[];
 readonly counts:Readonly<{annotations:number;reviewUnits:number;insufficientIndependentJudgments:number;reviewerAgreement:number;reviewerDisagreement:number;distinctLabels:number}>;
 readonly limitations:readonly string[];
}
function nonEmpty(value:unknown):value is string{return typeof value==="string"&&value.length>0&&value.trim()===value&&!/[\u0000-\u001f\u007f]/u.test(value);}
function unitKey(a:MultilingualGoldAnnotation):string{return JSON.stringify([a.reviewUnitId,a.recordId,a.language,a.variantTag,a.task,a.spanStartUtf16,a.spanEndUtf16]);}

/**
 * Surfaces disagreements between independent annotation references without selecting
 * a winning label, rewriting source judgments, or claiming adjudication.
 */
export function auditMultilingualGoldAnnotationDisagreements(input:{readonly annotations:readonly MultilingualGoldAnnotation[]}):MultilingualGoldDisagreementReport{
 const rows=input?.annotations;
 if(!Array.isArray(rows))throw new TypeError("annotations debe ser una lista.");
 const ids=new Set<string>(),groups=new Map<string,MultilingualGoldAnnotation[]>();
 for(const row of rows){
  if(!row||typeof row!=="object"||!nonEmpty(row.annotationId)||!nonEmpty(row.reviewUnitId)||!nonEmpty(row.recordId)||
   !nonEmpty(row.language)||!nonEmpty(row.variantTag)||!MULTILINGUAL_GOLD_TASKS.includes(row.task)||!nonEmpty(row.label)||
   !nonEmpty(row.annotatorReference)||!nonEmpty(row.guidelineVersion)||
   !Number.isSafeInteger(row.spanStartUtf16)||!Number.isSafeInteger(row.spanEndUtf16)||
   row.spanStartUtf16<0||row.spanEndUtf16<=row.spanStartUtf16)
   throw new TypeError("Anotación incompleta o con span inválido.");
  if(ids.has(row.annotationId))throw new TypeError("annotationId duplicado: "+row.annotationId);
  ids.add(row.annotationId);
  const key=unitKey(row),group=groups.get(key)??[];group.push(row);groups.set(key,group);
 }
 const reviewUnits:GoldAnnotationReviewUnitAudit[]=[];
 let insufficient=0,agreement=0,disagreement=0,distinctLabels=0;
 for(const group of groups.values()){
  const first=group[0]!,annotators=[...new Set(group.map(a=>a.annotatorReference))].sort();
  const labels=[...new Set(group.map(a=>a.label))].sort();
  const labelsByAnnotator=new Map<string,Set<string>>();
  for(const row of group){const values=labelsByAnnotator.get(row.annotatorReference)??new Set<string>();values.add(row.label);labelsByAnnotator.set(row.annotatorReference,values);}
  const conflictingAnnotatorReferences=[...labelsByAnnotator.entries()].filter(([,values])=>values.size>1).map(([annotator])=>annotator).sort();
  let agreementState:GoldAnnotationAgreementState;
  if(annotators.length<2){agreementState="insufficient-independent-judgments";insufficient++;}
  else if(labels.length===1){agreementState="reviewer-agreement";agreement++;}
  else{agreementState="reviewer-disagreement";disagreement++;}
  distinctLabels+=labels.length;
  reviewUnits.push(Object.freeze({reviewUnitId:first.reviewUnitId,recordId:first.recordId,language:first.language,variantTag:first.variantTag,
   task:first.task,spanStartUtf16:first.spanStartUtf16,spanEndUtf16:first.spanEndUtf16,
   annotationIds:Object.freeze(group.map(a=>a.annotationId).sort()),annotatorReferences:Object.freeze(annotators),labels:Object.freeze(labels),
   independentAnnotatorCount:annotators.length,conflictingAnnotatorReferences:Object.freeze(conflictingAnnotatorReferences),
   hasWithinAnnotatorLabelConflict:conflictingAnnotatorReferences.length>0,agreementState}));
 }
 reviewUnits.sort((a,b)=>a.recordId.localeCompare(b.recordId)||a.reviewUnitId.localeCompare(b.reviewUnitId)||
  a.spanStartUtf16-b.spanStartUtf16||a.task.localeCompare(b.task));
 return Object.freeze({version:MULTILINGUAL_GOLD_DISAGREEMENT_AUDIT_VERSION,reviewUnits:Object.freeze(reviewUnits),
  counts:Object.freeze({annotations:rows.length,reviewUnits:reviewUnits.length,insufficientIndependentJudgments:insufficient,
   reviewerAgreement:agreement,reviewerDisagreement:disagreement,distinctLabels}),
  limitations:Object.freeze(["Las etiquetas incompatibles emitidas por una misma referencia de anotador se señalan aparte y no se cuentan como desacuerdo entre personas independientes.",
   "La comparación es literal por etiqueta y span exacto; no calcula equivalencia semántica ni tolerancia de spans.",
   "Dos referencias de anotador distintas no autentican por sí mismas la independencia real de las personas.",
   "El acuerdo no demuestra corrección lingüística ni sustituye revisión experta o aprobación de guía.",
   "El desacuerdo se presenta para adjudicación; este módulo nunca elige una etiqueta ganadora ni modifica juicios originales.",
   "Las anotaciones agrupadas deben validarse contra el snapshot y el catálogo de variantes con los validadores de origen."])});
}
