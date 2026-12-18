import type { NarrativeWorkChronologySynthesisReport } from "./narrative-work-chronology-synthesis.js";
import type { NarrativeKnowledgeChronologyBridgeReport } from "./narrative-knowledge-chronology-bridge.js";
import type { NarrativeCharacterStateChronologyBridgeReport } from "./narrative-character-state-chronology-bridge.js";
import type { NarrativeGlobalEpistemicCoherenceReport } from "./narrative-global-epistemic-coherence.js";
import type { NarrativeCausalChronologyBridgeReport } from "./narrative-causal-chronology-bridge.js";
import type { NarrativeGlobalReferenceCoherenceReport } from "./narrative-global-reference-coherence.js";
import type { NarrativeEventConsequenceBridgeReport } from "./narrative-event-consequence-bridge.js";
import type { NarrativeCrossDocumentCharacterEvolutionReport } from "./narrative-cross-document-character-evolution.js";
import type { NarrativeReferenceChainContextReport } from "./narrative-reference-chain-context.js";
import type { NarrativeEventInterpretationSynthesisReport } from "./narrative-event-interpretation-synthesis.js";
import type { CrossDocumentTemporalAuditReport } from "./narrative-cross-document-temporal-audit.js";
import type { NarrativeCrossDocumentEventTraceReport } from "./narrative-cross-document-event-trace.js";
import type { NarrativeEventEpistemicBridgeReport } from "./narrative-event-epistemic-bridge.js";

function compareOrdinal(left:string,right:string):number{return left<right?-1:left>right?1:0;}
function findExplicitPrecedencePath(edges:readonly {readonly relationId:string;readonly fromEventId?:string;readonly toEventId?:string;readonly relation?:string}[],fromEventId:string,toEventId:string,eventIds:ReadonlySet<string>):string[]|undefined{
 if(fromEventId===toEventId)return undefined;
 const outgoing=new Map<string,{to:string;relationId:string}[]>();
 for(const edge of edges){
  if(typeof edge.fromEventId!=="string"||typeof edge.toEventId!=="string"||!eventIds.has(edge.fromEventId)||!eventIds.has(edge.toEventId))continue;
  if(edge.relation!=="before"&&edge.relation!=="after")continue;
  const from=edge.relation==="before"?edge.fromEventId:edge.toEventId;
  const to=edge.relation==="before"?edge.toEventId:edge.fromEventId;
  const list=outgoing.get(from)??[];list.push({to,relationId:edge.relationId});outgoing.set(from,list);
 }
 for(const list of outgoing.values())list.sort((a,b)=>compareOrdinal(a.relationId,b.relationId)||compareOrdinal(a.to,b.to));
 const queue:[string,string[]][]=[[fromEventId,[]]],visited=new Set([fromEventId]);
 for(let cursor=0;cursor<queue.length;cursor++){
  const [current,path]=queue[cursor]!;
  for(const edge of outgoing.get(current)??[]){
   if(visited.has(edge.to))continue;
   const next=[...path,edge.relationId];
   if(edge.to===toEventId)return next;
   visited.add(edge.to);queue.push([edge.to,next]);
  }
 }
 return undefined;
}

