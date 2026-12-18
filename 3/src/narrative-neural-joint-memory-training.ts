import { NarrativeNeuralSequenceEngine } from "./narrative-neural-sequence-engine.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "./multilingual-corpus-target-variants.js";
type NarrativeNeuralMemoryPairExample={readonly text:string;readonly language:string;readonly variant:string;readonly answer:boolean};

/** Minimum query-level recall for evidence-bearing questions during calibration. */
export const NARRATIVE_NEURAL_MEMORY_MIN_ANSWERABLE_RECALL = 0.5;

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
  /** Previous jointly adapted memory encoder and matching retrieval head from a verified private checkpoint. */
  readonly initialEncoderArtifact?:NarrativeNeuralMemoryEncoderArtifact;
  readonly initialRetrievalArtifact?:NarrativeNeuralJointMemoryArtifact;
  readonly retrieval?:{readonly epochs?:number;readonly learningRate?:number;readonly seed?:number;
    readonly allowSyntheticTestData?:boolean;readonly allowWeakLabels?:boolean};
  readonly encoder?:{readonly learningRate?:number;readonly gradientClipNorm?:number;readonly bpttTokens?:number;
    readonly allowSyntheticTestData?:boolean;readonly allowWeakLabels?:boolean};
}
export interface NarrativeNeuralQueryAnswerabilityHead {
  readonly featureVersion:"max-second-margin-mean-v1"|"max-second-margin-mean-dispersion-count-v2"|"neural-and-lexical-evidence-v3";
  readonly means:readonly number[];
  readonly scales:readonly number[];
  readonly weights:readonly number[];
  readonly bias:number;
  readonly training:Readonly<{examples:number;epochs:number;learningRate:number;l2:number;loss:number;supervision:"train-only";positiveClassWeight?:number;negativeClassWeight?:number}>;
}
export interface NarrativeNeuralJointMemoryArtifact {
  readonly format:"comprension30-joint-narrative-memory";
  readonly encoderModelVersion:string;
  readonly weights:readonly number[];
  readonly bias:number;
  readonly noAnswerThreshold:number;
  /** Identifies the pair-scoring model so compatible/invalidation state is verifiable. */
  readonly pairScorer?:"joint-retrieval-bptt"|"sequence-memory-classifier";
  /** Separate trainable query-level abstention head; optional for legacy artifacts. */
  readonly queryAnswerability?:NarrativeNeuralQueryAnswerabilityHead;
  readonly training:Readonly<{labelQuality:string;queries:number;supervision:"train-only"}>;
}
export class NarrativeNeuralJointMemoryRetriever {
  readonly #artifact:NarrativeNeuralJointMemoryArtifact;
  constructor(artifact:NarrativeNeuralJointMemoryArtifact){
    const queryHead=artifact?.queryAnswerability;
    invariant(artifact?.format==="comprension30-joint-narrative-memory"&&
      typeof artifact.encoderModelVersion==="string"&&artifact.encoderModelVersion.length>0&&
      Array.isArray(artifact.weights)&&artifact.weights.length>0&&artifact.weights.every(value=>Number.isFinite(value))&&
      Number.isFinite(artifact.bias)&&Number.isFinite(artifact.noAnswerThreshold)&&artifact.noAnswerThreshold>=0&&artifact.noAnswerThreshold<=1&&
      (artifact.pairScorer===undefined||["joint-retrieval-bptt","sequence-memory-classifier"].includes(artifact.pairScorer))&&
      artifact.training?.supervision==="train-only"&&
      ["weak-label","human-adjudicated","synthetic-fixture"].includes(artifact.training.labelQuality)&&
      (queryHead===undefined||(["max-second-margin-mean-v1","max-second-margin-mean-dispersion-count-v2","neural-and-lexical-evidence-v3"].includes(queryHead.featureVersion)&&
        Array.isArray(queryHead.means)&&queryHead.means.length===(queryHead.featureVersion==="max-second-margin-mean-v1"?4:queryHead.featureVersion==="max-second-margin-mean-dispersion-count-v2"?6:10)&&queryHead.means.every(Number.isFinite)&&
        Array.isArray(queryHead.scales)&&queryHead.scales.length===queryHead.means.length&&queryHead.scales.every(value=>Number.isFinite(value)&&value>0)&&
        Array.isArray(queryHead.weights)&&queryHead.weights.length===queryHead.means.length&&queryHead.weights.every(Number.isFinite)&&
        Number.isFinite(queryHead.bias)&&queryHead.training?.supervision==="train-only"&&
        Number.isSafeInteger(queryHead.training.examples)&&queryHead.training.examples>=2&&
        Number.isSafeInteger(queryHead.training.epochs)&&queryHead.training.epochs>=1&&
        Number.isFinite(queryHead.training.learningRate)&&queryHead.training.learningRate>0&&
        Number.isFinite(queryHead.training.l2)&&queryHead.training.l2>=0&&Number.isFinite(queryHead.training.loss)&&
         (queryHead.training.positiveClassWeight===undefined||Number.isFinite(queryHead.training.positiveClassWeight)&&queryHead.training.positiveClassWeight>0)&&
         (queryHead.training.negativeClassWeight===undefined||Number.isFinite(queryHead.training.negativeClassWeight)&&queryHead.training.negativeClassWeight>0))),
      "Artefacto de recuperación neuronal inválido.");
    this.#artifact=Object.freeze({...artifact,weights:Object.freeze([...artifact.weights]),
      ...(queryHead?{queryAnswerability:Object.freeze({...queryHead,means:Object.freeze([...queryHead.means]),
        scales:Object.freeze([...queryHead.scales]),weights:Object.freeze([...queryHead.weights]),
        training:Object.freeze({...queryHead.training})})}:{}),
      training:Object.freeze({...artifact.training})});
  }
  exportArtifact():NarrativeNeuralJointMemoryArtifact{return this.#artifact;}
  score(hiddenState:readonly number[]):number{
    const logit=this.#artifact.weights.reduce((sum,w,index)=>sum+w*(hiddenState[index]??0),this.#artifact.bias);
    return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
  }
  scoreQuery(candidateScores:readonly number[],query?:string,candidateTexts?:readonly string[]):number{
    return queryAnswerabilityProbability(this.#artifact.queryAnswerability,candidateScores,query,candidateTexts);
  }
  retrieve(
    encoder:NarrativeNeuralSequenceEngine,
    query:string,
    candidates:readonly {readonly id:string;readonly text:string}[],
    language:string,
    variant:string
  ):Readonly<{ranked:readonly {id:string;score:number}[];answerable:boolean;abstained:boolean;selectedId:string|null;answerabilityProbability:number}>{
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
    const candidateTextById=new Map(candidates.map(item=>[item.id,item.text]));
    const answerabilityProbability=this.scoreQuery(ranked.map(item=>item.score),query,ranked.map(item=>candidateTextById.get(item.id)!));
    const answerable=answerabilityProbability>=this.#artifact.noAnswerThreshold;
    return Object.freeze({ranked:Object.freeze(ranked),answerable,abstained:!answerable,
      answerabilityProbability,selectedId:answerable?best.id:null});
  }
}
function invariant(ok:unknown,message:string):asserts ok{if(!ok)throw new TypeError(message);}
type QueryAnswerabilityRow={readonly scores:readonly number[];readonly answer:boolean;readonly query?:string;readonly candidates?:readonly string[]};
// This deliberately exposes lexical overlap as an auditable abstention signal. Because DATA-77's
// weak labels are themselves lexical, gains on this benchmark can reflect shortcut alignment;
// only independently human-adjudicated examples can establish semantic generalization.
function lexicalQueryCoverage(query:string,candidate:string):number{
  const tokens=(value:string)=>new Set((value.normalize("NFKC").toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]).filter(token=>token.length>2));
  const queryTokens=tokens(query),candidateTokens=tokens(candidate);
  if(!queryTokens.size)return 0;
  let matched=0;for(const token of queryTokens)if(candidateTokens.has(token))matched++;
  return matched/queryTokens.size;
}
function queryScoreFeatures(scores:readonly number[],featureVersion:"max-second-margin-mean-v1"|"max-second-margin-mean-dispersion-count-v2"|"neural-and-lexical-evidence-v3"="max-second-margin-mean-dispersion-count-v2",query?:string,candidates?:readonly string[]):number[]{
  invariant(Array.isArray(scores)&&scores.length>0&&scores.every(value=>Number.isFinite(value)&&value>=0&&value<=1),
    "Puntuaciones candidatas inválidas para la cabeza de respuesta.");
  const ordered=[...scores].sort((a,b)=>b-a),best=ordered[0]!,second=ordered[1]??0;
  const mean=scores.reduce((sum,value)=>sum+value,0)/scores.length;
  if(featureVersion==="max-second-margin-mean-v1")return [best,second,best-second,mean];
  const variance=scores.reduce((sum,value)=>sum+(value-mean)**2,0)/scores.length;
  const neural=[best,second,best-second,mean,Math.sqrt(variance),Math.log1p(scores.length)];
  if(featureVersion==="max-second-margin-mean-dispersion-count-v2")return neural;
  invariant(typeof query==="string"&&query.trim().length>0&&Array.isArray(candidates)&&candidates.length===scores.length&&candidates.every(value=>typeof value==="string"),
    "La cabeza v3 requiere consulta y texto de cada candidato para calcular evidencia léxica.");
  const lexical=candidates.map(candidate=>lexicalQueryCoverage(query,candidate)).sort((a,b)=>b-a);
  const lexicalMean=lexical.reduce((sum,value)=>sum+value,0)/lexical.length;
  return [...neural,lexical[0]!,lexical[1]??0,(lexical[0]??0)-(lexical[1]??0),lexicalMean];
}
function queryAnswerabilityProbability(head:NarrativeNeuralQueryAnswerabilityHead|undefined,scores:readonly number[],query?:string,candidates?:readonly string[]):number{
  const features=queryScoreFeatures(scores,head?.featureVersion??"max-second-margin-mean-dispersion-count-v2",query,candidates);
  if(!head)return Math.max(...scores);
  const logit=head.weights.reduce((sum,weight,index)=>
    sum+weight*(features[index]!-head.means[index]!)/head.scales[index]!,head.bias);
  return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
}
function trainQueryAnswerabilityHead(rows:readonly QueryAnswerabilityRow[]):NarrativeNeuralQueryAnswerabilityHead|undefined{
  const positives=rows.filter(row=>row.answer).length,negatives=rows.length-positives;
  // Small synthetic fixtures may contain one query class only. Keep legacy
  // max-score behavior there; real DATA-77 has both classes and trains the head.
  if(rows.length<2||positives===0||negatives===0)return undefined;
  const featureVersion="neural-and-lexical-evidence-v3" as const;
  const features=rows.map(row=>queryScoreFeatures(row.scores,featureVersion,row.query,row.candidates));
  const featureCount=features[0]!.length;
  const means=Array.from({length:featureCount},(_,index)=>features.reduce((sum,row)=>sum+row[index]!,0)/features.length);
  const scales=Array.from({length:featureCount},(_,index)=>{
    const variance=features.reduce((sum,row)=>sum+(row[index]!-means[index]!)**2,0)/features.length;
    return Math.sqrt(variance)||1;
  });
  const standardized=features.map(row=>row.map((value,index)=>(value-means[index]!)/scales[index]!));
  // Equalize class contribution on train only: the current project split is
  // answerability-skewed, while the held-out test split has a different prior.
  // Balanced weights target class-conditional separation, not the train prior.
  const positiveClassWeight=rows.length/(2*positives),negativeClassWeight=rows.length/(2*negatives);
  let weights=new Array<number>(featureCount).fill(0),bias=0;
  const epochs=500,learningRate=0.08,l2=0.02;
  const sigmoid=(value:number)=>1/(1+Math.exp(-Math.max(-40,Math.min(40,value))));
  for(let epoch=0;epoch<epochs;epoch++){
    const gradient=new Array<number>(featureCount).fill(0);let biasGradient=0;
    for(let index=0;index<rows.length;index++){
      const logit=weights.reduce((sum,weight,feature)=>sum+weight*standardized[index]![feature]!,bias);
      const answer=rows[index]!.answer;
      const delta=(sigmoid(logit)-(answer?1:0))*(answer?positiveClassWeight:negativeClassWeight);
      biasGradient+=delta;
      for(let feature=0;feature<featureCount;feature++)gradient[feature]=gradient[feature]!+delta*standardized[index]![feature]!;
    }
    for(let feature=0;feature<featureCount;feature++)
      weights[feature]=weights[feature]!-learningRate*(gradient[feature]!/rows.length+l2*weights[feature]!);
    bias-=learningRate*biasGradient/rows.length;
  }
  let loss=0;
  for(let index=0;index<rows.length;index++){
    const probability=sigmoid(weights.reduce((sum,weight,feature)=>sum+weight*standardized[index]![feature]!,bias));
    const answer=rows[index]!.answer,weight=answer?positiveClassWeight:negativeClassWeight;
    loss-=weight*(answer?Math.log(Math.max(probability,1e-12)):Math.log(Math.max(1-probability,1e-12)));
  }
  return Object.freeze({featureVersion,means:Object.freeze(means),scales:Object.freeze(scales),
    weights:Object.freeze(weights),bias,training:Object.freeze({examples:rows.length,epochs,learningRate,l2,
      loss:loss/rows.length,supervision:"train-only",positiveClassWeight,negativeClassWeight})});
}

