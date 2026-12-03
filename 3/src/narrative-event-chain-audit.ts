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
export interface NarrativeEventChainAuditReport {
 readonly version:typeof NARRATIVE_EVENT_CHAIN_AUDIT_VERSION; readonly projectId:string;
 readonly nodes:readonly NarrativeEventChainNode[];
 readonly temporalEdges:readonly NarrativeEventChainEdge[];
 readonly causalEdges:readonly NarrativeEventChainEdge[];
 readonly correlationEdges:readonly NarrativeEventChainEdge[];
 readonly counts:Readonly<{events:number;temporalEdges:number;ambiguousTemporalEdges:number;crossDocumentTemporalEdges:number;causalEdges:number;ambiguousCausalEdges:number;crossDocumentCausalEdges:number;correlationEdges:number;crossDocumentEventTransitions:number}>;
 readonly limitations:readonly string[];
}
function validEvidence(e:TextEvidence,p:string):boolean{return !!e&&e.projectId===p&&typeof e.documentId==="string"&&!!e.documentId.trim()&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start;}
function sameEvidence(a:TextEvidence,b:TextEvidence):boolean{return a.projectId===b.projectId&&a.documentId===b.documentId&&a.revision===b.revision&&a.start===b.start&&a.end===b.end&&a.excerpt===b.excerpt;}
function anchoredToEndpointEvidence(edge:TextEvidence,source:TextEvidence,target:TextEvidence):boolean{return (edge.documentId===source.documentId&&edge.revision===source.revision)||(edge.documentId===target.documentId&&edge.revision===target.revision);}
function branch(incoming:number,outgoing:number):NarrativeEventChainNode["temporalBranching"]{if(!incoming&&!outgoing)return "none";if(incoming>1&&outgoing>1)return "mixed-branching";if(incoming>1)return "converging";if(outgoing>1)return "branching";return "single-path";}
/**
 * Reconstruye conexiones dirigidas explícitamente anotadas. Temporalidad y causalidad
 * permanecen en grafos separados; no se deduce una de la otra ni del orden documental.
 */
