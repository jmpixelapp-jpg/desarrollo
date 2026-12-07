/**
 * RUNTIME-30 — baseline neuronal propio de predicción de siguiente grafema.
 * Arquitectura: embedding -> proyección tanh -> softmax de siguiente carácter.
 * No es un LLM ni un parser. No escribe archivos ni conserva textos fuente.
 */
import { normalizeUnicodeCanonical } from "./unicode-canonical-normalization.js";
import { resolveLanguageTag } from "./language-catalog.js";
import type {
  Runtime30EngineRequest,
  Runtime30EngineResponse,
  Runtime30NeuralEngine as Runtime30NeuralEngineContract,
} from "./language-engine-contracts.js";

export const RUNTIME30_NEURAL_SCHEMA = "runtime30-position-aware-char-context-v4";
export const RUNTIME30_NEURAL_VERSION = "0.4.0";
export const RUNTIME30_NEURAL_CONTEXT_WINDOW = 8;

export interface Runtime30TrainingDocument {
  readonly sourceId: string;
  readonly languageTag: string;
  readonly text: string;
}
export interface Runtime30NeuralTrainingOptions {
  readonly authorizedSourceIds: ReadonlySet<string>;
  readonly manifestSha256: string;
  readonly seed?: number;
  readonly embeddingSize?: number;
  readonly epochs?: number;
  readonly learningRate?: number;
  readonly maxVocabulary?: number;
  /** Continue SGD from a compatible private checkpoint; vocabulary and language tags must match exactly. */
  readonly initialCheckpoint?: Runtime30NeuralCheckpoint;
}
export interface Runtime30NeuralCheckpoint {
  readonly schema: typeof RUNTIME30_NEURAL_SCHEMA;
  readonly modelId: string;
  readonly modelVersion: string;
  readonly manifestSha256: string;
  readonly sourceIds: readonly string[];
  readonly languageTags: readonly string[];
  readonly seed: number;
  readonly epochs: number;
  readonly learningRate: number;
  readonly vocabulary: readonly string[];
  readonly contextWindowSize: number;
  readonly embeddingSize: number;
  readonly languageEmbeddings: readonly number[];
  /** Learned relative-position vectors, indexed by distance from the target. */
  readonly positionEmbeddings: readonly number[];
  readonly embeddings: readonly number[];
  readonly outputWeights: readonly number[];
  readonly outputBias: readonly number[];
  readonly training: {
    readonly examples: number;
    readonly finalLoss: number;
    readonly lossByEpoch: readonly number[];
  };
}
export interface Runtime30NeuralPrediction {
  readonly codePoint: string;
  readonly score: number;
}
export interface Runtime30NeuralEngineOptions {
  readonly checkpoint: Runtime30NeuralCheckpoint;
  readonly topK?: number;
}

const DEFAULT_MAX_VOCABULARY = 512;
const MAX_TRAINING_EXAMPLES = 2_000_000;
const MAX_EPOCHS = 20;
const MAX_EMBEDDING_SIZE = 128;

