import type { NarrativeStorylineContextReport, StorylineEventNode, StorylineCharacterImpact } from "./narrative-storyline-context.js";
import type { NarrativeReferenceRelationComparisonReport } from "./narrative-reference-relation-comparison.js";
import type { NarrativeReferenceChainCycleAuditReport } from "./narrative-reference-chain-cycle-audit.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_CROSS_DOCUMENT_EVENT_TRACE_VERSION = "0.1.0" as const;
export interface NarrativeCrossDocumentEntityEventContext {
 readonly entityId:string;
 readonly eventIds:readonly string[];
 readonly cooccurringEventIds:readonly string[];
 readonly impactEventIds:readonly string[];
 readonly eventEvidence:readonly TextEvidence[];
 readonly impactIds:readonly string[];
 readonly impactEvidence:readonly TextEvidence[];
 readonly sourceImpactIds:readonly string[];
 readonly targetImpactIds:readonly string[];
}
export interface NarrativeCrossDocumentRelationEventTrace {
 readonly traceId:string;
 readonly entityPair:readonly [string,string];
 readonly claimIds:readonly string[];
 readonly sourceDocumentIds:readonly string[];
 readonly signals:readonly string[];
 readonly leftContext:NarrativeCrossDocumentEntityEventContext;
 readonly rightContext:NarrativeCrossDocumentEntityEventContext;
 readonly sharedEventIds:readonly string[];
 readonly sharedCooccurrenceEventIds:readonly string[];
 readonly interpretation:"cross-document-context-linked-review-required"|"no-event-context-found";
}
export interface NarrativeCrossDocumentCycleEventTrace {
 readonly traceId:string;
 readonly entityIds:readonly string[];
 readonly claimIds:readonly string[];
 readonly eventIds:readonly string[];
 readonly evidence:readonly TextEvidence[];
 readonly interpretation:"structural-cycle-with-event-context-review-required"|"structural-cycle-without-event-context";
}
export interface NarrativeStorylineTemporalTrace {
 readonly relationId:string; readonly fromEventId:string; readonly toEventId:string;
 readonly relation:string; readonly status:"candidate"|"ambiguous"; readonly evidence:TextEvidence;
}
export interface NarrativeStorylineCausalTrace {
 readonly linkId:string; readonly causeEventId:string; readonly effectEventId:string;
 readonly relation:string; readonly status:"supported"|"ambiguous"; readonly evidence:TextEvidence;
}
export interface NarrativeCrossDocumentEventTraceReport {
 readonly version:typeof NARRATIVE_CROSS_DOCUMENT_EVENT_TRACE_VERSION;
 readonly projectId:string;
 readonly relationTraces:readonly NarrativeCrossDocumentRelationEventTrace[];
 readonly cycleTraces:readonly NarrativeCrossDocumentCycleEventTrace[];
 readonly temporalTraces:readonly NarrativeStorylineTemporalTrace[];
 readonly causalTraces:readonly NarrativeStorylineCausalTrace[];
 readonly counts:Readonly<{relationTraces:number;relationTracesWithEventContext:number;cycleTraces:number;cyclesWithEventContext:number;temporalTraces:number;causalTraces:number;uniqueEvents:number;uniqueClaims:number;uniqueImpacts:number}>;
 readonly limitations:readonly string[];
}
function canonicalId(value:unknown):value is string{return typeof value==="string"&&value.length>0&&value.length<=256&&value.trim()===value;}
function canonicalList(values:unknown):values is readonly string[]{return Array.isArray(values)&&values.every(canonicalId)&&new Set(values).size===values.length;}
function validEvidence(e:TextEvidence,projectId:string):boolean {
 return !!e&&e.projectId===projectId&&canonicalId(e.documentId)&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start&&!(e.excerpt.length>0&&e.excerpt.charCodeAt(0)>=0xdc00&&e.excerpt.charCodeAt(0)<=0xdfff)&&!(e.excerpt.length>0&&e.excerpt.charCodeAt(e.excerpt.length-1)>=0xd800&&e.excerpt.charCodeAt(e.excerpt.length-1)<=0xdbff);
}
function contextFor(entityId:string,eventIndex:ReadonlyMap<string,readonly StorylineEventNode[]>,impactIndex:ReadonlyMap<string,readonly StorylineCharacterImpact[]>):NarrativeCrossDocumentEntityEventContext {
 const matchingEvents=[...(eventIndex.get(entityId)??[])].sort((a,b)=>a.eventId.localeCompare(b.eventId));
 const matchingImpacts=[...(impactIndex.get(entityId)??[])].sort((a,b)=>a.impactId.localeCompare(b.impactId));
 return Object.freeze({entityId,eventIds:Object.freeze([...new Set([...matchingEvents.map(e=>e.eventId),...matchingImpacts.map(i=>i.eventId)])].sort()),
  cooccurringEventIds:Object.freeze([...new Set(matchingEvents.map(e=>e.eventId))].sort()),
  impactEventIds:Object.freeze([...new Set(matchingImpacts.map(i=>i.eventId))].sort()),
  eventEvidence:Object.freeze(matchingEvents.map(e=>Object.freeze({...e.evidence}))),
  impactIds:Object.freeze(matchingImpacts.map(i=>i.impactId).sort()),
  impactEvidence:Object.freeze(matchingImpacts.map(i=>Object.freeze({...i.evidence}))),
  sourceImpactIds:Object.freeze(matchingImpacts.filter(i=>i.sourceCharacterId===entityId).map(i=>i.impactId).sort()),
  targetImpactIds:Object.freeze(matchingImpacts.filter(i=>i.targetCharacterId===entityId).map(i=>i.impactId).sort())});
}
/**
 * Enlaza variaciones de relaciones interdocumentales con acontecimientos e impactos
 * donde aparecen exactamente los mismos IDs upstream. No resuelve identidad ni causalidad.
 */
