import type { DocumentSnapshot, TextEvidence } from "./contracts.js";

/**
 * Motor propio de señales narrativas multilingües.
 * Extrae indicios léxicos observables; no afirma comprensión semántica completa.
 * Cada hallazgo conserva evidencia exacta y puede abstenerse.
 */
export const NARRATIVE_SIGNAL_ANALYSIS_VERSION = "0.1.0";
export const MAX_NARRATIVE_SIGNAL_TEXT_UNITS = 2_000_000;

type Language = Exclude<DocumentSnapshot["language"], "und">;
interface Lexicon {
  readonly action: readonly string[];
  readonly speech: readonly string[];
  readonly temporal: readonly string[];
  readonly negation: readonly string[];
  readonly pronouns: readonly string[];
}
const lex = (action: string, speech: string, temporal: string, negation: string, pronouns: string): Lexicon => {
  const speechTerms = speech.split("|");
  // Un verbo de habla no se clasifica también como acción genérica por duplicación léxica.
  const actionTerms = action.split("|").filter(term => !speechTerms.includes(term));
  return Object.freeze({
    action: Object.freeze(actionTerms), speech: Object.freeze(speechTerms),
    temporal: Object.freeze(temporal.split("|")), negation: Object.freeze(negation.split("|")),
    pronouns: Object.freeze(pronouns.split("|"))
  });
};

/** Marcadores explícitos de simultaneidad; catálogo inicial, no exhaustivo. */
export const NARRATIVE_SIMULTANEOUS_MARKERS: Readonly<Record<Language, readonly string[]>> = Object.freeze({
  en: Object.freeze(["meanwhile","at the same time"]),
  zh: Object.freeze(["与此同时","同时"]),
  es: Object.freeze(["mientras tanto","al mismo tiempo","simultáneamente"]),
  fr: Object.freeze(["pendant ce temps","en même temps","simultanément"]),
  de: Object.freeze(["währenddessen","gleichzeitig","zur gleichen Zeit"]),
  ru: Object.freeze(["тем временем","одновременно","в то же время"]),
  ja: Object.freeze(["同時に","その間に"]),
  pt: Object.freeze(["enquanto isso","ao mesmo tempo","simultaneamente"]),
  it: Object.freeze(["nel frattempo","allo stesso tempo","contemporaneamente"]),
  ar: Object.freeze(["في الوقت نفسه","في نفس الوقت","بالتزامن"]),
  ko: Object.freeze(["그동안","동시에"]),
  nl: Object.freeze(["ondertussen","tegelijkertijd","op hetzelfde moment"]),
  hi: Object.freeze(["इस बीच","उसी समय","एक ही समय पर"]),
  bn: Object.freeze(["এদিকে","একই সময়ে"]),
  ur: Object.freeze(["اسی دوران","اسی وقت","ایک ہی وقت میں"]),
  tr: Object.freeze(["bu sırada","aynı zamanda","eşzamanlı olarak"]),
  pl: Object.freeze(["w międzyczasie","w tym samym czasie","jednocześnie"]),
  sv: Object.freeze(["under tiden","samtidigt"]),
  fa: Object.freeze(["در همین حال","همزمان","در همان زمان"]),
  id: Object.freeze(["sementara itu","pada saat yang sama","bersamaan"]),
  vi: Object.freeze(["trong khi đó","cùng lúc","đồng thời"]),
  el: Object.freeze(["εν τω μεταξύ","ταυτόχρονα","την ίδια στιγμή"]),
  he: Object.freeze(["בינתיים","באותו זמן","במקביל"]),
  uk: Object.freeze(["тим часом","одночасно","у той самий час"]),
  ro: Object.freeze(["între timp","în același timp","simultan"]),
  cs: Object.freeze(["mezitím","současně","ve stejnou dobu"]),
  th: Object.freeze(["ในขณะเดียวกัน","พร้อมกัน","ระหว่างนั้น"]),
  da: Object.freeze(["imens","samtidig","på samme tid"]),
  no: Object.freeze(["i mellomtiden","samtidig","på samme tid"]),
  ta: Object.freeze(["இதற்கிடையில்","அதே நேரத்தில்","ஒரே நேரத்தில்"])
});

