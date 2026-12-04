import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import type {MultilingualClauseGraphReport} from "./multilingual-clause-graph-audit.js";
import type {PropositionEntityBridgeReport} from "./multilingual-proposition-entity-bridge.js";
import type {MultilingualPropositionFrameIntegrationReport} from "./multilingual-proposition-frame-integration.js";
import type {MultilingualEventParticipantBridgeReport} from "./multilingual-event-participant-bridge.js";
import type {MultilingualEventFrameConcordanceReport} from "./multilingual-event-frame-concordance.js";

export const MULTILINGUAL_DOCUMENT_INTERPRETATION_LEDGER_VERSION="0.1.0" as const;
export interface DocumentInterpretationProposition {
 readonly propositionId:string;readonly evidence:TextEvidence;
 readonly frame:MultilingualPropositionFrameIntegrationReport["propositions"][number];
 readonly entityMentions:PropositionEntityBridgeReport["propositionEntityLinks"];
 readonly eventParticipants:MultilingualEventParticipantBridgeReport["links"];
 readonly clauseRelations:MultilingualClauseGraphReport["relations"];
 readonly participantConcordances:MultilingualEventFrameConcordanceReport["concordances"];
 readonly annotationState:"frame-only"|"frame-plus-entity-mentions"|"frame-plus-event-participants"|"frame-plus-structural-channels"|"frame-plus-multiple-channels";
 readonly annotationCoverage:Readonly<{predicateFrame:true;entityMentions:boolean;eventParticipants:boolean;clauseRelations:boolean;participantConcordances:boolean;operatorPairs:boolean;operatorCues:boolean}>;
 readonly missingAnnotationChannels:readonly ("entity-mentions"|"event-participants"|"clause-relations"|"participant-concordances"|"operator-pairs"|"operator-cues")[];
}
export interface MultilingualDocumentInterpretationLedger {
 readonly version:typeof MULTILINGUAL_DOCUMENT_INTERPRETATION_LEDGER_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];
 readonly propositions:readonly DocumentInterpretationProposition[];
 readonly graph:Readonly<{roots:readonly string[];unreachable:readonly string[];isolated:readonly string[];cycles:MultilingualClauseGraphReport["cycles"]}>;
 readonly counts:Readonly<{propositions:number;entityMentions:number;entities:number;eventParticipants:number;participantConcordances:number;sameRoleLabels:number;differentRoleLabels:number;operatorPairs:number;propositionsWithOperators:number;syntheticEntityMentions:number;humanAuthoredEntityMentions:number;syntheticEventParticipants:number;humanAuthoredEventParticipants:number}>;
 readonly coverage:Readonly<{propositions:number;fullyAnnotatedPropositions:number;propositionsWithMissingChannels:number;channels:Readonly<{predicateFrame:number;entityMentions:number;eventParticipants:number;clauseRelations:number;participantConcordances:number;operatorPairs:number;operatorCues:number}>}>;
 readonly limitations:readonly string[];
}

export type MultilingualAnnotationChannel="entity-mentions"|"event-participants"|"clause-relations"|"participant-concordances"|"operator-pairs"|"operator-cues";
export interface MultilingualAnnotationCompletionTask {
 readonly taskId:string;readonly propositionId:string;readonly evidence:TextEvidence;
 readonly channel:MultilingualAnnotationChannel;readonly status:"annotation-needed";
 readonly reason:"channel-not-present-in-source-reports";
}
export interface MultilingualAnnotationCompletionQueue {
 readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:DocumentSnapshot["language"];
 readonly tasks:readonly MultilingualAnnotationCompletionTask[];
 readonly counts:Readonly<{total:number;byChannel:Readonly<Record<MultilingualAnnotationChannel,number>>}>;
 readonly limitations:readonly string[];
}
/**
 * Turns explicit ledger gaps into deterministic annotation work items.
 * Tasks request evidence collection; they never assert that a phenomenon exists.
 */
