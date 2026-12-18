import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
import { normalizeProjectLookupKey } from "./project-unicode-view.js";
import {
  NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION,
  MAX_OBJECT_EVENT_MENTION_CANDIDATES,
  type NarrativeObjectEventMentionDiscovery,
  type NarrativeObjectContextMarkerKind
} from "./narrative-object-event-mentions.js";
import {
  MAX_SHARED_SUBJECT_CANDIDATES,
  type SharedSubjectDiscoveryResult
} from "./shared-subject-candidates.js";

export const NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION = "0.2.0" as const;
export const DEFAULT_NARRATIVE_ACTION_RELATION_CANDIDATES = 1_000;
export const MAX_NARRATIVE_ACTION_RELATION_CANDIDATES = 5_000;
export const NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION = "1.0.0" as const;

export interface NarrativeActionRelationDiscoveryDocument {
  readonly documentId: string;
  readonly revision: number;
  readonly discovery: NarrativeActionRelationDiscoveryResult;
}

export interface NarrativeActionRelationDiscoveriesArtifactPayload {
  readonly contractVersion: typeof NARRATIVE_ACTION_RELATION_DISCOVERIES_CONTRACT_VERSION;
  readonly documents: readonly NarrativeActionRelationDiscoveryDocument[];
}

export interface NarrativeActionRelationCandidate {
  readonly projectId: string;
  readonly objectEventCandidateId: string;
  readonly sharedSubjectFindingId: string;
  readonly agentEntityIds: readonly string[];
  readonly agentSurface: string;
  readonly objectId: string;
  readonly actionPhrase: string;
  readonly eventKind: NarrativeObjectEventMentionDiscovery["candidates"][number]["eventKind"];
  readonly relation: "explicit-subject-shared-predicate";
  readonly status: "review-required" | "ambiguous";
  readonly agentEvidence: TextEvidence;
  readonly actionEvidence: TextEvidence;
  readonly objectEvidence: TextEvidence;
  readonly contextFlags: readonly NarrativeObjectContextMarkerKind[];
  readonly contextEvidence: NarrativeObjectEventMentionDiscovery["candidates"][number]["contextEvidence"];
  readonly localPolarityHint: NarrativeObjectEventMentionDiscovery["candidates"][number]["localPolarityHint"];
  readonly limitations: readonly string[];
}

export interface NarrativeActionRelationDiscoveryResult {
  readonly extractorVersion: typeof NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION;
  readonly status: "complete" | "partial";
  readonly candidates: readonly EngineFinding<NarrativeActionRelationCandidate>[];
  readonly warnings: readonly string[];
  readonly omissions: readonly string[];
  readonly unmatchedObjectActionCandidates: number;
}

/**
 * Combines an explicit person anchor/shared-predicate proposal with a lexical
 * object-action mention only when both point to the exact same predicate span.
 * It does not infer subjects by proximity and never confirms a semantic role.
 */
