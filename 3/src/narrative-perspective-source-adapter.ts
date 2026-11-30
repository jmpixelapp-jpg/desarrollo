import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type {
  NarrativePerspectiveEventInput,
  NarrativePerspectiveEventKind,
  NarrativePerspectiveKind
} from "./narrative-perspective-audit.js";

export const NARRATIVE_PERSPECTIVE_SOURCE_ADAPTER_VERSION = "0.1.0" as const;
export const MAX_NARRATIVE_PERSPECTIVE_SOURCE_CANDIDATES = 10_000;
export const MAX_NARRATIVE_PERSPECTIVE_ANNOTATIONS = 10_000;

/** DTO serializable del candidato emitido por los descubridores narrativos upstream. */
export interface NarrativePerspectiveSourceCandidate {
  readonly candidateId: string;
  readonly producer: "information-exposure" | "information-concealment";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly status: "candidate" | "ambiguous";
  /** Evidencia completa del candidato upstream, con offsets locales al documento. */
  readonly evidence: Omit<TextEvidence, "projectId">;
}

/** Decisión explícita que añade identidad de información, perspectiva y cronología. */
export interface NarrativePerspectiveSourceAnnotation {
  readonly sourceCandidateId: string;
  readonly eventId: string;
  readonly perspectiveId: string;
  readonly perspectiveKind: NarrativePerspectiveKind;
  readonly informationId: string;
  readonly timelineId: string;
  readonly chronologyOrder: number;
  readonly status: "supported" | "ambiguous";
  readonly eventKind: NarrativePerspectiveEventKind;
  readonly evidence: TextEvidence;
}

export interface NarrativePerspectiveSourceAdapterInput {
  readonly snapshot: DocumentSnapshot;
  readonly sourceCandidates: readonly NarrativePerspectiveSourceCandidate[];
  readonly annotations: readonly NarrativePerspectiveSourceAnnotation[];
}
export interface NarrativePerspectiveSourceAdapterResult {
  readonly status: "complete" | "partial";
  readonly events: readonly NarrativePerspectiveEventInput[];
  readonly processedAnnotationCount: number;
  readonly excludedAmbiguousSourceCandidateCount: number;
  readonly skippedAnnotationCount: number;
  readonly limitations: readonly string[];
}

function validId(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}
function validEvidence(value: unknown, snapshot: DocumentSnapshot): value is TextEvidence {
  if (!value || typeof value !== "object") return false;
  const evidence = value as TextEvidence;
  return evidence.projectId === snapshot.projectId &&
    evidence.documentId === snapshot.documentId &&
    evidence.revision === snapshot.revision &&
    Number.isSafeInteger(evidence.start) && Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start &&
    evidence.end <= snapshot.text.length &&
    evidence.excerpt === snapshot.text.slice(evidence.start, evidence.end);
}
function validSourceEvidence(
  value: unknown, snapshot: DocumentSnapshot
): value is NarrativePerspectiveSourceCandidate["evidence"] {
  if (!value || typeof value !== "object") return false;
  const evidence = value as NarrativePerspectiveSourceCandidate["evidence"];
  return evidence.documentId === snapshot.documentId &&
    evidence.revision === snapshot.revision &&
    Number.isSafeInteger(evidence.start) && Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start &&
    evidence.end <= snapshot.text.length &&
    evidence.excerpt === snapshot.text.slice(evidence.start, evidence.end);
}


/** Forma serializable compartida por los candidatos públicos de exposición y ocultación de Área 2. */
export interface NarrativeInformationSourceCandidateDto {
  readonly id: string;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly reviewStatus: "candidate";
  readonly evidence: Omit<TextEvidence, "projectId">;
}

function normalizeUpstreamCandidate(
  producer: NarrativePerspectiveSourceCandidate["producer"],
  candidate: NarrativeInformationSourceCandidateDto
): NarrativePerspectiveSourceCandidate {
  if (!candidate || typeof candidate !== "object" ||
      !validId(candidate.id) || !validId(candidate.projectId) ||
      !validId(candidate.documentId) || !Number.isSafeInteger(candidate.revision) ||
      candidate.revision < 0 || candidate.reviewStatus !== "candidate" ||
      !candidate.evidence || typeof candidate.evidence !== "object") {
    throw new TypeError("El candidato upstream no cumple el DTO público esperado.");
  }
  return Object.freeze({
    candidateId: candidate.id,
    producer,
    projectId: candidate.projectId,
    documentId: candidate.documentId,
    revision: candidate.revision,
    status: "candidate",
    evidence: Object.freeze({ ...candidate.evidence })
  });
}

/** Proyecta el resultado de narrative-information-exposure-discovery sin inferir lector/focalización. */
export function adaptInformationExposureCandidate(
  candidate: NarrativeInformationSourceCandidateDto
): NarrativePerspectiveSourceCandidate {
  return normalizeUpstreamCandidate("information-exposure", candidate);
}

/** Proyecta el resultado de narrative-information-concealment-discovery sin confirmar engaño/intención. */
export function adaptInformationConcealmentCandidate(
  candidate: NarrativeInformationSourceCandidateDto
): NarrativePerspectiveSourceCandidate {
  return normalizeUpstreamCandidate("information-concealment", candidate);
}