export function buildMultilingualAnnotationCompletionQueue(ledger:MultilingualDocumentInterpretationLedger):MultilingualAnnotationCompletionQueue {
 if(!ledger||!Array.isArray(ledger.propositions)||!ledger.projectId||!ledger.documentId||!Number.isSafeInteger(ledger.revision))
  throw new TypeError("Se requiere un ledger de interpretación válido.");
 const channels:readonly MultilingualAnnotationChannel[]=["entity-mentions","event-participants","clause-relations","participant-concordances","operator-pairs","operator-cues"];
 const channelSet=new Set<string>(channels),seen=new Set<string>();
 const byChannel:Record<MultilingualAnnotationChannel,number>={"entity-mentions":0,"event-participants":0,"clause-relations":0,"participant-concordances":0,"operator-pairs":0,"operator-cues":0};
 const tasks:MultilingualAnnotationCompletionTask[]=[];
 for(const proposition of ledger.propositions){
  if(!proposition||typeof proposition.propositionId!=="string"||!proposition.propositionId.trim()||seen.has(proposition.propositionId))
   throw new RangeError("El ledger contiene IDs de proposición vacíos o duplicados.");
  seen.add(proposition.propositionId);
  if(!Array.isArray(proposition.missingAnnotationChannels)||!proposition.evidence||
   proposition.evidence.projectId!==ledger.projectId||proposition.evidence.documentId!==ledger.documentId||proposition.evidence.revision!==ledger.revision||
   !Number.isSafeInteger(proposition.evidence.start)||!Number.isSafeInteger(proposition.evidence.end)||proposition.evidence.start<0||
   proposition.evidence.end<=proposition.evidence.start||typeof proposition.evidence.excerpt!=="string"||
   proposition.evidence.end-proposition.evidence.start!==proposition.evidence.excerpt.length||!proposition.annotationCoverage||
   proposition.annotationCoverage.predicateFrame!==true)
   throw new TypeError("La evidencia o los canales pendientes no pertenecen al ledger.");
  const coverageKey:Record<MultilingualAnnotationChannel,keyof DocumentInterpretationProposition["annotationCoverage"]>={
   "entity-mentions":"entityMentions","event-participants":"eventParticipants","clause-relations":"clauseRelations",
   "participant-concordances":"participantConcordances","operator-pairs":"operatorPairs","operator-cues":"operatorCues"};
  if(!channels.every(channel=>typeof proposition.annotationCoverage[coverageKey[channel]]==="boolean"))
   throw new TypeError("La cobertura declarada debe incluir valores booleanos para todos los canales.");
  const expectedMissing=channels.filter(channel=>proposition.annotationCoverage[coverageKey[channel]]===false);
  if(expectedMissing.length!==proposition.missingAnnotationChannels.length||
   expectedMissing.some((channel,index)=>proposition.missingAnnotationChannels[index]!==channel))
   throw new RangeError("Los canales pendientes no coinciden con la cobertura declarada.");
  const missing=new Set<string>();
  for(const channel of proposition.missingAnnotationChannels){
   if(!channelSet.has(channel)||missing.has(channel))throw new RangeError("Canal pendiente desconocido o duplicado.");
   missing.add(channel);
   const typed=channel as MultilingualAnnotationChannel;
   byChannel[typed]++;
   tasks.push(Object.freeze({taskId:JSON.stringify([proposition.propositionId,typed]),propositionId:proposition.propositionId,
    evidence:Object.freeze({...proposition.evidence}),channel:typed,status:"annotation-needed",reason:"channel-not-present-in-source-reports"}));
  }
 }
 tasks.sort((a,b)=>a.evidence.start-b.evidence.start||a.propositionId.localeCompare(b.propositionId)||a.channel.localeCompare(b.channel));
 return Object.freeze({projectId:ledger.projectId,documentId:ledger.documentId,revision:ledger.revision,language:ledger.language,
  tasks:Object.freeze(tasks),counts:Object.freeze({total:tasks.length,byChannel:Object.freeze(byChannel)}),
  limitations:Object.freeze(["Cada tarea solicita revisar un canal ausente; no afirma que el fenómeno exista en el texto.",
   "La cola se deriva exclusivamente de los huecos declarados por el ledger y no crea anotaciones ni etiquetas.",
   "Los spans señalan la proposición de contexto; el anotador debe localizar evidencia específica antes de registrar una anotación.",
   "La cola no autentica identidad, independencia ni competencia de anotadores."])});
}

