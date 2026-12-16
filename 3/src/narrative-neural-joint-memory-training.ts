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
function memoryWorkIdentity(sourceId:string,workId:string):string{
  return JSON.stringify([sourceId,workId]);
}
function splitCalibrationQueries<T extends {queryId:string;sourceId:string;workId:string;fragments:readonly {answer:boolean}[]}>(records:readonly T[]):Readonly<{
  thresholdFit:readonly T[];promotionEvaluation:readonly T[];independent:boolean;method:string;
  minimumQueriesPerClassPerFold:number;minimumWorksPerClassPerFold:number;
  thresholdFitWorks:number;promotionEvaluationWorks:number;overlappingWorks:number
}>{
  // Query-level shuffling can put two queries from the same source work in both folds,
  // overstating independent evidence. Keep each complete work in exactly one fold and
  // require two distinct works per answerability class on both sides before promotion.
  const minimumQueriesPerClassPerFold=2;
  const minimumWorksPerClassPerFold=2;
  const hash=(value:string):number=>{
    let result=2166136261;
    for(let index=0;index<value.length;index++)result=Math.imul(result^value.charCodeAt(index),16777619);
    return result>>>0;
  };
  const workGroups=new Map<string,T[]>();
  for(const record of records){
    if(typeof record.sourceId!=="string"||!record.sourceId.trim()||
      typeof record.workId!=="string"||!record.workId.trim())throw new TypeError("Cada consulta de calibración requiere sourceId y workId.");
    const identity=memoryWorkIdentity(record.sourceId,record.workId);
    const group=workGroups.get(identity)??[];
    group.push(record);
    workGroups.set(identity,group);
  }
  const groups=[...workGroups].map(([workIdentity,rows])=>({
    workIdentity,rows,
    positive:rows.filter(record=>record.fragments.some(fragment=>fragment.answer)).length,
    negative:rows.filter(record=>!record.fragments.some(fragment=>fragment.answer)).length
  })).sort((a,b)=>Math.max(b.positive,b.negative)-Math.max(a.positive,a.negative)||
    hash(a.workIdentity)-hash(b.workIdentity)||(a.workIdentity<b.workIdentity?-1:a.workIdentity>b.workIdentity?1:0));
  const totalPositive=records.filter(record=>record.fragments.some(fragment=>fragment.answer)).length;
  const totalNegative=records.length-totalPositive;
  type CalibrationFold={rows:T[];works:Set<string>;positiveWorks:Set<string>;negativeWorks:Set<string>;positive:number;negative:number};
  const folds:[CalibrationFold,CalibrationFold]=[
    {rows:[],works:new Set<string>(),positiveWorks:new Set<string>(),negativeWorks:new Set<string>(),positive:0,negative:0},
    {rows:[],works:new Set<string>(),positiveWorks:new Set<string>(),negativeWorks:new Set<string>(),positive:0,negative:0}
  ];
  for(const group of groups){
    // Balance independent work counts per class, not just query counts. A
    // query-heavy work must never monopolize one fold or leak into the other.
    const score=(fold:typeof folds[number])=>
      (group.positive>0?fold.positiveWorks.size:0)+
      (group.negative>0?fold.negativeWorks.size:0);
    const left=score(folds[0]),right=score(folds[1]);
    const target=left<right?folds[0]:right<left?folds[1]:
      folds[0].rows.length<=folds[1].rows.length?folds[0]:folds[1];
    target.rows.push(...group.rows);
    target.works.add(group.workIdentity);
    if(group.positive>0)target.positiveWorks.add(group.workIdentity);
    if(group.negative>0)target.negativeWorks.add(group.workIdentity);
    target.positive+=group.positive;
    target.negative+=group.negative;
  }
  const worksForClass=(fold:typeof folds[number],positive:boolean)=>new Set(
    fold.rows.filter(record=>record.fragments.some(fragment=>fragment.answer)===positive)
      .map(record=>memoryWorkIdentity(record.sourceId,record.workId))
  ).size;
  const enough=folds.every(fold=>fold.positive>=minimumQueriesPerClassPerFold&&
    fold.negative>=minimumQueriesPerClassPerFold&&
    worksForClass(fold,true)>=minimumWorksPerClassPerFold&&
    worksForClass(fold,false)>=minimumWorksPerClassPerFold);
  const fit=folds[0];
  const holdout=folds[1];
  const overlappingWorks=[...fit.works].filter(workId=>holdout.works.has(workId)).length;
  if(!enough||overlappingWorks>0)return Object.freeze({
    thresholdFit:Object.freeze([...records]),promotionEvaluation:Object.freeze([]),independent:false,
    method:overlappingWorks>0?"work-isolation-failed":"insufficient-independent-work-support-fail-closed",
    minimumQueriesPerClassPerFold,minimumWorksPerClassPerFold,
    thresholdFitWorks:workGroups.size,promotionEvaluationWorks:0,overlappingWorks
  });
  return Object.freeze({thresholdFit:Object.freeze(fit.rows),promotionEvaluation:Object.freeze(holdout.rows),
    independent:true,method:"deterministic-work-hash-stratified-half-split-v3",
    minimumQueriesPerClassPerFold,minimumWorksPerClassPerFold,
    thresholdFitWorks:fit.works.size,promotionEvaluationWorks:holdout.works.size,overlappingWorks});
}
export function selectCalibrationThreshold(
  rows:readonly {probability:number;answer:boolean}[],
  baselineRows?:readonly {probability:number;answer:boolean}[],
  baselineThreshold=0.5
):number{
  if(rows.length===0||!rows.some(x=>x.answer)||!rows.some(x=>!x.answer))return 0.5;
  const scoreAt=(observations:readonly {probability:number;answer:boolean}[],threshold:number)=>{
    let tp=0,fp=0,tn=0,fn=0;
    for(const row of observations){
      const predicted=row.probability>=threshold;
      if(row.answer&&predicted)tp++;
      else if(row.answer)fn++;
      else if(predicted)fp++;
      else tn++;
    }
    const precision=tp+fp?tp/(tp+fp):0,recall=tp+fn?tp/(tp+fn):0;
    const negativePrecision=tn+fn?tn/(tn+fn):0,negativeRecall=tn+fp?tn/(tn+fp):0;
    const accuracy=(tp+tn)/observations.length;
    const betaSquared=4;
    const positiveF2=betaSquared*precision+recall?(1+betaSquared)*precision*recall/(betaSquared*precision+recall):0;
    const negativeF1=negativePrecision+negativeRecall?2*negativePrecision*negativeRecall/(negativePrecision+negativeRecall):0;
    return {score:(positiveF2+negativeF1)/2,accuracy,positiveRecall:recall,negativeRecall};
  };
  const baseline=baselineRows?.length
    ?scoreAt(baselineRows,baselineThreshold):undefined;
  const thresholds=[...new Set([0,0.5,1,...rows.map(x=>x.probability)])].sort((a,b)=>a-b);
  let best=baselineThreshold,bestScore=-1,foundNonRegressingThreshold=false;
  for(const threshold of thresholds){
    const candidate=scoreAt(rows,threshold);
    // Threshold fitting must preserve both answerable recall and no-answer
    // recall, as well as aggregate accuracy. Compare only on the threshold-fit
    // fold; the independent calibration promotion fold remains untouched.
    if(baseline&&(candidate.accuracy+1e-12<baseline.accuracy||
      candidate.positiveRecall+1e-12<baseline.positiveRecall||
      candidate.negativeRecall+1e-12<baseline.negativeRecall))continue;
    if(candidate.score>bestScore+1e-12||
      (Math.abs(candidate.score-bestScore)<=1e-12&&Math.abs(threshold-0.5)<Math.abs(best-0.5))){
      best=threshold;bestScore=candidate.score;foundNonRegressingThreshold=true;
    }
  }
  // If no candidate threshold preserves all baseline guardrails on the fit
  // fold, retain the baseline decision threshold rather than over-promote
  // either answerability or abstention. The independent promotion gate still decides acceptance.
  return baseline&&!foundNonRegressingThreshold?baselineThreshold:best;
}

