import type { DocumentSnapshot, EngineLanguage, TextEvidence } from "./contracts.js";
import { segmentMultilingualSentenceUnits, type MultilingualSentenceSegmentationReport } from "./multilingual-sentence-units.js";

export const MULTILINGUAL_DIALOGUE_ATTRIBUTION_VERSION = "0.1.0" as const;
export const MAX_DIALOGUE_ATTRIBUTION_CANDIDATES = 100_000;

type Language = Exclude<EngineLanguage, "und">;
export interface QuotedTextCandidate {
  readonly candidateId: string;
  readonly language: Language;
  readonly quoteKind: "paired" | "symmetric";
  readonly quoteEvidence: TextEvidence;
  readonly contentEvidence: TextEvidence;
  readonly status: "quoted-speech-candidate-speaker-unresolved";
}
export interface DialogueAttributionCandidate {
  readonly candidateId: string;
  readonly quoteCandidateId: string;
  readonly language: Language;
  readonly speechCue: string;
  readonly cueEvidence: TextEvidence;
  readonly contextEvidence: TextEvidence;
  readonly orientation: "cue-before-quote" | "cue-after-quote";
  readonly status: "speech-attribution-cue-candidate-speaker-unresolved";
}
export interface MultilingualDialogueAttributionReport {
  readonly version: typeof MULTILINGUAL_DIALOGUE_ATTRIBUTION_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Language;
  readonly candidates: readonly DialogueAttributionCandidate[];
  readonly counts: Readonly<{
    quotes: number;
    attributedQuoteCandidates: number;
    unattributedQuoteCandidates: number;
    cueCandidates: number;
  }>;
  readonly limitations: readonly string[];
}

const CUES: Readonly<Record<Language, readonly string[]>> = Object.freeze({
  en: ["said", "says", "asked", "replied", "answered", "whispered", "shouted", "called"],
  zh: ["说道", "说", "问道", "问", "回答", "答道", "低声说", "喊道"],
  es: ["dijo", "dice", "preguntó", "respondió", "contestó", "susurró", "gritó"],
  fr: ["dit", "demanda", "répondit", "répond", "murmura", "cria"],
  de: ["sagte", "fragt", "fragte", "antwortete", "flüsterte", "rief"],
  ru: ["сказал", "сказала", "сказали", "спросил", "спросила", "ответил", "ответила", "прошептал", "крикнул"],
  ja: ["言った", "言います", "尋ねた", "聞いた", "答えた", "呟いた", "叫んだ"],
  pt: ["disse", "diz", "perguntou", "respondeu", "contestou", "sussurrou", "gritou"],
  it: ["disse", "dice", "chiese", "domandò", "rispose", "sussurrò", "gridò"],
  ar: ["قال", "قالت", "يقول", "سأل", "أجاب", "همس", "صرخ"],
  ko: ["말했다", "말하며", "물었다", "대답했다", "속삭였다", "외쳤다"],
  nl: ["zei", "zegt", "vroeg", "antwoordde", "fluisterde", "riep"],
  hi: ["कहा", "पूछा", "जवाब दिया", "उत्तर दिया", "फुसफुसाया", "चिल्लाया"],
  bn: ["বলল", "বললেন", "জিজ্ঞাসা করল", "উত্তর দিল", "ফিসফিস করল", "চিৎকার করল"],
  ur: ["کہا", "پوچھا", "جواب دیا", "سرگوشی کی", "چلایا"],
  tr: ["dedi", "dedi ki", "söyledi", "sordu", "yanıtladı", "cevapladı", "fısıldadı", "bağırdı"],
  pl: ["powiedział", "powiedziała", "zapytał", "zapytała", "odpowiedział", "szepnął", "krzyknął"],
  sv: ["sade", "säger", "frågade", "svarade", "viskade", "ropade"],
  fa: ["گفت", "گفتند", "پرسید", "پاسخ داد", "زمزمه کرد", "فریاد زد"],
  id: ["berkata", "kata", "bertanya", "menjawab", "berbisik", "berteriak"],
  vi: ["nói", "hỏi", "trả lời", "thì thầm", "hét"],
  el: ["είπε", "ρώτησε", "απάντησε", "ψιθύρισε", "φώναξε"],
  he: ["אמר", "אמרה", "שאל", "שאלה", "ענה", "ענתה", "לחש", "צעק"],
  uk: ["сказав", "сказала", "запитав", "запитала", "відповів", "прошепотів", "вигукнув"],
  ro: ["spuse", "spune", "întrebă", "răspunse", "șopti", "strigă"],
  cs: ["řekl", "řekla", "zeptal se", "zeptala se", "odpověděl", "zašeptal", "vykřikl"],
  th: ["กล่าว", "พูด", "ถาม", "ตอบ", "กระซิบ", "ตะโกน"],
  da: ["sagde", "siger", "spurgte", "svarede", "hviskede", "råbte"],
  no: ["sa", "sier", "spurte", "svarte", "hvisket", "ropte"],
  ta: ["கூறினார்", "சொன்னார்", "கேட்டார்", "பதிலளித்தார்", "கிசுகிசுத்தார்", "கூச்சலிட்டார்"]
});

