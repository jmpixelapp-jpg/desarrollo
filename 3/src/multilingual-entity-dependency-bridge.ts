import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import type {PropositionEntityBridgeReport} from "./multilingual-proposition-entity-bridge.js";
import type {MultilingualDependencyRelationReport} from "./multilingual-dependency-relation-audit.js";

export const MULTILINGUAL_ENTITY_DEPENDENCY_BRIDGE_VERSION="0.3.1" as const;
export interface EntityDependencyLink {
 readonly mentionId:string;readonly entityId:string;readonly propositionId:string;
 readonly participantId:string;readonly dependencyRelationId:string;readonly mentionEvidence:TextEvidence;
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
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function validEvidence(e:TextEvidence,snapshot:DocumentSnapshot):boolean{
 return !!e&&e.projectId===snapshot.projectId&&e.documentId===snapshot.documentId&&e.revision===snapshot.revision&&
  Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=snapshot.text.length&&
  !(e.start>0&&e.start<snapshot.text.length&&snapshot.text.charCodeAt(e.start-1)>=0xd800&&snapshot.text.charCodeAt(e.start-1)<=0xdbff&&snapshot.text.charCodeAt(e.start)>=0xdc00&&snapshot.text.charCodeAt(e.start)<=0xdfff)&&
  !(e.end>0&&e.end<snapshot.text.length&&snapshot.text.charCodeAt(e.end-1)>=0xd800&&snapshot.text.charCodeAt(e.end-1)<=0xdbff&&snapshot.text.charCodeAt(e.end)>=0xdc00&&snapshot.text.charCodeAt(e.end)<=0xdfff)&&
  typeof e.excerpt==="string"&&snapshot.text.slice(e.start,e.end)===e.excerpt;
}
function key(propositionId:string,evidence:{projectId:string;documentId:string;revision:number;start:number;end:number}):string{
 return JSON.stringify([propositionId,evidence.projectId,evidence.documentId,evidence.revision,evidence.start,evidence.end]);
}
/**
 * Joins entity mentions to dependency annotations only when proposition IDs and
 * source spans match exactly. It does not infer grammatical roles or coreference.
 */
export function bridgeMultilingualEntityDependencies(input:{
 readonly snapshot:DocumentSnapshot;
 readonly entities:PropositionEntityBridgeReport;
 readonly dependencies:MultilingualDependencyRelationReport;
}):EntityDependencyBridgeReport{
 const snapshot=input?.snapshot,entities=input?.entities,deps=input?.dependencies;
 if(!snapshot||typeof snapshot.text!=="string"||snapshot.text.length>2_000_000||!entities||!deps||entities.version!=="0.1.1"||deps.version!=="0.1.0")
  throw new TypeError("Se requieren informes compatibles de entidades y dependencias.");
 if(!validId(snapshot.projectId)||!validId(snapshot.documentId)||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||
    entities.projectId!==snapshot.projectId||entities.documentId!==snapshot.documentId||entities.revision!==snapshot.revision||
    deps.projectId!==snapshot.projectId||deps.documentId!==snapshot.documentId||deps.revision!==snapshot.revision)
  throw new RangeError("Los informes deben pertenecer al mismo proyecto, documento y revisión válidos.");
 if(!Array.isArray(entities.propositionEntityLinks)||!Array.isArray(deps.relations)||entities.propositionEntityLinks.length>100_000||deps.relations.length>100_000)
  throw new TypeError("Los informes deben contener listas de menciones y relaciones.");
 const mentionIds=new Set<string>(),relationIds=new Set<string>();
 const mentionGroups=new Map<string,typeof entities.propositionEntityLinks[number][]>();
 for(const m of entities.propositionEntityLinks){
  if(!m||!validId(m.mentionId)||mentionIds.has(m.mentionId)||!validId(m.entityId)||!validId(m.propositionId)||
     m.entityLinkStatus!=="explicit-id-only"||
     (m.annotationOrigin!=="human-authored"&&m.annotationOrigin!=="synthetic-test")||
     !validEvidence(m.evidence,snapshot))
   throw new TypeError("Mención de entidad inválida, duplicada o sin procedencia/evidencia verificable.");
  mentionIds.add(m.mentionId);
  const k=key(m.propositionId,m.evidence),group=mentionGroups.get(k)??[];
  group.push(m);mentionGroups.set(k,group);
 }
 const relationGroups=new Map<string,typeof deps.relations[number][]>();
 for(const r of deps.relations){
  if(!r||!validId(r.relationId)||relationIds.has(r.relationId)||!validId(r.propositionId)||!validId(r.participantId)||
     !validId(r.syntacticFunction)||!validId(r.voice)||!validId(r.participantRole)||
     (r.participantExpressionStatus!=="expressed"&&r.participantExpressionStatus!=="not-expressed"&&r.participantExpressionStatus!=="unknown")||
     (r.annotationOrigin!=="human-authored"&&r.annotationOrigin!=="synthetic-test"))
   throw new TypeError("Relación de dependencia inválida o duplicada.");
  relationIds.add(r.relationId);
  if(r.participantEvidence&&!validEvidence(r.participantEvidence,snapshot))
   throw new RangeError("La evidencia del participante no coincide con el snapshot del informe.");
  if(r.participantExpressionStatus==="expressed"&&!r.participantEvidence)
   throw new TypeError("Un participante marcado como expresado requiere evidencia textual.");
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
   links.push(Object.freeze({mentionId:mention.mentionId,entityId:mention.entityId,propositionId:mention.propositionId,
    mentionEvidence:Object.freeze({...mention.evidence}),participantId:relation.participantId,dependencyRelationId:relation.relationId,
    syntacticFunction:relation.syntacticFunction,voice:relation.voice,participantRole:relation.participantRole,
    participantExpressionStatus:relation.participantExpressionStatus,evidenceMatch:"exact-span",
    annotationOrigins:Object.freeze([mention.annotationOrigin,relation.annotationOrigin])}));
  }
 }
 links.sort((a,b)=>(a.mentionId<b.mentionId?-1:a.mentionId>b.mentionId?1:0)||(a.dependencyRelationId<b.dependencyRelationId?-1:a.dependencyRelationId>b.dependencyRelationId?1:0));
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
   "Los informes deben compartir proyecto, documento y revisión con el snapshot; cada excerpt se compara literalmente con el texto original mediante offsets UTF-16.",
   "Una mención con varias anotaciones sobre el mismo span se marca ambigua y no se asigna a ninguna relación.",
   "Los participantes no expresados o desconocidos sin evidencia no se enlazan; un estado expresado sin evidencia es inválido.",
   "Las funciones sintácticas, voz y roles semánticos se copian de anotaciones upstream; no se predicen ni se equiparan entre sí.",
   "Un enlace no demuestra que la entidad sea agente, paciente o causa; conserva las etiquetas anotadas por separado.",
   "La ausencia de enlace significa falta de coincidencia exacta entre estas anotaciones, no ausencia lingüística en el escrito.",
   "Los datos sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])}); 
}
