import test from "node:test";
import assert from "node:assert/strict";
import { selectNarrativeNeuralRecallAwareThreshold } from "../dist/narrative-neural-sequence-engine.js";
import { countNarrativeContinuityExamplesWithPrior, orderNarrativeNeuralTrainingSpans, buildNarrativeNeuralBpttWindows } from "../dist/narrative-neural-sequence-engine.js";
import { buildNarrativeNeuralBpttWindows as buildBpttWindowsFromStatefulEntry } from "../dist/narrative-neural-stateful-sequence-engine.js";
import { correctClassWeightedProbabilities, NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS, NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE, NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT, NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO, sampleNarrativeSequenceTokens, sampleNarrativeContextTokens, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/index.js";

function example(id,task,label,split="train",workId=id){
  return {id,task,text:"La narración ordena personajes y acontecimientos: "+task+" "+label,
    label,language:"es",variant:"es-ES",
    provenance:{origin:"synthetic-test",sourceId:"sequence-fixture-v1",workId,release:"1.0.0",licenseId:"project-fixture",
      rightsVerified:false,purpose:split==="train"?"training":split==="calibration"?"calibration":"evaluation",split}};
}
function externalRightsFixture(textLicenseId="CC0-1.0"){
  const attributionRequired=textLicenseId!=="CC0-1.0"&&textLicenseId!=="public-domain";
  const layer=(name,licenseId,requiresAttribution=false)=>({
    layer:name,licenseId,evidenceUrl:"https://example.org/rights/"+name,
    permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},
    rightsReview:{status:"approved",reviewerReference:"fixture-reviewer-"+name,reviewedAt:"2026-12-07",
      method:"fixture layer review",jurisdiction:"Brazil",evidenceUrl:"https://example.org/review/"+name},
    attributionRequired:requiresAttribution,
    ...(requiresAttribution?{attributionText:"Author, title, source URL, "+textLicenseId}:{})
  });
  return {
    provider:"approved-source",title:"Licensed narrative work",authorOrRightsholder:"Example author",
    sourceUrl:"https://example.org/source",release:"1.0.0",retrievedAt:"2026-12-07T00:00:00Z",
    checksumSha256:"c".repeat(64),textLicenseId,annotationLicenseId:"project-owned-internal",
    jurisdiction:"Brazil",
    permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},
    privacyReview:{status:"approved",reviewerReference:"privacy-reviewer",reviewedAt:"2026-12-07",
      evidenceUrl:"https://example.org/privacy",method:"fixture privacy review"},
    retention:"private test only",accessControl:"restricted test workspace",
    attributionRequired,...(attributionRequired?{attributionText:"Author, title, source URL, "+textLicenseId}:{}),
    rightsLayers:[
      layer("text",textLicenseId,attributionRequired),
      layer("underlying-work","public-domain"),
      layer("transcription","CC0-1.0"),
      layer("annotation","project-owned-internal")
    ]
  };
}
function externalAnnotationFixture(){
  return {status:"source-annotation",method:"fixture annotation",reviewerReference:"fixture-annotator",
    reviewedAt:"2026-12-07",licenseId:"project-owned-internal",rightsVerified:true,
    rightsEvidenceUrl:"https://example.org/rights/annotations"};
}
const train=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
  example(task+"-a",task,"class-a"),example(task+"-b",task,"class-b")
]);
const holdout=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
  example("test-"+task+"-a",task,"class-a","test","holdout-work-a"),
  example("test-"+task+"-b",task,"class-b","test","holdout-work-b")
]);

test("trains, persists, resumes and uses lexical residual embeddings in recurrent inference",()=>{
  const config={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:2,seed:77201};
  const trained=NarrativeNeuralSequenceEngine.train(train,config);
  const artifact=trained.exportArtifact();
  assert.equal(artifact.lexicalEmbeddingBuckets.length,256);
  assert.ok(artifact.lexicalEmbeddingBuckets.some(row=>row.some(value=>Math.abs(value)>0)),
    "BPTT debe actualizar al menos un residuo léxico.");
  assert.ok(artifact.training.lexicalEmbeddingUpdatedBuckets>0);
  const restored=NarrativeNeuralSequenceEngine.fromArtifact(JSON.parse(JSON.stringify(artifact)));
  assert.equal(restored.memoryModelVersion,trained.memoryModelVersion);
  const text="Mara encontró la llave junto al río.";
  assert.deepEqual(restored.advanceMemory(text,"es","es-ES").hiddenState,
    trained.advanceMemory(text,"es","es-ES").hiddenState);
  const resumed=NarrativeNeuralSequenceEngine.train(train,{...config,initialArtifact:artifact,epochs:1,seed:77202});
  assert.ok(resumed.exportArtifact().lexicalEmbeddingBuckets.some(row=>row.some(value=>Math.abs(value)>0)));
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({...artifact,lexicalEmbeddingBuckets:[[1,2]]}),
    /Tabla de embeddings léxicos inválida/u);
});

test("undoes weighted-cross-entropy class-prior bias at inference", () => {
  const probabilities=correctClassWeightedProbabilities(
    ["signal-absent","signal-present"],[0,0],"memory",
    {"memory:signal-absent":1,"memory:signal-present":4}
  );
  assert.ok(Math.abs(probabilities[0]-0.8)<1e-12);
  assert.ok(Math.abs(probabilities[1]-0.2)<1e-12);
  assert.throws(()=>correctClassWeightedProbabilities(
    ["signal-absent","signal-present"],[0,0],"memory",
    {"memory:signal-absent":1}
  ),/Peso de clase ausente/u);
});

test("calibrates per-task decision thresholds from calibration only and stores them in checkpoint",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4477});
  const calibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:6},(_,index)=>example("cal-"+task+"-absent-"+index,task,"class-a","calibration","calibration-work-"+task+"-absent-"+index)),
    ...Array.from({length:2},(_,index)=>example("cal-"+task+"-present-"+index,task,"class-b","calibration","calibration-work-"+task+"-present-"+index))
  ]).map(x=>({...x,provenance:{...x.provenance,origin:"project-original"}}));
  const calibrated=model.calibrateDecisionThresholds(calibration);
  const thresholds=calibrated.exportArtifact().decisionThresholds;
  assert.equal(Object.keys(thresholds).length,8);
  for(const value of Object.values(thresholds)) assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
  assert.equal(model.exportArtifact().decisionThresholds,undefined);
  assert.notEqual(model.memoryModelVersion,calibrated.memoryModelVersion);
  // A restored prior checkpoint must be eligible for the same fresh
  // calibration protocol before it is compared with a newly trained candidate.
  const restoredBaseline=NarrativeNeuralSequenceEngine.fromArtifact(
    JSON.parse(JSON.stringify(model.exportArtifact()))
  );
  const recalibratedBaseline=restoredBaseline.calibrateDecisionThresholds(calibration);
  assert.deepEqual(recalibratedBaseline.exportArtifact().decisionThresholds,thresholds);
  assert.equal(recalibratedBaseline.evaluate(calibration,"calibration").examples,calibration.length);
  assert.throws(()=>model.calibrateDecisionThresholds(holdout),/calibration|Calibración|Fuga|Finalidad sintética|Partición/u);
});

test("reports prior-context truncation separately from current-span truncation",()=>{
  const ordered=train.map((item,index)=>({...item,
    provenance:{...item.provenance,workId:"ordered-test-story"},
    continuity:{continuityId:"ordered-test-story",sequenceIndex:0,sequenceOffset:index*100}
  }));
  const model=NarrativeNeuralSequenceEngine.train(ordered,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:441
  });
  const report=model.exportArtifact().training;
  assert.ok(report.totalPriorContextTokens>0);
  assert.ok(report.sampledPriorContextExamples>0);
  assert.ok(report.retainedPriorContextTokens<report.totalPriorContextTokens);
  assert.ok(report.sampledExamples>=report.sampledPriorContextExamples);
  assert.ok(report.averageTokenCoverage<1);
});