export function auditNarrativeEventChains(input:{readonly storyline:NarrativeStorylineContextReport}):NarrativeEventChainAuditReport{
 const s=input?.storyline;if(!s||s.version!=="0.1.0"||!Array.isArray(s.events)||!Array.isArray(s.temporalEdges)||!Array.isArray(s.causalEdges))throw new TypeError("Se requiere un informe storyline compatible.");
 if(!s.projectId||!s.projectId.trim())throw new TypeError("projectId inválido.");
 const events=new Map<string,StorylineEventNode>();
 for(const e of s.events){if(!e||typeof e.eventId!=="string"||!e.eventId.trim()||events.has(e.eventId)||!validEvidence(e.evidence,s.projectId))throw new TypeError("Nodo de acontecimiento inválido o duplicado.");events.set(e.eventId,e);}
 const temporal:NarrativeEventChainEdge[]=[],causal:NarrativeEventChainEdge[]=[],correlation:NarrativeEventChainEdge[]=[];
 const temporalIds=new Set<string>(),causalIds=new Set<string>();
 for(const e of s.temporalEdges){
  if(!e||!e.relationId||temporalIds.has(e.relationId)||!events.has(e.fromEventId)||!events.has(e.toEventId)||!validEvidence(e.evidence,s.projectId)||!["after","before","sequence-unspecified","simultaneous","unresolved"].includes(e.relation)||!["candidate","ambiguous"].includes(e.status))throw new TypeError("Arista temporal inválida.");
  const temporalSource=events.get(e.fromEventId)!,temporalTarget=events.get(e.toEventId)!;
  if(!anchoredToEndpointEvidence(e.evidence,temporalSource.evidence,temporalTarget.evidence))throw new TypeError("La evidencia temporal debe pertenecer a uno de los documentos y revisiones de sus extremos.");
  temporalIds.add(e.relationId);
  // Temporal edge direction follows only the explicit relation label; nondirectional labels are excluded.
  if(e.relation==="after"||e.relation==="before"){
   const from=e.relation==="after"?e.fromEventId:e.toEventId,to=e.relation==="after"?e.toEventId:e.fromEventId;
   const a=events.get(from)!,b=events.get(to)!;
   temporal.push(Object.freeze({edgeId:e.relationId,fromEventId:from,toEventId:to,relation:e.relation,status:e.status,evidence:Object.freeze({...e.evidence}),sourceDocumentId:a.evidence.documentId,targetDocumentId:b.evidence.documentId,crossDocument:a.evidence.documentId!==b.evidence.documentId}));
  }
 }
 for(const e of s.causalEdges){
  if(!e||!e.linkId||causalIds.has(e.linkId)||!events.has(e.causeEventId)||!events.has(e.effectEventId)||!validEvidence(e.evidence,s.projectId)||!["causes","contributes-to","enables","prevents","correlates-with"].includes(e.relation)||!["supported","ambiguous"].includes(e.status))throw new TypeError("Arista causal inválida.");
  const a=events.get(e.causeEventId)!,b=events.get(e.effectEventId)!;
  if(!anchoredToEndpointEvidence(e.evidence,a.evidence,b.evidence))throw new TypeError("La evidencia causal debe pertenecer a uno de los documentos y revisiones de sus extremos.");
  causalIds.add(e.linkId);
  const edge=Object.freeze({edgeId:e.linkId,fromEventId:e.causeEventId,toEventId:e.effectEventId,relation:e.relation,status:e.status,evidence:Object.freeze({...e.evidence}),sourceDocumentId:a.evidence.documentId,targetDocumentId:b.evidence.documentId,crossDocument:a.evidence.documentId!==b.evidence.documentId});
  if(e.relation==="correlates-with")correlation.push(edge);else causal.push(edge);
 }
 const temporalIncoming=new Map<string,NarrativeEventChainEdge[]>(),temporalOutgoing=new Map<string,NarrativeEventChainEdge[]>(),causalIncoming=new Map<string,NarrativeEventChainEdge[]>(),causalOutgoing=new Map<string,NarrativeEventChainEdge[]>();
 for(const id of events.keys()){temporalIncoming.set(id,[]);temporalOutgoing.set(id,[]);causalIncoming.set(id,[]);causalOutgoing.set(id,[]);}
 for(const edge of temporal){temporalIncoming.get(edge.toEventId)!.push(edge);temporalOutgoing.get(edge.fromEventId)!.push(edge);}
 for(const edge of causal){causalIncoming.get(edge.toEventId)!.push(edge);causalOutgoing.get(edge.fromEventId)!.push(edge);}
 const nodes=[...events.values()].map(e=>{const ti=temporalIncoming.get(e.eventId)!,to=temporalOutgoing.get(e.eventId)!,ci=causalIncoming.get(e.eventId)!,co=causalOutgoing.get(e.eventId)!;return Object.freeze({eventId:e.eventId,evidence:e.evidence,incomingTemporalEdgeIds:Object.freeze(ti.map(x=>x.edgeId).sort()),outgoingTemporalEdgeIds:Object.freeze(to.map(x=>x.edgeId).sort()),incomingCausalEdgeIds:Object.freeze(ci.map(x=>x.edgeId).sort()),outgoingCausalEdgeIds:Object.freeze(co.map(x=>x.edgeId).sort()),temporalBranching:branch(ti.length,to.length),causalBranching:branch(ci.length,co.length)});}).sort((a,b)=>a.evidence.documentId.localeCompare(b.evidence.documentId)||a.evidence.start-b.evidence.start||a.eventId.localeCompare(b.eventId));
 const transitions=new Set([...temporal,...causal].filter(e=>e.crossDocument).map(e=>e.fromEventId+"->"+e.toEventId));
 return Object.freeze({version:NARRATIVE_EVENT_CHAIN_AUDIT_VERSION,projectId:s.projectId,nodes:Object.freeze(nodes),temporalEdges:Object.freeze(temporal),causalEdges:Object.freeze(causal),correlationEdges:Object.freeze(correlation),counts:Object.freeze({events:nodes.length,temporalEdges:temporal.length,ambiguousTemporalEdges:temporal.filter(e=>e.status==="ambiguous").length,crossDocumentTemporalEdges:temporal.filter(e=>e.crossDocument).length,causalEdges:causal.filter(e=>e.status==="supported").length,ambiguousCausalEdges:causal.filter(e=>e.status==="ambiguous").length,crossDocumentCausalEdges:causal.filter(e=>e.crossDocument).length,correlationEdges:correlation.length,crossDocumentEventTransitions:transitions.size}),limitations:Object.freeze(["Solo se orientan las relaciones temporales explícitas after y before; simultaneous, sequence-unspecified y unresolved se conservan fuera de las aristas dirigidas.", "Las aristas temporales siguen siendo candidate o ambiguous, no cronología validada.", "La evidencia de cada relación debe estar anclada a la revisión de al menos uno de los acontecimientos extremos.", "Las aristas causales proceden de anotaciones upstream y conservan supported/ambiguous; esta auditoría no valida la interpretación causal.", "correlates-with se mantiene separado y nunca se presenta como causalidad.", "Las transiciones entre documentos se identifican por los IDs de los eventos y los documentos de sus nodos; no ordenan los documentos ni establecen continuidad de identidad.", "La ramificación describe topología de aristas, no caminos narrativos completos ni relaciones implícitas.", "Las adyacencias temporales y causales se indexan en una pasada; no se filtra el grafo completo por cada acontecimiento.", "La ausencia de aristas no demuestra ausencia de relaciones en el texto; requiere revisión humana y no equivale a comprensión humana validada."])});
}
