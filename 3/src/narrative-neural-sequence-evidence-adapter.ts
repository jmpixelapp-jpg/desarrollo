import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralSequenceState } from "./narrative-neural-sequence-engine.js";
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


export interface NarrativeNeuralSequenceContextReport extends NarrativeNeuralSequenceEvidenceReport {
  readonly state: NarrativeNeuralSequenceState;
}

/**
 * Analiza spans en orden narrativo y propaga el estado recurrente. El estado
 * devuelto puede pasarse al siguiente capítulo/documento con el mismo checkpoint.
 */
export function classifyNarrativeEvidenceWithSequenceContext(input:{
  readonly snapshot:DocumentSnapshot;
  readonly engine:NarrativeNeuralSequenceEngine;
  readonly units:readonly NarrativeNeuralSequenceEvidenceUnit[];
  readonly initialState?:NarrativeNeuralSequenceState;
  readonly continuityId:string;
  readonly threshold?:number;
}):NarrativeNeuralSequenceContextReport{
  if(!input||!input.snapshot||!(input.engine instanceof NarrativeNeuralSequenceEngine)||
    !Array.isArray(input.units)||input.units.length>20000)
    throw new TypeError("Se requieren snapshot, motor secuencial propio y unidades acotadas.");
  const snapshot=input.snapshot;
  if(typeof snapshot.text!=="string"||snapshot.text.length>2000000||
    !snapshot.projectId.trim()||!snapshot.documentId.trim()||
    !Number.isSafeInteger(snapshot.revision)||snapshot.revision<0||snapshot.language==="und")
    throw new RangeError("Snapshot inválido.");
  const threshold=input.threshold??0.55;
  if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw new RangeError("Umbral fuera de rango.");
  if(typeof input.continuityId!=="string"||!input.continuityId.trim()||input.continuityId!==input.continuityId.trim()||input.continuityId.length>256)
    throw new TypeError("continuityId debe identificar una historia de forma canónica.");
  let state=input.initialState??input.engine.createInitialState(input.continuityId);
  if(state.continuityId!==input.continuityId)throw new RangeError("El estado recurrente pertenece a otra historia.");
  const ids=new Set<string>();
  let previousStart=-1;
  const results=input.units.map(unit=>{
    if(!unit||!unit.unitId||unit.unitId!==unit.unitId.trim()||ids.has(unit.unitId))
      throw new TypeError("unitId vacío o duplicado.");
    ids.add(unit.unitId);
    if(!exactEvidence(unit.evidence,snapshot))throw new RangeError("Evidencia fuera del snapshot exacto.");
    if(unit.evidence.start<previousStart)throw new RangeError("Las unidades deben llegar en orden narrativo ascendente.");
    previousStart=unit.evidence.start;
    const evidence=Object.freeze({...unit.evidence});
    const output=input.engine.predictWithState(unit.task,evidence.excerpt,state,threshold);
    state=output.state;
    return Object.freeze({unitId:unit.unitId,task:unit.task,evidence,prediction:output.prediction,
      status:output.prediction.abstained?"insufficient-evidence" as const:"candidate" as const});
  });
  if (input.units.length === 0) state = input.engine.advanceState(snapshot.text, state);
  return Object.freeze({
    version:"0.1.0",projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    modelVersion:"sequence-"+input.engine.exportArtifact().version,candidateCount:results.length,
    abstainedCount:results.filter(item=>item.prediction.abstained).length,
    productionEligible:false as const,results:Object.freeze(results),state,
    limitations:Object.freeze([
      "El estado recurrente se propaga entre spans y puede continuarse entre capítulos mediante el mismo checkpoint.",
      "El estado es una representación numérica opaca, no memoria semántica explícita ni un registro de hechos.",
      "La propagación de estado entre capítulos aún requiere entrenamiento y evaluación específicos con secuencias narrativas completas.",
      "Las salidas siguen siendo candidatas y no modifican identidad, cronología, causalidad ni canon."
    ])
  });
}


export interface NarrativeNeuralSequenceProjectDocument {
  readonly sequenceIndex: number;
  readonly snapshot: DocumentSnapshot;
  readonly units: readonly NarrativeNeuralSequenceEvidenceUnit[];
}

