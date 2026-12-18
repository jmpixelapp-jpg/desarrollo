import type { NarrativeCharacterKnowledgeEvolutionReport, NarrativeKnowledgeEvolutionEntry } from "./narrative-character-knowledge-evolution.js";
import type { NarrativeEpistemicTrajectoryReport } from "./narrative-epistemic-trajectories.js";
import type { NarrativeEventChainAuditReport, NarrativeEventChainEdge } from "./narrative-event-chain-audit.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_EVENT_EPISTEMIC_BRIDGE_VERSION="0.2.0" as const;
export interface EventKnowledgeEdgeTrace extends NarrativeEventChainEdge { readonly direction:"incoming"|"outgoing"; }
export interface EventKnowledgeObservation {
 readonly domain:"knowledge"|"memory";readonly eventId:string;readonly entryId:string;readonly continuityGroupId:string;readonly itemId:string;readonly timelineId:string;
 readonly eventKind:string;readonly epistemicOrOriginKind:string;readonly sourceStatus:"supported"|"ambiguous";
 readonly sourceEventId?:string;readonly sourceEventEntryId?:string;readonly sourceEventDomain?:"knowledge"|"memory";readonly sourceEventResolution?:"linked-supported"|"linked-ambiguous"|"external-unresolved";readonly sourceEventChainEventId?:string;
 readonly evidence:TextEvidence;readonly incomingTemporalEdgeIds:readonly string[];readonly outgoingTemporalEdgeIds:readonly string[];
 readonly incomingCausalEdgeIds:readonly string[];readonly outgoingCausalEdgeIds:readonly string[];
 readonly temporalEdges:readonly EventKnowledgeEdgeTrace[];readonly causalEdges:readonly EventKnowledgeEdgeTrace[];
}
export interface EventEpistemicComparison {
 readonly findingId:string;readonly knowledgeId:string;readonly timelineId:string;readonly status:string;
 readonly leftEventId:string;readonly rightEventId:string;readonly leftEntryId:string;readonly rightEntryId:string;
 readonly sameAnnotationState:boolean;readonly comparable:boolean;
}
export interface NarrativeEventEpistemicBridgeReport {
 readonly version:typeof NARRATIVE_EVENT_EPISTEMIC_BRIDGE_VERSION;readonly projectId:string;
 readonly observations:readonly EventKnowledgeObservation[];readonly comparisons:readonly EventEpistemicComparison[];
 readonly unmatchedEntryIds:readonly string[];
 readonly counts:Readonly<{events:number;knowledgeEntries:number;memoryEntries:number;matchedObservations:number;matchedMemoryObservations:number;memoryOriginsWithSourceEvent:number;memoryOriginsLinkedToNarrativeEvent:number;memoryOriginsWithoutNarrativeEvent:number;unmatchedEntries:number;trajectoryCheckpoints:number;eventComparisons:number;ambiguousObservations:number;ambiguousMemoryOrigins:number;unresolvedMemoryOrigins:number}>;
 readonly limitations:readonly string[];
}
function evidenceKey(e:TextEvidence):string{return JSON.stringify([e.projectId,e.documentId,e.revision,e.start,e.end,e.excerpt]);}
function matchEvent(e:TextEvidence,nodes:readonly NarrativeEventChainAuditReport["nodes"][number][]):string|undefined{return nodes.find(n=>evidenceKey(n.evidence)===evidenceKey(e))?.eventId;}
/**
 * Une anotaciones epistemológicas y cadenas de eventos únicamente cuando comparten
 * exactamente el mismo tramo de evidencia documental. No interpreta ni propaga estados mentales.
 */
