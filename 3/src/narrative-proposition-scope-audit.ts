import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";

export const NARRATIVE_PROPOSITION_SCOPE_AUDIT_VERSION="0.1.0" as const;
export type PropositionCueKind="negation"|"possibility"|"necessity"|"desire"|"obligation"|"condition"|"reporting"|"evidential";
export type PropositionPolarity="affirmed"|"negated"|"mixed"|"undetermined";
export type PropositionModality="actual"|"possible"|"necessary"|"desired"|"obligatory"|"conditional"|"reported"|"undetermined";
export type PropositionReadingStatus="candidate"|"supported"|"ambiguous"|"rejected";
export interface PropositionCueAnnotation {readonly cueId:string;readonly kind:PropositionCueKind;readonly evidence:TextEvidence;}
export interface PropositionReadingAnnotation {
 readonly readingId:string;readonly status:PropositionReadingStatus;readonly polarity:PropositionPolarity;
 readonly modality:PropositionModality;readonly attribution:"narrator"|"character"|"external-source"|"unspecified";
 readonly attributionId?:string;readonly rationale:string;
}
export interface PropositionScopeAnnotation {
 readonly annotationId:string;readonly propositionId:string;readonly language:EngineLanguage;
 readonly propositionEvidence:TextEvidence;readonly scopeEvidence:TextEvidence;
 readonly cues:readonly PropositionCueAnnotation[];readonly readings:readonly PropositionReadingAnnotation[];
 readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface PropositionScopeFinding {
 readonly annotationId:string;readonly propositionId:string;readonly language:EngineLanguage;
 readonly documentId:string;readonly revision:number;readonly propositionEvidence:TextEvidence;
 readonly scopeEvidence:TextEvidence;readonly scopeContainsProposition:boolean;
 readonly cues:readonly PropositionCueAnnotation[];readonly readings:readonly PropositionReadingAnnotation[];
 readonly status:"supported"|"ambiguous"|"candidate-only"|"rejected-only";
 readonly annotationOrigin:"human-authored"|"synthetic-test";
}
export interface NarrativePropositionScopeAuditReport {
 readonly version:typeof NARRATIVE_PROPOSITION_SCOPE_AUDIT_VERSION;readonly projectId:string;
 readonly findings:readonly PropositionScopeFinding[];
 readonly counts:Readonly<{documents:number;annotations:number;propositions:number;cues:number;readings:number;supportedReadings:number;ambiguousReadings:number;candidateReadings:number;rejectedReadings:number;syntheticAnnotations:number;humanAuthoredAnnotations:number;languages:readonly EngineLanguage[]}>;
 readonly limitations:readonly string[];
}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function compareOrdinal(a:string,b:string):number{return a<b?-1:a>b?1:0;}
const ENGINE_LANGUAGES=new Set(["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta","und"]);
function sameDocument(a:TextEvidence,b:TextEvidence):boolean{return a.projectId===b.projectId&&a.documentId===b.documentId&&a.revision===b.revision;}
function validateEvidence(e:TextEvidence,s:DocumentSnapshot,label:string):void{
 if(!e||e.projectId!==s.projectId||e.documentId!==s.documentId||e.revision!==s.revision||
  !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||
  e.end>s.text.length||splitsSurrogatePair(s.text,e.start)||splitsSurrogatePair(s.text,e.end)||typeof e.excerpt!=="string"||s.text.slice(e.start,e.end)!==e.excerpt)
  throw new RangeError(label+" no coincide exactamente con el snapshot documental.");
}
function splitsSurrogatePair(text:string,offset:number):boolean{if(offset<=0||offset>=text.length)return false;const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);return before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff;}
function overlap(a:TextEvidence,b:TextEvidence):boolean{return a.start<b.end&&b.start<a.end;}
/**
 * Audita anotaciones explícitas de proposiciones, alcance, polaridad y modalidad.
 * No detecta automáticamente operadores ni decide entre lecturas semánticas.
 */
