import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { segmentMultilingualSentenceUnits, type MultilingualSentenceSegmentationReport } from "./multilingual-sentence-units.js";

export const MULTILINGUAL_PRONOUN_REFERENCE_VERSION = "0.1.0" as const;
export const MAX_PRONOUN_REFERENCE_CANDIDATES = 100_000;
type Language = Exclude<EngineLanguage, "und">;
export type PronounReferenceKind = "personal" | "demonstrative" | "relative" | "possessive" | "reflexive" | "interrogative" | "indefinite";

export interface PronounReferenceCandidate {
  readonly candidateId: string;
  readonly language: Language;
  readonly kind: PronounReferenceKind;
  readonly lexeme: string;
  readonly evidence: TextEvidence;
  readonly contextEvidence: TextEvidence;
  readonly matchContext: "word-boundary" | "word-internal-context-required";
  readonly status: "reference-form-candidate-antecedent-unresolved";
}
export interface MultilingualPronounReferenceReport {
  readonly version: typeof MULTILINGUAL_PRONOUN_REFERENCE_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Language;
  readonly candidates: readonly PronounReferenceCandidate[];
  readonly counts: Readonly<Record<PronounReferenceKind, number> & {total:number; distinctForms:number}>;
  readonly limitations: readonly string[];
}

