import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {scanMultilingualNegationCandidates} from "./multilingual-negation-candidates.js";
import {scanMultilingualModalityCandidates,type ModalityCandidateKind} from "./multilingual-modality-candidates.js";

export const MULTILINGUAL_PROPOSITION_CUE_LINKER_VERSION="0.2.0" as const;
export interface ExplicitPropositionScope {readonly propositionId:string;readonly scopeEvidence:TextEvidence;}
export type LinkedCueKind="negation"|ModalityCandidateKind;
export type ScopeMatchStatus="contained-in-scope"|"intersects-scope-boundary"|"outside-scope";
export interface PropositionCueLink {
 readonly linkId:string;readonly propositionId:string;readonly kind:LinkedCueKind;
 readonly lexeme:string;readonly evidence:TextEvidence;readonly contextEvidence:TextEvidence;
 readonly scopeEvidence:TextEvidence;readonly scopeMatch:ScopeMatchStatus;
 readonly categoryAmbiguity:"not-applicable"|"single-category-lexical-cue"|"cross-category-ambiguous";
 readonly cueMorphology:"not-applicable"|"lexical-form"|"suffix-form";
 readonly lexicalContextRisk:"not-applicable"|"known-nonmodal-homograph-possible"|"no-specific-homograph-flag";
 readonly contextSignal:"not-applicable"|"sentence-initial-discourse-marker-possible"|"propositional-context-unresolved";
 readonly matchContext:"not-applicable"|"word-boundary-or-prefix"|"word-internal-context-required";
 readonly interpretationStatus:"not-interpreted";
 readonly warning:string;
}
export interface MultilingualPropositionCueLinkReport {
 readonly version:typeof MULTILINGUAL_PROPOSITION_CUE_LINKER_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly language:DocumentSnapshot["language"];
 readonly links:readonly PropositionCueLink[];
 readonly counts:Readonly<{scopes:number;negation:number;possibility:number;obligation:number;permission:number;contained:number;boundary:number;unmatchedCandidates:number}>;
 readonly limitations:readonly string[];
}
function validId(v:unknown):v is string{return typeof v==="string"&&v.length>0&&v.trim()===v&&v.length<=256;}
function splitsSurrogatePair(text:string,offset:number):boolean{if(offset<=0||offset>=text.length)return false;const before=text.charCodeAt(offset-1),after=text.charCodeAt(offset);return before>=0xd800&&before<=0xdbff&&after>=0xdc00&&after<=0xdfff;}
function validateEvidence(e:TextEvidence,s:DocumentSnapshot,label:string):void{
 if(!e||e.projectId!==s.projectId||e.documentId!==s.documentId||e.revision!==s.revision||
 !Number.isSafeInteger(e.start)||!Number.isSafeInteger(e.end)||e.start<0||e.end<=e.start||e.end>s.text.length||
 splitsSurrogatePair(s.text,e.start)||splitsSurrogatePair(s.text,e.end)||typeof e.excerpt!=="string"||s.text.slice(e.start,e.end)!==e.excerpt)throw new RangeError(label+" no coincide exactamente con el snapshot.");
}
function match(candidate:TextEvidence,scope:TextEvidence):ScopeMatchStatus{
 if(candidate.start>=scope.start&&candidate.end<=scope.end)return "contained-in-scope";
 if(candidate.start<scope.end&&scope.start<candidate.end)return "intersects-scope-boundary";
 return "outside-scope";
}
/**
 * Vincula candidatos superficiales con alcances de proposición anotados explícitamente.
 * No crea proposiciones, no decide polaridad ni interpreta fuerza modal.
 */