function pairText(fragment:string,query:string):string{return fragment+" [QUERY] "+query;}
function sequenceMemoryClassifierScorer(engine:NarrativeNeuralSequenceEngine):Readonly<{weights:readonly number[];bias:number}>{
  const artifact=engine.exportArtifact(),head=artifact.heads.memory;
  invariant(head,"El codificador base no tiene cabeza neuronal de memoria.");
  const positiveIndex=head.labels.indexOf("signal-present"),negativeIndex=head.labels.indexOf("signal-absent");
  invariant(positiveIndex>=0&&negativeIndex>=0,"La cabeza de memoria debe contener ambas clases.");
  const positiveWeight=artifact.training.classLossWeights["memory:signal-present"];
  const negativeWeight=artifact.training.classLossWeights["memory:signal-absent"];
  invariant(Number.isFinite(positiveWeight)&&positiveWeight!>0&&Number.isFinite(negativeWeight)&&negativeWeight!>0,
    "La cabeza de memoria no contiene pesos de clase válidos.");
  return Object.freeze({
    weights:Object.freeze(head.weights[positiveIndex]!.map((weight,index)=>weight-head.weights[negativeIndex]![index]!)),
    bias:head.bias[positiveIndex]!-head.bias[negativeIndex]!+Math.log(negativeWeight!/positiveWeight!)
  });
}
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
  if(rows.length===0)return 0.5;
  const positives=rows.filter(x=>x.answer);
  const negatives=rows.filter(x=>!x.answer);
  // With a single calibration class, use the only evidence available rather
  // than an arbitrary 0.5 threshold that can suppress every observed positive.
  if(positives.length===0)return 1;
  if(negatives.length===0)return Math.min(...positives.map(x=>x.probability));
  const thresholds=[...new Set([0,0.5,1,...rows.map(x=>x.probability)])].sort((a,b)=>a-b);
  let best=0.5,bestBalanced=-1,bestAnswerableRecall=-1,bestNoAnswerRecall=-1;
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
    // Never improve abstention by silently suppressing most answerable evidence.
    // Among thresholds meeting the recall floor, maximize balanced accuracy;
    // ties prefer stronger answerable recall, then no-answer recall.
    if(answerableRecall+1e-12<NARRATIVE_NEURAL_MEMORY_MIN_ANSWERABLE_RECALL)continue;
    const balancedAccuracy=(answerableRecall+noAnswerRecall)/2;
    if(balancedAccuracy>bestBalanced+1e-12||
      (Math.abs(balancedAccuracy-bestBalanced)<=1e-12&&answerableRecall>bestAnswerableRecall+1e-12)||
      (Math.abs(balancedAccuracy-bestBalanced)<=1e-12&&Math.abs(answerableRecall-bestAnswerableRecall)<=1e-12&&
        noAnswerRecall>bestNoAnswerRecall+1e-12)||
      (Math.abs(balancedAccuracy-bestBalanced)<=1e-12&&Math.abs(answerableRecall-bestAnswerableRecall)<=1e-12&&
        Math.abs(noAnswerRecall-bestNoAnswerRecall)<=1e-12&&Math.abs(threshold-0.5)<Math.abs(best-0.5))){
      best=threshold;bestBalanced=balancedAccuracy;bestAnswerableRecall=answerableRecall;bestNoAnswerRecall=noAnswerRecall;
    }
  }
  invariant(bestBalanced>=0,"No se encontró un umbral de calibración que respete el recall mínimo de evidencia.");
  return best;
}
export type NarrativeNeuralMemoryEncoderArtifact=ReturnType<NarrativeNeuralSequenceEngine["exportArtifact"]>;
export function loadNarrativeNeuralJointMemory(
  encoderArtifact:NarrativeNeuralMemoryEncoderArtifact,
  retrievalArtifact:NarrativeNeuralJointMemoryArtifact
):Readonly<{encoder:NarrativeNeuralSequenceEngine;retrieval:NarrativeNeuralJointMemoryRetriever}>{
  const encoder=NarrativeNeuralSequenceEngine.fromArtifact(encoderArtifact);
  const pairScorer=retrievalArtifact.pairScorer??"joint-retrieval-bptt";
  invariant(encoder.classificationHeadsCompatible===(pairScorer==="sequence-memory-classifier"),
    "La compatibilidad de cabezas del codificador no coincide con el modo de puntuación del recuperador.");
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
  invariant((config.initialEncoderArtifact===undefined)===(config.initialRetrievalArtifact===undefined),
    "La continuación de memoria requiere conjuntamente el codificador y la cabeza de recuperación del checkpoint.");
  const warmStartRuntime=config.initialEncoderArtifact&&config.initialRetrievalArtifact
    ? loadNarrativeNeuralJointMemory(config.initialEncoderArtifact,config.initialRetrievalArtifact)
    : undefined;
  invariant(!warmStartRuntime||config.initialRetrievalArtifact?.pairScorer==="joint-retrieval-bptt",
    "Solo puede continuarse un checkpoint con cabeza neuronal conjunta de recuperación.");
  const adaptationEncoder=warmStartRuntime?.encoder??baseEncoder;
  // The comparison baseline must be the previous memory retriever when one exists,
  // not the unrelated eight-head classifier supplied as the current base model.
  const baselineEncoder=warmStartRuntime?.encoder??baseEncoder;
  const initialEncoderModelVersion=adaptationEncoder.encoderModelVersion;
  const trained=adaptationEncoder.trainMemoryPairAdapter(pairs,{
    epochs:retrievalConfig.epochs??8,
    encoderLearningRate:encoderConfig.learningRate??0.001,
    retrievalLearningRate:retrievalConfig.learningRate??0.005,
    gradientClipNorm:encoderConfig.gradientClipNorm??5,seed:retrievalConfig.seed??301214,
    bpttTokens:encoderConfig.bpttTokens??256,
    ...(config.initialRetrievalArtifact?{initialRetrievalHead:{weights:config.initialRetrievalArtifact.weights,bias:config.initialRetrievalArtifact.bias}}:{})
  });
  const encoder=trained.engine;
  const scoreWithUpdatedEncoder=(record:NarrativeNeuralJointMemoryRecord,fragment:NarrativeNeuralMemoryFragment):number=>{
    const state=encoder.advanceMemory(pairText(fragment.text,record.query.text),record.language,record.variant);
    const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
    return 1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
  };
  const scoreWithBaseEncoder=(record:NarrativeNeuralJointMemoryRecord,fragment:NarrativeNeuralMemoryFragment):number=>{
    const text=pairText(fragment.text,record.query.text);
    if(warmStartRuntime){
      const state=baselineEncoder.advanceMemory(text,record.language,record.variant);
      return warmStartRuntime.retrieval.score(state.hiddenState);
    }
    return positiveProbability(baselineEncoder,text,record.language,record.variant);
  };
  const finalTrainingQueryRows:QueryAnswerabilityRow[]=training.map((record:NarrativeNeuralJointMemoryRecord)=>({
    scores:record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>scoreWithUpdatedEncoder(record,fragment)),
    answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer),
    query:record.query.text,candidates:record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>fragment.text)
  }));
  const baselineTrainingQueryRows:QueryAnswerabilityRow[]=training.map((record:NarrativeNeuralJointMemoryRecord)=>({
    scores:record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>scoreWithBaseEncoder(record,fragment)),
    answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer),
    query:record.query.text,candidates:record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>fragment.text)
  }));
  // Train a separate query-level head on train-only neural score and lexical-evidence
  // distributions. Candidate text is available at inference, so these features are
  // reproducible without calibration/test labels or corpus-wide statistics.
  const finalQueryAnswerability=trainQueryAnswerabilityHead(finalTrainingQueryRows);
  // When comparing against a prior checkpoint, preserve its learned query-level
  // abstention head. Re-fitting this head would silently replace part of the
  // supposedly retained model with a newly trained component.
  const previousQueryAnswerability=warmStartRuntime?.retrieval.exportArtifact().queryAnswerability;
  const baselineQueryAnswerability=previousQueryAnswerability??trainQueryAnswerabilityHead(baselineTrainingQueryRows);
  const baselineQueryAnswerabilitySource=previousQueryAnswerability?"previous-joint-memory-checkpoint":
    warmStartRuntime?"retrained-train-only-fallback":"train-only-baseline";
  const calibrationQueryRows=calibration.map((record:NarrativeNeuralJointMemoryRecord)=>{
    const scores=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>scoreWithUpdatedEncoder(record,fragment));
    return {probability:queryAnswerabilityProbability(finalQueryAnswerability,scores,record.query.text,
      record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>fragment.text)),
      answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
  });
  const baselineCalibrationQueryRows=calibration.map((record:NarrativeNeuralJointMemoryRecord)=>{
    const scores=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>scoreWithBaseEncoder(record,fragment));
    return {probability:queryAnswerabilityProbability(baselineQueryAnswerability,scores,record.query.text,
      record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>fragment.text)),
      answer:record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer)};
  });
  // Thresholds are calibrated only on query-level calibration rows; test is untouched.
  const finalNoAnswerThreshold=selectCalibrationThreshold(calibrationQueryRows);
  const baselineNoAnswerThreshold=selectCalibrationThreshold(baselineCalibrationQueryRows);
  const evaluateQueries=(source:NarrativeNeuralSequenceEngine,final:boolean,threshold:number,
    queryRecords:readonly NarrativeNeuralJointMemoryRecord[]=test)=>{
    let correct=0,answerableTotal=0,answerableFound=0,noAnswerTotal=0,noAnswerCorrect=0;
    let answerableTop1Correct=0,reciprocalRankSum=0,fragmentLoss=0,fragmentCount=0;
    for(const record of queryRecords){
      const ranked:Array<{id:string;text:string;probability:number;answer:boolean}>=record.fragments.map((fragment:NarrativeNeuralMemoryFragment)=>{
        const text=pairText(fragment.text,record.query.text);
        let probability:number;
        if(final){
          const state=source.advanceMemory(text,record.language,record.variant);
          const logit=trained.retrievalHead.weights.reduce((sum,weight,index)=>sum+weight*state.hiddenState[index]!,trained.retrievalHead.bias);
          probability=1/(1+Math.exp(-Math.max(-40,Math.min(40,logit))));
        }else if(warmStartRuntime){
          const state=source.advanceMemory(text,record.language,record.variant);
          probability=warmStartRuntime.retrieval.score(state.hiddenState);
        }else probability=positiveProbability(source,text,record.language,record.variant);
        const bounded=Math.max(1e-12,Math.min(1-1e-12,probability));
        fragmentLoss-=fragment.answer?Math.log(bounded):Math.log(1-bounded);
        fragmentCount++;
        return {id:fragment.fragmentId,text:fragment.text,probability,answer:fragment.answer};
      }).sort((a:{id:string;probability:number;answer:boolean},b:{id:string;probability:number;answer:boolean})=>
        b.probability-a.probability||(a.id<b.id?-1:a.id>b.id?1:0));
      const gold=ranked.find((item:{id:string;text:string;probability:number;answer:boolean})=>item.answer);
      const answerabilityProbability=queryAnswerabilityProbability(
        final?finalQueryAnswerability:baselineQueryAnswerability,ranked.map(item=>item.probability),record.query.text,
        ranked.map(item=>item.text));
      const predicted=answerabilityProbability>=threshold;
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
    return Object.freeze({negativeLogLikelihood:fragmentCount?fragmentLoss/fragmentCount:0,
      queryAccuracy:queryRecords.length?correct/queryRecords.length:0,
      balancedAccuracy:(answerableRecall+noAnswerRecall)/2,
      answerableRecall,
      answerableTop1Accuracy:answerableTotal?answerableTop1Correct/answerableTotal:0,
      meanReciprocalRank:answerableTotal?reciprocalRankSum/answerableTotal:0,
      noAnswerRecall});
  };
  const candidateCalibrationMetrics=evaluateQueries(encoder,true,finalNoAnswerThreshold,calibration);
  const baselineCalibrationMetrics=evaluateQueries(baselineEncoder,false,baselineNoAnswerThreshold,calibration);
  const selectionEligible=finalQueryAnswerability!==undefined&&baselineQueryAnswerability!==undefined&&
    calibration.some((record:NarrativeNeuralJointMemoryRecord)=>record.fragments.some((fragment:NarrativeNeuralMemoryFragment)=>fragment.answer))&&
    calibration.some((record:NarrativeNeuralJointMemoryRecord)=>record.fragments.every((fragment:NarrativeNeuralMemoryFragment)=>!fragment.answer));
  // Fail closed: a one-class calibration split cannot establish that the
  // adapted retriever is safer or more accurate than the baseline. In that
  // case retain the baseline instead of accepting an unverified candidate.
  // A safer abstention threshold must not hide a worse evidence ranking.
  // Require both top-1 retrieval accuracy and MRR to be non-regressive on the
  // same calibration queries before replacing the baseline retriever.
  const candidateRankingNonRegression=
    candidateCalibrationMetrics.answerableTop1Accuracy+1e-12>=baselineCalibrationMetrics.answerableTop1Accuracy&&
    candidateCalibrationMetrics.meanReciprocalRank+1e-12>=baselineCalibrationMetrics.meanReciprocalRank;
  const candidateBalancedAccuracyImprovement=
    candidateCalibrationMetrics.balancedAccuracy>=baselineCalibrationMetrics.balancedAccuracy+0.005;
  const candidateAcceptedByCalibration=selectionEligible&&candidateBalancedAccuracyImprovement&&candidateRankingNonRegression;
  const selectionDecisionReason=!selectionEligible
    ?"baseline-retained-calibration-lacks-answerable-or-unanswerable-query-class"
    :!candidateRankingNonRegression
      ?"baseline-retained-candidate-regresses-top1-or-mrr-on-calibration"
      :candidateAcceptedByCalibration
        ?"candidate-improves-balanced-accuracy-with-nonregressive-retrieval-ranking"
        :"baseline-retained-candidate-does-not-improve-balanced-accuracy-by-required-margin";
  const selectedEncoder=candidateAcceptedByCalibration?encoder:baselineEncoder;
  const selectedQueryAnswerability=candidateAcceptedByCalibration?finalQueryAnswerability:baselineQueryAnswerability;
  const selectedThreshold=candidateAcceptedByCalibration?finalNoAnswerThreshold:baselineNoAnswerThreshold;
  const selectedPairScorer=candidateAcceptedByCalibration||warmStartRuntime
    ?"joint-retrieval-bptt" as const:"sequence-memory-classifier" as const;
  const baselineScorer=warmStartRuntime
    ?{weights:warmStartRuntime.retrieval.exportArtifact().weights,bias:warmStartRuntime.retrieval.exportArtifact().bias}
    :sequenceMemoryClassifierScorer(baselineEncoder);
  const selectedWeights=candidateAcceptedByCalibration?trained.retrievalHead.weights:baselineScorer.weights;
  const selectedBias=candidateAcceptedByCalibration?trained.retrievalHead.bias:baselineScorer.bias;
  const retrievalArtifact:NarrativeNeuralJointMemoryArtifact=Object.freeze({
    format:"comprension30-joint-narrative-memory",encoderModelVersion:selectedEncoder.encoderModelVersion,
    weights:Object.freeze([...selectedWeights]),bias:selectedBias,noAnswerThreshold:selectedThreshold,
    pairScorer:selectedPairScorer,
    ...(selectedQueryAnswerability?{queryAnswerability:selectedQueryAnswerability}:{}),
    training:Object.freeze({labelQuality,queries:training.length,supervision:"train-only"})
  });
  const retrieval=new NarrativeNeuralJointMemoryRetriever(retrievalArtifact);
  const loadedSelectedRuntime=loadNarrativeNeuralJointMemory(selectedEncoder.exportArtifact(),retrievalArtifact);
  const runtimeArtifactCompatibility=loadedSelectedRuntime.encoder.encoderModelVersion===retrievalArtifact.encoderModelVersion;
  // The held-out test is evaluated exactly once, after calibration has selected
  // the encoder, scorer and threshold. Never score the rejected alternative on test.
  const selectedQueryMetrics=evaluateQueries(selectedEncoder,candidateAcceptedByCalibration,selectedThreshold,test);
  const selectedCalibrationMetrics=candidateAcceptedByCalibration?candidateCalibrationMetrics:baselineCalibrationMetrics;
  const report=Object.freeze({
    status:"joint-retrieval-to-encoder-bptt-completed",goldEvaluation:false,productionEligible:false,
    labelQuality,
    initialEncoderModelVersion,updatedEncoderModelVersion:encoder.encoderModelVersion,
    warmStartedFromCheckpoint:warmStartRuntime!==undefined,
    initialRetrievalHeadUsed:trained.report.initialRetrievalHeadUsed,
    baselineQueryAnswerabilitySource,
    previousQueryAnswerabilityPreserved:previousQueryAnswerability!==undefined&&
      (!candidateAcceptedByCalibration&&selectedQueryAnswerability===previousQueryAnswerability),
    selectedEncoderModelVersion:selectedEncoder.encoderModelVersion,
    classificationHeads:selectedEncoder.classificationHeadsCompatible?"preserved-compatible":"invalidated-requires-retraining",
    selectedEncoderClassificationHeadsCompatible:selectedEncoder.classificationHeadsCompatible,
    candidateAcceptedByCalibration,candidateBalancedAccuracyImprovement,candidateRankingNonRegression,
    selectionEligible,selectionDecisionReason,selectionSplit:"calibration",testUsedForSelection:false,
    selectedModelSource:candidateAcceptedByCalibration?"joint-retrieval-bptt":warmStartRuntime?"previous-joint-memory-checkpoint":"baseline-sequence-memory-classifier", 
    selectedPairScorer,runtimeArtifactCompatibility,
    trainingQueries:training.length,calibrationQueries:calibration.length,testQueries:test.length,
    weakLabelTrainingQueries:weak?training.filter(x=>x.annotation.status==="weak-label").length:0,
    humanAdjudicatedTrainingQueries:training.filter(x=>x.annotation.status!=="weak-label"&&x.annotation.status!=="synthetic-fixture").length,
    initialRetrievalTrainingLoss:trained.report.initialLoss,finalRetrievalTrainingLoss:trained.report.finalLoss,
    encoderUpdate:Object.freeze({sequences:training.length,supervisedStates:pairs.length,bpttTokens:trained.report.bpttTokens,
      lexicalEmbeddingUpdatedBuckets:trained.report.lexicalEmbeddingUpdatedBuckets,
      gradientClippedSteps:trained.report.gradientClippedSteps,meanGradientNorm:trained.report.meanGradientNorm,
      maximumGradientNorm:trained.report.maximumGradientNorm}),
    baselineNoAnswerThreshold,candidateNoAnswerThreshold:finalNoAnswerThreshold,
    finalNoAnswerThreshold:selectedThreshold,selectedNoAnswerThreshold:selectedThreshold,
    calibrationThresholdFit:true,calibrationMetricsAreInSample:true,
    queryAnswerabilityTraining:selectedQueryAnswerability?Object.freeze({...selectedQueryAnswerability.training,
      featureVersion:selectedQueryAnswerability.featureVersion,objective:"binary-cross-entropy-query-labels-train-only"}):
      Object.freeze({status:"not-applicable-single-class-train",supervision:"train-only"}),
    candidateQueryAnswerabilityTraining:finalQueryAnswerability?Object.freeze({...finalQueryAnswerability.training,
      featureVersion:finalQueryAnswerability.featureVersion,objective:"binary-cross-entropy-query-labels-train-only"}):
      Object.freeze({status:"not-applicable-single-class-train",supervision:"train-only"}),
    thresholdPolicy:"calibration-only-query-level-logistic-head-max-balanced-accuracy-with-minimum-answerable-recall-0.5",
    minimumAnswerableRecall:NARRATIVE_NEURAL_MEMORY_MIN_ANSWERABLE_RECALL,
    baselineCalibration:Object.freeze({queries:calibration.length,...baselineCalibrationMetrics,labelQuality,goldEvaluation:false}),
    candidateCalibration:Object.freeze({queries:calibration.length,...candidateCalibrationMetrics,labelQuality,goldEvaluation:false}),
    calibration:Object.freeze({queries:calibration.length,...selectedCalibrationMetrics,labelQuality,goldEvaluation:false}),
    test:Object.freeze({queries:test.length,...selectedQueryMetrics,labelQuality,goldEvaluation:false}),
    testEvaluationProtocol:Object.freeze({
      status:"selected-memory-model-only-single-pass",
      split:"test",
      selectedModelSource:candidateAcceptedByCalibration?"joint-retrieval-bptt":warmStartRuntime?"previous-joint-memory-checkpoint":"baseline-sequence-memory-classifier",
      candidateSelectionSplit:"calibration",
      baselineAndCandidateTestMetricsComputed:false,
      testUsedForSelection:false
    })
  });
  return Object.freeze({encoder:selectedEncoder,retrieval,report});
}