const KINDS: readonly PronounReferenceKind[] = [
  "personal","demonstrative","relative","possessive","reflexive","interrogative","indefinite"
];
function list(value: string): readonly string[] { return value.split(",").filter(Boolean); }
function profile(p:string,d:string,r:string,s:string,x:string,q:string,i:string): readonly {kind:PronounReferenceKind;forms:readonly string[]}[] {
  return Object.freeze([
    {kind:"personal",forms:list(p)},{kind:"demonstrative",forms:list(d)},{kind:"relative",forms:list(r)},
    {kind:"possessive",forms:list(s)},{kind:"reflexive",forms:list(x)},{kind:"interrogative",forms:list(q)},
    {kind:"indefinite",forms:list(i)}
  ]);
}
const LEXICON: Readonly<Record<Language, readonly {kind:PronounReferenceKind;forms:readonly string[]}[]>> = Object.freeze({
  en: profile("I,me,you,he,him,she,her,it,we,us,they,them","this,that,these,those","who,whom,whose,which","my,mine,your,yours,his,hers,its,our,ours,their,theirs","myself,yourself,himself,herself,itself,ourselves,themselves","who,whom,whose,what,which","someone,somebody,anyone,everyone,nobody,something,anything,each,all,none"),
  zh: profile("我,我们,你,您,你们,他,她,它,他们,她们,它们","这,那,这些,那些,这个,那个","谁,什么,哪一个","我的,你的,他的,她的,它的,我们的","自己,本人,自身","谁,什么,哪个,哪里","有人,某人,任何人,大家,每个,一些"),
  es: profile("yo,me,mí,tú,te,ti,usted,él,ella,ello,nosotros,nosotras,vosotros,vosotras,ellos,ellas,ustedes,lo,la,los,las,le,les,nos,se","este,esta,esto,estos,estas,ese,esa,eso,esos,esas,aquel,aquella,aquello","que,quien,quienes,cual,cuales,cuyo,cuya","mi,mis,mío,mía,míos,mías,tu,tus,tuyo,tuya,suyo,suya,nuestro,nuestra","me,te,se,nos,os,mismo,misma","quién,quiénes,qué,cuál,cuáles,cuánto","alguien,nadie,algo,nada,alguno,ninguno,cualquiera,todos,todas"),
  fr: profile("je,me,moi,tu,te,toi,il,elle,on,nous,vous,ils,elles,le,la,les,lui,leur,en,y","ce,cet,cette,ces,celui,celle,ceux,celles,ceci,cela,ça","qui,que,quoi,dont,où,lequel,laquelle","mon,ma,mes,ton,ta,tes,son,sa,ses,notre,nos,votre,vos,leur,leurs","me,te,se,nous,vous","qui,que,quoi,lequel,laquelle","personne,rien,chacun,chacune,plusieurs,aucun,aucune,tout,tous"),
  de: profile("ich,mich,mir,du,dich,dir,er,ihn,ihm,sie,ihr,es,wir,uns,euch,ihnen","dieser,diese,dieses,diesen,demselbe,dies,das","wer,was,welcher,welche,welches","mein,meine,meiner,meines,dein,deine,sein,seine,ihr,ihre,unser,unsere,euer,eure,deren,dessen","mich,dich,sich,uns,euch","wer,wen,wem,wessen,was,welcher","jemand,niemand,etwas,nichts,alle,jeder,jede,jedes,manche,einige"),
  ru: profile("я,меня,мне,ты,тебя,тебе,он,его,ему,она,её,ей,оно,мы,нас,нам,вы,вас,вам,они,их,им","этот,эта,это,эти,тот,та,то,те,такой,такая","который,которая,которое,которые,что,кто","мой,моя,моё,мои,твой,твоя,его,её,наш,наша,наше,ваш,ваша,их","себя,себе,собой,сам,сама,само,сами","кто,что,какой,какая,какое,какие,чей,чья","никто,ничто,некто,каждый,все,некоторые"),
  ja: profile("私,わたし,僕,ぼく,俺,おれ,あなた,君,きみ,彼,彼女,彼ら,彼女ら,我々","これ,それ,あれ,この,その,あの,こちら,そちら,あちら","誰,だれ,何,なに,どれ,どの","私の,僕の,彼の,彼女の,あなたの","自分,自身,自ら","誰,だれ,何,なに,どれ,どちら","誰か,何か,誰も,何も,みんな,皆"),
  pt: profile("eu,me,mim,tu,te,ti,ele,ela,nós,nos,vós,vos,eles,elas,você,vocês,o,a,os,as,lhe,lhes,se","este,esta,isto,estes,estas,esse,essa,isso,esses,essas,aquele,aquela,aquilo","que,quem,oqual,aqual,osquais,asquais,cujo,cuja,onde","meu,minha,meus,minhas,teu,tua,seu,sua,seus,suas,nosso,nossa,vosso,vossa","me,te,se,nos,vos","quem,que,qual,quais,quanto,quanta,quantos","alguém,ninguém,algo,nada,algum,alguma,nenhum,nenhuma,todos,todas"),
  it: profile("io,me,mi,tu,ti,te,lui,lei,lo,la,gli,le,noi,ci,voi,vi,loro,li,ne,si","questo,questa,questi,queste,quello,quella,quelli,quelle,ciò","che,chi,cui,ilquale,laquale,iquali,lequali","mio,mia,miei,mie,tuo,tua,suo,sua,nostro,nostra,vostro,vostra,loro","mi,ti,si,ci,vi","chi,che,cosa,quale,quali,quanto","qualcuno,qualcuna,nessuno,nessuna,qualcosa,niente,ognuno,tutti"),
  ar: profile("أنا,نحن,أنت,أنتِ,أنتم,أنتن,هو,هي,هما,هم,هن,إياي,إياه,إياها","هذا,هذه,هذان,هاتان,هؤلاء,ذلك,تلك,أولئك","الذي,التي,اللذان,اللتان,الذين,اللاتي,من,ما","لي,لنا,لك,له,لها,لهم,لهن","نفسي,نفسك,نفسه,نفسها,أنفسهم","من,ماذا,ما,أي,أين,متى","أحد,أحدهم,شيء,كل,بعض"),
  ko: profile("나,저,너,당신,그,그녀,우리,저희,너희,그들","이것,그것,저것,이,그,저,여기,거기,저기","누구,무엇,어느,어떤","내,제,네,그의,그녀의,우리의,너의","자기,자신,스스로","누구,누가,무엇,뭐,어느","누군가,아무도,무언가,모두,각자"),
  nl: profile("ik,mij,me,wij,we,ons,jij,je,jou,u,hij,hem,zij,ze,haar,het,jullie,hen,hun","deze,dit,die,dat,zulke","die,dat,wie,wat,welke","mijn,mijne,jouw,jouwe,zijn,haar,ons,onze,jullie,hun","mezelf,jezelf,uzelf,zich,onszelf","wie,wat,welke,wiens","iemand,niemand,iets,niets,iedereen,alles,sommige,elk"),
  hi: profile("मैं,मुझे,मुझ,तू,तुम,आप,वह,वे,यह,हम,हमें,उसे,उनको","यह,वह,ये,वे,ऐसा,ऐसी,ऐसे","जो,जिस,जिसे,जिन,जिन्हें","मेरा,मेरी,मेरे,तेरा,तेरी,तेरे,उसका,उसकी,उनका,हमारा","खुद,स्वयं,अपने,अपना,अपनी","कौन,क्या,किस,कितना,कितनी,कितने","कोई,कुछ,सब,सभी,किसी"),
  bn: profile("আমি,আমাকে,আমরা,তুমি,তোমরা,আপনি,সে,তিনি,তারা,তাঁরা,তাকে,তাদের","এটি,এটা,সেটি,সেটা,ওটি,ওটা,এগুলো,সেগুলো","যে,যাকে,যারা,যেটি,যা","আমার,তোমার,আপনার,তার,তাদের,আমাদের","নিজে,নিজেকে,নিজের,নিজস্ব","কে,কি,কী,কোন,কত","কেউ,কিছু,সবাই,সকল,কোনো"),
  ur: profile("میں,مجھے,ہم,ہمیں,تم,آپ,تو,وہ,اس,ان,انہیں","یہ,وہ,ان,اس","جو,جس,جن,جسے,جنہیں","میرا,میری,میرے,تمہارا,اس,ہمارا","خود,اپنا,اپنی,اپنے","کون,کیا,کس,کتنا","کوئی,کچھ,سب,ہر,کسی"),
  tr: profile("ben,bana,beni,benim,sen,sana,seni,senin,o,ona,onu,biz,bize,bizi,siz,size,sizi,onlar,onlara","bu,şu,o,bunlar,şunlar,onlar","ki,kim,hangi","benim,senin,onun,bizim,sizin,onların","kendi,kendim,kendin,kendisi,kendimiz,kendileri","kim,ne,hangi,kaç,nasıl","biri,birisi,herkes,hiçbiri,bazıları,bazı"),
  pl: profile("ja,mnie,mi,ty,ciebie,cię,on,jego,jemu,ona,ją,jej,ono,my,nas,wy,was,oni,one,ich,im","ten,ta,to,ci,te,tamten,tamta,tamto","który,która,które,którzy,kto,co","mój,moja,moje,twój,twoja,jego,jej,nasz,nasza,wasz,ich","się,siebie,sobie,swój,swoja,swoje","kto,co,jaki,jaka,jakie,czyj","ktoś,nikt,coś,nic,każdy,wszyscy,niektórzy"),
  sv: profile("jag,mig,vi,oss,du,dig,ni,er,han,honom,hon,henne,den,det,de,dem","denna,detta,dessa,den,det,de,sådan,sådana","som,vilken,vilket,vilka,vem,vad","min,mitt,mina,din,ditt,dina,sin,sitt,sina,hans,hennes,vår,vårt,våra,deras","mig,dig,sig,oss,er","vem,vad,vilken,vilket,vilka,vems","någon,något,några,ingen,inget,alla,varje"),
  fa: profile("من,تو,او,ما,شما,آنها,ایشان,وی","این,آن,اینها,آنها","که,کسی,آنچه","مال,من,تو,او,ما,شما,آنها","خود,خودم,خودت,خودش,خودمان,خودشان","چه,که,کدام,کجا,چند","کسی,چیزی,همه,هرکس"),
  id: profile("saya,aku,ku,kamu,anda,dia,ia,beliau,kami,kita,kalian,mereka,nya","ini,itu,begini,begitu","yang","milikku,milikmu,miliknya,kami,kita","sendiri,dirinya,diriku,dirimu","siapa,apa,mana,berapa","seseorang,sesuatu,semua,setiap"),
  vi: profile("tôi,ta,mình,bạn,anh,chị,em,cô,ông,bà,nó,họ","này,đó,kia,ấy,đây,đấy","mà","tôi,bạn,anh,cô,họ","mình,bản thân","ai,gì,nào,bao","ai,cái,mọi,mỗi,tất"),
  el: profile("εγώ,εμένα,εμείς,εμάς,εσύ,εσένα,αυτός,αυτή,αυτό,εσείς,αυτοί,αυτές,αυτά","αυτός,αυτή,αυτό,εκείνος,εκείνη,εκείνο","που,οποιος,οποια,οποιο","μου,σου,του,της,μας,σας,τους","εαυτός,εαυτή,εαυτό","ποιος,ποια,ποιο,τι,ποιανού","κάποιος,κάποια,κανείς,τίποτα,όλοι,κάθε"),
  he: profile("אני,אותי,אנחנו,אתם,אתן,אתה,את,הוא,היא,הם,הן","זה,זאת,אלה,אלו,ההוא,ההיא","ש,אשר,מי,מה","שלי,שלך,שלו,שלה,שלנו,שלכם,שלהם","עצמי,עצמך,עצמו,עצמה,עצמם,עצמן","מי,מה,איזה,איזו,אילו","מישהו,משהו,כולם,כל,אחד"),
  uk: profile("я,мене,мені,ти,тебе,тобі,він,його,йому,вона,її,їй,воно,ми,нас,ви,вас,вони,їх,їм","цей,ця,це,ці,той,та,те,ті","який,яка,яке,які,хто,що","мій,моя,моє,мої,твій,твоя,його,її,наш,наша,ваш,їхній","себе,собі,свій,своя,своє,свої","хто,що,який,чий,скільки","хтось,ніхто,щось,ніщо,усі,кожен"),
  ro: profile("eu,mie,mă,tu,ție,te,el,îl,lui,ea,o,noi,ne,voi,vă,ei,ele,îi,le","acesta,aceasta,aceștia,acestea,acela,aceea,aceia,acelea","care,cine,ce,cât,câtă","meu,mea,mei,mele,tău,ta,său,sa,nostru,noastră,vostru,lor","se,sine,își,însuși,însăși","cine,ce,care,cât,câți,câte","cineva,nimeni,ceva,nimic,oricine,toți,fiecare"),
  cs: profile("já,mě,mně,ty,tebe,tě,on,ho,mu,ona,ji,my,nás,vy,vás,oni,ony,je","ten,ta,to,tento,tato,toto,ti,ty","který,která,které,kteří,kdo,co","můj,má,moje,tvůj,tvá,tvoje,jeho,její,náš,naše,váš,jejich","se,si,sebe,svůj,svá,svoje","kdo,co,který,čí,kolik","někdo,nikdo,něco,nic,každý,všichni"),
  th: profile("ฉัน,ผม,เรา,คุณ,เธอ,เขา,มัน,พวกเขา,พวกเรา,ท่าน","นี้,นี่,นั้น,โน้น,เหล่านี้,เหล่านั้น","ที่,ซึ่ง","ของฉัน,ของผม,ของเรา,ของคุณ,ของเขา","ตัวเอง,ตนเอง,เอง","ใคร,อะไร,ไหน,เท่าไร","ใครบางคน,บางสิ่ง,ทุกคน"),
  da: profile("jeg,mig,vi,os,du,dig,I,ham,han,hun,hende,den,det,de,dem","denne,dette,disse,den,det,de","som,der,hvem,hvad","min,mit,mine,din,dit,dine,sin,sit,sine,hans,hendes,vores,jeres,deres","mig,dig,sig,os,jer","hvem,hvad,hvilken,hvilket,hvilke","nogen,ingen,noget,alle,hver,enhver"),
  no: profile("jeg,meg,vi,oss,du,deg,han,ham,hun,henne,den,det,de,dem","denne,dette,disse,den,det,de","som,der,hvem,hva","min,mitt,mine,din,ditt,dine,sin,sitt,sine,hans,hennes,vår,vårt,deres","meg,deg,seg,oss,dere","hvem,hva,hvilken,hvilket,hvilke","noen,ingen,noe,alle,hver,enhver"),
  ta: profile("நான்,என்னை,நாம்,நாங்கள்,நீ,நீங்கள்,அவன்,அவள்,அவர்,அது,அவர்கள்,இவர்,இவர்கள்","இது,அது,இவை,அவை,இந்த,அந்த","யார்,எது,எவை,எந்த","என்,எனது,உன்,உனது,அவனது,அவளது,எங்கள்,உங்கள்","தான்,தன்னை,தமக்கு","யார்,என்ன,எது,எந்த,எவ்வளவு","யாரோ,ஏதோ,எல்லோரும்,ஒவ்வொருவரும்")
});

