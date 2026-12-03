import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {auditMultilingualPredicateFrames,type PredicateFrameAnnotation,type PredicateParticipantRole} from "./multilingual-predicate-frame-audit.js";

export const MULTILINGUAL_DEPENDENCY_RELATION_AUDIT_VERSION="0.1.0" as const;
export type PredicateVoiceAnnotation="active"|"passive"|"middle"|"unknown";
export type SyntacticFunction="subject"|"direct-object"|"indirect-object"|"oblique"|"passive-agent"|"predicate-complement"|"modifier"|"other";
export interface PredicateDependencyAnnotation {
 readonly relationId:string;readonly propositionId:string;readonly participantId:string;
 readonly syntacticFunction:SyntacticFunction;readonly voice:PredicateVoiceAnnotation;
 readonly relationEvidence?:TextEvidence;
 readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface PredicateDependencyFinding extends PredicateDependencyAnnotation {
 readonly predicateEvidence:TextEvidence;readonly participantEvidence?:TextEvidence;
 readonly participantRole:PredicateParticipantRole;readonly participantExpressionStatus:"expressed"|"not-expressed"|"unknown";
 readonly relationEvidenceStatus:"not-supplied"|"verified";
}
export interface MultilingualDependencyRelationReport {
 readonly version:typeof MULTILINGUAL_DEPENDENCY_RELATION_AUDIT_VERSION;readonly projectId:string;
 readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];
 readonly relations:readonly PredicateDependencyFinding[];
 readonly counts:Readonly<{relations:number;participantsLinked:number;unexpressedParticipantsLinked:number;unknownParticipantsLinked:number;active:number;passive:number;middle:number;voiceUnknown:number;syntheticRelations:number;humanAuthoredRelations:number}>;
 readonly limitations:readonly string[];
}
function compareOrdinal(a:string,b:string):number{return a<b?-1:a>b?1:0;}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function verify(e:TextEvidence,s:DocumentSnapshot,label:string):void{
 if(!e||e.projectId!==s.projectId||e.documentId!==s.documentId||e.revision!==s.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>s.text.length||
 typeof e.excerpt!=="string"||s.text.slice(e.start,e.end)!==e.excerpt)throw new RangeError(label+" no coincide exactamente con el snapshot.");
}
/** Validates explicitly annotated dependency links without parsing or guessing syntax. */
export function auditMultilingualDependencyRelations(input:{
 readonly snapshot:DocumentSnapshot;readonly frames:readonly PredicateFrameAnnotation[];
 readonly relations:readonly PredicateDependencyAnnotation[];
}):MultilingualDependencyRelationReport{
 const s=input?.snapshot,frames=input?.frames,relations=input?.relations;
 if(!s||!Array.isArray(frames)||!Array.isArray(relations))throw new TypeError("Snapshot, marcos y relaciones son obligatorios.");
 auditMultilingualPredicateFrames({snapshots:[s],annotations:frames});
 const frameMap=new Map<string,PredicateFrameAnnotation>();
 for(const frame of frames){
  if(frameMap.has(frame.propositionId))throw new RangeError("propositionId ambiguo: varias anotaciones de marco no pueden resolverse desde una relación que solo identifica propositionId.");
  frameMap.set(frame.propositionId,frame);
 }
 const seen=new Set<string>(),linked=new Set<string>(),unexpressedLinked=new Set<string>(),unknownLinked=new Set<string>();const findings:PredicateDependencyFinding[]=[];
 let active=0,passive=0,middle=0,voiceUnknown=0,syntheticRelations=0,humanAuthoredRelations=0;
 for(const r of relations){
  if(!r||!validId(r.relationId)||seen.has(r.relationId)||!validId(r.propositionId)||!validId(r.participantId)||
   !["subject","direct-object","indirect-object","oblique","passive-agent","predicate-complement","modifier","other"].includes(r.syntacticFunction)||
   !["active","passive","middle","unknown"].includes(r.voice)||
   !["human-authored","synthetic-test"].includes(r.annotationOrigin))throw new TypeError("Relación sintáctica inválida.");
  seen.add(r.relationId);
  const frame=frameMap.get(r.propositionId);
  if(!frame)throw new RangeError("La relación apunta a una proposición sin marco.");
  const participant=frame.participants.find((p: PredicateFrameAnnotation["participants"][number])=>p.participantId===r.participantId);
  if(!participant)throw new RangeError("La relación apunta a un participante inexistente en su marco.");
  if(r.relationEvidence){verify(r.relationEvidence,s,"relationEvidence");if(r.relationEvidence.start<frame.propositionEvidence.start||r.relationEvidence.end>frame.propositionEvidence.end)throw new RangeError("La evidencia de relación debe quedar dentro de la proposición.");}
  if(r.voice==="active")active++;else if(r.voice==="passive")passive++;else if(r.voice==="middle")middle++;else voiceUnknown++;
  if(r.annotationOrigin==="synthetic-test")syntheticRelations++;else humanAuthoredRelations++;
  const participantKey=JSON.stringify([r.propositionId,r.participantId]);
  linked.add(participantKey);
  if(participant.expressionStatus==="not-expressed")unexpressedLinked.add(participantKey);
  if(participant.expressionStatus==="unknown")unknownLinked.add(participantKey);
  findings.push(Object.freeze({...r,predicateEvidence:Object.freeze({...frame.predicateEvidence}),
   ...(participant.evidence?{participantEvidence:Object.freeze({...participant.evidence})}:{}),
   participantRole:participant.role,participantExpressionStatus:participant.expressionStatus,
   relationEvidenceStatus:r.relationEvidence?"verified":"not-supplied"}));
 }
 findings.sort((a,b)=>compareOrdinal(a.propositionId,b.propositionId)||compareOrdinal(a.participantId,b.participantId)||compareOrdinal(a.relationId,b.relationId));
 return Object.freeze({version:MULTILINGUAL_DEPENDENCY_RELATION_AUDIT_VERSION,projectId:s.projectId,documentId:s.documentId,revision:s.revision,language:s.language,
  relations:Object.freeze(findings),counts:Object.freeze({relations:findings.length,participantsLinked:linked.size,
   unexpressedParticipantsLinked:unexpressedLinked.size,
   unknownParticipantsLinked:unknownLinked.size,
   active,passive,middle,voiceUnknown,syntheticRelations,humanAuthoredRelations}),
  limitations:Object.freeze(["Las funciones sintácticas y la voz son anotaciones explícitas, no resultados de un parser automático.",
   "Los roles semánticos y las funciones sintácticas se conservan como dimensiones distintas; no se equiparan sujeto y agente ni objeto y paciente.",
   "Las construcciones pasivas, medias y las relaciones oblicuas dependen del análisis anotado y requieren revisión lingüística por idioma.",
   "La evidencia de relación, si se aporta, se verifica contra el snapshot, pero no prueba por sí sola la relación gramatical.",
   "Una relación a participante no expresado o desconocido conserva esa condición; no crea evidencia textual ni recupera un argumento omitido.",
   "No se infieren concordancia, orden de palabras, voz, diátesis, correferencia, agencia, intención ni causalidad.",
   "Los fixtures sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