export function trainRuntime30NeuralModel(
  documents: readonly Runtime30TrainingDocument[],
  options: Runtime30NeuralTrainingOptions,
): Runtime30NeuralCheckpoint {
  if (documents.length === 0) throw new Error("Training requires at least one document.");
  if (!/^[a-f0-9]{64}$/iu.test(options.manifestSha256)) throw new Error("A SHA-256 manifest hash is required.");
  const sourceIds = [...new Set(documents.map((document) => document.sourceId))].sort();
  if (sourceIds.some((id) => !options.authorizedSourceIds.has(id))) throw new Error("Training blocked: a source is not in the approved RUNTIME-30 allowlist.");
  const previousSourceIds = new Set(options.initialCheckpoint?.sourceIds ?? []);
  if (sourceIds.some((id) => previousSourceIds.has(id))) {
    throw new Error("Incremental neural training cannot replay a source already recorded in the checkpoint; use a new versioned source ID.");
  }
  if (documents.some((document) => {
    if (typeof document.sourceId !== "string" || document.sourceId.trim().length === 0 ||
        typeof document.text !== "string" || document.text.length === 0 ||
        typeof document.languageTag !== "string") return true;
    const language = resolveLanguageTag(document.languageTag);
    return language.status !== "catalogued" || language.canonicalTag !== document.languageTag;
  })) {
    throw new Error("Training documents require non-empty source IDs/text and exact canonical RUNTIME-30 language tags.");
  }
  const seed=options.seed??30_120_626, epochs=options.epochs??3, learningRate=options.learningRate??0.025;
  const embeddingSize=options.embeddingSize??24, maxVocabulary=options.maxVocabulary??DEFAULT_MAX_VOCABULARY;
  if(!Number.isInteger(epochs)||epochs<1||epochs>MAX_EPOCHS)throw new Error("epochs must be between 1 and 20.");
  if(!Number.isFinite(learningRate)||learningRate<=0||learningRate>1)throw new Error("learningRate must be in (0, 1].");
  if(!Number.isInteger(embeddingSize)||embeddingSize<2||embeddingSize>MAX_EMBEDDING_SIZE)throw new Error("embeddingSize must be between 2 and 128.");
  if(!Number.isInteger(maxVocabulary)||maxVocabulary<8||maxVocabulary>4096)throw new Error("maxVocabulary must be between 8 and 4096.");
  const previous=options.initialCheckpoint;
  const counts=new Map<string,number>();
  const countsByLanguage=new Map<string,Map<string,number>>();
  const observedLanguageTags=[...new Set(documents.map(document=>document.languageTag))].sort(compareOrdinal);
  const languageTags=previous?[...previous.languageTags]:observedLanguageTags;
  if(previous&&observedLanguageTags.some(tag=>!languageTags.includes(tag))){
    throw new Error("Incremental neural training cannot introduce a language absent from the existing 30-language checkpoint.");
  }
  for(const document of documents){
    const languageCounts=countsByLanguage.get(document.languageTag)??new Map<string,number>();
    for(const point of Array.from(normalizeUnicodeCanonical(document.text))){
      counts.set(point,(counts.get(point)??0)+1);
      languageCounts.set(point,(languageCounts.get(point)??0)+1);
    }
    countsByLanguage.set(document.languageTag,languageCounts);
  }
  const usableVocabularySize=maxVocabulary-1;
  const vocabulary: string[] = previous
    ? [...previous.vocabulary]
    : (() => {
      if(usableVocabularySize<languageTags.length)throw new Error("maxVocabulary must reserve at least one code point for every training language plus <unk>.");
      // Reserve a per-language quota before global frequency ranking. A global
      // top-N alone is dominated by whitespace/Latin and can erase entire scripts.
      const perLanguageQuota=Math.max(1,Math.floor(usableVocabularySize/languageTags.length));
      const selected=new Set<string>();
      for(const languageTag of languageTags){
        const languageCounts=countsByLanguage.get(languageTag);
        if(!languageCounts)continue;
        const ranked=[...languageCounts.entries()].sort((a,b)=>b[1]-a[1]||compareOrdinal(a[0],b[0]));
        let added=0;
        for(const [point] of ranked){
          if(selected.has(point))continue;
          selected.add(point);
          if(++added>=perLanguageQuota)break;
        }
      }
      const globalRanked=[...counts.entries()].sort((a,b)=>b[1]-a[1]||compareOrdinal(a[0],b[0]));
      for(const [point] of globalRanked){
        if(selected.size>=usableVocabularySize)break;
        selected.add(point);
      }
      const selectedVocabulary=[...selected].sort((a,b)=>(counts.get(b)??0)-(counts.get(a)??0)||compareOrdinal(a,b));
      selectedVocabulary.push("<unk>");
      return selectedVocabulary;
    })();
  const index=new Map(vocabulary.map((point,i)=>[point,i]));
  const languageIndex=new Map(languageTags.map((tag,i)=>[tag,i]));
  const sequences=documents.map(document=>({language:languageIndex.get(document.languageTag)??0,points:Array.from(normalizeUnicodeCanonical(document.text),point=>index.get(point)??vocabulary.length-1)}));
  const exampleCount=sequences.reduce((sum,sequence)=>sum+Math.max(0,sequence.points.length-1),0);
  const cumulativeExampleCount=(previous?.training.examples??0)+exampleCount;
  if(exampleCount<1||cumulativeExampleCount>MAX_TRAINING_EXAMPLES)throw new Error("Cumulative training examples must be between 1 and "+MAX_TRAINING_EXAMPLES+".");
  const vocabSize=vocabulary.length;
  if(previous){
    validateCheckpoint(previous);
    if(previous.schema!==RUNTIME30_NEURAL_SCHEMA||previous.embeddingSize!==embeddingSize||
       previous.contextWindowSize!==RUNTIME30_NEURAL_CONTEXT_WINDOW||
       JSON.stringify(previous.vocabulary)!==JSON.stringify(vocabulary)||
       JSON.stringify(previous.languageTags)!==JSON.stringify(languageTags)||
       previous.seed!==seed||previous.learningRate!==learningRate||
       previous.embeddings.length!==vocabSize*embeddingSize||
       previous.languageEmbeddings.length!==languageTags.length*embeddingSize||
       previous.positionEmbeddings.length!==RUNTIME30_NEURAL_CONTEXT_WINDOW*embeddingSize||
       previous.outputWeights.length!==vocabSize*embeddingSize||previous.outputBias.length!==vocabSize){
      throw new Error("Incremental neural training requires an exactly compatible checkpoint (schema, vocabulary, languages, seed, learning rate and tensor shapes).");
    }
  }
  const embeddings=previous?Float64Array.from(previous.embeddings):new Float64Array(vocabSize*embeddingSize);
  const languageEmbeddings=previous?Float64Array.from(previous.languageEmbeddings):new Float64Array(languageTags.length*embeddingSize);
  const positionEmbeddings=previous?Float64Array.from(previous.positionEmbeddings):new Float64Array(RUNTIME30_NEURAL_CONTEXT_WINDOW*embeddingSize);
  const outputWeights=previous?Float64Array.from(previous.outputWeights):new Float64Array(vocabSize*embeddingSize);
  const outputBias=previous?Float64Array.from(previous.outputBias):new Float64Array(vocabSize);
  if(!previous){
    let randomState=seed>>>0;
    const random=()=>{randomState^=randomState<<13;randomState^=randomState>>>17;randomState^=randomState<<5;return(randomState>>>0)/0x1_0000_0000;};
    const scale=Math.sqrt(2/embeddingSize);
    for(let i=0;i<embeddings.length;i++)embeddings[i]=(random()*2-1)*scale;
    for(let i=0;i<languageEmbeddings.length;i++)languageEmbeddings[i]=(random()*2-1)*scale;
    for(let i=0;i<positionEmbeddings.length;i++)positionEmbeddings[i]=(random()*2-1)*scale;
    for(let i=0;i<outputWeights.length;i++)outputWeights[i]=(random()*2-1)*scale;
  }
  const lossByEpoch:number[]=[...(previous?.training.lossByEpoch??[])];
  // Seeded Fisher-Yates ordering gives SGD broader source/language exposure
  // each epoch while keeping every contiguous document sequence intact.
  // A separate PRNG prevents the shuffle from changing initialization weights.
  let shuffleState=(seed^0x9e3779b9^(previous?.epochs??0))>>>0;
  if(shuffleState===0)shuffleState=0x6d2b79f5;
  const shuffleRandom=()=>{
    shuffleState^=shuffleState<<13;
    shuffleState^=shuffleState>>>17;
    shuffleState^=shuffleState<<5;
    return(shuffleState>>>0)/0x1_0000_0000;
  };
  for(let epoch=0;epoch<epochs;epoch++){
    let loss=0,seen=0;
    const sequenceOrder=Array.from({length:sequences.length},(_,index)=>index);
    for(let index=sequenceOrder.length-1;index>0;index--){
      const swapIndex=Math.floor(shuffleRandom()*(index+1));
      const current=sequenceOrder[index]??index;
      sequenceOrder[index]=sequenceOrder[swapIndex]??current;
      sequenceOrder[swapIndex]=current;
    }
    for(const sequenceIndex of sequenceOrder){
      const sequence=sequences[sequenceIndex];
      if(!sequence)continue;
      for(let position=1;position<sequence.points.length;position++){
        const target=sequence.points[position]??vocabSize-1;
        const context=sequence.points.slice(Math.max(0,position-RUNTIME30_NEURAL_CONTEXT_WINDOW),position);
        const contextScale=1/context.length,languageOffset=sequence.language*embeddingSize;
        const hidden=new Float64Array(embeddingSize),logits=new Float64Array(vocabSize);
        let maxLogit=Number.NEGATIVE_INFINITY;
        for(let d=0;d<embeddingSize;d++){
          let activation=languageEmbeddings[languageOffset+d]??0;
          for(let contextIndex=0;contextIndex<context.length;contextIndex++){
            const input=context[contextIndex]??vocabSize-1;
            const distance=context.length-1-contextIndex;
            activation+=((embeddings[input*embeddingSize+d]??0)+(positionEmbeddings[distance*embeddingSize+d]??0))*contextScale;
          }
          hidden[d]=Math.tanh(activation);
        }
        for(let token=0;token<vocabSize;token++){
          let value=outputBias[token]??0;
          for(let d=0;d<embeddingSize;d++)value+=(outputWeights[token*embeddingSize+d]??0)*(hidden[d]??0);
          logits[token]=value;if(value>maxLogit)maxLogit=value;
        }
        let denominator=0;
        for(let token=0;token<vocabSize;token++){const value=Math.exp((logits[token]??0)-maxLogit);logits[token]=value;denominator+=value;}
        loss-=Math.log(Math.max(Number.EPSILON,(logits[target]??0)/denominator));
        const hiddenGradient=new Float64Array(embeddingSize);
        for(let token=0;token<vocabSize;token++){
          const probability=(logits[token]??0)/denominator,gradient=probability-(token===target?1:0);
          outputBias[token]=(outputBias[token]??0)-learningRate*gradient;
          for(let d=0;d<embeddingSize;d++){
            const wi=token*embeddingSize+d,oldWeight=outputWeights[wi]??0;
            hiddenGradient[d]=(hiddenGradient[d]??0)+gradient*oldWeight;
            outputWeights[wi]=oldWeight-learningRate*gradient*(hidden[d]??0);
          }
        }
        for(let d=0;d<embeddingSize;d++){
          const value=hidden[d]??0,gradient=(hiddenGradient[d]??0)*(1-value*value);
          languageEmbeddings[languageOffset+d]=(languageEmbeddings[languageOffset+d]??0)-learningRate*gradient;
          for(let contextIndex=0;contextIndex<context.length;contextIndex++){
            const input=context[contextIndex]??vocabSize-1;
            const distance=context.length-1-contextIndex;
            const ei=input*embeddingSize+d,pi=distance*embeddingSize+d;
            embeddings[ei]=(embeddings[ei]??0)-learningRate*gradient*contextScale;
            positionEmbeddings[pi]=(positionEmbeddings[pi]??0)-learningRate*gradient*contextScale;
          }
        }
        seen++;
      }
    }
    lossByEpoch.push(seen===0?0:loss/seen);
  }
  return {
    schema:RUNTIME30_NEURAL_SCHEMA,modelId:"runtime30-multilingual-context-window",modelVersion:RUNTIME30_NEURAL_VERSION,
    manifestSha256:options.manifestSha256.toLowerCase(),sourceIds:[...new Set([...(previous?.sourceIds??[]),...sourceIds])].sort(compareOrdinal),languageTags,seed,epochs:(previous?.epochs??0)+epochs,learningRate,vocabulary,
    contextWindowSize:RUNTIME30_NEURAL_CONTEXT_WINDOW,embeddingSize,embeddings:Array.from(embeddings),
    languageEmbeddings:Array.from(languageEmbeddings),positionEmbeddings:Array.from(positionEmbeddings),outputWeights:Array.from(outputWeights),outputBias:Array.from(outputBias),
    training:{examples:cumulativeExampleCount,finalLoss:lossByEpoch[lossByEpoch.length-1]??0,lossByEpoch},
  };
}

