import type {DocumentSnapshot} from "./contracts.js";
import {auditMultilingualClauseGraph} from "./multilingual-clause-graph-audit.js";
import type {ClauseRelationAnnotation,ClauseRelationFinding,ClauseRelationType} from "./multilingual-clause-relation-audit.js";
import type {PredicateFrameAnnotation} from "./multilingual-predicate-frame-audit.js";

export const MULTILINGUAL_CLAUSE_HYPOTHESIS_AUDIT_VERSION="0.1.0" as const;
export interface ClauseHypothesisGroup {
 readonly headPropositionId:string;readonly dependentPropositionId:string;
 readonly relationIds:readonly string[];readonly relationTypes:readonly ClauseRelationType[];
 readonly evidenceSpans:readonly Readonly<{start:number;end:number;excerpt:string}>[];
 readonly annotationOrigins:readonly ("human-authored"|"synthetic-test")[];
 readonly humanAuthoredRelationCount:number;readonly syntheticRelationCount:number;
 readonly distinctEvidenceSpanCount:number;
 readonly status:"single-label"|"repeated-same-label"|"competing-labels";
}
export interface ClauseDirectionConflict {
 readonly propositionIds:readonly [string,string];
 readonly forwardRelationIds:readonly string[];readonly reverseRelationIds:readonly string[];
 readonly status:"reciprocal-direction-hypotheses-review-only";
}
export interface MultilingualClauseHypothesisReport {
 readonly version:typeof MULTILINGUAL_CLAUSE_HYPOTHESIS_AUDIT_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];
 readonly groups:readonly ClauseHypothesisGroup[];readonly directionConflicts:readonly ClauseDirectionConflict[];
 readonly counts:Readonly<{relations:number;endpointGroups:number;competingLabelGroups:number;repeatedSameLabelGroups:number;directionConflicts:number;humanAuthoredRelations:number;syntheticRelations:number}>;
 readonly limitations:readonly string[];
}
function pairKey(head:string,dependent:string):string{return JSON.stringify([head,dependent]);}
function spanKey(edge:ClauseRelationFinding):string{return JSON.stringify([edge.relationEvidence.start,edge.relationEvidence.end,edge.relationEvidence.excerpt]);}
/**
 * Makes parallel clause-relation annotations visible without selecting a preferred
 * label or direction. It audits annotation disagreement, not linguistic truth.
 */
