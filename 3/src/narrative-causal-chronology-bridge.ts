import type { NarrativeWorkChronologySynthesisReport } from "./narrative-work-chronology-synthesis.js";
import type { NarrativeCrossDocumentCausalLinksReport } from "./narrative-cross-document-causal-links.js";

export const NARRATIVE_CAUSAL_CHRONOLOGY_BRIDGE_VERSION="0.1.0" as const;

function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;}
export interface NarrativeCausalChronologyLink {
 readonly linkId:string;readonly causeEventId:string;readonly effectEventId:string;
 readonly causeDocumentId:string;readonly effectDocumentId:string;readonly causalRelation:string;
 readonly causalStatus:"supported"|"ambiguous";
 readonly temporalRelationIds:readonly string[];
 readonly temporalDirection:"cause-before-effect"|"effect-before-cause"|"both-directions"|"no-direct-order";
 readonly temporalStatuses:readonly ("candidate"|"ambiguous")[];
 readonly temporalPathScope:"direct"|"transitive"|"mixed"|"none";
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
 const direct=new Map<string,string[]>();
 const outgoing=new Map<string,{to:string;id:string}[]>();
 const temporalById=new Map(chronology.edges.map(edge=>[edge.relationId,edge]));
 for(const edge of chronology.edges){
  if(temporalIds.has(edge.relationId))throw new RangeError("relationId temporal duplicado.");
  temporalIds.add(edge.relationId);
  if(!eventDocs.has(edge.fromEventId)||!eventDocs.has(edge.toEventId)||eventDocs.get(edge.fromEventId)!==edge.fromDocumentId||eventDocs.get(edge.toEventId)!==edge.toDocumentId)
   throw new RangeError("Relación temporal con extremos/documentos inconsistentes.");
  if(edge.relation!=="before"&&edge.relation!=="after")continue;
  const from=edge.relation==="before"?edge.fromEventId:edge.toEventId;
  const to=edge.relation==="before"?edge.toEventId:edge.fromEventId;
  const key=JSON.stringify([from,to]);
  direct.set(key,[...(direct.get(key)??[]),edge.relationId]);
  outgoing.set(from,[...(outgoing.get(from)??[]),{to,id:edge.relationId}]);
 }
 for(const list of outgoing.values())list.sort((a,b)=>compareOrdinal(a.id,b.id)||compareOrdinal(a.to,b.to));
 const precedencePath=(start:string,target:string):string[]|undefined=>{
  if(start===target)return [];
  const queue=[start],previous=new Map<string,{eventId:string;relationId:string}>();
  const visited=new Set([start]);
  for(let cursor=0;cursor<queue.length;cursor++){
   const current=queue[cursor]!;
   for(const edge of outgoing.get(current)??[]){
    if(visited.has(edge.to))continue;
    visited.add(edge.to);previous.set(edge.to,{eventId:current,relationId:edge.id});
    if(edge.to===target){const path:string[]=[];let at=target;while(at!==start){const step=previous.get(at)!;path.push(step.relationId);at=step.eventId;}return path.reverse();}
    queue.push(edge.to);
   }
  }
  return undefined;
 };
 const seen=new Set<string>();
 const links=NarrativeLinks();
 function NarrativeLinks():NarrativeCausalChronologyLink[]{
  return causal.links.map(link=>{
   if(seen.has(link.linkId))throw new RangeError("linkId causal duplicado.");seen.add(link.linkId);
   const causeDoc=eventDocs.get(link.causeEventId),effectDoc=eventDocs.get(link.effectEventId);
   if(causeDoc===undefined||effectDoc===undefined)throw new RangeError("Vínculo causal apunta a evento ausente de cronología.");
   if(causeDoc!==link.causeEventEvidence.documentId||effectDoc!==link.effectEventEvidence.documentId)throw new RangeError("Los documentos causales no coinciden con el índice cronológico.");
   if(causeDoc===effectDoc)throw new RangeError("El puente interdocumental recibió un vínculo intradocumental.");
   const forwardKey=JSON.stringify([link.causeEventId,link.effectEventId]),reverseKey=JSON.stringify([link.effectEventId,link.causeEventId]);
   const forwardDirect=direct.get(forwardKey)??[],reverseDirect=direct.get(reverseKey)??[];
   const forwardPath=forwardDirect.length?[...forwardDirect]:precedencePath(link.causeEventId,link.effectEventId)??[];
   const reversePath=reverseDirect.length?[...reverseDirect]:precedencePath(link.effectEventId,link.causeEventId)??[];
   const forward=forwardPath.length?forwardPath:undefined,reverse=reversePath.length?reversePath:undefined;
   const temporalRelationIds=[...new Set([...(forward??[]),...(reverse??[])])].sort();
   const temporalStatuses=temporalRelationIds.map(id=>temporalById.get(id)!.status);
   const temporalDirection=forward&&reverse?"both-directions" as const:forward?"cause-before-effect" as const:reverse?"effect-before-cause" as const:"no-direct-order" as const;
   const scopes=[...(forward?[forwardDirect.length?"direct":"transitive"]:[]),...(reverse?[reverseDirect.length?"direct":"transitive"]:[])];
   const temporalPathScope=scopes.length===0?"none" as const:scopes.length===2&&scopes[0]!==scopes[1]?"mixed" as const:scopes[0] as "direct"|"transitive";
   const assessment=link.relation==="correlates-with"?"correlation-not-causation" as const:
    temporalDirection==="effect-before-cause"||temporalDirection==="both-directions"?"temporal-conflict-review" as const:
    temporalDirection==="cause-before-effect"?"temporally-compatible-annotation" as const:"temporal-order-unresolved" as const;
   return Object.freeze({linkId:link.linkId,causeEventId:link.causeEventId,effectEventId:link.effectEventId,causeDocumentId:causeDoc,effectDocumentId:effectDoc,
    causalRelation:link.relation,causalStatus:link.status,temporalRelationIds:Object.freeze(temporalRelationIds),temporalDirection,
    temporalStatuses:Object.freeze(temporalStatuses),temporalPathScope,assessment});
  }).sort((a,b)=>compareOrdinal(a.linkId,b.linkId));
 }
 return Object.freeze({version:NARRATIVE_CAUSAL_CHRONOLOGY_BRIDGE_VERSION,projectId:chronology.projectId,links:Object.freeze(links),
  counts:Object.freeze({links:links.length,temporallyCompatible:links.filter(x=>x.assessment==="temporally-compatible-annotation").length,
   temporalConflicts:links.filter(x=>x.assessment==="temporal-conflict-review").length,
   unresolvedTemporalOrder:links.filter(x=>x.assessment==="temporal-order-unresolved").length,
   correlations:links.filter(x=>x.assessment==="correlation-not-causation").length,
   ambiguousCausalAnnotations:links.filter(x=>x.causalStatus==="ambiguous").length,
   linksWithTemporalEvidence:links.filter(x=>x.temporalRelationIds.length>0).length}),
  limitations:Object.freeze(["El puente calcula caminos transitivos únicamente sobre anotaciones explícitas before/after; no usa el orden editorial ni inventa aristas.",\n  "Cuando existen varios caminos transitivos en una misma dirección, conserva el camino mínimo determinista según relationId; no afirma haber enumerado todas las rutas alternativas.","Una precedencia temporal compatible no demuestra causalidad; solo indica que las anotaciones temporales disponibles no contradicen el sentido del vínculo.","Una precedencia inversa o bidireccional genera revisión y no invalida automáticamente el vínculo causal.","La ausencia de orden temporal directo se informa como no resuelta, nunca como contradicción.","Las correlaciones permanecen separadas de las relaciones causales.","Los estados candidate y ambiguous de cronología se conservan y no se convierten en hechos confirmados."])});
}
