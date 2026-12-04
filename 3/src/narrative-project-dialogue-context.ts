import type { DocumentSnapshot } from "./contracts.js";
import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import {
  compareDialogueSpeakerWithPronounCandidates,
  type NarrativeDialogueReferenceContextReport
} from "./narrative-dialogue-reference-context.js";
import type { NarrativeDialogueSpeakerCandidateReport } from "./narrative-dialogue-speaker-candidates.js";

export const NARRATIVE_PROJECT_DIALOGUE_CONTEXT_VERSION = "0.1.0" as const;

export interface NarrativeProjectDialogueDocumentInput {
  readonly documentId: string;
  readonly references: readonly NarrativePronounReference[];
  readonly speakerReport: NarrativeDialogueSpeakerCandidateReport;
}

export interface NarrativeProjectDialogueContextReport {
  readonly version: typeof NARRATIVE_PROJECT_DIALOGUE_CONTEXT_VERSION;
  readonly projectId: string;
  readonly documents: readonly NarrativeDialogueReferenceContextReport[];
  readonly counts: Readonly<{
    documents: number;
    speakerCandidates: number;
    ambiguousSpeakerCandidates: number;
    matchedPronounReferences: number;
    agreeingSpeakerReferences: number;
    disagreeingSpeakerReferences: number;
    ambiguousContextMatches: number;
    unmatchedSpeakerPronouns: number;
  }>;
  readonly limitations: readonly string[];
}

/**
 * Composes per-document speaker/pronoun context without flattening evidence across
 * chapters. A match is contextual corroboration only; no speaker or antecedent is
 * promoted to a confirmed identity.
 */
export function buildNarrativeProjectDialogueContext(input: {
  readonly projectId: string;
  readonly snapshots: readonly DocumentSnapshot[];
  readonly documents: readonly NarrativeProjectDialogueDocumentInput[];
}): NarrativeProjectDialogueContextReport {
  if (!input || typeof input.projectId !== "string" || !input.projectId.trim() ||
      !Array.isArray(input.snapshots) || !Array.isArray(input.documents) ||
      input.documents.length > 1_000) {
    throw new TypeError("Se requieren proyecto, snapshots y documentos de diálogo acotados.");
  }
  const snapshots = new Map<string, DocumentSnapshot>();
  for (const snapshot of input.snapshots) {
    if (!snapshot || snapshot.projectId !== input.projectId ||
        typeof snapshot.documentId !== "string" || !snapshot.documentId.trim() ||
        !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
        typeof snapshot.text !== "string" || snapshots.has(snapshot.documentId)) {
      throw new RangeError("Snapshot inválido, duplicado o ajeno al proyecto.");
    }
    snapshots.set(snapshot.documentId, snapshot);
  }
  const seen = new Set<string>();
  const reports: NarrativeDialogueReferenceContextReport[] = [];
  for (const document of input.documents) {
    if (!document || typeof document.documentId !== "string" || !document.documentId.trim() ||
        seen.has(document.documentId) || !Array.isArray(document.references) ||
        !document.speakerReport) {
      throw new TypeError("Entrada documental de diálogo inválida o duplicada.");
    }
    const snapshot = snapshots.get(document.documentId);
    if (!snapshot) throw new RangeError("El diálogo debe corresponder a un snapshot exacto del proyecto.");
    seen.add(document.documentId);
    reports.push(compareDialogueSpeakerWithPronounCandidates({
      snapshot,
      references: document.references,
      speakerReport: document.speakerReport
    }));
  }
  const sum = (key: keyof NarrativeDialogueReferenceContextReport) =>
    reports.reduce((total, report) => total + (report[key] as number), 0);
  return Object.freeze({
    version: NARRATIVE_PROJECT_DIALOGUE_CONTEXT_VERSION,
    projectId: input.projectId,
    documents: Object.freeze(reports),
    counts: Object.freeze({
      documents: reports.length,
      speakerCandidates: input.documents.reduce((n, d) => n + d.speakerReport.candidateCount + d.speakerReport.ambiguousCount, 0),
      ambiguousSpeakerCandidates: input.documents.reduce((n, d) => n + d.speakerReport.ambiguousCount, 0),
      matchedPronounReferences: sum("matchedReferenceCount"),
      agreeingSpeakerReferences: sum("agreeingContextCount"),
      disagreeingSpeakerReferences: sum("disagreeingContextCount"),
      ambiguousContextMatches: sum("ambiguousContextCount"),
      unmatchedSpeakerPronouns: sum("unmatchedReferenceCount")
    }),
    limitations: Object.freeze([
      "Cada comparación se limita al snapshot, documento y revisión exactos; no se fabrican spans entre capítulos.",
      "La coincidencia entre hablante candidato y antecedente pronominal es corroboración contextual, nunca resolución confirmada.",
      "Las discrepancias y atribuciones ambiguas se conservan para revisión; no se elige automáticamente una identidad.",
      "No se infiere que un personaje haya oído, comprendido, creído o recordado una intervención.",
      "La presencia de diálogo no crea eventos de adquisición de conocimiento ni transferencias; estas requieren anotaciones independientes.",
      "El informe no interpreta por sí solo ironía, discurso indirecto libre, narrador no fiable, deixis ni cambios de focalización."
    ])
  });
}
