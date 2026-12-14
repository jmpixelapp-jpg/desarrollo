import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeMemoryRetrievalEngine, NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE, NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS, encodeNarrativeMemoryQuery, trainNarrativeMemoryEncoderFromRetrieval, selectNarrativeNeuralSequenceEngineForDocument, completeNarrativeNeuralPostEncoderUpdate, rebuildNarrativeMemoryRetrievalAfterEncoderUpdate, hashNarrativeNeuralIdentity } from "../dist/index.js";

function group(queryId, workId, key, split="train", origin="synthetic-test") {
  const queryState=Array.from({length:4},(_,i)=>i===key?1:0);
  const candidates=Array.from({length:4},(_,i)=>({
    factId:queryId+"-fact-"+i,evidenceId:queryId+"-evidence-"+i,sequenceIndex:i,answer:i===key,
    factState:Array.from({length:4},(_,j)=>j===i?1:0)
  }));
  return {queryId,workId,sourceId:"retrieval-fixture-v1",language:"es",variant:"es-ES",
    querySequenceIndex:5,queryState,split,origin,encoderModelVersion:"rnn-fixture-v1",annotation:{status:"synthetic-fixture",queryEvidenceId:queryId+"-query-evidence",reviewerReferences:[]},candidates};
}
const train=[...Array.from({length:32},(_,i)=>group("train-q-"+i,"train-work-"+i,i%4)),
  group("train-q-unicode","obra-ñ",2)];
const calibrationGroups=Array.from({length:8},(_,i)=>group("cal-q-"+i,"cal-work-"+i,i%4,"calibration"));
const testGroups=Array.from({length:16},(_,i)=>group("test-q-"+i,"test-work-"+i,(i*3)%4,"test"));

test("trains a query-conditioned bilinear head to select the matching earlier fact among hard distractors",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:160,learningRate:0.08,seed:7781
  });
  const artifact=model.exportArtifact();
  assert.equal(artifact.architecture,NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE);
  assert.equal(artifact.candidateRepresentation,"prefix-state");
  assert.equal(artifact.training.queryGroups,33);
  assert.ok(artifact.trainingWorkHashes.every(value=>/^[0-9a-f]{64}$/u.test(value)));
  assert.ok(artifact.trainingWorkHashes.includes("b6a8400ac09ee5325242a9950a55f011312d52f12a6a4deabe5aa27aa00cce1b"));
  assert.ok(artifact.trainingWorkHashes.includes("ec945c0dee009352ecdf82194afe035fe73db09c6339b40f7a38a55e34af27ec"));
  assert.ok(artifact.training.finalLoss<artifact.training.initialLoss);
  assert.deepEqual(artifact.calibrationWorkHashes,[]);
  const calibrated=model.withCalibrationWorks(calibrationGroups);
  assert.equal(calibrated.exportArtifact().calibrationWorkHashes.length,8);
  assert.ok(calibrated.exportArtifact().temperature >= 0.05 && calibrated.exportArtifact().temperature <= 20);
  assert.equal(calibrated.evaluate(calibrationGroups,"calibration").queries,8);
  const calibratedMetrics=calibrated.evaluate(calibrationGroups,"calibration");
  assert.ok(Number.isFinite(calibratedMetrics.negativeLogLikelihood));
  assert.ok(calibratedMetrics.brierScore >= 0 && calibratedMetrics.brierScore <= 2);
  assert.ok(calibratedMetrics.expectedCalibrationError >= 0 && calibratedMetrics.expectedCalibrationError <= 1);
  const metrics=calibrated.evaluate(testGroups,"test");
  assert.equal(metrics.queries,16);
  assert.equal(metrics.accuracy,1);
  assert.equal(metrics.selectiveAccuracy,1);
  assert.equal(metrics.decisionAccuracy,1);
  assert.equal(metrics.meanReciprocalRank,1);
  assert.equal(metrics.recallAtK["1"],1);
  assert.equal(metrics.coverage,1);
  const restored=NarrativeMemoryRetrievalEngine.fromArtifact(calibrated.exportArtifact());
  assert.throws(()=>restored.retrieve({...testGroups[0],encoderModelVersion:"different-rnn-checkpoint"}),
    /checkpoints recurrentes distintos|checkpoint recurrente entrenado/u);
  assert.deepEqual(restored.retrieve(testGroups[0]).ranked,calibrated.retrieve(testGroups[0]).ranked);
  assert.throws(()=>model.evaluate(testGroups,"test"),/registrar las obras de calibración/u);
  assert.throws(()=>calibrated.withCalibrationWorks(calibrationGroups.map((row,i)=>({...row,workId:"replacement-cal-"+i}))),
    /calibración ya está fijado/u);
  assert.throws(()=>calibrated.evaluate([{...testGroups[0],workId:"cal-work-0"}],"test"),/calibración y test/u);
  assert.throws(()=>calibrated.evaluate([{...testGroups[0],workId:"train-work-0",language:"fr",variant:"fr-FR"}],"test"),/Fuga de obra entre entrenamiento y evaluación/u);
  assert.throws(()=>NarrativeMemoryRetrievalEngine.fromArtifact({...artifact,trainingWorkHashes:["12345678"]}),/Hashes de obras/u);
});

test("retrieval-to-encoder gradients ignore post-training calibration temperature",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7786
  });
  const sample=train[0];
  const rawGradient=model.differentiateTrainingGroup(sample);
  const registered=model.withCalibrationWorks(calibrationGroups);
  // A non-unit calibration temperature is a downstream confidence transform,
  // not part of the objective that is allowed to update recurrent parameters.
  const calibrated=NarrativeMemoryRetrievalEngine.fromArtifact({
    ...registered.exportArtifact(),
    temperature:3.5
  });
  assert.equal(calibrated.exportArtifact().calibrationWorkHashes.length,calibrationGroups.length);
  assert.notEqual(calibrated.exportArtifact().temperature,1);
  assert.deepEqual(calibrated.differentiateTrainingGroup(sample),rawGradient,
    "calibration must not rescale query/fact gradients or the retrieval training loss");
});


test("stratifies retrieval quality by gold-evidence distance without mixing unanswerable queries",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7789
  }).withCalibrationWorks(calibrationGroups);
  const distances=[4,8,16,32,64];
  const answerable=distances.map((querySequenceIndex,index)=>({
    ...testGroups[index],
    querySequenceIndex
  }));
  const unanswerable={
    ...testGroups[5],
    querySequenceIndex:12,
    answerable:false,
    candidates:testGroups[5].candidates.map(candidate=>({...candidate,answer:false}))
  };
  const rows=model.evaluateByEvidenceDistance([...answerable,unanswerable],"test");
  assert.deepEqual(rows.map(row=>row.bucket),["1-4","5-8","9-16","17-32","33+","unanswerable"]);
  assert.deepEqual(rows.map(row=>row.queries),[1,1,1,1,1,1]);
  assert.deepEqual(rows.slice(0,5).map(row=>row.meanSequenceGap),[4,5,14,31,64]);
  assert.equal(rows[5].meanSequenceGap,null);
  assert.equal(rows[5].metrics.unanswerableQueries,1);
  assert.throws(()=>model.evaluateByEvidenceDistance([answerable[0],answerable[0]],"test"),
    /queryId vacío o duplicado/u);
});

