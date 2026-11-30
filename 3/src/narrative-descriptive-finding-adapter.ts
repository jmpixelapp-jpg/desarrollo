import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import {
  createEditorialFindingAcrossSnapshots,
  type EditorialFindingValue,
  type RelatedEditorialEvidence
} from "./finding-taxonomy.js";

export const NARRATIVE_DESCRIPTIVE_FINDING_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_DESCRIPTIVE_EDITORIAL_REFERENCES = 5_000;

export interface NarrativeDescriptiveFindingAdapterInput {
  readonly auditId: string;
  readonly snapshot: DocumentSnapshot;
  readonly sourceSnapshots: readonly DocumentSnapshot[];
  /** Resultado serializado de adaptNarrativeDescriptiveReferences. */
  readonly report: unknown;
}

export interface NarrativeDescriptiveFindingAdapterResult {
  readonly status: "complete" | "partial";
  readonly findings: readonly EngineFinding<EditorialFindingValue>[];
  readonly convertedAmbiguousCount: number;
  readonly skippedSingleCandidateCount: number;
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly limitations: readonly string[];
}

type Obj = Record<string, unknown>;
const record = (value: unknown): value is Obj =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const nonempty = (value: unknown, max = 512): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
const safe = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value);

function messages(value: unknown, label: string): readonly string[] {
  if (!Array.isArray(value) || value.length > 1_000) {
    throw new TypeError(label + " debe ser una lista acotada.");
  }
  const result: string[] = [];
  for (const item of value as unknown[]) {
    if (typeof item !== "string" || !item.trim() || item.length > 2_000) {
      throw new TypeError(label + " contiene un mensaje inválido.");
    }
    result.push(item);
  }
  return Object.freeze(result);
}

function validateEvidence(
  raw: unknown,
  snapshots: ReadonlyMap<string, DocumentSnapshot>,
  projectId: string,
  label: string
): TextEvidence {
  if (!record(raw) || raw.projectId !== projectId ||
      !nonempty(raw.documentId) || !safe(raw.revision) || raw.revision < 0 ||
      !safe(raw.start) || !safe(raw.end) || raw.start < 0 ||
      raw.end <= raw.start || typeof raw.excerpt !== "string") {
    throw new TypeError(label + " tiene identidad, offsets o extracto inválidos.");
  }
  const snapshot = snapshots.get(JSON.stringify([raw.documentId, raw.revision]));
  if (!snapshot || snapshot.projectId !== projectId ||
      raw.end > snapshot.text.length ||
      snapshot.text.slice(raw.start, raw.end) !== raw.excerpt) {
    throw new RangeError(label + " no coincide con una instantánea exacta.");
  }
  return Object.freeze({
    projectId, documentId: snapshot.documentId, revision: snapshot.revision,
    start: raw.start, end: raw.end, excerpt: raw.excerpt
  });
}