/** Marcadores temporales explícitos adicionales para relaciones locales; catálogo inicial revisable. */
export const NARRATIVE_RELATION_TEMPORAL_MARKERS: Readonly<Record<Language, readonly string[]>> = Object.freeze({
  en: Object.freeze(["after","afterwards","afterward","later","before","earlier","previously","then","next","subsequently"]),
  zh: Object.freeze(["以后","之后","之前","然后","随后"]),
  es: Object.freeze(["después","luego de","más tarde","más adelante","antes","anteriormente","entonces","luego"]),
  fr: Object.freeze(["après","plus tard","avant","auparavant","ensuite","puis"]),
  de: Object.freeze(["danach","später","vorher","zuvor","dann","anschließend"]),
  ru: Object.freeze(["после","позже","до","ранее","затем","потом"]),
  ja: Object.freeze(["後で","その後","前に","その前に","それから"]),
  pt: Object.freeze(["depois","mais tarde","antes","anteriormente","então","em seguida"]),
  it: Object.freeze(["dopo","più tardi","prima","precedentemente","poi","successivamente"]),
  ar: Object.freeze(["بعد","لاحقا","بعدا","بعد ذلك","قبل","سابقا","ثم"]),
  ko: Object.freeze(["후에","그 후","그 전에","전에","그다음"]),
  nl: Object.freeze(["daarna","later","vooraf","eerder","vervolgens","daarop"]),
  hi: Object.freeze(["बाद में","इसके बाद","इससे पहले","पहले","फिर"]),
  bn: Object.freeze(["পরে","তারপর","তার আগে","আগে","এরপর"]),
  ur: Object.freeze(["اس کے بعد","بعد میں","اس سے پہلے","پہلے","پھر"]),
  tr: Object.freeze(["sonrasında","daha sonra","öncesinde","önce","ardından"]),
  pl: Object.freeze(["później","potem","wcześniej","przedtem","następnie"]),
  sv: Object.freeze(["efteråt","senare","tidigare","innan","därefter"]),
  fa: Object.freeze(["پس از آن","بعداً","پیش از آن","قبلاً","سپس"]),
  id: Object.freeze(["setelah itu","kemudian","sebelumnya","sebelum itu","lalu"]),
  vi: Object.freeze(["sau đó","trước đó","trước đây","tiếp theo","rồi"]),
  el: Object.freeze(["αργότερα","μετά","νωρίτερα","πριν","έπειτα"]),
  he: Object.freeze(["לאחר מכן","אחר כך","לפני כן","קודם לכן","ואז"]),
  uk: Object.freeze(["після цього","пізніше","раніше","перед тим","потім"]),
  ro: Object.freeze(["după aceea","mai târziu","înainte de","anterior","apoi"]),
  cs: Object.freeze(["poté","později","předtím","dříve","následně"]),
  th: Object.freeze(["หลังจากนั้น","ต่อมา","ก่อนหน้านั้น","ก่อน","จากนั้น"]),
  da: Object.freeze(["bagefter","senere","tidligere","før det","derefter"]),
  no: Object.freeze(["etterpå","senere","tidligere","før det","deretter"]),
  ta: Object.freeze(["அதன் பிறகு","பின்னர்","அதற்கு முன்","முன்னர்","பிறகு"])
});

/** Marcadores explícitos de condición/hipótesis; no resuelven alcance ni estructura subordinada. */
export const NARRATIVE_CONDITIONAL_MARKERS: Readonly<Record<Language, readonly string[]>> = Object.freeze({
 en:Object.freeze(["if","unless","provided that","would"]),
 zh:Object.freeze(["如果","假如","除非","要是"]),
 es:Object.freeze(["si","a menos que","con tal de que","en caso de que"]),
 fr:Object.freeze(["si","à moins que","à condition que","au cas où"]),
 de:Object.freeze(["wenn","falls","sofern","es sei denn"]),
 ru:Object.freeze(["если","если бы","при условии","разве что"]),
 ja:Object.freeze(["もし","なら","場合","であれば"]),
 pt:Object.freeze(["se","a menos que","desde que","caso"]),
 it:Object.freeze(["se","a meno che","purché","nel caso in cui"]),
 ar:Object.freeze(["إذا","لو","إن","ما لم"]),
 ko:Object.freeze(["만약","-다면","경우","아니라면"]),
 nl:Object.freeze(["als","indien","tenzij","mits"]),
 hi:Object.freeze(["अगर","यदि","काश","जब तक"]),
 bn:Object.freeze(["যদি","যদি না","শর্তে"]),
 ur:Object.freeze(["اگر","جب تک","بشرطیکہ"]),
 tr:Object.freeze(["eğer","şayet","olursa","-se"]),
 pl:Object.freeze(["jeśli","gdyby","pod warunkiem że","chyba że"]),
 sv:Object.freeze(["om","ifall","såvida inte","förutsatt att"]),
 fa:Object.freeze(["اگر","چنانچه","مگر اینکه"]),
 id:Object.freeze(["jika","kalau","asalkan","kecuali jika"]),
 vi:Object.freeze(["nếu","giả sử","trừ khi","miễn là"]),
 el:Object.freeze(["αν","εάν","εκτός αν","υπό τον όρο"]),
 he:Object.freeze(["אם","אילו","בתנאי ש","אלא אם כן"]),
 uk:Object.freeze(["якщо","якби","за умови","хіба що"]),
 ro:Object.freeze(["dacă","în cazul în care","cu condiția să","decât dacă"]),
 cs:Object.freeze(["pokud","jestliže","kdyby","ledaže"]),
 th:Object.freeze(["ถ้า","หาก","เว้นแต่","สมมติว่า"]),
 da:Object.freeze(["hvis","såfremt","medmindre","forudsat at"]),
 no:Object.freeze(["hvis","dersom","med mindre","forutsatt at"]),
 ta:Object.freeze(["என்றால்","ஒருவேளை","இல்லையெனில்","நிபந்தனையாக"])
});

