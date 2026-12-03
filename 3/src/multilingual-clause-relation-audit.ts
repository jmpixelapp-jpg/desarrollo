import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {scanMultilingualConnectiveCandidates,type ConnectiveCandidate,type ConnectiveCandidateKind} from "./multilingual-connective-candidates.js";
import {auditMultilingualPredicateFrames,type PredicateFrameAnnotation} from "./multilingual-predicate-frame-audit.js";

export const MULTILINGUAL_CLAUSE_RELATION_AUDIT_VERSION="0.1.0" as const;
export const MAX_MULTILINGUAL_CLAUSE_RELATIONS=100_000;
export type ClauseRelationType="coordination"|"subordination"|"relative"|"complement"|"adverbial"|"conditional"|"causal"|"temporal"|"concessive"|"purpose"|"other";
export interface ClauseRelationAnnotation {
 readonly relationId:string;readonly headPropositionId:string;readonly dependentPropositionId:string;
 readonly relationType:ClauseRelationType;readonly connectiveEvidence?:TextEvidence;
 readonly relationEvidence:TextEvidence;readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface ClauseRelationFinding extends ClauseRelationAnnotation {
 readonly headPredicateEvidence:TextEvidence;readonly dependentPredicateEvidence:TextEvidence;
 readonly connectiveEvidenceStatus:"not-supplied"|"verified";
 readonly connectiveCandidateStatus:"not-supplied"|"exact-lexical-candidate"|"overlapping-lexical-candidate"|"no-lexical-candidate";
 readonly connectiveCandidateKinds:readonly ConnectiveCandidateKind[];
}
export interface MultilingualClauseRelationReport {
 readonly version:typeof MULTILINGUAL_CLAUSE_RELATION_AUDIT_VERSION;readonly projectId:string;readonly documentId:string;
 readonly revision:number;readonly language:DocumentSnapshot["language"];readonly relations:readonly ClauseRelationFinding[];
 readonly counts:Readonly<{relations:number;coordination:number;subordination:number;relative:number;complement:number;adverbial:number;conditional:number;causal:number;temporal:number;concessive:number;purpose:number;other:number;syntheticRelations:number;humanAuthoredRelations:number}>;
 readonly limitations:readonly string[];
}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function verify(e:TextEvidence,s:DocumentSnapshot,label:string):void{
 if(!e||e.projectId!==s.projectId||e.documentId!==s.documentId||e.revision!==s.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>s.text.length||
 typeof e.excerpt!=="string"||s.text.slice(e.start,e.end)!==e.excerpt)throw new RangeError(label+" no coincide exactamente con el snapshot.");
}
/** Audits explicitly annotated inter-clausal links; it does not parse clauses. */
export function auditMultilingualClauseRelations(input:{
 readonly snapshot:DocumentSnapshot;readonly frames:readonly PredicateFrameAnnotation[];
 readonly relations:readonly ClauseRelationAnnotation[];
}):MultilingualClauseRelationReport{
 const s=input?.snapshot,frames=input?.frames,relations=input?.relations;
 if(!s||!Array.isArray(frames)||!Array.isArray(relations))throw new TypeError("Snapshot, marcos y relaciones son obligatorios.");
 auditMultilingualPredicateFrames({snapshots:[s],annotations:frames});
 const frameMap=new Map(frames.map(f=>[f.propositionId,f]));
 if(frameMap.size!==frames.length)throw new TypeError("Cada proposición debe tener un marco único.");
 const needsConnectiveAudit=relations.some(r=>r?.connectiveEvidence!==undefined);
 const connectiveCandidates=s.language==="und"||!needsConnectiveAudit?[]:scanMultilingualConnectiveCandidates(s).candidates;
 const maxConnectiveLength=connectiveCandidates.reduce((max,candidate)=>Math.max(max,candidate.evidence.end-candidate.evidence.start),0);
 const lowerBoundCandidateStart=(offset:number):number=>{
  let low=0,high=connectiveCandidates.length;
  while(low<high){const middle=(low+high)>>>1;if(connectiveCandidates[middle]!.evidence.start<offset)low=middle+1;else high=middle;}
  return low;
 };
 const ids=new Set<string>(),findings:ClauseRelationFinding[]=[];
 const counts={coordination:0,subordination:0,relative:0,complement:0,adverbial:0,conditional:0,causal:0,temporal:0,concessive:0,purpose:0,other:0};
 let syntheticRelations=0,humanAuthoredRelations=0;
 for(const r of relations){
  if(findings.length>=MAX_MULTILINGUAL_CLAUSE_RELATIONS)throw new RangeError("La auditoría supera el límite de 100.000 relaciones entre cláusulas.");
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
  let relatedCandidates:ConnectiveCandidate[]=[];
  let exactCandidates:ConnectiveCandidate[]=[];
  if(r.connectiveEvidence){
   const start=r.connectiveEvidence.start,end=r.connectiveEvidence.end;
   const first=lowerBoundCandidateStart(Math.max(0,start-maxConnectiveLength));
   for(let i=first;i<connectiveCandidates.length&&connectiveCandidates[i]!.evidence.start<end;i++){
    const candidate=connectiveCandidates[i]!;
    if(candidate.evidence.end>start)relatedCandidates.push(candidate);
   }
   exactCandidates=relatedCandidates.filter(candidate=>candidate.evidence.start===start&&candidate.evidence.end===end);
  }
  const candidateKinds=[...new Set((exactCandidates.length?exactCandidates:relatedCandidates).map(candidate=>candidate.kind))].sort();
  const connectiveCandidateStatus=!r.connectiveEvidence?"not-supplied":exactCandidates.length?"exact-lexical-candidate":relatedCandidates.length?"overlapping-lexical-candidate":"no-lexical-candidate";
  findings.push(Object.freeze({...r,headPredicateEvidence:Object.freeze({...head.predicateEvidence}),
   dependentPredicateEvidence:Object.freeze({...dependent.predicateEvidence}),
   ...(r.connectiveEvidence?{connectiveEvidence:Object.freeze({...r.connectiveEvidence})}:{}),
   relationEvidence:Object.freeze({...r.relationEvidence}),connectiveEvidenceStatus:r.connectiveEvidence?"verified":"not-supplied",
   connectiveCandidateStatus,connectiveCandidateKinds:Object.freeze(candidateKinds)}));
 }
 return Object.freeze({version:MULTILINGUAL_CLAUSE_RELATION_AUDIT_VERSION,projectId:s.projectId,documentId:s.documentId,
  revision:s.revision,language:s.language,relations:Object.freeze(findings),
  counts:Object.freeze({relations:findings.length,...counts,syntheticRelations,humanAuthoredRelations}),
  limitations:Object.freeze(["Las relaciones entre cláusulas y su dirección son anotaciones explícitas; no se detectan automáticamente.",
   "headPropositionId y dependentPropositionId conservan la dirección anotada, sin afirmar jerarquía universal entre idiomas.",
   "Coordinación, subordinación, relativas y relaciones adverbiales se registran como etiquetas; no se infieren por conectores aislados.",
   "La evidencia exacta verifica fragmentos y revisión, no la corrección del análisis gramatical.",
   "La coincidencia del conector anotado con un candidato léxico solo verifica forma y offsets; no valida la etiqueta de relación ni la lectura contextual.",
   "Las categorías léxicas ambiguas se conservan en connectiveCandidateKinds; una ausencia del inventario no invalida una anotación humana.",
   "No se deducen causalidad, temporalidad, condición, propósito ni concesión del significado del conector; esas etiquetas requieren anotación.",
   "Este módulo no resuelve alcance, correferencia, elipsis, estructura discursiva ni ciclos entre proposiciones.",
   "Los fixtures sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