test("stratifies retrieval metrics by exact language and regional variant",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7794
  }).withCalibrationWorks(calibrationGroups);
  const multilingual=testGroups.slice(0,6).map((row,index)=>({
    ...row,
    language:index<3?"es":"pt",
    variant:index<3?"es-ES":"pt-BR"
  }));
  const rows=model.evaluateByLanguageVariant(multilingual,"test");
  assert.deepEqual(rows.map(row=>({
    language:row.language,variant:row.variant,queries:row.queries
  })),[
    {language:"es",variant:"es-ES",queries:3},
    {language:"pt",variant:"pt-BR",queries:3}
  ]);
  assert.ok(rows.every(row=>row.metrics.queries===row.queries));
  assert.ok(rows.every(row=>Number.isFinite(row.metrics.negativeLogLikelihood)));
  const duplicateAcrossLocales={
    ...multilingual[1],
    queryId:multilingual[0].queryId,
    language:"pt",
    variant:"pt-BR"
  };
  assert.throws(()=>model.evaluateByLanguageVariant([
    multilingual[0],duplicateAcrossLocales
  ],"test"),/queryId vacío o duplicado/u);
  assert.throws(()=>model.evaluateByLanguageVariant([],"test"),
    /evaluación de recuperación por idioma\/variante vacía/iu);
});


test("rejects future facts, missing hard negatives, multiple gold answers and duplicate candidate IDs",()=>{
  const future={...train[0],candidates:train[0].candidates.map((candidate,index)=>
    index===0?{...candidate,sequenceIndex:5}:candidate)};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(0,7),future],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/no precede/u);
  const noNegative={...train[0],candidates:[train[0].candidates[0]]};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1,8),noNegative],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/al menos dos/u);
  const multipleGold={...train[0],candidates:train[0].candidates.map(candidate=>({...candidate,answer:true}))};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1,8),multipleGold],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/exactamente un hecho/u);
  const duplicate={...train[0],candidates:train[0].candidates.map(candidate=>({...candidate,factId:"duplicate"}))};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1,8),duplicate],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/duplicado/u);
});

test("rejects train-test work leakage and refuses external corpus without a rights-package adapter",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7782
  });
  const calibrated=model.withCalibrationWorks(calibrationGroups);
  assert.throws(()=>calibrated.evaluate([{...testGroups[0],workId:"train-work-0"}],"test"),/Fuga de obra/u);
  const unadjudicated={...train[0],origin:"project-original"};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1),unadjudicated],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/dos revisiones humanas independientes/u);
  const external={...train[0],origin:"external-corpus",rightsVerified:true,
    rightsEvidenceUrl:"https://example.org/rights"};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...train.slice(1),external],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/adaptador de derechos revisados/u);
});

test("abstains when the retrieval confidence threshold exceeds the best candidate probability",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7783
  });
  const result=model.retrieve(testGroups[0],1);
  assert.equal(result.abstained,true);
  assert.equal(result.selectedFactId,null);
  assert.equal(result.ranked.length,4);
  const calibrated=model.withCalibrationWorks(calibrationGroups);
  const metrics=calibrated.evaluate([testGroups[0]],"test",1);
  assert.equal(metrics.accuracy,1);
  assert.equal(metrics.selectiveAccuracy,0);
  assert.equal(metrics.decisionAccuracy,0);
  assert.equal(metrics.coverage,0);
});


test("binds each retrieval artifact to one candidate-state representation",()=>{
  const prefixTrain=train;
  const deltaTrain=prefixTrain.map(row=>({...row,candidateRepresentation:"transition-delta",
    candidates:row.candidates.map(candidate=>({...candidate,factState:candidate.factState.map(value=>value/2)}))}));
  const prefix=NarrativeMemoryRetrievalEngine.train(prefixTrain,{allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7811});
  const delta=NarrativeMemoryRetrievalEngine.train(deltaTrain,{allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7811});
  assert.equal(prefix.exportArtifact().candidateRepresentation,"prefix-state");
  assert.equal(delta.exportArtifact().candidateRepresentation,"transition-delta");
  assert.throws(()=>delta.retrieve(testGroups[0]),/representación de candidatos/u);
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([...prefixTrain.slice(0,7),deltaTrain[7]],{
    allowSyntheticTestData:true,hiddenSize:4
  }),/No se pueden mezclar representaciones/u);
  assert.equal(NarrativeMemoryRetrievalEngine.fromArtifact(delta.exportArtifact()).exportArtifact().candidateRepresentation,
    "transition-delta");
});


