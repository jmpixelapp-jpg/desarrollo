import type { NarrativeStorylineContextReport, StorylineEventNode } from "./narrative-storyline-context.js";
import type { TextEvidence } from "./contracts.js";

export const NARRATIVE_EVENT_CHAIN_AUDIT_VERSION="0.1.0" as const;
export interface NarrativeEventChainEdge {
 readonly edgeId:string; readonly fromEventId:string; readonly toEventId:string;
 readonly relation:string; readonly status:"candidate"|"ambiguous"|"supported";
 readonly evidence:TextEvidence; readonly sourceDocumentId:string; readonly targetDocumentId:string;
 readonly crossDocument:boolean;
}
export interface NarrativeEventChainNode {
 readonly eventId:string; readonly evidence:TextEvidence;
 readonly incomingTemporalEdgeIds:readonly string[]; readonly outgoingTemporalEdgeIds:readonly string[];
 readonly incomingCausalEdgeIds:readonly string[]; readonly outgoingCausalEdgeIds:readonly string[];
 readonly temporalBranching:"none"|"single-path"|"branching"|"converging"|"mixed-branching";
 readonly causalBranching:"none"|"single-path"|"branching"|"converging"|"mixed-branching";
}
export interface NarrativeEventCycleComponent { readonly eventIds:readonly string[]; readonly edgeIds:readonly string[]; readonly status:"structural-cycle-review-only"; }
export interface NarrativeEventChainAuditReport {
 readonly version:typeof NARRATIVE_EVENT_CHAIN_AUDIT_VERSION; readonly projectId:string;
 readonly nodes:readonly NarrativeEventChainNode[];
 readonly temporalEdges:readonly NarrativeEventChainEdge[];
 readonly causalEdges:readonly NarrativeEventChainEdge[];
 readonly correlationEdges:readonly NarrativeEventChainEdge[];
 readonly temporalCycleComponents:readonly NarrativeEventCycleComponent[];
 readonly causalCycleComponents:readonly NarrativeEventCycleComponent[];
 readonly counts:Readonly<{events:number;temporalEdges:number;ambiguousTemporalEdges:number;crossDocumentTemporalEdges:number;temporalCycleComponents:number;eventsInTemporalCycles:number;causalEdges:number;ambiguousCausalEdges:number;crossDocumentCausalEdges:number;causalCycleComponents:number;eventsInCausalCycles:number;correlationEdges:number;crossDocumentEventTransitions:number}>;
 readonly limitations:readonly string[];
}
function canonicalId(value:unknown):value is string{return typeof value==="string"&&value.length>0&&value.length<=256&&value.trim()===value;}
function validEvidence(e:TextEvidence,p:string):boolean{return !!e&&e.projectId===p&&typeof e.documentId==="string"&&!!e.documentId.trim()&&e.documentId===e.documentId.trim()&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start&&!(e.excerpt.length>0&&e.excerpt.charCodeAt(0)>=0xdc00&&e.excerpt.charCodeAt(0)<=0xdfff)&&!(e.excerpt.length>0&&e.excerpt.charCodeAt(e.excerpt.length-1)>=0xd800&&e.excerpt.charCodeAt(e.excerpt.length-1)<=0xdbff);}
function sameEvidence(a:TextEvidence,b:TextEvidence):boolean{return a.projectId===b.projectId&&a.documentId===b.documentId&&a.revision===b.revision&&a.start===b.start&&a.end===b.end&&a.excerpt===b.excerpt;}
function validEdgeEvidence(e:TextEvidence,p:string,source:StorylineEventNode,target:StorylineEventNode):boolean{return validEvidence(e,p)&&((e.documentId===source.evidence.documentId&&e.revision===source.evidence.revision)||(e.documentId===target.evidence.documentId&&e.revision===target.evidence.revision));}
function findCycleComponents(eventIds:readonly string[],edges:readonly NarrativeEventChainEdge[]):readonly NarrativeEventCycleComponent[]{
 const adjacency=new Map(eventIds.map(id=>[id,[] as string[]]));
 const reverse=new Map(eventIds.map(id=>[id,[] as string[]]));
 for(const edge of edges){adjacency.get(edge.fromEventId)!.push(edge.toEventId);reverse.get(edge.toEventId)!.push(edge.fromEventId);}
 const visited=new Set<string>(),order:string[]=[];
 for(const root of eventIds){
  if(visited.has(root))continue;
  const stack:Array<{id:string;next:number}>=[{id:root,next:0}];visited.add(root);
  while(stack.length){const top=stack[stack.length-1]!,neighbors=adjacency.get(top.id)!;
   if(top.next<neighbors.length){const next=neighbors[top.next++]!;if(!visited.has(next)){visited.add(next);stack.push({id:next,next:0});}}
   else{order.push(top.id);stack.pop();}
  }
 }
 const assigned=new Set<string>(),rawComponents:string[][]=[];
 for(let i=order.length-1;i>=0;i--){const root=order[i]!;if(assigned.has(root))continue;
  const members:string[]=[],stack=[root];assigned.add(root);
  while(stack.length){const id=stack.pop()!;members.push(id);for(const next of reverse.get(id)!)if(!assigned.has(next)){assigned.add(next);stack.push(next);}}
  rawComponents.push(members);
 }
 const componentByEvent=new Map<string,number>();
 rawComponents.forEach((members,index)=>members.forEach(id=>componentByEvent.set(id,index)));
 const internalEdgeIds=rawComponents.map(()=>[] as string[]);
 for(const edge of edges){const component=componentByEvent.get(edge.fromEventId);if(component!==undefined&&component===componentByEvent.get(edge.toEventId))internalEdgeIds[component]!.push(edge.edgeId);}
 const components:NarrativeEventCycleComponent[]=[];
 for(let i=0;i<rawComponents.length;i++){const members=rawComponents[i]!,edgeIds=internalEdgeIds[i]!;
  if(members.length>1||edgeIds.length>0)components.push(Object.freeze({eventIds:Object.freeze(members.sort()),edgeIds:Object.freeze(edgeIds.sort()),status:"structural-cycle-review-only"}));
 }
 return Object.freeze(components.sort((a,b)=>a.eventIds[0]!.localeCompare(b.eventIds[0]!)));
}
function branch(incoming:number,outgoing:number):NarrativeEventChainNode["temporalBranching"]{if(!incoming&&!outgoing)return "none";if(incoming>1&&outgoing>1)return "mixed-branching";if(incoming>1)return "converging";if(outgoing>1)return "branching";return "single-path";}
/**
 * Reconstruye conexiones dirigidas explícitamente anotadas. Temporalidad y causalidad
 * permanecen en grafos separados; no se deduce una de la otra ni del orden documental.
 */