const EMBEDDED_CUE_LANGUAGES = new Set<Language>([
  "zh", "ja", "ko", "th", "hi", "bn", "ur", "ar", "he", "fa", "ta"
]);
const LETTER_MARK_NUMBER = /[\p{L}\p{M}\p{N}]/u;

function makeEvidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end,
    excerpt: snapshot.text.slice(start, end)
  });
}
function escapeRegex(value: string): string {
  return Array.from(value, character =>
    ".*+?^$()[]{}|\\".includes(character) ? "\\" + character : character
  ).join("");
}
function previousCodePoint(text: string, index: number): string | undefined {
  if (index <= 0) return undefined;
  let start = index - 1;
  const last = text.charCodeAt(start);
  if (last >= 0xdc00 && last <= 0xdfff && start > 0) {
    const prior = text.charCodeAt(start - 1);
    if (prior >= 0xd800 && prior <= 0xdbff) start -= 1;
  }
  return text.slice(start, index);
}
function nextCodePoint(text: string, index: number): string | undefined {
  if (index < 0 || index >= text.length) return undefined;
  const point = text.codePointAt(index);
  return point === undefined ? undefined : String.fromCodePoint(point);
}
function isWordLike(value: string | undefined): boolean {
  return !!value && LETTER_MARK_NUMBER.test(value);
}
function containsQuoteEvidence(evidence: TextEvidence, quote: QuotedTextCandidate): boolean {
  return evidence.start >= quote.quoteEvidence.start && evidence.end <= quote.quoteEvidence.end;
}

export function scanMultilingualDialogueAttributionCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly quotes: readonly QuotedTextCandidate[];
  readonly sentenceUnits?: MultilingualSentenceSegmentationReport;
}): MultilingualDialogueAttributionReport {
  const snapshot = input?.snapshot;
  const quotes = input?.quotes;
  if (!snapshot || typeof snapshot.text !== "string" || !Array.isArray(quotes)) {
    throw new TypeError("Se requieren snapshot y candidatos de cita.");
  }
  if (!CUES[snapshot.language as Language]) throw new RangeError("Se requiere uno de los 30 idiomas objetivo.");
  if (snapshot.text.length > 2_000_000) throw new RangeError("El documento supera el límite de 2.000.000 unidades UTF-16.");

  const unitReport = input.sentenceUnits ?? segmentMultilingualSentenceUnits(snapshot);
  if (unitReport.projectId !== snapshot.projectId || unitReport.documentId !== snapshot.documentId ||
      unitReport.revision !== snapshot.revision || unitReport.language !== snapshot.language) {
    throw new RangeError("La segmentación preparada debe pertenecer al snapshot exacto.");
  }
  const units = unitReport.units;
  const quoteIds = new Set<string>();
  for (const quote of quotes) {
    if (!quote || typeof quote.candidateId !== "string" || !quote.candidateId.trim() ||
        quote.candidateId !== quote.candidateId.trim() || quoteIds.has(quote.candidateId)) {
      throw new TypeError("Los candidatos de cita deben tener IDs únicos y canónicos.");
    }
    if (quote.language !== snapshot.language ||
        (quote.quoteKind !== "paired" && quote.quoteKind !== "symmetric") ||
        quote.status !== "quoted-speech-candidate-speaker-unresolved") {
      throw new TypeError("El candidato de cita debe respetar el idioma y el estado de origen del snapshot.");
    }
    quoteIds.add(quote.candidateId);
    const validEvidence = (value: unknown): value is TextEvidence => {
      if (!value || typeof value !== "object") return false;
      const evidence = value as TextEvidence;
      return evidence.projectId === snapshot.projectId && evidence.documentId === snapshot.documentId &&
        evidence.revision === snapshot.revision && Number.isSafeInteger(evidence.start) &&
        Number.isSafeInteger(evidence.end) && evidence.start >= 0 && evidence.end > evidence.start &&
        evidence.end <= snapshot.text.length && typeof evidence.excerpt === "string" &&
        snapshot.text.slice(evidence.start, evidence.end) === evidence.excerpt;
    };
    const item = quote.quoteEvidence;
    const content = quote.contentEvidence;
    if (!validEvidence(item)) {
      throw new RangeError("La evidencia de cita no coincide con el snapshot.");
    }
    if (!validEvidence(content) || content.start <= item.start || content.end >= item.end) {
      throw new RangeError("La evidencia del contenido citado debe estar contenida en la cita del snapshot.");
    }
  }

  const candidates: DialogueAttributionCandidate[] = [];
  const forms = CUES[snapshot.language as Language];
  const allowEmbedded = EMBEDDED_CUE_LANGUAGES.has(snapshot.language as Language);
  const seen = new Set<string>();

  for (const unit of units) {
    const localQuotes = quotes.filter(q =>
      q.quoteEvidence.start >= unit.evidence.start && q.quoteEvidence.end <= unit.evidence.end
    );
    if (!localQuotes.length) continue;
    const localText = snapshot.text.slice(unit.evidence.start, unit.evidence.end);

    for (const form of forms) {
      const pattern = new RegExp(escapeRegex(form), "giu");
      let match: RegExpExecArray | null;
      while ((match = pattern.exec(localText)) !== null) {
        const start = unit.evidence.start + match.index;
        const end = start + match[0].length;
        if (!allowEmbedded &&
          (isWordLike(previousCodePoint(snapshot.text, start)) || isWordLike(nextCodePoint(snapshot.text, end)))) {
          continue;
        }
        const cueEvidence = makeEvidence(snapshot, start, end);
        for (const quote of localQuotes) {
          if (containsQuoteEvidence(cueEvidence, quote)) continue;
          const before = end <= quote.quoteEvidence.start;
          const after = start >= quote.quoteEvidence.end;
          if (!before && !after) continue;
          const distance = before ? quote.quoteEvidence.start - end : start - quote.quoteEvidence.end;
          if (distance > 180) continue;
          const key = quote.candidateId + ":" + start + ":" + end;
          if (seen.has(key)) continue;
          seen.add(key);
          if (candidates.length >= MAX_DIALOGUE_ATTRIBUTION_CANDIDATES) {
            throw new RangeError("Se superó el límite de candidatos de atribución de diálogo.");
          }
          candidates.push(Object.freeze({
            candidateId: "dialogue-attribution:" + snapshot.language + ":" + start + ":" + end + ":" + quote.candidateId,
            quoteCandidateId: quote.candidateId,
            language: snapshot.language as Language,
            speechCue: snapshot.text.slice(start, end),
            cueEvidence,
            contextEvidence: Object.freeze({ ...unit.evidence }),
            orientation: before ? "cue-before-quote" : "cue-after-quote",
            status: "speech-attribution-cue-candidate-speaker-unresolved"
          }));
        }
      }
    }
  }

  candidates.sort((left, right) =>
    left.cueEvidence.start - right.cueEvidence.start ||
    left.cueEvidence.end - right.cueEvidence.end ||
    left.quoteCandidateId.localeCompare(right.quoteCandidateId)
  );
  const attributed = new Set(candidates.map(candidate => candidate.quoteCandidateId)).size;
  return Object.freeze({
    version: MULTILINGUAL_DIALOGUE_ATTRIBUTION_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language as Language,
    candidates: Object.freeze(candidates),
    counts: Object.freeze({
      quotes: quotes.length,
      attributedQuoteCandidates: attributed,
      unattributedQuoteCandidates: quotes.length - attributed,
      cueCandidates: candidates.length
    }),
    limitations: Object.freeze([
      "Los verbos de habla son inventarios léxicos iniciales y pueden ser ambiguos, homógrafos o incompletos por idioma y variante.",
      "La proximidad de una cita a un verbo de habla no demuestra que ese verbo la introduzca ni que comparta hablante.",
      "El contexto de atribución se entrega como evidencia completa de la unidad ortográfica, no como nombre de personaje identificado.",
      "No se determina hablante, destinatario, turno conversacional, discurso interior, ironía, fiabilidad ni voz narrativa.",
      "Las citas no delimitadas o el discurso indirecto pueden no producir candidatos.",
      "Las coincidencias conservan offsets UTF-16 del original; no se modifica ni normaliza el manuscrito.",
      "El inventario cubre 30 códigos base pero no acredita revisión nativa ni precisión regional."
    ])
  });
}