/** Marcadores causales explícitos: pistas de relación, no causalidad confirmada. */
export const NARRATIVE_CAUSAL_MARKERS: Readonly<Record<Language, readonly string[]>> = Object.freeze({
 en:Object.freeze(["because","therefore","as a result","consequently","due to"]),
 zh:Object.freeze(["因为","因此","所以","由于","结果"]),
 es:Object.freeze(["porque","por tanto","por eso","como resultado","debido a"]),
 fr:Object.freeze(["parce que","donc","par conséquent","à cause de","en raison de"]),
 de:Object.freeze(["weil","deshalb","daher","infolgedessen","aufgrund"]),
 ru:Object.freeze(["потому что","поэтому","в результате","из-за","вследствие"]),
 ja:Object.freeze(["なぜなら","そのため","したがって","結果として","によって"]),
 pt:Object.freeze(["porque","portanto","por isso","como resultado","devido a"]),
 it:Object.freeze(["perché","quindi","pertanto","di conseguenza","a causa di"]),
 ar:Object.freeze(["لأن","لذلك","وبالتالي","نتيجة لذلك","بسبب"]),
 ko:Object.freeze(["왜냐하면","그래서","따라서","그 결과","때문에"]),
 nl:Object.freeze(["omdat","daarom","dus","daardoor","als gevolg"]),
 hi:Object.freeze(["क्योंकि","इसलिए","फलस्वरूप","के कारण","नतीजतन"]),
 bn:Object.freeze(["কারণ","তাই","ফলে","এর ফলে","জন্য"]),
 ur:Object.freeze(["کیونکہ","اس لیے","لہٰذا","نتیجتاً","کی وجہ سے"]),
 tr:Object.freeze(["çünkü","bu nedenle","dolayısıyla","sonuç olarak","nedeniyle"]),
 pl:Object.freeze(["ponieważ","dlatego","w rezultacie","wskutek","z powodu"]),
 sv:Object.freeze(["eftersom","därför","följaktligen","som ett resultat","på grund av"]),
 fa:Object.freeze(["زیرا","بنابراین","در نتیجه","به دلیل","ازاین‌رو"]),
 id:Object.freeze(["karena","oleh karena itu","sehingga","akibatnya","disebabkan"]),
 vi:Object.freeze(["bởi vì","vì vậy","do đó","kết quả là","do"]),
 el:Object.freeze(["επειδή","γι’ αυτό","επομένως","ως αποτέλεσμα","λόγω"]),
 he:Object.freeze(["כי","לכן","כתוצאה מכך","בגלל","משום כך"]),
 uk:Object.freeze(["тому що","тому","отже","у результаті","через"]),
 ro:Object.freeze(["deoarece","prin urmare","așadar","ca rezultat","din cauza"]),
 cs:Object.freeze(["protože","proto","tedy","v důsledku","kvůli"]),
 th:Object.freeze(["เพราะ","ดังนั้น","จึง","ผล შედეგად","เนื่องจาก"]),
 da:Object.freeze(["fordi","derfor","følgelig","som følge","på grund af"]),
 no:Object.freeze(["fordi","derfor","følgelig","som følge","på grunn av"]),
 ta:Object.freeze(["ஏனெனில்","எனவே","அதனால்","இதன் விளைவாக","காரணமாக"])
});

/** Verbos explícitos de recuerdo/olvido: indicios de memoria, no prueba de continuidad mental. */
export const NARRATIVE_MEMORY_MARKERS: Readonly<Record<Language, readonly string[]>> = Object.freeze({
 en:Object.freeze(["remembered","remember","recalled","forgot","memory"]),
 zh:Object.freeze(["记得","想起","回忆","忘记","记忆"]),
 es:Object.freeze(["recordó","recordaba","recuerda","rememoró","olvidó"]),
 fr:Object.freeze(["se souvenait","se rappela","se souvint","oublia","mémoire"]),
 de:Object.freeze(["erinnerte sich","erinnert","gedachte","vergaß","Erinnerung"]),
 ru:Object.freeze(["вспомнил","помнил","вспоминал","забыл","память"]),
 ja:Object.freeze(["覚えていた","思い出した","思い出す","忘れた","記憶"]),
 pt:Object.freeze(["lembrou","lembrava","recordou","esqueceu","memória"]),
 it:Object.freeze(["ricordò","ricordava","rammentò","dimenticò","memoria"]),
 ar:Object.freeze(["تذكر","يتذكر","استذكر","نسي","ذاكرة"]),
 ko:Object.freeze(["기억했다","기억하다","떠올렸다","잊었다","기억"]),
 nl:Object.freeze(["herinnerde zich","herinnert","dacht terug","vergat","herinnering"]),
 hi:Object.freeze(["याद किया","याद आया","याद रखता","भूल गया","स्मृति"]),
 bn:Object.freeze(["মনে পড়ল","মনে রেখেছিল","স্মরণ করল","ভুলে গেল","স্মৃতি"]),
 ur:Object.freeze(["یاد کیا","یاد آیا","یاد رکھا","بھول گیا","یادداشت"]),
 tr:Object.freeze(["hatırladı","hatırlıyordu","anımsadı","unuttu","hafıza"]),
 pl:Object.freeze(["pamiętał","przypomniał sobie","wspomniał","zapomniał","pamięć"]),
 sv:Object.freeze(["mindes","kom ihåg","erinrade sig","glömde","minne"]),
 fa:Object.freeze(["به یاد آورد","یادش آمد","به خاطر داشت","فراموش کرد","خاطره"]),
 id:Object.freeze(["mengingat","teringat","mengingat kembali","melupakan","ingatan"]),
 vi:Object.freeze(["nhớ lại","nhớ","hồi tưởng","quên","ký ức"]),
 el:Object.freeze(["θυμήθηκε","θυμόταν","ανακάλεσε","ξέχασε","μνήμη"]),
 he:Object.freeze(["זכר","נזכר","נזכרה","שכח","זיכרון"]),
 uk:Object.freeze(["згадав","пам’ятав","пригадав","забув","пам’ять"]),
 ro:Object.freeze(["și-a amintit","își amintea","a rememorat","a uitat","memorie"]),
 cs:Object.freeze(["vzpomněl","pamatoval","rozpomněl","zapomněl","paměť"]),
 th:Object.freeze(["จำได้","นึกถึง","ระลึก","ลืม","ความทรงจำ"]),
 da:Object.freeze(["huskede","mindedes","kom i tanke","glemte","minde"]),
 no:Object.freeze(["husket","mintes","kom på","glemte","minne"]),
 ta:Object.freeze(["நினைத்தான்","நினைவுக்கு வந்தது","நினைவுகூர்ந்தான்","மறந்தான்","நினைவு"])
});

