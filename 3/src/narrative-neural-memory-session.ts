import type { DocumentSnapshot } from "./contracts.js";
import {
  selectNarrativeNeuralSequenceEngineForDocument,
  NarrativeNeuralSequenceEngine,
  type NarrativeNeuralSequenceMemoryState
} from "./narrative-neural-sequence-engine.js";
import {
  understandMultilingualDocument,
  type MultilingualDocumentUnderstandingOptions,
  type MultilingualDocumentUnderstandingReport
} from "./multilingual-document-understanding.js";

export interface NarrativeNeuralMemoryKey {
  readonly projectId:string;
  readonly narrativeId:string;
  readonly modelVersion:string;
  readonly language:string;
  readonly variant:string;
}
export interface NarrativeNeuralSequenceMemoryRepository {
  load(key:NarrativeNeuralMemoryKey):Promise<NarrativeNeuralSequenceMemoryState|undefined>;
  save(key:NarrativeNeuralMemoryKey,state:NarrativeNeuralSequenceMemoryState,expectedState?:NarrativeNeuralSequenceMemoryState):Promise<void>;
  delete(key:NarrativeNeuralMemoryKey,expectedState?:NarrativeNeuralSequenceMemoryState):Promise<void>;
}
function keyOf(key:NarrativeNeuralMemoryKey):string{
  for(const [name,value] of Object.entries(key)){
    if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256)throw new TypeError(name+" de memoria narrativa inválido.");
  }
  return [key.projectId,key.narrativeId,key.modelVersion,key.language,key.variant].join("\u001f");
}
function freezeState(state:NarrativeNeuralSequenceMemoryState):NarrativeNeuralSequenceMemoryState{
  return Object.freeze({...state,hiddenState:Object.freeze([...state.hiddenState])});
}

/** Adaptador en memoria para pruebas/desarrollo; producción debe implementar el contrato con almacenamiento duradero. */
export class InMemoryNarrativeNeuralSequenceMemoryRepository implements NarrativeNeuralSequenceMemoryRepository{
  readonly #states=new Map<string,NarrativeNeuralSequenceMemoryState>();
  async load(key:NarrativeNeuralMemoryKey):Promise<NarrativeNeuralSequenceMemoryState|undefined>{
    const state=this.#states.get(keyOf(key));
    return state?freezeState(state):undefined;
  }
  async save(key:NarrativeNeuralMemoryKey,state:NarrativeNeuralSequenceMemoryState,expectedState?:NarrativeNeuralSequenceMemoryState):Promise<void>{
    const id=keyOf(key);
    if(state.modelVersion!==key.modelVersion||state.language!==key.language||state.variant!==key.variant||
      !Array.isArray(state.hiddenState)||
      state.hiddenState.length===0||!state.hiddenState.every(value=>Number.isFinite(value)&&value>=-1&&value<=1)||
      !Number.isSafeInteger(state.processedChunks)||state.processedChunks<1||
      state.processedChunks>=Number.MAX_SAFE_INTEGER||
      !Number.isSafeInteger(state.chaptersSeen)||state.chaptersSeen<1||
      state.chaptersSeen>=Number.MAX_SAFE_INTEGER||state.processedChunks<state.chaptersSeen||
      (state.generation!==undefined&&(!Number.isSafeInteger(state.generation)||state.generation<1||state.generation>=Number.MAX_SAFE_INTEGER))){
      throw new RangeError("El estado no coincide con la clave persistente de memoria narrativa.");
    }
    const current=this.#states.get(id);
    if(expectedState){
      if(!current||current.generation!==expectedState.generation||
        JSON.stringify({...current,generation:undefined})!==JSON.stringify({...expectedState,generation:undefined}))
        throw new RangeError("Conflicto CAS: la memoria narrativa cambió en otra sesión.");
    }else if(current){
      throw new RangeError("Conflicto CAS: la memoria narrativa ya existe; vuelve a leerla.");
    }
    this.#states.set(id,freezeState({...state,generation:(current?.generation??0)+1}));
  }
  async delete(key:NarrativeNeuralMemoryKey,expectedState?:NarrativeNeuralSequenceMemoryState):Promise<void>{
    const id=keyOf(key),current=this.#states.get(id);
    if(!current&&!expectedState)return;
    if(!current||!expectedState||current.generation!==expectedState.generation)
      throw new RangeError("Conflicto CAS: la memoria narrativa cambió antes de reiniciarse.");
    this.#states.delete(id);
  }
}

/**
 * Session coordinator: loads prior state for a stable narrativeId, analyzes
 * the current chapter, and stores the returned state for the next chapter.
 * The repository adapter determines whether that persistence is durable.
 */
export class NarrativeNeuralSequenceMemorySession{
  constructor(
    readonly repository:NarrativeNeuralSequenceMemoryRepository,
    readonly engines:readonly NarrativeNeuralSequenceEngine[]
  ){
    if(!repository||!Array.isArray(engines)||engines.length===0||
      engines.some(engine=>!(engine instanceof NarrativeNeuralSequenceEngine)))throw new TypeError("Se requieren repositorio y motores neuronales.");
  }

  async analyzeChapter(
    snapshot:DocumentSnapshot,
    options:Omit<MultilingualDocumentUnderstandingOptions,"neuralEngine"|"neuralEngines"|"neuralMemoryState">={}
  ):Promise<MultilingualDocumentUnderstandingReport>{
    const engine=selectNarrativeNeuralSequenceEngineForDocument(this.engines,snapshot.language,snapshot.variantTag)??this.engines[0]!;
    if(!snapshot.variantTag||!engine.supportsLanguageVariant(snapshot.language,snapshot.variantTag)){
      return understandMultilingualDocument(snapshot,{...options,neuralEngine:engine});
    }
    const key:NarrativeNeuralMemoryKey={
      projectId:snapshot.projectId,narrativeId:snapshot.narrativeId??snapshot.documentId,
      modelVersion:engine.memoryModelVersion,language:snapshot.language,variant:snapshot.variantTag
    };
    const previousState=await this.repository.load(key);
    const report=understandMultilingualDocument(snapshot,{
      ...options,neuralEngine:engine,...(previousState?{neuralMemoryState:previousState}:{})
    });
    if(report.neuralMemoryState)await this.repository.save(key,report.neuralMemoryState,previousState);
    return report;
  }

  async reset(snapshot:Pick<DocumentSnapshot,"projectId"|"documentId"|"narrativeId"|"language"|"variantTag">):Promise<void>{
    if(!snapshot.variantTag)return;
    const engine=selectNarrativeNeuralSequenceEngineForDocument(this.engines,snapshot.language,snapshot.variantTag);
    if(!engine)return;
    const key={
      projectId:snapshot.projectId,narrativeId:snapshot.narrativeId??snapshot.documentId,
      modelVersion:engine.memoryModelVersion,language:snapshot.language,variant:snapshot.variantTag
    };
    const previousState=await this.repository.load(key);
    if(previousState)await this.repository.delete(key,previousState);
  }
}
