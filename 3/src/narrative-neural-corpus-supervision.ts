import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface Area2OriginalWriting {
  readonly documentId: string; readonly sourceId: string; readonly baseLanguage: string;
  readonly variantTag: string; readonly partition: string; readonly genre: string; readonly text: string;
  readonly authorshipClass: string; readonly origin: string; readonly humanAuthored: boolean;
  readonly thirdPartyContentUsed: boolean; readonly goldStatus: string;
}
const TASKS: readonly NarrativeNeuralTask[] = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);
const SIGNALS: Readonly<Record<NarrativeNeuralTask, RegExp>> = Object.freeze({
  character: /\b(?:mr|mrs|ms|dr|professor|captain|madam|monsieur|madame|herr|frau|señor|señora|don|dona|signor|signora|先生|小姐|女士|老师|博士|さん|くん|씨|님|السيد|السيدة|श्री|श्रीमती|senhor|senhora)\b|(?:said|replied|asked|whispered|answered|called|dijo|respondió|preguntó|susurró|contesto|chiamò|répondit|fragte|sagte|disse|сказал|говорил|قال|قالت|말했다|述べた|说道|回答|问道)/iu,
  memory: /(?<![\p{L}\p{M}\p{N}])(?:remember(?:ed|s|ing)?|recall(?:ed|s|ing)?|recollect(?:ed|s|ing)?|recollection|reminisc(?:e|ed|ing)|thought back|called to mind|brought back memories|never forgot|could not forget|forget|forgot|forgotten|memory|memories|kept in mind|remind(?:ed|s)?|record(?:ed|s)?|recordaba|recordó|recuerda|recordar|memoria|evocó|evocaba|rememoró|se acordó|se acordaba|no podía olvidar|no olvid(?:ó|ar|aba)|lembrou|lembrava|recordou|recordava|lembrança|memórias|não esqueceu|se souvenir|se souvenait|se rappel(?:er|ait)|mémoire|souvenir|erinner(?:n|te|ung)|gedächtnis|erinnerte sich|ricord(?:are|ò|ava)|si ricordò|вспомн(?:ил|ила|или)|вспоминал|помн(?:ю|ил|ить)|воспоминание|забыл|память|记得|记忆|想起|回想|忘记|覚え|記憶|思い出|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த|vzpomněl|vzpomněla|pamatoval|zapomněl|згадав|згадала|пам[’']ятав|забув|спогад|याद आया|याद किया|यादों|भूल गया|स्मृति|মনে পড়ল|মনে করল|স্মৃতি|ভুলে গেল|நினைவுக்கு வந்தது|நினைவு|மறந்துவிட்டார்|நினைத்தார்|θυμήθηκε|θυμόταν|ξέχασε|ανάμνηση|nhớ lại|hồi tưởng|ký ức|quên|nhớ rằng|hatırla\p{L}*|anıms\p{L}*|anı|anılar|hatıra|unut\p{L}*|inget|mengingat|teringat|mengenang|kenangan|lupa|melupakan|terlupa|به یاد آورد|به‌خاطر آورد|یادآوری|خاطره|فراموش\p{L}*|זכר\p{L}*|זיכרון|נזכר\p{L}*|שכח\p{L}*|נשכח\p{L}*|จำได้|นึกถึง|ระลึก|ความทรงจำ|ลืม|จดจำ|herinner\p{L}*|onthoud\p{L}*|vergeet\p{L}*|vergat|vergaten|vergeten|geheugen|terugdenk\p{L}*|pamięt\p{L}*|wspomin\p{L}*|przypomin\p{L}*|zapomn\p{L}*|pamięć|wspomnien\p{L}*|minn\p{L}*|komma\s+ihåg|kom\s+ihåg|glömm\p{L}*|glöm\p{L}*|mindes|minne|minnen|huske\p{L}*|erindr\p{L}*|glemm\p{L}*|glem\p{L}*|minde|mindes|amint\p{L}*|amintir\p{L}*|uitat|uita\p{L}*|uitaseră|își\s+amintea|și-a\s+amintit|îmi\s+amintesc|își\s+amintește)(?![\p{L}\p{M}\p{N}])/iu,
  event: /\b(?:arrived|left|opened|closed|found|lost|entered|returned|moved|stopped|started|changed|broke|built|carried|discovered|decided|waited|fell|rose|llegó|salió|abrió|cerró|encontró|perdió|entró|regresó|movió|detuvo|comenzó|cambió|construyó|descubrió|decidió|esperó|cayó|arriv|partit|ouvert|fermé|gefunden|ging|kam|tornò|arrivò|открыл|пришел|ушел|打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற)\b/iu,
  dialogue: /^[\t ]*[—–-]\s*\S|["“”«»「」『』‘’]|\b(?:dialogue|conversation|said|replied|asked|whispered|dijo|respondió|preguntó|diálogo|conversación|répondit|demanda|dialog|gespräch|disse|rispose|диалог|сказал|разговор|对话|说道|问道|会話|言った|대화|말했다|संवाद|बोला|حوار|قال|உரையாடல்)\b/imu,
  reference: /\b(?:he|she|they|him|her|them|his|hers|their|theirs|it|its|this|that|these|those|who|whom|whose|él|ella|ellos|ellas|lo|la|le|les|su|sus|este|esta|ese|esa|il|elle|ils|elles|lui|leur|der|die|das|er|sie|ihm|ihr|sein|loro|egli|он|она|они|его|ее|их|это|这个|那个|他们|她们|これ|それ|彼|彼女|그|그녀|그들|वह|वे|उसका|उनका|هو|هي|هم|هذا|ذلك|அவன்|அவள்|அவர்கள்)\b/iu,
  temporal: /\b(?:yesterday|today|tomorrow|morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|ayer|hoy|mañana|anoche|lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hier|aujourd'hui|demain|gestern|heute|morgen|ieri|oggi|domani|вчера|сегодня|завтра|今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை)\b|\b\d{1,4}(?:[-/.年月日:] \d{1,2}){1,3}\b|\b\d{1,2}:\d{2}\b/iu,
  causal: /(?<![\p{L}\p{M}\p{N}])(?:because|therefore|since|so that|a causé|ont causé|causait|causant|causé|verursachte|verursacht|verursachen|führte zu|führen zu|causò|causato|causando|provocò|provocato|вызвал|вызвала|вызвало|вызвали|привёл к|привела к|привело к|привели к|спричинив|спричинила|спричинило|спричинили|أدى إلى|أدت إلى|تسبب في|أدى\s+\p{L}+\s+إلى|أدت\s+\p{L}+\s+إلى|تسبب\s+\p{L}+\s+في|gây ra|menyebabkan|neden oldu|yol açtı|προκάλεσε|גרם ל|גרמה ל|के कारण|की वजह से|as a result|as a consequence|in consequence|consequently|for this reason|the reason was|which caused|which led to|caused|causes|causing|triggered|triggers|triggering|provoked|provokes|provoking|provocó|provocaron|provocaba|provocaban|provocando|provocado|causó|causaron|causaba|causaban|causando|causado|causou|causaram|causava|causando|causado|provocou|provocaram|provocava|provocando|resulted in|results in|resulting in|led to|leads to|leading to|thereby|thus|hence|because of|due to|owing to|thanks to|to avoid|porque|por eso|por lo tanto|para\s+(?:(?:a|o)\s+)?(?:verifica[cç][aã]o|inspe[cç][aã]o|manuten[cç][aã]o|revis[aã]o|controle)|por consiguiente|por\s+(?:una?|el|la)\s+(?:revisi[oó]n|inspecci[oó]n|mantenimiento|control|trabajo|obras?)|para\s+evitar|a causa de|como consecuencia|como consequência|por essa razão|o que levou a|lo que provocó|lo que llevó a|por esta razón|ya que|debido a|pues|por lo que|de modo que|de manera que|así que|de ahí que|a consecuencia de|car|donc|parce que|à cause de|pour\s+(?:le|la|les|un|une)\s+(?:contr[oô]le|v[eé]rification|inspection|maintenance|travaux)|en conséquence|ce qui a provoqué|c'est pourquoi|deshalb|weil|daher|infolgedessen|dadurch|perché|per\s+(?:il|la|lo|l')\s*(?:controllo|verifica|manutenzione|ispezione)|quindi|poiché|di conseguenza|per questo motivo|protože|jelikož|z důvodu|následkem|v důsledku|kvůli|což vedlo k|потому что|поэтому|так как|в результате|из-за|оскільки|через те що|завдяки|внаслідок|унаслідок|що призвело до|因为|因此|所以|由于|结果|なぜなら|だから|ので|そのため|結果として|点検のため|検査のため|保守のため|때문에|그러므로|그 결과|क्योंकि|इसलिए|चूंकि|जिसके कारण|चूँकि|इस कारण|जिससे|नतीजतन|फलस्वरूप|के कारण|इस वजह से|لأن|لذلك|بسبب|لإجراء\s+(?:فحص|مراجعة|صيانة)|ونتيجة لذلك|ஏனெனில்|ஆகவே|இதனால்|ஆகையால்|எனவே|அதனால்|காரணமாக|பெய்ததால்|இதன் விளைவாக|επειδή|διότι|άρα|γι' αυτό|για αυτό|εξαιτίας|λόγω|ως εκ τούτου|συνεπώς|vì|vì vậy|vì thế|bởi vì|do đó|do vậy|cho nên|thành ra|kết quả là|bởi vậy|nhờ|vì lẽ đó|কারণ|তাই|সুতরাং|ফলে|যেহেতু|এ কারণে|যার ফলে|çünkü|bu yüzden|dolayısıyla|sonucunda|sebebiyle|nedeniyle|bu nedenle|bu sebeple|karena|sebab|sehingga|akibatnya|oleh karena itu|maka|lantaran|زیرا|چون|بنابراین|به‌دلیل|به دلیل|در نتیجه|از این رو|به همین دلیل|מפני ש|בגלל|לכן|כתוצאה מכך|עקב|משום ש|เพราะ|เนื่องจาก|ดังนั้น|ส่งผลให้|ด้วยเหตุนี้|จึง)(?![\p{L}\p{M}\p{N}])/iu,
  coherence: /(?<![\p{L}\p{M}\p{N}])(?:however|although|meanwhile|in the meantime|at the same time|in contrast|despite this|nevertheless|nonetheless|on the contrary|afterwards|subsequently|eventually|in turn|in fact|for example|first|next|then|finally|also|in addition|on the other hand|but|yet|sin embargo|aunque|mientras|mientras tanto|al mismo tiempo|aun así|no obstante|por el contrario|más tarde|posteriormente|por otro lado|primero|después|luego|finalmente|además|mais|cependant|en revanche|malgré cela|en même temps|par la suite|ensuite|toutefois|jedoch|währenddessen|inzwischen|zugleich|dennoch|anschließend|schließlich|tuttavia|nel frattempo|allo stesso tempo|nonostante ciò|in seguito|infine|inoltre|nicméně|mezitím|poté|následně|přesto|nakonec|однако|тем не менее|между тем|в то же время|впоследствии|затем|наконец|кроме того|проте|попри це|згодом|потім|водночас|但是|然而|与此同时|尽管如此|相反|随后|首先|接着|最后|また|しかし|その間|それにもかかわらず|その後|最後に|하지만|한편|그럼에도|동시에|이후|먼저|그다음|फिर|हालांकि|इसके बावजूद|इसके अलावा|इस बीच|बाद में|हालाँकि|दूसरी ओर|अंततः|لكن|ومع ذلك|في المقابل|في الوقت نفسه|بعد ذلك|ثم|أخيرا|بالإضافة إلى ذلك|இருப்பினும்|இதற்கிடையில்|அதே நேரத்தில்|பின்னர்|முதலில்|ஆனால்|அதன்பிறகு|மறுபுறம்|இறுதியில்|ωστόσο|ενώ|παράλληλα|στη συνέχεια|έπειτα|αργότερα|τελικά|tuy nhiên|trong khi đó|mặt khác|sau đó|tiếp theo|cuối cùng|đồng thời|dù vậy|তবে|অন্যদিকে|এদিকে|এরপর|তারপর|তবুও|অবশেষে|একই সময়ে)(?![\p{L}\p{M}\p{N}])/iu,
});

const SCRIPT_SIGNALS: Readonly<Partial<Record<NarrativeNeuralTask, RegExp>>> = Object.freeze({
  character: /(?:说道|回答|问道|말했다|대답했다|сказал|говорил|قال|قالت|述べた|言った|சொன்னார்|বলল|বললেন|জিজ্ঞেস|উত্তর\s*দিল|είπε|ρώτησε|απάντησε|ψιθύρισε|disse|respondeu|perguntou|sussurrou|nói|trả\s*lời|hỏi|thì\s*thầm|dedi|yanıtladı|sordu|fısıldadı|kata|menjawab|bertanya|berbisik|řekl|odpověděl|zeptal|сказав|відповів|запитав|אמר|השיב|שאל|گفت|پاسخ\s*داد|پرسید|กล่าว|พูด|ตอบ|ถาม)/iu,
  memory: /(?:记得|记忆|想起|回想|忘记|覚え|記憶|思い出|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த|vzpomněl|vzpomněla|згадав|згадала|याद आया|याद किया|মনে পড়ল|মনে করল|நினைவுக்கு வந்தது|நினைவு|θυμήθηκε|θυμόταν|ξέχασε|ανάμνηση|nhớ lại|hồi tưởng|ký ức|quên|hatırla\p{L}*|anıms\p{L}*|inget|mengingat|teringat|mengenang|kenangan|lupa|melupakan|به یاد آورد|خاطره|فراموش\p{L}*|זכר\p{L}*|זיכרון|נזכר\p{L}*|שכח\p{L}*|จำได้|นึกถึง|ระลึก|ความทรงจำ|ลืม|จดจำ)/iu,
  event: /(?:打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற|এলো|গেল|খুলল|বন্ধ করল|পেল|ফিরল|শুরু|শেষ|ήρθε|έφυγε|άνοιξε|έκλεισε|βρήκε|έχασε|μπήκε|επέστρεψε|άρχισε|τελείωσε|đến|rời|mở|đóng|tìm thấy|mất|bước vào|trở về|bắt đầu|kết thúc|geldi|gitti|açtı|kapattı|buldu|kaybetti|girdi|döndü|başladı|bitti|datang|pergi|membuka|menutup|menemukan|kehilangan|masuk|kembali|mulai|berakhir|řekl|přišel|odešel|otevřel|zavřel|našel|vrátil|почав|прийшов|пішов|відкрив|знайшов|повернувся|آمد|رفت|باز کرد|یافت|برگشت|פתח|הלך|מצא|חזר|มา|ไป|เปิด|ปิด|พบ|กลับมา)/iu,
  reference: /(?:他们|她们|它们|这个|那个|这些|那些|他|她|它|彼女|彼|それ|これ|あれ|그녀|그들|그것|उसका|उनका|वह|वे|هو|هي|هم|هذا|ذلك|هذه|تلك|அவன்|அவள்|அவர்கள்|সে|তিনি|তারা|তার|তাদের|او|آنها|ایشان|เขา|เธอ|พวกเขา|มัน)|(?<![\p{L}\p{M}\p{N}])(?:αυτός|αυτή|αυτοί|αυτές|αυτό|εκείνος|εκείνη|anh ấy|cô ấy|họ|nó|ông ấy|bà ấy|dia|ele|ela|eles|elas|ona|oni|он|она|они|его|ее|jeho|její|их|він|вона|вони|його|її|אתה|הוא|היא|הם|הן)(?![\p{L}\p{M}\p{N}])|(?<![\p{L}\p{M}\p{N}])o(?=\s+(?:dedi|geldi|gitti|açtı|kapattı|buldu|döndü|geri\s+döndü))(?![\p{L}\p{M}\p{N}])/iu,
  temporal: /(?:今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை|গতকাল|আজ|আগামীকাল|χθες|σήμερα|αύριο|hôm qua|hôm nay|ngày mai|dün|bugün|yarın|kemarin|hari ini|besok|včera|dnes|zítra|вчора|сьогодні|завтра|دیروز|امروز|فردا|אתמול|היום|מחר|เมื่อวาน|วันนี้|พรุ่งนี้)/iu,
  causal: /(?:因为|因此|所以|由于|结果|أدى إلى|أدت إلى|تسبب في|gây ra|menyebabkan|neden oldu|yol açtı|προκάλεσε|גרם ל|גרמה ל|स्पष्ट कारण से|इसके कारण|की वजह से|なぜなら|だから|ので|そのため|結果として|点検のため|検査のため|保守のため|때문에|그러므로|그 결과|क्योंकि|इसलिए|चूंकि|जिसके कारण|لأن|لذلك|بسبب|ونتيجة لذلك|ஏனெனில்|ஆகவே|இதனால்|protože|jelikož|оскільки|через те|внаслідок|কারণ|তাই|সুতরাং|ফলে|যেহেতু|इस कारण|जिससे|नतीजतन|ஆகையால்|எனவே|அதனால்|காரணமாக|επειδή|διότι|άρα|εξαιτίας|λόγω|συνεπώς|vì|vì vậy|vì thế|bởi vì|do đó|do vậy|cho nên|thành ra|kết quả là|çünkü|bu yüzden|dolayısıyla|sonucunda|sebebiyle|nedeniyle|bu nedenle|bu sebeple|karena|sebab|sehingga|akibatnya|oleh karena itu|maka|lantaran|زیرا|چون|بنابراین|به‌دلیل|به دلیل|در نتیجه|از این رو|به همین دلیل|מפני ש|בגלל|לכן|כתוצאה מכך|עקב|משום ש|เพราะ|เนื่องจาก|ดังนั้น|ส่งผลให้|ด้วยเหตุนี้|จึง)/iu,
  coherence: /(?:但是|然而|与此同时|尽管如此|相反|随后|首先|接着|最后|また|しかし|その間|それにもかかわらず|その後|最後に|하지만|한편|그럼에도|동시에|이후|먼저|그다음|फिर|हालांकि|इसके बावजूद|इसके अलावा|इस बीच|बाद में|لكن|ومع ذلك|في المقابل|في الوقت نفسه|بعد ذلك|ثم|أخيرا|بالإضافة إلى ذلك|இருப்பினும்|இதற்கிடையில்|அதே நேரத்தில்|பின்னர்|முதலில்|nicméně|mezitím|poté|následně|přesto|nakonec|однак|проте|згодом|потім|водночас|তবে|অন্যদিকে|এদিকে|এরপর|তারপর|তবুও|অবশেষে|একই সময়ে|हालाँकि|दूसरी ओर|अंततः|ஆனால்|அதன்பிறகு|மறுபுறம்|இறுதியில்|ωστόσο|ενώ|παράλληλα|στη συνέχεια|έπειτα|αργότερα|τελικά|tuy nhiên|trong khi đó|mặt khác|sau đó|tiếp theo|cuối cùng|đồng thời|dù vậy|ancak|bununla birlikte|öte yandan|sonra|ardından|namun|sementara itu|sebaliknya|selanjutnya|namun|trotzdem|dennoch|přesto|nicméně|проте|однак|עם זאת|אבל|אולם|در عین حال|با این حال|اما|با وجود این|อย่างไรก็ตาม|แต่|ในขณะเดียวกัน|ต่อมา)/iu,
});

function hasSignal(task: NarrativeNeuralTask, text: string): boolean {
  // Labels must be inferable from model input; genre metadata is not part of the encoder.
  // Using genre here creates label leakage and makes dialogue/character calibration fail.
  return SIGNALS[task].test(text) || (SCRIPT_SIGNALS[task]?.test(text) ?? false);
}

/** Uses exactly the same span boundaries as annotation so split balancing
 * measures the paragraph-level examples consumed by the model, not a
 * document-level any-match proxy. */
function area2WeakLabelSpans(document: Pick<Area2SplitDocument, "text" | "genre">): readonly string[] {
  if (typeof document.text !== "string" || !document.text.trim()) return [];
  const chunks = /dialogue|scene/iu.test(document.genre ?? "")
    ? document.text.split(/\r?\n+/u)
    : document.text.split(/\r?\n\s*\r?\n/u);
  const spans = chunks.map(chunk => chunk.trim()).filter(Boolean);
  return spans.length ? spans : [document.text];
}

function countArea2PositiveSpans(document: Area2SplitDocument): Readonly<Record<NarrativeNeuralTask, number>> {
  const spans = area2WeakLabelSpans(document);
  return Object.fromEntries(TASKS.map(task => [
    task, spans.filter(span => hasSignal(task, span)).length
  ])) as Record<NarrativeNeuralTask, number>;
}

/** Exposes the deterministic weak-label signal without claiming human annotation. */
export function hasNarrativeWeakSignal(task: NarrativeNeuralTask, text: string, genre = ""): boolean {
  if (!TASKS.includes(task) || typeof text !== "string" || typeof genre !== "string") {
    throw new TypeError("La señal narrativa débil requiere tarea y texto válidos.");
  }
  return hasSignal(task, text);
}

export interface Area2SplitDocument {
  readonly documentId: string;
  readonly sourceId: string;
  readonly baseLanguage: string;
  readonly variantTag: string;
  readonly partition: string;
  /** Original project text is inspected only for deterministic weak-label stratification. */
  readonly text?: string;
  readonly genre?: string;
}
function stableSplitRank(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
/**
 * Rebalances only the original development/validation material by exact
 * language+variant. The existing test partition is immutable and never enters
 * training or calibration. Every source work remains in exactly one split.
 */
export function rebalanceArea2OriginalWritingSplits<T extends Area2SplitDocument>(
  documents: readonly T[]
): readonly (Omit<T, "partition"> & { readonly partition: "development" | "validation" | "test" })[] {
  if (!Array.isArray(documents) || documents.length === 0 || documents.length > 100000) {
    throw new RangeError("Se requiere una lista acotada de documentos originales.");
  }
  const documentIds = new Set<string>();
  const sourceIds = new Set<string>();
  const groups = new Map<string, T[]>();
  for (const document of documents) {
    if (!document || typeof document.documentId !== "string" || !document.documentId.trim() ||
        typeof document.sourceId !== "string" || !document.sourceId.trim() ||
        typeof document.baseLanguage !== "string" || !document.baseLanguage.trim() ||
        typeof document.variantTag !== "string" || !document.variantTag.trim() ||
        !["development", "validation", "test"].includes(document.partition) ||
        (document.text !== undefined && typeof document.text !== "string")) {
      throw new TypeError("Documento original o partición inválidos.");
    }
    if (documentIds.has(document.documentId) || sourceIds.has(document.sourceId)) {
      throw new RangeError("Los IDs de documento y source deben ser únicos.");
    }
    documentIds.add(document.documentId);
    sourceIds.add(document.sourceId);
    const key = document.baseLanguage + "/" + document.variantTag;
    const group = groups.get(key) ?? [];
    group.push(document);
    groups.set(key, group);
  }

  type GroupPlan = { key: string; candidates: T[]; remaining: number };
  const plans: GroupPlan[] = [];
  const pool: T[] = [];
  for (const [key, group] of groups) {
    const development = group.filter(document => document.partition === "development");
    const validation = group.filter(document => document.partition === "validation");
    const evaluation = group.filter(document => document.partition === "test");
    // Preserve the established per-variant holdout size; only choose *which*
    // original development/validation works enter calibration.
    const developmentCalibration = development.length >= 5
      ? Math.max(1, Math.floor(development.length * 0.2)) : 0;
    const validationCalibration = Math.floor(validation.length / 2);
    const candidates = [...development, ...validation].sort((a, b) =>
      stableSplitRank(key + ":" + a.sourceId) - stableSplitRank(key + ":" + b.sourceId));
    const remaining = developmentCalibration + validationCalibration;
    if (remaining > candidates.length || evaluation.length !== group.filter(x => x.partition === "test").length) {
      throw new RangeError("Cuota de calibración inválida para " + key + ".");
    }
    plans.push({ key, candidates, remaining });
    pool.push(...candidates);
    for (const document of evaluation) {
      // Test is immutable and never participates in the calibration selection.
      void document;
    }
  }

  const totalCalibration = plans.reduce((sum, plan) => sum + plan.remaining, 0);
  if (pool.length === 0 || totalCalibration === 0) {
    throw new RangeError("Se requieren documentos de desarrollo/calibración para estratificar.");
  }
  const spanCounts = new Map(pool.map(document => [document.documentId, countArea2PositiveSpans(document)]));
  const totalPositive = Object.fromEntries(TASKS.map(task => [
    task, pool.reduce((sum, document) => sum + spanCounts.get(document.documentId)![task], 0)
  ])) as Record<NarrativeNeuralTask, number>;
  const totalPositiveWorks = Object.fromEntries(TASKS.map(task => [
    task, pool.filter(document => spanCounts.get(document.documentId)![task] > 0).length
  ])) as Record<NarrativeNeuralTask, number>;
  const calibrationWorkTarget = Object.fromEntries(TASKS.map(task => {
    const positiveWorks = totalPositiveWorks[task];
    // Keep at least five independent positive works in train; calibration
    // support is capped by the available positive-work count.
    const calibrationWorkCap = task === "memory" && totalPositive[task] <= positiveWorks && (positiveWorks <= 7 || (pool.length <= 24 && positiveWorks <= 10))
      ? 1
      : Math.min(task === "causal" ? 5 : positiveWorks <= 24 ? 6 : 10, positiveWorks - 5);
    return [task, positiveWorks < 7 ? 0 : Math.min(calibrationWorkCap, positiveWorks - 5)];
  })) as Record<NarrativeNeuralTask, number>;
  const totalPoolSpans = pool.reduce((sum, document) => sum + area2WeakLabelSpans(document).length, 0);
  const selectedPositive = Object.fromEntries(TASKS.map(task => [task, 0])) as Record<NarrativeNeuralTask, number>;
  const selectedPositiveWorks = Object.fromEntries(TASKS.map(task => [task, 0])) as Record<NarrativeNeuralTask, number>;
  let selectedCalibrationSpans = 0;
  const assigned = new Map<string, "development" | "validation">();
  const selected = new Set<string>();

  // Deterministic iterative stratification: spend calibration slots first on
  // rare positive narrative signals (memory/causality included), while keeping
  // exact locale quotas and the entire test partition untouched.
  while (plans.some(plan => plan.remaining > 0)) {
    let bestPlan: GroupPlan | undefined;
    let bestDocument: T | undefined;
    // Scores are marginal reductions in prevalence error and may be negative
    // when every remaining candidate is imperfect; still choose the least-bad
    // candidate so exact per-variant calibration quotas can always be filled.
    let bestScore = Number.NEGATIVE_INFINITY;
    let bestTie = Number.MAX_SAFE_INTEGER;
    for (const plan of plans) {
      if (plan.remaining <= 0) continue;
      for (const document of plan.candidates) {
        if (selected.has(document.documentId)) continue;
        let score = 0;
        const counts = spanCounts.get(document.documentId)!;
        const candidateSpans = area2WeakLabelSpans(document).length;
        // Keep at least five independent positive works in train.
        const wouldStarveTraining = TASKS.some(task => counts[task] > 0 &&
          (totalPositiveWorks[task] < 7 || totalPositiveWorks[task] - selectedPositiveWorks[task] - 1 < 5));
        if (wouldStarveTraining) continue;
        // Once the rare-memory calibration quota is met, keep additional
        // memory-positive works in train rather than spending every remaining
        // locale slot on the same sparse signal.
        if (calibrationWorkTarget.memory > 0 &&
            selectedPositiveWorks.memory >= calibrationWorkTarget.memory && counts.memory > 0) continue;
        // Causal evidence is exceptionally sparse in DATA-77. Reserve only
        // five independent positive works for calibration (the minimum
        // support target) and keep every additional positive work in train.
        if (calibrationWorkTarget.causal > 0 &&
            selectedPositiveWorks.causal >= calibrationWorkTarget.causal && counts.causal > 0) continue;
        // Minimize calibration-vs-pool prevalence drift, not merely the
        // number of positive spans. This explicitly penalizes multi-turn
        // documents that would overshoot a task's calibration prevalence.
        const nextSpanCount = selectedCalibrationSpans + candidateSpans;
        for (const task of TASKS) {
          // Documents without text are valid for deterministic locale-only
          // splitting. With no span evidence, drift is undefined rather than
          // NaN; leave this task neutral and use the stable tie-breaker.
          if (totalPoolSpans > 0) {
            const prevalence = totalPositive[task] / totalPoolSpans;
            const singleWorkSupportPending = calibrationWorkTarget[task] === 1 &&
              selectedPositiveWorks[task] === 0 && counts[task] > 0;
            if (!singleWorkSupportPending) {
              const beforeError = Math.abs(selectedPositive[task] - prevalence * selectedCalibrationSpans);
              const afterError = Math.abs(selectedPositive[task] + counts[task] - prevalence * nextSpanCount);
              score += (beforeError - afterError) / Math.sqrt(Math.max(1, totalPositive[task]));
            }
          }
          if (calibrationWorkTarget[task] > selectedPositiveWorks[task] && counts[task] > 0) {
            // Meet sparse calibration support with the smallest positive work
            // first. This keeps one multi-paragraph source from dominating the
            // paragraph-level prevalence of a small calibration partition.
            score += calibrationWorkTarget[task] === 1
              // A sparse memory quota is a hard stratification priority, not
              // a weak bonus that unrelated task-prevalence gains can cancel.
              // Prefer the smallest positive work to avoid paragraph-heavy
              // sources overwhelming a small calibration partition.
              ? 1_000 - counts[task] * 100
              : 2;
          }
        }
        const tie = stableSplitRank(plan.key + ":calibration:" + document.sourceId);
        if (score > bestScore + 1e-12 || (Math.abs(score - bestScore) <= 1e-12 && tie < bestTie)) {
          bestPlan = plan;
          bestDocument = document;
          bestScore = score;
          bestTie = tie;
        }
      }
    }
    if (!bestPlan || !bestDocument) throw new Error("No se pudo completar la estratificación de calibración.");
    selected.add(bestDocument.documentId);
    assigned.set(bestDocument.documentId, "validation");
    bestPlan.remaining -= 1;
    const selectedCounts = spanCounts.get(bestDocument.documentId)!;
    selectedCalibrationSpans += area2WeakLabelSpans(bestDocument).length;
    for (const task of TASKS) {
      selectedPositive[task] += selectedCounts[task];
      if (selectedCounts[task] > 0) selectedPositiveWorks[task] += 1;
    }
  }

  for (const plan of plans) {
    for (const document of plan.candidates) {
      if (!selected.has(document.documentId)) assigned.set(document.documentId, "development");
    }
  }
  return Object.freeze(documents.map(document => Object.freeze({
    ...document,
    partition: document.partition === "test" ? "test" : assigned.get(document.documentId)!
  })));
}


/**
 * Aggregates weak-label support by task and immutable work split.
 * The test split is reported for post-run diagnosis only and is never
 * consumed by training, calibration, candidate selection, or thresholds.
 * Raw text and document identifiers are deliberately excluded.
 */
export function summarizeNarrativeWeakLabelSupportBySplit(
  examples: readonly NarrativeNeuralExample[]
): Readonly<Record<string, unknown>> {
  if (!Array.isArray(examples) || examples.length === 0 || examples.length > 2_000_000) {
    throw new RangeError("Se requiere una colección acotada de ejemplos de supervisión.");
  }
  const splits = ["train", "calibration", "test"] as const;
  const summary: Record<string, unknown> = {};
  for (const task of TASKS) {
    type SplitSupport = { examples: number; positive: number; negative: number; positivePrevalence: number };
    const emptySupport = (): SplitSupport => ({ examples: 0, positive: 0, negative: 0, positivePrevalence: 0 });
    const bySplit: Record<typeof splits[number], SplitSupport> = {
      train: emptySupport(), calibration: emptySupport(), test: emptySupport()
    };
    for (const split of splits) {
      const rows = examples.filter(example => example.task === task && example.provenance?.split === split);
      if (rows.some(example => example.label !== "signal-present" && example.label !== "signal-absent")) {
        throw new TypeError("Etiqueta débil inválida en " + task + "/" + split + ".");
      }
      const positive = rows.filter(example => example.label === "signal-present").length;
      const negative = rows.length - positive;
      bySplit[split] = {
        examples: rows.length,
        positive,
        negative,
        positivePrevalence: rows.length ? positive / rows.length : 0
      };
    }
    const trainPrevalence = bySplit.train.positivePrevalence;
    const ratio = (split: "calibration" | "test") =>
      trainPrevalence > 0 ? bySplit[split].positivePrevalence / trainPrevalence : null;
    summary[task] = {
      ...bySplit,
      calibrationToTrainPositivePrevalenceRatio: ratio("calibration"),
      testToTrainPositivePrevalenceRatio: ratio("test")
    };
  }
  return Object.freeze({
    schemaVersion: "1.0.0",
    labelQuality: "project-original-weak-label-not-human-gold",
    selectionUsage: "diagnostic-only; excluded from gradients, calibration, threshold fitting, and candidate selection",
    splitUnit: "original-work",
    byTask: Object.freeze(summary)
  });
}

/** Explainable weak labels from project-owned original writing; never human/gold annotations. */
export function annotateArea2OriginalWriting(document: Area2OriginalWriting): readonly NarrativeNeuralExample[] {
  if (!document || typeof document.text !== "string" || !document.text.trim() ||
      !document.documentId || !document.sourceId || !document.baseLanguage || !document.variantTag ||
      document.authorshipClass !== "assistant-generated-original-project-writing" ||
      document.origin !== "project-created" || document.humanAuthored !== false ||
      document.thirdPartyContentUsed !== false || document.goldStatus !== "not-gold" ||
      !["development","validation","test"].includes(document.partition)) {
    throw new TypeError("Solo se admite escritura original del proyecto con procedencia íntegra y sin contenido de terceros.");
  }
  const split = document.partition === "test" ? "test" : document.partition === "validation" ? "calibration" : "train";
  // Keep paragraph order as recurrent continuity within one original document.
  // Documents remain the split unit, so no paragraph can leak across partitions.
  const paragraphs:Array<{text:string;offset:number}>=[];
  let cursor=0;
  const dialogueTurns=/dialogue|scene/iu.test(document.genre)
    ?document.text.split(/\r?\n+/u)
    :document.text.split(/\r?\n\s*\r?\n/u);
  for(const raw of dialogueTurns){
    const text=raw.trim();
    if(!text)continue;
    const offset=document.text.indexOf(text,cursor);
    if(offset<0)throw new Error("No se pudo reconciliar un párrafo con su offset de origen.");
    paragraphs.push({text,offset});
    cursor=offset+text.length;
  }
  if(paragraphs.length===0)paragraphs.push({text:document.text,offset:0});
  return Object.freeze(paragraphs.flatMap((paragraph,sequenceIndex)=>TASKS.map(task=>Object.freeze({
    id: document.documentId + ":" + task + ":span:" + sequenceIndex,
    task, text: paragraph.text,
    label: hasSignal(task, paragraph.text) ? "signal-present" : "signal-absent",
    language: document.baseLanguage, variant: document.variantTag,
    continuity:Object.freeze({continuityId:document.documentId,sequenceIndex,sequenceOffset:paragraph.offset}),
    provenance: Object.freeze({
      origin: "project-original" as const, sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      workId: document.documentId, release: "DATA-77-1940", licenseId: "project-created-internal",
      rightsVerified: true, purpose: split === "test" ? "evaluation" as const : split === "calibration" ? "calibration" as const : "training" as const, split
    })
  }))));
}
export const NARRATIVE_NEURAL_WEAK_SUPERVISION_TASKS = TASKS;
