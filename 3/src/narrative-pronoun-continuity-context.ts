import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { NarrativeDocumentContinuityReport } from "./narrative-document-continuity.js";

export const NARRATIVE_PRONOUN_CONTINUITY_CONTEXT_VERSION = "0.3.0" as const;

function requireCanonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico sin espacios exteriores y de hasta 256 unidades.");
  }
}

export interface NarrativePronounContinuityCandidate {
  readonly entityId: string;
  readonly identityBasis: "upstream-entity-id";
  readonly identityStatus: "upstream-id-unverified";
  readonly candidateStatus: "single-candidate" | "ambiguous";
  readonly recursAcrossDocuments: boolean;
  readonly recurringDocumentCount: number;
  readonly continuityOccurrenceVerified: boolean;
  readonly observedForms: readonly string[];
  readonly surfaceVariationStatus: "not-recurring" | "single-form" | "multiple-forms-unverified";
}
export interface NarrativePronounContinuityContext {
  readonly findingId: string;
  readonly pronoun: string;
  readonly role: "speaker" | "addressee";
  readonly candidateStatus: "single-candidate" | "ambiguous" | "unresolved";
  readonly resolutionStatus: "not-confirmed";
  readonly candidates: readonly NarrativePronounContinuityCandidate[];
}
export interface NarrativePronounContinuityContextReport {
  readonly version: typeof NARRATIVE_PRONOUN_CONTINUITY_CONTEXT_VERSION;
  readonly contexts: readonly NarrativePronounContinuityContext[];
  readonly limitations: readonly string[];
}

/**
 * Añade contexto de recurrencia documental a candidatos pronominales ya adaptados.
 * No elige antecedentes, no resuelve correferencia y no convierte recurrencia en identidad.
 */