test("trains one original recurrent neural model with eight simultaneous task heads",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:3,seed:44});
  const artifact=model.exportArtifact();
  assert.equal(artifact.architecture,NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE);
  assert.equal(artifact.training.gradientClipNorm,1000);
  assert.equal(artifact.training.gradientClippedSteps,0);
  assert.equal(artifact.training.priorContextSamplingStrategy,"recent-tail-v1");
  assert.equal(Object.keys(artifact.heads).length,8);
  assert.equal(artifact.training.examplesSeen,16);
  assert.ok(artifact.training.tokenVectorCacheHits>0,"El lote reutiliza vectores de tokens repetidos.");
  assert.ok(artifact.training.tokenVectorCacheEntries>0);
  assert.ok(artifact.training.tokenVectorCacheEntries<=65536);
  assert.ok(Number.isFinite(artifact.training.finalTrainingLoss));
  assert.equal(artifact.training.recurrentStatePolicy,"zero-per-example-with-reconstructed-prefix");
  assert.equal(artifact.training.trainingAccuracyByTask.event.examples,2);
  assert.ok(model.predict("event","La reina abrió la puerta y salió.",0).confidence>0);
});
test("calibrates inverse-frequency class-loss exponent and rejects invalid values",()=>{
  const imbalanced=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:7},(_,index)=>example(task+"-absent-"+index,task,"signal-absent")),
    example(task+"-present",task,"signal-present")
  ]);
  const base={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4401};
  const mild=NarrativeNeuralSequenceEngine.train(imbalanced,{...base,classLossWeightExponent:0.5}).exportArtifact();
  const strong=NarrativeNeuralSequenceEngine.train(imbalanced,{...base,classLossWeightExponent:1}).exportArtifact();
  const maximum=NarrativeNeuralSequenceEngine.train(imbalanced,{...base,classLossWeightExponent:2}).exportArtifact();
  const taskSpecific=NarrativeNeuralSequenceEngine.train(imbalanced,{
    ...base,
    classLossWeightExponent:0.5,
    classLossWeightExponentByTask:{character:2,memory:2,causal:2,coherence:2}
  }).exportArtifact();
  assert.equal(mild.training.classLossWeightExponent,0.5);
  assert.equal(strong.training.classLossWeightExponent,1);
  assert.equal(maximum.training.classLossWeightExponent,2);
  assert.ok(strong.training.classLossWeights["event:signal-present"]>
    mild.training.classLossWeights["event:signal-present"]);
  assert.ok(maximum.training.classLossWeights["event:signal-present"]>
    strong.training.classLossWeights["event:signal-present"]);
  assert.equal(taskSpecific.training.classLossWeightExponentByTask.memory,2);
  assert.equal(taskSpecific.training.classLossWeightExponentByTask.causal,2);
  assert.equal(taskSpecific.training.classLossWeightExponentByTask.coherence,2);
  assert.equal(taskSpecific.training.classLossWeightExponentByTask.dialogue,0.5);
  assert.ok(taskSpecific.training.classLossWeights["memory:signal-present"]>
    mild.training.classLossWeights["memory:signal-present"]);
  assert.equal(taskSpecific.training.classLossWeights["dialogue:signal-present"],
    mild.training.classLossWeights["dialogue:signal-present"]);
  const majorityWeight=maximum.training.classLossWeights["event:signal-absent"];
  const minorityWeight=maximum.training.classLossWeights["event:signal-present"];
  assert.ok(minorityWeight/majorityWeight<=50+1e-9,
    "El exponente máximo conserva el límite de ponderación 50:1.");
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(imbalanced,{...base,classLossWeightExponent:-0.1}),
    /classLossWeightExponent/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(imbalanced,{...base,classLossWeightExponent:2.1}),
    /classLossWeightExponent/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(imbalanced,{
    ...base,classLossWeightExponentByTask:{unknown:1}
  }),/tarea no admitida/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(imbalanced,{
    ...base,classLossWeightExponentByTask:{memory:2.1}
  }),/entre 0 y 2/u);
});

test("evaluates holdout by task, language and variant without reusing training works",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:45});
  const metrics=model.evaluate(holdout);
  assert.equal(metrics.examples,16);
  assert.equal(metrics.byTask.event.examples,2);
  assert.equal(metrics.byLanguageVariant["es/es-ES"].examples,16);
  assert.equal(metrics.byTaskLanguageVariant["event/es/es-ES"].examples,2);
  assert.ok(Number.isFinite(metrics.byTaskLanguageVariant["event/es/es-ES"].macroF1));
  assert.ok(Number.isFinite(metrics.byTaskLanguageVariant["event/es/es-ES"].balancedAccuracy));
  assert.equal(metrics.byTaskLanguageVariant["event/es/es-ES"].byLabel["class-a"].support+
    metrics.byTaskLanguageVariant["event/es/es-ES"].byLabel["class-b"].support,2);
});

test("evaluates long holdout documents through the same recurrent memory path used at inference",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:2,seed:451});
  const longHoldout=holdout.map((item,index)=>({...item,text:Array.from({length:120},(_,token)=>
    token===119?item.label:"contexto-narrativo-"+index+"-"+token).join(" ")}));
  const expectedCorrect=longHoldout.filter(item=>{
    const state=model.advanceMemory(item.text,item.language,item.variant);
    return model.predictFromMemoryState(item.task,state,0).label===item.label;
  }).length;
  const metrics=model.evaluate(longHoldout);
  assert.equal(metrics.examples,longHoldout.length);
  assert.equal(metrics.correct,expectedCorrect);
});
const calibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
  example("cal-"+task+"-a",task,"class-a","calibration","calibration-work-a"),
  example("cal-"+task+"-b",task,"class-b","calibration","calibration-work-b")
].map(item=>({...item,provenance:{...item.provenance,origin:"project-original",licenseId:"project-created-internal",rightsVerified:true}})));
test("refuses to score holdout variants absent from the training checkpoint",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:47});
  const unsupported=holdout.map(item=>({...item,language:"en",variant:"en-US"}));
  assert.throws(()=>model.evaluate(unsupported),/variante no entrenada/u);
});

test("keeps validation calibration separate from training and final test",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:48});
  assert.equal(model.evaluate(calibration,"calibration").examples,16);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(calibration,{allowSyntheticTestData:true}),/Partición incorrecta/u);
});
test("processes full narrative text in ordered recurrent chunks rather than truncating at one window",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:52});
  const text=Array.from({length:80},(_,i)=>"Mara recordó la promesa y regresó al pueblo número "+i+".").join(" ");
  const state=model.advanceMemory(text,"es","es-ES");
  assert.ok(text.length>8*8);
  assert.ok(state.processedChunks>8);
  assert.equal(state.chaptersSeen,1);
});

test("recurrent memory processes every token instead of silently sampling long chapters",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5201});
  const tokenCount=20000;
  const text=Array.from({length:tokenCount},()=>"palabra").join(" ");
  const state=model.advanceMemory(text,"es","es-ES");
  assert.equal(state.processedChunks,Math.ceil((tokenCount+2)/8));
  assert.ok(state.processedChunks>2000);
});

test("predicts all eight narrative tasks from one shared recurrent chapter state",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5301
  });
  const chapter=Array.from({length:35},(_,index)=>"Mara recuerda la carta y el acontecimiento "+index+".").join(" ");
  const batch=model.predictAllForDocument(chapter,"es","es-ES",0);
  assert.deepEqual(Object.keys(batch.predictions).sort(),[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort());
  assert.equal(batch.memoryState.chaptersSeen,1);
  assert.ok(batch.memoryState.processedChunks>1);
  assert.equal(batch.memoryState.processedChunks,model.advanceMemory(chapter,"es","es-ES").processedChunks);
  const independent=model.advanceMemory(chapter,"es","es-ES");
  assert.deepEqual(batch.memoryState,independent);
  for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
    assert.deepEqual(batch.predictions[task],model.predictFromMemoryState(task,batch.memoryState,0));
  }
  assert.ok(Object.isFrozen(batch.predictions));
});

test("abstains consistently across all eight tasks for an untrained language-variant pair",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5302
  });
  const batch=model.predictAllForDocument("A complete chapter.","pt","pt-BR",0);
  assert.equal(batch.memoryState,undefined);
  for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
    assert.equal(batch.predictions[task].task,task);
    assert.equal(batch.predictions[task].abstained,true);
    assert.equal(batch.predictions[task].confidence,0);
    assert.equal(batch.predictions[task].label,"");
  }
});