export const NARRATIVE_PROJECT_CONTINUITY_SYNTHESIS_VERSION="0.1.0" as const;
export interface NarrativeProjectContinuitySynthesisReport {
 readonly version:typeof NARRATIVE_PROJECT_CONTINUITY_SYNTHESIS_VERSION;
 readonly projectId:string;
 readonly chronology:NarrativeWorkChronologySynthesisReport;
 readonly knowledgeChronology:NarrativeKnowledgeChronologyBridgeReport;
 readonly characterStateChronology:NarrativeCharacterStateChronologyBridgeReport;
 readonly epistemicCoherence:NarrativeGlobalEpistemicCoherenceReport;
 readonly causalChronology?:NarrativeCausalChronologyBridgeReport;
 readonly referenceCoherence?:NarrativeGlobalReferenceCoherenceReport;
 readonly eventConsequences?:NarrativeEventConsequenceBridgeReport;
 readonly characterEvolution?:NarrativeCrossDocumentCharacterEvolutionReport;
 readonly referenceChainContext?:NarrativeReferenceChainContextReport;
 readonly eventInterpretation?:NarrativeEventInterpretationSynthesisReport;
 readonly crossDocumentTemporalAudit?:CrossDocumentTemporalAuditReport;
 readonly crossDocumentEventTrace?:NarrativeCrossDocumentEventTraceReport;
 readonly eventEpistemicBridge?:NarrativeEventEpistemicBridgeReport;
 readonly counts:Readonly<{
  events:number;temporalRelations:number;precedenceCycles:number;
  knowledgeEntries:number;knowledgeEntriesLinkedToEvents:number;knowledgeEntriesWithoutEvent:number;
  characterStateFacets:number;characterStateFacetsLinkedToEvents:number;characterStateFacetsWithoutEvent:number;
  epistemicSignals:number;epistemicSignalsRequiringReview:number;epistemicSignalsNotComparable:number;
  temporalRelationsTouchingKnowledgeOrState:number;
  crossDocumentCausalLinks:number;causalTemporalConflicts:number;causalTemporalOrdersUnresolved:number;causalTemporalTransitiveChecks:number;
  globalReferenceSignals:number;globalReferenceClaims:number;
  eventsWithConsequenceContext:number;characterImpacts:number;ambiguousCharacterImpacts:number;
  identityEvolutionGroups:number;identityEvolutionFacets:number;identityEvolutionFacetsLinkedToChronology:number;ambiguousIdentityEvolutionFacets:number;reviewRequiredIdentityEvolutionFacets:number;
  referenceChainContexts:number;linkedIndirectClaims:number;referenceClaimsMatchedToIdentityGroups:number;referenceClaimsWithIdentityConflict:number;referenceClaimsWithoutIdentityGroup:number;
  eventInterpretationDossiers:number;eventsWithIntegratedInterpretation:number;eventInterpretationReviewSignals:number;eventsRequiringInterpretationReview:number;
  crossDocumentTemporalAnnotations:number;ambiguousCrossDocumentTemporalAnnotations:number;crossDocumentTemporalCycles:number;
  crossDocumentRelationEventTraces:number;crossDocumentCycleEventTraces:number;crossDocumentTemporalEventTraces:number;crossDocumentCausalEventTraces:number;
  eventKnowledgeObservations:number;eventMemoryObservations:number;eventMemoryOriginsLinkedToNarrativeEvent:number;eventMemoryOriginsWithoutNarrativeEvent:number;eventEpistemicComparisons:number;eventEpistemicUnmatchedEntries:number;memoryOriginsWithTemporalInversion:number;memoryOriginsWithAmbiguousTemporalInversion:number;
 }>;
 readonly reviewQueue:readonly Readonly<{kind:"precedence-cycle"|"unlinked-knowledge-entry"|"unlinked-character-state-event"|"epistemic-review"|"epistemic-not-comparable"|"causal-temporal-conflict"|"global-reference-review"|"character-consequence-review"|"character-identity-evolution-review"|"reference-chain-identity-review"|"event-interpretation-review"|"cross-document-temporal-review"|"cross-document-event-trace-review"|"event-epistemic-review"|"memory-origin-temporal-review";referenceIds:readonly string[]}>[];
 readonly limitations:readonly string[];
}
/** Consolidates already-audited project reports; it never invents cross-domain links. */
export function buildNarrativeProjectContinuitySynthesis(input:{
 readonly chronology:NarrativeWorkChronologySynthesisReport;
 readonly knowledgeChronology:NarrativeKnowledgeChronologyBridgeReport;
 readonly characterStateChronology:NarrativeCharacterStateChronologyBridgeReport;
 readonly epistemicCoherence:NarrativeGlobalEpistemicCoherenceReport;
 readonly causalChronology?:NarrativeCausalChronologyBridgeReport;
 readonly referenceCoherence?:NarrativeGlobalReferenceCoherenceReport;
 readonly eventConsequences?:NarrativeEventConsequenceBridgeReport;
 readonly characterEvolution?:NarrativeCrossDocumentCharacterEvolutionReport;
 readonly referenceChainContext?:NarrativeReferenceChainContextReport;
 readonly eventInterpretation?:NarrativeEventInterpretationSynthesisReport;
 readonly crossDocumentTemporalAudit?:CrossDocumentTemporalAuditReport;
 readonly crossDocumentEventTrace?:NarrativeCrossDocumentEventTraceReport;
 readonly eventEpistemicBridge?:NarrativeEventEpistemicBridgeReport;
}):NarrativeProjectContinuitySynthesisReport {
 const {chronology,knowledgeChronology,characterStateChronology,epistemicCoherence,causalChronology,referenceCoherence,eventConsequences,characterEvolution,referenceChainContext,eventInterpretation,crossDocumentTemporalAudit,crossDocumentEventTrace,eventEpistemicBridge}=input??{};
 if(!chronology||chronology.version!=="0.1.0"||!Array.isArray(chronology.eventIndex)||!Array.isArray(chronology.edges)||!Array.isArray(chronology.precedenceCycles)||
 !knowledgeChronology||knowledgeChronology.version!=="0.1.0"||!Array.isArray(knowledgeChronology.links)||!Array.isArray(knowledgeChronology.unlinkedEntryIds)||
 !characterStateChronology||characterStateChronology.version!=="0.1.0"||!Array.isArray(characterStateChronology.tracks)||!Array.isArray(characterStateChronology.unmatchedEventIds)||
 !epistemicCoherence||epistemicCoherence.version!=="0.1.0"||!Array.isArray(epistemicCoherence.epistemicSignals))
 throw new TypeError("Se requieren los cuatro informes de continuidad compatibles.");
 const projectId=chronology.projectId;
 if(!projectId||knowledgeChronology.projectId!==projectId||characterStateChronology.projectId!==projectId||epistemicCoherence.projectId!==projectId||
  (causalChronology&&(causalChronology.version!=="0.1.0"||causalChronology.projectId!==projectId||!Array.isArray(causalChronology.links)))||
  (referenceCoherence&&(referenceCoherence.version!=="0.1.0"||referenceCoherence.projectId!==projectId||!Array.isArray(referenceCoherence.referenceSignals)))||
  (eventConsequences&&(eventConsequences.version!=="0.2.0"||eventConsequences.projectId!==projectId||!Array.isArray(eventConsequences.events)))||
  (characterEvolution&&(characterEvolution.version!=="0.1.0"||characterEvolution.projectId!==projectId||!Array.isArray(characterEvolution.groups)))||
  (referenceChainContext&&(referenceChainContext.version!=="0.1.0"||referenceChainContext.projectId!==projectId||!Array.isArray(referenceChainContext.items)))||
  (eventInterpretation&&(eventInterpretation.version!=="0.1.0"||eventInterpretation.projectId!==projectId||!Array.isArray(eventInterpretation.dossiers)))||
  (crossDocumentTemporalAudit&&(crossDocumentTemporalAudit.version!=="0.1.0"||crossDocumentTemporalAudit.projectId!==projectId||!Array.isArray(crossDocumentTemporalAudit.relations)||!Array.isArray(crossDocumentTemporalAudit.cycles)))||
  (crossDocumentEventTrace&&(crossDocumentEventTrace.version!=="0.1.0"||crossDocumentEventTrace.projectId!==projectId||!Array.isArray(crossDocumentEventTrace.relationTraces)||!Array.isArray(crossDocumentEventTrace.cycleTraces)||!Array.isArray(crossDocumentEventTrace.temporalTraces)||!Array.isArray(crossDocumentEventTrace.causalTraces)))||
  (eventEpistemicBridge&&(eventEpistemicBridge.version!=="0.2.0"||eventEpistemicBridge.projectId!==projectId||!Array.isArray(eventEpistemicBridge.observations)||!Array.isArray(eventEpistemicBridge.comparisons)||!Array.isArray(eventEpistemicBridge.unmatchedEntryIds))))
  throw new RangeError("Los informes no pertenecen al mismo proyecto o el puente causal no es compatible.");
 const eventDocuments=new Map(chronology.eventIndex.map(e=>[e.eventId,e.documentId]));
 const eventIds=new Set(eventDocuments.keys());
 if(eventIds.size!==chronology.eventIndex.length)throw new RangeError("El índice cronológico contiene eventos duplicados.");
 const relationIds=new Set(chronology.edges.map(e=>e.relationId));
 const temporalEdgeById=new Map(chronology.edges.map(edge=>[edge.relationId,edge]));
 if(relationIds.size!==chronology.edges.length)throw new RangeError("La cronología contiene relaciones duplicadas.");
 const crossDocumentTemporalRelationIds=new Set<string>();
 const crossDocumentTemporalEdges=new Map<string,{from:string;to:string}>();
 const crossDocumentTemporalReviewIds:string[]=[];
 if(crossDocumentTemporalAudit){
  if(!crossDocumentTemporalAudit.counts||
     crossDocumentTemporalAudit.counts.annotations!==crossDocumentTemporalAudit.relations.length||
     crossDocumentTemporalAudit.counts.crossDocumentRelations!==crossDocumentTemporalAudit.relations.length||
     crossDocumentTemporalAudit.counts.ambiguous!==crossDocumentTemporalAudit.relations.filter(r=>r.status==="ambiguous").length||
     crossDocumentTemporalAudit.counts.precedenceCycles!==crossDocumentTemporalAudit.cycles.length){
   throw new RangeError("Los conteos del informe temporal interdocumental no coinciden con sus anotaciones y ciclos.");
  }
  for(const relation of crossDocumentTemporalAudit.relations){
   if(!relation||typeof relation.relationId!=="string"||!relation.relationId.trim()||
      crossDocumentTemporalRelationIds.has(relation.relationId)||!eventIds.has(relation.fromEventId)||
      !eventIds.has(relation.toEventId)||relation.fromEventId===relation.toEventId||
      eventDocuments.get(relation.fromEventId)!==relation.fromDocumentId||
      eventDocuments.get(relation.toEventId)!==relation.toDocumentId||
      relation.fromDocumentId===relation.toDocumentId||
      !relation.evidence||relation.evidence.projectId!==projectId||
      ![relation.fromDocumentId,relation.toDocumentId].includes(relation.evidence.documentId)||
      !Number.isSafeInteger(relation.evidence.revision)||relation.evidence.revision<0||
      !Number.isSafeInteger(relation.evidence.start)||!Number.isSafeInteger(relation.evidence.end)||
      relation.evidence.start<0||relation.evidence.end<=relation.evidence.start||
      typeof relation.evidence.excerpt!=="string"||
      relation.evidence.excerpt.length!==relation.evidence.end-relation.evidence.start||
      !["before","after","during","contains","overlaps","starts","finishes","equals"].includes(relation.relation)||
      !["candidate","ambiguous"].includes(relation.status)||
      relation.normalizedBeforeEdge!==(relation.relation==="before"||relation.relation==="after")){
    throw new RangeError("La anotación temporal interdocumental no coincide con los eventos, documentos o evidencia declarados.");
   }
   crossDocumentTemporalRelationIds.add(relation.relationId);
   if(relation.normalizedBeforeEdge){
    const from=relation.relation==="before"?relation.fromEventId:relation.toEventId;
    const to=relation.relation==="before"?relation.toEventId:relation.fromEventId;
    crossDocumentTemporalEdges.set(relation.relationId,{from,to});
   }
   crossDocumentTemporalReviewIds.push(relation.relationId);
  }
  const crossDocumentTemporalCycleSignatures=new Set<string>();
  for(const cycle of crossDocumentTemporalAudit.cycles){
   if(!cycle||!Array.isArray(cycle.eventIds)||!Array.isArray(cycle.relationIds)||
      cycle.eventIds.length<3||cycle.eventIds.length!==cycle.relationIds.length+1||
      cycle.eventIds[0]!==cycle.eventIds[cycle.eventIds.length-1]||
      new Set(cycle.eventIds.slice(0,-1)).size!==cycle.eventIds.length-1||
      new Set(cycle.relationIds).size!==cycle.relationIds.length||
      cycle.eventIds.some(id=>!eventIds.has(id))){
    throw new RangeError("El ciclo temporal interdocumental no contiene una ruta cerrada de eventos válida.");
   }
   const cycleSignature=[...cycle.relationIds].sort().join("|");
   if(crossDocumentTemporalCycleSignatures.has(cycleSignature))throw new RangeError("El informe temporal interdocumental repite un ciclo.");
   crossDocumentTemporalCycleSignatures.add(cycleSignature);
   for(let i=0;i<cycle.relationIds.length;i++){
    const edge=crossDocumentTemporalEdges.get(cycle.relationIds[i]);
    if(!edge||edge.from!==cycle.eventIds[i]||edge.to!==cycle.eventIds[i+1]){
     throw new RangeError("El ciclo temporal interdocumental no coincide con las aristas before/after auditadas.");
    }
   }
  }
 }
 const crossDocumentEventTraceReviewIds:string[]=[];
 if(crossDocumentEventTrace){
  const traceCounts=crossDocumentEventTrace.counts;
  if(!traceCounts||traceCounts.relationTraces!==crossDocumentEventTrace.relationTraces.length||
     traceCounts.cycleTraces!==crossDocumentEventTrace.cycleTraces.length||
     traceCounts.temporalTraces!==crossDocumentEventTrace.temporalTraces.length||
     traceCounts.causalTraces!==crossDocumentEventTrace.causalTraces.length||
     ![traceCounts.relationTracesWithEventContext,traceCounts.cyclesWithEventContext,traceCounts.uniqueEvents,traceCounts.uniqueClaims,traceCounts.uniqueImpacts].every(n=>Number.isSafeInteger(n)&&n>=0)||
     traceCounts.relationTracesWithEventContext!==crossDocumentEventTrace.relationTraces.filter(t=>t.interpretation==="cross-document-context-linked-review-required").length||
     traceCounts.cyclesWithEventContext!==crossDocumentEventTrace.cycleTraces.filter(t=>t.interpretation==="structural-cycle-with-event-context-review-required").length){
   throw new RangeError("Los conteos del trazado interdocumental no coinciden con sus trazas.");
  }
  const traceIds=new Set<string>();
  const tracedClaims=new Set<string>(),tracedImpacts=new Set<string>();
  const addTrace=(id:string)=>{if(typeof id!=="string"||!id.trim()||id!==id.trim()||id.length>256||traceIds.has(id))throw new RangeError("El trazado interdocumental contiene IDs no canónicos o duplicados.");traceIds.add(id);crossDocumentEventTraceReviewIds.push(id);};
  const validateTraceEvents=(ids:readonly string[])=>{if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>!eventIds.has(id)))throw new RangeError("El trazado interdocumental referencia eventos ausentes o duplicados.");};
  const validateCanonicalList=(ids:readonly string[])=>{if(!Array.isArray(ids)||ids.some(id=>typeof id!=="string"||!id.trim()||id!==id.trim()||id.length>256)||new Set(ids).size!==ids.length)throw new RangeError("El trazado interdocumental contiene referencias no canónicas o duplicadas.");};
  const validTraceEvidence=(e:any)=>!!e&&e.projectId===projectId&&typeof e.documentId==="string"&&e.documentId.length>0&&e.documentId.trim()===e.documentId&&e.documentId.length<=256&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start;
  for(const trace of crossDocumentEventTrace.relationTraces){
   if(!trace||!Array.isArray(trace.entityPair)||trace.entityPair.length!==2||trace.entityPair.some(id=>typeof id!=="string"||!id.trim())||
      !Array.isArray(trace.claimIds)||!Array.isArray(trace.sourceDocumentIds)||!Array.isArray(trace.signals)||
      !trace.leftContext||!trace.rightContext||!["cross-document-context-linked-review-required","no-event-context-found"].includes(trace.interpretation))
    throw new RangeError("Traza de relación interdocumental inválida.");
   addTrace(trace.traceId);
   if(trace.leftContext.entityId!==trace.entityPair[0]||trace.rightContext.entityId!==trace.entityPair[1])throw new RangeError("Los contextos del trazado no corresponden al par de entidades.");
   validateCanonicalList(trace.claimIds);validateCanonicalList(trace.sourceDocumentIds);validateCanonicalList(trace.signals);
   for(const id of trace.claimIds)tracedClaims.add(id);
   for(const context of [trace.leftContext,trace.rightContext]){
    if(!context||typeof context.entityId!=="string"||!context.entityId.trim()||
       !Array.isArray(context.eventIds)||!Array.isArray(context.cooccurringEventIds)||
       !Array.isArray(context.impactEventIds)||!Array.isArray(context.impactIds)||
       !Array.isArray(context.eventEvidence)||!Array.isArray(context.impactEvidence)||
       !Array.isArray(context.sourceImpactIds)||!Array.isArray(context.targetImpactIds))
     throw new RangeError("Contexto de entidad del trazado interdocumental inválido.");
    validateTraceEvents(context.eventIds);validateTraceEvents(context.cooccurringEventIds);validateTraceEvents(context.impactEventIds);
    validateCanonicalList(context.impactIds);validateCanonicalList(context.sourceImpactIds);validateCanonicalList(context.targetImpactIds);
    const expectedContextEvents=[...new Set([...context.cooccurringEventIds,...context.impactEventIds])].sort();
    if(JSON.stringify([...context.eventIds].sort())!==JSON.stringify(expectedContextEvents)||
       context.eventEvidence.length!==context.cooccurringEventIds.length||
       context.impactEvidence.length!==context.impactIds.length||
       context.sourceImpactIds.some(id=>!context.impactIds.includes(id))||
       context.targetImpactIds.some(id=>!context.impactIds.includes(id)))
     throw new RangeError("Los índices de eventos e impactos del contexto no están alineados.");
    for(const id of context.impactIds)tracedImpacts.add(id);
    if(context.eventEvidence.some((e,i)=>!validTraceEvidence(e)||eventDocuments.get(context.cooccurringEventIds[i])!==e.documentId)||
       context.impactEvidence.some(e=>!validTraceEvidence(e)))throw new RangeError("Evidencia del trazado interdocumental fuera del proyecto o desalineada con sus eventos.");
   }
   validateTraceEvents(trace.sharedEventIds);validateTraceEvents(trace.sharedCooccurrenceEventIds);
   validateCanonicalList(trace.sharedEventIds);validateCanonicalList(trace.sharedCooccurrenceEventIds);
   const expectedShared=[...trace.leftContext.eventIds].filter(id=>trace.rightContext.eventIds.includes(id)).sort();
   const expectedSharedCooccurrence=[...trace.leftContext.cooccurringEventIds].filter(id=>trace.rightContext.cooccurringEventIds.includes(id)).sort();
   const hasContext=trace.leftContext.eventIds.length+trace.rightContext.eventIds.length>0;
   if(JSON.stringify([...trace.sharedEventIds].sort())!==JSON.stringify(expectedShared)||
      JSON.stringify([...trace.sharedCooccurrenceEventIds].sort())!==JSON.stringify(expectedSharedCooccurrence)||
      trace.interpretation!==(hasContext?"cross-document-context-linked-review-required":"no-event-context-found"))
    throw new RangeError("Las intersecciones y la interpretación de la traza de relación no coinciden con sus contextos.");
  }
  for(const trace of crossDocumentEventTrace.cycleTraces){
   if(!trace||!Array.isArray(trace.entityIds)||!Array.isArray(trace.claimIds)||!Array.isArray(trace.evidence)||
      !["structural-cycle-with-event-context-review-required","structural-cycle-without-event-context"].includes(trace.interpretation))
    throw new RangeError("Traza de ciclo de referencia interdocumental inválida.");
   addTrace(trace.traceId);validateTraceEvents(trace.eventIds);validateCanonicalList(trace.entityIds);validateCanonicalList(trace.claimIds);
   for(const id of trace.claimIds)tracedClaims.add(id);
   if(trace.evidence.length!==trace.eventIds.length||
      trace.evidence.some((e,i)=>!e||e.projectId!==projectId||!Number.isSafeInteger(e.revision)||e.revision<0||!Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||typeof e.excerpt!=="string"||e.excerpt.length!==e.end-e.start||eventDocuments.get(trace.eventIds[i])!==e.documentId)||
      (trace.eventIds.length>0&&trace.eventIds.some(id=>!eventIds.has(id)))||
      trace.interpretation!==(trace.eventIds.length?"structural-cycle-with-event-context-review-required":"structural-cycle-without-event-context"))
    throw new RangeError("La evidencia o interpretación del ciclo interdocumental no coincide con sus eventos.");
  }
  for(const trace of crossDocumentEventTrace.temporalTraces){
   if(!trace||typeof trace.relationId!=="string"||!trace.relationId.trim()||
      typeof trace.fromEventId!=="string"||typeof trace.toEventId!=="string"||
      trace.fromEventId===trace.toEventId||!["candidate","ambiguous"].includes(trace.status)||
      typeof trace.relation!=="string"||!trace.relation.trim()||trace.relation!==trace.relation.trim()||trace.relation.length>256||!validTraceEvidence(trace.evidence))
    throw new RangeError("Traza temporal interdocumental inválida.");
   if(!eventIds.has(trace.fromEventId)||!eventIds.has(trace.toEventId))
    throw new RangeError("La traza temporal interdocumental referencia eventos ausentes en la cronología.");
   addTrace(trace.relationId);
  }
  for(const trace of crossDocumentEventTrace.causalTraces){
   if(!trace||typeof trace.linkId!=="string"||!trace.linkId.trim()||
      typeof trace.causeEventId!=="string"||typeof trace.effectEventId!=="string"||
      trace.causeEventId===trace.effectEventId||!["supported","ambiguous"].includes(trace.status)||
      typeof trace.relation!=="string"||!trace.relation.trim()||trace.relation!==trace.relation.trim()||trace.relation.length>256||!validTraceEvidence(trace.evidence))
    throw new RangeError("Traza causal interdocumental inválida.");
   if(!eventIds.has(trace.causeEventId)||!eventIds.has(trace.effectEventId))
    throw new RangeError("La traza causal interdocumental referencia eventos ausentes en la cronología.");
   addTrace(trace.linkId);
  }
  if(traceCounts.uniqueEvents!==new Set([...crossDocumentEventTrace.relationTraces.flatMap(t=>[...t.leftContext.eventIds,...t.rightContext.eventIds]),...crossDocumentEventTrace.cycleTraces.flatMap(t=>t.eventIds)]).size||
     traceCounts.uniqueClaims!==tracedClaims.size||traceCounts.uniqueImpacts<tracedImpacts.size)
   throw new RangeError("Los totales únicos del trazado interdocumental no coinciden con las referencias consolidadas.");
 }
 const knowledgeEntryIds=new Set<string>();
 for(const link of knowledgeChronology.links){
  if(knowledgeEntryIds.has(link.entryId))throw new RangeError("Una entrada de conocimiento aparece vinculada más de una vez.");
  knowledgeEntryIds.add(link.entryId);
  if(!eventIds.has(link.sourceEventId))throw new RangeError("Una entrada de conocimiento apunta a un evento ausente.");
  if(eventDocuments.get(link.sourceEventId)!==link.documentId)throw new RangeError("El documento del vínculo de conocimiento no coincide con el evento.");
  for(const id of link.relationIds)if(!relationIds.has(id))throw new RangeError("Una entrada de conocimiento apunta a una relación temporal ausente.");
 }
 for(const id of knowledgeChronology.unlinkedEntryIds){if(typeof id!=="string"||id.length===0)throw new RangeError("Una entrada no vinculada requiere un ID no vacío.");if(knowledgeEntryIds.has(id))throw new RangeError("Una entrada no puede estar duplicada ni vinculada y no vinculada.");knowledgeEntryIds.add(id);}
 const stateFacetIds=new Set<string>(),usedTemporalRelations=new Set<string>();
 for(const track of characterStateChronology.tracks)for(const link of track.links){
  const key=JSON.stringify([track.continuityGroupId,track.timelineId,link.eventId,link.facetKind,link.itemIds,link.evidenceDocumentId,link.evidenceRevision]);
  if(stateFacetIds.has(key))throw new RangeError("Faceta de estado duplicada en síntesis de continuidad.");
  stateFacetIds.add(key);
  if(!eventIds.has(link.eventId))throw new RangeError("Una faceta de personaje apunta a un evento ausente.");
  if(eventDocuments.get(link.eventId)!==link.evidenceDocumentId||link.evidenceDocumentId!==link.checkpointDocumentId)throw new RangeError("El documento de evidencia de la faceta no coincide con su evento/checkpoint.");
  for(const id of [...link.incomingTemporalRelationIds,...link.outgoingTemporalRelationIds]){
   if(!relationIds.has(id))throw new RangeError("Una faceta apunta a una relación temporal ausente.");
   usedTemporalRelations.add(id);
  }
 }
 const knowledgeRelations=new Set(knowledgeChronology.links.flatMap(x=>x.relationIds));
 for(const id of knowledgeRelations)usedTemporalRelations.add(id);
 const chronologyFacetKeys=new Set<string>();
 for(const track of characterStateChronology.tracks)for(const link of track.links){
  chronologyFacetKeys.add(JSON.stringify([track.continuityGroupId,track.timelineId,link.eventId,link.facetKind,[...link.itemIds].sort(),link.evidenceDocumentId,link.evidenceRevision]));
 }
 let identityEvolutionFacets=0,identityEvolutionFacetsLinkedToChronology=0,ambiguousIdentityEvolutionFacets=0,reviewRequiredIdentityEvolutionFacets=0;
 const identityEvolutionReviewIds:string[]=[];
 if(characterEvolution){
  const groupIds=new Set<string>(),allMemberScopedIds=new Set<string>();
  for(const group of characterEvolution.groups){
   if(!group||typeof group.continuityGroupId!=="string"||!group.continuityGroupId.trim()||groupIds.has(group.continuityGroupId)||!Array.isArray(group.documents))throw new RangeError("Grupo de evolución de identidad ausente o duplicado.");
   groupIds.add(group.continuityGroupId);
   const memberIds=group.memberScopedCharacterIds??[];
   if(!Array.isArray(memberIds)||memberIds.some((id:string)=>typeof id!=="string"||!id.trim()||id!==id.trim())||new Set(memberIds).size!==memberIds.length)throw new RangeError("El scopedCharacterId aparece duplicado, vacío o no canónico dentro del grupo de identidad.");
   for(const scopedId of memberIds){if(allMemberScopedIds.has(scopedId))throw new RangeError("Un scopedCharacterId aparece duplicado entre grupos de evolución de identidad.");allMemberScopedIds.add(scopedId);}
   const documentIds=new Set<string>(),facetKeys=new Set<string>();
   let groupFacetCount=0,groupAmbiguousCount=0,groupReviewCount=0;
   let previousDocumentOrder=-1;
   for(const document of group.documents){
    if(!document||typeof document.documentId!=="string"||!document.documentId.trim()||documentIds.has(document.documentId)||!Number.isInteger(document.revision)||document.revision<1||!Number.isSafeInteger(document.documentOrder)||document.documentOrder<0||document.documentOrder<=previousDocumentOrder||!Array.isArray(document.facets))throw new TypeError("Documento de evolución de identidad inválido, duplicado o fuera del orden editorial.");
    documentIds.add(document.documentId);previousDocumentOrder=document.documentOrder;
    for(const facet of document.facets){
     identityEvolutionFacets++;groupFacetCount++;
     const evidence=facet?.evidence;
     if(!facet||facet.documentId!==document.documentId||facet.revision!==document.revision||facet.documentOrder!==document.documentOrder||!eventIds.has(facet.eventId)||eventDocuments.get(facet.eventId)!==document.documentId||
       !evidence||evidence.projectId!==projectId||evidence.documentId!==document.documentId||evidence.revision!==document.revision||
       !Number.isSafeInteger(evidence.start)||!Number.isSafeInteger(evidence.end)||evidence.start<0||evidence.end<=evidence.start||
       typeof evidence.excerpt!=="string"||evidence.excerpt.length!==evidence.end-evidence.start||
       !Array.isArray(facet.itemIds)||facet.itemIds.length===0||facet.itemIds.some((id:string)=>typeof id!=="string"||!id.trim()||id!==id.trim())||
       new Set(facet.itemIds).size!==facet.itemIds.length||!["supported","ambiguous","review-required"].includes(facet.status))
      throw new RangeError("La faceta de evolución de identidad no coincide con el evento, documento, revisión, orden o evidencia de la cronología.");
     const facetKey=JSON.stringify([facet.eventId,facet.kind,[...facet.itemIds].sort(),facet.timelineId??null]);
     if(facetKeys.has(facetKey))throw new RangeError("La evolución de identidad repite una faceta dentro del mismo documento.");
     facetKeys.add(facetKey);
     if(facet.status==="ambiguous"){ambiguousIdentityEvolutionFacets++;groupAmbiguousCount++;identityEvolutionReviewIds.push(...facet.itemIds);}
     if(facet.status==="review-required"){reviewRequiredIdentityEvolutionFacets++;groupReviewCount++;identityEvolutionReviewIds.push(...facet.itemIds);}
     if(facet.timelineId){
      const key=JSON.stringify([group.continuityGroupId,facet.timelineId,facet.eventId,facet.kind,[...facet.itemIds].sort(),facet.documentId,facet.revision]);
      if(!chronologyFacetKeys.has(key))throw new RangeError("Una faceta de evolución de identidad con timeline no tiene correspondencia exacta en la cronología de estados.");
      identityEvolutionFacetsLinkedToChronology++;
     }
    }
   }
   if(group.documentCount!==undefined&&group.documentCount!==documentIds.size)throw new RangeError("documentCount del grupo de evolución no coincide con sus documentos.");
   if(group.facetCount!==undefined&&group.facetCount!==groupFacetCount)throw new RangeError("facetCount del grupo de evolución no coincide con sus facetas.");
   if(group.ambiguousFacetCount!==undefined&&group.ambiguousFacetCount!==groupAmbiguousCount)throw new RangeError("ambiguousFacetCount del grupo de evolución no coincide con sus facetas.");
   if(group.reviewRequiredFacetCount!==undefined&&group.reviewRequiredFacetCount!==groupReviewCount)throw new RangeError("reviewRequiredFacetCount del grupo de evolución no coincide con sus facetas.");
  }
 }
 let referenceChainContexts=0,linkedIndirectClaims=0,referenceClaimsMatchedToIdentityGroups=0,referenceClaimsWithIdentityConflict=0,referenceClaimsWithoutIdentityGroup=0;
 const referenceChainReviewIds:string[]=[];
 if(referenceChainContext){
  const findingIds=new Set<string>(),claimIds=new Set<string>();
  const scopedCharacterGroups=new Map<string,string>();
  if(characterEvolution)for(const group of characterEvolution.groups){
   if(group.memberScopedCharacterIds!==undefined&&!Array.isArray(group.memberScopedCharacterIds))throw new TypeError("memberScopedCharacterIds debe ser una lista.");
   for(const scopedId of group.memberScopedCharacterIds??[]){
    if(typeof scopedId!=="string"||!scopedId.trim())throw new RangeError("La evolución de identidad contiene scopedCharacterId inválido.");
    if(scopedCharacterGroups.has(scopedId))throw new RangeError("Un scopedCharacterId aparece duplicado en los grupos de evolución.");
    scopedCharacterGroups.set(scopedId,group.continuityGroupId);
   }
  }
  for(const context of referenceChainContext.items){
   if(!context||typeof context.findingId!=="string"||!context.findingId.trim()||findingIds.has(context.findingId)||context.resolutionStatus!=="not-confirmed"||!Array.isArray(context.linkedIndirectClaims))throw new RangeError("Contexto de cadena de referencia inválido o duplicado.");
   findingIds.add(context.findingId);referenceChainContexts++;
   for(const claim of context.linkedIndirectClaims){
    if(!claim||typeof claim.claimId!=="string"||!claim.claimId.trim()||typeof claim.annotationId!=="string"||!claim.annotationId.trim()||claim.resolutionStatus!=="not-confirmed"||claim.evidencePairVerified!==true||!["source","target"].includes(claim.matchedEndpoint)||typeof claim.matchedEntityId!=="string"||!claim.matchedEntityId.trim()||typeof claim.matchedDocumentId!=="string"||!claim.matchedDocumentId.trim()||!claim.relatedEndpoint||typeof claim.relatedEndpoint.entityId!=="string"||!claim.relatedEndpoint.entityId.trim()||typeof claim.relatedEndpoint.scopedCharacterId!=="string"||!claim.relatedEndpoint.scopedCharacterId.trim()||typeof claim.relatedEndpoint.documentId!=="string"||!claim.relatedEndpoint.documentId.trim()||!Number.isInteger(claim.relatedEndpoint.revision)||claim.relatedEndpoint.revision<1||typeof claim.relatedEndpoint.continuityGroupId!=="string"||!claim.relatedEndpoint.continuityGroupId.trim()||!["supported","ambiguous"].includes(claim.annotationStatus)||!["reviewed-continuity","identity-conflict","unlinked"].includes(claim.matchedContinuityStatus)||!["reviewed-continuity","identity-conflict","unlinked"].includes(claim.relatedEndpoint.continuityStatus)||!claim.sourceEvidence||!claim.targetEvidence||claim.sourceEvidence.projectId!==projectId||claim.targetEvidence.projectId!==projectId||claim.sourceEvidence.documentId!==(claim.matchedEndpoint==="source"?claim.matchedDocumentId:claim.relatedEndpoint.documentId)||claim.targetEvidence.documentId!==(claim.matchedEndpoint==="target"?claim.matchedDocumentId:claim.relatedEndpoint.documentId)||claim.relatedEndpoint.revision!==(claim.matchedEndpoint==="source"?claim.targetEvidence.revision:claim.sourceEvidence.revision)||claim.evidenceDocumentRelation!==(claim.sourceEvidence.documentId===claim.targetEvidence.documentId?"same-document":"cross-document"))throw new RangeError("Afirmación indirecta sin procedencia o estado de resolución compatible.");
    linkedIndirectClaims++;
    const uniqueKey=context.findingId+"::"+claim.claimId;
    if(!claimIds.has(uniqueKey)){claimIds.add(uniqueKey);referenceChainReviewIds.push(claim.claimId);}
    if(claim.matchedContinuityStatus==="identity-conflict"||claim.relatedEndpoint.continuityStatus==="identity-conflict")referenceClaimsWithIdentityConflict++;
    if(characterEvolution){
     const indexedGroupId=scopedCharacterGroups.get(claim.relatedEndpoint.scopedCharacterId);
     if(claim.relatedEndpoint.continuityStatus==="reviewed-continuity" &&
        (!indexedGroupId || indexedGroupId!==claim.relatedEndpoint.continuityGroupId)){
      throw new RangeError("Una referencia marcada reviewed-continuity no coincide con el grupo de identidad indexado por scopedCharacterId.");
     }
     if(claim.relatedEndpoint.continuityStatus==="unlinked" && indexedGroupId){
      throw new RangeError("Una referencia marcada unlinked ya pertenece a un grupo de identidad indexado.");
     }
     if(indexedGroupId)referenceClaimsMatchedToIdentityGroups++;
     else referenceClaimsWithoutIdentityGroup++;
    }
   }
  }
 }
 let eventEpistemicReviewIds:string[]=[];
 let eventKnowledgeObservations=0,eventMemoryObservations=0;
 if(eventEpistemicBridge){
  const bridgeCounts=eventEpistemicBridge.counts;
  if(!bridgeCounts||!Array.isArray(eventEpistemicBridge.observations)||!Array.isArray(eventEpistemicBridge.comparisons)||
    !Array.isArray(eventEpistemicBridge.unmatchedEntryIds)||
    ![bridgeCounts.events,bridgeCounts.knowledgeEntries,bridgeCounts.memoryEntries,bridgeCounts.matchedObservations,
      bridgeCounts.matchedMemoryObservations,bridgeCounts.unmatchedEntries,bridgeCounts.trajectoryCheckpoints,
      bridgeCounts.eventComparisons,bridgeCounts.ambiguousObservations,bridgeCounts.ambiguousMemoryOrigins,
      bridgeCounts.unresolvedMemoryOrigins,bridgeCounts.memoryOriginsWithSourceEvent,
      bridgeCounts.memoryOriginsLinkedToNarrativeEvent,bridgeCounts.memoryOriginsWithoutNarrativeEvent].every(n=>Number.isSafeInteger(n)&&n>=0)||
    bridgeCounts.events>eventIds.size||bridgeCounts.events<new Set(eventEpistemicBridge.observations.map(o=>o.eventId)).size||
    bridgeCounts.matchedObservations!==eventEpistemicBridge.observations.filter(o=>o.domain==="knowledge").length||
    bridgeCounts.matchedMemoryObservations!==eventEpistemicBridge.observations.filter(o=>o.domain==="memory").length||
    bridgeCounts.matchedObservations>bridgeCounts.knowledgeEntries||bridgeCounts.matchedMemoryObservations>bridgeCounts.memoryEntries||
    bridgeCounts.knowledgeEntries+bridgeCounts.memoryEntries!==bridgeCounts.matchedObservations+bridgeCounts.matchedMemoryObservations+bridgeCounts.unmatchedEntries||
    bridgeCounts.unmatchedEntries!==eventEpistemicBridge.unmatchedEntryIds.length||
    bridgeCounts.eventComparisons!==eventEpistemicBridge.comparisons.length||bridgeCounts.eventComparisons>bridgeCounts.trajectoryCheckpoints||
    bridgeCounts.ambiguousObservations!==eventEpistemicBridge.observations.filter(o=>o.domain==="knowledge"&&o.sourceStatus==="ambiguous").length||
    bridgeCounts.memoryOriginsLinkedToNarrativeEvent>bridgeCounts.memoryOriginsWithSourceEvent||
    bridgeCounts.memoryOriginsWithoutNarrativeEvent>bridgeCounts.memoryOriginsWithSourceEvent||
    bridgeCounts.memoryOriginsLinkedToNarrativeEvent+bridgeCounts.memoryOriginsWithoutNarrativeEvent!==bridgeCounts.memoryOriginsWithSourceEvent){
   throw new RangeError("Los conteos del puente de memoria, conocimiento y eventos no coinciden con sus observaciones.");
  }
  const observationIds=new Set<string>(),knowledgeObservationIds=new Set<string>();
  const knowledgeObservationsByEntryId=new Map<string,{readonly eventId:string;readonly itemId:string;readonly timelineId:string;readonly eventKind:string;readonly epistemicOrOriginKind:string}>();
  const observationsByEntryId=new Map<string,{readonly eventId:string;readonly sourceStatus:"supported"|"ambiguous";readonly domain:"knowledge"|"memory"}>();
  for(const observation of eventEpistemicBridge.observations){
   if(!observation||typeof observation.entryId!=="string"||!observation.entryId.trim()||observation.entryId!==observation.entryId.trim()||
    observationIds.has(observation.entryId)||!["knowledge","memory"].includes(observation.domain)||
    typeof observation.eventId!=="string"||!eventIds.has(observation.eventId)||
    typeof observation.continuityGroupId!=="string"||!observation.continuityGroupId.trim()||
    typeof observation.itemId!=="string"||!observation.itemId.trim()||
    typeof observation.timelineId!=="string"||!observation.timelineId.trim()||
    !["supported","ambiguous"].includes(observation.sourceStatus)||
    !observation.evidence||observation.evidence.projectId!==projectId||
    observation.evidence.documentId!==eventDocuments.get(observation.eventId)||
    !Number.isSafeInteger(observation.evidence.revision)||observation.evidence.revision<0||
    !Number.isSafeInteger(observation.evidence.start)||!Number.isSafeInteger(observation.evidence.end)||
    observation.evidence.start<0||observation.evidence.end<=observation.evidence.start||
    typeof observation.evidence.excerpt!=="string"||observation.evidence.excerpt.length!==observation.evidence.end-observation.evidence.start||
    (observation.domain!=="memory"&&(observation.sourceEventId!==undefined||observation.sourceEventEntryId!==undefined||observation.sourceEventDomain!==undefined||observation.sourceEventChainEventId!==undefined))||
    ((observation.sourceEventEntryId!==undefined||observation.sourceEventDomain!==undefined)&&observation.sourceEventId===undefined)||
    (observation.sourceEventId!==undefined&&(typeof observation.sourceEventId!=="string"||!observation.sourceEventId.trim()||
      !["linked-supported","linked-ambiguous","external-unresolved"].includes(observation.sourceEventResolution as string)))||
    (observation.sourceEventEntryId!==undefined&&(typeof observation.sourceEventEntryId!=="string"||!observation.sourceEventEntryId.trim()||
      observation.sourceEventEntryId!==observation.sourceEventEntryId.trim()||!["knowledge","memory"].includes(observation.sourceEventDomain as string)))||
    (observation.sourceEventResolution==="external-unresolved"&&(observation.sourceEventEntryId!==undefined||observation.sourceEventDomain!==undefined))||
    (observation.sourceEventResolution!=="external-unresolved"&&observation.sourceEventId!==undefined&&
      (observation.sourceEventEntryId===undefined||observation.sourceEventDomain===undefined))||
    (observation.sourceEventChainEventId!==undefined&&(!observation.sourceEventId||!observation.sourceEventEntryId||!eventIds.has(observation.sourceEventChainEventId)))){
    throw new RangeError("La observación epistémica no coincide con el índice de eventos, proyecto o evidencia.");
   }
   observationIds.add(observation.entryId);observationsByEntryId.set(observation.entryId,observation);
   if(observation.domain==="knowledge"){eventKnowledgeObservations++;knowledgeObservationIds.add(observation.entryId);knowledgeObservationsByEntryId.set(observation.entryId,observation);}
   else eventMemoryObservations++;
   if(observation.domain==="knowledge"&&observation.sourceStatus==="ambiguous")eventEpistemicReviewIds.push(observation.entryId);
   if(observation.domain==="memory"&&observation.sourceEventId!==undefined&&
      (observation.sourceEventResolution!=="linked-supported"||observation.sourceEventChainEventId===undefined))
    eventEpistemicReviewIds.push(observation.entryId+"::"+observation.sourceEventId);
  }
  const unmatchedIds=new Set<string>();
  for(const id of eventEpistemicBridge.unmatchedEntryIds){
   if(typeof id!=="string"||!id.trim()||id!==id.trim()||unmatchedIds.has(id)||observationIds.has(id))throw new RangeError("El puente epistémico contiene IDs de entrada sin enlace duplicados o no canónicos.");
   unmatchedIds.add(id);eventEpistemicReviewIds.push(id);
  }
  for(const observation of eventEpistemicBridge.observations){
   if(observation.domain!=="memory"||observation.sourceEventId===undefined)continue;
   if(observation.sourceEventResolution==="external-unresolved"&&observation.sourceEventChainEventId!==undefined)
    throw new RangeError("Una referencia externa no resuelta no puede tener un nodo de evento vinculado.");
   const sourceObservation=observation.sourceEventEntryId===undefined?undefined:observationsByEntryId.get(observation.sourceEventEntryId);
   if(observation.sourceEventResolution==="external-unresolved"&&
      (observation.sourceEventEntryId!==undefined||observation.sourceEventChainEventId!==undefined))
    throw new RangeError("Una referencia externa no resuelta no puede corresponder a una observación local ni a un nodo de evento.");
   if(observation.sourceEventEntryId!==undefined){
    if(sourceObservation!==undefined&&sourceObservation.domain!==observation.sourceEventDomain)
     throw new RangeError("El dominio de la entrada fuente no coincide con la observación de origen.");
    if(sourceObservation===undefined&&!unmatchedIds.has(observation.sourceEventEntryId))
     throw new RangeError("La entrada fuente enlazada no está observada ni pendiente de enlace.");
    if(sourceObservation!==undefined&&
       ((observation.sourceEventResolution==="linked-ambiguous")!==(sourceObservation.sourceStatus==="ambiguous")))
     throw new RangeError("La resolución de origen no coincide con el estado de la observación fuente.");
   }
   if(observation.sourceEventChainEventId!==undefined&&
      (!sourceObservation||sourceObservation.eventId!==observation.sourceEventChainEventId))
    throw new RangeError("El nodo de evento de origen no corresponde a la entrada fuente declarada.");
  }
  const comparisonIds=new Set<string>();
  for(const comparison of eventEpistemicBridge.comparisons){
   if(!comparison||typeof comparison.findingId!=="string"||!comparison.findingId.trim()||
    typeof comparison.knowledgeId!=="string"||!comparison.knowledgeId.trim()||
    typeof comparison.timelineId!=="string"||!comparison.timelineId.trim()||
    !eventIds.has(comparison.leftEventId)||!eventIds.has(comparison.rightEventId)||
    !knowledgeObservationIds.has(comparison.leftEntryId)||!knowledgeObservationIds.has(comparison.rightEntryId)||
    typeof comparison.sameAnnotationState!=="boolean"||typeof comparison.comparable!=="boolean"||
    typeof comparison.status!=="string"||!["annotation-states-remain-different","annotation-states-converge","annotation-states-diverge","insufficient-comparable-history","ambiguous-or-tied-history","identity-conflict"].includes(comparison.status))
    throw new RangeError("La comparación epistémica referencia entradas u observaciones no integradas.");
   const left=knowledgeObservationsByEntryId.get(comparison.leftEntryId)!,right=knowledgeObservationsByEntryId.get(comparison.rightEntryId)!;
   if(left.eventId!==comparison.leftEventId||right.eventId!==comparison.rightEventId||
      left.itemId!==comparison.knowledgeId||right.itemId!==comparison.knowledgeId||
      left.timelineId!==comparison.timelineId||right.timelineId!==comparison.timelineId||
      comparison.sameAnnotationState!==(left.eventKind===right.eventKind&&left.epistemicOrOriginKind===right.epistemicOrOriginKind))
    throw new RangeError("La comparación epistémica no coincide con los eventos y estados de sus observaciones.");
   const id=comparison.findingId+"::"+comparison.leftEntryId+"::"+comparison.rightEntryId;
   if(comparisonIds.has(id))throw new RangeError("El puente epistémico repite una comparación.");
   comparisonIds.add(id);
  }
  eventEpistemicReviewIds=[...new Set(eventEpistemicReviewIds)].sort();
 }
 const consequenceImpactIds=new Set<string>();
 const consequenceReviewIds:string[]=[];
 if(eventConsequences){
  const consequenceEventIds=new Set<string>();
  for(const event of eventConsequences.events){
   if(!event||typeof event.eventId!=="string"||!event.evidence||!Array.isArray(event.characterImpacts)||!eventIds.has(event.eventId)||eventDocuments.get(event.eventId)!==event.evidence.documentId)throw new RangeError("El contexto de consecuencias apunta a un evento o documento ausente en la cronología.");
   if(consequenceEventIds.has(event.eventId))throw new RangeError("El puente de consecuencias repite eventId.");
   consequenceEventIds.add(event.eventId);
   for(const impact of event.characterImpacts){
    if(!impact||typeof impact.impactId!=="string"||!impact.impactId.trim()||consequenceImpactIds.has(impact.impactId)||(impact.status!=="supported"&&impact.status!=="ambiguous"))throw new RangeError("El puente de consecuencias contiene impactId ausente, duplicado o estado inválido.");
    consequenceImpactIds.add(impact.impactId);consequenceReviewIds.push(impact.impactId);
   }
  }
 }
 let eventInterpretationReviewIds:string[]=[];
 let eventsWithIntegratedInterpretation=0;
 if(eventInterpretation){
  const interpretedEventIds=new Set<string>();
  for(const dossier of eventInterpretation.dossiers){
   if(!dossier||typeof dossier.eventId!=="string"||!dossier.eventId.trim()||interpretedEventIds.has(dossier.eventId)||
      !eventIds.has(dossier.eventId)||eventDocuments.get(dossier.eventId)!==dossier.documentId||
      !Number.isSafeInteger(dossier.revision)||dossier.revision<0||
      !dossier.evidence||dossier.evidence.projectId!==projectId||dossier.evidence.documentId!==dossier.documentId||
      dossier.evidence.revision!==dossier.revision||!Number.isSafeInteger(dossier.evidence.start)||
      !Number.isSafeInteger(dossier.evidence.end)||dossier.evidence.start<0||
      dossier.evidence.end<=dossier.evidence.start||typeof dossier.evidence.excerpt!=="string"||
      dossier.evidence.excerpt.length!==dossier.evidence.end-dossier.evidence.start||
      !Array.isArray(dossier.reviewSignals)||dossier.reviewSignals.some(signal=>typeof signal!=="string"||!signal.trim())){
    throw new RangeError("El dossier de interpretación apunta a un evento/documento ausente o contiene evidencia/estado inválido.");
   }
   interpretedEventIds.add(dossier.eventId);
   if(dossier.reviewSignals.length){
    for(const signal of dossier.reviewSignals)eventInterpretationReviewIds.push(dossier.eventId+"::"+signal);
   }
  }
  eventsWithIntegratedInterpretation=interpretedEventIds.size;
 }
 const reviewQueue:NarrativeProjectContinuitySynthesisReport["reviewQueue"][number][]=[];
 if(identityEvolutionReviewIds.length)reviewQueue.push(Object.freeze({kind:"character-identity-evolution-review",referenceIds:Object.freeze([...new Set(identityEvolutionReviewIds)].sort())}));
 if(consequenceReviewIds.length)reviewQueue.push(Object.freeze({kind:"character-consequence-review",referenceIds:Object.freeze(consequenceReviewIds.sort())}));
 if(referenceChainReviewIds.length)reviewQueue.push(Object.freeze({kind:"reference-chain-identity-review",referenceIds:Object.freeze([...new Set(referenceChainReviewIds)].sort())}));
 if(eventInterpretationReviewIds.length)reviewQueue.push(Object.freeze({kind:"event-interpretation-review",referenceIds:Object.freeze([...new Set(eventInterpretationReviewIds)].sort())}));
 if(crossDocumentTemporalReviewIds.length)reviewQueue.push(Object.freeze({kind:"cross-document-temporal-review",referenceIds:Object.freeze([...new Set(crossDocumentTemporalReviewIds)].sort())}));
 if(crossDocumentEventTraceReviewIds.length)reviewQueue.push(Object.freeze({kind:"cross-document-event-trace-review",referenceIds:Object.freeze([...new Set(crossDocumentEventTraceReviewIds)].sort())}));
 const memoryOriginTemporalReviewIds:string[]=[],memoryOriginsWithTemporalInversionIds:string[]=[],memoryOriginsWithAmbiguousTemporalInversionIds:string[]=[];
 if(eventEpistemicBridge){
  for(const observation of eventEpistemicBridge.observations){
   if(observation.domain!=="memory"||!observation.sourceEventChainEventId)continue;
   const path=findExplicitPrecedencePath(chronology.edges,observation.eventId,observation.sourceEventChainEventId,eventIds);
   if(path){memoryOriginsWithTemporalInversionIds.push(observation.entryId);if(path.some(id=>temporalEdgeById.get(id)?.status==="ambiguous"))memoryOriginsWithAmbiguousTemporalInversionIds.push(observation.entryId);memoryOriginTemporalReviewIds.push(...[observation.entryId,observation.sourceEventEntryId??"",observation.sourceEventId??"",observation.sourceEventChainEventId,...path].filter(Boolean));}
  }
 }
 if(memoryOriginTemporalReviewIds.length)reviewQueue.push(Object.freeze({kind:"memory-origin-temporal-review",referenceIds:Object.freeze([...new Set(memoryOriginTemporalReviewIds)].sort())}));
 if(eventEpistemicReviewIds.length)reviewQueue.push(Object.freeze({kind:"event-epistemic-review",referenceIds:Object.freeze(eventEpistemicReviewIds)}));
 if(referenceCoherence){
  const signalIds=new Set<string>();
  for(const signal of referenceCoherence.referenceSignals){
   if(!signal.signalId||signalIds.has(signal.signalId))throw new RangeError("Señal de referencia ausente o duplicada.");
   signalIds.add(signal.signalId);
   if(signal.interpretation!=="review-required-not-proven-contradiction")throw new RangeError("Interpretación de señal de referencia no compatible.");
  }
  if(signalIds.size)reviewQueue.push(Object.freeze({kind:"global-reference-review",referenceIds:Object.freeze([...signalIds].sort())}));
 }
 if(causalChronology){
  const causalIds=new Set<string>();
  for(const link of causalChronology.links){
   if(causalIds.has(link.linkId))throw new RangeError("linkId causal duplicado en la síntesis.");causalIds.add(link.linkId);
   if(!eventIds.has(link.causeEventId)||!eventIds.has(link.effectEventId))throw new RangeError("El puente causal apunta a un evento ausente.");
   if(eventDocuments.get(link.causeEventId)!==link.causeDocumentId||eventDocuments.get(link.effectEventId)!==link.effectDocumentId)throw new RangeError("El documento causal no coincide con el índice de eventos.");
   for(const id of link.temporalRelationIds)if(!relationIds.has(id))throw new RangeError("El puente causal apunta a una relación temporal ausente.");
  }
  const conflicts=causalChronology.links.filter(x=>x.assessment==="temporal-conflict-review");
  if(conflicts.length)reviewQueue.push(Object.freeze({kind:"causal-temporal-conflict",referenceIds:Object.freeze(conflicts.map(x=>x.linkId).sort())}));
 }
 for(const cycle of chronology.precedenceCycles)reviewQueue.push(Object.freeze({kind:"precedence-cycle",referenceIds:Object.freeze([...cycle.relationIds])}));
 if(knowledgeChronology.unlinkedEntryIds.length)reviewQueue.push(Object.freeze({kind:"unlinked-knowledge-entry",referenceIds:Object.freeze([...knowledgeChronology.unlinkedEntryIds].sort())}));
 if(characterStateChronology.unmatchedEventIds.length)reviewQueue.push(Object.freeze({kind:"unlinked-character-state-event",referenceIds:Object.freeze([...characterStateChronology.unmatchedEventIds].sort())}));
 const reviewSignals=epistemicCoherence.epistemicSignals.filter(x=>x.interpretation==="review-required");
 const incomparableSignals=epistemicCoherence.epistemicSignals.filter(x=>x.interpretation==="not-comparable");
 if(reviewSignals.length)reviewQueue.push(Object.freeze({kind:"epistemic-review",referenceIds:Object.freeze(reviewSignals.map(x=>x.signalId).sort())}));
 if(incomparableSignals.length)reviewQueue.push(Object.freeze({kind:"epistemic-not-comparable",referenceIds:Object.freeze(incomparableSignals.map(x=>x.signalId).sort())}));
 reviewQueue.sort((a,b)=>compareOrdinal(a.kind,b.kind));
 const counts=Object.freeze({
  events:chronology.eventIndex.length,temporalRelations:chronology.edges.length,precedenceCycles:chronology.precedenceCycles.length,
  knowledgeEntries:knowledgeChronology.counts.knowledgeEntries,knowledgeEntriesLinkedToEvents:knowledgeChronology.links.length,knowledgeEntriesWithoutEvent:knowledgeChronology.unlinkedEntryIds.length,
  characterStateFacets:characterStateChronology.counts.facets,characterStateFacetsLinkedToEvents:characterStateChronology.counts.linkedFacets,
  characterStateFacetsWithoutEvent:characterStateChronology.counts.unmatchedFacets,
  epistemicSignals:epistemicCoherence.epistemicSignals.length,epistemicSignalsRequiringReview:reviewSignals.length,epistemicSignalsNotComparable:incomparableSignals.length,
  temporalRelationsTouchingKnowledgeOrState:usedTemporalRelations.size,
  crossDocumentCausalLinks:causalChronology?.links.length??0,
  causalTemporalConflicts:causalChronology?.counts.temporalConflicts??0,
  causalTemporalOrdersUnresolved:causalChronology?.counts.unresolvedTemporalOrder??0,
  causalTemporalTransitiveChecks:causalChronology?.links.filter(link=>link.temporalPathScope==="transitive"||link.temporalPathScope==="mixed").length??0,
  globalReferenceSignals:referenceCoherence?.referenceSignals.length??0,
  globalReferenceClaims:referenceCoherence?.counts.uniqueClaims??0,
  eventsWithConsequenceContext:eventConsequences?.events.filter(x=>x.characterImpacts.length>0).length??0,
  characterImpacts:consequenceImpactIds.size,
  ambiguousCharacterImpacts:eventConsequences?.events.reduce((n,x)=>n+x.characterImpacts.filter(i=>i.status==="ambiguous").length,0)??0,
  identityEvolutionGroups:characterEvolution?.groups.length??0,identityEvolutionFacets,identityEvolutionFacetsLinkedToChronology,ambiguousIdentityEvolutionFacets,reviewRequiredIdentityEvolutionFacets,
  referenceChainContexts,linkedIndirectClaims,referenceClaimsMatchedToIdentityGroups,referenceClaimsWithIdentityConflict,referenceClaimsWithoutIdentityGroup,
  eventInterpretationDossiers:eventInterpretation?.dossiers.length??0,eventsWithIntegratedInterpretation,
  eventInterpretationReviewSignals:eventInterpretationReviewIds.length,
  eventsRequiringInterpretationReview:eventInterpretation?eventInterpretation.dossiers.filter(d=>d.reviewSignals.length>0).length:0,
  crossDocumentTemporalAnnotations:crossDocumentTemporalAudit?.relations.length??0,
  ambiguousCrossDocumentTemporalAnnotations:crossDocumentTemporalAudit?.relations.filter(r=>r.status==="ambiguous").length??0,
  crossDocumentTemporalCycles:crossDocumentTemporalAudit?.cycles.length??0,
  crossDocumentRelationEventTraces:crossDocumentEventTrace?.relationTraces.length??0,
  crossDocumentCycleEventTraces:crossDocumentEventTrace?.cycleTraces.length??0,
  crossDocumentTemporalEventTraces:crossDocumentEventTrace?.temporalTraces.length??0,
  crossDocumentCausalEventTraces:crossDocumentEventTrace?.causalTraces.length??0,
  eventKnowledgeObservations,eventMemoryObservations,
  eventMemoryOriginsLinkedToNarrativeEvent:eventEpistemicBridge?.counts.memoryOriginsLinkedToNarrativeEvent??0,
  eventMemoryOriginsWithoutNarrativeEvent:eventEpistemicBridge?.counts.memoryOriginsWithoutNarrativeEvent??0,
  eventEpistemicComparisons:eventEpistemicBridge?.comparisons.length??0,
  eventEpistemicUnmatchedEntries:eventEpistemicBridge?.unmatchedEntryIds.length??0,
  memoryOriginsWithTemporalInversion:new Set(memoryOriginsWithTemporalInversionIds).size,
  memoryOriginsWithAmbiguousTemporalInversion:new Set(memoryOriginsWithAmbiguousTemporalInversionIds).size
 });
 return Object.freeze({version:NARRATIVE_PROJECT_CONTINUITY_SYNTHESIS_VERSION,projectId,chronology,knowledgeChronology,characterStateChronology,epistemicCoherence,...(causalChronology?{causalChronology}:{}),...(referenceCoherence?{referenceCoherence}:{}),...(eventConsequences?{eventConsequences}:{}),...(characterEvolution?{characterEvolution}:{}),...(referenceChainContext?{referenceChainContext}:{}),...(eventInterpretation?{eventInterpretation}:{}),...(crossDocumentTemporalAudit?{crossDocumentTemporalAudit}:{}),...(crossDocumentEventTrace?{crossDocumentEventTrace}:{}),...(eventEpistemicBridge?{eventEpistemicBridge}:{}),counts,reviewQueue:Object.freeze(reviewQueue),
 limitations:Object.freeze(["Este informe reúne auditorías existentes; no ejecuta una nueva interpretación del manuscrito.","Las referencias entre dominios deben existir previamente y conservar sus IDs; el agregador no deduce vínculos por proximidad, nombres o cronología editorial.","Los ciclos, entradas sin evento y señales epistemológicas se presentan como cola de revisión, no como errores narrativos confirmados.","Una relación temporal no demuestra causalidad ni explica un cambio de personaje.","Las señales epistemológicas describen estados de anotación comparados, no comprensión semántica ni estados mentales demostrados.","La ausencia de una faceta o evento en un informe no prueba su ausencia en la historia.",
 ...(eventEpistemicBridge?["Si un camino temporal explícito before/after sitúa el evento de memoria antes de su evento de origen declarado, se envía a revisión; no se declara contradicción semántica ni se corrige automáticamente.","memoryOriginsWithAmbiguousTemporalInversion cuenta por separado los casos cuyo camino de inversión contiene al menos una relación temporal marcada ambiguous; candidate no equivale a hecho confirmado."]:[]),"Los impactos de personajes se conservan como anotaciones auditadas pendientes de revisión; su integración no demuestra por sí sola atribución semántica ni causalidad.","La evolución interdocumental solo se integra cuando grupo, timeline, eventId, tipo de faceta, IDs y documento/revisión coinciden con el puente cronológico de estados.","Las referencias indirectas solo se contrastan con grupos de identidad mediante scopedCharacterId exacto; entityId no se interpreta como identidad de personaje y resolutionStatus permanece not-confirmed.",
 ...(eventInterpretation?["La interpretación por acontecimiento integra dossiers previamente auditados y conserva sus señales de revisión; el agregador no convierte anotaciones ambiguas en hechos ni genera inferencias nuevas."]:[]),
 ...(crossDocumentTemporalAudit?["Las relaciones temporales interdocumentales permanecen candidate/ambiguous y se envían a revisión; los ciclos solo se aceptan si sus aristas before/after cierran exactamente la ruta declarada."]:[]),
 ...(crossDocumentEventTrace?["Los trazados interdocumentales conectan IDs de eventos, impactos y relaciones ya anotados; el agregador no confirma identidad, papel narrativo ni causalidad a partir de coaparición."]:[]),
 ...(eventEpistemicBridge?["Las observaciones de memoria y conocimiento se vinculan a eventos por evidencia exacta; las referencias de origen ambiguas o sin nodo de evento permanecen en revisión y no se convierten en procedencia confirmada."]:[])] )});
}