const NO_SPACE_BOUNDARIES = new Set<Language>(["zh","ja","th"]);
const KOREAN_PARTICLE_SUFFIXES = Object.freeze([
  "에게서","한테서","으로","에게","한테","께서","부터","까지","처럼",
  "마저","조차","밖에","보다","에서","와","과","은","는","이","가",
  "을","를","의","도","만","로","랑","께"
].sort((a,b)=>b.length-a.length));
function hasKoreanParticleSuffix(text:string,end:number):boolean {
  for (const suffix of KOREAN_PARTICLE_SUFFIXES) {
    if (!text.startsWith(suffix,end)) continue;
    if (!wordLike(codePointAt(text,end+suffix.length))) return true;
  }
  return false;
}
const LETTER_MARK_NUMBER = /[\p{L}\p{M}\p{N}]/u;
function escapeRegex(value:string):string {
  let out="";
  for(const character of value) out += ".^$*+?()[]{}|\\/-".includes(character) ? "\\"+character : character;
  return out;
}
function evidence(snapshot:DocumentSnapshot,start:number,end:number):TextEvidence {
  return Object.freeze({projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    start,end,excerpt:snapshot.text.slice(start,end)});
}
function normalizeWithSourceOffsets(text:string):{text:string;starts:number[];ends:number[]} {
  let normalized="";
  const starts:number[]=[];
  const ends:number[]=[];
  for(let offset=0;offset<text.length;) {
    const point=text.codePointAt(offset);
    if(point===undefined)break;
    const original=String.fromCodePoint(point);
    const end=offset+original.length;
    const decomposed=original.normalize("NFD");
    normalized+=decomposed;
    for(let index=0;index<decomposed.length;index++) {
      starts.push(offset);
      ends.push(end);
    }
    offset=end;
  }
  return {text:normalized,starts,ends};
}
function codePointBefore(text:string,index:number):string|undefined {
  if(index<=0)return undefined;
  let start=index-1;const last=text.charCodeAt(start);
  if(last>=0xdc00&&last<=0xdfff&&start>0){const prior=text.charCodeAt(start-1);if(prior>=0xd800&&prior<=0xdbff)start--;}
  return text.slice(start,index);
}
function codePointAt(text:string,index:number):string|undefined {
  if(index<0||index>=text.length)return undefined;
  const point=text.codePointAt(index);return point===undefined?undefined:String.fromCodePoint(point);
}
function wordLike(value:string|undefined):boolean { return !!value&&LETTER_MARK_NUMBER.test(value); }
function validatePreparedUnits(snapshot:DocumentSnapshot,units:MultilingualSentenceSegmentationReport):void {
  if(!units||units.version!=="0.1.0"||units.projectId!==snapshot.projectId||
    units.documentId!==snapshot.documentId||units.revision!==snapshot.revision||
    units.language!==snapshot.language||!Array.isArray(units.units)||!units.counts||
    units.counts.units!==units.units.length||units.counts.utf16Units!==snapshot.text.length) {
    throw new RangeError("La segmentación preparada debe pertenecer al snapshot exacto y conservar sus contadores.");
  }
  let previousEnd=0;
  let terminal=0,lineBreak=0,documentEnd=0;
  for(let index=0;index<units.units.length;index++) {
    const unit=units.units[index];
    const e=unit?.evidence;
    if(!unit||unit.ordinal!==index||unit.language!==snapshot.language||
      unit.unitId!==snapshot.language+":"+e?.start+":"+e?.end||
      unit.status!=="orthographic-unit-not-proposition"||
      !["terminal-punctuation","line-break","document-end"].includes(unit.boundaryKind)||
      !e||e.projectId!==snapshot.projectId||e.documentId!==snapshot.documentId||
      e.revision!==snapshot.revision||!Number.isSafeInteger(e.start)||
      !Number.isSafeInteger(e.end)||e.start<previousEnd||e.end<=e.start||
      e.end>snapshot.text.length||e.excerpt!==snapshot.text.slice(e.start,e.end)) {
      throw new RangeError("La segmentación preparada contiene unidades fuera de orden o evidencia que no coincide con el snapshot exacto.");
    }
    const splits=(offset:number)=>offset>0&&offset<snapshot.text.length&&
      snapshot.text.charCodeAt(offset-1)>=0xd800&&snapshot.text.charCodeAt(offset-1)<=0xdbff&&
      snapshot.text.charCodeAt(offset)>=0xdc00&&snapshot.text.charCodeAt(offset)<=0xdfff;
    if(splits(e.start)||splits(e.end))throw new RangeError("La segmentación preparada divide un par sustituto Unicode.");
    previousEnd=e.end;
    if(unit.boundaryAfter) {
      const b=unit.boundaryAfter;
      if(b.projectId!==snapshot.projectId||b.documentId!==snapshot.documentId||
        b.revision!==snapshot.revision||!Number.isSafeInteger(b.start)||
        !Number.isSafeInteger(b.end)||b.start<e.end||b.end<=b.start||
        b.end>snapshot.text.length||b.excerpt!==snapshot.text.slice(b.start,b.end)||
        splits(b.start)||splits(b.end)) {
        throw new RangeError("El límite de segmento no coincide con el snapshot exacto.");
      }
    }
    if(unit.boundaryKind==="terminal-punctuation")terminal++;
    else if(unit.boundaryKind==="line-break")lineBreak++;
    else documentEnd++;
  }
  if(units.counts.terminalPunctuationBoundaries!==terminal||
    units.counts.lineBreakBoundaries!==lineBreak||
    units.counts.documentEndBoundaries!==documentEnd) {
    throw new RangeError("Los contadores de límites no coinciden con las unidades preparadas.");
  }
}
function validate(snapshot:DocumentSnapshot):asserts snapshot is DocumentSnapshot&{language:Language} {
  if(!snapshot||typeof snapshot!=="object"||typeof snapshot.text!=="string"||
    typeof snapshot.projectId!=="string"||!snapshot.projectId.trim()||
    typeof snapshot.documentId!=="string"||!snapshot.documentId.trim()||
    !Number.isSafeInteger(snapshot.revision)||snapshot.revision<0)throw new TypeError("Snapshot documental inválido.");
  if(snapshot.text.length>2_000_000)throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");
  if(!Object.prototype.hasOwnProperty.call(LEXICON,snapshot.language))throw new RangeError("Se requiere uno de los 30 idiomas objetivo.");
}

