import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeSignalReport } from "./narrative-signal-analysis.js";

export const NARRATIVE_CAUSAL_CONNECTIVE_ANALYSIS_VERSION = "0.1.0" as const;
type Language = Exclude<DocumentSnapshot["language"], "und">;

export interface CausalConnectiveCandidate {
  readonly id: string;
  readonly language: Language;
  readonly markerEvidence: TextEvidence;
  readonly leftClauseEvidence?: TextEvidence;
  readonly rightClauseEvidence?: TextEvidence;
  readonly status: "candidate" | "insufficient-evidence";
  readonly direction: "unresolved";
  readonly readings: readonly ("cause-before-effect" | "effect-before-cause")[];
  readonly sentenceIndex: number;
  readonly explanation: string;
  readonly limitations: readonly string[];
}
export interface NarrativeCausalConnectiveReport {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly version: typeof NARRATIVE_CAUSAL_CONNECTIVE_ANALYSIS_VERSION;
  readonly candidates: readonly CausalConnectiveCandidate[];
  readonly candidateCount: number;
  readonly insufficientEvidenceCount: number;
  readonly limitations: readonly string[];
}

/** Conectores causales explícitos iniciales. Son señales de relación, no prueba de causalidad. */
export const NARRATIVE_CAUSAL_CONNECTIVES: Readonly<Record<Language, readonly string[]>> = Object.freeze({
  en: ["because of", "because", "therefore", "thus", "consequently", "as a result", "since"],
  zh: ["因为", "由于", "因此", "所以", "结果"],
  es: ["a causa de", "debido a", "porque", "por eso", "por lo tanto", "por consiguiente", "como resultado"],
  fr: ["à cause de", "en raison de", "parce que", "donc", "par conséquent", "ainsi"],
  de: ["aufgrund", "weil", "deshalb", "daher", "infolgedessen"],
  ru: ["из-за", "потому что", "поэтому", "следовательно", "в результате"],
  ja: ["なぜなら", "ので", "ため", "そのため", "したがって", "結果として"],
  pt: ["por causa de", "devido a", "porque", "por isso", "portanto", "consequentemente"],
  it: ["a causa di", "perché", "quindi", "pertanto", "di conseguenza"],
  ar: ["بسبب", "لأن", "لذلك", "وبالتالي", "نتيجة لذلك"],
  ko: ["때문에", "왜냐하면", "그래서", "따라서", "그 결과"],
  nl: ["vanwege", "omdat", "daarom", "dus", "daardoor", "als gevolg"],
  hi: ["के कारण", "क्योंकि", "इसलिए", "फलस्वरूप", "नतीजतन"],
  bn: ["কারণে", "কারণ", "তাই", "সুতরাং", "ফলে"],
  ur: ["کی وجہ سے", "کیونکہ", "اس لیے", "لہٰذا", "نتیجتاً"],
  tr: ["nedeniyle", "çünkü", "bu yüzden", "dolayısıyla", "sonuç olarak"],
  pl: ["z powodu", "ponieważ", "dlatego", "więc", "w rezultacie"],
  sv: ["på grund av", "eftersom", "därför", "således", "som ett resultat"],
  fa: ["به دلیل", "زیرا", "چون", "بنابراین", "در نتیجه"],
  id: ["karena", "sebab", "oleh karena itu", "sehingga", "akibatnya"],
  vi: ["bởi vì", "do", "vì vậy", "do đó", "kết quả là"],
  el: ["εξαιτίας", "επειδή", "γι' αυτό", "επομένως", "ως αποτέλεσμα"],
  he: ["בגלל", "מפני ש", "כי", "לכן", "כתוצאה מכך"],
  uk: ["через", "тому що", "оскільки", "тому", "отже", "у результаті"],
  ro: ["din cauza", "deoarece", "pentru că", "de aceea", "prin urmare"],
  cs: ["kvůli", "protože", "proto", "tedy", "v důsledku"],
  th: ["เพราะ", "เนื่องจาก", "ดังนั้น", "จึง", "ผลก็คือ"],
  da: ["på grund af", "fordi", "derfor", "således", "som følge"],
  no: ["på grunn av", "fordi", "derfor", "følgelig", "som følge"],
  ta: ["காரணமாக", "ஏனெனில்", "அதனால்", "எனவே", "இதன் விளைவாக"]
});