export function predictRuntime30NextCodePoint(
  checkpoint: Runtime30NeuralCheckpoint, context: string, topK = 5, languageTag?: string,
): readonly Runtime30NeuralPrediction[] {
  validateCheckpoint(checkpoint);
  if(!Number.isInteger(topK)||topK<1||topK>32)throw new Error("topK must be between 1 and 32.");
  const points=Array.from(normalizeUnicodeCanonical(context));if(points.length===0)return [];
  const selectedLanguage=languageTag??checkpoint.languageTags[0];
  if (selectedLanguage !== undefined) {
    const resolution = resolveLanguageTag(selectedLanguage);
    if (resolution.status !== "catalogued" || resolution.canonicalTag !== selectedLanguage) {
      throw new Error("Neural inference requires an exact canonical RUNTIME-30 language tag.");
    }
  }
  let languageIndex=checkpoint.languageTags.indexOf(selectedLanguage??"");
  if(languageIndex<0&&selectedLanguage){
    const requestedBase=selectedLanguage.split("-")[0]?.toLowerCase();
    languageIndex=checkpoint.languageTags.findIndex(tag=>tag.split("-")[0]?.toLowerCase()===requestedBase);
  }
  if(languageIndex<0)throw new Error("Neural checkpoint has no parameters for language "+selectedLanguage+".");
  const vocab=new Map(checkpoint.vocabulary.map((point,i)=>[point,i]));
  const inputs=points.slice(-checkpoint.contextWindowSize).map(point=>vocab.get(point)??checkpoint.vocabulary.length-1);
  const contextScale=1/inputs.length,{vocabulary,embeddingSize}=checkpoint,hidden=new Float64Array(embeddingSize);
  const languageOffset=languageIndex*embeddingSize;
  for(let d=0;d<embeddingSize;d++){
    let activation=checkpoint.languageEmbeddings[languageOffset+d]??0;
    for(let contextIndex=0;contextIndex<inputs.length;contextIndex++){
      const input=inputs[contextIndex]??checkpoint.vocabulary.length-1;
      const distance=inputs.length-1-contextIndex;
      activation+=((checkpoint.embeddings[input*embeddingSize+d]??0)+(checkpoint.positionEmbeddings[distance*embeddingSize+d]??0))*contextScale;
    }
    hidden[d]=Math.tanh(activation);
  }
  const logits=vocabulary.map((_,token)=>{
    let value=checkpoint.outputBias[token]??0;
    for(let d=0;d<embeddingSize;d++)value+=(checkpoint.outputWeights[token*embeddingSize+d]??0)*(hidden[d]??0);
    return value;
  });
  const maxLogit=Math.max(...logits),exp=logits.map(value=>Math.exp(value-maxLogit)),denominator=exp.reduce((sum,value)=>sum+value,0);
  return exp.map((value,i)=>({codePoint:vocabulary[i]==="<unk>"?"�":vocabulary[i]??"�",score:value/denominator}))
    .sort((a,b)=>b.score-a.score||compareOrdinal(a.codePoint,b.codePoint)).slice(0,topK);
}


