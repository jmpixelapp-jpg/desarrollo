import type {DocumentSnapshot} from "./contracts.js";
import type {MultilingualEventParticipantBridgeReport} from "./multilingual-event-participant-bridge.js";
import type {MultilingualPropositionFrameIntegrationReport} from "./multilingual-proposition-frame-integration.js";
import type {TextEvidence} from "./contracts.js";

export const MULTILINGUAL_EVENT_FRAME_CONCORDANCE_VERSION="0.3.1" as const;
export interface EventFrameParticipantConcordance {
 readonly eventId:string;readonly entityId:string;readonly propositionId:string;
 readonly mentionEvidence:TextEvidence;readonly eventEvidence:TextEvidence;
 readonly dependencyParticipantId:string;readonly dependencyRelationId:string;
 readonly dependencyRole:string;readonly syntacticFunction:string;readonly voice:string;
 readonly frameParticipantId:string;readonly frameRole:string;
 readonly annotationOrigins:readonly ("human-authored"|"synthetic-test")[];
 readonly associationStatus:"candidate"|"ambiguous";
 readonly roleLabelComparison:"same-label"|"different-label"|"not-comparable";
}
export interface MultilingualEventFrameConcordanceReport {
 readonly version:typeof MULTILINGUAL_EVENT_FRAME_CONCORDANCE_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:string;
 readonly concordances:readonly EventFrameParticipantConcordance[];
 readonly unmatchedEventParticipantIndexes:readonly number[];
 readonly unmatchedFrameParticipantIds:readonly string[];
 readonly unmatchedFrameParticipantKeys:readonly string[];
 readonly ambiguousEventIds:readonly string[];
 readonly counts:Readonly<{concordances:number;eventParticipants:number;expressedFrameParticipants:number;unmatchedEventParticipants:number;unmatchedFrameParticipants:number;ambiguousConcordances:number;sameRoleLabels:number;differentRoleLabels:number;syntheticConcordances:number;humanAuthoredConcordances:number}>;
 readonly limitations:readonly string[];
}
function compareOrdinal(a:string,b:string):number{return a<b?-1:a>b?1:0;}
function exact(a:TextEvidence,b:TextEvidence):boolean{return a.projectId===b.projectId&&a.documentId===b.documentId&&a.revision===b.revision&&a.start===b.start&&a.end===b.end&&a.excerpt===b.excerpt;}
function splitsSurrogatePair(text:string,offset:number):boolean{if(offset<=0||offset>=text.length)return false;const a=text.charCodeAt(offset-1),b=text.charCodeAt(offset);return a>=0xd800&&a<=0xdbff&&b>=0xdc00&&b<=0xdfff;}
function valid(e:TextEvidence,s:DocumentSnapshot):boolean{return !!e&&e.projectId===s.projectId&&e.documentId===s.documentId&&e.revision===s.revision&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=s.text.length&&!splitsSurrogatePair(s.text,e.start)&&!splitsSurrogatePair(s.text,e.end)&&typeof e.excerpt==="string"&&s.text.slice(e.start,e.end)===e.excerpt;}
/**
 * Compares independently annotated dependency participants and predicate-frame
 * participants only when proposition IDs and their expressed text spans match exactly.
 * Role labels remain separate annotations; agreement is not linguistic validation.
 */
