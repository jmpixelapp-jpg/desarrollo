import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import type {CharacterKnowledgeEventInput} from "./character-knowledge-audit.js";
import type {NarrativeIdentityContinuityReport} from "./narrative-identity-continuity.js";
import type {NarrativeWorkContextReport} from "./narrative-work-context.js";

export const NARRATIVE_EPISTEMIC_DIVERGENCE_VERSION="0.1.0" as const;
export interface EpistemicDivergenceOrder {readonly documentId:string;readonly revision:number;readonly documentOrder:number;}
export interface EpistemicDivergenceBinding {readonly scopedCharacterId:string;readonly continuityGroupId:string;}
export type EpistemicDivergenceKind="epistemic-classification-differs"|"event-stance-differs"|"declared-provenance-differs"|"ambiguous-observation"|"identity-conflict";
export interface EpistemicDivergenceFinding {
 readonly findingId:string;readonly kind:EpistemicDivergenceKind;readonly knowledgeId:string;readonly timelineId:string;
 readonly leftScopedCharacterId:string;readonly rightScopedCharacterId:string;
 readonly leftEventId:string;readonly rightEventId:string;
 readonly leftEventKind:string;readonly rightEventKind:string;
 readonly leftEpistemicKind:string;readonly rightEpistemicKind:string;
 readonly leftStatus:"supported"|"ambiguous";readonly rightStatus:"supported"|"ambiguous";
 readonly leftSourceId?:string;readonly rightSourceId?:string;
 readonly leftSourceRelation?:"transmitted"|"corroborated"|"contradicted"|"unknown";readonly rightSourceRelation?:"transmitted"|"corroborated"|"contradicted"|"unknown";
 readonly leftSourceChain?:readonly string[];readonly rightSourceChain?:readonly string[];
 readonly leftUseMode?:string;readonly rightUseMode?:string;
 readonly leftDeclaredProvenanceDiffers:boolean;
 readonly leftEvidence:TextEvidence;readonly rightEvidence:TextEvidence;
 readonly interpretation:"review-required"|"not-comparable";
}
export interface NarrativeEpistemicDivergenceReport {
 readonly version:typeof NARRATIVE_EPISTEMIC_DIVERGENCE_VERSION;readonly projectId:string;
 readonly findings:readonly EpistemicDivergenceFinding[];
 readonly counts:Readonly<{comparedPairs:number;epistemicDifferences:number;stanceDifferences:number;provenanceDifferences:number;ambiguousPairs:number;identityConflictPairs:number;characters:number}>;
 readonly limitations:readonly string[];
}
function id(v:unknown,n:string):asserts v is string{if(typeof v!=="string"||!v.trim()||v!==v.trim()||v.length>256)throw new TypeError(n+" inválido.");}
function order(a:{documentOrder:number;chronologyOrder?:number},b:{documentOrder:number;chronologyOrder?:number}):number{return a.documentOrder-b.documentOrder||(a.chronologyOrder??0)-(b.chronologyOrder??0);}
function validEvidence(e:TextEvidence,s:DocumentSnapshot):boolean{return !!e&&e.projectId===s.projectId&&e.documentId===s.documentId&&e.revision===s.revision&&Number.isSafeInteger(e.start)&&Number.isSafeInteger(e.end)&&e.start>=0&&e.end>e.start&&e.end<=s.text.length&&e.excerpt===s.text.slice(e.start,e.end);}

/**
 * Detecta diferencias entre anotaciones de conocimiento de personajes distintos.
 * Una diferencia es una señal para revisión, no una prueba de contradicción factual.
 */
