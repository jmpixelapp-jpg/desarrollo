/**
 * COMPRENSIÓN-30 — entrenamiento conjunto retrieval→encoder.
 *
 * Reconstituye el flujo ordenado que produjo cada estado de memoria, deriva
 * la pérdida de recuperación en query/fact states y aplica BPTT al encoder.
 * Solo grupos originales con adjudicación humana pueden actualizar el modelo.
 */
import {
  NARRATIVE_NEURAL_SEQUENCE_TASKS,
  NarrativeNeuralSequenceEngine,
  type NarrativeNeuralSequenceHeadRetrainingConfig,
  type NarrativeNeuralSequenceHeadRetrainingReport,
  type NarrativeNeuralSequenceStateGradientExample
} from "./narrative-neural-sequence-engine.js";
import type { NarrativeNeuralExample } from "./narrative-neural-engine.js";
import {
  NarrativeMemoryRetrievalEngine,
  hashNarrativeMemorySourceSequence,
  type NarrativeMemoryRetrievalConfig,
  type NarrativeMemoryRetrievalGroup
} from "./narrative-neural-memory-retrieval.js";
import {
  encodeNarrativeMemoryQuery,
  type NarrativeMemoryQueryRequest
} from "./narrative-neural-memory-encoder-adapter.js";

export interface NarrativeMemoryJointTrainingSegment {
  readonly role: "context" | "candidate" | "query";
  readonly text: string;
  readonly sequenceIndex: number;
  /** Stable source-fragment ID; required for context and candidate segments. */
  readonly fragmentId?: string;
  readonly factId?: string;
  readonly evidenceId?: string;
  readonly answer?: boolean;
}
export interface NarrativeMemoryJointTrainingSequence {
  readonly queryId: string;
  readonly continuityId: string;
  /** Full ordered source history, ending with the later query. */
  readonly segments: readonly NarrativeMemoryJointTrainingSegment[];
}
export interface NarrativeMemoryJointTrainingConfig {
  readonly learningRate?: number;
  readonly gradientClipNorm?: number;
  /** Explicit full-BPTT horizon expansion, persisted by the updated encoder. */
  readonly bpttTokens?: number;
  /** Software fixtures only; never enable for a production training run. */
  readonly allowSyntheticTestData?: boolean;
}
export interface NarrativeMemoryJointTrainingReport {
  readonly queries: number;
  readonly retrievalLossBefore: number;
  readonly encoderUpdate: ReturnType<NarrativeNeuralSequenceEngine["applyTrainingStateGradients"]>["report"];
  readonly retrievalHeadInvalidated: true;
  readonly multitaskHeadsInvalidated: true;
  readonly nextRequiredStep: "reencode-train-calibration-test-and-retrain-retrieval-head";
}
function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new TypeError(message);
}

/**
 * One joint step from adjudicated retrieval supervision to the actual RNN.
 * The caller must provide the exact original fragments used to encode each
 * retrieval group; sequence indices and fact IDs are checked against labels.
 */
