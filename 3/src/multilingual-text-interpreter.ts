import type {DocumentSnapshot,TextEvidence} from "./contracts.js";
import {segmentMultilingualSentenceUnits} from "./multilingual-sentence-units.js";

export const MULTILINGUAL_TEXT_INTERPRETER_VERSION="0.25.0" as const;
type InterpreterLanguage="en"|"es"|"pt"|"fr"|"de"|"it"|"nl"|"sv";
export type InterpretedPolarity="negative"|"unresolved";
export interface TextInterpretationFinding {
 readonly id:string;
 readonly language:InterpreterLanguage;
 readonly sentenceEvidence:TextEvidence;
 readonly negationEvidence:TextEvidence;
 readonly predicateEvidence?:TextEvidence;
 readonly polarity:InterpretedPolarity;
 readonly status:"supported"|"ambiguous"|"insufficient-evidence";
 readonly ruleId:string;
 readonly explanation:string;
 readonly limitations:readonly string[];
}
export interface PredicateCandidateFinding {
 readonly id:string;
 readonly language:InterpreterLanguage;
 readonly sentenceEvidence:TextEvidence;
 readonly predicateEvidence:TextEvidence;
 readonly classification:"finite-verb-candidate"|"modal-auxiliary-candidate"|"do-support-auxiliary-candidate";
 readonly status:"candidate";
 readonly ruleId:string;
 readonly explanation:string;
 readonly limitations:readonly string[];
}
export interface ModalConstructionFinding {
 readonly id:string;
 readonly language:InterpreterLanguage;
 readonly sentenceEvidence:TextEvidence;
 readonly modalityEvidence:TextEvidence;
 readonly predicateEvidence:TextEvidence;
 readonly negationEvidence?:TextEvidence;
 readonly force:"unresolved";
 readonly candidateReadings:readonly ("possibility"|"permission"|"obligation"|"epistemic-inference")[];
 readonly status:"supported";
 readonly ruleId:string;
 readonly explanation:string;
 readonly limitations:readonly string[];
}
export interface PropositionCandidateFinding {
 readonly id:string;
 readonly clauseRelation:"independent"|"coordinated"|"subordinate";
 readonly connectiveEvidence?:TextEvidence;
 readonly language:InterpreterLanguage;
 readonly sentenceEvidence:TextEvidence;
 readonly predicateEvidence:TextEvidence;
 readonly predicateKind:"lexical-finite-candidate"|"modal-infinitive-candidate"|"do-support-infinitive-candidate"|"unresolved";
 readonly polarity:"negative"|"unresolved";
 readonly negationEvidence?:TextEvidence;
 readonly modalityEvidence?:TextEvidence;
 readonly modalReadings:readonly ("possibility"|"permission"|"obligation"|"epistemic-inference")[];
 readonly status:"candidate"|"ambiguous";
 readonly ruleId:string;
 readonly explanation:string;
 readonly unresolvedRoles:readonly ("subject"|"agent"|"patient"|"object")[];
 readonly limitations:readonly string[];
}
export interface MultilingualTextInterpretationReport {
 readonly version:typeof MULTILINGUAL_TEXT_INTERPRETER_VERSION;
 readonly projectId:string;readonly documentId:string;readonly revision:number;
 readonly language:DocumentSnapshot["language"];
 readonly findings:readonly TextInterpretationFinding[];
 readonly modalFindings:readonly ModalConstructionFinding[];
 readonly predicateCandidates:readonly PredicateCandidateFinding[];
 readonly propositionCandidates:readonly PropositionCandidateFinding[];
 readonly counts:Readonly<{sentences:number;negative:number;ambiguous:number;insufficientEvidence:number;modalConstructions:number;predicateCandidates:number;finiteVerbCandidates:number;modalAuxiliaryCandidates:number;doSupportAuxiliaryCandidates:number;propositionCandidates:number;ambiguousPropositions:number}>;
 readonly coverage:"initial-eight-language-limited-proposition-candidates-with-english-spanish-portuguese-french-german-italian-dutch-and-swedish-lexicons-and-negation-rules";
 readonly limitations:readonly string[];
}
const VERBS:Readonly<Record<InterpreterLanguage,ReadonlySet<string>>>=Object.freeze({
 en:new Set(["is","are","am","was","were","becomes","became","has","have","had","goes","went","comes","came","sees","saw","says","said","works","worked","writes","wrote","reads","read","likes","liked","wants","wanted","needs","needed","knows","knew","feels","felt","lives","lived","opens","opened","waits","waited","arrives","arrived","helps","helped","leaves","left","speaks","spoke","asks","asked","gives","gave","takes","took","thinks","thought","sleeps","slept","eats","ate","plays","played","calls","called","answers","answered","walks","walked","runs","ran","stays","stayed","moves","moved","tries","tried","found","led","stopped","wound","used","can","could","may","might","must","should"]),
 es:new Set(["soy","eres","es","somos","son","era","eran","fue","fueron","estoy","está","estan","están","estaba","estaban","voy","vas","va","vamos","van","fui","fue","viene","vienen","vine","vino","vinieron","veo","ves","ve","vemos","ven","hago","hace","hacen","hizo","dicen","dice","dijo","sé","sabe","saben","conoce","conocen","escribe","escriben","lee","leen","come","comen","duerme","duermen","llega","llegan","llegó","llegaron","trabaja","trabajan","ocupaba","entraba","caía","encontró","había","habían","he","has","ha","hemos","han","habrás","habrá","habremos","habrán","habría","habrían","hubo","recordaba","queda","acaba","tendrás","puede","pueden","debe","deben","quiere","quieren","tiene","tienen","hay","llueve"]),
 pt:new Set(["sou","és","é","somos","são","era","eram","foi","foram","estou","está","estão","estava","estavam","vou","vai","vamos","vão","fui","veio","vêm","vem","vieram","vejo","vê","vemos","veem","faço","faz","fazem","fez","diz","dizem","sei","sabe","sabem","conhece","conhecem","escreve","escrevem","lê","leem","come","comem","dorme","dormem","chega","chegam","chegou","chegaram","trabalha","trabalham","secavam","misturava","encontrou","tinha","havia","haviam","haverá","haverão","haveria","haveriam","houve","tiveram","terminava","passa","pode","podem","podia","podiam","poderia","poderiam","poderá","poderão","deve","devem","devia","deviam","deveria","deveriam","deverá","deverão","quer","querem","tem","têm","há","chove"]),
 fr:new Set(["suis","es","est","sommes","êtes","sont","étais","était","étions","étaient","fus","fut","serai","sera","ont","ai","a","avons","avez","avait","avaient","vais","va","allons","allez","vont","vient","viennent","venons","venez","vois","voit","voyons","voyez","voient","fais","fait","faisons","faites","font","dit","disent","écrit","écrivent","lit","lisent","mange","mangent","dort","dorment","travaille","travaillent","arrive","arrivent","part","partent","reste","restent","peut","peuvent","pouvait","pouvaient","pourrait","pourraient","doit","doivent","devait","devaient","devrait","devraient","parle","parlent","aime","aiment","joue","jouent","cherche","cherchent","comprend","comprennent","prend","prennent","répond","répondent","écoute","écoutent","finit","finissent","choisit","choisissent"]),
 de:new Set(["bin","bist","ist","sind","seid","war","waren","wird","werden","hat","haben","hatte","hatten","kann","können","konnte","könnte","muss","müssen","soll","sollen","darf","dürfen","arbeitet","arbeiten","arbeitete","kommt","kommen","kam","geht","gehen","ging","bleibt","bleiben","blieb","liest","lesen","las","schreibt","schreiben","schrieb","lernt","lernen","lernte","spricht","sprechen","sprach","hilft","helfen","half","lebt","leben","öffnet","öffnen","wartet","warten"]),
 it:new Set(["sono","sei","è","siamo","siete","era","erano","fu","sarà","hanno","ho","hai","ha","abbiamo","avete","aveva","avevano","lavora","lavorano","lavorava","viene","vengono","veniva","arriva","arrivano","arrivò","va","vanno","andava","resta","restano","parte","partono","legge","leggono","scrive","scrivono","mangia","mangiano","dorme","dormono","parla","parlano","studia","studiano","vede","vedono","può","possono","deve","devono","vuole","vogliono"]),
 nl:new Set(["ben","bent","is","zijn","was","waren","wordt","worden","heeft","hebben","had","hadden","kan","kunnen","kon","konden","moet","moeten","mag","mogen","werkt","werkte","werkten","komt","kwam","kwamen","gaat","ging","blijft","bleef","leest","las","schrijft","schreef","leert","leerde","spreekt","sprak","helpt","hielp","leeft","leefde","opent","opende","wacht","wachtte","woont","woonde","ziet","zag","eet","at","slaapt","sliep"]),
 sv:new Set(["är","var","blir","blev","har","hade","kan","kunde","måste","ska","skulle","får","bör","arbetar","arbetade","kommer","kom","går","gick","stannar","stannade","läser","läste","skriver","skrev","lär","lärde","talar","talade","hjälper","hjälpte","lever","levde","öppnar","öppnade","väntar","väntade","bor","bodde","ser","såg","äter","åt","sover","sov"])
});
const MODAL:Readonly<Record<InterpreterLanguage,Readonly<Record<string,readonly ("possibility"|"permission"|"obligation"|"epistemic-inference")[]>>>>=Object.freeze({
 en:Object.freeze({can:["possibility","permission"] as const,could:["possibility"] as const,may:["possibility","permission"] as const,might:["possibility"] as const,must:["obligation","epistemic-inference"] as const,should:["obligation"] as const}),
 es:Object.freeze({puede:["possibility","permission"] as const,pueden:["possibility","permission"] as const,debe:["obligation","epistemic-inference"] as const,deben:["obligation","epistemic-inference"] as const}),
 pt:Object.freeze({pode:["possibility","permission"] as const,podem:["possibility","permission"] as const,podia:["possibility","permission"] as const,podiam:["possibility","permission"] as const,poderia:["possibility","permission"] as const,poderiam:["possibility","permission"] as const,poderá:["possibility","permission"] as const,poderão:["possibility","permission"] as const,deve:["obligation","epistemic-inference"] as const,devem:["obligation","epistemic-inference"] as const,devia:["obligation","epistemic-inference"] as const,deviam:["obligation","epistemic-inference"] as const,deveria:["obligation","epistemic-inference"] as const,deveriam:["obligation","epistemic-inference"] as const,deverá:["obligation","epistemic-inference"] as const,deverão:["obligation","epistemic-inference"] as const}),
 fr:Object.freeze({peut:["possibility","permission"] as const,peuvent:["possibility","permission"] as const,pouvait:["possibility","permission"] as const,pouvaient:["possibility","permission"] as const,pourrait:["possibility","permission"] as const,pourraient:["possibility","permission"] as const,doit:["obligation","epistemic-inference"] as const,doivent:["obligation","epistemic-inference"] as const,devait:["obligation","epistemic-inference"] as const,devaient:["obligation","epistemic-inference"] as const,devrait:["obligation","epistemic-inference"] as const,devraient:["obligation","epistemic-inference"] as const}),
 de:Object.freeze({kann:["possibility","permission"] as const,können:["possibility","permission"] as const,konnte:["possibility","permission"] as const,könnte:["possibility","permission"] as const,muss:["obligation","epistemic-inference"] as const,müssen:["obligation","epistemic-inference"] as const,soll:["obligation"] as const,sollen:["obligation"] as const,darf:["possibility","permission"] as const,dürfen:["possibility","permission"] as const}),
 it:Object.freeze({può:["possibility","permission"] as const,possono:["possibility","permission"] as const,deve:["obligation","epistemic-inference"] as const,devono:["obligation","epistemic-inference"] as const}),
 nl:Object.freeze({kan:["possibility","permission"] as const,kunnen:["possibility","permission"] as const,kon:["possibility","permission"] as const,konden:["possibility","permission"] as const,moet:["obligation","epistemic-inference"] as const,moeten:["obligation","epistemic-inference"] as const,mag:["possibility","permission"] as const,mogen:["possibility","permission"] as const}),
 sv:Object.freeze({kan:["possibility","permission"] as const,kunde:["possibility"] as const,måste:["obligation","epistemic-inference"] as const,ska:["obligation"] as const,skulle:["obligation","possibility"] as const,får:["possibility","permission"] as const,bör:["obligation"] as const})
});
const INFINITIVES:Readonly<Record<InterpreterLanguage,ReadonlySet<string>>>=Object.freeze({
 en:new Set(["be","have","do","go","come","see","say","appear","work","write","read","like","want","need","know","feel","live","open","wait","arrive","help","leave","make","speak","ask","give","take","think","sleep","eat","play","call","answer","walk","run","stay","move","try"]),
 es:new Set(["venir","trabajar","leer","salir","llegar","escribir","comer","dormir","hacer","ir","ver","hablar"]),
 pt:new Set(["chegar","trabalhar","ler","sair","escrever","comer","dormir","fazer","ir","ver","falar"]),
 fr:new Set(["être","avoir","aller","venir","faire","parler","travailler","arriver","partir","rester","lire","écrire","manger","dormir","prendre","répondre","écouter","finir","choisir","comprendre"]),
 de:new Set(["arbeiten","kommen","gehen","bleiben","lesen","schreiben","lernen","sprechen","helfen","leben","öffnen","warten"]),
 it:new Set(["lavorare","venire","arrivare","andare","restare","partire","leggere","scrivere","mangiare","dormire","parlare","studiare","vedere"]),
 nl:new Set(["zijn","hebben","werken","komen","gaan","blijven","lezen","schrijven","leren","spreken","helpen","leven","openen","wachten","wonen","zien","eten","slapen","doen","maken"]),
 sv:new Set(["vara","ha","göra","gå","komma","arbeta","läsa","skriva","lära","tala","hjälpa","leva","öppna","vänta","bo","se","äta","sova"])
});
const WORD=/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*/gu;
const DO_SUPPORT:ReadonlySet<string>=new Set(["do","does","did"]);
const ENGLISH_PERFECT_PARTICIPLES:ReadonlySet<string>=new Set(["been","become","come","done","found","gone","known","led","left","made","read","said","seen","spoken","stopped","taken","thought","used","written"]);
const SPANISH_PERFECT_AUXILIARIES:ReadonlySet<string>=new Set(["he","has","ha","hemos","habéis","han","había","habías","habíamos","habíais","habían","hube","hubiste","hubo","hubimos","hubisteis","hubieron","habré","habrás","habrá","habremos","habréis","habrán","habría","habrías","habríamos","habríais","habrían"]);
const SPANISH_PERFECT_PARTICIPLES:ReadonlySet<string>=new Set(["abierto","aceptado","alcanzado","aparecido","aprendido","caído","cambiado","comido","conocido","construido","cubierto","dicho","descubierto","devuelto","dormido","elegido","encontrado","entendido","escrito","estado","hecho","ido","llegado","leído","muerto","nacido","ofrecido","oído","pagado","pasado","perdido","puesto","roto","salido","seguido","sentido","sido","terminado","trabajado","traído","visto","vuelto"]);
const PORTUGUESE_PERFECT_AUXILIARIES:ReadonlySet<string>=new Set(["tenho","tens","tem","têm","temos","tinha","tinhas","tínhamos","tinham","tive","teve","tivemos","tiveram","terei","terás","terá","teremos","terão","teria","terias","teríamos","teriam","havia","haviam","havíamos","haverá","haverão","haveria","haveriam","houvera","houveram"]);
const PORTUGUESE_PERFECT_PARTICIPLES:ReadonlySet<string>=new Set(["aberto","chegado","comido","conhecido","dito","dormido","escrito","estado","feito","lido","passado","perdido","posto","trabalhado","terminado","visto","vivido"]);
const NEGATORS:Readonly<Record<InterpreterLanguage,ReadonlySet<string>>>=Object.freeze({
 en:new Set(["not","never"]),
 es:new Set(["no","nunca","jamás"]),
 pt:new Set(["não","nunca","jamais"]),
 fr:new Set(["ne","n"]),
 de:new Set(["nicht","nie","niemals"]),
 it:new Set(["non","mai"]),
 nl:new Set(["niet","nooit"]),\n sv:new Set(["inte","aldrig"])
});
const STOP=new Set([".","!","?","。","！","？","\n","\r"]);
function evidence(s:DocumentSnapshot,start:number,end:number):TextEvidence{
 return Object.freeze({projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)});
}
function normalize(s:string):string{return s.normalize("NFC").toLocaleLowerCase("und");}
function words(text:string,offset:number):Array<{value:string;start:number;end:number}>{
 const out:Array<{value:string;start:number;end:number}>=[];for(const m of text.matchAll(WORD)){const start=offset+(m.index??0);out.push({value:normalize(m[0]),start,end:start+m[0].length});}return out;
}
/**
 * Conservative interpretation rules for initial English/Spanish/Portuguese clauses and narrow French ne...pas candidates.
 * Lexical inventories are explicit and incomplete; unsupported structures abstain.
 */
