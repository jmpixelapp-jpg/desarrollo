import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import type {MultilingualClauseGraphReport} from "./multilingual-clause-graph-audit.js";
import type {PropositionEntityBridgeReport} from "./multilingual-proposition-entity-bridge.js";
import type {MultilingualPropositionFrameIntegrationReport} from "./multilingual-proposition-frame-integration.js";
import type {MultilingualEventParticipantBridgeReport} from "./multilingual-event-participant-bridge.js";
import type {MultilingualEventFrameConcordanceReport} from "./multilingual-event-frame-concordance.js";

export const MULTILINGUAL_DOCUMENT_INTERPRETATION_LEDGER_VERSION="0.2.0" as const;
export interface DocumentInterpretationProposition {
 readonly propositionId:string;readonly evidence:TextEvidence;
 readonly frame:MultilingualPropositionFrameIntegrationReport["propositions"][number];
 readonly entityMentions:PropositionEntityBridgeReport["propositionEntityLinks"];
 readonly eventParticipants:MultilingualEventParticipantBridgeReport["links"];
 readonly clauseRelations:MultilingualClauseGraphReport["relations"];
 readonly participantConcordances:MultilingualEventFrameConcordanceReport["concordances"];
 readonly annotationState:"integrated-annotations-present"|"frame-only"|"entity-only"|"event-only";
}
export interface MultilingualDocumentInterpretationLedger {
 readonly version:typeof MULTILINGUAL_DOCUMENT_INTERPRETATION_LEDGER_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];
 readonly propositions:readonly DocumentInterpretationProposition[];
 readonly graph:Readonly<{roots:readonly string[];unreachable:readonly string[];isolated:readonly string[];cycles:MultilingualClauseGraphReport["cycles"]}>;
 readonly counts:Readonly<{propositions:number;entityMentions:number;entities:number;eventParticipants:number;participantConcordances:number;sameRoleLabels:number;differentRoleLabels:number;operatorPairs:number;propositionsWithOperators:number;syntheticEntityMentions:number;humanAuthoredEntityMentions:number;syntheticEventParticipants:number;humanAuthoredEventParticipants:number}>;
 readonly limitations:readonly string[];
}
function compareOrdinal(a:string,b:string):number{return a<b?-1:a>b?1:0;}
function same(a:TextEvidence,b:TextEvidence):boolean{return a.projectId===b.projectId&&a.documentId===b.documentId&&a.revision===b.revision&&a.start===b.start&&a.end===b.end&&a.excerpt===b.excerpt;}
function splitsSurrogatePair(text:string,offset:number):boolean{
 if(offset<=0||offset>=text.length)return false;
 const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);
 return before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff;
}
function validEvidence(e:TextEvidence,s:DocumentSnapshot):boolean{return !!e&&e.projectId===s.projectId&&e.documentId===s.documentId&&e.revision===s.revision&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=s.text.length&&!splitsSurrogatePair(s.text,e.start)&&!splitsSurrogatePair(s.text,e.end)&&s.text.slice(e.start,e.end)===e.excerpt;}
/**
 * Builds a document-local ledger from independently audited annotations.
 * It composes results but does not generate semantic interpretations or fill gaps.
 */
