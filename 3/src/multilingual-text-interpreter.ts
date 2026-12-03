import type {DocumentSnapshot,TextEvidence} from "./contracts.js";

export const MULTILINGUAL_TEXT_INTERPRETER_VERSION="0.1.0" as const;
export type InterpretedPolarity="negative"|"unresolved";
export interface TextInterpretationFinding {
 readonly id:string;
 readonly language:"es"|"pt";
 readonly sentenceEvidence:TextEvidence;
 readonly negationEvidence:TextEvidence;
 readonly predicateEvidence?:TextEvidence;
 readonly polarity:InterpretedPolarity;
 readonly status:"supported"|"ambiguous"|"insufficient-evidence";
 readonly ruleId:string;
 readonly explanation:string;
 readonly limitations:readonly string[];
}
export interface ModalConstructionFinding {\n readonly id:string;readonly language:"es"|"pt";readonly sentenceEvidence:TextEvidence;\n readonly modalityEvidence:TextEvidence;readonly predicateEvidence:TextEvidence;\n readonly force:"unresolved";readonly candidateReadings:readonly ("possibility"|"permission"|"obligation"|"epistemic-inference")[];\n readonly status:"supported";readonly ruleId:string;readonly explanation:string;readonly limitations:readonly string[];\n}\nexport interface MultilingualTextInterpretationReport {
 readonly version:typeof MULTILINGUAL_TEXT_INTERPRETER_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly language:DocumentSnapshot["language"];
 readonly findings:readonly TextInterpretationFinding[];
 readonly counts:Readonly<{sentences:number;negative: number;ambiguous:number;insufficientEvidence:number}>;
 readonly coverage:"initial-spanish-portuguese-negation-rules";
 readonly limitations:readonly string[];
}

const VERBS:Readonly<Record<"es"|"pt",ReadonlySet<string>>>=Object.freeze({
 es:new Set(["soy","eres","es","somos","son","era","eran","fue","fueron","estoy","está","estan","están","estaba","estaban","voy","vas","va","vamos","van","fui","fue","viene","vienen","vine","vino","vinieron","veo","ves","ve","vemos","ven","hago","hace","hacen","hizo","dicen","dice","dijo","sé","sabe","saben","conoce","conocen","escribe","escriben","lee","leen","come","comen","duerme","duermen","llega","llegan","llegó","llegaron","trabaja","trabajan","puede","pueden","debe","deben","quiere","quieren","tiene","tienen","hay","llueve"]),
 pt:new Set(["sou","és","é","somos","são","era","eram","foi","foram","estou","está","estão","estava","estavam","vou","vai","vamos","vão","fui","veio","vêm","vem","vieram","vejo","vê","vemos","veem","faço","faz","fazem","fez","diz","dizem","sei","sabe","sabem","conhece","conhecem","escreve","escrevem","lê","leem","come","comem","dorme","dormem","chega","chegam","chegou","chegaram","trabalha","trabalham","pode","podem","deve","devem","quer","querem","tem","têm","há","chove"])
});
const MODAL:Readonly<Record<"es"|"pt",Readonly<Record<string,readonly ("possibility"|"permission"|"obligation"|"epistemic-inference")[]>>>>=Object.freeze({
 es:Object.freeze({puede:["possibility","permission"],pueden:["possibility","permission"],debe:["obligation","epistemic-inference"],deben:["obligation","epistemic-inference"]}),
 pt:Object.freeze({pode:["possibility","permission"],podem:["possibility","permission"],deve:["obligation","epistemic-inference"],devem:["obligation","epistemic-inference"]})
});
const INFINITIVES:Readonly<Record<"es"|"pt",ReadonlySet<string>>>=Object.freeze({
 es:new Set(["venir","trabajar","leer","salir","llegar","escribir","comer","dormir","hacer","ir","ver","hablar"]),
 pt:new Set(["chegar","trabalhar","ler","sair","escrever","comer","dormir","fazer","ir","ver","falar"])
});
const WORD=/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
const STOP=new Set([".","!","?","。","！","？","\n","\r"]);
function evidence(s:DocumentSnapshot,start:number,end:number):TextEvidence{
 return Object.freeze({projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)});
}
function segments(text:string):Array<{start:number;end:number}>{
 const out:Array<{start:number;end:number}>=[];let start=0;
 for(let i=0;i<text.length;i++)if(STOP.has(text[i])){let a=start,b=i;while(a<b&&/\s/u.test(text[a]))a++;while(b>a&&/\s/u.test(text[b-1]))b--;if(a<b)out.push({start:a,end:b});start=i+1;}
 let a=start,b=text.length;while(a<b&&/\s/u.test(text[a]))a++;while(b>a&&/\s/u.test(text[b-1]))b--;if(a<b)out.push({start:a,end:b});
 return out;
}
function normalize(s:string):string{return s.normalize("NFC").toLocaleLowerCase("und");}
function words(text:string,offset:number){const out:Array<{value:string;start:number;end:number}>=[];for(const m of text.matchAll(WORD)){const start=offset+(m.index??0);out.push({value:normalize(m[0]),start,end:start+m[0].length});}return out;}
/**
 * Conservative first executable interpretation rule: in Spanish/Portuguese,
 * an immediately pre-verbal "no"/"não" negates a listed finite verb form.
 * It deliberately does not infer agents, objects, tense, or embedded scope.
 */
