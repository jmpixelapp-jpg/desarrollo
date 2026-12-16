import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { analyzeNarrativeSignals, type NarrativeSignalReport } from "./narrative-signal-analysis.js";
import {
  NarrativeNeuralRelationPairEngine,
  NARRATIVE_NEURAL_RELATION_TASKS,
  NARRATIVE_NEURAL_RELATION_MODEL_VERSION,
  NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL,
  type NarrativeNeuralRelationPrediction
} from "./narrative-neural-relation-pair-engine.js";
import type { NarrativeNeuralRelationTask } from "./narrative-neural-relation-pair-adapter.js";

export interface NarrativeNeuralRelationEvidenceResult {
  readonly id: string;
  readonly task: NarrativeNeuralRelationTask;
  readonly sourceEventId: string;
  readonly targetEventId: string;
  readonly sourceEvidence: TextEvidence;
  readonly targetEvidence: TextEvidence;
  readonly prediction: NarrativeNeuralRelationPrediction;
}
function abstainedRelationPrediction(task: NarrativeNeuralRelationTask): NarrativeNeuralRelationPrediction {
  return Object.freeze({
    task, label: "", confidence: 0, alternatives: Object.freeze([]),
    abstained: true, relationPresent: null,
    modelVersion: NARRATIVE_NEURAL_RELATION_MODEL_VERSION
  });
}

export interface NarrativeNeuralRelationEvidenceReport {
  readonly version: "0.1.0";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: string;
  readonly variant: string;
  readonly modelVersion: string;
  readonly sourceEventCount: number;
  readonly candidateCount: number;
  readonly abstainedCount: number;
  readonly nonRelationCount: number;
  readonly productionEligible: false;
  readonly results: readonly NarrativeNeuralRelationEvidenceResult[];
  readonly limitations: readonly string[];
}

function exactEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot): boolean {
  return evidence.projectId === snapshot.projectId &&
    evidence.documentId === snapshot.documentId &&
    evidence.revision === snapshot.revision &&
    Number.isSafeInteger(evidence.start) && Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start &&
    evidence.end <= snapshot.text.length &&
    snapshot.text.slice(evidence.start, evidence.end) === evidence.excerpt;
}

/**
 * Applies the directed pair model only to affirmative event candidates already
 * extracted from this exact document revision. It never promotes a prediction
 * to a fact and never invents event spans or silently assumes chronology.
 */
