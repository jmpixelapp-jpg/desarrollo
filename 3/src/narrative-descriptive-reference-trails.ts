import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeDescriptiveReference } from "./narrative-descriptive-reference-adapter.js";

export const NARRATIVE_DESCRIPTIVE_REFERENCE_TRAIL_VERSION = "0.1.0" as const;
export const MAX_DESCRIPTIVE_TRAIL_DOCUMENTS = 1_000;
export const MAX_DESCRIPTIVE_TRAIL_REFERENCES = 50_000;

export interface NarrativeDescriptiveTrailOccurrence {
  readonly findingId: string;
  readonly documentId: string;
  readonly documentOrder: number;
  readonly status: "candidate" | "ambiguous";
  readonly surface: string;
  readonly evidence: TextEvidence;
  readonly reviewIds: readonly string[];
}
export interface NarrativeDescriptiveEntityTrail {
  readonly entityId: string;
  readonly identityStatus: "upstream-id-unverified";
  readonly occurrenceCount: number;
  readonly distinctDocumentCount: number;
  readonly occurrences: readonly NarrativeDescriptiveTrailOccurrence[];
}
export interface NarrativeDescriptiveReferenceTrailReport {
  readonly version: typeof NARRATIVE_DESCRIPTIVE_REFERENCE_TRAIL_VERSION;
  readonly projectId: string;
  readonly documentCount: number;
  readonly processedReferences: number;
  readonly ambiguousReferences: number;
  readonly trails: readonly NarrativeDescriptiveEntityTrail[];
  readonly limitations: readonly string[];
}
function canonicalId(value: unknown, label: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(label + " debe ser un identificador canónico de hasta 256 unidades.");
  }
}
function validateEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot, label: string): void {
  if (!evidence || evidence.projectId !== snapshot.projectId ||
      evidence.documentId !== snapshot.documentId || evidence.revision !== snapshot.revision ||
      !Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
      evidence.start < 0 || evidence.end <= evidence.start || evidence.end > snapshot.text.length ||
      typeof evidence.excerpt !== "string" || evidence.excerpt.length !== evidence.end - evidence.start ||
      snapshot.text.slice(evidence.start, evidence.end) !== evidence.excerpt) {
    throw new RangeError(label + " no coincide con el snapshot exacto.");
  }
  const splits = (offset: number) => offset > 0 && offset < snapshot.text.length &&
    snapshot.text.charCodeAt(offset - 1) >= 0xd800 && snapshot.text.charCodeAt(offset - 1) <= 0xdbff &&
    snapshot.text.charCodeAt(offset) >= 0xdc00 && snapshot.text.charCodeAt(offset) <= 0xdfff;
  if (splits(evidence.start) || splits(evidence.end)) throw new RangeError(label + " divide un par sustituto Unicode.");
}

