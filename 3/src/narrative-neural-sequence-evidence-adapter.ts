import type { DocumentSnapshot, TextEvidence } from "./contracts.js";
import {
  NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_VERSION,
  type NarrativeNeuralSequenceMemoryState
} from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralTask } from "./narrative-neural-engine.js";

export interface NarrativeNeuralSequenceEvidenceUnit {
  readonly unitId: string;
  readonly task: NarrativeNeuralTask;
  readonly evidence: TextEvidence;
}
export interface NarrativeNeuralSequenceEvidenceReport {
  readonly version: "0.2.0";
  readonly projectId: string;
  readonly documentId: string;
  readonly revision: number;
  readonly modelVersion: string;
  readonly languageSupported: boolean;
  readonly variantSupported: boolean;
  readonly modelTrainingExamples: number;
  readonly modelProvenanceCounts: Readonly<Record<string, number>>;
  readonly nextMemoryState?: NarrativeNeuralSequenceMemoryState;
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
/** Clasifica spans propuestos; conserva la evidencia exacta y permite continuidad recurrente entre capítulos. */
export function classifyNarrativeEvidenceWithSequenceEngine(input:{
  readonly snapshot:DocumentSnapshot;
  readonly engine:NarrativeNeuralSequenceEngine;
  readonly units:readonly NarrativeNeuralSequenceEvidenceUnit[];
  readonly threshold?:number;
  readonly memoryState?:NarrativeNeuralSequenceMemoryState;
}):NarrativeNeuralSequenceEvidenceReport{
  if(!input||!input.snapshot||!(input.engine instanceof NarrativeNeuralSequenceEngine)||!Array.isArray(input.units)||input.units.length>20000)
    throw new TypeError("Se requieren snapshot, motor secuencial propio y unidades acotadas.");
  const s=input.snapshot;
  if(typeof s.text!=="string"||s.text.length>262144||!s.projectId.trim()||!s.documentId.trim()||
    !Number.isSafeInteger(s.revision)||s.revision<0||s.language==="und")throw new RangeError("Snapshot inválido.");
  const threshold=input.threshold??0.55;
  if(!Number.isFinite(threshold)||threshold<0||threshold>1)throw new RangeError("Umbral fuera de rango.");
  const languageVariantSupported=!!s.variantTag&&input.engine.supportsLanguageVariant(s.language,s.variantTag);
  const languageSupported=languageVariantSupported;
  const variantSupported=languageVariantSupported;
  const nextMemoryState=languageSupported&&variantSupported
    ? input.engine.advanceMemory(s.text,s.language,s.variantTag!,input.memoryState) : undefined;
  const ids=new Set<string>();
  const ordered=input.units.map(unit=>{
    if(!unit||!unit.unitId||unit.unitId!==unit.unitId.trim()||ids.has(unit.unitId))throw new TypeError("unitId vacío o duplicado.");
    ids.add(unit.unitId);
    if(!exactEvidence(unit.evidence,s))throw new RangeError("Evidencia fuera del snapshot exacto.");
    return unit;
  }).sort((a,b)=>a.evidence.end-b.evidence.end||a.evidence.start-b.evidence.start||a.unitId.localeCompare(b.unitId));
  let prefixState=input.memoryState;
  let processedEnd=0;
  const resultsById=new Map<string,NarrativeNeuralSequenceEvidenceReport["results"][number]>();
  for(const unit of ordered){
    const evidence=Object.freeze({...unit.evidence});
    if(languageSupported&&variantSupported){
      const segment=s.text.slice(processedEnd,evidence.end);
      prefixState=input.engine.advanceMemorySegment(segment,s.language,s.variantTag!,prefixState);
      processedEnd=evidence.end;
    }
    const prediction=languageSupported&&variantSupported&&prefixState
      ? input.engine.predictFromMemoryState(unit.task,prefixState,threshold)
      : Object.freeze({task:unit.task,label:"",confidence:0,alternatives:Object.freeze([]),
          modelVersion:NARRATIVE_NEURAL_SEQUENCE_VERSION,abstained:true});
    resultsById.set(unit.unitId,Object.freeze({unitId:unit.unitId,task:unit.task,evidence,prediction,
      status:prediction.abstained?"insufficient-evidence" as const:"candidate" as const}));
  }
  const results=input.units.map(unit=>resultsById.get(unit.unitId)!);
  const artifact=input.engine.exportArtifact();
  return Object.freeze({
    version:"0.2.0",projectId:s.projectId,documentId:s.documentId,revision:s.revision,
    modelVersion:"sequence-"+artifact.version,languageSupported,variantSupported,
    modelTrainingExamples:artifact.training.examplesSeen,modelProvenanceCounts:artifact.training.provenanceCounts,
    ...(nextMemoryState?{nextMemoryState}:{}),candidateCount:results.length,
    abstainedCount:results.filter(x=>x.prediction.abstained).length,productionEligible:false as const,
    results:Object.freeze(results),
    limitations:Object.freeze([
      "El RNN clasifica evidencia ya propuesta; no extrae spans ni entidades desde el documento.",
      "El estado recurrente devuelto debe persistirse y pasarse al capítulo siguiente; el motor no dispone de almacenamiento persistente propio.",
      "Las salidas son candidatas y no modifican texto, canon, identidad o cronología.",
      "El modelo solo se aplica cuando el idioma base y el tag exacto de variante aparecen en su entrenamiento; de lo contrario se abstiene."
    ])
  });
}