export function traceNarrativeReferenceRelationsAcrossEvents(input:{
 readonly storyline:NarrativeStorylineContextReport;
 readonly relationComparison:NarrativeReferenceRelationComparisonReport;
 readonly cycleAudit:NarrativeReferenceChainCycleAuditReport;
}):NarrativeCrossDocumentEventTraceReport {
 const story=input?.storyline,relations=input?.relationComparison,cycles=input?.cycleAudit;
 if(!story||!relations||!cycles||story.version!=="0.1.0"||relations.version!=="0.1.0"||cycles.version!=="0.1.0"||!Array.isArray(story.events)||!Array.isArray(story.characterImpacts)||!Array.isArray(relations.comparisons)||!Array.isArray(cycles.cycles))throw new TypeError("Se requieren informes compatibles de storyline, relaciones y ciclos.");
 if(!canonicalId(story.projectId)||story.projectId!==relations.projectId||story.projectId!==cycles.projectId)throw new RangeError("Los informes deben pertenecer al mismo proyecto.");
 const eventIds=new Set<string>();
 for(const e of story.events){if(!e||!canonicalId(e.eventId)||eventIds.has(e.eventId)||!validEvidence(e.evidence,story.projectId)||!canonicalList(e.cooccurringEntityIds))throw new TypeError("Evento storyline inválido o duplicado.");eventIds.add(e.eventId);}
 const eventById=new Map(story.events.map((event,index)=>[event.eventId,{event,index}] as const));
 const temporalIds=new Set<string>();
 const temporalTraces:NarrativeStorylineTemporalTrace[]=(story.temporalEdges??[]).map(edge=>{
  if(!edge||!canonicalId(edge.relationId)||temporalIds.has(edge.relationId)||!eventIds.has(edge.fromEventId)||!eventIds.has(edge.toEventId)||edge.fromEventId===edge.toEventId||!canonicalId(edge.relation)||!(edge.status==="candidate"||edge.status==="ambiguous")||!validEvidence(edge.evidence,story.projectId))throw new TypeError("Relación temporal storyline inválida o duplicada.");
  temporalIds.add(edge.relationId);
  return Object.freeze({relationId:edge.relationId,fromEventId:edge.fromEventId,toEventId:edge.toEventId,relation:edge.relation,status:edge.status,evidence:Object.freeze({...edge.evidence})});
 });
 const causalIds=new Set<string>();
 const causalTraces:NarrativeStorylineCausalTrace[]=(story.causalEdges??[]).map(edge=>{
  if(!edge||!canonicalId(edge.linkId)||causalIds.has(edge.linkId)||!eventIds.has(edge.causeEventId)||!eventIds.has(edge.effectEventId)||edge.causeEventId===edge.effectEventId||!canonicalId(edge.relation)||!(edge.status==="supported"||edge.status==="ambiguous")||!validEvidence(edge.evidence,story.projectId))throw new TypeError("Relación causal storyline inválida o duplicada.");
  causalIds.add(edge.linkId);
  return Object.freeze({linkId:edge.linkId,causeEventId:edge.causeEventId,effectEventId:edge.effectEventId,relation:edge.relation,status:edge.status,evidence:Object.freeze({...edge.evidence})});
 });
 const impactIds=new Set<string>();
 const eventsByEntity=new Map<string,StorylineEventNode[]>();
 for(const event of story.events)for(const entityId of new Set<string>(event.cooccurringEntityIds)){const bucket=eventsByEntity.get(entityId)??[];bucket.push(event);eventsByEntity.set(entityId,bucket);}
 const impactsByEntity=new Map<string,StorylineCharacterImpact[]>();
 for(const i of story.characterImpacts){
  if(!i||!canonicalId(i.impactId)||impactIds.has(i.impactId)||!eventIds.has(i.eventId)||
   !canonicalId(i.sourceCharacterId)||!canonicalId(i.targetCharacterId)||!canonicalId(i.impactKind)||
   !canonicalId(i.relation)||!canonicalList(i.parentImpactIds)||
   !(i.status==="supported"||i.status==="ambiguous")||!validEvidence(i.evidence,story.projectId))
   throw new TypeError("Impacto storyline inválido o duplicado.");
  impactIds.add(i.impactId);
  for(const entityId of new Set([i.sourceCharacterId,i.targetCharacterId])){
   const bucket=impactsByEntity.get(entityId)??[];bucket.push(i);impactsByEntity.set(entityId,bucket);
  }
 }
 const contextCache=new Map<string,NarrativeCrossDocumentEntityEventContext>();
 const eventIdSetCache=new Map<string,ReadonlySet<string>>();
 const getEventIdSet=(entityId:string):ReadonlySet<string>=>{
  const cached=eventIdSetCache.get(entityId);
  if(cached)return cached;
  const ids=new Set(getContext(entityId).eventIds);
  eventIdSetCache.set(entityId,ids);
  return ids;
 };
 const getContext=(entityId:string):NarrativeCrossDocumentEntityEventContext=>{
  const cached=contextCache.get(entityId);
  if(cached)return cached;
  const context=contextFor(entityId,eventsByEntity,impactsByEntity);
  contextCache.set(entityId,context);
  return context;
 };
 const relationTraces:NarrativeCrossDocumentRelationEventTrace[]=relations.comparisons.map((item,index)=>{
  if(!item||!Array.isArray(item.entityPair)||item.entityPair.length!==2||!item.entityPair.every(canonicalId)||item.entityPair[0]===item.entityPair[1]||!canonicalList(item.claimIds)||!canonicalList(item.documentIds)||!canonicalList(item.signals))throw new TypeError("Comparación de relación mal formada.");
  const leftContext=getContext(item.entityPair[0]),rightContext=getContext(item.entityPair[1]);
  const rightEventIds=getEventIdSet(item.entityPair[1]);
  const sharedEventIds=leftContext.eventIds.filter(id=>rightEventIds.has(id));
  const rightCooccurrenceIds=new Set(rightContext.cooccurringEventIds);
  const sharedCooccurrenceEventIds=leftContext.cooccurringEventIds.filter(id=>rightCooccurrenceIds.has(id));
  const hasContext=leftContext.eventIds.length+rightContext.eventIds.length>0;
  return Object.freeze({traceId:"cross-event:relation:"+index+":"+item.entityPair.join("::"),entityPair:Object.freeze([...item.entityPair]) as readonly [string,string],claimIds:Object.freeze([...item.claimIds]),sourceDocumentIds:Object.freeze([...item.documentIds]),signals:Object.freeze([...item.signals]),leftContext,rightContext,sharedEventIds:Object.freeze(sharedEventIds),sharedCooccurrenceEventIds:Object.freeze(sharedCooccurrenceEventIds),interpretation:hasContext?"cross-document-context-linked-review-required" as const:"no-event-context-found" as const});
 });
 const cycleTraces:NarrativeCrossDocumentCycleEventTrace[]=cycles.cycles.map((cycle:NarrativeReferenceChainCycleAuditReport["cycles"][number],index:number)=>{
  if(!cycle||!canonicalList(cycle.entityIds)||!canonicalList(cycle.claimIds))throw new TypeError("Ciclo de referencias mal formado.");
  const contexts=cycle.entityIds.map((id:string)=>getContext(id));
  const cycleEventIds=[...new Set(contexts.flatMap((c:NarrativeCrossDocumentEntityEventContext)=>c.eventIds))];
  const cycleEvents=cycleEventIds.map(id=>eventById.get(id)!);
  cycleEvents.sort((a,b)=>a.index-b.index);
  const orderedEventIds=cycleEvents.map(({event})=>event.eventId);
  const evidence=cycleEvents.map(({event})=>Object.freeze({...event.evidence}));
  return Object.freeze({traceId:"cross-event:cycle:"+index+":"+cycle.entityIds.join("::"),entityIds:Object.freeze([...cycle.entityIds]),claimIds:Object.freeze([...cycle.claimIds]),eventIds:Object.freeze(orderedEventIds),evidence:Object.freeze(evidence),interpretation:orderedEventIds.length?"structural-cycle-with-event-context-review-required" as const:"structural-cycle-without-event-context" as const});
 });
 const allEventIds=new Set([...relationTraces.flatMap(t=>[...t.leftContext.eventIds,...t.rightContext.eventIds]),...cycleTraces.flatMap(t=>t.eventIds)]);
 const allClaims=new Set([...relationTraces.flatMap(t=>t.claimIds),...cycleTraces.flatMap(t=>t.claimIds)]);
 const allImpacts=new Set([...relationTraces.flatMap(t=>[...t.leftContext.impactIds,...t.rightContext.impactIds]),...cycleTraces.flatMap(t=>t.entityIds.flatMap(id=>getContext(id).impactIds))]);
 return Object.freeze({version:NARRATIVE_CROSS_DOCUMENT_EVENT_TRACE_VERSION,projectId:story.projectId,relationTraces:Object.freeze(relationTraces),cycleTraces:Object.freeze(cycleTraces),temporalTraces:Object.freeze(temporalTraces),causalTraces:Object.freeze(causalTraces),counts:Object.freeze({relationTraces:relationTraces.length,relationTracesWithEventContext:relationTraces.filter(t=>t.interpretation==="cross-document-context-linked-review-required").length,cycleTraces:cycleTraces.length,cyclesWithEventContext:cycleTraces.filter(t=>t.interpretation==="structural-cycle-with-event-context-review-required").length,temporalTraces:temporalTraces.length,causalTraces:causalTraces.length,uniqueEvents:allEventIds.size,uniqueClaims:allClaims.size,uniqueImpacts:allImpacts.size}),limitations:Object.freeze(["El enlace utiliza coincidencia exacta de IDs upstream entre anotaciones de referencia, participantes de acontecimientos e impactos; no confirma identidad real.", "La coaparición de una entidad en un acontecimiento no asigna papel semántico ni demuestra participación causal.", "Los impactos conservan la dirección source/target anotada, pero esta integración no demuestra que el acontecimiento los haya causado.", "Las aristas temporales y causales se exponen con su dirección y estado upstream; no se recalculan ni se elevan de candidato a hecho probado.", "Un evento compartido por ambos extremos solo indica que ambos IDs aparecen asociados al mismo nodo de evento; no prueba relación entre ellos.", "Los ciclos siguen siendo patrones estructurales y no contradicciones semánticas.", "La ausencia de un evento o impacto en los informes de entrada no demuestra ausencia en el texto.", "La integración no infiere cronología, causalidad, correferencia ni resolución de entidades y requiere revisión humana."])});
}
