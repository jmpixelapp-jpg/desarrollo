import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import {
  NarrativeNeuralEngine,
  NARRATIVE_NEURAL_ENGINE_VERSION,
  type NarrativeNeuralPrediction,
  type NarrativeNeuralTask
} from "./narrative-neural-engine.js";

export const NARRATIVE_NEURAL_EVIDENCE_ADAPTER_VERSION = "0.1.0" as const;

export interface NarrativeNeuralEvidenceUnit {
  readonly unitId: string;
  readonly task: NarrativeNeuralTask;
  readonly evidence: TextEvidence;
}
export interface NarrativeNeuralEvidenceResult {
  readonly unitId: string;
  readonly task: NarrativeNeuralTask;
  readonly evidence: TextEvidence;
  readonly prediction: NarrativeNeuralPrediction;
  readonly status: "candidate" | "insufficient-evidence";
}
export interface NarrativeNeuralEvidenceReport {
  readonly version: typeof NARRATIVE_NEURAL_EVIDENCE_ADAPTER_VERSION;
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly modelVersion: string;
  readonly languageSupported: boolean;
  readonly variantSupported: boolean;
  readonly candidateCount: number;
  readonly abstainedCount: number;
  readonly productionEligible: false;
  readonly results: readonly NarrativeNeuralEvidenceResult[];
  readonly limitations: readonly string[];
}

function validEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot): boolean {
  return !!evidence && evidence.projectId === snapshot.projectId &&
    evidence.documentId === snapshot.documentId && evidence.revision === snapshot.revision &&
    Number.isSafeInteger(evidence.start) && Number.isSafeInteger(evidence.end) &&
    evidence.start >= 0 && evidence.end > evidence.start &&
    evidence.end <= snapshot.text.length &&
    snapshot.text.slice(evidence.start, evidence.end) === evidence.excerpt;
}

/**
 * Applies a trained project-owned neural classifier to evidence spans already
 * proposed by COMPRENSIÓN-30 analyzers. It never creates spans, confirms facts,
 * changes the manuscript, or promotes candidate evidence to production truth.
 */
export function classifyNarrativeEvidenceWithNeuralEngine(input: {
  readonly snapshot: DocumentSnapshot;
  readonly engine: NarrativeNeuralEngine;
  readonly units: readonly NarrativeNeuralEvidenceUnit[];
  readonly threshold?: number;
}): NarrativeNeuralEvidenceReport {
  if (!input || !input.snapshot || !(input.engine instanceof NarrativeNeuralEngine) ||
      !Array.isArray(input.units) || input.units.length > 20_000) {
    throw new TypeError("Se requieren snapshot, motor neuronal propio y unidades de evidencia acotadas.");
  }
  const snapshot = input.snapshot;
  if (typeof snapshot.text !== "string" || snapshot.text.length > 2_000_000 ||
      !snapshot.projectId.trim() || !snapshot.documentId.trim() ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 || snapshot.language === "und") {
    throw new RangeError("El snapshot debe ser íntegro y pertenecer a un idioma objetivo.");
  }
  const threshold = input.threshold ?? 0.55;
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new RangeError("threshold debe estar entre 0 y 1.");
  }
  const languageSupported = input.engine.supportsLanguage(snapshot.language);
  const variantSupported = !!snapshot.variantTag && input.engine.supportsVariant(snapshot.variantTag);
  const ids = new Set<string>();
  const results = input.units.map(unit => {
    if (!unit || typeof unit.unitId !== "string" || !unit.unitId.trim() ||
        unit.unitId !== unit.unitId.trim() || ids.has(unit.unitId)) {
      throw new TypeError("unitId debe ser canónico y único.");
    }
    ids.add(unit.unitId);
    if (!validEvidence(unit.evidence, snapshot)) {
      throw new RangeError("La evidencia de " + unit.unitId + " no coincide con el snapshot exacto.");
    }
    const evidence = Object.freeze({ ...unit.evidence });
    const prediction = languageSupported && variantSupported
      ? input.engine.predictForDocument(unit.task, evidence.excerpt, snapshot.language, snapshot.variantTag, threshold)
      : Object.freeze({
          task: unit.task, label: "", confidence: 0, alternatives: [],
          modelVersion: NARRATIVE_NEURAL_ENGINE_VERSION, abstained: true
        });
    return Object.freeze({
      unitId: unit.unitId, task: unit.task, evidence, prediction,
      status: prediction.abstained ? "insufficient-evidence" as const : "candidate" as const
    });
  });
  return Object.freeze({
    version: NARRATIVE_NEURAL_EVIDENCE_ADAPTER_VERSION,
    projectId: snapshot.projectId, documentId: snapshot.documentId, revision: snapshot.revision,
    modelVersion: NARRATIVE_NEURAL_ENGINE_VERSION, languageSupported, variantSupported,
    candidateCount: results.filter(result => result.status === "candidate").length,
    abstainedCount: results.filter(result => result.prediction.abstained).length,
    productionEligible: false as const, results: Object.freeze(results),
    limitations: Object.freeze([
      "El adaptador clasifica spans propuestos por analizadores existentes; no realiza extracción neuronal de spans.",
      "Las etiquetas y confianzas son candidatas, no hechos confirmados ni adjudicación gold.",
      "La validez depende de la distribución, idioma, variante y procedencia del entrenamiento.",
      "Si el idioma base o el tag exacto de variante no aparece en la partición de entrenamiento, todas las unidades se abstienen automáticamente.",
      "El adaptador no altera texto, canon, cronología, memoria ni identidad de personajes.",
      "No demuestra comprensión integral ni cobertura de los 30 idiomas y 97 variantes."
    ])
  });
}