export function trainNarrativeMemoryEncoderFromRetrieval(
  encoder: NarrativeNeuralSequenceEngine,
  retrieval: NarrativeMemoryRetrievalEngine,
  groups: readonly NarrativeMemoryRetrievalGroup[],
  sequences: readonly NarrativeMemoryJointTrainingSequence[],
  config: NarrativeMemoryJointTrainingConfig = {}
): Readonly<{ engine: NarrativeNeuralSequenceEngine; report: NarrativeMemoryJointTrainingReport }> {
  invariant(encoder&&retrieval&&Array.isArray(groups)&&groups.length>0&&groups.length===sequences.length,
    "Se requieren encoder, cabeza de recuperación y secuencias fuente alineadas.");
  invariant(groups.length<=2048,"Lote de entrenamiento conjunto demasiado grande.");
  const retrievalArtifact=retrieval.exportArtifact();
  invariant(retrievalArtifact.encoderModelVersion===encoder.encoderModelVersion,
    "La cabeza de recuperación no corresponde al checkpoint actual del encoder.");
  const byQuery=new Map<string,NarrativeMemoryJointTrainingSequence>();
  for(const sequence of sequences){
    invariant(sequence&&typeof sequence.queryId==="string"&&sequence.queryId.length>0&&
      sequence.queryId.trim()===sequence.queryId&&!byQuery.has(sequence.queryId),
      "queryId de secuencia conjunta vacío o duplicado.");
    byQuery.set(sequence.queryId,sequence);
  }
  const hiddenSize=encoder.exportArtifact().hiddenSize;
  const gradientExamples:NarrativeNeuralSequenceStateGradientExample[]=[];
  let retrievalLossBefore=0;
  for(const group of groups){
    invariant(group.split==="train","Solo split=train puede producir gradientes del encoder; calibration/test están bloqueados.");
    invariant(group.encoderModelVersion===encoder.encoderModelVersion,
      "El grupo usa estados de un checkpoint encoder distinto.");
    invariant(group.origin==="project-original"||
      (group.origin==="synthetic-test"&&config.allowSyntheticTestData===true),
      "El entrenamiento conjunto real requiere datos originales.");
    invariant((group.origin==="project-original"&&group.annotation.status==="human-adjudicated")||
      (group.origin==="synthetic-test"&&group.annotation.status==="synthetic-fixture"),
      "La procedencia no coincide con el estado de adjudicación.");
    const sequence=byQuery.get(group.queryId);
    invariant(sequence!==undefined,"Falta la secuencia fuente exacta de la pregunta "+group.queryId+".");
    invariant(typeof group.sourceSequenceHash==="string"&&/^[0-9a-f]{64}$/u.test(group.sourceSequenceHash),
      "El grupo de recuperación no contiene huella de la secuencia fuente original.");
    invariant(sequence.segments.length>=3&&sequence.segments.length<=512,
      "La secuencia debe incluir hechos anteriores y una pregunta posterior.");
    invariant(sequence.segments[sequence.segments.length-1]!.role==="query"&&
      sequence.segments[sequence.segments.length-1]!.sequenceIndex===group.querySequenceIndex,
      "El último segmento debe ser la pregunta en el índice temporal declarado.");
    invariant(typeof sequence.continuityId==="string"&&sequence.continuityId.length>0&&sequence.continuityId.trim()===sequence.continuityId,
      "continuityId inválido.");
    const candidates=new Map<string,NarrativeMemoryRetrievalGroup["candidates"][number]>(
      group.candidates.map((candidate:NarrativeMemoryRetrievalGroup["candidates"][number])=>[candidate.factId,candidate] as const));
    const targetBySegment=sequence.segments.map(()=>new Array<number>(hiddenSize).fill(0));
    const startTargetBySegment=sequence.segments.map(()=>new Array<number>(hiddenSize).fill(0));
    let previousIndex=-1;
    const candidateSeen=new Set<string>();
    for(let i=0;i<sequence.segments.length;i++){
      const segment=sequence.segments[i]!;
      invariant(segment&&typeof segment.text==="string"&&segment.text.trim().length>0&&
        Number.isSafeInteger(segment.sequenceIndex)&&segment.sequenceIndex>previousIndex,
        "Fragmentos vacíos o fuera de orden temporal.");
      previousIndex=segment.sequenceIndex;
      if(segment.role==="query"){
        invariant(i===sequence.segments.length-1&&segment.sequenceIndex===group.querySequenceIndex&&
          segment.fragmentId===undefined&&segment.factId===undefined&&segment.evidenceId===undefined&&
          segment.answer===undefined,"La pregunta debe aparecer una sola vez al final.");
      }else if(segment.role==="candidate"){
        invariant(typeof segment.factId==="string"&&segment.fragmentId===segment.factId&&
          candidates.has(segment.factId)&&!candidateSeen.has(segment.factId)&&
          typeof segment.evidenceId==="string"&&typeof segment.answer==="boolean",
          "Candidato fuente sin correspondencia única en la etiqueta.");
        const candidate=candidates.get(segment.factId)!;
        invariant(candidate.sequenceIndex===segment.sequenceIndex&&candidate.evidenceId===segment.evidenceId&&
          candidate.answer===segment.answer,"El índice, evidencia o etiqueta del candidato no coincide con la fuente.");
        candidateSeen.add(segment.factId);
      }else{
        invariant(segment.role==="context"&&typeof segment.fragmentId==="string"&&
          segment.fragmentId.length>0&&segment.factId===undefined&&segment.evidenceId===undefined&&
          segment.answer===undefined,"Un fragmento contextual requiere ID propio y no puede declarar etiquetas.");
      }
    }
    invariant(candidateSeen.size===candidates.size,
      "La secuencia fuente no contiene todos los hechos candidatos etiquetados.");
    const recomputedSourceHash=hashNarrativeMemorySourceSequence({
      sourceId:group.sourceId,workId:group.workId,
      ...(group.canonicalWorkId===undefined?{}:{canonicalWorkId:group.canonicalWorkId}),
      language:group.language,variant:group.variant,continuityId:sequence.continuityId,
      querySequenceIndex:group.querySequenceIndex,queryText:sequence.segments[sequence.segments.length-1]!.text,
      queryEvidenceId:group.annotation.queryEvidenceId,
      precedingFragments:sequence.segments.slice(0,-1).map(segment=>({
        fragmentId:segment.fragmentId!,text:segment.text,sequenceIndex:segment.sequenceIndex,
        ...(segment.role==="candidate"?{candidate:true,evidenceId:segment.evidenceId!,answer:segment.answer!}:{})
      }))
    });
    invariant(recomputedSourceHash===group.sourceSequenceHash,
      "La secuencia fuente no coincide exactamente con los textos/IDs que generaron los estados de recuperación.");
    // A matching source hash and encoder version do not prove that the
    // supplied vectors were actually produced by this encoder from that
    // source. Re-encode the exact ordered sequence and reject stale, forged,
    // or mismatched query/fact states before differentiating the retrieval loss.
    const reencoded=encodeNarrativeMemoryQuery(encoder,{
      queryId:group.queryId,
      workId:group.workId,
      sourceId:group.sourceId,
      ...(group.canonicalWorkId===undefined?{}:{canonicalWorkId:group.canonicalWorkId}),
      language:group.language,
      variant:group.variant,
      continuityId:sequence.continuityId,
      querySequenceIndex:group.querySequenceIndex,
      queryText:sequence.segments[sequence.segments.length-1]!.text,
      queryEvidenceId:group.annotation.queryEvidenceId,
      ...(group.answerable===undefined?{}:{answerable:group.answerable}),
      split:"train",
      origin:group.origin,
      annotation:group.annotation,
      candidateRepresentation:group.candidateRepresentation??"prefix-state",
      precedingFragments:sequence.segments.slice(0,-1).map(segment=>({
        fragmentId:segment.fragmentId!,
        text:segment.text,
        sequenceIndex:segment.sequenceIndex,
        ...(segment.role==="candidate"?{
          candidate:true,evidenceId:segment.evidenceId!,answer:segment.answer!
        }:{})
      }))
    });
    const sameVector=(left:readonly number[],right:readonly number[])=>
      left.length===right.length&&left.every((value,index)=>Object.is(value,right[index]));
    invariant(sameVector(group.queryState,reencoded.queryState),
      "El estado de consulta no coincide con la recodificación de la secuencia fuente y el checkpoint declarados.");
    const reencodedCandidates=new Map(reencoded.candidates.map(candidate=>[candidate.factId,candidate] as const));
    invariant(group.candidates.length===reencodedCandidates.size&&group.candidates.every((candidate:NarrativeMemoryRetrievalGroup["candidates"][number])=>{
      const expected=reencodedCandidates.get(candidate.factId);
      return expected!==undefined&&candidate.sequenceIndex===expected.sequenceIndex&&
        candidate.evidenceId===expected.evidenceId&&candidate.answer===expected.answer&&
        sameVector(candidate.factState,expected.factState);
    }),"Los estados candidatos no coinciden con la recodificación de la secuencia fuente y el checkpoint declarados.");
    const stateGradient=retrieval.differentiateTrainingGroup(group);
    retrievalLossBefore+=stateGradient.loss;
    const queryIndex=sequence.segments.length-1;
    for(let h=0;h<targetBySegment[queryIndex]!.length;h++){
      targetBySegment[queryIndex]![h]=targetBySegment[queryIndex]![h]!+
        stateGradient.queryStateGradient[h]!;
    }
    const representation=group.candidateRepresentation??"prefix-state";
    for(const item of stateGradient.factStateGradients){
      const segmentIndex=sequence.segments.findIndex(segment=>
        segment.role==="candidate"&&segment.factId===item.factId);
      invariant(segmentIndex>=0,"No se encontró el segmento fuente del gradiente candidato.");
      const factor=representation==="transition-delta"?0.5:1;
      for(let h=0;h<item.gradient.length;h++){
        targetBySegment[segmentIndex]![h]=targetBySegment[segmentIndex]![h]!+
          factor*item.gradient[h]!;
      }
      if(representation==="transition-delta"&&segmentIndex>0){
        // The adapter snapshots h_before before advanceMemory inserts the
        // boundary token. For later segments this is the preceding segment's
        // final state. The first segment starts from constant zero before
        // locale conditioning, so its negative term has no encoder gradient.
        for(let h=0;h<item.gradient.length;h++){
          startTargetBySegment[segmentIndex]![h]=startTargetBySegment[segmentIndex]![h]!-
            factor*item.gradient[h]!;
        }
      }
    }
    gradientExamples.push({
      split:"train",origin:group.origin,
      annotationStatus:group.annotation.status,
      encoderModelVersion:group.encoderModelVersion,
      language:group.language,variant:group.variant,
      continuityId:sequence.continuityId,retrievalLoss:stateGradient.loss,
      segments:sequence.segments.map((segment,index)=>({
        text:segment.text,
        ...(startTargetBySegment[index]!.some(value=>value!==0)
          ?{startStateGradient:Object.freeze(startTargetBySegment[index]!)}:{}),
        ...(targetBySegment[index]!.some(value=>value!==0)
          ?{endStateGradient:Object.freeze(targetBySegment[index]!)}:{})
      }))
    });
  }
  invariant(byQuery.size===groups.length,"Se proporcionaron secuencias fuente sin grupo de recuperación correspondiente.");
  const update=encoder.applyTrainingStateGradients(gradientExamples,{
    ...(config.learningRate===undefined?{}:{learningRate:config.learningRate}),
    ...(config.gradientClipNorm===undefined?{}:{gradientClipNorm:config.gradientClipNorm}),
    ...(config.bpttTokens===undefined?{}:{bpttTokens:config.bpttTokens}),
    ...(config.allowSyntheticTestData===undefined?{}:{allowSyntheticTestData:config.allowSyntheticTestData})
  });
  return Object.freeze({engine:update.engine,report:Object.freeze({
    queries:groups.length,retrievalLossBefore:retrievalLossBefore/groups.length,
    encoderUpdate:update.report,retrievalHeadInvalidated:true as const,
    multitaskHeadsInvalidated:true as const,
    nextRequiredStep:"reencode-train-calibration-test-and-retrain-retrieval-head" as const
  })});
}


