import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {auditMultilingualPredicateFrames,type PredicateFrameAnnotation, type PredicateParticipantAnnotation} from "./multilingual-predicate-frame-audit.js";
import {scanMultilingualVerbalFormCandidates} from "./multilingual-verbal-form-candidates.js";

export const MULTILINGUAL_VERB_FRAME_BRIDGE_VERSION="0.2.0" as const;
export type PredicateCandidateMatch="exact-span"|"candidate-contained-in-annotation"|"annotation-contained-in-candidate"|"partial-overlap";
export interface VerbalFrameParticipantContext {readonly participantId:string;readonly role:PredicateParticipantAnnotation["role"];readonly expressionStatus:PredicateParticipantAnnotation["expressionStatus"];readonly evidence?:TextEvidence;}
export interface VerbalFrameBridgeLink {readonly linkId:string;readonly candidateId:string;readonly candidateEvidence:TextEvidence;readonly formClass:string;readonly lexeme:string;readonly annotationId:string;readonly propositionId:string;readonly predicateEvidence:TextEvidence;readonly match:PredicateCandidateMatch;readonly participants:readonly VerbalFrameParticipantContext[];readonly annotationOrigin:"human-authored"|"synthetic-test";readonly status:"annotation-alignment-only-not-predicate-validation";}
export interface MultilingualVerbFrameBridgeReport {readonly version:typeof MULTILINGUAL_VERB_FRAME_BRIDGE_VERSION;readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];readonly links:readonly VerbalFrameBridgeLink[];readonly unmatchedCandidateIds:readonly string[];readonly unmatchedAnnotationIds:readonly string[];readonly counts:Readonly<{verbalCandidates:number;annotations:number;links:number;exactSpanMatches:number;overlapMatches:number;annotationsWithParticipants:number;participants:number;expressedParticipants:number;notExpressedParticipants:number;unknownParticipants:number;syntheticLinks:number;humanAuthoredLinks:number}>;readonly limitations:readonly string[];}
function overlap(a:TextEvidence,b:TextEvidence):boolean{return a.start<b.end&&b.start<a.end;}
function classify(a:TextEvidence,b:TextEvidence):PredicateCandidateMatch{
 if(a.start===b.start&&a.end===b.end)return "exact-span";
 if(a.start>=b.start&&a.end<=b.end)return "candidate-contained-in-annotation";
 if(b.start>=a.start&&b.end<=a.end)return "annotation-contained-in-candidate";
 return "partial-overlap";
}
/** Aligns lexical surface candidates with explicitly annotated predicate spans; never predicts roles. */
export function bridgeMultilingualVerbalCandidatesToFrames(input:{readonly snapshot:DocumentSnapshot;readonly annotations:readonly PredicateFrameAnnotation[]}):MultilingualVerbFrameBridgeReport{
 const snapshot=input?.snapshot,annotations=input?.annotations;
 if(!snapshot||!Array.isArray(annotations))throw new TypeError("Snapshot y anotaciones son obligatorios.");
 const audited=auditMultilingualPredicateFrames({snapshots:[snapshot],annotations});
 const candidates=scanMultilingualVerbalFormCandidates(snapshot).candidates;
 const links:VerbalFrameBridgeLink[]=[],matchedCandidates=new Set<string>(),matchedAnnotations=new Set<string>();
 for(const annotation of annotations){
  for(const candidate of candidates){
   if(!overlap(candidate.evidence,annotation.predicateEvidence))continue;
   matchedCandidates.add(candidate.candidateId);matchedAnnotations.add(annotation.annotationId);
   links.push(Object.freeze({linkId:annotation.annotationId+":"+candidate.candidateId,candidateId:candidate.candidateId,candidateEvidence:Object.freeze({...candidate.evidence}),
    formClass:candidate.formClass,lexeme:candidate.lexeme,annotationId:annotation.annotationId,propositionId:annotation.propositionId,
    predicateEvidence:Object.freeze({...annotation.predicateEvidence}),match:classify(candidate.evidence,annotation.predicateEvidence),
    participants:Object.freeze([...annotation.participants].sort((a,b)=>a.participantId<b.participantId?-1:a.participantId>b.participantId?1:0).map((p:PredicateParticipantAnnotation)=>Object.freeze({participantId:p.participantId,role:p.role,expressionStatus:p.expressionStatus,
     ...(p.evidence?{evidence:Object.freeze({...p.evidence})}:{})}))),
    annotationOrigin:annotation.annotationOrigin,status:"annotation-alignment-only-not-predicate-validation"}));
  }
 }
 links.sort((a,b)=>a.candidateEvidence.start-b.candidateEvidence.start||(a.annotationId<b.annotationId?-1:a.annotationId>b.annotationId?1:0)||(a.candidateId<b.candidateId?-1:a.candidateId>b.candidateId?1:0));
 const exact=links.filter(x=>x.match==="exact-span").length;
 return Object.freeze({version:MULTILINGUAL_VERB_FRAME_BRIDGE_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language:snapshot.language,
  links:Object.freeze(links),unmatchedCandidateIds:Object.freeze(candidates.filter(c=>!matchedCandidates.has(c.candidateId)).map(c=>c.candidateId).sort((a,b)=>a<b?-1:a>b?1:0)),
  unmatchedAnnotationIds:Object.freeze(annotations.filter(a=>!matchedAnnotations.has(a.annotationId)).map(a=>a.annotationId).sort((a,b)=>a<b?-1:a>b?1:0)),
  counts:Object.freeze({verbalCandidates:candidates.length,annotations:audited.counts.annotations,links:links.length,exactSpanMatches:exact,overlapMatches:links.length-exact,
   annotationsWithParticipants:new Set(links.filter(x=>x.participants.length>0).map(x=>x.annotationId)).size,
   participants:audited.counts.participants,expressedParticipants:audited.counts.expressed,notExpressedParticipants:audited.counts.notExpressed,unknownParticipants:audited.counts.unknown,
   syntheticLinks:links.filter(x=>x.annotationOrigin==="synthetic-test").length,humanAuthoredLinks:links.filter(x=>x.annotationOrigin==="human-authored").length}),
  limitations:Object.freeze(["El enlace compara spans de candidatos léxicos con spans de predicado anotados explícitamente; no valida que el candidato sea un predicado en contexto.",
   "Los participantes, roles y estados de expresión se copian de la anotación validada estructuralmente; no se predicen ni se reasignan.",
   "Los nuevos contadores de participantes proceden del inventario de anotaciones auditadas y cuentan cada participante una vez por marco, no una vez por enlace candidato-marco.",
   "La coincidencia geométrica no establece qué participante depende del verbo, ni sujeto, objeto, concordancia, gobierno o estructura sintáctica.",
   "Un candidato puede solaparse con más de una anotación; se conservan todas las coincidencias y no se fuerza una asignación única.",
   "Un candidato sin enlace solo carece de solapamiento con los predicados anotados de esta entrada; no se concluye que no sea predicado.",
   "Los enlaces sintéticos sirven para probar el software y no constituyen evidencia humana ni validación lingüística.",
   "Los inventarios verbales son iniciales e incompletos; la cobertura de códigos no demuestra comprensión validada de 30 idiomas."])});
}
