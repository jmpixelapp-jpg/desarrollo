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
  memory: /\b(?:remember(?:ed|s|ing)?|recall(?:ed|s|ing)?|forget|forgot|forgotten|memory|memories|kept in mind|remind(?:ed|s)?|record(?:ed|s)?|recordaba|recordó|recuerda|recordar|memoria|olvid(?:ó|ar|ado|aba)|acord(?:ó|ar|aba)|se acordó|no olvid(?:ó|ar)|se souvenir|rappel(?:er|é)|mémoire|erinner(?:n|te|ung)|gedächtnis|ricord(?:are|ò|ava)|помн(?:ю|ил|ить)|забыл|память|记得|记忆|忘记|覚え|記憶|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த)\b/iu,
  event: /\b(?:arrived|left|opened|closed|found|lost|entered|returned|moved|stopped|started|changed|broke|built|carried|discovered|decided|waited|fell|rose|llegó|salió|abrió|cerró|encontró|perdió|entró|regresó|movió|detuvo|comenzó|cambió|construyó|descubrió|decidió|esperó|cayó|arriv|partit|ouvert|fermé|gefunden|ging|kam|tornò|arrivò|открыл|пришел|ушел|打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற)\b/iu,
  dialogue: /^[\t ]*[—–-]\s*\S|["“”«»「」『』‘’]|\b(?:dialogue|conversation|said|replied|asked|whispered|dijo|respondió|preguntó|diálogo|conversación|répondit|demanda|dialog|gespräch|disse|rispose|диалог|сказал|разговор|对话|说道|问道|会話|言った|대화|말했다|संवाद|बोला|حوار|قال|உரையாடல்)\b/imu,
  reference: /(?<![\p{L}\p{N}_])(?:he|she|they|him|her|them|his|hers|their|theirs|it|its|this|that|these|those|who|whom|whose|él|ella|ellos|ellas|lo|la|le|les|su|sus|este|esta|ese|esa|ele|ela|eles|elas|lhe|lhes|seu|sua|seus|suas|isto|aquilo|il|elle|ils|elles|lui|leur|der|die|das|er|sie|ihm|ihr|sein|hij|zij|ze|hem|haar|hun|het|deze|dit|dat|wie|han|hon|honom|henne|ham|deras|deres|dem|hans|hennes|ona|oni|one|jego|jej|ich|nich|nimi|jemu|nim|nią|ją|niego|její|jejich|jim|něj|el|ea|ei|îl|îi|lor|acesta|aceea|aceștia|αυτός|αυτή|αυτό|αυτοί|αυτές|εκείνος|εκείνη|τους|onlar|onu|onun|bunlar|şunlar|kendisi|dia|mereka|ia|ini|itu|anh ấy|cô ấy|họ|nó|chúng|người ấy|này|đó|उसका|उनका|उसे|उनको|उनकी|यह|ये|इन|उन|انہیں|اسے|ಅವನು|ಅವಳು|ಅವರು|ಅದು|ಇವರು|அவன்|அவள்|அவர்கள்|அதை|அவர்|彼|彼女|彼ら|それ|これ|あれ|この|その|あの|그|그녀|그들|그것|هو|هي|هم|هذا|ذلك|هذه|تلك|ذلكم|وہ|اس|ان|یہ|అతను|ఆమె|వారు|అది|वह|वे|这个|那个|他们|她们|它们|这些|那些|他|她|它)(?![\p{L}\p{N}_])/iu,
  temporal: /\b(?:yesterday|today|tomorrow|morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|ayer|hoy|mañana|anoche|lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hier|aujourd'hui|demain|gestern|heute|morgen|ieri|oggi|domani|вчера|сегодня|завтра|今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை)\b|\b\d{1,4}(?:[-/.年月日:] \d{1,2}){1,3}\b|\b\d{1,2}:\d{2}\b/iu,
  causal: /\b(?:because|therefore|since|so that|as a result|consequently|thus|hence|because of|due to|porque|por eso|por lo tanto|ya que|debido a|pues|car|donc|parce que|deshalb|weil|daher|perché|quindi|poiché|потому что|поэтому|так как|因为|因此|所以|由于|なぜなら|だから|ので|때문에|그러므로|क्योंकि|इसलिए|चूंकि|لأن|لذلك|بسبب|ஏனெனில்|ஆகவே)\b/iu,
  coherence: /\b(?:however|although|meanwhile|first|next|then|finally|also|in addition|on the other hand|nevertheless|but|yet|sin embargo|aunque|mientras|primero|después|luego|finalmente|además|por otra parte|mais|cependant|ensuite|toutefois|jedoch|währenddessen|zunächst|danach|allerdings|tuttavia|mentre|infine|inoltre|однако|затем|наконец|кроме того|但是|然而|与此同时|首先|接着|最后|また|しかし|その後|最後に|하지만|한편|먼저|그다음|फिर|हालांकि|इसके अलावा|لكن|ومع ذلك|ثم|أخيرا|இருப்பினும்|பின்னர்|முதலில்)\b/iu
});