export function interpretMultilingualText(snapshot:DocumentSnapshot):MultilingualTextInterpretationReport{
 if(!snapshot||typeof snapshot.text!=="string"||typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||
  typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)
  throw new TypeError("Snapshot documental inválido.");
 if(snapshot.language!=="en"&&snapshot.language!=="es"&&snapshot.language!=="pt"&&snapshot.language!=="fr"&&snapshot.language!=="de"&&snapshot.language!=="it"&&snapshot.language!=="nl"&&snapshot.language!=="sv")throw new RangeError("La primera regla interpretativa admite candidatos limitados en inglés, español, portugués, francés, alemán, italiano, neerlandés y sueco, con cobertura francesa parcial.");
 const sentenceSegments=segmentMultilingualSentenceUnits(snapshot).units.map(unit=>({start:unit.evidence.start,end:unit.evidence.end}));
 const language=snapshot.language,findings:TextInterpretationFinding[]=[],modalFindings:ModalConstructionFinding[]=[],predicateCandidates:PredicateCandidateFinding[]=[];
 for(const sentence of sentenceSegments){
  const rawTokens=words(snapshot.text.slice(sentence.start,sentence.end),sentence.start);
  const tokens=rawTokens.flatMap((token,index)=>{
   const elision=language==="fr"?token.value.match(/^n['’](.+)$/u):null;
   return elision&&VERBS.fr.has(elision[1]!)&&rawTokens[index+1]?.value==="pas"
    ?[{value:"n",start:token.start,end:token.start+1},{value:elision[1]!,start:token.start+2,end:token.end}]
    :[token];
  });
  for(let i=0;i<tokens.length;i++){
   const current=tokens[i];if(!current)continue;
   const modalReadings=Object.hasOwn(MODAL[language],current.value)?MODAL[language][current.value]:undefined;
   const interveningNegation=tokens[i+1]&&NEGATORS[language].has(tokens[i+1]!.value)?tokens[i+1]:undefined;
   const frenchModalNegation=language==="fr"&&!!tokens[i-1]&&NEGATORS.fr.has(tokens[i-1]!.value)&&tokens[i+1]?.value==="pas";
   const modalPredicate=tokens[i+(interveningNegation||frenchModalNegation?2:1)];
   const modalConstruction=!!(modalReadings&&modalPredicate&&INFINITIVES[language].has(modalPredicate.value));
   const doSupportPredicate=language==="en"&&DO_SUPPORT.has(current.value)
    ?tokens[i+1]?.value==="not"?tokens[i+2]:tokens[i+1]
    :undefined;
   const doSupportConstruction=!!(doSupportPredicate&&INFINITIVES.en.has(doSupportPredicate.value));
   if(doSupportConstruction&&doSupportPredicate){
    predicateCandidates.push(Object.freeze({id:language+":do-support:"+current.start+":"+current.end,language,
     sentenceEvidence:evidence(snapshot,sentence.start,sentence.end),predicateEvidence:evidence(snapshot,doSupportPredicate.start,doSupportPredicate.end),
     classification:"do-support-auxiliary-candidate",status:"candidate",ruleId:"ENGLISH_DO_SUPPORT_INFINITIVE_CANDIDATE_V1",
     explanation:"Se reconoce un auxiliar do/does/did con un infinitivo enumerado; el infinitivo se conserva como candidato de predicado sin inferir estructura argumental.",
     limitations:Object.freeze(["La regla cubre solo do/does/did seguidos de un infinitivo enumerado, con not opcional entre ambos.","No resuelve preguntas, énfasis, elipsis ni todas las construcciones auxiliares del inglés."])}));
   }
   const englishPerfectAuxiliary=language==="en"&&["has","have","had"].includes(current.value)&&!!tokens[i+1]&&ENGLISH_PERFECT_PARTICIPLES.has(tokens[i+1]!.value);
   const spanishPerfectAuxiliary=language==="es"&&SPANISH_PERFECT_AUXILIARIES.has(current.value)&&!!tokens[i+1]&&SPANISH_PERFECT_PARTICIPLES.has(tokens[i+1]!.value);
   const portuguesePerfectAuxiliary=language==="pt"&&PORTUGUESE_PERFECT_AUXILIARIES.has(current.value)&&!!tokens[i+1]&&PORTUGUESE_PERFECT_PARTICIPLES.has(tokens[i+1]!.value);
   const perfectAuxiliary=englishPerfectAuxiliary||spanishPerfectAuxiliary||portuguesePerfectAuxiliary;
   const followsModalInfinitive=INFINITIVES[language].has(current.value)&&(
    !!tokens[i-1]&&Object.hasOwn(MODAL[language],tokens[i-1]!.value)||
    !!tokens[i-1]&&NEGATORS[language].has(tokens[i-1]!.value)&&!!tokens[i-2]&&Object.hasOwn(MODAL[language],tokens[i-2]!.value));
   if(VERBS[language].has(current.value)&&!perfectAuxiliary&&!followsModalInfinitive){
    predicateCandidates.push(Object.freeze({id:language+":predicate:"+current.start+":"+current.end,language,
     sentenceEvidence:evidence(snapshot,sentence.start,sentence.end),predicateEvidence:evidence(snapshot,current.start,current.end),
     classification:modalConstruction?"modal-auxiliary-candidate":"finite-verb-candidate",status:"candidate",
     ruleId:modalConstruction?"FINITE_MODAL_AUXILIARY_CANDIDATE_V1":"FINITE_VERB_LEXICON_CANDIDATE_V1",
     explanation:modalConstruction?"La forma finita coincide con un auxiliar modal reconocido y seguido por un infinitivo enumerado; se conserva como auxiliar candidato, no como predicado léxico de la acción.":"La forma coincide con una entrada del inventario verbal finito inicial; se informa como candidato predicativo, sin atribuir estructura argumental ni significado contextual.",
     limitations:Object.freeze(["La coincidencia de inventario no demuestra que la forma funcione como verbo en este contexto (homografía, cita o uso metalingüístico).","No se infieren sujeto, agente, paciente, objeto, tiempo, aspecto, voz, sentido léxico ni relaciones sintácticas.","El inventario es parcial: inglés, español y portugués tienen reglas iniciales más amplias; francés solo admite el inventario finito francés inicial y ne...pas. Alemán, italiano y neerlandés usan inventarios iniciales acotados. No detectar una forma no demuestra que no exista predicado."])}));
   }
   if(modalConstruction){
    modalFindings.push(Object.freeze({id:language+":modal:"+current.start+":"+current.end,language,
     sentenceEvidence:evidence(snapshot,sentence.start,sentence.end),
     modalityEvidence:evidence(snapshot,current.start,current.end),
     predicateEvidence:evidence(snapshot,modalPredicate.start,modalPredicate.end),
     ...(interveningNegation?{negationEvidence:evidence(snapshot,interveningNegation.start,interveningNegation.end)}:frenchModalNegation&&tokens[i-1]?{negationEvidence:evidence(snapshot,tokens[i-1]!.start,tokens[i-1]!.end)}:{}),
     force:"unresolved",candidateReadings:Object.freeze([...modalReadings]),status:"supported",
     ruleId:"MODAL_AUXILIARY_PLUS_INFINITIVE_V1",
     explanation:"Se reconoce una construcción modal formada por un auxiliar modal y un infinitivo enumerado, inmediato o separado por una única pista negativa admitida. La fuerza exacta permanece sin resolver.",
     limitations:Object.freeze(["La regla reconoce auxiliares modales enumerados en inglés, español, portugués, francés, alemán e italiano seguidos inmediatamente por infinitivos enumerados, o separados de ellos por una única pista negativa enumerada.",
      "Puede expresa posibilidad o permiso; debe puede expresar obligación o inferencia. La lectura concreta no se decide sin contexto.",
      "No se determina alcance de negación sobre el auxiliar o el infinitivo, ni sujeto, agente, paciente, tiempo o aspecto."])}));
   }
   if(!NEGATORS[language].has(current.value))continue;
   const next=tokens[i+1];
   let status:TextInterpretationFinding["status"]="insufficient-evidence",polarity:InterpretedPolarity="unresolved",ruleId="NEGATION_CUE_WITHOUT_VERIFIED_PREDICATE";
   let explanation="Se detectó una pista negativa, pero no hay un predicado finito inmediatamente posterior validado por esta regla.";
   let predicateEvidence:TextEvidence|undefined;
   const discourse=i===0&&snapshot.text.slice(current.end,sentence.end).match(/^\s*[,;:]/u);
   const spanishCompoundPerfect=language==="es"&&!!next&&SPANISH_PERFECT_AUXILIARIES.has(next.value)&&!!tokens[i+2]&&SPANISH_PERFECT_PARTICIPLES.has(tokens[i+2]!.value);
   const portugueseCompoundPerfect=language==="pt"&&!!next&&PORTUGUESE_PERFECT_AUXILIARIES.has(next.value)&&!!tokens[i+2]&&PORTUGUESE_PERFECT_PARTICIPLES.has(tokens[i+2]!.value);
   if(discourse){status="ambiguous";ruleId="NEGATION_POSSIBLE_DISCOURSE_MARKER";explanation="La forma inicial seguida de puntuación puede ser una respuesta discursiva y no negar la proposición.";}
   else if(spanishCompoundPerfect){status="ambiguous";ruleId="SPANISH_COMPOUND_PERFECT_REQUIRES_ASPECT_ANALYSIS";explanation="La pista negativa precede a una forma auxiliar enumerada de haber seguida de un participio reconocido. Se reconoce una posible construcción de perfecto compuesto, pero esta versión no resuelve aspecto, enlace verbal ni alcance; se abstiene de atribuir un predicado.";}
   else if(portugueseCompoundPerfect){status="ambiguous";ruleId="PORTUGUESE_COMPOUND_PERFECT_REQUIRES_ASPECT_ANALYSIS";explanation="La pista negativa precede a una forma auxiliar enumerada de ter/haver seguida de un participio reconocido. Se reconoce una posible construcción de perfecto compuesto, pero esta versión no resuelve el enlace entre auxiliar, participio, aspecto y alcance; se abstiene de atribuir un predicado.";}
   else if(next&&VERBS[language].has(next.value)&&(language!=="fr"||tokens[i+2]?.value==="pas")){
    predicateEvidence=evidence(snapshot,next.start,next.end);status="supported";polarity="negative";
    const simpleNo=current.value===(language==="es"?"no":language==="pt"?"não":"not");
    ruleId=language==="en"&&current.value==="not"?"NEGATION_PREVERBAL_NOT_V1":language==="fr"?"FRENCH_DISCONTINUOUS_NE_PAS_NEGATION_V1":simpleNo?"NEGATION_PREVERBAL_NO_V1":"NEGATION_PREVERBAL_ADVERB_V1";
    explanation=language==="fr"?"La partícula ne precede una forma verbal finita enumerada y va seguida por pas; se reconoce el patrón discontinuo ne...pas sin decidir alcance sobre otros constituyentes.":simpleNo?"La forma negativa aparece inmediatamente antes de una forma verbal finita incluida en el inventario inicial del idioma; se interpreta la polaridad de ese predicado como negativa.":"Un adverbio negativo enumerado aparece inmediatamente antes de una forma verbal finita incluida en el inventario inicial; se informa polaridad negativa candidata para ese predicado, sin inferir alcance sobre otros constituyentes.";
    }else{
    const previous=tokens[i-1];
    if((language==="de"||language==="nl"||language==="sv")&&previous&&VERBS[language].has(previous.value)&&!Object.hasOwn(MODAL[language],previous.value)){
      predicateEvidence=evidence(snapshot,previous.start,previous.end);status="supported";polarity="negative";
      ruleId=language==="de"?"GERMAN_POSTVERBAL_NICHT_NEGATION_CANDIDATE_V1":language==="nl"?"DUTCH_POSTVERBAL_NIET_NEGATION_CANDIDATE_V1":"SWEDISH_POSTVERBAL_INTE_NEGATION_CANDIDATE_V1";
      explanation="La partícula nicht aparece inmediatamente después de una forma verbal finita del inventario alemán; se enlaza como candidato de negación local sin resolver alcance ni foco.";
     }else if(language==="en"&&previous&&DO_SUPPORT.has(previous.value)&&next&&INFINITIVES.en.has(next.value)){
     predicateEvidence=evidence(snapshot,next.start,next.end);status="supported";polarity="negative";
     ruleId="NEGATION_DO_SUPPORT_NOT_V1";
     explanation="La partícula not aparece entre un auxiliar do/does/did y un infinitivo enumerado; se conserva evidencia negativa sobre el infinitivo sin inferir estructura sintáctica adicional.";
    }else if(previous&&Object.hasOwn(MODAL[language],previous.value)&&next&&INFINITIVES[language].has(next.value)){
     predicateEvidence=evidence(snapshot,next.start,next.end);status="supported";polarity="negative";
     ruleId="NEGATION_POSTMODAL_INFINITIVE_V1";
     explanation="Una pista negativa enumerada aparece entre un auxiliar modal enumerado y un infinitivo enumerado; se conserva evidencia de la negación local del infinitivo sin decidir la fuerza modal ni su alcance discursivo.";
    }
   }
   findings.push(Object.freeze({id:language+":"+current.start+":"+current.end,sentenceEvidence:evidence(snapshot,sentence.start,sentence.end),
    negationEvidence:evidence(snapshot,current.start,language==="fr"&&current.value==="n"&&(snapshot.text[current.end]==="\u0027"||snapshot.text[current.end]==="’")?current.end+1:current.end),...(predicateEvidence?{predicateEvidence}:{}),language,polarity,status,ruleId,explanation,
    limitations:Object.freeze(["Reglas limitadas a inventarios explícitos por idioma: negación preverbal en inglés, español, portugués e italiano; ne...pas francés; nicht posverbal alemán; niet posverbal neerlandés; inte posverbal sueco; y negación modal local con infinitivos enumerados.",
     "No determina sujeto, agente, paciente, objeto, tiempo, aspecto, modalidad, verdad ni alcance sobre complementos.",
     "No resuelve negación discontinua, concordancia negativa, doble negación, clíticos, coordinación, subordinación ni usos metalingüísticos.",
     "Las formas verbales son una lista inicial; la ausencia de coincidencia no demuestra ausencia de predicado.",
     "La desambiguación have/has/had + participio es una lista cerrada de formas inglesas; no valida tiempo, aspecto ni todas las perífrasis perfectas.",
     "En español se abstiene ante pistas negativas seguidas de formas enumeradas de haber + participio reconocido; no determina perfecto compuesto, aspecto, enlace predicativo ni alcance.",
     "En portugués se abstiene ante pistas negativas seguidas de formas enumeradas de ter/haver + participio reconocido; no determina perfecto compuesto, aspecto, enlace predicativo ni alcance."])}));
  }
 }
 const sentenceKey=(start:number,end:number)=>start+":"+end;
 const candidatesBySentence=new Map<string,PredicateCandidateFinding[]>();
 const modalsBySentence=new Map<string,ModalConstructionFinding[]>();
 const supportedNegationsBySentence=new Map<string,TextInterpretationFinding[]>();
 for(const candidate of predicateCandidates){
  const key=sentenceKey(candidate.sentenceEvidence.start,candidate.sentenceEvidence.end);
  const group=candidatesBySentence.get(key)??[];group.push(candidate);candidatesBySentence.set(key,group);
 }
 for(const modal of modalFindings){
  const key=sentenceKey(modal.sentenceEvidence.start,modal.sentenceEvidence.end);
  const group=modalsBySentence.get(key)??[];group.push(modal);modalsBySentence.set(key,group);
 }
 for(const finding of findings){
  if(finding.status==="supported"){const key=sentenceKey(finding.sentenceEvidence.start,finding.sentenceEvidence.end);const group=supportedNegationsBySentence.get(key)??[];group.push(finding);supportedNegationsBySentence.set(key,group);}
 }
 const conjunctions:Readonly<Record<InterpreterLanguage,readonly string[]>>={en:["and","but","or","nor"],es:["y","e","pero","o","ni"],pt:["e","mas","ou","nem"],fr:["et","mais","ou","ni"],de:["und","aber","oder","noch"],it:["e","ma","o","né"],nl:["en","maar","of","noch"],sv:["och","men","eller","varken"]};
 const subordinates:Readonly<Record<InterpreterLanguage,readonly string[]>>={en:["because","although","if","since"],es:["porque","aunque","si"],pt:["porque","embora","se"],fr:["parce que","bien que","quand","lorsque","si"],de:["weil","obwohl","wenn","dass"],it:["perché","benché","se","che"],nl:["omdat","hoewel","als","dat","wanneer"],sv:["eftersom","även om","om","att","när","fastän"]};
 const propositionCandidates:PropositionCandidateFinding[]=[];
 for(const sentence of sentenceSegments){
  const key=sentenceKey(sentence.start,sentence.end);
  const sentenceCandidates=candidatesBySentence.get(key)??[];
  const sentenceModals=modalsBySentence.get(key)??[];
  const sentenceNegations=supportedNegationsBySentence.get(key)??[];
  const ordered=[...sentenceCandidates].sort((a,b)=>a.predicateEvidence.start-b.predicateEvidence.start);
  const connectors=[...conjunctions[language].map(value=>({value,relation:"coordinated" as const})),...subordinates[language].map(value=>({value,relation:"subordinate" as const}))];
  const connectorAlternatives=connectors.map(x=>x.value).sort((a,b)=>b.length-a.length).join("|");
  const pattern=new RegExp("(?<![\\p{L}\\p{M}])(?:"+connectorAlternatives+")(?![\\p{L}\\p{M}])","giu");
  const boundaries:{start:number;end:number;relation:"coordinated"|"subordinate"}[]=[];
  for(const match of snapshot.text.slice(sentence.start,sentence.end).matchAll(pattern)){
   const absoluteStart=sentence.start+(match.index??0);
   const absoluteEnd=absoluteStart+match[0].length;
   const connector=connectors.find(x=>x.value===match[0].toLocaleLowerCase("und"));
   if(connector&&ordered.some(x=>x.predicateEvidence.end<=absoluteStart)&&ordered.some(x=>x.predicateEvidence.start>=absoluteEnd)){
    boundaries.push({start:absoluteStart,end:absoluteEnd,relation:connector.relation});
   }
  }
  const clauses:{start:number;end:number;relation:"independent"|"coordinated"|"subordinate";connective?:{start:number;end:number}}[]=[];
  const leadingAlternatives=[...subordinates[language]].sort((a,b)=>b.length-a.length).join("|");
  const leadingPattern=new RegExp("^\\s*("+leadingAlternatives+")(?![\\p{L}\\p{M}])","iu");
  const leadingMatch=snapshot.text.slice(sentence.start,sentence.end).match(leadingPattern);
  let clauseStart=sentence.start;
  let nextRelation:"independent"|"coordinated"|"subordinate"="independent";
  let connective:{start:number;end:number}|undefined;
  if(leadingMatch){
   const leadingConnectorStart=sentence.start+leadingMatch[0].search(/\S/u);
   const leadingConnectorEnd=sentence.start+leadingMatch[0].length;
   const comma=snapshot.text.indexOf(",",leadingConnectorEnd);
   if(comma>=leadingConnectorEnd&&comma<sentence.end&&
      ordered.some(x=>x.predicateEvidence.start>=leadingConnectorEnd&&x.predicateEvidence.end<=comma)&&
      ordered.some(x=>x.predicateEvidence.start>comma)){
    let subordinateEnd=comma;
    while(subordinateEnd>sentence.start&&/\s/u.test(snapshot.text[subordinateEnd-1]!))subordinateEnd--;
    clauses.push({start:sentence.start,end:subordinateEnd,relation:"subordinate",connective:{start:leadingConnectorStart,end:leadingConnectorEnd}});
    clauseStart=comma+1;
    while(clauseStart<sentence.end&&/\s/u.test(snapshot.text[clauseStart]!))clauseStart++;
   }
  }
  for(const boundary of boundaries){
   let leftEnd=boundary.start;
   while(leftEnd>clauseStart&&/\s/u.test(snapshot.text[leftEnd-1]!))leftEnd--;
   let rightStart=boundary.end;
   while(rightStart<sentence.end&&/\s/u.test(snapshot.text[rightStart]!))rightStart++;
   if(leftEnd>clauseStart&&rightStart<sentence.end){
    clauses.push({start:clauseStart,end:leftEnd,relation:nextRelation,...(connective?{connective}:{})});
    clauseStart=rightStart;nextRelation=boundary.relation;connective={start:boundary.start,end:boundary.end};
   }
  }
  if(clauseStart<sentence.end)clauses.push({start:clauseStart,end:sentence.end,relation:nextRelation,...(connective?{connective}:{})});
  for(const clause of clauses){
   const within=(item:{start:number;end:number})=>item.start>=clause.start&&item.end<=clause.end;
   const clauseCandidates=sentenceCandidates.filter(x=>within(x.predicateEvidence));
   const clauseModals=sentenceModals.filter(x=>within(x.modalityEvidence));
   const clauseNegations=sentenceNegations.filter(x=>within(x.negationEvidence));
   if(!clauseCandidates.length)continue;
   const lexical=clauseCandidates.filter(x=>x.classification==="finite-verb-candidate");
   const modalAuxiliaries=clauseCandidates.filter(x=>x.classification==="modal-auxiliary-candidate");
   const doSupportAuxiliaries=clauseCandidates.filter(x=>x.classification==="do-support-auxiliary-candidate");
   const totalPredicateCandidates=lexical.length+modalAuxiliaries.length+doSupportAuxiliaries.length;
   const selected=totalPredicateCandidates===1&&lexical.length===1?{evidence:lexical[0]!.predicateEvidence,kind:"lexical-finite-candidate" as const}:
    totalPredicateCandidates===1&&modalAuxiliaries.length===1&&clauseModals.length===1?{evidence:clauseModals[0]!.predicateEvidence,kind:"modal-infinitive-candidate" as const}:
    totalPredicateCandidates===1&&doSupportAuxiliaries.length===1?{evidence:doSupportAuxiliaries[0]!.predicateEvidence,kind:"do-support-infinitive-candidate" as const}:undefined;
   const ambiguous=!selected;
   const linkedNegation=selected&&clauseNegations.length===1?clauseNegations[0]:undefined;
   const multipleNegations=!!selected&&clauseNegations.length>1;
   const linkedModal=selected&&clauseModals.length===1?clauseModals[0]:undefined;
   const candidateEvidence=selected?.evidence??clauseCandidates[0]!.predicateEvidence;
   propositionCandidates.push(Object.freeze({id:language+":proposition:"+clause.start+":"+clause.end,language,clauseRelation:clause.relation,...(clause.connective?{connectiveEvidence:evidence(snapshot,clause.connective.start,clause.connective.end)}:{}),
    sentenceEvidence:evidence(snapshot,clause.start,clause.end),predicateEvidence:candidateEvidence,
    predicateKind:selected?.kind??"unresolved",polarity:linkedNegation?"negative":"unresolved",
    ...(linkedNegation?{negationEvidence:linkedNegation.negationEvidence}:{}),
    ...(linkedModal?{modalityEvidence:linkedModal.modalityEvidence}:{}),
    modalReadings:Object.freeze(linkedModal?[...linkedModal.candidateReadings]:[]),status:ambiguous||multipleNegations?"ambiguous":"candidate",
    ruleId:ambiguous?"PROPOSITION_MULTIPLE_PREDICATE_CANDIDATES_V1":multipleNegations?"PROPOSITION_MULTIPLE_NEGATION_CUES_UNRESOLVED_V1":"PROPOSITION_SINGLE_PREDICATE_CANDIDATE_V1",
    explanation:ambiguous?"La cláusula contiene más de un candidato verbal y la regla no dispone de análisis suficiente para decidir qué forma encabeza la proposición.":multipleNegations?"Se detectaron varias pistas negativas en la misma cláusula; podrían tener alcances distintos o formar concordancia/doble negación, por lo que no se selecciona una sola evidencia.":"Se construyó un candidato de proposición dentro de una unidad delimitada por puntuación o coordinación reconocida; los operadores se enlazan solo cuando su evidencia cae en la misma unidad.",
    unresolvedRoles:Object.freeze(["subject","agent","patient","object"] as const),
    limitations:Object.freeze(["El estado candidate no confirma que la cláusula sea una proposición completa ni valida toda su estructura sintáctica.","No se asignan sujeto, agente, paciente u objeto; esos roles permanecen sin resolver.","La segmentación reconoce conjunciones coordinantes y un inventario limitado de subordinantes pospuestos; exige candidatos predicativos a ambos lados. Subordinadas antepuestas, conjunciones dentro de citas, homografías, conectores pluriverbales distintos de parce que/bien que y perífrasis no enumeradas requieren análisis adicional.","La polaridad positiva no se afirma: unresolved significa que no se encontró una regla negativa enlazable, no que la proposición sea verdadera o afirmativa."])}));
  }
 }
 return Object.freeze({version:MULTILINGUAL_TEXT_INTERPRETER_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language,
  findings:Object.freeze(findings),modalFindings:Object.freeze(modalFindings),predicateCandidates:Object.freeze(predicateCandidates),propositionCandidates:Object.freeze(propositionCandidates),
  counts:Object.freeze({sentences:sentenceSegments.length,negative:findings.filter(x=>x.status==="supported").length,
   ambiguous:findings.filter(x=>x.status==="ambiguous").length,insufficientEvidence:findings.filter(x=>x.status==="insufficient-evidence").length,modalConstructions:modalFindings.length,
   predicateCandidates:predicateCandidates.length,finiteVerbCandidates:predicateCandidates.filter(x=>x.classification==="finite-verb-candidate").length,
   modalAuxiliaryCandidates:predicateCandidates.filter(x=>x.classification==="modal-auxiliary-candidate").length,
   doSupportAuxiliaryCandidates:predicateCandidates.filter(x=>x.classification==="do-support-auxiliary-candidate").length,
   propositionCandidates:propositionCandidates.length,ambiguousPropositions:propositionCandidates.filter(x=>x.status==="ambiguous").length}),
  coverage:"initial-eight-language-limited-proposition-candidates-with-english-spanish-portuguese-french-german-italian-dutch-and-swedish-lexicons-and-negation-rules",
  limitations:Object.freeze(["No es un intérprete general ni cubre los 30 idiomas: implementa candidatos limitados de proposición en inglés, español, portugués, francés, alemán e italiano. La segmentación cubre conjunciones coordinantes y subordinantes pospuestos enumerados, con candidatos verbales a ambos lados; reconoce subordinadas antepuestas solo con conector al inicio, coma y candidatos verbales a ambos lados; no resuelve otros patrones antepuestos ni conectores pluriverbales distintos de parce que/bien que.",
   "Cada hallazgo conserva evidencia con offsets UTF-16 del documento original.",
   "Los resultados supported significan que la regla explícita coincide; no equivalen a evaluación humana ni validación de corpus.",
   "Los idiomas distintos de inglés, español, portugués, francés, alemán e italiano se rechazan explícitamente en lugar de fingir cobertura. Alemán e italiano solo tienen los inventarios y patrones explícitos de esta versión."])});
}