export function linkMultilingualCuesToPropositionScopes(input:{
 readonly snapshot:DocumentSnapshot;readonly scopes:readonly ExplicitPropositionScope[];
}):MultilingualPropositionCueLinkReport{
 const s=input?.snapshot,scopes=input?.scopes;
 if(!s||typeof s.text!=="string"||s.text.length>2_000_000||!validId(s.projectId)||!validId(s.documentId)||
 !Number.isSafeInteger(s.revision)||s.revision<0||!Array.isArray(scopes)||scopes.length>5_000)
  throw new TypeError("Snapshot o lista de alcances inválidos o fuera de límites.");
 const seen=new Set<string>();
 for(const scope of scopes){
  if(!scope||!validId(scope.propositionId)||seen.has(scope.propositionId))throw new TypeError("propositionId inválido o duplicado.");
  seen.add(scope.propositionId);validateEvidence(scope.scopeEvidence,s,"scopeEvidence");
 }
 const negation=scanMultilingualNegationCandidates(s);
 const modality=scanMultilingualModalityCandidates(s);
 const candidates=[
  ...negation.candidates.map(c=>({id:c.candidateId,kind:"negation" as const,lexeme:c.lexeme,evidence:c.evidence,contextEvidence:c.contextEvidence,categoryAmbiguity:"not-applicable" as const,cueMorphology:"not-applicable" as const,lexicalContextRisk:"not-applicable" as const,contextSignal:c.contextSignal,matchContext:c.matchContext})),
  ...modality.candidates.map(c=>({id:c.candidateId,kind:c.kind,lexeme:c.lexeme,evidence:c.evidence,contextEvidence:c.contextEvidence,categoryAmbiguity:c.categoryAmbiguity,cueMorphology:c.cueMorphology,lexicalContextRisk:c.lexicalContextRisk,contextSignal:"not-applicable" as const,matchContext:c.matchContext}))
 ];
 const comparisonBudget=candidates.length*scopes.length;
 if(!Number.isSafeInteger(comparisonBudget)||comparisonBudget>5_000_000)
  throw new RangeError("El producto candidatos-alcances supera el presupuesto de 5.000.000 de comparaciones.");
 const links:PropositionCueLink[]=[];
 let unmatched=0;
 for(const candidate of candidates){
  const matching=scopes.map(scope=>({scope,status:match(candidate.evidence,scope.scopeEvidence)})).filter(x=>x.status!=="outside-scope");
  if(matching.length===0){unmatched++;continue;}
  if(links.length+matching.length>100_000)
   throw new RangeError("El informe supera el límite de 100.000 enlaces de pistas a proposiciones.");
  for(const item of matching)links.push(Object.freeze({linkId:JSON.stringify([candidate.id,item.scope.propositionId]),propositionId:item.scope.propositionId,
   kind:candidate.kind,lexeme:candidate.lexeme,evidence:Object.freeze({...candidate.evidence}),contextEvidence:Object.freeze({...candidate.contextEvidence}),
   scopeEvidence:Object.freeze({...item.scope.scopeEvidence}),scopeMatch:item.status,categoryAmbiguity:candidate.categoryAmbiguity,cueMorphology:candidate.cueMorphology,lexicalContextRisk:candidate.lexicalContextRisk,contextSignal:candidate.contextSignal,matchContext:candidate.matchContext,interpretationStatus:"not-interpreted",
   warning:"La coincidencia geométrica no determina el alcance sintáctico, la polaridad ni la interpretación de la proposición."}));
 }
 const compareOrdinal=(a:string,b:string)=>a<b?-1:a>b?1:0;
 links.sort((a,b)=>a.evidence.start-b.evidence.start||compareOrdinal(a.propositionId,b.propositionId)||
  compareOrdinal(a.kind,b.kind)||a.evidence.end-b.evidence.end||compareOrdinal(a.linkId,b.linkId));
 const count=(kind:LinkedCueKind)=>links.filter(x=>x.kind===kind).length;
 return Object.freeze({version:MULTILINGUAL_PROPOSITION_CUE_LINKER_VERSION,projectId:s.projectId,documentId:s.documentId,revision:s.revision,language:s.language,
 links:Object.freeze(links),counts:Object.freeze({scopes:scopes.length,negation:count("negation"),possibility:count("possibility"),obligation:count("obligation"),permission:count("permission"),
 contained:links.filter(x=>x.scopeMatch==="contained-in-scope").length,boundary:links.filter(x=>x.scopeMatch==="intersects-scope-boundary").length,
 unmatchedCandidates:unmatched}),
 limitations:Object.freeze(["Solo se enlazan candidatos de los dos detectores léxicos ya existentes; los inventarios no son exhaustivos.",
 "Los alcances deben ser proporcionados explícitamente y su evidencia debe coincidir exactamente con el snapshot.",
 "La relación geométrica entre offsets no demuestra alcance sintáctico o semántico; los enlaces requieren revisión.",
 "Una señal de posible marcador discursivo inicial se conserva como advertencia contextual y no excluye ni confirma una lectura proposicional.",
 "Las coincidencias internas de palabra heredadas del detector de negación se etiquetan word-internal-context-required; el enlace geométrico no resuelve homografía ni función léxica.",
 "Una pista puede enlazarse a más de un alcance explícito si los tramos se solapan; no se fuerza una proposición única.",
 "No se infiere polaridad, modalidad proposicional, atribución, verdad, intención ni causalidad.",
 "Los resultados de los detectores permanecen como candidatos y no se promueven a supported.",
 "La marca lexicalContextRisk solo señala homógrafos no modales conocidos en el inventario inglés (can, may, must); no decide si el uso concreto es modal."])});
}
