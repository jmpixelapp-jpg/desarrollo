import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeSignal, NarrativeSignalReport } from "./narrative-signal-analysis.js";

export const NARRATIVE_DIALOGUE_SPEAKER_CANDIDATES_VERSION = "0.1.0" as const;
export const MAX_DIALOGUE_SPEAKER_MENTIONS = 20_000;
export const MAX_DIALOGUE_SPEAKER_TEXT_UNITS = 2_000_000;

export interface DialogueSpeakerEntityMention {
  readonly entityId: string;
  readonly entityKind: string;
  readonly status: "supported" | "ambiguous";
  readonly evidence: TextEvidence;
}
export interface DialogueSpeakerCandidate {
  readonly candidateId: string;
  readonly speakerEntityId: string;
  readonly speakerMentionEvidence: TextEvidence;
  readonly reportingVerbEvidence: TextEvidence;
  readonly utteranceEvidence: TextEvidence;
  readonly sentenceEvidence: TextEvidence;
  readonly sentenceIndex: number;
  readonly linearPattern:
    | "character-before-reporting-verb"
    | "reporting-verb-before-character-before-quote"
    | "quote-before-reporting-verb-before-character";
  readonly sourceMentionStatus: "supported" | "ambiguous";
  readonly status: "candidate" | "ambiguous";
  readonly resolutionStatus: "not-confirmed";
  readonly explanation: string;
  readonly limitations: readonly string[];
}
export interface NarrativeDialogueSpeakerCandidateReport {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: Exclude<DocumentSnapshot["language"], "und">;
  readonly version: typeof NARRATIVE_DIALOGUE_SPEAKER_CANDIDATES_VERSION;
  readonly candidates: readonly DialogueSpeakerCandidate[];
  readonly candidateCount: number;
  readonly ambiguousCount: number;
  readonly unmatchedSpeechEventCount: number;
  readonly limitations: readonly string[];
}
function validEvidence(value: TextEvidence, snapshot: DocumentSnapshot): boolean {
  return !!value && value.projectId === snapshot.projectId &&
    value.documentId === snapshot.documentId && value.revision === snapshot.revision &&
    Number.isSafeInteger(value.start) && Number.isSafeInteger(value.end) &&
    value.start >= 0 && value.end > value.start && value.end <= snapshot.text.length &&
    snapshot.text.slice(value.start, value.end) === value.excerpt;
}
function copyEvidence(value: TextEvidence): TextEvidence { return Object.freeze({ ...value }); }
function findContainingSentence<T extends { readonly index: number; readonly evidence: TextEvidence }>(
  sentences: readonly T[], start: number, end: number
): T | undefined {
  let low = 0, high = sentences.length - 1;
  let candidate = -1;
  while (low <= high) {
    const middle = low + Math.floor((high - low) / 2);
    if (sentences[middle]!.evidence.start <= start) {
      candidate = middle;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  if (candidate < 0) return undefined;
  const sentence = sentences[candidate]!;
  return end <= sentence.evidence.end ? sentence : undefined;
}
function pattern(mention: TextEvidence, speech: TextEvidence, utterance: TextEvidence):
  DialogueSpeakerCandidate["linearPattern"] | undefined {
  if (mention.end <= speech.start && speech.end <= utterance.start) return "character-before-reporting-verb";
  if (speech.end <= mention.start && mention.end <= utterance.start) return "reporting-verb-before-character-before-quote";
  if (utterance.end <= speech.start && speech.end <= mention.start) return "quote-before-reporting-verb-before-character";
  return undefined;
}

/**
 * Proposes speaker candidates from character mentions, reporting verbs and quoted spans
 * that co-occur in one sentence. Linear order is a heuristic only; syntax and speaker identity
 * are not resolved, and every output remains unconfirmed.
 */
export function proposeNarrativeDialogueSpeakers(input: {
  readonly snapshot: DocumentSnapshot;
  readonly signalReport: NarrativeSignalReport;
  readonly entityMentions: readonly DialogueSpeakerEntityMention[];
}): NarrativeDialogueSpeakerCandidateReport {
  if (!input || !input.snapshot || !input.signalReport || !Array.isArray(input.entityMentions) ||
      input.entityMentions.length > MAX_DIALOGUE_SPEAKER_MENTIONS) {
    throw new TypeError("Se requieren snapshot, informe narrativo y menciones de entidades acotadas.");
  }
  const s = input.snapshot, report = input.signalReport;
  if (s.language === "und") throw new TypeError("Se requiere uno de los 30 idiomas objetivo.");
  if (s.projectId !== report.projectId || s.documentId !== report.documentId ||
      s.revision !== report.revision || s.language !== report.language) {
    throw new RangeError("El informe narrativo debe pertenecer exactamente al snapshot analizado.");
  }
  if (typeof s.text !== "string" || s.text.length > MAX_DIALOGUE_SPEAKER_TEXT_UNITS ||
      !Array.isArray(report.sentences) || !Array.isArray(report.eventCandidates)) {
    throw new TypeError("Snapshot o informe narrativo inválido.");
  }

  const sentenceByIndex = new Map<number, (typeof report.sentences)[number]>();
  for (const sentence of report.sentences) {
    if (!sentence || !Number.isSafeInteger(sentence.index) || sentence.index < 0 ||
        sentenceByIndex.has(sentence.index) || !validEvidence(sentence.evidence, s)) {
      throw new RangeError("El informe contiene índices o evidencias de oración inválidos.");
    }
    sentenceByIndex.set(sentence.index, sentence);
  }
  const orderedSentences = [...sentenceByIndex.values()].sort((left, right) =>
    left.evidence.start - right.evidence.start || left.evidence.end - right.evidence.end
  );
  for (let index = 1; index < orderedSentences.length; index += 1) {
    if (orderedSentences[index - 1]!.evidence.end > orderedSentences[index]!.evidence.start) {
      throw new RangeError("El informe contiene spans de oración solapados; no se puede asignar una mención sin ambigüedad.");
    }
  }

  const mentionsBySentence = new Map<number, DialogueSpeakerEntityMention[]>();
  const seenMentions = new Set<string>();
  for (let i = 0; i < input.entityMentions.length; i++) {
    const mention = input.entityMentions[i]!;
    if (!mention || typeof mention.entityId !== "string" || !mention.entityId.trim() ||
        typeof mention.entityKind !== "string" || !mention.entityKind.trim() ||
        (mention.status !== "supported" && mention.status !== "ambiguous") ||
        !validEvidence(mention.evidence, s)) {
      throw new RangeError("La mención de entidad " + i + " no coincide con el snapshot.");
    }
    const mentionKey = JSON.stringify([mention.entityId, mention.evidence.start, mention.evidence.end]);
    if (seenMentions.has(mentionKey)) throw new RangeError("La misma mención de personaje está duplicada.");
    seenMentions.add(mentionKey);
    if (mention.entityKind !== "character") continue;
    const sentence = findContainingSentence(
      orderedSentences, mention.evidence.start, mention.evidence.end
    );
    if (!sentence) throw new RangeError("La mención de personaje no pertenece a una oración del informe.");
    const local = s.text.slice(sentence.evidence.start, sentence.evidence.end);
    const start = mention.evidence.start - sentence.evidence.start;
    const end = mention.evidence.end - sentence.evidence.start;
    if (local.slice(start, end) !== mention.evidence.excerpt) throw new RangeError("La mención no coincide con su oración.");
    const group = mentionsBySentence.get(sentence.index) ?? [];
    group.push(mention);
    mentionsBySentence.set(sentence.index, group);
  }

  const candidates: DialogueSpeakerCandidate[] = [];
  const seenEventIds = new Set<string>();
  let unmatchedSpeechEventCount = 0;
  for (const event of report.eventCandidates) {
    if (!event || typeof event.id !== "string" || !event.id.trim() || seenEventIds.has(event.id) ||
        !Number.isSafeInteger(event.sentenceIndex) || !Array.isArray(event.predicateSignals) ||
        !Array.isArray(event.dialogueSignals)) {
      throw new TypeError("El informe contiene un evento de habla mal formado o duplicado.");
    }
    seenEventIds.add(event.id);
    const speechSignals = event.predicateSignals.filter((signal: NarrativeSignal) => signal.kind === "speech");
    if (speechSignals.length === 0) continue;
    const sentence = sentenceByIndex.get(event.sentenceIndex);
    if (!sentence || !validEvidence(event.evidence, s) ||
        event.evidence.start !== sentence.evidence.start || event.evidence.end !== sentence.evidence.end) {
      throw new RangeError("El evento de habla no coincide con su oración de origen.");
    }
    const utterances = event.dialogueSignals.filter((signal: NarrativeSignal) => signal.kind === "dialogue");
    const mentions = mentionsBySentence.get(event.sentenceIndex) ?? [];
    let eventMatches = 0;
    const matchesByUtterance = new Map<number, Array<{
      mention: DialogueSpeakerEntityMention;
      speech: NarrativeSignal;
      utterance: NarrativeSignal;
      linearPattern: DialogueSpeakerCandidate["linearPattern"];
      distance: number;
    }>>();
    for (const speech of speechSignals) {
      if (!validEvidence(speech.evidence, s) || speech.evidence.start < sentence.evidence.start ||
          speech.evidence.end > sentence.evidence.end) {
        throw new RangeError("La evidencia del verbo de habla no coincide con su oración y snapshot.");
      }
      for (const utterance of utterances) {
        if (!validEvidence(utterance.evidence, s) || utterance.evidence.start < sentence.evidence.start ||
            utterance.evidence.end > sentence.evidence.end) {
          throw new RangeError("La evidencia del diálogo no coincide con su oración y snapshot.");
        }
        for (const mention of mentions) {
          const linearPattern = pattern(mention.evidence, speech.evidence, utterance.evidence);
          if (!linearPattern) continue;
          const distance = Math.abs(speech.evidence.start - mention.evidence.end) +
            Math.abs(utterance.evidence.start - speech.evidence.end);
          const group = matchesByUtterance.get(utterance.evidence.start) ?? [];
          group.push({ mention, speech, utterance, linearPattern, distance });
          matchesByUtterance.set(utterance.evidence.start, group);
        }
      }
    }
    for (const group of matchesByUtterance.values()) {
      const nearestDistance = Math.min(...group.map(match => match.distance));
      const nearest = group.filter(match => match.distance === nearestDistance);
      const distinctNearest = new Map(nearest.map(match => [
        match.mention.entityId + ":" + match.mention.evidence.start + ":" + match.speech.evidence.start,
        match
      ]));
      const isCompetingAttribution = distinctNearest.size > 1;
      for (const match of distinctNearest.values()) {
        eventMatches++;
        const { mention, speech, utterance, linearPattern } = match;
        const ambiguous = mention.status === "ambiguous" || isCompetingAttribution;
        candidates.push(Object.freeze({
          candidateId: "dsc:" + event.id + ":" + mention.entityId + ":" +
            mention.evidence.start + ":" + speech.evidence.start + ":" + utterance.evidence.start,
          speakerEntityId: mention.entityId,
          speakerMentionEvidence: copyEvidence(mention.evidence),
          reportingVerbEvidence: copyEvidence(speech.evidence),
          utteranceEvidence: copyEvidence(utterance.evidence),
          sentenceEvidence: copyEvidence(sentence.evidence),
          sentenceIndex: event.sentenceIndex,
          linearPattern,
          sourceMentionStatus: mention.status,
          status: ambiguous ? "ambiguous" : "candidate",
          resolutionStatus: "not-confirmed",
          explanation: "La mención de personaje, el verbo de habla y el fragmento citado aparecen en un orden lineal compatible dentro de la misma oración. Entre las combinaciones compatibles para esta cita se conserva la de menor distancia textual; esto solo prioriza una hipótesis y no confirma la atribución.",
          limitations: Object.freeze([
            "La proximidad y el orden lineal no demuestran que el personaje sea el sujeto sintáctico del verbo de habla.",
            "La distancia textual es un criterio heurístico y puede fallar con incisos, coordinación, voz pasiva, discurso indirecto libre o citas anidadas.",
            "Los empates entre atribuciones igualmente próximas se conservan como ambiguos; una prioridad única sigue sin ser una atribución confirmada.",
            "La mención de personaje depende de un extractor upstream; la identidad y la correferencia no se resuelven aquí."
          ])
        }));
      }
    }
    if (eventMatches === 0) unmatchedSpeechEventCount++;
  }
  candidates.sort((a,b) => a.sentenceEvidence.start - b.sentenceEvidence.start ||
    a.utteranceEvidence.start - b.utteranceEvidence.start ||
    a.speakerMentionEvidence.start - b.speakerMentionEvidence.start);
  return Object.freeze({
    projectId: s.projectId, documentId: s.documentId, revision: s.revision,
    language: s.language, version: NARRATIVE_DIALOGUE_SPEAKER_CANDIDATES_VERSION,
    candidates: Object.freeze(candidates),
    candidateCount: candidates.filter(item => item.status === "candidate").length,
    ambiguousCount: candidates.filter(item => item.status === "ambiguous").length,
    unmatchedSpeechEventCount,
    limitations: Object.freeze([
      "Genera candidatos de hablante para menciones de personaje y citas que coocurren con verbos de habla en una misma oración.",
      "El patrón se basa en orden lineal y no equivale a análisis sintáctico, identificación de sujeto ni comprensión completa del diálogo.",
      "No se atribuyen citas sin verbo de habla ni se resuelven identidades, pronombres o referentes indirectos.",
      "Todos los candidatos permanecen sin confirmar; los resultados requieren revisión contextual."
    ])
  });
}