const SCRIPT_SIGNALS: Readonly<Partial<Record<NarrativeNeuralTask, RegExp>>> = Object.freeze({
  character: /(?:说道|回答|问道|말했다|대답했다|сказал|говорил|قال|قالت|述べた|言った|சொன்னார்|বলল|বললেন|উত্তর দিল|জিজ্ঞেস করল|ফিসফিস|ডাকল)/u,
  memory: /(?:记得|记忆|忘记|覚え|記憶|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த|মনে পড়ল|মনে রেখেছিল|স্মরণ করল|ভুলে গেল|ভুলে গিয়েছিল)/u,
  event: /(?:打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற|খুলল|বন্ধ করল|পেল|হারাল|ঢুকল|ফিরল|বের হল|এল|গেল)/u,
  reference: /(?:他们|她们|它们|这个|那个|这些|那些|他|她|它|彼女|彼|それ|これ|あれ|彼ら|この|その|あの|그녀|그들|그것|उसका|उनका|वह|वे|उसे|उनको|उनकी|यह|ये|इन|उन|هو|هي|هم|هذا|ذلك|هذه|تلك|ذلكم|وہ|اس|ان|یہ|انہیں|اسے|அவன்|அவள்|அவர்கள்|அதை|அவர்|সে|তিনি|তারা|তাকে|তার|তাদের|এটা|ওটা|এই|সেই|যিনি|যাকে|αυτός|αυτή|αυτό|αυτοί|αυτές|εκείνος|εκείνη|τους|เขา|เธอ|พวกเขา|มัน|นี้|นั้น|అతను|ఆమె|వారు|అది|వీరు|వాళ్లు|ಅವನು|ಅವಳು|ಅವರು|ಅದು|ಇವರು)/u,
  temporal: /(?:今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை|গতকাল|আগামীকাল|সকাল|দুপুর|সন্ধ্যা|রাত|সোমবার|মঙ্গলবার|বুধবার|বৃহস্পতিবার|শুক্রবার|শনিবার|রবিবার)/u,
  causal: /(?:因为|因此|所以|由于|なぜなら|だから|ので|때문에|그러므로|क्योंकि|इसलिए|चूंकि|لأن|لذلك|بسبب|ஏனெனில்|ஆகவே|কারণ|তাই|ফলে|যেহেতু|সুতরাং|এজন্য|কারণে)/u,
  coherence: /(?:但是|然而|与此同时|首先|接着|最后|また|しかし|その後|最後に|하지만|한편|먼저|그다음|फिर|हालांकि|इसके अलावा|لكن|ومع ذلك|ثم|أخيرا|இருப்பினும்|பின்னர்|முதலில்|কিন্তু|যদিও|এদিকে|প্রথমে|এরপর|তারপর|শেষে|এছাড়া|অন্যদিকে|তথাপি)/u
});

function hasSignal(task: NarrativeNeuralTask, text: string): boolean {
  // Labels must be inferable from model input; genre metadata is not part of the encoder.
  // Using genre here creates label leakage and makes dialogue/character calibration fail.
  return SIGNALS[task].test(text) || (SCRIPT_SIGNALS[task]?.test(text) ?? false);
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
        !["development", "validation", "test"].includes(document.partition)) {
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
  const assigned = new Map<string, "development" | "validation" | "test">();
  for (const [key, group] of groups) {
    const development = group.filter(document => document.partition === "development")
      .sort((a, b) => stableSplitRank(key + ":" + a.sourceId) - stableSplitRank(key + ":" + b.sourceId));
    const validation = group.filter(document => document.partition === "validation")
      .sort((a, b) => stableSplitRank(key + ":validation:" + a.sourceId) - stableSplitRank(key + ":validation:" + b.sourceId));
    const evaluation = group.filter(document => document.partition === "test");
    const calibrationCount = development.length >= 5 ? Math.max(1, Math.floor(development.length * 0.2)) : 0;
    development.forEach((document, index) => {
      assigned.set(document.documentId, index < development.length - calibrationCount ? "development" : "validation");
    });
    validation.forEach((document, index) => {
      assigned.set(document.documentId, index % 2 === 0 ? "development" : "validation");
    });
    evaluation.forEach(document => assigned.set(document.documentId, "test"));
  }
  return Object.freeze(documents.map(document => Object.freeze({
    ...document,
    partition: assigned.get(document.documentId)!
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
  return Object.freeze(TASKS.map(task => Object.freeze({
    id: document.documentId + ":" + task, task, text: document.text,
    label: hasSignal(task, document.text) ? "signal-present" : "signal-absent",
    language: document.baseLanguage, variant: document.variantTag,
    provenance: Object.freeze({
      origin: "project-original" as const, sourceId: "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS",
      workId: document.documentId, release: "DATA-77-1940", licenseId: "project-created-internal",
      rightsVerified: true, purpose: split === "test" ? "evaluation" as const : split === "calibration" ? "calibration" as const : "training" as const, split
    })
  })));
}
export const NARRATIVE_NEURAL_WEAK_SUPERVISION_TASKS = TASKS;
