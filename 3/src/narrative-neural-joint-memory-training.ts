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
  readonly training:Readonly<{labelQuality:string;queries:number;supervision:"train-only"}>;
}
export class NarrativeNeuralJointMemoryRetriever {
  readonly #artifact:NarrativeNeuralJointMemoryArtifact;
  constructor(artifact:NarrativeNeuralJointMemoryArtifact){
    invariant(artifact?.format==="comprension30-joint-narrative-memory"&&
      typeof artifact.encoderModelVersion==="string"&&artifact.encoderModelVersion.length>0&&
      Array.isArray(artifact.weights)&&artifact.weights.length>0&&artifact.weights.every(value=>Number.isFinite(value))&&
      Number.isFinite(artifact.bias)&&Number.isFinite(artifact.noAnswerThreshold)&&artifact.noAnswerThreshold>=0&&artifact.noAnswerThreshold<=1&&
      artifact.training?.supervision==="train-only"&&
      ["weak-label","human-adjudicated","synthetic-fixture"].includes(artifact.training.labelQuality),
      "Artefacto de recuperación neuronal inválido.");
    this.#artifact=Object.freeze({...artifact,weights:Object.freeze([...artifact.weights]),training:Object.freeze({...artifact.training})});
  }
  exportArtifact():NarrativeNeuralJointMemoryArtifact{return this.#artifact;}
  score(hiddenState:readonly number[]):number{
    invariant(Array.isArray(hiddenState)&&hiddenState.length===this.#artifact.weights.length&&
      hiddenState.every(value=>Number.isFinite(value)),
      "El estado oculto no coincide con la dimensión de la cabeza de recuperación.");
    const logit=this.#artifact.weights.reduce((sum,w,index)=>sum+w*hiddenState[index]!,this.#artifact.bias);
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
    invariant(typeof query==="string"&&query.trim().length>0&&
      typeof language==="string"&&language.trim().length>0&&
      typeof variant==="string"&&variant.trim().length>0&&
      Array.isArray(candidates)&&candidates.length>0&&
      candidates.every(item=>item&&typeof item.id==="string"&&item.id.length>0&&item.id===item.id.trim()&&
        typeof item.text==="string"&&item.text.trim().length>0)&&
      new Set(candidates.map(item=>item.id)).size===candidates.length,
      "Consulta, identidad lingüística o candidatos de memoria inválidos.");
    const ranked=candidates.map(candidate=>{
      const state=encoder.advanceMemory(pairText(candidate.text,query),language,variant);
      return Object.freeze({id:candidate.id,score:this.score(state.hiddenState)});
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
function selectCalibrationThreshold(rows:readonly {probability:number;answer:boolean}[]):number{
  if(rows.length===0||!rows.some(x=>x.answer)||!rows.some(x=>!x.answer))return 0.5;
  const thresholds=[...new Set([0,0.5,1,...rows.map(x=>x.probability)])].sort((a,b)=>a-b);
  let best=0.5,bestScore=-1;
  for(const threshold of thresholds){
    let tp=0,fp=0,tn=0,fn=0;
    for(const row of rows){
      const predicted=row.probability>=threshold;
      if(row.answer&&predicted)tp++;
      else if(row.answer)fn++;
      else if(predicted)fp++;
      else tn++;
    }
    const precision=tp+fp?tp/(tp+fp):0,recall=tp+fn?tp/(tp+fn):0;
    const negativePrecision=tn+fn?tn/(tn+fn):0,negativeRecall=tn+fp?tn/(tn+fp):0;
    const betaSquared=4;
    const positiveF2=betaSquared*precision+recall?(1+betaSquared)*precision*recall/(betaSquared*precision+recall):0;
    const negativeF1=negativePrecision+negativeRecall?2*negativePrecision*negativeRecall/(negativePrecision+negativeRecall):0;
    // Evidence recall is more costly to miss than an extra candidate review.
    const score=(positiveF2+negativeF1)/2;
    if(score>bestScore+1e-12||(Math.abs(score-bestScore)<=1e-12&&Math.abs(threshold-0.5)<Math.abs(best-0.5))){
      best=threshold;bestScore=score;
    }
  }
  return best;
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
  const fragmentIds=new Set<string>(),evidenceIds=new Set<string>();
  for(const record of records){
    invariant(record&&typeof record==="object"&&typeof record.queryId==="string"&&record.queryId.length>0&&record.queryId===record.queryId.trim()&&
      typeof record.sourceId==="string"&&record.sourceId.length>0&&record.sourceId===record.sourceId.trim()&&
      typeof record.workId==="string"&&record.workId.length>0&&record.workId===record.workId.trim()&&
      typeof record.language==="string"&&record.language.trim().length>0&&
      typeof record.variant==="string"&&record.variant.trim().length>0&&
      ["train","calibration","test"].includes(record.split)&&
      ["synthetic-test","external-corpus","project-original"].includes(record.origin)&&
      record.annotation&&typeof record.annotation==="object"&&
      ["weak-label","human-adjudicated","synthetic-fixture"].includes(record.annotation.status)&&
      typeof record.query?.text==="string"&&record.query.text.trim().length>0&&
      Number.isSafeInteger(record.query.sequenceIndex)&&record.query.sequenceIndex>=0&&
      Array.isArray(record.fragments)&&record.fragments.length>=2,
      "Consulta de memoria inválida o incompleta.");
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
    if(record.annotation.reviewerReferences!==undefined){
      invariant(Array.isArray(record.annotation.reviewerReferences)&&
        record.annotation.reviewerReferences.every((reference: string)=>typeof reference==="string"&&reference.length>0&&reference===reference.trim())&&
        new Set(record.annotation.reviewerReferences).size===record.annotation.reviewerReferences.length,
        "Las referencias de revisión deben ser únicas y no vacías.");
    }
    if(record.annotation.status==="human-adjudicated"){
      invariant(Array.isArray(record.annotation.reviewerReferences)&&record.annotation.reviewerReferences.length>0,
        "La anotación humana exige al menos una referencia de revisión verificable.");
    }
    if(record.annotation.status==="weak-label")invariant(typeof record.annotation.ruleId==="string"&&record.annotation.ruleId.length>0&&record.annotation.ruleId===record.annotation.ruleId.trim(),
      "La supervisión débil externa requiere opt-in explícito y regla trazable.");
    invariant(record.fragments.every((fragment:NarrativeNeuralMemoryFragment)=>typeof fragment.fragmentId==="string"&&fragment.fragmentId.length>0&&fragment.fragmentId===fragment.fragmentId.trim()&&
      typeof fragment.text==="string"&&fragment.text.trim().length>0&&
      Number.isSafeInteger(fragment.sequenceIndex)&&fragment.sequenceIndex>=0&&
      typeof fragment.answer==="boolean"&&fragment.candidate===true&&typeof fragment.evidenceId==="string"&&
      fragment.evidenceId.length>0&&fragment.evidenceId===fragment.evidenceId.trim()&&
      (fragment.sourceWorkId===undefined||(typeof fragment.sourceWorkId==="string"&&fragment.sourceWorkId.length>0&&fragment.sourceWorkId===fragment.sourceWorkId.trim()))&&
      (fragment.sourceSplit===undefined||(["train","calibration","test"].includes(fragment.sourceSplit)&&fragment.sourceSplit===record.split))&&
      ((fragment.sourceWorkId===undefined)===(fragment.sourceSplit===undefined))),
      "Fragmentos de memoria inválidos o distractor fuera de su partición.");
    invariant(new Set(record.fragments.map((fragment: NarrativeNeuralMemoryFragment)=>fragment.fragmentId)).size===record.fragments.length&&
      new Set(record.fragments.map((fragment: NarrativeNeuralMemoryFragment)=>fragment.evidenceId)).size===record.fragments.length,
      "Los IDs de fragmento y evidencia deben ser únicos dentro de cada consulta.");
    for(const fragment of record.fragments){
      invariant(!fragmentIds.has(fragment.fragmentId)&&!evidenceIds.has(fragment.evidenceId),
        "Los IDs de fragmento y evidencia deben ser únicos en todo el conjunto de memoria.");
      fragmentIds.add(fragment.fragmentId);
      evidenceIds.add(fragment.evidenceId);
    }
    invariant(record.fragments.every((fragment: NarrativeNeuralMemoryFragment)=>(fragment.sourceWorkId??record.workId)!==record.workId||
      fragment.sequenceIndex<record.query.sequenceIndex),
      "La evidencia de la misma obra debe preceder temporalmente a la consulta.");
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
  // Retrieval fine-tuning changes the recurrent representation and therefore
  // invalidates the eight classification heads. Train it on an isolated clone:
  // the caller's multitask encoder remains a valid, immutable baseline for both
  // narrative classification and paired retrieval calibration.
  invariant(baseEncoder.classificationHeadsCompatible,
    "El codificador base debe conservar cabezas narrativas compatibles antes de adaptar la memoria.");
  const initialEncoderModelVersion=baseEncoder.encoderModelVersion;
  type CalibrationQueryRow={probability:number;answer:boolean;top1Correct:boolean;reciprocalRank:number};
  const baselineCalibrationQueryRows:CalibrationQueryRow[]=calibration.map((record:NarrativeNeuralJointMemoryRecord)=>{
    const ranked:Array<{probability:number;answer:boolean}>=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>({
      probability:positiveProbability(baseEncoder,pairText(fragment.text,record.query.text),record.language,record.variant),
      answer:fragment.answer
    })).sort((a,b)=>b.probability-a.probability);
    const gold=ranked.find(item=>item.answer),goldRank=gold?ranked.indexOf(gold)+1:0;
    return {probability:ranked[0]!.probability,answer:Boolean(gold),top1Correct:Boolean(gold&&goldRank===1),
      reciprocalRank:goldRank?1/goldRank:0};
  });
  const summarizeCalibrationQueries=(rows:readonly CalibrationQueryRow[],threshold:number)=>{
    let correct=0,answerableTotal=0,answerableFound=0,noAnswerTotal=0,noAnswerCorrect=0;
    let answerableTop1Correct=0,reciprocalRankSum=0;
    for(const row of rows){
      const predicted=row.probability>=threshold;
      if(row.answer){answerableTotal++;if(predicted)answerableFound++;if(row.top1Correct)answerableTop1Correct++;
        reciprocalRankSum+=row.reciprocalRank;}
      else{noAnswerTotal++;if(!predicted)noAnswerCorrect++;}
      if(row.answer?predicted&&row.top1Correct:!predicted)correct++;
    }
    const answerableRecall=answerableTotal?answerableFound/answerableTotal:0;
    const noAnswerRecall=noAnswerTotal?noAnswerCorrect/noAnswerTotal:0;
    return {queryAccuracy:rows.length?correct/rows.length:0,
      balancedAccuracy:(answerableRecall+noAnswerRecall)/2,answerableRecall,
      answerableTop1Accuracy:answerableTotal?answerableTop1Correct/answerableTotal:0,
      meanReciprocalRank:answerableTotal?reciprocalRankSum/answerableTotal:0,noAnswerRecall};
  };
  const baselineNoAnswerThreshold=selectCalibrationThreshold(baselineCalibrationQueryRows);
  const baselineCalibrationMetrics=summarizeCalibrationQueries(baselineCalibrationQueryRows,baselineNoAnswerThreshold);
  const calibrationMetricNames=["queryAccuracy","balancedAccuracy","answerableRecall",
    "answerableTop1Accuracy","meanReciprocalRank","noAnswerRecall"] as const;
  // A small deterministic sweep is selected only on calibration. Each candidate
  // starts from the exact same baseline encoder and keeps test entirely sealed.
  const configuredEncoderLearningRate=encoderConfig.learningRate??0.001;
  const encoderLearningRateCandidates=[...new Set([configuredEncoderLearningRate,
    configuredEncoderLearningRate/2,configuredEncoderLearningRate/4,configuredEncoderLearningRate/8])]
    .filter(rate=>Number.isFinite(rate)&&rate>0);
  type ThresholdCandidate={threshold:number;metrics:ReturnType<typeof summarizeCalibrationQueries>};
  type TrainedMemoryCandidate=ReturnType<NarrativeNeuralSequenceEngine["trainMemoryPairAdapter"]>;
  let selectedTrained:TrainedMemoryCandidate|undefined,fallbackTrained:TrainedMemoryCandidate|undefined;
  let selectedRows:CalibrationQueryRow[]=[];
  let selectedThresholdCandidate:ThresholdCandidate|undefined,selectedLearningRate:number|null=null;
  let selectedCandidateIndex=-1;
  const candidateDiagnostics:Array<{learningRate:number;feasibleThresholdCount:number;bestBalancedAccuracy:number|null}>=[];
  for(let candidateIndex=0;candidateIndex<encoderLearningRateCandidates.length;candidateIndex++){
    const encoderLearningRate=encoderLearningRateCandidates[candidateIndex]!;
    const candidateBase=NarrativeNeuralSequenceEngine.fromArtifact(baseEncoder.exportArtifact());
    const candidateTrained=candidateBase.trainMemoryPairAdapter(pairs,{
      epochs:retrievalConfig.epochs??8,encoderLearningRate,
      retrievalLearningRate:retrievalConfig.learningRate??0.005,
      gradientClipNorm:encoderConfig.gradientClipNorm??5,
      seed:retrievalConfig.seed??301214
    });
    if(!fallbackTrained)fallbackTrained=candidateTrained;
    const rows:CalibrationQueryRow[]=calibration.map((record:NarrativeNeuralJointMemoryRecord)=>{
      const ranked:Array<{probability:number;answer:boolean}>=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
        const state=candidateTrained.engine.advanceMemory(pairText(fragment.text,record.query.text),record.language,record.variant);
        const logit=candidateTrained.retrievalHead.weights.reduce((sum,weight,index)=>
          sum+weight*state.hiddenState[index]!,candidateTrained.retrievalHead.bias);
        return {probability:1/(1+Math.exp(-Math.max(-40,Math.min(40,logit)))),answer:fragment.answer};
      }).sort((a:{probability:number;answer:boolean},b:{probability:number;answer:boolean})=>b.probability-a.probability);
      const gold=ranked.find((item:{probability:number;answer:boolean})=>item.answer),goldRank=gold?ranked.indexOf(gold)+1:0;
      return {probability:ranked[0]!.probability,answer:Boolean(gold),top1Correct:Boolean(gold&&goldRank===1),
        reciprocalRank:goldRank?1/goldRank:0};
    });
    const thresholds=[...new Set([0,0.5,1,...rows.map(row=>row.probability)])].sort((a,b)=>a-b);
    const feasible=thresholds.map(threshold=>({threshold,metrics:summarizeCalibrationQueries(rows,threshold)}))
      .filter(candidate=>calibrationMetricNames.every(metric=>
        candidate.metrics[metric]>=baselineCalibrationMetrics[metric]-1e-12))
      .sort((a,b)=>b.metrics.balancedAccuracy-a.metrics.balancedAccuracy||
        b.metrics.queryAccuracy-a.metrics.queryAccuracy||b.metrics.answerableRecall-a.metrics.answerableRecall||
        b.metrics.meanReciprocalRank-a.metrics.meanReciprocalRank||a.threshold-b.threshold);
    candidateDiagnostics.push({learningRate:encoderLearningRate,feasibleThresholdCount:feasible.length,
      bestBalancedAccuracy:feasible[0]?.metrics.balancedAccuracy??null});
    const best=feasible[0];
    if(best&&(!selectedThresholdCandidate||
      best.metrics.balancedAccuracy>selectedThresholdCandidate.metrics.balancedAccuracy+1e-12||
      (Math.abs(best.metrics.balancedAccuracy-selectedThresholdCandidate.metrics.balancedAccuracy)<=1e-12&&
       best.metrics.queryAccuracy>selectedThresholdCandidate.metrics.queryAccuracy+1e-12)||
      (Math.abs(best.metrics.balancedAccuracy-selectedThresholdCandidate.metrics.balancedAccuracy)<=1e-12&&
       Math.abs(best.metrics.queryAccuracy-selectedThresholdCandidate.metrics.queryAccuracy)<=1e-12&&
       best.metrics.meanReciprocalRank>selectedThresholdCandidate.metrics.meanReciprocalRank+1e-12))){
      selectedTrained=candidateTrained;selectedRows=rows;selectedThresholdCandidate=best;
      selectedLearningRate=encoderLearningRate;selectedCandidateIndex=candidateIndex;
    }
  }
  const trained=selectedTrained??fallbackTrained!;
  const encoder=trained.engine;
  const calibrationQueryRows=selectedRows.length?selectedRows:calibration.map((record:NarrativeNeuralJointMemoryRecord)=>{
    const ranked:Array<{probability:number;answer:boolean}>=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
      const state=encoder.advanceMemory(pairText(fragment.text,record.query.text),record.language,record.variant);
      const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
      return {probability:1/(1+Math.exp(-Math.max(-40,Math.min(40,logit)))),answer:fragment.answer};
    }).sort((a:{probability:number;answer:boolean},b:{probability:number;answer:boolean})=>b.probability-a.probability);
    const gold=ranked.find((item:{probability:number;answer:boolean})=>item.answer),goldRank=gold?ranked.indexOf(gold)+1:0;
    return {probability:ranked[0]!.probability,answer:Boolean(gold),top1Correct:Boolean(gold&&goldRank===1),
      reciprocalRank:goldRank?1/goldRank:0};
  });
  const candidateThresholds=[...new Set([0,0.5,1,...calibrationQueryRows.map(row=>row.probability)])].sort((a,b)=>a-b);
  const nonRegressingThresholds=selectedThresholdCandidate?[selectedThresholdCandidate]:[];
  const finalNoAnswerThreshold=selectedThresholdCandidate?.threshold??selectCalibrationThreshold(calibrationQueryRows);
  const thresholdSelection=Object.freeze({
    method:selectedThresholdCandidate?"calibration-paired-non-regression-learning-rate-sweep":"calibration-query-positive-f2-negative-f1-fallback",
    selectionSplit:"calibration-only",testUsedForSelection:false,
    feasibleThresholdCount:nonRegressingThresholds.length,candidateThresholdCount:candidateThresholds.length,
    encoderLearningRateCandidates:Object.freeze(encoderLearningRateCandidates),
    selectedEncoderLearningRate:selectedLearningRate,selectedEncoderCandidateIndex:selectedCandidateIndex,
    encoderCandidateDiagnostics:Object.freeze(candidateDiagnostics.map(item=>Object.freeze(item)))
  });
  const retrievalArtifact:NarrativeNeuralJointMemoryArtifact=Object.freeze({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:encoder.encoderModelVersion,
    weights:Object.freeze([...trained.retrievalHead.weights]),bias:trained.retrievalHead.bias,
    noAnswerThreshold:finalNoAnswerThreshold,training:Object.freeze({labelQuality,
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
  const evaluateQueries=(source:NarrativeNeuralSequenceEngine,final:boolean,threshold:number,
    queryRecords:readonly NarrativeNeuralJointMemoryRecord[]=test)=>{
    let correct=0,answerableTotal=0,answerableFound=0,noAnswerTotal=0,noAnswerCorrect=0;
    let answerableTop1Correct=0,reciprocalRankSum=0;
    for(const record of queryRecords){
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
  const finalCalibrationQueryMetrics=evaluateQueries(encoder,true,finalNoAnswerThreshold,calibration);
  const baselineCalibrationQueryMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold,calibration);
  const pairedCalibrationDelta=Object.freeze(Object.fromEntries(calibrationMetricNames.map(metric=>[
    metric,finalCalibrationQueryMetrics[metric]-baselineCalibrationQueryMetrics[metric]
  ])) as Record<typeof calibrationMetricNames[number],number>);
  const calibrationGateFailures=calibrationMetricNames.filter(metric=>
    pairedCalibrationDelta[metric]<-1e-12);
  const calibrationGate=Object.freeze({
    passed:calibrationGateFailures.length===0,
    selectionSplit:"calibration-only",
    testUsedForSelection:false,
    nonRegressionMetrics:calibrationMetricNames,
    failures:calibrationGateFailures.map(metric=>metric+" regressed by "+pairedCalibrationDelta[metric].toFixed(6))
  });
  const finalQueryMetrics=evaluateQueries(encoder,true,finalNoAnswerThreshold);
  const baselineQueryMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold);
  const report=Object.freeze({
    status:calibrationGate.passed?"joint-retrieval-to-encoder-bptt-completed":"joint-retrieval-to-encoder-bptt-rejected-calibration-non-regression",goldEvaluation:false,productionEligible:false,
    labelQuality,
    initialEncoderModelVersion,updatedEncoderModelVersion:encoder.encoderModelVersion,
    classificationHeads:"invalidated-requires-retraining",
    trainingQueries:training.length,calibrationQueries:calibration.length,testQueries:test.length,
    weakLabelTrainingQueries:weak?training.filter(x=>x.annotation.status==="weak-label").length:0,
    humanAdjudicatedTrainingQueries:training.filter(x=>x.annotation.status!=="weak-label"&&x.annotation.status!=="synthetic-fixture").length,
    initialRetrievalTrainingLoss:trained.report.initialLoss,finalRetrievalTrainingLoss:trained.report.finalLoss,
    encoderUpdate:Object.freeze({sequences:training.length,supervisedStates:pairs.length,
      positivePairs:trained.report.positivePairs,negativePairs:trained.report.negativePairs,
      positiveLossWeight:trained.report.positiveLossWeight,negativeLossWeight:trained.report.negativeLossWeight,
      lossObjective:trained.report.lossObjective,
      gradientClippedSteps:trained.report.gradientClippedSteps,meanGradientNorm:trained.report.meanGradientNorm,
      maximumGradientNorm:trained.report.maximumGradientNorm}),
    baselineNoAnswerThreshold,finalNoAnswerThreshold:retrievalArtifact.noAnswerThreshold,
    baselineCalibration:Object.freeze({queries:calibration.length,...baselineCalibrationQueryMetrics,labelQuality,goldEvaluation:false}),
    calibration:Object.freeze({queries:calibration.length,...finalCalibrationQueryMetrics,labelQuality,goldEvaluation:false}),
    pairedCalibrationDelta,calibrationGate,thresholdSelection,
    baselineTest:Object.freeze({queries:test.length,negativeLogLikelihood:baselineLoss,...baselineQueryMetrics,labelQuality,goldEvaluation:false}),
    test:Object.freeze({queries:test.length,negativeLogLikelihood:finalLoss,...finalQueryMetrics,labelQuality,goldEvaluation:false}),
    pairedTestDelta:Object.freeze({negativeLogLikelihood:finalLoss-baselineLoss})
  });
  return Object.freeze({encoder,retrieval,report});
}
