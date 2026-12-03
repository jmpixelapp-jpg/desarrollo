import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeSignal, NarrativeSignalReport } from "./narrative-signal-analysis.js";

export const NARRATIVE_DIALOGUE_ATTRIBUTION_CANDIDATES_VERSION = "0.1.0" as const;

export interface NarrativeDialogueAttributionCandidate {
  readonly candidateId: string;
  readonly sentenceIndex: number;
  readonly dialogueSignalId: string;
  readonly speechSignalId: string;
  readonly dialogueEvidence: TextEvidence;
  readonly speechEvidence: TextEvidence;
  readonly relativeOrder: "speech-before-quote" | "speech-after-quote" | "overlapping";
  readonly distanceInUtf16: number;
  readonly status: "same-sentence-attribution-candidate" | "ambiguous-multiple-speech-predicates";
  readonly speakerResolution: "not-assessed";
}
export interface NarrativeDialogueSpanReview {
  readonly dialogueSignalId: string;
  readonly sentenceIndex: number;
  readonly dialogueEvidence: TextEvidence;
  readonly status: "attribution-candidate-found" | "multiple-attribution-candidates" | "no-same-sentence-speech-cue";
  readonly candidateIds: readonly string[];
}
export interface NarrativeDialogueAttributionCandidateReport {
  readonly version: typeof NARRATIVE_DIALOGUE_ATTRIBUTION_CANDIDATES_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: NarrativeSignalReport["language"];
  readonly spans: readonly NarrativeDialogueSpanReview[];
  readonly candidates: readonly NarrativeDialogueAttributionCandidate[];
  readonly counts: Readonly<{ dialogueSpans: number; candidateLinks: number; uniquelyLinkedSpans: number; ambiguousSpans: number; unattributedSpans: number }>;
  readonly limitations: readonly string[];
}
function sameSnapshot(a: TextEvidence, b: TextEvidence): boolean {
  return a.projectId === b.projectId && a.documentId === b.documentId && a.revision === b.revision;
}
function validEvidence(e: TextEvidence, snapshot: DocumentSnapshot): boolean {
  return !!e && e.projectId===snapshot.projectId && e.documentId===snapshot.documentId &&
    e.revision===snapshot.revision && Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) &&
    e.start>=0 && e.end>e.start && e.end<=snapshot.text.length &&
    typeof e.excerpt==="string" && snapshot.text.slice(e.start,e.end)===e.excerpt;
}
function compareEvidence(a: TextEvidence,b: TextEvidence): number {
  return a.start-b.start || a.end-b.end;
}

/**
 * Relaciona spans de diálogo citado con predicados de habla de la misma oración.
 * Solo produce candidatos basados en proximidad y coocurrencia; nunca identifica al hablante.
 */
export function identifyNarrativeDialogueAttributionCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly report: NarrativeSignalReport;
}): NarrativeDialogueAttributionCandidateReport {
  const snapshot=input?.snapshot, report=input?.report;
  if (!snapshot || typeof snapshot.text!=="string" || !report || typeof report !== "object" || !Array.isArray(report.sentences) ||
      !Array.isArray(report.signals) || typeof report.projectId !== "string" ||
      typeof report.documentId !== "string" || !Number.isSafeInteger(report.revision)) {
    throw new TypeError("Se requiere un informe de señales narrativas válido.");
  }
  if (report.projectId!==snapshot.projectId || report.documentId!==snapshot.documentId || report.revision!==snapshot.revision || report.language!==snapshot.language) throw new RangeError("El informe y el snapshot deben identificar exactamente el mismo documento e idioma.");
  const globalSignals = new Map<string,NarrativeSignal>();
  for (const signal of report.signals) {
    if (!signal || typeof signal.id !== "string" || !signal.id.trim() ||
        globalSignals.has(signal.id) || !["action","speech","temporal","negation","conditional","modality","pronoun","dialogue","interrogative"].includes(signal.kind) ||
        typeof signal.value !== "string" || !Number.isSafeInteger(signal.sentenceIndex) ||
        !validEvidence(signal.evidence,snapshot) || signal.evidence.excerpt !== signal.value) {
      throw new TypeError("El informe contiene una señal inválida o duplicada.");
    }
    globalSignals.set(signal.id,signal);
  }
  if (report.sentenceCount!==report.sentences.length) throw new RangeError("sentenceCount no coincide con la segmentación del informe.");
  const sentenceIndexes = new Set<number>();
  const seenSentenceSignalIds = new Set<string>();
  const spans: NarrativeDialogueSpanReview[] = [];
  const candidates: NarrativeDialogueAttributionCandidate[] = [];
  for (const sentence of report.sentences) {
    if (!sentence || !Number.isSafeInteger(sentence.index) || sentence.index < 0 ||
        sentenceIndexes.has(sentence.index) || !validEvidence(sentence.evidence,snapshot) ||
        !Array.isArray(sentence.signals)) {
      throw new TypeError("El informe contiene una oración inválida o un índice duplicado.");
    }
    sentenceIndexes.add(sentence.index);
    const sentenceSignals = new Map<string,NarrativeSignal>();
    for (const signal of sentence.signals) {
      const global = globalSignals.get(signal.id);
      if (!global || global.kind !== signal.kind || global.sentenceIndex !== sentence.index ||
          !sameSnapshot(global.evidence,signal.evidence) || global.evidence.start !== signal.evidence.start ||
          global.evidence.end !== signal.evidence.end || global.evidence.excerpt !== signal.evidence.excerpt ||
          signal.evidence.start < sentence.evidence.start || signal.evidence.end > sentence.evidence.end) {
        throw new RangeError("La señal local no coincide con la señal global y su oración.");
      }
      if (seenSentenceSignalIds.has(signal.id)) throw new RangeError("Una señal aparece en más de una oración.");
      seenSentenceSignalIds.add(signal.id);
      sentenceSignals.set(signal.id,signal);
    }
    const dialogue = [...sentenceSignals.values()].filter(signal=>signal.kind==="dialogue").sort((a,b)=>compareEvidence(a.evidence,b.evidence));
    const speech = [...sentenceSignals.values()].filter(signal=>signal.kind==="speech").sort((a,b)=>compareEvidence(a.evidence,b.evidence));
    for (const quote of dialogue) {
      const linked: string[] = [];
      for (const cue of speech) {
        const relativeOrder = cue.evidence.end <= quote.evidence.start ? "speech-before-quote" as const :
          cue.evidence.start >= quote.evidence.end ? "speech-after-quote" as const : "overlapping" as const;
        const distanceInUtf16 = relativeOrder === "speech-before-quote" ? quote.evidence.start-cue.evidence.end :
          relativeOrder === "speech-after-quote" ? cue.evidence.start-quote.evidence.end : 0;
        const candidateId = "nda-"+quote.id+"-"+cue.id;
        linked.push(candidateId);
        candidates.push(Object.freeze({
          candidateId,sentenceIndex:sentence.index,dialogueSignalId:quote.id,speechSignalId:cue.id,
          dialogueEvidence:Object.freeze({...quote.evidence}),speechEvidence:Object.freeze({...cue.evidence}),
          relativeOrder,distanceInUtf16,
          status:speech.length>1?"ambiguous-multiple-speech-predicates":"same-sentence-attribution-candidate",
          speakerResolution:"not-assessed"
        }));
      }
      spans.push(Object.freeze({
        dialogueSignalId:quote.id,sentenceIndex:sentence.index,dialogueEvidence:Object.freeze({...quote.evidence}),
        status:speech.length===0?"no-same-sentence-speech-cue":speech.length===1?"attribution-candidate-found":"multiple-attribution-candidates",
        candidateIds:Object.freeze(linked)
      }));
    }
  }
  if (seenSentenceSignalIds.size!==globalSignals.size) throw new RangeError("El informe contiene señales globales no asociadas a una oración.");
  const ambiguousSpans=spans.filter(span=>span.status==="multiple-attribution-candidates").length;
  const uniquelyLinkedSpans=spans.filter(span=>span.status==="attribution-candidate-found").length;
  return Object.freeze({
    version:NARRATIVE_DIALOGUE_ATTRIBUTION_CANDIDATES_VERSION,
    projectId:report.projectId,documentId:report.documentId,revision:report.revision,language:report.language,
    spans:Object.freeze(spans),candidates:Object.freeze(candidates),
    counts:Object.freeze({dialogueSpans:spans.length,candidateLinks:candidates.length,uniquelyLinkedSpans,ambiguousSpans,unattributedSpans:spans.length-uniquelyLinkedSpans-ambiguousSpans}),
    limitations:Object.freeze([
      "La proximidad dentro de una oración no demuestra que el predicado atribuya ese diálogo.",
      "Los candidatos de habla no identifican al hablante, destinatario ni personaje.",
      "Las comillas pueden delimitar citas, pensamientos, títulos o usos no dialogales.",
      "Varias señales de habla en una oración producen ambigüedad; no se elige una por distancia.",
      "No se enlazan atribuciones que crucen límites de oración; requieren anotación o análisis sintáctico adicional.",
      "El resultado hereda los límites léxicos del analizador de señales y no acredita cobertura validada por hablantes."
    ])
  });
}
