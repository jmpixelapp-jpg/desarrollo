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
  reference: /\b(?:he|she|they|him|her|them|his|hers|their|theirs|it|its|this|that|these|those|who|whom|whose|él|ella|ellos|ellas|lo|la|le|les|su|sus|este|esta|ese|esa|il|elle|ils|elles|lui|leur|der|die|das|er|sie|ihm|ihr|sein|loro|egli|он|она|они|его|ее|их|это|这个|那个|他们|她们|これ|それ|彼|彼女|그|그녀|그들|वह|वे|उसका|उनका|هو|هي|هم|هذا|ذلك|அவன்|அவள்|அவர்கள்)\b/iu,
  temporal: /\b(?:yesterday|today|tomorrow|morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|ayer|hoy|mañana|anoche|lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hier|aujourd'hui|demain|gestern|heute|morgen|ieri|oggi|domani|вчера|сегодня|завтра|今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை)\b|\b\d{1,4}(?:[-/.年月日:] \d{1,2}){1,3}\b|\b\d{1,2}:\d{2}\b/iu,
  causal: /\b(?:because|therefore|since|so that|as a result|consequently|thus|hence|because of|due to|porque|por eso|por lo tanto|ya que|debido a|pues|car|donc|parce que|deshalb|weil|daher|perché|quindi|poiché|потому что|поэтому|так как|因为|因此|所以|由于|なぜなら|だから|ので|때문에|그러므로|क्योंकि|इसलिए|चूंकि|لأن|لذلك|بسبب|ஏனெனில்|ஆகவே)\b/iu,
  coherence: /\b(?:however|although|meanwhile|first|next|then|finally|also|in addition|on the other hand|nevertheless|but|yet|sin embargo|aunque|mientras|primero|después|luego|finalmente|además|por otra parte|mais|cependant|ensuite|toutefois|jedoch|währenddessen|zunächst|danach|allerdings|tuttavia|mentre|infine|inoltre|однако|затем|наконец|кроме того|但是|然而|与此同时|首先|接着|最后|また|しかし|その後|最後に|하지만|한편|먼저|그다음|फिर|हालांकि|इसके अलावा|لكن|ومع ذلك|ثم|أخيرا|இருப்பினும்|பின்னர்|முதலில்)\b/iu
});

const SCRIPT_SIGNALS: Readonly<Partial<Record<NarrativeNeuralTask, RegExp>>> = Object.freeze({
  character: /(?:说道|回答|问道|말했다|대답했다|сказал|говорил|قال|قالت|述べた|言った|சொன்னார்)/u,
  memory: /(?:记得|记忆|忘记|覚え|記憶|忘れ|기억|잊었|स्मरण|याद|भूल|تذكر|ذاكرة|நினைவ|மறந்த)/u,
  event: /(?:打开|来到|离开|发现|开始|结束|開け|戻っ|始め|찾았|도착|떠났|खोला|आया|गया|دخل|خرج|وصل|عاد|செய்த|வந்த|சென்ற)/u,
  reference: /(?:他们|她们|它们|这个|那个|这些|那些|他|她|它|彼女|彼|それ|これ|あれ|그녀|그들|그것|उसका|उनका|वह|वे|هو|هي|هم|هذا|ذلك|هذه|تلك|அவன்|அவள்|அவர்கள்)/u,
  temporal: /(?:今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை)/u,
  causal: /(?:因为|因此|所以|由于|なぜなら|だから|ので|때문에|그러므로|क्योंकि|इसलिए|चूंकि|لأن|لذلك|بسبب|ஏனெனில்|ஆகவே)/u,
  coherence: /(?:但是|然而|与此同时|首先|接着|最后|また|しかし|その後|最後に|하지만|한편|먼저|그다음|फिर|हालांकि|इसके अलावा|لكن|ومع ذلك|ثم|أخيرا|இருப்பினும்|பின்னர்|முதலில்)/u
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
