import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { CharacterKnowledgeEventInput } from "./character-knowledge-audit.js";
import type { NarrativeIdentityContinuityReport } from "./narrative-identity-continuity.js";
import type { NarrativeWorkContextReport } from "./narrative-work-context.js";

export const NARRATIVE_KNOWLEDGE_TRANSMISSION_VERSION = "0.1.0" as const;
export interface KnowledgeTransmissionOrder {
 readonly documentId:string; readonly revision:number; readonly documentOrder:number;
}
export interface KnowledgeTransmissionCharacterBinding {
 readonly scopedCharacterId:string; readonly continuityGroupId:string;
}
export interface KnowledgeTransmissionSourceBinding {
 readonly documentId:string; readonly revision:number; readonly sourceId:string; readonly scopedCharacterId:string;
}
export type KnowledgeTransmissionStatus =
 | "source-prior-acquisition-observed" | "source-prior-acquisition-not-observed"
 | "source-acquisition-after-transfer" | "source-and-transfer-order-tied"
 | "source-identity-unresolved" | "ambiguous-transfer" | "ambiguous-source-acquisition"
 | "source-acquisition-order-tied";
export interface KnowledgeTransmissionFinding {
 readonly findingId:string; readonly status:KnowledgeTransmissionStatus;
 readonly knowledgeId:string; readonly timelineId:string;
 readonly recipientScopedCharacterId:string; readonly sourceScopedCharacterId?:string;
 readonly transferEventId:string; readonly sourceAcquisitionEventId?:string;
 readonly transferEvidence:TextEvidence; readonly sourceEvidence?:TextEvidence;
 readonly documentOrder:number; readonly chronologyOrder:number;
}
export interface NarrativeKnowledgeTransmissionReport {
 readonly version:typeof NARRATIVE_KNOWLEDGE_TRANSMISSION_VERSION; readonly projectId:string;
 readonly findings:readonly KnowledgeTransmissionFinding[];
 readonly counts:Readonly<{transfers:number; priorAcquisitions:number; missingPriorAcquisitions:number; unresolvedSources:number; ambiguous:number; orderTies:number}>;
 readonly limitations:readonly string[];
}
function id(v:unknown,n:string):asserts v is string {if(typeof v!=="string"||!v.trim()||v!==v.trim()||v.length>256)throw new TypeError(n+" inválido.");}
function cmp(a:{documentOrder:number;chronologyOrder?:number;event?:{chronologyOrder:number}},b:{documentOrder:number;chronologyOrder?:number;event?:{chronologyOrder:number}}):number{return a.documentOrder-b.documentOrder||(a.event?.chronologyOrder??a.chronologyOrder??0)-(b.event?.chronologyOrder??b.chronologyOrder??0);}
function evidenceOK(e:TextEvidence,s:DocumentSnapshot):boolean{return !!e&&e.projectId===s.projectId&&e.documentId===s.documentId&&e.revision===s.revision&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=s.text.length&&e.excerpt===s.text.slice(e.start,e.end);}

/**
 * Contrasta transferencias de conocimiento anotadas con adquisiciones previas
 * explícitas del emisor. No interpreta diálogo ni asume que hablar implica saber.
 */
