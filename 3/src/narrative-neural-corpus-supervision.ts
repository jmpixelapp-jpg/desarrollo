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
  memory: /(?<![\p{L}\p{M}\p{N}])(?:remember(?:ed|s|ing)?|recall(?:ed|s|ing)?|recollect(?:ed|s|ing)?|recollection|reminisc(?:e|ed|ing)|thought back|called to mind|brought back memories|never forgot|could not forget|forget|forgot|forgotten|memory|memories|kept in mind|remind(?:ed|s)?|record(?:ed|s)?|recordaba|recordó|recuerda|recordar|memoria|evocó|evocaba|rememoró|se acordó|se acordaba|no podía olvidar|no olvid(?:ó|ar|aba)|lembrou|lembrava|recordou|recordava|lembrança|memórias|não esqueceu|se souvenir|se souvenait|se rappel(?:er|ait)|mémoire|souvenir|erinner(?:n|te|ung)|gedächtnis|erinnerte sich|ricord(?:are|ò|ava)|si ricordò|вспомн(?:ил|ила|или)|вспоминал|помн(?:ю|ил|ить)|воспоминание|забыл|память|记得|记忆|想起|回想|忘记|覚え|記憶|思い出|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த|vzpomněl|vzpomněla|pamatoval|zapomněl|згадав|згадала|пам[’']ятав|забув|спогад|याद आया|याद किया|यादों|भूल गया|स्मृति|মনে পড়ল|মনে করল|স্মৃতি|ভুলে গেল|நினைவுக்கு வந்தது|நினைவு|மறந்துவிட்டார்|நினைத்தார்|θυμήθηκε|θυμόταν|ξέχασε|ανάμνηση|nhớ lại|hồi tưởng|ký ức|quên|nhớ rằng|hatırla\p{L}*|anıms\p{L}*|anı|anılar|hatıra|unut\p{L}*|inget|mengingat|teringat|mengenang|kenangan|lupa|melupakan|terlupa|به یاد آورد|به‌خاطر آورد|یادآوری|خاطره|فراموش\p{L}*|זכר\p{L}*|זיכרון|נזכר\p{L}*|שכח\p{L}*|נשכח\p{L}*|จำได้|นึกถึง|ระลึก|ความทรงจำ|ลืม|จดจำ)(?![\p{L}\p{M}\p{N}])/iu,
  event: /\b(?:arrived|left|opened|closed|found|lost|entered|returned|moved|stopped|started|changed|broke|built|carried|discovered|decided|waited|fell|rose|llegó|salió|abrió|cerró|encontró|perdió|entró|regresó|movió|detuvo|comenzó|cambió|construyó|descubrió|decidió|esperó|cayó|arriv|partit|ouvert|fermé|gefunden|ging|kam|tornò|arrivò|открыл|пришел|ушел|打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற)\b/iu,
  dialogue: /^[\t ]*[—–-]\s*\S|["“”«»「」『』‘’]|\b(?:dialogue|conversation|said|replied|asked|whispered|dijo|respondió|preguntó|diálogo|conversación|répondit|demanda|dialog|gespräch|disse|rispose|диалог|сказал|разговор|对话|说道|问道|会話|言った|대화|말했다|संवाद|बोला|حوار|قال|உரையாடல்)\b/imu,
  reference: /\b(?:he|she|they|him|her|them|his|hers|their|theirs|it|its|this|that|these|those|who|whom|whose|él|ella|ellos|ellas|lo|la|le|les|su|sus|este|esta|ese|esa|il|elle|ils|elles|lui|leur|der|die|das|er|sie|ihm|ihr|sein|loro|egli|он|она|они|его|ее|их|это|这个|那个|他们|她们|これ|それ|彼|彼女|그|그녀|그들|वह|वे|उसका|उनका|هو|هي|هم|هذا|ذلك|அவன்|அவள்|அவர்கள்)\b/iu,
  temporal: /(?<![\p{L}\p{M}\p{N}])(?:before|after|beforehand|afterward|afterwards|then|later|earlier|next|previously|subsequently|thereafter|following|preceding|at first|first|finally|the next day|the following day|the previous day|the day before|the day after|yesterday|today|tomorrow|last night|this morning|next morning|the next morning|antes de|después|despues|luego|más tarde|mas tarde|más temprano|al día siguiente|al dia siguiente|el día anterior|el dia anterior|ayer|hoy|mañana|anoche|posteriormente|a continuación|a continuacion|prima|dopo|prima di|in seguito|successivamente|poi|più tardi|piu tardi|ieri|oggi|domani|dann|danach|zuvor|später|spaeter|anschließend|anschliessend|gestern|heute|morgen|вчера|сегодня|завтра|вначале|сначала|затем|потом|позже|ранее|на следующий день|昨天|今天|明天|之后|然后|后来|此前|之前|以后|次日|昨日|今日|翌日|その後|そのあと|前に|後で|翌日|먼저|그다음|그 다음|이후|나중에|다음 날|다음날|어제|오늘|내일|আগে|তারপর|পরে|পরের দিন|कल|आज|पहले|फिर|बाद में|अगले दिन|قبل|بعد|ثم|لاحقًا|لاحقا|في اليوم التالي|أمس|اليوم|غدا|பிறகு|அதன்பிறகு|முன்பு|அடுத்த நாள்|நேற்று|இன்று|நாளை|sau đó|tiếp theo|trước đó|ngày hôm sau|sonra|önce|daha sonra|ertesi gün|kemudian|sebelumnya|selanjutnya|keesokan harinya|بعد از آن|سپس|پیش از آن|روز بعد|לאחר מכן|קודם לכן|למחרת|מחר|אתמול|จากนั้น|ก่อนหน้า|วันถัดไป)(?![\p{L}\p{M}\p{N}])/iu,
  causal: /(?<![\p{L}\p{M}\p{N}])(?:because|therefore|since|so that|as a result|as a consequence|in consequence|consequently|for this reason|the reason was|which caused|which led to|resulting in|leading to|thereby|thus|hence|because of|due to|owing to|thanks to|porque|por eso|por lo tanto|por consiguiente|a causa de|como consecuencia|como consequência|por essa razão|o que levou a|lo que provocó|lo que llevó a|por esta razón|ya que|debido a|pues|por lo que|de modo que|de manera que|así que|de ahí que|a consecuencia de|car|donc|parce que|à cause de|en conséquence|ce qui a provoqué|c'est pourquoi|deshalb|weil|daher|infolgedessen|dadurch|perché|quindi|poiché|di conseguenza|per questo motivo|protože|jelikož|z důvodu|následkem|v důsledku|kvůli|což vedlo k|потому что|поэтому|так как|в результате|из-за|оскільки|через те що|завдяки|внаслідок|унаслідок|що призвело до|因为|因此|所以|由于|结果|なぜなら|だから|ので|そのため|結果として|때문에|그러므로|그 결과|क्योंकि|इसलिए|चूंकि|जिसके कारण|चूँकि|इस कारण|जिससे|नतीजतन|फलस्वरूप|के कारण|इस वजह से|لأن|لذلك|بسبب|ونتيجة لذلك|ஏனெனில்|ஆகவே|இதனால்|ஆகையால்|எனவே|அதனால்|காரணமாக|பெய்ததால்|இதன் விளைவாக|επειδή|διότι|άρα|γι' αυτό|για αυτό|εξαιτίας|λόγω|ως εκ τούτου|συνεπώς|vì|vì vậy|vì thế|bởi vì|do đó|do vậy|cho nên|thành ra|kết quả là|bởi vậy|nhờ|vì lẽ đó|কারণ|তাই|সুতরাং|ফলে|যেহেতু|এ কারণে|যার ফলে|çünkü|bu yüzden|dolayısıyla|sonucunda|sebebiyle|nedeniyle|bu nedenle|bu sebeple|karena|sebab|sehingga|akibatnya|oleh karena itu|maka|lantaran|زیرا|چون|بنابراین|به‌دلیل|به دلیل|در نتیجه|از این رو|به همین دلیل|מפני ש|בגלל|לכן|כתוצאה מכך|עקב|משום ש|เพราะ|เนื่องจาก|ดังนั้น|ส่งผลให้|ด้วยเหตุนี้|จึง)(?![\p{L}\p{M}\p{N}])/iu,
  coherence: /(?<![\p{L}\p{M}\p{N}])(?:however|although|meanwhile|in the meantime|at the same time|in contrast|despite this|nevertheless|nonetheless|on the contrary|afterwards|subsequently|eventually|in turn|in fact|for example|first|next|then|finally|also|in addition|on the other hand|but|yet|sin embargo|aunque|mientras|mientras tanto|al mismo tiempo|aun así|no obstante|por el contrario|más tarde|posteriormente|por otro lado|primero|después|luego|finalmente|además|mais|cependant|en revanche|malgré cela|en même temps|par la suite|ensuite|toutefois|jedoch|währenddessen|inzwischen|zugleich|dennoch|anschließend|schließlich|tuttavia|nel frattempo|allo stesso tempo|nonostante ciò|in seguito|infine|inoltre|nicméně|mezitím|poté|následně|přesto|nakonec|однако|тем не менее|между тем|в то же время|впоследствии|затем|наконец|кроме того|проте|попри це|згодом|потім|водночас|但是|然而|与此同时|尽管如此|相反|随后|首先|接着|最后|また|しかし|その間|それにもかかわらず|その後|最後に|하지만|한편|그럼에도|동시에|이후|먼저|그다음|फिर|हालांकि|इसके बावजूद|इसके अलावा|इस बीच|बाद में|हालाँकि|दूसरी ओर|अंततः|لكن|ومع ذلك|في المقابل|في الوقت نفسه|بعد ذلك|ثم|أخيرا|بالإضافة إلى ذلك|இருப்பினும்|இதற்கிடையில்|அதே நேரத்தில்|பின்னர்|முதலில்|ஆனால்|அதன்பிறகு|மறுபுறம்|இறுதியில்|ωστόσο|ενώ|παράλληλα|στη συνέχεια|έπειτα|αργότερα|τελικά|tuy nhiên|trong khi đó|mặt khác|sau đó|tiếp theo|cuối cùng|đồng thời|dù vậy|তবে|অন্যদিকে|এদিকে|এরপর|তারপর|তবুও|অবশেষে|একই সময়ে)(?![\p{L}\p{M}\p{N}])/iu,
});

// CJK and several agglutinative scripts do not place spaces around temporal connectives.\n// Keep a dedicated unbounded matcher so a valid cue followed by a noun is not rejected.\nconst SCRIPT_TEMPORAL_CONNECTIVES = /(?:昨天|今天|明天|之后|然後|然后|后来|此前|之前|以后|次日|昨日|今日|翌日|その後|そのあと|前に|後で|翌日|먼저|그다음|그 다음|이후|나중에|다음 날|다음날|어제|오늘|내일|আগে|তারপর|পরে|পরের দিন|कल|आज|पहले|फिर|बाद में|अगले दिन|قبل|بعد|ثم|لاحقًا|لاحقا|في اليوم التالي|أمس|اليوم|غدا|பிறகு|பின்னர்|அதன்பிறகு|முன்பு|அடுத்த நாள்|நேற்று|இன்று|நாளை|sau đó|tiếp theo|trước đó|ngày hôm sau|จากนั้น|ก่อนหน้า|วันถัดไป)/iu;\n\nconst SCRIPT_SIGNALS: Readonly<Partial<Record<NarrativeNeuralTask, RegExp>>> = Object.freeze({
  character: /(?:说道|回答|问道|말했다|대답했다|сказал|говорил|قال|قالت|述べた|言った|சொன்னார்)/iu,
  memory: /(?:记得|记忆|想起|回想|忘记|覚え|記憶|思い出|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த|vzpomněl|vzpomněla|згадав|згадала|याद आया|याद किया|মনে পড়ল|মনে করল|நினைவுக்கு வந்தது|நினைவு|θυμήθηκε|θυμόταν|ξέχασε|ανάμνηση|nhớ lại|hồi tưởng|ký ức|quên|hatırla\p{L}*|anıms\p{L}*|inget|mengingat|teringat|mengenang|kenangan|lupa|melupakan|به یاد آورد|خاطره|فراموش\p{L}*|זכר\p{L}*|זיכרון|נזכר\p{L}*|שכח\p{L}*|จำได้|นึกถึง|ระลึก|ความทรงจำ|ลืม|จดจำ)/iu,
  event: /(?:打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற)/iu,
  reference: /(?:他们|她们|它们|这个|那个|这些|那些|他|她|它|彼女|彼|それ|これ|あれ|그녀|그들|그것|उसका|उनका|वह|वे|هو|هي|هم|هذا|ذلك|هذه|تلك|அவன்|அவள்|அவர்கள்)/iu,
  // Temporal relations are also expressed by ordering connectives, not only calendar words.
  // Unicode boundaries avoid ASCII \\b failures in CJK and other scripts.
  temporal: /(?<![\\p{L}\\p{M}\\p{N}])(?:before|after|beforehand|afterward|afterwards|then|later|earlier|next|previously|subsequently|thereafter|following|preceding|at first|first|finally|the next day|the following day|the previous day|the day before|the day after|antes de|después de|despues de|luego|más tarde|mas tarde|más temprano|al día siguiente|al dia siguiente|el día anterior|el dia anterior|posteriormente|a continuación|a continuacion|prima|dopo|prima di|in seguito|successivamente|poi|più tardi|piu tardi|prima|dann|danach|zuvor|später|spaeter|anschließend|anschliessend|вначале|сначала|затем|потом|позже|ранее|на следующий день|之后|然后|后来|此前|之前|以后|次日|翌日|その後|そのあと|前に|後で|翌日|먼저|그다음|그 다음|이후|나중에|다음 날|다음날|আগে|তারপর|পরে|পরের দিন|पहले|फिर|बाद में|अगले दिन|قبل|بعد|ثم|لاحقًا|لاحقا|في اليوم التالي|பிறகு|அதன்பிறகு|முன்பு|அடுத்த நாள்|sau đó|tiếp theo|trước đó|ngày hôm sau|sonra|önce|daha sonra|ertesi gün|kemudian|sebelumnya|selanjutnya|keesokan harinya|بعد از آن|سپس|پیش از آن|روز بعد|לאחר מכן|קודם לכן|למחרת|จากนั้น|ก่อนหน้า|วันถัดไป)(?![\\p{L}\\p{M}\\p{N}])/iu,
  causal: /(?:因为|因此|所以|由于|结果|なぜなら|だから|ので|そのため|結果として|때문에|그러므로|그 결과|क्योंकि|इसलिए|चूंकि|जिसके कारण|لأن|لذلك|بسبب|ونتيجة لذلك|ஏனெனில்|ஆகவே|இதனால்|protože|jelikož|оскільки|через те|внаслідок|কারণ|তাই|সুতরাং|ফলে|যেহেতু|इस कारण|जिससे|नतीजतन|ஆகையால்|எனவே|அதனால்|காரணமாக|επειδή|διότι|άρα|εξαιτίας|λόγω|συνεπώς|vì|vì vậy|vì thế|bởi vì|do đó|do vậy|cho nên|thành ra|kết quả là|çünkü|bu yüzden|dolayısıyla|sonucunda|sebebiyle|nedeniyle|bu nedenle|bu sebeple|karena|sebab|sehingga|akibatnya|oleh karena itu|maka|lantaran|زیرا|چون|بنابراین|به‌دلیل|به دلیل|در نتیجه|از این رو|به همین دلیل|מפני ש|בגלל|לכן|כתוצאה מכך|עקב|משום ש|เพราะ|เนื่องจาก|ดังนั้น|ส่งผลให้|ด้วยเหตุนี้|จึง)/iu,
  coherence: /(?:但是|然而|与此同时|尽管如此|相反|随后|首先|接着|最后|また|しかし|その間|それにもかかわらず|その後|最後に|하지만|한편|그럼에도|동시에|이후|먼저|그다음|फिर|हालांकि|इसके बावजूद|इसके अलावा|इस बीच|बाद में|لكن|ومع ذلك|في المقابل|في الوقت نفسه|بعد ذلك|ثم|أخيرا|بالإضافة إلى ذلك|இருப்பினும்|இதற்கிடையில்|அதே நேரத்தில்|பின்னர்|முதலில்|nicméně|mezitím|poté|následně|přesto|nakonec|однак|проте|згодом|потім|водночас|তবে|অন্যদিকে|এদিকে|এরপর|তারপর|তবুও|অবশেষে|একই সময়ে|हालाँकि|दूसरी ओर|अंततः|ஆனால்|அதன்பிறகு|மறுபுறம்|இறுதியில்|ωστόσο|ενώ|παράλληλα|στη συνέχεια|έπειτα|αργότερα|τελικά|tuy nhiên|trong khi đó|mặt khác|sau đó|tiếp theo|cuối cùng|đồng thời|dù vậy)/iu,
});

