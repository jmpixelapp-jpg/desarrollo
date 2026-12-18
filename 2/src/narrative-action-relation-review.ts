import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
import { normalizeProjectLookupKey } from "./project-unicode-view.js";
import {
  MAX_NARRATIVE_ACTION_RELATION_CANDIDATES,
  NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION,
  type NarrativeActionRelationCandidate,
  type NarrativeActionRelationDiscoveryResult
} from "./narrative-action-relation-candidates.js";

export const NARRATIVE_ACTION_RELATION_REVIEW_MODULE_VERSION = "0.1.0" as const;
export const NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION = "1.0.0" as const;
export const NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION = "1.0.0" as const;
export const DEFAULT_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS = 1_000;
export const MAX_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS = 5_000;
export const MAX_NARRATIVE_ACTION_RELATION_REVIEW_METADATA_UNITS = 256;
export const MAX_NARRATIVE_ACTION_RELATION_REVIEW_CANDIDATE_ID_UNITS = 16_384;

export type NarrativeActionRelationReviewOutcome = "accept" | "reject";
export type NarrativeActionRelationReviewStatus = "accepted" | "rejected" | "pending";

export interface NarrativeActionRelationReviewDecision {
  readonly candidateId: string;
  readonly outcome: NarrativeActionRelationReviewOutcome;
}

export interface NarrativeActionRelationReviewDecisionsDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly decisions: readonly NarrativeActionRelationReviewDecision[];
}

export interface NarrativeActionRelationReviewDecisionsArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly documents: readonly NarrativeActionRelationReviewDecisionsDocument[];
}

export interface NarrativeActionRelationReviewItem {
  readonly candidateId: string;
  readonly reviewStatus: NarrativeActionRelationReviewStatus;
  readonly finding: EngineFinding<NarrativeActionRelationCandidate>;
  readonly decision?: NarrativeActionRelationReviewDecision;
}

export interface NarrativeActionRelationReviewDocumentResult {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION;
  readonly documentId: string;
  readonly revision: number;
  readonly items: readonly NarrativeActionRelationReviewItem[];
  readonly acceptedCount: number;
  readonly rejectedCount: number;
  readonly pendingCount: number;
  readonly ambiguousPendingCount: number;
}

export interface NarrativeActionRelationReviewResultsDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly decisions: readonly NarrativeActionRelationReviewDecision[];
  readonly review: NarrativeActionRelationReviewDocumentResult;
}

export interface NarrativeActionRelationReviewResultsArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION;
  readonly reviewId: string;
  readonly reviewerId: string;
  readonly reviewedAt: string;
  readonly documents: readonly NarrativeActionRelationReviewResultsDocument[];
}

function boundedString(value: unknown, label: string, maximum: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > maximum) {
    throw new TypeError(label + " debe ser una cadena no vacía dentro del límite.");
  }
  return value;
}

function denseArray<T>(
  value: unknown,
  label: string,
  maximum: number,
  allowEmpty = true
): readonly T[] {
  if (!Array.isArray(value) || value.length > maximum || (!allowEmpty && value.length === 0)) {
    throw new RangeError(label + " debe ser un array dentro del presupuesto.");
  }
  for (const key of Reflect.ownKeys(value)) {
    if (key === "length") continue;
    if (typeof key !== "string" || !/^(0|[1-9][0-9]*)$/u.test(key) || Number(key) >= value.length) {
      throw new TypeError(label + " contiene propiedades adicionales.");
    }
  }
  const result: T[] = [];
  for (let index = 0; index < value.length; index += 1) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !("value" in descriptor)) {
      throw new TypeError(label + " no admite huecos, getters ni setters.");
    }
    result.push(descriptor.value as T);
  }
  return Object.freeze(result);
}

function plainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function sameEvidence(a: TextEvidence, b: TextEvidence): boolean {
  return a.documentId === b.documentId &&
    a.revision === b.revision &&
    a.start === b.start &&
    a.end === b.end &&
    a.excerpt === b.excerpt &&
    a.status === b.status;
}

function cloneEvidence(evidence: TextEvidence): TextEvidence {
  return Object.freeze({ ...evidence });
}

