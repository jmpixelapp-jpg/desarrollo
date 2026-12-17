import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import type { NarrativeEventCandidate, NarrativeSignalReport } from "./narrative-signal-analysis.js";
import {
  NarrativeNeuralRelationPairEngine,
  NARRATIVE_NEURAL_RELATION_TASKS
} from "./narrative-neural-relation-pair-engine.js";
import type {
  NarrativeNeuralRelationPrediction,
  NarrativeNeuralRelationTask
} from "./narrative-neural-relation-pair-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";

export const NARRATIVE_NEURAL_RELATION_PAIR_EVIDENCE_ADAPTER_VERSION = "0.1.0" as const;

export interface NarrativeNeuralRelationPairRequest {
  readonly id: string;
  readonly task: NarrativeNeuralRelationTask;
  readonly sourceEventId: string;
  readonly targetEventId: string;
}
export interface NarrativeNeuralRelationPairEvidenceResult {
  readonly id: string;
  readonly task: NarrativeNeuralRelationTask;
  readonly sourceEventId: string;
  readonly targetEventId: string;
  readonly sourceEvidence: TextEvidence;
  readonly targetEvidence: TextEvidence;
  readonly prediction: NarrativeNeuralRelationPrediction;
  readonly status: "candidate" | "insufficient-evidence";
}
export interface NarrativeNeuralRelationPairEvidenceReport {
  readonly version: typeof NARRATIVE_NEURAL_RELATION_PAIR_EVIDENCE_ADAPTER_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: string;
  readonly variant: string;
  readonly modelVersion: string;
  readonly pairCount: number;
  readonly abstainedCount: number;
  readonly productionEligible: false;
  readonly results: readonly NarrativeNeuralRelationPairEvidenceResult[];
  readonly limitations: readonly string[];
}
type RelationReportContext = Pick<NarrativeSignalReport,
  "projectId" | "documentId" | "revision" | "language" | "eventCandidates">;

function canonicalId(value: unknown, field: string): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value !== value.trim() || value.length > 256) {
    throw new TypeError(field + " debe ser un identificador canónico.");
  }
}
function exactEvidence(
  evidence: NarrativeEventCandidate["evidence"],
  snapshot: DocumentSnapshot
): boolean {
  return !!evidence &&
    evidence.projectId === snapshot.projectId &&
    evidence.documentId === snapshot.documentId &&
    evidence.revision === snapshot.revision &&
    Number.isSafeInteger(evidence.start) &&
    Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 &&
    evidence.end > evidence.start &&
    evidence.end <= snapshot.text.length &&
    typeof evidence.excerpt === "string" &&
    evidence.excerpt.length === evidence.end - evidence.start &&
    snapshot.text.slice(evidence.start, evidence.end) === evidence.excerpt;
}

/**
 * Applies a trained directed-relation head to explicitly paired event candidates.
 * It never invents event pairs, edits the narrative graph, or promotes predictions to facts.
 */