export function auditMultilingualClauseHypotheses(input:{
 readonly snapshot:DocumentSnapshot;readonly frames:readonly PredicateFrameAnnotation[];
 readonly relations:readonly ClauseRelationAnnotation[];
}):MultilingualClauseHypothesisReport{
 const snapshot=input?.snapshot,frames=input?.frames,relations=input?.relations;
 if(!snapshot||!Array.isArray(frames)||!Array.isArray(relations))
  throw new TypeError("Snapshot, marcos y relaciones son obligatorios.");
 const graph=auditMultilingualClauseGraph({snapshot,frames,relations});
 const byPair=new Map<string,ClauseRelationFinding[]>();
 const byUnorderedPair=new Map<string,{low:string;high:string;forward:string[];reverse:string[]}>();
 for(const edge of graph.relations){
  const key=pairKey(edge.headPropositionId,edge.dependentPropositionId);
  const list=byPair.get(key)??[];list.push(edge);byPair.set(key,list);
  const low=edge.headPropositionId<edge.dependentPropositionId?edge.headPropositionId:edge.dependentPropositionId;
  const high=edge.headPropositionId<edge.dependentPropositionId?edge.dependentPropositionId:edge.headPropositionId;
  const unorderedKey=pairKey(low,high);
  const direction=byUnorderedPair.get(unorderedKey)??{low,high,forward:[],reverse:[]};
  if(edge.headPropositionId===low)direction.forward.push(edge.relationId);else direction.reverse.push(edge.relationId);
  byUnorderedPair.set(unorderedKey,direction);
 }
 const groups:ClauseHypothesisGroup[]=[];
 let competingLabelGroups=0,repeatedSameLabelGroups=0,humanAuthoredRelations=0,syntheticRelations=0;
 for(const edges of byPair.values()){
  edges.sort((a,b)=>a.relationId.localeCompare(b.relationId));
  const relationTypes=[...new Set(edges.map(edge=>edge.relationType))].sort();
  const evidenceSpans=[...new Map(edges.map(edge=>[spanKey(edge),Object.freeze({start:edge.relationEvidence.start,end:edge.relationEvidence.end,excerpt:edge.relationEvidence.excerpt})])).values()]
   .sort((a,b)=>a.start-b.start||a.end-b.end||a.excerpt.localeCompare(b.excerpt));
  const annotationOrigins=[...new Set(edges.map(edge=>edge.annotationOrigin))].sort();
  const status=relationTypes.length>1?"competing-labels" as const:edges.length>1?"repeated-same-label" as const:"single-label" as const;
  if(status==="competing-labels")competingLabelGroups++;
  if(status==="repeated-same-label")repeatedSameLabelGroups++;
  for(const edge of edges){if(edge.annotationOrigin==="human-authored")humanAuthoredRelations++;else syntheticRelations++;}
  groups.push(Object.freeze({headPropositionId:edges[0]!.headPropositionId,dependentPropositionId:edges[0]!.dependentPropositionId,
   relationIds:Object.freeze(edges.map(edge=>edge.relationId)),relationTypes:Object.freeze(relationTypes),
   evidenceSpans:Object.freeze(evidenceSpans),annotationOrigins:Object.freeze(annotationOrigins),
   humanAuthoredRelationCount:edges.filter(edge=>edge.annotationOrigin==="human-authored").length,
   syntheticRelationCount:edges.filter(edge=>edge.annotationOrigin==="synthetic-test").length,
   distinctEvidenceSpanCount:evidenceSpans.length,status}));
 }
 groups.sort((a,b)=>a.headPropositionId.localeCompare(b.headPropositionId)||a.dependentPropositionId.localeCompare(b.dependentPropositionId));
 const directionConflicts:ClauseDirectionConflict[]=[];
 for(const pair of byUnorderedPair.values())if(pair.forward.length&&pair.reverse.length){
  directionConflicts.push(Object.freeze({propositionIds:Object.freeze([pair.low,pair.high]) as readonly [string,string],
   forwardRelationIds:Object.freeze(pair.forward.sort()),reverseRelationIds:Object.freeze(pair.reverse.sort()),
   status:"reciprocal-direction-hypotheses-review-only"}));
 }
 directionConflicts.sort((a,b)=>a.propositionIds[0].localeCompare(b.propositionIds[0])||a.propositionIds[1].localeCompare(b.propositionIds[1]));
 return Object.freeze({version:MULTILINGUAL_CLAUSE_HYPOTHESIS_AUDIT_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,
  revision:snapshot.revision,language:snapshot.language,groups:Object.freeze(groups),directionConflicts:Object.freeze(directionConflicts),
  counts:Object.freeze({relations:graph.relations.length,endpointGroups:groups.length,competingLabelGroups,repeatedSameLabelGroups,
   directionConflicts:directionConflicts.length,humanAuthoredRelations,syntheticRelations}),
  limitations:Object.freeze(["Las hipótesis paralelas se agrupan por par ordenado de proposiciones; no se elige una etiqueta ganadora.",
   "Las etiquetas distintas pueden representar ambigüedad legítima, desacuerdo de anotación o granularidad diferente; requieren adjudicación competente.",
   "Las direcciones recíprocas se exponen para revisión y no se declaran contradicción gramatical.",
   "La coincidencia de spans verifica procedencia textual, no la validez lingüística de la relación.",
   "Las relaciones proceden de anotaciones explícitas; este módulo no segmenta cláusulas ni interpreta conectores.",
   "Los fixtures sintéticos no constituyen comprensión humana ni validación de idiomas."])});
}
