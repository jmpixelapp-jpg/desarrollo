import type { NarrativeNeuralExample, NarrativeNeuralTask } from "./narrative-neural-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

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
  dialogue: /["“”«»「」『』‘’]|\b(?:dialogue|conversation|said|replied|asked|whispered|dijo|respondió|preguntó|diálogo|conversación|répondit|demanda|dialog|gespräch|disse|rispose|диалог|сказал|разговор|对话|说道|问道|会話|言った|대화|말했다|संवाद|बोला|حوار|قال|உரையாடல்)\b/iu,
  reference: /\b(?:he|she|they|him|her|them|his|hers|their|theirs|it|its|this|that|these|those|who|whom|whose|él|ella|ellos|ellas|lo|la|le|les|su|sus|este|esta|ese|esa|il|elle|ils|elles|lui|leur|der|die|das|er|sie|ihm|ihr|sein|loro|egli|он|она|они|его|ее|их|это|这个|那个|他们|她们|これ|それ|彼|彼女|그|그녀|그들|वह|वे|उसका|उनका|هو|هي|هم|هذا|ذلك|அவன்|அவள்|அவர்கள்)\b/iu,
  temporal: /\b(?:yesterday|today|tomorrow|morning|afternoon|evening|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|march|april|may|june|july|august|september|october|november|december|ayer|hoy|mañana|anoche|lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hier|aujourd'hui|demain|gestern|heute|morgen|ieri|oggi|domani|вчера|сегодня|завтра|今天|昨天|明天|今日|昨日|明日|오늘|어제|내일|कल|आज|غدا|اليوم|நேற்று|இன்று|நாளை)\b|\b\d{1,4}(?:[-/.年月日:] \d{1,2}){1,3}\b|\b\d{1,2}:\d{2}\b/iu,
  causal: /\b(?:because|therefore|since|so that|as a result|consequently|thus|hence|because of|due to|porque|por eso|por lo tanto|ya que|debido a|pues|car|donc|parce que|deshalb|weil|daher|perché|quindi|poiché|потому что|поэтому|так как|因为|因此|所以|由于|なぜなら|だから|ので|때문에|그러므로|क्योंकि|इसलिए|चूंकि|لأن|لذلك|بسبب|ஏனெனில்|ஆகவே)\b/iu,
  coherence: /\b(?:however|although|meanwhile|first|next|then|finally|also|in addition|on the other hand|nevertheless|but|yet|sin embargo|aunque|mientras|primero|después|luego|finalmente|además|por otra parte|mais|cependant|ensuite|toutefois|jedoch|währenddessen|zunächst|danach|allerdings|tuttavia|mentre|infine|inoltre|однако|затем|наконец|кроме того|但是|然而|与此同时|首先|接着|最后|また|しかし|その後|最後に|하지만|한편|먼저|그다음|फिर|हालांकि|इसके अलावा|لكن|ومع ذلك|ثم|أخيرا|இருப்பினும்|பின்னர்|முதலில்)\b/iu
});
function hasSignal(task: NarrativeNeuralTask, text: string, genre: string): boolean {
  const dialogueGenre = /dialogue|dialog|conversation|diálogo|conversación|会話|对话|대화|حوار|உரையாடல்/iu.test(genre);
  if ((task === "dialogue" || task === "character") && dialogueGenre) return true;
  return SIGNALS[task].test(text);
}
/** Explainable weak labels from project-owned original writing; never human/gold annotations. */
export function annotateArea2OriginalWriting(document: Area2OriginalWriting): readonly NarrativeNeuralExample[] {
  if (!document || typeof document.text !== "string" || !document.text.trim() ||
      !document.documentId || !document.sourceId || !document.baseLanguage || !document.variantTag ||
      document.authorshipClass !== "assistant-generated-original-project-writing" ||
      document.origin !== "project-created" || document.humanAuthored !== false ||
      document.thirdPartyContentUsed !== false || document.goldStatus !== "not-gold") {
    throw new TypeError("Solo se admite escritura original del proyecto con procedencia íntegra y sin contenido de terceros.");
  }
  if (!["train", "calibration", "test"].includes(document.partition)) {
    throw new TypeError("La partición debe ser exactamente train, calibration o test; no se permite convertir particiones desconocidas en entrenamiento.");
  }
  const allowedVariants = TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[document.baseLanguage as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
  if (!allowedVariants || !allowedVariants.includes(document.variantTag)) {
    throw new TypeError("El idioma y la variante deben coincidir exactamente con el catálogo objetivo de 30 idiomas y 97 etiquetas.");
  }
  const split = document.partition as "train" | "calibration" | "test";
  const purpose = split === "train" ? "training" as const : split === "calibration" ? "calibration" as const : "evaluation" as const;
  return Object.freeze(TASKS.map(task => Object.freeze({
    id: document.documentId + ":" + task, task, text: document.text,
    label: hasSignal(task, document.text, document.genre) ? "weak-signal-present" : "unresolved",
    language: document.baseLanguage, variant: document.variantTag,
    provenance: Object.freeze({
      origin: "project-original" as const, sourceId: document.sourceId,
      workId: document.documentId, release: "DATA-77-1940", licenseId: "project-created-internal",
      rightsVerified: true, purpose, split
    })
  })));
}
export const NARRATIVE_NEURAL_WEAK_SUPERVISION_TASKS = TASKS;