test("requires exact training language and variant before inference",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:49});
  assert.equal(model.supportsLanguage("es"),true);
  assert.equal(model.supportsVariant("es-ES"),true);
  assert.equal(model.supportsVariant("es-MX"),false);
  assert.equal(model.supportsLanguageVariant("es","es-ES"),true);
  assert.equal(model.supportsLanguageVariant("es","pt-BR"),false);
  assert.equal(model.supportsLanguageVariant("pt","pt-BR"),false);
  assert.equal(model.predictForDocument("event","La reina abrió la puerta.","es","es-ES",0).abstained,false);
  assert.equal(model.predictForDocument("event","The queen opened the door.","en","en-US",0).abstained,true);
});
test("rejects corrupted recurrent memory counters before prediction",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5101});
  const state=model.createInitialMemoryState("es","es-ES");
  assert.throws(()=>model.predictFromMemoryState("memory",{...state,processedChunks:-1}),/Estado de memoria incompatible/u);
  assert.throws(()=>model.predictFromMemoryState("memory",{...state,processedChunks:0.5}),/Estado de memoria incompatible/u);
  assert.throws(()=>model.predictFromMemoryState("memory",{...state,chaptersSeen:-1}),/Estado de memoria incompatible/u);
});
test("incremental chapter processing matches one continuous stream without repeating language conditioning",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:2,seed:5102});
  const firstChapter="Mara encontró la carta y recordó la promesa.";
  const secondChapter="Al día siguiente regresó a la casa.";
  const continuous=model.advanceMemory(firstChapter+" "+secondChapter,"es","es-ES");
  const streamedFirst=model.advanceMemory(firstChapter,"es","es-ES");
  const streamedSecond=model.advanceMemory(secondChapter,"es","es-ES",streamedFirst);
  assert.deepEqual(streamedSecond.hiddenState,continuous.hiddenState);
  assert.equal(streamedSecond.processedChunks,continuous.processedChunks);
  assert.equal(streamedSecond.chaptersSeen,2);
  const initialized=model.createInitialMemoryState("es","es-ES");
  const initializedFirst=model.advanceMemory(firstChapter,"es","es-ES",initialized);
  const initializedSecond=model.advanceMemory(secondChapter,"es","es-ES",initializedFirst);
  assert.deepEqual(initializedSecond.hiddenState,continuous.hiddenState);
  assert.equal(initializedSecond.processedChunks,continuous.processedChunks);
});

test("carries recurrent memory state across chapters and rejects incompatible state",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:2,seed:51});
  const first=model.advanceMemory("Mara encontró la carta y recordó la promesa.","es","es-ES");
  const second=model.advanceMemory("Al día siguiente regresó a la casa.","es","es-ES",first);
  const fresh=model.advanceMemory("Al día siguiente regresó a la casa.","es","es-ES");
  assert.equal(first.chaptersSeen,1);
  assert.equal(second.chaptersSeen,2);
  assert.ok(second.processedChunks>first.processedChunks);
  assert.notDeepEqual(second.hiddenState,fresh.hiddenState);
  assert.throws(()=>model.advanceMemory("Otro capítulo.","es","es-MX",first),/no cubre/u);
  assert.throws(()=>model.predictFromMemoryState("event",{...second,modelVersion:"0.0.0"}),/incompatible/u);
});
test("does not infer cross-language coverage from independent language and variant sets",()=>{
  const portuguese=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    {...example("pt-"+task+"-a",task,"class-a"),language:"pt",variant:"pt-BR"},
    {...example("pt-"+task+"-b",task,"class-b"),language:"pt",variant:"pt-BR"}
  ]);
  const model=NarrativeNeuralSequenceEngine.train([...train,...portuguese],{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:551
  });
  assert.equal(model.supportsLanguage("es"),true);
  assert.equal(model.supportsVariant("pt-BR"),true);
  assert.equal(model.supportsLanguageVariant("es","es-ES"),true);
  assert.equal(model.supportsLanguageVariant("pt","pt-BR"),true);
  assert.equal(model.supportsLanguageVariant("es","pt-BR"),false);
  assert.equal(model.supportsLanguageVariant("pt","es-ES"),false);
  assert.equal(model.predictForDocument("event","Texto en español.","es","pt-BR",0).abstained,true);
  assert.throws(()=>model.createInitialMemoryState("es","pt-BR"),/par idioma\/variante/u);
  assert.throws(()=>model.advanceMemory("Texto de prueba.","es","pt-BR"),/par idioma\/variante/u);
  const corrupted=JSON.parse(JSON.stringify(model.exportArtifact()));
  corrupted.training.languageVariants.push("es/pt-BR");
  corrupted.training.languageVariants.sort();
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(corrupted),/Par idioma\/variante/u);
});

test("routes only admitted project-owned models by exact language and variant",()=>{
  const projectExamples=[...train,...NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    {...example("project-es-"+task+"-a",task,"class-a"),language:"es",variant:"es-ES"},
    {...example("project-es-"+task+"-b",task,"class-b"),language:"es",variant:"es-ES"}
  ])];
  const project=NarrativeNeuralSequenceEngine.train(projectExamples,{allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:54});
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project],"es","es-ES"),project);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project],"es","es-MX"),undefined);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project],"en","en"),undefined);
});

test("rejects work-level leakage across train and test",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:46});
  const leaked=example("leaked","event","class-a","test",train[0].provenance.workId);
  assert.throws(()=>model.evaluate([leaked]),/Fuga train\/test por obra/u);
});
test("round-trips a private recurrent checkpoint and rejects corrupted weights",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:47});
  const artifact=JSON.parse(JSON.stringify(model.exportArtifact()));
  const restored=NarrativeNeuralSequenceEngine.fromArtifact(artifact);
  assert.deepEqual(restored.predict("memory","Mara recordó la promesa.",0),model.predict("memory","Mara recordó la promesa.",0));
  artifact.recurrentWeights=[[NaN]];
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(artifact),/Pesos recurrentes inválidos/u);
  const extreme=JSON.parse(JSON.stringify(model.exportArtifact()));
  extreme.heads.event.bias[0]=1e308;
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(extreme),/cabeza neuronal secuencial inválida/iu);
  const extremeInput=JSON.parse(JSON.stringify(model.exportArtifact()));
  extremeInput.inputWeights[0][0]=1e7;
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(extremeInput),/Pesos de entrada inválidos/u);
});
test("rejects checkpoints that omit a narrative head or contain non-canonical labels",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:16,epochs:1,seed:4811
  });
  const missingHead=JSON.parse(JSON.stringify(model.exportArtifact()));
  delete missingHead.heads.causal;
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(missingHead),/exactamente las ocho cabezas/u);
  const unsortedLabels=JSON.parse(JSON.stringify(model.exportArtifact()));
  unsortedLabels.heads.event.labels.reverse();
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(unsortedLabels),/cabeza neuronal secuencial inválida/iu);
});

test("refuses incomplete task coverage and external data without rights evidence",()=>{
  const incomplete=Array.from({length:16},(_,index)=>example("incomplete-"+index,"character",index%2===0?"class-a":"class-b"));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(incomplete,{allowSyntheticTestData:true}),/Faltan tareas o clases/u);
  const invalid={...train[0],provenance:{...train[0].provenance,origin:"external-corpus",rightsVerified:false,licenseId:"unknown"}};
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([invalid,...train.slice(1)],{allowSyntheticTestData:true}),/bloquea corpus externos en entrenamiento, calibración y evaluación/u);
});

test("blocks external examples regardless of claimed license or rights metadata",()=>{
  const external={...train[0],provenance:{...train[0].provenance,origin:"external-corpus",
    sourceId:"fixture-only",licenseId:"CC0-1.0",rightsVerified:true,
    rightsEvidenceUrl:"https://example.org/rights",purpose:"training",split:"train"}};
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([external,...train.slice(1)],
    {allowSyntheticTestData:true}),/bloquea corpus externos en entrenamiento, calibración y evaluación/u);
});

test("blocks external corpus at calibration and evaluation entry points too",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:551
  });
  const externalCalibration={...calibration[0],provenance:{...calibration[0].provenance,
    origin:"external-corpus",licenseId:"CC0-1.0",rightsVerified:true,
    rightsEvidenceUrl:"https://example.org/rights"}};
  const externalEvaluation={...holdout[0],provenance:{...holdout[0].provenance,
    origin:"external-corpus",licenseId:"CC0-1.0",rightsVerified:true,
    rightsEvidenceUrl:"https://example.org/rights"}};
  assert.throws(()=>model.calibrateDecisionThresholds([externalCalibration]),
    /bloquea corpus externos en entrenamiento, calibración y evaluación/u);
  assert.throws(()=>model.evaluate([externalEvaluation]),
    /bloquea corpus externos en entrenamiento, calibración y evaluación/u);
});