function hasTwoSidedNarrativeEvidence(text: string, task: "causal" | "coherence"): boolean {
  // A connective alone is not a relation. Require evidence on both sides so a
  // paragraph beginning "however" or "as a result" is not mislabeled as a
  // complete causal/coherence relation when its antecedent is absent.
  const match = SIGNALS[task].exec(text) ?? SCRIPT_SIGNALS[task]?.exec(text);
  if (!match || match.index === undefined) return false;
  const before = text.slice(0, match.index).trim();
  const after = text.slice(match.index + match[0].length).trim();
  const hasClause = (value: string): boolean =>
    Array.from(value.matchAll(/[\p{L}\p{N}][\p{M}]*/gu)).length >= 2;
  if (hasClause(before) && hasClause(after)) return true;

  // Initial causal connectives can introduce the first clause. Accept them
  // only when punctuation or a paired result connective separates a second
  // clause in the same span (e.g. "because X, Y" / "vì X nên Y").
  if (task === "causal" && !hasClause(before) && hasClause(after)) {
    const punctuation = /[,;:，；：،؛]/u.exec(after);
    const paired = /(?<![\p{L}\p{N}])(?:so|therefore|thus|hence|por eso|por lo tanto|por isso|então|nên)(?![\p{L}\p{N}])|(?:所以|因此|だから|그结果|그 결과|इसलिए|لذلك|தனால்|அதனால்|จึง|তাই|તેથી)/iu.exec(after);
    const boundary = punctuation && paired
      ? Math.min(punctuation.index, paired.index)
      : punctuation?.index ?? paired?.index;
    if (boundary !== undefined) {
      const firstClause = after.slice(0, boundary).trim();
      const secondClause = after.slice(boundary + (punctuation?.index === boundary ? 1 : paired?.[0].length ?? 0)).trim();
      return hasClause(firstClause) && hasClause(secondClause);
    }
  }
  return false;
}

