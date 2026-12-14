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
  /** Minimum separation between the best and second-best candidate scores. */
  readonly marginThreshold?:number;
  readonly training:Readonly<{labelQuality:string;queries:number;supervision:"train-only"}>;
}
export class NarrativeNeuralJointMemoryRetriever {
  readonly #artifact:NarrativeNeuralJointMemoryArtifact;
  constructor(artifact:NarrativeNeuralJointMemoryArtifact){
    invariant(artifact?.format==="comprension30-joint-narrative-memory"&&
      typeof artifact.encoderModelVersion==="string"&&artifact.encoderModelVersion.length>0&&
      Array.isArray(artifact.weights)&&artifact.weights.length>0&&artifact.weights.every(value=>Number.isFinite(value))&&
      Number.isFinite(artifact.bias)&&Number.isFinite(artifact.noAnswerThreshold)&&artifact.noAnswerThreshold>=0&&artifact.noAnswerThreshold<=1&&
      (artifact.marginThreshold===undefined||(Number.isFinite(artifact.marginThreshold)&&artifact.marginThreshold>=0&&artifact.marginThreshold<=1))&&
      artifact.training?.supervision==="train-only"&&
      ["weak-label","human-adjudicated","synthetic-fixture"].includes(artifact.training.labelQuality),
      "Artefacto de recuperación neuronal inválido.");
    this.#artifact=Object.freeze({...artifact,marginThreshold:artifact.marginThreshold??0,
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
    noAnswerThreshold:number;marginThreshold:number;answerable:boolean;abstained:boolean;selectedId:string|null}>{
    invariant(encoder.encoderModelVersion===this.#artifact.encoderModelVersion,
      "El recuperador y el codificador deben compartir la misma versión neuronal.");
    invariant(typeof query==="string"&&query.trim().length>0&&Array.isArray(candidates)&&candidates.length>0&&
      candidates.every(item=>typeof item.id==="string"&&item.id.length>0&&typeof item.text==="string"&&item.text.trim().length>0)&&
      new Set(candidates.map(item=>item.id)).size===candidates.length,
      "Consulta o candidatos de memoria inválidos.");
    const ranked=candidates.map(candidate=>{
      const state=encoder.advanceMemory(pairText(candidate.text,query),language,variant);
      return Object.freeze({id:candidate.id,score:this.score(state.hiddenState)});
    }).sort((a,b)=>b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0));
    const best=ranked[0]!;
    const margin=best.score-(ranked[1]?.score??0);
    const marginThreshold=this.#artifact.marginThreshold??0;
    const answerable=best.score>=this.#artifact.noAnswerThreshold&&margin>=marginThreshold;
    return Object.freeze({ranked:Object.freeze(ranked),topScore:best.score,margin,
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

export type NarrativeNeuralMemoryEncoderArtifact=ReturnType<NarrativeNeuralSequenceEngine["exportArtifact"]>;
export function loadNarrativeNeuralJointMemory(
  encoderArtifact:NarrativeNeuralMemoryEncoderArtifact,
  retrievalArtifact:NarrativeNeuralJointMemoryArtifact
):Readonly<{encoder:NarrativeNeuralSequenceEngine;retrieval:NarrativeNeuralJointMemoryRetriever}>{
  const encoder=NarrativeNeuralSequenceEngine.fromArtifact(encoderArtifact);
  invariant(encoder.classificationHeadsCompatible===false,
    "El codificador de memoria debe declarar sus cabezas de clasificación invalidadas.");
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
  const scoreWithUpdatedEncoder=(record:NarrativeNeuralJointMemoryRecord,fragment:NarrativeNeuralMemoryFragment):number=>{
    const state=encoder.advanceMemory(pairText(fragment.text,record.query.text),record.language,record.variant);
    const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
    return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
  };
  const queryDecisionRows=(source:NarrativeNeuralSequenceEngine,final:boolean,recordsToScore:readonly NarrativeNeuralJointMemoryRecord[]) =>
    recordsToScore.map(record=>{
      const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
        if(final)return scoreWithUpdatedEncoder(record,fragment);
        return positiveProbability(source,pairText(fragment.text,record.query.text),record.language,record.variant);
      }).sort((a,b)=>b-a);
      return {probability:probabilities[0]!,margin:probabilities[0]!-(probabilities[1]??0),
        answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
    });
  // Abstention is query-level. Calibrate on both the best candidate score and
  // its margin over the runner-up, matching the deployed decision exactly.
  const calibrationQueryRows=queryDecisionRows(encoder,true,calibration);
  const baselineCalibrationQueryRows=queryDecisionRows(baseEncoder,false,calibration);
  const minimumAnswerableRecall=retrievalConfig.minimumAnswerableRecall??0.8;
  const minimumUnanswerableRecall=retrievalConfig.minimumUnanswerableRecall??0.2;
  const finalDecisionCalibration=selectNarrativeNeuralMemoryQueryDecision(
    calibrationQueryRows,minimumAnswerableRecall,minimumUnanswerableRecall);
  const baselineDecisionCalibration=selectNarrativeNeuralMemoryQueryDecision(
    baselineCalibrationQueryRows,minimumAnswerableRecall,minimumUnanswerableRecall);
  const finalNoAnswerThreshold=finalDecisionCalibration.noAnswerThreshold;
  const finalMarginThreshold=finalDecisionCalibration.marginThreshold;
  const baselineNoAnswerThreshold=baselineDecisionCalibration.noAnswerThreshold;
  const baselineMarginThreshold=baselineDecisionCalibration.marginThreshold;
  const retrievalArtifact:NarrativeNeuralJointMemoryArtifact=Object.freeze({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:encoder.encoderModelVersion,
    weights:Object.freeze([...trained.retrievalHead.weights]),bias:trained.retrievalHead.bias,
    noAnswerThreshold:finalNoAnswerThreshold,marginThreshold:finalMarginThreshold,
    training:Object.freeze({labelQuality,
      queries:training.length,supervision:"train-only"})
  });
  const retrieval=new NarrativeNeuralJointMemoryRetriever(retrievalArtifact);
  const testRows=test.flatMap(record=>record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
    const text=pairText(fragment.text,record.query.text);
    const state=encoder.advanceMemory(text,record.language,record.variant);
    return {probability:retrieval.score(state.hiddenState),answer:fragment.answer};
  }));
  const baselineRows=test.flatMap(record=>record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>({
    probability:positiveProbability(baseEncoder,pairText(fragment.text,record.query.text),record.language,record.variant),
    answer:fragment.answer
  })));
  const finalLoss=nll(testRows),baselineLoss=nll(baselineRows);
  const evaluateQueries=(source:NarrativeNeuralSequenceEngine,final:boolean,thresholds:{noAnswerThreshold:number;marginThreshold:number},
    recordsToEvaluate:readonly NarrativeNeuralJointMemoryRecord[])=>{
    let correct=0,answerableTotal=0,answerableFound=0,noAnswerTotal=0,noAnswerCorrect=0;
    let answerableTop1Correct=0,reciprocalRankSum=0;
    for(const record of recordsToEvaluate){
      const ranked:Array<{id:string;probability:number;answer:boolean}>=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
        const text=pairText(fragment.text,record.query.text);
        let probability:number;
        if(final){
          const state=source.advanceMemory(text,record.language,record.variant);
          const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
          probability=1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
        }else probability=positiveProbability(source,text,record.language,record.variant);
        return {id:fragment.fragmentId,probability,answer:fragment.answer};
      }).sort((a:{id:string;probability:number;answer:boolean},b:{id:string;probability:number;answer:boolean})=>b.probability-a.probability);
      const gold=ranked.find((item:{id:string;probability:number;answer:boolean})=>item.answer);
      const margin=ranked[0]!.probability-(ranked[1]?.probability??0);
      const predicted=ranked[0]!.probability>=thresholds.noAnswerThreshold&&margin>=thresholds.marginThreshold;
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
    return Object.freeze({queryAccuracy:recordsToEvaluate.length?correct/recordsToEvaluate.length:0,
      balancedAccuracy:(answerableRecall+noAnswerRecall)/2,
      answerableRecall,
      answerableTop1Accuracy:answerableTotal?answerableTop1Correct/answerableTotal:0,
      meanReciprocalRank:answerableTotal?reciprocalRankSum/answerableTotal:0,
      noAnswerRecall});
  };
  const finalCalibrationQueryMetrics=evaluateQueries(encoder,true,finalDecisionCalibration,calibration);
  const baselineCalibrationQueryMetrics=evaluateQueries(baseEncoder,false,baselineDecisionCalibration,calibration);
  const finalQueryMetrics=evaluateQueries(encoder,true,{noAnswerThreshold:finalNoAnswerThreshold,marginThreshold:finalMarginThreshold},test);
  const baselineQueryMetrics=evaluateQueries(baseEncoder,false,{noAnswerThreshold:baselineNoAnswerThreshold,marginThreshold:baselineMarginThreshold},test);
  const report=Object.freeze({
    status:"joint-retrieval-to-encoder-bptt-completed",goldEvaluation:false,productionEligible:false,
    labelQuality,
    initialEncoderModelVersion,updatedEncoderModelVersion:encoder.encoderModelVersion,
    classificationHeads:"invalidated-requires-retraining",
    trainingQueries:training.length,calibrationQueries:calibration.length,testQueries:test.length,
    weakLabelTrainingQueries:weak?training.filter(x=>x.annotation.status==="weak-label").length:0,
    humanAdjudicatedTrainingQueries:training.filter(x=>x.annotation.status!=="weak-label"&&x.annotation.status!=="synthetic-fixture").length,
    initialRetrievalTrainingLoss:trained.report.initialLoss,finalRetrievalTrainingLoss:trained.report.finalLoss,
    encoderUpdate:Object.freeze({sequences:training.length,supervisedStates:pairs.length,
      gradientClippedSteps:trained.report.gradientClippedSteps,meanGradientNorm:trained.report.meanGradientNorm,
      maximumGradientNorm:trained.report.maximumGradientNorm,bpttTokens:trained.report.bpttTokens,
      sequenceTokenSteps:trained.report.sequenceTokenSteps,maximumSequenceTokens:trained.report.maximumSequenceTokens,
      truncatedSequences:trained.report.truncatedSequences,estimatedOperations:trained.report.estimatedOperations}),
    thresholdSelection:Object.freeze({
      method:"query-level-dual-recall-floor-exact-boundary-search-with-diagnostic-fallback",
      objective:"minimum-answerable-recall-0.80; minimum-unanswerable-recall-0.20; exact-score-and-margin-boundaries; balanced-accuracy-primary; macro-positive-F2-negative-F1-tie-break; explicit-minimum-normalized-recall-diagnostic-fallback-when-infeasible",
      selectionSplit:"calibration",testUsedForSelection:false,minimumAnswerableRecall,minimumUnanswerableRecall,
      baseline:Object.freeze(baselineDecisionCalibration),
      selected:Object.freeze(finalDecisionCalibration)
    }),
    baselineNoAnswerThreshold,finalNoAnswerThreshold:retrievalArtifact.noAnswerThreshold,
    baselineMarginThreshold,finalMarginThreshold:retrievalArtifact.marginThreshold,
    baselineCalibration:Object.freeze({queries:calibration.length,...baselineCalibrationQueryMetrics,labelQuality,goldEvaluation:false}),
    calibration:Object.freeze({queries:calibration.length,...finalCalibrationQueryMetrics,labelQuality,goldEvaluation:false}),
    baselineTest:Object.freeze({queries:test.length,negativeLogLikelihood:baselineLoss,...baselineQueryMetrics,labelQuality,goldEvaluation:false}),
    test:Object.freeze({queries:test.length,negativeLogLikelihood:finalLoss,...finalQueryMetrics,labelQuality,goldEvaluation:false}),
    pairedTestDelta:Object.freeze({negativeLogLikelihood:finalLoss-baselineLoss})
  });
  return Object.freeze({encoder,retrieval,report});
}
