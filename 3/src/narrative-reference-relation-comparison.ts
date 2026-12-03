import type { NarrativeReferenceChainContextReport, NarrativeReferenceChainLinkedClaim } from "./narrative-reference-chain-context.js";

export const NARRATIVE_REFERENCE_RELATION_COMPARISON_VERSION = "0.1.0" as const;
export type NarrativeReferenceRelationSignalKind = "relation-kind-variation"|"opposite-direction-annotations"|"annotation-status-variation"|"endpoint-binding-variation";
export interface NarrativeReferenceRelationComparison {
 readonly entityPair:readonly [string,string];
 readonly claimIds:readonly string[];
 readonly documentIds:readonly string[];
 readonly relationKinds:readonly string[];
 readonly directions:readonly ("forward"|"reverse")[];
 readonly annotationStatuses:readonly ("supported"|"ambiguous")[];
 readonly signals:readonly NarrativeReferenceRelationSignalKind[];
 readonly reviewStatus:"annotation-variation-requires-review-not-proven-contradiction";
}
export interface NarrativeReferenceRelationComparisonReport {
 readonly version:typeof NARRATIVE_REFERENCE_RELATION_COMPARISON_VERSION;
 readonly projectId:string;
 readonly comparisons:readonly NarrativeReferenceRelationComparison[];
 readonly counts:Readonly<{contexts:number;uniqueClaims:number;entityPairs:number;pairsWithSignals:number;relationKindVariations:number;oppositeDirectionPairs:number;annotationStatusVariations:number;endpointBindingVariations:number}>;
 readonly limitations:readonly string[];
}
interface NormalizedClaim {claim:NarrativeReferenceChainLinkedClaim;sourceId:string;targetId:string;sourceDocumentId:string;targetDocumentId:string;sourceContinuityStatus:"reviewed-continuity"|"identity-conflict"|"unlinked";targetContinuityStatus:"reviewed-continuity"|"identity-conflict"|"unlinked";}
function normalize(c:NarrativeReferenceChainLinkedClaim):NormalizedClaim {
 const matchedIsSource=c.matchedEndpoint==="source";
 return {claim:c,sourceId:matchedIsSource?c.matchedEntityId:c.relatedEndpoint.entityId,targetId:matchedIsSource?c.relatedEndpoint.entityId:c.matchedEntityId,sourceDocumentId:matchedIsSource?c.matchedDocumentId:c.relatedEndpoint.documentId,targetDocumentId:matchedIsSource?c.relatedEndpoint.documentId:c.matchedDocumentId,sourceContinuityStatus:matchedIsSource?c.matchedContinuityStatus:c.relatedEndpoint.continuityStatus,targetContinuityStatus:matchedIsSource?c.relatedEndpoint.continuityStatus:c.matchedContinuityStatus};
}
function validateLinkedClaim(raw:NarrativeReferenceChainLinkedClaim,projectId:string):void {
 if(!raw||typeof raw.claimId!=="string"||!raw.claimId.trim()||raw.resolutionStatus!=="not-confirmed"||raw.evidencePairVerified!==true||!["source","target"].includes(raw.matchedEndpoint)||!["supported","ambiguous"].includes(raw.annotationStatus)||!raw.relatedEndpoint||!raw.sourceEvidence||!raw.targetEvidence)throw new TypeError("Afirmación enlazada inválida.");
 const source=raw.matchedEndpoint==="source"?{id:raw.matchedEntityId,documentId:raw.matchedDocumentId,revision:undefined as number|undefined}:{id:raw.relatedEndpoint.entityId,documentId:raw.relatedEndpoint.documentId,revision:raw.relatedEndpoint.revision};
 const target=raw.matchedEndpoint==="target"?{id:raw.matchedEntityId,documentId:raw.matchedDocumentId,revision:undefined as number|undefined}:{id:raw.relatedEndpoint.entityId,documentId:raw.relatedEndpoint.documentId,revision:raw.relatedEndpoint.revision};
 const validEvidence=(e:typeof raw.sourceEvidence,documentId:string,revision?:number)=>e.projectId===projectId&&e.documentId===documentId&&(revision===undefined||e.revision===revision)&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start;
 if(!source.id||!target.id||source.id===target.id||!validEvidence(raw.sourceEvidence,source.documentId,source.revision)||!validEvidence(raw.targetEvidence,target.documentId,target.revision)||raw.evidenceDocumentRelation!==(source.documentId===target.documentId?"same-document":"cross-document"))throw new TypeError("La evidencia de extremos no coincide con el proyecto o los documentos declarados.");
}
function signature(c:NormalizedClaim):string {
 return JSON.stringify([c.sourceId,c.targetId,c.sourceDocumentId,c.targetDocumentId,c.claim.relationKind,c.claim.annotationStatus,c.sourceContinuityStatus,c.targetContinuityStatus,c.claim.relatedEndpoint.scopedCharacterId,c.claim.relatedEndpoint.continuityGroupId]);
}
/**
 * Compara anotaciones de una misma pareja de entidades sin imponer orden temporal ni semántica.
 * Variaciones de tipo, dirección o estado son señales para revisión, no contradicciones demostradas.
 */