/** Marcadores léxicos de posibilidad o incertidumbre; no equivalen a alcance modal resuelto. */
export const NARRATIVE_MODALITY_MARKERS: Readonly<Record<Language, readonly string[]>> = Object.freeze({
 en:Object.freeze(["perhaps","maybe","possibly","might"]),
 zh:Object.freeze(["也许","可能","或许"]),
 es:Object.freeze(["quizá","quizás","tal vez","posiblemente"]),
 fr:Object.freeze(["peut-être","peut etre","possiblement"]),
 de:Object.freeze(["vielleicht","möglicherweise","eventuell"]),
 ru:Object.freeze(["возможно","может быть","вероятно"]),
 ja:Object.freeze(["たぶん","おそらく","もしかすると"]),
 pt:Object.freeze(["talvez","possivelmente","quem sabe"]),
 it:Object.freeze(["forse","possibilmente","magari"]),
 ar:Object.freeze(["ربما","قد","من المحتمل"]),
 ko:Object.freeze(["아마","어쩌면","가능성"]),
 nl:Object.freeze(["misschien","mogelijk","wellicht"]),
 hi:Object.freeze(["शायद","संभवतः","हो सकता है"]),
 bn:Object.freeze(["সম্ভবত","হয়তো","হতে পারে"]),
 ur:Object.freeze(["شاید","ممکن ہے","غالباً"]),
 tr:Object.freeze(["belki","muhtemelen","olabilir"]),
 pl:Object.freeze(["być może","może","prawdopodobnie"]),
 sv:Object.freeze(["kanske","möjligen","eventuellt"]),
 fa:Object.freeze(["شاید","احتمالا","ممکن است"]),
 id:Object.freeze(["mungkin","barangkali","agaknya"]),
 vi:Object.freeze(["có thể","có lẽ","có khả năng"]),
 el:Object.freeze(["ίσως","πιθανόν","ενδεχομένως"]),
 he:Object.freeze(["אולי","ייתכן","כנראה"]),
 uk:Object.freeze(["можливо","мабуть","ймовірно"]),
 ro:Object.freeze(["poate","posibil","probabil"]),
 cs:Object.freeze(["možná","snad","pravděpodobně"]),
 th:Object.freeze(["อาจ","บางที","อาจจะ"]),
 da:Object.freeze(["måske","muligvis","eventuelt"]),
 no:Object.freeze(["kanskje","muligens","muligvis"]),
 ta:Object.freeze(["ஒருவேளை","கூடும்","சாத்தியமாக"])
});