test("samples tokens across the beginning, middle and end of long narrative documents",()=>{
  const text=Array.from({length:200},(_,i)=>"token"+i).join(" ");
  const sampled=sampleNarrativeSequenceTokens(text,8);
  assert.equal(sampled.length,8);
  assert.equal(sampled[0],"token0");
  assert.equal(sampled.at(-1),"token199");
  assert.ok(sampled.some(token=>{const n=Number(token.slice(5));return n>=70&&n<=130;}));
});

test("balances shared recurrent gradients across unevenly represented narrative tasks",()=>{
  const imbalanced=[...train,...Array.from({length:6},(_,index)=>
    example("extra-character-"+index,"character",index%2===0?"class-a":"class-b"))];
  const model=NarrativeNeuralSequenceEngine.train(imbalanced,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:5512
  });
  const weights=model.exportArtifact().training.taskLossWeights;
  assert.equal(Object.keys(weights).length,8);
  assert.ok(weights.character<weights.event);
  const weightedMean=Object.entries(weights).reduce((sum,[task,weight])=>
    sum+model.exportArtifact().training.taskCounts[task]*weight,0)/imbalanced.length;
  assert.ok(Math.abs(weightedMean-1)<1e-12);
});


test("binds persistent narrative memory to the exact trained checkpoint, not only its semantic version",()=>{
  const first=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:6101});
  const second=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:6102});
  const state=first.advanceMemory("Mara recordó la promesa.","es","es-ES");
  assert.notEqual(first.memoryModelVersion,second.memoryModelVersion);
  assert.throws(()=>second.advanceMemory("Mara volvió a casa.","es","es-ES",state),/no corresponde a este modelo/u);
  assert.throws(()=>second.predictFromMemoryState("memory",state),/incompatible con el checkpoint/u);
});


test("rejects forged or numerically impossible persistent recurrent memory states",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:6103
  });
  const state=model.advanceMemory("Mara recordó la promesa.","es","es-ES");
  const outOfRange={...state,hiddenState:state.hiddenState.map((value,index)=>index===0?1.001:value)};
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",outOfRange),
    /no corresponde a este modelo/u);
  assert.throws(()=>model.predictFromMemoryState("memory",outOfRange),
    /incompatible con el checkpoint/u);
  const inconsistentCounters={...state,processedChunks:0,chaptersSeen:2};
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",inconsistentCounters),
    /no corresponde a este modelo/u);
  assert.throws(()=>model.predictFromMemoryState("unknown-task",state),
    /incompatible con el checkpoint/u);
});

test("trains BPTT with ordered prior narrative fragments and isolates each work",()=>{
  const orderedTrain=train.map((row,index)=>{
    const continuityId=index%2===0?"story-train-a":"story-train-b";
    return {...row,provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex:Math.floor(index/2)}};
  });
  const model=NarrativeNeuralSequenceEngine.train(orderedTrain,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301207
  });
  const report=model.exportArtifact().training;
  assert.equal(report.continuityGroups,2);
  assert.equal(report.continuityExamples,16);
  assert.equal(report.continuityExamplesWithPrior,14,
    "Los dos primeros spans, uno por obra, no tienen contexto previo.");
  assert.equal(report.maximumContinuityDepth,8);
  const orderedHoldout=holdout.map((row,index)=>{
    const continuityId=index%2===0?"story-test-a":"story-test-b";
    return {...row,provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex:Math.floor(index/2)}};
  });
  const metrics=model.evaluate(orderedHoldout);
  assert.equal(metrics.examples,16);
  assert.equal(metrics.byTask.coherence.examples,2);
});

test("rejects continuity metadata that attempts to join a different source work",()=>{
  const malformed=train.map((row,index)=>index===0?{
    ...row,continuity:{continuityId:"different-story",sequenceIndex:0}
  }:row);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(malformed,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301208
  }),/continuidad narrativa/u);
});


test("rejects distinct narrative spans that claim the same explicit source offset",()=>{
  const colliding=train.map((row,index)=>({...row,
    provenance:{...row.provenance,workId:"colliding-source-offsets"},
    continuity:{continuityId:"colliding-source-offsets",sequenceIndex:0,
      sequenceSpanId:"source-span-"+index,sequenceOffset:index===0?0:index===1?0:index}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(colliding,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301216
  }),/Dos spans narrativos distintos no pueden compartir el mismo sequenceOffset/u);
});

test("rejects mixed explicit and implicit source offsets within one narrative chapter",()=>{
  const ambiguous=train.map((row,index)=>({
    ...row,
    provenance:{...row.provenance,workId:"mixed-offset-story"},
    continuity:{
      continuityId:"mixed-offset-story",
      sequenceIndex:0,
      ...(index===0?{sequenceOffset:0}:{})
    }
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(ambiguous,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301209
  }),/no puede mezclar spans con y sin sequenceOffset/u);
});

test("groups multiple evidence spans from one chapter into the same recurrent context",()=>{
  const chapterGrouped=train.map((row,index)=>{
    const continuityId=index%2===0?"story-chapter-a":"story-chapter-b";
    return {...row,provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex:Math.floor(index/2)%2}};
  });
  const model=NarrativeNeuralSequenceEngine.train(chapterGrouped,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301211
  });
  assert.equal(model.exportArtifact().training.continuityGroups,2);
  assert.equal(model.exportArtifact().training.continuityExamples,16);
  assert.equal(model.exportArtifact().training.maximumContinuityDepth,8,
    "El contexto incluye los capítulos anteriores y los spans anteriores del capítulo actual.");
});


test("unfolds same-chapter spans strictly by source offset without future-span leakage",()=>{
  const orderedTrain=train.map((row,index)=>({
    ...row,
    provenance:{...row.provenance,workId:"single-train-story"},
    continuity:{continuityId:"single-train-story",sequenceIndex:0,sequenceOffset:index}
  }));
  const orderedHoldout=holdout.map((row,index)=>({
    ...row,
    provenance:{...row.provenance,workId:"single-holdout-story"},
    continuity:{continuityId:"single-holdout-story",sequenceIndex:0,sequenceOffset:index}
  }));
  const model=NarrativeNeuralSequenceEngine.train(orderedTrain,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301211
  });
  const report=model.exportArtifact().training;
  assert.equal(report.continuityGroups,1);
  assert.equal(report.continuityExamples,16);
  assert.equal(report.maximumContinuityDepth,16);
  assert.equal(report.meanContinuityDepth,8.5);
  assert.equal(model.evaluate(orderedHoldout).examples,16);
});


test("retains repeated identical quotations with distinct source span identities",()=>{
  const repeated=train.map((row,index)=>({
    ...row,text:"Mara recordó la misma promesa.",
    provenance:{...row.provenance,workId:"repeated-quote-story"},
    continuity:{continuityId:"repeated-quote-story",sequenceIndex:0,sequenceSpanId:"span-"+index}
  }));
  const model=NarrativeNeuralSequenceEngine.train(repeated,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301212
  });
  const report=model.exportArtifact().training;
  assert.equal(report.maximumContinuityDepth,16);
  assert.equal(report.meanContinuityDepth,8.5);
});

test("conditions the shared recurrent state on exact language and variant tags",()=>{
  const multilingual=train.map((item,index)=>index===0?{...item,variant:"es-MX"}:item);
  const model=NarrativeNeuralSequenceEngine.train(multilingual,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:7301
  });
  assert.equal(model.supportsLanguageVariant("es","es-ES"),true);
  assert.equal(model.supportsLanguageVariant("es","es-MX"),true);
  const text="Mara recordó la promesa y regresó al pueblo.";
  const esEs=model.advanceMemory(text,"es","es-ES");
  const esMx=model.advanceMemory(text,"es","es-MX");
  assert.notDeepEqual(esEs.hiddenState,esMx.hiddenState);
});


test("keeps the current narrative span intact and fills the remaining window with recent context",()=>{
  const prior=Array.from({length:20},(_,index)=>"prior"+index).join(" ");
  const current="alpha beta gamma";
  const sampled=sampleNarrativeContextTokens(prior,current,8);
  assert.deepEqual(sampled,["prior15","prior16","prior17","prior18","prior19","alpha","beta","gamma"]);
});

