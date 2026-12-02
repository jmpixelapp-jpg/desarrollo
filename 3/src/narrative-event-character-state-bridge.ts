import type { TextEvidence } from "./contracts.js";
import type { NarrativeEventChainAuditReport } from "./narrative-event-chain-audit.js";
import type { NarrativeEventEpistemicBridgeReport } from "./narrative-event-epistemic-bridge.js";
import type { CharacterGoalDecisionAuditReport } from "./character-goal-decision-audit.js";
import type { CharacterActionAuditReport } from "./character-action-audit.js";
import type { CharacterConsequenceImpactInput } from "./character-consequence-propagation-audit.js";

export const NARRATIVE_EVENT_CHARACTER_STATE_BRIDGE_VERSION="0.2.0" as const;
export interface CharacterStateFacet {
 readonly kind:"goal-decision-signal"|"action-review"|"character-impact"|"knowledge-observation";
 readonly itemIds:readonly string[];readonly characterIds:readonly string[];readonly timelineId?:string;
 readonly classification:string;readonly status:"supported"|"ambiguous"|"review-required";
 readonly evidence:TextEvidence;
}
export interface NarrativeEventCharacterState {
 readonly eventId:string;readonly evidence:TextEvidence;
 readonly facets:readonly CharacterStateFacet[];
 readonly knowledgeEntryIds:readonly string[];
 readonly impactIds:readonly string[];
 readonly reviewRequired:boolean;
}
export interface NarrativeEventCharacterStateBridgeReport {
 readonly version:typeof NARRATIVE_EVENT_CHARACTER_STATE_BRIDGE_VERSION;readonly projectId:string;
 readonly events:readonly NarrativeEventCharacterState[];
 readonly unmatched:readonly {kind:CharacterStateFacet["kind"];itemIds:readonly string[]}[];
 readonly counts:Readonly<{events:number;facets:number;goalDecisionSignals:number;actionReviews:number;characterImpacts:number;knowledgeObservations:number;unmatchedSources:number;ambiguousFacets:number;eventsWithKnowledgeAndDecisionOrAction:number}>;
 readonly limitations:readonly string[];
}
function key(e:TextEvidence):string{return JSON.stringify([e.projectId,e.documentId,e.revision,e.start,e.end,e.excerpt]);}
function validEvidence(e:TextEvidence,p:string):boolean{return !!e&&e.projectId===p&&typeof e.documentId==="string"&&!!e.documentId&&Number.isSafeInteger(e.revision)&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&typeof e.excerpt==="string"&&e.excerpt.length===e.end-e.start;}
/**
 * Compone facetas previamente auditadas sobre el mismo nodo narrativo mediante evidencia
 * exacta. No interpreta intención, motivación, aprendizaje ni causalidad.
 */
