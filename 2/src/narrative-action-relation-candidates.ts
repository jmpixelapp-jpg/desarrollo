import type { DocumentSnapshot, EngineFinding, TextEvidence } from "./contracts.js";
import { validateDocumentSnapshot, validateTextEvidence } from "./evidence.js";
import type { NarrativeObjectEventMentionDiscovery } from "./narrative-object-event-mentions.js";
import type { SharedSubjectDiscoveryResult } from "./shared-subject-candidates.js";

export const NARRATIVE_ACTION_RELATION_EXTRACTOR_VERSION = "0.1.0";
export const MAX_NARRATIVE_ACTION_RELATION_CANDIDATES = 5_000;

export interface NarrativeActionRelationCandidate {
  readonly projectId: string;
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
  if (!objectDiscovery || objectDiscovery.extractorVersion !== "0.1.0" ||
      !["complete", "partial"].includes(objectDiscovery.status) ||
      !Array.isArray(objectDiscovery.candidates) ||
      !Array.isArray(objectDiscovery.warnings) || !Array.isArray(objectDiscovery.omissions) ||
      !sharedDiscovery || !["complete", "partial"].includes(sharedDiscovery.status) ||
      !Array.isArray(sharedDiscovery.findings) ||
      !Array.isArray(sharedDiscovery.warnings) || !Array.isArray(sharedDiscovery.omissions)) {
    throw new Error("Los descubrimientos de objetos o sujetos no son compatibles.");
  }

  const sharedPredicates: Array<{
    finding: SharedSubjectDiscoveryResult["findings"][number];
    predicate: TextEvidence;
  }> = [];
  for (const finding of sharedDiscovery.findings) {
    if (!finding || finding.kind !== "shared-subject" ||
        !finding.value || finding.value.projectId !== input.snapshot.projectId ||
        !Array.isArray(finding.value.subjectEntityIds) ||
        !Array.isArray(finding.value.predicateEvidence)) {
      throw new Error("El descubrimiento de sujetos contiene un hallazgo inválido.");
    }
    validateTextEvidence(input.snapshot, finding.value.subjectEvidence);
    for (const predicate of finding.value.predicateEvidence) {
      validateTextEvidence(input.snapshot, predicate);
      sharedPredicates.push({ finding, predicate });
    }
  }

  const candidates: EngineFinding<NarrativeActionRelationCandidate>[] = [];
  let unmatched = 0;
  let truncated = false;
  for (const objectCandidate of objectDiscovery.candidates) {
    if (!objectCandidate || typeof objectCandidate.objectId !== "string" ||
        !objectCandidate.objectId.trim() ||
        typeof objectCandidate.actionPhrase !== "string" ||
        !["review-required", "ambiguous"].includes(objectCandidate.status) ||
        objectCandidate.evidence?.projectId !== input.snapshot.projectId) {
      throw new Error("El descubrimiento de acciones sobre objetos contiene un candidato inválido.");
    }
    validateTextEvidence(input.snapshot, objectCandidate.evidence);

    const matches = sharedPredicates.filter(({ predicate }) =>
      predicate.start >= objectCandidate.evidence.start &&
      predicate.end <= objectCandidate.evidence.end &&
      predicate.excerpt.normalize("NFC").toLocaleLowerCase() ===
        objectCandidate.actionPhrase.normalize("NFC").toLocaleLowerCase()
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
          agentIds, objectCandidate.objectId, actionEvidence.start, actionEvidence.end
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