export function buildNarrativePronounContinuityContext(input: {
  readonly continuity: NarrativeDocumentContinuityReport;
  readonly references: readonly NarrativePronounReference[];
}): NarrativePronounContinuityContextReport {
  if (!input || typeof input !== "object" || !input.continuity ||
      input.continuity.status !== "complete" ||
      typeof input.continuity.projectId !== "string" ||
      !input.continuity.projectId.trim() ||
      input.continuity.projectId !== input.continuity.projectId.trim() ||
      input.continuity.projectId.length > 256 ||
      !Number.isSafeInteger(input.continuity.documentCount) || input.continuity.documentCount < 1 ||
      !Array.isArray(input.continuity.recurringCharacters) ||
      !Array.isArray(input.references) || input.references.length > 50_000) {
    throw new TypeError("Se requiere un informe de continuidad completo y una lista acotada de referencias.");
  }
  const recurring = new Map<string, {
    documentCount: number;
    occurrences: NarrativeDocumentContinuityReport["recurringCharacters"][number]["occurrences"];
    observedForms: readonly string[];
    surfaceVariationStatus: "single-form" | "multiple-forms-unverified";
    identityStatus: "upstream-id-unverified";
  }>();
  const documentByOrder = new Map<number, string>();
  const orderByDocument = new Map<string, number>();
  let continuityProjectId: string | undefined;
  for (const item of input.continuity.recurringCharacters) {
    if (!item || item.entityKind !== "character" || typeof item.entityId !== "string" ||
        !item.entityId.trim() || item.identityStatus !== "upstream-id-unverified" || !Number.isSafeInteger(item.documentCount) ||
        item.documentCount < 2 || !Number.isSafeInteger(item.occurrenceCount) ||
        item.occurrenceCount < 2 || !Array.isArray(item.occurrences) ||
        !Array.isArray(item.observedForms) || item.observedForms.length < 1 ||
        item.observedForms.some((form: string) => typeof form !== "string" || !form.trim()) ||
        new Set(item.observedForms).size !== item.observedForms.length ||
        (item.surfaceVariationStatus !== "single-form" && item.surfaceVariationStatus !== "multiple-forms-unverified") ||
        item.surfaceVariationStatus !== (item.observedForms.length > 1 ? "multiple-forms-unverified" : "single-form") ||
        item.occurrenceCount !== item.occurrences.length) {
      throw new TypeError("El informe contiene una identidad recurrente de personaje inválida.");
    }
    requireCanonicalId(item.entityId, "continuity.entityId");
    if (recurring.has(item.entityId)) throw new RangeError("El informe repite una identidad de personaje.");
    const occurrenceDocuments = new Set<string>();
    const occurrenceKeys = new Set<string>();
    for (const occurrence of item.occurrences) {
      const evidence = occurrence?.evidence;
      if (!occurrence || typeof occurrence.documentId !== "string" ||
          !Number.isSafeInteger(occurrence.documentOrder) || occurrence.documentOrder < 0 ||
          occurrence.documentOrder >= input.continuity.documentCount ||
          !evidence || typeof evidence !== "object" ||
          evidence.projectId !== input.continuity.projectId || evidence.documentId !== occurrence.documentId ||
          !Number.isSafeInteger(evidence.revision) || evidence.revision < 0 ||
          !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
          evidence.start < 0 || evidence.end <= evidence.start ||
          typeof evidence.excerpt !== "string" || !evidence.excerpt.trim() ||
          evidence.excerpt.length !== evidence.end - evidence.start) {
        throw new RangeError("Una aparición de continuidad tiene metadatos o evidencia incoherentes; todas deben pertenecer al mismo proyecto.");
      }
      requireCanonicalId(occurrence.documentId, "occurrence.documentId");
      requireCanonicalId(evidence.projectId, "occurrence.evidence.projectId");
      if (continuityProjectId !== undefined && continuityProjectId !== evidence.projectId) {
        throw new RangeError("Todas las apariciones de continuidad deben pertenecer al mismo proyecto.");
      }
      continuityProjectId = evidence.projectId;
      const knownDocument = documentByOrder.get(occurrence.documentOrder);
      const knownOrder = orderByDocument.get(occurrence.documentId);
      if ((knownDocument !== undefined && knownDocument !== occurrence.documentId) ||
          (knownOrder !== undefined && knownOrder !== occurrence.documentOrder)) {
        throw new RangeError("El orden documental debe identificar un único documento y cada documento debe conservar un único orden.");
      }
      documentByOrder.set(occurrence.documentOrder, occurrence.documentId);
      orderByDocument.set(occurrence.documentId, occurrence.documentOrder);
      const key = JSON.stringify([occurrence.documentId, evidence.projectId,
        evidence.revision, evidence.start, evidence.end, evidence.excerpt]);
      if (occurrenceKeys.has(key)) {
        throw new RangeError("El informe repite una aparición documental idéntica.");
      }
      occurrenceKeys.add(key);
      occurrenceDocuments.add(occurrence.documentId);
    }
    const evidenceForms = new Set(item.occurrences.map((occurrence: NarrativeDocumentContinuityReport["recurringCharacters"][number]["occurrences"][number]) => occurrence.evidence.excerpt));
    if (evidenceForms.size !== item.observedForms.length ||
        item.observedForms.some((form: string) => !evidenceForms.has(form))) {
      throw new RangeError("observedForms no coincide exactamente con las formas literales de las apariciones.");
    }
    let previousOrder = -1;
    let previousStart = -1;
    for (const occurrence of item.occurrences) {
      if (occurrence.documentOrder < previousOrder ||
          (occurrence.documentOrder === previousOrder && occurrence.evidence.start < previousStart)) {
        throw new RangeError("Las apariciones de cada personaje deben conservar el orden documental y textual de origen.");
      }
      if (occurrence.documentOrder !== previousOrder) previousStart = -1;
      previousOrder = occurrence.documentOrder;
      previousStart = occurrence.evidence.start;
    }
    if (occurrenceDocuments.size !== item.documentCount) {
      throw new RangeError("documentCount no coincide con los documentos únicos de las apariciones.");
    }
    recurring.set(item.entityId, { documentCount: item.documentCount, occurrences: item.occurrences,
      observedForms: item.observedForms, surfaceVariationStatus: item.surfaceVariationStatus,
      identityStatus: item.identityStatus });
  }
  const seenFindings = new Set<string>();
  const contexts = input.references.map((reference: NarrativePronounReference) => {
    if (!reference || typeof reference.findingId !== "string" || !reference.findingId.trim() ||
        typeof reference.pronoun !== "string" || !reference.pronoun.trim() ||
        (reference.role !== "speaker" && reference.role !== "addressee") ||
        !reference.pronounEvidence || !Array.isArray(reference.candidates) ||
        !Number.isSafeInteger(reference.pronounEvidence.revision) || reference.pronounEvidence.revision < 0 ||
        !Number.isSafeInteger(reference.pronounEvidence.start) || reference.pronounEvidence.start < 0 ||
        !Number.isSafeInteger(reference.pronounEvidence.end) ||
        reference.pronounEvidence.end <= reference.pronounEvidence.start ||
        typeof reference.pronounEvidence.excerpt !== "string" || !reference.pronounEvidence.excerpt.trim() ||
        reference.pronounEvidence.excerpt.length !== reference.pronounEvidence.end - reference.pronounEvidence.start ||
        reference.pronounEvidence.excerpt.normalize("NFC").toLowerCase() !== reference.pronoun.normalize("NFC").toLowerCase() ||
        reference.resolutionStatus !== "not-confirmed" ||
        !["single-candidate", "ambiguous", "unresolved"].includes(reference.candidateStatus)) {
      throw new TypeError("La referencia pronominal no cumple el contrato del adaptador; se requiere evidencia válida.");
    }
    requireCanonicalId(reference.findingId, "reference.findingId");
    requireCanonicalId(reference.pronounEvidence.projectId, "reference.pronounEvidence.projectId");
    requireCanonicalId(reference.pronounEvidence.documentId, "reference.pronounEvidence.documentId");
    if (reference.pronounEvidence.projectId !== input.continuity.projectId) {
      throw new RangeError("La referencia pronominal no puede pertenecer a otro proyecto; debe ser del mismo proyecto que el informe de continuidad.");
    }
    if (seenFindings.has(reference.findingId)) throw new RangeError("La lista repite un hallazgo pronominal.");
    const candidateIds = reference.candidates.map((candidate: NarrativePronounReference["candidates"][number]) => {
      if (!candidate || typeof candidate.entityId !== "string" || !candidate.entityId.trim() ||
          candidate.entityKind !== "character" || !candidate.mentionEvidence ||
          candidate.mentionEvidence.projectId !== reference.pronounEvidence.projectId ||
          candidate.mentionEvidence.documentId !== reference.pronounEvidence.documentId ||
          candidate.mentionEvidence.revision !== reference.pronounEvidence.revision ||
          !Number.isSafeInteger(candidate.mentionEvidence.start) ||
          !Number.isSafeInteger(candidate.mentionEvidence.end) ||
          candidate.mentionEvidence.start < 0 ||
          candidate.mentionEvidence.end <= candidate.mentionEvidence.start ||
          typeof candidate.mentionEvidence.excerpt !== "string" ||
          !candidate.mentionEvidence.excerpt.trim() ||
          candidate.mentionEvidence.excerpt.length !== candidate.mentionEvidence.end - candidate.mentionEvidence.start) {
        throw new RangeError("El candidato y el pronombre deben pertenecer al mismo documento y revisión y proyecto, y ser personajes con evidencia válida.");
      }
      requireCanonicalId(candidate.entityId, "candidate.entityId");
      requireCanonicalId(candidate.mentionEvidence.projectId, "candidate.mentionEvidence.projectId");
      requireCanonicalId(candidate.mentionEvidence.documentId, "candidate.mentionEvidence.documentId");
      if (candidate.mentionEvidence.end > reference.pronounEvidence.start) {
        throw new RangeError("La mención candidata debe preceder al pronombre evaluado.");
      }
      return candidate.entityId;
    });
    if (new Set(candidateIds).size !== candidateIds.length ||
        (reference.candidateStatus === "single-candidate" && candidateIds.length !== 1) ||
        (reference.candidateStatus === "ambiguous" && candidateIds.length < 2) ||
        (reference.candidateStatus === "unresolved" && candidateIds.length !== 0)) {
      throw new RangeError("candidateStatus no coincide con la cantidad o unicidad de candidatos.");
    }
    seenFindings.add(reference.findingId);
    const candidates = reference.candidates.map((candidate: NarrativePronounReference["candidates"][number]) => {
      const group = recurring.get(candidate.entityId);
      const exactOccurrence = group?.occurrences.some(occurrence =>
        occurrence.documentId === candidate.mentionEvidence.documentId &&
        occurrence.evidence.documentId === candidate.mentionEvidence.documentId &&
        occurrence.evidence.projectId === candidate.mentionEvidence.projectId &&
        occurrence.evidence.revision === candidate.mentionEvidence.revision &&
        occurrence.evidence.start === candidate.mentionEvidence.start &&
        occurrence.evidence.end === candidate.mentionEvidence.end &&
        occurrence.evidence.excerpt === candidate.mentionEvidence.excerpt
      ) ?? false;
      return Object.freeze({
        entityId: candidate.entityId,
        identityBasis: "upstream-entity-id" as const,
        identityStatus: group && exactOccurrence ? group.identityStatus : "upstream-id-unverified" as const,
        candidateStatus: reference.candidateStatus === "ambiguous" ? "ambiguous" as const : "single-candidate" as const,
        recursAcrossDocuments: Boolean(group && exactOccurrence),
        recurringDocumentCount: group && exactOccurrence ? group.documentCount : 0,
        continuityOccurrenceVerified: exactOccurrence,
        observedForms: Object.freeze(group && exactOccurrence ? [...group.observedForms] : []),
        surfaceVariationStatus: group && exactOccurrence
          ? group.surfaceVariationStatus
          : "not-recurring" as const
      });
    });
    return Object.freeze({
      findingId: reference.findingId,
      pronoun: reference.pronoun,
      role: reference.role,
      candidateStatus: reference.candidateStatus,
      resolutionStatus: "not-confirmed" as const,
      candidates: Object.freeze(candidates)
    });
  });
  return Object.freeze({
    version: NARRATIVE_PRONOUN_CONTINUITY_CONTEXT_VERSION,
    contexts: Object.freeze(contexts),
    limitations: Object.freeze([
      "La recurrencia solo se adjunta cuando la mención nominal candidata coincide exactamente con una aparición del informe de continuidad.",
      "identityStatus upstream-id-unverified recuerda que incluso una recurrencia exacta depende del entityId upstream; no demuestra que dos menciones nominales sean la misma persona ni reconcilia alias.",
      "La variación de formas observadas se propaga al contexto pronominal como multiple-forms-unverified; no se trata como alias confirmado ni se usa para resolver el pronombre.",
      "La recurrencia documental no demuestra que el personaje sea el antecedente del pronombre.",
      "Los candidatos ambiguos permanecen ambiguos; no se ordenan ni se seleccionan.",
      "Las referencias sin candidato permanecen sin resolver.",
      "El contexto no evalúa concordancia gramatical, saliencia, sintaxis, punto de vista ni continuidad semántica."
    ])
  });
}
