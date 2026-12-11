import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS } from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralSequenceMemoryState, NarrativeNeuralSequencePrediction } from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeNeuralSequenceEvidenceUnit {
  readonly unitId: string;
  readonly task: NarrativeNeuralTask;
  readonly evidence: TextEvidence;
}
export interface NarrativeNeuralSequenceEvidenceReport {
  readonly version: "0.1.0";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly modelVersion: string;
  readonly candidateCount: number;
  readonly abstainedCount: number;
  readonly productionEligible: false;
  readonly results: readonly {
    readonly unitId: string;
    readonly task: NarrativeNeuralTask;
    readonly evidence: TextEvidence;
    readonly prediction: ReturnType<NarrativeNeuralSequenceEngine["predict"]>;
    readonly status: "candidate" | "insufficient-evidence";
  }[];
  readonly limitations: readonly string[];
}
function exactEvidence(evidence: TextEvidence, snapshot: DocumentSnapshot): boolean {
  return evidence.projectId===snapshot.projectId&&evidence.documentId===snapshot.documentId&&
    evidence.revision===snapshot.revision&&Number.isSafeInteger(evidence.start)&&Number.isSafeInteger(evidence.end)&&
    evidence.start>=0&&evidence.end>evidence.start&&evidence.end<=snapshot.text.length&&
    snapshot.text.slice(evidence.start,evidence.end)===evidence.excerpt;
}
/** Clasifica spans propuestos por analizadores; no extrae hechos ni confirma canon. */
export function classifyNarrativeEvidenceWithSequenceEngine(input:{
  readonly snapshot:DocumentSnapshot;
  readonly engine:NarrativeNeuralSequenceEngine;
  readonly units:readonly NarrativeNeuralSequenceEvidenceUnit[];
  readonly threshold?:number;
}):NarrativeNeuralSequenceEvidenceReport{
  if(!input||!input.snapshot||!(input.engine instanceof NarrativeNeuralSequenceEngine)||!Array.isArray(input.units)||input.units.length>20000)
    throw new TypeError("Se requieren snapshot, motor secuencial propio y unidades acotadas.");
  const s=input.snapshot;
  if(typeof s.text!=="string"||s.text.length>2000000||!s.projectId.trim()||!s.documentId.trim()||
    !Number.isSafeInteger(s.revision)||s.revision<0||s.language==="und") throw new RangeError("Snapshot inválido.");
  const threshold=input.threshold??0.55;
  if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw new RangeError("Umbral fuera de rango.");
  const ids=new Set<string>();
  const results=input.units.map(unit=>{
    if(!unit||!unit.unitId||unit.unitId!==unit.unitId.trim()||ids.has(unit.unitId))throw new TypeError("unitId vacío o duplicado.");
    ids.add(unit.unitId);
    if(!exactEvidence(unit.evidence,s))throw new RangeError("Evidencia fuera del snapshot exacto.");
    const evidence=Object.freeze({...unit.evidence});
    const prediction=input.engine.predict(unit.task,evidence.excerpt,threshold);
    return Object.freeze({unitId:unit.unitId,task:unit.task,evidence,prediction,status:prediction.abstained?"insufficient-evidence" as const:"candidate" as const});
  });
  return Object.freeze({
    version:"0.1.0",projectId:s.projectId,documentId:s.documentId,revision:s.revision,
    modelVersion:"sequence-"+input.engine.exportArtifact().version,candidateCount:results.length,
    abstainedCount:results.filter(x=>x.prediction.abstained).length,productionEligible:false as const,
    results:Object.freeze(results),
    limitations:Object.freeze([
      "El RNN clasifica evidencia ya propuesta; no extrae spans ni entidades desde el documento.",
      "La memoria recurrente se limita a la ventana maxTokens del checkpoint.",
      "Las salidas son candidatas y no modifican texto, canon, identidad o cronología.",
      "El modelo solo está validado en las distribuciones e idiomas presentes en su entrenamiento."
    ])
  });
}