test("preserves recent prior context while sampling a current narrative span larger than the window",()=>{
  const current=Array.from({length:200},(_,index)=>"target"+index).join(" ");
  const sampled=sampleNarrativeContextTokens("old context",current,8);
  assert.deepEqual(sampled,["old","context","target0","target40","target80","target119","target159","target199"]);
  assert.equal(sampled.length,8);
  assert.ok(sampled.slice(0,2).every(token=>token==="old"||token==="context"));
  assert.equal(sampled.at(-1),"target199");
});

test("samples distant and recent prior evidence without increasing the token budget",()=>{
  const prior=Array.from({length:20},(_,index)=>"prior"+index).join(" ");
  const sampled=sampleNarrativeContextTokens(prior,"alpha beta gamma",8,"und","global-plus-recent-v2");
  assert.deepEqual(sampled,["prior0","prior16","prior17","prior18","prior19","alpha","beta","gamma"]);
  assert.equal(sampled.length,8);
  assert.ok(sampled.includes("prior0"),"the oldest prior evidence remains represented");
  assert.ok(sampled.includes("prior19"),"the most recent prior evidence remains represented");
  assert.throws(()=>sampleNarrativeContextTokens(prior,"alpha beta",8,"und","unsupported-strategy"),
    /[Ee]strategia|muestreo inválido/u);
});

test("rejects empty current spans and invalid context windows",()=>{
  assert.throws(()=>sampleNarrativeContextTokens("prior text","   ",8),/Contexto o límite/u);
  assert.throws(()=>sampleNarrativeContextTokens("prior text","current text",1),/Contexto o límite/u);
});


test("reports per-task macro-F1, balanced accuracy and per-label confusion counts",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:7307
  });
  const metrics=model.evaluate(holdout);
  const event=metrics.byTask.event;
  assert.ok(Number.isFinite(event.macroF1)&&event.macroF1>=0&&event.macroF1<=1);
  assert.ok(Number.isFinite(event.balancedAccuracy)&&event.balancedAccuracy>=0&&event.balancedAccuracy<=1);
  assert.deepEqual(Object.keys(event.byLabel).sort(),["class-a","class-b"]);
  assert.equal(event.byLabel["class-a"].support+event.byLabel["class-b"].support,2);
  assert.equal(event.byLabel["class-a"].predicted+event.byLabel["class-b"].predicted,2);
  for(const value of Object.values(event.byLabel)){
    assert.ok(Number.isFinite(value.precision)&&value.precision>=0&&value.precision<=1);
    assert.ok(Number.isFinite(value.recall)&&value.recall>=0&&value.recall<=1);
    assert.ok(Number.isFinite(value.f1)&&value.f1>=0&&value.f1<=1);
  }
});


test("includes predicted-only classes in macro-F1 while balancing recall over gold classes",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:7308
  });
  const unseen=holdout.map(item=>item.task==="event"&&item.label==="class-a"
    ? {...item,label:"unseen-class"}:item);
  const metrics=model.evaluate(holdout);
  const event=model.evaluate(unseen).byTask.event;
  assert.equal(event.byLabel["unseen-class"].support,1);
  assert.equal(event.byLabel["unseen-class"].predicted,0);
  assert.equal(event.byLabel["unseen-class"].recall,0);
  assert.ok(Number.isFinite(event.macroF1)&&event.macroF1>=0&&event.macroF1<=1);
  assert.ok(Number.isFinite(event.balancedAccuracy)&&event.balancedAccuracy>=0&&event.balancedAccuracy<=1);
  const exactVariant=metrics.byTaskLanguageVariant["event/es/es-ES"];
  assert.equal(exactVariant.examples,2);
  assert.ok(Number.isFinite(exactVariant.macroF1)&&exactVariant.macroF1>=0&&exactVariant.macroF1<=1);
  assert.ok(Number.isFinite(exactVariant.balancedAccuracy)&&exactVariant.balancedAccuracy>=0&&exactVariant.balancedAccuracy<=1);
  assert.equal(exactVariant.byLabel["class-a"].support+exactVariant.byLabel["class-b"].support,2);
});

test("segments CJK, Japanese, Thai and Myanmar narratives with exact locale word boundaries",()=>{
  const cases=[
    {locale:"zh-Hans",text:"他走进房间，然后关上门。",expected:"走进"},
    {locale:"ja",text:"彼女は手紙を読み、静かに帰った。",expected:"手紙"},
    {locale:"th",text:"เขาเดินเข้าห้องแล้วปิดประตู",expected:"ประตู"},
    {locale:"my",text:"သူသည်အခန်းထဲဝင်ပြီးတံခါးကိုပိတ်လိုက်သည်။",expected:"တံခါး"}
  ];
  for(const item of cases){
    const tokens=sampleNarrativeSequenceTokens(item.text,64,item.locale);
    assert.ok(tokens.length>4,item.locale+" must not collapse a no-space narrative into one token");
    assert.ok(tokens.includes(item.expected),item.locale+" should preserve a locale-segmented lexical unit");
  }
});

test("reports actual locale-aware token coverage after reserving language and variant tokens",()=>{
  const cjkTrain=train.map((item,index)=>({
    ...item,
    text:"他走进房间，然后关上门。".repeat(8),
    language:"zh",
    variant:"zh-Hans",
    provenance:{...item.provenance,workId:"cjk-work-"+index}
  }));
  const model=NarrativeNeuralSequenceEngine.train(cjkTrain,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:32,epochs:1,seed:7401
  });
  const report=model.exportArtifact().training;
  assert.equal(report.sampledExamples,16);
  assert.ok(Math.abs(report.averageTokenCoverage-(30/64))<1e-12);
});

test("balances minority labels within each recurrent task without changing each task's mean loss scale",()=>{
  const imbalanced=[...train,...Array.from({length:14},(_,index)=>({
    ...train.find(item=>item.task==="event"&&item.label==="class-a"),
    id:"extra-event-majority-"+index,
    provenance:{...train.find(item=>item.task==="event"&&item.label==="class-a").provenance,
      workId:"extra-event-work-"+index}
  }))];
  const model=NarrativeNeuralSequenceEngine.train(imbalanced,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:16,epochs:2,seed:7403
  });
  const weights=model.exportArtifact().training.classLossWeights;
  const artifact=model.exportArtifact();
  assert.ok(weights["event:class-b"]>weights["event:class-a"]);
  assert.equal(artifact.training.classLossWeightExponent,NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT);
  assert.equal(artifact.training.classLossWeightMaxRatio,NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO);
  const counts=artifact.training.labelCounts;
  const ratio=weights["event:class-b"]/weights["event:class-a"];
  assert.ok(Math.abs(ratio-Math.pow(counts["event:class-a"]/counts["event:class-b"],NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT))<1e-10);
  for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
    const entries=Object.entries(weights).filter(([key])=>key.startsWith(task+":"));
    const weightedMean=entries.reduce((sum,[key,weight])=>{
      const label=key.slice(task.length+1);
      const count=model.exportArtifact().training.labelCounts[task+":"+label];
      return sum+count*weight;
    },0)/model.exportArtifact().training.taskCounts[task];
    assert.ok(Math.abs(weightedMean-1)<1e-12,task+" class weights must preserve mean task scale");
  }
});


test("caps extreme minority-class weights at 50:1 and preserves mean-one normalization",()=>{
  const majority=train.find(item=>item.task==="causal"&&item.label==="class-a");
  const imbalanced=[...train,...Array.from({length:80},(_,index)=>({
    ...majority,id:"extra-causal-majority-"+index,
    provenance:{...majority.provenance,workId:"extra-causal-work-"+index}
  }))];
  const model=NarrativeNeuralSequenceEngine.train(imbalanced,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:16,epochs:1,seed:7404
  });
  const artifact=model.exportArtifact();
  const weights=artifact.training.classLossWeights;
  const ratio=weights["causal:class-a"]/weights["causal:class-b"];
  assert.ok(ratio<=NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO+1e-10);
  assert.equal(artifact.training.classLossWeightMaxRatio,50);
  const counts=artifact.training.labelCounts;
  const mean=(counts["causal:class-a"]*weights["causal:class-a"]+
    counts["causal:class-b"]*weights["causal:class-b"])/artifact.training.taskCounts.causal;
  assert.ok(Math.abs(mean-1)<1e-12);
});


