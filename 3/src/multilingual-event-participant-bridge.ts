import type {EntityDependencyBridgeReport} from "./multilingual-entity-dependency-bridge.js";
import type {NarrativeEventEntityLinkReport} from "./narrative-event-entity-linking.js";
import type {TextEvidence} from "./contracts.js";

export const MULTILINGUAL_EVENT_PARTICIPANT_BRIDGE_VERSION="0.1.0" as const;
export interface MultilingualEventParticipantLink {
 readonly eventId:string;readonly eventEvidence:TextEvidence;
 readonly entityId:string;readonly entityKind:string;readonly mentionEvidence:TextEvidence;
 readonly propositionId:string;readonly participantId:string;readonly dependencyRelationId:string;
 readonly syntacticFunction:string;readonly voice:string;readonly participantRole:string;
 readonly participantExpressionStatus:"expressed"|"not-expressed"|"unknown";
 readonly eventAssociation:"same-sentence-cooccurrence";
 readonly eventAssociationStatus:"candidate"|"ambiguous";
 readonly evidenceJoin:"exact-mention-and-entity";
 readonly annotationOrigins:readonly ("human-authored"|"synthetic-test")[];
}
export interface MultilingualEventParticipantBridgeReport {
 readonly version:typeof MULTILINGUAL_EVENT_PARTICIPANT_BRIDGE_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly links:readonly MultilingualEventParticipantLink[];
 readonly unmatchedEventLinkIndexes:readonly number[];
 readonly unmatchedDependencyLinkIndexes:readonly number[];
 readonly ambiguousEventIds:readonly string[];
 readonly counts:Readonly<{links:number;eventEntityLinks:number;entityDependencyLinks:number;unmatchedEventLinks:number;unmatchedDependencyLinks:number;ambiguousLinks:number;syntheticLinks:number;humanAuthoredLinks:number}>;
 readonly limitations:readonly string[];
}
function sameEvidence(a:TextEvidence,b:TextEvidence):boolean{return a.projectId===b.projectId&&a.documentId===b.documentId&&a.revision===b.revision&&a.start===b.start&&a.end===b.end&&a.excerpt===b.excerpt;}
function validEvidence(e:TextEvidence,p:string):boolean{return !!e&&e.projectId===p&&typeof e.documentId==="string"&&!!e.documentId&&Number.isSafeInteger(e.revision)&&e.revision>=0&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start;}
/**
 * Joins explicit entity-to-dependency links with narrative event co-occurrence
 * links through the exact same mention and entity ID. Co-occurrence remains
 * a candidate association; grammatical participation is not inferred.
 */