test("connects real recurrent encoder snapshots to retrieval training, calibration and held-out inference",()=>{
  const encoder=NarrativeNeuralSequenceEngine.train(
    NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
      {id:"pipeline-a-"+task,task,text:"Mara encontró la llave y la guardó cuidadosamente.",label:"class-a",language:"es",variant:"es-ES",
        provenance:{origin:"synthetic-test",sourceId:"pipeline-encoder-v1",workId:"pipeline-encoder-a-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
      {id:"pipeline-b-"+task,task,text:"Luis dejó la caja junto a la ventana abierta.",label:"class-b",language:"es",variant:"es-ES",
        provenance:{origin:"synthetic-test",sourceId:"pipeline-encoder-v1",workId:"pipeline-encoder-b-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
    ]),
    {allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,epochs:2,seed:8812}
  );
  const makeGroup=(index,split)=>{
    const workId="pipeline-"+split+"-work-"+index;
    return encodeNarrativeMemoryQuery(encoder,{
      queryId:"pipeline-"+split+"-query-"+index,workId,sourceId:"pipeline-original-fixture-v1",
      language:"es",variant:"es-ES",continuityId:workId,querySequenceIndex:3,
      queryText:index%2===0?"¿Quién guardó la llave?":"¿Quién dejó la caja?",
      queryEvidenceId:"pipeline-"+split+"-question-"+index,split,origin:"synthetic-test",
      annotation:{status:"synthetic-fixture",queryEvidenceId:"pipeline-"+split+"-question-"+index,reviewerReferences:[]},
      precedingFragments:[
        {fragmentId:"key-"+index,text:index%2===0?"Mara guardó la llave en el cajón.":"Mara encontró la llave en el cajón.",sequenceIndex:0,evidenceId:"key-evidence-"+index,candidate:true,answer:index%2===0},
        {fragmentId:"box-"+index,text:"Luis dejó la caja junto a la ventana.",sequenceIndex:1,evidenceId:"box-evidence-"+index,candidate:true,answer:index%2!==0}
      ]
    });
  };
  const training=Array.from({length:8},(_,index)=>makeGroup(index,"train"));
  const calibration=Array.from({length:2},(_,index)=>makeGroup(index,"calibration"));
  const heldOut=Array.from({length:2},(_,index)=>makeGroup(index,"test"));
  assert.ok(training.every(group=>group.encoderModelVersion===encoder.encoderModelVersion));
  assert.ok(training.every(group=>group.queryState.length===8&&group.candidates.every(candidate=>candidate.factState.length===8)));
  const retrieval=NarrativeMemoryRetrievalEngine.train(training,{
    allowSyntheticTestData:true,hiddenSize:8,epochs:100,learningRate:0.05,seed:8813
  });
  assert.equal(retrieval.exportArtifact().encoderModelVersion,encoder.encoderModelVersion);
  assert.ok(retrieval.exportArtifact().training.finalLoss<retrieval.exportArtifact().training.initialLoss);
  const calibrated=retrieval.withCalibrationWorks(calibration);
  assert.equal(calibrated.exportArtifact().calibrationWorkHashes.length,2);
  const result=calibrated.retrieve(heldOut[0]);
  assert.equal(result.queryId,heldOut[0].queryId);
  assert.equal(result.ranked.length,2);
  assert.ok(result.ranked.every(candidate=>Number.isFinite(candidate.probability)));
  assert.throws(()=>calibrated.retrieve({...heldOut[0],encoderModelVersion:"foreign-checkpoint"}),
    /checkpoint recurrente entrenado/u);
  assert.throws(()=>calibrated.evaluate([{...heldOut[0],workId:"pipeline-calibration-work-0"}],"test"),
    /Fuga de obra entre calibración y test/u);
});


test("blocks cross-source and cross-language leakage when editions share a canonical work identity",()=>{
  const canonicalTraining=train.map((row,index)=>index===0
    ? {...row,canonicalWorkId:"canonical-work-aurora"}
    : row);
  const model=NarrativeMemoryRetrievalEngine.train(canonicalTraining,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:120,seed:7791
  });
  const calibrated=model.withCalibrationWorks(calibrationGroups);
  const translatedCopy={
    ...testGroups[0],
    sourceId:"different-catalog",
    workId:"different-edition-id",
    language:"pt",
    variant:"pt-BR",
    canonicalWorkId:"canonical-work-aurora"
  };
  assert.throws(()=>calibrated.evaluate([translatedCopy],"test"),/Fuga de obra entre entrenamiento y evaluación/u);
  const {canonicalWorkId:_canonical,...sameLocalWorkWithoutCanonical}=canonicalTraining[0];
  assert.throws(()=>calibrated.evaluate([{
    ...sameLocalWorkWithoutCanonical,queryId:"mixed-canonical-metadata-test",
    split:"test",annotation:{...sameLocalWorkWithoutCanonical.annotation,
      queryEvidenceId:"mixed-canonical-question",reviewerReferences:[]},
    candidates:sameLocalWorkWithoutCanonical.candidates.map((candidate,index)=>({
      ...candidate,evidenceId:"mixed-canonical-evidence-"+index
    }))
  }],"test"),/Fuga de obra entre entrenamiento y evaluación/u,
  "the source-work alias must still block leakage when only one side supplies canonicalWorkId");
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([
    ...train.slice(0,7),
    {...train[7],canonicalWorkId:" "}
  ],{allowSyntheticTestData:true,hiddenSize:4}),/canonicalWorkId debe ser/u);
  const canonicalWorkHashes=model.exportArtifact().trainingWorkHashes;
  const separator=String.fromCharCode(0);
  assert.ok(canonicalWorkHashes.includes(hashNarrativeNeuralIdentity(
    "source-work"+separator+canonicalTraining[0].sourceId+separator+canonicalTraining[0].workId)));
  assert.ok(canonicalWorkHashes.includes(hashNarrativeNeuralIdentity(
    "canonical-work"+separator+"canonical-work-aurora")));
  const oldRetrievalArtifact={...model.exportArtifact(),version:"0.7.0",
    architecture:"query-conditioned-bilinear-fact-transition-retrieval-v7-evidence-disjoint-candidates"};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.fromArtifact(oldRetrievalArtifact),
    /Artefacto de recuperación incompatible/u);
});


test("requires disjoint evidence identities for every candidate and the query",()=>{
  const duplicateCandidateEvidence={...train[0],candidates:train[0].candidates.map((candidate,index)=>
    index===1?{...candidate,evidenceId:train[0].candidates[0].evidenceId}:candidate)};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([
    ...train.slice(0,7),duplicateCandidateEvidence
  ],{allowSyntheticTestData:true,hiddenSize:4}),/duplicado o solapado con la evidencia de pregunta/u);
  const queryEvidenceOverlap={...train[0],candidates:train[0].candidates.map((candidate,index)=>
    index===2?{...candidate,evidenceId:train[0].annotation.queryEvidenceId}:candidate)};
  assert.throws(()=>NarrativeMemoryRetrievalEngine.train([
    ...train.slice(0,7),queryEvidenceOverlap
  ],{allowSyntheticTestData:true,hiddenSize:4}),/duplicado o solapado con la evidencia de pregunta/u);
});


test("exports exact retrieval-loss gradients at query and candidate states for recurrent BPTT",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:80,learningRate:0.06,seed:9917
  });
  const sample={...train[3],queryState:train[3].queryState.map(value=>value*0.5),
    candidates:train[3].candidates.map(candidate=>({...candidate,factState:candidate.factState.map(value=>value*0.5)}))};
  const gradient=model.differentiateTrainingGroup(sample);
  assert.equal(gradient.queryId,sample.queryId);
  assert.ok(Number.isFinite(gradient.loss)&&gradient.loss>0);
  assert.equal(gradient.queryStateGradient.length,4);
  assert.equal(gradient.factStateGradients.length,sample.candidates.length);
  const epsilon=1e-5;
  const lossFor=(group)=>{
    const result=model.retrieve(group);
    const gold=group.candidates.find(candidate=>candidate.answer).factId;
    const probability=result.ranked.find(item=>item.factId===gold).probability;
    return -Math.log(Math.max(probability,1e-12));
  };
  const perturbedQuery=(index,offset)=>({...sample,queryState:sample.queryState.map((v,i)=>i===index?v+offset:v)});
  for(let i=0;i<4;i++){
    const numeric=(lossFor(perturbedQuery(i,epsilon))-lossFor(perturbedQuery(i,-epsilon)))/(2*epsilon);
    assert.ok(Math.abs(numeric-gradient.queryStateGradient[i])<1e-5,
      "query gradient must match finite differences at dimension "+i);
  }
  const candidateGradient=gradient.factStateGradients.find(item=>item.factId===sample.candidates[0].factId);
  const perturbedFact=(index,offset)=>({...sample,candidates:sample.candidates.map(candidate=>
    candidate.factId!==sample.candidates[0].factId?candidate:{...candidate,
      factState:candidate.factState.map((v,i)=>i===index?v+offset:v)})});
  for(let i=0;i<4;i++){
    const numeric=(lossFor(perturbedFact(i,epsilon))-lossFor(perturbedFact(i,-epsilon)))/(2*epsilon);
    assert.ok(Math.abs(numeric-candidateGradient.gradient[i])<1e-5,
      "candidate gradient must match finite differences at dimension "+i);
  }
  assert.ok(gradient.queryStateGradient.some(value=>Math.abs(value)>1e-9));
  assert.ok(gradient.factStateGradients.some(item=>item.gradient.some(value=>Math.abs(value)>1e-9)));
  assert.throws(()=>model.differentiateTrainingGroup({...sample,split:"test"}),
    /split train/u);
});


