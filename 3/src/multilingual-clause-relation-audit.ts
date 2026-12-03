import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {auditMultilingualPredicateFrames,type PredicateFrameAnnotation} from "./multilingual-predicate-frame-audit.js";

export const MULTILINGUAL_CLAUSE_RELATION_AUDIT_VERSION="0.2.0" as const;
export type ClauseRelationType="coordination"|"subordination"|"relative"|"complement"|"adverbial"|"conditional"|"causal"|"temporal"|"concessive"|"purpose"|"other";
export interface ClauseRelationAnnotation {
 readonly relationId:string;readonly headPropositionId:string;readonly dependentPropositionId:string;
 readonly relationType:ClauseRelationType;readonly connectiveEvidence?:TextEvidence;
 readonly relationEvidence:TextEvidence;readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface ClauseRelationFinding extends ClauseRelationAnnotation {
 readonly headPredicateEvidence:TextEvidence;readonly dependentPredicateEvidence:TextEvidence;
 readonly connectiveEvidenceStatus:"not-supplied"|"verified";
}
export interface MultilingualClauseRelationReport {
 readonly version:typeof MULTILINGUAL_CLAUSE_RELATION_AUDIT_VERSION;readonly projectId:string;readonly documentId:string;
 readonly revision:number;readonly language:DocumentSnapshot["language"];readonly relations:readonly ClauseRelationFinding[];
 readonly counts:Readonly<{relations:number;coordination:number;subordination:number;relative:number;complement:number;adverbial:number;conditional:number;causal:number;temporal:number;concessive:number;purpose:number;other:number;syntheticRelations:number;humanAuthoredRelations:number}>;
 readonly limitations:readonly string[];
}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function splitsSurrogatePair(text:string,offset:number):boolean{
 if(offset<=0||offset>=text.length)return false;
 const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);
 return before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff;
}
function verify(e:TextEvidence,s:DocumentSnapshot,label:string):void{
 if(!e||e.projectId!==s.projectId||e.documentId!==s.documentId||e.revision!==s.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>s.text.length||splitsSurrogatePair(s.text,e.start)||splitsSurrogatePair(s.text,e.end)||
 typeof e.excerpt!=="string"||s.text.slice(e.start,e.end)!==e.excerpt)throw new RangeError(label+" no coincide exactamente con el snapshot.");
}
/** Audits explicitly annotated inter-clausal links; it does not parse clauses. */
export function auditMultilingualClauseRelations(input:{
 readonly snapshot:DocumentSnapshot;readonly frames:readonly PredicateFrameAnnotation[];
 readonly relations:readonly ClauseRelationAnnotation[];
}):MultilingualClauseRelationReport{
 const s=input?.snapshot,frames=input?.frames,relations=input?.relations;
 if(!s||!Array.isArray(frames)||!Array.isArray(relations))
  throw new TypeError("Snapshot, marcos y relaciones son obligatorios.");
 if(frames.length>20_000||relations.length>100_000)
  throw new RangeError("El análisis de relaciones supera el límite de 20.000 marcos o 100.000 relaciones.");
 auditMultilingualPredicateFrames({snapshots:[s],annotations:frames});
 const frameMap=new Map(frames.map(f=>[f.propositionId,f]));
 if(frameMap.size!==frames.length)throw new TypeError("Cada proposición debe tener un marco único.");
 const ids=new Set<string>(),findings:ClauseRelationFinding[]=[];
 const counts={coordination:0,subordination:0,relative:0,complement:0,adverbial:0,conditional:0,causal:0,temporal:0,concessive:0,purpose:0,other:0};
 let syntheticRelations=0,humanAuthoredRelations=0;
 for(const r of relations){
  if(!r||!validId(r.relationId)||ids.has(r.relationId)||!validId(r.headPropositionId)||!validId(r.dependentPropositionId)||
   r.headPropositionId===r.dependentPropositionId||!Object.hasOwn(counts,r.relationType)||
   !["human-authored","synthetic-test"].includes(r.annotationOrigin))throw new TypeError("Relación entre cláusulas inválida.");
  ids.add(r.relationId);
  const head=frameMap.get(r.headPropositionId),dependent=frameMap.get(r.dependentPropositionId);
  if(!head||!dependent)throw new RangeError("La relación referencia una proposición sin marco.");
  verify(r.relationEvidence,s,"relationEvidence");
  if(head.propositionEvidence.start<r.relationEvidence.start||head.propositionEvidence.end>r.relationEvidence.end||dependent.propositionEvidence.start<r.relationEvidence.start||dependent.propositionEvidence.end>r.relationEvidence.end)
   throw new RangeError("La evidencia de relación debe abarcar las dos proposiciones relacionadas completas.");
  if(r.connectiveEvidence){verify(r.connectiveEvidence,s,"connectiveEvidence");
   if(r.connectiveEvidence.start<r.relationEvidence.start||r.connectiveEvidence.end>r.relationEvidence.end)
    throw new RangeError("El conector debe quedar dentro de la evidencia de relación.");}
  const relationType=r.relationType as ClauseRelationType;
  counts[relationType]++;
  if(r.annotationOrigin==="synthetic-test")syntheticRelations++;else humanAuthoredRelations++;
  findings.push(Object.freeze({...r,headPredicateEvidence:Object.freeze({...head.predicateEvidence}),
   dependentPredicateEvidence:Object.freeze({...dependent.predicateEvidence}),
   ...(r.connectiveEvidence?{connectiveEvidence:Object.freeze({...r.connectiveEvidence})}:{}),
   relationEvidence:Object.freeze({...r.relationEvidence}),connectiveEvidenceStatus:r.connectiveEvidence?"verified":"not-supplied"}));
 }
 return Object.freeze({version:MULTILINGUAL_CLAUSE_RELATION_AUDIT_VERSION,projectId:s.projectId,documentId:s.documentId,
  revision:s.revision,language:s.language,relations:Object.freeze(findings),
  counts:Object.freeze({relations:findings.length,...counts,syntheticRelations,humanAuthoredRelations}),
  limitations:Object.freeze(["Las relaciones entre cláusulas y su dirección son anotaciones explícitas; no se detectan automáticamente.",
   "headPropositionId y dependentPropositionId conservan la dirección anotada, sin afirmar jerarquía universal entre idiomas.",
   "Coordinación, subordinación, relativas y relaciones adverbiales se registran como etiquetas; no se infieren por conectores aislados.",
   "La evidencia exacta verifica fragmentos y revisión, no la corrección del análisis gramatical.",
   "No se deducen causalidad, temporalidad, condición, propósito ni concesión del significado del conector; esas etiquetas requieren anotación.",
   "Este módulo no resuelve alcance, correferencia, elipsis, estructura discursiva ni ciclos entre proposiciones.",
   "Los fixtures sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