export interface NarrativeMemoryRetrievalMetrics {
  readonly queryAccuracy:number; readonly balancedAccuracy:number; readonly answerableRecall:number;
  readonly answerableTop1Accuracy:number; readonly meanReciprocalRank:number; readonly noAnswerRecall:number;
}
/** Calibration-only promotion gate; held-out test metrics are never consulted. */
export function assessNarrativeMemoryCandidatePromotion(
  baseline:NarrativeMemoryRetrievalMetrics,candidate:NarrativeMemoryRetrievalMetrics,tolerance=1e-9
):Readonly<{passed:boolean;source:"calibration-only";checks:Readonly<Record<keyof NarrativeMemoryRetrievalMetrics,boolean>>;reasons:readonly string[]}> {
  invariant(Number.isFinite(tolerance)&&tolerance>=0&&tolerance<=0.01,
    "La tolerancia de promoción debe estar entre 0 y 0.01.");
  const keys=["queryAccuracy","balancedAccuracy","answerableRecall","answerableTop1Accuracy","meanReciprocalRank","noAnswerRecall"] as const;
  for(const key of keys) invariant(Number.isFinite(baseline[key])&&baseline[key]>=0&&baseline[key]<=1&&
    Number.isFinite(candidate[key])&&candidate[key]>=0&&candidate[key]<=1,
    "Las métricas de promoción deben estar normalizadas entre 0 y 1: "+key+".");
  const checks=Object.freeze(Object.fromEntries(keys.map(key=>[key,candidate[key]+tolerance>=baseline[key]])) as Record<keyof NarrativeMemoryRetrievalMetrics,boolean>);
  const reasons=keys.filter(key=>!checks[key]).map(key=>"La métrica "+key+" retrocede frente al baseline en calibration.");
  return Object.freeze({passed:reasons.length===0,source:"calibration-only" as const,checks,reasons:Object.freeze(reasons)});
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
      Number.isSafeInteger(record.query.sequenceIndex)&&record.query.sequenceIndex>0&&
      Array.isArray(record.fragments)&&record.fragments.length>=2,
      "Consulta de memoria inválida.");
    const allowedVariants=TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE[record.language as keyof typeof TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE];
    invariant(Array.isArray(allowedVariants)&&allowedVariants.includes(record.variant),
      "La consulta de memoria debe usar una pareja exacta idioma/variante del catálogo 30/97.");
    invariant(!queryIds.has(record.queryId),"ID de consulta duplicado.");queryIds.add(record.queryId);
    const workIdentity=memoryWorkIdentity(record.sourceId,record.workId);
    const previous=workSplits.get(workIdentity);
    invariant(!previous||previous===record.split,"Fuga de obra train/calibration: "+workIdentity);
    workSplits.set(workIdentity,record.split);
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
      (fragment.sourceWorkId===undefined||(typeof fragment.sourceWorkId==="string"&&fragment.sourceWorkId.length>0))&&
      (fragment.sourceSplit===undefined||fragment.sourceSplit===record.split))&&
      new Set(record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>fragment.fragmentId)).size===record.fragments.length,
      "Los fragmentos de memoria deben ser únicos, tener secuencia válida y pertenecer a su partición.");
    invariant(record.fragments.filter((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer).length<=1,"Una consulta no puede tener más de una respuesta positiva.");
    for(const fragment of record.fragments){
      const sourceWorkId=fragment.sourceWorkId??record.workId;
      const sourceSplit=fragment.sourceSplit??record.split;
      invariant(sourceWorkId!==record.workId||fragment.sequenceIndex<record.query.sequenceIndex,
        "Los fragmentos de la misma obra deben ser anteriores a la consulta.");
      const sourceIdentity=memoryWorkIdentity(record.sourceId,sourceWorkId);
      const knownSourceSplit=workSplits.get(sourceIdentity);
      invariant(!knownSourceSplit||knownSourceSplit===sourceSplit,"Fuga de obra en fragmento candidato: "+sourceIdentity);
      workSplits.set(sourceIdentity,sourceSplit);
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
  const calibrationPartition=splitCalibrationQueries(calibration);
  const thresholdFitRecords=calibrationPartition.thresholdFit;
  const promotionEvaluationRecords=calibrationPartition.promotionEvaluation;
  const calibrationQueryRows=thresholdFitRecords.map(record=>{
    const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>scoreWithUpdatedEncoder(record,fragment));
    return {probability:Math.max(...probabilities),answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
  });
  const baselineCalibrationQueryRows=thresholdFitRecords.map(record=>{
    const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>
      positiveProbability(baseEncoder,pairText(fragment.text,record.query.text),record.language,record.variant));
    return {probability:Math.max(...probabilities),answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
  });
  // Experimental diagnostic: a strong ranking can coexist with poor absolute
  // answerability calibration. Measure top-1 minus top-2 score on the same
  // work-disjoint calibration folds without changing runtime decisions.
  const marginRows=(source:NarrativeNeuralSequenceEngine,final:boolean,queryRecords:readonly NarrativeNeuralJointMemoryRecord[]) =>
    queryRecords.map(record=>{
      const probabilities=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
        if(final)return scoreWithUpdatedEncoder(record,fragment);
        return positiveProbability(source,pairText(fragment.text,record.query.text),record.language,record.variant);
      }).sort((a,b)=>b-a);
      return {probability:probabilities[0]!-(probabilities[1]??0),
        answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
    });
  const baselineMarginFitRows=marginRows(baseEncoder,false,thresholdFitRecords);
  const candidateMarginFitRows=marginRows(encoder,true,thresholdFitRecords);
  const baselineMarginThreshold=selectCalibrationThreshold(baselineMarginFitRows);
  const candidateMarginThreshold=selectCalibrationThreshold(
    candidateMarginFitRows,baselineMarginFitRows,baselineMarginThreshold
  );
  // Fit both thresholds only on the calibration fit fold. A disjoint, class-stratified
  // query fold screens promotion; tiny calibration sets fail closed instead of reusing
  // the threshold-fit observations as if they were independent evidence.
  const baselineNoAnswerThreshold=selectCalibrationThreshold(baselineCalibrationQueryRows);
  const finalNoAnswerThreshold=selectCalibrationThreshold(
    calibrationQueryRows,baselineCalibrationQueryRows,baselineNoAnswerThreshold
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
    queryRecords:readonly NarrativeNeuralJointMemoryRecord[]=test,decisionSignal:"absolute-score"|"top1-margin"="absolute-score")=>{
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
      const decisionScore=decisionSignal==="top1-margin"
        ?ranked[0]!.probability-(ranked[1]?.probability??0):ranked[0]!.probability;
      const predicted=decisionScore>=threshold;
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
  const baselineQueryMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold);
  // Promotion is screened only on calibration queries not used to fit either threshold.
  // If support is too small for a two-class split, retain descriptive in-sample metrics
  // but block promotion explicitly.
  const promotionRecords=calibrationPartition.independent?promotionEvaluationRecords:calibration;
  const finalCalibrationMetrics=evaluateQueries(encoder,true,finalNoAnswerThreshold,promotionRecords);
  const baselineCalibrationMetrics=evaluateQueries(baseEncoder,false,baselineNoAnswerThreshold,promotionRecords);
  const finalMarginTestMetrics=evaluateQueries(encoder,true,candidateMarginThreshold,test,"top1-margin");
  const baselineMarginTestMetrics=evaluateQueries(baseEncoder,false,baselineMarginThreshold,test,"top1-margin");
  const finalMarginCalibrationMetrics=evaluateQueries(encoder,true,candidateMarginThreshold,promotionRecords,"top1-margin");
  const baselineMarginCalibrationMetrics=evaluateQueries(baseEncoder,false,baselineMarginThreshold,promotionRecords,"top1-margin");
  const marginCandidatePromotion=calibrationPartition.independent
    ?assessNarrativeMemoryCandidatePromotion(baselineMarginCalibrationMetrics,finalMarginCalibrationMetrics)
    :Object.freeze({passed:false,source:"calibration-only" as const,
      checks:Object.freeze({queryAccuracy:false,balancedAccuracy:false,answerableRecall:false,
        answerableTop1Accuracy:false,meanReciprocalRank:false,noAnswerRecall:false}),
      reasons:Object.freeze(["Calibración insuficiente para evaluar independientemente el margen top-1; diagnóstico no promocionable."])});
  const candidatePromotion=calibrationPartition.independent
    ?assessNarrativeMemoryCandidatePromotion(baselineCalibrationMetrics,finalCalibrationMetrics)
    :Object.freeze({passed:false,source:"calibration-only" as const,
      checks:Object.freeze({queryAccuracy:false,balancedAccuracy:false,answerableRecall:false,
        answerableTop1Accuracy:false,meanReciprocalRank:false,noAnswerRecall:false}),
      reasons:Object.freeze(["Calibración insuficiente para separar ajuste de umbral y evaluación independiente de promoción; candidato bloqueado."])});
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
    calibrationThresholdFit:true,calibrationThresholdFitQueries:thresholdFitRecords.length,
    calibrationPromotionQueries:calibrationPartition.independent?promotionEvaluationRecords.length:0,
    calibrationPromotionIndependent:calibrationPartition.independent,
    calibrationThresholdFitWorks:calibrationPartition.thresholdFitWorks,
    calibrationPromotionWorks:calibrationPartition.promotionEvaluationWorks,
    calibrationWorkOverlap:calibrationPartition.overlappingWorks,
    calibrationPartitionMethod:calibrationPartition.method,
    calibrationMinimumQueriesPerClassPerFold:calibrationPartition.minimumQueriesPerClassPerFold??2,
    calibrationMinimumWorksPerClassPerFold:calibrationPartition.minimumWorksPerClassPerFold??2,
    calibrationMetricsAreInSample:!calibrationPartition.independent,
    candidatePromotion,
    marginAblation:Object.freeze({
      signal:"top1-minus-top2-score",
      selectionSplit:"calibration-threshold-fit-only",
      testUsedForSelection:false,
      thresholdFitQueries:thresholdFitRecords.length,
      promotionQueries:calibrationPartition.independent?promotionEvaluationRecords.length:0,
      promotionIndependent:calibrationPartition.independent,
      baselineThreshold:baselineMarginThreshold,
      candidateThreshold:candidateMarginThreshold,
      baselineCalibration:Object.freeze({queries:promotionRecords.length,...baselineMarginCalibrationMetrics,labelQuality,goldEvaluation:false}),
      candidateCalibration:Object.freeze({queries:promotionRecords.length,...finalMarginCalibrationMetrics,labelQuality,goldEvaluation:false}),
      promotion:marginCandidatePromotion,
      baselineTest:Object.freeze({queries:test.length,...baselineMarginTestMetrics,labelQuality,goldEvaluation:false}),
      candidateTest:Object.freeze({queries:test.length,...finalMarginTestMetrics,labelQuality,goldEvaluation:false}),
      pairedTestDelta:Object.freeze({
        queryAccuracy:finalMarginTestMetrics.queryAccuracy-baselineMarginTestMetrics.queryAccuracy,
        balancedAccuracy:finalMarginTestMetrics.balancedAccuracy-baselineMarginTestMetrics.balancedAccuracy,
        answerableRecall:finalMarginTestMetrics.answerableRecall-baselineMarginTestMetrics.answerableRecall,
        noAnswerRecall:finalMarginTestMetrics.noAnswerRecall-baselineMarginTestMetrics.noAnswerRecall
      }),
      runtimeBehaviorChanged:false
    }),
    baselineCalibration:Object.freeze({queries:promotionRecords.length,...baselineCalibrationMetrics,labelQuality,goldEvaluation:false}),
    calibration:Object.freeze({queries:promotionRecords.length,...finalCalibrationMetrics,labelQuality,goldEvaluation:false}),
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
