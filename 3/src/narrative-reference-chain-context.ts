import type { NarrativeCrossDocumentReferenceContextReport } from "./narrative-cross-document-reference-context.js";
import type { NarrativeIndirectReferenceContinuityReport, NarrativeIndirectReferenceContinuityItem } from "./narrative-indirect-reference-continuity.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_REFERENCE_CHAIN_CONTEXT_VERSION = "0.1.0" as const;
export interface NarrativeReferenceChainLinkedClaim {
 readonly claimId:string;
 readonly annotationId:string;
 readonly relationKind:NarrativeIndirectReferenceContinuityItem["relationKind"];
 readonly annotationStatus:"supported"|"ambiguous";
 readonly resolutionStatus:"not-confirmed";
 readonly matchedEndpoint:"source"|"target";
 readonly matchedEntityId:string;
 readonly matchedDocumentId:string;
 readonly matchedContinuityStatus:"reviewed-continuity"|"identity-conflict"|"unlinked";
 readonly relatedEndpoint:Readonly<{entityId:string;scopedCharacterId:string;documentId:string;revision:number;continuityGroupId:string;continuityStatus:"reviewed-continuity"|"identity-conflict"|"unlinked"}>;
 readonly sourceEvidence:TextEvidence;
 readonly targetEvidence:TextEvidence;
 readonly evidencePairVerified:true;
 readonly evidenceDocumentRelation:"same-document"|"cross-document";
}
export interface NarrativeReferenceChainContextItem {
 readonly findingId:string;
 readonly pronounDocumentId:string;
 readonly candidateEntityId:string;
 readonly candidateContextDocuments:readonly string[];
 readonly linkedIndirectClaims:readonly NarrativeReferenceChainLinkedClaim[];
 readonly relatedDocumentIds:readonly string[];
 readonly chainContextStatus:"no-linked-indirect-claims"|"linked-indirect-claims"|"ambiguous-indirect-claims"|"identity-conflict-context";
 readonly resolutionStatus:"not-confirmed";
}
export interface NarrativeReferenceChainContextReport {
 readonly version:typeof NARRATIVE_REFERENCE_CHAIN_CONTEXT_VERSION;
 readonly projectId:string;
 readonly items:readonly NarrativeReferenceChainContextItem[];
 readonly counts:Readonly<{referenceContexts:number;contextsWithLinkedClaims:number;contextsWithoutLinkedClaims:number;ambiguousLinkedClaims:number;identityConflictContexts:number;linkedClaims:number}>;
 readonly limitations:readonly string[];
}
/**
 * Cruza contexto pronominal/descriptivo con relaciones indirectas previamente anotadas.
 * Solo enlaza por entityId exacto y documento coincidente; no crea aristas ni resuelve cadenas semánticas.
 */