test("backpropagates retrieval loss through ordered recurrent fragments and invalidates the old retrieval head",()=>{
  const encoder=NarrativeNeuralSequenceEngine.train(
    NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
      {id:"joint-a-"+task,task,text:"Mara encontró la llave y la guardó cuidadosamente.",label:"class-a",language:"es",variant:"es-ES",
        provenance:{origin:"synthetic-test",sourceId:"joint-encoder-v1",workId:"joint-encoder-a-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
      {id:"joint-b-"+task,task,text:"Luis dejó la caja junto a la ventana abierta.",label:"class-b",language:"es",variant:"es-ES",
        provenance:{origin:"synthetic-test",sourceId:"joint-encoder-v1",workId:"joint-encoder-b-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
    ]),
    {allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:2,seed:8821}
  );
  for(const representation of ["prefix-state","transition-delta"]){
    const groups=Array.from({length:8},(_,index)=>{
      const workId="joint-"+representation+"-work-"+index;
      return encodeNarrativeMemoryQuery(encoder,{
        queryId:"joint-"+representation+"-query-"+index,workId,sourceId:"joint-fixture-v1",
        language:"es",variant:"es-ES",continuityId:workId,querySequenceIndex:3,
        queryText:index%2===0?"¿Quién guardó la llave?":"¿Quién dejó la caja?",
        queryEvidenceId:"joint-"+representation+"-question-"+index,split:"train",origin:"synthetic-test",
        candidateRepresentation:representation,
        annotation:{status:"synthetic-fixture",queryEvidenceId:"joint-"+representation+"-question-"+index,reviewerReferences:[]},
        precedingFragments:[
          {fragmentId:"key-"+index,text:"Mara guardó la llave en el cajón.",sequenceIndex:0,
            evidenceId:"joint-key-evidence-"+index,candidate:true,answer:index%2===0},
          {fragmentId:"box-"+index,text:"Luis dejó la caja junto a la ventana.",sequenceIndex:1,
            evidenceId:"joint-box-evidence-"+index,candidate:true,answer:index%2!==0},
          ...(index%2===0?[{fragmentId:"door-"+index,text:"Ana cerró la puerta al salir.",sequenceIndex:2,
            evidenceId:"joint-door-evidence-"+index,candidate:true,answer:false}]:[])
        ]
      });
    });
    const retrieval=NarrativeMemoryRetrievalEngine.train(groups,{
      allowSyntheticTestData:true,hiddenSize:8,epochs:12,learningRate:0.04,seed:8822
    });
    const sequences=groups.map((group,index)=>({
      queryId:group.queryId,continuityId:group.workId,
      segments:[
        {role:"candidate",factId:"key-"+index,fragmentId:"key-"+index,evidenceId:groups[index].candidates.find(item=>item.factId==="key-"+index).evidenceId,answer:groups[index].candidates.find(item=>item.factId==="key-"+index).answer,sequenceIndex:0,text:"Mara guardó la llave en el cajón."},
        {role:"candidate",factId:"box-"+index,fragmentId:"box-"+index,evidenceId:groups[index].candidates.find(item=>item.factId==="box-"+index).evidenceId,answer:groups[index].candidates.find(item=>item.factId==="box-"+index).answer,sequenceIndex:1,text:"Luis dejó la caja junto a la ventana."},
        ...(index%2===0?[{role:"candidate",factId:"door-"+index,fragmentId:"door-"+index,evidenceId:groups[index].candidates.find(item=>item.factId==="door-"+index).evidenceId,answer:groups[index].candidates.find(item=>item.factId==="door-"+index).answer,sequenceIndex:2,text:"Ana cerró la puerta al salir."}]:[]),
        {role:"query",sequenceIndex:3,text:index%2===0?"¿Quién guardó la llave?":"¿Quién dejó la caja?"}
      ]
    }));
    const before=encoder.exportArtifact();
    const retrievalLossAtBias=(offset)=>{
      const perturbedArtifact=structuredClone(before);
      perturbedArtifact.recurrentBias[0]+=offset;
      const perturbedEncoder=NarrativeNeuralSequenceEngine.fromArtifact(perturbedArtifact);
      let total=0;
      for(let index=0;index<groups.length;index++){
        const group=groups[index],sequence=sequences[index];
        const encoded=encodeNarrativeMemoryQuery(perturbedEncoder,{
          queryId:group.queryId,workId:group.workId,sourceId:group.sourceId,
          language:group.language,variant:group.variant,continuityId:sequence.continuityId,
          querySequenceIndex:group.querySequenceIndex,queryText:sequence.segments.at(-1).text,
          queryEvidenceId:group.annotation.queryEvidenceId,split:"train",origin:"synthetic-test",
          annotation:group.annotation,candidateRepresentation:representation,
          precedingFragments:sequence.segments.slice(0,-1).map(segment=>{
            const candidate=group.candidates.find(item=>item.factId===segment.factId);
            return {fragmentId:segment.factId,text:segment.text,sequenceIndex:segment.sequenceIndex,
              evidenceId:candidate.evidenceId,candidate:true,answer:candidate.answer};
          })
        });
        const ranked=retrieval.retrieve({...encoded,encoderModelVersion:retrieval.exportArtifact().encoderModelVersion});
        total-=Math.log(ranked.ranked.find(item=>item.factId===group.candidates.find(candidate=>candidate.answer).factId).probability);
      }
      return total/groups.length;
    };
    const epsilon=1e-3;
    const finiteDifference=(retrievalLossAtBias(epsilon)-retrievalLossAtBias(-epsilon))/(2*epsilon);
    const result=trainNarrativeMemoryEncoderFromRetrieval(encoder,retrieval,groups,sequences,{
      allowSyntheticTestData:true,learningRate:0.00001,gradientClipNorm:100,bpttTokens:128
    });
    const after=result.engine.exportArtifact();
    assert.equal(result.report.encoderUpdate.bpttTokens,128);
    assert.equal(after.bpttTokens,128);
    assert.equal(after.training.bpttTokens,128);
    assert.equal(result.report.queries,8);
    assert.equal(result.report.retrievalHeadInvalidated,true);
    assert.equal(result.report.multitaskHeadsInvalidated,true);
    const updatedState=result.engine.createInitialMemoryState("es","es-ES","post-joint-inference");
    for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
      const prediction=result.engine.predictFromMemoryState(task,updatedState);
      assert.equal(prediction.abstained,true,"stale task head must abstain: "+task);
      assert.equal(prediction.label,"");
    }
    assert.equal(result.engine.exportArtifact().headCompatibility,"requires-retraining");
    assert.throws(()=>result.engine.calibrateDecisionThresholds([]),/cabezas multitarea obsoletas/u);
    assert.equal(selectNarrativeNeuralSequenceEngineForDocument([result.engine],"es","es-ES"),undefined);
    assert.equal(result.report.encoderUpdate.sequences,8);
    assert.ok(result.report.encoderUpdate.gradientNorm>0);
    assert.notEqual(result.report.encoderUpdate.updatedEncoderModelVersion,encoder.encoderModelVersion);
    const gradientFromUpdate=-8*(after.recurrentBias[0]-before.recurrentBias[0])/0.00001;
    assert.ok(Math.abs(gradientFromUpdate-finiteDifference)<0.002+Math.abs(finiteDifference)*0.05,
      "BPTT recurrent-bias gradient must match finite differences");
    assert.ok(before.inputWeights.some((row,i)=>row.some((value,j)=>value!==after.inputWeights[i][j]))||
      before.recurrentWeights.some((row,i)=>row.some((value,j)=>value!==after.recurrentWeights[i][j]))||
      before.recurrentBias.some((value,i)=>value!==after.recurrentBias[i]));
    assert.throws(()=>retrieval.retrieve({...groups[0],encoderModelVersion:result.engine.encoderModelVersion}),
      /checkpoint recurrente entrenado/u);
    assert.throws(()=>trainNarrativeMemoryEncoderFromRetrieval(encoder,retrieval,
      [{...groups[0],split:"test"}],[sequences[0]],{allowSyntheticTestData:true}),
      /split=train/u);
    const mismatched=sequences.map((sequence,index)=>index===0?{
      ...sequence,segments:sequence.segments.map((segment,segmentIndex)=>segmentIndex===0
        ?{...segment,text:"Mara nunca encontró la llave."}:segment)
    }:sequence);
    assert.throws(()=>trainNarrativeMemoryEncoderFromRetrieval(encoder,retrieval,groups,mismatched,
      {allowSyntheticTestData:true}),/no coincide exactamente/u);
    assert.throws(()=>trainNarrativeMemoryEncoderFromRetrieval(encoder,retrieval,
      [{...groups[0],sourceSequenceHash:undefined},...groups.slice(1)],sequences,
      {allowSyntheticTestData:true}),/huella de la secuencia fuente original/u);
  }
});


test("rebuilds retrieval vectors and the retrieval head strictly train→calibration→test",()=>{
  const encoderExamples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
    {id:"rebuild-encoder-a-"+task,task,text:"Mara protegió la llave secreta en la casa antigua.",label:"class-a",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"rebuild-encoder",workId:"rebuild-encoder-work-a-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
    {id:"rebuild-encoder-b-"+task,task,text:"Luis escondió la caja de herramientas en el patio.",label:"class-b",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"rebuild-encoder",workId:"rebuild-encoder-work-b-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  const encoder=NarrativeNeuralSequenceEngine.train(encoderExamples,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:2,seed:77123
  });
  const requests=(split,count,prefix)=>Array.from({length:count},(_,index)=>{
    const id=prefix+"-"+index,workId="rebuild-work-"+id;
    return {
      queryId:"rebuild-query-"+id,workId,sourceId:"rebuild-source-v1",
      language:"es",variant:"es-ES",continuityId:workId,querySequenceIndex:2,
      queryText:"¿Quién protegió la llave secreta?",
      queryEvidenceId:"rebuild-question-evidence-"+id,split,origin:"synthetic-test",
      annotation:{status:"synthetic-fixture",queryEvidenceId:"rebuild-question-evidence-"+id,reviewerReferences:[]},
      precedingFragments:[
        {fragmentId:"rebuild-key-"+id,text:"Mara protegió la llave secreta en la casa antigua.",sequenceIndex:0,
          evidenceId:"rebuild-key-evidence-"+id,candidate:true,answer:true},
        {fragmentId:"rebuild-box-"+id,text:"Luis escondió la caja de herramientas en el patio.",sequenceIndex:1,
          evidenceId:"rebuild-box-evidence-"+id,candidate:true,answer:false}
      ]
    };
  });
  const result=rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(encoder,{
    train:requests("train",16,"train"),
    calibration:requests("calibration",4,"cal"),
    test:requests("test",4,"test")
  },{
    retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:160,learningRate:0.08,seed:77124}
  });
  assert.equal(result.report.encoderModelVersion,encoder.encoderModelVersion);
  assert.equal(result.report.trainQueries,16);
  assert.equal(result.report.calibrationQueries,4);
  assert.equal(result.report.testQueries,4);
  assert.equal(result.engine.exportArtifact().encoderModelVersion,encoder.encoderModelVersion);
  assert.equal(result.engine.exportArtifact().training.queryGroups,16);
  assert.equal(result.engine.exportArtifact().calibrationWorkHashes.length,4);
  assert.equal(result.report.testMetrics.queries,4);
  assert.ok(Number.isFinite(result.report.testMetrics.negativeLogLikelihood));
  assert.equal(result.report.testMetricsByEvidenceDistance.length,1);
  assert.equal(result.report.testMetricsByEvidenceDistance[0].bucket,"1-4");
  assert.equal(result.report.testMetricsByEvidenceDistance[0].queries,4);
  assert.equal(result.report.testMetricsByEvidenceDistance[0].meanSequenceGap,2);
  assert.deepEqual(result.report.testMetricsByLanguageVariant.map(row=>({
    language:row.language,variant:row.variant,queries:row.queries
  })),[{language:"es",variant:"es-ES",queries:4}]);
  assert.ok(result.report.calibrationTemperature>0);
  const badSplits={
    train:[{...requests("train",1,"wrong")[0],split:"calibration"},...requests("train",7,"other")],
    calibration:requests("calibration",4,"bad-cal"),test:requests("test",4,"bad-test")
  };
  assert.throws(()=>rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(encoder,badSplits,{
    retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:20}
  }),/marcada como calibration/u);
  const trainOverlap=requests("train",8,"overlap-train");
  const calibrationOverlap=requests("calibration",4,"overlap-cal");
  trainOverlap[0].canonicalWorkId="same-reviewed-global-work";
  calibrationOverlap[0].canonicalWorkId="same-reviewed-global-work";
  assert.throws(()=>rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(encoder,{
    train:trainOverlap,calibration:calibrationOverlap,test:requests("test",4,"overlap-test")
  },{retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:20}}),
  /misma obra\/canonicalWorkId aparece/u);
  const trainDuplicateQuery=requests("train",8,"duplicate-query-train");
  const calibrationDuplicateQuery=requests("calibration",4,"duplicate-query-cal");
  calibrationDuplicateQuery[0].queryId=trainDuplicateQuery[0].queryId;
  assert.throws(()=>rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(encoder,{
    train:trainDuplicateQuery,calibration:calibrationDuplicateQuery,test:requests("test",4,"duplicate-query-test")
  },{retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:20}}),
  /queryId reutilizado/u);
  const mixedMetadataTrain=requests("train",8,"mixed-metadata-train");
  const mixedMetadataCalibration=requests("calibration",4,"mixed-metadata-cal");
  mixedMetadataTrain[0].canonicalWorkId="mixed-metadata-canonical-work";
  mixedMetadataCalibration[0].workId=mixedMetadataTrain[0].workId;
  assert.throws(()=>rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(encoder,{
    train:mixedMetadataTrain,calibration:mixedMetadataCalibration,test:requests("test",4,"mixed-metadata-test")
  },{retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:20}}),
  /misma obra\/canonicalWorkId aparece/u,
  "source-work alias must prevent leakage if canonicalWorkId is omitted from one split");
  assert.throws(()=>rebuildNarrativeMemoryRetrievalAfterEncoderUpdate(encoder,{
    train:[null,...requests("train",7,"null-train")],calibration:requests("calibration",4,"null-cal"),
    test:requests("test",4,"null-test")
  },{retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:20}}),
  /solicitud vacía o inválida/u);
});