export function scanMultilingualPronounReferenceCandidates(
  snapshot:DocumentSnapshot,
  preparedUnits?:MultilingualSentenceSegmentationReport
):MultilingualPronounReferenceReport {
  validate(snapshot);
  const units=preparedUnits??segmentMultilingualSentenceUnits(snapshot);
  validatePreparedUnits(snapshot,units);
  const language=snapshot.language;
  const allowSubword=NO_SPACE_BOUNDARIES.has(language);
  const normalized=normalizeWithSourceOffsets(snapshot.text);
  const raw:Array<{kind:PronounReferenceKind;form:string;start:number;end:number;attachedKoreanParticle:boolean}>=[];
  const distinctForms=new Set<string>();
  for(const entry of LEXICON[language]) {
    for(const form of new Set(entry.forms)) {
      distinctForms.add(form);
      const regex=new RegExp(escapeRegex(form.normalize("NFD")),"giu");
      let match:RegExpExecArray|null;
      while((match=regex.exec(normalized.text))!==null) {
        const start=normalized.starts[match.index];
        const end=normalized.ends[match.index+match[0].length-1];
        if(start===undefined||end===undefined)continue;
        const leftWordLike=wordLike(codePointBefore(snapshot.text,start));
        const rightWordLike=wordLike(codePointAt(snapshot.text,end));
        const attachedKoreanParticle=language==="ko"&&!leftWordLike&&rightWordLike&&
          hasKoreanParticleSuffix(snapshot.text,end);
        if(!allowSubword&&(leftWordLike||rightWordLike)&&!attachedKoreanParticle)continue;
        raw.push({kind:entry.kind,form,start,end,attachedKoreanParticle});
        if(raw.length>MAX_PRONOUN_REFERENCE_CANDIDATES)throw new RangeError("Se superó el límite de candidatos pronominales.");
      }
    }
  }
  raw.sort((a,b)=>a.start-b.start||a.end-b.end||a.kind.localeCompare(b.kind));
  const counts:Record<PronounReferenceKind,number>={personal:0,demonstrative:0,relative:0,possessive:0,reflexive:0,interrogative:0,indefinite:0};
  const candidates:PronounReferenceCandidate[]=[];
  let unitIndex=0;
  for(const item of raw) {
    while(unitIndex<units.units.length&&units.units[unitIndex]!.evidence.end<=item.start)unitIndex++;
    const unit=units.units[unitIndex];
    if(!unit||unit.evidence.start>item.start||unit.evidence.end<item.end)continue;
    counts[item.kind]++;
    candidates.push(Object.freeze({
      candidateId:"pronoun:"+language+":"+item.kind+":"+item.start+":"+item.end,
      language,kind:item.kind,lexeme:snapshot.text.slice(item.start,item.end),
      evidence:evidence(snapshot,item.start,item.end),
      contextEvidence:Object.freeze({...unit.evidence}),
      matchContext:allowSubword||item.attachedKoreanParticle?"word-internal-context-required":"word-boundary",
      status:"reference-form-candidate-antecedent-unresolved"
    }));
  }
  return Object.freeze({
    version:MULTILINGUAL_PRONOUN_REFERENCE_VERSION,
    projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,language,
    candidates:Object.freeze(candidates),
    counts:Object.freeze({...counts,total:candidates.length,distinctForms:distinctForms.size}),
    limitations:Object.freeze([
      "El inventario léxico es inicial y no está revisado por hablantes nativos ni validado con corpus gold.",
      "Las formas pueden ser ambiguas: también pueden funcionar como determinantes, artículos, adverbios, conjunciones, nombres o verbos.",
      "Clíticos, casos, declinaciones, flexión, variantes regionales y formas aglutinadas tienen cobertura incompleta.",
      "En chino, japonés y tailandés se permiten subcadenas y se exige desambiguación contextual.",
      "No se resuelven antecedente, identidad de personaje, número, género, deixis, perspectiva ni correferencia.",
      "Los offsets y extractos se copian literalmente del snapshot y usan unidades UTF-16.",
      "Los 30 inventarios no acreditan precisión nativa ni cobertura de las variantes regionales."
    ])
  });
}