export interface NarrativeMemoryRetrievalRebuildSplits {
  readonly train: readonly NarrativeMemoryQueryRequest[];
  readonly calibration: readonly NarrativeMemoryQueryRequest[];
  readonly test: readonly NarrativeMemoryQueryRequest[];
}
export interface NarrativeMemoryRetrievalRebuildConfig {
  readonly retrieval?: NarrativeMemoryRetrievalConfig;
}
export interface NarrativeMemoryRetrievalRebuildReport {
  readonly encoderModelVersion: string;
  readonly trainQueries: number;
  readonly calibrationQueries: number;
  readonly testQueries: number;
  readonly retrievalTrainingLoss: number;
  readonly calibrationTemperature: number;
  readonly testMetrics: ReturnType<NarrativeMemoryRetrievalEngine["evaluate"]>;
  readonly testMetricsByEvidenceDistance: ReturnType<NarrativeMemoryRetrievalEngine["evaluateByEvidenceDistance"]>;
  readonly testMetricsByLanguageVariant: ReturnType<NarrativeMemoryRetrievalEngine["evaluateByLanguageVariant"]>;
}

/**
 * Re-encodes the three retrieval partitions with one updated recurrent encoder,
 * trains only on train, calibrates only on calibration, and evaluates test last.
 * The retrieval engine enforces work-level disjointness at both split boundaries.
 */
