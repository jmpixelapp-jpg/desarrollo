import type { DocumentSnapshot } from "./contracts.js";
import type { NarrativeEntityReferenceInput } from "./narrative-context.js";

export const NARRATIVE_INTELLIGENCE_MENTION_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_INTELLIGENCE_FINDINGS = 10_000;
export const MAX_NARRATIVE_MENTION_EVIDENCES = 1;

export interface NarrativeIntelligenceMentionAdapterInput {
  readonly snapshot: DocumentSnapshot;
  /** Hallazgos serializables producidos por entity-mentions de Carpeta 2. */
  readonly findings: readonly unknown[];
}

export interface NarrativeIntelligenceMentionAdapterResult {
  readonly entityMentions: readonly NarrativeEntityReferenceInput[];
  readonly sourceFindingCount: number;
  readonly adaptedFindingCount: number;
  readonly adaptedMentionCount: number;
  readonly excludedAmbiguousFindingCount: number;
  readonly skippedFindingCount: number;
  readonly limitations: readonly string[];
}

type Obj = Record<string, unknown>;
const record = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const safe = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);
const nonempty = (value: unknown, max = 256): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;

function validateEvidence(
  raw: unknown,
  snapshot: DocumentSnapshot,
  index: number
): NarrativeEntityReferenceInput["evidence"] {
  if (!record(raw) || raw.documentId !== snapshot.documentId ||
      raw.revision !== snapshot.revision ||
      (raw.projectId !== undefined && raw.projectId !== snapshot.projectId) ||
      !safe(raw.start) || !safe(raw.end) || raw.start < 0 ||
      raw.end <= raw.start || raw.end > snapshot.text.length ||
      typeof raw.excerpt !== "string" ||
      snapshot.text.slice(raw.start, raw.end) !== raw.excerpt) {
    throw new RangeError("La evidencia de la mención " + index + " no coincide con el snapshot exacto.");
  }
  return Object.freeze({
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start: raw.start,
    end: raw.end,
    excerpt: raw.excerpt
  });
}

/**
 * Adapta exclusivamente las menciones nominales exactas de Carpeta 2.
 * No vuelve a buscar nombres, resolver homónimos ni crear identidades.
 */
export function adaptNarrativeIntelligenceMentions(
  input: NarrativeIntelligenceMentionAdapterInput
): NarrativeIntelligenceMentionAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object" ||
      !nonempty(snapshot.projectId) || !nonempty(snapshot.documentId) ||
      !safe(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") {
    throw new TypeError("snapshot no es válido.");
  }
  if (!Array.isArray(input.findings) ||
      input.findings.length > MAX_NARRATIVE_INTELLIGENCE_FINDINGS) {
    throw new RangeError("findings debe ser una lista de hasta 10.000 elementos.");
  }
  const sourceFindings: readonly unknown[] = input.findings;
  const entityMentions: NarrativeEntityReferenceInput[] = [];
  const seen = new Set<string>();
  let adaptedFindingCount = 0;
  let excludedAmbiguousFindingCount = 0;
  let skippedFindingCount = 0;

  for (let index = 0; index < sourceFindings.length; index += 1) {
    const finding = sourceFindings[index];
    if (!record(finding) || finding.kind !== "entity-mention") {
      skippedFindingCount += 1;
      continue;
    }
    if (finding.status !== "supported" && finding.status !== "ambiguous") {
      skippedFindingCount += 1;
      continue;
    }
    if (!record(finding.value) || finding.value.projectId !== snapshot.projectId ||
        !nonempty(finding.value.surface) || !Array.isArray(finding.value.candidates) ||
        !Array.isArray(finding.value.entityIds) || !Array.isArray(finding.evidence) ||
        finding.evidence.length !== MAX_NARRATIVE_MENTION_EVIDENCES) {
      throw new TypeError("El hallazgo entity-mention[" + index + "] no cumple el contrato de Carpeta 2.");
    }
    const candidates: readonly unknown[] = finding.value.candidates;
    if (candidates.length < 1 || candidates.length > 100) {
      throw new RangeError("entity-mention[" + index + "] tiene un número inválido de candidatos.");
    }
    const candidateIds: string[] = [];
    const candidateKinds: string[] = [];
    for (const candidate of candidates) {
      if (!record(candidate) || !nonempty(candidate.entityId) ||
          !nonempty(candidate.entityKind, 128)) {
        throw new TypeError("entity-mention[" + index + "] contiene un candidato inválido.");
      }
      candidateIds.push(candidate.entityId);
      candidateKinds.push(candidate.entityKind);
    }
    const declaredIds: readonly unknown[] = finding.value.entityIds;
    const sortedCandidateIds = [...candidateIds].sort();
    const sortedDeclaredIds = declaredIds.filter((id): id is string => typeof id === "string").sort();
    if (declaredIds.length !== candidateIds.length ||
        sortedDeclaredIds.length !== declaredIds.length ||
        sortedCandidateIds.some((id, candidateIndex) => id !== sortedDeclaredIds[candidateIndex])) {
      throw new RangeError("entityIds no coincide con los candidatos del hallazgo.");
    }
    if ((finding.status === "supported" && candidates.length !== 1) ||
        (finding.status === "ambiguous" && candidates.length < 2)) {
      throw new RangeError("status supported/ambiguous no corresponde al número de candidatos.");
    }
    const evidence = validateEvidence(finding.evidence[0], snapshot, index);
    if (finding.value.surface !== evidence.excerpt) {
      throw new RangeError("surface no coincide con el fragmento literal de evidencia.");
    }
    if (finding.status === "ambiguous") {
      excludedAmbiguousFindingCount += 1;
      continue;
    }
    const candidateId = candidateIds[0];
    const candidateKind = candidateKinds[0];
    if (!candidateId || !candidateKind) {
      throw new TypeError("El candidato supported no contiene identidad completa.");
    }
    const key = JSON.stringify([candidateId, evidence.start, evidence.end]);
    if (seen.has(key)) throw new RangeError("La misma entidad y rango aparecen duplicados en los hallazgos de origen.");
    seen.add(key);
    entityMentions.push(Object.freeze({
      entityId: candidateId,
      entityKind: candidateKind,
      status: "supported",
      evidence
    }));
    adaptedFindingCount += 1;
  }

  entityMentions.sort((a, b) =>
    a.evidence.start - b.evidence.start ||
    a.evidence.end - b.evidence.end ||
    a.entityId.localeCompare(b.entityId)
  );
  return Object.freeze({
    entityMentions: Object.freeze(entityMentions),
    sourceFindingCount: sourceFindings.length,
    adaptedFindingCount,
    adaptedMentionCount: entityMentions.length,
    excludedAmbiguousFindingCount,
    skippedFindingCount,
    limitations: Object.freeze([
      "Solo se convierten hallazgos entity-mention con status supported y un único candidato.",
      "Las menciones ambiguas se excluyen completas; no se duplica una sola mención por cada homónimo.",
      "Los offsets de Carpeta 2 se validan contra el snapshot exacto y se enriquecen con projectId.",
      "Este adaptador no vuelve a extraer nombres, fusionar identidades ni inferir acciones, eventos o relaciones."
    ])
  });
}
