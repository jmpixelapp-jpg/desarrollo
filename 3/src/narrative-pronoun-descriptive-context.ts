import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativePronounReference } from "./narrative-pronoun-antecedent-adapter.js";
import type { NarrativeDescriptiveReference } from "./narrative-descriptive-reference-adapter.js";

export const NARRATIVE_PRONOUN_DESCRIPTIVE_CONTEXT_VERSION = "0.1.0" as const;
export const MAX_PRONOUN_DESCRIPTIVE_REFERENCES = 5_000;
export const MAX_PRONOUN_DESCRIPTIVE_CONTEXT_LINKS = 250_000;

export interface NarrativePronounDescriptiveMentionContext {
  readonly descriptiveFindingId: string;
  readonly surface: string;
  readonly entityIds: readonly string[];
  readonly status: "candidate" | "ambiguous";
  readonly evidence: TextEvidence;
  readonly distanceInUtf16: number;
  readonly reviewIds: readonly string[];
  readonly profileEvidence: readonly TextEvidence[];
}
export interface NarrativePronounDescriptiveContextItem {
  readonly findingId: string;
  readonly precedingDescriptiveMentions: readonly NarrativePronounDescriptiveMentionContext[];
  readonly contextStatus: "candidate-context" | "ambiguous-context" | "no-descriptive-context";
  readonly resolutionStatus: "not-confirmed";
}
export interface NarrativePronounDescriptiveContextReport {
  readonly version: typeof NARRATIVE_PRONOUN_DESCRIPTIVE_CONTEXT_VERSION;
  readonly items: readonly NarrativePronounDescriptiveContextItem[];
  readonly referencesWithDescriptiveContext: number;
  readonly ambiguousContextCount: number;
  readonly noContextCount: number;
  readonly limitations: readonly string[];
}
function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico de hasta 256 unidades.");
  }
}
function validEvidence(e: unknown, snapshot: DocumentSnapshot): e is TextEvidence {
  if (!e || typeof e !== "object") return false;
  const v = e as Record<string, unknown>;
  if (v.projectId !== snapshot.projectId || v.documentId !== snapshot.documentId ||
      v.revision !== snapshot.revision || !Number.isSafeInteger(v.start) ||
      !Number.isSafeInteger(v.end) || (v.start as number) < 0 ||
      (v.end as number) <= (v.start as number) ||
      (v.end as number) > snapshot.text.length || typeof v.excerpt !== "string") return false;
  const start = v.start as number, end = v.end as number;
  const splitsPair = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 && snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 && snapshot.text.charCodeAt(offset) <= 0xdfff;
  return !splitsPair(start) && !splitsPair(end) &&
    snapshot.text.slice(start, end) === v.excerpt;
}

/**
 * Expone menciones descriptivas aprobadas que preceden a un pronombre.
 * No las convierte en candidatos nominales ni decide que describan al referente.
 */
