import type {
  NarrativeNeuralMemoryKey,
  NarrativeNeuralSequenceMemoryRepository
} from "./narrative-neural-memory-session.js";
import type { NarrativeNeuralSequenceMemoryState } from "./narrative-neural-sequence-engine.js";

/** Subconjunto del ProjectStore durable expuesto por MLDB/IndexedDB. */
export interface NarrativeNeuralMemoryProjectStore {
  loadNarrativeNeuralSequenceMemory?(
    key: NarrativeNeuralMemoryKey
  ): Promise<Readonly<{
    projectId:string;narrativeId:string;modelVersion:string;language:string;variant:string;
    generation:number;hiddenState:readonly number[];processedChunks:number;chaptersSeen:number;updatedAt:number
  }>|undefined>;
  saveNarrativeNeuralSequenceMemoryIfUnchanged?(
    record: Readonly<{
      projectId:string;narrativeId:string;modelVersion:string;language:string;variant:string;
      generation:number;hiddenState:readonly number[];processedChunks:number;chaptersSeen:number;updatedAt:number
    }>,
    expectedGeneration?:number
  ):Promise<void>;
  deleteNarrativeNeuralSequenceMemoryIfUnchanged?(
    key:NarrativeNeuralMemoryKey,expectedGeneration?:number
  ):Promise<void>;
}

function validateKey(key:NarrativeNeuralMemoryKey):void{
  for(const [name,value] of Object.entries({
    projectId:key?.projectId,narrativeId:key?.narrativeId,modelVersion:key?.modelVersion,
    language:key?.language,variant:key?.variant
  })){
    if(typeof value!=="string"||!value.trim()||value!==value.trim()||value.length>256)
      throw new TypeError("Clave de memoria neuronal inválida: "+name+".");
  }
}
function validateState(state:NarrativeNeuralSequenceMemoryState,key:NarrativeNeuralMemoryKey):void{
  if(!state||state.modelVersion!==key.modelVersion||state.language!==key.language||state.variant!==key.variant||
    !Array.isArray(state.hiddenState)||state.hiddenState.length<1||state.hiddenState.length>4096||
    !state.hiddenState.every(value=>Number.isFinite(value)&&value>=-1&&value<=1)||
    !Number.isSafeInteger(state.processedChunks)||state.processedChunks<1||
    state.processedChunks>=Number.MAX_SAFE_INTEGER||
    !Number.isSafeInteger(state.chaptersSeen)||state.chaptersSeen<1||
    state.chaptersSeen>=Number.MAX_SAFE_INTEGER||state.processedChunks<state.chaptersSeen||
    (state.generation!==undefined&&(!Number.isSafeInteger(state.generation)||state.generation<1||state.generation>=Number.MAX_SAFE_INTEGER)))
    throw new RangeError("El estado neuronal no coincide con la clave durable.");
}

/**
 * Adapta la sesión COMPRENSIÓN-30 al ProjectStore de Motor Literario.
 * El backend anfitrión debe implementar CAS transaccional por generación y persistir
 * solo el vector oculto por proyecto/obra/modelo/idioma/variante; no almacenar texto.
 */
export class ProjectStoreNarrativeNeuralSequenceMemoryRepository implements NarrativeNeuralSequenceMemoryRepository{
  constructor(
    readonly store:NarrativeNeuralMemoryProjectStore,
    readonly now:()=>number=Date.now
  ){
    if(!store||typeof store.loadNarrativeNeuralSequenceMemory!=="function"||
      typeof store.saveNarrativeNeuralSequenceMemoryIfUnchanged!=="function"||
      typeof store.deleteNarrativeNeuralSequenceMemoryIfUnchanged!=="function"||
      typeof now!=="function")throw new TypeError("ProjectStore no implementa memoria neuronal durable.");
  }

  async load(key:NarrativeNeuralMemoryKey):Promise<NarrativeNeuralSequenceMemoryState|undefined>{
    validateKey(key);
    const record=await this.store.loadNarrativeNeuralSequenceMemory!(key);
    if(!record)return undefined;
    const allowedFields = new Set(["projectId","narrativeId","modelVersion","language","variant",
      "generation","hiddenState","processedChunks","chaptersSeen","updatedAt"]);
    if(Object.keys(record).some(field=>!allowedFields.has(field))||
      record.projectId!==key.projectId||record.narrativeId!==key.narrativeId||
      record.modelVersion!==key.modelVersion||record.language!==key.language||record.variant!==key.variant||
      !Number.isSafeInteger(record.generation)||record.generation<1||
      !Array.isArray(record.hiddenState)||record.hiddenState.length<1||record.hiddenState.length>4096||
      !record.hiddenState.every(value=>Number.isFinite(value)&&value>=-1&&value<=1)||
      !Number.isSafeInteger(record.processedChunks)||record.processedChunks<1||
      record.processedChunks>=Number.MAX_SAFE_INTEGER||
      !Number.isSafeInteger(record.chaptersSeen)||record.chaptersSeen<1||
      record.chaptersSeen>=Number.MAX_SAFE_INTEGER||record.processedChunks<record.chaptersSeen||
      !Number.isFinite(record.updatedAt)||record.updatedAt<0)
      throw new RangeError("ProjectStore devolvió memoria neuronal incompatible o corrupta.");
    return Object.freeze({
      modelVersion:record.modelVersion,language:record.language,variant:record.variant,
      hiddenState:Object.freeze([...record.hiddenState]),processedChunks:record.processedChunks,
      chaptersSeen:record.chaptersSeen,generation:record.generation
    });
  }

  async save(
    key:NarrativeNeuralMemoryKey,
    state:NarrativeNeuralSequenceMemoryState,
    expectedState?:NarrativeNeuralSequenceMemoryState
  ):Promise<void>{
    validateKey(key);validateState(state,key);
    if(expectedState){
      validateState(expectedState,key);
      if(!Number.isSafeInteger(expectedState.generation)||expectedState.generation!<1)
        throw new RangeError("La generación anterior de memoria neuronal es obligatoria para CAS.");
    }
    const expectedGeneration=expectedState?.generation;
    const updatedAt=this.now();
    if(!Number.isFinite(updatedAt)||updatedAt<0)throw new RangeError("Marca temporal inválida para memoria neuronal.");
    await this.store.saveNarrativeNeuralSequenceMemoryIfUnchanged!({
      ...key,generation:(expectedGeneration??0)+1,hiddenState:[...state.hiddenState],
      processedChunks:state.processedChunks,chaptersSeen:state.chaptersSeen,updatedAt
    },expectedGeneration);
  }

  async delete(key:NarrativeNeuralMemoryKey,expectedState?:NarrativeNeuralSequenceMemoryState):Promise<void>{
    validateKey(key);
    if(expectedState){
      validateState(expectedState,key);
      if(!Number.isSafeInteger(expectedState.generation)||expectedState.generation!<1)
        throw new RangeError("La generación anterior de memoria neuronal es obligatoria para borrar.");
      await this.store.deleteNarrativeNeuralSequenceMemoryIfUnchanged!(key,expectedState.generation);
      return;
    }
    const current=await this.load(key);
    if(current)throw new RangeError("Se requiere el estado leído para reiniciar memoria neuronal mediante CAS.");
  }
}