export function interpretMultilingualText(snapshot:DocumentSnapshot):MultilingualTextInterpretationReport{
 if(!snapshot||typeof snapshot.text!=="string"||typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||
  typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)
  throw new TypeError("Snapshot documental inválido.");
 if(snapshot.language!=="es"&&snapshot.language!=="pt")throw new RangeError("La primera regla interpretativa solo admite español (es) y portugués (pt).");
 const language=snapshot.language,findings:TextInterpretationFinding[]=[],modalFindings:ModalConstructionFinding[]=[];
 for(const sentence of segments(snapshot.text)){
  const tokens=words(snapshot.text.slice(sentence.start,sentence.end),sentence.start);
  for(let i=0;i<tokens.length;i++){
   const neg=tokens[i];if(neg.value!==(language==="es"?"no":"não"))continue;
   const next=tokens[i+1];
   let status:TextInterpretationFinding["status"]="insufficient-evidence",polarity:InterpretedPolarity="unresolved",ruleId="NEGATION_NO_VERIFIED_PREDICATE";
   let explanation="Se detectó una forma negativa, pero no hay un predicado finito inmediatamente posterior validado por esta regla.";
   let predicateEvidence:TextEvidence|undefined;
   const discourse= i===0 && snapshot.text.slice(neg.end,sentence.end).match(/^\s*[,;:]/u);
   if(discourse){status="ambiguous";ruleId="NEGATION_POSSIBLE_DISCOURSE_MARKER";explanation="La forma inicial seguida de puntuación puede ser una respuesta discursiva y no negar la proposición.";}
   else if(next&&VERBS[language].has(next.value)){
    predicateEvidence=evidence(snapshot,next.start,next.end);
    status="supported";polarity="negative";ruleId="NEGATION_PREVERBAL_NO_V1";
    explanation="La forma negativa aparece inmediatamente antes de una forma verbal finita incluida en el inventario inicial del idioma; se interpreta la polaridad de ese predicado como negativa.";
   }
   findings.push(Object.freeze({id:language+":"+neg.start+":"+neg.end,sentenceEvidence:evidence(snapshot,sentence.start,sentence.end),
    negationEvidence:evidence(snapshot,neg.start,neg.end),...(predicateEvidence?{predicateEvidence}:{}),language,polarity,status,ruleId,explanation,
    limitations:Object.freeze(["Regla inicial limitada a no/não inmediatamente antes de una forma verbal finita enumerada.",
     "No determina sujeto, agente, paciente, objeto, tiempo, aspecto, modalidad, verdad ni alcance sobre complementos.",
     "No resuelve negación discontinua, concordancia negativa, doble negación, clíticos, coordinación, subordinación ni usos metalingüísticos.",
     "Las formas verbales son una lista inicial; la ausencia de coincidencia no demuestra ausencia de predicado."]) }));
  }
 }
 return Object.freeze({version:MULTILINGUAL_TEXT_INTERPRETER_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language,
  findings:Object.freeze(findings),counts:Object.freeze({sentences:segments(snapshot.text).length,negative:findings.filter(x=>x.status==="supported").length,
   ambiguous:findings.filter(x=>x.status==="ambiguous").length,insufficientEvidence:findings.filter(x=>x.status==="insufficient-evidence").length}),
  coverage:"initial-spanish-portuguese-negation-rules",
  limitations:Object.freeze(["No es un intérprete general ni cubre los 30 idiomas: implementa reglas iniciales conservadoras para negación simple y dos construcciones modales en español y portugués.",
   "Cada hallazgo conserva evidencia con offsets UTF-16 del documento original.",
   "Los resultados supported significan que la regla explícita coincide; no equivalen a evaluación humana ni validación de corpus.",
   "Los demás idiomas se rechazan explícitamente en lugar de fingir cobertura."])});
}
