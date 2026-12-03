import type { NarrativeReferenceChainContextReport, NarrativeReferenceChainLinkedClaim } from "./narrative-reference-chain-context.js";

export const NARRATIVE_REFERENCE_CHAIN_CYCLE_AUDIT_VERSION = "0.1.0" as const;
export interface NarrativeReferenceChainCycle {
 readonly entityIds:readonly string[];
 readonly claimIds:readonly string[];
 readonly cycleKind:"directed-cycle";
 readonly reviewStatus:"structural-cycle-not-semantic-contradiction";
}
export interface NarrativeReferenceReciprocalPattern {
 readonly entityPair:readonly [string,string];
 readonly forwardClaimIds:readonly string[];
 readonly reverseClaimIds:readonly string[];
 readonly relationKinds:readonly string[];
 readonly reviewStatus:"reciprocal-direction-review-not-proven-contradiction";
}
export interface NarrativeReferenceChainCycleAuditReport {
 readonly version:typeof NARRATIVE_REFERENCE_CHAIN_CYCLE_AUDIT_VERSION;
 readonly projectId:string;
 readonly cycles:readonly NarrativeReferenceChainCycle[];
 readonly reciprocalPatterns:readonly NarrativeReferenceReciprocalPattern[];
 readonly counts:Readonly<{contexts:number;uniqueClaims:number;cyclicComponents:number;entitiesInCycles:number;reciprocalPatterns:number;ambiguousClaimsInCycles:number;identityConflictClaimsInCycles:number}>;
 readonly limitations:readonly string[];
}
interface Edge {source:string;target:string;claim:NarrativeReferenceChainLinkedClaim;}
function edgeOf(claim:NarrativeReferenceChainLinkedClaim):Edge {
 return claim.matchedEndpoint==="source"
  ?{source:claim.matchedEntityId,target:claim.relatedEndpoint.entityId,claim}
  :{source:claim.relatedEndpoint.entityId,target:claim.matchedEntityId,claim};
}
/** Auditoría estructural de ciclos en relaciones explícitas; no interpreta su semántica. */
export function auditNarrativeReferenceChainCycles(input:{readonly chains:NarrativeReferenceChainContextReport}):NarrativeReferenceChainCycleAuditReport {
 const report=input?.chains;
 if(!report||report.version!=="0.1.0"||!Array.isArray(report.items)||typeof report.projectId!=="string"||!report.projectId.trim())throw new TypeError("Se requiere un informe de cadenas válido.");
 const claims=new Map<string,NarrativeReferenceChainLinkedClaim>();
 for(const item of report.items){
  if(!item||item.resolutionStatus!=="not-confirmed"||!Array.isArray(item.linkedIndirectClaims))throw new TypeError("Contexto de cadena inválido.");
  for(const claim of item.linkedIndirectClaims){
   if(!claim||typeof claim.claimId!=="string"||!claim.claimId.trim()||claim.resolutionStatus!=="not-confirmed"||claim.evidencePairVerified!==true||!claim.relatedEndpoint||!claim.sourceEvidence||!claim.targetEvidence||!["source","target"].includes(claim.matchedEndpoint)||!["supported","ambiguous"].includes(claim.annotationStatus))throw new TypeError("Relación enlazada inválida o sin evidencia verificada.");
   const source=claim.matchedEndpoint==="source"?{id:claim.matchedEntityId,documentId:claim.matchedDocumentId,status:claim.matchedContinuityStatus,revision:undefined as number|undefined}:{id:claim.relatedEndpoint.entityId,documentId:claim.relatedEndpoint.documentId,status:claim.relatedEndpoint.continuityStatus,revision:claim.relatedEndpoint.revision};
   const target=claim.matchedEndpoint==="target"?{id:claim.matchedEntityId,documentId:claim.matchedDocumentId,status:claim.matchedContinuityStatus,revision:undefined as number|undefined}:{id:claim.relatedEndpoint.entityId,documentId:claim.relatedEndpoint.documentId,status:claim.relatedEndpoint.continuityStatus,revision:claim.relatedEndpoint.revision};
   const validEvidence=(e:typeof claim.sourceEvidence,documentId:string,revision?:number)=>e.projectId===report.projectId&&e.documentId===documentId&&(revision===undefined||e.revision===revision)&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start;
   if(!source.id||!target.id||source.id===target.id||!validEvidence(claim.sourceEvidence,source.documentId,source.revision)||!validEvidence(claim.targetEvidence,target.documentId,target.revision)||claim.sourceEvidence.revision<0||claim.targetEvidence.revision<0||claim.evidenceDocumentRelation!==(source.documentId===target.documentId?"same-document":"cross-document"))throw new TypeError("La evidencia de extremos no coincide con los documentos o el proyecto de la relación.");
   const previous=claims.get(claim.claimId);
   if(previous&&JSON.stringify(previous)!==JSON.stringify(claim))throw new RangeError("Una misma afirmación aparece con extremos, evidencia o anotaciones incompatibles.");
   claims.set(claim.claimId,claim);
  }
 }
 const edges=[...claims.values()].map(edgeOf);
 const adjacency=new Map<string,string[]>(),reverse=new Map<string,string[]>();
 const nodes=new Set<string>();
 for(const e of edges){nodes.add(e.source);nodes.add(e.target);if(!adjacency.has(e.source))adjacency.set(e.source,[]);adjacency.get(e.source)!.push(e.target);if(!reverse.has(e.target))reverse.set(e.target,[]);reverse.get(e.target)!.push(e.source);}
 for(const list of adjacency.values())list.sort();for(const list of reverse.values())list.sort();
 // Kosaraju iterativo para evitar desbordamiento de pila en grafos extensos.
 const visited=new Set<string>(),finish:string[]=[];
 for(const root of [...nodes].sort()){
  if(visited.has(root))continue;
  const stack:{node:string;next:number;neighbors:string[]}[]=[{node:root,next:0,neighbors:adjacency.get(root)??[]}];visited.add(root);
  while(stack.length){const top=stack[stack.length-1]!;if(top.next<top.neighbors.length){const next=top.neighbors[top.next++]!;if(!visited.has(next)){visited.add(next);stack.push({node:next,next:0,neighbors:adjacency.get(next)??[]});}}else{finish.push(top.node);stack.pop();}}
 }
 const assigned=new Set<string>(),components:string[][]=[];
 for(let i=finish.length-1;i>=0;i--){const root=finish[i]!;if(assigned.has(root))continue;const component:string[]=[],stack=[root];assigned.add(root);while(stack.length){const node=stack.pop()!;component.push(node);for(const next of reverse.get(node)??[]){if(!assigned.has(next)){assigned.add(next);stack.push(next);}}}component.sort();components.push(component);}
 const componentByEntity=new Map<string,number>();
 components.forEach((component,index)=>component.forEach(entityId=>componentByEntity.set(entityId,index)));
 const internalClaims=components.map(()=>[] as string[]),selfLoopComponents=new Set<number>();
 for(const edge of edges){const component=componentByEntity.get(edge.source);if(component!==undefined&&component===componentByEntity.get(edge.target)){internalClaims[component]!.push(edge.claim.claimId);if(edge.source===edge.target)selfLoopComponents.add(component);}}
 const cycles:NarrativeReferenceChainCycle[]=[];
 for(let i=0;i<components.length;i++){const component=components[i]!,claimIds=internalClaims[i]!;if(component.length>1||selfLoopComponents.has(i)){cycles.push(Object.freeze({entityIds:Object.freeze(component),claimIds:Object.freeze(claimIds.sort()),cycleKind:"directed-cycle",reviewStatus:"structural-cycle-not-semantic-contradiction"}));}}
 cycles.sort((a,b)=>a.entityIds[0]!.localeCompare(b.entityIds[0]!));
 const pairMap=new Map<string,{low:string;high:string;forward:string[];reverse:string[];kinds:Set<string>}>();
 for(const e of edges){const low=e.source<e.target?e.source:e.target,high=e.source<e.target?e.target:e.source,key=JSON.stringify([low,high]);let p=pairMap.get(key);if(!p){p={low,high,forward:[],reverse:[],kinds:new Set()};pairMap.set(key,p);}if(e.source===low)p.forward.push(e.claim.claimId);else p.reverse.push(e.claim.claimId);p.kinds.add(e.claim.relationKind);}
 const reciprocalPatterns=[...pairMap.values()].filter(p=>p.forward.length&&p.reverse.length).map(p=>Object.freeze({entityPair:Object.freeze([p.low,p.high]) as readonly [string,string],forwardClaimIds:Object.freeze(p.forward.sort()),reverseClaimIds:Object.freeze(p.reverse.sort()),relationKinds:Object.freeze([...p.kinds].sort()),reviewStatus:"reciprocal-direction-review-not-proven-contradiction" as const})).sort((a,b)=>a.entityPair[0]!.localeCompare(b.entityPair[0]!)||a.entityPair[1]!.localeCompare(b.entityPair[1]!));
 const cycleClaims=new Set(cycles.flatMap(c=>c.claimIds));
 return Object.freeze({version:NARRATIVE_REFERENCE_CHAIN_CYCLE_AUDIT_VERSION,projectId:report.projectId,cycles:Object.freeze(cycles),reciprocalPatterns:Object.freeze(reciprocalPatterns),counts:Object.freeze({contexts:report.items.length,uniqueClaims:claims.size,cyclicComponents:cycles.length,entitiesInCycles:new Set(cycles.flatMap(c=>c.entityIds)).size,reciprocalPatterns:reciprocalPatterns.length,ambiguousClaimsInCycles:[...claims.values()].filter(c=>cycleClaims.has(c.claimId)&&c.annotationStatus==="ambiguous").length,identityConflictClaimsInCycles:[...claims.values()].filter(c=>cycleClaims.has(c.claimId)&&(c.matchedContinuityStatus==="identity-conflict"||c.relatedEndpoint.continuityStatus==="identity-conflict")).length}),limitations:Object.freeze(["Los ciclos representan únicamente la dirección de aristas de anotaciones explícitas; no prueban contradicciones en el relato.", "Una relación recíproca puede ser válida según su tipo; se marca para revisión, no como contradicción demostrada.", "Las afirmaciones ambiguas y los conflictos de identidad se conservan como señales y no se resuelven.", "La auditoría no crea relaciones, no fusiona entidades y no infiere causalidad, cronología, posesión ni correferencia.", "Las afirmaciones repetidas en varios contextos se cuentan una sola vez por claimId; cualquier cambio de extremos, evidencia o anotación para un mismo ID provoca error.", "La evidencia de ambos extremos debe pertenecer al proyecto y documento declarados, con offsets UTF-16 válidos.", "La asignación de aristas a componentes se realiza en una pasada lineal; no se vuelve a filtrar el grafo completo por cada componente."])});
}
