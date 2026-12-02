import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {auditMultilingualPredicateFrames,type PredicateFrameAnnotation, type PredicateParticipantAnnotation} from "./multilingual-predicate-frame-audit.js";
import {scanMultilingualVerbalFormCandidates} from "./multilingual-verbal-form-candidates.js";

export const MULTILINGUAL_VERB_FRAME_BRIDGE_VERSION="0.1.0" as const;
export type PredicateCandidateMatch="exact-span"|"candidate-contained-in-annotation"|"annotation-contained-in-candidate"|"partial-overlap";
export interface VerbalFrameParticipantContext {readonly participantId:string;readonly role:PredicateParticipantAnnotation["role"];readonly expressionStatus:PredicateParticipantAnnotation["expressionStatus"];readonly evidence?:TextEvidence;}
export interface VerbalFrameBridgeLink {readonly linkId:string;readonly candidateId:string;readonly candidateEvidence:TextEvidence;readonly formClass:string;readonly lexeme:string;readonly annotationId:string;readonly propositionId:string;readonly predicateEvidence:TextEvidence;readonly match:PredicateCandidateMatch;readonly participants:readonly VerbalFrameParticipantContext[];readonly annotationOrigin:"human-authored"|"synthetic-test";readonly status:"annotation-alignment-only-not-predicate-validation";}
export interface MultilingualVerbFrameBridgeReport {readonly version:typeof MULTILINGUAL_VERB_FRAME_BRIDGE_VERSION;readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];readonly links:readonly VerbalFrameBridgeLink[];readonly unmatchedCandidateIds:readonly string[];readonly unmatchedAnnotationIds:readonly string[];readonly counts:Readonly<{verbalCandidates:number;annotations:number;links:number;exactSpanMatches:number;overlapMatches:number;annotationsWithParticipants:number;syntheticLinks:number;humanAuthoredLinks:number}>;readonly limitations:readonly string[];}
function overlap(a:TextEvidence,b:TextEvidence):boolean{return a.start<b.end&&b.start<a.end;}
function classify(a:TextEvidence,b:TextEvidence):PredicateCandidateMatch{
 if(a.start===b.start&&a.end===b.end)return "exact-span";
 if(a.start>=b.start&&a.end<=b.end)return "candidate-contained-in-annotation";
 if(b.start>=a.start&&b.end<=a.end)return "annotation-contained-in-candidate";
 return "partial-overlap";
}
type IndexedVerbalCandidate=ReturnType<typeof scanMultilingualVerbalFormCandidates>["candidates"][number];
interface VerbalIntervalNode {
 readonly center:number;
 readonly byStart:readonly IndexedVerbalCandidate[];
 readonly byEnd:readonly IndexedVerbalCandidate[];
 readonly left?:VerbalIntervalNode;
 readonly right?:VerbalIntervalNode;
}
function buildVerbalIntervalTree(items:readonly IndexedVerbalCandidate[]):VerbalIntervalNode|undefined{
 if(items.length===0)return undefined;
 const centers=items.map(item=>(item.evidence.start+item.evidence.end)/2).sort((a,b)=>a-b);
 const center=centers[Math.floor(centers.length/2)]!;
 const left:IndexedVerbalCandidate[]=[],right:IndexedVerbalCandidate[]=[],crossing:IndexedVerbalCandidate[]=[];
 for(const item of items){
  if(item.evidence.end<=center)left.push(item);
  else if(item.evidence.start>center)right.push(item);
  else crossing.push(item);
 }
 if(crossing.length===0)throw new Error("Interval tree partition failed.");
 return Object.freeze({center,
  byStart:Object.freeze([...crossing].sort((a,b)=>a.evidence.start-b.evidence.start)),
  byEnd:Object.freeze([...crossing].sort((a,b)=>b.evidence.end-a.evidence.end)),
  ...(left.length?{left:buildVerbalIntervalTree(left)!}:{}),
  ...(right.length?{right:buildVerbalIntervalTree(right)!}:{})
 });
}
function queryVerbalOverlaps(node:VerbalIntervalNode|undefined,evidence:TextEvidence,out:IndexedVerbalCandidate[]=[]):IndexedVerbalCandidate[]{
 if(!node)return out;
 if(evidence.end<=node.center){
  for(const candidate of node.byStart){if(candidate.evidence.start>=evidence.end)break;if(candidate.evidence.end>evidence.start)out.push(candidate);}
  queryVerbalOverlaps(node.left,evidence,out);
 }else if(evidence.start>node.center){
  for(const candidate of node.byEnd){if(candidate.evidence.end<=evidence.start)break;if(candidate.evidence.start<evidence.end)out.push(candidate);}
  queryVerbalOverlaps(node.right,evidence,out);
 }else{
  out.push(...node.byStart);
 }
 return out;
}
/** Aligns lexical surface candidates with explicitly annotated predicate spans; never predicts roles. */
export function bridgeMultilingualVerbalCandidatesToFrames(input:{readonly snapshot:DocumentSnapshot;readonly annotations:readonly PredicateFrameAnnotation[]}):MultilingualVerbFrameBridgeReport{
 const snapshot=input?.snapshot,annotations=input?.annotations;
 if(!snapshot||!Array.isArray(annotations))throw new TypeError("Snapshot y anotaciones son obligatorios.");
 const audited=auditMultilingualPredicateFrames({snapshots:[snapshot],annotations});
 const candidates=scanMultilingualVerbalFormCandidates(snapshot).candidates;
 const candidateIntervalTree=buildVerbalIntervalTree(candidates);
 const links:VerbalFrameBridgeLink[]=[],matchedCandidates=new Set<string>(),matchedAnnotations=new Set<string>();
 for(const annotation of annotations){
  const overlappingCandidates=queryVerbalOverlaps(candidateIntervalTree,annotation.predicateEvidence);
  for(const candidate of overlappingCandidates){
   matchedCandidates.add(candidate.candidateId);matchedAnnotations.add(annotation.annotationId);
   links.push(Object.freeze({linkId:annotation.annotationId+":"+candidate.candidateId,candidateId:candidate.candidateId,candidateEvidence:Object.freeze({...candidate.evidence}),
    formClass:candidate.formClass,lexeme:candidate.lexeme,annotationId:annotation.annotationId,propositionId:annotation.propositionId,
    predicateEvidence:Object.freeze({...annotation.predicateEvidence}),match:classify(candidate.evidence,annotation.predicateEvidence),
    participants:Object.freeze(annotation.participants.map((p:PredicateParticipantAnnotation)=>Object.freeze({participantId:p.participantId,role:p.role,expressionStatus:p.expressionStatus,
     ...(p.evidence?{evidence:Object.freeze({...p.evidence})}:{})}))),
    annotationOrigin:annotation.annotationOrigin,status:"annotation-alignment-only-not-predicate-validation"}));
  }
 }
 links.sort((a,b)=>a.candidateEvidence.start-b.candidateEvidence.start||a.annotationId.localeCompare(b.annotationId)||a.candidateId.localeCompare(b.candidateId));
 const exact=links.filter(x=>x.match==="exact-span").length;
 return Object.freeze({version:MULTILINGUAL_VERB_FRAME_BRIDGE_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language:snapshot.language,
  links:Object.freeze(links),unmatchedCandidateIds:Object.freeze(candidates.filter(c=>!matchedCandidates.has(c.candidateId)).map(c=>c.candidateId)),
  unmatchedAnnotationIds:Object.freeze(annotations.filter(a=>!matchedAnnotations.has(a.annotationId)).map(a=>a.annotationId)),
  counts:Object.freeze({verbalCandidates:candidates.length,annotations:audited.counts.annotations,links:links.length,exactSpanMatches:exact,overlapMatches:links.length-exact,
   annotationsWithParticipants:links.filter(x=>x.participants.length>0).length,syntheticLinks:links.filter(x=>x.annotationOrigin==="synthetic-test").length,
   humanAuthoredLinks:links.filter(x=>x.annotationOrigin==="human-authored").length}),
  limitations:Object.freeze(["El enlace compara spans de candidatos léxicos con spans de predicado anotados explícitamente; no valida que el candidato sea un predicado en contexto.",
   "Los participantes, roles y estados de expresión se copian de la anotación validada estructuralmente; no se predicen ni se reasignan.",
   "La coincidencia geométrica no establece qué participante depende del verbo, ni sujeto, objeto, concordancia, gobierno o estructura sintáctica.",
   "Un candidato puede solaparse con más de una anotación; se conservan todas las coincidencias y no se fuerza una asignación única.",
   "Un candidato sin enlace solo carece de solapamiento con los predicados anotados de esta entrada; no se concluye que no sea predicado.",
   "Los enlaces sintéticos sirven para probar el software y no constituyen evidencia humana ni validación lingüística.",
   "Los inventarios verbales son iniciales e incompletos; la cobertura de códigos no demuestra comprensión validada de 30 idiomas."])});
}