export function buildNarrativeReferenceChainContext(input:{
 readonly referenceContext:NarrativeCrossDocumentReferenceContextReport;
 readonly indirectContinuity:NarrativeIndirectReferenceContinuityReport;
}):NarrativeReferenceChainContextReport {
 if(!input?.referenceContext||!input.indirectContinuity||input.referenceContext.version!=="0.1.0"||input.indirectContinuity.version!=="0.1.0"||input.referenceContext.projectId!==input.indirectContinuity.projectId||!Array.isArray(input.referenceContext.items)||!Array.isArray(input.indirectContinuity.items)) throw new RangeError("Los informes de contexto y relaciones indirectas deben pertenecer al mismo proyecto y compartir versión.");
 const projectId=input.referenceContext.projectId;
 const claimIds=new Set<string>();
 for(const claim of input.indirectContinuity.items){if(!claim||typeof claim.claimId!=="string"||!claim.claimId.trim()||claimIds.has(claim.claimId))throw new RangeError("Afirmación indirecta ausente o duplicada.");claimIds.add(claim.claimId);}
 const findingIds=new Set<string>();let contextsWithLinkedClaims=0,ambiguousLinkedClaims=0,identityConflictContexts=0,linkedClaims=0;
 const claimsByEntity=new Map<string,NarrativeIndirectReferenceContinuityReport["items"][number][]>();
 for(const claim of input.indirectContinuity.items){for(const entityId of new Set([claim.source.entityId,claim.target.entityId])){const bucket=claimsByEntity.get(entityId)??[];bucket.push(claim);claimsByEntity.set(entityId,bucket);}}
 const items=input.referenceContext.items.map(context=>{
  if(!context||typeof context.findingId!=="string"||!context.findingId.trim()||findingIds.has(context.findingId)||context.contextResolutionStatus!=="not-confirmed"||typeof context.candidateEntityId!=="string"||!context.candidateEntityId.trim()||!Array.isArray(context.descriptiveOccurrences)||!Array.isArray(context.pronounOccurrences))throw new TypeError("Contexto de referencia inválido o duplicado.");
  findingIds.add(context.findingId);
  const documentOrder=[context.pronounDocumentId,...context.descriptiveOccurrences.map((o:NarrativeCrossDocumentReferenceContextReport["items"][number]["descriptiveOccurrences"][number])=>o.documentId)];
  const candidateContextDocuments=[...new Set(documentOrder)];
  const docSet=new Set(candidateContextDocuments);
  const linked:NarrativeReferenceChainLinkedClaim[]=[];
  for(const claim of claimsByEntity.get(context.candidateEntityId)??[]){
   const endpoint=claim.source.entityId===context.candidateEntityId?"source":claim.target.entityId===context.candidateEntityId?"target":undefined;
   if(!endpoint)continue;
   const matched=endpoint==="source"?claim.source:claim.target;
   if(!docSet.has(matched.documentId))continue;
   const related=endpoint==="source"?claim.target:claim.source;
   linked.push(Object.freeze({claimId:claim.claimId,annotationId:claim.annotationId,relationKind:claim.relationKind,annotationStatus:claim.annotationStatus,resolutionStatus:"not-confirmed",matchedEndpoint:endpoint,matchedEntityId:matched.entityId,matchedDocumentId:matched.documentId,matchedContinuityStatus:matched.continuityStatus,relatedEndpoint:Object.freeze({...related}),sourceEvidence:Object.freeze({...claim.sourceEvidence}),targetEvidence:Object.freeze({...claim.targetEvidence}),evidencePairVerified:claim.evidencePairVerified,evidenceDocumentRelation:claim.evidenceDocumentRelation}));
  }
  linked.sort((a,b)=>a.claimId.localeCompare(b.claimId));
  const relatedDocumentIds=[...new Set([...candidateContextDocuments,...linked.map(c=>c.relatedEndpoint.documentId)])];
  const ambiguous=linked.some(c=>c.annotationStatus==="ambiguous");
  const conflict=context.identityContextStatus==="identity-conflict"||linked.some(c=>c.relatedEndpoint.continuityStatus==="identity-conflict"||c.matchedContinuityStatus==="identity-conflict");
  if(linked.length)contextsWithLinkedClaims++;
  linkedClaims+=linked.length;
  ambiguousLinkedClaims+=linked.filter(c=>c.annotationStatus==="ambiguous").length;
  if(conflict)identityConflictContexts++;
  const status=conflict?"identity-conflict-context" as const:ambiguous?"ambiguous-indirect-claims" as const:linked.length?"linked-indirect-claims" as const:"no-linked-indirect-claims" as const;
  return Object.freeze({findingId:context.findingId,pronounDocumentId:context.pronounDocumentId,candidateEntityId:context.candidateEntityId,candidateContextDocuments:Object.freeze(candidateContextDocuments),linkedIndirectClaims:Object.freeze(linked),relatedDocumentIds:Object.freeze(relatedDocumentIds),chainContextStatus:status,resolutionStatus:"not-confirmed" as const});
 });
 return Object.freeze({version:NARRATIVE_REFERENCE_CHAIN_CONTEXT_VERSION,projectId,items:Object.freeze(items),counts:Object.freeze({referenceContexts:items.length,contextsWithLinkedClaims,contextsWithoutLinkedClaims:items.length-contextsWithLinkedClaims,ambiguousLinkedClaims,identityConflictContexts,linkedClaims}),limitations:Object.freeze(["El enlace exige igualdad exacta de entityId y coincidencia del documento del extremo con el contexto pronominal o descriptivo.", "Las relaciones se consumen desde anotaciones indirectas upstream; esta capa no descubre ni crea relaciones.", "Cada relación conserva annotationStatus y resolutionStatus not-confirmed; supported no equivale a verdad semántica.", "Los documentos relacionados indican alcance documental de una anotación, no una cadena causal, temporal, posesiva ni de correferencia demostrada.", "Los conflictos de identidad se propagan como advertencia contextual y nunca se resuelven automáticamente.", "Los claims se indexan una sola vez por entityId para evitar volver a recorrer todas las anotaciones por cada contexto.", "No se fusionan entidades, personajes ni grupos de continuidad."])});
}
