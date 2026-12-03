import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {segmentMultilingualSentenceUnits} from "./multilingual-sentence-units.js";

export const MULTILINGUAL_NEGATIVE_CONCORD_VERSION="0.1.0" as const;
type Language="es"|"pt";
export interface NegativeConcordFinding {
 readonly id:string;
 readonly language:Language;
 readonly sentenceEvidence:TextEvidence;
 readonly predicateEvidence:TextEvidence;
 readonly preverbalNegatorEvidence:TextEvidence;
 readonly postverbalNegativeEvidence:TextEvidence;
 readonly pattern:"preverbal-negator-plus-postverbal-negative-constituent";
 readonly status:"candidate"|"ambiguous";
 readonly ruleId:"NEGATIVE_CONCORD_SINGLE_PREDICATE_CANDIDATE_V1"|"NEGATIVE_CONCORD_MULTIPLE_PREDICATES_AMBIGUOUS_V1";
 readonly explanation:string;
 readonly limitations:readonly string[];
}
export interface NegativeConcordReport {
 readonly version:typeof MULTILINGUAL_NEGATIVE_CONCORD_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly language:Language;
 readonly findings:readonly NegativeConcordFinding[];
 readonly counts:Readonly<{candidates:number;ambiguous:number}>;
 readonly limitations:readonly string[];
}
const NEGATOR:Readonly<Record<Language,ReadonlySet<string>>>=Object.freeze({
 es:new Set(["no"]),pt:new Set(["não","nao"])
});
const POSTVERBAL:Readonly<Record<Language,ReadonlySet<string>>>=Object.freeze({
 es:new Set(["nadie","nada","ninguno","ninguna","ningún","ningun","nunca","jamás","jamas","tampoco"]),
 pt:new Set(["ninguém","ninguem","nada","nenhum","nenhuma","nunca","jamais","tampouco"])
});
const FINITE:Readonly<Record<Language,ReadonlySet<string>>>=Object.freeze({
 es:new Set(["soy","es","son","era","fue","hay","existe","existen","hubo","está","están","estaba","estaban","estuvo","estuvieron","voy","va","van","viene","vienen","vino","vinieron","ve","ven","hace","hacen","hizo","hicieron","dice","dijo","dijeron","sabe","saben","sé","entiendo","entiende","entienden","piensa","piensan","pensó","pensaron","conozco","conoce","conocen","creo","crees","cree","creemos","creen","creía","creían","imagino","imagina","supongo","supone","suponen","escribe","escriben","lee","leen","come","comen","duerme","duermen","llega","llegan","llegó","llegaron","trabaja","trabajan","puede","pueden","debe","deben","quiere","quieren","tiene","tienen","tuvo","tuvieron","vio","vieron","veía","habló","hablaron","habla","hablan","he","has","ha","hemos","han","había","habían"]),
 pt:new Set(["sou","é","são","era","foi","existe","existem","está","estão","estava","estavam","esteve","estiveram","vou","vai","vão","vem","veio","vieram","vê","faz","fazem","fez","fizeram","diz","disse","disseram","sei","sabe","sabem","entendo","entende","entendem","pensa","pensam","pensou","pensaram","conheço","conhece","conhecem","acho","acha","acham","acredito","acredita","acreditam","penso","imagino","imagina","imaginam","suponho","supõe","supõem","escreve","escrevem","lê","leem","come","comem","dorme","dormem","chega","chegam","chegou","trabalha","trabalham","pode","podem","deve","devem","quer","querem","tem","têm","teve","tiveram","viu","viram","falou","falaram","fala","falam","foram","há","havia","haviam","tinha","tinham"])
});
const TOKEN=/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
const normalize=(value:string)=>value.normalize("NFC").toLocaleLowerCase("und");
function ev(s:DocumentSnapshot,start:number,end:number):TextEvidence{
 return Object.freeze({projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)});
}
function tokenize(text:string,offset:number){
 const result:Array<{value:string;start:number;end:number}>=[];
 for(const match of text.matchAll(TOKEN)){const start=offset+(match.index??0);result.push({value:normalize(match[0]),start,end:start+match[0].length});}
 return result;
}
/**
 * Detects a narrow Spanish/Portuguese negative-concord pattern. This is a
 * review candidate, not a truth-conditional polarity or scope decision.
 */