/** Formas explícitas conservadoras; no son analizadores morfológicos ni diccionarios exhaustivos. */
export const NARRATIVE_SIGNAL_LEXICONS: Readonly<Record<Language, Lexicon>> = Object.freeze({
  en: lex("said|asked|went|ran|open|opened|closed|leave|left|found", "said|asked|replied|whispered|shouted", "before|after|then|yesterday|tomorrow|later", "not|never|no", "he|she|they|him|her|them"),
  zh: lex("说|问|去|跑|打开|发现|离开", "说|问|回答|低声说|喊", "之前|以后|然后|昨天|明天|后来", "不|没|没有", "他|她|它|他们|她们"),
  es: lex("dijo|preguntó|fue|corrió|abre|abrió|encontró|salió", "dijo|preguntó|respondió|susurró|gritó", "antes|después|entonces|ayer|mañana|luego", "no|nunca|jamás", "él|ella|ellos|ellas|lo|la|le"),
  fr: lex("dit|demanda|alla|courut|ouvrit|trouva|partit", "dit|demanda|répondit|murmura|cria", "avant|après|puis|hier|demain|ensuite", "ne|pas|jamais|non", "il|elle|ils|elles|lui"),
  de: lex("sagte|fragte|ging|rannte|öffnete|fand|verließ", "sagte|fragte|antwortete|flüsterte|rief", "vorher|nachher|dann|gestern|morgen|später", "nicht|nie|kein", "er|sie|ihn|ihnen"),
  ru: lex("сказал|спросил|пошёл|побежал|открыл|нашёл|ушёл", "сказал|спросил|ответил|прошептал|крикнул", "до|после|затем|вчера|завтра|позже", "не|нет|никогда", "он|она|они|его|её|их"),
  ja: lex("言った|尋ねた|行った|走った|開けた|見つけた|去った", "言った|尋ねた|答えた|ささやいた|叫んだ", "前に|後で|そして|昨日|明日|その後", "ない|ません|なかった", "彼|彼女|彼ら"),
  pt: lex("disse|perguntou|foi|correu|abriu|saiu|encontrou|partiu", "disse|perguntou|respondeu|sussurrou|gritou", "antes|depois|então|ontem|amanhã|mais tarde", "não|nunca|jamais", "ele|ela|eles|elas|o|a"),
  it: lex("disse|chiese|andò|corse|aprì|trovò|partì", "disse|chiese|rispose|sussurrò|gridò", "prima|dopo|poi|ieri|domani|successivamente", "non|mai|nessuno", "lui|lei|loro"),
  ar: lex("قال|سأل|ذهب|ركض|فتح|وجد|غادر", "قال|سأل|أجاب|همس|صرخ", "قبل|بعد|ثم|أمس|غدا|لاحقا", "لا|لم|لن|ليس", "هو|هي|هم|هن"),
  ko: lex("말했다|물었다|갔다|달렸다|열었다|찾았다|떠났다", "말했다|물었다|대답했다|속삭였다|외쳤다", "전에|후에|그때|어제|내일|나중에", "안|못|없다", "그|그녀|그들"),
  nl: lex("zei|vroeg|ging|rende|opende|vond|vertrok", "zei|vroeg|antwoordde|fluisterde|riep", "voor|na|daarna|gisteren|morgen|later", "niet|nooit|geen", "hij|zij|ze|hen"),
  hi: lex("कहा|पूछा|गया|दौड़ा|खोला|बंद किया|पाया|चला", "कहा|पूछा|जवाब दिया|फुसफुसाया|चिल्लाया", "पहले|बाद|फिर|कल|बाद में", "नहीं|मत|कभी नहीं", "वह|वे|उसने|उन्होंने"),
  bn: lex("বলল|জিজ্ঞাসা|গেল|দৌড়াল|খুলল|পেল|চলে", "বলল|জিজ্ঞাসা|উত্তর|ফিসফিস|চিৎকার", "আগে|পরে|তারপর|গতকাল|আগামীকাল", "না|নয়|কখনও", "সে|তারা|তাকে"),
  ur: lex("کہا|پوچھا|گیا|دوڑا|کھولا|پایا|چلا", "کہا|پوچھا|جواب|سرگوشی|چیخا", "پہلے|بعد|پھر|کل|بعد میں", "نہیں|نہ|کبھی", "وہ|اس|ان"),
  tr: lex("dedi|sordu|gitti|koştu|açtı|buldu|ayrıldı", "dedi|sordu|yanıtladı|fısıldadı|bağırdı", "önce|sonra|dün|yarın|daha sonra", "değil|hayır|asla", "o|onlar"),
  pl: lex("powiedział|zapytał|poszedł|pobiegł|otworzył|znalazł|odszedł", "powiedział|zapytał|odpowiedział|szepnął|krzyknął", "przed|po|potem|wczoraj|jutro|później", "nie|nigdy|żaden", "on|ona|oni|ich"),
  sv: lex("sa|frågade|gick|sprang|öppnade|hittade|lämnade", "sa|frågade|svarade|viskade|ropade", "före|efter|sedan|igår|imorgon|senare", "inte|aldrig|ingen", "han|hon|de|dem"),
  fa: lex("گفت|پرسید|رفت|دوید|بازکرد|یافت|ترک", "گفت|پرسید|پاسخ|نجوا|فریاد", "قبل|بعد|سپس|دیروز|فردا|بعدا", "نه|نیست|نمی", "او|آنها"),
  id: lex("berkata|bertanya|pergi|berlari|membuka|menemukan|meninggalkan", "berkata|bertanya|menjawab|berbisik|berteriak", "sebelum|setelah|lalu|kemarin|besok|kemudian", "tidak|bukan|jangan", "dia|mereka"),
  vi: lex("nói|hỏi|đi|chạy|mở|tìm|rời", "nói|hỏi|trả lời|thì thầm|la", "trước|sau|rồi|hôm qua|ngày mai|sau đó", "không|chẳng|chưa", "anh|cô|họ"),
  el: lex("είπε|ρώτησε|πήγε|έτρεξε|άνοιξε|βρήκε|έφυγε", "είπε|ρώτησε|απάντησε|ψιθύρισε|φώναξε", "πριν|μετά|τότε|χθες|αύριο|αργότερα", "δεν|μη|ποτέ", "αυτός|αυτή|αυτοί"),
  he: lex("אמר|שאל|הלך|רץ|פתח|מצא|עזב", "אמר|שאל|ענה|לחש|צעק", "לפני|אחרי|אז|אתמול|מחר|מאוחר יותר", "לא|אין|לעולם", "הוא|היא|הם|הן"),
  uk: lex("сказав|запитав|пішов|побіг|відкрив|знайшов|пішла", "сказав|запитав|відповів|прошепотів|вигукнув", "до|після|потім|учора|завтра|пізніше", "не|ні|ніколи", "він|вона|вони|його"),
  ro: lex("spuse|întrebă|merse|alergă|deschise|găsi|plecă", "spuse|întrebă|răspunse|șopti|strigă", "înainte|după|apoi|ieri|mâine|mai târziu", "nu|niciodată|nimeni", "el|ea|ei|ele"),
  cs: lex("řekl|zeptal|šel|běžel|otevřel|našel|odešel", "řekl|zeptal|odpověděl|zašeptal|vykřikl", "před|po|potom|včera|zítra|později", "ne|nikdy|žádný", "on|ona|oni|jejich"),
  th: lex("พูด|ถาม|ไป|วิ่ง|เปิด|พบ|ออก", "พูด|ถาม|ตอบ|กระซิบ|ตะโกน", "ก่อน|หลัง|แล้ว|เมื่อวาน|พรุ่งนี้|ต่อมา", "ไม่|ไม่มี|มิได้", "เขา|เธอ|พวกเขา"),
  da: lex("sagde|spurgte|gik|løb|åbnede|fandt|forlod", "sagde|spurgte|svarede|hviskede|råbte", "før|efter|så|i går|i morgen|senere", "ikke|aldrig|ingen", "han|hun|de|dem"),
  no: lex("sa|spurte|gikk|løp|åpnet|fant|forlot", "sa|spurte|svarte|hvisket|ropte", "før|etter|så|i går|i morgen|senere", "ikke|aldri|ingen", "han|hun|de|dem"),
  ta: lex("சொன்னான்|கேட்டான்|சென்றான்|சென்றாள்|ஓடினான்|திறந்தான்|திறந்தாள்|கண்டான்|விட்டான்", "சொன்னான்|கேட்டான்|பதிலளித்தான்|கிசுகிசுத்தான்|கத்தினான்", "முன்|பின்|பிறகு|நேற்று|நாளை", "இல்லை|அல்ல|மாட்ட", "அவன்|அவள்|அவர்கள்")
});