export function classifyNarrativeEventRelationsWithNeuralEngine(input: {
  readonly snapshot: DocumentSnapshot;
  readonly signalReport: NarrativeSignalReport;
  readonly variant: string;
  readonly engine: NarrativeNeuralRelationPairEngine;
  readonly maximumEvents?: number;
}): NarrativeNeuralRelationEvidenceReport {
  if (!input || !input.snapshot ||
      !(input.engine instanceof NarrativeNeuralRelationPairEngine) ||
      !input.signalReport || !Array.isArray(input.signalReport.eventCandidates)) {
    throw new TypeError("Se requieren snapshot, informe de eventos y motor relacional.");
  }
  const snapshot = input.snapshot;
  const report = input.signalReport;
  if (typeof snapshot.text !== "string" || !snapshot.text.trim() ||
      typeof snapshot.projectId !== "string" || !snapshot.projectId.trim() ||
      typeof snapshot.documentId !== "string" || !snapshot.documentId.trim() ||
      typeof snapshot.language !== "string" || !snapshot.language.trim() ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      snapshot.language === "und" ||
      report.projectId !== snapshot.projectId ||
      report.documentId !== snapshot.documentId ||
      report.revision !== snapshot.revision ||
      report.language !== snapshot.language) {
    throw new RangeError("El informe de eventos no pertenece al snapshot documental exacto.");
  }
  if (typeof input.variant !== "string" || !input.variant.trim() ||
      input.variant !== input.variant.trim()) {
    throw new TypeError("La variante BCP-47 exacta es obligatoria.");
  }
  const maximumEvents = input.maximumEvents ?? 64;
  if (!Number.isSafeInteger(maximumEvents) || maximumEvents < 2 || maximumEvents > 64) {
    throw new RangeError("maximumEvents debe estar entre 2 y 64.");
  }

  // Exclude ambiguous, modal, hypothetical, and interrogative events. The
  // lexical signal layer cannot establish their asserted status reliably.
  const events = report.eventCandidates.filter(event => event.status === "candidate");
  if (events.length > maximumEvents) {
    throw new RangeError("Hay más eventos afirmativos que el límite explícito; no se truncará silenciosamente.");
  }
  const ids = new Set<string>();
  for (const event of events) {
    if (!event.id || ids.has(event.id) || !Number.isSafeInteger(event.sentenceIndex) ||
        !exactEvidence(event.evidence, snapshot)) {
      throw new RangeError("Un evento tiene identidad duplicada o evidencia ajena al snapshot.");
    }
    ids.add(event.id);
  }

  const artifact = input.engine.exportArtifact();
  const localeKey = snapshot.language + "/" + input.variant;
  const results: NarrativeNeuralRelationEvidenceResult[] = [];
  for (const source of events) {
    for (const target of events) {
      if (source.id === target.id) continue;
      for (const task of NARRATIVE_NEURAL_RELATION_TASKS) {
        // Repeated identical event wording can identify distinct occurrences in
        // a document, but the current pair encoder has no occurrence-position
        // input. Abstain rather than crash or fabricate a directional relation.
        const localeLabels = artifact.taskLocaleLabels[task]?.[localeKey] ?? [];
        // A closed softmax without an explicit negative class cannot reject an
        // unrelated pair. At document inference, abstain instead of turning
        // forced argmax labels into apparent narrative relations.
        const prediction = source.evidence.excerpt === target.evidence.excerpt ||
          !localeLabels.includes(NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL)
          ? abstainedRelationPrediction(task)
          : input.engine.predict(
            task, source.evidence.excerpt, target.evidence.excerpt,
            snapshot.language, input.variant
          );
        results.push(Object.freeze({
          id: task + ":" + source.id + "->" + target.id,
          task,
          sourceEventId: source.id,
          targetEventId: target.id,
          sourceEvidence: Object.freeze({ ...source.evidence }),
          targetEvidence: Object.freeze({ ...target.evidence }),
          prediction
        }));
      }
    }
  }
  return Object.freeze({
    version: "0.1.0",
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language,
    variant: input.variant,
    modelVersion: "relation-" + NARRATIVE_NEURAL_RELATION_MODEL_VERSION,
    sourceEventCount: events.length,
    candidateCount: results.length,
    abstainedCount: results.filter(result => result.prediction.abstained).length,
    nonRelationCount: results.filter(result => result.prediction.relationPresent === false).length,
    productionEligible: false as const,
    results: Object.freeze(results),
    limitations: Object.freeze([
      "Solo se procesan eventos afirmativos ya propuestos por el analizador de señales; no se extraen eventos nuevos.",
      "Se evalúan ambas direcciones entre cada par; el orden textual no se interpreta como cronología.",
      "Dos eventos con el mismo texto de evidencia se abstienen hasta que el encoder incorpore identidad/posición de ocurrencia.",
      "Las relaciones son hipótesis experimentales, no hechos narrativos ni cambios de canon.",
      "La falta de cabeza o de cobertura exacta idioma/variante produce abstención.",
      "La clase no-relation solo permite rechazar pares si está presente y bien aprendida; sin ejemplos negativos anotados, la cabeza cerrada fuerza una etiqueta de relación.",
      "nonRelationCount cuenta predicciones explícitas no-relation; abstainedCount solo cuenta falta de cobertura o cabeza.",
      "La capa de señales puede omitir eventos y confundir predicados; su cobertura no equivale a comprensión semántica."
    ])
  });
}

/** Runs signal extraction and neural relation inference as one explicit document-level operation. */
export function analyzeNarrativeDocumentRelationsWithNeuralEngine(input: {
  readonly requestId: string;
  readonly snapshot: DocumentSnapshot;
  readonly variant: string;
  readonly engine: NarrativeNeuralRelationPairEngine;
  readonly maximumEvents?: number;
}): NarrativeNeuralRelationEvidenceReport {
  if (!input || typeof input.requestId !== "string" || !input.requestId.trim()) {
    throw new TypeError("requestId canónico obligatorio.");
  }
  const signalReport = analyzeNarrativeSignals({
    requestId: input.requestId,
    snapshot: input.snapshot
  });
  return classifyNarrativeEventRelationsWithNeuralEngine({
    snapshot: input.snapshot,
    signalReport,
    variant: input.variant,
    engine: input.engine,
    ...(input.maximumEvents === undefined ? {} : { maximumEvents: input.maximumEvents })
  });
}