test("completes the whole post-BPTT lifecycle with cross-task/retrieval work isolation",()=>{
  const makeTaskExample=(id,task,label,split,workId,origin="synthetic-test")=>({
    id,task,text:"Narración de prueba: "+task+" "+label+" en una secuencia temporal coherente.",
    label,language:"es",variant:"es-ES",annotation:{status:"synthetic-fixture"},
    provenance:{origin,sourceId:"post-update-task-fixture",workId,release:"1",licenseId:"project-fixture",
      rightsVerified:false,purpose:split==="train"?"training":split==="calibration"?"calibration":"evaluation",split}
  });
  const taskTrain=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
    makeTaskExample("post-train-a-"+task,task,"class-a","train","post-task-train-a-"+index),
    makeTaskExample("post-train-b-"+task,task,"class-b","train","post-task-train-b-"+index)
  ]);
  const taskCalibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:6},(_,index)=>makeTaskExample(
      "post-cal-a-"+task+"-"+index,task,"class-a","calibration","post-task-cal-a-"+task+"-"+index)),
    ...Array.from({length:2},(_,index)=>makeTaskExample(
      "post-cal-b-"+task+"-"+index,task,"class-b","calibration","post-task-cal-b-"+task+"-"+index))
  ]);
  const taskTest=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    makeTaskExample("post-test-a-"+task,task,"class-a","test","post-task-test-a-"+task),
    makeTaskExample("post-test-b-"+task,task,"class-b","test","post-task-test-b-"+task)
  ]);
  const baseEncoder=NarrativeNeuralSequenceEngine.train(taskTrain,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:2,seed:99231
  });
  const invalidated=NarrativeNeuralSequenceEngine.fromArtifact({
    ...baseEncoder.exportArtifact(),headCompatibility:"requires-retraining"
  });
  const makeRequests=(split,count)=>Array.from({length:count},(_,index)=>{
    const id="post-retrieval-"+split+"-"+index,workId="post-retrieval-work-"+split+"-"+index;
    return {
      queryId:"post-retrieval-query-"+split+"-"+index,workId,sourceId:"post-retrieval-source",
      language:"es",variant:"es-ES",continuityId:workId,querySequenceIndex:2,
      queryText:"¿Quién guardó el documento?",
      queryEvidenceId:"post-retrieval-query-evidence-"+split+"-"+index,
      split,origin:"synthetic-test",
      annotation:{status:"synthetic-fixture",queryEvidenceId:"post-retrieval-query-evidence-"+split+"-"+index,
        reviewerReferences:[]},
      precedingFragments:[
        {fragmentId:"post-doc-"+id,text:"Mara guardó el documento en el archivo.",sequenceIndex:0,
          evidenceId:"post-doc-evidence-"+id,candidate:true,answer:true},
        {fragmentId:"post-box-"+id,text:"Luis dejó la caja en el patio.",sequenceIndex:1,
          evidenceId:"post-box-evidence-"+id,candidate:true,answer:false}
      ]
    };
  });
  const retrievalSplits={
    train:makeRequests("train",16),
    calibration:makeRequests("calibration",4),
    test:makeRequests("test",4)
  };
  const leakingRetrieval={
    ...retrievalSplits,
    train:retrievalSplits.train.map((request,index)=>index===0
      ?{...request,sourceId:taskCalibration[0].provenance.sourceId,
        workId:taskCalibration[0].provenance.workId}:request)
  };
  assert.throws(()=>completeNarrativeNeuralPostEncoderUpdate(invalidated,{
    taskHeads:{train:taskTrain,calibration:taskCalibration,test:taskTest},
    retrieval:leakingRetrieval
  },{
    taskHeads:{allowSyntheticTestData:true,epochs:12,learningRate:0.03},
    retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:160,learningRate:0.08,seed:99232}
  }),/misma obra\/alias aparece/u);
  const result=completeNarrativeNeuralPostEncoderUpdate(invalidated,{
    taskHeads:{train:taskTrain,calibration:taskCalibration,test:taskTest},
    retrieval:retrievalSplits
  },{
    taskHeads:{allowSyntheticTestData:true,epochs:16,learningRate:0.03,gradientClipNorm:5},
    retrieval:{allowSyntheticTestData:true,hiddenSize:8,epochs:160,learningRate:0.08,seed:99233}
  });
  assert.equal(result.engine.exportArtifact().headCompatibility,"current");
  assert.equal(result.retrieval.exportArtifact().encoderModelVersion,result.engine.encoderModelVersion);
  assert.equal(result.report.taskHeadRetraining.examples,taskTrain.length);
  assert.ok(result.report.taskHeadRetraining.finalLoss<result.report.taskHeadRetraining.initialLoss);
  assert.equal(result.report.taskHeadTestMetrics.examples,taskTest.length);
  assert.equal(result.report.taskHeadTestMetrics.abstained,0);
  assert.equal(result.report.retrievalRebuild.trainQueries,16);
  assert.equal(result.report.retrievalRebuild.calibrationQueries,4);
  assert.equal(result.report.retrievalRebuild.testQueries,4);
  assert.equal(result.report.retrievalRebuild.testMetrics.queries,4);
});


