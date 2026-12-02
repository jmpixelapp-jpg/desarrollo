import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { NarrativeDocumentContinuityReport } from "./narrative-document-continuity.js";

export const NARRATIVE_PRONOUN_DOCUMENT_TRAIL_VERSION = "0.1.0" as const;

export interface NarrativePronounDocumentTrailOccurrence {
  readonly documentId: string;
  readonly documentOrder: number;
  readonly evidence: NarrativeDocumentContinuityReport["recurringCharacters"][number]["occurrences"][number]["evidence"];
  readonly relationToCandidateDocument: "earlier-document" | "same-document" | "later-document";
  readonly exactCandidateMention: boolean;
}
export interface NarrativePronounDocumentTrailCandidate {
  readonly entityId: string;
  readonly identityStatus: "upstream-id-unverified";
  readonly candidateMentionVerified: boolean;
  readonly occurrenceCount: number;
  readonly distinctDocumentCount: number;
  readonly earlierDocumentOccurrenceCount: number;
  readonly laterDocumentOccurrenceCount: number;
  readonly occurrences: readonly NarrativePronounDocumentTrailOccurrence[];
}
export interface NarrativePronounDocumentTrailItem {
  readonly findingId: string;
  readonly pronounDocumentId: string;
  readonly candidateStatus: NarrativePronounReference["candidateStatus"];
  readonly candidates: readonly NarrativePronounDocumentTrailCandidate[];
  readonly resolutionStatus: "not-confirmed";
}
export interface NarrativePronounDocumentTrailReport {
  readonly version: typeof NARRATIVE_PRONOUN_DOCUMENT_TRAIL_VERSION;
  readonly items: readonly NarrativePronounDocumentTrailItem[];
  readonly limitations: readonly string[];
}

function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico.");
  }
}

/**
 * Expone la secuencia documental de menciones para candidatos pronominales ya existentes.
 * La secuencia aporta contexto longitudinal, pero no crea antecedentes ni enlaza por sí
 * misma el pronombre con menciones de otros documentos.
 */