export function rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(
  encoder: NarrativeNeuralSequenceEngine,
  splits: NarrativeMemoryRetrievalRebuildSplits,
  config: NarrativeMemoryRetrievalRebuildConfig = {}
): Readonly<{engine:NarrativeMemoryRetrievalEngine;report:NarrativeMemoryRetrievalRebuildReport}> {
  invariant(encoder&&splits&&Array.isArray(splits.train)&&splits.train.length>=8&&
    Array.isArray(splits.calibration)&&splits.calibration.length>0&&
    Array.isArray(splits.test)&&splits.test.length>0,
    "La reconstrucción retrieval exige train (mínimo ocho consultas), calibration y test no vacíos.");
  invariant(splits.train.length<=50000&&splits.calibration.length<=50000&&splits.test.length<=50000,
    "Una partición de reconstrucción retrieval supera las 50.000 consultas.");
  const queryIds=new Set<string>();
  const workSplits=new Map<string,"train"|"calibration"|"test">();
  const validateRequestSet=(requests:readonly NarrativeMemoryQueryRequest[],expectedSplit:"train"|"calibration"|"test")=>{
    for(const request of requests){
      invariant(request!==null&&typeof request==="object",
        "La partición "+expectedSplit+" contiene una solicitud vacía o inválida.");
      invariant(typeof request.queryId==="string"&&request.queryId.length>0&&request.queryId.trim()===request.queryId,
        "queryId vacío o no canónico en la partición "+expectedSplit+".");
      invariant(request.split===expectedSplit,
        "La partición "+expectedSplit+" contiene una solicitud marcada como "+String(request.split)+".");
      invariant(!queryIds.has(request.queryId),
        "queryId reutilizado entre las particiones retrieval: "+request.queryId);
      queryIds.add(request.queryId);
      invariant(typeof request.sourceId==="string"&&request.sourceId.length>0&&request.sourceId.trim()===request.sourceId&&
        typeof request.workId==="string"&&request.workId.length>0&&request.workId.trim()===request.workId,
        "sourceId/workId vacío o no canónico en la partición "+expectedSplit+".");
      invariant(request.canonicalWorkId===undefined||
        (typeof request.canonicalWorkId==="string"&&request.canonicalWorkId.length>0&&
          request.canonicalWorkId.trim()===request.canonicalWorkId),
        "canonicalWorkId vacío o no canónico en la partición "+expectedSplit+".");
      const workKeys=[JSON.stringify(["source-work",request.sourceId,request.workId])];
      if(request.canonicalWorkId!==undefined)
        workKeys.push(JSON.stringify(["canonical-work",request.canonicalWorkId]));
      for(const workKey of workKeys){
        const previousSplit=workSplits.get(workKey);
        invariant(previousSplit===undefined||previousSplit===expectedSplit,
          "La misma obra/canonicalWorkId aparece en "+previousSplit+" y "+expectedSplit+".");
        workSplits.set(workKey,expectedSplit);
      }
    }
  };
  // Preflight every partition before any encoding, optimization or calibration.
  validateRequestSet(splits.train,"train");
  validateRequestSet(splits.calibration,"calibration");
  validateRequestSet(splits.test,"test");
  const encodeSplit=(requests:readonly NarrativeMemoryQueryRequest[]):
    NarrativeMemoryRetrievalGroup[]=>requests.map(request=>{
      const group=encodeNarrativeMemoryQuery(encoder,request);
      invariant(group.encoderModelVersion===encoder.encoderModelVersion&&
        typeof group.sourceSequenceHash==="string"&&/^[0-9a-f]{64}$/u.test(group.sourceSequenceHash),
        "La recodificación no produjo identidad encoder/huella de fuente válida.");
      return group;
    });
  const trainGroups=encodeSplit(splits.train);
  const calibrationGroups=encodeSplit(splits.calibration);
  const trained=NarrativeMemoryRetrievalEngine.train(trainGroups,config.retrieval);
  const calibrated=trained.withCalibrationWorks(calibrationGroups);
  // Do not even encode test requests until training and calibration are frozen.
  const testGroups=encodeSplit(splits.test);
  const testMetrics=calibrated.evaluate(testGroups,"test");
  const testMetricsByEvidenceDistance=calibrated.evaluateByEvidenceDistance(testGroups,"test");
  const testMetricsByLanguageVariant=calibrated.evaluateByLanguageVariant(testGroups,"test");
  const artifact=calibrated.exportArtifact();
  return Object.freeze({engine:calibrated,report:Object.freeze({
    encoderModelVersion:encoder.encoderModelVersion,
    trainQueries:trainGroups.length,calibrationQueries:calibrationGroups.length,
    testQueries:testGroups.length,retrievalTrainingLoss:artifact.training.finalLoss,
    calibrationTemperature:artifact.temperature,testMetrics,testMetricsByEvidenceDistance,
    testMetricsByLanguageVariant
  })});
}