export function auditNarrativePropositionScopes(input:{
 readonly snapshots:readonly DocumentSnapshot[];readonly annotations:readonly PropositionScopeAnnotation[];
}):NarrativePropositionScopeAuditReport{
 if(!input||!Array.isArray(input.snapshots)||!Array.isArray(input.annotations)||input.snapshots.length===0)
  throw new TypeError("Se requieren snapshots y anotaciones.");
 const projectId=input.snapshots[0]?.projectId;
 if(!validId(projectId))throw new TypeError("projectId inválido.");
 const snapshots=new Map<string,DocumentSnapshot>();
 for(const s of input.snapshots){
  if(!s||s.projectId!==projectId||!validId(s.documentId)||!Number.isSafeInteger(s.revision)||s.revision<0||
   typeof s.text!=="string"||typeof s.language!=="string"||!ENGINE_LANGUAGES.has(s.language)||snapshots.has(s.documentId))throw new RangeError("Snapshot inválido, duplicado, de otro proyecto o con idioma no admitido.");
  snapshots.set(s.documentId,s);
 }
 const annotationIds=new Set<string>(),readingIds=new Set<string>(),cueIds=new Set<string>();
 const findings:PropositionScopeFinding[]=[];
 for(const a of input.annotations){
  if(!a||!validId(a.annotationId)||!validId(a.propositionId)||annotationIds.has(a.annotationId)||
   !Array.isArray(a.cues)||!Array.isArray(a.readings)||a.readings.length===0||
   !["human-authored","synthetic-test"].includes(a.annotationOrigin))throw new TypeError("Anotación de proposición inválida.");
  annotationIds.add(a.annotationId);
  const e=a.propositionEvidence,s=snapshots.get(e?.documentId);
  if(!s)throw new RangeError("La proposición referencia un documento no inventariado.");
  if(a.language!==s.language)throw new RangeError("El idioma de la anotación no coincide con el snapshot.");
  validateEvidence(e,s,"propositionEvidence");validateEvidence(a.scopeEvidence,s,"scopeEvidence");
  if(!sameDocument(e,a.scopeEvidence))throw new RangeError("La proposición y su alcance deben pertenecer al mismo snapshot.");
  if(!overlap(e,a.scopeEvidence))throw new RangeError("El alcance anotado debe solaparse con la evidencia de la proposición.");
  const cues=a.cues.map((c:PropositionCueAnnotation)=>{
   if(!c||!validId(c.cueId)||cueIds.has(c.cueId)||!["negation","possibility","necessity","desire","obligation","condition","reporting","evidential"].includes(c.kind))
    throw new TypeError("Operador o pista lingüística inválida o duplicada.");
   cueIds.add(c.cueId);validateEvidence(c.evidence,s,"cue evidence");
   if(!overlap(c.evidence,a.scopeEvidence))throw new RangeError("La pista lingüística debe solaparse con el alcance anotado.");
   return Object.freeze({...c,evidence:Object.freeze({...c.evidence})});
  });
  const readings=a.readings.map((r:PropositionReadingAnnotation)=>{
   if(!r||!validId(r.readingId)||readingIds.has(r.readingId)||!["candidate","supported","ambiguous","rejected"].includes(r.status)||
    !["affirmed","negated","mixed","undetermined"].includes(r.polarity)||
    !["actual","possible","necessary","desired","obligatory","conditional","reported","undetermined"].includes(r.modality)||
    !["narrator","character","external-source","unspecified"].includes(r.attribution)||
    typeof r.rationale!=="string"||!r.rationale.trim()||r.rationale.length>2000||
    (r.attributionId!==undefined&&!validId(r.attributionId))||
    ((r.attribution==="character"||r.attribution==="external-source")&&!validId(r.attributionId)))throw new TypeError("Lectura de proposición inválida.");
   readingIds.add(r.readingId);return Object.freeze({...r});
  });
  const readingStatuses=new Set(readings.map((r: PropositionReadingAnnotation)=>r.status));
  const status=readings.every((r: PropositionReadingAnnotation)=>r.status==="rejected")?"rejected-only":
   readings.some((r: PropositionReadingAnnotation)=>r.status==="ambiguous")||readingStatuses.size>1?"ambiguous":
   readings.some((r: PropositionReadingAnnotation)=>r.status==="candidate")?"candidate-only":"supported";
  findings.push(Object.freeze({annotationId:a.annotationId,propositionId:a.propositionId,language:a.language,documentId:s.documentId,revision:s.revision,
   propositionEvidence:Object.freeze({...e}),scopeEvidence:Object.freeze({...a.scopeEvidence}),scopeContainsProposition:a.scopeEvidence.start<=e.start&&a.scopeEvidence.end>=e.end,
   cues:Object.freeze(cues),readings:Object.freeze(readings),status,annotationOrigin:a.annotationOrigin}));
 }
 findings.sort((a,b)=>compareOrdinal(a.documentId,b.documentId)||a.propositionEvidence.start-b.propositionEvidence.start||compareOrdinal(a.annotationId,b.annotationId));
 const readings=findings.flatMap(f=>f.readings),cues=findings.flatMap(f=>f.cues);
 return Object.freeze({version:NARRATIVE_PROPOSITION_SCOPE_AUDIT_VERSION,projectId,findings:Object.freeze(findings),
  counts:Object.freeze({documents:snapshots.size,annotations:findings.length,propositions:new Set(findings.map(f=>f.propositionId)).size,cues:cues.length,readings:readings.length,
   supportedReadings:readings.filter(r=>r.status==="supported").length,ambiguousReadings:readings.filter(r=>r.status==="ambiguous").length,
   candidateReadings:readings.filter(r=>r.status==="candidate").length,rejectedReadings:readings.filter(r=>r.status==="rejected").length,
   syntheticAnnotations:findings.filter(f=>f.annotationOrigin==="synthetic-test").length,
   humanAuthoredAnnotations:findings.filter(f=>f.annotationOrigin==="human-authored").length,
   languages:Object.freeze([...new Set(findings.map(f=>f.language))].sort())}),
  limitations:Object.freeze(["Este módulo valida anotaciones suministradas; no descubre proposiciones, negación, modalidad, evidencialidad ni alcance automáticamente.",
   "La etiqueta supported registra el estado de una anotación de entrada y no constituye verificación independiente de su interpretación.",
   "Los operadores y sus alcances deben tener evidencia textual exacta dentro del mismo snapshot y la pista debe solaparse con el alcance declarado.",
   "La inclusión geométrica del tramo proposicional en el alcance es descriptiva; no decide el alcance sintáctico o semántico.",
   "Lecturas alternativas se conservan sin elegir una ganadora; no se fuerza equivalencia entre idiomas ni construcciones gramaticales.",
   "La atribución narrator, character o external-source depende de anotación explícita; no identifica hablantes por inferencia.",
   "Offsets siguen la longitud UTF-16 de JavaScript usada por DocumentSnapshot; cada excerpt se compara exactamente con el texto.",
   "Los datos synthetic-test no son evidencia humana ni corpus real. La cobertura de idiomas en este informe no equivale a comprensión validada de los 30."])});
}
