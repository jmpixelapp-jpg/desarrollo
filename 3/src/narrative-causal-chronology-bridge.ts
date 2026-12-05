import type { NarrativeWorkChronologySynthesisReport } from "./narrative-work-chronology-synthesis.js";
import type { NarrativeCrossDocumentCausalLinksReport } from "./narrative-cross-document-causal-links.js";

export const NARRATIVE_CAUSAL_CHRONOLOGY_BRIDGE_VERSION="0.1.0" as const;
export interface NarrativeCausalChronologyLink {
 readonly linkId:string;readonly causeEventId:string;readonly effectEventId:string;
 readonly causeDocumentId:string;readonly effectDocumentId:string;readonly causalRelation:string;
 readonly causalStatus:"supported"|"ambiguous";
 readonly temporalRelationIds:readonly string[];
 readonly temporalDirection:"cause-before-effect"|"effect-before-cause"|"both-directions"|"no-direct-order";
 readonly temporalStatuses:readonly ("candidate"|"ambiguous")[];
 readonly assessment:"temporally-compatible-annotation"|"temporal-conflict-review"|"temporal-order-unresolved"|"correlation-not-causation";
}
export interface NarrativeCausalChronologyBridgeReport {
 readonly version:typeof NARRATIVE_CAUSAL_CHRONOLOGY_BRIDGE_VERSION;readonly projectId:string;
 readonly links:readonly NarrativeCausalChronologyLink[];
 readonly counts:Readonly<{links:number;temporallyCompatible:number;temporalConflicts:number;unresolvedTemporalOrder:number;correlations:number;ambiguousCausalAnnotations:number;linksWithTemporalEvidence:number}>;
 readonly limitations:readonly string[];
}
/** Cross-checks explicit causal annotations against direct temporal annotations without deriving causality from time. */
export function buildNarrativeCausalChronologyBridge(input:{
 readonly chronology:NarrativeWorkChronologySynthesisReport;
 readonly causalLinks:NarrativeCrossDocumentCausalLinksReport;
}):NarrativeCausalChronologyBridgeReport {
 const chronology=input?.chronology,causal=input?.causalLinks;
 if(!chronology||chronology.version!=="0.1.0"||!Array.isArray(chronology.eventIndex)||!Array.isArray(chronology.edges)||
 !causal||causal.version!=="0.1.0"||!Array.isArray(causal.links))throw new TypeError("Se requieren cronología y vínculos causales compatibles.");
 if(!chronology.projectId||chronology.projectId!==causal.projectId)throw new RangeError("Los informes pertenecen a proyectos distintos.");
 const eventDocs=new Map(chronology.eventIndex.map(e=>[e.eventId,e.documentId]));
 if(eventDocs.size!==chronology.eventIndex.length)throw new RangeError("eventId duplicado en cronología.");
 const temporalIds=new Set<string>();
 const beforeCauseToEffect:string[]=[],beforeEffectToCause:string[]=[],statusesByPair=new Map<string,("candidate"|"ambiguous")[]>();
 const direct=new Map<string,string[]>();
 for(const edge of chronology.edges){
  if(temporalIds.has(edge.relationId))throw new RangeError("relationId temporal duplicado.");
  temporalIds.add(edge.relationId);
  if(!eventDocs.has(edge.fromEventId)||!eventDocs.has(edge.toEventId)||eventDocs.get(edge.fromEventId)!==edge.fromDocumentId||eventDocs.get(edge.toEventId)!==edge.toDocumentId)
   throw new RangeError("Relación temporal con extremos/documentos inconsistentes.");
  if(edge.relation!=="before"&&edge.relation!=="after")continue;
  const from=edge.relation==="before"?edge.fromEventId:edge.toEventId;
  const to=edge.relation==="before"?edge.toEventId:edge.fromEventId;
  const key=from+"\u0000"+to;
  direct.set(key,[...(direct.get(key)??[]),edge.relationId]);
  statusesByPair.set(key,[...(statusesByPair.get(key)??[]),edge.status]);
 }
 const seen=new Set<string>();
 const links=NarrativeLinks();
 function NarrativeLinks():NarrativeCausalChronologyLink[]{
  return causal.links.map(link=>{
   if(seen.has(link.linkId))throw new RangeError("linkId causal duplicado.");seen.add(link.linkId);
   const causeDoc=eventDocs.get(link.causeEventId),effectDoc=eventDocs.get(link.effectEventId);
   if(causeDoc===undefined||effectDoc===undefined)throw new RangeError("Vínculo causal apunta a evento ausente de cronología.");
   if(causeDoc!==link.causeEventEvidence.documentId||effectDoc!==link.effectEventEvidence.documentId)throw new RangeError("Los documentos causales no coinciden con el índice cronológico.");
   if(causeDoc===effectDoc)throw new RangeError("El puente interdocumental recibió un vínculo intradocumental.");
   const forwardKey=link.causeEventId+"\u0000"+link.effectEventId,reverseKey=link.effectEventId+"\u0000"+link.causeEventId;
   const forward=direct.get(forwardKey)??[],reverse=direct.get(reverseKey)??[];
   const temporalRelationIds=[...new Set([...forward,...reverse])].sort();
   const temporalStatuses=temporalRelationIds.flatMap(id=>{
    const edge=chronology.edges.find(x=>x.relationId===id);return edge?[edge.status]:[];
   });
   const temporalDirection=forward.length&&reverse.length?"both-directions" as const:forward.length?"cause-before-effect" as const:reverse.length?"effect-before-cause" as const:"no-direct-order" as const;
   const assessment=link.relation==="correlates-with"?"correlation-not-causation" as const:
    temporalDirection==="effect-before-cause"||temporalDirection==="both-directions"?"temporal-conflict-review" as const:
    temporalDirection==="cause-before-effect"?"temporally-compatible-annotation" as const:"temporal-order-unresolved" as const;
   return Object.freeze({linkId:link.linkId,causeEventId:link.causeEventId,effectEventId:link.effectEventId,causeDocumentId:causeDoc,effectDocumentId:effectDoc,
    causalRelation:link.relation,causalStatus:link.status,temporalRelationIds:Object.freeze(temporalRelationIds),temporalDirection,
    temporalStatuses:Object.freeze(temporalStatuses),assessment});
  }).sort((a,b)=>a.linkId.localeCompare(b.linkId));
 }
 return Object.freeze({version:NARRATIVE_CAUSAL_CHRONOLOGY_BRIDGE_VERSION,projectId:chronology.projectId,links:Object.freeze(links),
  counts:Object.freeze({links:links.length,temporallyCompatible:links.filter(x=>x.assessment==="temporally-compatible-annotation").length,
   temporalConflicts:links.filter(x=>x.assessment==="temporal-conflict-review").length,
   unresolvedTemporalOrder:links.filter(x=>x.assessment==="temporal-order-unresolved").length,
   correlations:links.filter(x=>x.assessment==="correlation-not-causation").length,
   ambiguousCausalAnnotations:links.filter(x=>x.causalStatus==="ambiguous").length,
   linksWithTemporalEvidence:links.filter(x=>x.temporalRelationIds.length>0).length}),
  limitations:Object.freeze(["El puente solo compara relaciones temporales directas; no calcula ni presume precedencia transitiva.","Una precedencia temporal compatible no demuestra causalidad; solo indica ausencia de conflicto temporal directo anotado.","Una precedencia inversa o bidireccional genera revisión y no invalida automáticamente el vínculo causal.","La ausencia de orden temporal directo se informa como no resuelta, nunca como contradicción.","Las correlaciones permanecen separadas de las relaciones causales.","Los estados candidate y ambiguous de cronología se conservan y no se convierten en hechos confirmados."])});
}
