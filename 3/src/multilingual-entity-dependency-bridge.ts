import type {PropositionEntityBridgeReport} from "./multilingual-proposition-entity-bridge.js";
import type {MultilingualDependencyRelationReport} from "./multilingual-dependency-relation-audit.js";

export const MULTILINGUAL_ENTITY_DEPENDENCY_BRIDGE_VERSION="0.1.0" as const;
export interface EntityDependencyLink {
 readonly mentionId:string;readonly entityId:string;readonly propositionId:string;
 readonly participantId:string;readonly dependencyRelationId:string;readonly mentionEvidence:import("./contracts.js").TextEvidence;
 readonly syntacticFunction:string;readonly voice:string;readonly participantRole:string;
 readonly participantExpressionStatus:"expressed"|"not-expressed"|"unknown";
 readonly evidenceMatch:"exact-span";
 readonly annotationOrigins:readonly ("human-authored"|"synthetic-test")[];
}
export interface EntityDependencyBridgeReport {
 readonly version:typeof MULTILINGUAL_ENTITY_DEPENDENCY_BRIDGE_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly links:readonly EntityDependencyLink[];
 readonly unmatchedMentionIds:readonly string[];
 readonly unmatchedDependencyRelationIds:readonly string[];
 readonly ambiguousMentionIds:readonly string[];
 readonly counts:Readonly<{links:number;mentions:number;dependencyRelations:number;unmatchedMentions:number;unmatchedDependencyRelations:number;ambiguousMentions:number;syntheticLinks:number;humanAuthoredLinks:number}>;
 readonly limitations:readonly string[];
}
function key(propositionId:string,evidence:{projectId:string;documentId:string;revision:number;start:number;end:number}):string{
 return JSON.stringify([propositionId,evidence.projectId,evidence.documentId,evidence.revision,evidence.start,evidence.end]);
}
/**
 * Joins entity mentions to dependency annotations only when proposition IDs and
 * source spans match exactly. It does not infer grammatical roles or coreference.
 */
export function bridgeMultilingualEntityDependencies(input:{
 readonly entities:PropositionEntityBridgeReport;
 readonly dependencies:MultilingualDependencyRelationReport;
}):EntityDependencyBridgeReport{
 const entities=input?.entities,deps=input?.dependencies;
 if(!entities||!deps||entities.version!=="0.1.0"||deps.version!=="0.1.0")throw new TypeError("Se requieren informes compatibles de entidades y dependencias.");
 if(entities.projectId!==deps.projectId||entities.documentId!==deps.documentId||entities.revision!==deps.revision)
  throw new RangeError("Los informes deben pertenecer al mismo proyecto, documento y revisión.");
 const mentionGroups=new Map<string,typeof entities.propositionEntityLinks[number][]>();
 for(const m of entities.propositionEntityLinks){
  const k=key(m.propositionId,m.evidence),group=mentionGroups.get(k)??[];
  group.push(m);mentionGroups.set(k,group);
 }
 const relationGroups=new Map<string,typeof deps.relations[number][]>();
 for(const r of deps.relations){
  if(!r.participantEvidence)continue;
  const k=key(r.propositionId,r.participantEvidence),group=relationGroups.get(k)??[];
  group.push(r);relationGroups.set(k,group);
 }
 const links:EntityDependencyLink[]=[],ambiguous=new Set<string>(),matchedMentions=new Set<string>(),matchedRelations=new Set<string>();
 for(const [k,mentions] of mentionGroups){
  const relations=relationGroups.get(k)??[];
  if(!relations.length)continue;
  if(mentions.length!==1){for(const m of mentions)ambiguous.add(m.mentionId);continue;}
  const mention=mentions[0]!;
  for(const relation of relations){
   matchedMentions.add(mention.mentionId);matchedRelations.add(relation.relationId);
   links.push(Object.freeze({mentionId:mention.mentionId,entityId:mention.entityId,propositionId:mention.propositionId,mentionEvidence:Object.freeze({...mention.evidence}),
    participantId:relation.participantId,dependencyRelationId:relation.relationId,syntacticFunction:relation.syntacticFunction,
    voice:relation.voice,participantRole:relation.participantRole,participantExpressionStatus:relation.participantExpressionStatus,
    evidenceMatch:"exact-span",annotationOrigins:Object.freeze([mention.annotationOrigin,relation.annotationOrigin])}));
  }
 }
 links.sort((a,b)=>a.mentionId.localeCompare(b.mentionId)||a.dependencyRelationId.localeCompare(b.dependencyRelationId));
 const unmatchedMentionIds=entities.propositionEntityLinks.filter(m=>!matchedMentions.has(m.mentionId)&&!ambiguous.has(m.mentionId)).map(m=>m.mentionId).sort();
 const unmatchedDependencyRelationIds=deps.relations.filter(r=>!matchedRelations.has(r.relationId)).map(r=>r.relationId).sort();
 const syntheticLinks=links.filter(l=>l.annotationOrigins.includes("synthetic-test")).length;
 const humanAuthoredLinks=links.filter(l=>l.annotationOrigins.every(o=>o==="human-authored")).length;
 return Object.freeze({version:MULTILINGUAL_ENTITY_DEPENDENCY_BRIDGE_VERSION,projectId:entities.projectId,documentId:entities.documentId,revision:entities.revision,
  links:Object.freeze(links),unmatchedMentionIds:Object.freeze(unmatchedMentionIds),unmatchedDependencyRelationIds:Object.freeze(unmatchedDependencyRelationIds),
  ambiguousMentionIds:Object.freeze([...ambiguous].sort()),
  counts:Object.freeze({links:links.length,mentions:entities.propositionEntityLinks.length,dependencyRelations:deps.relations.length,
   unmatchedMentions:unmatchedMentionIds.length,unmatchedDependencyRelations:unmatchedDependencyRelationIds.length,ambiguousMentions:ambiguous.size,syntheticLinks,humanAuthoredLinks}),
  limitations:Object.freeze(["El enlace exige coincidencia exacta de propositionId y span entre mención y participante expresado.",
   "No se enlazan participantes no expresados o desconocidos porque carecen de evidencia textual.",
   "Una mención con varias anotaciones sobre el mismo span se marca ambigua y no se asigna a ninguna relación.",
   "Las funciones sintácticas, voz y roles semánticos se copian de anotaciones upstream; no se predicen ni se equiparan entre sí.",
   "Un enlace no demuestra que la entidad sea agente, paciente o causa; conserva las etiquetas anotadas por separado.",
   "La ausencia de enlace significa falta de coincidencia exacta entre estas anotaciones, no ausencia lingüística en el escrito.",
   "Los datos sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