test("threads the exact locale through recurrent memory chunking",()=>{
  const cjkTrain=train.map((item,index)=>({
    ...item,text:"他走进房间然后关上门".repeat(4),language:"zh",variant:"zh-Hans",
    provenance:{...item.provenance,workId:"cjk-memory-work-"+index}
  }));
  const model=NarrativeNeuralSequenceEngine.train(cjkTrain,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1,seed:7402
  });
  const state=model.advanceMemory("他走进房间然后关上门".repeat(8),"zh","zh-Hans");
  assert.ok(state.processedChunks>1,"locale-aware segmentation must retain recurrent chunk boundaries");
});

test("uses Unicode property escapes in the deterministic fallback when Intl.Segmenter rejects a locale",()=>{
  const tokens=sampleNarrativeSequenceTokens("مرحبا بالعالم 你好世界",32,"not_a_valid_locale");
  assert.deepEqual(tokens,["مرحبا","بالعالم","你好世界"]);
});


test("restores DATA-77 original class priors when calibrating on enriched positive samples",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4481
  });
  const calibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:6},(_,index)=>example("prior-cal-"+task+"-absent-"+index,task,"class-a","calibration","prior-cal-absent-"+task+"-"+index)),
    ...Array.from({length:2},(_,index)=>example("prior-cal-"+task+"-present-"+index,task,"class-b","calibration","prior-cal-present-"+task+"-"+index))
  ]).map(x=>({...x,provenance:{...x.provenance,origin:"project-original"}}));
  const reference=train.map(x=>({...x,provenance:{...x.provenance,origin:"project-original"}}));
  const calibrated=model.calibrateDecisionThresholds(calibration,reference);
  assert.equal(Object.keys(calibrated.exportArtifact().decisionThresholds).length,8);
  assert.throws(()=>model.calibrateDecisionThresholds(calibration,train),/prevalencia.*DATA-77/u);
});


test("clips the complete BPTT gradient by one global norm and reports unclipped magnitudes",()=>{
  const clipped=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:3,seed:44991,
    gradientClipNorm:0.0001
  }).exportArtifact().training;
  assert.equal(clipped.gradientClipNorm,0.0001);
  assert.ok(clipped.gradientClippedSteps>0);
  assert.ok(clipped.maximumGradientNorm>clipped.gradientClipNorm);
  assert.ok(clipped.meanGradientNorm>0&&Number.isFinite(clipped.meanGradientNorm));
  assert.ok(Number.isFinite(clipped.finalTrainingLoss));
  assert.ok(clipped.gradientClippedSteps<=clipped.examplesSeen*clipped.epochs);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,gradientClipNorm:0
  }),/gradientClipNorm/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,gradientClipNorm:1001
  }),/gradientClipNorm/u);
});


test("continues BPTT training from a validated previous neural checkpoint",()=>{
  const config={allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:8844};
  const first=NarrativeNeuralSequenceEngine.train(train,config);
  const previous=first.exportArtifact();
  const resumed=NarrativeNeuralSequenceEngine.train(train,{...config,initialArtifact:previous});
  const next=resumed.exportArtifact();
  assert.equal(next.architecture,previous.architecture);
  assert.deepEqual(Object.keys(next.heads).sort(),Object.keys(previous.heads).sort());
  assert.notDeepEqual(next.inputWeights,previous.inputWeights,
    "La segunda ejecución debe actualizar los pesos existentes, no reinicializarlos.");
  assert.notEqual(resumed.memoryModelVersion,first.memoryModelVersion);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(train,{
    ...config,tokenSize:32,initialArtifact:previous
  }),/dimensiones incompatibles/u);
});
test("counts prior context for stable spans and shared task annotations",()=>{
  const spans=Array.from({length:4},(_,index)=>[0,1].map(taskIndex=>({
    ...train[(index*2+taskIndex)%train.length],
    id:"span-"+index+"-task-"+taskIndex,
    text:"Repeated source line "+(index%2),
    provenance:{...train[0].provenance,workId:"stable-span-count-story"},
    continuity:{continuityId:"stable-span-count-story",sequenceIndex:0,
      sequenceSpanId:"source-span-"+index}
  }))).flat();
  assert.equal(countNarrativeContinuityExamplesWithPrior(spans),6,
    "Ambas anotaciones de cada span posterior deben ver el mismo historial anterior.");
});

test("includes earlier insertion-ordered spans from the same chapter when source offsets are absent",()=>{
  const ordered=train.map((item,index)=>({...item,
    text:"Fragmento narrativo único "+index+" "+item.text,
    provenance:{...item.provenance,workId:"implicit-order-story"},
    continuity:{continuityId:"implicit-order-story",sequenceIndex:0}
  }));
  const model=NarrativeNeuralSequenceEngine.train(ordered,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:442
  });
  const report=model.exportArtifact().training;
  assert.equal(report.continuityExamples,ordered.length);
  assert.equal(report.maximumContinuityDepth,ordered.length,
    "El último span debe recibir como contexto todos los spans anteriores del capítulo.");
  assert.ok(report.totalPriorContextTokens>0,
    "Los spans sin offsets explícitos también deben aportar contexto narrativo previo.");
});

test("rejects one stable source span identity assigned to different text",()=>{
  const conflicting=train.map((row,index)=>({...row,
    provenance:{...row.provenance,workId:"conflicting-span-identity"},
    continuity:{continuityId:"conflicting-span-identity",sequenceIndex:0,
      sequenceSpanId:"same-source-span"}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(conflicting,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301215
  }),/identidad de span u offset de origen/u);
});

test("rejects empty or whitespace-padded source span identities",()=>{
  for(const sequenceSpanId of [""," span-1","span-1 "]) {
    const malformed=train.map((row,index)=>({...row,
      provenance:{...row.provenance,workId:"invalid-span-identity"},
      continuity:{continuityId:"invalid-span-identity",sequenceIndex:0,
        sequenceSpanId:index===0?sequenceSpanId:"valid-span-"+index}
    }));
    assert.throws(()=>NarrativeNeuralSequenceEngine.train(malformed,{
      allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301213
    }),/continuidad narrativa/u);
  }
});
test("shares one source span across multiple task annotations without duplicating narrative depth",()=>{
  const annotated=train.map((row,index)=>{
    const span=Math.floor(index/2);
    return {...row,text:"Source span "+span,
      provenance:{...row.provenance,workId:"multihead-span-story"},
      continuity:{continuityId:"multihead-span-story",sequenceIndex:0,
        sequenceSpanId:"source-span-"+span}
    };
  });
  const model=NarrativeNeuralSequenceEngine.train(annotated,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301214
  });
  const report=model.exportArtifact().training;
  assert.equal(report.continuityExamples,annotated.length);
  assert.equal(report.maximumContinuityDepth,8,
    "Dos anotaciones del mismo span no deben crear dos posiciones narrativas.");
});


test("orders source spans deterministically and keeps multitask annotations on one span",()=>{
  const make=(source,index,spanId,offset,text)=>({
    ...source,text,
    provenance:{...source.provenance,workId:"ordered-source-work"},
    continuity:{continuityId:"ordered-source-work",sequenceIndex:index,sequenceOffset:offset,sequenceSpanId:spanId}
  });
  const firstA=make(train[0],0,"span-a",10,"Mara encuentra la llave.");
  const firstB=make(train[1],0,"span-a",10,"Mara encuentra la llave.");
  const second=make(train[2],0,"span-b",40,"La puerta se abre.");
  const nextChapter=make(train[3],1,"span-c",0,"Mara entra en la habitación.");
  const plan=orderNarrativeNeuralTrainingSpans([nextChapter,second,firstB,firstA]);
  assert.deepEqual(plan.map(span=>[span.sequenceIndex,span.sequenceOffset,span.sequenceSpanId]),
    [[0,10,"span-a"],[0,40,"span-b"],[1,0,"span-c"]]);
  assert.equal(plan[0].examples.length,2,"Las anotaciones multitarea del mismo span deben compartir una unidad fuente.");
  assert.deepEqual(plan[0].examples.map(item=>item.task),
    [...plan[0].examples].map(item=>item.task).sort((a,b)=>
      NARRATIVE_NEURAL_SEQUENCE_TASKS.indexOf(a)-NARRATIVE_NEURAL_SEQUENCE_TASKS.indexOf(b)));
  assert.equal(plan[0].text,"Mara encuentra la llave.");
});