export interface NarrativeNeuralPostEncoderUpdateSplits {
  readonly taskHeads: {
    readonly train: readonly NarrativeNeuralExample[];
    readonly calibration: readonly NarrativeNeuralExample[];
    readonly test: readonly NarrativeNeuralExample[];
  };
  readonly retrieval: NarrativeMemoryRetrievalRebuildSplits;
}
export interface NarrativeNeuralPostEncoderUpdateConfig {
  readonly taskHeads?: NarrativeNeuralSequenceHeadRetrainingConfig;
  readonly retrieval?: NarrativeMemoryRetrievalConfig;
}
export interface NarrativeNeuralPostEncoderUpdateReport {
  readonly encoderModelVersion: string;
  readonly taskHeadRetraining: NarrativeNeuralSequenceHeadRetrainingReport;
  readonly taskHeadTestMetrics: ReturnType<NarrativeNeuralSequenceEngine["evaluate"]>;
  readonly retrievalRebuild: NarrativeMemoryRetrievalRebuildReport;
}

/**
 * Completes the post-BPTT lifecycle as one isolated operation:
 * task-head train → task-head calibration → retrieval train → retrieval
 * calibration → retrieval test → task-head test. Test inputs are not encoded
 * or evaluated until every train/calibration stage is frozen.
 */