export function auditNarrativeKnowledgeTransmissions(input:{
 readonly work:NarrativeWorkContextReport; readonly continuity:NarrativeIdentityContinuityReport;
 readonly snapshots:readonly DocumentSnapshot[]; readonly documentOrders:readonly KnowledgeTransmissionOrder[];
 readonly characterBindings:readonly KnowledgeTransmissionCharacterBinding[];
 readonly sourceBindings:readonly KnowledgeTransmissionSourceBinding[];
 readonly events:readonly CharacterKnowledgeEventInput[];
}):NarrativeKnowledgeTransmissionReport{
 if(!input?.work||!input.continuity||input.work.projectId!==input.continuity.projectId)throw new RangeError("Contexto y continuidad deben pertenecer al mismo proyecto.");
 for(const k of ["snapshots","documentOrders","characterBindings","sourceBindings","events"] as const)if(!Array.isArray(input[k]))throw new TypeError(k+" debe ser una lista.");
 const projectId=input.work.projectId,snapshots=new Map<string,DocumentSnapshot>(),orders=new Map<string,number>(),characters=new Map(input.work.characters.map(c=>[c.scopedCharacterId,c]));
 for(const s of input.snapshots){id(s.documentId,"documentId");if(s.projectId!==projectId||snapshots.has(s.documentId)||!Number.isSafeInteger(s.revision)||s.revision<0||typeof s.text!=="string")throw new RangeError("Snapshot inválido o duplicado.");snapshots.set(s.documentId,s);}
 for(const o of input.documentOrders){id(o.documentId,"documentId");const s=snapshots.get(o.documentId);if(!s||s.revision!==o.revision||!Number.isSafeInteger(o.documentOrder)||o.documentOrder<0||orders.has(o.documentId))throw new RangeError("Orden documental inválido.");orders.set(o.documentId,o.documentOrder);}
 if(orders.size!==snapshots.size||new Set(orders.values()).size!==orders.size)throw new RangeError("Se requiere orden editorial único para cada snapshot.");
 if(!Array.isArray(input.continuity.groups))throw new TypeError("La continuidad debe contener una lista de grupos.");
 const groups=new Map<string,typeof input.continuity.groups[number]>(),membership=new Map<string,string>();
 for(const [index,g] of input.continuity.groups.entries()){
  if(!g||typeof g!=="object")throw new TypeError("Grupo de continuidad inválido en índice "+index+".");
  id(g.groupId,"continuity groupId");
  if(groups.has(g.groupId))throw new RangeError("groupId duplicado en el informe de continuidad.");
  if(!["reviewed-continuity","identity-conflict","unlinked"].includes(g.status))throw new TypeError("Estado de grupo de continuidad no admitido.");
  if(!Array.isArray(g.memberScopedCharacterIds)||g.memberScopedCharacterIds.length===0)throw new RangeError("Cada grupo debe contener al menos un personaje.");
  if(!Array.isArray(g.acceptedDecisionIds)||!Array.isArray(g.conflictingDecisionIds))throw new TypeError("El grupo debe conservar sus listas de decisiones.");
  if(g.status==="identity-conflict"&&g.conflictingDecisionIds.length===0)throw new RangeError("Un grupo identity-conflict requiere decisiones contradictorias declaradas.");
  if(g.status==="reviewed-continuity"&&g.memberScopedCharacterIds.length<2)throw new RangeError("La continuidad revisada requiere al menos dos personajes.");
  if(g.status==="unlinked"&&g.memberScopedCharacterIds.length!==1)throw new RangeError("Un grupo unlinked debe contener exactamente un personaje.");
  for(const member of g.memberScopedCharacterIds){id(member,"continuity memberScopedCharacterId");if(!characters.has(member)||membership.has(member))throw new RangeError("Miembro de continuidad desconocido o repetido entre grupos.");membership.set(member,g.groupId);}
  groups.set(g.groupId,g);
 }
 if(membership.size!==characters.size)throw new RangeError("El informe de continuidad debe particionar todos los personajes del contexto de obra.");
 const conflictedGroupIds=new Set(input.continuity.groups.filter(g=>g.status==="identity-conflict").map(g=>g.groupId));
 const charGroup=new Map<string,string>();
 for(const b of input.characterBindings){id(b.scopedCharacterId,"scopedCharacterId");id(b.continuityGroupId,"continuityGroupId");const g=groups.get(b.continuityGroupId);if(!characters.has(b.scopedCharacterId)||!g||!g.memberScopedCharacterIds.includes(b.scopedCharacterId)||charGroup.has(b.scopedCharacterId))throw new RangeError("Binding de personaje inválido o duplicado.");charGroup.set(b.scopedCharacterId,b.continuityGroupId);}
 const sourceMap=new Map<string,string>();
 for(const b of input.sourceBindings){id(b.documentId,"sourceBinding.documentId");id(b.sourceId,"sourceId");id(b.scopedCharacterId,"source scopedCharacterId");const s=snapshots.get(b.documentId),c=characters.get(b.scopedCharacterId);if(!s||s.revision!==b.revision||!c||c.documentId!==b.documentId||c.revision!==b.revision||c.sourceCharacterId!==b.sourceId)throw new RangeError("El binding de emisor no coincide con el inventario documental.");const k=JSON.stringify([b.documentId,b.revision,b.sourceId]);if(sourceMap.has(k))throw new RangeError("Binding de emisor duplicado.");sourceMap.set(k,b.scopedCharacterId);}
 const normalized=input.events.map((e,i)=>{id(e.eventId,"eventId");id(e.characterId,"characterId");id(e.knowledgeId,"knowledgeId");id(e.timelineId,"timelineId");if(!Number.isSafeInteger(e.chronologyOrder)||e.chronologyOrder<0||!["supported","ambiguous"].includes(e.status))throw new TypeError("Evento de conocimiento inválido.");const s=snapshots.get(e.evidence?.documentId);if(!s||!evidenceOK(e.evidence,s))throw new RangeError("Evidencia no coincide con snapshot.");const scoped=s.documentId+"@"+s.revision+"::"+e.characterId;if(!characters.has(scoped)||!charGroup.has(scoped))throw new RangeError("Personaje del evento sin binding de continuidad.");if(e.sourceId!==undefined)id(e.sourceId,"sourceId");return {event:e,scoped,documentId:s.documentId,revision:s.revision,documentOrder:orders.get(s.documentId)!};});
 const eventIds=new Set<string>();for(const x of normalized){if(eventIds.has(x.event.eventId))throw new RangeError("eventId duplicado.");eventIds.add(x.event.eventId);}
 const findings:KnowledgeTransmissionFinding[]=[];
 for(const transfer of normalized.filter(x=>x.event.eventKind==="acquired"&&x.event.sourceId!==undefined)){
  const e=transfer.event,sourceScoped=sourceMap.get(JSON.stringify([transfer.documentId,transfer.revision,e.sourceId]));
  const base={knowledgeId:e.knowledgeId,timelineId:e.timelineId,recipientScopedCharacterId:transfer.scoped,...(sourceScoped!==undefined?{sourceScopedCharacterId:sourceScoped}:{}),transferEventId:e.eventId,transferEvidence:Object.freeze({...e.evidence}),documentOrder:transfer.documentOrder,chronologyOrder:e.chronologyOrder};
  let status:KnowledgeTransmissionStatus,prior:typeof normalized[number]|undefined;
  if(e.status==="ambiguous")status="ambiguous-transfer";
  else if(!sourceScoped||!charGroup.has(sourceScoped)||conflictedGroupIds.has(charGroup.get(sourceScoped)!))status="source-identity-unresolved";
  else {
   const sourceGroup=charGroup.get(sourceScoped);const candidates=normalized.filter(x=>sourceGroup!==undefined&&charGroup.get(x.scoped)===sourceGroup&&x.event.knowledgeId===e.knowledgeId&&x.event.timelineId===e.timelineId&&x.event.eventKind==="acquired");
   const before=candidates.filter(x=>cmp(x,transfer)<0).sort((a,b)=>cmp(a,b));
   const latestBefore=before.at(-1);
   const tiedLatest=latestBefore?before.filter(x=>cmp(x,latestBefore)===0):[];
   if(latestBefore&&tiedLatest.length>1){status="source-acquisition-order-tied";prior=latestBefore;}
   else if(latestBefore?.event.status==="ambiguous"){status="ambiguous-source-acquisition";prior=latestBefore;}
   else if(latestBefore){status="source-prior-acquisition-observed";prior=latestBefore;}
   else if(candidates.some(x=>cmp(x,transfer)===0)){status="source-and-transfer-order-tied";prior=candidates.find(x=>cmp(x,transfer)===0);}
   else if(candidates.length){status="source-acquisition-after-transfer";prior=candidates.sort((a,b)=>cmp(a,b))[0];}
   else status="source-prior-acquisition-not-observed";
  }
  findings.push(Object.freeze({findingId:"knowledge-transfer:"+e.eventId,status,...base,...(prior?{sourceAcquisitionEventId:prior.event.eventId,sourceEvidence:Object.freeze({...prior.event.evidence})}:{})}));
 }
 findings.sort((a,b)=>a.documentOrder-b.documentOrder||a.chronologyOrder-b.chronologyOrder||a.findingId.localeCompare(b.findingId));
 return Object.freeze({version:NARRATIVE_KNOWLEDGE_TRANSMISSION_VERSION,projectId,findings:Object.freeze(findings),counts:Object.freeze({
  transfers:findings.length,priorAcquisitions:findings.filter(f=>f.status==="source-prior-acquisition-observed").length,
  missingPriorAcquisitions:findings.filter(f=>f.status==="source-prior-acquisition-not-observed"||f.status==="source-acquisition-after-transfer").length,
  unresolvedSources:findings.filter(f=>f.status==="source-identity-unresolved").length,
  ambiguous:findings.filter(f=>f.status==="ambiguous-transfer"||f.status==="ambiguous-source-acquisition"||f.status==="source-acquisition-order-tied").length,
  orderTies:findings.filter(f=>f.status==="source-and-transfer-order-tied"||f.status==="source-acquisition-order-tied").length}),
 limitations:Object.freeze(["Solo se examinan eventos acquired con sourceId explícito; el diálogo no se interpreta automáticamente como transmisión de conocimiento.",
 "La identidad del emisor requiere sourceBindings exactos por documento y revisión; no se resuelve por nombre.",
 "La adquisición previa solo se considera observada si existe otra anotación acquired con el mismo knowledgeId y timelineId, vinculada explícitamente al emisor.",
 "Compartir knowledgeId entre emisor y receptor es una decisión del proceso de anotación, no una equivalencia semántica inferida.",
 "No encontrar adquisición previa no demuestra que el emisor desconociera el contenido; puede faltar anotación o existir otra fuente.",
 "Los órdenes documentales y chronologyOrder son datos editoriales explícitos; los empates y eventos ambiguos no se convierten en confirmaciones.",
 "El módulo no valida la verdad del contenido, la autenticidad de las anotaciones ni la comprensión humana de ningún idioma."])});
}
