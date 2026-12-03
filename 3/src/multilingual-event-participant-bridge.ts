import type {DocumentSnapshot} from "./contracts.js";
import type {EntityDependencyBridgeReport} from "./multilingual-entity-dependency-bridge.js";
import type {NarrativeEventEntityLinkReport} from "./narrative-event-entity-linking.js";
import type {TextEvidence} from "./contracts.js";

export const MULTILINGUAL_EVENT_PARTICIPANT_BRIDGE_VERSION="0.3.1" as const;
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
function compareOrdinal(a:string,b:string):number{return a<b?-1:a>b?1:0;}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function splitsSurrogatePair(text:string,offset:number):boolean{if(offset<=0||offset>=text.length)return false;const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);return before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff;}
function validEvidence(e:TextEvidence,s:DocumentSnapshot):boolean{return !!e&&e.projectId===s.projectId&&e.documentId===s.documentId&&e.revision===s.revision&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=s.text.length&&!splitsSurrogatePair(s.text,e.start)&&!splitsSurrogatePair(s.text,e.end)&&typeof e.excerpt==="string"&&s.text.slice(e.start,e.end)===e.excerpt;}
/**
 * Joins explicit entity-to-dependency links with narrative event co-occurrence
 * links through the exact same mention and entity ID. Co-occurrence remains
 * a candidate association; grammatical participation is not inferred.
 */
