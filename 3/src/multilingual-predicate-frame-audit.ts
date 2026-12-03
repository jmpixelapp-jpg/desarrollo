import type {DocumentSnapshot,EngineLanguage,TextEvidence} from "./contracts.js";
export const MULTILINGUAL_PREDICATE_FRAME_AUDIT_VERSION="0.2.0" as const;
export type PredicateParticipantRole="agent"|"patient"|"experiencer"|"recipient"|"beneficiary"|"instrument"|"location"|"source"|"goal"|"other";
export type ArgumentExpressionStatus="expressed"|"not-expressed"|"unknown";
export interface PredicateParticipantAnnotation {
 readonly participantId:string;readonly role:PredicateParticipantRole;
 readonly expressionStatus:ArgumentExpressionStatus;readonly evidence?:TextEvidence;
 readonly semanticLabel?:string;
}
export interface PredicateFrameAnnotation {
 readonly annotationId:string;readonly propositionId:string;readonly language:EngineLanguage;
 readonly propositionEvidence:TextEvidence;readonly predicateEvidence:TextEvidence;
 readonly participants:readonly PredicateParticipantAnnotation[];
 readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface PredicateFrameFinding {
 readonly annotationId:string;readonly propositionId:string;readonly language:EngineLanguage;
 readonly documentId:string;readonly revision:number;readonly predicateEvidence:TextEvidence;
 readonly participants:readonly PredicateParticipantAnnotation[];
 readonly expressedParticipantCount:number;readonly unexpressedParticipantCount:number;readonly unknownParticipantCount:number;
 readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface MultilingualPredicateFrameAuditReport {
 readonly version:typeof MULTILINGUAL_PREDICATE_FRAME_AUDIT_VERSION;readonly projectId:string;
 readonly findings:readonly PredicateFrameFinding[];
 readonly counts:Readonly<{annotations:number;propositions:number;participants:number;expressed:number;notExpressed:number;unknown:number;syntheticAnnotations:number;humanAuthoredAnnotations:number;languages:readonly EngineLanguage[]}>;
 readonly limitations:readonly string[];
}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function splitsSurrogatePair(text:string,offset:number):boolean{
 if(offset<=0||offset>=text.length)return false;
 const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);
 return before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff;
}
function validateEvidence(e:TextEvidence,s:DocumentSnapshot,label:string):void{
 if(!e||e.projectId!==s.projectId||e.documentId!==s.documentId||e.revision!==s.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>s.text.length||splitsSurrogatePair(s.text,e.start)||splitsSurrogatePair(s.text,e.end)||
 typeof e.excerpt!=="string"||s.text.slice(e.start,e.end)!==e.excerpt)throw new RangeError(label+" no coincide exactamente con el snapshot.");
}
function contained(inner:TextEvidence,outer:TextEvidence):boolean{return inner.start>=outer.start&&inner.end<=outer.end;}
/**
 * Audits explicitly annotated predicate frames. It validates source spans and
 * role labels but never predicts grammatical roles from word order.
 */
export function auditMultilingualPredicateFrames(input:{
 readonly snapshots:readonly DocumentSnapshot[];readonly annotations:readonly PredicateFrameAnnotation[];
}):MultilingualPredicateFrameAuditReport{
 if(!input||!Array.isArray(input.snapshots)||input.snapshots.length===0||input.snapshots.length>5_000||!Array.isArray(input.annotations)||input.annotations.length>20_000)throw new TypeError("Se requieren snapshots y anotaciones dentro de los límites de 5.000 documentos y 20.000 marcos.");
 const projectId=input.snapshots[0]?.projectId;
 if(!validId(projectId))throw new TypeError("projectId inválido.");
 const snapshots=new Map<string,DocumentSnapshot>();
 for(const s of input.snapshots){
  if(!s||s.projectId!==projectId||!validId(s.documentId)||!Number.isSafeInteger(s.revision)||s.revision<0||
   typeof s.text!=="string"||s.text.length>2_000_000||snapshots.has(s.documentId))throw new RangeError("Snapshot inválido, duplicado o de otro proyecto.");
  snapshots.set(s.documentId,s);
 }
 const annotationIds=new Set<string>(),participantIds=new Set<string>(),propositionIds=new Set<string>();
 const findings:PredicateFrameFinding[]=[];
 let participants=0,expressed=0,notExpressed=0,unknown=0,syntheticAnnotations=0,humanAuthoredAnnotations=0;
 const languages=new Set<EngineLanguage>();
 for(const a of input.annotations){
  if(!a||!Array.isArray(a.participants)||participants+a.participants.length>100_000)throw new RangeError("El inventario de participantes supera el límite de 100.000 registros.");
  if(!validId(a.annotationId)||annotationIds.has(a.annotationId)||!validId(a.propositionId)||
   !Array.isArray(a.participants)||!["human-authored","synthetic-test"].includes(a.annotationOrigin))throw new TypeError("Anotación de estructura predicativa inválida.");
  annotationIds.add(a.annotationId);
  const s=snapshots.get(a.propositionEvidence?.documentId);
  if(!s)throw new RangeError("La anotación referencia un documento no inventariado.");
  if(a.language!==s.language)throw new RangeError("El idioma anotado no coincide con el snapshot.");
  validateEvidence(a.propositionEvidence,s,"propositionEvidence");validateEvidence(a.predicateEvidence,s,"predicateEvidence");
  if(!contained(a.predicateEvidence,a.propositionEvidence))throw new RangeError("El predicado debe estar contenido en la evidencia de la proposición.");
  const mapped=[...a.participants].sort((left,right)=>left.participantId<right.participantId?-1:left.participantId>right.participantId?1:0).map((p:PredicateParticipantAnnotation)=>{
   const scopedParticipantId=JSON.stringify([a.annotationId,p?.participantId]);
   if(!p||!validId(p.participantId)||participantIds.has(scopedParticipantId)||!["agent","patient","experiencer","recipient","beneficiary","instrument","location","source","goal","other"].includes(p.role)||
    !["expressed","not-expressed","unknown"].includes(p.expressionStatus)||
    (p.semanticLabel!==undefined&&(typeof p.semanticLabel!=="string"||!p.semanticLabel.trim()||p.semanticLabel.length>256)))
    throw new TypeError("Participante o función inválida.");
   participantIds.add(scopedParticipantId);
   if(p.expressionStatus==="expressed"){
    if(!p.evidence)throw new TypeError("Un participante expresado requiere evidencia.");
    validateEvidence(p.evidence,s,"participant evidence");
    if(!contained(p.evidence,a.propositionEvidence))throw new RangeError("La evidencia del participante debe estar contenida en la proposición.");
    expressed++;
   }else if(p.evidence!==undefined)throw new TypeError("Los participantes no expresados o desconocidos no deben llevar evidencia textual.");
   if(p.expressionStatus==="not-expressed")notExpressed++;
   if(p.expressionStatus==="unknown")unknown++;
   participants++;
   return Object.freeze({...p,...(p.evidence?{evidence:Object.freeze({...p.evidence})}:{})});
  });
  propositionIds.add(a.propositionId);languages.add(a.language);
  if(a.annotationOrigin==="synthetic-test")syntheticAnnotations++;else humanAuthoredAnnotations++;
  findings.push(Object.freeze({annotationId:a.annotationId,propositionId:a.propositionId,language:a.language,documentId:s.documentId,revision:s.revision,
   predicateEvidence:Object.freeze({...a.predicateEvidence}),participants:Object.freeze(mapped),
   expressedParticipantCount:mapped.filter((p:PredicateParticipantAnnotation)=>p.expressionStatus==="expressed").length,
   unexpressedParticipantCount:mapped.filter((p:PredicateParticipantAnnotation)=>p.expressionStatus==="not-expressed").length,
   unknownParticipantCount:mapped.filter((p:PredicateParticipantAnnotation)=>p.expressionStatus==="unknown").length,annotationOrigin:a.annotationOrigin}));
 }
 findings.sort((left,right)=>left.annotationId<right.annotationId?-1:left.annotationId>right.annotationId?1:0);
 return Object.freeze({version:MULTILINGUAL_PREDICATE_FRAME_AUDIT_VERSION,projectId,findings:Object.freeze(findings),
  counts:Object.freeze({annotations:findings.length,propositions:propositionIds.size,participants,expressed,notExpressed,unknown,syntheticAnnotations,humanAuthoredAnnotations,languages:Object.freeze([...languages].sort())}),
  limitations:Object.freeze(["Los roles y participantes son anotaciones explícitas; este módulo no los detecta automáticamente.",
  "Las etiquetas de rol no presuponen un orden fijo de palabras ni una estructura sintáctica universal.",
  "not-expressed no significa que el participante sea recuperable del contexto; unknown significa que la anotación no decide si existe o se expresa.",
  "La evidencia prueba la localización textual del fragmento, no que la asignación del rol sea lingüísticamente correcta.",
  "No infiere correferencia, identidad, agencia, intención, causalidad, voz, diátesis ni estructura sintáctica.",
  "La cobertura de 30 códigos se hereda del contrato de idiomas; no equivale a validación de los 30 idiomas."])});
}
