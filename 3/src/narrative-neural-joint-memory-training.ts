import { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
type NarrativeNeuralMemoryPairExample={readonly text:string;readonly language:string;readonly variant:string;readonly answer:boolean};

export interface NarrativeNeuralJointMemoryRecord {
  readonly queryId:string; readonly sourceId:string; readonly workId:string;
  readonly language:string; readonly variant:string; readonly continuityId:string;
  readonly split:"train"|"calibration"|"test";
  readonly origin:"synthetic-test"|"external-corpus"|"project-original";
  readonly rightsVerified?:boolean; readonly rightsEvidenceUrl?:string; readonly licenseId?:string;
  readonly annotation:{readonly status:string;readonly ruleId?:string;readonly reviewerReferences?:readonly string[]};
  readonly fragments:readonly {readonly fragmentId:string;readonly text:string;readonly sequenceIndex:number;
    readonly candidate:boolean;readonly evidenceId:string;readonly answer:boolean;readonly sourceWorkId?:string;readonly sourceSplit?:"train"|"calibration"|"test"}[];
  readonly query:{readonly text:string;readonly sequenceIndex:number};
}
type NarrativeNeuralMemoryFragment=NarrativeNeuralJointMemoryRecord["fragments"][number];
export interface NarrativeNeuralJointMemoryConfig {
  readonly allowWeakLabels?:boolean;
  readonly retrieval?:{readonly epochs?:number;readonly learningRate?:number;readonly seed?:number;
    readonly minimumAnswerableRecall?:number;readonly minimumUnanswerableRecall?:number;
    readonly allowSyntheticTestData?:boolean;readonly allowWeakLabels?:boolean};
  readonly encoder?:{readonly learningRate?:number;readonly gradientClipNorm?:number;readonly bpttTokens?:number;
    readonly allowSyntheticTestData?:boolean;readonly allowWeakLabels?:boolean};
}
export interface NarrativeNeuralJointMemoryArtifact {
  readonly format:"comprension30-joint-narrative-memory";
  readonly encoderModelVersion:string;
  readonly weights:readonly number[];
  readonly bias:number;
  readonly noAnswerThreshold:number;
  /** Minimum separation for legacy artifacts without a learned query head. */
  readonly marginThreshold?:number;
  readonly queryDecisionHead?:NarrativeNeuralMemoryQueryDecisionHead;
  readonly training:Readonly<{labelQuality:string;queries:number;supervision:"train-only";encoderSelection?:"baseline"|"adapted"}>;
}
export class NarrativeNeuralJointMemoryRetriever {
  readonly #artifact:NarrativeNeuralJointMemoryArtifact;
  constructor(artifact:NarrativeNeuralJointMemoryArtifact){
    invariant(artifact?.format==="comprension30-joint-narrative-memory"&&
      typeof artifact.encoderModelVersion==="string"&&artifact.encoderModelVersion.length>0&&
      Array.isArray(artifact.weights)&&artifact.weights.length>0&&artifact.weights.every(value=>Number.isFinite(value))&&
      Number.isFinite(artifact.bias)&&Number.isFinite(artifact.noAnswerThreshold)&&artifact.noAnswerThreshold>=0&&artifact.noAnswerThreshold<=1&&
      (artifact.marginThreshold===undefined||(Number.isFinite(artifact.marginThreshold)&&artifact.marginThreshold>=0&&artifact.marginThreshold<=1))&&
      (!artifact.queryDecisionHead||(artifact.queryDecisionHead.format==="comprension30-memory-query-decision-head-v2"&&
        Array.isArray(artifact.queryDecisionHead.featureNames)&&
        artifact.queryDecisionHead.featureNames.length>=NARRATIVE_NEURAL_MEMORY_QUERY_FEATURE_NAMES.length&&
        (artifact.queryDecisionHead.featureNames.length-NARRATIVE_NEURAL_MEMORY_QUERY_FEATURE_NAMES.length)%2===0&&
        artifact.queryDecisionHead.featureNames.every((name:string)=>typeof name==="string"&&name.length>0)&&
        artifact.queryDecisionHead.means.length===artifact.queryDecisionHead.featureNames.length&&
        artifact.queryDecisionHead.scales.length===artifact.queryDecisionHead.featureNames.length&&
        artifact.queryDecisionHead.weights.length===artifact.queryDecisionHead.featureNames.length&&
        artifact.queryDecisionHead.means.every(Number.isFinite)&&
        artifact.queryDecisionHead.scales.every(value=>Number.isFinite(value)&&value>0)&&
        artifact.queryDecisionHead.weights.every(Number.isFinite)&&Number.isFinite(artifact.queryDecisionHead.bias)&&
        artifact.queryDecisionHead.training?.fitSplit==="train"))&&
      artifact.training?.supervision==="train-only"&&
      (artifact.training.encoderSelection===undefined||["baseline","adapted"].includes(artifact.training.encoderSelection))&&
      ["weak-label","human-adjudicated","synthetic-fixture"].includes(artifact.training.labelQuality),
      "Artefacto de recuperación neuronal inválido.");
    const queryDecisionHead=artifact.queryDecisionHead?Object.freeze({...artifact.queryDecisionHead,
      featureNames:Object.freeze([...artifact.queryDecisionHead.featureNames]),
      means:Object.freeze([...artifact.queryDecisionHead.means]),scales:Object.freeze([...artifact.queryDecisionHead.scales]),
      weights:Object.freeze([...artifact.queryDecisionHead.weights]),
      training:Object.freeze({...artifact.queryDecisionHead.training})}):undefined;
    this.#artifact=Object.freeze({...artifact,marginThreshold:artifact.marginThreshold??0,
      ...(queryDecisionHead?{queryDecisionHead}:{}),
      weights:Object.freeze([...artifact.weights]),training:Object.freeze({...artifact.training})});
  }
  exportArtifact():NarrativeNeuralJointMemoryArtifact{return this.#artifact;}
  score(hiddenState:readonly number[]):number{
    const logit=this.#artifact.weights.reduce((sum,w,index)=>sum+w*(hiddenState[index]??0),this.#artifact.bias);
    return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
  }
  retrieve(
    encoder:NarrativeNeuralSequenceEngine,
    query:string,
    candidates:readonly {readonly id:string;readonly text:string}[],
    language:string,
    variant:string
  ):Readonly<{ranked:readonly {id:string;score:number}[];topScore:number;margin:number;
    noAnswerThreshold:number;marginThreshold:number;answerabilityProbability:number;answerable:boolean;abstained:boolean;selectedId:string|null}>{
    invariant(encoder.encoderModelVersion===this.#artifact.encoderModelVersion,
      "El recuperador y el codificador deben compartir la misma versión neuronal.");
    invariant(typeof query==="string"&&query.trim().length>0&&Array.isArray(candidates)&&candidates.length>0&&
      candidates.every(item=>typeof item.id==="string"&&item.id.length>0&&typeof item.text==="string"&&item.text.trim().length>0)&&
      new Set(candidates.map(item=>item.id)).size===candidates.length,
      "Consulta o candidatos de memoria inválidos.");
    const scoredCandidates=candidates.map(candidate=>{
      const state=encoder.advanceMemory(pairText(candidate.text,query),language,variant);
      return Object.freeze({id:candidate.id,score:this.score(state.hiddenState),hiddenState:state.hiddenState});
    }).sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
    const ranked=scoredCandidates.map(({id,score})=>Object.freeze({id,score}));
    const best=ranked[0]!,margin=best.score-(ranked[1]?.score??0);
    const marginThreshold=this.#artifact.marginThreshold??0;
    const answerabilityProbability=this.#artifact.queryDecisionHead
      ?queryHeadProbability(this.#artifact.queryDecisionHead,buildNarrativeNeuralMemoryQueryFeatures(
        scoredCandidates.map(item=>item.score),scoredCandidates.map(item=>item.hiddenState)))
      :best.score;
    const answerable=answerabilityProbability>=this.#artifact.noAnswerThreshold&&
      (this.#artifact.queryDecisionHead!==undefined||margin>=marginThreshold);
    return Object.freeze({ranked:Object.freeze(ranked),topScore:best.score,margin,answerabilityProbability,
      noAnswerThreshold:this.#artifact.noAnswerThreshold,marginThreshold,
      answerable,abstained:!answerable,selectedId:answerable?best.id:null});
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

export const NARRATIVE_NEURAL_MEMORY_QUERY_FEATURE_NAMES=Object.freeze([
  "top1-score","top2-score","top3-score","mean-score","score-standard-deviation",
  "top1-top2-gap","top1-mean-gap","log1p-candidate-count","fraction-score-at-least-0.5"
] as const);
function narrativeNeuralMemoryQueryFeatureNames(hiddenSize:number):readonly string[]{
  invariant(Number.isSafeInteger(hiddenSize)&&hiddenSize>=0&&hiddenSize<=512,
    "Dimensión de estado neuronal inválida para memoria.");
  return Object.freeze([
    ...NARRATIVE_NEURAL_MEMORY_QUERY_FEATURE_NAMES,
    ...Array.from({length:hiddenSize},(_,index)=>`top1-hidden-${index}`),
    ...Array.from({length:hiddenSize},(_,index)=>`mean-hidden-${index}`)
  ]);
}
export interface NarrativeNeuralMemoryQueryDecisionHead {
  readonly format:"comprension30-memory-query-decision-head-v2";
  readonly featureNames:readonly string[]; readonly means:readonly number[]; readonly scales:readonly number[];
  readonly weights:readonly number[]; readonly bias:number;
  readonly training:Readonly<{fitSplit:"train";mode:"optimized"|"single-class-prior";queries:number;
    answerableQueries:number;unanswerableQueries:number;iterations:number;learningRate:number;l2:number;
    initialLoss:number;finalLoss:number}>;
}
export interface NarrativeNeuralMemoryQueryTrainingRow {
  readonly scores:readonly number[]; readonly hiddenStates?:readonly (readonly number[])[];
  readonly answer:boolean; readonly split:"train"|"calibration"|"test";
}
export function buildNarrativeNeuralMemoryQueryFeatures(
  scores:readonly number[],hiddenStates?:readonly (readonly number[])[]
):readonly number[]{
  invariant(Array.isArray(scores)&&scores.length>0&&scores.every(value=>Number.isFinite(value)&&value>=0&&value<=1),
    "Puntuaciones de candidatos inválidas para la decisión de memoria.");
  const ordered=[...scores].sort((a,b)=>b-a),mean=ordered.reduce((sum,value)=>sum+value,0)/ordered.length;
  const variance=ordered.reduce((sum,value)=>sum+(value-mean)**2,0)/ordered.length;
  const top1=ordered[0]??0,top2=ordered[1]??0,top3=ordered[2]??0;
  const features=[top1,top2,top3,mean,Math.sqrt(variance),top1-top2,top1-mean,
    Math.log1p(ordered.length),ordered.filter(value=>value>=0.5).length/ordered.length];
  if(hiddenStates===undefined)return Object.freeze(features);
  invariant(Array.isArray(hiddenStates)&&hiddenStates.length===scores.length&&hiddenStates.length>0&&
    hiddenStates.every((state:readonly number[])=>Array.isArray(state)&&state.length>0&&
      state.every((value:number)=>Number.isFinite(value)))&&
    hiddenStates.every((state:readonly number[])=>state.length===hiddenStates[0]!.length),
    "Estados ocultos incompatibles con las puntuaciones de candidatos.");
  const topIndex=scores.reduce((best,value,index)=>value>scores[best]!?index:best,0);
  const hiddenSize=hiddenStates[0]!.length;
  const meanState=Array.from({length:hiddenSize},(_,dimension)=>
    hiddenStates.reduce((sum,state)=>sum+state[dimension]!,0)/hiddenStates.length);
  return Object.freeze([...features,...hiddenStates[topIndex]!,...meanState]);
}
function sigmoid(value:number):number{return 1/(1+Math.exp(-Math.max(-30,Math.min(30,value))));}
function queryHeadProbability(head:NarrativeNeuralMemoryQueryDecisionHead,features:readonly number[]):number{
  invariant(features.length===head.weights.length&&features.length===head.means.length&&features.length===head.scales.length,
    "Vector de características incompatible con la cabeza de decisión.");
  return sigmoid(head.weights.reduce((sum,weight,index)=>
    sum+weight*Math.max(-8,Math.min(8,(features[index]!-head.means[index]!)/head.scales[index]!)),head.bias));
}
export function trainNarrativeNeuralMemoryQueryDecisionHead(
  rows:readonly NarrativeNeuralMemoryQueryTrainingRow[],
  options:Readonly<{iterations?:number;learningRate?:number;l2?:number}>={}
):NarrativeNeuralMemoryQueryDecisionHead{
  invariant(Array.isArray(rows)&&rows.length>=4&&rows.every(row=>row.split==="train"&&
    typeof row.answer==="boolean"&&Array.isArray(row.scores)&&row.scores.length>0&&
    row.scores.every((value:number)=>Number.isFinite(value)&&value>=0&&value<=1)&&
    (row.hiddenStates===undefined||(Array.isArray(row.hiddenStates)&&row.hiddenStates.length===row.scores.length&&
      row.hiddenStates.every((state:readonly number[])=>Array.isArray(state)&&state.length>0&&
        state.every((value:number)=>Number.isFinite(value)))))),
    "La cabeza de decisión solo admite consultas y puntuaciones/estados de la partición train.");
  const positives=rows.filter(row=>row.answer).length,negatives=rows.length-positives;
  const matrix=rows.map(row=>buildNarrativeNeuralMemoryQueryFeatures(row.scores,row.hiddenStates));
  const dimensions=matrix[0]!.length;
  invariant(matrix.every(row=>row.length===dimensions),"Las características de consulta tienen dimensiones inconsistentes.");
  const hiddenSize=rows[0]!.hiddenStates?.[0]?.length??0;
  invariant(rows.every(row=>(row.hiddenStates?.[0]?.length??0)===hiddenSize),
    "Los estados ocultos de las consultas train deben tener la misma dimensión.");
  const featureNames=narrativeNeuralMemoryQueryFeatureNames(hiddenSize);
  const means=Array.from({length:dimensions},(_,column)=>matrix.reduce((sum,row)=>sum+row[column]!,0)/matrix.length);
  const scales=Array.from({length:dimensions},(_,column)=>{
    const variance=matrix.reduce((sum,row)=>sum+(row[column]!-means[column]!)**2,0)/matrix.length;
    const deviation=Math.sqrt(variance);return deviation>1e-8?deviation:1;
  });
  const normalized=matrix.map(row=>row.map((value,index)=>Math.max(-8,Math.min(8,(value-means[index]!)/scales[index]!))));
  const iterations=options.iterations??400,learningRate=options.learningRate??0.06,l2=options.l2??0.08;
  invariant(Number.isSafeInteger(iterations)&&iterations>=50&&iterations<=2000&&
    Number.isFinite(learningRate)&&learningRate>0&&learningRate<=0.5&&
    Number.isFinite(l2)&&l2>=0&&l2<=10,"Hiperparámetros de la cabeza de decisión inválidos.");
  if(positives===0||negatives===0){
    const prior=positives>0?1-1e-6:1e-6;
    const priorLoss=-(positives>0?Math.log(prior):Math.log(1-prior));
    return Object.freeze({format:"comprension30-memory-query-decision-head-v2",
      featureNames,means:Object.freeze(means),scales:Object.freeze(scales),
      weights:Object.freeze(Array.from({length:dimensions},()=>0)),bias:Math.log(prior/(1-prior)),
      training:Object.freeze({fitSplit:"train",mode:"single-class-prior",queries:rows.length,
        answerableQueries:positives,unanswerableQueries:negatives,iterations:0,learningRate,l2,
        initialLoss:priorLoss,finalLoss:priorLoss})});
  }
  const classWeights=rows.map(row=>row.answer?rows.length/(2*positives):rows.length/(2*negatives));
  const weights=Array.from({length:dimensions},()=>0);let bias=0;
  const loss=()=>{
    let total=0;
    for(let index=0;index<rows.length;index++){
      const prediction=sigmoid(normalized[index]!.reduce((sum,value,column)=>sum+value*weights[column]!,bias));
      total-=classWeights[index]!*(rows[index]!.answer?Math.log(Math.max(prediction,1e-12)):
        Math.log(Math.max(1-prediction,1e-12)));
    }
    return total/rows.length+l2*weights.reduce((sum,value)=>sum+value*value,0)/2;
  };
  const initialLoss=loss();
  for(let epoch=0;epoch<iterations;epoch++){
    const gradient=Array.from({length:dimensions},()=>0);let biasGradient=0;
    for(let index=0;index<rows.length;index++){
      const prediction=sigmoid(normalized[index]!.reduce((sum,value,column)=>sum+value*weights[column]!,bias));
      const error=(prediction-(rows[index]!.answer?1:0))*classWeights[index]!;
      biasGradient+=error;
      for(let column=0;column<dimensions;column++)gradient[column]=gradient[column]!+error*normalized[index]![column]!;
    }
    for(let column=0;column<dimensions;column++)
      weights[column]=weights[column]!-learningRate*(gradient[column]!/rows.length+l2*weights[column]!);
    bias-=learningRate*biasGradient/rows.length;
  }
  const finalLoss=loss();
  invariant(weights.every(Number.isFinite)&&Number.isFinite(bias)&&Number.isFinite(finalLoss),
    "La optimización de la cabeza de decisión produjo valores no finitos.");
  return Object.freeze({format:"comprension30-memory-query-decision-head-v2",
    featureNames,means:Object.freeze(means),scales:Object.freeze(scales),
    weights:Object.freeze(weights),bias,
    training:Object.freeze({fitSplit:"train",mode:"optimized",queries:rows.length,answerableQueries:positives,
      unanswerableQueries:negatives,iterations,learningRate,l2,initialLoss,finalLoss})});
}
export function scoreNarrativeNeuralMemoryQueryDecisionHead(
  head:NarrativeNeuralMemoryQueryDecisionHead,scores:readonly number[],hiddenStates?:readonly (readonly number[])[]
):number{return queryHeadProbability(head,buildNarrativeNeuralMemoryQueryFeatures(scores,hiddenStates));}
export interface NarrativeNeuralMemoryQueryDecisionCalibration {
  readonly status:"feasible"|"infeasible-diagnostic-only";
  readonly constraintsSatisfied:boolean;
  readonly selectionMode:"dual-recall-floor"|"minimum-normalized-recall-deficit-diagnostic";
  readonly noAnswerThreshold:number;
  readonly marginThreshold:number;
  readonly calibrationQueries:number;
  readonly answerableQueries:number;
  readonly unanswerableQueries:number;
  readonly minimumAnswerableRecall:number;
  readonly minimumUnanswerableRecall:number;
  readonly answerableRecall:number;
  readonly noAnswerRecall:number;
  readonly minimumNormalizedRecallRatio:number;
  readonly thresholdPairsEvaluated:number;
  readonly macroPositiveF2NegativeF1:number;
  readonly balancedAccuracy:number;
}

/**
 * Calibrates query-level abstention on calibration data only. The selector
 * enforces recall floors for both answerable and unanswerable queries, then
 * maximizes balanced accuracy. Candidate cutoffs use observed score/margin
 * boundaries (and their next representable values), not a coarse fixed grid.
 */
export function selectNarrativeNeuralMemoryQueryDecision(
  rows:readonly {probability:number;margin:number;answer:boolean}[],
  minimumAnswerableRecall=0.8,
  minimumUnanswerableRecall=0.2
):NarrativeNeuralMemoryQueryDecisionCalibration{
  invariant(Array.isArray(rows)&&rows.every(row=>Number.isFinite(row.probability)&&row.probability>=0&&row.probability<=1&&
    Number.isFinite(row.margin)&&row.margin>=0&&row.margin<=1&&typeof row.answer==="boolean"),
    "Métricas de calibración de consulta inválidas.");
  invariant(Number.isFinite(minimumAnswerableRecall)&&minimumAnswerableRecall>=0&&minimumAnswerableRecall<=1,
    "El recall mínimo de consultas contestables debe estar entre 0 y 1.");
  invariant(Number.isFinite(minimumUnanswerableRecall)&&minimumUnanswerableRecall>=0&&minimumUnanswerableRecall<=1,
    "El recall mínimo de consultas no contestables debe estar entre 0 y 1.");
  const answerableQueries=rows.filter(row=>row.answer).length;
  const unanswerableQueries=rows.length-answerableQueries;
  if(rows.length===0||answerableQueries===0||unanswerableQueries===0){
    return Object.freeze({
      status:"infeasible-diagnostic-only",constraintsSatisfied:false,
      selectionMode:"minimum-normalized-recall-deficit-diagnostic",
      noAnswerThreshold:0.5,marginThreshold:0,calibrationQueries:rows.length,
      answerableQueries,unanswerableQueries,minimumAnswerableRecall,minimumUnanswerableRecall,
      answerableRecall:0,noAnswerRecall:0,minimumNormalizedRecallRatio:0,
      thresholdPairsEvaluated:0,macroPositiveF2NegativeF1:0,balancedAccuracy:0
    });
  }
  const boundaries=(values:readonly number[])=>{
    const candidates=new Set<number>([0,0.5,1]);
    for(const value of values){
      candidates.add(value);
      if(value<1)candidates.add(value+Number.EPSILON*Math.max(1,Math.abs(value)));
    }
    return [...candidates].sort((a,b)=>a-b);
  };
  const probabilityThresholds=boundaries(rows.map(row=>row.probability));
  const marginThresholds=boundaries(rows.map(row=>row.margin));
  const thresholdPairsEvaluated=probabilityThresholds.length*marginThresholds.length;
  type Candidate={
    noAnswerThreshold:number;marginThreshold:number;answerableRecall:number;noAnswerRecall:number;
    minimumNormalizedRecallRatio:number;macroPositiveF2NegativeF1:number;balancedAccuracy:number
  };
  let bestFeasible:Candidate|undefined,bestFallback:Candidate|undefined;
  const betterFeasible=(candidate:Candidate,best:Candidate|undefined):boolean=>{
    if(!best)return true;
    return candidate.balancedAccuracy>best.balancedAccuracy+1e-12||
      (Math.abs(candidate.balancedAccuracy-best.balancedAccuracy)<=1e-12&&
       candidate.macroPositiveF2NegativeF1>best.macroPositiveF2NegativeF1+1e-12)||
      (Math.abs(candidate.balancedAccuracy-best.balancedAccuracy)<=1e-12&&
       Math.abs(candidate.macroPositiveF2NegativeF1-best.macroPositiveF2NegativeF1)<=1e-12&&
       Math.abs(candidate.noAnswerThreshold-0.5)<Math.abs(best.noAnswerThreshold-0.5))||
      (Math.abs(candidate.balancedAccuracy-best.balancedAccuracy)<=1e-12&&
       Math.abs(candidate.macroPositiveF2NegativeF1-best.macroPositiveF2NegativeF1)<=1e-12&&
       Math.abs(candidate.noAnswerThreshold-0.5)===Math.abs(best.noAnswerThreshold-0.5)&&
       candidate.marginThreshold<best.marginThreshold);
  };
  const betterFallback=(candidate:Candidate,best:Candidate|undefined):boolean=>{
    if(!best)return true;
    return candidate.minimumNormalizedRecallRatio>best.minimumNormalizedRecallRatio+1e-12||
      (Math.abs(candidate.minimumNormalizedRecallRatio-best.minimumNormalizedRecallRatio)<=1e-12&&
       candidate.balancedAccuracy>best.balancedAccuracy+1e-12)||
      (Math.abs(candidate.minimumNormalizedRecallRatio-best.minimumNormalizedRecallRatio)<=1e-12&&
       Math.abs(candidate.balancedAccuracy-best.balancedAccuracy)<=1e-12&&
       candidate.macroPositiveF2NegativeF1>best.macroPositiveF2NegativeF1+1e-12)||
      (Math.abs(candidate.minimumNormalizedRecallRatio-best.minimumNormalizedRecallRatio)<=1e-12&&
       Math.abs(candidate.balancedAccuracy-best.balancedAccuracy)<=1e-12&&
       Math.abs(candidate.macroPositiveF2NegativeF1-best.macroPositiveF2NegativeF1)<=1e-12&&
       Math.abs(candidate.noAnswerThreshold-0.5)<Math.abs(best.noAnswerThreshold-0.5))||
      (Math.abs(candidate.minimumNormalizedRecallRatio-best.minimumNormalizedRecallRatio)<=1e-12&&
       Math.abs(candidate.balancedAccuracy-best.balancedAccuracy)<=1e-12&&
       Math.abs(candidate.macroPositiveF2NegativeF1-best.macroPositiveF2NegativeF1)<=1e-12&&
       Math.abs(candidate.noAnswerThreshold-0.5)===Math.abs(best.noAnswerThreshold-0.5)&&
       candidate.marginThreshold<best.marginThreshold);
  };
  for(const noAnswerThreshold of probabilityThresholds)for(const marginThreshold of marginThresholds){
    let tp=0,fp=0,tn=0,fn=0;
    for(const row of rows){
      const predicted=row.probability>=noAnswerThreshold&&row.margin>=marginThreshold;
      if(row.answer&&predicted)tp++;
      else if(row.answer)fn++;
      else if(predicted)fp++;
      else tn++;
    }
    const precision=tp+fp?tp/(tp+fp):0;
    const answerableRecall=tp+fn?tp/(tp+fn):0;
    const negativePrecision=tn+fn?tn/(tn+fn):0;
    const noAnswerRecall=tn+fp?tn/(tn+fp):0;
    const betaSquared=4;
    const positiveF2=betaSquared*precision+answerableRecall
      ?(1+betaSquared)*precision*answerableRecall/(betaSquared*precision+answerableRecall):0;
    const negativeF1=negativePrecision+noAnswerRecall
      ?2*negativePrecision*noAnswerRecall/(negativePrecision+noAnswerRecall):0;
    const balancedAccuracy=(answerableRecall+noAnswerRecall)/2;
    const score=(positiveF2+negativeF1)/2;
    const minimumNormalizedRecallRatio=Math.min(
      minimumAnswerableRecall>0?answerableRecall/minimumAnswerableRecall:1,
      minimumUnanswerableRecall>0?noAnswerRecall/minimumUnanswerableRecall:1
    );
    const candidate={noAnswerThreshold,marginThreshold,answerableRecall,noAnswerRecall,
      minimumNormalizedRecallRatio,macroPositiveF2NegativeF1:score,balancedAccuracy};
    if(answerableRecall+1e-12>=minimumAnswerableRecall&&noAnswerRecall+1e-12>=minimumUnanswerableRecall){
      if(betterFeasible(candidate,bestFeasible))bestFeasible=candidate;
    }
    if(betterFallback(candidate,bestFallback))bestFallback=candidate;
  }
  const selected=bestFeasible??bestFallback!;
  const constraintsSatisfied=bestFeasible!==undefined;
  return Object.freeze({
    status:constraintsSatisfied?"feasible":"infeasible-diagnostic-only",
    constraintsSatisfied,
    selectionMode:constraintsSatisfied?"dual-recall-floor":"minimum-normalized-recall-deficit-diagnostic",
    noAnswerThreshold:selected.noAnswerThreshold,marginThreshold:selected.marginThreshold,
    calibrationQueries:rows.length,answerableQueries,unanswerableQueries,
    minimumAnswerableRecall,minimumUnanswerableRecall,
    answerableRecall:selected.answerableRecall,noAnswerRecall:selected.noAnswerRecall,
    minimumNormalizedRecallRatio:selected.minimumNormalizedRecallRatio,
    thresholdPairsEvaluated,macroPositiveF2NegativeF1:selected.macroPositiveF2NegativeF1,
    balancedAccuracy:selected.balancedAccuracy
  });
}

export interface NarrativeNeuralMemoryWorkGroupedCrossValidation {
  readonly status:"feasible"|"infeasible-diagnostic-only";
  readonly selectionSplit:"calibration";
  readonly testUsedForSelection:false;
  readonly foldsRequested:number;
  readonly foldsEvaluated:number;
  readonly foldsWithFeasibleThreshold:number;
  readonly workCount:number;
  readonly workCountByFold:readonly number[];
  readonly queryCountByFold:readonly number[];
  readonly queries:number;
  readonly answerableQueries:number;
  readonly unanswerableQueries:number;
  readonly minimumAnswerableRecall:number;
  readonly minimumUnanswerableRecall:number;
  readonly answerableRecall:number;
  readonly noAnswerRecall:number;
  readonly macroPositiveF2NegativeF1:number;
  readonly balancedAccuracy:number;
  readonly reason:"none"|"insufficient-work-groups"|"fold-threshold-infeasible"|"out-of-fold-recall-floor-not-met";
}
export function evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation(
  rows:readonly {probability:number;margin:number;answer:boolean;workId:string}[],
  minimumAnswerableRecall=0.8,minimumUnanswerableRecall=0.2,folds=3
):NarrativeNeuralMemoryWorkGroupedCrossValidation {
  invariant(Array.isArray(rows)&&rows.every(row=>Number.isFinite(row.probability)&&row.probability>=0&&row.probability<=1&&
    Number.isFinite(row.margin)&&row.margin>=0&&row.margin<=1&&typeof row.answer==="boolean"&&
    typeof row.workId==="string"&&row.workId.trim().length>0),
    "Filas de cross-validation de memoria inválidas.");
  invariant(Number.isSafeInteger(folds)&&folds>=2&&folds<=10,
    "El número de folds por obra debe estar entre 2 y 10.");
  invariant(Number.isFinite(minimumAnswerableRecall)&&minimumAnswerableRecall>=0&&minimumAnswerableRecall<=1&&
    Number.isFinite(minimumUnanswerableRecall)&&minimumUnanswerableRecall>=0&&minimumUnanswerableRecall<=1,
    "Los mínimos de recall de cross-validation son inválidos.");
  const byWork=new Map<string,{positive:number;negative:number}>();
  for(const row of rows){const counts=byWork.get(row.workId)??{positive:0,negative:0};
    if(row.answer)counts.positive++;else counts.negative++;byWork.set(row.workId,counts);}
  const workEntries=[...byWork.entries()].map(([workId,counts])=>({workId,...counts,total:counts.positive+counts.negative}))
    .sort((a,b)=>Math.max(b.positive,b.negative)-Math.max(a.positive,a.negative)||
      b.total-a.total||a.workId.localeCompare(b.workId));
  const buckets=Array.from({length:folds},()=>({works:[] as string[],positive:0,negative:0,queries:0}));
  const targetPositive=rows.filter(row=>row.answer).length/folds;
  const targetNegative=(rows.length-rows.filter(row=>row.answer).length)/folds;
  const targetQueries=rows.length/folds;
  const imbalance=(positive:number,negative:number,queries:number)=>
    ((positive-targetPositive)/Math.max(1,targetPositive))**2+
    ((negative-targetNegative)/Math.max(1,targetNegative))**2+
    0.1*((queries-targetQueries)/Math.max(1,targetQueries))**2;
  for(const work of workEntries){let selectedFold=0,selectedDelta=Number.POSITIVE_INFINITY;
    for(let index=0;index<folds;index++){const bucket=buckets[index]!;
      const delta=imbalance(bucket.positive+work.positive,bucket.negative+work.negative,bucket.queries+work.total)-
        imbalance(bucket.positive,bucket.negative,bucket.queries);
      if(delta<selectedDelta-1e-12||(Math.abs(delta-selectedDelta)<=1e-12&&bucket.queries<buckets[selectedFold]!.queries)){
        selectedDelta=delta;selectedFold=index;}}
    const bucket=buckets[selectedFold]!;bucket.works.push(work.workId);
    bucket.positive+=work.positive;bucket.negative+=work.negative;bucket.queries+=work.total;}
  const foldOfWork=new Map<string,number>();
  buckets.forEach((bucket,index)=>bucket.works.forEach(workId=>foldOfWork.set(workId,index)));
  let tp=0,fp=0,fn=0,tn=0,foldsEvaluated=0,foldsWithFeasibleThreshold=0;
  for(let fold=0;fold<folds;fold++){
    const validation=rows.filter(row=>foldOfWork.get(row.workId)===fold);
    const fitting=rows.filter(row=>foldOfWork.get(row.workId)!==fold);
    if(validation.length===0||!validation.some(row=>row.answer)||!validation.some(row=>!row.answer)||
      !fitting.some(row=>row.answer)||!fitting.some(row=>!row.answer)){continue;}
    const threshold=selectNarrativeNeuralMemoryQueryDecision(fitting,minimumAnswerableRecall,minimumUnanswerableRecall);
    // A fold with an infeasible calibration threshold is still evaluated using
    // its diagnostic fallback. Keep feasibility separate from evaluation
    // coverage so foldsEvaluated counts every held-out work group, not only
    // the folds whose threshold happened to satisfy both recall floors.
    foldsEvaluated++;
    if(threshold.status==="feasible")foldsWithFeasibleThreshold++;
    for(const row of validation){const predicted=row.probability>=threshold.noAnswerThreshold&&row.margin>=threshold.marginThreshold;
      if(row.answer){if(predicted)tp++;else fn++;}else{if(predicted)fp++;else tn++;}}
  }
  const answerableQueries=tp+fn,unanswerableQueries=tn+fp;
  const answerableRecall=answerableQueries?tp/answerableQueries:0,noAnswerRecall=unanswerableQueries?tn/unanswerableQueries:0;
  const positivePrecision=tp+fp?tp/(tp+fp):0,negativePrecision=tn+fn?tn/(tn+fn):0;
  const positiveF2=4*positivePrecision+answerableRecall?5*positivePrecision*answerableRecall/(4*positivePrecision+answerableRecall):0;
  const negativeF1=negativePrecision+noAnswerRecall?2*negativePrecision*noAnswerRecall/(negativePrecision+noAnswerRecall):0;
  const constraintsSatisfied=foldsEvaluated===folds&&foldsWithFeasibleThreshold===folds&&
    answerableQueries>0&&unanswerableQueries>0&&
    answerableRecall>=minimumAnswerableRecall&&noAnswerRecall>=minimumUnanswerableRecall;
  const reason=workEntries.length<folds?"insufficient-work-groups" as const:
    foldsEvaluated!==folds||foldsWithFeasibleThreshold!==folds?"fold-threshold-infeasible" as const:
    !constraintsSatisfied?"out-of-fold-recall-floor-not-met" as const:"none" as const;
  return Object.freeze({status:constraintsSatisfied?"feasible":"infeasible-diagnostic-only",
    selectionSplit:"calibration",testUsedForSelection:false,foldsRequested:folds,foldsEvaluated,foldsWithFeasibleThreshold,
    workCount:workEntries.length,workCountByFold:Object.freeze(buckets.map(bucket=>bucket.works.length)),
    queryCountByFold:Object.freeze(buckets.map(bucket=>bucket.queries)),queries:answerableQueries+unanswerableQueries,
    answerableQueries,unanswerableQueries,minimumAnswerableRecall,minimumUnanswerableRecall,
    answerableRecall,noAnswerRecall,macroPositiveF2NegativeF1:(positiveF2+negativeF1)/2,
    balancedAccuracy:(answerableRecall+noAnswerRecall)/2,reason});
}

/**
 * Production weak-label adaptation is accepted only when calibration does not
 * regress either balanced accuracy or the joint positive-F2/negative-F1 score.
 * A feasible candidate may replace an infeasible baseline; an infeasible
 * candidate never replaces a feasible baseline.
 */
export function shouldAdoptNarrativeNeuralMemoryEncoderUpdate(
  baseline:Pick<NarrativeNeuralMemoryQueryDecisionCalibration,"status"|"macroPositiveF2NegativeF1"|"balancedAccuracy">,
  candidate:Pick<NarrativeNeuralMemoryQueryDecisionCalibration,"status"|"macroPositiveF2NegativeF1"|"balancedAccuracy">
):boolean{
  invariant([baseline.macroPositiveF2NegativeF1,baseline.balancedAccuracy,
    candidate.macroPositiveF2NegativeF1,candidate.balancedAccuracy].every(value=>Number.isFinite(value)&&value>=0&&value<=1),
    "Métricas de calibración inválidas para seleccionar la adaptación recurrente.");
  if(candidate.status!=="feasible")return false;
  // Feasibility is a minimum-recall gate, not permission to regress other
  // calibration safeguards when the baseline itself misses a recall floor.
  return candidate.balancedAccuracy+1e-12>=baseline.balancedAccuracy&&
    candidate.macroPositiveF2NegativeF1+1e-12>=baseline.macroPositiveF2NegativeF1;
}

function baselineMemoryRetrievalHead(engine:NarrativeNeuralSequenceEngine):Readonly<{weights:readonly number[];bias:number}>{
  const artifact=engine.exportArtifact(),head=artifact.heads.memory;
  invariant(head&&Array.isArray(head.labels)&&Array.isArray(head.weights)&&Array.isArray(head.bias),
    "El codificador base no contiene una cabeza neuronal de memoria válida.");
  const positive=head.labels.indexOf("signal-present"),negative=head.labels.indexOf("signal-absent");
  invariant(positive>=0&&negative>=0&&positive!==negative,
    "El codificador base no contiene las dos clases de memoria necesarias para preservar recuperación.");
  const positiveWeight=artifact.training.classLossWeights["memory:signal-present"]??1;
  const negativeWeight=artifact.training.classLossWeights["memory:signal-absent"]??1;
  invariant(Number.isFinite(positiveWeight)&&positiveWeight>0&&Number.isFinite(negativeWeight)&&negativeWeight>0,
    "Los pesos de clase de memoria del codificador base son inválidos.");
  return Object.freeze({
    weights:Object.freeze(head.weights[positive]!.map((value,index)=>value-head.weights[negative]![index]!)),
    bias:head.bias[positive]!-head.bias[negative]!-Math.log(positiveWeight)+Math.log(negativeWeight)
  });
}

export type NarrativeNeuralMemoryEncoderArtifact=ReturnType<NarrativeNeuralSequenceEngine["exportArtifact"]>;
export function loadNarrativeNeuralJointMemory(
  encoderArtifact:NarrativeNeuralMemoryEncoderArtifact,
  retrievalArtifact:NarrativeNeuralJointMemoryArtifact
):Readonly<{encoder:NarrativeNeuralSequenceEngine;retrieval:NarrativeNeuralJointMemoryRetriever}>{
  const encoder=NarrativeNeuralSequenceEngine.fromArtifact(encoderArtifact);
  const encoderSelection=retrievalArtifact.training.encoderSelection;
  invariant(encoderSelection==="baseline"?encoder.classificationHeadsCompatible===true:
    encoderSelection==="adapted"?encoder.classificationHeadsCompatible===false:
    encoder.classificationHeadsCompatible===false,
    "La compatibilidad de las cabezas debe coincidir con el codificador seleccionado.");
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
  invariant(Array.isArray(records)&&records.length>=3,"Se requieren consultas train, calibration y test.");
  const retrievalConfig=config.retrieval??{},encoderConfig=config.encoder??{};
  const weak=records.some(record=>record.annotation?.status==="weak-label");
  const synthetic=records.some(record=>record.origin==="synthetic-test"||record.annotation?.status==="synthetic-fixture");
  const labelQuality=weak?"weak-label":synthetic?"synthetic-fixture":"human-adjudicated";
  const internalWeak=records.some(record=>record.annotation?.status==="weak-label"&&record.origin==="project-original");
  if(weak){
    if(internalWeak)invariant(config.allowWeakLabels===true&&retrievalConfig.allowWeakLabels===true&&encoderConfig.allowWeakLabels===true,
      "Las etiquetas débiles internas requieren opt-in explícito en los tres niveles.");
    else invariant(config.allowWeakLabels===true&&retrievalConfig.allowWeakLabels===true&&encoderConfig.allowWeakLabels===true,
      "La supervisión débil externa requiere opt-in explícito en los tres niveles.");
  }
  const workSplits=new Map<string,string>(),queryIds=new Set<string>();
  for(const record of records){
    invariant(record&&typeof record==="object"&&typeof record.queryId==="string"&&record.queryId.length>0&&
      typeof record.workId==="string"&&record.workId.length>0&&["train","calibration","test"].includes(record.split)&&
      typeof record.query?.text==="string"&&record.query.text.trim().length>0&&Array.isArray(record.fragments)&&record.fragments.length>=2,
      "Consulta de memoria inválida.");
    invariant(!queryIds.has(record.queryId),"ID de consulta duplicado.");queryIds.add(record.queryId);
    const previous=workSplits.get(record.workId);
    invariant(!previous||previous===record.split,"Fuga de obra train/calibration: "+record.workId);
    workSplits.set(record.workId,record.split);
    invariant(record.continuityId===record.workId,"La continuidad debe coincidir con la identidad de obra.");
    if(record.origin==="external-corpus"){
      invariant(record.rightsVerified===true&&typeof record.rightsEvidenceUrl==="string"&&/^https:\/\//u.test(record.rightsEvidenceUrl),
        "El corpus externo exige derechos verificados y evidencia HTTPS.");
    }else if(record.origin==="project-original"){
      if(record.annotation.status==="weak-label"){
        invariant(record.licenseId==="project-created-internal"&&record.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"&&record.rightsVerified===true,
          "Las etiquetas débiles internas requieren opt-in explícito y procedencia canónica de la colección original.");
      }
    }else invariant(record.origin==="synthetic-test"&&retrievalConfig.allowSyntheticTestData===true&&encoderConfig.allowSyntheticTestData===true,
      "Los datos sintéticos requieren opt-in explícito en recuperación y codificador.");
    if(record.annotation.status==="weak-label")invariant(typeof record.annotation.ruleId==="string"&&record.annotation.ruleId.trim().length>0,
      "La supervisión débil externa requiere opt-in explícito y regla trazable.");
    invariant(record.fragments.every((fragment:NarrativeNeuralMemoryFragment)=>typeof fragment.text==="string"&&fragment.text.trim().length>0&&
      typeof fragment.answer==="boolean"&&fragment.candidate===true&&typeof fragment.evidenceId==="string"&&fragment.evidenceId.length>0&&
      (fragment.sourceWorkId===undefined||(typeof fragment.sourceWorkId==="string"&&fragment.sourceWorkId.length>0))&&
      (fragment.sourceSplit===undefined||fragment.sourceSplit===record.split)),
      "Fragmentos de memoria inválidos o distractor fuera de su partición.");
    invariant(record.fragments.filter((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer).length<=1,"Una consulta no puede tener más de una respuesta positiva.");
    for(const fragment of record.fragments){
      const sourceWorkId=fragment.sourceWorkId??record.workId;
      const sourceSplit=fragment.sourceSplit??record.split;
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
    pairs.push({text:pairText(fragment.text,record.query.text),language:record.language,variant:record.variant,answer:fragment.answer});
  }
  invariant(pairs.some(x=>x.answer)&&pairs.some(x=>!x.answer),"El entrenamiento necesita evidencia positiva y distractores negativos.");
  const initialEncoderModelVersion=baseEncoder.encoderModelVersion;
  const trained=baseEncoder.trainMemoryPairAdapter(pairs,{
    epochs:retrievalConfig.epochs??8,
    encoderLearningRate:encoderConfig.learningRate??0.001,
    retrievalLearningRate:retrievalConfig.learningRate??0.005,
    gradientClipNorm:encoderConfig.gradientClipNorm??5,
    bpttTokens:encoderConfig.bpttTokens??256,seed:retrievalConfig.seed??301214
  });
  const encoder=trained.engine;
  const scoreWithUpdatedEncoder=(record:NarrativeNeuralJointMemoryRecord,fragment:NarrativeNeuralMemoryFragment)=>{
    const state=encoder.advanceMemory(pairText(fragment.text,record.query.text),record.language,record.variant);
    const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
    return {score:1/(1+Math.exp(-Math.max(-40,Math.min(40,logit)))),hiddenState:state.hiddenState};
  };
  const queryDecisionRows=(source:NarrativeNeuralSequenceEngine,final:boolean,recordsToScore:readonly NarrativeNeuralJointMemoryRecord[]) =>
    recordsToScore.map(record=>{
      const scored=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
        if(final)return scoreWithUpdatedEncoder(record,fragment);
        const state=source.advanceMemory(pairText(fragment.text,record.query.text),record.language,record.variant);
        const prediction=source.predictFromMemoryState("memory",state,0);
        return {score:prediction.alternatives.find(item=>item.label==="signal-present")?.probability??0,
          hiddenState:state.hiddenState};
      });
      const scores=scored.map(item=>item.score),hiddenStates=scored.map(item=>item.hiddenState);
      const ordered=[...scores].sort((a,b)=>b-a);
      return {scores:Object.freeze(scores),hiddenStates:Object.freeze(hiddenStates),
        features:buildNarrativeNeuralMemoryQueryFeatures(scores,hiddenStates),
        probability:ordered[0]!,margin:ordered[0]!-(ordered[1]??0),
        answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer),split:record.split,workId:record.sourceId+"\u0000"+record.workId};
    });
  const finalTrainingQueryRows=queryDecisionRows(encoder,true,training);
  const baselineTrainingQueryRows=queryDecisionRows(baseEncoder,false,training);
  const finalQueryDecisionHead=trainNarrativeNeuralMemoryQueryDecisionHead(finalTrainingQueryRows);
  const baselineQueryDecisionHead=trainNarrativeNeuralMemoryQueryDecisionHead(baselineTrainingQueryRows);
  const toDecisionRows=(rows:ReturnType<typeof queryDecisionRows>,head:NarrativeNeuralMemoryQueryDecisionHead)=>
    rows.map(row=>({probability:queryHeadProbability(head,row.features),margin:1,answer:row.answer,workId:row.workId}));
  const calibrationQueryRows=toDecisionRows(queryDecisionRows(encoder,true,calibration),finalQueryDecisionHead);
  const baselineCalibrationQueryRows=toDecisionRows(queryDecisionRows(baseEncoder,false,calibration),baselineQueryDecisionHead);
  const minimumAnswerableRecall=retrievalConfig.minimumAnswerableRecall??0.8;
  const minimumUnanswerableRecall=retrievalConfig.minimumUnanswerableRecall??0.2;
  const finalDecisionCalibration=selectNarrativeNeuralMemoryQueryDecision(
    calibrationQueryRows,minimumAnswerableRecall,minimumUnanswerableRecall);
  const baselineDecisionCalibration=selectNarrativeNeuralMemoryQueryDecision(
    baselineCalibrationQueryRows,minimumAnswerableRecall,minimumUnanswerableRecall);
  const baselineWorkCrossValidation=evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation(
    baselineCalibrationQueryRows,minimumAnswerableRecall,minimumUnanswerableRecall,3);
  const candidateWorkCrossValidation=evaluateNarrativeNeuralMemoryQueryDecisionByWorkCrossValidation(
    calibrationQueryRows,minimumAnswerableRecall,minimumUnanswerableRecall,3);
  const acceptEncoderUpdate=synthetic||shouldAdoptNarrativeNeuralMemoryEncoderUpdate(
    baselineWorkCrossValidation,candidateWorkCrossValidation);
  const selectedEncoder=acceptEncoderUpdate?encoder:baseEncoder;
  const selectedRetrievalHead=acceptEncoderUpdate?trained.retrievalHead:baselineMemoryRetrievalHead(baseEncoder);
  const selectedQueryDecisionHead=acceptEncoderUpdate?finalQueryDecisionHead:baselineQueryDecisionHead;
  const selectedDecisionCalibration=acceptEncoderUpdate?finalDecisionCalibration:baselineDecisionCalibration;
  const finalNoAnswerThreshold=selectedDecisionCalibration.noAnswerThreshold;
  const finalMarginThreshold=selectedDecisionCalibration.marginThreshold;
  const baselineNoAnswerThreshold=baselineDecisionCalibration.noAnswerThreshold;
  const baselineMarginThreshold=baselineDecisionCalibration.marginThreshold;
  const retrievalArtifact:NarrativeNeuralJointMemoryArtifact=Object.freeze({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:selectedEncoder.encoderModelVersion,
    weights:Object.freeze([...selectedRetrievalHead.weights]),bias:selectedRetrievalHead.bias,
    noAnswerThreshold:finalNoAnswerThreshold,marginThreshold:0,queryDecisionHead:selectedQueryDecisionHead,
    training:Object.freeze({labelQuality,
      queries:training.length,supervision:"train-only",encoderSelection:acceptEncoderUpdate?"adapted":"baseline"})
  });
  const retrieval=new NarrativeNeuralJointMemoryRetriever(retrievalArtifact);
  // Score the adapted candidate with its own encoder/head even when calibration
  // rejects it. The selected runtime retriever may intentionally be the baseline.
  const testRows=test.flatMap(record=>record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>({
    probability:scoreWithUpdatedEncoder(record,fragment).score,answer:fragment.answer
  })));
  const baselineRows=test.flatMap(record=>record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>({
    probability:positiveProbability(baseEncoder,pairText(fragment.text,record.query.text),record.language,record.variant),
    answer:fragment.answer
  })));
  const finalLoss=nll(testRows),baselineLoss=nll(baselineRows);
  const evaluateQueries=(source:NarrativeNeuralSequenceEngine,final:boolean,
    head:NarrativeNeuralMemoryQueryDecisionHead,thresholds:{noAnswerThreshold:number},
    recordsToEvaluate:readonly NarrativeNeuralJointMemoryRecord[])=>{
    type Counts={queries:number;correct:number;answerableTotal:number;answerableFound:number;
      noAnswerTotal:number;noAnswerCorrect:number;answerableTop1Correct:number;reciprocalRankSum:number};
    const createCounts=():Counts=>({queries:0,correct:0,answerableTotal:0,answerableFound:0,
      noAnswerTotal:0,noAnswerCorrect:0,answerableTop1Correct:0,reciprocalRankSum:0});
    const total=createCounts();
    const byLanguage=new Map<string,Counts>();
    const byLanguageVariant=new Map<string,Counts>();
    const update=(counts:Counts,record:NarrativeNeuralJointMemoryRecord,
      gold:boolean,rank:number,predicted:boolean)=>{
      counts.queries++;
      if(gold){
        counts.answerableTotal++;
        if(predicted)counts.answerableFound++;
        if(rank===1)counts.answerableTop1Correct++;
        if(rank>0)counts.reciprocalRankSum+=1/rank;
        if(predicted&&rank===1)counts.correct++;
      }else{
        counts.noAnswerTotal++;
        if(!predicted){counts.noAnswerCorrect++;counts.correct++;}
      }
    };
    for(const record of recordsToEvaluate){
      const ranked=record.fragments.map(fragment=>{
        const text=pairText(fragment.text,record.query.text);
        const state=source.advanceMemory(text,record.language,record.variant);
        let probability:number;
        if(final){
          const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
          probability=1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
        }else{
          const prediction=source.predictFromMemoryState("memory",state,0);
          probability=prediction.alternatives.find(item=>item.label==="signal-present")?.probability??0;
        }
        return {id:fragment.fragmentId,probability,answer:fragment.answer,hiddenState:state.hiddenState};
      }).sort((a,b)=>b.probability-a.probability);
      const gold=ranked.find(item=>item.answer);
      const rank=gold?ranked.findIndex(item=>item.id===gold.id)+1:0;
      const decisionProbability=queryHeadProbability(head,buildNarrativeNeuralMemoryQueryFeatures(
        ranked.map(item=>item.probability),ranked.map(item=>item.hiddenState)));
      const predicted=decisionProbability>=thresholds.noAnswerThreshold;
      update(total,record,!!gold,rank,predicted);
      const languageCounts=byLanguage.get(record.language)??createCounts();
      update(languageCounts,record,!!gold,rank,predicted);byLanguage.set(record.language,languageCounts);
      const languageVariant=record.language+"/"+record.variant;
      const variantCounts=byLanguageVariant.get(languageVariant)??createCounts();
      update(variantCounts,record,!!gold,rank,predicted);byLanguageVariant.set(languageVariant,variantCounts);
    }
    const metrics=(counts:Counts)=>{
      const answerableRecall=counts.answerableTotal?counts.answerableFound/counts.answerableTotal:0;
      const noAnswerRecall=counts.noAnswerTotal?counts.noAnswerCorrect/counts.noAnswerTotal:0;
      return Object.freeze({queries:counts.queries,queryAccuracy:counts.queries?counts.correct/counts.queries:0,
        balancedAccuracy:(answerableRecall+noAnswerRecall)/2,answerableRecall,
        answerableTop1Accuracy:counts.answerableTotal?counts.answerableTop1Correct/counts.answerableTotal:0,
        meanReciprocalRank:counts.answerableTotal?counts.reciprocalRankSum/counts.answerableTotal:0,
        noAnswerRecall,answerableQueries:counts.answerableTotal,unanswerableQueries:counts.noAnswerTotal});
    };
    const sortedEntries=(map:Map<string,Counts>)=>Object.fromEntries([...map.entries()].sort(([a],[b])=>a.localeCompare(b))
      .map(([key,counts])=>[key,metrics(counts)]));
    return Object.freeze({...metrics(total),byLanguage:Object.freeze(sortedEntries(byLanguage)),
      byLanguageVariant:Object.freeze(sortedEntries(byLanguageVariant))});
  };
  const finalCalibrationQueryMetrics=evaluateQueries(encoder,true,finalQueryDecisionHead,finalDecisionCalibration,calibration);
  const baselineCalibrationQueryMetrics=evaluateQueries(baseEncoder,false,baselineQueryDecisionHead,baselineDecisionCalibration,calibration);
  const finalQueryMetrics=evaluateQueries(encoder,true,finalQueryDecisionHead,{noAnswerThreshold:finalDecisionCalibration.noAnswerThreshold},test);
  const baselineQueryMetrics=evaluateQueries(baseEncoder,false,baselineQueryDecisionHead,{noAnswerThreshold:baselineNoAnswerThreshold},test);
  const selectedCalibrationQueryMetrics=acceptEncoderUpdate?finalCalibrationQueryMetrics:baselineCalibrationQueryMetrics;
  const selectedQueryMetrics=acceptEncoderUpdate?finalQueryMetrics:baselineQueryMetrics;
  const selectedTestLoss=acceptEncoderUpdate?finalLoss:baselineLoss;
  const report=Object.freeze({
    status:"joint-retrieval-to-encoder-bptt-completed",goldEvaluation:false,productionEligible:false,
    labelQuality,
    initialEncoderModelVersion,updatedEncoderModelVersion:selectedEncoder.encoderModelVersion,
    candidateEncoderModelVersion:encoder.encoderModelVersion,
    classificationHeads:selectedEncoder.classificationHeadsCompatible?"compatible":"invalidated-requires-retraining",
    encoderSelection:Object.freeze({
      calibrationGateApplied:!synthetic,selectionSplit:"calibration",
      selectionMethod:"work-grouped-3-fold-calibration-cross-validation-v1",
      foldsRequested:3,foldsEvaluated:Math.min(baselineWorkCrossValidation.foldsEvaluated,candidateWorkCrossValidation.foldsEvaluated),
      testUsedForSelection:false,selected:acceptEncoderUpdate?"adapted":"baseline",
      reason:synthetic?"synthetic-fixture-path":acceptEncoderUpdate?"work-grouped-calibration-non-regression":"work-grouped-calibration-regression-rejected",
      baseline:Object.freeze(baselineWorkCrossValidation),candidate:Object.freeze(candidateWorkCrossValidation),
      baselineFullCalibration:Object.freeze(baselineDecisionCalibration),
      candidateFullCalibration:Object.freeze(finalDecisionCalibration)
    }),
    trainingQueries:training.length,calibrationQueries:calibration.length,testQueries:test.length,
    weakLabelTrainingQueries:weak?training.filter(x=>x.annotation.status==="weak-label").length:0,
    humanAdjudicatedTrainingQueries:training.filter(x=>x.annotation.status!=="weak-label"&&x.annotation.status!=="synthetic-fixture").length,
    initialRetrievalTrainingLoss:trained.report.initialLoss,finalRetrievalTrainingLoss:trained.report.finalLoss,
    encoderUpdate:Object.freeze({sequences:training.length,supervisedStates:pairs.length,
      positivePairs:trained.report.positivePairs,negativePairs:trained.report.negativePairs,
      positiveLossWeight:trained.report.positiveLossWeight,negativeLossWeight:trained.report.negativeLossWeight,
      lossObjective:trained.report.lossObjective,
      gradientClippedSteps:trained.report.gradientClippedSteps,meanGradientNorm:trained.report.meanGradientNorm,
      maximumGradientNorm:trained.report.maximumGradientNorm,bpttTokens:trained.report.bpttTokens,
      sequenceTokenSteps:trained.report.sequenceTokenSteps,maximumSequenceTokens:trained.report.maximumSequenceTokens,
      truncatedSequences:trained.report.truncatedSequences,estimatedOperations:trained.report.estimatedOperations}),
    thresholdSelection:Object.freeze({
      method:"train-only-rnn-hidden-state-query-head-calibration-dual-recall-v2",
      objective:"train-only-regularized-logistic-query-head; calibration-only-threshold-selection; minimum-answerable-recall-0.80; minimum-unanswerable-recall-0.20; diagnostic-fallback-remains-ineligible",
      selectionSplit:"calibration",testUsedForSelection:false,minimumAnswerableRecall,minimumUnanswerableRecall,
      baseline:Object.freeze(baselineDecisionCalibration),
      candidate:Object.freeze(finalDecisionCalibration),
      selected:Object.freeze(selectedDecisionCalibration)
    }),
    queryDecisionHead:Object.freeze({
      format:selectedQueryDecisionHead.format,fitSplit:"train",features:selectedQueryDecisionHead.featureNames,
      training:selectedQueryDecisionHead.training,candidateTraining:finalQueryDecisionHead.training,
      baselineTraining:baselineQueryDecisionHead.training
    }),
    baselineNoAnswerThreshold,finalNoAnswerThreshold:retrievalArtifact.noAnswerThreshold,
    baselineMarginThreshold,finalMarginThreshold:retrievalArtifact.marginThreshold,
    baselineCalibration:Object.freeze({...baselineCalibrationQueryMetrics,labelQuality,goldEvaluation:false}),
    candidateCalibration:Object.freeze({...finalCalibrationQueryMetrics,labelQuality,goldEvaluation:false}),
    calibration:Object.freeze({...selectedCalibrationQueryMetrics,labelQuality,goldEvaluation:false}),
    baselineTest:Object.freeze({negativeLogLikelihood:baselineLoss,...baselineQueryMetrics,labelQuality,goldEvaluation:false}),
    candidateTest:Object.freeze({negativeLogLikelihood:finalLoss,...finalQueryMetrics,labelQuality,goldEvaluation:false}),
    test:Object.freeze({negativeLogLikelihood:selectedTestLoss,...selectedQueryMetrics,labelQuality,goldEvaluation:false}),
    pairedTestDelta:Object.freeze({negativeLogLikelihood:selectedTestLoss-baselineLoss})
  });
  return Object.freeze({encoder:selectedEncoder,retrieval,report});
}
