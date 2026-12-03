import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";

export const MULTILINGUAL_NEGATION_CANDIDATES_VERSION = "0.1.0" as const;
export const MAX_NEGATION_SCAN_UNITS = 2_000_000;
export interface NegationLexeme { readonly form: string; readonly normalized: string; readonly language: Exclude<EngineLanguage,"und">; }
export interface NegationCandidate { readonly candidateId:string; readonly language:Exclude<EngineLanguage,"und">; readonly lexeme:string; readonly normalizedLexeme:string; readonly evidence:TextEvidence; readonly contextEvidence:TextEvidence; readonly status:"lexical-candidate"; readonly contextSignal:"sentence-initial-discourse-marker-possible"|"propositional-context-unresolved"; readonly matchContext:"word-boundary-or-prefix"|"word-internal-context-required"; readonly warning:string; }
export interface MultilingualNegationScanReport { readonly version:typeof MULTILINGUAL_NEGATION_CANDIDATES_VERSION; readonly projectId:string; readonly documentId:string; readonly revision:number; readonly language:EngineLanguage; readonly candidates:readonly NegationCandidate[]; readonly counts:Readonly<{candidates:number;distinctForms:number}>; readonly limitations:readonly string[]; }

const LEXICON:Readonly<Record<Exclude<EngineLanguage,"und">,readonly string[]>> = Object.freeze({
en:["not","no","never","neither","nor","n't","n’t"], zh:["不","没","沒有","没有","未","无","無","别","別"],
es:["no","nunca","jamás","jamas","tampoco","nadie","ningún","ningun","ninguna","ninguno"],
fr:["ne","n'","n’","pas","jamais","aucun","aucune","personne","rien"], de:["nicht","kein","keine","keiner","keines","nie","niemals","nichts"],
ru:["не","ни","нет","никогда","ничего","никто"], ja:["ない","ません","ぬ","ず","ないで","なく","ではない","じゃない"],
pt:["não","nao","nunca","jamais","tampouco","ninguém","ninguem","nenhum","nenhuma"],
it:["non","mai","nessuno","nessuna","niente","neanche"], ar:["لا","لم","لن","ليس","ليست","ما"],
ko:["안","못","없","아니","않","않다"], nl:["niet","geen","nooit","niemand","niets"],
hi:["नहीं","नही","मत","न","कभी नहीं"], bn:["না","নয়","নয়","নেই","কখনোই না"],
ur:["نہیں","نہ","مت","ہرگز"], tr:["değil","degil","yok","hiç","hic","asla"],
pl:["nie","nigdy","żaden","zaden","żadna","żadne","nikt","nic"], sv:["inte","ingen","inget","aldrig","nej"],
fa:["نه","نمی","نیست","نیستم","نیستی","هرگز"], id:["tidak","bukan","belum","jangan","tak"],
vi:["không","chẳng","chưa","đừng","không có"], el:["δεν","μη","μην","όχι","κανείς","τίποτα"],
he:["לא","אין","אל","בלי","לעולם לא"], uk:["не","ні","нема","ніколи","ніхто","нічого"],
ro:["nu","nici","nimeni","nimic","niciodată","niciodata"], cs:["ne","nikdo","nic","žádný","žádná","nikdy"],
th:["ไม่","ไม่มี","มิ","อย่า","หาไม่"], da:["ikke","ingen","intet","aldrig","nej"],
no:["ikke","ingen","ingenting","aldri","nei"], ta:["இல்லை","இல்","மாட்டா","வேண்டாம்","அல்ல"]
});
const LETTER_OR_MARK=/[\p{L}\p{M}\p{N}]/u;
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
function isWordLike(c:string|undefined):boolean{return !!c&&LETTER_OR_MARK.test(c);}
function normalize(value:string):string{return value.normalize("NFC").toLocaleLowerCase("und");}
function sentenceBounds(text:string,start:number,end:number):{start:number;end:number}{
 const boundaries=new Set([".","!","?","。","！","？","؟","؛","۔","।","॥","…","\n","\r"]);
 let left=0,right=text.length;
 for(let i=start-1;i>=0;i--){if(boundaries.has(text.charAt(i))){left=i+1;break;}}
 for(let i=end;i<text.length;i++){if(boundaries.has(text.charAt(i))){right=i;break;}}
 while(left<right&&/\s/u.test(text.charAt(left)))left++;
 while(right>left&&/\s/u.test(text.charAt(right-1)))right--;
 return {start:left,end:right};
}
function findMatches(text:string,form:string,allowInsideWord=false,allowWordPrefix=false):number[]{
 const escaped=form.replace(/[|\\{}()[\]^$+*.?]/g,"\\$&");
 const expression=new RegExp(escaped,"giu"),out:number[]=[];
 let match:RegExpExecArray|null;
 while((match=expression.exec(text))!==null){
  const at=match.index,end=at+match[0].length;
  const before=codePointBefore(text,at);
  const after=codePointAt(text,end);
  const first=codePointAt(match[0],0),last=codePointBefore(match[0],match[0].length);
  const wholeWordOrBoundary=(!isWordLike(first)||!isWordLike(before))&&(!isWordLike(last)||!isWordLike(after));
  const wordPrefix=allowWordPrefix&&(!isWordLike(first)||!isWordLike(before))&&isWordLike(last)&&isWordLike(after);
  if(allowInsideWord||wholeWordOrBoundary||wordPrefix)out.push(at);
  if(match[0].length===0)expression.lastIndex++;
 }
 return out;
}
/** Encuentra formas de negación escritas; cada resultado es candidato léxico, no interpretación. */
export function scanMultilingualNegationCandidates(snapshot:DocumentSnapshot):MultilingualNegationScanReport{
 if(!snapshot||typeof snapshot.text!=="string"||
  typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||snapshot.projectId!==snapshot.projectId.trim()||snapshot.projectId.length>256||
  typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||snapshot.documentId!==snapshot.documentId.trim()||snapshot.documentId.length>256||
  !Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)throw new TypeError("Snapshot documental inválido.");
 if(snapshot.text.length>MAX_NEGATION_SCAN_UNITS)throw new RangeError("El texto supera el límite de escaneo de negación.");
 if(typeof snapshot.language!=="string"||!Object.hasOwn(LEXICON,snapshot.language))throw new RangeError("El detector requiere uno de los 30 idiomas objetivo.");
 const language=snapshot.language as Exclude<EngineLanguage,"und">,found:NegationCandidate[]=[];
 const forms=[...LEXICON[language]].sort((a,b)=>b.length-a.length||a.localeCompare(b));
 const occupied=new Set<number>();
 for(const form of forms){
  for(const normalizedAt of findMatches(snapshot.text,form,["zh","ja","th"].includes(language)||(language==="en"&&(form==="n't"||form==="n’t")),(language==="cs"&&form==="ne")||(language==="ko"&&form==="않")||(language==="fr"&&(form==="n'"||form==="n’")))){
   const start=normalizedAt,end=start+form.length;
   // La secuencia francesa n'importe / n’importe no es el clítico negativo ne.
   // Se excluye solo esa construcción ortográfica conocida; otras formas n' siguen
   // siendo candidatas léxicas y requieren análisis contextual.
   if(language==="fr"&&(form==="n'"||form==="n’")){
    const tail=snapshot.text.slice(end);
    if(/^importe\s+(?:quoi|qui|où|ou|comment|quand|lequel|laquelle|lesquels|lesquelles|quel(?:le|s)?)(?=$|[^\p{L}\p{M}\p{N}])/iu.test(tail))continue;
   }
   let overlaps=false;
   for(let i=start;i<end;i++){if(occupied.has(i)){overlaps=true;break;}}
   if(overlaps)continue;
   const excerpt=snapshot.text.slice(start,end);
   if(normalize(excerpt)!==normalize(form))continue;
   for(let i=start;i<end;i++)occupied.add(i);
   const evidence:TextEvidence=Object.freeze({projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start,end,excerpt});
   const bounds=sentenceBounds(snapshot.text,start,end);
   const contextEvidence:TextEvidence=Object.freeze({projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,start:bounds.start,end:bounds.end,excerpt:snapshot.text.slice(bounds.start,bounds.end)});
   const afterCue=snapshot.text.slice(end,bounds.end);
   const sentenceInitial=contextEvidence.start===start;
   const discoursePunctuation=/^\s*[,;:!?¡¿、，。]/u.test(afterCue);
   const knownConcessiveConnector=sentenceInitial&&((language==="es"&&form==="no"&&/^\s+obstante\b/iu.test(afterCue))||(language==="pt"&&(form==="não"||form==="nao")&&/^\s+obstante\b/iu.test(afterCue)));
   const contextSignal=sentenceInitial&&(discoursePunctuation||knownConcessiveConnector)?"sentence-initial-discourse-marker-possible" as const:"propositional-context-unresolved" as const;
   const before=codePointBefore(snapshot.text,start),after=codePointAt(snapshot.text,end);
   const isDeclaredPrefix=(language==="cs"&&form==="ne")||(language==="ko"&&form==="않")||(language==="fr"&&(form==="n'"||form==="n’"));
   const matchContext=(isDeclaredPrefix&&!isWordLike(before)&&isWordLike(after))||(!isWordLike(before)&&!isWordLike(after))?"word-boundary-or-prefix" as const:"word-internal-context-required" as const;
   found.push(Object.freeze({candidateId:language+":"+start+":"+end,language,lexeme:excerpt,normalizedLexeme:normalize(form),evidence,contextEvidence,status:"lexical-candidate",contextSignal,matchContext,warning:"La forma puede tener usos no negativos o alcance dependiente del contexto; requiere análisis y revisión."}));
  }
 }
 found.sort((a,b)=>a.evidence.start-b.evidence.start||a.evidence.end-b.evidence.end);
 return Object.freeze({version:MULTILINGUAL_NEGATION_CANDIDATES_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language,candidates:Object.freeze(found),
  counts:Object.freeze({candidates:found.length,distinctForms:new Set(found.map(x=>x.normalizedLexeme)).size}),
  limitations:Object.freeze(["Léxico inicial original y explícito; no es un inventario exhaustivo ni una gramática completa de ningún idioma.",
   "La coincidencia superficial puede producir falsos positivos, especialmente con formas ambiguas, clíticos y homógrafos.",
   "Las coincidencias internas de palabra en chino, japonés y tailandés se etiquetan word-internal-context-required; requieren contexto léxico y revisión, no son negaciones confirmadas.",
   "Una pista al inicio de segmento seguida de puntuación se marca solo como posible marcador discursivo; la puntuación no decide si niega una proposición.",
   "No detecta automáticamente negación morfológica productiva, alcance, doble negación, litotes, ironía ni negación implícita.",
   "No segmenta ni traduce; conserva offsets UTF-16 del snapshot.",
   "Solo informa lexical-candidate: no eleva candidatos a supported ni determina el valor de verdad de una proposición.",
   "Cobertura de códigos significa que existe un pequeño inventario inicial, no que el idioma esté comprendido o validado."])});
}