test("measures raw no-answer detection independently from confidence-threshold abstention",()=>{
  const makeUnanswerable=(queryId,workId,split)=>({
    ...group(queryId,workId,0,split),
    answerable:false,
    candidates:group(queryId,workId,0,split).candidates.map(candidate=>({...candidate,answer:false}))
  });
  const trainNoAnswer=Array.from({length:16},(_,index)=>
    makeUnanswerable("no-answer-train-"+index,"no-answer-train-work-"+index,"train"));
  const calibrationNoAnswer=Array.from({length:4},(_,index)=>
    makeUnanswerable("no-answer-cal-"+index,"no-answer-cal-work-"+index,"calibration"));
  const testNoAnswer=Array.from({length:6},(_,index)=>
    makeUnanswerable("no-answer-test-"+index,"no-answer-test-work-"+index,"test"));
  const model=NarrativeMemoryRetrievalEngine.train(trainNoAnswer,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:240,learningRate:0.08,seed:99173
  }).withCalibrationWorks(calibrationNoAnswer);
  const raw=model.evaluate(testNoAnswer,"test");
  assert.equal(raw.noAnswerPredicted,6);
  assert.equal(raw.noAnswerCorrect,6);
  assert.equal(raw.noAnswerPrecision,1);
  assert.equal(raw.noAnswerRecall,1);
  const abstaining=model.evaluate(testNoAnswer,"test",1);
  assert.equal(abstaining.abstained,6);
  assert.equal(abstaining.coverage,0);
  assert.equal(abstaining.noAnswerPredicted,6);
  assert.equal(abstaining.noAnswerCorrect,6);
  assert.equal(abstaining.noAnswerPrecision,1);
  assert.equal(abstaining.noAnswerRecall,1);
  assert.equal(abstaining.noAnswerAccepted,0);
  assert.equal(abstaining.decisionAccuracy,0);
});