export function auditNarrativeEpistemicDivergence(input:{
 readonly work:NarrativeWorkContextReport;readonly continuity:NarrativeIdentityContinuityReport;
 readonly snapshots:readonly DocumentSnapshot[];readonly documentOrders:readonly EpistemicDivergenceOrder[];
 readonly bindings:readonly EpistemicDivergenceBinding[];readonly events:readonly CharacterKnowledgeEventInput[];
}):NarrativeEpistemicDivergenceReport{
 if(!input?.work||!input.continuity||input.work.projectId!==input.continuity.projectId)throw new RangeError("Contexto y continuidad deben pertenecer al mismo proyecto.");
 for(const k of ["snapshots","documentOrders","bindings","events"] as const)if(!Array.isArray(input[k]))throw new TypeError(k+" debe ser una lista.");
 const projectId=input.work.projectId,chars=new Map(input.work.characters.map(c=>[c.scopedCharacterId,c]));
 const snapshots=new Map<string,DocumentSnapshot>(),orders=new Map<string,number>(),groups=new Map(input.continuity.groups.map(g=>[g.groupId,g]));
 for(const s of input.snapshots){id(s.documentId,"documentId");if(s.projectId!==projectId||snapshots.has(s.documentId)||!Number.isSafeInteger(s.revision)||s.revision<0||typeof s.text!=="string")throw new RangeError("Snapshot inválido.");snapshots.set(s.documentId,s);}
 for(const o of input.documentOrders){id(o.documentId,"documentId");const s=snapshots.get(o.documentId);if(!s||s.revision!==o.revision||!Number.isSafeInteger(o.documentOrder)||o.documentOrder<0||orders.has(o.documentId))throw new RangeError("Orden documental inválido.");orders.set(o.documentId,o.documentOrder);}
 if(orders.size!==snapshots.size||new Set(orders.values()).size!==orders.size)throw new RangeError("Cada snapshot necesita un orden editorial único.");
 const groupByCharacter=new Map<string,string>();
 for(const b of input.bindings){id(b.scopedCharacterId,"scopedCharacterId");id(b.continuityGroupId,"continuityGroupId");const g=groups.get(b.continuityGroupId);if(!chars.has(b.scopedCharacterId)||!g||!g.memberScopedCharacterIds.includes(b.scopedCharacterId)||groupByCharacter.has(b.scopedCharacterId))throw new RangeError("Binding de continuidad inválido o duplicado.");groupByCharacter.set(b.scopedCharacterId,b.continuityGroupId);}
 const normalized=input.events.map(e=>{id(e.eventId,"eventId");id(e.characterId,"characterId");id(e.knowledgeId,"knowledgeId");id(e.timelineId,"timelineId");if(!Number.isSafeInteger(e.chronologyOrder)||e.chronologyOrder<0||!["supported","ambiguous"].includes(e.status)||!["fact","rumor","suspicion","deception","unknown"].includes(e.epistemicKind))throw new TypeError("Evento epistemológico inválido.");if(e.useMode!==undefined&&!["relied-on","mentioned","investigated","unknown"].includes(e.useMode))throw new TypeError("useMode no admitido.");if(e.sourceId!==undefined)id(e.sourceId,"sourceId");if(e.sourceRelation!==undefined&&!["transmitted","corroborated","contradicted","unknown"].includes(e.sourceRelation))throw new TypeError("sourceRelation no admitida.");if(e.sourceRelation!==undefined&&e.sourceId===undefined)throw new TypeError("sourceId es obligatorio cuando se declara sourceRelation.");if(e.sourceChain!==undefined){if(e.sourceRelation!==undefined&&e.sourceRelation!=="transmitted")throw new RangeError("sourceChain solo puede acompañar a una relación transmitted.");if(!Array.isArray(e.sourceChain)||e.sourceChain.length<2||e.sourceChain.length>32)throw new RangeError("sourceChain debe contener entre 2 y 32 fuentes.");const chain=new Set<string>();for(const source of e.sourceChain){id(source,"sourceChain[]");if(chain.has(source))throw new RangeError("sourceChain no puede contener ciclos ni fuentes duplicadas.");chain.add(source);}if(e.sourceId!==e.sourceChain[0])throw new RangeError("sourceId debe coincidir con la primera fuente de sourceChain.");}const s=snapshots.get(e.evidence?.documentId);if(!s||!validEvidence(e.evidence,s))throw new RangeError("Evidencia no coincide con snapshot.");const scoped=s.documentId+"@"+s.revision+"::"+e.characterId;if(!chars.has(scoped)||!groupByCharacter.has(scoped))throw new RangeError("Personaje sin binding explícito.");return {event:e,scoped,groupId:groupByCharacter.get(scoped)!,documentOrder:orders.get(s.documentId)!,chronologyOrder:e.chronologyOrder};});
 if(new Set(normalized.map(x=>x.event.eventId)).size!==normalized.length)throw new RangeError("eventId duplicado.");
 const buckets=new Map<string,typeof normalized>();
 for(const x of normalized){const k=JSON.stringify([x.event.knowledgeId,x.event.timelineId]);const a=buckets.get(k)??[];a.push(x);buckets.set(k,a);}
 const findings:EpistemicDivergenceFinding[]=[];
 for(const [key,all] of buckets){
  const byCharacter=new Map<string,typeof normalized>();
  for(const x of all){const a=byCharacter.get(x.scoped)??[];a.push(x);byCharacter.set(x.scoped,a);}
  const representatives=[...byCharacter.entries()].map(([scoped,list])=>{
   list.sort((a,b)=>order(a,b)||a.event.evidence.start-b.event.evidence.start||a.event.eventId.localeCompare(b.event.eventId));
   const last=list[list.length-1]!;
   const tied=list.filter(x=>order(x,last)===0);
   return {scoped,groupId:last.groupId,event:last.event,documentOrder:last.documentOrder,tied:tied.length>1};
  }).sort((a,b)=>a.scoped.localeCompare(b.scoped));
  for(let i=0;i<representatives.length;i++)for(let j=i+1;j<representatives.length;j++){
   const a=representatives[i]!,b=representatives[j]!;
   const conflict=groups.get(a.groupId)?.status==="identity-conflict"||groups.get(b.groupId)?.status==="identity-conflict";
   const ambiguous=a.event.status==="ambiguous"||b.event.status==="ambiguous"||a.tied||b.tied;
   const epistemic=a.event.epistemicKind!==b.event.epistemicKind;
   const stance=a.event.eventKind!==b.event.eventKind;
   const chainDiff=JSON.stringify(a.event.sourceChain??null)!==JSON.stringify(b.event.sourceChain??null);
   const provenance=a.event.sourceId!==b.event.sourceId||a.event.sourceRelation!==b.event.sourceRelation||chainDiff;
   if(!conflict&&!ambiguous&&!epistemic&&!stance&&!provenance)continue;
   const kind:EpistemicDivergenceKind=conflict?"identity-conflict":ambiguous?"ambiguous-observation":epistemic?"epistemic-classification-differs":stance?"event-stance-differs":"declared-provenance-differs";
   findings.push(Object.freeze({findingId:"epistemic-divergence:"+JSON.stringify([key,a.scoped,b.scoped]),kind,knowledgeId:a.event.knowledgeId,timelineId:a.event.timelineId,
    leftScopedCharacterId:a.scoped,rightScopedCharacterId:b.scoped,leftEventId:a.event.eventId,rightEventId:b.event.eventId,
    leftEventKind:a.event.eventKind,rightEventKind:b.event.eventKind,leftEpistemicKind:a.event.epistemicKind,rightEpistemicKind:b.event.epistemicKind,
    leftStatus:a.event.status,rightStatus:b.event.status,
    ...(a.event.sourceId!==undefined?{leftSourceId:a.event.sourceId}:{}),...(b.event.sourceId!==undefined?{rightSourceId:b.event.sourceId}:{}),
    ...(a.event.sourceRelation!==undefined?{leftSourceRelation:a.event.sourceRelation}:{}),...(b.event.sourceRelation!==undefined?{rightSourceRelation:b.event.sourceRelation}:{}),
    ...(a.event.sourceChain!==undefined?{leftSourceChain:Object.freeze([...a.event.sourceChain])}:{}),...(b.event.sourceChain!==undefined?{rightSourceChain:Object.freeze([...b.event.sourceChain])}:{}),
    ...(a.event.useMode!==undefined?{leftUseMode:a.event.useMode}:{}),...(b.event.useMode!==undefined?{rightUseMode:b.event.useMode}:{}),
    leftDeclaredProvenanceDiffers:provenance,leftEvidence:Object.freeze({...a.event.evidence}),rightEvidence:Object.freeze({...b.event.evidence}),
    interpretation:conflict||ambiguous?"not-comparable":"review-required"}));
  }
 }
 findings.sort((a,b)=>a.findingId.localeCompare(b.findingId));
 return Object.freeze({version:NARRATIVE_EPISTEMIC_DIVERGENCE_VERSION,projectId,findings:Object.freeze(findings),counts:Object.freeze({
  comparedPairs:findings.length,epistemicDifferences:findings.filter(f=>f.kind==="epistemic-classification-differs").length,
  stanceDifferences:findings.filter(f=>f.kind==="event-stance-differs").length,
  provenanceDifferences:findings.filter(f=>f.leftDeclaredProvenanceDiffers).length,ambiguousPairs:findings.filter(f=>f.kind==="ambiguous-observation").length,
  identityConflictPairs:findings.filter(f=>f.kind==="identity-conflict").length,characters:new Set(normalized.map(x=>x.scoped)).size}),
  limitations:Object.freeze(["knowledgeId y timelineId deben ser asignados deliberadamente por la anotación; no se infiere equivalencia semántica entre frases.",
   "Solo se compara la última observación por personaje según documentOrder y chronologyOrder declarados; los empates no se desempatan mediante posición textual.",
   "Las categorías fact, rumor, suspicion, deception y unknown son etiquetas de anotación, no determinaciones de verdad.",
   "Diferencias de clasificación, postura o procedencia declarada son señales de revisión; no demuestran que dos personajes se contradigan sobre un hecho real.",
   "sourceRelation, sourceChain y useMode se conservan como etiquetas editoriales; una relación contradicted no demuestra falsedad, una cadena no autentica intermediarios y relied-on no demuestra creencia psicológica.",
   "Observaciones ambiguas y grupos con conflicto de identidad se muestran como no comparables.",
   "La ausencia de eventos no demuestra desconocimiento ni una postura contraria.",
   "La evidencia se valida contra snapshots exactos; este módulo no interpreta lenguaje libre ni autentica anotaciones humanas."])});
}