export function connectPronounsToDescriptiveContext(input: {
  readonly snapshot: DocumentSnapshot;
  readonly references: readonly NarrativePronounReference[];
  readonly descriptiveReferences: readonly NarrativeDescriptiveReference[];
}): NarrativePronounDescriptiveContextReport {
  if (!input || !input.snapshot || typeof input.snapshot.text !== "string" ||
      !Array.isArray(input.references) || input.references.length > 50_000 ||
      !Array.isArray(input.descriptiveReferences) ||
      input.descriptiveReferences.length > MAX_PRONOUN_DESCRIPTIVE_REFERENCES) {
    throw new TypeError("Se requieren snapshot y listas acotadas de referencias pronominales y descriptivas.");
  }
  const { snapshot } = input;
  canonicalId(snapshot.projectId, "snapshot.projectId");
  canonicalId(snapshot.documentId, "snapshot.documentId");
  if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) {
    throw new TypeError("snapshot.revision debe ser entero seguro no negativo.");
  }
  const descriptive = input.descriptiveReferences.map((reference, index) => {
    if (!reference || typeof reference.findingId !== "string" ||
        !reference.findingId.trim() || reference.reviewStatus !== "candidate" ||
        !["candidate", "ambiguous"].includes(reference.status) ||
        !Array.isArray(reference.candidates) || reference.candidates.length < 1 ||
        !Array.isArray(reference.entityIds) || !validEvidence(reference.evidence, snapshot) ||
        reference.surface !== reference.evidence.excerpt) {
      throw new TypeError("descriptiveReferences[" + index + "] no cumple el contrato o no pertenece al snapshot.");
    }
    canonicalId(reference.findingId, "descriptiveReference.findingId");
    const candidateIds = new Set<string>();
    const reviewIds: string[] = [];
    const profileEvidence: TextEvidence[] = [];
    for (const candidate of reference.candidates) {
      const profile = candidate?.profileEvidence as TextEvidence | undefined;
      if (!candidate || candidate.entityKind !== "character" ||
          typeof candidate.entityId !== "string" || !candidate.entityId.trim() ||
          typeof candidate.reviewId !== "string" || !candidate.reviewId.trim() ||
          !profile || typeof profile !== "object" ||
          typeof profile.projectId !== "string" || !profile.projectId.trim() ||
          profile.projectId !== snapshot.projectId ||
          typeof profile.documentId !== "string" || !profile.documentId.trim() ||
          !Number.isSafeInteger(profile.revision) || profile.revision < 0 ||
          !Number.isSafeInteger(profile.start) || !Number.isSafeInteger(profile.end) ||
          profile.start < 0 || profile.end <= profile.start ||
          typeof profile.excerpt !== "string" ||
          profile.excerpt.length !== profile.end - profile.start) {
        throw new TypeError("Candidato descriptivo sin identidad, revisión o procedencia estructural.");
      }
      canonicalId(candidate.entityId, "candidate.entityId");
      canonicalId(candidate.reviewId, "candidate.reviewId");
      if (candidateIds.has(candidate.entityId)) throw new RangeError("La referencia descriptiva repite entityId.");
      candidateIds.add(candidate.entityId);
      reviewIds.push(candidate.reviewId);
      profileEvidence.push(Object.freeze({ ...candidate.profileEvidence }));
    }
    if (candidateIds.size !== reference.entityIds.length ||
        [...candidateIds].some(id => !reference.entityIds.includes(id)) ||
        (reference.status === "candidate" && candidateIds.size !== 1) ||
        (reference.status === "ambiguous" && candidateIds.size < 2)) {
      throw new RangeError("entityIds/status no coincide con los candidatos descriptivos.");
    }
    return Object.freeze({
      findingId: reference.findingId, surface: reference.surface,
      entityIds: Object.freeze([...candidateIds]), status: reference.status,
      evidence: Object.freeze({ ...reference.evidence }),
      reviewIds: Object.freeze(reviewIds), profileEvidence: Object.freeze(profileEvidence)
    });
  });
  const descriptiveIds = new Set<string>();
  for (const item of descriptive) {
    if (descriptiveIds.has(item.findingId)) throw new RangeError("findingId descriptivo duplicado.");
    descriptiveIds.add(item.findingId);
  }
  // Ordenar una sola vez permite localizar el prefijo textual con búsqueda binaria.
  // Se impone además un límite al tamaño del informe expandido (referencias × menciones).
  descriptive.sort((a, b) => a.evidence.end - b.evidence.end ||
    a.evidence.start - b.evidence.start || (a.findingId < b.findingId ? -1 : a.findingId > b.findingId ? 1 : 0));
  const precedingCount = (offset: number): number => {
    let low = 0, high = descriptive.length;
    while (low < high) {
      const middle = low + Math.floor((high - low) / 2);
      if (descriptive[middle]!.evidence.end <= offset) low = middle + 1;
      else high = middle;
    }
    return low;
  };
  const pronounIds = new Set<string>();
  let contextLinkCount = 0;
  let referencesWithDescriptiveContext = 0, ambiguousContextCount = 0, noContextCount = 0;
  const items = input.references.map((reference, index) => {
    if (!reference || typeof reference.findingId !== "string" ||
        reference.resolutionStatus !== "not-confirmed" ||
        !validEvidence(reference.pronounEvidence, snapshot) ||
        typeof reference.pronoun !== "string" ||
        reference.pronounEvidence.excerpt.normalize("NFC").toLowerCase() !==
          reference.pronoun.normalize("NFC").toLowerCase()) {
      throw new TypeError("references[" + index + "] no cumple el contrato pronominal o el snapshot.");
    }
    canonicalId(reference.findingId, "reference.findingId");
    if (pronounIds.has(reference.findingId)) throw new RangeError("findingId pronominal duplicado.");
    pronounIds.add(reference.findingId);
    const precedingEnd = precedingCount(reference.pronounEvidence.start);
    contextLinkCount += precedingEnd;
    if (contextLinkCount > MAX_PRONOUN_DESCRIPTIVE_CONTEXT_LINKS) {
      throw new RangeError("El informe supera el límite de enlaces de contexto descriptivo.");
    }
    const preceding = descriptive.slice(0, precedingEnd)
      .map(item => Object.freeze({
        descriptiveFindingId: item.findingId, surface: item.surface,
        entityIds: item.entityIds, status: item.status,
        evidence: item.evidence,
        distanceInUtf16: reference.pronounEvidence.start - item.evidence.end,
        reviewIds: item.reviewIds, profileEvidence: item.profileEvidence
      }));
    const ambiguous = preceding.some(item => item.status === "ambiguous");
    const contextStatus = preceding.length === 0 ? "no-descriptive-context" as const :
      ambiguous ? "ambiguous-context" as const : "candidate-context" as const;
    if (preceding.length > 0) referencesWithDescriptiveContext += 1;
    if (contextStatus === "ambiguous-context") ambiguousContextCount += 1;
    if (contextStatus === "no-descriptive-context") noContextCount += 1;
    return Object.freeze({
      findingId: reference.findingId,
      precedingDescriptiveMentions: Object.freeze(preceding),
      contextStatus, resolutionStatus: "not-confirmed" as const
    });
  });
  return Object.freeze({
    version: NARRATIVE_PRONOUN_DESCRIPTIVE_CONTEXT_VERSION,
    items: Object.freeze(items), referencesWithDescriptiveContext,
    ambiguousContextCount, noContextCount,
    limitations: Object.freeze([
      "La proximidad anterior solo establece orden textual, no que la descripción y el pronombre compartan referente.",
      "Los perfiles históricos aprobados se conservan como procedencia declarada por el adaptador upstream; este módulo no revalida esos documentos históricos.",
      "Las etiquetas descriptivas pueden ser ambiguas, figuradas, genéricas o referirse a otra entidad.",
      "No se incorporan estas menciones a la lista de antecedentes nominales ni se evalúa compatibilidad gramatical.",
      "No se infiere correferencia, identidad, rol semántico ni continuidad entre documentos.",
      "Todas las salidas permanecen not-confirmed y requieren evaluación contextual y lingüística."
    ])
  });
}