export interface NarrativeNeuralDocumentPredictionReport {
  readonly version: "0.2.0";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly language: string;
  readonly variant: string;
  readonly modelVersion: string;
  readonly predictions: Readonly<Record<NarrativeNeuralTask, NarrativeNeuralSequencePrediction>>;
  readonly memoryState?: NarrativeNeuralSequenceMemoryState;
  readonly abstainedCount: number;
  readonly productionEligible: false;
  readonly limitations: readonly string[];
}

/**
 * Ejecuta las ocho cabezas neuronales sobre el documento completo en una sola
 * pasada recurrente. La variante se exige explícitamente: nunca se infiere
 * a partir del idioma base. El estado devuelto puede continuar al capítulo siguiente.
 */
export function classifyNarrativeDocumentWithSequenceEngine(input: {
  readonly snapshot: DocumentSnapshot;
  readonly variant: string;
  readonly engine: NarrativeNeuralSequenceEngine;
  readonly previousState?: NarrativeNeuralSequenceMemoryState;
  /** Stable identifier shared only by chapters of the same narrative work. */
  readonly continuityId?: string;
  readonly threshold?: number;
}): NarrativeNeuralDocumentPredictionReport {
  if (!input || !input.snapshot || !(input.engine instanceof NarrativeNeuralSequenceEngine)) {
    throw new TypeError("Se requieren snapshot y motor secuencial propio.");
  }
  const snapshot = input.snapshot;
  if (typeof snapshot.text !== "string" || !snapshot.text.trim() ||
      snapshot.text.length > NARRATIVE_NEURAL_SEQUENCE_MAX_DOCUMENT_CHARS ||
      !snapshot.projectId.trim() || !snapshot.documentId.trim() ||
      !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0 ||
      snapshot.language === "und") {
    throw new RangeError("Snapshot narrativo vacío, inválido o superior al límite neuronal.");
  }
  if (typeof input.variant !== "string" || !input.variant.trim() || input.variant !== input.variant.trim()) {
    throw new TypeError("La variante BCP-47 exacta es obligatoria; no se infiere.");
  }
  const threshold = input.threshold ?? 0.55;
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new RangeError("Umbral fuera de rango.");
  }
  if (input.continuityId !== undefined &&
      (typeof input.continuityId !== "string" || input.continuityId.length === 0 ||
       input.continuityId.trim() !== input.continuityId || input.continuityId.length > 400)) {
    throw new TypeError("continuityId debe identificar una obra narrativa de forma estable.");
  }
  if (input.previousState && input.continuityId === undefined) {
    throw new TypeError("La memoria entre documentos requiere continuityId explícito.");
  }
  // Namespace the caller's work key by project so state cannot cross projects.
  const continuityScope = input.continuityId === undefined
    ? undefined
    : snapshot.projectId + "::" + input.continuityId;
  const batch = input.engine.predictAllForDocument(
    snapshot.text, snapshot.language, input.variant, threshold, input.previousState, continuityScope
  );
  const predictions = batch.predictions;
  return Object.freeze({
    version: "0.2.0",
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    language: snapshot.language,
    variant: input.variant,
    modelVersion: "sequence-" + input.engine.exportArtifact().version,
    predictions,
    ...(batch.memoryState ? { memoryState: batch.memoryState } : {}),
    abstainedCount: Object.values(predictions).filter(prediction => prediction.abstained).length,
    productionEligible: false as const,
    limitations: Object.freeze([
      "La inferencia clasifica el documento completo; no sustituye los extractores de entidades, eventos ni spans.",
      "Las ocho cabezas comparten una única pasada recurrente y el estado puede continuar entre capítulos.",
      "La memoria entre documentos exige un continuityId estable; el ámbito se aísla por proyecto y no se infiere del idioma.",
      "La variante debe declararse explícitamente y la falta de entrenamiento exacto produce abstención.",
      "Las salidas son candidatas experimentales; no modifican canon, identidad, cronología ni texto original."
    ])
  });
}