export function compareMultilingualEventFrameParticipants(input:{
 readonly snapshot:DocumentSnapshot;
 readonly eventParticipants:MultilingualEventParticipantBridgeReport;
 readonly propositionFrames:MultilingualPropositionFrameIntegrationReport;
}):MultilingualEventFrameConcordanceReport{
 const snapshot=input?.snapshot,events=input?.eventParticipants,frames=input?.propositionFrames;
 if(!snapshot||typeof snapshot.text!=="string"||snapshot.text.length>2_000_000||!events||!frames||events.version!=="0.3.1"||frames.version!=="0.1.0"||!Array.isArray(events.links)||!Array.isArray(frames.propositions)||events.links.length>100_000||frames.propositions.length>20_000)
  throw new TypeError("Se requieren informes compatibles de participantes de eventos y marcos proposicionales.");
 if(snapshot.projectId!==events.projectId||snapshot.documentId!==events.documentId||snapshot.revision!==events.revision||
  snapshot.projectId!==frames.projectId||snapshot.documentId!==frames.documentId||snapshot.revision!==frames.revision||
  snapshot.language!==frames.language)
  throw new RangeError("Los informes deben pertenecer al mismo proyecto, documento y revisión.");
 const propositionMap=new Map<string,typeof frames.propositions[number]>();
 const frameParticipantsByEvidence=new Map<string,typeof frames.propositions[number]["frame"]["participants"][number][]>();
 let recomputedExpressed=0,totalFrameParticipants=0;
 for(const p of frames.propositions){
  if(!p||typeof p.propositionId!=="string"||!p.propositionId||p.propositionId.trim()!==p.propositionId||
   !p.frame||p.frame.propositionId!==p.propositionId||p.frame.documentId!==snapshot.documentId||
   p.frame.revision!==snapshot.revision||p.frame.language!==snapshot.language||
   !["human-authored","synthetic-test"].includes(p.frame.annotationOrigin)||
   !valid(p.propositionEvidence,snapshot)||!valid(p.frame.predicateEvidence,snapshot)||
   p.frame.predicateEvidence.start<p.propositionEvidence.start||p.frame.predicateEvidence.end>p.propositionEvidence.end||
   propositionMap.has(p.propositionId)||!Array.isArray(p.frame.participants))
   throw new TypeError("Marco proposicional ausente, inconsistente o propositionId duplicado.");
  totalFrameParticipants+=p.frame.participants.length;
  if(totalFrameParticipants>100_000)throw new RangeError("El inventario agregado de participantes supera el límite de 100.000.");
  for(const participant of p.frame.participants){
   if(!participant||typeof participant.participantId!=="string"||!participant.participantId||
    participant.participantId.trim()!==participant.participantId||
    !["agent","patient","experiencer","recipient","beneficiary","instrument","location","source","goal","other"].includes(participant.role)||
    !["expressed","not-expressed","unknown"].includes(participant.expressionStatus))
    throw new TypeError("Participante del marco integrado inválido.");
   if(participant.expressionStatus==="expressed"){
    if(!participant.evidence||!valid(participant.evidence,snapshot)||
     participant.evidence.start<p.propositionEvidence.start||participant.evidence.end>p.propositionEvidence.end)
     throw new RangeError("Participante expresado sin evidencia válida dentro de su proposición.");
    recomputedExpressed++;
    if(recomputedExpressed>100_000)throw new RangeError("Los participantes expresados superan el límite de 100.000.");
    const evidenceKey=JSON.stringify([p.propositionId,participant.evidence.projectId,participant.evidence.documentId,participant.evidence.revision,participant.evidence.start,participant.evidence.end,participant.evidence.excerpt]);
    const sameSpan=frameParticipantsByEvidence.get(evidenceKey)??[];sameSpan.push(participant);frameParticipantsByEvidence.set(evidenceKey,sameSpan);
   }else if(participant.evidence!==undefined)throw new TypeError("Participante no expresado con evidencia textual inesperada.");
  }
  propositionMap.set(p.propositionId,p);
 }
 if(!frames.counts||frames.counts.expressedParticipants!==recomputedExpressed)
  throw new RangeError("El contador de participantes expresados no coincide con los marcos recibidos.");
 const usedEventParticipants=new Set<string>(),matchedFrameParticipantIds=new Set<string>(),ambiguous=new Set<string>(),unmatchedEvents:number[]=[];
 const seenFrameParticipantIds=new Set<string>();
 for(const p of frames.propositions){
  if(!p||typeof p.propositionId!=="string"||!p.propositionId||!p.frame||!Array.isArray(p.frame.participants)||
   !valid(p.propositionEvidence,snapshot))
   throw new TypeError("Marco proposicional o evidencia inválidos.");
  for(const participant of p.frame.participants){
   if(!participant||typeof participant.participantId!=="string"||!participant.participantId||
    typeof participant.role!=="string"||!participant.role||
    !["expressed","not-expressed","unknown"].includes(participant.expressionStatus))
    throw new TypeError("Participante de marco inválido.");
   if(participant.evidence&&!valid(participant.evidence,snapshot))
    throw new RangeError("La evidencia del participante del marco no coincide con el snapshot original.");
   if(participant.expressionStatus==="expressed"&&!participant.evidence)
    throw new TypeError("Un participante expresado requiere evidencia.");
   const participantKey=JSON.stringify([p.propositionId,participant.participantId]);
   if(seenFrameParticipantIds.has(participantKey))
    throw new TypeError("participantId duplicado dentro de la misma proposición.");
   seenFrameParticipantIds.add(participantKey);
  }
 }
 const concordances:EventFrameParticipantConcordance[]=[];
 const unmatchedFrameParticipantIds:string[]=[],unmatchedFrameParticipantKeys:string[]=[];
 for(let i=0;i<events.links.length;i++){
  const e=events.links[i]!;
  if(e?.eventAssociationStatus==="ambiguous")ambiguous.add(e.eventId);
  if(!e||typeof e.eventId!=="string"||!e.eventId||typeof e.propositionId!=="string"||!e.propositionId||
   !valid(e.eventEvidence,snapshot)||!valid(e.mentionEvidence,snapshot)||
   e.mentionEvidence.start<e.eventEvidence.start||e.mentionEvidence.end>e.eventEvidence.end)
   throw new RangeError("Participante de evento con evidencia inválida.");
  const p=propositionMap.get(e.propositionId);
  if(!p){unmatchedEvents.push(i);continue;}
  if(!valid(p.propositionEvidence,snapshot)||
   e.mentionEvidence.start<p.propositionEvidence.start||e.mentionEvidence.end>p.propositionEvidence.end)
   throw new RangeError("La mención no está contenida en la proposición anotada.");
  const evidenceKey=JSON.stringify([e.propositionId,e.mentionEvidence.projectId,e.mentionEvidence.documentId,e.mentionEvidence.revision,e.mentionEvidence.start,e.mentionEvidence.end,e.mentionEvidence.excerpt]);
  const candidates=frameParticipantsByEvidence.get(evidenceKey)??[];
  if(candidates.length!==1){unmatchedEvents.push(i);if(candidates.length>1||e.eventAssociationStatus==="ambiguous")ambiguous.add(e.eventId);continue;}
  const f=candidates[0]!;
  const id=f.participantId;
  const participantKey=JSON.stringify([e.propositionId,id]);
  const eventParticipantKey=JSON.stringify([e.eventId,e.propositionId,id]);
  if(usedEventParticipants.has(eventParticipantKey)){unmatchedEvents.push(i);ambiguous.add(e.eventId);continue;}
  usedEventParticipants.add(eventParticipantKey);
  if(e.eventAssociationStatus==="candidate")matchedFrameParticipantIds.add(participantKey);
  const comparison=e.participantRole===f.role?"same-label":
   ["agent","patient","experiencer","recipient","beneficiary","instrument","location","source","goal","other"].includes(e.participantRole)?"different-label":"not-comparable";
  concordances.push(Object.freeze({eventId:e.eventId,entityId:e.entityId,propositionId:e.propositionId,
   mentionEvidence:Object.freeze({...e.mentionEvidence}),eventEvidence:Object.freeze({...e.eventEvidence}),
   dependencyParticipantId:e.participantId,dependencyRelationId:e.dependencyRelationId,dependencyRole:e.participantRole,
   syntacticFunction:e.syntacticFunction,voice:e.voice,frameParticipantId:f.participantId,frameRole:f.role,
   annotationOrigins:Object.freeze([...new Set([...e.annotationOrigins,p.frame.annotationOrigin])].sort(compareOrdinal)),associationStatus:e.eventAssociationStatus,roleLabelComparison:comparison}));
 }
 for(const p of frames.propositions)for(const participant of p.frame.participants){
  const participantKey=JSON.stringify([p.propositionId,participant.participantId]);
  if(participant.expressionStatus==="expressed"&&!matchedFrameParticipantIds.has(participantKey)){
   unmatchedFrameParticipantIds.push(participant.participantId);unmatchedFrameParticipantKeys.push(participantKey);
  }
 }
 unmatchedFrameParticipantIds.sort();unmatchedFrameParticipantKeys.sort();
 concordances.sort((a,b)=>compareOrdinal(a.eventId,b.eventId)||compareOrdinal(a.propositionId,b.propositionId)||a.mentionEvidence.start-b.mentionEvidence.start);
 const sameRoleLabels=concordances.filter(x=>x.roleLabelComparison==="same-label").length;
 const differentRoleLabels=concordances.filter(x=>x.roleLabelComparison==="different-label").length;
 const syntheticConcordances=concordances.filter(x=>x.annotationOrigins.includes("synthetic-test")).length;
 const humanAuthoredConcordances=concordances.filter(x=>x.annotationOrigins.every(o=>o==="human-authored")).length;
 return Object.freeze({version:MULTILINGUAL_EVENT_FRAME_CONCORDANCE_VERSION,projectId:events.projectId,documentId:events.documentId,revision:events.revision,language:frames.language,
  concordances:Object.freeze(concordances),unmatchedEventParticipantIndexes:Object.freeze(unmatchedEvents),
  unmatchedFrameParticipantIds:Object.freeze(unmatchedFrameParticipantIds),unmatchedFrameParticipantKeys:Object.freeze(unmatchedFrameParticipantKeys),ambiguousEventIds:Object.freeze([...ambiguous].sort()),
  counts:Object.freeze({concordances:concordances.length,eventParticipants:events.links.length,
   expressedFrameParticipants:frames.counts.expressedParticipants,unmatchedEventParticipants:unmatchedEvents.length,
   unmatchedFrameParticipants:unmatchedFrameParticipantKeys.length,ambiguousConcordances:concordances.filter(x=>x.associationStatus==="ambiguous").length,
   sameRoleLabels,differentRoleLabels,syntheticConcordances,humanAuthoredConcordances}),
  limitations:Object.freeze(["La unión exige el mismo propositionId y coincidencia exacta de proyecto, documento, revisión, offsets y fragmento de la mención con el participante expresado del marco.",
   "Los participantes no expresados o desconocidos no tienen span y no se emparejan.",
   "Las etiquetas de rol de dependencias y marcos se conservan como anotaciones independientes; same-label y different-label describen solo igualdad textual de etiquetas.",
   "Una diferencia de etiquetas no demuestra error: los inventarios, criterios o niveles de anotación pueden diferir.",
   "La coincidencia no valida la corrección lingüística de los roles ni demuestra que la entidad cause o realice el acontecimiento.",
   "La asociación del evento continúa siendo coocurrencia en la misma oración y conserva su estado candidato o ambiguo.",
   "Los datos sintéticos no son corpus humano ni validación de comprensión en los 30 idiomas."])});
}