export function completeNarrativeNeuralPostEncoderUpdate(
  invalidatedEncoder: NarrativeNeuralSequenceEngine,
  splits: NarrativeNeuralPostEncoderUpdateSplits,
  config: NarrativeNeuralPostEncoderUpdateConfig = {}
): Readonly<{
  engine:NarrativeNeuralSequenceEngine;
  retrieval:NarrativeMemoryRetrievalEngine;
  report:NarrativeNeuralPostEncoderUpdateReport;
}> {
  invariant(invalidatedEncoder&&splits?.taskHeads&&splits?.retrieval,
    "El ciclo post-encoder requiere el checkpoint invalidado y las seis particiones.");
  const taskSplits=splits.taskHeads;
  invariant(Array.isArray(taskSplits.train)&&taskSplits.train.length>=16&&
    Array.isArray(taskSplits.calibration)&&taskSplits.calibration.length>0&&
    Array.isArray(taskSplits.test)&&taskSplits.test.length>0&&
    Array.isArray(splits.retrieval.train)&&splits.retrieval.train.length>=8&&
    Array.isArray(splits.retrieval.calibration)&&splits.retrieval.calibration.length>0&&
    Array.isArray(splits.retrieval.test)&&splits.retrieval.test.length>0,
    "Las particiones multitarea requieren train (mínimo 16), calibration y test.");
  const seenTaskIds=new Set<string>();
  const workSplit=new Map<string,"train"|"calibration"|"test">();
  const retrievalQueryIds=new Set<string>();
  const registerWork=(workId:string,sourceId:string,split:"train"|"calibration"|"test",
    canonicalWorkId?:string)=>{
    const keys=[
      JSON.stringify(["source-work",sourceId,workId]),
      ...(canonicalWorkId===undefined?[]:[JSON.stringify(["canonical-work",canonicalWorkId])])
    ];
    for(const key of keys){
      const previous=workSplit.get(key);
      invariant(previous===undefined||previous===split,
        "Una misma obra/alias aparece en particiones "+previous+" y "+split+" entre tareas y recuperación.");
      workSplit.set(key,split);
    }
  };
  const validateSupervision=(origin:string,annotation:unknown,operation:string,allowSyntheticTestData:boolean)=>{
    const record=annotation as {
      status?:string;reviewerReferences?:readonly string[];adjudicationId?:string
    }|undefined;
    if(origin==="synthetic-test"){
      invariant(allowSyntheticTestData&&record?.status==="synthetic-fixture"&&
        (record.reviewerReferences===undefined||
          Array.isArray(record.reviewerReferences)&&record.reviewerReferences.length===0)&&
        record.adjudicationId===undefined,
        operation+" solo admite fixtures sintéticos marcados, sin metadatos de revisión humana y con allowSyntheticTestData=true.");
      return;
    }
    invariant(record?.status==="human-adjudicated"&&Array.isArray(record.reviewerReferences)&&
      record.reviewerReferences.length>=2&&
      record.reviewerReferences.every(value=>typeof value==="string"&&value.length>0&&value.trim()===value)&&
      new Set(record.reviewerReferences).size===record.reviewerReferences.length&&
      typeof record.adjudicationId==="string"&&record.adjudicationId.length>0&&
      record.adjudicationId.trim()===record.adjudicationId,
      operation+" requiere anotación human-adjudicated, dos revisores independientes y adjudicationId.");
  };
  const registerTaskRows=(rows:readonly NarrativeNeuralExample[],split:"train"|"calibration"|"test")=>{
    for(const example of rows){
      invariant(example&&typeof example==="object"&&typeof example.id==="string"&&
        example.id.length>0&&example.id.trim()===example.id,
        "Ejemplo multitarea vacío o con ID inválido en "+split+".");
      invariant(!seenTaskIds.has(example.id),"ID de ejemplo multitarea duplicado entre particiones: "+example.id);
      seenTaskIds.add(example.id);
      const provenance=example.provenance;
      invariant(provenance&&provenance.split===split&&
        provenance.purpose===(split==="train"?"training":split==="calibration"?"calibration":"evaluation")&&
        typeof provenance.workId==="string"&&provenance.workId.length>0&&
        provenance.workId.trim()===provenance.workId&&typeof provenance.sourceId==="string"&&
        provenance.sourceId.length>0&&provenance.sourceId.trim()===provenance.sourceId,
        "Falta identidad fuente/obra o split/finalidad no coincide en ejemplo multitarea "+example.id+".");
      validateSupervision(provenance.origin,example.annotation,"Ejemplo multitarea "+example.id,
        config.taskHeads?.allowSyntheticTestData===true);
      registerWork(provenance.workId,provenance.sourceId,split,provenance.canonicalWorkId);
    }
  };
  registerTaskRows(taskSplits.train,"train");
  registerTaskRows(taskSplits.calibration,"calibration");
  registerTaskRows(taskSplits.test,"test");
  const registerRetrievalRows=(requests:readonly NarrativeMemoryQueryRequest[],split:"train"|"calibration"|"test")=>{
    for(const request of requests){
      invariant(request&&typeof request==="object"&&typeof request.queryId==="string"&&
        request.queryId.length>0&&request.queryId.trim()===request.queryId&&request.split===split&&
        typeof request.workId==="string"&&request.workId.length>0&&request.workId.trim()===request.workId&&
        typeof request.sourceId==="string"&&request.sourceId.length>0&&request.sourceId.trim()===request.sourceId,
        "Solicitud retrieval sin ID, split o identidad fuente/obra válidos en "+split+".");
      validateSupervision(request.origin,request.annotation,"Solicitud retrieval "+request.queryId,
        config.retrieval?.allowSyntheticTestData===true);
      invariant(!retrievalQueryIds.has(request.queryId),
        "queryId retrieval duplicado entre particiones: "+request.queryId);
      retrievalQueryIds.add(request.queryId);
      invariant(request.canonicalWorkId===undefined||
        (typeof request.canonicalWorkId==="string"&&request.canonicalWorkId.length>0&&
          request.canonicalWorkId.trim()===request.canonicalWorkId),
        "canonicalWorkId inválido en solicitud retrieval "+request.queryId+".");
      registerWork(request.workId,request.sourceId,split,request.canonicalWorkId);
    }
  };
  registerRetrievalRows(splits.retrieval.train,"train");
  registerRetrievalRows(splits.retrieval.calibration,"calibration");
  registerRetrievalRows(splits.retrieval.test,"test");
  for(const split of ["calibration","test"] as const){
    const rows=taskSplits[split];
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      invariant(rows.some(row=>row.task===task),
        "La partición "+split+" carece de ejemplos para la tarea "+task+".");
    }
  }
  for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
    const rows=taskSplits.calibration.filter(row=>row.task===task);
    const labels=new Set(rows.map(row=>row.label));
    invariant(labels.size>=2,
      "La calibración multitarea requiere clases positivas y negativas para "+task+".");
  }
  const headTraining=invalidatedEncoder.retrainInvalidatedTaskHeads(taskSplits.train,config.taskHeads);
  const calibrated=headTraining.engine.calibrateDecisionThresholds(taskSplits.calibration,undefined,
    config.taskHeads?.allowSyntheticTestData===true?{allowSyntheticTestData:true}:{});
  // Retrieval train and calibration are completed before the helper touches
  // test requests. It returns only after retrieval test has been evaluated.
  const retrievalRebuild=rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(
    calibrated,splits.retrieval,config.retrieval===undefined?{}:{retrieval:config.retrieval}
  );
  const taskHeadTestMetrics=calibrated.evaluate(taskSplits.test,"test");
  invariant(retrievalRebuild.report.encoderModelVersion===calibrated.encoderModelVersion,
    "Las cabezas de tarea y recuperación no comparten la misma versión del encoder.");
  return Object.freeze({engine:calibrated,retrieval:retrievalRebuild.engine,
    report:Object.freeze({
      encoderModelVersion:calibrated.encoderModelVersion,
      taskHeadRetraining:headTraining.report,taskHeadTestMetrics,
      retrievalRebuild:retrievalRebuild.report
    })});
}