export function classifyNarrativeEventPairsWithNeuralRelationEngine(input: {
  readonly snapshot: DocumentSnapshot;
  readonly signalReport: RelationReportContext;
  readonly variant: string;
  readonly engine: NarrativeNeuralRelationPairEngine;
  readonly pairs: readonly NarrativeNeuralRelationPairRequest[];
}): NarrativeNeuralRelationPairEvidenceReport {
  if (!input || !input.snapshot ||
      !(input.engine instanceof NarrativeNeuralRelationPairEngine) ||
      !Array.isArray(input.pairs) || input.pairs.length > 20_000 ||
      !input.signalReport || !Array.isArray(input.signalReport.eventCandidates)) {
    throw new TypeError("Se requieren snapshot, candidatos de eventos, motor relacional y pares explícitos acotados.");
  }
  const snapshot = input.snapshot;
  const report = input.signalReport;
  if (typeof snapshot.text !== "string" || snapshot.text.length > 2_000_000 ||
      typeof snapshot.projectId !== "string" || !snapshot.projectId.trim() ||
      typeof snapshot.documentId !== "string" || !snapshot.documentId.trim() ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      snapshot.language === "und" ||
      report.projectId !== snapshot.projectId ||
      report.documentId !== snapshot.documentId ||
      report.revision !== snapshot.revision ||
      report.language !== snapshot.language) {
    throw new RangeError("El informe de eventos debe pertenecer al snapshot documental exacto.");
  }
  if (typeof input.variant !== "string" || !input.variant.trim() ||
      input.variant !== input.variant.trim()) {
    throw new TypeError("La variante BCP-47 exacta es obligatoria.");
  }
  const allowedVariants =
    TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[snapshot.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
  if (!Array.isArray(allowedVariants) || !allowedVariants.includes(input.variant)) {
    throw new RangeError("La variante no pertenece al catálogo exacto 30/97 del idioma.");
  }

  const events = new Map<string, NarrativeEventCandidate>();
  for (const event of report.eventCandidates) {
    if (!event || typeof event !== "object") throw new TypeError("Candidato de evento mal formado.");
    canonicalId(event.id, "event.id");
    if (events.has(event.id)) throw new TypeError("ID de evento duplicado: " + event.id);
    if (!exactEvidence(event.evidence, snapshot)) {
      throw new RangeError("La evidencia del evento " + event.id + " no coincide con el snapshot exacto.");
    }
    events.set(event.id, event);
  }

  const requestIds = new Set<string>();
  const semanticPairs = new Set<string>();
  const results = input.pairs.map(pair => {
    if (!pair || typeof pair !== "object") throw new TypeError("Solicitud de relación mal formada.");
    canonicalId(pair.id, "pair.id");
    canonicalId(pair.sourceEventId, "pair.sourceEventId");
    canonicalId(pair.targetEventId, "pair.targetEventId");
    if (requestIds.has(pair.id)) throw new TypeError("ID de solicitud de relación duplicado: " + pair.id);
    requestIds.add(pair.id);
    if (!NARRATIVE_NEURAL_RELATION_TASKS.includes(pair.task) ||
        pair.sourceEventId === pair.targetEventId) {
      throw new TypeError("La tarea o la dirección del par de eventos no es válida.");
    }
    const semanticKey = JSON.stringify([pair.task, pair.sourceEventId, pair.targetEventId]);
    if (semanticPairs.has(semanticKey)) throw new TypeError("Par de eventos duplicado para la misma tarea.");
    semanticPairs.add(semanticKey);
    const source = events.get(pair.sourceEventId);
    const target = events.get(pair.targetEventId);
    if (!source || !target) throw new RangeError("El par referencia un evento ausente del informe.");
    const sourceEvidence = Object.freeze({ ...source.evidence });
    const targetEvidence = Object.freeze({ ...target.evidence });
    const prediction = input.engine.predict(
      pair.task, sourceEvidence.excerpt, targetEvidence.excerpt, snapshot.language, input.variant
    );
    return Object.freeze({
      id: pair.id,
      task: pair.task,
      sourceEventId: pair.sourceEventId,
      targetEventId: pair.targetEventId,
      sourceEvidence,
      targetEvidence,
      prediction,
      status: prediction.abstained ? "insufficient-evidence" as const : "candidate" as const
    });
  });

  return Object.freeze({
    version: NARRATIVE_NEURAL_RELATION_PAIR_EVIDENCE_ADAPTER_VERSION,
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language,
    variant: input.variant,
    modelVersion: "relation-" + input.engine.exportArtifact().version,
    pairCount: results.length,
    abstainedCount: results.filter(result => result.prediction.abstained).length,
    productionEligible: false as const,
    results: Object.freeze(results),
    limitations: Object.freeze([
      "El adaptador clasifica pares explícitos de eventos ya propuestos; no extrae eventos ni decide qué pares comparar.",
      "La dirección origen/destino procede de la solicitud y no se infiere automáticamente.",
      "Las relaciones y confianzas son candidatas; no confirman causalidad, cronología ni coherencia canónica.",
      "La falta de entrenamiento para la variante exacta produce abstención.",
      "La salida no modifica la cronología, memoria, identidad ni el texto original."
    ])
  });
}