export function compareNarrativeReferenceRelations(input:{readonly chains:NarrativeReferenceChainContextReport}):NarrativeReferenceRelationComparisonReport {
 const report=input?.chains;
 if(!report||report.version!=="0.1.0"||!Array.isArray(report.items)||typeof report.projectId!=="string"||!report.projectId.trim())throw new TypeError("Se requiere un informe de cadenas válido.");
 const unique=new Map<string,NormalizedClaim>();
 for(const item of report.items){
  if(!item||item.resolutionStatus!=="not-confirmed"||!Array.isArray(item.linkedIndirectClaims))throw new TypeError("Contexto de cadena inválido.");
  for(const raw of item.linkedIndirectClaims){
   validateLinkedClaim(raw,report.projectId);
   const current=normalize(raw),previous=unique.get(raw.claimId);
   if(previous&&(signature(previous)!==signature(current)||JSON.stringify(previous.claim)!==JSON.stringify(raw)))throw new RangeError("Un claimId aparece con evidencia, anotaciones o extremos incompatibles.");
   unique.set(raw.claimId,current);
  }
 }
 const pairs=new Map<string,{low:string;high:string;claims:NormalizedClaim[]}>();
 for(const c of unique.values()){
  const low=c.sourceId<c.targetId?c.sourceId:c.targetId,high=c.sourceId<c.targetId?c.targetId:c.sourceId,key=JSON.stringify([low,high]);
  const p=pairs.get(key)??{low,high,claims:[]};p.claims.push(c);pairs.set(key,p);
 }
 let relationKindVariations=0,oppositeDirectionPairs=0,annotationStatusVariations=0,endpointBindingVariations=0;
 const comparisons:NarrativeReferenceRelationComparison[]=[];
 for(const p of pairs.values()){
  const claims=p.claims.sort((a,b)=>a.claim.claimId.localeCompare(b.claim.claimId));
  const kinds=[...new Set(claims.map(c=>c.claim.relationKind))].sort();
  const directions=[...new Set(claims.map(c=>c.sourceId===p.low?"forward" as const:"reverse" as const))].sort();
  const statuses=[...new Set(claims.map(c=>c.claim.annotationStatus))].sort();
  const bindingByEntity=new Map<string,Set<string>>();
  for(const c of claims){for(const [id,status] of [[c.sourceId,c.sourceContinuityStatus],[c.targetId,c.targetContinuityStatus]] as const){const set=bindingByEntity.get(id)??new Set<string>();set.add(status);bindingByEntity.set(id,set);}}
  const bindingVariation=[...bindingByEntity.values()].some(s=>s.size>1);
  const signals:NarrativeReferenceRelationSignalKind[]=[];
  if(kinds.length>1){signals.push("relation-kind-variation");relationKindVariations++;}
  if(directions.length>1){signals.push("opposite-direction-annotations");oppositeDirectionPairs++;}
  if(statuses.length>1){signals.push("annotation-status-variation");annotationStatusVariations++;}
  if(bindingVariation){signals.push("endpoint-binding-variation");endpointBindingVariations++;}
  if(signals.length)comparisons.push(Object.freeze({entityPair:Object.freeze([p.low,p.high]) as readonly [string,string],claimIds:Object.freeze(claims.map(c=>c.claim.claimId)),documentIds:Object.freeze([...new Set(claims.flatMap(c=>[c.sourceDocumentId,c.targetDocumentId]))].sort()),relationKinds:Object.freeze(kinds),directions:Object.freeze(directions),annotationStatuses:Object.freeze(statuses),signals:Object.freeze(signals),reviewStatus:"annotation-variation-requires-review-not-proven-contradiction"}));
 }
 comparisons.sort((a,b)=>a.entityPair[0].localeCompare(b.entityPair[0])||a.entityPair[1].localeCompare(b.entityPair[1]));
 return Object.freeze({version:NARRATIVE_REFERENCE_RELATION_COMPARISON_VERSION,projectId:report.projectId,comparisons:Object.freeze(comparisons),counts:Object.freeze({contexts:report.items.length,uniqueClaims:unique.size,entityPairs:pairs.size,pairsWithSignals:comparisons.length,relationKindVariations,oppositeDirectionPairs,annotationStatusVariations,endpointBindingVariations}),limitations:Object.freeze(["La comparación agrupa anotaciones por pareja no ordenada de entityId; no demuestra que hablen del mismo hecho o sentido.", "No se infiere cronología: los documentos y revisiones no se tratan como una secuencia temporal global.", "Cambios de tipo, dirección o estado son diferencias de anotación para revisión, no contradicciones semánticas demostradas.", "No se fusionan entidades, no se resuelven referencias y no se altera el estado not-confirmed.", "Los datos repetidos por varios contextos se deduplican por claimId; el mismo ID con firma incompatible provoca error."])});
}