export function discoverNarrativeActionRelationCandidates(input: {
  readonly snapshot: DocumentSnapshot;
  readonly objectDiscovery: NarrativeObjectEventMentionDiscovery;
  readonly sharedSubjectDiscovery: SharedSubjectDiscoveryResult;
  readonly maxCandidates?: number;
}): NarrativeActionRelationDiscoveryResult {
  if (!input || typeof input !== "object") throw new TypeError("input es obligatorio.");
  validateDocumentSnapshot(input.snapshot);
  const maxCandidates = input.maxCandidates ?? MAX_NARRATIVE_ACTION_RELATION_CANDIDATES;
  if (!Number.isSafeInteger(maxCandidates) || maxCandidates < 1 ||
      maxCandidates > MAX_NARRATIVE_ACTION_RELATION_CANDIDATES) {
    throw new RangeError("maxCandidates está fuera del límite permitido.");
  }
  const objectDiscovery = input.objectDiscovery;
  const sharedDiscovery = input.sharedSubjectDiscovery;
  if (!objectDiscovery || objectDiscovery.extractorVersion !== NARRATIVE_OBJECT_EVENT_MENTION_EXTRACTOR_VERSION ||
      !["complete", "partial"].includes(objectDiscovery.status) ||
      !Array.isArray(objectDiscovery.candidates) ||
      objectDiscovery.candidates.length > MAX_OBJECT_EVENT_MENTION_CANDIDATES ||
      !Array.isArray(objectDiscovery.warnings) || !Array.isArray(objectDiscovery.omissions) ||
      !sharedDiscovery || !["complete", "partial"].includes(sharedDiscovery.status) ||
      !Array.isArray(sharedDiscovery.findings) ||
      sharedDiscovery.findings.length > MAX_SHARED_SUBJECT_CANDIDATES ||
      !Array.isArray(sharedDiscovery.warnings) || !Array.isArray(sharedDiscovery.omissions) ||
      !Number.isSafeInteger(sharedDiscovery.processedAnchors) || sharedDiscovery.processedAnchors < 0) {
    throw new Error("Los descubrimientos de objetos o sujetos no son compatibles.");
  }

  const sharedPredicatesByKey = new Map<string, Array<{
    finding: SharedSubjectDiscoveryResult["findings"][number];
    predicate: TextEvidence;
  }>>();
  for (const finding of sharedDiscovery.findings) {
    if (!finding || typeof finding.id !== "string" || !finding.id.trim() ||
        finding.kind !== "shared-subject" ||
        (finding.status !== "candidate" && finding.status !== "ambiguous") ||
        !finding.value || finding.value.projectId !== input.snapshot.projectId ||
        typeof finding.value.subjectSurface !== "string" || !finding.value.subjectSurface.trim() ||
        !Array.isArray(finding.value.subjectEntityIds) ||
        finding.value.subjectEntityIds.length < 1 ||
        finding.value.subjectEntityIds.some((id: unknown) => typeof id !== "string" || !id.trim()) ||
        !Array.isArray(finding.value.predicateEvidence)) {
      throw new Error("El descubrimiento de sujetos contiene un hallazgo inválido.");
    }
    validateTextEvidence(input.snapshot, finding.value.subjectEvidence);
    for (const predicate of finding.value.predicateEvidence) {
      validateTextEvidence(input.snapshot, predicate);
      const key = normalizeProjectLookupKey(predicate.excerpt, { language: input.snapshot.language });
      const bucket = sharedPredicatesByKey.get(key) ?? [];
      bucket.push({ finding, predicate });
      sharedPredicatesByKey.set(key, bucket);
    }
  }

  const candidates: EngineFinding<NarrativeActionRelationCandidate>[] = [];
  let unmatched = 0;
  let truncated = false;
  for (const objectCandidate of objectDiscovery.candidates) {
    if (!objectCandidate || typeof objectCandidate.candidateId !== "string" ||
        !objectCandidate.candidateId.trim() ||
        typeof objectCandidate.objectId !== "string" || !objectCandidate.objectId.trim() ||
        typeof objectCandidate.actionPhrase !== "string" || !objectCandidate.actionPhrase.trim() ||
        typeof objectCandidate.eventKind !== "string" ||
        !["review-required", "ambiguous"].includes(objectCandidate.status) ||
        objectCandidate.evidence?.projectId !== input.snapshot.projectId) {
      throw new Error("El descubrimiento de acciones sobre objetos contiene un candidato inválido.");
    }
    validateTextEvidence(input.snapshot, objectCandidate.evidence);

    const actionKey = normalizeProjectLookupKey(objectCandidate.actionPhrase, {
      language: input.snapshot.language
    });
    const matches = (sharedPredicatesByKey.get(actionKey) ?? []).filter(({ predicate }) =>
      predicate.start >= objectCandidate.evidence.start &&
      predicate.end <= objectCandidate.evidence.end
    );
    if (matches.length === 0) {
      unmatched += 1;
      continue;
    }

    for (const match of matches) {
      if (candidates.length >= maxCandidates) {
        truncated = true;
        break;
      }
      const subject = match.finding.value;
      const agentIds = [...new Set(subject.subjectEntityIds)].sort();
      const status = objectCandidate.status === "ambiguous" ||
        match.finding.status === "ambiguous" || agentIds.length !== 1
        ? "ambiguous" as const
        : "review-required" as const;
      const agentEvidence = subject.subjectEvidence;
      const actionEvidence = match.predicate;
      const objectEvidence = objectCandidate.evidence;
      const value: NarrativeActionRelationCandidate = Object.freeze({
        projectId: input.snapshot.projectId,
        objectEventCandidateId: objectCandidate.candidateId,
        sharedSubjectFindingId: match.finding.id,
        agentEntityIds: Object.freeze(agentIds),
        agentSurface: subject.subjectSurface,
        objectId: objectCandidate.objectId,
        actionPhrase: objectCandidate.actionPhrase,
        eventKind: objectCandidate.eventKind,
        relation: "explicit-subject-shared-predicate",
        status,
        agentEvidence: Object.freeze({ ...agentEvidence }),
        actionEvidence: Object.freeze({ ...actionEvidence }),
        objectEvidence: Object.freeze({ ...objectEvidence }),
        contextFlags: Object.freeze([...objectCandidate.contextFlags]),
        contextEvidence: Object.freeze(objectCandidate.contextEvidence.map((item: { readonly kind: NarrativeObjectContextMarkerKind; readonly phrase: string; readonly start: number; readonly end: number; readonly excerpt: string }) => Object.freeze({ ...item }))),
        localPolarityHint: objectCandidate.localPolarityHint,
        limitations: Object.freeze([
          "El sujeto procede de una propuesta de sujeto compartido anclada en una mención explícita; no se resuelve la sintaxis completa.",
          "La coincidencia exacta del predicado vincula evidencias, pero no demuestra que el objeto sea argumento directo o indirecto de la acción.",
          "La voz pasiva, citas, discurso referido, ironía, metáfora y alcance de negación requieren análisis adicional o revisión.",
          "La relación permanece como candidata revisable y no constituye un evento narrativo soportado."
        ])
      });
      const evidence = [agentEvidence, actionEvidence, objectEvidence]
        .map(item => Object.freeze({ ...item }))
        .sort((a, b) => a.start - b.start || a.end - b.end);
      candidates.push(Object.freeze({
        id: "narrative-action-relation:" + JSON.stringify([
          input.snapshot.projectId, input.snapshot.documentId, input.snapshot.revision,
          objectCandidate.candidateId, match.finding.id, agentIds,
          objectCandidate.objectId, actionEvidence.start, actionEvidence.end
        ]),
        kind: "narrative-action-relation",
        status: status === "ambiguous" ? "ambiguous" : "candidate",
        value,
        evidence: Object.freeze(evidence),
        explanation: status === "ambiguous"
          ? "Se alinearon sujeto, predicado y objeto mediante evidencia textual coincidente, pero una de las fuentes conserva ambigüedad."
          : "Una mención explícita de personaje y un predicado compartido coinciden exactamente con una propuesta léxica de acción sobre un objeto; requiere revisión.",
        limitations: value.limitations,
        extractor: {
          name: "narrative-intelligence/action-relation-candidates",
          version: NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION
        }
      }));
    }
    if (truncated) break;
  }

  const partial = truncated || objectDiscovery.status === "partial" || sharedDiscovery.status === "partial";
  const warnings = [
    ...objectDiscovery.warnings,
    ...sharedDiscovery.warnings,
    ...(unmatched > 0
      ? [unmatched + " propuestas objeto–acción no coincidieron con un predicado de sujeto compartido; no se atribuyó agente."]
      : []),
    ...(truncated
      ? ["Se alcanzó maxCandidates; existen relaciones candidatas adicionales que no se procesaron."]
      : [])
  ];
  const omissions = [
    ...objectDiscovery.omissions,
    ...sharedDiscovery.omissions,
    ...(unmatched > 0
      ? [unmatched + " propuestas sin coincidencia exacta de predicado quedaron fuera del modelo de relación."]
      : []),
    ...(truncated
      ? ["Las relaciones posteriores al límite no se procesaron; su cantidad exacta no se calculó."]
      : [])
  ];
  return Object.freeze({
    extractorVersion: NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION,
    status: partial ? "partial" : "complete",
    candidates: Object.freeze(candidates),
    warnings: Object.freeze(warnings),
    omissions: Object.freeze(omissions),
    unmatchedObjectActionCandidates: unmatched
  });
}
