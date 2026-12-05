import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import { NARRATIVE_DIALOGUE_SPEAKER_CANDIDATES_VERSION, type NarrativeDialogueSpeakerCandidateReport } from "./narrative-dialogue-speaker-candidates.js";

export const NARRATIVE_DIALOGUE_REFERENCE_CONTEXT_VERSION = "0.1.0" as const;
export interface DialogueReferenceContextItem {
  readonly findingId: string;
  readonly speakerCandidateId: string;
  readonly pronounEvidence: TextEvidence;
  readonly utteranceEvidence: TextEvidence;
  readonly speakerMentionEvidence: TextEvidence;
  readonly speakerEntityId: string;
  readonly antecedentCandidateEntityIds: readonly string[];
  readonly contextAgreement: "speaker-in-antecedent-candidates" | "speaker-not-in-antecedent-candidates";
  readonly sourceStatus: "candidate" | "ambiguous";
  readonly resolutionStatus: "not-confirmed";
  readonly explanation: string;
}
export interface NarrativeDialogueReferenceContextReport {
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly version: typeof NARRATIVE_DIALOGUE_REFERENCE_CONTEXT_VERSION;
  readonly items: readonly DialogueReferenceContextItem[];
  readonly matchedReferenceCount: number;
  readonly agreeingContextCount: number;
  readonly disagreeingContextCount: number;
  readonly ambiguousContextCount: number;
  readonly unmatchedReferenceCount: number;
  readonly limitations: readonly string[];
}
function validEvidence(e: TextEvidence, s: DocumentSnapshot): boolean {
  return !!e && e.projectId === s.projectId && e.documentId === s.documentId &&
    e.revision === s.revision && Number.isSafeInteger(e.start) && Number.isSafeInteger(e.end) &&
    e.start >= 0 && e.end > e.start && e.end <= s.text.length &&
    s.text.slice(e.start, e.end) === e.excerpt;
}

/**
 * Compares first-person/speaker-role pronoun antecedent candidates with contextual speaker
 * candidates inside the same quoted utterance. Agreement is corroborating context only.
 */
export function compareDialogueSpeakerWithPronounCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly NarrativePronounReference[];
  readonly speakerReport: NarrativeDialogueSpeakerCandidateReport;
}): NarrativeDialogueReferenceContextReport {
  if (!input || !input.snapshot || !Array.isArray(input.references) ||
      !input.speakerReport || input.references.length > 50_000) {
    throw new TypeError("Se requieren snapshot, referencias y candidatos de hablante.");
  }
  const s = input.snapshot, speakers = input.speakerReport;
  if (s.projectId !== speakers.projectId || s.documentId !== speakers.documentId ||
      s.revision !== speakers.revision || s.language !== speakers.language ||
      speakers.version !== NARRATIVE_DIALOGUE_SPEAKER_CANDIDATES_VERSION ||
      !Array.isArray(speakers.candidates) ||
      !Number.isSafeInteger(speakers.candidateCount) || speakers.candidateCount < 0 ||
      !Number.isSafeInteger(speakers.ambiguousCount) || speakers.ambiguousCount < 0 ||
      !Number.isSafeInteger(speakers.unmatchedSpeechEventCount) || speakers.unmatchedSpeechEventCount < 0) {
    throw new RangeError("El informe de hablantes debe pertenecer al mismo snapshot.");
  }
  const references = new Map<string, NarrativePronounReference>();
  for (const reference of input.references) {
    if (!reference || typeof reference.findingId !== "string" || !reference.findingId.trim() ||
        references.has(reference.findingId) ||
        (reference.role !== "speaker" && reference.role !== "addressee") ||
        reference.resolutionStatus !== "not-confirmed" ||
        !["single-candidate", "ambiguous", "unresolved"].includes(reference.candidateStatus) ||
        typeof reference.pronoun !== "string" || !reference.pronoun.trim() ||
        !Array.isArray(reference.candidates) || reference.candidates.length > 5_000 ||
        !validEvidence(reference.pronounEvidence, s) ||
        reference.pronounEvidence.excerpt.normalize("NFC").toLowerCase() !==
          reference.pronoun.normalize("NFC").toLowerCase()) {
      throw new RangeError("Referencia pronominal inválida o ajena al snapshot.");
    }
    const antecedentIds = new Set<string>();
    for (const candidate of reference.candidates) {
      if (!candidate || typeof candidate.entityId !== "string" || !candidate.entityId.trim() ||
          candidate.entityKind !== "character" ||
          (candidate.matchType !== "canonical-name" && candidate.matchType !== "alias") ||
          candidate.matchTypeVerification !== "upstream-unverified" ||
          candidate.grammaticalCompatibility !== "not-assessed" ||
          typeof candidate.matchedForm !== "string" || !candidate.matchedForm.trim() ||
          !Number.isSafeInteger(candidate.distanceInUtf16) || candidate.distanceInUtf16 < 0 ||
          antecedentIds.has(candidate.entityId) || !validEvidence(candidate.mentionEvidence, s) ||
          candidate.mentionEvidence.end > reference.pronounEvidence.start ||
          candidate.distanceInUtf16 !== reference.pronounEvidence.start - candidate.mentionEvidence.end ||
          candidate.mentionEvidence.excerpt.normalize("NFC").toLowerCase() !==
            candidate.matchedForm.normalize("NFC").toLowerCase()) {
        throw new TypeError("Candidato de antecedente inválido, duplicado o sin evidencia literal coherente.");
      }
      antecedentIds.add(candidate.entityId);
    }
    if ((reference.candidateStatus === "single-candidate" && antecedentIds.size !== 1) ||
        (reference.candidateStatus === "ambiguous" && antecedentIds.size < 2) ||
        (reference.candidateStatus === "unresolved" && antecedentIds.size !== 0)) {
      throw new RangeError("candidateStatus no coincide con la cantidad de antecedentes candidatos.");
    }
    references.set(reference.findingId, reference);
  }
  const items: DialogueReferenceContextItem[] = [];
  const matchedIds = new Set<string>();
  const candidateIds = new Set<string>();
  let candidateCount = 0, ambiguousCount = 0;
  for (const candidate of speakers.candidates) {
    if (!candidate || typeof candidate.candidateId !== "string" || !candidate.candidateId.trim() ||
        candidateIds.has(candidate.candidateId) || typeof candidate.speakerEntityId !== "string" ||
        !candidate.speakerEntityId.trim() ||
        (candidate.status !== "candidate" && candidate.status !== "ambiguous") ||
        (candidate.sourceMentionStatus !== "supported" && candidate.sourceMentionStatus !== "ambiguous") ||
        !Number.isSafeInteger(candidate.sentenceIndex) || candidate.sentenceIndex < 0 ||
        candidate.resolutionStatus !== "not-confirmed" ||
        !validEvidence(candidate.utteranceEvidence, s) ||
        !validEvidence(candidate.speakerMentionEvidence, s) ||
        !validEvidence(candidate.reportingVerbEvidence, s) ||
        !validEvidence(candidate.sentenceEvidence, s) ||
        candidate.utteranceEvidence.start < candidate.sentenceEvidence.start ||
        candidate.utteranceEvidence.end > candidate.sentenceEvidence.end ||
        candidate.speakerMentionEvidence.start < candidate.sentenceEvidence.start ||
        candidate.speakerMentionEvidence.end > candidate.sentenceEvidence.end ||
        candidate.reportingVerbEvidence.start < candidate.sentenceEvidence.start ||
        candidate.reportingVerbEvidence.end > candidate.sentenceEvidence.end) {
      throw new RangeError("Candidato de hablante inválido, duplicado o ajeno al snapshot.");
    }
    candidateIds.add(candidate.candidateId);
    if (candidate.status === "candidate") candidateCount += 1;
    else ambiguousCount += 1;
    for (const reference of references.values()) {
      if (reference.role !== "speaker" || reference.candidateStatus === "unresolved") continue;
      const pronoun = reference.pronounEvidence;
      if (pronoun.start < candidate.utteranceEvidence.start ||
          pronoun.end > candidate.utteranceEvidence.end) continue;
      const antecedents = Object.freeze(reference.candidates.map((item: NarrativePronounReference["candidates"][number]) => item.entityId));
      const agrees = antecedents.includes(candidate.speakerEntityId);
      const ambiguous = reference.candidateStatus !== "single-candidate" ||
        candidate.status === "ambiguous" || candidate.sourceMentionStatus === "ambiguous";
      matchedIds.add(reference.findingId);
      items.push(Object.freeze({
        findingId: reference.findingId,
        speakerCandidateId: candidate.candidateId,
        pronounEvidence: Object.freeze({ ...pronoun }),
        utteranceEvidence: Object.freeze({ ...candidate.utteranceEvidence }),
        speakerMentionEvidence: Object.freeze({ ...candidate.speakerMentionEvidence }),
        speakerEntityId: candidate.speakerEntityId,
        antecedentCandidateEntityIds: antecedents,
        contextAgreement: agrees ? "speaker-in-antecedent-candidates" : "speaker-not-in-antecedent-candidates",
        sourceStatus: ambiguous ? "ambiguous" : "candidate",
        resolutionStatus: "not-confirmed",
        explanation: agrees
          ? "El personaje propuesto como hablante aparece entre los antecedentes candidatos del pronombre dentro de la misma cita; es una señal de concordancia contextual, no una resolución."
          : "El personaje propuesto como hablante no aparece entre los antecedentes candidatos del pronombre dentro de la cita; se conserva la discrepancia para revisión, sin descartar candidatos."
      }));
    }
  }
  if (speakers.candidateCount !== candidateCount || speakers.ambiguousCount !== ambiguousCount ||
      speakers.candidates.length !== candidateCount + ambiguousCount) {
    throw new RangeError("Los contadores del informe de hablantes no coinciden con sus candidatos.");
  }
  return Object.freeze({
    projectId: s.projectId, documentId: s.documentId, revision: s.revision,
    version: NARRATIVE_DIALOGUE_REFERENCE_CONTEXT_VERSION,
    items: Object.freeze(items),
    matchedReferenceCount: matchedIds.size,
    agreeingContextCount: items.filter(item => item.contextAgreement === "speaker-in-antecedent-candidates").length,
    disagreeingContextCount: items.filter(item => item.contextAgreement === "speaker-not-in-antecedent-candidates").length,
    ambiguousContextCount: items.filter(item => item.sourceStatus === "ambiguous").length,
    unmatchedReferenceCount: [...references.values()].filter(reference =>
      reference.role === "speaker" && !matchedIds.has(reference.findingId)).length,
    limitations: Object.freeze([
      "La concordancia solo compara IDs de candidatos; no demuestra que el hablante sea el antecedente correcto.",
      "La evidencia pronominal debe estar contenida literalmente dentro del fragmento citado.",
      "No se infiere perspectiva, deixis, discurso indirecto libre, ironía ni cambios de voz narrativa.",
      "Las discrepancias se conservan como señales de revisión; no invalidan automáticamente una de las fuentes."
    ])
  });
}
