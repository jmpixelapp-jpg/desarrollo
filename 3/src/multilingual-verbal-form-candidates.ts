import type {DocumentSnapshot,EngineLanguage,TextEvidence} from "./contracts.js";

export const MULTILINGUAL_VERBAL_FORM_CANDIDATES_VERSION="0.1.0" as const;
export const MAX_VERBAL_FORM_SCAN_UNITS=2_000_000;
export const MAX_VERBAL_FORM_CANDIDATES=100_000;
export const MAX_VERBAL_CONTEXT_UNITS=512;
export type VerbalFormClass="copula"|"auxiliary"|"lexical-verb";
type Language=Exclude<EngineLanguage,"und">;
export interface VerbalFormCandidate {readonly candidateId:string;readonly language:Language;readonly formClass:VerbalFormClass;readonly lexeme:string;readonly evidence:TextEvidence;readonly contextEvidence:TextEvidence;readonly contextEvidenceTruncated:boolean;readonly status:"surface-form-candidate-not-predicate";}
export interface VerbalFormScanReport {readonly version:typeof MULTILINGUAL_VERBAL_FORM_CANDIDATES_VERSION;readonly projectId:string;readonly documentId:string;readonly revision:number;readonly language:Language;readonly candidates:readonly VerbalFormCandidate[];readonly counts:Readonly<{total:number;copula:number;auxiliary:number;lexicalVerb:number;lexiconForms:number}>;readonly limitations:readonly string[];}
type Inventory=Readonly<Record<VerbalFormClass,readonly string[]>>;
const LEXICON:Readonly<Record<Language,Inventory>>={
en:{copula:["am","is","are","was","were","be","been","being"],auxiliary:["have","has","had","do","does","did","will","would","shall","should","can","could","may","might","must"],"lexical-verb":["go","went","gone","come","came","see","saw","seen","make","made","know","knew","known","think","thought","write","wrote","written"]},
zh:{copula:["是","为"],auxiliary:["会","能","可以","应该","必须","要"],"lexical-verb":["去","来","看","说","做","知道","认为","写","读"]},
es:{copula:["soy","eres","es","somos","son","era","eran","fue","fueron","ser","estar","está","están","estaba","estaban"],auxiliary:["haber","he","has","ha","hemos","han","había","habían","poder","puede","pueden","deber","debe","deben"],"lexical-verb":["ir","voy","va","van","fui","venir","viene","ver","ve","ven","hacer","hace","hacen","decir","dice","saber","sabe","conocer","conoce","escribir","escribe"]},
fr:{copula:["suis","es","est","sommes","êtes","sont","était","étaient","être"],auxiliary:["avoir","ai","as","a","avons","ont","peut","peuvent","doit","doivent","vouloir","pouvoir"],"lexical-verb":["aller","vais","va","vont","venir","vient","voir","voit","faire","fait","dire","dit","savoir","sait","écrire","écrit"]},
de:{copula:["bin","bist","ist","sind","seid","war","waren","sein"],auxiliary:["haben","habe","hat","haben","hatte","werden","wird","wurde","kann","muss","soll"],"lexical-verb":["gehen","geht","ging","kommen","kommt","sehen","sieht","machen","macht","sagen","sagt","wissen","weiß","schreiben","schreibt"]},
ru:{copula:["есть","был","была","были","быть"],auxiliary:["мочь","может","мог","должен","должна","будет","будут"],"lexical-verb":["идти","идёт","шел","пришел","видеть","видит","делать","делает","сказать","говорит","знать","знает","писать","пишет"]},
ja:{copula:["です","だ","である","でした"],auxiliary:["ます","ました","ない","たい","できる","られる"],"lexical-verb":["行く","行き","来る","見る","見た","する","した","言う","知る","書く","読む"]},
pt:{copula:["sou","és","é","somos","são","era","eram","foi","foram","ser","estar","está","estão","estava"],auxiliary:["ter","tenho","tem","temos","têm","haver","pode","podem","deve","devem"],"lexical-verb":["ir","vou","vai","vão","fui","vir","vem","ver","vê","fazer","faz","dizer","diz","saber","sabe","escrever","escreve"]},
it:{copula:["sono","sei","è","siamo","siete","era","erano","essere","stato"],auxiliary:["avere","ho","hai","ha","abbiamo","hanno","potere","può","dovere","deve"],"lexical-verb":["andare","vado","va","venire","viene","vedere","vede","fare","fa","dire","dice","sapere","sa","scrivere","scrive"]},
ar:{copula:["كان","كانت","يكون","تكون"],auxiliary:["قد","يمكن","يجب","ينبغي","سوف"],"lexical-verb":["ذهب","يذهب","جاء","يأتي","رأى","يرى","فعل","يفعل","قال","يقول","عرف","يعرف","كتب","يكتب"]},
ko:{copula:["이다","입니다","였다","예요"],auxiliary:["있다","없다","수 있다","해야 한다","싶다"],"lexical-verb":["가다","간다","오다","온다","보다","본다","하다","한다","말하다","안다","쓰다","읽다"]},
nl:{copula:["ben","bent","is","zijn","was","waren"],auxiliary:["heb","hebt","heeft","hebben","wordt","worden","kan","moet","zal"],"lexical-verb":["gaan","ga","gaat","komen","komt","zien","ziet","maken","maakt","zeggen","zegt","weten","weet","schrijven","schrijft"]},
hi:{copula:["हूँ","है","हैं","था","थी","थे","होना"],auxiliary:["सकता","सकती","चाहिए","होगा","होगी"],"lexical-verb":["जाना","जाता","जाती","आना","आता","देखना","देखता","करना","करता","कहना","कहता","जानना","लिखना","पढ़ना"]},
bn:{copula:["হয়","হয়েছে","ছিল","আছে"],auxiliary:["পারে","উচিত","হবে","হতে"],"lexical-verb":["যাওয়া","যায়","আসে","আসা","দেখে","দেখা","করে","করা","বলে","বলা","জানে","লেখে","পড়ে"]},
ur:{copula:["ہے","ہیں","تھا","تھی","تھے","ہونا"],auxiliary:["سکتا","سکتی","چاہیے","ہوگا"],"lexical-verb":["جانا","جاتا","آنا","آتا","دیکھنا","دیکھتا","کرنا","کرتا","کہنا","کہتا","جاننا","لکھنا","پڑھنا"]},
tr:{copula:["-dır","-dir","-dur","-dür","idi","ise"],auxiliary:["olabilir","gerekir","zorunda"],"lexical-verb":["gitmek","gider","geldi","gelmek","görmek","görür","yapmak","yapar","demek","der","bilmek","bilir","yazmak","yazar"]},
pl:{copula:["jestem","jesteś","jest","jesteśmy","są","był","była","być"],auxiliary:["mieć","mam","ma","może","musi","powinien"],"lexical-verb":["iść","idzie","przyjść","przychodzi","widzieć","widzi","robić","robi","mówić","mówi","wiedzieć","wie","pisać","pisze"]},
sv:{copula:["är","var","vara","blir"],auxiliary:["har","hade","kan","kunde","måste","ska","bör"],"lexical-verb":["gå","går","komma","kommer","se","ser","göra","gör","säga","säger","veta","vet","skriva","skriver"]},
fa:{copula:["است","هست","بود","بودند"],auxiliary:["می‌تواند","باید","خواهد"],"lexical-verb":["رفتن","می‌رود","آمدن","می‌آید","دیدن","می‌بیند","کردن","می‌کند","گفتن","می‌گوید","دانستن","نوشتن"]},
id:{copula:["adalah","ialah"],auxiliary:["bisa","dapat","harus","akan","telah","sedang"],"lexical-verb":["pergi","datang","melihat","lihat","membuat","buat","berkata","tahu","menulis","membaca"]},
vi:{copula:["là","thì"],auxiliary:["có thể","phải","đã","đang","sẽ","nên"],"lexical-verb":["đi","đến","đến","thấy","xem","làm","nói","biết","viết","đọc"]},
el:{copula:["είμαι","είσαι","είναι","ήταν","είμαστε"],auxiliary:["έχω","έχει","μπορεί","πρέπει","θα"],"lexical-verb":["πηγαίνω","πάω","έρχομαι","βλέπω","κάνω","λέω","ξέρω","γράφω","διαβάζω"]},
he:{copula:["הוא","היא","הם","הייתי","היה","היו"],auxiliary:["יכול","יכולה","צריך","צריכה","אפשר"],"lexical-verb":["הלך","הולך","בא","רואה","עשה","עושה","אמר","אומר","ידע","יודע","כתב","כותב"]},
uk:{copula:["є","був","була","були","бути"],auxiliary:["може","повинен","повинна","треба","буде"],"lexical-verb":["йти","іде","прийти","бачити","бачить","робити","робить","казати","каже","знати","знає","писати","пише"]},
ro:{copula:["sunt","ești","este","suntem","sunt","era","a fi"],auxiliary:["am","ai","are","au","poate","trebuie","va"],"lexical-verb":["merge","merg","vine","veni","vede","vedea","face","fac","spune","știe","scrie","citește"]},
cs:{copula:["jsem","jsi","je","jsme","jsou","byl","byla","být"],auxiliary:["mám","má","může","musí","bude"],"lexical-verb":["jít","jde","přijít","vidět","vidí","dělat","dělá","říkat","říká","vědět","ví","psát","píše"]},
th:{copula:["เป็น","คือ","อยู่"],auxiliary:["ได้","ต้อง","สามารถ","จะ","กำลัง"],"lexical-verb":["ไป","มา","เห็น","ดู","ทำ","พูด","รู้","เขียน","อ่าน"]},
da:{copula:["er","var","være","bliver"],auxiliary:["har","havde","kan","kunne","skal","må","vil"],"lexical-verb":["gå","går","komme","kommer","se","ser","gøre","gør","sige","siger","vide","ved","skrive","skriver"]},
no:{copula:["er","var","være","blir"],auxiliary:["har","hadde","kan","kunne","skal","må","vil"],"lexical-verb":["gå","går","komme","kommer","se","ser","gjøre","gjør","si","sier","vite","vet","skrive","skriver"]},
ta:{copula:["இரு","உள்ளது","ஆகும்"],auxiliary:["முடியும்","வேண்டும்","கூடும்"],"lexical-verb":["செல்","சென்றார்","வா","வரு","பார்","பார்க்க","செய்","செய்து","சொல்","அறி","எழுது","படி"]}
};
const INSIDE=new Set<Language>(["zh","ja","th"]);
const LETTER=/[\p{L}\p{M}\p{N}_]/u;
function codePointBefore(text:string,index:number):string|undefined{
 if(index<=0)return undefined;
 const last=text.charCodeAt(index-1);
 if(last>=0xdc00&&last<=0xdfff&&index>=2){const prior=text.charCodeAt(index-2);if(prior>=0xd800&&prior<=0xdbff)return text.slice(index-2,index);}
 return text.slice(index-1,index);
}
function codePointAt(text:string,index:number):string|undefined{
 if(index>=text.length)return undefined;
 const point=text.codePointAt(index);return point===undefined?undefined:String.fromCodePoint(point);
}
function ev(s:DocumentSnapshot,start:number,end:number):TextEvidence{return Object.freeze({projectId:s.projectId,documentId:s.documentId,revision:s.revision,start,end,excerpt:s.text.slice(start,end)});}
function escaped(v:string):string{return v.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");}
function scanOccurrences(text:string,forms:readonly string[],language:Language,maxResults:number):readonly {start:number;form:string}[]{
 const alternatives=[...new Set(forms)].sort((a,b)=>b.length-a.length||(a<b?-1:a>b?1:0));
 if(alternatives.length===0)return [];
 // One global pass per grammatical class instead of one full-text scan per lexicon entry.
 // Lookahead preserves overlapping start positions; longest alternative wins at the same start.
 const re=new RegExp("(?=("+alternatives.map(escaped).join("|")+"))","giu");
 const out:{start:number;form:string}[]=[];let m:RegExpExecArray|null;
 while((m=re.exec(text))!==null){
  const form=m[1]!,start=m.index,end=start+form.length;
  // A lookahead consumes zero units; advance one full code point to guarantee progress while retaining overlapping starts.
  re.lastIndex=start+(codePointAt(text,start)?.length??1);
  if(INSIDE.has(language)){out.push({start,form});if(out.length>maxResults)throw new RangeError("El texto supera el límite de 100.000 candidatos verbales.");continue;}
  const before=codePointBefore(text,start),after=codePointAt(text,end);
  if((!before||!LETTER.test(before))&&(!after||!LETTER.test(after))){out.push({start,form});if(out.length>maxResults)throw new RangeError("El texto supera el límite de 100.000 candidatos verbales.");}
 }
 return out;
}
/** Finds listed surface forms only; a match is not a grammatical predicate. */
export function scanMultilingualVerbalFormCandidates(snapshot:DocumentSnapshot):VerbalFormScanReport{
 if(!snapshot||typeof snapshot.text!=="string"||typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||!Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)throw new TypeError("Snapshot inválido.");
 if(snapshot.text.length>MAX_VERBAL_FORM_SCAN_UNITS)throw new RangeError("El texto supera el límite de 2.000.000 unidades UTF-16.");
 const language=snapshot.language as Language,inventory=LEXICON[language];if(!inventory)throw new RangeError("Idioma no incluido en el inventario de 30 códigos.");
 const candidates:VerbalFormCandidate[]=[];let lexiconForms=0;
 for(const formClass of ["copula","auxiliary","lexical-verb"] as const){
  const forms=[...new Set(inventory[formClass])];lexiconForms+=forms.length;
  for(const {start,form} of scanOccurrences(snapshot.text,forms,language,MAX_VERBAL_FORM_CANDIDATES-candidates.length)){const end=start+form.length;
   let left=start,right=end;while(left>0&&!/[.!?。！？؟\n\r\u2028\u2029]/u.test(snapshot.text[left-1]!))left--;while(right<snapshot.text.length&&!/[.!?。！？؟\n\r\u2028\u2029]/u.test(snapshot.text[right]!))right++;
   while(left<right&&/\s/u.test(snapshot.text[left]!))left++;while(right>left&&/\s/u.test(snapshot.text[right-1]!))right--;
   const sentenceLeft=left,sentenceRight=right;
   if(right-left>MAX_VERBAL_CONTEXT_UNITS){
    left=Math.max(left,start-Math.floor((MAX_VERBAL_CONTEXT_UNITS-(end-start))/2));
    right=Math.min(right,left+MAX_VERBAL_CONTEXT_UNITS);
    if(right<end){right=end;left=Math.max(sentenceLeft,right-MAX_VERBAL_CONTEXT_UNITS);}
    // Exclude a partial code point if a context cap lands inside a surrogate pair.
    // Moving inward preserves the strict 512 UTF-16-unit bound.
    if(left>sentenceLeft&&/^[\uDC00-\uDFFF]$/u.test(snapshot.text[left]!))left++;
    if(right<sentenceRight&&right>0&&/^[\uD800-\uDBFF]$/u.test(snapshot.text[right-1]!))right--;
    if(right-left>MAX_VERBAL_CONTEXT_UNITS)right=left+MAX_VERBAL_CONTEXT_UNITS;
    if(right<sentenceRight&&right>0&&/^[\uD800-\uDBFF]$/u.test(snapshot.text[right-1]!))right--;
   }
   candidates.push(Object.freeze({candidateId:language+":"+formClass+":"+start+":"+end,language,formClass,lexeme:snapshot.text.slice(start,end),evidence:ev(snapshot,start,end),contextEvidence:ev(snapshot,left,right),contextEvidenceTruncated:left>sentenceLeft||right<sentenceRight,status:"surface-form-candidate-not-predicate"}));
  }
 }
 candidates.sort((a,b)=>a.evidence.start-b.evidence.start||a.evidence.end-b.evidence.end||(a.formClass<b.formClass?-1:a.formClass>b.formClass?1:0));
 return Object.freeze({version:MULTILINGUAL_VERBAL_FORM_CANDIDATES_VERSION,projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language,candidates:Object.freeze(candidates),
  counts:Object.freeze({total:candidates.length,copula:candidates.filter(c=>c.formClass==="copula").length,auxiliary:candidates.filter(c=>c.formClass==="auxiliary").length,lexicalVerb:candidates.filter(c=>c.formClass==="lexical-verb").length,lexiconForms}),
  limitations:Object.freeze(["Inventario superficial inicial, incompleto y no validado por hablantes ni corpus humanos.",
   "Una forma puede ser verbo, auxiliar, cópula, homógrafo, sustantivo, adjetivo u otra categoría según idioma y contexto.",
   "No identifica flexión productiva, lema, tiempo, aspecto, modo, voz, concordancia, límites de palabra fiables ni predicados.",
   "Las etiquetas copula, auxiliary y lexical-verb clasifican entradas del inventario, no el uso contextual de cada coincidencia.",
   "En escrituras sin separación por espacios se buscan subcadenas y pueden aparecer coincidencias dentro de otras unidades.",
   "Los offsets y extractos son UTF-16 y se copian literalmente del snapshot.",
   "La salida se limita a 100.000 candidatos por análisis para acotar el consumo de memoria.",
   "Cada fragmento contextual se limita a 512 unidades UTF-16; contextEvidenceTruncated indica si se recortó la oración.",
   "Los 30 inventarios no equivalen a comprensión lingüística validada en 30 idiomas."])});
}