export function auditMultilingualNegativeConcord(snapshot:DocumentSnapshot):NegativeConcordReport{
 if(!snapshot||typeof snapshot.text!=="string"||typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||
  typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)
  throw new TypeError("Snapshot documental inválido.");
 if(snapshot.language!=="es"&&snapshot.language!=="pt")throw new RangeError("La auditoría inicial de concordancia negativa solo admite español y portugués.");
 if(snapshot.text.length>2_000_000)throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
 const language=snapshot.language,findings:NegativeConcordFinding[]=[];
 const units=segmentMultilingualSentenceUnits(snapshot).units;
 for(const unit of units){
  const tokens=tokenize(snapshot.text.slice(unit.evidence.start,unit.evidence.end),unit.evidence.start);
  const negators=tokens.filter(x=>NEGATOR[language].has(x.value));
  const predicates=tokens.filter(x=>FINITE[language].has(x.value));
  const postverbal=tokens.filter(x=>POSTVERBAL[language].has(x.value));
  for(const negator of negators){
   const laterPredicates=predicates.filter(x=>x.start>negator.end);
   const laterNegative=postverbal.filter(x=>x.start>(laterPredicates[0]?.end??negator.end));
   if(laterPredicates.length===0||laterNegative.length===0)continue;
   const ambiguous=laterPredicates.length!==1||laterNegative.length!==1||negators.length!==1;
   const predicate=laterPredicates[0]!;
   const negative=laterNegative[0]!;
   findings.push(Object.freeze({
    id:language+":negative-concord:"+negator.start+":"+negative.end,language,
    sentenceEvidence:ev(snapshot,unit.evidence.start,unit.evidence.end),
    predicateEvidence:ev(snapshot,predicate.start,predicate.end),
    preverbalNegatorEvidence:ev(snapshot,negator.start,negator.end),
    postverbalNegativeEvidence:ev(snapshot,negative.start,negative.end),
    pattern:"preverbal-negator-plus-postverbal-negative-constituent",
    status:ambiguous?"ambiguous":"candidate",
    ruleId:ambiguous?"NEGATIVE_CONCORD_MULTIPLE_PREDICATES_AMBIGUOUS_V1":"NEGATIVE_CONCORD_SINGLE_PREDICATE_CANDIDATE_V1",
    explanation:ambiguous
     ?"Se detecta una configuración compatible con concordancia negativa, pero hay varios predicados o marcadores; no se decide qué elementos pertenecen a la misma relación."
     :"Un negador preverbal, un candidato verbal finito y un constituyente negativo posterior coaparecen en la misma unidad; se registra una hipótesis de concordancia negativa.",
    limitations:Object.freeze([
     "El inventario de formas finitas y constituyentes negativos es pequeño, explícito y no productivo.",
     "La coincidencia no demuestra concordancia gramatical, alcance, polaridad proposicional ni valor de verdad.",
     "No resuelve coordinación, subordinación, citas, usos metalingüísticos, elipsis ni ambigüedad léxica.",
     "Los offsets son unidades UTF-16 del snapshot original; cada lectura requiere revisión lingüística."
    ])
   }));
  }
 }
 return Object.freeze({version:MULTILINGUAL_NEGATIVE_CONCORD_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,
  revision:snapshot.revision,language,findings:Object.freeze(findings),
  counts:Object.freeze({candidates:findings.filter(x=>x.status==="candidate").length,ambiguous:findings.filter(x=>x.status==="ambiguous").length}),
  limitations:Object.freeze(["Cobertura inicial limitada a patrones superficiales de español y portugués.","Los resultados son candidatos revisables, no interpretaciones semánticas confirmadas."])});
}