export function integrateNarrativeEventEpistemicBridge(input:{
 readonly evolution:NarrativeCharacterKnowledgeEvolutionReport;
 readonly trajectories:NarrativeEpistemicTrajectoryReport;
 readonly eventChains:NarrativeEventChainAuditReport;
}):NarrativeEventEpistemicBridgeReport{
 const {evolution,trajectories,eventChains}=input??{} as typeof input;
 if(!evolution||!trajectories||!eventChains||evolution.version!=="0.1.0"||!["0.1.0","0.2.0"].includes(trajectories.version as string)||eventChains.version!=="0.1.0"||!Array.isArray(evolution.tracks)||!Array.isArray(trajectories.findings)||!Array.isArray(eventChains.nodes))throw new TypeError("Se requieren informes compatibles de evolución, trayectorias y cadenas de eventos.");
 if(!evolution.projectId||evolution.projectId!==trajectories.projectId||evolution.projectId!==eventChains.projectId)throw new RangeError("Los informes deben pertenecer al mismo proyecto.");
 const nodes=new Map(eventChains.nodes.map(n=>[n.eventId,n]));if(nodes.size!==eventChains.nodes.length)throw new RangeError("eventId duplicado en cadenas de eventos.");
 const byEvidence=new Map<string,string>();for(const n of eventChains.nodes){const k=evidenceKey(n.evidence);if(byEvidence.has(k))throw new RangeError("Dos eventos comparten exactamente el mismo tramo de evidencia; enlace ambiguo.");byEvidence.set(k,n.eventId);}
 const validateEdgeAdjacency=(kind:"temporal"|"causal",edges:readonly NarrativeEventChainEdge[])=>{
  const expectedIncoming=new Map<string,string[]>(),expectedOutgoing=new Map<string,string[]>(),edgeIds=new Set<string>();
  for(const node of nodes.values()){expectedIncoming.set(node.eventId,[]);expectedOutgoing.set(node.eventId,[]);}
  for(const edge of edges){
   if(typeof edge.edgeId!=="string"||!edge.edgeId.trim()||edgeIds.has(edge.edgeId))throw new RangeError("La cadena de eventos contiene edgeId "+kind+" ausente o duplicado.");
   edgeIds.add(edge.edgeId);
   const source=nodes.get(edge.fromEventId),target=nodes.get(edge.toEventId);
   const outgoing=expectedOutgoing.get(edge.fromEventId),incoming=expectedIncoming.get(edge.toEventId);
   if(!source||!target||!outgoing||!incoming)throw new RangeError("Arista "+kind+" sin evento extremo.");
   const evidence=edge.evidence;
   if(!evidence||evidence.projectId!==evolution.projectId||
      ![source.evidence.documentId,target.evidence.documentId].includes(evidence.documentId)||
      evidence.documentId!== (evidence.documentId===source.evidence.documentId?source.evidence.documentId:target.evidence.documentId)||
      !Number.isSafeInteger(evidence.revision)||evidence.revision<0||
      !Number.isSafeInteger(evidence.start)||!Number.isSafeInteger(evidence.end)||
      evidence.start<0||evidence.end<=evidence.start||typeof evidence.excerpt!=="string"||
      evidence.excerpt.length!==evidence.end-evidence.start||
      edge.sourceDocumentId!==source.evidence.documentId||
      edge.targetDocumentId!==target.evidence.documentId||
      edge.crossDocument!==(source.evidence.documentId!==target.evidence.documentId)||
      !["candidate","ambiguous","supported"].includes(edge.status)||
      typeof edge.relation!=="string"||!edge.relation.trim()){
     throw new RangeError("Metadatos, evidencia o estado de arista "+kind+" incompatibles con sus eventos extremos.");
   }
   const allowedRelations=kind==="temporal"?["before","after"]:["causes","contributes-to","enables","prevents"];
   if(!allowedRelations.includes(edge.relation))throw new RangeError("Relación "+kind+" no admitida en la cadena de eventos.");
   const endpointRevision=evidence.documentId===source.evidence.documentId
      ?source.evidence.revision:target.evidence.revision;
   if(evidence.revision!==endpointRevision)throw new RangeError("La revisión de evidencia de arista "+kind+" no coincide con el evento extremo.");
   outgoing.push(edge.edgeId);incoming.push(edge.edgeId);
  }
  // Build expected sets once: array.includes per declared edge makes a
  // high-degree event quadratic and lets adversarial graphs exhaust CPU.
  const expectedIncomingSets=new Map<string,Set<string>>();
  const expectedOutgoingSets=new Map<string,Set<string>>();
  for(const [eventId,ids] of expectedIncoming)expectedIncomingSets.set(eventId,new Set(ids));
  for(const [eventId,ids] of expectedOutgoing)expectedOutgoingSets.set(eventId,new Set(ids));
  const verify=(actual:readonly string[],expected:Set<string>,label:string)=>{
   if(!Array.isArray(actual)||actual.length!==expected.size||new Set(actual).size!==actual.length||
      actual.some(id=>!expected.has(id)))throw new RangeError("La adyacencia "+kind+" declarada en "+label+" no coincide con las aristas y sus extremos.");
  };
  for(const node of nodes.values()){
   verify(kind==="temporal"?node.incomingTemporalEdgeIds:node.incomingCausalEdgeIds,expectedIncomingSets.get(node.eventId)!,node.eventId+" incoming");
   verify(kind==="temporal"?node.outgoingTemporalEdgeIds:node.outgoingCausalEdgeIds,expectedOutgoingSets.get(node.eventId)!,node.eventId+" outgoing");
  }
 };
 validateEdgeAdjacency("temporal",eventChains.temporalEdges);
 validateEdgeAdjacency("causal",eventChains.causalEdges);
 const edgeIndex=new Map<string,{it:string[];ot:string[];ic:string[];oc:string[];temporal:EventKnowledgeEdgeTrace[];causal:EventKnowledgeEdgeTrace[]}>();
 for(const n of eventChains.nodes)edgeIndex.set(n.eventId,{it:[...n.incomingTemporalEdgeIds],ot:[...n.outgoingTemporalEdgeIds],ic:[...n.incomingCausalEdgeIds],oc:[...n.outgoingCausalEdgeIds],temporal:[],causal:[]});
 for(const edge of eventChains.temporalEdges){const from=edgeIndex.get(edge.fromEventId),to=edgeIndex.get(edge.toEventId);if(!from||!to)throw new RangeError("Arista temporal sin evento extremo.");from.temporal.push(Object.freeze({...edge,direction:"outgoing"}));to.temporal.push(Object.freeze({...edge,direction:"incoming"}));}
 for(const edge of eventChains.causalEdges){const from=edgeIndex.get(edge.fromEventId),to=edgeIndex.get(edge.toEventId);if(!from||!to)throw new RangeError("Arista causal sin evento extremo.");from.causal.push(Object.freeze({...edge,direction:"outgoing"}));to.causal.push(Object.freeze({...edge,direction:"incoming"}));}
 for(const edges of edgeIndex.values()){edges.temporal.sort((a,b)=>a.edgeId.localeCompare(b.edgeId)||a.direction.localeCompare(b.direction));edges.causal.sort((a,b)=>a.edgeId.localeCompare(b.edgeId)||a.direction.localeCompare(b.direction));}
 const entries=new Map<string,NarrativeKnowledgeEvolutionEntry>();
 const knowledgeEntries=new Map<string,NarrativeKnowledgeEvolutionEntry>();
 const entriesBySourceEventId=new Map<string,NarrativeKnowledgeEvolutionEntry>();
 const entryIdsByEvidence=new Map<string,Set<string>>();
 let knowledgeEntryCount=0,memoryEntryCount=0;
 for(const track of evolution.tracks){for(const entry of track.entries){
  if(entry.domain!==track.domain||entries.has(entry.entryId))throw new RangeError("Entrada de evolución duplicada o dominio incompatible.");
  entries.set(entry.entryId,entry);
  const sourceEventPrefix=entry.domain+":";
  if(entry.entryId.startsWith(sourceEventPrefix)){const sourceEventKey=entry.entryId.slice(sourceEventPrefix.length);if(entriesBySourceEventId.has(sourceEventKey))throw new RangeError("eventId duplicado en evolución de conocimiento y memoria.");entriesBySourceEventId.set(sourceEventKey,entry);}
  if(entry.domain==="knowledge"){
   knowledgeEntryCount++;knowledgeEntries.set(entry.entryId,entry);
   const key=evidenceKey(entry.evidence);let ids=entryIdsByEvidence.get(key);if(!ids){ids=new Set<string>();entryIdsByEvidence.set(key,ids);}ids.add(entry.entryId);
  }else memoryEntryCount++;
 }}
 const observations:EventKnowledgeObservation[]=[],matched=new Map<string,string>();
 for(const entry of entries.values()){
  const eventId=byEvidence.get(evidenceKey(entry.evidence));if(!eventId)continue;
  const n=nodes.get(eventId)!,edges=edgeIndex.get(eventId)!;matched.set(entry.entryId,eventId);
  const sourceEntry=entry.sourceEventId===undefined?undefined:entriesBySourceEventId.get(entry.sourceEventId);
  const sourceEventChainEventId=sourceEntry?byEvidence.get(evidenceKey(sourceEntry.evidence)):undefined;
  observations.push(Object.freeze({domain:entry.domain,eventId,entryId:entry.entryId,continuityGroupId:entry.continuityGroupId,itemId:entry.itemId,timelineId:entry.timelineId,eventKind:entry.eventKind,epistemicOrOriginKind:entry.epistemicOrOriginKind,sourceStatus:entry.sourceStatus,...(entry.sourceEventId!==undefined?{sourceEventId:entry.sourceEventId,sourceEventResolution:entry.sourceEventResolution,...(sourceEntry!==undefined?{sourceEventEntryId:sourceEntry.entryId,sourceEventDomain:sourceEntry.domain}:{}),...(sourceEventChainEventId!==undefined?{sourceEventChainEventId}:{})}:{}),evidence:Object.freeze({...entry.evidence}),incomingTemporalEdgeIds:Object.freeze([...edges.it]),outgoingTemporalEdgeIds:Object.freeze([...edges.ot]),incomingCausalEdgeIds:Object.freeze([...edges.ic]),outgoingCausalEdgeIds:Object.freeze([...edges.oc]),temporalEdges:Object.freeze([...edges.temporal]),causalEdges:Object.freeze([...edges.causal])}));
 }
 observations.sort((a,b)=>a.eventId.localeCompare(b.eventId)||a.entryId.localeCompare(b.entryId));
 const comparisons:EventEpistemicComparison[]=[];let trajectoryCheckpoints=0;
 for(const finding of trajectories.findings){for(const checkpoint of finding.checkpoints){trajectoryCheckpoints++;const leftEntry=knowledgeEntries.get(checkpoint.leftEntryId),rightEntry=knowledgeEntries.get(checkpoint.rightEntryId);if(!leftEntry||!rightEntry){const leftEvidenceEntryIds=entryIdsByEvidence.get(evidenceKey(checkpoint.leftEvidence));const rightEvidenceEntryIds=entryIdsByEvidence.get(evidenceKey(checkpoint.rightEvidence));if((leftEvidenceEntryIds&&!leftEvidenceEntryIds.has(checkpoint.leftEntryId))||(rightEvidenceEntryIds&&!rightEvidenceEntryIds.has(checkpoint.rightEntryId)))throw new RangeError("La evidencia del checkpoint no corresponde a sus IDs de entrada.");continue;}if(evidenceKey(leftEntry.evidence)!==evidenceKey(checkpoint.leftEvidence)||evidenceKey(rightEntry.evidence)!==evidenceKey(checkpoint.rightEvidence))throw new RangeError("La evidencia del checkpoint no corresponde a sus IDs de entrada.");if(leftEntry.itemId!==finding.knowledgeId||rightEntry.itemId!==finding.knowledgeId||leftEntry.timelineId!==finding.timelineId||rightEntry.timelineId!==finding.timelineId)throw new RangeError("Las entradas del checkpoint no corresponden al conocimiento y línea temporal del hallazgo.");const leftEventId=byEvidence.get(evidenceKey(checkpoint.leftEvidence)),rightEventId=byEvidence.get(evidenceKey(checkpoint.rightEvidence));if(!leftEventId||!rightEventId)continue;comparisons.push(Object.freeze({findingId:finding.findingId,knowledgeId:finding.knowledgeId,timelineId:finding.timelineId,status:finding.status,leftEventId,rightEventId,leftEntryId:checkpoint.leftEntryId,rightEntryId:checkpoint.rightEntryId,sameAnnotationState:checkpoint.sameAnnotationState,comparable:checkpoint.comparable}));}}
 const unmatched=[...entries.keys()].filter(id=>!matched.has(id)).sort();
 return Object.freeze({version:NARRATIVE_EVENT_EPISTEMIC_BRIDGE_VERSION,projectId:evolution.projectId,observations:Object.freeze(observations),comparisons:Object.freeze(comparisons),unmatchedEntryIds:Object.freeze(unmatched),counts:Object.freeze({events:nodes.size,knowledgeEntries:knowledgeEntryCount,memoryEntries:memoryEntryCount,matchedObservations:observations.filter(o=>o.domain==="knowledge").length,matchedMemoryObservations:observations.filter(o=>o.domain==="memory").length,memoryOriginsWithSourceEvent:Array.from(entries.values()).filter(e=>e.domain==="memory"&&e.sourceEventId!==undefined).length,memoryOriginsLinkedToNarrativeEvent:Array.from(entries.values()).filter(e=>e.domain==="memory"&&e.sourceEventId!==undefined&&(()=>{const source=entriesBySourceEventId.get(e.sourceEventId!);return source!==undefined&&byEvidence.has(evidenceKey(source.evidence));})()).length,memoryOriginsWithoutNarrativeEvent:Array.from(entries.values()).filter(e=>e.domain==="memory"&&e.sourceEventId!==undefined&&(!entriesBySourceEventId.has(e.sourceEventId)||!byEvidence.has(evidenceKey(entriesBySourceEventId.get(e.sourceEventId)!.evidence)))).length,unmatchedEntries:unmatched.length,trajectoryCheckpoints,eventComparisons:comparisons.length,ambiguousObservations:observations.filter(o=>o.domain==="knowledge"&&o.sourceStatus==="ambiguous").length,ambiguousMemoryOrigins:entries.size?Array.from(entries.values()).filter(e=>e.domain==="memory"&&e.sourceEventResolution==="linked-ambiguous").length:0,unresolvedMemoryOrigins:Array.from(entries.values()).filter(e=>e.domain==="memory"&&e.sourceEventResolution==="external-unresolved").length}),limitations:Object.freeze(["El enlace de conocimiento y memoria con eventos requiere coincidencia exacta de projectId, documentId, revision, offsets y excerpt; no usa proximidad ni similitud textual.", "Si dos eventos comparten exactamente el mismo tramo de evidencia, el proceso falla en vez de elegir uno arbitrariamente.", "Las observaciones muestran anotaciones de conocimiento o memoria vinculadas a un mismo tramo textual que un evento, no prueban que el evento haya causado adquisición, pérdida, recuerdo o cambio de conocimiento.", "Los IDs de continuidad conservan su estado upstream; no se resuelve identidad real.", "Las comparaciones reproducen etiquetas y comparabilidad de trayectorias ya calculadas; no interpretan estados mentales ni verdad.", "Las observaciones exponen las aristas temporales y causales adyacentes con dirección, relación, estado y evidencia upstream; esa proximidad de grafo no demuestra adquisición, transmisión ni origen verdadero de un recuerdo.", "Las entradas sin coincidencia exacta quedan en unmatchedEntryIds; su ausencia no implica falta de conocimiento o de evento.", "No se infieren cronología, causalidad, correferencia ni caminos narrativos no anotados; requiere revisión humana y no equivale a comprensión validada en 30 idiomas."])});
}