function hasSignal(task: NarrativeNeuralTask, text: string): boolean {
  // Labels must be inferable from model input; genre metadata is not part of the encoder.
  // Using genre here creates label leakage and makes dialogue/character calibration fail.
  const matched = SIGNALS[task].test(text) || (SCRIPT_SIGNALS[task]?.test(text) ?? false) ||\n    (task === "temporal" && SCRIPT_TEMPORAL_CONNECTIVES.test(text));
  if (!matched) return false;
  if (task === "causal" || task === "coherence") return hasTwoSidedNarrativeEvidence(text, task);
  return true;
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
  const totalPositive = Object.fromEntries(TASKS.map(task => [
    task, pool.filter(document => typeof document.text === "string" && hasSignal(task, document.text)).length
  ])) as Record<NarrativeNeuralTask, number>;
  const targetPositive = Object.fromEntries(TASKS.map(task => {
    const total = totalPositive[task];
    if (total < 7) return [task, 0]; // Keep very sparse signals in training.
    const proportional = Math.round(total * totalCalibration / pool.length);
    // Rare tasks with 7–11 positives get four calibration cases; all supported
    // tasks retain at least five positive training works where the pool allows.
    const calibrationTarget = Math.min(10, total - 5);
    const minimumCalibrationSupport = Math.min(calibrationTarget, total >= 15 ? 10 : 4);
    return [task, Math.min(calibrationTarget, Math.max(minimumCalibrationSupport, proportional))];
  })) as Record<NarrativeNeuralTask, number>;
  const selectedPositive = Object.fromEntries(TASKS.map(task => [task, 0])) as Record<NarrativeNeuralTask, number>;
  const assigned = new Map<string, "development" | "validation">();
  const selected = new Set<string>();

  // Deterministic iterative stratification: spend calibration slots first on
  // rare positive narrative signals (memory/causality included), while keeping
  // exact locale quotas and the entire test partition untouched.
  while (plans.some(plan => plan.remaining > 0)) {
    let bestPlan: GroupPlan | undefined;
    let bestDocument: T | undefined;
    let bestScore = -1;
    let bestTie = Number.MAX_SAFE_INTEGER;
    for (const plan of plans) {
      if (plan.remaining <= 0) continue;
      for (const document of plan.candidates) {
        if (selected.has(document.documentId)) continue;
        let score = 0;
        const text = document.text;
        if (typeof text === "string") {
          // Never move the last rare positives out of the learning partition:
          // tasks with fewer than seven positives stay train-only; supported
          // tasks retain at least five positive training works.
          const wouldStarveTraining = TASKS.some(task => hasSignal(task, text) &&
            (totalPositive[task] < 7 || totalPositive[task] - selectedPositive[task] - 1 < 5));
          if (wouldStarveTraining) continue;
          for (const task of TASKS) {
            const target = targetPositive[task];
            if (target > selectedPositive[task] && hasSignal(task, text)) {
              score += (target - selectedPositive[task]) / target / Math.sqrt(totalPositive[task]);
            }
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
    if (typeof bestDocument.text === "string") {
      for (const task of TASKS) if (hasSignal(task, bestDocument.text)) selectedPositive[task] += 1;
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