function validateAndCloneFinding(
  snapshot: DocumentSnapshot,
  raw: unknown,
  index: number
): EngineFinding<NarrativeActionRelationCandidate> {
  const label = "discovery.candidates[" + index + "]";
  if (!plainRecord(raw)) throw new TypeError(label + " debe ser un hallazgo plano.");
  const finding = raw as unknown as EngineFinding<NarrativeActionRelationCandidate>;
  boundedString(finding.id, label + ".id", MAX_NARRATIVE_ACTION_RELATION_REVIEW_CANDIDATE_ID_UNITS);
  if (finding.kind !== "narrative-action-relation" ||
      (finding.status !== "candidate" && finding.status !== "ambiguous")) {
    throw new TypeError(label + " no es una relación candidata revisable.");
  }
  if (finding.confidence !== undefined &&
      (typeof finding.confidence !== "number" || !Number.isFinite(finding.confidence) ||
       finding.confidence < 0 || finding.confidence > 1)) {
    throw new TypeError(label + ".confidence está fuera de rango.");
  }
  boundedString(finding.explanation, label + ".explanation", 4_000);
  const limitations = denseArray<unknown>(finding.limitations, label + ".limitations", 100, false);
  for (const item of limitations) boundedString(item, label + ".limitations item", 2_000);
  if (!plainRecord(finding.extractor)) throw new TypeError(label + ".extractor es inválido.");
  boundedString(finding.extractor.name, label + ".extractor.name", 256);
  if (finding.extractor.version !== NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION) {
    throw new TypeError(label + ".extractor.version no está admitida.");
  }

  if (!plainRecord(finding.value)) throw new TypeError(label + ".value es inválido.");
  const value = finding.value;
  if (value.projectId !== snapshot.projectId ||
      value.relation !== "explicit-subject-shared-predicate" ||
      (value.status !== "review-required" && value.status !== "ambiguous")) {
    throw new Error(label + ".value no coincide con el proyecto o la relación admitida.");
  }
  if ((finding.status === "candidate") !== (value.status === "review-required")) {
    throw new Error(label + " tiene estados de ambigüedad incoherentes.");
  }
  boundedString(value.objectEventCandidateId, label + ".value.objectEventCandidateId", 2_048);
  boundedString(value.sharedSubjectFindingId, label + ".value.sharedSubjectFindingId", 2_048);
  boundedString(value.agentSurface, label + ".value.agentSurface", 1_024);
  boundedString(value.objectId, label + ".value.objectId", 256);
  boundedString(value.actionPhrase, label + ".value.actionPhrase", 1_024);
  boundedString(value.eventKind, label + ".value.eventKind", 128);

  const agentIds = denseArray<unknown>(value.agentEntityIds, label + ".value.agentEntityIds", 100, false);
  const seenAgents = new Set<string>();
  for (const id of agentIds) {
    const normalized = boundedString(id, label + ".value.agentEntityIds item", 256);
    if (seenAgents.has(normalized)) throw new Error(label + " contiene agentEntityIds duplicados.");
    seenAgents.add(normalized);
  }

  const valueLimitations = denseArray<unknown>(
    value.limitations,
    label + ".value.limitations",
    100,
    false
  ).map((item, limitationIndex) =>
    boundedString(item, label + ".value.limitations[" + limitationIndex + "]", 2_000)
  );
  const hasContextEvidence = value.contextEvidence !== undefined;
  const hasContextFlags = value.contextFlags !== undefined;
  const hasPolarityHint = value.localPolarityHint !== undefined;
  let clonedContextEvidence: NarrativeActionRelationCandidate["contextEvidence"] | undefined;
  if (hasContextEvidence || hasContextFlags || hasPolarityHint) {
    if (!hasContextEvidence || !hasContextFlags || !hasPolarityHint) {
      throw new Error(label + " debe conservar juntos los metadatos contextuales.");
    }
    const allowedKinds = ["negation", "modality", "conditional", "reported"];
    const flags = denseArray<unknown>(value.contextFlags, label + ".value.contextFlags", 4);
    if (flags.some(item => typeof item !== "string" || !allowedKinds.includes(item)) ||
        new Set(flags).size !== flags.length) {
      throw new Error(label + ".value.contextFlags es inválido.");
    }
    const markers = denseArray<unknown>(value.contextEvidence, label + ".value.contextEvidence", 2_000);
    const cloned = markers.map((rawMarker, markerIndex) => {
      if (!plainRecord(rawMarker)) throw new TypeError(label + ".value.contextEvidence[" + markerIndex + "] es inválido.");
      const kind = rawMarker.kind;
      const phrase = boundedString(rawMarker.phrase, label + ".contextEvidence.phrase", 160);
      const start = rawMarker.start;
      const end = rawMarker.end;
      const excerpt = boundedString(rawMarker.excerpt, label + ".contextEvidence.excerpt", 160);
      if (typeof kind !== "string" || !allowedKinds.includes(kind) ||
          !Number.isSafeInteger(start) || !Number.isSafeInteger(end) ||
          (start as number) < 0 || (end as number) <= (start as number) ||
          (end as number) > snapshot.text.length ||
          snapshot.text.slice(start as number, end as number) !== excerpt) {
        throw new Error(label + ".value.contextEvidence no coincide con el texto fuente.");
      }
      return Object.freeze({ kind: kind as NarrativeActionRelationCandidate["contextFlags"][number],
        phrase, start: start as number, end: end as number, excerpt });
    });
    const derivedFlags = [...new Set(cloned.map(item => item.kind))].sort();
    if (JSON.stringify(derivedFlags) !== JSON.stringify([...flags].sort())) {
      throw new Error(label + ".value.contextFlags no coincide con la evidencia.");
    }
    const expectedHint = derivedFlags.includes("negation") ? "negated" :
      derivedFlags.length > 0 ? "uncertain" : "unmarked";
    if (value.localPolarityHint !== expectedHint) {
      throw new Error(label + ".value.localPolarityHint no coincide con los marcadores.");
    }
    clonedContextEvidence = Object.freeze(cloned);
  }
  const agentEvidence = value.agentEvidence;
  const actionEvidence = value.actionEvidence;
  const objectEvidence = value.objectEvidence;
  validateTextEvidence(snapshot, agentEvidence);
  validateTextEvidence(snapshot, actionEvidence);
  validateTextEvidence(snapshot, objectEvidence);
  if (agentEvidence.excerpt !== value.agentSurface ||
      normalizeProjectLookupKey(actionEvidence.excerpt, { language: snapshot.language }) !==
        normalizeProjectLookupKey(value.actionPhrase, { language: snapshot.language })) {
    throw new Error(label + " contiene evidencias que no corresponden a la superficie del candidato.");
  }
  const evidence = denseArray<TextEvidence>(finding.evidence, label + ".evidence", 3, false);
  if (evidence.length !== 3) throw new Error(label + ".evidence debe incluir agente, acción y objeto.");
  for (const item of evidence) validateTextEvidence(snapshot, item);
  for (const required of [agentEvidence, actionEvidence, objectEvidence]) {
    if (!evidence.some(item => sameEvidence(item, required))) {
      throw new Error(label + ".evidence no conserva todos los tramos específicos.");
    }
  }

  const frozenValue: NarrativeActionRelationCandidate = Object.freeze({
    ...value,
    agentEntityIds: Object.freeze([...agentIds]) as readonly string[],
    agentEvidence: cloneEvidence(agentEvidence),
    actionEvidence: cloneEvidence(actionEvidence),
    objectEvidence: cloneEvidence(objectEvidence),
    ...(clonedContextEvidence === undefined ? {} : {
      contextEvidence: clonedContextEvidence,
      contextFlags: Object.freeze([...(value.contextFlags ?? [])]) as NarrativeActionRelationCandidate["contextFlags"],
      localPolarityHint: value.localPolarityHint
    }),
    limitations: Object.freeze([...valueLimitations])
  });
  return Object.freeze({
    ...finding,
    value: frozenValue,
    evidence: Object.freeze(evidence.map(cloneEvidence)),
    limitations: Object.freeze([...limitations]) as readonly string[],
    extractor: Object.freeze({ ...finding.extractor })
  });
}