export interface NarrativeNeuralSequenceProjectContextReport {
  readonly version: "0.1.0";
  readonly projectId: string;
  readonly continuityId: string;
  readonly documentCount: number;
  readonly candidateCount: number;
  readonly abstainedCount: number;
  readonly productionEligible: false;
  readonly documents: readonly NarrativeNeuralSequenceContextReport[];
  readonly state: NarrativeNeuralSequenceState;
  readonly limitations: readonly string[];
}

/**
 * Executes the eight-head recurrent classifier over an ordered multi-document
 * narrative, carrying one checkpoint-bound state across chapters. Each
 * document is independently evidence-checked; no result is promoted to fact.
 */
export function classifyNarrativeProjectWithSequenceContext(input: {
  readonly engine: NarrativeNeuralSequenceEngine;
  readonly continuityId: string;
  readonly documents: readonly NarrativeNeuralSequenceProjectDocument[];
  readonly initialState?: NarrativeNeuralSequenceState;
  readonly threshold?: number;
}): NarrativeNeuralSequenceProjectContextReport {
  if (!input || !(input.engine instanceof NarrativeNeuralSequenceEngine) ||
      !Array.isArray(input.documents) || input.documents.length === 0 || input.documents.length > 10000) {
    throw new TypeError("Se requieren motor secuencial y documentos narrativos ordenados.");
  }
  if (typeof input.continuityId !== "string" || !input.continuityId.trim() ||
      input.continuityId !== input.continuityId.trim() || input.continuityId.length > 256) {
    throw new TypeError("continuityId debe identificar una historia de forma canónica.");
  }
  let state = input.initialState ?? input.engine.createInitialState(input.continuityId);
  if (state.continuityId !== input.continuityId) throw new RangeError("El estado recurrente pertenece a otra historia.");
  const firstProjectId = input.documents[0]?.snapshot?.projectId;
  if (typeof firstProjectId !== "string" || !firstProjectId.trim()) throw new TypeError("projectId ausente.");
  const documentIds = new Set<string>();
  let previousSequenceIndex = -1;
  const reports = input.documents.map(document => {
    if (!document || !Number.isSafeInteger(document.sequenceIndex) ||
        document.sequenceIndex < 0 || document.sequenceIndex <= previousSequenceIndex) {
      throw new RangeError("Los documentos deben tener índices secuenciales enteros y estrictamente ascendentes.");
    }
    previousSequenceIndex = document.sequenceIndex;
    if (!document.snapshot || document.snapshot.projectId !== firstProjectId ||
        typeof document.snapshot.documentId !== "string" || !document.snapshot.documentId.trim() ||
        documentIds.has(document.snapshot.documentId)) {
      throw new RangeError("Los documentos deben pertenecer al mismo proyecto y tener IDs únicos.");
    }
    documentIds.add(document.snapshot.documentId);
    const report = classifyNarrativeEvidenceWithSequenceContext({
      snapshot: document.snapshot,
      engine: input.engine,
      units: document.units,
      initialState: state,
      continuityId: input.continuityId,
      ...(input.threshold === undefined ? {} : { threshold: input.threshold })
    });
    state = report.state;
    return report;
  });
  return Object.freeze({
    version: "0.1.0",
    projectId: firstProjectId,
    continuityId: input.continuityId,
    documentCount: reports.length,
    candidateCount: reports.reduce((sum, report) => sum + report.candidateCount, 0),
    abstainedCount: reports.reduce((sum, report) => sum + report.abstainedCount, 0),
    productionEligible: false as const,
    documents: Object.freeze(reports),
    state,
    limitations: Object.freeze([
      "La continuidad se propaga entre documentos en el orden explícito suministrado; el adaptador no infiere el orden editorial.",
      "El estado recurrente es una representación numérica opaca, no una memoria semántica validada ni un registro de hechos.",
      "Los analizadores existentes proponen las unidades de evidencia; la RNN las clasifica y no sustituye su extracción.",
      "Las salidas permanecen como candidatas y no modifican personajes, cronología, causalidad ni canon."
    ])
  });
}