export interface Runtime30NeuralGenerationOptions {
  /** Must be an exact canonical language tag present in the checkpoint. */
  readonly languageTag: string;
  /** Maximum number of generated Unicode code points. Defaults to 64. */
  readonly maxCodePoints?: number;
  /** Number of highest-ranked known code points eligible for sampling. Defaults to 5. */
  readonly topK?: number;
  /** 0 selects greedy decoding; 0.05–2 uses seeded temperature sampling. */
  readonly temperature?: number;
  /** Deterministic sampling seed. Defaults to the checkpoint seed. */
  readonly seed?: number;
}

export interface Runtime30NeuralGenerationResult {
  readonly text: string;
  readonly generatedCodePoints: number;
  readonly contextWindowSize: number;
  readonly stopReason: "max-code-points" | "no-known-candidate";
  readonly languageTag: string;
  readonly modelId: string;
  readonly modelVersion: string;
  readonly decoding: "greedy" | "seeded-top-k";
  readonly topK: number;
  readonly temperature: number;
  readonly seed: number;
  readonly limitations: string;
}

/**
 * Generate a bounded character-level continuation from the learned next-codepoint
 * distribution. This is an orthographic baseline, not semantic text generation.
 * Exact trained language tags are required; base-language fallback is prohibited.
 */