export function integrateNarrativeEventCharacterState(input:{
 readonly eventChains:NarrativeEventChainAuditReport;
 readonly epistemicBridge:NarrativeEventEpistemicBridgeReport;
 readonly goalDecisionReports:readonly CharacterGoalDecisionAuditReport[];
 readonly actionReports:readonly CharacterActionAuditReport[];
 readonly consequenceImpacts:readonly CharacterConsequenceImpactInput[];
}):NarrativeEventCharacterStateBridgeReport{
 if(!input?.eventChains||!input.epistemicBridge||input.eventChains.version!=="0.1.0"||!["0.1.0","0.2.0"].includes(input.epistemicBridge.version as string)||!Array.isArray(input.goalDecisionReports)||!Array.isArray(input.actionReports)||!Array.isArray(input.consequenceImpacts))throw new TypeError("Entradas de integración inválidas.");
 const projectId=input.eventChains.projectId;if(!projectId||input.epistemicBridge.projectId!==projectId)throw new RangeError("Los informes epistemológico y de eventos deben pertenecer al mismo proyecto.");
 const nodes=new Map(input.eventChains.nodes.map(n=>[n.eventId,n]));if(nodes.size!==input.eventChains.nodes.length)throw new RangeError("eventId duplicado.");
 const byEvidence=new Map<string,string>();for(const n of input.eventChains.nodes){if(!validEvidence(n.evidence,projectId))throw new RangeError("Evidencia de evento inválida.");const k=key(n.evidence);if(byEvidence.has(k))throw new RangeError("Evidencia idéntica en eventos distintos: enlace ambiguo.");byEvidence.set(k,n.eventId);}
 const facets=new Map<string,CharacterStateFacet[]>();const unmatched:{kind:CharacterStateFacet["kind"];itemIds:readonly string[]}[]=[];
 const add=(kind:CharacterStateFacet["kind"],ids:readonly string[],characters:readonly string[],timelineId:string|undefined,classification:string,status:CharacterStateFacet["status"],evidence:TextEvidence)=>{
  if(!validEvidence(evidence,projectId))throw new RangeError("Faceta con evidencia inválida o de otro proyecto.");
  const eventId=byEvidence.get(key(evidence));if(!eventId){unmatched.push(Object.freeze({kind,itemIds:Object.freeze([...ids])}));return;}
  const list=facets.get(eventId)??[];list.push(Object.freeze({kind,itemIds:Object.freeze([...ids]),characterIds:Object.freeze([...new Set(characters)].sort()),...(timelineId?{timelineId}:{}),classification,status,evidence:Object.freeze({...evidence})}));facets.set(eventId,list);
 };
 for(const o of input.epistemicBridge.observations)add("knowledge-observation",[o.entryId],[o.continuityGroupId],o.timelineId,o.eventKind,o.sourceStatus,o.evidence);
 for(const report of input.goalDecisionReports){if(!report||!Array.isArray(report.signals))throw new TypeError("Informe de objetivos/decisiones inválido.");for(const s of report.signals){if(!Array.isArray(s.evidence)||!Array.isArray(s.itemIds))throw new TypeError("Señal de decisión inválida.");for(let i=0;i<s.evidence.length;i++)add("goal-decision-signal",[s.itemIds[i]??"unidentified"],[s.characterId],s.timelineId,s.reason,"review-required",s.evidence[i]);}}
 for(const report of input.actionReports){if(!report||!Array.isArray(report.reviewItems))throw new TypeError("Informe de acciones inválido.");for(const a of report.reviewItems)add("action-review",[a.actionId],[a.characterId],undefined,a.reason,"review-required",a.evidence);}
 const impactIds=new Set<string>();
 for(const impact of input.consequenceImpacts){if(!impact||typeof impact.impactId!=="string"||!impact.impactId.trim()||impactIds.has(impact.impactId))throw new RangeError("impactId inválido o duplicado.");impactIds.add(impact.impactId);const sourceNode=nodes.get(impact.sourceEventId);if(!sourceNode)throw new RangeError("El impacto referencia un evento inexistente.");if(!validEvidence(impact.evidence,projectId))throw new RangeError("Evidencia de impacto inválida o de otro proyecto.");if(impact.evidence.documentId!==sourceNode.evidence.documentId||impact.evidence.revision!==sourceNode.evidence.revision)throw new RangeError("La evidencia del impacto debe pertenecer al mismo documento y revisión que el evento de origen.");const list=facets.get(impact.sourceEventId)??[];list.push(Object.freeze({kind:"character-impact",itemIds:Object.freeze([impact.impactId,impact.consequenceId]),characterIds:Object.freeze([...new Set([impact.sourceCharacterId,impact.targetCharacterId])].sort()),timelineId:impact.timelineId,classification:impact.impactKind,status:impact.status,evidence:Object.freeze({...impact.evidence})}));facets.set(impact.sourceEventId,list);}
 const events=[...nodes.values()].map(n=>{const list=(facets.get(n.eventId)??[]).sort((a,b)=>a.kind.localeCompare(b.kind)||a.itemIds.join("|").localeCompare(b.itemIds.join("|")));return Object.freeze({eventId:n.eventId,evidence:n.evidence,facets:Object.freeze(list),knowledgeEntryIds:Object.freeze(list.filter(x=>x.kind==="knowledge-observation").flatMap(x=>x.itemIds)),impactIds:Object.freeze(list.filter(x=>x.kind==="character-impact").flatMap(x=>x.itemIds)),reviewRequired:list.some(x=>x.status!=="supported")});}).sort((a,b)=>a.eventId.localeCompare(b.eventId));
 const all=events.flatMap(e=>e.facets),hasKnowledgeAndDecisionOrAction=events.filter(e=>e.facets.some(x=>x.kind==="knowledge-observation")&&e.facets.some(x=>x.kind==="goal-decision-signal"||x.kind==="action-review")).length;
 return Object.freeze({version:NARRATIVE_EVENT_CHARACTER_STATE_BRIDGE_VERSION,projectId,events:Object.freeze(events),unmatched:Object.freeze(unmatched),counts:Object.freeze({events:events.length,facets:all.length,goalDecisionSignals:all.filter(x=>x.kind==="goal-decision-signal").length,actionReviews:all.filter(x=>x.kind==="action-review").length,characterImpacts:all.filter(x=>x.kind==="character-impact").length,knowledgeObservations:all.filter(x=>x.kind==="knowledge-observation").length,unmatchedSources:unmatched.length,ambiguousFacets:all.filter(x=>x.status==="ambiguous").length,eventsWithKnowledgeAndDecisionOrAction:hasKnowledgeAndDecisionOrAction}),limitations:Object.freeze(["Solo se integran señales de revisión de objetivos/decisiones, elementos de revisión de acciones, impactos y observaciones epistemológicas ya anotados; no se vuelve a interpretar el texto.", "El enlace de cada faceta al evento exige coincidencia exacta de proyecto, documento, revisión, offsets y excerpt.", "Los impactos deben referenciar un eventId existente; el eventId no reemplaza la comprobación de evidencia exacta del propio impacto.", "La coincidencia de conocimiento, decisión y acción en un nodo no demuestra que una decisión causó aprendizaje, que una acción expresa una motivación ni que el conocimiento causó la acción.", "Los estados ambiguos se conservan; las señales de revisión permanecen marcadas como review-required.", "Los informes upstream no exponen todos los elementos originales: este puente solo integra los elementos visibles en sus salidas y no interpreta la ausencia como inexistencia.", "La integración no establece continuidad de identidad entre IDs de personajes, ni combina cronologías de documentos.", "No se deriva causalidad, intención, cambio psicológico ni comprensión humana validada en ninguno de los 30 idiomas."])});
}