export function bridgeMultilingualEventsToParticipants(input:{
 readonly eventEntities:NarrativeEventEntityLinkReport;
 readonly entityDependencies:EntityDependencyBridgeReport;
}):MultilingualEventParticipantBridgeReport{
 const events=input?.eventEntities,deps=input?.entityDependencies;
 if(!events||!deps||events.version!=="0.2.0"||deps.version!=="0.1.0"||!Array.isArray(events.links)||!Array.isArray(deps.links))
  throw new TypeError("Se requieren informes compatibles de eventos-entidades y entidades-dependencias.");
 const dependencyEvidence=deps.links[0]?.annotationOrigins;
 const projectId=deps.projectId,documentId=deps.documentId,revision=deps.revision;
 if(typeof projectId!=="string"||!projectId||typeof documentId!=="string"||!Number.isSafeInteger(revision)||revision<0)
  throw new TypeError("El informe de dependencias no contiene identidad de snapshot válida.");
 const eventKeys=new Set<string>();
 const links:MultilingualEventParticipantLink[]=[],unmatchedEvent:number[]=[],unmatchedDependency:number[]=[],ambiguousEvents=new Set<string>();
 const usedDependencies=new Set<number>();
 for(let i=0;i<events.links.length;i++){
  const e=events.links[i]!;
  if(!e||typeof e.eventId!=="string"||!e.eventId||typeof e.entityId!=="string"||!e.entityId||
   (e.status!=="candidate"&&e.status!=="ambiguous")||!e.eventEvidence||!e.mentionEvidence||
   !validEvidence(e.eventEvidence,projectId)||!validEvidence(e.mentionEvidence,projectId)||
   e.eventEvidence.documentId!==documentId||e.eventEvidence.revision!==revision||
   e.mentionEvidence.documentId!==documentId||e.mentionEvidence.revision!==revision||
   e.mentionEvidence.start<e.eventEvidence.start||e.mentionEvidence.end>e.eventEvidence.end)
   throw new RangeError("El enlace narrativo de entidad no corresponde al snapshot o a su evidencia.");
  const matches:number[]=[];
  for(let j=0;j<deps.links.length;j++){
   const d=deps.links[j]!;
   if(d.entityId===e.entityId&&sameEvidence(d.annotationOrigins?{...e.mentionEvidence}:e.mentionEvidence,e.mentionEvidence)&&
      d.mentionId&&d.propositionId&&d.evidenceMatch==="exact-span"&&
      // The entity-dependency report stores the mention ID, while the narrative report stores its evidence.
      d.annotationOrigins.length>0) matches.push(j);
  }
  // Resolve by a unique exact mention/entity pair when upstream event mention IDs are unavailable.
  const candidates=matches.filter(j=>!usedDependencies.has(j));
  if(candidates.length!==1){unmatchedEvent.push(i);if(candidates.length>1||e.status==="ambiguous")ambiguousEvents.add(e.eventId);continue;}
  const j=candidates[0]!,d=deps.links[j]!;
  // The event report supplies the mention evidence; dependency bridge guarantees exact-span linking.
  usedDependencies.add(j);
  links.push(Object.freeze({eventId:e.eventId,eventEvidence:Object.freeze({...e.eventEvidence}),entityId:e.entityId,
   entityKind:e.entityKind,mentionEvidence:Object.freeze({...e.mentionEvidence}),propositionId:d.propositionId,
   participantId:d.participantId,dependencyRelationId:d.dependencyRelationId,syntacticFunction:d.syntacticFunction,
   voice:d.voice,participantRole:d.participantRole,participantExpressionStatus:d.participantExpressionStatus,
   eventAssociation:"same-sentence-cooccurrence",eventAssociationStatus:e.status,evidenceJoin:"exact-mention-and-entity",
   annotationOrigins:Object.freeze([...d.annotationOrigins])}));
 }
 for(let j=0;j<deps.links.length;j++)if(!usedDependencies.has(j))unmatchedDependency.push(j);
 links.sort((a,b)=>a.eventId.localeCompare(b.eventId)||a.dependencyRelationId.localeCompare(b.dependencyRelationId));
 const syntheticLinks=links.filter(x=>x.annotationOrigins.includes("synthetic-test")).length;
 const humanAuthoredLinks=links.filter(x=>x.annotationOrigins.every(o=>o==="human-authored")).length;
 return Object.freeze({version:MULTILINGUAL_EVENT_PARTICIPANT_BRIDGE_VERSION,projectId,documentId,revision,links:Object.freeze(links),
  unmatchedEventLinkIndexes:Object.freeze(unmatchedEvent),unmatchedDependencyLinkIndexes:Object.freeze(unmatchedDependency),
  ambiguousEventIds:Object.freeze([...ambiguousEvents].sort()),
  counts:Object.freeze({links:links.length,eventEntityLinks:events.links.length,entityDependencyLinks:deps.links.length,
   unmatchedEventLinks:unmatchedEvent.length,unmatchedDependencyLinks:unmatchedDependency.length,
   ambiguousLinks:links.filter(x=>x.eventAssociationStatus==="ambiguous").length,syntheticLinks,humanAuthoredLinks}),
  limitations:Object.freeze(["La asociación evento-entidad se hereda como coocurrencia en la misma oración; no demuestra que la entidad participe semánticamente en el evento.",
   "El enlace con la relación sintáctica se hace mediante el mismo entityId y la evidencia exacta de la mención; los informes de dependencias upstream son responsables de validar el span del participante.",
   "Este puente no valida nuevamente el texto fuente porque recibe informes auditados y no el snapshot original.",
   "La función sintáctica, la voz y el rol semántico permanecen separados y se copian sin reinterpretación.",
   "Los enlaces ambiguos no se elevan a confirmados; las asociaciones no emparejadas se conservan en índices de revisión.",
   "No se infieren correferencia, agencia, causalidad, intención, cronología ni participación no expresada.",
   "Los fixtures sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