export function buildMultilingualDocumentInterpretationLedger(input:{
 readonly snapshot:DocumentSnapshot;
 readonly clauseGraph:MultilingualClauseGraphReport;
 readonly entities:PropositionEntityBridgeReport;
 readonly propositionFrames:MultilingualPropositionFrameIntegrationReport;
 readonly eventParticipants:MultilingualEventParticipantBridgeReport;
 readonly concordance:MultilingualEventFrameConcordanceReport;
}):MultilingualDocumentInterpretationLedger{
 const s=input?.snapshot,g=input?.clauseGraph,entities=input?.entities,frames=input?.propositionFrames,events=input?.eventParticipants,concordance=input?.concordance;
 if(!s||!g||!entities||!frames||!events||!concordance)throw new TypeError("Se requieren snapshot e informes completos.");
 if(typeof s.text!=="string"||s.text.length>2_000_000)
  throw new RangeError("El ledger admite snapshots de hasta 2.000.000 unidades UTF-16.");
 if(g.propositionIds?.length>20_000||g.relations?.length>100_000||entities.propositionEntityLinks?.length>100_000||
  frames.propositions?.length>20_000||events.links?.length>100_000||concordance.concordances?.length>100_000)
  throw new RangeError("El ledger supera los límites de 20.000 proposiciones/marcos o 100.000 relaciones/anotaciones.");
 const reports=[g,entities,frames,events,concordance];
 for(const r of reports)if(r.projectId!==s.projectId||r.documentId!==s.documentId||r.revision!==s.revision)throw new RangeError("Todos los informes deben pertenecer al mismo snapshot.");
 if(g.version!=="0.1.0"||entities.version!=="0.1.1"||frames.version!=="0.1.0"||events.version!=="0.3.1"||concordance.version!=="0.3.1")throw new TypeError("Versión de informe no compatible.");
 if(g.language!==s.language||frames.language!==s.language||concordance.language!==s.language)throw new RangeError("El idioma declarado no coincide con el snapshot.");
 if(!Array.isArray(g.propositionIds)||!Array.isArray(g.relations)||!Array.isArray(g.roots)||!Array.isArray(g.unreachablePropositionIds)||!Array.isArray(g.isolatedPropositionIds)||!Array.isArray(g.cycles)||
  !Array.isArray(entities.propositionEntityLinks)||!Array.isArray(frames.propositions)||!Array.isArray(events.links)||!Array.isArray(concordance.concordances))
  throw new TypeError("Los informes deben contener todas sus colecciones como listas.");
 const finiteCounts=(values:unknown[])=>values.every(value=>typeof value==="number"&&Number.isSafeInteger(value)&&value>=0);
 if(!finiteCounts([entities.counts?.mentions,entities.counts?.entities,entities.counts?.syntheticMentions,entities.counts?.humanAuthoredMentions,
  events.counts?.links,events.counts?.syntheticLinks,events.counts?.humanAuthoredLinks,events.counts?.ambiguousLinks,concordance.counts?.concordances,
  concordance.counts?.sameRoleLabels,concordance.counts?.differentRoleLabels,concordance.counts?.syntheticConcordances,concordance.counts?.humanAuthoredConcordances,frames.counts?.propositions,frames.counts?.expressedParticipants,frames.counts?.operatorPairs,
  frames.counts?.propositionsWithOperatorPairs]))
  throw new TypeError("Los contadores agregados deben ser enteros no negativos.");
 if(entities.counts.mentions!==entities.propositionEntityLinks.length||
  entities.counts.syntheticMentions+entities.counts.humanAuthoredMentions!==entities.counts.mentions||
  events.counts.links!==events.links.length||
  events.counts.syntheticLinks+events.counts.humanAuthoredLinks!==events.counts.links||
  events.counts.ambiguousLinks!==events.links.filter(e=>e.eventAssociationStatus==="ambiguous").length||
  concordance.counts.concordances!==concordance.concordances.length||
  concordance.counts.sameRoleLabels!==concordance.concordances.filter(c=>c.roleLabelComparison==="same-label").length||
  concordance.counts.differentRoleLabels!==concordance.concordances.filter(c=>c.roleLabelComparison==="different-label").length||
  concordance.counts.syntheticConcordances!==concordance.concordances.filter(c=>c.annotationOrigins?.includes("synthetic-test")).length||
  concordance.counts.humanAuthoredConcordances!==concordance.concordances.filter(c=>Array.isArray(c.annotationOrigins)&&c.annotationOrigins.length>0&&c.annotationOrigins.every((o:unknown)=>o==="human-authored")).length||
  frames.counts.propositions!==frames.propositions.length||
  frames.counts.expressedParticipants!==frames.propositions.reduce((n,p)=>n+p.frame.participants.filter((x:{readonly expressionStatus:string})=>x.expressionStatus==="expressed").length,0)||
  frames.counts.operatorPairs!==frames.propositions.reduce((n,p)=>n+(Array.isArray(p.operatorPairs)?p.operatorPairs.length:0),0)||
  frames.counts.propositionsWithOperatorPairs!==frames.propositions.filter(p=>Array.isArray(p.operatorPairs)&&p.operatorPairs.length>0).length)
  throw new RangeError("Los contadores de los informes no coinciden con sus anotaciones concretas.");
 const frameMap=new Map(frames.propositions.map(p=>[p.propositionId,p]));
 const graphIds=new Set(g.propositionIds);
 if(frameMap.size!==frames.propositions.length||graphIds.size!==g.propositionIds.length||frameMap.size!==graphIds.size||[...frameMap.keys()].some(id=>!graphIds.has(id)))
  throw new RangeError("Los marcos y nodos del grafo deben cubrir las mismas proposiciones sin duplicados.");
 for(const proposition of frames.propositions){
  if(!proposition||typeof proposition.propositionId!=="string"||!proposition.propositionId.trim()||
   !validEvidence(proposition.propositionEvidence,s)||!proposition.frame||
   !validEvidence(proposition.frame.predicateEvidence,s)||proposition.frame.propositionId!==proposition.propositionId||
   proposition.frame.documentId!==s.documentId||proposition.frame.revision!==s.revision||
   !["human-authored","synthetic-test"].includes(proposition.frame.annotationOrigin)||
   proposition.frame.predicateEvidence.start<proposition.propositionEvidence.start||
   proposition.frame.predicateEvidence.end>proposition.propositionEvidence.end||
   !Array.isArray(proposition.frame.participants)||!Array.isArray(proposition.operatorPairs))
   throw new RangeError("El marco integrado debe contener evidencia proposicional y predicativa verificable.");
  const participantIds=new Set<string>();
  for(const participant of proposition.frame.participants){
   if(!participant||typeof participant.participantId!=="string"||!participant.participantId.trim()||
    participantIds.has(participant.participantId)||!["agent","patient","experiencer","recipient","beneficiary","instrument","location","source","goal","other"].includes(participant.role)||
    !["expressed","not-expressed","unknown"].includes(participant.expressionStatus))
    throw new RangeError("Participante predicativo duplicado o con rol/estado no admitido.");
   participantIds.add(participant.participantId);
   if(participant.expressionStatus==="expressed"&&!participant.evidence)
    throw new RangeError("Un participante expresado requiere evidencia textual.");
   if(participant.expressionStatus!=="expressed"&&participant.evidence!==undefined)
    throw new RangeError("Un participante no expresado o desconocido no puede aportar evidencia textual.");
   if(participant.evidence&&(!validEvidence(participant.evidence,s)||
    participant.evidence.start<proposition.propositionEvidence.start||participant.evidence.end>proposition.propositionEvidence.end))
    throw new RangeError("La evidencia del participante no coincide con su proposición.");
  }
 }
 const entityMentionIds=new Set<string>();
 for(const mention of entities.propositionEntityLinks){
  if(!mention||typeof mention.mentionId!=="string"||!mention.mentionId.trim()||entityMentionIds.has(mention.mentionId))
   throw new RangeError("Las menciones de entidad deben tener mentionId único y no vacío.");
  entityMentionIds.add(mention.mentionId);
 }
 const eventLinkKeys=new Set<string>();
 for(const event of events.links){
  if(!event||typeof event.eventId!=="string"||!event.eventId.trim()||
   typeof event.dependencyRelationId!=="string"||!event.dependencyRelationId.trim())
   throw new TypeError("Cada enlace de participante debe identificar evento y relación de dependencia.");
  const key=JSON.stringify([event.eventId,event.dependencyRelationId]);
  if(eventLinkKeys.has(key))throw new RangeError("El ledger no admite enlaces evento-dependencia duplicados.");
  eventLinkKeys.add(key);
 }
 const clauseRelationIds=new Set<string>();
 for(const relation of g.relations){
  if(!relation||typeof relation.relationId!=="string"||!relation.relationId.trim()||clauseRelationIds.has(relation.relationId))
   throw new RangeError("Las relaciones de cláusula deben tener relationId único y no vacío.");
  clauseRelationIds.add(relation.relationId);
 }
 const entityBy=new Map<string,typeof entities.propositionEntityLinks[number][]>();
 for(const m of entities.propositionEntityLinks){if(!frameMap.has(m.propositionId)||!validEvidence(m.evidence,s)||m.evidence.start<frameMap.get(m.propositionId)!.propositionEvidence.start||m.evidence.end>frameMap.get(m.propositionId)!.propositionEvidence.end)throw new RangeError("Mención de entidad fuera de la proposición o snapshot.");const a=entityBy.get(m.propositionId)??[];a.push(m);entityBy.set(m.propositionId,a);}
 const eventBy=new Map<string,typeof events.links[number][]>();
 for(const e of events.links){if(!frameMap.has(e.propositionId)||!validEvidence(e.eventEvidence,s)||!validEvidence(e.mentionEvidence,s)||e.mentionEvidence.start<frameMap.get(e.propositionId)!.propositionEvidence.start||e.mentionEvidence.end>frameMap.get(e.propositionId)!.propositionEvidence.end)throw new RangeError("Participante de evento fuera de la proposición o snapshot.");const a=eventBy.get(e.propositionId)??[];a.push(e);eventBy.set(e.propositionId,a);}
 const concordanceBy=new Map<string,typeof concordance.concordances[number][]>();
 for(const c of concordance.concordances){if(!frameMap.has(c.propositionId)||!validEvidence(c.mentionEvidence,s)||c.mentionEvidence.start<frameMap.get(c.propositionId)!.propositionEvidence.start||c.mentionEvidence.end>frameMap.get(c.propositionId)!.propositionEvidence.end)throw new RangeError("Concordancia fuera de la proposición o snapshot.");const a=concordanceBy.get(c.propositionId)??[];a.push(c);concordanceBy.set(c.propositionId,a);}
 const relationsBy=new Map<string,typeof g.relations[number][]>();
 for(const r of g.relations){if(!frameMap.has(r.headPropositionId)||!frameMap.has(r.dependentPropositionId)||!validEvidence(r.relationEvidence,s))throw new RangeError("Relación entre cláusulas fuera del snapshot.");for(const id of [r.headPropositionId,r.dependentPropositionId]){const a=relationsBy.get(id)??[];a.push(r);relationsBy.set(id,a);}}
 const propositions=[...frameMap.entries()].map(([id,frame])=>{
  if(!validEvidence(frame.propositionEvidence,s))throw new RangeError("Evidencia proposicional no coincide con el snapshot.");
  const entityMentions=Object.freeze([...(entityBy.get(id)??[])].sort((a,b)=>a.evidence.start-b.evidence.start));
  const eventLinks=Object.freeze([...(eventBy.get(id)??[])].sort((a,b)=>a.eventEvidence.start-b.eventEvidence.start||a.mentionEvidence.start-b.mentionEvidence.start));
  const links=Object.freeze([...(concordanceBy.get(id)??[])].sort((a,b)=>a.mentionEvidence.start-b.mentionEvidence.start));
  const hasFrame=!!frame.frame,hasEntity=entityMentions.length>0,hasEvent=eventLinks.length>0;
  const annotationState=hasFrame&&hasEntity&&hasEvent?"integrated-annotations-present":hasFrame&&!hasEntity&&!hasEvent?"frame-only":hasEntity&&!hasFrame?"entity-only":hasEvent&&!hasFrame?"event-only":"integrated-annotations-present";
  return Object.freeze({propositionId:id,evidence:Object.freeze({...frame.propositionEvidence}),frame,
   entityMentions,eventParticipants:eventLinks,clauseRelations:Object.freeze([...(relationsBy.get(id)??[])].sort((a,b)=>compareOrdinal(a.relationId,b.relationId))),
   participantConcordances:links,annotationState});
 }).sort((a,b)=>a.evidence.start-b.evidence.start||compareOrdinal(a.propositionId,b.propositionId));
 const operatorPairs=frames.propositions.reduce((n,p)=>n+p.operatorPairs.length,0);
 const sameRoleLabels=concordance.concordances.filter(c=>c.roleLabelComparison==="same-label").length;
 const differentRoleLabels=concordance.concordances.filter(c=>c.roleLabelComparison==="different-label").length;
 return Object.freeze({version:MULTILINGUAL_DOCUMENT_INTERPRETATION_LEDGER_VERSION,projectId:s.projectId,documentId:s.documentId,revision:s.revision,language:s.language,
  propositions:Object.freeze(propositions),graph:Object.freeze({roots:Object.freeze([...g.roots]),unreachable:Object.freeze([...g.unreachablePropositionIds]),isolated:Object.freeze([...g.isolatedPropositionIds]),cycles:Object.freeze([...g.cycles])}),
  counts:Object.freeze({propositions:propositions.length,entityMentions:entities.counts.mentions,entities:entities.counts.entities,eventParticipants:events.counts.links,
   participantConcordances:concordance.counts.concordances,sameRoleLabels,differentRoleLabels,operatorPairs,propositionsWithOperators:frames.counts.propositionsWithOperatorPairs,
   syntheticEntityMentions:entities.counts.syntheticMentions,humanAuthoredEntityMentions:entities.counts.humanAuthoredMentions,
   syntheticEventParticipants:events.counts.syntheticLinks,humanAuthoredEventParticipants:events.counts.humanAuthoredLinks}),
  limitations:Object.freeze(["El ledger es una composición de anotaciones e informes previos, no un intérprete automático del texto.",
   "Cada relación conserva su nivel de procedencia: marcos, menciones, dependencias, coocurrencias y concordancias no son equivalentes.",
   "Las relaciones de cláusulas se adjuntan a ambos extremos como contexto estructural; esto no establece dirección causal ni jerarquía semántica.",
   "Las asociaciones de entidad con eventos continúan siendo coocurrencias candidatas o ambiguas, no participación semántica confirmada.",
   "La concordancia de roles compara etiquetas anotadas; igualdad o diferencia no demuestra corrección lingüística.",
   "Los huecos de anotación permanecen como huecos; no se inventan entidades, participantes, relaciones ni alcance de operadores.",
   "No se infieren correferencia, identidad, agencia, causalidad, intención, verdad ni cronología.",
   "Los ejemplos sintéticos no son corpus humano ni validación de comprensión en los 30 idiomas."])});
}