function validateDecision(raw: unknown, index: number): NarrativeActionRelationReviewDecision {
  const label = "decisions[" + index + "]";
  if (!plainRecord(raw)) throw new TypeError(label + " debe ser un objeto plano.");
  const keys = Object.keys(raw);
  if (keys.length !== 2 || !keys.includes("candidateId") || !keys.includes("outcome")) {
    throw new TypeError(label + " solo admite candidateId y outcome.");
  }
  const candidateId = boundedString(
    raw.candidateId,
    label + ".candidateId",
    MAX_NARRATIVE_ACTION_RELATION_REVIEW_CANDIDATE_ID_UNITS
  );
  if (candidateId !== candidateId.trim()) {
    throw new TypeError(label + ".candidateId no puede contener espacios exteriores.");
  }
  if (raw.outcome !== "accept" && raw.outcome !== "reject") {
    throw new TypeError(label + ".outcome debe ser accept o reject.");
  }
  return Object.freeze({ candidateId, outcome: raw.outcome });
}

/**
 * Registra decisiones humanas sobre propuestas del DAG. "accepted" significa
 * que el revisor acepta la relación como propuesta narrativa; no identifica
 * roles sintácticos agente/paciente, causalidad ni canon automáticamente.
 */
export function reviewNarrativeActionRelationCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly discovery: NarrativeActionRelationDiscoveryResult;
  readonly decisions: readonly NarrativeActionRelationReviewDecision[];
}): NarrativeActionRelationReviewDocumentResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  validateDocumentSnapshot(input.snapshot);
  const discovery = input.discovery;
  if (!plainRecord(discovery) ||
      discovery.extractorVersion !== NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION ||
      discovery.status !== "complete" ||
      !Array.isArray(discovery.candidates) ||
      discovery.candidates.length > MAX_NARRATIVE_ACTION_RELATION_CANDIDATES ||
      !Array.isArray(discovery.warnings) ||
      !Array.isArray(discovery.omissions) ||
      !Number.isSafeInteger(discovery.unmatchedObjectActionCandidates) ||
      discovery.unmatchedObjectActionCandidates < 0) {
    throw new Error("La revisión exige un descubrimiento completo y versionado de la misma revisión.");
  }
  for (const warning of discovery.warnings) boundedString(warning, "discovery.warning", 2_000);
  for (const omission of discovery.omissions) boundedString(omission, "discovery.omission", 2_000);

  const findings = denseArray<unknown>(
    discovery.candidates,
    "discovery.candidates",
    MAX_NARRATIVE_ACTION_RELATION_CANDIDATES
  ).map((finding, index) => validateAndCloneFinding(input.snapshot, finding, index));
  const byId = new Map<string, EngineFinding<NarrativeActionRelationCandidate>>();
  for (const finding of findings) {
    if (byId.has(finding.id)) throw new Error("El descubrimiento contiene IDs de candidato duplicados.");
    byId.set(finding.id, finding);
  }

  const rawDecisions = denseArray<unknown>(
    input.decisions,
    "decisions",
    MAX_NARRATIVE_ACTION_RELATION_REVIEW_DECISIONS
  );
  const decisions: NarrativeActionRelationReviewDecision[] = [];
  const decisionsById = new Map<string, NarrativeActionRelationReviewDecision>();
  for (let index = 0; index < rawDecisions.length; index += 1) {
    const decision = validateDecision(rawDecisions[index], index);
    if (decisionsById.has(decision.candidateId)) {
      throw new Error("La revisión contiene decisiones duplicadas para el mismo candidato.");
    }
    const finding = byId.get(decision.candidateId);
    if (!finding) throw new Error("La revisión contiene un candidateId desconocido o de otra revisión.");
    if (decision.outcome === "accept" &&
        (finding.status !== "candidate" ||
         finding.value.status !== "review-required" ||
         finding.value.agentEntityIds.length !== 1)) {
      throw new Error("No se puede aceptar una relación ambigua o con más de un agente candidato.");
    }
    decisions.push(decision);
    decisionsById.set(decision.candidateId, decision);
  }

  let acceptedCount = 0;
  let rejectedCount = 0;
  let pendingCount = 0;
  let ambiguousPendingCount = 0;
  const items = findings.map(finding => {
    const decision = decisionsById.get(finding.id);
    const reviewStatus: NarrativeActionRelationReviewStatus =
      decision === undefined ? "pending" : decision.outcome === "accept" ? "accepted" : "rejected";
    if (reviewStatus === "accepted") acceptedCount += 1;
    else if (reviewStatus === "rejected") rejectedCount += 1;
    else {
      pendingCount += 1;
      if (finding.status === "ambiguous") ambiguousPendingCount += 1;
    }
    return Object.freeze({
      candidateId: finding.id,
      reviewStatus,
      finding,
      ...(decision === undefined ? {} : { decision })
    });
  });

  return Object.freeze({
    contractVersion: NARRATIVE_ACTION_RELATION_REVIEW_RESULTS_CONTRACT_VERSION,
    documentId: input.snapshot.documentId,
    revision: input.snapshot.revision,
    items: Object.freeze(items),
    acceptedCount,
    rejectedCount,
    pendingCount,
    ambiguousPendingCount
  });
}