test("retrieval BPTT explicitly expands its full gradient horizon and persists it in the checkpoint",()=>{
  const encoderExamples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
    {id:"long-bptt-a-"+task,task,text:"Mara encontró la llave y la guardó cuidadosamente.",label:"class-a",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"long-bptt-encoder",workId:"long-bptt-work-a-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
    {id:"long-bptt-b-"+task,task,text:"Luis dejó la caja junto a la ventana abierta.",label:"class-b",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"long-bptt-encoder",workId:"long-bptt-work-b-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  const encoder=NarrativeNeuralSequenceEngine.train(encoderExamples,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:2,seed:91372
  });
  const gradientExample={
    split:"train",origin:"synthetic-test",annotationStatus:"synthetic-fixture",
    encoderModelVersion:encoder.encoderModelVersion,language:"es",variant:"es-ES",
    continuityId:"long-bptt-work",retrievalLoss:0.7,
    segments:[
      {text:Array.from({length:90},()=>"Mara").join(" ")},
      {text:"Luis preguntó dónde estaba la llave.",endStateGradient:[4,-3,2,-1,3,-2,1,-4]}
    ]
  };
  assert.throws(()=>encoder.applyTrainingStateGradients([gradientExample],{
    allowSyntheticTestData:true
  }),/supera el horizonte BPTT solicitado/u);
  assert.throws(()=>encoder.applyTrainingStateGradients([gradientExample],{
    allowSyntheticTestData:true,bpttTokens:2049
  }),/ampliar explícitamente el horizonte actual/u);
  const tuned=encoder.applyTrainingStateGradients([gradientExample],{
    allowSyntheticTestData:true,bpttTokens:128,learningRate:0.001,gradientClipNorm:0.01
  });
  const artifact=tuned.engine.exportArtifact();
  assert.ok(tuned.report.tokenSteps>64&&tuned.report.tokenSteps<=128);
  assert.equal(tuned.report.bpttTokens,128);
  assert.equal(artifact.bpttTokens,128);
  assert.equal(artifact.training.bpttTokens,128);
  assert.notEqual(tuned.report.updatedEncoderModelVersion,encoder.encoderModelVersion);
  assert.equal(artifact.headCompatibility,"requires-retraining");
  assert.equal(tuned.report.gradientClipped,true);
});

test("retrieval-driven encoder clipping is invariant to duplicated batch size",()=>{
  const examples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
    {id:"clip-batch-a-"+task,task,text:"Mara guardó la llave dentro del cajón.",label:"class-a",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"clip-batch-fixture",workId:"clip-batch-a-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
    {id:"clip-batch-b-"+task,task,text:"Luis dejó la caja junto a la ventana.",label:"class-b",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"clip-batch-fixture",workId:"clip-batch-b-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  const encoder=NarrativeNeuralSequenceEngine.train(examples,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:1,seed:99173
  });
  const gradientExample={
    split:"train",origin:"synthetic-test",annotationStatus:"synthetic-fixture",
    encoderModelVersion:encoder.encoderModelVersion,language:"es",variant:"es-ES",
    continuityId:"clip-batch-story",retrievalLoss:1.25,
    segments:[
      {text:"Mara guardó la llave dentro del cajón.",endStateGradient:[4,-3,2,-1,3,-2,1,-4]},
      {text:"Luis preguntó dónde estaba la llave.",endStateGradient:[-2,3,-4,1,-3,4,-1,2]}
    ]
  };
  const config={allowSyntheticTestData:true,learningRate:0.001,gradientClipNorm:0.01};
  const single=encoder.applyTrainingStateGradients([gradientExample],config);
  const repeated=encoder.applyTrainingStateGradients(Array.from({length:8},()=>gradientExample),config);
  assert.equal(single.report.gradientClipped,true);
  assert.equal(repeated.report.gradientClipped,true);
  assert.ok(Math.abs(single.report.gradientNorm-repeated.report.gradientNorm)<1e-12,
    "the reported norm must be the mean-batch gradient norm");
  const flatten=artifact=>[
    ...artifact.inputWeights.flat(),...artifact.recurrentWeights.flat(),
    ...artifact.recurrentBias,...artifact.recurrentCarryBias,
    ...artifact.recurrentCarryInputWeights.flat(),...artifact.recurrentCarryRecurrentWeights.flat()
  ];
  const a=flatten(single.engine.exportArtifact()),b=flatten(repeated.engine.exportArtifact());
  assert.equal(a.length,b.length);
  assert.ok(Math.max(...a.map((value,index)=>Math.abs(value-b[index])))<1e-12,
    "duplicating identical queries must not shrink the clipped optimizer update");
});