export function auditNarrativeEventChains(input:{readonly storyline:NarrativeStorylineContextReport}):NarrativeEventChainAuditReport{
 const s=input?.storyline;if(!s||s.version!=="0.1.0"||!Array.isArray(s.events)||!Array.isArray(s.temporalEdges)||!Array.isArray(s.causalEdges))throw new TypeError("Se requiere un informe storyline compatible.");
 if(!s.projectId||!s.projectId.trim())throw new TypeError("projectId inválido.");
 const events=new Map<string,StorylineEventNode>();
 for(const e of s.events){if(!e||!canonicalId(e.eventId)||events.has(e.eventId)||!validEvidence(e.evidence,s.projectId)||!Array.isArray(e.cooccurringEntityIds)||e.cooccurringEntityIds.some((id:unknown)=>!canonicalId(id))||new Set(e.cooccurringEntityIds).size!==e.cooccurringEntityIds.length)throw new TypeError("Nodo de acontecimiento inválido o duplicado.");events.set(e.eventId,e);}
 const temporal:NarrativeEventChainEdge[]=[],causal:NarrativeEventChainEdge[]=[],correlation:NarrativeEventChainEdge[]=[];
 const temporalIds=new Set<string>(),causalIds=new Set<string>();
 for(const e of s.temporalEdges){
  if(!e||!canonicalId(e.relationId)||temporalIds.has(e.relationId)||!events.has(e.fromEventId)||!events.has(e.toEventId)||!validEdgeEvidence(e.evidence,s.projectId,events.get(e.fromEventId)!,events.get(e.toEventId)!)||!["after","before","sequence-unspecified","simultaneous","unresolved"].includes(e.relation)||!["candidate","ambiguous"].includes(e.status))throw new TypeError("Arista temporal inválida.");
  temporalIds.add(e.relationId);
  // Temporal edge direction follows only the explicit relation label; nondirectional labels are excluded.
  if(e.relation==="after"||e.relation==="before"){
   const from=e.relation==="after"?e.fromEventId:e.toEventId,to=e.relation==="after"?e.toEventId:e.fromEventId;
   const a=events.get(from)!,b=events.get(to)!;
   temporal.push(Object.freeze({edgeId:e.relationId,fromEventId:from,toEventId:to,relation:e.relation,status:e.status,evidence:Object.freeze({...e.evidence}),sourceDocumentId:a.evidence.documentId,targetDocumentId:b.evidence.documentId,crossDocument:a.evidence.documentId!==b.evidence.documentId}));
  }
 }
 for(const e of s.causalEdges){
  if(!e||!canonicalId(e.linkId)||causalIds.has(e.linkId)||!events.has(e.causeEventId)||!events.has(e.effectEventId)||!validEdgeEvidence(e.evidence,s.projectId,events.get(e.causeEventId)!,events.get(e.effectEventId)!)||!["causes","contributes-to","enables","prevents","correlates-with"].includes(e.relation)||!["supported","ambiguous"].includes(e.status))throw new TypeError("Arista causal inválida.");
  causalIds.add(e.linkId);const a=events.get(e.causeEventId)!,b=events.get(e.effectEventId)!;
  const edge=Object.freeze({edgeId:e.linkId,fromEventId:e.causeEventId,toEventId:e.effectEventId,relation:e.relation,status:e.status,evidence:Object.freeze({...e.evidence}),sourceDocumentId:a.evidence.documentId,targetDocumentId:b.evidence.documentId,crossDocument:a.evidence.documentId!==b.evidence.documentId});
  if(e.relation==="correlates-with")correlation.push(edge);else causal.push(edge);
 }
 const temporalIncoming=new Map([...events.keys()].map(id=>[id,[] as string[]])),temporalOutgoing=new Map([...events.keys()].map(id=>[id,[] as string[]]));
 const causalIncoming=new Map([...events.keys()].map(id=>[id,[] as string[]])),causalOutgoing=new Map([...events.keys()].map(id=>[id,[] as string[]]));
 for(const edge of temporal){temporalIncoming.get(edge.toEventId)!.push(edge.edgeId);temporalOutgoing.get(edge.fromEventId)!.push(edge.edgeId);}
 for(const edge of causal){causalIncoming.get(edge.toEventId)!.push(edge.edgeId);causalOutgoing.get(edge.fromEventId)!.push(edge.edgeId);}
 const nodes=[...events.values()].map(e=>{const ti=temporalIncoming.get(e.eventId)!,to=temporalOutgoing.get(e.eventId)!,ci=causalIncoming.get(e.eventId)!,co=causalOutgoing.get(e.eventId)!;return Object.freeze({eventId:e.eventId,evidence:e.evidence,incomingTemporalEdgeIds:Object.freeze(ti.sort()),outgoingTemporalEdgeIds:Object.freeze(to.sort()),incomingCausalEdgeIds:Object.freeze(ci.sort()),outgoingCausalEdgeIds:Object.freeze(co.sort()),temporalBranching:branch(ti.length,to.length),causalBranching:branch(ci.length,co.length)});}).sort((a,b)=>a.evidence.documentId.localeCompare(b.evidence.documentId)||a.evidence.start-b.evidence.start||a.eventId.localeCompare(b.eventId));
 const transitions=new Set([...temporal,...causal].filter(e=>e.crossDocument).map(e=>e.fromEventId+"->"+e.toEventId));
 const temporalCycleComponents=findCycleComponents([...events.keys()],temporal);
 const causalCycleComponents=findCycleComponents([...events.keys()],causal);
 return Object.freeze({version:NARRATIVE_EVENT_CHAIN_AUDIT_VERSION,projectId:s.projectId,nodes:Object.freeze(nodes),temporalEdges:Object.freeze(temporal),causalEdges:Object.freeze(causal),correlationEdges:Object.freeze(correlation),temporalCycleComponents,causalCycleComponents,counts:Object.freeze({events:nodes.length,temporalEdges:temporal.length,ambiguousTemporalEdges:temporal.filter(e=>e.status==="ambiguous").length,crossDocumentTemporalEdges:temporal.filter(e=>e.crossDocument).length,temporalCycleComponents:temporalCycleComponents.length,eventsInTemporalCycles:new Set(temporalCycleComponents.flatMap(x=>x.eventIds)).size,causalEdges:causal.filter(e=>e.status==="supported").length,ambiguousCausalEdges:causal.filter(e=>e.status==="ambiguous").length,crossDocumentCausalEdges:causal.filter(e=>e.crossDocument).length,causalCycleComponents:causalCycleComponents.length,eventsInCausalCycles:new Set(causalCycleComponents.flatMap(x=>x.eventIds)).size,correlationEdges:correlation.length,crossDocumentEventTransitions:transitions.size}),limitations:Object.freeze(["Solo se orientan las relaciones temporales explícitas after y before; simultaneous, sequence-unspecified y unresolved se conservan fuera de las aristas dirigidas.", "Las aristas temporales siguen siendo candidate o ambiguous, no cronología validada.", "Las aristas causales proceden de anotaciones upstream y conservan supported/ambiguous; esta auditoría no valida la interpretación causal.", "correlates-with se mantiene separado y nunca se presenta como causalidad.", "Las transiciones entre documentos se identifican por los IDs de los eventos y los documentos de sus nodos; no ordenan los documentos ni establecen continuidad de identidad.", "La ramificación describe topología de aristas, no caminos narrativos completos ni relaciones implícitas.", "Los ciclos temporales y causales se reportan como componentes estructurales para revisión; no se corrigen automáticamente ni se interpretan como contradicción semántica confirmada.", "La evidencia de cada arista debe pertenecer al documento y revisión de al menos uno de sus eventos extremos; no se aceptan referencias huérfanas a otros documentos.", "La ausencia de aristas no demuestra ausencia de relaciones en el texto; requiere revisión humana y no equivale a comprensión humana validada."])});
}