function evidence(snapshot: DocumentSnapshot, start: number, end: number): TextEvidence {
  return Object.freeze({ projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end, excerpt: snapshot.text.slice(start, end) });
}
function isWordCharacter(value: string): boolean { return /[\p{L}\p{M}\p{N}]/u.test(value); }
function trimRange(text: string, start: number, end: number): { start: number; end: number } | undefined {
  while (start < end && /[\s,;:()[\]{}«»“”"'—–-]/u.test(text[start] ?? "")) start++;
  while (end > start && /[\s,;:()[\]{}«»“”"'—–-]/u.test(text[end - 1] ?? "")) end--;
  return end > start ? { start, end } : undefined;
}

/**
 * Localiza conectores causales y conserva las dos cláusulas como hipótesis.
 * No decide qué cláusula es causa, no confirma causalidad y no infiere conectores implícitos.
 */
export function analyzeNarrativeCausalConnectives(input: {
  readonly snapshot: DocumentSnapshot;
  readonly signalReport: NarrativeSignalReport;
}): NarrativeCausalConnectiveReport {
  if (!input || !input.snapshot || !input.signalReport) throw new TypeError("snapshot y signalReport son obligatorios.");
  const s = input.snapshot, report = input.signalReport;
  if (s.language === "und" || !Object.hasOwn(NARRATIVE_CAUSAL_CONNECTIVES, s.language)) {
    throw new TypeError("Se requiere uno de los 30 idiomas objetivo.");
  }
  if (s.projectId !== report.projectId || s.documentId !== report.documentId ||
      s.revision !== report.revision || s.language !== report.language) {
    throw new RangeError("El informe de señales debe pertenecer exactamente al snapshot analizado.");
  }
  if (typeof s.text !== "string" || s.text.length > 1_000_000 || !Array.isArray(report.sentences)) {
    throw new TypeError("Snapshot o informe de señales inválido.");
  }
  const candidates: CausalConnectiveCandidate[] = [];
  const text = s.text.normalize("NFC");
  const normalizedToOriginal = text === s.text;
  for (const sentence of report.sentences) {
    const se = sentence.evidence;
    if (se.projectId !== s.projectId || se.documentId !== s.documentId ||
        se.revision !== s.revision || s.text.slice(se.start, se.end) !== se.excerpt) {
      throw new RangeError("La evidencia de oración no coincide con el snapshot.");
    }
    const sentenceText = se.excerpt;
    const hits: Array<{ marker: string; start: number; end: number }> = [];
    for (const marker of NARRATIVE_CAUSAL_CONNECTIVES[s.language]) {
      const haystack = sentenceText.toLocaleLowerCase("und").normalize("NFC");
      const needle = marker.toLocaleLowerCase("und").normalize("NFC");
      let from = 0;
      while (from <= haystack.length - needle.length) {
        const at = haystack.indexOf(needle, from);
        if (at < 0) break;
        const before = at > 0 ? Array.from(haystack.slice(0, at)).at(-1) ?? "" : "";
        const after = haystack[at + needle.length] ?? "";
        const boundary = !isWordCharacter(needle[0] ?? "") ||
          ((!isWordCharacter(before) && !isWordCharacter(after)) ||
           /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]/u.test(needle));
        if (boundary) hits.push({ marker, start: at, end: at + needle.length });
        from = at + Math.max(needle.length, 1);
      }
    }
    hits.sort((a,b) => a.start - b.start || b.end - a.end);
    const unique = hits.filter((hit,index) => !hits.some((other,j) =>
      j !== index && other.start <= hit.start && other.end >= hit.end &&
      (other.start < hit.start || other.end > hit.end)));
    for (const hit of unique) {
      // The initial connector inventory contains no normalization-changing forms;
      // abstain if a future marker would make normalized offsets unsafe.
      if (!normalizedToOriginal) {
        candidates.push(Object.freeze({ id: "ncc-" + (candidates.length + 1), language: s.language,
          markerEvidence: evidence(s, se.start + hit.start, se.start + hit.end),
          status: "insufficient-evidence", direction: "unresolved",
          readings: Object.freeze(["cause-before-effect", "effect-before-cause"]), sentenceIndex: sentence.index,
          explanation: "Se detectó un conector causal, pero la normalización Unicode impide garantizar offsets originales para esta coincidencia.",
          limitations: Object.freeze(["No se altera ni reconstruye el texto original; se abstiene ante offsets normalizados no verificables."]) }));
        continue;
      }
      const left = trimRange(sentenceText, 0, hit.start);
      const right = trimRange(sentenceText, hit.end, sentenceText.length);
      const base = { id: "ncc-" + (candidates.length + 1), language: s.language,
        markerEvidence: evidence(s, se.start + hit.start, se.start + hit.end),
        sentenceIndex: sentence.index, direction: "unresolved" as const,
        readings: Object.freeze(["cause-before-effect", "effect-before-cause"] as const) };
      candidates.push(Object.freeze({ ...base,
        ...(left ? { leftClauseEvidence: evidence(s, se.start + left.start, se.start + left.end) } : {}),
        ...(right ? { rightClauseEvidence: evidence(s, se.start + right.start, se.start + right.end) } : {}),
        status: left && right ? "candidate" as const : "insufficient-evidence" as const,
        explanation: left && right
          ? "Se encontró un conector causal explícito entre dos segmentos textuales. Ambos sentidos se conservan como hipótesis; la relación causal no está confirmada."
          : "Se encontró un conector causal, pero falta uno de los segmentos textuales necesarios para proponer una relación.",
        limitations: Object.freeze([
          "Un conector causal puede expresar explicación, justificación, consecuencia, causa alegada o relación retórica; la función concreta no se resuelve.",
          "La orientación entre las cláusulas permanece sin resolver; el orden textual no demuestra el orden causal.",
          "No se valida que las cláusulas describan acontecimientos reales ni que exista causalidad en el mundo narrado.",
          "Solo se reconocen conectores explícitos del inventario inicial; la ausencia de hallazgo no demuestra ausencia de causalidad."
        ]) }));
    }
  }
  return Object.freeze({ projectId: s.projectId, documentId: s.documentId, revision: s.revision,
    version: NARRATIVE_CAUSAL_CONNECTIVE_ANALYSIS_VERSION, candidates: Object.freeze(candidates),
    candidateCount: candidates.filter(x => x.status === "candidate").length,
    insufficientEvidenceCount: candidates.filter(x => x.status === "insufficient-evidence").length,
    limitations: Object.freeze([
      "Análisis léxico de conectores causales explícitos para 30 códigos de idioma; no es análisis sintáctico ni comprensión causal completa.",
      "Las relaciones se mantienen como candidatas y bidireccionales hasta disponer de evidencia semántica y validación humana."
    ]) });
}