/** Convierte solo referencias descriptivas ambiguas y conserva sus fuentes históricas como relatedEvidence. */
export function adaptNarrativeDescriptiveReferencesToEditorialFindings(
  input: NarrativeDescriptiveFindingAdapterInput
): NarrativeDescriptiveFindingAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  if (!nonempty(input.auditId, 160)) throw new TypeError("auditId debe ser un identificador no vacío de hasta 160 caracteres.");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object" ||
      !nonempty(snapshot.projectId) || !nonempty(snapshot.documentId) ||
      !safe(snapshot.revision) || snapshot.revision < 0 ||
      typeof snapshot.text !== "string") throw new TypeError("snapshot inválido.");
  if (!Array.isArray(input.sourceSnapshots) || input.sourceSnapshots.length > 500) {
    throw new RangeError("sourceSnapshots debe contener hasta 500 instantáneas.");
  }
  if (!record(input.report) ||
      (input.report.status !== "complete" && input.report.status !== "partial") ||
      !Array.isArray(input.report.references) ||
      input.report.references.length > MAX_DESCRIPTIVE_EDITORIAL_REFERENCES ||
      !record(input.report.source) ||
      input.report.source.extractor !== "narrative-intelligence/reviewed-descriptive-references" ||
      !nonempty(input.report.source.extractorVersion, 64)) {
    throw new TypeError("report no cumple el contrato de referencias descriptivas.");
  }

  const relatedSnapshots: DocumentSnapshot[] = [];
  const snapshots = new Map<string, DocumentSnapshot>();
  snapshots.set(JSON.stringify([snapshot.documentId, snapshot.revision]), snapshot);
  for (const source of input.sourceSnapshots as readonly unknown[]) {
    if (!record(source) || source.projectId !== snapshot.projectId ||
        !nonempty(source.documentId) || !safe(source.revision) ||
        source.revision < 0 || typeof source.text !== "string") {
      throw new TypeError("sourceSnapshots contiene una instantánea inválida o de otro proyecto.");
    }
    const key = JSON.stringify([source.documentId, source.revision]);
    const existing = snapshots.get(key);
    if (existing) {
      if (existing.text !== source.text) {
        throw new RangeError("sourceSnapshots repite una identidad con texto distinto.");
      }
      continue;
    }
    const normalized = source as unknown as DocumentSnapshot;
    snapshots.set(key, normalized);
    relatedSnapshots.push(normalized);
  }

  const report = input.report as Obj;
  const sourceValue = report.source;
  if (!record(sourceValue)) {
    throw new TypeError("report.source no contiene un objeto válido.");
  }
  const source = sourceValue as Obj;
  const extractorVersionValue = source.extractorVersion;
  if (!nonempty(extractorVersionValue, 64)) {
    throw new TypeError("report.source no contiene una versión válida.");
  }
  const extractorVersion = extractorVersionValue;
  const warnings = messages(source.warnings, "source.warnings");
  const omissions = messages(source.omissions, "source.omissions");
  const references = report.references as readonly unknown[];
  const processedReferences = source.processedReferences;
  const processedProfileLabels = source.processedProfileLabels;
  const ambiguousReferences = source.ambiguousReferences;
  if (!safe(processedReferences) || processedReferences !== references.length ||
      !safe(processedProfileLabels) || processedProfileLabels < 0 ||
      !safe(ambiguousReferences) ||
      ambiguousReferences !== references.filter(item =>
        record(item) && item.status === "ambiguous"
      ).length) {
    throw new RangeError("Los contadores del productor no coinciden con las referencias recibidas.");
  }

  const findings: EngineFinding<EditorialFindingValue>[] = [];
  const seenIds = new Set<string>();
  let convertedAmbiguousCount = 0;
  let skippedSingleCandidateCount = 0;

  for (let index = 0; index < references.length; index += 1) {
    const reference = references[index];
    if (!record(reference) || !nonempty(reference.findingId, 256) ||
        !nonempty(reference.surface, 512) || !nonempty(reference.normalizedLabel, 512) ||
        !Array.isArray(reference.entityIds) || !Array.isArray(reference.candidates) ||
        (reference.status !== "candidate" && reference.status !== "ambiguous") ||
        reference.reviewStatus !== "candidate") {
      throw new TypeError("references[" + index + "] no cumple el contrato de referencia descriptiva.");
    }
    if (seenIds.has(reference.findingId)) throw new RangeError("findingId descriptivo duplicado.");
    seenIds.add(reference.findingId);
    const primaryEvidence = validateEvidence(
      reference.evidence, snapshots, snapshot.projectId,
      "references[" + index + "].evidence"
    );
    const candidates: readonly unknown[] = reference.candidates;
    const entityIds: string[] = [];
    const relatedEvidence: RelatedEditorialEvidence[] = [];
    const candidateLabels: string[] = [];
    const seenEntities = new Set<string>();
    for (let candidateIndex = 0; candidateIndex < candidates.length; candidateIndex += 1) {
      const candidate = candidates[candidateIndex];
      if (!record(candidate) || !nonempty(candidate.entityId, 256) ||
          candidate.entityKind !== "character" ||
          !nonempty(candidate.approvedLabel, 256) ||
          (candidate.formKind !== "base" && candidate.formKind !== "inflectional-variant") ||
          !nonempty(candidate.reviewId, 256) ||
          !safe(candidate.reviewedAt) || candidate.reviewedAt < 0) {
        throw new TypeError("references[" + index + "].candidates[" + candidateIndex + "] inválido.");
      }
      if (seenEntities.has(candidate.entityId)) throw new RangeError("Una referencia repite una entidad candidata.");
      seenEntities.add(candidate.entityId);
      entityIds.push(candidate.entityId);
      candidateLabels.push(candidate.entityId + " («" + candidate.approvedLabel + "», revisión " + candidate.reviewId + ")");
      const profileEvidence = validateEvidence(
        candidate.profileEvidence, snapshots, snapshot.projectId,
        "references[" + index + "].candidates[" + candidateIndex + "].profileEvidence"
      );
      relatedEvidence.push(Object.freeze({
        ...profileEvidence,
        relationKind: "approved-profile-source",
        sourceId: candidate.reviewId,
        sourceTimestamp: candidate.reviewedAt
      }));
    }
    const declaredIds: readonly unknown[] = reference.entityIds;
    const sortedCandidates = [...entityIds].sort();
    const sortedDeclared = declaredIds.filter((id): id is string => typeof id === "string").sort();
    if (declaredIds.length !== entityIds.length ||
        sortedDeclared.length !== declaredIds.length ||
        sortedCandidates.some((id, candidateIndex) => id !== sortedDeclared[candidateIndex])) {
      throw new RangeError("entityIds no coincide con las identidades candidatas.");
    }
    if (reference.status === "candidate") {
      if (candidates.length !== 1) throw new RangeError("candidate exige exactamente un perfil posible.");
      skippedSingleCandidateCount += 1;
      continue;
    }
    if (candidates.length < 2) throw new RangeError("ambiguous exige al menos dos perfiles posibles.");
    convertedAmbiguousCount += 1;
    findings.push(createEditorialFindingAcrossSnapshots(snapshot, relatedSnapshots, {
      id: input.auditId + ":descriptive-reference:" + reference.findingId,
      status: "candidate",
      domain: "continuity",
      category: "ambiguity",
      severity: "moderate",
      scope: "document",
      reviewState: "unreviewed",
      recurrenceKey: "descriptive-reference:" + reference.findingId,
      impact: "La descripción «" + reference.surface + "» coincide con varios perfiles aprobados: " + candidateLabels.join("; ") + ".",
      recommendation: "Revisar el contexto y valorar si la descripción necesita un rasgo distintivo adicional; no asignar identidad automáticamente.",
      evidence: [primaryEvidence],
      relatedEvidence,
      explanation: "Varios perfiles descriptivos previamente aprobados coinciden con la mención actual; la identidad del personaje no queda confirmada.",
      limitations: [
        "La aprobación histórica de un perfil no confirma que esta mención actual corresponda a esa entidad.",
        "Un rasgo descriptivo puede aplicarse legítimamente a varios personajes.",
        "La evidencia histórica se conserva como relatedEvidence y pertenece a su propio documento/revisión.",
        "El hallazgo permanece candidate/unreviewed y requiere revisión humana."
      ],
      extractor: {
        name: "narrative-descriptive-reference-finding-adapter",
        version: NARRATIVE_DESCRIPTIVE_FINDING_ADAPTER_VERSION + "+" + extractorVersion
      }
    }));
  }

  return Object.freeze({
    status: input.report.status as "complete" | "partial",
    findings: Object.freeze(findings),
    convertedAmbiguousCount,
    skippedSingleCandidateCount,
    warnings,
    omissions,
    limitations: Object.freeze([
      "Solo las referencias ambiguas se convierten en hallazgos; un perfil único se omite del listado de defectos.",
      "La evidencia actual y la evidencia histórica se mantienen separadas y verificadas contra sus snapshots.",
      "No se confirma identidad ni se modifica el manuscrito."
    ])
  });
}
