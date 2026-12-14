import {
  NarrativeMemoryRetrievalEngine,
  hashNarrativeMemorySourceSequence,
  type NarrativeMemoryRetrievalConfig,
  type NarrativeMemoryRetrievalGroup
} from "./narrative-neural-memory-retrieval.js";
import {
  NarrativeNeuralSequenceEngine,
  type NarrativeNeuralSequenceStateGradientExample,
  type NarrativeNeuralSequenceStateGradientConfig
} from "./narrative-neural-stateful-sequence-engine.js";

export interface NarrativeNeuralJointMemoryFragment {
  readonly fragmentId: string;
  readonly text: string;
  readonly sequenceIndex: number;
  /** True when the prior fragment is included in the retrieval candidate set; answer carries weak/gold supervision separately. */
  readonly candidate: boolean;
  readonly evidenceId?: string;
  readonly answer?: boolean;
}
export interface NarrativeNeuralJointMemoryRecord {
  readonly queryId: string;
  readonly sourceId: string;
  readonly licenseId?: string;
  readonly workId: string;
  readonly canonicalWorkId?: string;
  readonly language: string;
  readonly variant: string;
  readonly continuityId: string;
  readonly split: "train" | "calibration" | "test";
  readonly origin: "project-original" | "external-corpus" | "synthetic-test";
  readonly rightsVerified?: boolean;
  readonly rightsEvidenceUrl?: string;
  readonly annotation: {
    readonly status: "human-adjudicated" | "weak-label" | "synthetic-fixture";
    readonly ruleId?: string;
    readonly queryEvidenceId: string;
    readonly reviewerReferences: readonly string[];
    readonly adjudicationId?: string;
  };
  readonly fragments: readonly NarrativeNeuralJointMemoryFragment[];
  readonly query: { readonly text: string; readonly sequenceIndex: number };
  readonly answerable?: boolean;
}
export interface NarrativeNeuralJointMemoryConfig {
  /** Weak lexical/structural labels require all three explicit opt-ins and remain non-gold. */
  readonly allowWeakLabels?: boolean;
  readonly retrieval?: NarrativeMemoryRetrievalConfig;
  readonly encoder?: NarrativeNeuralSequenceStateGradientConfig;
}
export interface NarrativeNeuralJointMemoryReport {
  readonly status: "joint-retrieval-to-encoder-bptt-completed";
  readonly goldEvaluation: boolean;
  readonly productionEligible: false;
  readonly labelQuality: "human-adjudicated" | "weak-label" | "synthetic-fixture";
  readonly classificationHeads: "invalidated-requires-retraining";
  readonly trainingQueries: number;
  readonly calibrationQueries: number;
  readonly testQueries: number;
  readonly humanAdjudicatedTrainingQueries: number;
  readonly weakLabelTrainingQueries: number;
  readonly syntheticFixtureTrainingQueries: number;
  readonly initialEncoderModelVersion: string;
  readonly updatedEncoderModelVersion: string;
  readonly initialRetrievalTrainingLoss: number;
  readonly finalRetrievalTrainingLoss: number;
  readonly baselineNoAnswerThreshold:number;
  readonly finalNoAnswerThreshold:number;
  readonly baselineCalibration: ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>;
  readonly baselineTest: ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>;
  readonly pairedTestDelta: Readonly<{accuracy:number;meanReciprocalRank:number;negativeLogLikelihood:number;recallAt1:number;coverage:number}>;
  readonly encoderUpdate: ReturnType<NarrativeNeuralSequenceEngine["applyTrainingStateGradients"]>["report"];
  readonly calibration: ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>;
  readonly test: ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>;
  readonly limitations: readonly string[];
}
export interface NarrativeNeuralJointMemoryResult {
  readonly encoder: NarrativeNeuralSequenceEngine;
  readonly retrieval: NarrativeMemoryRetrievalEngine;
  readonly report: NarrativeNeuralJointMemoryReport;
}
function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}
function canonical(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.trim() === value;
}
function validateRecord(record: NarrativeNeuralJointMemoryRecord, allowSynthetic: boolean,allowWeakLabels=false): void {
  invariant(record && typeof record === "object", "Registro de memoria conjunta inválido.");
  for (const [value, name] of [[record.queryId,"queryId"],[record.sourceId,"sourceId"],
    [record.workId,"workId"],[record.language,"language"],[record.variant,"variant"],
    [record.continuityId,"continuityId"],[record.annotation?.queryEvidenceId,"queryEvidenceId"]] as const) {
    invariant(canonical(value), name + " debe ser canónico.");
  }
  invariant(record.canonicalWorkId===undefined||canonical(record.canonicalWorkId),
    "canonicalWorkId debe ser canónico.");
  invariant(["train","calibration","test"].includes(record.split),
    "Partición de memoria conjunta no admitida.");
  invariant(record.origin==="project-original"||record.origin==="external-corpus"||
    (allowSynthetic&&record.origin==="synthetic-test"),
    "Origen no admitido; fixtures sintéticos requieren autorización explícita de prueba.");
  if(record.origin==="project-original"){
    if(record.annotation.status==="weak-label"){
      invariant(allowWeakLabels&&record.rightsVerified===true&&
        record.sourceId==="AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS"&&
        record.licenseId==="project-created-internal"&&canonical(record.annotation.ruleId)&&
        Array.isArray(record.annotation.reviewerReferences)&&record.annotation.reviewerReferences.length===0&&
        record.annotation.adjudicationId===undefined,
        "Las etiquetas débiles internas requieren opt-in explícito, la colección original verificada y una regla trazable; nunca son gold.");
    }else{
      invariant(record.annotation.status==="human-adjudicated"&&
        Array.isArray(record.annotation.reviewerReferences)&&record.annotation.reviewerReferences.length>=2&&
        record.annotation.reviewerReferences.every(canonical)&&
        new Set(record.annotation.reviewerReferences).size===record.annotation.reviewerReferences.length&&
        canonical(record.annotation.adjudicationId),
        "La memoria gold original exige dos revisiones humanas independientes y adjudicación registrada.");
    }
  }else if(record.origin==="external-corpus"){
    invariant(record.rightsVerified===true&&canonical(record.rightsEvidenceUrl)&&
      record.rightsEvidenceUrl.startsWith("https://"),
      "El corpus externo exige derechos verificados y evidencia HTTPS.");
    if(record.annotation.status==="weak-label"){
      invariant(allowWeakLabels&&canonical(record.annotation.ruleId)&&
        Array.isArray(record.annotation.reviewerReferences)&&record.annotation.reviewerReferences.length===0&&
        record.annotation.adjudicationId===undefined,
        "La supervisión débil externa requiere opt-in explícito y regla trazable; no puede presentarse como gold.");
    }else{
      invariant(record.annotation.status==="human-adjudicated"&&
        Array.isArray(record.annotation.reviewerReferences)&&record.annotation.reviewerReferences.length>=2&&
        record.annotation.reviewerReferences.every(canonical)&&
        new Set(record.annotation.reviewerReferences).size===record.annotation.reviewerReferences.length&&
        canonical(record.annotation.adjudicationId),
        "El corpus externo gold exige adjudicación humana independiente.");
    }
  }else{
    invariant(record.annotation.status==="synthetic-fixture"&&
      Array.isArray(record.annotation.reviewerReferences)&&record.annotation.reviewerReferences.length===0,
      "Un fixture no puede presentarse como anotación humana.");
  }
  invariant(Array.isArray(record.fragments)&&record.fragments.length>=2&&record.fragments.length<=512,
    "Cada pregunta requiere entre 2 y 512 fragmentos previos.");
  invariant(record.query&&canonical(record.query.text)&&Number.isSafeInteger(record.query.sequenceIndex)&&
    record.query.sequenceIndex>0,"Pregunta o índice temporal inválido.");
  const ids=new Set<string>(),evidenceIds=new Set<string>();
  let previous=-1,answerCount=0,candidateCount=0;
  for(const fragment of record.fragments){
    invariant(fragment&&canonical(fragment.fragmentId)&&canonical(fragment.text)&&
      Number.isSafeInteger(fragment.sequenceIndex)&&fragment.sequenceIndex>previous&&
      fragment.sequenceIndex<record.query.sequenceIndex&&!ids.has(fragment.fragmentId),
      "Fragmento duplicado, vacío, fuera de orden o posterior a la pregunta.");
    previous=fragment.sequenceIndex;ids.add(fragment.fragmentId);
    invariant(typeof fragment.candidate==="boolean","candidate debe ser booleano.");
    if(fragment.candidate){
      candidateCount+=1;
      invariant(canonical(fragment.evidenceId)&&typeof fragment.answer==="boolean"&&
        !evidenceIds.has(fragment.evidenceId)&&fragment.evidenceId!==record.annotation.queryEvidenceId,
        "Evidencia candidata duplicada o incompleta.");
      evidenceIds.add(fragment.evidenceId);
      if(fragment.answer)answerCount+=1;
    }else{
      invariant(fragment.evidenceId===undefined&&fragment.answer===undefined,
        "Un fragmento de contexto no candidato no puede llevar etiquetas de respuesta.");
    }
  }
  invariant(candidateCount>=2,"Cada pregunta necesita al menos dos candidatos adjudicados.");
  invariant(record.answerable===false?answerCount===0:answerCount===1,
    "La respuesta debe tener exactamente un hecho gold, o ninguno si la pregunta no es contestable.");
  invariant(!evidenceIds.has(record.annotation.queryEvidenceId),
    "La evidencia de pregunta no puede reutilizar una evidencia candidata.");
}
function encodeRecord(engine:NarrativeNeuralSequenceEngine,record:NarrativeNeuralJointMemoryRecord):
  Readonly<{group:NarrativeMemoryRetrievalGroup;gradientExampleBase:Omit<NarrativeNeuralSequenceStateGradientExample,
    "retrievalLoss"|"segments">;segmentTexts:readonly string[]}> {
  let state:ReturnType<NarrativeNeuralSequenceEngine["advanceMemory"]>|undefined;
  const candidateStates=new Map<string,readonly number[]>();
  const segmentTexts:string[]=[];
  for(const fragment of record.fragments){
    state=engine.advanceMemory(fragment.text,record.language,record.variant,state,record.continuityId);
    segmentTexts.push(fragment.text);
    if(fragment.candidate)candidateStates.set(fragment.fragmentId,state.hiddenState);
  }
  const queryState=engine.advanceMemory(record.query.text,record.language,record.variant,state,record.continuityId);
  segmentTexts.push(record.query.text);
  const candidates=record.fragments.filter(fragment=>fragment.candidate).map(fragment=>({
    factId:fragment.fragmentId,evidenceId:fragment.evidenceId!,sequenceIndex:fragment.sequenceIndex,
    factState:candidateStates.get(fragment.fragmentId)!,answer:fragment.answer!
  }));
  const sourceSequenceHash=hashNarrativeMemorySourceSequence({
    sourceId:record.sourceId,workId:record.workId,
    ...(record.canonicalWorkId?{canonicalWorkId:record.canonicalWorkId}:{}),
    language:record.language,variant:record.variant,continuityId:record.continuityId,
    querySequenceIndex:record.query.sequenceIndex,queryText:record.query.text,
    queryEvidenceId:record.annotation.queryEvidenceId,
    precedingFragments:record.fragments.map(fragment=>({
      fragmentId:fragment.fragmentId,text:fragment.text,sequenceIndex:fragment.sequenceIndex,
      candidate:fragment.candidate,...(fragment.candidate?{evidenceId:fragment.evidenceId!,answer:fragment.answer!}:{})
    }))
  });
  const group:NarrativeMemoryRetrievalGroup=Object.freeze({
    queryId:record.queryId,workId:record.workId,sourceId:record.sourceId,
    ...(record.canonicalWorkId?{canonicalWorkId:record.canonicalWorkId}:{}),
    language:record.language,variant:record.variant,encoderModelVersion:engine.encoderModelVersion,
    sourceSequenceHash,candidateRepresentation:"prefix-state",
    querySequenceIndex:record.query.sequenceIndex,queryState:queryState.hiddenState,
    ...(record.answerable===undefined?{}:{answerable:record.answerable}),
    split:record.split,origin:record.origin,annotation:record.annotation,
    ...(record.rightsVerified===true?{rightsVerified:true}:{}),
    ...(record.origin==="external-corpus"?{rightsEvidenceUrl:record.rightsEvidenceUrl}:{}),
    candidates:Object.freeze(candidates)
  });
  const gradientExampleBase={
    split:"train" as const,origin:record.origin,
    annotationStatus:record.annotation.status,
    ...(record.annotation.ruleId?{annotationRuleId:record.annotation.ruleId}:{}),
    encoderModelVersion:engine.encoderModelVersion,
    sourceId:record.sourceId,
    ...(record.licenseId?{licenseId:record.licenseId}:{}),
    ...(record.rightsVerified===true?{rightsVerified:true}:{}),
    ...(record.rightsEvidenceUrl?{rightsEvidenceUrl:record.rightsEvidenceUrl}:{}),
    language:record.language,variant:record.variant,continuityId:record.continuityId
  };
  return Object.freeze({group,gradientExampleBase,segmentTexts:Object.freeze(segmentTexts)});
}
function assertWorkSeparated(records:readonly NarrativeNeuralJointMemoryRecord[]):void{
  const bySplit=new Map<string,Set<string>>([
    ["train",new Set()],["calibration",new Set()],["test",new Set()]
  ]);
  for(const record of records){
    const identities=[record.sourceId+"\u0000"+record.workId,
      ...(record.canonicalWorkId?["canonical\u0000"+record.canonicalWorkId]:[])];
    for(const identity of identities){
      const set=bySplit.get(record.split)!;
      set.add(identity);
    }
  }
  const train=bySplit.get("train")!,calibration=bySplit.get("calibration")!,test=bySplit.get("test")!;
  for(const identity of calibration)invariant(!train.has(identity),"Fuga de obra train/calibration.");
  for(const identity of test)invariant(!train.has(identity)&&!calibration.has(identity),"Fuga de obra train/test o calibration/test.");
}
export function trainNarrativeNeuralJointMemory(
  initialEncoder:NarrativeNeuralSequenceEngine,
  records:readonly NarrativeNeuralJointMemoryRecord[],
  config:NarrativeNeuralJointMemoryConfig={}
):NarrativeNeuralJointMemoryResult{
  const allowSynthetic=config.encoder?.allowSyntheticTestData===true||
    config.retrieval?.allowSyntheticTestData===true;
  const allowWeak=config.allowWeakLabels===true&&config.encoder?.allowWeakLabels===true&&
    config.retrieval?.allowWeakLabels===true;
  invariant(Array.isArray(records)&&records.length>=10&&records.length<=2048,
    "Se requieren entre 10 y 2.048 preguntas para entrenamiento, calibración y test conjuntos.");
  const ids=new Set<string>();
  for(const record of records){validateRecord(record,allowSynthetic,allowWeak);invariant(!ids.has(record.queryId),"queryId duplicado.");ids.add(record.queryId);}
  assertWorkSeparated(records);
  const trainRecords=records.filter(record=>record.split==="train");
  const calibrationRecords=records.filter(record=>record.split==="calibration");
  const testRecords=records.filter(record=>record.split==="test");
  invariant(trainRecords.length>=8&&calibrationRecords.length>0&&testRecords.length>0,
    "Se requieren al menos 8 preguntas train y particiones calibration/test no vacías.");
  const initial=records.map(record=>encodeRecord(initialEncoder,record));
  const initialTrain=initial.filter(item=>item.group.split==="train").map(item=>item.group);
  const initialHead=NarrativeMemoryRetrievalEngine.train(initialTrain,{
    ...config.retrieval,hiddenSize:initialEncoder.exportArtifact().hiddenSize,
    allowSyntheticTestData:allowSynthetic,allowWeakLabels:allowWeak
  });
  const initialLoss=initialHead.exportArtifact().training.finalLoss;
  const initialCalibration=initial.filter(item=>item.group.split==="calibration").map(item=>item.group);
  const initialTest=initial.filter(item=>item.group.split==="test").map(item=>item.group);
  const calibratedInitialHead=initialHead.withCalibrationWorks(initialCalibration);
  const baselineCalibrationMetrics=calibratedInitialHead.evaluate(initialCalibration,"calibration");
  const baselineTestMetrics=calibratedInitialHead.evaluate(initialTest,"test");
  const gradients=initial.filter(item=>item.group.split==="train").map(item=>{
    const differentiated=initialHead.differentiateTrainingGroup(item.group);
    const byFact=new Map(differentiated.factStateGradients.map(entry=>[entry.factId,entry.gradient]));
    const segments=[
      ...item.segmentTexts.slice(0,-1).map((text,index)=>{
        const fragment=trainRecords.find(record=>record.queryId===item.group.queryId)!.fragments[index]!;
        const gradient=fragment.candidate?byFact.get(fragment.fragmentId):undefined;
        return {text,...(gradient?{endStateGradient:gradient}:{})};
      }),
      {text:item.segmentTexts.at(-1)!,endStateGradient:differentiated.queryStateGradient}
    ];
    return {...item.gradientExampleBase,retrievalLoss:differentiated.loss,segments};
  });
  const updated=initialEncoder.applyTrainingStateGradients(gradients,{...config.encoder,allowWeakLabels:allowWeak});
  const reencoded=records.map(record=>encodeRecord(updated.engine,record));
  const finalTrain=reencoded.filter(item=>item.group.split==="train").map(item=>item.group);
  const finalCalibration=reencoded.filter(item=>item.group.split==="calibration").map(item=>item.group);
  const finalTest=reencoded.filter(item=>item.group.split==="test").map(item=>item.group);
  const finalHead=NarrativeMemoryRetrievalEngine.train(finalTrain,{
    ...config.retrieval,hiddenSize:updated.engine.exportArtifact().hiddenSize,
    allowSyntheticTestData:allowSynthetic,allowWeakLabels:allowWeak
  }).withCalibrationWorks(finalCalibration);
  const calibrationMetrics=finalHead.evaluate(finalCalibration,"calibration");
  const testMetrics=finalHead.evaluate(finalTest,"test");
  const goldEvaluation=testRecords.every(record=>(record.origin==="project-original"||record.origin==="external-corpus")&&
    record.annotation.status==="human-adjudicated");
  const labelQuality=trainRecords[0]!.annotation.status as "human-adjudicated"|"weak-label"|"synthetic-fixture";
  const limitations=[
    "La cabeza final se vuelve a entrenar después de actualizar el encoder; los estados de la versión anterior nunca se reutilizan.",
    "Calibration y test no producen gradientes ni actualizaciones del encoder.",
    "La actualización del encoder invalida las ocho cabezas de clasificación; no deben usarse hasta reentrenarlas con ejemplos humanos adjudicados independientes.",
    "La evaluación gold solo se declara cuando todas las preguntas test tienen anotación humana adjudicada; los fixtures siguen siendo sintéticos.",
    "productionEligible permanece false hasta superar evaluación humana independiente, cobertura y controles de despliegue."
  ];
  if(labelQuality==="weak-label")limitations.unshift(
    "La recuperación se entrenó con una regla débil trazable; sus resultados miden ajuste al proxy léxico, no comprensión semántica ni evaluación gold."
  );
  const report:NarrativeNeuralJointMemoryReport=Object.freeze({
    status:"joint-retrieval-to-encoder-bptt-completed",goldEvaluation,productionEligible:false,labelQuality,
    classificationHeads:"invalidated-requires-retraining",
    trainingQueries:trainRecords.length,calibrationQueries:calibrationRecords.length,testQueries:testRecords.length,
    humanAdjudicatedTrainingQueries:trainRecords.filter(record=>record.annotation.status==="human-adjudicated").length,
    weakLabelTrainingQueries:trainRecords.filter(record=>record.annotation.status==="weak-label").length,
    syntheticFixtureTrainingQueries:trainRecords.filter(record=>record.origin==="synthetic-test").length,
    initialEncoderModelVersion:initialEncoder.encoderModelVersion,
    updatedEncoderModelVersion:updated.engine.encoderModelVersion,
    initialRetrievalTrainingLoss:initialLoss,finalRetrievalTrainingLoss:finalHead.exportArtifact().training.finalLoss,
    baselineNoAnswerThreshold:calibratedInitialHead.exportArtifact().noAnswerThreshold!,
    finalNoAnswerThreshold:finalHead.exportArtifact().noAnswerThreshold!,
    encoderUpdate:updated.report,baselineCalibration:baselineCalibrationMetrics,baselineTest:baselineTestMetrics,
    calibration:calibrationMetrics,test:testMetrics,
    pairedTestDelta:Object.freeze({
      accuracy:testMetrics.accuracy-baselineTestMetrics.accuracy,
      meanReciprocalRank:testMetrics.meanReciprocalRank-baselineTestMetrics.meanReciprocalRank,
      negativeLogLikelihood:testMetrics.negativeLogLikelihood-baselineTestMetrics.negativeLogLikelihood,
      recallAt1:testMetrics.recallAtK["1"]!-baselineTestMetrics.recallAtK["1"]!,
      coverage:testMetrics.coverage-baselineTestMetrics.coverage
    }),
    limitations:Object.freeze(limitations)
  });
  return Object.freeze({encoder:updated.engine,retrieval:finalHead,report});
}