test("input- and state-conditioned retention gate gradients match finite differences",()=>{
  const encoderExamples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
    {id:"gate-fd-a-"+task,task,text:"Mara encontró la llave y la guardó cuidadosamente.",label:"class-a",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"gate-fd-encoder",workId:"gate-fd-work-a-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
    {id:"gate-fd-b-"+task,task,text:"Luis dejó la caja junto a la ventana abierta.",label:"class-b",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"gate-fd-encoder",workId:"gate-fd-work-b-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  const encoder=NarrativeNeuralSequenceEngine.train(encoderExamples,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:1,seed:20261213
  });
  const artifact=encoder.exportArtifact();
  const gradient=[0.2,-0.1,0.3,-0.2,0.15,-0.25,0.1,-0.05];
  const text="Mara guardó la llave y después salió de la casa.";
  const objective=(matrixName,row,column,delta)=>{
    const copy=JSON.parse(JSON.stringify(artifact));
    copy[matrixName][row][column]+=delta;
    const model=NarrativeNeuralSequenceEngine.fromArtifact(copy);
    const state=model.advanceMemory(text,"es","es-ES",undefined,"gate-fd-story");
    return state.hiddenState.reduce((sum,value,index)=>sum+value*gradient[index],0);
  };
  const example={split:"train",origin:"synthetic-test",annotationStatus:"synthetic-fixture",
    encoderModelVersion:encoder.encoderModelVersion,language:"es",variant:"es-ES",
    continuityId:"gate-fd-story",retrievalLoss:0.5,
    segments:[{text,endStateGradient:gradient}]};
  const learningRate=1e-5;
  const tuned=encoder.applyTrainingStateGradients([example],{
    allowSyntheticTestData:true,learningRate,gradientClipNorm:100
  });
  assert.equal(tuned.report.gradientClipped,false,"finite-difference check must use the unclipped gradient");
  const updated=tuned.engine.exportArtifact();
  assert.equal(updated.training.stateCarryGateDiagnostics,undefined,
    "retrieval updates must invalidate train-pass gate diagnostics tied to the previous encoder");
  const l2=matrix=>Math.sqrt(matrix.flat().reduce((sum,value)=>sum+value*value,0));
  assert.ok(Math.abs(updated.training.stateCarryGateInputWeightL2-l2(updated.recurrentCarryInputWeights))<1e-12);
  assert.ok(Math.abs(updated.training.stateCarryGateRecurrentWeightL2-l2(updated.recurrentCarryRecurrentWeights))<1e-12);
  const checks=["recurrentCarryInputWeights","recurrentCarryRecurrentWeights"];
  for(const name of checks){
    let selected={row:0,column:0,analytic:0};
    for(let row=0;row<artifact[name].length;row++)for(let column=0;column<artifact[name][row].length;column++){
      const analytic=(artifact[name][row][column]-updated[name][row][column])/learningRate;
      if(Math.abs(analytic)>Math.abs(selected.analytic))selected={row,column,analytic};
    }
    assert.ok(Math.abs(selected.analytic)>1e-8,name+" must receive a nonzero retrieval gradient");
    const epsilon=1e-4;
    const numeric=(objective(name,selected.row,selected.column,epsilon)-
      objective(name,selected.row,selected.column,-epsilon))/(2*epsilon);
    assert.ok(Math.abs(numeric-selected.analytic)<2e-4*Math.max(1,Math.abs(numeric)),
      name+" BPTT derivative must match finite differences; numeric="+numeric+", analytic="+selected.analytic);
  }
});

test("encodes an explicit learned boundary between consecutive narrative spans",()=>{
  const examples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap((task,index)=>[
    {id:"span-boundary-a-"+task,task,text:"Mara encontró la llave y la guardó cuidadosamente.",label:"class-a",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"span-boundary-fixture",workId:"span-boundary-a-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}},
    {id:"span-boundary-b-"+task,task,text:"Luis dejó la caja junto a la ventana abierta.",label:"class-b",language:"es",variant:"es-ES",
      provenance:{origin:"synthetic-test",sourceId:"span-boundary-fixture",workId:"span-boundary-b-"+index,release:"1",licenseId:"fixture",rightsVerified:false,purpose:"training",split:"train"}}
  ]);
  const encoder=NarrativeNeuralSequenceEngine.train(examples,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:2,seed:6132026
  });
  const continuityId="span-boundary-story";
  const first=encoder.advanceMemory("Mara encontró la llave y la guardó cuidadosamente.",
    "es","es-ES",undefined,continuityId);
  const segmented=encoder.advanceMemory("Luis dejó la caja junto a la ventana abierta.",
    "es","es-ES",first,continuityId);
  const flattened=encoder.advanceMemory(
    "Mara encontró la llave y la guardó cuidadosamente. Luis dejó la caja junto a la ventana abierta.",
    "es","es-ES",undefined,continuityId);
  assert.equal(segmented.chaptersSeen,2);
  assert.equal(flattened.chaptersSeen,1);
  assert.notDeepEqual(segmented.hiddenState,flattened.hiddenState,
    "span boundaries must contribute a structural recurrent signal, not collapse into whitespace concatenation");
});


test("learns query-conditioned temporal distance embeddings and propagates their exact query gradient",()=>{
  const model=NarrativeMemoryRetrievalEngine.train(train,{
    allowSyntheticTestData:true,hiddenSize:4,epochs:160,learningRate:0.08,seed:7781
  });
  const artifact=model.exportArtifact();
  assert.equal(artifact.version,"1.0.0");
  assert.equal(artifact.temporalDistanceWeights.length,9);
  assert.ok(artifact.temporalDistanceWeights.every(row=>row.length===4));
  assert.ok(artifact.temporalDistanceWeights.some(row=>row.some(value=>Math.abs(value)>1e-10)),
    "training must update at least one query-conditioned temporal bucket");
  const sample={...train[1],split:"train"};
  const gradient=model.differentiateTrainingGroup(sample);
  const goldId=sample.candidates.find(candidate=>candidate.answer).factId;
  const lossAt=queryState=>{
    const result=model.retrieve({...sample,queryState});
    const probability=result.ranked.find(candidate=>candidate.factId===goldId).probability;
    return -Math.log(Math.max(probability,1e-12));
  };
  const epsilon=1e-5;
  const plus=sample.queryState.slice(),minus=sample.queryState.slice();
  plus[0]+=epsilon;minus[0]-=epsilon;
  const numeric=(lossAt(plus)-lossAt(minus))/(2*epsilon);
  assert.ok(Math.abs(numeric-gradient.queryStateGradient[0])<1e-5,
    "analytic query gradient must include the temporal-distance contribution");
  const goldCandidate=sample.candidates.find(candidate=>candidate.answer);
  const factLoss=factState=>{
    const candidates=sample.candidates.map(candidate=>candidate.factId===goldCandidate.factId
      ?{...candidate,factState}:candidate);
    const probability=model.retrieve({...sample,candidates}).ranked
      .find(candidate=>candidate.factId===goldCandidate.factId).probability;
    return -Math.log(Math.max(probability,1e-12));
  };
  const factPlus=goldCandidate.factState.slice(),factMinus=goldCandidate.factState.slice();
  factPlus[0]+=epsilon;factMinus[0]-=epsilon;
  const numericFact=(factLoss(factPlus)-factLoss(factMinus))/(2*epsilon);
  const analyticFact=gradient.factStateGradients.find(item=>item.factId===goldCandidate.factId).gradient[0];
  assert.ok(Math.abs(numericFact-analyticFact)<1e-5,
    "analytic candidate-state gradient must match finite differences");
  const nearProbability=model.retrieve(sample).ranked.find(candidate=>candidate.factId===goldId).probability;
  const far={...sample,querySequenceIndex:260};
  const farProbability=model.retrieve(far).ranked.find(candidate=>candidate.factId===goldId).probability;
  assert.notEqual(farProbability,nearProbability,
    "retrieval scores must respond to evidence distance, not only to fact/query vectors");
  assert.deepEqual(NarrativeMemoryRetrievalEngine.fromArtifact(artifact).exportArtifact().temporalDistanceWeights,
    artifact.temporalDistanceWeights);
  assert.throws(()=>NarrativeMemoryRetrievalEngine.fromArtifact({...artifact,version:"0.9.0"}),
    /incompatible/u);
});
