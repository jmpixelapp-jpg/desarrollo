import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";

export const MULTILINGUAL_MODALITY_CANDIDATES_VERSION = "0.1.0" as const;
export type ModalityCandidateKind = "possibility" | "obligation" | "permission";
export interface ModalityCandidate {
 readonly candidateId:string;
 readonly language:Exclude<EngineLanguage,"und">;
 readonly kind:ModalityCandidateKind;
 readonly lexeme:string;
 readonly normalizedLexeme:string;
 readonly evidence:TextEvidence;
 readonly contextEvidence:TextEvidence;
 readonly categoryAmbiguity:"single-category-lexical-cue"|"cross-category-ambiguous";
 readonly lexicalContextRisk:"known-nonmodal-homograph-possible"|"no-specific-homograph-flag";
 readonly cueMorphology:"lexical-form"|"suffix-form";
 readonly matchContext:"word-boundary-or-prefix"|"word-internal-context-required";
 readonly status:"lexical-candidate";
 readonly warning:string;
}
export interface MultilingualModalityScanReport {
 readonly version:typeof MULTILINGUAL_MODALITY_CANDIDATES_VERSION;
 readonly projectId:string;
 readonly documentId:string;
 readonly revision:number;
 readonly language:EngineLanguage;
 readonly candidates:readonly ModalityCandidate[];
 readonly counts:Readonly<{candidates:number;possibility:number;obligation:number;permission:number}>;
 readonly limitations:readonly string[];
}
type Lexicon = Readonly<Record<ModalityCandidateKind,readonly string[]>>;
const LEXICON:Readonly<Record<Exclude<EngineLanguage,"und">,Lexicon>>=Object.freeze({
 en:{possibility:["can","could","may","might","possibly"],obligation:["must","should","ought to","have to","need to"],permission:["may","can","allowed to"]},
 zh:{possibility:["可能","也许","或许","可以"],obligation:["必须","应该","应当","需要"],permission:["可以","准许","允许"]},
 es:{possibility:["puede","podría","quizá","quizás","tal vez","es posible"],obligation:["debe","debes","deben","debemos","debería","hay que","tener que","es necesario"],permission:["puede","se permite","tener permiso"]},
 fr:{possibility:["peut","pourrait","peut-être","il est possible"],obligation:["doit","devrait","il faut","devoir"],permission:["peut","avoir le droit","est autorisé"]},
 de:{possibility:["kann","könnte","vielleicht","möglicherweise"],obligation:["muss","soll","sollte","nötig"],permission:["darf","dürfen","erlaubt"]},
 ru:{possibility:["может","возможно","вероятно"],obligation:["должен","должна","должно","надо","нужно","обязан"],permission:["можно","разрешено","вправе"]},
 ja:{possibility:["かもしれない","可能","おそらく","できる"],obligation:["なければならない","べき","必要","しなければ"],permission:["してもよい","許可","てもいい"]},
 pt:{possibility:["pode","poderia","talvez","possivelmente"],obligation:["deve","deveria","tem que","precisa","é necessário"],permission:["pode","é permitido","tem permissão"]},
 it:{possibility:["può","potrebbe","forse","possibilmente"],obligation:["deve","dovrebbe","bisogna","è necessario"],permission:["può","è permesso","avere il permesso"]},
 ar:{possibility:["يمكن","قد","ربما","ممكن"],obligation:["يجب","ينبغي","لا بد","ضروري"],permission:["مسموح","يجوز","يسمح"]},
 ko:{possibility:["수도 있다","가능하다","아마","할 수 있다"],obligation:["해야 한다","어야 한다","아야 한다","여야 한다","려야 한다","필요하다","필요합니다"],permission:["해도 된다","허락","허용"]},
 nl:{possibility:["kan","kunnen","misschien","mogelijk"],obligation:["moet","moeten","zou moeten","nodig"],permission:["mag","mogen","toegestaan"]},
 hi:{possibility:["सकता","सकती","संभव","शायद"],obligation:["चाहिए","ज़रूरी","जरूरी","अनिवार्य"],permission:["अनुमति","इजाज़त","इजाजत"]},
 bn:{possibility:["পারে","সম্ভব","হয়তো","হয়তো"],obligation:["উচিত","হবে","অবশ্যই","প্রয়োজন"],permission:["অনুমতি","অনুমোদিত"]},
 ur:{possibility:["سکتا","سکتی","ممکن","شاید"],obligation:["چاہیے","ضروری","لازم"],permission:["اجازت","مجاز"]},
 tr:{possibility:["-ebilir","-abilir","belki","mümkün"],obligation:["gerekir","zorunda","-meli","-malı"],permission:["izinli","izin verilir","serbest"]},
 pl:{possibility:["może","mogłaby","możliwe","być może"],obligation:["musi","powinien","powinna","trzeba"],permission:["wolno","dozwolone","może"]},
 sv:{possibility:["kan","kanske","möjligen"],obligation:["måste","bör","behöver"],permission:["får","tillåtet","har lov"]},
 fa:{possibility:["می‌تواند","ممکن","شاید","بتواند"],obligation:["باید","لازم","ضروری"],permission:["اجازه","مجاز","می‌تواند"]},
 id:{possibility:["bisa","mungkin","barangkali"],obligation:["harus","wajib","sebaiknya","perlu"],permission:["boleh","diizinkan","izin"]},
 vi:{possibility:["có thể","có lẽ","khả năng"],obligation:["phải","cần","nên","bắt buộc"],permission:["được phép","cho phép","được"]},
 el:{possibility:["μπορεί","ίσως","πιθανόν"],obligation:["πρέπει","οφείλει","χρειάζεται"],permission:["επιτρέπεται","μπορεί","άδεια"]},
 he:{possibility:["יכול","יכולה","אולי","ייתכן"],obligation:["חייב","חייבת","צריך","צריכה"],permission:["מותר","רשאי","רשאית"]},
 uk:{possibility:["може","можливо","мабуть"],obligation:["повинен","повинна","треба","мусить"],permission:["можна","дозволено","має право"]},
 ro:{possibility:["poate","posibil","poate că"],obligation:["trebuie","ar trebui","necesar"],permission:["are voie","permis","poate"]},
 cs:{possibility:["může","možná","snad"],obligation:["musí","měl by","měla by","je třeba"],permission:["smí","smět","dovoleno"]},
 th:{possibility:["อาจ","สามารถ","เป็นไปได้"],obligation:["ต้อง","ควร","จำเป็น"],permission:["อนุญาต","ได้รับอนุญาต","ได้"]},
 da:{possibility:["kan","måske","muligvis"],obligation:["skal","må","bør","nødvendig"],permission:["må","må gerne","tilladt"]},
 no:{possibility:["kan","kanskje","muligens"],obligation:["må","skal","bør","nødvendig"],permission:["får","har lov","tillatt"]},
 ta:{possibility:["முடியும்","கூடும்","ஒருவேளை"],obligation:["வேண்டும்","அவசியம்","கட்டாயம்"],permission:["அனுமதி","அனுமதிக்கப்படுகிறது"]}
});
const LETTER_OR_MARK=/[\p{L}\p{M}\p{N}]/u;
const NON_MODAL_HOMOGRAPH_RISK:Readonly<Record<string,ReadonlySet<string>>>=Object.freeze({en:new Set(["can","may","must"])});
function wordLike(value:string|undefined):boolean{return !!value&&LETTER_OR_MARK.test(value);}
function normalize(value:string):string{return value.normalize("NFC").toLocaleLowerCase("und");}
function bounds(text:string,start:number,end:number):{start:number;end:number}{
 const stops=new Set([".","!","?","。","！","？","؟","؛","۔","।","॥","…","\n","\r"]);
 let left=0,right=text.length;
 for(let i=start-1;i>=0;i--){if(stops.has(text.charAt(i))){left=i+1;break;}}
 for(let i=end;i<text.length;i++){if(stops.has(text.charAt(i))){right=i;break;}}
 while(left<right&&/\s/u.test(text.charAt(left)))left++;
 while(right>left&&/\s/u.test(text.charAt(right-1)))right--;
 return {start:left,end:right};
}
function codePointBefore(text:string,index:number):string|undefined{
 if(index<=0)return undefined;
 let start=index-1;const last=text.charCodeAt(start);
 if(last>=0xdc00&&last<=0xdfff&&start>0){const previous=text.charCodeAt(start-1);if(previous>=0xd800&&previous<=0xdbff)start--;}
 return text.slice(start,index);
}
function codePointAt(text:string,index:number):string|undefined{
 if(index<0||index>=text.length)return undefined;
 const point=text.codePointAt(index);return point===undefined?undefined:String.fromCodePoint(point);
}
function occurrences(text:string,form:string,language:Exclude<EngineLanguage,"und">):number[]{
 const suffix=form.startsWith("-"),needle=suffix?form.slice(1):form;
 const escaped=needle.replace(/[|\\{}()[\]^$+*.?]/g,"\\$&");
 const re=new RegExp(escaped,"giu"),out:number[]=[];
 let match:RegExpExecArray|null;
 const inside=["zh","ja","th","ko"].includes(language);
 while((match=re.exec(text))!==null){
  const start=match.index,end=start+match[0].length;
  const before=codePointBefore(text,start),after=codePointAt(text,end);
  const first=codePointAt(match[0],0),last=codePointBefore(match[0],match[0].length);
  const validSuffix=suffix&&language==="tr"&&wordLike(before)&&!wordLike(after);
  if(validSuffix||(!suffix&&(inside||((!wordLike(first)||!wordLike(before))&&(!wordLike(last)||!wordLike(after))))))out.push(start);
 }
 return out;
}
/** Detecta pistas léxicas modales; no determina fuerza, alcance ni lectura contextual. */
export function scanMultilingualModalityCandidates(snapshot:DocumentSnapshot):MultilingualModalityScanReport{
 if(!snapshot||typeof snapshot.text!=="string"||
  typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||snapshot.projectId!==snapshot.projectId.trim()||snapshot.projectId.length>256||
  typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||snapshot.documentId!==snapshot.documentId.trim()||snapshot.documentId.length>256||
  !Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)throw new TypeError("Snapshot documental inválido.");
 if(snapshot.text.length>2_000_000)throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
 if(typeof snapshot.language!=="string"||!Object.hasOwn(LEXICON,snapshot.language))throw new RangeError("El detector requiere uno de los 30 idiomas objetivo.");
 const language=snapshot.language as Exclude<EngineLanguage,"und">,found:Omit<ModalityCandidate,"categoryAmbiguity"|"lexicalContextRisk">[]=[];
 for(const kind of ["possibility","obligation","permission"] as const){
  const forms=[...LEXICON[language][kind]].sort((a,b)=>b.length-a.length||a.localeCompare(b));
  for(const form of forms)for(const start of occurrences(snapshot.text,form,language)){
   const matchedForm=form.startsWith("-")?form.slice(1):form;
   const end=start+matchedForm.length,excerpt=snapshot.text.slice(start,end);
   if(normalize(excerpt)!==normalize(matchedForm))continue;
   const before=codePointBefore(snapshot.text,start);
   const after=codePointAt(snapshot.text,end);
   const matchContext=(form.startsWith("-")&&language==="tr")||(!wordLike(before)&&!wordLike(after))?"word-boundary-or-prefix" as const:"word-internal-context-required" as const;
   const evidence:TextEvidence=Object.freeze({projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end,excerpt});
   const segment=bounds(snapshot.text,start,end);
   const contextEvidence:TextEvidence=Object.freeze({projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start:segment.start,end:segment.end,excerpt:snapshot.text.slice(segment.start,segment.end)});
   found.push(Object.freeze({candidateId:language+":"+kind+":"+start+":"+end,language,kind,lexeme:excerpt,normalizedLexeme:normalize(matchedForm),evidence,contextEvidence,cueMorphology:form.startsWith("-")?"suffix-form" as const:"lexical-form" as const,matchContext,status:"lexical-candidate",warning:"La forma puede expresar otras funciones o depender de la construcción; requiere análisis contextual y revisión."}));
  }
 }
 // Una expresión léxica más larga prevalece sobre cualquier candidato
 // completamente contenido en su tramo, incluso si comienza más tarde:
 // p. ej., "peut-être" / "peut" y tailandés "ได้รับอนุญาต" / "อนุญาต".
 const longestFirst=found.filter(candidate=>!found.some(other=>
  other.evidence.start<=candidate.evidence.start&&
  other.evidence.end>=candidate.evidence.end&&
  (other.evidence.start<candidate.evidence.start||other.evidence.end>candidate.evidence.end)
 ));
 found.length=0;found.push(...longestFirst);
 found.sort((a,b)=>a.evidence.start-b.evidence.start||a.evidence.end-b.evidence.end||a.kind.localeCompare(b.kind));
 const classified=found.map(candidate=>{const sameSpan=found.filter(other=>other.evidence.start===candidate.evidence.start&&other.evidence.end===candidate.evidence.end);const kinds=new Set(sameSpan.map(x=>x.kind));return Object.freeze({...candidate,categoryAmbiguity:kinds.size>1?"cross-category-ambiguous" as const:"single-category-lexical-cue" as const,lexicalContextRisk:(NON_MODAL_HOMOGRAPH_RISK[language]?.has(candidate.normalizedLexeme)??false)?"known-nonmodal-homograph-possible" as const:"no-specific-homograph-flag" as const});});
 const counts=Object.freeze({candidates:classified.length,possibility:classified.filter(x=>x.kind==="possibility").length,obligation:classified.filter(x=>x.kind==="obligation").length,permission:classified.filter(x=>x.kind==="permission").length});
 return Object.freeze({version:MULTILINGUAL_MODALITY_CANDIDATES_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language,candidates:Object.freeze(classified),counts,
 limitations:Object.freeze(["Inventario léxico inicial y explícito; no constituye gramática exhaustiva ni cubre dialectos.",
 "Las categorías son etiquetas de búsqueda, no interpretaciones: una misma forma puede aparecer en más de una categoría o tener otros usos.",
 "No resuelve alcance, fuerza modal, negación modal, tiempo, aspecto, evidencialidad, ironía ni dependencia sintáctica.",
 "La búsqueda de sufijos turcos es una regla superficial de final de palabra para -abilir/-ebilir y -malı/-meli; no segmenta la morfología ni valida la raíz, armonía vocálica o función contextual.",
 "Conserva offsets UTF-16 y segmento ortográfico local; abreviaturas y puntuación no estándar pueden afectar la segmentación.",
 "Las coincidencias modales adyacentes a letras/marcas/números se etiquetan word-internal-context-required; la coincidencia no confirma función modal, especialmente en escrituras sin separación regular.",
 "Cobertura de códigos significa inventario inicial, no comprensión lingüística validada."])});
}
