import { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
type NarrativeNeuralMemoryPairExample={readonly text:string;readonly language:string;readonly variant:string;readonly answer:boolean};

export interface NarrativeNeuralJointMemoryRecord {
  readonly queryId:string; readonly sourceId:string; readonly workId:string;
  readonly language:string; readonly variant:string; readonly continuityId:string;
  readonly split:"train"|"calibration"|"test";
  readonly origin:"synthetic-test"|"project-original";
  readonly rightsVerified?:boolean; readonly rightsEvidenceUrl?:string; readonly licenseId?:string;
  readonly annotation:{readonly status:"weak-label"|"synthetic-fixture"|"human-adjudicated";readonly ruleId?:string;readonly reviewerReferences?:readonly string[]};
  readonly fragments:readonly {readonly fragmentId:string;readonly text:string;readonly sequenceIndex:number;
    readonly candidate:boolean;readonly evidenceId:string;readonly answer:boolean;readonly sourceWorkId:string;readonly sourceSplit:"train"|"calibration"|"test";readonly sourceOrigin:"synthetic-test"|"project-original"|"external-corpus";readonly sourceId:string}[];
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
type CalibrationThresholdObjective="positive-f2-negative-f1"|"balanced-accuracy"|"macro-f1";
export function selectCalibrationThreshold(
  rows:readonly {probability:number;answer:boolean}[],
  objective:CalibrationThresholdObjective="positive-f2-negative-f1",
  minimumPositiveRecall=0
):number{
  invariant(Number.isFinite(minimumPositiveRecall)&&minimumPositiveRecall>=0&&minimumPositiveRecall<=1,
    "El mínimo de recall positivo debe estar entre cero y uno.");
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
    // A recall floor prevents threshold calibration from silently trading
    // away most answerable narrative memories to improve no-answer rejection.
    // The caller derives this floor from the unadapted encoder on the same
    // calibration split; no test labels enter the decision.
    if(recall+1e-12<minimumPositiveRecall)continue;
    const positiveF1=precision+recall?2*precision*recall/(precision+recall):0;
    const negativeF1=negativePrecision+negativeRecall
      ?2*negativePrecision*negativeRecall/(negativePrecision+negativeRecall):0;
    const betaSquared=4;
    const positiveF2=betaSquared*precision+recall
      ?(1+betaSquared)*precision*recall/(betaSquared*precision+recall):0;
    // The existing policy favors evidence recall. Alternative objectives are
    // diagnostic-only and are evaluated on the same calibration/test queries.
    const score=objective==="balanced-accuracy"
      ?(recall+negativeRecall)/2
      :objective==="macro-f1"
        ?(positiveF1+negativeF1)/2
        :(positiveF2+negativeF1)/2;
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
  // Retrieval compatibility is tied to recurrent encoder weights, not to
  // whether the same checkpoint also carries compatible classification heads.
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
  const workIdentity=(origin:string,sourceId:string,workId:string)=>[origin,sourceId,workId].map(part=>encodeURIComponent(part)).join("|");
  for(const record of records){
    invariant(record&&typeof record==="object"&&typeof record.queryId==="string"&&record.queryId.length>0&&
      typeof record.sourceId==="string"&&record.sourceId.trim().length>0&&
      typeof record.workId==="string"&&record.workId.length>0&&["train","calibration","test"].includes(record.split)&&
      typeof record.language==="string"&&typeof record.variant==="string"&&
      typeof record.query?.text==="string"&&record.query.text.trim().length>0&&
      Number.isSafeInteger(record.query.sequenceIndex)&&record.query.sequenceIndex>0&&
      Array.isArray(record.fragments)&&record.fragments.length>=2,
      "Consulta de memoria inválida.");
    const allowedVariants=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    invariant(Array.isArray(allowedVariants)&&allowedVariants.includes(record.variant),
      "La consulta de memoria debe usar una pareja exacta idioma/variante del catálogo 30/97.");
    invariant(!queryIds.has(record.queryId),"ID de consulta duplicado.");queryIds.add(record.queryId);
    const identity=workIdentity(record.origin,record.sourceId,record.workId);
    const previous=workSplits.get(identity);
    invariant(!previous||previous===record.split,"Fuga de obra train/calibration: "+record.workId);
    workSplits.set(identity,record.split);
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
      invariant(record.origin==="project-original"&&Array.isArray(reviewers)&&reviewers.length>=2&&
        reviewers.every(reference=>typeof reference==="string"&&reference.trim().length>0)&&new Set(reviewers).size===reviewers.length,
        "La supervisión humana requiere dos referencias independientes y distintas por consulta original.");
    }
    if(record.annotation.status==="weak-label")invariant(record.origin==="project-original"&&typeof record.annotation.ruleId==="string"&&record.annotation.ruleId.trim().length>0,
      "La supervisión débil interna requiere procedencia original y regla trazable.");
    invariant(record.fragments.every((fragment:NarrativeNeuralMemoryFragment)=>typeof fragment.fragmentId==="string"&&fragment.fragmentId.length>0&&
      typeof fragment.text==="string"&&fragment.text.trim().length>0&&typeof fragment.sequenceIndex==="number"&&
      Number.isSafeInteger(fragment.sequenceIndex)&&fragment.sequenceIndex>=0&&
      typeof fragment.answer==="boolean"&&fragment.candidate===true&&typeof fragment.evidenceId==="string"&&fragment.evidenceId.length>0&&
      typeof fragment.sourceWorkId==="string"&&fragment.sourceWorkId.trim().length>0&&
      ["train","calibration","test"].includes(fragment.sourceSplit)&&fragment.sourceSplit===record.split&&
      ["synthetic-test","project-original","external-corpus"].includes(fragment.sourceOrigin)&&
      typeof fragment.sourceId==="string"&&fragment.sourceId.trim().length>0)&&
      new Set(record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>fragment.fragmentId)).size===record.fragments.length,
      "Los fragmentos de memoria deben ser únicos, tener secuencia válida y pertenecer a su partición.");
    invariant(record.fragments.filter((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer).length<=1,"Una consulta no puede tener más de una respuesta positiva.");
    for(const fragment of record.fragments){
      const sourceWorkId=fragment.sourceWorkId;
      const sourceSplit=fragment.sourceSplit;
      invariant(sourceWorkId!==record.workId||fragment.sequenceIndex<record.query.sequenceIndex,
        "Los fragmentos de la misma obra deben ser anteriores a la consulta.");
      if(sourceWorkId!==record.workId){
        invariant(fragment.sourceOrigin!==undefined&&fragment.sourceId!==undefined,
          "Los distractores de otra obra requieren procedencia explícita de origen y colección.");
      }
      const sourceOrigin=fragment.sourceOrigin;
      const sourceId=fragment.sourceId;
      invariant(sourceOrigin===record.origin&&sourceId===record.sourceId,
        "Los fragmentos candidatos no pueden cruzar procedencia ni colección fuente.");
      const knownSourceSplit=workSplits.get(workIdentity(sourceOrigin,sourceId,sourceWorkId));
      invariant(!knownSourceSplit||knownSourceSplit===sourceSplit,"Fuga de obra en fragmento candidato: "+sourceWorkId);
      workSplits.set(workIdentity(sourceOrigin,sourceId,sourceWorkId),sourceSplit);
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
    gradientClipNorm:encoderConfig.gradientClipNorm??5,seed:retrievalConfig.seed??301214,
    bpttTokens:encoderConfig.bpttTokens??256
  });
  const encoder=trained.engine;
  const scoreWithUpdatedEncoder=(record:NarrativeNeuralJointMemoryRecord,fragment:NarrativeNeuralMemoryFragment):number=>{
    const state=encoder.advanceMemory(pairText(fragment.text,record.query.text),record.language,record.variant);
    const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
    return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
  };
  const calibrationQueryRows=calibration.map(record=>{
    const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>scoreWithUpdatedEncoder(record,fragment));
    return {probability:Math.max(...probabilities),answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
  });
  const baselineCalibrationQueryRows=calibration.map(record=>{
    const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>
      positiveProbability(baseEncoder,pairText(fragment.text,record.query.text),record.language,record.variant));
    return {probability:Math.max(...probabilities),answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
  });
  // No-answer is a query-level decision: calibrate on each query's best candidate,
  // not on individual candidate pairs, otherwise two-candidate queries skew recall.
  const baselineNoAnswerThreshold=selectCalibrationThreshold(baselineCalibrationQueryRows);
  const baselineCalibrationPositiveRecall=baselineCalibrationQueryRows.filter(row=>row.answer&&
    row.probability>=baselineNoAnswerThreshold).length/
    baselineCalibrationQueryRows.filter(row=>row.answer).length;
  const minimumAdaptedPositiveRecall=Math.max(0,baselineCalibrationPositiveRecall-0.05);
  const finalNoAnswerThreshold=selectCalibrationThreshold(
    calibrationQueryRows,"positive-f2-negative-f1",minimumAdaptedPositiveRecall
  );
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
  const finalQueryMetrics=evaluateQueries(encoder,true,finalNoAnswerThreshold);
  const thresholdCalibrationAblation=Object.freeze([
    {strategy:"positive-f2-negative-f1" as const,threshold:finalNoAnswerThreshold},
    {strategy:"balanced-accuracy" as const,threshold:selectCalibrationThreshold(calibrationQueryRows,"balanced-accuracy")},
    {strategy:"macro-f1" as const,threshold:selectCalibrationThreshold(calibrationQueryRows,"macro-f1")}
  ].map(candidate=>Object.freeze({
    ...candidate,
    calibration:Object.freeze(evaluateQueries(encoder,true,candidate.threshold,calibration)),
    test:Object.freeze(evaluateQueries(encoder,true,candidate.threshold,test))
  })));
  const baselineQueryMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold);
  // Calibration metrics are explicitly marked in-sample: these same queries
  // selected the thresholds and must never be presented as independent gold.
  const finalCalibrationMetrics=evaluateQueries(encoder,true,finalNoAnswerThreshold,calibration);
  const baselineCalibrationMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold,calibration);
  const report=Object.freeze({
    status:"joint-retrieval-to-encoder-bptt-completed",goldEvaluation:false,productionEligible:false,
    labelQuality,
    initialEncoderModelVersion,updatedEncoderModelVersion:encoder.encoderModelVersion,
    classificationHeads:"invalidated-requires-retraining",
    trainingQueries:training.length,calibrationQueries:calibration.length,testQueries:test.length,
    weakLabelTrainingQueries:weak?training.filter(x=>x.annotation.status==="weak-label").length:0,
    humanAdjudicatedTrainingQueries:training.filter(x=>x.annotation.status!=="weak-label"&&x.annotation.status!=="synthetic-fixture").length,
    initialRetrievalTrainingLoss:trained.report.initialLoss,finalRetrievalTrainingLoss:trained.report.finalLoss,
    encoderUpdate:Object.freeze({sequences:training.length,supervisedStates:pairs.length,bpttTokens:trained.report.bpttTokens,
      gradientClippedSteps:trained.report.gradientClippedSteps,meanGradientNorm:trained.report.meanGradientNorm,
      maximumGradientNorm:trained.report.maximumGradientNorm}),
    baselineNoAnswerThreshold,finalNoAnswerThreshold:retrievalArtifact.noAnswerThreshold,
    thresholdCalibrationPolicy:Object.freeze({
      objective:"positive-f2-negative-f1",
      minimumPositiveRecall:minimumAdaptedPositiveRecall,
      baselineCalibrationPositiveRecall,
      maximumAllowedRecallDrop:0.05,
      source:"unadapted-encoder-on-same-calibration-queries",
      testUsedForSelection:false
    }),
    thresholdCalibrationAblation:Object.freeze({selectionSplit:"calibration",testUsedForSelection:false,
      diagnosticOnly:true,candidates:thresholdCalibrationAblation}),
    calibrationThresholdFit:true,calibrationMetricsAreInSample:true,
    baselineCalibration:Object.freeze({queries:calibration.length,...baselineCalibrationMetrics,labelQuality,goldEvaluation:false}),
    calibration:Object.freeze({queries:calibration.length,...finalCalibrationMetrics,labelQuality,goldEvaluation:false}),
    baselineTest:Object.freeze({queries:test.length,negativeLogLikelihood:baselineLoss,...baselineQueryMetrics,labelQuality,goldEvaluation:false}),
    test:Object.freeze({queries:test.length,negativeLogLikelihood:finalLoss,...finalQueryMetrics,labelQuality,goldEvaluation:false}),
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
  return Object.freeze({encoder,retrieval,report});
}
