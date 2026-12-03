import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {auditMultilingualPredicateFrames,type PredicateFrameAnnotation,type PredicateFrameFinding} from "./multilingual-predicate-frame-audit.js";
import {auditMultilingualPropositionOperators,type PropositionOperatorPair} from "./multilingual-proposition-operator-audit.js";

export const MULTILINGUAL_PROPOSITION_FRAME_INTEGRATION_VERSION="0.1.0" as const;
export interface IntegratedPropositionFrame {
 readonly propositionId:string;readonly frame:PredicateFrameFinding;
 readonly operatorPairs:readonly PropositionOperatorPair[];
 readonly operatorStatus:"negation-modality-cooccurrence-present"|"no-contained-pair-detected";
 readonly interpretationStatus:"not-interpreted";
 readonly propositionEvidence:TextEvidence;
}
export interface MultilingualPropositionFrameIntegrationReport {
 readonly version:typeof MULTILINGUAL_PROPOSITION_FRAME_INTEGRATION_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];
 readonly propositions:readonly IntegratedPropositionFrame[];
 readonly counts:Readonly<{propositions:number;participants:number;expressedParticipants:number;unexpressedParticipants:number;unknownParticipants:number;operatorPairs:number;propositionsWithOperatorPairs:number;syntheticFrames:number;humanAuthoredFrames:number}>;
 readonly limitations:readonly string[];
}
/**
 * Joins explicitly annotated predicate frames with lexical negation/modality
 * candidates only when proposition identity and exact source span agree.
 * It does not interpret operator scope or predicate semantics.
 */
function compareOrdinal(a:string,b:string):number{return a<b?-1:a>b?1:0;}
export function integrateMultilingualPredicateFrames(input:{
 readonly snapshot:DocumentSnapshot;readonly frames:readonly PredicateFrameAnnotation[];
}):MultilingualPropositionFrameIntegrationReport{
 const snapshot=input?.snapshot,frames=input?.frames;
 if(!snapshot||!Array.isArray(frames)||frames.length>20_000)
  throw new TypeError("Snapshot y marcos son obligatorios y el lote no puede superar 20.000 marcos.");
 const frameReport=auditMultilingualPredicateFrames({snapshots:[snapshot],annotations:frames});
 const seen=new Set<string>();
 const scopes=frames.map(frame=>{
  if(seen.has(frame.propositionId))throw new TypeError("Cada propositionId debe identificar un único marco en este snapshot.");
  seen.add(frame.propositionId);
  return {propositionId:frame.propositionId,scopeEvidence:frame.propositionEvidence};
 });
 const operatorReport=auditMultilingualPropositionOperators({snapshot,scopes});
 const pairsByProposition=new Map<string,PropositionOperatorPair[]>();
 for(const pair of operatorReport.pairs){
  const list=pairsByProposition.get(pair.propositionId)??[];
  list.push(pair);pairsByProposition.set(pair.propositionId,list);
 }
 const frameById=new Map(frameReport.findings.map(frame=>[frame.propositionId,frame]));
 const propositions=frames.map(annotation=>{
  const frame=frameById.get(annotation.propositionId);
  if(!frame||frame.documentId!==snapshot.documentId||frame.revision!==snapshot.revision||
   frame.predicateEvidence.start!==annotation.predicateEvidence.start||frame.predicateEvidence.end!==annotation.predicateEvidence.end||
   frame.predicateEvidence.excerpt!==annotation.predicateEvidence.excerpt)
   throw new RangeError("No se pudo verificar la correspondencia exacta del marco predicativo.");
  const operatorPairs=Object.freeze([...(pairsByProposition.get(annotation.propositionId)??[])]);
  return Object.freeze({propositionId:annotation.propositionId,frame,operatorPairs,
   operatorStatus:operatorPairs.length?"negation-modality-cooccurrence-present" as const:"no-contained-pair-detected" as const,
   interpretationStatus:"not-interpreted" as const,propositionEvidence:Object.freeze({...annotation.propositionEvidence})});
 }).sort((a,b)=>compareOrdinal(a.propositionId,b.propositionId));
 return Object.freeze({version:MULTILINGUAL_PROPOSITION_FRAME_INTEGRATION_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,
  revision:snapshot.revision,language:snapshot.language,propositions:Object.freeze(propositions),
  counts:Object.freeze({propositions:propositions.length,participants:frameReport.counts.participants,expressedParticipants:frameReport.counts.expressed,
   unexpressedParticipants:frameReport.counts.notExpressed,unknownParticipants:frameReport.counts.unknown,operatorPairs:operatorReport.pairs.length,
   propositionsWithOperatorPairs:propositions.filter(p=>p.operatorPairs.length>0).length,
   syntheticFrames:frameReport.counts.syntheticAnnotations,humanAuthoredFrames:frameReport.counts.humanAuthoredAnnotations}),
  limitations:Object.freeze(["Los marcos predicativos y sus roles proceden de anotaciones explícitas; no se extraen automáticamente.",
   "Las pistas de negación y modalidad proceden de inventarios léxicos iniciales y solo se consideran cuando quedan contenidas en la evidencia proposicional.",
   "La integración exige coincidencia de propositionId y de proyecto, documento, revisión y fragmento textual verificado.",
   "La presencia conjunta de predicado, participantes y operadores no demuestra relaciones sintácticas, alcance semántico ni causalidad.",
   "El estado no-contained-pair-detected no demuestra ausencia de negación o modalidad: los inventarios no son exhaustivos.",
   "No se infieren identidad, correferencia, polaridad, verdad, intención, agencia semántica ni interpretación del predicado.",
   "Los ejemplos sintéticos no son datos humanos ni validación lingüística de los 30 idiomas."])});
}