test("rejects ambiguous source ordering and cross-partition continuity",()=>{
  const make=(source,spanId,offset)=>({
    ...source,provenance:{...source.provenance,workId:"ambiguous-work"},
    continuity:{continuityId:"ambiguous-work",sequenceIndex:0,sequenceOffset:offset,sequenceSpanId:spanId}
  });
  assert.throws(()=>orderNarrativeNeuralTrainingSpans([
    make(train[0],"span-a",5),make(train[1],"span-b",5)
  ]),/compartir sequenceOffset/u);
  const implicit={...make(train[0],"span-a",5),continuity:{continuityId:"ambiguous-work",sequenceIndex:0,sequenceSpanId:"span-a"}};
  assert.throws(()=>orderNarrativeNeuralTrainingSpans([make(train[0],"span-a",5),implicit]),
    /mezclar spans/u);
  const testWork={...make(train[1],"span-b",10),
    provenance:{...make(train[1],"span-b",10).provenance,split:"test",purpose:"evaluation"}};
  assert.throws(()=>orderNarrativeNeuralTrainingSpans([make(train[0],"span-a",0),testWork]),
    /mezclar particiones/u);
});


test("creates bounded TBPTT windows without crossing source works or losing chapter order",()=>{
  const make=(source,workId,chapter,spanId,offset)=>({
    ...source,provenance:{...source.provenance,workId},
    continuity:{continuityId:workId,sequenceIndex:chapter,sequenceOffset:offset,sequenceSpanId:spanId}
  });
  const examples=[
    make(train[0],"work-a",1,"a-3",0),
    make(train[1],"work-a",0,"a-1",0),
    make(train[2],"work-a",0,"a-2",20),
    make(train[3],"work-a",1,"a-4",30),
    make(train[4],"work-b",0,"b-1",0)
  ];
  const windows=buildNarrativeNeuralBpttWindows(examples,2);
  assert.deepEqual(windows.map(window=>[window.continuityId,window.windowIndex,
    window.spans.map(span=>span.sequenceSpanId),window.startsSequence,window.endsSequence]),[
    ["work-a",0,["a-1","a-2"],true,false],
    ["work-a",1,["a-3","a-4"],false,true],
    ["work-b",0,["b-1"],true,true]
  ]);
  assert.ok(windows.every(window=>window.spans.length<=2));
});

test("requires source identity before a narrative span enters stateful BPTT windows",()=>{
  const ambiguous={
    ...train[0],
    provenance:{...train[0].provenance,workId:"ambiguous-bptt-work"},
    continuity:{continuityId:"ambiguous-bptt-work",sequenceIndex:0}
  };
  assert.throws(()=>buildNarrativeNeuralBpttWindows([ambiguous],2),/requiere sequenceSpanId/u);
  assert.throws(()=>buildNarrativeNeuralBpttWindows([train[0]],0),/tamaño de ventana/u);
});


test("does not confuse a real work identifier with an isolated-example marker",()=>{
  const ambiguous={
    ...train[0],
    provenance:{...train[0].provenance,workId:"independent:real-work"},
    continuity:{continuityId:"independent:real-work",sequenceIndex:0}
  };
  assert.throws(()=>buildNarrativeNeuralBpttWindows([ambiguous],2),/requiere sequenceSpanId/u);
});



test("executes stateful truncated BPTT across source-ordered spans and persists its training policy",()=>{
  const story=train.map((item,index)=>({
    ...item,
    text:"Narrative span "+index+" preserves a distinct event and character reference.",
    provenance:{...item.provenance,workId:"stateful-bptt-story"},
    continuity:{continuityId:"stateful-bptt-story",sequenceIndex:0,
      sequenceOffset:index*100,sequenceSpanId:"stateful-span-"+index}
  }));
  const config={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:2,seed:88201,
    statefulBpttWindowSpans:4};
  const trained=NarrativeNeuralSequenceEngine.train(story,config);
  const artifact=trained.exportArtifact();
  assert.equal(artifact.training.recurrentStatePolicy,"stateful-tbptt-between-spans");
  assert.equal(artifact.training.priorContextSamplingStrategy,"source-ordered-stateful-v1");
  assert.equal(artifact.training.languageConditioningPolicy,"once-per-continuity-sequence",
    "Los tokens de idioma/variante deben entrar una sola vez por obra, igual que en inferencia incremental.");
  assert.equal(artifact.training.statefulBpttWindowSpans,4);
  assert.equal(artifact.training.statefulBpttWindows,8,
    "Dos épocas deben optimizar cuatro ventanas ordenadas cada una.");
  assert.equal(artifact.training.examplesSeen,story.length);
  assert.ok(Number.isFinite(artifact.training.finalTrainingLoss));
  const restored=NarrativeNeuralSequenceEngine.fromArtifact(JSON.parse(JSON.stringify(artifact)));
  assert.equal(restored.exportArtifact().training.recurrentStatePolicy,"stateful-tbptt-between-spans");
  const repeated=NarrativeNeuralSequenceEngine.train(story,config).exportArtifact();
  assert.deepEqual(repeated.inputWeights,artifact.inputWeights,
    "La ruta stateful debe ser determinista con la misma semilla y el mismo orden de spans.");
  assert.deepEqual(repeated.recurrentWeights,artifact.recurrentWeights);
});


test("earlier source spans influence later-head updates inside one truncated-BPTT window",()=>{
  const makeStory=firstText=>train.map(item=>{
    const spanIndex=item.label==="class-a"?0:1;
    return {...item,
      text:spanIndex===0?firstText:"Río",
      provenance:{...item.provenance,workId:"stateful-gradient-story"},
      continuity:{continuityId:"stateful-gradient-story",sequenceIndex:0,
        sequenceOffset:spanIndex*100,sequenceSpanId:"gradient-span-"+spanIndex}
    };
  });
  const config={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:88203,
    statefulBpttWindowSpans:2};
  const first=NarrativeNeuralSequenceEngine.train(makeStory("Mara"),config).exportArtifact();
  const changed=NarrativeNeuralSequenceEngine.train(makeStory("Tormenta"),config).exportArtifact();
  assert.equal(first.training.statefulBpttWindows,1);
  assert.notDeepEqual(first.heads.event.weights,changed.heads.event.weights,
    "El estado del primer span debe influir en la actualización de la cabeza supervisada en el segundo span.");
});

test("calibration and test inference replay stateful models as ordered streaming spans",()=>{
  const story=train.map((item,index)=>({...item,text:"Training span "+index+" remembers an event and its cause.",
    provenance:{...item.provenance,workId:"streaming-train-story"},
    continuity:{continuityId:"streaming-train-story",sequenceIndex:0,
      sequenceOffset:index*100,sequenceSpanId:"streaming-train-span-"+index}}));
  const model=NarrativeNeuralSequenceEngine.train(story,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:88205,
    statefulBpttWindowSpans:4
  });
  const texts=["Mara remembered the brass key beside the archive.",
    "The next morning, she opened the cabinet because the letter explained the delay."];
  const examples=holdout.map(item=>{
    const sequenceIndex=item.label==="class-a"?0:1;
    return {...item,text:texts[sequenceIndex],
      provenance:{...item.provenance,workId:"streaming-evaluation-story"},
      continuity:{continuityId:"streaming-evaluation-story",sequenceIndex:0,
        sequenceOffset:sequenceIndex*100,sequenceSpanId:"streaming-eval-span-"+sequenceIndex}
    };
  });
  const actual=model.evaluate(examples,"test");
  let memoryState;
  const expected=new Map();
  for(let sequenceIndex=0;sequenceIndex<texts.length;sequenceIndex++){
    const result=model.predictAllForDocument(texts[sequenceIndex],"es","es-ES",0,memoryState);
    memoryState=result.memoryState;
    for(const item of examples.filter(example=>example.continuity.sequenceOffset===sequenceIndex*100))
      expected.set(item.id,result.predictions[item.task].label);
  }
  const expectedCorrect=examples.filter(item=>expected.get(item.id)===item.label).length;
  assert.equal(actual.correct,expectedCorrect,
    "La evaluación stateful debe coincidir con inferencia streaming real, no reconstruir prefijos reiniciando el estado.");
  const calibration=examples.map(item=>({...item,id:"cal-"+item.id,
    provenance:{...item.provenance,origin:"project-original",rightsVerified:true,
      licenseId:"project-created-internal",split:"calibration",purpose:"calibration"}}));
  const calibrated=model.calibrateDecisionThresholds(calibration);
  assert.equal(calibrated.evaluate(calibration,"calibration").examples,calibration.length);
});