export function buildNarrativePronounDocumentTrails(input: {
  readonly continuity: NarrativeDocumentContinuityReport;
  readonly references: readonly NarrativePronounReference[];
}): NarrativePronounDocumentTrailReport {
  if (!input || !input.continuity || input.continuity.status !== "complete" ||
      input.continuity.version !== "0.2.0" ||
      !Array.isArray(input.continuity.recurringCharacters) ||
      !Array.isArray(input.references) || input.references.length > 50_000) {
    throw new TypeError("Se requiere continuidad documental completa y referencias pronominales acotadas.");
  }
  canonicalId(input.continuity.projectId, "continuity.projectId");
  const recurring = new Map<string, NarrativeDocumentContinuityReport["recurringCharacters"][number]>();
  for (const character of input.continuity.recurringCharacters) {
    if (!character || character.entityKind !== "character" ||
        character.identityStatus !== "upstream-id-unverified" ||
        !Array.isArray(character.occurrences) || character.occurrences.length !== character.occurrenceCount) {
      throw new TypeError("El informe contiene una secuencia de personaje inválida.");
    }
    canonicalId(character.entityId, "character.entityId");
    if (recurring.has(character.entityId)) throw new RangeError("El informe repite entityId.");
    const documents = new Set<string>();
    let previousOrder = -1, previousStart = -1;
    for (const occurrence of character.occurrences) {
      const evidence = occurrence?.evidence;
      if (!occurrence || !Number.isSafeInteger(occurrence.documentOrder) ||
          occurrence.documentOrder < 0 || occurrence.documentOrder >= input.continuity.documentCount ||
          typeof occurrence.documentId !== "string" ||
          !evidence || evidence.projectId !== input.continuity.projectId ||
          evidence.documentId !== occurrence.documentId ||
          !Number.isSafeInteger(evidence.revision) || evidence.revision < 0 ||
          !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
          evidence.start < 0 || evidence.end <= evidence.start ||
          typeof evidence.excerpt !== "string" ||
          evidence.excerpt.length !== evidence.end - evidence.start) {
        throw new RangeError("Una aparición documental tiene evidencia o metadatos incoherentes.");
      }
      canonicalId(occurrence.documentId, "occurrence.documentId");
      if (occurrence.documentOrder < previousOrder ||
          (occurrence.documentOrder === previousOrder && evidence.start < previousStart)) {
        throw new RangeError("Las apariciones deben conservar el orden documental y textual.");
      }
      if (occurrence.documentOrder !== previousOrder) previousStart = -1;
      previousOrder = occurrence.documentOrder;
      previousStart = evidence.start;
      documents.add(occurrence.documentId);
    }
    if (documents.size !== character.documentCount || documents.size < 2) {
      throw new RangeError("documentCount no coincide con los documentos únicos de la secuencia.");
    }
    recurring.set(character.entityId, character);
  }

  const findings = new Set<string>();
  const items = input.references.map(reference => {
    if (!reference || !Array.isArray(reference.candidates) ||
        reference.resolutionStatus !== "not-confirmed" ||
        !reference.pronounEvidence || reference.pronounEvidence.projectId !== input.continuity.projectId) {
      throw new TypeError("La referencia no cumple el contrato de proyecto y resolución.");
    }
    canonicalId(reference.findingId, "reference.findingId");
    canonicalId(reference.pronounEvidence.documentId, "reference.pronounEvidence.documentId");
    if (findings.has(reference.findingId)) throw new RangeError("findingId duplicado.");
    findings.add(reference.findingId);
    const candidateIds = new Set<string>();
    const candidates = reference.candidates.map(candidate => {
      if (!candidate || candidate.entityKind !== "character" ||
          !candidate.mentionEvidence ||
          candidate.mentionEvidence.projectId !== reference.pronounEvidence.projectId ||
          candidate.mentionEvidence.documentId !== reference.pronounEvidence.documentId ||
          candidate.mentionEvidence.revision !== reference.pronounEvidence.revision ||
          candidate.mentionEvidence.end > reference.pronounEvidence.start) {
        throw new RangeError("El candidato debe ser un personaje anterior en el mismo snapshot que el pronombre.");
      }
      canonicalId(candidate.entityId, "candidate.entityId");
      if (candidateIds.has(candidate.entityId)) throw new RangeError("Candidato duplicado.");
      candidateIds.add(candidate.entityId);
      const group = recurring.get(candidate.entityId);
      const exact = group?.occurrences.some(item =>
        item.documentId === candidate.mentionEvidence.documentId &&
        item.evidence.projectId === candidate.mentionEvidence.projectId &&
        item.evidence.documentId === candidate.mentionEvidence.documentId &&
        item.evidence.revision === candidate.mentionEvidence.revision &&
        item.evidence.start === candidate.mentionEvidence.start &&
        item.evidence.end === candidate.mentionEvidence.end &&
        item.evidence.excerpt === candidate.mentionEvidence.excerpt
      ) ?? false;
      const candidateOrder = exact
        ? group!.occurrences.find(item =>
            item.documentId === candidate.mentionEvidence.documentId &&
            item.evidence.revision === candidate.mentionEvidence.revision &&
            item.evidence.start === candidate.mentionEvidence.start &&
            item.evidence.end === candidate.mentionEvidence.end &&
            item.evidence.excerpt === candidate.mentionEvidence.excerpt
          )!.documentOrder
        : undefined;
      const occurrences = exact ? group!.occurrences.map(item => Object.freeze({
        documentId: item.documentId,
        documentOrder: item.documentOrder,
        evidence: item.evidence,
        relationToCandidateDocument: item.documentOrder < candidateOrder! ? "earlier-document" as const :
          item.documentOrder > candidateOrder! ? "later-document" as const : "same-document" as const,
        exactCandidateMention: item.documentId === candidate.mentionEvidence.documentId &&
          item.evidence.revision === candidate.mentionEvidence.revision &&
          item.evidence.start === candidate.mentionEvidence.start &&
          item.evidence.end === candidate.mentionEvidence.end &&
          item.evidence.excerpt === candidate.mentionEvidence.excerpt
      })) : [];
      return Object.freeze({
        entityId: candidate.entityId,
        identityStatus: "upstream-id-unverified" as const,
        candidateMentionVerified: exact,
        occurrenceCount: occurrences.length,
        distinctDocumentCount: exact ? group!.documentCount : 0,
        earlierDocumentOccurrenceCount: occurrences.filter(item => item.relationToCandidateDocument === "earlier-document").length,
        laterDocumentOccurrenceCount: occurrences.filter(item => item.relationToCandidateDocument === "later-document").length,
        occurrences: Object.freeze(occurrences)
      });
    });
    return Object.freeze({
      findingId: reference.findingId,
      pronounDocumentId: reference.pronounEvidence.documentId,
      candidateStatus: reference.candidateStatus,
      candidates: Object.freeze(candidates),
      resolutionStatus: "not-confirmed" as const
    });
  });
  return Object.freeze({
    version: NARRATIVE_PRONOUN_DOCUMENT_TRAIL_VERSION,
    items: Object.freeze(items),
    limitations: Object.freeze([
      "El rastro se adjunta solo a candidatos locales cuya mención coincide exactamente con una aparición del informe de continuidad.",
      "Las apariciones de otros documentos muestran el historial de un entityId upstream; no son candidatos nuevos ni antecedentes demostrados del pronombre.",
      "identityStatus permanece upstream-id-unverified: el módulo no reconcilia alias ni confirma que las menciones sean la misma persona.",
      "El orden corresponde exclusivamente al orden de documentos recibido, no a una cronología inferida.",
      "La ausencia de rastro significa que no se encontró una aparición exacta en el informe, no que el personaje no exista en otros documentos.",
      "Todas las referencias mantienen resolutionStatus not-confirmed."
    ])
  });
}