export type NarrativeSignalKind = "action" | "speech" | "temporal" | "causal" | "memory" | "negation" | "conditional" | "modality" | "interrogative" | "pronoun" | "dialogue";
export interface NarrativeSignal {
  readonly id: string;
  readonly kind: NarrativeSignalKind;
  readonly value: string;
  readonly evidence: TextEvidence;
  readonly sentenceIndex: number;
}
export interface NarrativeSentence {
  readonly index: number;
  readonly evidence: TextEvidence;
  readonly signals: readonly NarrativeSignal[];
  readonly interpretation: "event-candidate" | "dialogue-candidate" | "context-only" | "ambiguous" | "hypothetical" | "modal" | "question";
}
export interface NarrativeEventCandidate {
  readonly id: string;
  readonly sentenceIndex: number;
  readonly evidence: TextEvidence;
  readonly kind: "action" | "speech" | "mixed";
  readonly status: "candidate" | "ambiguous" | "hypothetical" | "modal" | "question";
  readonly predicateSignals: readonly NarrativeSignal[];
  readonly temporalSignals: readonly NarrativeSignal[];
  readonly negationSignals: readonly NarrativeSignal[];
  readonly modalitySignals: readonly NarrativeSignal[];
  readonly participantReferenceSignals: readonly NarrativeSignal[];
  readonly dialogueSignals: readonly NarrativeSignal[];
}
export interface NarrativeSignalReport {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Language;
  readonly sentenceCount: number;
  readonly dialogueSpanCount: number;
  readonly eventCandidateCount: number;
  readonly signals: readonly NarrativeSignal[];
  readonly sentences: readonly NarrativeSentence[];
  readonly eventCandidates: readonly NarrativeEventCandidate[];
  readonly limitations: readonly string[];
}

const QUOTE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ["“", "”"], ["‘", "’"], ["«", "»"], ["「", "」"], ["『", "』"], ["《", "》"], ["\u0022", "\u0022"], ["\u0027", "\u0027"]
];
const WORD = /[\p{L}\p{M}\p{N}]+/gu;

function requireCanonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico sin espacios exteriores y de hasta 256 unidades.");
  }
}
function evidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return { projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision,
    start, end, excerpt: snapshot.text.slice(start, end) };
}
function splitSentences(text: string): Array<{start:number; end:number}> {
  const result: Array<{start:number;end:number}> = [];
  // Newlines are hard paragraph boundaries across scripts, including scripts
  // whose sentence punctuation or word spacing may be absent or inconsistent.
  const re = /[^.!?。！？؟？۔॥।\r\n]+(?:[.!?。！？؟？۔॥।]+|(?=\r?\n)|$)/gu;
  for (const match of text.matchAll(re)) {
    const raw = match[0];
    const leading = raw.search(/\S/u);
    if (leading < 0) continue;
    const start = (match.index ?? 0) + leading;
    let end = (match.index ?? 0) + raw.length;
    while (end > start && /\s/u.test(text[end - 1] ?? "")) end -= 1;
    result.push({start,end});
  }
  return result;
}
function findTerms(text: string, terms: readonly string[]): Array<{term:string;start:number;end:number}> {
  const found: Array<{term:string;start:number;end:number}> = [];
  for (const term of terms) {
    const matcher = new RegExp(term, "giu");
    for (const match of text.matchAll(matcher)) {
      const at = match.index ?? 0;
      const before = at === 0 ? "" : text[at - 1] ?? "";
      const after = text[at + match[0].length] ?? "";
      const boundary = !/[\p{L}\p{M}\p{N}]/u.test(term[0] ?? "") ||
        (!/[\p{L}\p{M}\p{N}]/u.test(before) && !/[\p{L}\p{M}\p{N}]/u.test(after)) ||
        /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Tamil}]/u.test(term);
      if (boundary) found.push({term,start:at,end:at+match[0].length});
    }
  }
  return found.sort((a,b)=>a.start-b.start || b.end-a.end);
}
function isWordApostrophe(text: string, index: number): boolean {
  if (text[index] !== "'" && text[index] !== "\u2019") return false;
  const before = index > 0 ? Array.from(text.slice(0,index)).at(-1) ?? "" : "";
  const after = text[index + 1] ?? "";
  return /[\p{L}\p{M}\p{N}]/u.test(before) && /[\p{L}\p{M}\p{N}]/u.test(after);
}
function dialogueRanges(text: string): Array<{start:number;end:number}> {
  const ranges: Array<{start:number;end:number}> = [];
  for (const [open, close] of QUOTE_PAIRS) {
    let cursor = 0;
    while (cursor < text.length) {
      let start = text.indexOf(open, cursor);
      while (start >= 0 && isWordApostrophe(text,start)) start = text.indexOf(open,start+open.length);
      if (start < 0) break;
      const contentStart = start + open.length;
      let end = text.indexOf(close, contentStart);
      while (end >= 0 && isWordApostrophe(text,end)) end = text.indexOf(close,end+close.length);
      if (end < 0) break;
      if (end > contentStart) ranges.push({start:contentStart,end});
      cursor = end + close.length;
    }
  }
  return ranges.sort((a,b)=>a.start-b.start);
}

/**
 * Detecta indicios narrativos explícitos con un léxico propio por idioma.
 * La salida es candidata: no resuelve correferencia, identidad, intención ni causalidad.
 */