export function generateRuntime30NeuralContinuation(
  checkpoint: Runtime30NeuralCheckpoint,
  prompt: string,
  options: Runtime30NeuralGenerationOptions,
): Runtime30NeuralGenerationResult {
  validateCheckpoint(checkpoint);
  if (typeof options !== "object" || options === null) {
    throw new Error("Neural generation options are required.");
  }
  const resolution = resolveLanguageTag(options.languageTag);
  if (resolution.status !== "catalogued" || resolution.canonicalTag !== options.languageTag) {
    throw new Error("Neural generation requires an exact canonical RUNTIME-30 language tag.");
  }
  if (!checkpoint.languageTags.includes(options.languageTag)) {
    throw new Error("Neural generation requires an exact trained language embedding; base-language fallback is not allowed.");
  }
  if (typeof prompt !== "string") {
    throw new Error("Neural generation prompt must be a string.");
  }
  const normalizedPrompt = normalizeUnicodeCanonical(prompt);
  const promptPoints = Array.from(normalizedPrompt);
  if (promptPoints.length === 0 || normalizedPrompt.trim().length === 0) {
    throw new Error("Neural generation requires a non-empty prompt with at least one non-whitespace code point.");
  }

  const maxCodePoints = options.maxCodePoints ?? 64;
  const topK = options.topK ?? 5;
  const temperature = options.temperature ?? 1;
  const seed = options.seed ?? checkpoint.seed;
  if (!Number.isInteger(maxCodePoints) || maxCodePoints < 1 || maxCodePoints > 512) {
    throw new Error("maxCodePoints must be an integer between 1 and 512.");
  }
  if (!Number.isInteger(topK) || topK < 1 || topK > 32) {
    throw new Error("topK must be an integer between 1 and 32.");
  }
  if (!Number.isFinite(temperature) || temperature < 0 || temperature > 2 ||
      (temperature > 0 && temperature < 0.05)) {
    throw new Error("temperature must be 0 or between 0.05 and 2.");
  }
  if (!Number.isSafeInteger(seed)) {
    throw new Error("seed must be a safe integer.");
  }

  // Only the final model window is relevant; the full prompt is not retained.
  let context = promptPoints.slice(-checkpoint.contextWindowSize).join("");
  let randomState = seed >>> 0;
  if (randomState === 0) randomState = 0x6d2b79f5;
  const random = (): number => {
    randomState ^= randomState << 13;
    randomState ^= randomState >>> 17;
    randomState ^= randomState << 5;
    return (randomState >>> 0) / 0x1_0000_0000;
  };

  const generated: string[] = [];
  let stopReason: Runtime30NeuralGenerationResult["stopReason"] = "max-code-points";
  for (let index = 0; index < maxCodePoints; index++) {
    // Ask for a wider candidate pool so the single <unk> token can be excluded.
    const ranked = predictRuntime30NextCodePoint(checkpoint, context, 32, options.languageTag)
      .filter(candidate => candidate.codePoint !== "�")
      .slice(0, topK);
    if (ranked.length === 0) {
      stopReason = "no-known-candidate";
      break;
    }

    let selected = ranked[0];
    if (temperature > 0 && ranked.length > 1) {
      const logWeights = ranked.map(candidate =>
        Math.log(Math.max(candidate.score, Number.MIN_VALUE)) / temperature
      );
      const maximum = Math.max(...logWeights);
      const weights = logWeights.map(value => Math.exp(value - maximum));
      const totalWeight = weights.reduce((sum, value) => sum + value, 0);
      const target = random() * totalWeight;
      let cumulative = 0;
      for (let candidateIndex = 0; candidateIndex < ranked.length; candidateIndex++) {
        cumulative += weights[candidateIndex] ?? 0;
        if (target < cumulative) {
          selected = ranked[candidateIndex] ?? ranked[0];
          break;
        }
      }
    }

    if (!selected) {
      stopReason = "no-known-candidate";
      break;
    }
    generated.push(selected.codePoint);
    context += selected.codePoint;
  }

  return Object.freeze({
    text: generated.join(""),
    generatedCodePoints: generated.length,
    contextWindowSize: checkpoint.contextWindowSize,
    stopReason,
    languageTag: options.languageTag,
    modelId: checkpoint.modelId,
    modelVersion: checkpoint.modelVersion,
    decoding: temperature === 0 || topK === 1 ? "greedy" : "seeded-top-k",
    topK,
    temperature,
    seed,
    limitations: "Character-level next-codepoint continuation only; it does not establish semantic understanding, grammar, factuality, instruction following or fluent language generation.",
  });
}

export function serializeRuntime30NeuralCheckpoint(checkpoint: Runtime30NeuralCheckpoint): string {
  validateCheckpoint(checkpoint);
  return JSON.stringify(checkpoint);
}
export function parseRuntime30NeuralCheckpoint(serialized: string): Runtime30NeuralCheckpoint {
  const parsed: unknown = JSON.parse(serialized);
  if (!isCheckpoint(parsed)) throw new Error("Invalid RUNTIME-30 neural checkpoint.");
  validateCheckpoint(parsed);
  return parsed;
}

export class Runtime30NeuralEngine implements Runtime30NeuralEngineContract {
  readonly kind = "neural" as const;
  readonly modelId: string;
  readonly modelVersion: string;
  readonly #checkpoint: Runtime30NeuralCheckpoint;
  readonly #topK: number;
  #requestSequence = 0;

  constructor(options: Runtime30NeuralEngineOptions) {
    validateCheckpoint(options.checkpoint);
    this.#checkpoint = options.checkpoint;
    this.modelId = options.checkpoint.modelId;
    this.modelVersion = options.checkpoint.modelVersion;
    this.#topK = options.topK ?? 5;
  }