export function bridgeMultilingualEventsToParticipants(input:{
 readonly snapshot:DocumentSnapshot;
 readonly eventEntities:NarrativeEventEntityLinkReport;
 readonly entityDependencies:EntityDependencyBridgeReport;
}):MultilingualEventParticipantBridgeReport{
 const snapshot=input?.snapshot,events=input?.eventEntities,deps=input?.entityDependencies;
 if(!snapshot||typeof snapshot.text!=="string"||snapshot.text.length>2_000_000||!events||!deps||events.version!=="0.3.0"||deps.version!=="0.3.1"||!Array.isArray(events.links)||!Array.isArray(deps.links))
  throw new TypeError("Se requieren informes compatibles de eventos-entidades y entidades-dependencias.");
 if(events.links.length>100_000||deps.links.length>100_000)
  throw new RangeError("Los informes de enlace superan el límite de 100.000 registros por colección.");
 const projectId=deps.projectId,documentId=deps.documentId,revision=deps.revision;
 const eventReport=events as NarrativeEventEntityLinkReport;
 if(!validId(snapshot.projectId)||!validId(snapshot.documentId)||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||!validId(projectId)||!validId(documentId)||!Number.isSafeInteger(revision)||revision<0||
  snapshot.projectId!==projectId||snapshot.documentId!==documentId||snapshot.revision!==revision||
  eventReport.projectId!==snapshot.projectId||eventReport.documentId!==snapshot.documentId||eventReport.revision!==snapshot.revision)
  throw new TypeError("El informe de dependencias no contiene identidad de snapshot válida.");
 const dependencyRelationIds=new Set<string>();
 for(const d of deps.links){
  if(!d||!validId(d.dependencyRelationId)||dependencyRelationIds.has(d.dependencyRelationId))
   throw new RangeError("Cada relación de dependencia debe tener un identificador único y canónico.");
  dependencyRelationIds.add(d.dependencyRelationId);
 }
 for(const d of deps.links){
  if(!d||!validId(d.mentionId)||!validId(d.entityId)||!validId(d.propositionId)||!validId(d.participantId)||
   !validId(d.dependencyRelationId)||!validId(d.syntacticFunction)||!validId(d.voice)||!validId(d.participantRole)||
   !["expressed","not-expressed","unknown"].includes(d.participantExpressionStatus)||
   d.evidenceMatch!=="exact-span"||!d.mentionEvidence||!validEvidence(d.mentionEvidence,snapshot)||
   !Array.isArray(d.annotationOrigins)||d.annotationOrigins.length===0||
   !d.annotationOrigins.every((o:"human-authored"|"synthetic-test")=>o==="human-authored"||o==="synthetic-test"))
   throw new TypeError("Una relación de dependencia contiene campos o evidencia inválidos.");
 }
 const links:MultilingualEventParticipantLink[]=[],unmatchedEvent:number[]=[],unmatchedDependency:number[]=[],ambiguousEvents=new Set<string>();
 const eventMentionKeys=new Set<string>();
 const matchedDependencies=new Set<number>();
 // Index dependency links by the full exact mention identity once, avoiding a
 // nested scan of every dependency for every event-entity link.
 const dependencyIndexes=new Map<string,number[]>();
 for(let j=0;j<deps.links.length;j++){
  const d=deps.links[j]!;
  const k=JSON.stringify([d.entityId,d.mentionEvidence.projectId,d.mentionEvidence.documentId,d.mentionEvidence.revision,d.mentionEvidence.start,d.mentionEvidence.end,d.mentionEvidence.excerpt]);
  const group=dependencyIndexes.get(k)??[];
  group.push(j);dependencyIndexes.set(k,group);
 }
 for(let i=0;i<events.links.length;i++){
  const e=events.links[i]!;
  if(!e||(e.annotationOrigin!=="human-authored"&&e.annotationOrigin!=="synthetic-test")||!validId(e.eventId)||!validId(e.entityId)||!validId(e.entityKind)||
   (e.status!=="candidate"&&e.status!=="ambiguous")||!e.eventEvidence||!e.mentionEvidence||
   !validEvidence(e.eventEvidence,snapshot)||!validEvidence(e.mentionEvidence,snapshot)||
   e.eventEvidence.documentId!==documentId||e.eventEvidence.revision!==revision||
   e.mentionEvidence.documentId!==documentId||e.mentionEvidence.revision!==revision||
   e.mentionEvidence.start<e.eventEvidence.start||e.mentionEvidence.end>e.eventEvidence.end)
   throw new RangeError("El enlace narrativo de entidad no corresponde al snapshot o a su evidencia.");
  const eventMentionKey=JSON.stringify([e.eventId,e.entityId,
   e.eventEvidence.projectId,e.eventEvidence.documentId,e.eventEvidence.revision,e.eventEvidence.start,e.eventEvidence.end,e.eventEvidence.excerpt,
   e.mentionEvidence.projectId,e.mentionEvidence.documentId,e.mentionEvidence.revision,e.mentionEvidence.start,e.mentionEvidence.end,e.mentionEvidence.excerpt]);
  if(eventMentionKeys.has(eventMentionKey))throw new RangeError("El informe narrativo repite el mismo enlace evento-entidad y evidencia exacta.");
  eventMentionKeys.add(eventMentionKey);
  const matchKey=JSON.stringify([e.entityId,e.mentionEvidence.projectId,e.mentionEvidence.documentId,e.mentionEvidence.revision,e.mentionEvidence.start,e.mentionEvidence.end,e.mentionEvidence.excerpt]);
  // Resolve by a unique exact mention/entity pair when upstream event mention IDs are unavailable.
  const candidates=dependencyIndexes.get(matchKey)??[];
  if(candidates.length!==1){unmatchedEvent.push(i);if(candidates.length>1||e.status==="ambiguous")ambiguousEvents.add(e.eventId);continue;}
  const j=candidates[0]!,d=deps.links[j]!;
  // The event report supplies the mention evidence; dependency bridge guarantees exact-span linking.
  matchedDependencies.add(j);
  links.push(Object.freeze({eventId:e.eventId,eventEvidence:Object.freeze({...e.eventEvidence}),entityId:e.entityId,
   entityKind:e.entityKind,mentionEvidence:Object.freeze({...e.mentionEvidence}),propositionId:d.propositionId,
   participantId:d.participantId,dependencyRelationId:d.dependencyRelationId,syntacticFunction:d.syntacticFunction,
   voice:d.voice,participantRole:d.participantRole,participantExpressionStatus:d.participantExpressionStatus,
   eventAssociation:"same-sentence-cooccurrence",eventAssociationStatus:e.status,evidenceJoin:"exact-mention-and-entity",
   annotationOrigins:Object.freeze([...new Set([e.annotationOrigin,...d.annotationOrigins])].sort(compareOrdinal))}));
 }
 for(let j=0;j<deps.links.length;j++)if(!matchedDependencies.has(j))unmatchedDependency.push(j);
 links.sort((a,b)=>compareOrdinal(a.eventId,b.eventId)||compareOrdinal(a.dependencyRelationId,b.dependencyRelationId));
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
   "Cada evidencia de evento, mención y dependencia se vuelve a contrastar literalmente con el snapshot original; esto acredita el span, no la corrección lingüística de la anotación.",
   "La función sintáctica, la voz y el rol semántico permanecen separados y se copian sin reinterpretación.",
   "Los enlaces ambiguos no se elevan a confirmados; las asociaciones no emparejadas se conservan en índices de revisión.",
   "Una misma relación de participante puede asociarse con varios eventos coocurrentes; el puente no consume globalmente una anotación al crear el primer enlace.",
   "No se infieren correferencia, agencia, causalidad, intención, cronología ni participación no expresada.",
   "Los fixtures sintéticos no son corpus humano ni validación lingüística de los 30 idiomas."])});
}