export function analyzeNarrativeSignals(input: {readonly requestId:string; readonly snapshot:DocumentSnapshot}): NarrativeSignalReport {
  if (!input || typeof input !== "object") throw new TypeError("requestId es obligatorio.");
  requireCanonicalId(input.requestId, "requestId");
  const s = input.snapshot;
  if (!s || typeof s !== "object" || typeof s.text !== "string" || !Number.isSafeInteger(s.revision) || s.revision < 0) {
    throw new TypeError("snapshot documental inválido.");
  }
  requireCanonicalId(s.projectId, "snapshot.projectId");
  requireCanonicalId(s.documentId, "snapshot.documentId");
  if (s.language === "und" || !Object.hasOwn(NARRATIVE_SIGNAL_LEXICONS, s.language)) throw new TypeError("Se requiere uno de los 30 idiomas objetivo.");
  if (s.text.length > MAX_NARRATIVE_SIGNAL_TEXT_UNITS) throw new RangeError("El texto supera el límite de 1.000.000 unidades UTF-16.");
  const language = s.language as Language;
  const l = NARRATIVE_SIGNAL_LEXICONS[language];
  const ranges = dialogueRanges(s.text);
  const signals: NarrativeSignal[] = [];
  const sentences: NarrativeSentence[] = [];
  const add = (kind:NarrativeSignalKind, value:string, start:number, end:number, sentenceIndex:number):void => {
    signals.push({id:"ns-"+(signals.length+1),kind,value,evidence:evidence(s,start,end),sentenceIndex});
  };
  const sentenceRanges = splitSentences(s.text);
  for (let i=0;i<sentenceRanges.length;i+=1) {
    const range = sentenceRanges[i]!;
    const text = s.text.slice(range.start,range.end);
    const local: NarrativeSignal[] = [];
    const collect = (kind:NarrativeSignalKind, terms:readonly string[]) => {
      for (const hit of findTerms(text,terms)) add(kind,text.slice(hit.start,hit.end),range.start+hit.start,range.start+hit.end,i);
    };
    const before = signals.length;
    collect("action",l.action); collect("speech",l.speech);
    const temporalTerms=[...new Set([...l.temporal,...NARRATIVE_SIMULTANEOUS_MARKERS[language],...NARRATIVE_RELATION_TEMPORAL_MARKERS[language]])];
    const allTemporalHits=findTerms(text,temporalTerms);
    const temporalHits=allTemporalHits.filter(hit =>
      !allTemporalHits.some(other =>
        other.start<=hit.start && other.end>=hit.end &&
        (other.end-other.start)>(hit.end-hit.start)
      )
    );
    for(const hit of temporalHits) add("temporal",text.slice(hit.start,hit.end),range.start+hit.start,range.start+hit.end,i);
    collect("negation",l.negation); collect("causal",NARRATIVE_CAUSAL_MARKERS[language]); collect("memory",NARRATIVE_MEMORY_MARKERS[language]); collect("conditional",NARRATIVE_CONDITIONAL_MARKERS[language]); collect("modality",NARRATIVE_MODALITY_MARKERS[language]); collect("pronoun",l.pronouns);
    const questionEnd = text.search(/[?؟？]\s*$/u);
    if (questionEnd >= 0) add("interrogative",text[questionEnd]!,range.start+questionEnd,range.start+questionEnd+1,i);
    for (const r of ranges) {
      const a=Math.max(r.start,range.start), b=Math.min(r.end,range.end);
      if (b>a) add("dialogue",s.text.slice(a,b),a,b,i);
    }
    local.push(...signals.slice(before));
    const hasDialogue = local.some(x=>x.kind==="dialogue" || x.kind==="speech");
    const actionSignals = local.filter(x=>x.kind==="action" || x.kind==="speech");
    const hasAction = actionSignals.length > 0;
    const hasTemporal = local.some(x=>x.kind==="temporal");
    const hasNegation = local.some(x=>x.kind==="negation");
    const hasConditional = local.some(x=>x.kind==="conditional");
    const hasModality = local.some(x=>x.kind==="modality");
    const hasInterrogative = local.some(x=>x.kind==="interrogative");
    // Una oración con varios predicados puede contener varios eventos o una
    // construcción compleja. Sin segmentación sintáctica, no se fusionan en
    // un único evento afirmado.
    // La negación se detecta a nivel de oración, no de alcance: ante cualquier
    // marcador explícito se evita presentar el predicado como afirmado.
    const hasMultiplePredicates = actionSignals.length > 1;
    const interpretation = hasAction && hasConditional ? "hypothetical" : hasAction && hasModality ? "modal" : hasAction && hasInterrogative ? "question" : hasAction && (hasNegation || hasMultiplePredicates ||
      (hasDialogue && local.some(x=>x.kind==="action")))
      ? "ambiguous" : hasDialogue ? "dialogue-candidate" :
      hasAction ? "event-candidate" : hasTemporal ? "ambiguous" : "context-only";
    sentences.push({index:i,evidence:evidence(s,range.start,range.end),signals:local,interpretation});
  }
  const eventCandidates: NarrativeEventCandidate[] = sentences.flatMap(sentence => {
    const predicateSignals = sentence.signals.filter(x => x.kind === "action" || x.kind === "speech");
    if (predicateSignals.length === 0) return [];
    const hasAction = predicateSignals.some(x => x.kind === "action");
    const hasSpeech = predicateSignals.some(x => x.kind === "speech");
    return [{
      id: "ne-" + (sentence.index + 1),
      sentenceIndex: sentence.index,
      evidence: sentence.evidence,
      kind: hasAction && hasSpeech ? "mixed" as const : hasSpeech ? "speech" as const : "action" as const,
      status: sentence.interpretation === "hypothetical" ? "hypothetical" as const : sentence.interpretation === "modal" ? "modal" as const : sentence.interpretation === "question" ? "question" as const : sentence.interpretation === "ambiguous" ? "ambiguous" as const : "candidate" as const,
      predicateSignals,
      temporalSignals: sentence.signals.filter(x => x.kind === "temporal"),
      negationSignals: sentence.signals.filter(x => x.kind === "negation"),
      modalitySignals: sentence.signals.filter(x => x.kind === "modality"),
      participantReferenceSignals: sentence.signals.filter(x => x.kind === "pronoun"),
      dialogueSignals: sentence.signals.filter(x => x.kind === "dialogue")
    }];
  });
  return {
    projectId:s.projectId, documentId:s.documentId, revision:s.revision,
    language:s.language, sentenceCount:sentences.length, dialogueSpanCount:ranges.length,
    eventCandidateCount:sentences.filter(x=>x.interpretation==="event-candidate").length,
    signals, sentences, eventCandidates,
    limitations:Object.freeze([
      "Léxico inicial de formas explícitas: no es un analizador morfológico, sintáctico ni semántico completo.",
      "Las formas flexionadas no incluidas pueden pasar inadvertidas; no se infieren equivalencias ni traducciones.",
      "Los pronombres no se resuelven a personajes; los nombres propios y las entidades no se identifican en esta versión.",
      "Las comillas delimitan diálogo citado, pero no identifican hablante ni distinguen siempre cita de diálogo.",
      "La negación se marca a nivel de oración: no se determina su alcance sintáctico y cualquier predicado co-presente queda ambiguo para evitar afirmarlo indebidamente.",
      "Los marcadores condicionales explícitos vuelven hipotéticos los predicados de la oración completa; todavía no se delimita el alcance de la subordinada ni se interpreta el modo verbal.",
      "Los marcadores léxicos de posibilidad clasifican los predicados de la oración como modales/no confirmados; no se determina el alcance del modal ni se distingue posibilidad epistémica, capacidad, permiso o cortesía.",
      "El signo final de interrogación identifica una oración interrogativa, no su tipo, presuposiciones ni si contiene una pregunta retórica; el predicado no se trata como hecho afirmado.",
      "Los marcadores causales solo identifican conectores explícitos: no determinan causa, efecto, alcance ni causalidad contrafactual.",\n      "Los marcadores de memoria solo detectan menciones explícitas de recuerdo u olvido: no enlazan por sí solos al personaje con el hecho recordado.",\n      "Las señales son candidatas explicables, no hechos narrativos confirmados; causalidad, cronología y contradicción requieren evidencia adicional."
    ])
  };
}