/** Agrupa referencias descriptivas por ID upstream sin verificar identidad semántica. */
export function buildNarrativeDescriptiveReferenceTrails(input: {
  readonly documents: readonly DocumentSnapshot[];
  readonly references: readonly NarrativeDescriptiveReference[];
}): NarrativeDescriptiveReferenceTrailReport {
  if (!input || !Array.isArray(input.documents) || input.documents.length < 1 ||
      input.documents.length > MAX_DESCRIPTIVE_TRAIL_DOCUMENTS || !Array.isArray(input.references) ||
      input.references.length > MAX_DESCRIPTIVE_TRAIL_REFERENCES) {
    throw new TypeError("Se requieren documentos y referencias descriptivas dentro de los límites.");
  }
  const snapshots = new Map<string, { snapshot: DocumentSnapshot; order: number }>();
  let projectId: string | undefined;
  for (let order = 0; order < input.documents.length; order += 1) {
    const snapshot = input.documents[order];
    if (!snapshot || typeof snapshot.text !== "string") throw new TypeError("Snapshot documental inválido.");
    canonicalId(snapshot.projectId, "snapshot.projectId");
    canonicalId(snapshot.documentId, "snapshot.documentId");
    if (!Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) throw new TypeError("Revisión inválida.");
    if (projectId !== undefined && projectId !== snapshot.projectId) throw new RangeError("No se pueden mezclar proyectos.");
    projectId = snapshot.projectId;
    if (snapshots.has(snapshot.documentId)) throw new RangeError("Documento duplicado en la secuencia.");
    snapshots.set(snapshot.documentId, { snapshot, order });
  }
  const findingIds = new Set<string>();
  const grouped = new Map<string, NarrativeDescriptiveTrailOccurrence[]>();
  let ambiguousReferences = 0;
  for (let index = 0; index < input.references.length; index += 1) {
    const reference = input.references[index];
    if (!reference || !Array.isArray(reference.candidates) || reference.candidates.length < 1 ||
        !Array.isArray(reference.entityIds) || reference.reviewStatus !== "candidate" ||
        !["candidate", "ambiguous"].includes(reference.status) || typeof reference.surface !== "string") throw new TypeError("Referencia descriptiva inválida en índice " + index + ".");
    canonicalId(reference.findingId, "findingId");
    if (findingIds.has(reference.findingId)) throw new RangeError("findingId descriptivo duplicado.");
    findingIds.add(reference.findingId);
    const located = snapshots.get(reference.evidence.documentId);
    if (!located) throw new RangeError("La referencia apunta a un documento fuera de la secuencia.");
    validateEvidence(reference.evidence, located.snapshot, "references[" + index + "].evidence");
    if (reference.surface !== reference.evidence.excerpt) throw new TypeError("La superficie no coincide con la evidencia del snapshot.");
    const candidateIds = new Set<string>();
    const reviewIds: string[] = [];
    for (const candidate of reference.candidates) {
      const profile = candidate?.profileEvidence;
      if (!candidate || candidate.entityKind !== "character" || !profile ||
          profile.projectId !== projectId || typeof profile.documentId !== "string" ||
          !profile.documentId.trim() || !Number.isSafeInteger(profile.revision) ||
          profile.revision < 0 || !Number.isSafeInteger(profile.start) ||
          !Number.isSafeInteger(profile.end) || profile.start < 0 ||
          profile.end <= profile.start || typeof profile.excerpt !== "string" ||
          profile.excerpt.length !== profile.end - profile.start ||
          candidate.approvedLabel !== profile.excerpt) {
        throw new TypeError("Candidato descriptivo sin procedencia histórica coherente.");
      }
      canonicalId(candidate.entityId, "candidate.entityId");
      canonicalId(candidate.reviewId, "candidate.reviewId");
      if (candidateIds.has(candidate.entityId)) throw new RangeError("entityId candidato duplicado.");
      candidateIds.add(candidate.entityId);
      reviewIds.push(candidate.reviewId);
    }
    if (candidateIds.size !== reference.entityIds.length ||
        [...candidateIds].some(id => !reference.entityIds.includes(id)) ||
        (reference.status === "candidate" && candidateIds.size !== 1) ||
        (reference.status === "ambiguous" && candidateIds.size < 2)) {
      throw new RangeError("entityIds/status no coincide con candidatos.");
    }
    if (reference.status === "ambiguous") ambiguousReferences += 1;
    for (const entityId of candidateIds) {
      const occurrences = grouped.get(entityId) ?? [];
      occurrences.push(Object.freeze({ findingId: reference.findingId,
        documentId: located.snapshot.documentId, documentOrder: located.order,
        status: reference.status, surface: reference.surface,
        evidence: Object.freeze({ ...reference.evidence }), reviewIds: Object.freeze([...reviewIds]) }));
      grouped.set(entityId, occurrences);
    }
  }
  const trails = [...grouped.entries()].map(([entityId, occurrences]) => {
    occurrences.sort((a, b) => a.documentOrder - b.documentOrder || a.evidence.start - b.evidence.start);
    return Object.freeze({ entityId, identityStatus: "upstream-id-unverified" as const,
      occurrenceCount: occurrences.length,
      distinctDocumentCount: new Set(occurrences.map(item => item.documentId)).size,
      occurrences: Object.freeze(occurrences) });
  }).sort((a, b) => a.entityId.localeCompare(b.entityId));
  return Object.freeze({ version: NARRATIVE_DESCRIPTIVE_REFERENCE_TRAIL_VERSION,
    projectId: projectId!, documentCount: input.documents.length,
    processedReferences: input.references.length, ambiguousReferences,
    trails: Object.freeze(trails),
    limitations: Object.freeze([
      "La agrupación utiliza IDs de entidad aportados por el productor upstream; no verifica que las menciones compartan referente real.",
      "Las apariciones ambiguas se muestran bajo cada ID candidato, pero no se convierten en atribuciones supported.",
      "La evidencia actual se verifica contra el snapshot exacto; la procedencia histórica de perfiles se conserva, pero no se revalida aquí.",
      "No se infieren alias, cambios de nombre, roles, equivalencias ni correferencia entre documentos.",
      "El orden de documents es el orden recibido; no se infiere cronología a partir de fechas ausentes.",
      "Todas las identidades permanecen upstream-id-unverified y requieren revisión contextual humana."
    ]) });
}