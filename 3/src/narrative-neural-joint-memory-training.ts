import { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
type NarrativeNeuralMemoryPairExample={readonly text:string;readonly language:string;readonly variant:string;readonly answer:boolean;readonly queryId:string};

export interface NarrativeNeuralJointMemoryRecord {
  readonly queryId:string; readonly sourceId:string; readonly workId:string;
  readonly language:string; readonly variant:string; readonly continuityId:string;
  readonly split:"train"|"calibration"|"test";
  readonly origin:"synthetic-test"|"project-original";
  readonly rightsVerified?:boolean; readonly rightsEvidenceUrl?:string; readonly licenseId?:string;
  readonly annotation:{readonly status:"weak-label"|"synthetic-fixture"|"human-adjudicated";readonly ruleId?:string;readonly reviewerReferences?:readonly string[]};
  readonly fragments:readonly {readonly fragmentId:string;readonly text:string;readonly sequenceIndex:number;readonly sequenceOffset?:number;
    readonly candidate:boolean;readonly evidenceId:string;readonly answer:boolean;readonly sourceWorkId?:string;readonly sourceSplit?:"train"|"calibration"|"test"}[];
  readonly query:{readonly text:string;readonly sequenceIndex:number;readonly sequenceOffset?:number};
}
type NarrativeNeuralMemoryFragment=NarrativeNeuralJointMemoryRecord["fragments"][number];
export interface NarrativeNeuralJointMemoryConfig {
  readonly allowWeakLabels?:boolean;
  readonly retrieval?:{readonly epochs?:number;readonly learningRate?:number;readonly seed?:number;readonly minimumAnswerableRecall?:number;
    readonly rankingEpochs?:number;readonly rankingLearningRate?:number;
    readonly rankingLearningRateCandidates?:readonly number[];
    readonly unanswerableQueryWeightCandidates?:readonly number[];
    readonly allowSyntheticTestData?:boolean;readonly allowWeakLabels?:boolean};
  readonly encoder?:{readonly learningRate?:number;readonly gradientClipNorm?:number;readonly bpttTokens?:number;
    readonly positiveClassWeight?:number;readonly maxEstimatedMultiplyAccumulateOperations?:number;
    readonly allowSyntheticTestData?:boolean;readonly allowWeakLabels?:boolean};
}
export interface NarrativeNeuralJointMemoryArtifact {
  readonly format:"comprension30-joint-narrative-memory";
  readonly encoderModelVersion:string;
  readonly weights:readonly number[];
  readonly bias:number;
  readonly noAnswerThreshold:number;
  readonly pairRepresentation?:"evidence-mean-query-interaction-v2"|"legacy-sequence-classifier-v1";
  readonly pairTokenWindow?:number;
  readonly training:Readonly<{labelQuality:string;queries:number;supervision:"train-only";
    encoderStrategy?:"baseline"|"adapted"|"legacy-baseline"}>;
}
export class NarrativeNeuralJointMemoryRetriever {
  readonly #artifact:NarrativeNeuralJointMemoryArtifact;
  constructor(artifact:NarrativeNeuralJointMemoryArtifact){
    invariant(artifact?.format==="comprension30-joint-narrative-memory"&&
      typeof artifact.encoderModelVersion==="string"&&artifact.encoderModelVersion.length>0&&
      Array.isArray(artifact.weights)&&artifact.weights.length>0&&artifact.weights.every(value=>Number.isFinite(value))&&
      Number.isFinite(artifact.bias)&&Number.isFinite(artifact.noAnswerThreshold)&&artifact.noAnswerThreshold>=0&&artifact.noAnswerThreshold<=1&&
      artifact.training?.supervision==="train-only"&&
      ["weak-label","human-adjudicated","synthetic-fixture"].includes(artifact.training.labelQuality)&&
      (artifact.training.encoderStrategy===undefined||
       artifact.training.encoderStrategy==="baseline"||artifact.training.encoderStrategy==="adapted"||
       artifact.training.encoderStrategy==="legacy-baseline")&&
      (artifact.pairRepresentation===undefined||artifact.pairRepresentation==="evidence-mean-query-interaction-v2"||
       artifact.pairRepresentation==="legacy-sequence-classifier-v1")&&
      (artifact.training.encoderStrategy!=="legacy-baseline"||
       artifact.pairRepresentation==="legacy-sequence-classifier-v1")&&
      (artifact.pairRepresentation!=="legacy-sequence-classifier-v1"||
       artifact.training.encoderStrategy==="legacy-baseline")&&
      (artifact.pairTokenWindow===undefined||Number.isSafeInteger(artifact.pairTokenWindow)&&
        artifact.pairTokenWindow>=16&&artifact.pairTokenWindow<=256),
      "Artefacto de recuperación neuronal inválido.");
    this.#artifact=Object.freeze({...artifact,weights:Object.freeze([...artifact.weights]),training:Object.freeze({...artifact.training})});
  }
  exportArtifact():NarrativeNeuralJointMemoryArtifact{return this.#artifact;}
  score(hiddenState:readonly number[]):number{
    invariant(this.#artifact.pairRepresentation!=="legacy-sequence-classifier-v1",
      "El baseline de clasificador secuencial puntúa pares completos mediante retrieve().");
    const logit=this.#artifact.weights.reduce((sum,w,index)=>sum+w*(hiddenState[index]??0),this.#artifact.bias);
    return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
  }
  retrieve(
    encoder:NarrativeNeuralSequenceEngine,
    query:string,
    candidates:readonly {readonly id:string;readonly text:string}[],
    language:string,
    variant:string
  ):Readonly<{ranked:readonly {id:string;score:number}[];answerable:boolean;abstained:boolean;selectedId:string|null}>{
    invariant(encoder.encoderModelVersion===this.#artifact.encoderModelVersion,
      "El recuperador y el codificador deben compartir la misma versión neuronal.");
    invariant(typeof query==="string"&&query.trim().length>0&&Array.isArray(candidates)&&candidates.length>0&&
      candidates.every(item=>typeof item.id==="string"&&item.id.length>0&&typeof item.text==="string"&&item.text.trim().length>0)&&
      new Set(candidates.map(item=>item.id)).size===candidates.length,
      "Consulta o candidatos de memoria inválidos.");
    const ranked=candidates.map(candidate=>{
      const pair=pairText(candidate.text,query);
      const score=this.#artifact.pairRepresentation==="legacy-sequence-classifier-v1"
        ?positiveProbability(encoder,pair,language,variant)
        :this.score(this.#artifact.pairRepresentation==="evidence-mean-query-interaction-v2"
          ?encoder.encodeMemoryPair(pair,language,variant,this.#artifact.pairTokenWindow??24)
          :encoder.advanceMemory(pair,language,variant).hiddenState);
      return Object.freeze({id:candidate.id,score});
    }).sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
    const best=ranked[0]!;
    const answerable=best.score>=this.#artifact.noAnswerThreshold;
    return Object.freeze({ranked:Object.freeze(ranked),answerable,abstained:!answerable,
      selectedId:answerable?best.id:null});
  }
}
function invariant(ok:unknown,message:string):asserts ok{if(!ok)throw new TypeError(message);}
function pairText(fragment:string,query:string):string{return fragment+" [QUERY] "+query;}
function positiveProbability(engine:NarrativeNeuralSequenceEngine,text:string,language:string,variant:string):number{
  const state=engine.advanceMemory(text,language,variant);
  const prediction=engine.predictFromMemoryState("memory",state,0);
  return prediction.alternatives.find(x=>x.label==="signal-present")?.probability??0;
}
function nll(rows:readonly {probability:number;answer:boolean}[]):number{
  if(rows.length===0)return 0;
  return rows.reduce((sum,row)=>sum-(row.answer?Math.log(Math.max(row.probability,1e-12)):
    Math.log(Math.max(1-row.probability,1e-12))),0)/rows.length;
}

function summarizeMemoryCalibrationAtThreshold(
  rows:readonly {readonly probability:number;readonly answer:boolean}[],threshold:number
):Readonly<{answerableRecall:number;noAnswerRecall:number;balancedAccuracy:number}>{
  const answerable=rows.filter(row=>row.answer);
  const unanswerable=rows.filter(row=>!row.answer);
  const answerableRecall=answerable.length
    ?answerable.filter(row=>row.probability>=threshold).length/answerable.length:0;
  const noAnswerRecall=unanswerable.length
    ?unanswerable.filter(row=>row.probability<threshold).length/unanswerable.length:0;
  return Object.freeze({answerableRecall,noAnswerRecall,balancedAccuracy:(answerableRecall+noAnswerRecall)/2});
}

/** Plug-in binomial SE; it does not include uncertainty from fitting the threshold on these same rows. */
function memoryBalancedAccuracyStandardError(
  rows:readonly {readonly probability:number;readonly answer:boolean}[],
  metrics:Readonly<{answerableRecall:number;noAnswerRecall:number}>
):number{
  const answerableCount=rows.filter(row=>row.answer).length;
  const unanswerableCount=rows.length-answerableCount;
  if(answerableCount===0||unanswerableCount===0)return Number.POSITIVE_INFINITY;
  const answerableVariance=metrics.answerableRecall*(1-metrics.answerableRecall)/answerableCount;
  const noAnswerVariance=metrics.noAnswerRecall*(1-metrics.noAnswerRecall)/unanswerableCount;
  return Math.sqrt((answerableVariance+noAnswerVariance)/4);
}

type QuerywiseMemoryCandidate={readonly features:readonly number[];readonly answer:boolean};
type QuerywiseMemoryGroup={readonly answerable:boolean;readonly candidates:readonly QuerywiseMemoryCandidate[]};
function sigmoidStable(value:number):number{return 1/(1+Math.exp(-Math.max(-40,Math.min(40,value))));}
function softplusStable(value:number):number{return Math.max(value,0)+Math.log1p(Math.exp(-Math.abs(value)));}
/**
 * Refines the retrieval head with the actual query-level objective: rank the
 * single prior evidence above distractors, or suppress every candidate when
 * the query is unanswerable. Only the retrieval head changes in this stage.
 */
function trainQuerywiseMemoryHead(
  initialHead:Readonly<{weights:readonly number[];bias:number}>,
  groups:readonly QuerywiseMemoryGroup[],
  config:Readonly<{epochs:number;learningRate:number;seed:number;gradientClipNorm:number;unanswerableQueryWeight:number}>
):Readonly<{head:Readonly<{weights:readonly number[];bias:number}>;report:Readonly<Record<string,any>>}>{
  const hiddenSize=initialHead.weights.length;
  invariant(hiddenSize>0&&initialHead.weights.every(Number.isFinite)&&Number.isFinite(initialHead.bias),
    "La cabeza inicial de ranking de memoria es inválida.");
  invariant(groups.length>0&&Number.isSafeInteger(config.epochs)&&config.epochs>=1&&config.epochs<=100&&
    Number.isFinite(config.learningRate)&&config.learningRate>0&&config.learningRate<=0.5&&
    Number.isFinite(config.unanswerableQueryWeight)&&config.unanswerableQueryWeight>=0.1&&config.unanswerableQueryWeight<=16&&
    Number.isSafeInteger(config.seed)&&Number.isFinite(config.gradientClipNorm)&&config.gradientClipNorm>0,
    "La configuración de ranking por consulta es inválida.");
  let answerableQueries=0,unanswerableQueries=0;
  for(const group of groups){
    invariant(group&&Array.isArray(group.candidates)&&group.candidates.length>=2&&
      group.candidates.every(candidate=>Array.isArray(candidate.features)&&candidate.features.length===hiddenSize&&
        candidate.features.every(Number.isFinite)&&typeof candidate.answer==="boolean"),
      "El grupo de memoria debe contener al menos dos representaciones finitas.");
    const positives=group.candidates.filter(candidate=>candidate.answer).length;
    invariant(group.answerable?positives===1:positives===0,
      "Cada consulta respondible necesita una evidencia y cada consulta no respondible debe carecer de evidencia positiva.");
    if(group.answerable)answerableQueries++;else unanswerableQueries++;
  }
  // Preserve the source training query prior; calibration alone selects
  // how strongly the final head should suppress no-evidence candidates.
  const answerableQueryWeight=1;
  const unanswerableQueryWeight=config.unanswerableQueryWeight;
  let weights=[...initialHead.weights],bias=initialHead.bias;
  let gradientNormSum=0,maximumGradientNorm=0,gradientClippedSteps=0,steps=0;
  let randomState=config.seed>>>0||1;
  const random=()=>{randomState^=randomState<<13;randomState^=randomState>>>17;randomState^=randomState<<5;return (randomState>>>0)/4294967296;};
  const scoresFor=(group:QuerywiseMemoryGroup,currentWeights:readonly number[],currentBias:number)=>
    group.candidates.map(candidate=>candidate.features.reduce((sum,value,index)=>sum+currentWeights[index]!*value,currentBias));
  const evaluate=(currentWeights:readonly number[],currentBias:number)=>{
    let weightedLoss=0,totalWeight=0,rankCorrect=0,rankTotal=0;
    for(const group of groups){
      const weight=group.answerable?answerableQueryWeight:unanswerableQueryWeight;
      const scores=scoresFor(group,currentWeights,currentBias);
      let loss=0;
      if(group.answerable){
        const positiveIndex=group.candidates.findIndex(candidate=>candidate.answer);
        const maximum=Math.max(...scores);
        const logNormalizer=maximum+Math.log(scores.reduce((sum,score)=>sum+Math.exp(score-maximum),0));
        const positiveScore=scores[positiveIndex]!;
        const negativeScores=scores.filter((_,index)=>index!==positiveIndex);
        loss=logNormalizer-positiveScore+0.25*softplusStable(-positiveScore)+
          0.10*negativeScores.reduce((sum,score)=>sum+softplusStable(score),0)/negativeScores.length;
        const winner=scores.indexOf(Math.max(...scores));
        rankCorrect+=group.candidates[winner]!.answer?1:0;rankTotal++;
      }else{
        loss=scores.reduce((sum,score)=>sum+softplusStable(score),0)/scores.length;
      }
      weightedLoss+=weight*loss;totalWeight+=weight;
    }
    return {loss:totalWeight?weightedLoss/totalWeight:0,
      answerableTop1Accuracy:rankTotal?rankCorrect/rankTotal:0};
  };
  const initial=evaluate(weights,bias);
  for(let epoch=0;epoch<config.epochs;epoch++){
    const order=groups.map((_,index)=>index);
    for(let index=order.length-1;index>0;index--){
      const swap=Math.floor(random()*(index+1));
      [order[index],order[swap]]=[order[swap]!,order[index]!];
    }
    for(const groupIndex of order){
      const group=groups[groupIndex]!;
      const scores=scoresFor(group,weights,bias);
      const deltas=new Array<number>(scores.length).fill(0);
      const groupWeight=group.answerable?answerableQueryWeight:unanswerableQueryWeight;
      if(group.answerable){
        const maximum=Math.max(...scores);
        const exponentials=scores.map(score=>Math.exp(score-maximum));
        const denominator=exponentials.reduce((sum,value)=>sum+value,0);
        const positiveIndex=group.candidates.findIndex(candidate=>candidate.answer);
        const negativeCount=scores.length-1;
        for(let index=0;index<scores.length;index++){
          const probability=exponentials[index]!/denominator;
          deltas[index]=probability-(index===positiveIndex?1:0);
          deltas[index]=(deltas[index]??0)+(index===positiveIndex
            ?0.25*(sigmoidStable(scores[index]!)-1)
            :0.10*sigmoidStable(scores[index]!)/negativeCount);
        }
      }else{
        for(let index=0;index<scores.length;index++)
          deltas[index]=sigmoidStable(scores[index]!)/scores.length;
      }
      const gradient=new Float64Array(hiddenSize);
      let biasGradient=0;
      for(let candidateIndex=0;candidateIndex<group.candidates.length;candidateIndex++){
        const delta=deltas[candidateIndex]!*groupWeight;
        biasGradient+=delta;
        for(let dimension=0;dimension<hiddenSize;dimension++)
          gradient[dimension]=(gradient[dimension]??0)+delta*group.candidates[candidateIndex]!.features[dimension]!;
      }
      const norm=Math.sqrt(gradient.reduce((sum,value)=>sum+value*value,biasGradient*biasGradient));
      invariant(Number.isFinite(norm),"Gradiente de ranking por consulta no finito.");
      gradientNormSum+=norm;maximumGradientNorm=Math.max(maximumGradientNorm,norm);steps++;
      const scale=norm>config.gradientClipNorm?config.gradientClipNorm/norm:1;
      if(scale<1)gradientClippedSteps++;
      for(let dimension=0;dimension<hiddenSize;dimension++)
        weights[dimension]=weights[dimension]!-config.learningRate*scale*gradient[dimension]!;
      bias-=config.learningRate*scale*biasGradient;
    }
  }
  const final=evaluate(weights,bias);
  const candidateCount=groups.reduce((sum,group)=>sum+group.candidates.length,0);
  // Includes score/gradient work per epoch plus initial/final calibration-free
  // train diagnostics; the caller reserves this bound for every candidate.
  const estimatedMultiplyAccumulateOperations=candidateCount*hiddenSize*(3*config.epochs+2);
  invariant(Number.isSafeInteger(estimatedMultiplyAccumulateOperations),
    "El coste estimado del ranking por consulta excede el rango entero seguro.");
  return Object.freeze({
    head:Object.freeze({weights:Object.freeze(weights),bias}),
    report:Object.freeze({
      objective:"querywise-listwise-ranking-plus-abstention-bce-v1",
      trainingSplit:"train-only",queries:groups.length,answerableQueries,unanswerableQueries,
      answerableQueryWeight,unanswerableQueryWeight,epochs:config.epochs,learningRate:config.learningRate,
      initialTrainingLoss:initial.loss,finalTrainingLoss:final.loss,
      initialAnswerableTop1Accuracy:initial.answerableTop1Accuracy,
      finalAnswerableTop1Accuracy:final.answerableTop1Accuracy,
      meanGradientNorm:steps?gradientNormSum/steps:0,maximumGradientNorm,
      gradientClippedSteps,estimatedMultiplyAccumulateOperations
    })
  });
}
/**
 * Select a query-level abstention threshold using class-conditional recall.
 * Maximize no-answer recall subject to a minimum answerable-evidence recall floor.
 * Ties prefer answerable recall, then a threshold nearest the neutral midpoint.
 */
export function selectNarrativeNeuralMemoryThreshold(
  rows:readonly {probability:number;answer:boolean}[],minimumAnswerableRecall=0.5
):number{
  invariant(Array.isArray(rows)&&rows.every(row=>row!==null&&typeof row==="object"&&
    Number.isFinite(row.probability)&&row.probability>=0&&row.probability<=1&&typeof row.answer==="boolean"),
    "Las probabilidades de calibración deben estar entre cero y uno.");
  invariant(Number.isFinite(minimumAnswerableRecall)&&minimumAnswerableRecall>=0&&minimumAnswerableRecall<=1,
    "El recall mínimo de evidencia debe estar entre cero y uno.");
  if(rows.length===0||!rows.some(x=>x.answer)||!rows.some(x=>!x.answer))return 0.5;
  const thresholds=[...new Set([0,0.5,1,...rows.map(x=>x.probability)])].sort((a,b)=>a-b);
  let bestFeasible:number|undefined,bestFeasibleNoAnswerRecall=-1,bestFeasibleRecall=-1;
  let bestFallback=0.5,bestFallbackRecall=-1,bestFallbackBalancedAccuracy=-1;
  const closerToNeutral=(candidate:number,current:number)=>Math.abs(candidate-0.5)<Math.abs(current-0.5);
  for(const threshold of thresholds){
    let tp=0,fp=0,tn=0,fn=0;
    for(const row of rows){
      const predicted=row.probability>=threshold;
      if(row.answer&&predicted)tp++;
      else if(row.answer)fn++;
      else if(predicted)fp++;
      else tn++;
    }
    const answerableRecall=tp+fn?tp/(tp+fn):0;
    const noAnswerRecall=tn+fp?tn/(tn+fp):0;
    const balancedAccuracy=(answerableRecall+noAnswerRecall)/2;
    if(answerableRecall>=minimumAnswerableRecall&&
      (noAnswerRecall>bestFeasibleNoAnswerRecall+1e-12||
       (Math.abs(noAnswerRecall-bestFeasibleNoAnswerRecall)<=1e-12&&
        (answerableRecall>bestFeasibleRecall+1e-12||
         (Math.abs(answerableRecall-bestFeasibleRecall)<=1e-12&&
          (bestFeasible===undefined||closerToNeutral(threshold,bestFeasible))))))){
      bestFeasible=threshold;bestFeasibleNoAnswerRecall=noAnswerRecall;bestFeasibleRecall=answerableRecall;
    }
    if(answerableRecall>bestFallbackRecall+1e-12||
      (Math.abs(answerableRecall-bestFallbackRecall)<=1e-12&&
       (balancedAccuracy>bestFallbackBalancedAccuracy+1e-12||
        (Math.abs(balancedAccuracy-bestFallbackBalancedAccuracy)<=1e-12&&closerToNeutral(threshold,bestFallback))))){
      bestFallback=threshold;bestFallbackRecall=answerableRecall;bestFallbackBalancedAccuracy=balancedAccuracy;
    }
  }
  // If the requested floor is unattainable, preserve as much evidence recall as possible.
  return bestFeasible??bestFallback;
}
/**
 * Summarize the calibration-only abstention frontier without using test labels.
 * This exposes whether the evidence-recall floor leaves room to reject
 * unanswerable queries, rather than hiding the trade-off in one threshold.
 */
export function summarizeNarrativeNeuralMemoryThresholdFrontier(
  rows:readonly {probability:number;answer:boolean}[],minimumAnswerableRecall=0.5
):Readonly<{status:"compared"|"insufficient-class-support";minimumAnswerableRecall:number;
  feasibleThresholdCount:number;maximumNoAnswerRecallAtAnswerableFloor:number|null;
  thresholdForMaximumNoAnswerRecall:number|null;answerableRecallAtMaximumNoAnswerRecall:number|null;
  balancedAccuracyAtMaximumNoAnswerRecall:number|null}>{
  invariant(Array.isArray(rows)&&rows.every(row=>row!==null&&typeof row==="object"&&
    Number.isFinite(row.probability)&&row.probability>=0&&row.probability<=1&&typeof row.answer==="boolean"),
    "Las probabilidades de calibración deben estar entre cero y uno.");
  invariant(Number.isFinite(minimumAnswerableRecall)&&minimumAnswerableRecall>=0&&minimumAnswerableRecall<=1,
    "El recall mínimo de evidencia debe estar entre cero y uno.");
  if(rows.length===0||!rows.some(row=>row.answer)||!rows.some(row=>!row.answer)){
    return Object.freeze({status:"insufficient-class-support",minimumAnswerableRecall,
      feasibleThresholdCount:0,maximumNoAnswerRecallAtAnswerableFloor:null,
      thresholdForMaximumNoAnswerRecall:null,answerableRecallAtMaximumNoAnswerRecall:null,
      balancedAccuracyAtMaximumNoAnswerRecall:null});
  }
  const thresholds=[...new Set([0,0.5,1,...rows.map(row=>row.probability)])].sort((a,b)=>a-b);
  let best:{threshold:number;answerableRecall:number;noAnswerRecall:number;balancedAccuracy:number}|undefined;
  let feasibleThresholdCount=0;
  for(const threshold of thresholds){
    let tp=0,fn=0,tn=0,fp=0;
    for(const row of rows){
      const predicted=row.probability>=threshold;
      if(row.answer&&predicted)tp++;
      else if(row.answer)fn++;
      else if(predicted)fp++;
      else tn++;
    }
    const answerableRecall=tp/(tp+fn),noAnswerRecall=tn/(tn+fp);
    if(answerableRecall+1e-12<minimumAnswerableRecall)continue;
    feasibleThresholdCount++;
    const balancedAccuracy=(answerableRecall+noAnswerRecall)/2;
    if(!best||noAnswerRecall>best.noAnswerRecall+1e-12||
      (Math.abs(noAnswerRecall-best.noAnswerRecall)<=1e-12&&
       (answerableRecall>best.answerableRecall+1e-12||
        (Math.abs(answerableRecall-best.answerableRecall)<=1e-12&&
         Math.abs(threshold-0.5)<Math.abs(best.threshold-0.5))))) {
      best={threshold,answerableRecall,noAnswerRecall,balancedAccuracy};
    }
  }
  return Object.freeze({status:"compared",minimumAnswerableRecall,feasibleThresholdCount,
    maximumNoAnswerRecallAtAnswerableFloor:best?.noAnswerRecall??null,
    thresholdForMaximumNoAnswerRecall:best?.threshold??null,
    answerableRecallAtMaximumNoAnswerRecall:best?.answerableRecall??null,
    balancedAccuracyAtMaximumNoAnswerRecall:best?.balancedAccuracy??null});
}
export type NarrativeNeuralMemoryEncoderArtifact=ReturnType<NarrativeNeuralSequenceEngine["exportArtifact"]>;
export function loadNarrativeNeuralJointMemory(
  encoderArtifact:NarrativeNeuralMemoryEncoderArtifact,
  retrievalArtifact:NarrativeNeuralJointMemoryArtifact
):Readonly<{encoder:NarrativeNeuralSequenceEngine;retrieval:NarrativeNeuralJointMemoryRetriever}>{
  const encoder=NarrativeNeuralSequenceEngine.fromArtifact(encoderArtifact);
  const encoderStrategy=retrievalArtifact.training.encoderStrategy;
  invariant(encoderStrategy==="baseline"||encoderStrategy==="legacy-baseline"
    ?encoder.classificationHeadsCompatible===true:
    encoderStrategy==="adapted"||encoderStrategy===undefined
      ?encoder.classificationHeadsCompatible===false:false,
    "La compatibilidad de las ocho cabezas debe coincidir con la estrategia de codificador seleccionada.");
  invariant(retrievalArtifact.encoderModelVersion===encoder.encoderModelVersion,
    "El recuperador y el codificador pertenecen a versiones neuronales distintas.");
  invariant(retrievalArtifact.weights.length===encoderArtifact.hiddenSize,
    "La dimensión de la cabeza de recuperación no coincide con el codificador.");
  return Object.freeze({encoder,retrieval:new NarrativeNeuralJointMemoryRetriever(retrievalArtifact)});
}

export function trainNarrativeNeuralJointMemory(
  baseEncoder:NarrativeNeuralSequenceEngine,
  records:readonly NarrativeNeuralJointMemoryRecord[],
  config:NarrativeNeuralJointMemoryConfig={}
):Readonly<{encoder:NarrativeNeuralSequenceEngine;retrieval:NarrativeNeuralJointMemoryRetriever;report:Readonly<Record<string,any>>}>{
  invariant(baseEncoder instanceof NarrativeNeuralSequenceEngine,"El codificador base debe ser un motor secuencial propio.");
  invariant(baseEncoder.classificationHeadsCompatible,
    "El candidato de referencia requiere las ocho cabezas originales compatibles.");
  invariant(Array.isArray(records)&&records.length>=3,"Se requieren consultas train, calibration y test.");
  const retrievalConfig=config.retrieval??{},encoderConfig=config.encoder??{};
  const minimumAnswerableRecall=retrievalConfig.minimumAnswerableRecall??0.5;
  invariant(Number.isFinite(minimumAnswerableRecall)&&minimumAnswerableRecall>=0&&minimumAnswerableRecall<=1,
    "El recall mínimo de evidencia debe estar entre cero y uno.");
  const annotationKinds=new Set(records.map(record=>record.annotation?.status));
  invariant(annotationKinds.size===1&&["weak-label","synthetic-fixture","human-adjudicated"].includes(String([...annotationKinds][0])),
    "La supervisión de memoria debe tener una única calidad explícita y reconocida en todo el conjunto.");
  const weak=annotationKinds.has("weak-label");
  const labelQuality=[...annotationKinds][0] as "weak-label"|"synthetic-fixture"|"human-adjudicated";
  if(weak){
    invariant(records.every(record=>record.origin==="project-original"),
      "Las etiquetas débiles solo pueden proceder de escritos originales internos.");
    invariant(config.allowWeakLabels===true&&retrievalConfig.allowWeakLabels===true&&encoderConfig.allowWeakLabels===true,
      "Las etiquetas débiles internas requieren opt-in explícito en los tres niveles.");
  }
  const workSplits=new Map<string,string>(),queryIds=new Set<string>();
  for(const record of records){
    invariant(record&&typeof record==="object"&&typeof record.queryId==="string"&&record.queryId.length>0&&
      typeof record.sourceId==="string"&&record.sourceId.trim().length>0&&
      typeof record.workId==="string"&&record.workId.length>0&&["train","calibration","test"].includes(record.split)&&
      typeof record.language==="string"&&typeof record.variant==="string"&&
      typeof record.query?.text==="string"&&record.query.text.trim().length>0&&
      Number.isSafeInteger(record.query.sequenceIndex)&&record.query.sequenceIndex>=0&&
      (record.query.sequenceOffset===undefined||Number.isSafeInteger(record.query.sequenceOffset)&&record.query.sequenceOffset>=0)&&
      Array.isArray(record.fragments)&&record.fragments.length>=2,
      "Consulta de memoria inválida.");
    const allowedVariants=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    invariant(Array.isArray(allowedVariants)&&allowedVariants.includes(record.variant),
      "La consulta de memoria debe usar una pareja exacta idioma/variante del catálogo 30/97.");
    invariant(!queryIds.has(record.queryId),"ID de consulta duplicado.");queryIds.add(record.queryId);
    const previous=workSplits.get(record.workId);
    invariant(!previous||previous===record.split,"Fuga de obra train/calibration: "+record.workId);
    workSplits.set(record.workId,record.split);
    invariant(record.continuityId===record.workId,"La continuidad debe coincidir con la identidad de obra.");
    invariant(record.origin!==("external-corpus" as NarrativeNeuralJointMemoryRecord["origin"]),
      "El corpus externo está prohibido para entrenamiento y evaluación neuronal del Área 3.");
    if(record.origin==="project-original"){
      if(record.annotation.status==="weak-label"){
        invariant(record.licenseId==="project-created-internal"&&record.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"&&record.rightsVerified===true,
          "Las etiquetas débiles internas requieren opt-in explícito y procedencia canónica de la colección original.");
      }
    }else invariant(record.origin==="synthetic-test"&&labelQuality==="synthetic-fixture"&&retrievalConfig.allowSyntheticTestData===true&&encoderConfig.allowSyntheticTestData===true,
      "Los datos sintéticos requieren etiqueta synthetic-fixture y opt-in explícito en recuperación y codificador.");
    invariant(record.annotation.status===labelQuality,
      "La calidad de supervisión debe coincidir en todos los registros.");
    if(labelQuality==="human-adjudicated"){
      const reviewers=record.annotation.reviewerReferences;
      invariant(record.origin==="project-original"&&record.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"&&
        record.rightsVerified===true&&record.licenseId==="project-created-internal",
        "La supervisión humana requiere procedencia original canónica, derechos verificados y licencia identificada.");
      invariant(Array.isArray(reviewers)&&reviewers.length>=2&&
        reviewers.every(reference=>typeof reference==="string"&&reference.trim().length>0)&&new Set(reviewers).size===reviewers.length,
        "La supervisión humana requiere dos referencias independientes y distintas por consulta original.");
    }
    if(record.annotation.status==="weak-label")invariant(record.origin==="project-original"&&typeof record.annotation.ruleId==="string"&&record.annotation.ruleId.trim().length>0,
      "La supervisión débil interna requiere procedencia original y regla trazable.");
    invariant(record.fragments.every((fragment:NarrativeNeuralMemoryFragment)=>typeof fragment.fragmentId==="string"&&fragment.fragmentId.length>0&&
      typeof fragment.text==="string"&&fragment.text.trim().length>0&&typeof fragment.sequenceIndex==="number"&&
      Number.isSafeInteger(fragment.sequenceIndex)&&fragment.sequenceIndex>=0&&
      (fragment.sequenceOffset===undefined||Number.isSafeInteger(fragment.sequenceOffset)&&fragment.sequenceOffset>=0)&&
      typeof fragment.answer==="boolean"&&fragment.candidate===true&&typeof fragment.evidenceId==="string"&&fragment.evidenceId.length>0&&
      (fragment.sourceWorkId===undefined||(typeof fragment.sourceWorkId==="string"&&fragment.sourceWorkId.length>0))&&
      (fragment.sourceSplit===undefined||fragment.sourceSplit===record.split))&&
      new Set(record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>fragment.fragmentId)).size===record.fragments.length,
      "Los fragmentos de memoria deben ser únicos, tener secuencia válida y pertenecer a su partición.");
    invariant(record.fragments.filter((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer).length<=1,"Una consulta no puede tener más de una respuesta positiva.");
    for(const fragment of record.fragments){
      const sourceWorkId=fragment.sourceWorkId??record.workId;
      const sourceSplit=fragment.sourceSplit??record.split;
      if(sourceWorkId===record.workId){
        const earlierParagraph=fragment.sequenceIndex<record.query.sequenceIndex;
        const earlierWithinParagraph=fragment.sequenceIndex===record.query.sequenceIndex&&
          fragment.sequenceOffset!==undefined&&record.query.sequenceOffset!==undefined&&
          fragment.sequenceOffset<record.query.sequenceOffset;
        invariant(earlierParagraph||earlierWithinParagraph,
          "Los fragmentos de la misma obra deben ser anteriores a la consulta según el índice y el offset de origen.");
      }
      const knownSourceSplit=workSplits.get(sourceWorkId);
      invariant(!knownSourceSplit||knownSourceSplit===sourceSplit,"Fuga de obra en fragmento candidato: "+sourceWorkId);
      workSplits.set(sourceWorkId,sourceSplit);
      if(fragment.answer)invariant(sourceWorkId===record.workId,"La evidencia positiva debe proceder de la misma obra que la consulta.");
    }
  }
  const training=records.filter(x=>x.split==="train"),calibration=records.filter(x=>x.split==="calibration"),test=records.filter(x=>x.split==="test");
  invariant(training.length>=2&&calibration.length>=1&&test.length>=1,"Se requieren particiones train, calibration y test no vacías.");
  const pairs:NarrativeNeuralMemoryPairExample[]=[];
  for(const record of training)for(const fragment of record.fragments){
    pairs.push({text:pairText(fragment.text,record.query.text),language:record.language,variant:record.variant,
      answer:fragment.answer,queryId:record.queryId});
  }
  invariant(pairs.some(x=>x.answer)&&pairs.some(x=>!x.answer),"El entrenamiento necesita evidencia positiva y distractores negativos.");
  const rankingEpochs=retrievalConfig.rankingEpochs??4;
  const rankingLearningRate=retrievalConfig.rankingLearningRate??0.001;
  const rankingLearningRateCandidates=retrievalConfig.rankingLearningRateCandidates??[rankingLearningRate];
  const unanswerableQueryWeightCandidates=retrievalConfig.unanswerableQueryWeightCandidates??[1];
  invariant(Number.isSafeInteger(rankingEpochs)&&rankingEpochs>=1&&rankingEpochs<=100&&
    Number.isFinite(rankingLearningRate)&&rankingLearningRate>0&&rankingLearningRate<=0.5&&
    Array.isArray(rankingLearningRateCandidates)&&rankingLearningRateCandidates.length>=1&&
    rankingLearningRateCandidates.length<=4&&rankingLearningRateCandidates.every(rate=>
      Number.isFinite(rate)&&rate>0&&rate<=0.5)&&
    new Set(rankingLearningRateCandidates).size===rankingLearningRateCandidates.length&&
    Array.isArray(unanswerableQueryWeightCandidates)&&unanswerableQueryWeightCandidates.length>=1&&
    unanswerableQueryWeightCandidates.length<=8&&unanswerableQueryWeightCandidates.every(weight=>
      Number.isFinite(weight)&&weight>=0.1&&weight<=16)&&
    new Set(unanswerableQueryWeightCandidates).size===unanswerableQueryWeightCandidates.length,
    "La configuración del ranking por consulta es inválida.");
  const hiddenSize=baseEncoder.exportArtifact().hiddenSize;
  // Reserve a complete ranking sweep for both encoder choices: adapted BPTT and
  // the untouched baseline. The baseline is a genuine calibration competitor,
  // not merely a report row; selection must be able to preserve it.
  const rankingEstimatedOperations=pairs.length*hiddenSize*(3*rankingEpochs+2)*
    unanswerableQueryWeightCandidates.length*rankingLearningRateCandidates.length*2;
  invariant(Number.isSafeInteger(rankingEstimatedOperations),
    "El coste estimado del ranking por consulta excede el rango entero seguro.");
  const totalMemoryOperationAllowance=encoderConfig.maxEstimatedMultiplyAccumulateOperations;
  const bpttOperationAllowance=totalMemoryOperationAllowance===undefined
    ?undefined:totalMemoryOperationAllowance-rankingEstimatedOperations;
  invariant(bpttOperationAllowance===undefined||bpttOperationAllowance>=0,
    "COMPRENSION30_MEMORY_COMPUTE_BUDGET_EXCEEDED: el ranking por consulta excede el presupuesto restante antes de BPTT.");
  const initialEncoderModelVersion=baseEncoder.encoderModelVersion;
  // Balance the recurrent query-level objective using train-only class counts.
  // This prevents the majority no-answer class from dominating encoder BPTT.
  const answerableTrainingQueries=training.filter((record:NarrativeNeuralJointMemoryRecord)=>
    record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)).length;
  const unanswerableTrainingQueries=training.length-answerableTrainingQueries;
  const trainDerivedUnanswerableQueryWeight=unanswerableTrainingQueries>0
    ?Math.max(0.1,Math.min(16,answerableTrainingQueries/unanswerableTrainingQueries)):1;
  const trained=baseEncoder.trainMemoryPairAdapter(pairs,{
    epochs:retrievalConfig.epochs??8,
    encoderLearningRate:encoderConfig.learningRate??0.001,
    retrievalLearningRate:retrievalConfig.learningRate??0.005,
    gradientClipNorm:encoderConfig.gradientClipNorm??5,seed:retrievalConfig.seed??301214,
    bpttTokens:encoderConfig.bpttTokens??256,positiveClassWeight:encoderConfig.positiveClassWeight??1,
    querywiseRanking:true,unanswerableQueryWeight:trainDerivedUnanswerableQueryWeight,
    ...(bpttOperationAllowance!==undefined
      ?{maxEstimatedMultiplyAccumulateOperations:bpttOperationAllowance}:{})
  });
  const encoder=trained.engine;
  let finalStateIndex=0;
  const trainingGroups=training.map((record:NarrativeNeuralJointMemoryRecord)=>{
    const candidates=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
      const features=trained.finalStates[finalStateIndex++];
      invariant(Array.isArray(features)&&features.length===hiddenSize&&features.every(Number.isFinite),
        "Falta una representación neuronal final para un candidato de entrenamiento.");
      return Object.freeze({features,answer:fragment.answer});
    });
    const answerable=candidates.some((candidate:QuerywiseMemoryCandidate)=>candidate.answer);
    return Object.freeze({answerable,candidates:Object.freeze(candidates)});
  });
  invariant(finalStateIndex===trained.finalStates.length,
    "Las representaciones finales no coinciden con el orden de los pares de entrenamiento.");
  const rankingCandidateResults=unanswerableQueryWeightCandidates.flatMap((unanswerableQueryWeight)=>
    rankingLearningRateCandidates.map(candidateLearningRate=>{
      const result=trainQuerywiseMemoryHead(trained.retrievalHead,trainingGroups,{
        epochs:rankingEpochs,learningRate:candidateLearningRate,
        seed:(retrievalConfig.seed??301214)+17,
        gradientClipNorm:encoderConfig.gradientClipNorm??5,unanswerableQueryWeight
      });
      const calibrationRows=calibration.map(record=>{
        const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
          const representation=encoder.encodeMemoryPair(pairText(fragment.text,record.query.text),
            record.language,record.variant,encoderConfig.bpttTokens??256);
          const logit=result.head.weights.reduce((sum,weight,index)=>sum+weight*representation[index]!,result.head.bias);
          return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
        });
        return {probability:Math.max(...probabilities),answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
      });
      const threshold=selectNarrativeNeuralMemoryThreshold(calibrationRows,minimumAnswerableRecall);
      const calibrationMetrics=summarizeMemoryCalibrationAtThreshold(calibrationRows,threshold);
      return Object.freeze({source:"adapted" as const,encoder,result,unanswerableQueryWeight,
        rankingLearningRate:candidateLearningRate,calibrationRows,threshold,calibrationMetrics});
    }));
  // Train an equivalent query-wise retrieval head on the unchanged baseline
  // representations. This lets the untouched encoder compete on the same
  // train-only objective and calibration-only selection protocol.
  const baselineTrainingGroups=training.map((record:NarrativeNeuralJointMemoryRecord)=>Object.freeze({
    answerable:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer),
    candidates:Object.freeze(record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>Object.freeze({
      features:baseEncoder.encodeMemoryPair(pairText(fragment.text,record.query.text),
        record.language,record.variant,encoderConfig.bpttTokens??256),
      answer:fragment.answer
    })))
  }));
  // Do not transplant the adapted head into the baseline feature space.
  // Start a fresh, deterministic linear head and learn it only from train pairs.
  const baselineInitialRetrievalHead=Object.freeze({weights:Object.freeze(new Array<number>(hiddenSize).fill(0)),bias:0});
  const baselineRankingCandidateResults=unanswerableQueryWeightCandidates.flatMap((unanswerableQueryWeight)=>
    rankingLearningRateCandidates.map(candidateLearningRate=>{
      const result=trainQuerywiseMemoryHead(baselineInitialRetrievalHead,baselineTrainingGroups,{
        epochs:rankingEpochs,learningRate:candidateLearningRate,
        seed:(retrievalConfig.seed??301214)+17,
        gradientClipNorm:encoderConfig.gradientClipNorm??5,unanswerableQueryWeight
      });
      const calibrationRows=calibration.map((record:NarrativeNeuralJointMemoryRecord)=>{
        const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
          const representation=baseEncoder.encodeMemoryPair(pairText(fragment.text,record.query.text),
            record.language,record.variant,encoderConfig.bpttTokens??256);
          const logit=result.head.weights.reduce((sum,weight,index)=>sum+weight*representation[index]!,result.head.bias);
          return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
        });
        return {probability:Math.max(...probabilities),answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
      });
      const threshold=selectNarrativeNeuralMemoryThreshold(calibrationRows,minimumAnswerableRecall);
      const calibrationMetrics=summarizeMemoryCalibrationAtThreshold(calibrationRows,threshold);
      return Object.freeze({source:"baseline" as const,encoder:baseEncoder,result,unanswerableQueryWeight,
        rankingLearningRate:candidateLearningRate,calibrationRows,threshold,calibrationMetrics});
    }));
  const baselineCalibrationQueryRows=calibration.map((record:NarrativeNeuralJointMemoryRecord)=>{
    const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>
      positiveProbability(baseEncoder,pairText(fragment.text,record.query.text),record.language,record.variant));
    return {probability:Math.max(...probabilities),answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
  });
  const baselineNoAnswerThreshold=selectNarrativeNeuralMemoryThreshold(baselineCalibrationQueryRows,minimumAnswerableRecall);
  const baselineClassifierCalibrationMetrics=summarizeMemoryCalibrationAtThreshold(
    baselineCalibrationQueryRows,baselineNoAnswerThreshold);
  const baselineClassifierCandidate=Object.freeze({
    source:"legacy-baseline" as const,encoder:baseEncoder,unanswerableQueryWeight:1,rankingLearningRate:null,
    result:Object.freeze({
      head:Object.freeze({weights:Object.freeze(new Array<number>(hiddenSize).fill(0)),bias:0}),
      report:Object.freeze({objective:"existing-trained-sequence-memory-head-v1",trainingSplit:"train-only",
        queries:training.length,answerableQueries:answerableTrainingQueries,
        unanswerableQueries:unanswerableTrainingQueries,answerableQueryWeight:1,unanswerableQueryWeight:1,
        epochs:0,learningRate:0,initialTrainingLoss:null,finalTrainingLoss:null,
        initialAnswerableTop1Accuracy:null,finalAnswerableTop1Accuracy:null,
        meanGradientNorm:0,maximumGradientNorm:0,gradientClippedSteps:0,
        estimatedMultiplyAccumulateOperations:0})
    }),
    calibrationRows:baselineCalibrationQueryRows,threshold:baselineNoAnswerThreshold,
    calibrationMetrics:baselineClassifierCalibrationMetrics
  });
  const allRankingCandidateResults=[...rankingCandidateResults,...baselineRankingCandidateResults,baselineClassifierCandidate];
  const bestAdaptedRankingCandidate=rankingCandidateResults.reduce((best,candidate)=>{
    const a=candidate.calibrationMetrics,b=best.calibrationMetrics;
    return a.balancedAccuracy>b.balancedAccuracy+1e-12||
      (Math.abs(a.balancedAccuracy-b.balancedAccuracy)<=1e-12&&
       (a.noAnswerRecall>b.noAnswerRecall+1e-12||
        (Math.abs(a.noAnswerRecall-b.noAnswerRecall)<=1e-12&&a.answerableRecall>b.answerableRecall+1e-12)))
      ?candidate:best;
  });
  const bestCalibrationCandidate=allRankingCandidateResults.reduce((best,candidate)=>
    candidate.calibrationMetrics.balancedAccuracy>best.calibrationMetrics.balancedAccuracy?candidate:best);
  const bestCandidateStandardError=memoryBalancedAccuracyStandardError(
    bestCalibrationCandidate.calibrationRows,bestCalibrationCandidate.calibrationMetrics);
  const oneStandardErrorLowerBound=bestCalibrationCandidate.calibrationMetrics.balancedAccuracy-
    bestCandidateStandardError;
  // The calibration set is small relative to the candidate sweep. Apply an
  // approximate one-standard-error rule: among candidates within one estimated
  // calibration SE of the best score, prefer the least invasive encoder. This
  // is a conservative selection heuristic, not a formal significance test.
  const oneStandardErrorEligibleCandidates=allRankingCandidateResults.filter(candidate=>
    candidate.calibrationMetrics.balancedAccuracy+1e-12>=oneStandardErrorLowerBound);
  const encoderComplexity=(source:string)=>source==="legacy-baseline"?0:source==="baseline"?1:2;
  const selectedRankingCandidate=oneStandardErrorEligibleCandidates.reduce((best,candidate)=>{
    const complexity=encoderComplexity(candidate.source),bestComplexity=encoderComplexity(best.source);
    if(complexity!==bestComplexity)return complexity<bestComplexity?candidate:best;
    const score=candidate.calibrationMetrics.balancedAccuracy,bestScore=best.calibrationMetrics.balancedAccuracy;
    if(score>bestScore+1e-12)return candidate;
    if(Math.abs(score-bestScore)<=1e-12&&
      candidate.calibrationMetrics.noAnswerRecall>best.calibrationMetrics.noAnswerRecall+1e-12)return candidate;
    if(Math.abs(score-bestScore)<=1e-12&&
      Math.abs(candidate.calibrationMetrics.noAnswerRecall-best.calibrationMetrics.noAnswerRecall)<=1e-12&&
      candidate.calibrationMetrics.answerableRecall>best.calibrationMetrics.answerableRecall+1e-12)return candidate;
    return best;
  });
  const selectionDiagnostics=Object.freeze({
    objective:"one-standard-error-calibration-balanced-accuracy-prefers-simpler-encoder-v1",
    standardErrorMethod:"plug-in-binomial-balanced-accuracy;threshold-fit-uncertainty-not-included",
    bestCandidateBalancedAccuracy:bestCalibrationCandidate.calibrationMetrics.balancedAccuracy,
    bestCandidateStandardError,oneStandardErrorLowerBound,
    eligibleCandidateCount:oneStandardErrorEligibleCandidates.length,
    selectedCandidateBalancedAccuracy:selectedRankingCandidate.calibrationMetrics.balancedAccuracy,
    selectedCandidateWithinOneStandardError:
      selectedRankingCandidate.calibrationMetrics.balancedAccuracy+1e-12>=oneStandardErrorLowerBound,
    complexityOrder:Object.freeze(["legacy-baseline","baseline","adapted"])
  });
  const selectedEncoder=selectedRankingCandidate.encoder;
  const finalRetrievalHead=selectedRankingCandidate.result.head;
  const calibrationQueryRows=selectedRankingCandidate.calibrationRows;
  const finalNoAnswerThreshold=selectedRankingCandidate.threshold;
  const querywiseRanking=Object.freeze({
    ...bestAdaptedRankingCandidate.result.report,
    selectionObjective:"one-standard-error-calibration-balanced-accuracy-prefers-simpler-encoder-v1",
    selectionDiagnostics,
    diagnosticEncoderStrategy:"adapted",
    selectedCandidateObjective:selectedRankingCandidate.result.report.objective,
    selectedCandidateTraining:selectedRankingCandidate.result.report,
    selectionSplit:"calibration-only",testUsedForSelection:false,
    candidateCount:allRankingCandidateResults.length,
    selectedUnanswerableQueryWeight:selectedRankingCandidate.unanswerableQueryWeight,
    selectedRankingLearningRate:selectedRankingCandidate.rankingLearningRate,
    rankingLearningRateCandidates:Object.freeze([...rankingLearningRateCandidates]),
    selectedEncoderStrategy:selectedRankingCandidate.source,
    candidates:Object.freeze(allRankingCandidateResults.map(candidate=>Object.freeze({
      encoderStrategy:candidate.source,
      unanswerableQueryWeight:candidate.unanswerableQueryWeight,
      rankingLearningRate:candidate.rankingLearningRate,
      calibrationThreshold:candidate.threshold,calibrationMetrics:candidate.calibrationMetrics,
      selectedByCalibration:candidate===selectedRankingCandidate,training:candidate.result.report
    })))
  });
  const scoreWithUpdatedEncoder=(record:NarrativeNeuralJointMemoryRecord,fragment:NarrativeNeuralMemoryFragment):number=>{
    const representation=encoder.encodeMemoryPair(pairText(fragment.text,record.query.text),
      record.language,record.variant,encoderConfig.bpttTokens??256);
    const logit=finalRetrievalHead.weights.reduce((sum,weight,index)=>sum+weight*representation[index]!,finalRetrievalHead.bias);
    return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
  };

  const retrievalArtifact:NarrativeNeuralJointMemoryArtifact=Object.freeze({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:selectedEncoder.encoderModelVersion,
    weights:Object.freeze([...finalRetrievalHead.weights]),bias:finalRetrievalHead.bias,
    noAnswerThreshold:finalNoAnswerThreshold,
    pairRepresentation:selectedRankingCandidate.source==="legacy-baseline"
      ?"legacy-sequence-classifier-v1":"evidence-mean-query-interaction-v2",
    pairTokenWindow:encoderConfig.bpttTokens??256,training:Object.freeze({labelQuality,
      queries:training.length,supervision:"train-only",encoderStrategy:selectedRankingCandidate.source})
  });
  const retrieval=new NarrativeNeuralJointMemoryRetriever(retrievalArtifact);
  const testRows=test.flatMap(record=>record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
    const text=pairText(fragment.text,record.query.text);
    const probability=selectedRankingCandidate.source==="legacy-baseline"
      ?positiveProbability(selectedEncoder,text,record.language,record.variant)
      :retrieval.score(selectedEncoder.encodeMemoryPair(text,record.language,record.variant,encoderConfig.bpttTokens??256));
    return {probability,answer:fragment.answer};
  }));
  const baselineRows=test.flatMap(record=>record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>({
    probability:positiveProbability(baseEncoder,pairText(fragment.text,record.query.text),record.language,record.variant),
    answer:fragment.answer
  })));
  const finalLoss=nll(testRows),baselineLoss=nll(baselineRows);
  const evaluateQueries=(source:NarrativeNeuralSequenceEngine,final:boolean,threshold:number,
    queryRecords:readonly NarrativeNeuralJointMemoryRecord[]=test)=>{
    let correct=0,answerableTotal=0,answerableFound=0,noAnswerTotal=0,noAnswerCorrect=0;
    let answerableTop1Correct=0,reciprocalRankSum=0;
    for(const record of queryRecords){
      const ranked:Array<{id:string;probability:number;answer:boolean}>=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
        const text=pairText(fragment.text,record.query.text);
        let probability:number;
        if(final){
          if(selectedRankingCandidate.source==="legacy-baseline")
            probability=positiveProbability(source,text,record.language,record.variant);
          else{
            const representation=source.encodeMemoryPair(text,record.language,record.variant,encoderConfig.bpttTokens??256);
            const logit=finalRetrievalHead.weights.reduce((sum,weight,index)=>sum+weight*representation[index]!,finalRetrievalHead.bias);
            probability=1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
          }
        }else probability=positiveProbability(source,text,record.language,record.variant);
        return {id:fragment.fragmentId,probability,answer:fragment.answer};
      }).sort((a:{id:string;probability:number;answer:boolean},b:{id:string;probability:number;answer:boolean})=>
        b.probability-a.probability||(a.id<b.id?-1:a.id>b.id?1:0));
      const gold=ranked.find((item:{id:string;probability:number;answer:boolean})=>item.answer);
      const predicted=ranked[0]!.probability>=threshold;
      if(gold){
        answerableTotal++;
        const rank=ranked.findIndex(item=>item.id===gold.id)+1;
        reciprocalRankSum+=rank>0?1/rank:0;
        if(rank===1)answerableTop1Correct++;
        if(predicted)answerableFound++;
      }else {noAnswerTotal++;if(!predicted)noAnswerCorrect++;}
      if(gold?predicted&&ranked[0]!.id===gold.id:!predicted)correct++;
    }
    const answerableRecall=answerableTotal?answerableFound/answerableTotal:0;
    const noAnswerRecall=noAnswerTotal?noAnswerCorrect/noAnswerTotal:0;
    return Object.freeze({queryAccuracy:queryRecords.length?correct/queryRecords.length:0,
      balancedAccuracy:(answerableRecall+noAnswerRecall)/2,
      answerableRecall,
      answerableTop1Accuracy:answerableTotal?answerableTop1Correct/answerableTotal:0,
      meanReciprocalRank:answerableTotal?reciprocalRankSum/answerableTotal:0,
      noAnswerRecall});
  };
  const metricsByLanguageVariant=(source:NarrativeNeuralSequenceEngine,final:boolean,threshold:number,
    queryRecords:readonly NarrativeNeuralJointMemoryRecord[])=>{
    const grouped=new Map<string,NarrativeNeuralJointMemoryRecord[]>();
    for(const record of queryRecords){
      const key=record.language+"/"+record.variant;
      const group=grouped.get(key)??[];
      group.push(record);grouped.set(key,group);
    }
    const result:Record<string,Readonly<{
      queries:number;answerableQueries:number;unanswerableQueries:number;queryAccuracy:number;
      balancedAccuracy:number|null;answerableRecall:number|null;answerableTop1Accuracy:number|null;
      meanReciprocalRank:number|null;noAnswerRecall:number|null
    }>>={};
    for(const key of [...grouped.keys()].sort()){
      const group=grouped.get(key)!;
      const answerableQueries=group.filter((record:NarrativeNeuralJointMemoryRecord)=>
        record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)).length;
      const unanswerableQueries=group.length-answerableQueries;
      const metrics=evaluateQueries(source,final,threshold,group);
      result[key]=Object.freeze({
        queries:group.length,answerableQueries,unanswerableQueries,
        queryAccuracy:metrics.queryAccuracy,
        balancedAccuracy:answerableQueries>0&&unanswerableQueries>0?metrics.balancedAccuracy:null,
        answerableRecall:answerableQueries>0?metrics.answerableRecall:null,
        answerableTop1Accuracy:answerableQueries>0?metrics.answerableTop1Accuracy:null,
        meanReciprocalRank:answerableQueries>0?metrics.meanReciprocalRank:null,
        noAnswerRecall:unanswerableQueries>0?metrics.noAnswerRecall:null
      });
    }
    return Object.freeze(result);
  };
  const finalQueryMetrics=evaluateQueries(selectedEncoder,true,finalNoAnswerThreshold);
  const baselineQueryMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold);
  const testByLanguageVariant=metricsByLanguageVariant(selectedEncoder,true,finalNoAnswerThreshold,test);
  const baselineTestByLanguageVariant=metricsByLanguageVariant(baseEncoder,false,baselineNoAnswerThreshold,test);
  const targetLanguageVariantPairs=Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)
    .flatMap(([language,variants])=>variants.map(variant=>language+"/"+variant)).sort();
  const representedLanguageVariantPairs=Object.keys(testByLanguageVariant).sort();
  const testLanguageVariantCoverage=Object.freeze({
    targetLanguageVariantCount:targetLanguageVariantPairs.length,
    representedLanguageVariantCount:representedLanguageVariantPairs.length,
    missingLanguageVariantPairs:Object.freeze(targetLanguageVariantPairs.filter(pair=>!Object.hasOwn(testByLanguageVariant,pair)))
  });
  // Calibration metrics are explicitly marked in-sample: these same queries
  // selected the thresholds and must never be presented as independent gold.
  const finalCalibrationMetrics=evaluateQueries(selectedEncoder,true,finalNoAnswerThreshold,calibration);
  const baselineCalibrationMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold,calibration);
  const report=Object.freeze({
    status:"joint-retrieval-to-encoder-bptt-completed",goldEvaluation:false,productionEligible:false,
    labelQuality,
    initialEncoderModelVersion,updatedEncoderModelVersion:selectedEncoder.encoderModelVersion,
    selectedEncoderStrategy:selectedRankingCandidate.source,
    classificationHeads:selectedEncoder===baseEncoder?"preserved-baseline":"invalidated-requires-retraining",
    trainingQueries:training.length,calibrationQueries:calibration.length,testQueries:test.length,
    weakLabelTrainingQueries:weak?training.filter(x=>x.annotation.status==="weak-label").length:0,
    humanAdjudicatedTrainingQueries:training.filter(x=>x.annotation.status!=="weak-label"&&x.annotation.status!=="synthetic-fixture").length,
    initialRetrievalTrainingLoss:trained.report.initialLoss,finalRetrievalTrainingLoss:trained.report.finalLoss,
    memoryPairRepresentation:"evidence-mean-query-interaction-v2",
    selectedMemoryPairRepresentation:retrievalArtifact.pairRepresentation,
    memoryPairTokenWindow:encoderConfig.bpttTokens??256,
    encoderUpdate:Object.freeze({sequences:training.length,supervisedStates:pairs.length,bpttTokens:trained.report.bpttTokens,
      positiveClassWeight:trained.report.positiveClassWeight,lossMetric:trained.report.lossMetric,
      querywiseBptt:trained.report.querywiseBptt,
      memoryPairRepresentation:(trained.report as Readonly<Record<string,any>>).memoryPairRepresentation,
      retrievalHeadInitialization:(trained.report as Readonly<Record<string,any>>).retrievalHeadInitialization,
      evidencePoolWeight:(trained.report as Readonly<Record<string,any>>).evidencePoolWeight,
      queryPoolWeight:(trained.report as Readonly<Record<string,any>>).queryPoolWeight,
      truncatedSequences:trained.report.truncatedSequences,
      queryTokensAvailable:trained.report.queryTokensAvailable,queryTokensRetained:trained.report.queryTokensRetained,
      queryTokenCoverage:trained.report.queryTokenCoverage,
      evidenceTokensAvailable:trained.report.evidenceTokensAvailable,evidenceTokensRetained:trained.report.evidenceTokensRetained,
      evidenceTokenCoverage:trained.report.evidenceTokenCoverage,
      gradientClippedSteps:trained.report.gradientClippedSteps,meanGradientNorm:trained.report.meanGradientNorm,
      maximumGradientNorm:trained.report.maximumGradientNorm,
      bpttEstimatedMultiplyAccumulateOperations:trained.report.estimatedMultiplyAccumulateOperations,
      rankingHeadEstimatedMultiplyAccumulateOperations:allRankingCandidateResults.reduce((sum,candidate)=>
        sum+candidate.result.report.estimatedMultiplyAccumulateOperations,0),
      estimatedMultiplyAccumulateOperations:trained.report.estimatedMultiplyAccumulateOperations+
        allRankingCandidateResults.reduce((sum,candidate)=>sum+candidate.result.report.estimatedMultiplyAccumulateOperations,0)}),
    querywiseRanking,
    baselineNoAnswerThreshold,finalNoAnswerThreshold:retrievalArtifact.noAnswerThreshold,
    calibrationThresholdFit:true,calibrationThresholdObjective:"maximum-no-answer-recall-subject-to-minimum-answerable-recall-v1",
    thresholdCalibration:Object.freeze({objective:"maximum-no-answer-recall-subject-to-minimum-answerable-recall-v1",
      minimumAnswerableRecall,fitOn:"calibration-only",
      abstentionFrontier:Object.freeze({
        baseline:summarizeNarrativeNeuralMemoryThresholdFrontier(baselineCalibrationQueryRows,minimumAnswerableRecall),
        adapted:summarizeNarrativeNeuralMemoryThresholdFrontier(bestAdaptedRankingCandidate.calibrationRows,minimumAnswerableRecall),
        selected:summarizeNarrativeNeuralMemoryThresholdFrontier(calibrationQueryRows,minimumAnswerableRecall)
      })}),calibrationMetricsAreInSample:true,
    baselineCalibration:Object.freeze({queries:calibration.length,...baselineCalibrationMetrics,labelQuality,goldEvaluation:false}),
    calibration:Object.freeze({queries:calibration.length,...finalCalibrationMetrics,labelQuality,goldEvaluation:false}),
    baselineTest:Object.freeze({queries:test.length,negativeLogLikelihood:baselineLoss,...baselineQueryMetrics,labelQuality,goldEvaluation:false}),
    test:Object.freeze({queries:test.length,negativeLogLikelihood:finalLoss,...finalQueryMetrics,labelQuality,goldEvaluation:false}),
    baselineTestByLanguageVariant,testByLanguageVariant,testLanguageVariantCoverage,
    testMetricsUsedForSelection:false,
    pairedTestDelta:Object.freeze({
      negativeLogLikelihood:finalLoss-baselineLoss,
      queryAccuracy:finalQueryMetrics.queryAccuracy-baselineQueryMetrics.queryAccuracy,
      balancedAccuracy:finalQueryMetrics.balancedAccuracy-baselineQueryMetrics.balancedAccuracy,
      answerableRecall:finalQueryMetrics.answerableRecall-baselineQueryMetrics.answerableRecall,
      answerableTop1Accuracy:finalQueryMetrics.answerableTop1Accuracy-baselineQueryMetrics.answerableTop1Accuracy,
      meanReciprocalRank:finalQueryMetrics.meanReciprocalRank-baselineQueryMetrics.meanReciprocalRank,
      noAnswerRecall:finalQueryMetrics.noAnswerRecall-baselineQueryMetrics.noAnswerRecall
    })
  });
  return Object.freeze({encoder:selectedEncoder,retrieval,report});
}