test("ordered narrative spans preserve chapter order when offsets are chapter-local",()=>{
  const make=(chapter,offset,id)=>({
    id:"cross-chapter-"+chapter+"-"+id,task:"memory",text:"Source span "+chapter+" "+id,
    label:"signal-absent",language:"es",variant:"es-ES",
    continuity:{continuityId:"cross-chapter-work",sequenceIndex:chapter,sequenceOffset:offset,
      sequenceSpanId:"cross-chapter-span-"+chapter+"-"+id},
    provenance:{...train[0].provenance,workId:"cross-chapter-work",split:"train",purpose:"training"}
  });
  const ordered=orderNarrativeNeuralTrainingSpans([
    make(1,0,"b"),make(0,100,"a")
  ]);
  assert.deepEqual(ordered.map(span=>span.sequenceIndex),[0,1],
    "La posición de capítulo gobierna el orden entre capítulos; los offsets sólo ordenan spans dentro del capítulo.");
  assert.deepEqual(ordered.map(span=>span.sequenceOffset),[100,0]);
});

test("stateful TBPTT refuses a schedule without consecutive source-identified spans",()=>{
  const isolated=train.map((item,index)=>({...item,
    provenance:{...item.provenance,workId:"isolated-stateful-"+index}}));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(isolated,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:88202,
    statefulBpttWindowSpans:2
  }),/al menos dos spans narrativos consecutivos/u);
});


test("stateful trainer rejects span IDs without explicit source offsets",()=>{
  const unordered=train.map((item,index)=>({
    ...item,
    provenance:{...item.provenance,workId:"unordered-stateful-story"},
    continuity:{continuityId:"unordered-stateful-story",sequenceIndex:0,
      sequenceSpanId:"unordered-span-"+index}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(unordered,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:88204,
    statefulBpttWindowSpans:4
  }),/sequenceOffset explícito/u);
});

test("publishes the bounded BPTT planner through the stateful engine entry point",()=>{
  assert.equal(buildBpttWindowsFromStatefulEntry,buildNarrativeNeuralBpttWindows);
});

test("calibration finds rare-positive decision boundaries below a fixed probability grid",()=>{
  // Rare weak-positive tasks can have corrected posterior scores far below 0.01.
  // A coarse 0.01..0.99 grid would collapse this separable fixture to all-negative.
  const rows=[
    {probability:0.0001,positive:false},
    {probability:0.0002,positive:false},
    {probability:0.0010,positive:true},
    {probability:0.0020,positive:true}
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  assert.equal(threshold,0.0010);
  const predictions=rows.map(row=>row.probability>=threshold);
  assert.deepEqual(predictions,[false,false,true,true]);
});

test("incremental weighted threshold sweep matches exhaustive decision-boundary scoring",()=>{
  const fixtures=[
    [
      {probability:0.01,positive:true,weight:2},
      {probability:0.01,positive:false,weight:0.5},
      {probability:0.2,positive:true,weight:1.5},
      {probability:0.7,positive:false,weight:3},
      {probability:0.99,positive:true,weight:0.75}
    ],
    Array.from({length:73},(_,index)=>({
      probability:((index*37)%101)/100,
      positive:index%7===0||index%11===0,
      weight:0.25+((index*13)%9)/4
    }))
  ];
  const reference=rows=>{
    const thresholds=[...new Set([0,0.5,1,...rows.map(row=>row.probability)])].sort((a,b)=>a-b);
    let best={threshold:0.5,score:-1,f2:-1,balanced:-1,macroF1:-1,precision:-1};
    for(const threshold of thresholds){
      let tp=0,fp=0,tn=0,fn=0;
      for(const row of rows){
        const predicted=row.probability>=threshold,weight=row.weight??1;
        if(row.positive&&predicted)tp+=weight;
        else if(row.positive)fn+=weight;
        else if(predicted)fp+=weight;
        else tn+=weight;
      }
      const pp=tp+fp?tp/(tp+fp):0,rp=tp+fn?tp/(tp+fn):0;
      const pn=tn+fn?tn/(tn+fn):0,rn=tn+fp?tn/(tn+fp):0;
      const f1p=pp+rp?2*pp*rp/(pp+rp):0,f1n=pn+rn?2*pn*rn/(pn+rn):0;
      const f2=4*pp+rp?5*pp*rp/(4*pp+rp):0;
      const macro=(f1p+f1n)/2,balanced=(rp+rn)/2;
      const score=0.55*macro+0.35*balanced+0.10*f2;
      const better=score>best.score+1e-12||
        (Math.abs(score-best.score)<=1e-12&&macro>best.macroF1+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&balanced>best.balanced+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&Math.abs(balanced-best.balanced)<=1e-12&&f2>best.f2+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&Math.abs(balanced-best.balanced)<=1e-12&&Math.abs(f2-best.f2)<=1e-12&&pp>best.precision+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&Math.abs(balanced-best.balanced)<=1e-12&&Math.abs(f2-best.f2)<=1e-12&&Math.abs(pp-best.precision)<=1e-12&&Math.abs(threshold-0.5)<Math.abs(best.threshold-0.5));
      if(better)best={threshold,score,f2,balanced,macroF1:macro,precision:pp};
    }
    return best.threshold;
  };
  for(const rows of fixtures)assert.equal(
    selectNarrativeNeuralRecallAwareThreshold(rows),reference(rows)
  );
});

test("incremental threshold sweep remains equivalent across deterministic weighted distributions",()=>{
  let state=0x30c0ffee;
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/0x100000000;};
  const probabilities=[0.0001,0.001,0.01,0.05,0.1,0.25,0.5,0.75,0.9,0.99,0.9999];
  const reference=rows=>{
    const thresholds=[...new Set([0,0.5,1,...rows.map(row=>row.probability)])].sort((a,b)=>a-b);
    let best={threshold:0.5,score:-1,f2:-1,balanced:-1,macroF1:-1,precision:-1};
    for(const threshold of thresholds){
      let tp=0,fp=0,tn=0,fn=0;
      for(const row of rows){
        const predicted=row.probability>=threshold,weight=row.weight??1;
        if(row.positive&&predicted)tp+=weight;
        else if(row.positive)fn+=weight;
        else if(predicted)fp+=weight;
        else tn+=weight;
      }
      const pp=tp+fp?tp/(tp+fp):0,rp=tp+fn?tp/(tp+fn):0;
      const pn=tn+fn?tn/(tn+fn):0,rn=tn+fp?tn/(tn+fp):0;
      const f1p=pp+rp?2*pp*rp/(pp+rp):0,f1n=pn+rn?2*pn*rn/(pn+rn):0;
      const f2=4*pp+rp?5*pp*rp/(4*pp+rp):0;
      const macro=(f1p+f1n)/2,balanced=(rp+rn)/2;
      const score=0.55*macro+0.35*balanced+0.10*f2;
      const better=score>best.score+1e-12||
        (Math.abs(score-best.score)<=1e-12&&macro>best.macroF1+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&balanced>best.balanced+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&Math.abs(balanced-best.balanced)<=1e-12&&f2>best.f2+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&Math.abs(balanced-best.balanced)<=1e-12&&Math.abs(f2-best.f2)<=1e-12&&pp>best.precision+1e-12)||
        (Math.abs(score-best.score)<=1e-12&&Math.abs(macro-best.macroF1)<=1e-12&&Math.abs(balanced-best.balanced)<=1e-12&&Math.abs(f2-best.f2)<=1e-12&&Math.abs(pp-best.precision)<=1e-12&&Math.abs(threshold-0.5)<Math.abs(best.threshold-0.5));
      if(better)best={threshold,score,f2,balanced,macroF1:macro,precision:pp};
    }
    return best.threshold;
  };
  for(let fixture=0;fixture<96;fixture++){
    const rows=Array.from({length:12+Math.floor(random()*89)},()=>({
      probability:probabilities[Math.floor(random()*probabilities.length)],
      positive:random()<0.08+random()*0.55,
      weight:0.25+Math.floor(random()*16)/4
    }));
    if(!rows.some(row=>row.positive))rows[0].positive=true;
    if(!rows.some(row=>!row.positive))rows[0].positive=false;
    assert.equal(selectNarrativeNeuralRecallAwareThreshold(rows),reference(rows),
      "fixture "+fixture+" must preserve the exhaustive weighted threshold choice");
  }
});