  generateContinuation(prompt: string, options: Runtime30NeuralGenerationOptions): Runtime30NeuralGenerationResult {
    return generateRuntime30NeuralContinuation(this.#checkpoint, prompt, options);
  }

  async analyze(request: Runtime30EngineRequest): Promise<Runtime30EngineResponse> {
    if (!request.requestedLayers.includes("orthography")) {
      return {
        engine: "neural",
        engineVersion: this.modelVersion,
        evidence: [],
        diagnostics: ["Orthography was not requested; neural next-codepoint inference was skipped."],
      };
    }
    const requestSequence = ++this.#requestSequence;
    // Preceding document context may complete the eight-codepoint window;
    // future context is deliberately excluded to prevent prediction leakage.
    const contextualInput = (request.contextBefore ?? "") + request.text;
    const requestedTag = request.languageTag;
    const languageResolutionResult = resolveLanguageTag(requestedTag);
    const exactTrainingTag = languageResolutionResult.status === "catalogued" &&
      languageResolutionResult.canonicalTag === requestedTag &&
      this.#checkpoint.languageTags.includes(requestedTag);
    const resolvedBaseTag = languageResolutionResult.status === "catalogued"
      ? languageResolutionResult.baseLanguage
      : undefined;
    const modelLanguageTag = exactTrainingTag
      ? requestedTag
      : resolvedBaseTag === undefined
        ? undefined
        : this.#checkpoint.languageTags.find(tag => {
            const trainingResolution = resolveLanguageTag(tag);
            return trainingResolution.status === "catalogued" &&
              trainingResolution.baseLanguage === resolvedBaseTag;
          });
    if (modelLanguageTag === undefined) {
      return {
        engine: "neural",
        engineVersion: this.modelVersion,
        evidence: [],
        diagnostics: ["No exact or same-base language embedding exists in this checkpoint; neural inference abstained for " + requestedTag + "."],
      };
    }
    const predictions = predictRuntime30NextCodePoint(this.#checkpoint, contextualInput, this.#topK, modelLanguageTag);
    const languageResolution = exactTrainingTag ? "exact-training-locale" : "base-language-fallback";
    return {
      engine: "neural",
      engineVersion: this.modelVersion,
      evidence: predictions.length === 0 ? [] : [{
        evidenceId: "neural-next-codepoint:" + request.languageTag + ":" + requestSequence + ":" + request.text.length,
        engine: "neural",
        engineVersion: this.modelVersion,
        languageTag: request.languageTag,
        layer: "orthography",
        status: "candidate",
        payload: {
          task: "next-codepoint", predictions,
          contextWindowSize: this.#checkpoint.contextWindowSize,
          precedingContextUsed: request.contextBefore !== undefined,
          requestedLanguageTag: requestedTag,
          modelLanguageTag,
          languageResolution,
        },
        scoreMeaning: "softmax distribution over next Unicode code points; not a calibrated linguistic confidence",
        sourceKind: "runtime-observation",
        provenance: [this.modelId, this.#checkpoint.manifestSha256],
      }],
      diagnostics: [
        "Eight-code-point multilingual context-window neural model with learned language embeddings; not yet a semantic or syntactic parser.",
        ...(exactTrainingTag ? [] : ["Requested locale " + requestedTag + " is not an exact training tag; predictions use the explicitly reported base-language fallback " + modelLanguageTag + "."]),
      ],
    };
  }
}

function validateCheckpoint(checkpoint: Runtime30NeuralCheckpoint): void {
  if (checkpoint.schema !== RUNTIME30_NEURAL_SCHEMA) throw new Error("Unsupported neural checkpoint schema.");
  if (!Array.isArray(checkpoint.vocabulary) || !Array.isArray(checkpoint.languageTags) ||
      !Array.isArray(checkpoint.sourceIds) || typeof checkpoint.training !== "object" ||
      checkpoint.training === null) {
    throw new Error("Neural checkpoint integrity validation failed.");
  }
  const vocabulary = checkpoint.vocabulary;
  const languageTags = checkpoint.languageTags;
  const sourceIds = checkpoint.sourceIds;
  const embeddingSize = checkpoint.embeddingSize;
  const size = vocabulary.length * embeddingSize;
  const languageSize = languageTags.length * embeddingSize;
  const finiteArray = (values: readonly number[]): boolean => Array.isArray(values) && values.every(Number.isFinite);
  const validTraining = typeof checkpoint.training === "object" && checkpoint.training !== null &&
    Number.isSafeInteger(checkpoint.training.examples) && checkpoint.training.examples > 0 &&
    Number.isInteger(checkpoint.epochs) && checkpoint.epochs > 0 &&
    Array.isArray(checkpoint.training.lossByEpoch) &&
    checkpoint.training.lossByEpoch.length === checkpoint.epochs &&
    finiteArray(checkpoint.training.lossByEpoch) &&
    checkpoint.training.lossByEpoch.every(value => value >= 0) &&
    Number.isFinite(checkpoint.training.finalLoss) && checkpoint.training.finalLoss >= 0 &&
    checkpoint.training.finalLoss === checkpoint.training.lossByEpoch[checkpoint.epochs - 1];
  if (typeof checkpoint.modelId !== "string" || checkpoint.modelId.length === 0 ||
      typeof checkpoint.modelVersion !== "string" || checkpoint.modelVersion.length === 0 ||
      !Number.isInteger(embeddingSize) || embeddingSize < 2 || embeddingSize > MAX_EMBEDDING_SIZE ||
      !Array.isArray(vocabulary) || vocabulary.length < 2 ||
      vocabulary[vocabulary.length - 1] !== "<unk>" || new Set(vocabulary).size !== vocabulary.length ||
      vocabulary.some(point => typeof point !== "string" || Array.from(point).length !== 1 && point !== "<unk>") ||
      !Array.isArray(languageTags) || languageTags.length === 0 ||
      languageTags.some(tag => {
        const resolution = typeof tag === "string" ? resolveLanguageTag(tag) : undefined;
        return !resolution || resolution.status !== "catalogued" || resolution.canonicalTag !== tag;
      }) ||
      new Set(languageTags).size !== languageTags.length ||
      !Array.isArray(sourceIds) || sourceIds.length === 0 ||
      sourceIds.some(id => typeof id !== "string" || id.trim().length === 0) ||
      new Set(sourceIds).size !== sourceIds.length ||
      checkpoint.contextWindowSize !== RUNTIME30_NEURAL_CONTEXT_WINDOW ||
      !Number.isSafeInteger(checkpoint.seed) ||
      !Number.isFinite(checkpoint.learningRate) || checkpoint.learningRate <= 0 || checkpoint.learningRate > 1 ||
      !validTraining ||
      !finiteArray(checkpoint.embeddings) || checkpoint.embeddings.length !== size ||
      !finiteArray(checkpoint.languageEmbeddings) || checkpoint.languageEmbeddings.length !== languageSize ||
      !finiteArray(checkpoint.positionEmbeddings) || checkpoint.positionEmbeddings.length !== checkpoint.contextWindowSize * embeddingSize ||
      !finiteArray(checkpoint.outputWeights) || checkpoint.outputWeights.length !== size ||
      !finiteArray(checkpoint.outputBias) || checkpoint.outputBias.length !== vocabulary.length ||
      !/^[a-f0-9]{64}$/iu.test(checkpoint.manifestSha256)) {
    throw new Error("Neural checkpoint integrity validation failed.");
  }
}
function isCheckpoint(value: unknown): value is Runtime30NeuralCheckpoint {
  return typeof value === "object" && value !== null &&
    (value as { schema?: unknown }).schema === RUNTIME30_NEURAL_SCHEMA;
}
function compareOrdinal(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export interface Runtime30NeuralEvaluationDocument {
  readonly sourceId: string;
  readonly languageTag: string;
  readonly text: string;
}
export interface Runtime30NeuralEvaluationReport {
  readonly examples: number;
  readonly meanNegativeLogLikelihood: number;
  readonly nextCodePointTop1Accuracy: number;
  readonly languagesEvaluated: number;
  readonly perLanguage: readonly {
    readonly languageTag: string;
    readonly examples: number;
    readonly meanNegativeLogLikelihood: number;
    readonly nextCodePointTop1Accuracy: number;
  }[];
}


export interface Runtime30NeuralVocabularyCoverageReport {
  readonly codePoints: number;
  readonly inVocabularyCodePoints: number;
  readonly unknownCodePoints: number;
  readonly codePointCoverage: number;
  readonly distinctCodePoints: number;
  readonly coveredDistinctCodePoints: number;
  readonly unknownDistinctCodePoints: number;
  readonly distinctCodePointCoverage: number;
  readonly languagesEvaluated: number;
  readonly perLanguage: readonly {
    readonly languageTag: string;
    readonly codePoints: number;
    readonly inVocabularyCodePoints: number;
    readonly unknownCodePoints: number;
    readonly codePointCoverage: number;
    readonly distinctCodePoints: number;
    readonly coveredDistinctCodePoints: number;
    readonly unknownDistinctCodePoints: number;
    readonly distinctCodePointCoverage: number;
  }[];
}

/**
 * Measure how much of a disjoint evaluation corpus is representable by the
 * trained vocabulary. This reports orthographic coverage only; it does not
 * measure linguistic understanding or semantic quality.
 */
export interface Runtime30NeuralEvaluationOptions {
  /** Independently approved source IDs reserved for evaluation, never training. */
  readonly authorizedEvaluationSourceIds?: ReadonlySet<string>;
  /** Require evaluation sources to be disjoint from every checkpoint training source. */
  readonly requireDisjointSources?: boolean;
}

function resolveEvaluationSourceIds(
  checkpoint: Runtime30NeuralCheckpoint,
  options: Runtime30NeuralEvaluationOptions,
): ReadonlySet<string> {
  const training = new Set(checkpoint.sourceIds);
  if (options.authorizedEvaluationSourceIds === undefined) return training;
  const evaluation = options.authorizedEvaluationSourceIds;
  if (evaluation.size === 0) throw new Error("Evaluation requires at least one independently approved source ID.");
  if (options.requireDisjointSources !== true) {
    throw new Error("External evaluation source IDs require requireDisjointSources=true.");
  }
  for (const sourceId of evaluation) {
    if (typeof sourceId !== "string" || sourceId.trim().length === 0 || training.has(sourceId)) {
      throw new Error("Evaluation source provenance must be non-empty and disjoint from checkpoint training sources.");
    }
  }
  return evaluation;
}

export function evaluateRuntime30NeuralVocabularyCoverage(
  checkpoint: Runtime30NeuralCheckpoint,
  documents: readonly Runtime30NeuralEvaluationDocument[],
  options: Runtime30NeuralEvaluationOptions = {},
): Runtime30NeuralVocabularyCoverageReport {
  validateCheckpoint(checkpoint);
  if (!Array.isArray(documents) || documents.length === 0) {
    throw new Error("Neural vocabulary coverage requires non-empty evaluation documents.");
  }
  const approved = resolveEvaluationSourceIds(checkpoint, options);
  const vocabulary = new Set(checkpoint.vocabulary.filter(point => point !== "<unk>"));
  const perLanguage = new Map<string, {
    codePoints: number;
    inVocabularyCodePoints: number;
    distinct: Set<string>;
    covered: Set<string>;
  }>();
  for (const document of documents) {
    if (!document || !approved.has(document.sourceId)) {
      throw new Error("Vocabulary coverage blocked: source is not in the checkpoint provenance.");
    }
    if (!checkpoint.languageTags.includes(document.languageTag)) {
      throw new Error("Vocabulary coverage language is not represented by the checkpoint.");
    }
    if (typeof document.text !== "string" || document.text.length === 0) {
      throw new Error("Vocabulary coverage requires non-empty evaluation text.");
    }
    const metrics = perLanguage.get(document.languageTag) ?? {
      codePoints: 0,
      inVocabularyCodePoints: 0,
      distinct: new Set<string>(),
      covered: new Set<string>(),
    };
    for (const point of Array.from(normalizeUnicodeCanonical(document.text))) {
      metrics.codePoints++;
      metrics.distinct.add(point);
      if (vocabulary.has(point)) {
        metrics.inVocabularyCodePoints++;
        metrics.covered.add(point);
      }
    }
    perLanguage.set(document.languageTag, metrics);
  }
  const rows = [...perLanguage.entries()]
    .sort(([left], [right]) => compareOrdinal(left, right))
    .map(([languageTag, metrics]) => {
      const unknownCodePoints = metrics.codePoints - metrics.inVocabularyCodePoints;
      const unknownDistinctCodePoints = metrics.distinct.size - metrics.covered.size;
      return Object.freeze({
        languageTag,
        codePoints: metrics.codePoints,
        inVocabularyCodePoints: metrics.inVocabularyCodePoints,
        unknownCodePoints,
        codePointCoverage: metrics.codePoints === 0 ? 0 : metrics.inVocabularyCodePoints / metrics.codePoints,
        distinctCodePoints: metrics.distinct.size,
        coveredDistinctCodePoints: metrics.covered.size,
        unknownDistinctCodePoints,
        distinctCodePointCoverage: metrics.distinct.size === 0 ? 0 : metrics.covered.size / metrics.distinct.size,
      });
    });
  const codePoints = rows.reduce((sum, row) => sum + row.codePoints, 0);
  const inVocabularyCodePoints = rows.reduce((sum, row) => sum + row.inVocabularyCodePoints, 0);
  const distinct = new Set(rows.flatMap(row => {
    const language = perLanguage.get(row.languageTag);
    return language ? [...language.distinct].map(point => row.languageTag + "\\u0000" + point) : [];
  }));
  const coveredDistinct = rows.reduce((sum, row) => sum + row.coveredDistinctCodePoints, 0);
  return Object.freeze({
    codePoints,
    inVocabularyCodePoints,
    unknownCodePoints: codePoints - inVocabularyCodePoints,
    codePointCoverage: codePoints === 0 ? 0 : inVocabularyCodePoints / codePoints,
    distinctCodePoints: distinct.size,
    coveredDistinctCodePoints: coveredDistinct,
    unknownDistinctCodePoints: distinct.size - coveredDistinct,
    distinctCodePointCoverage: distinct.size === 0 ? 0 : coveredDistinct / distinct.size,
    languagesEvaluated: rows.length,
    perLanguage: Object.freeze(rows),
  });
}

/** Evaluate next-code-point prediction on a caller-supplied disjoint holdout. */
export function evaluateRuntime30NeuralModel(
  checkpoint: Runtime30NeuralCheckpoint,
  documents: readonly Runtime30NeuralEvaluationDocument[],
  options: Runtime30NeuralEvaluationOptions = {},
): Runtime30NeuralEvaluationReport {
  validateCheckpoint(checkpoint);
  const approved = resolveEvaluationSourceIds(checkpoint, options);
  const vocabulary=new Map(checkpoint.vocabulary.map((point,index)=>[point,index]));
  const unknownIndex=checkpoint.vocabulary.length-1;
  const perLanguage=new Map<string,{examples:number;loss:number;correct:number}>();
  for(const document of documents){
    if(!approved.has(document.sourceId))throw new Error("Evaluation blocked: source is not in the checkpoint provenance.");
    const languageIndex=checkpoint.languageTags.indexOf(document.languageTag);
    if(languageIndex<0)throw new Error("Evaluation language is not represented by the checkpoint.");
    const points=Array.from(normalizeUnicodeCanonical(document.text));
    if(points.length<2)continue;
    const metrics=perLanguage.get(document.languageTag)??{examples:0,loss:0,correct:0};
    const languageOffset=languageIndex*checkpoint.embeddingSize;
    for(let position=1;position<points.length;position++){
      const context=points.slice(Math.max(0,position-checkpoint.contextWindowSize),position);
      const contextScale=1/context.length,hidden=new Float64Array(checkpoint.embeddingSize);
      for(let dimension=0;dimension<checkpoint.embeddingSize;dimension++){
        let activation=checkpoint.languageEmbeddings[languageOffset+dimension]??0;
        for(let contextIndex=0;contextIndex<context.length;contextIndex++){
          const point=context[contextIndex]??"";
          const input=vocabulary.get(point)??unknownIndex;
          const distance=context.length-1-contextIndex;
          activation+=((checkpoint.embeddings[input*checkpoint.embeddingSize+dimension]??0)+
            (checkpoint.positionEmbeddings[distance*checkpoint.embeddingSize+dimension]??0))*contextScale;
        }
        hidden[dimension]=Math.tanh(activation);
      }
      const logits=new Float64Array(checkpoint.vocabulary.length);
      let maximum=Number.NEGATIVE_INFINITY,bestIndex=0;
      for(let token=0;token<logits.length;token++){
        let value=checkpoint.outputBias[token]??0;
        for(let dimension=0;dimension<checkpoint.embeddingSize;dimension++)
          value+=(checkpoint.outputWeights[token*checkpoint.embeddingSize+dimension]??0)*(hidden[dimension]??0);
        logits[token]=value;if(value>maximum){maximum=value;bestIndex=token;}
      }
      let denominator=0;
      for(let token=0;token<logits.length;token++){const probability=Math.exp((logits[token]??0)-maximum);logits[token]=probability;denominator+=probability;}
      const target=vocabulary.get(points[position]??"")??unknownIndex;
      metrics.loss-=Math.log(Math.max(Number.EPSILON,(logits[target]??0)/denominator));
      if(bestIndex===target)metrics.correct++;
      metrics.examples++;
    }
    perLanguage.set(document.languageTag,metrics);
  }
  const rows=[...perLanguage.entries()].sort(([a],[b])=>compareOrdinal(a,b)).map(([languageTag,metrics])=>({
    languageTag,examples:metrics.examples,
    meanNegativeLogLikelihood:metrics.loss/Math.max(1,metrics.examples),
    nextCodePointTop1Accuracy:metrics.correct/Math.max(1,metrics.examples),
  }));
  const examples=rows.reduce((sum,row)=>sum+row.examples,0);
  const totalLoss=rows.reduce((sum,row)=>sum+row.meanNegativeLogLikelihood*row.examples,0);
  const totalCorrect=rows.reduce((sum,row)=>sum+row.nextCodePointTop1Accuracy*row.examples,0);
  if(examples===0)throw new Error("Neural holdout evaluation requires at least one next-code-point example.");
  return Object.freeze({
    examples,meanNegativeLogLikelihood:totalLoss/examples,
    nextCodePointTop1Accuracy:totalCorrect/examples,
    languagesEvaluated:rows.length,perLanguage:Object.freeze(rows),
  });
}