/**
 * Vincula candidatos de exposición/ocultación con anotaciones explícitas.
 * No deduce perspectiva, identidad de secreto ni cronología desde el texto.
 */
export function adaptNarrativePerspectiveSources(
  input: NarrativePerspectiveSourceAdapterInput
): NarrativePerspectiveSourceAdapterResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  const snapshot = input.snapshot;
  if (!snapshot || typeof snapshot !== "object" || !validId(snapshot.projectId) ||
      !validId(snapshot.documentId) || !Number.isSafeInteger(snapshot.revision) ||
      snapshot.revision < 0 || typeof snapshot.text !== "string") {
    throw new TypeError("snapshot inválido.");
  }
  if (!Array.isArray(input.sourceCandidates) ||
      input.sourceCandidates.length > MAX_NARRATIVE_PERSPECTIVE_SOURCE_CANDIDATES) {
    throw new RangeError("sourceCandidates debe contener hasta 10.000 elementos.");
  }
  if (!Array.isArray(input.annotations) ||
      input.annotations.length > MAX_NARRATIVE_PERSPECTIVE_ANNOTATIONS) {
    throw new RangeError("annotations debe contener hasta 10.000 elementos.");
  }

  const candidates = new Map<string, NarrativePerspectiveSourceCandidate>();
  for (const [index, candidate] of input.sourceCandidates.entries()) {
    if (!candidate || typeof candidate !== "object" ||
        !validId(candidate.candidateId) ||
        !["information-exposure", "information-concealment"].includes(candidate.producer) ||
        candidate.projectId !== snapshot.projectId ||
        candidate.documentId !== snapshot.documentId ||
        candidate.revision !== snapshot.revision ||
        !["candidate", "ambiguous"].includes(candidate.status) ||
        !validSourceEvidence(candidate.evidence, snapshot)) {
      throw new TypeError("sourceCandidates[" + index + "] no coincide con el snapshot o contrato permitido.");
    }
    if (candidates.has(candidate.candidateId)) {
      throw new RangeError("candidateId duplicado en sourceCandidates.");
    }
    candidates.set(candidate.candidateId, candidate);
  }

  const seenEventIds = new Set<string>();
  const events: NarrativePerspectiveEventInput[] = [];
  let excludedAmbiguousSourceCandidateCount = 0;
  let skippedAnnotationCount = 0;
  const ambiguousCandidates = new Set(
    [...candidates.values()].filter(item => item.status === "ambiguous")
      .map(item => item.candidateId)
  );
  excludedAmbiguousSourceCandidateCount = ambiguousCandidates.size;

  for (const [index, annotation] of input.annotations.entries()) {
    const candidate = annotation && candidates.get(annotation.sourceCandidateId);
    if (!annotation || typeof annotation !== "object" ||
        !candidate || candidate.status !== "candidate" ||
        !validId(annotation.eventId) || !validId(annotation.sourceCandidateId) ||
        !validId(annotation.perspectiveId) || !validId(annotation.informationId) ||
        !validId(annotation.timelineId) ||
        !["reader", "narrator", "character"].includes(annotation.perspectiveKind) ||
        !["concealed", "hinted", "revealed", "referenced"].includes(annotation.eventKind) ||
        !["supported", "ambiguous"].includes(annotation.status) ||
        !Number.isSafeInteger(annotation.chronologyOrder) || annotation.chronologyOrder < 0 ||
        !validEvidence(annotation.evidence, snapshot) ||
        annotation.evidence.start < candidate.evidence.start ||
        annotation.evidence.end > candidate.evidence.end) {
      skippedAnnotationCount += 1;
      continue;
    }
    if (seenEventIds.has(annotation.eventId)) {
      throw new RangeError("eventId duplicado en annotations.");
    }
    seenEventIds.add(annotation.eventId);
    events.push(Object.freeze({
      eventId: annotation.eventId,
      perspectiveId: annotation.perspectiveId,
      perspectiveKind: annotation.perspectiveKind,
      informationId: annotation.informationId,
      timelineId: annotation.timelineId,
      chronologyOrder: annotation.chronologyOrder,
      status: annotation.status,
      eventKind: annotation.eventKind,
      evidence: Object.freeze({ ...annotation.evidence })
    }));
  }

  return Object.freeze({
    status: skippedAnnotationCount > 0 ? "partial" as const : "complete" as const,
    events: Object.freeze(events),
    processedAnnotationCount: events.length,
    excludedAmbiguousSourceCandidateCount,
    skippedAnnotationCount,
    limitations: Object.freeze([
      "Los candidatos upstream solo aportan evidencia textual; la perspectiva, identidad de información, línea temporal, orden y clase de evento proceden de anotaciones explícitas.",
      "La posición textual no se convierte en cronología diegética.",
      "Los candidatos ambiguos de origen se excluyen y no pueden respaldar eventos.",
      "El adaptador no interpreta el estado mental del lector ni resuelve focalización, engaño o intención.",
      "La salida conserva estado supported/ambiguous y debe pasar por auditNarrativePerspectives antes de producir hallazgos editoriales."
    ])
  });
}