export interface MultilingualAnnotationSubmissionReceipt {
 readonly taskId:string;readonly annotationId:string;readonly annotatorReference:string;readonly evidence:TextEvidence;
}
export interface MultilingualAnnotationTaskProgress {
 readonly taskId:string;readonly propositionId:string;readonly channel:MultilingualAnnotationChannel;
 readonly status:"annotation-needed"|"evidence-submitted-awaiting-review";
 readonly submissionCount:number;readonly annotatorReferences:readonly string[];
 readonly submissions:readonly Readonly<{annotationId:string;annotatorReference:string;evidence:TextEvidence}>[];
}
export interface MultilingualAnnotationProgressReport {
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly tasks:readonly MultilingualAnnotationTaskProgress[];
 readonly counts:Readonly<{totalTasks:number;tasksAwaitingAnnotation:number;tasksAwaitingReview:number;submissions:number}>;
 readonly limitations:readonly string[];
}
/**
 * Attaches evidence-submission receipts to queue tasks without treating submission as approval.
 * Evidence must be an exact UTF-16 substring of the proposition context.
 */
export function reconcileMultilingualAnnotationSubmissions(
 queue:MultilingualAnnotationCompletionQueue,
 receipts:readonly MultilingualAnnotationSubmissionReceipt[]
):MultilingualAnnotationProgressReport {
 if(!queue||!Array.isArray(queue.tasks)||!Array.isArray(receipts)||!queue.projectId||!queue.documentId||
  !Number.isSafeInteger(queue.revision))throw new TypeError("Se requiere una cola y una lista de recibos válidas.");
 const taskMap=new Map<string,MultilingualAnnotationCompletionTask>();
 for(const task of queue.tasks){
  if(!task||typeof task.taskId!=="string"||!task.taskId||taskMap.has(task.taskId)||
   !task.evidence||task.evidence.projectId!==queue.projectId||task.evidence.documentId!==queue.documentId||
   task.evidence.revision!==queue.revision)throw new RangeError("La cola contiene tareas duplicadas o ajenas al documento.");
  taskMap.set(task.taskId,task);
 }
 const annotationIds=new Set<string>(),annotatorByTask=new Map<string,Set<string>>(),submissionsByTask=new Map<string,number>();
 const receiptsByTask=new Map<string,MultilingualAnnotationSubmissionReceipt[]>();
 for(const receipt of receipts){
  if(!receipt||typeof receipt.annotationId!=="string"||!receipt.annotationId.trim()||receipt.annotationId.trim()!==receipt.annotationId||
   typeof receipt.annotatorReference!=="string"||!receipt.annotatorReference.trim()||receipt.annotatorReference.trim()!==receipt.annotatorReference||
   typeof receipt.taskId!=="string"||!taskMap.has(receipt.taskId)||!receipt.evidence)
   throw new TypeError("Recibo de anotación incompleto o sin tarea correspondiente.");
  if(annotationIds.has(receipt.annotationId))throw new RangeError("annotationId duplicado en recibos de anotación.");
  annotationIds.add(receipt.annotationId);
  const task=taskMap.get(receipt.taskId)!;
  const evidence=receipt.evidence,context=task.evidence;
  const relativeStart=evidence.start-context.start,relativeEnd=evidence.end-context.start;
  if(evidence.projectId!==queue.projectId||evidence.documentId!==queue.documentId||evidence.revision!==queue.revision||
   !Number.isSafeInteger(evidence.start)||!Number.isSafeInteger(evidence.end)||evidence.start<0||evidence.end<=evidence.start||
   relativeStart<0||
   relativeEnd<=relativeStart||relativeEnd>context.excerpt.length||
   !isWellFormedUtf16(context.excerpt)||!isCodePointBoundary(context.excerpt,relativeStart)||
   !isCodePointBoundary(context.excerpt,relativeEnd)||
   typeof evidence.excerpt!=="string"||!isWellFormedUtf16(evidence.excerpt)||
   context.excerpt.slice(relativeStart,relativeEnd)!==evidence.excerpt||
   evidence.end-evidence.start!==evidence.excerpt.length)
   throw new RangeError("La evidencia del recibo no coincide exactamente con el span contextual de la tarea.");
  const annotators=annotatorByTask.get(receipt.taskId)??new Set<string>();
  annotators.add(receipt.annotatorReference);annotatorByTask.set(receipt.taskId,annotators);
  const taskReceipts=receiptsByTask.get(receipt.taskId)??[];
  taskReceipts.push(receipt);receiptsByTask.set(receipt.taskId,taskReceipts);
  submissionsByTask.set(receipt.taskId,(submissionsByTask.get(receipt.taskId)??0)+1);
 }
 let awaitingAnnotation=0,awaitingReview=0;
 const tasks=queue.tasks.map(task=>{
  const submissionCount=submissionsByTask.get(task.taskId)??0;
  const annotatorReferences=Object.freeze([...(annotatorByTask.get(task.taskId)??[])].sort());
  const status=submissionCount>0?"evidence-submitted-awaiting-review" as const:"annotation-needed" as const;
  if(submissionCount>0)awaitingReview++;else awaitingAnnotation++;
  const submissions=Object.freeze([...(receiptsByTask.get(task.taskId)??[])]
   .sort((a,b)=>a.annotationId.localeCompare(b.annotationId))
   .map(receipt=>Object.freeze({annotationId:receipt.annotationId,annotatorReference:receipt.annotatorReference,
    evidence:Object.freeze({...receipt.evidence})})));
  return Object.freeze({taskId:task.taskId,propositionId:task.propositionId,channel:task.channel,status,submissionCount,annotatorReferences,submissions});
 });
 return Object.freeze({projectId:queue.projectId,documentId:queue.documentId,revision:queue.revision,tasks:Object.freeze(tasks),
  counts:Object.freeze({totalTasks:tasks.length,tasksAwaitingAnnotation:awaitingAnnotation,tasksAwaitingReview:awaitingReview,submissions:receipts.length}),
  limitations:Object.freeze(["Un recibo acredita que se presentó evidencia, no que la anotación sea correcta o esté adjudicada.",
   "La evidencia debe coincidir literalmente con el span de contexto en offsets UTF-16.",
   "La revisión, independencia, competencia y autorización de los anotadores requieren controles humanos externos.",
   "Este informe es una reconciliación en memoria; no persiste recibos ni modifica el ledger de origen."])});
}
function nArrayLength(value:unknown):number{return Array.isArray(value)?value.length:0;}
function isWellFormedUtf16(value:string):boolean{for(let i=0;i<value.length;i++){const unit=value.charCodeAt(i);if(unit>=0xd800&&unit<=0xdbff){if(i+1>=value.length)return false;const next=value.charCodeAt(i+1);if(next<0xdc00||next>0xdfff)return false;i++;}else if(unit>=0xdc00&&unit<=0xdfff)return false;}return true;}
function isCodePointBoundary(value:string,offset:number):boolean{if(!Number.isSafeInteger(offset)||offset<0||offset>value.length)return false;if(offset===0||offset===value.length)return true;const before=value.charCodeAt(offset-1),after=value.charCodeAt(offset);return !(before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff);}
function same(a:TextEvidence,b:TextEvidence):boolean{return a.projectId===b.projectId&&a.documentId===b.documentId&&a.revision===b.revision&&a.start===b.start&&a.end===b.end&&a.excerpt===b.excerpt;}
function validEvidence(e:TextEvidence,s:DocumentSnapshot):boolean{return !!e&&typeof s.text==="string"&&isWellFormedUtf16(s.text)&&e.projectId===s.projectId&&e.documentId===s.documentId&&e.revision===s.revision&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=s.text.length&&isCodePointBoundary(s.text,e.start)&&isCodePointBoundary(s.text,e.end)&&typeof e.excerpt==="string"&&isWellFormedUtf16(e.excerpt)&&s.text.slice(e.start,e.end)===e.excerpt;}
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
 const reports=[g,entities,frames,events,concordance];
 for(const r of reports)if(r.projectId!==s.projectId||r.documentId!==s.documentId||r.revision!==s.revision)throw new RangeError("Todos los informes deben pertenecer al mismo snapshot.");
 if(!Array.isArray(g.propositionIds)||!Array.isArray(g.relations)||!Array.isArray(g.roots)||
  !Array.isArray(g.unreachablePropositionIds)||!Array.isArray(g.isolatedPropositionIds)||!Array.isArray(g.cycles)||
  !Array.isArray(entities.propositionEntityLinks)||!Array.isArray(frames.propositions)||
  !Array.isArray(events.links)||!Array.isArray(concordance.concordances))
  throw new TypeError("Los informes deben contener todas sus colecciones obligatorias.");
 const integerCount=(value:unknown):value is number=>Number.isSafeInteger(value)&&Number(value)>=0;
 const unique=(values:readonly string[])=>new Set(values).size===values.length;
 if(!g.counts||!integerCount(g.counts.propositions)||!integerCount(g.counts.relations)||
  !integerCount(g.counts.roots)||!integerCount(g.counts.unreachable)||!integerCount(g.counts.isolated)||
  !integerCount(g.counts.cyclicComponents)||!integerCount(g.counts.propositionsInCycles)||
  g.counts.propositions!==g.propositionIds.length||g.counts.relations!==g.relations.length||
  g.counts.roots!==g.roots.length||g.counts.unreachable!==g.unreachablePropositionIds.length||
  g.counts.isolated!==g.isolatedPropositionIds.length||g.counts.cyclicComponents!==g.cycles.length||
  g.counts.propositionsInCycles!==new Set(g.cycles.flatMap(c=>c.propositionIds)).size)
  throw new RangeError("Los contadores del grafo de cláusulas no coinciden con sus colecciones.");
 if(!unique(g.propositionIds)||!unique(g.roots)||!unique(g.unreachablePropositionIds)||!unique(g.isolatedPropositionIds))
  throw new RangeError("Los IDs de nodos, raíces y subconjuntos del grafo deben ser únicos.");
 const graphNodeIds=new Set(g.propositionIds);
 if([...g.roots,...g.unreachablePropositionIds,...g.isolatedPropositionIds].some(id=>!graphNodeIds.has(id)))
  throw new RangeError("Las raíces y subconjuntos del grafo deben referirse a proposiciones existentes.");
 if(!entities.counts||!integerCount(entities.counts.mentions)||!integerCount(entities.counts.entities)||
  !integerCount(entities.counts.syntheticMentions)||!integerCount(entities.counts.humanAuthoredMentions)||
  entities.counts.mentions!==entities.propositionEntityLinks.length||
  entities.counts.entities!==new Set(entities.propositionEntityLinks.map(m=>m.entityId)).size||
  entities.counts.syntheticMentions!==entities.propositionEntityLinks.filter(m=>m.annotationOrigin==="synthetic-test").length||
  entities.counts.humanAuthoredMentions!==entities.propositionEntityLinks.filter(m=>m.annotationOrigin==="human-authored").length||
  !unique(entities.propositionEntityLinks.map(m=>m.mentionId)))
  throw new RangeError("Los contadores o identificadores de menciones de entidad no coinciden con sus filas.");
 if(!frames.counts||!integerCount(frames.counts.propositions)||!integerCount(frames.counts.operatorPairs)||
  !integerCount(frames.counts.propositionsWithOperatorPairs)||frames.counts.propositions!==frames.propositions.length||
  frames.counts.operatorPairs!==frames.propositions.reduce((n,p)=>n+(Array.isArray(p.operatorPairs)?p.operatorPairs.length:0),0)||
  frames.counts.propositionsWithOperatorPairs!==frames.propositions.filter(p=>Array.isArray(p.operatorPairs)&&p.operatorPairs.length>0).length)
  throw new RangeError("Los contadores de marcos u operadores no coinciden con sus filas.");
 if(!events.counts||!integerCount(events.counts.links)||!integerCount(events.counts.syntheticLinks)||
  !integerCount(events.counts.humanAuthoredLinks)||events.counts.links!==events.links.length||
  events.counts.syntheticLinks!==events.links.filter(e=>e.annotationOrigins.includes("synthetic-test")).length||
  events.counts.humanAuthoredLinks!==events.links.filter(e=>e.annotationOrigins.length>0&&e.annotationOrigins.every((o:"human-authored"|"synthetic-test")=>o==="human-authored")).length)
  throw new RangeError("Los contadores de participantes de eventos no coinciden con sus filas.");
 if(!concordance.counts||!integerCount(concordance.counts.concordances)||
  !integerCount(concordance.counts.sameRoleLabels)||!integerCount(concordance.counts.differentRoleLabels)||
  concordance.counts.concordances!==concordance.concordances.length||
  concordance.counts.sameRoleLabels!==concordance.concordances.filter(c=>c.roleLabelComparison==="same-label").length||
  concordance.counts.differentRoleLabels!==concordance.concordances.filter(c=>c.roleLabelComparison==="different-label").length)
  throw new RangeError("Los contadores de concordancia no coinciden con sus filas.");
 if(!unique(g.relations.map(r=>r.relationId)))
  throw new RangeError("Los identificadores de relaciones del grafo deben ser únicos.");
 if(g.version!=="0.1.0"||entities.version!=="0.1.0"||frames.version!=="0.1.0"||!["0.1.0","0.3.0"].includes(events.version as string)||!["0.1.0","0.3.0"].includes(concordance.version as string))throw new TypeError("Versión de informe no compatible.");
 if(g.language!==s.language||frames.language!==s.language||concordance.language!==s.language)throw new RangeError("El idioma declarado no coincide con el snapshot.");
 const frameMap=new Map(frames.propositions.map(p=>[p.propositionId,p]));
 const graphIds=new Set(g.propositionIds);
 if(frameMap.size!==frames.propositions.length||graphIds.size!==g.propositionIds.length||frameMap.size!==graphIds.size||[...frameMap.keys()].some(id=>!graphIds.has(id)))
  throw new RangeError("Los marcos y nodos del grafo deben cubrir las mismas proposiciones sin duplicados.");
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
  const clauseRelations=Object.freeze([...(relationsBy.get(id)??[])].sort((a,b)=>a.relationId.localeCompare(b.relationId)));
  const annotationCoverage=Object.freeze({predicateFrame:true as const,entityMentions:hasEntity,eventParticipants:hasEvent,
   clauseRelations:clauseRelations.length>0,participantConcordances:links.length>0,operatorPairs:Array.isArray(frame.operatorPairs)&&frame.operatorPairs.length>0,
   operatorCues:Array.isArray(frame.operatorCues)&&frame.operatorCues.length>0});
  const hasStructuralChannels=annotationCoverage.clauseRelations||annotationCoverage.participantConcordances||annotationCoverage.operatorPairs||annotationCoverage.operatorCues;
  const additionalChannelCount=Number(hasEntity)+Number(hasEvent)+Number(annotationCoverage.clauseRelations)+Number(annotationCoverage.participantConcordances)+Number(annotationCoverage.operatorPairs)+Number(annotationCoverage.operatorCues);
  const annotationState=additionalChannelCount===0?"frame-only":additionalChannelCount>1?"frame-plus-multiple-channels":hasEntity?"frame-plus-entity-mentions":hasEvent?"frame-plus-event-participants":hasStructuralChannels?"frame-plus-structural-channels":"frame-only";
  const missingAnnotationChannels=Object.freeze(([
   ["entityMentions","entity-mentions"],["eventParticipants","event-participants"],["clauseRelations","clause-relations"],
   ["participantConcordances","participant-concordances"],["operatorPairs","operator-pairs"],["operatorCues","operator-cues"]
  ] as const).filter(([key])=>!annotationCoverage[key]).map(([,channel])=>channel));
  return Object.freeze({propositionId:id,evidence:Object.freeze({...frame.propositionEvidence}),frame,
   entityMentions,eventParticipants:eventLinks,clauseRelations,participantConcordances:links,annotationState,annotationCoverage,missingAnnotationChannels});
 }).sort((a,b)=>a.evidence.start-b.evidence.start||a.propositionId.localeCompare(b.propositionId));
 const operatorPairs=frames.propositions.reduce((n,p)=>n+nArrayLength(p.operatorPairs),0);
 const coverage=Object.freeze({propositions:propositions.length,fullyAnnotatedPropositions:propositions.filter(p=>p.missingAnnotationChannels.length===0).length,
  propositionsWithMissingChannels:propositions.filter(p=>p.missingAnnotationChannels.length>0).length,
  channels:Object.freeze({predicateFrame:propositions.filter(p=>p.annotationCoverage.predicateFrame).length,
   entityMentions:propositions.filter(p=>p.annotationCoverage.entityMentions).length,eventParticipants:propositions.filter(p=>p.annotationCoverage.eventParticipants).length,
   clauseRelations:propositions.filter(p=>p.annotationCoverage.clauseRelations).length,participantConcordances:propositions.filter(p=>p.annotationCoverage.participantConcordances).length,
   operatorPairs:propositions.filter(p=>p.annotationCoverage.operatorPairs).length,operatorCues:propositions.filter(p=>p.annotationCoverage.operatorCues).length})});
 const sameRoleLabels=concordance.concordances.filter(c=>c.roleLabelComparison==="same-label").length;
 const differentRoleLabels=concordance.concordances.filter(c=>c.roleLabelComparison==="different-label").length;
 return Object.freeze({version:MULTILINGUAL_DOCUMENT_INTERPRETATION_LEDGER_VERSION,projectId:s.projectId,documentId:s.documentId,revision:s.revision,language:s.language,
  propositions:Object.freeze(propositions),graph:Object.freeze({roots:Object.freeze([...g.roots]),unreachable:Object.freeze([...g.unreachablePropositionIds]),isolated:Object.freeze([...g.isolatedPropositionIds]),cycles:Object.freeze([...g.cycles])}),
  counts:Object.freeze({propositions:propositions.length,entityMentions:entities.counts.mentions,entities:entities.counts.entities,eventParticipants:events.counts.links,
   participantConcordances:concordance.counts.concordances,sameRoleLabels,differentRoleLabels,operatorPairs,propositionsWithOperators:frames.counts.propositionsWithOperatorPairs,
   syntheticEntityMentions:entities.counts.syntheticMentions,humanAuthoredEntityMentions:entities.counts.humanAuthoredMentions,
   syntheticEventParticipants:events.counts.syntheticLinks,humanAuthoredEventParticipants:events.counts.humanAuthoredLinks}),
  coverage,limitations:Object.freeze(["El ledger es una composición de anotaciones e informes previos, no un intérprete automático del texto.",
   "Cada relación conserva su nivel de procedencia: marcos, menciones, dependencias, coocurrencias y concordancias no son equivalentes.",
   "Las relaciones de cláusulas se adjuntan a ambos extremos como contexto estructural; esto no establece dirección causal ni jerarquía semántica.",
   "Las asociaciones de entidad con eventos continúan siendo coocurrencias candidatas o ambiguas, no participación semántica confirmada.",
   "La concordancia de roles compara etiquetas anotadas; igualdad o diferencia no demuestra corrección lingüística.",
   "Los huecos de anotación permanecen como huecos; no se inventan entidades, participantes, relaciones ni alcance de operadores.",
   "Los contadores agregados y los identificadores de filas se contrastan contra las colecciones fuente antes de publicar el ledger.",
   "No se infieren correferencia, identidad, agencia, causalidad, intención, verdad ni cronología.",
   "Los ejemplos sintéticos no son corpus humano ni validación de comprensión en los 30 idiomas."])});
}
