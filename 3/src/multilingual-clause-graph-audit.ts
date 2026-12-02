import type {DocumentSnapshot} from "./contracts.js";
import {auditMultilingualClauseRelations,type ClauseRelationAnnotation,type ClauseRelationFinding} from "./multilingual-clause-relation-audit.js";
import type {PredicateFrameAnnotation} from "./multilingual-predicate-frame-audit.js";

export const MULTILINGUAL_CLAUSE_GRAPH_AUDIT_VERSION="0.1.0" as const;
export interface ClauseGraphCycle {readonly propositionIds:readonly string[];readonly relationIds:readonly string[];readonly status:"structural-cycle-review-only";}
export interface MultilingualClauseGraphReport {
 readonly version:typeof MULTILINGUAL_CLAUSE_GRAPH_AUDIT_VERSION;readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly language:DocumentSnapshot["language"];readonly propositionIds:readonly string[];readonly relations:readonly ClauseRelationFinding[];
 readonly roots:readonly string[];readonly unreachablePropositionIds:readonly string[];readonly isolatedPropositionIds:readonly string[];
 readonly cycles:readonly ClauseGraphCycle[];
 readonly counts:Readonly<{propositions:number;relations:number;roots:number;unreachable:number;isolated:number;cyclicComponents:number;propositionsInCycles:number}>;
 readonly limitations:readonly string[];
}
/** Audits graph topology over already annotated clause links; no discourse meaning is inferred. */
export function auditMultilingualClauseGraph(input:{
 readonly snapshot:DocumentSnapshot;readonly frames:readonly PredicateFrameAnnotation[];readonly relations:readonly ClauseRelationAnnotation[];
}):MultilingualClauseGraphReport{
 const s=input?.snapshot,frames=input?.frames,relations=input?.relations;
 if(!s||!Array.isArray(frames)||!Array.isArray(relations))throw new TypeError("Snapshot, marcos y relaciones son obligatorios.");
 const validated=auditMultilingualClauseRelations({snapshot:s,frames,relations});
 const nodes=[...new Set(frames.map(f=>f.propositionId))].sort();
 const adjacency=new Map(nodes.map(n=>[n,[] as string[]])),reverse=new Map(nodes.map(n=>[n,[] as string[]]));
 const byEdge=new Map<string,ClauseRelationFinding[]>();
 for(const edge of validated.relations){
  adjacency.get(edge.headPropositionId)!.push(edge.dependentPropositionId);
  reverse.get(edge.dependentPropositionId)!.push(edge.headPropositionId);
  const key=JSON.stringify([edge.headPropositionId,edge.dependentPropositionId]);
  const list=byEdge.get(key)??[];list.push(edge);byEdge.set(key,list);
 }
 for(const list of adjacency.values())list.sort();for(const list of reverse.values())list.sort();
 const roots=nodes.filter(n=>(reverse.get(n)?.length??0)===0);
 const reached=new Set<string>(),queue=[...roots];
 for(let i=0;i<queue.length;i++){const n=queue[i];if(reached.has(n))continue;reached.add(n);for(const next of adjacency.get(n)??[])if(!reached.has(next))queue.push(next);}
 const isolated=nodes.filter(n=>(adjacency.get(n)?.length??0)===0&&(reverse.get(n)?.length??0)===0);
 // Iterative Kosaraju avoids recursion limits on long documents.
 const visited=new Set<string>(),finish:string[]=[];
 for(const root of nodes){if(visited.has(root))continue;const stack:{node:string;next:number;neighbors:string[]}[]=[{node:root,next:0,neighbors:adjacency.get(root)??[]}];visited.add(root);
  while(stack.length){const top=stack[stack.length-1]!;if(top.next<top.neighbors.length){const next=top.neighbors[top.next++]!;if(!visited.has(next)){visited.add(next);stack.push({node:next,next:0,neighbors:adjacency.get(next)??[]});}}else{finish.push(top.node);stack.pop();}}}
 const assigned=new Set<string>(),components:string[][]=[],componentByNode=new Map<string,number>();
 for(let i=finish.length-1;i>=0;i--){const root=finish[i]!;if(assigned.has(root))continue;const component:string[]=[],stack=[root];assigned.add(root);
  while(stack.length){const n=stack.pop()!;component.push(n);for(const next of reverse.get(n)??[])if(!assigned.has(next)){assigned.add(next);stack.push(next);}}
  component.sort();const componentIndex=components.length;components.push(component);
  for(const node of component)componentByNode.set(node,componentIndex);
 }
 // Assign every validated edge to its SCC once; avoid rescanning all edges per component.
 const internalByComponent=new Map<number,ClauseRelationFinding[]>();
 for(const edge of validated.relations){
  const componentIndex=componentByNode.get(edge.headPropositionId);
  if(componentIndex===undefined||componentIndex!==componentByNode.get(edge.dependentPropositionId))continue;
  const list=internalByComponent.get(componentIndex)??[];list.push(edge);internalByComponent.set(componentIndex,list);
 }
 const cycles:ClauseGraphCycle[]=[];
 for(let i=0;i<components.length;i++){
  const component=components[i]!,internal=internalByComponent.get(i)??[];
  if(component.length>1||internal.some(e=>e.headPropositionId===e.dependentPropositionId))
   cycles.push(Object.freeze({propositionIds:Object.freeze(component),relationIds:Object.freeze(internal.map(e=>e.relationId).sort()),status:"structural-cycle-review-only"}));
 }
 cycles.sort((a,b)=>a.propositionIds[0]!.localeCompare(b.propositionIds[0]!));
 const inCycles=new Set(cycles.flatMap(c=>c.propositionIds));
 return Object.freeze({version:MULTILINGUAL_CLAUSE_GRAPH_AUDIT_VERSION,projectId:s.projectId,documentId:s.documentId,revision:s.revision,language:s.language,
  propositionIds:Object.freeze(nodes),relations:validated.relations,roots:Object.freeze(roots),unreachablePropositionIds:Object.freeze(nodes.filter(n=>!reached.has(n))),
  isolatedPropositionIds:Object.freeze(isolated),cycles:Object.freeze(cycles),
  counts:Object.freeze({propositions:nodes.length,relations:validated.relations.length,roots:roots.length,unreachable:nodes.length-reached.size,isolated:isolated.length,cyclicComponents:cycles.length,propositionsInCycles:inCycles.size}),
  limitations:Object.freeze(["El grafo se construye exclusivamente a partir de relaciones entre cláusulas anotadas y validadas.",
   "Una raíz es un nodo sin aristas entrantes en este grafo local; no equivale necesariamente al inicio del escrito ni a una proposición principal.",
   "Un nodo inalcanzable desde las raíces puede pertenecer a un ciclo; esto es una señal topológica, no una anomalía semántica.",
   "Los ciclos estructurales no demuestran contradicción, circularidad argumentativa ni error gramatical.",
   "Los nodos aislados pueden ser cláusulas legítimas sin relación anotada o reflejar anotación incompleta.",
   "No se infieren coherencia discursiva, causalidad, cronología, jerarquía universal ni relaciones omitidas.",
   "Los datos sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
