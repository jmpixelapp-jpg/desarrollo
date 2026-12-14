import test from "node:test";
import assert from "node:assert/strict";
import { correctClassWeightedProbabilities, NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS, NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE, NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT, NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO, NARRATIVE_NEURAL_SEQUENCE_VERSION, sampleNarrativeSequenceTokens, sampleNarrativeContextTokens, selectNarrativeNeuralSequenceEngineForDocument, encodeNarrativeMemoryQuery, estimateNarrativeNeuralMemorySpanCost, NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN } from "../dist/index.js";

function example(id,task,label,split="train",workId=id){
  return {id,task,text:"La narración ordena personajes y acontecimientos: "+task+" "+label,
    label,language:"es",variant:"es-ES",annotation:{status:"synthetic-fixture"},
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
  ]);
  assert.throws(()=>model.calibrateDecisionThresholds(calibration.filter(row=>row.task!=="event"),undefined,{allowSyntheticTestData:true}),
    /ejemplos positivos y negativos para la tarea event/u);
  assert.throws(()=>model.calibrateDecisionThresholds(calibration.filter(row=>
    row.task!=="event"||row.label==="class-a"),undefined,{allowSyntheticTestData:true}),
    /ejemplos positivos y negativos para la tarea event/u);
  const canonicalTrain=train.map((row,index)=>index===0?{
    ...row,provenance:{...row.provenance,canonicalWorkId:"canonical-task-work-aurora"}
  }:row);
  const canonicalModel=NarrativeNeuralSequenceEngine.train(canonicalTrain,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4478
  });
  const crossCatalogCalibration=calibration.map((row,index)=>index===0?{
    ...row,provenance:{...row.provenance,sourceId:"different-task-catalog",
      workId:"different-task-edition",canonicalWorkId:"canonical-task-work-aurora"}
  }:row);
  assert.throws(()=>canonicalModel.calibrateDecisionThresholds(crossCatalogCalibration,undefined,{allowSyntheticTestData:true}),
    /Fuga train\/calibration por obra/u);
  const omittedCanonicalCalibration=calibration.map((row,index)=>index===0?{
    ...row,provenance:{...row.provenance,sourceId:canonicalTrain[0].provenance.sourceId,
      workId:canonicalTrain[0].provenance.workId}
  }:row);
  assert.throws(()=>canonicalModel.calibrateDecisionThresholds(omittedCanonicalCalibration,undefined,{allowSyntheticTestData:true}),
    /Fuga train\/calibration por obra/u);
  const sourceScopedTrain=train.map((row,index)=>index<2?{
    ...row,provenance:{...row.provenance,sourceId:index===0?"local-catalog-A":"local-catalog-B",
      workId:"same-local-only-work-id"}
  }:row);
  const sourceScopedModel=NarrativeNeuralSequenceEngine.train(sourceScopedTrain,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4479
  });
  const unrelatedLocalIdCalibration=calibration.map((row,index)=>index===0?{
    ...row,provenance:{...row.provenance,sourceId:"local-catalog-C",workId:"same-local-only-work-id"}
  }:row);
  assert.doesNotThrow(()=>sourceScopedModel.calibrateDecisionThresholds(unrelatedLocalIdCalibration,undefined,{allowSyntheticTestData:true}),
    "the same local workId in a different source must not collide without a reviewed canonicalWorkId");
  const calibrated=model.calibrateDecisionThresholds(calibration,undefined,{allowSyntheticTestData:true});
  const thresholds=calibrated.exportArtifact().decisionThresholds;
  assert.equal(Object.keys(thresholds).length,8);
  for(const value of Object.values(thresholds)) assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
  assert.equal(calibrated.exportArtifact().decisionCalibrationWorkHashes.length,calibration.length);
  assert.equal(calibrated.evaluate(calibration,"calibration",{allowSyntheticTestData:true}).examples,calibration.length);
  assert.equal(calibrated.evaluate(holdout,"test").examples,holdout.length);
  const calibrationLeak=calibration.map((row,index)=>({...row,id:"calibration-leak-test-"+index,
    provenance:{...row.provenance,split:"test",purpose:"evaluation"}}));
  assert.throws(()=>calibrated.evaluate(calibrationLeak,"test"),/Fuga calibration\/test por obra/u);
  const replacementCalibration=calibration.map((row,index)=>({...row,
    provenance:{...row.provenance,workId:"replacement-calibration-work-"+index}}));
  assert.throws(()=>calibrated.calibrateDecisionThresholds(replacementCalibration,undefined,{allowSyntheticTestData:true}),
    /No se puede sustituir el conjunto de obras de calibración/u);
  const {decisionCalibrationWorkHashes:_legacyHashes,...legacyCalibratedArtifact}=calibrated.exportArtifact();
  const legacyCalibrated=NarrativeNeuralSequenceEngine.fromArtifact(legacyCalibratedArtifact);
  assert.equal(legacyCalibrated.exportArtifact().headCompatibility,"requires-calibration");
  assert.equal(legacyCalibrated.exportArtifact().decisionThresholds,undefined);
  assert.equal(model.exportArtifact().decisionThresholds,undefined);
  assert.notEqual(model.memoryModelVersion,calibrated.memoryModelVersion);
  assert.equal(model.encoderModelVersion,calibrated.encoderModelVersion,
    "threshold calibration must not change recurrent encoder vectors");
  assert.throws(()=>model.calibrateDecisionThresholds(holdout),/calibration|Calibración|Fuga|Finalidad sintética|Partición/u);
});

test("trains one original recurrent neural model with eight simultaneous task heads",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:3,seed:44});
  const artifact=model.exportArtifact();
  assert.equal(artifact.version,NARRATIVE_NEURAL_SEQUENCE_VERSION);
  assert.equal(artifact.recurrentCarryInputWeights.length,artifact.hiddenSize);
  assert.equal(artifact.recurrentCarryRecurrentWeights.length,artifact.hiddenSize);
  assert.ok(artifact.recurrentCarryInputWeights.every(row=>row.length===artifact.tokenSize));
  assert.ok(artifact.recurrentCarryRecurrentWeights.every(row=>row.length===artifact.hiddenSize));
  assert.equal(artifact.architecture,NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE);
  assert.equal(Object.keys(artifact.heads).length,8);
  assert.ok(artifact.trainingWorkHashes.every(value=>/^[0-9a-f]{64}$/u.test(value)));
  assert.equal(artifact.training.examplesSeen,16);
  assert.ok(Number.isFinite(artifact.training.finalTrainingLoss));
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

test("abstains when a task lacks one or more classes in the exact locale and preserves the coverage gate",()=>{
  const sparseLocaleExample={
    ...example("pt-memory-only","memory","class-a","train","pt-memory-work"),
    language:"pt",variant:"pt-BR"
  };
  const sameLocalIdOtherSource={
    ...sparseLocaleExample,id:"pt-memory-other-catalog",
    text:"Outra narración breve sobre memória.",
    provenance:{...sparseLocaleExample.provenance,sourceId:"pt-other-catalog"}
  };
  const canonicalEditionA={
    ...sparseLocaleExample,id:"pt-memory-canonical-a",workId:"pt-canonical-edition-a",
    text:"Primeira edição de uma obra canónica.",
    provenance:{...sparseLocaleExample.provenance,sourceId:"pt-catalog-a",workId:"pt-canonical-edition-a",
      canonicalWorkId:"pt-canonical-work"}
  };
  const canonicalEditionB={
    ...sparseLocaleExample,id:"pt-memory-canonical-b",workId:"pt-canonical-edition-b",
    text:"Segunda edição de uma obra canónica.",
    provenance:{...sparseLocaleExample.provenance,sourceId:"pt-catalog-b",workId:"pt-canonical-edition-b",
      canonicalWorkId:"pt-canonical-work"}
  };
  const model=NarrativeNeuralSequenceEngine.train([
    ...train,sparseLocaleExample,sameLocalIdOtherSource,canonicalEditionA,canonicalEditionB
  ],{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:7812
  });
  const key=JSON.stringify(["memory","pt","pt-BR"]);
  const artifact=model.exportArtifact();
  assert.equal(model.supportsLanguageVariant("pt","pt-BR"),true);
  assert.deepEqual(artifact.training.taskLanguageVariantLabelWorkSupport[key],{"class-a":3},
    "two identical local IDs across sources count as two works; two editions with one reviewed canonical ID count as one");
  assert.equal(model.predictForDocument(
    "memory","A personagem recorda a carta.","pt","pt-BR",0,undefined,"pt-memory-story"
  ).abstained,true);
  assert.equal(model.predictForDocument(
    "event","La reina abrió la puerta.","es","es-ES",0,undefined,"es-event-story"
  ).abstained,false);
  // The legacy unscoped API cannot safely choose between multiple trained locales.
  assert.equal(model.predict("memory","A personagem recorda a carta.",0).abstained,true);
  const unsupportedCalibrationBase=example(
    "pt-memory-calibration","memory","class-a","calibration","pt-memory-calibration-work"
  );
  const unsupportedCalibration={
    ...unsupportedCalibrationBase,language:"pt",variant:"pt-BR",
    provenance:{...unsupportedCalibrationBase.provenance,origin:"synthetic-test"}
  };
  assert.throws(()=>model.calibrateDecisionThresholds([unsupportedCalibration],undefined,{allowSyntheticTestData:true}),
    /soporte completo de entrenamiento/u);
  const unsupportedHoldout={
    ...example("pt-memory-holdout","memory","class-b","test","pt-memory-holdout-work"),
    language:"pt",variant:"pt-BR"
  };
  const evaluation=model.evaluate([unsupportedHoldout]);
  const localeMetrics=evaluation.byTaskLanguageVariant["memory/pt/pt-BR"];
  assert.equal(evaluation.abstained,1);
  assert.equal(evaluation.accuracy,0);
  assert.equal(localeMetrics.abstained,1);
  assert.equal(localeMetrics.byLabel["class-b"].support,1);
  assert.equal(localeMetrics.byLabel["class-b"].recall,0);
  assert.deepEqual(Object.keys(localeMetrics.byLabel),["class-b"],
    "Una abstención no debe aparecer como una clase predicha ficticia.");
  const restored=NarrativeNeuralSequenceEngine.fromArtifact(artifact);
  assert.equal(restored.predictForDocument(
    "memory","A personagem recorda a carta.","pt","pt-BR",0,undefined,"pt-memory-story"
  ).abstained,true);
  const missingCoverageArtifact={
    ...artifact,
    training:{...artifact.training,taskLanguageVariantLabelWorkSupport:undefined}
  };
  delete missingCoverageArtifact.training.taskLanguageVariantLabelWorkSupport;
  const legacy=NarrativeNeuralSequenceEngine.fromArtifact(missingCoverageArtifact);
  assert.equal(legacy.predictForDocument(
    "event","La reina abrió la puerta.","es","es-ES",0,undefined,"legacy-story"
  ).abstained,true);
  const invalidCoverageArtifact={
    ...artifact,
    training:{...artifact.training,taskLanguageVariantLabelWorkSupport:{
      ...artifact.training.taskLanguageVariantLabelWorkSupport,
      [key]:{"class-a":0}
    }}
  };
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(invalidCoverageArtifact),
    /Cobertura de etiquetas/u);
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
    const state=model.advanceMemory(item.text,item.language,item.variant,undefined,"holdout-"+item.id);
    return model.predictFromMemoryState(item.task,state,0).label===item.label;
  }).length;
  const metrics=model.evaluate(longHoldout);
  assert.equal(metrics.examples,longHoldout.length);
  assert.equal(metrics.correct,expectedCorrect);
});
const calibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
  example("cal-"+task+"-a",task,"class-a","calibration","calibration-work-a"),
  example("cal-"+task+"-b",task,"class-b","calibration","calibration-work-b")
]);
test("refuses to score holdout variants absent from the training checkpoint",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:47});
  const unsupported=holdout.map(item=>({...item,language:"en",variant:"en-US"}));
  assert.throws(()=>model.evaluate(unsupported),/variante no entrenada/u);
});

test("keeps validation calibration separate from training and final test",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:48});
  assert.equal(model.evaluate(calibration,"calibration",{allowSyntheticTestData:true}).examples,16);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(calibration,{allowSyntheticTestData:true}),/Partición incorrecta/u);
});
test("processes full narrative text in ordered recurrent chunks rather than truncating at one window",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:52});
  const text=Array.from({length:80},(_,i)=>"Mara recordó la promesa y regresó al pueblo número "+i+".").join(" ");
  const state=model.advanceMemory(text,"es","es-ES",undefined,"standalone-text");
  assert.ok(text.length>8*8);
  assert.ok(state.processedChunks>8);
  assert.equal(state.chaptersSeen,1);
});

test("recurrent memory processes every token instead of silently sampling long chapters",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5201});
  const tokenCount=20000;
  const text=Array.from({length:tokenCount},()=>"palabra").join(" ");
  const state=model.advanceMemory(text,"es","es-ES",undefined,"es-es-continuity");
  assert.equal(state.processedChunks,Math.ceil((tokenCount+2)/8));
  assert.ok(state.processedChunks>2000);
});

test("predicts all eight narrative tasks from one shared recurrent chapter state",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5301
  });
  const chapter=Array.from({length:35},(_,index)=>"Mara recuerda la carta y el acontecimiento "+index+".").join(" ");
  const batch=model.predictAllForDocument(chapter,"es","es-ES",0,undefined,"batch-story");
  assert.deepEqual(Object.keys(batch.predictions).sort(),[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort());
  assert.equal(batch.memoryState.chaptersSeen,1);
  assert.ok(batch.memoryState.processedChunks>1);
  assert.equal(batch.memoryState.processedChunks,model.advanceMemory(chapter,"es","es-ES",undefined,"batch-story").processedChunks);
  const independent=model.advanceMemory(chapter,"es","es-ES",undefined,"batch-story");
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
  assert.equal(model.predictForDocument("event","La reina abrió la puerta.","es","es-ES",0,undefined,"single-prediction").abstained,false);
  assert.equal(model.predictForDocument("event","The queen opened the door.","en","en-US",0).abstained,true);
});
test("rejects corrupted recurrent memory counters before prediction",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5101});
  const state=model.createInitialMemoryState("es","es-ES","memory-state-fixture");
  assert.throws(()=>model.predictFromMemoryState("memory",{...state,processedChunks:-1}),/Estado de memoria incompatible/u);
  assert.throws(()=>model.predictFromMemoryState("memory",{...state,processedChunks:0.5}),/Estado de memoria incompatible/u);
  assert.throws(()=>model.predictFromMemoryState("memory",{...state,chaptersSeen:-1}),/Estado de memoria incompatible/u);
});
test("requires an explicit identity even when starting a new recurrent memory stream",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5102
  });
  assert.throws(()=>model.createInitialMemoryState("es","es-ES"),/identidad de continuidad explícita/u);
  assert.throws(()=>model.advanceMemory("Mara encontró la carta.","es","es-ES"),/continuityId explícito/u);
  assert.throws(()=>model.advanceMemory("Mara encontró la carta.","es","es-ES",undefined,"   "),/continuityId explícito/u);
});

test("adds locale sentinels once and preserves explicit span boundaries in whole and incremental inference",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:5310
  });
  const continuityId="locale-prefix-one-work";
  const firstChapter="Mara dejó la carta sobre la mesa. Nadie respondió esa noche.";
  const secondChapter="A la mañana siguiente, Mara regresó y encontró la carta abierta.";
  const wholeWork=model.advanceMemory(
    firstChapter+" "+NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN+" "+secondChapter,
    "es","es-ES",undefined,continuityId
  );
  const flattened=model.advanceMemory(
    firstChapter+" "+secondChapter,"es","es-ES",undefined,continuityId
  );
  const first=model.advanceMemory(firstChapter,"es","es-ES",undefined,continuityId);
  const incremental=model.advanceMemory(
    secondChapter,"es","es-ES",first,continuityId
  );
  assert.equal(first.chaptersSeen,1);
  assert.equal(incremental.chaptersSeen,2);
  assert.equal(wholeWork.chaptersSeen,1);
  assert.deepEqual(incremental.hiddenState,wholeWork.hiddenState,
    "The same locale-prefixed token stream, including its reserved boundary, must produce the same state in whole or incremental inference.");
  assert.notDeepEqual(incremental.hiddenState,flattened.hiddenState,
    "A span boundary must contribute a structural recurrent signal absent from flat whole-work text.");
});

test("carries recurrent memory state across chapters and rejects incompatible state",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:2,seed:51});
  const first=model.advanceMemory("Mara encontró la carta y recordó la promesa.","es","es-ES",undefined,"novel-001");
  const second=model.advanceMemory("Al día siguiente regresó a la casa.","es","es-ES",first,"novel-001");
  const fresh=model.advanceMemory("Al día siguiente regresó a la casa.","es","es-ES",undefined,"novel-001");
  assert.equal(first.chaptersSeen,1);
  assert.equal(second.chaptersSeen,2);
   assert.equal(second.continuityId,"novel-001");
  assert.ok(second.processedChunks>first.processedChunks);
  assert.notDeepEqual(second.hiddenState,fresh.hiddenState);
   assert.throws(()=>model.advanceMemory("Otro capítulo.","es","es-ES",second,"another-novel"),/estado de memoria no corresponde/u);
   assert.throws(()=>model.advanceMemory("Otro capítulo.","es","es-ES",second),/continuityId explícito/u);
  assert.throws(()=>model.advanceMemory("Otro capítulo.","es","es-MX",first,"novel-001"),/no cubre/u);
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
  assert.throws(()=>model.createInitialMemoryState("es","pt-BR","unsupported-pair"),/par idioma\/variante/u);
  assert.throws(()=>model.advanceMemory("Texto de prueba.","es","pt-BR"),/par idioma\/variante/u);
  const corrupted=JSON.parse(JSON.stringify(model.exportArtifact()));
  corrupted.training.languageVariants.push("es/pt-BR");
  corrupted.training.languageVariants.sort();
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(corrupted),/Par idioma\/variante/u);
});

test("routes external English specialist and project multilingual model by exact variant",()=>{
  const externalExamples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    {...example("ext-"+task+"-a",task,"class-a"),language:"en",variant:"en",
      provenance:{origin:"external-corpus",sourceId:"approved-pd-fixture",workId:"ext-"+task,release:"1.0.0",licenseId:"CC0-1.0",rightsVerified:true,
        rightsEvidenceUrl:"https://example.org/rights/public-domain",jurisdiction:"Brazil",purpose:"training",split:"train"},
      continuity:{continuityId:"ext-"+task,sequenceIndex:0,sequenceOffset:0},
      rightsManifest:externalRightsFixture(),annotationProvenance:externalAnnotationFixture()},
    {...example("ext-"+task+"-b",task,"class-b"),language:"en",variant:"en",
      provenance:{origin:"external-corpus",sourceId:"approved-pd-fixture",workId:"ext-"+task,release:"1.0.0",licenseId:"CC0-1.0",rightsVerified:true,
        rightsEvidenceUrl:"https://example.org/rights/public-domain",jurisdiction:"Brazil",purpose:"training",split:"train"},
      continuity:{continuityId:"ext-"+task,sequenceIndex:1,sequenceOffset:0},
      rightsManifest:externalRightsFixture(),annotationProvenance:externalAnnotationFixture()}
  ]);
  const projectExamples=[...train,...NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    {...example("project-es-"+task+"-a",task,"class-a"),language:"es",variant:"es-ES"},
    {...example("project-es-"+task+"-b",task,"class-b"),language:"es",variant:"es-ES"}
  ])];
  const external=NarrativeNeuralSequenceEngine.train(externalExamples,{tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:53});
  const project=NarrativeNeuralSequenceEngine.train(projectExamples,{allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:54});
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project,external],"en","en"),external);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project,external],"es","es-ES"),project);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([project,external],"es","es-MX"),undefined);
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
  const malformedCarry=JSON.parse(JSON.stringify(model.exportArtifact()));
  malformedCarry.recurrentCarryBias=[0];
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(malformedCarry),/Compuertas de persistencia recurrente inválidas/u);
  const extremeCarry=JSON.parse(JSON.stringify(model.exportArtifact()));
  extremeCarry.recurrentCarryBias[0]=21;
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(extremeCarry),/Compuertas de persistencia recurrente inválidas/u);
  const malformedCarryInput=JSON.parse(JSON.stringify(model.exportArtifact()));
  malformedCarryInput.recurrentCarryInputWeights=[[0]];
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(malformedCarryInput),/Proyecciones de entrada de la compuerta de retención inválidas/u);
  const malformedCarryRecurrent=JSON.parse(JSON.stringify(model.exportArtifact()));
  malformedCarryRecurrent.recurrentCarryRecurrentWeights=[[0]];
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(malformedCarryRecurrent),/Proyecciones recurrentes de la compuerta de retención inválidas/u);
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
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([invalid,...train.slice(1)],{allowSyntheticTestData:true}),/Derechos\/procedencia|Corpus externo bloqueado/u);
});

test("admits independently reviewed commercial licenses and blocks NC/ND or excluded sources",()=>{
  const makeExternal=(licenseId="CC0-1.0")=>({
    ...train[0],
    id:"external-"+licenseId,
    provenance:{...train[0].provenance,origin:"external-corpus",sourceId:"approved-source",
      workId:"external-work",release:"1.0.0",licenseId,rightsVerified:true,
      rightsEvidenceUrl:"https://example.org/rights/text",jurisdiction:"Brazil"},
    continuity:{continuityId:"external-work",sequenceIndex:0,sequenceOffset:0},
    rightsManifest:externalRightsFixture(licenseId),
    variantReview:{status:"approved",reviewerReference:"fixture-locale-reviewer",reviewedAt:"2026-12-07",
      method:"fixture exact-variant review",evidenceUrl:"https://example.org/variant"},
    annotationProvenance:externalAnnotationFixture()
  });
  for(const licenseId of ["CC0-1.0","public-domain","CC-BY-4.0","CC-BY-SA-4.0"]){
    const admitted=makeExternal(licenseId);
    if(licenseId==="CC-BY-SA-4.0")admitted.rightsManifest.rightsLayers[0].shareAlikeRequired=true;
    assert.doesNotThrow(()=>NarrativeNeuralSequenceEngine.train([admitted,...train.slice(1)],{allowSyntheticTestData:true}));
  }
  for(const licenseId of ["CC-BY-NC-4.0","CC-BY-NC-SA-4.0","CC-BY-ND-4.0","CC-BY-NC-ND-4.0"]){
    const restricted=makeExternal(licenseId);
    assert.throws(()=>NarrativeNeuralSequenceEngine.train([restricted,...train.slice(1)],{allowSyntheticTestData:true}),
      /Corpus externo bloqueado/u);
  }
  const mit=makeExternal();
  mit.rightsManifest.annotationLicenseId="MIT";
  mit.rightsManifest.rightsLayers[3].licenseId="MIT";
  mit.rightsManifest.attributionRequired=true;
  mit.rightsManifest.attributionText="Copyright holder and MIT permission notice";
  mit.rightsManifest.rightsLayers[3].attributionRequired=true;
  mit.rightsManifest.rightsLayers[3].attributionText="Copyright holder and MIT permission notice";
  mit.annotationProvenance={...externalAnnotationFixture(),licenseId:"MIT"};
  assert.doesNotThrow(()=>NarrativeNeuralSequenceEngine.train([mit,...train.slice(1)],{allowSyntheticTestData:true}));
  const mozilla=makeExternal();mozilla.provenance.sourceId="mozilla-common-voice";
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([mozilla,...train.slice(1)],{allowSyntheticTestData:true}),
    /fuente.*excluida|Common Voice\/Mozilla.*excluidos/u);
  const litbank=makeExternal();litbank.provenance.sourceId="litbank";
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([litbank,...train.slice(1)],{allowSyntheticTestData:true}),
    /Corpus externo bloqueado/u);
  const storyspark=makeExternal();storyspark.provenance.sourceId="storysparkqa";
  storyspark.rightsManifest.provider="StorySparkQA";
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([storyspark,...train.slice(1)],{allowSyntheticTestData:true}),
    /excluida|bloqueado/u);
  const unreviewed=makeExternal();delete unreviewed.rightsManifest;
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([unreviewed,...train.slice(1)],{allowSyntheticTestData:true}),
    /Manifiesto de derechos|revisión independiente|Corpus externo bloqueado/u);
});
test("samples tokens across the beginning, middle and end of long narrative documents",()=>{
  const text=Array.from({length:200},(_,i)=>"token"+i).join(" ");
  const sampled=sampleNarrativeSequenceTokens(text,8);
  assert.equal(sampled.length,8);
  assert.equal(sampled[0],"token0");
  assert.equal(sampled.at(-1),"token199");
  assert.ok(sampled.some(token=>{const n=Number(token.slice(5));return n>=70&&n<=130;}));
});

test("preserves every narrative span boundary when uniformly sampling a long serialized work",()=>{
  const boundary=NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN;
  const spans=Array.from({length:4},(_,span)=>
    Array.from({length:40},(_,index)=>"span"+span+"token"+index).join(" "));
  const sampled=sampleNarrativeSequenceTokens(spans.join(" "+boundary+" "),8);
  assert.equal(sampled.length,8);
  assert.equal(sampled.filter(token=>token===boundary).length,3,
    "all three chapter/span boundaries must survive the token budget");
  assert.equal(sampled[0],"span0token0");
  assert.equal(sampled.at(-1),"span3token39");
});

test("rejects a token budget that cannot retain all narrative span boundaries",()=>{
  const boundary=NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN;
  const spans=Array.from({length:10},(_,index)=>"span"+index);
  assert.throws(()=>sampleNarrativeSequenceTokens(spans.join(" "+boundary+" "),8),
    /presupuesto no permite conservar todas las fronteras narrativas/u);
});

test("preserves boundaries in both prior and current context while sampling",()=>{
  const boundary=NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN;
  const prior=[
    Array.from({length:20},(_,index)=>"priorA"+index).join(" "),
    Array.from({length:20},(_,index)=>"priorB"+index).join(" ")
  ].join(" "+boundary+" ");
  const current=[
    Array.from({length:40},(_,index)=>"currentA"+index).join(" "),
    Array.from({length:40},(_,index)=>"currentB"+index).join(" ")
  ].join(" "+boundary+" ");
  const sampled=sampleNarrativeContextTokens(prior,current,8);
  assert.equal(sampled.length,8);
  assert.equal(sampled.filter(token=>token===boundary).length,3,
    "prior/current join and both internal span boundaries must be retained");
  assert.ok(sampled.indexOf(boundary)<sampled.lastIndexOf(boundary));
  assert.equal(sampled.at(-1),"currentb39");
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
  const state=first.advanceMemory("Mara recordó la promesa.","es","es-ES",undefined,"model-a");
  assert.notEqual(first.memoryModelVersion,second.memoryModelVersion);
  assert.throws(()=>second.advanceMemory("Mara volvió a casa.","es","es-ES",state,"model-a"),/no corresponde a este modelo/u);
  assert.throws(()=>second.predictFromMemoryState("memory",state),/incompatible con el checkpoint/u);
});


test("rejects forged or numerically impossible persistent recurrent memory states",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:6103
  });
  const state=model.advanceMemory("Mara recordó la promesa.","es","es-ES",undefined,"forged-state-story");
  const outOfRange={...state,hiddenState:state.hiddenState.map((value,index)=>index===0?1.001:value)};
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",outOfRange,state.continuityId),
    /no corresponde a este modelo/u);
  assert.throws(()=>model.predictFromMemoryState("memory",outOfRange),
    /incompatible con el checkpoint/u);
  const inconsistentCounters={...state,processedChunks:0,chaptersSeen:2};
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",inconsistentCounters,state.continuityId),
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


test("groups multiple evidence spans from one chapter into the same recurrent context",()=>{
  const chapterGrouped=train.map((row,index)=>{
    const continuityId=index%2===0?"story-chapter-a":"story-chapter-b";
    return {...row,provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex:Math.floor(index/2)%2,sequenceOffset:Math.floor(index/4)*256}};
  });
  const model=NarrativeNeuralSequenceEngine.train(chapterGrouped,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301211
  });
  assert.equal(model.exportArtifact().training.continuityGroups,2);
  assert.equal(model.exportArtifact().training.continuityExamples,16);
  assert.equal(model.exportArtifact().training.maximumContinuityDepth,8);
});


test("isolates recurrent contexts across source editions sharing a work identifier",()=>{
  const editions=train.map((row,index)=>{
    const source= index%3===0 ? ["source-a","edition-1"]
      : index%3===1 ? ["source-a","edition-2"] : ["source-b","edition-1"];
    const workId="shared-work-id";
    return {...row,provenance:{...row.provenance,sourceId:source[0],release:source[1],workId},
      continuity:{continuityId:workId,sequenceIndex:Math.floor(index/3)}};
  });
  const model=NarrativeNeuralSequenceEngine.train(editions,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301214
  });
  const report=model.exportArtifact().training;
  assert.equal(report.continuityGroups,3);
  assert.equal(report.continuityExamples,16);
  assert.equal(report.maximumContinuityDepth,6);
});

test("isolates recurrent continuity across regional language variants",()=>{
  const localized=train.map((row,index)=>{
    const variant=index%2===0?"es-ES":"es-MX";
    return {...row,variant,provenance:{...row.provenance,workId:"same-work-across-locales"},
      continuity:{continuityId:"same-work-across-locales",sequenceIndex:Math.floor(index/2)}};
  });
  const model=NarrativeNeuralSequenceEngine.train(localized,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301213
  });
  const report=model.exportArtifact().training;
  assert.equal(report.continuityGroups,2);
  assert.equal(report.continuityExamples,16);
  assert.equal(report.maximumContinuityDepth,8);
});

test("trains complete work streams with recurrent state carried across chapter spans",()=>{
  const orderedTrain=train.map((row,index)=>{
    const continuityId=index%2===0?"long-story-a":"long-story-b";
    return {
      ...row,
      text:"Mara recordó la promesa y volvió a la casa. ".repeat(18).trim(),
      provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex:Math.floor(index/2),sequenceOffset:0}
    };
  });
  const model=NarrativeNeuralSequenceEngine.train(orderedTrain,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:301215
  });
  const report=model.exportArtifact().training;
  assert.equal(report.stateCarryRateInitialization,0.9);
  assert.ok(report.stateCarryRateMean>0&&report.stateCarryRateMean<1);
  assert.ok(report.stateCarryRateMin<=report.stateCarryRateMean);
  assert.ok(report.stateCarryRateMean<=report.stateCarryRateMax);
  const carryBias=model.exportArtifact().recurrentCarryBias;
  assert.equal(carryBias.length,12);
  assert.ok(carryBias.every(Number.isFinite));
  const initialCarryBias=Math.log(0.9/0.1);
  assert.ok(carryBias.some(value=>Math.abs(value-initialCarryBias)>1e-10),
    "La compuerta recurrente debe recibir y aplicar gradiente durante el entrenamiento.");
  assert.ok(report.stateCarryGateInputWeightL2>0,
    "La compuerta debe aprender proyecciones condicionadas por el token.");
  assert.ok(report.stateCarryGateRecurrentWeightL2>0,
    "La compuerta debe aprender proyecciones condicionadas por el estado previo.");
  assert.equal(report.statefulContinuitySequences,2);
  assert.equal(report.statefulContinuityChunks,16);
  assert.ok(report.statefulTokensPerEpoch>16*8);
  assert.ok(report.truncatedBpttSegmentsPerEpoch>=report.statefulContinuitySequences);
  assert.equal(report.bpttTokens,16);
  assert.ok(report.bpttWindowTokenStepsPerEpoch>report.statefulContinuityChunks);
  assert.equal(report.sampledExamples,0);
  assert.equal(report.averageTokenCoverage,1);
});

test("rejects multiple same-chapter spans whose source order is missing or mixed",()=>{
  const missingOffsets=train.map((row,index)=>({
    ...row,text:"ambiguous-span-"+index,
    provenance:{...row.provenance,workId:"ambiguous-missing-offset-work"},
    continuity:{continuityId:"ambiguous-missing-offset-work",sequenceIndex:0}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(missingOffsets,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:301213
  }),/Múltiples spans de un mismo capítulo requieren sequenceOffset explícito/u);

  const mixedOffsets=train.map((row,index)=>({
    ...row,text:"mixed-span-"+index,
    provenance:{...row.provenance,workId:"ambiguous-mixed-offset-work"},
    continuity:{continuityId:"ambiguous-mixed-offset-work",sequenceIndex:0,
      ...(index===0?{sequenceOffset:0}:{})}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(mixedOffsets,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:301214
  }),/No se pueden mezclar spans con y sin sequenceOffset/u);
});

test("allows a single span per chapter without a source offset",()=>{
  const ordered=train.map((row,index)=>({
    ...row,
    provenance:{...row.provenance,workId:"one-span-per-chapter"},
    continuity:{continuityId:"one-span-per-chapter",sequenceIndex:index}
  }));
  assert.doesNotThrow(()=>NarrativeNeuralSequenceEngine.train(ordered,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:301215
  }));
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


test("retains repeated identical quotations at distinct offsets in narrative order",()=>{
  const repeated=train.map((row,index)=>({
    ...row,text:"Mara recordó la misma promesa.",
    provenance:{...row.provenance,workId:"repeated-quote-story"},
    continuity:{continuityId:"repeated-quote-story",sequenceIndex:0,sequenceOffset:index}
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
  const esEs=model.advanceMemory(text,"es","es-ES",undefined,"es-es-continuity");
  const esMx=model.advanceMemory(text,"es","es-MX",undefined,"es-mx-continuity");
  assert.notDeepEqual(esEs.hiddenState,esMx.hiddenState);
});


test("keeps the current narrative span intact and fills the remaining window with recent context",()=>{
  const prior=Array.from({length:20},(_,index)=>"prior"+index).join(" ");
  const current="alpha beta gamma";
  const sampled=sampleNarrativeContextTokens(prior,current,8);
  assert.deepEqual(sampled,["prior16","prior17","prior18","prior19",NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN,"alpha","beta","gamma"]);
});

test("preserves recent prior context while sampling a current narrative span larger than the window",()=>{
  const current=Array.from({length:200},(_,index)=>"target"+index).join(" ");
  const sampled=sampleNarrativeContextTokens("old context",current,8);
  assert.deepEqual(sampled,["old","context",NARRATIVE_NEURAL_SPAN_BOUNDARY_TOKEN,"target0","target50","target100","target149","target199"]);
  assert.equal(sampled.length,8);
  assert.ok(sampled.slice(0,2).every(token=>token==="old"||token==="context"));
  assert.equal(sampled.at(-1),"target199");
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
  assert.equal(report.sampledExamples,0);
  assert.equal(report.averageTokenCoverage,1);
  assert.ok(report.statefulTokensPerEpoch>16*30);
  assert.ok(report.truncatedBpttSegmentsPerEpoch>=16);
  assert.equal(report.bpttTokens,64);
  assert.ok(report.bpttWindowTokenStepsPerEpoch>16);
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
  const state=model.advanceMemory("他走进房间然后关上门".repeat(8),"zh","zh-Hans",undefined,"cjk-continuity");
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
  ]);
  const reference=train.map(x=>({...x,provenance:{...x.provenance,origin:"project-original"}}));
  const calibrated=model.calibrateDecisionThresholds(calibration,reference,{allowSyntheticTestData:true});
  assert.equal(Object.keys(calibrated.exportArtifact().decisionThresholds).length,8);
  assert.throws(()=>model.calibrateDecisionThresholds(calibration,train,{allowSyntheticTestData:true}),/prevalencia.*DATA-77/u);
});


test("conditions each recurrent work with locale sentinels once across all chapters",()=>{
  const paired=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>{
    const workId="locale-once-work-"+task;
    return [
      {...example("locale-once-first-"+task,task,"class-a","train",workId),
        text:"Mara encontró la carta y guardó el sello.",
        continuity:{continuityId:workId,sequenceIndex:0,sequenceOffset:0}},
      {...example("locale-once-second-"+task,task,"class-b","train",workId),
        text:"Al amanecer, Luis preguntó por aquel sello.",
        continuity:{continuityId:workId,sequenceIndex:1,sequenceOffset:256}}
    ];
  });
  const independent=paired.map(item=>{
    const copy={...item,provenance:{...item.provenance,workId:"independent-"+item.id}};
    delete copy.continuity;
    return copy;
  });
  const config={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:7405};
  const recurrent=NarrativeNeuralSequenceEngine.train(paired,config).exportArtifact().training;
  const separate=NarrativeNeuralSequenceEngine.train(independent,config).exportArtifact().training;

  assert.equal(recurrent.statefulContinuitySequences,NARRATIVE_NEURAL_SEQUENCE_TASKS.length);
  assert.equal(recurrent.statefulContinuityChunks,paired.length);
  assert.equal(separate.statefulContinuitySequences,0);
  assert.ok(recurrent.statefulTokensPerEpoch<separate.statefulTokensPerEpoch,
    "a continuous work must not receive a second locale prefix at each chapter");
});


test("propagates later chapter loss into prior chapter tokens inside the bounded BPTT horizon",()=>{
  const paired=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>{
    const workId="cross-span-bptt-"+task;
    return [
      {...example("cross-span-first-"+task,task,"class-a","train",workId),
        text:"Mara encontró la carta, la guardó y recordó la promesa.",
        continuity:{continuityId:workId,sequenceIndex:0,sequenceOffset:0}},
      {...example("cross-span-second-"+task,task,"class-b","train",workId),
        text:"Luis preguntó por la promesa.",
        continuity:{continuityId:workId,sequenceIndex:1,sequenceOffset:256}}
    ];
  });
  const firstChunkTokens=2+sampleNarrativeSequenceTokens(
    "Mara encontró la carta, la guardó y recordó la promesa.",64,"es-ES"
  ).length;
  const secondChunkTokens=sampleNarrativeSequenceTokens(
    "Luis preguntó por la promesa.",64,"es-ES"
  ).length;
  assert.ok(firstChunkTokens>=8&&firstChunkTokens<=2048);
  assert.ok(secondChunkTokens>0);

  const common={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:7406};
  const narrow=NarrativeNeuralSequenceEngine.train(paired,{
    ...common,bpttTokens:firstChunkTokens
  });
  const wide=NarrativeNeuralSequenceEngine.train(paired,{
    ...common,bpttTokens:firstChunkTokens+secondChunkTokens+1
  });
  const narrowReport=narrow.exportArtifact().training;
  const wideReport=wide.exportArtifact().training;

  assert.equal(narrowReport.crossChunkBpttTokenStepsPerEpoch,0,
    "an exact chapter-sized window detaches the next chapter from the earlier one");
  assert.ok(wideReport.crossChunkBpttTokenStepsPerEpoch>=
    firstChunkTokens*NARRATIVE_NEURAL_SEQUENCE_TASKS.length,
    "the later chapter's supervised loss must reach the earlier chapter's token states");
  assert.ok(wideReport.truncatedBpttSegmentsPerEpoch<
    narrowReport.truncatedBpttSegmentsPerEpoch,
    "a wider horizon can retain two chapter boundaries in the same gradient window");
  assert.equal(wideReport.bpttTokens,firstChunkTokens+secondChunkTokens+1);
  assert.ok(wideReport.trainingOperations<=1_500_000_000);

  const artifact=wide.exportArtifact();
  assert.equal(artifact.version,NARRATIVE_NEURAL_SEQUENCE_VERSION);
  assert.ok(artifact.trainingWorkHashes.every(value=>/^[0-9a-f]{64}$/u.test(value)));
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,trainingWorkHashes:["12345678"]
  }),/Hashes de obras inválidos/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,version:"0.14.0",
    architecture:"locale-conditioned-learned-gated-stateful-work-stream-elman-rnn-cross-span-truncated-bptt-multitask-global-gradient-clipping-sha256-source-scoped-and-canonical-work-isolation-v11"
  }),/Checkpoint secuencial incompatible/u);
  assert.equal(artifact.bpttTokens,wideReport.bpttTokens);
  assert.equal(
    NarrativeNeuralSequenceEngine.fromArtifact(artifact).exportArtifact().bpttTokens,
    wideReport.bpttTokens
  );
  const invalid=JSON.parse(JSON.stringify(artifact));
  invalid.bpttTokens=7;
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(invalid),/Dimensiones secuenciales inválidas/u);
});


function testHash(value){
  let result=2166136261;
  for(let index=0;index<value.length;index+=1){
    result^=value.charCodeAt(index);
    result=Math.imul(result,16777619);
  }
  return result>>>0;
}

function sequenceFeatureBuckets(text,featureSize,seed,locale){
  const buckets=new Set();
  for(const token of sampleNarrativeSequenceTokens(text,256,locale)){
    buckets.add(testHash(seed.toString(36)+":w:"+token)%featureSize);
    const chars=Array.from("^"+token+"$");
    for(let width=2;width<=3;width+=1){
      for(let index=0;index+width<=chars.length;index+=1){
        buckets.add(testHash(seed.toString(36)+":c:"+chars.slice(index,index+width).join(""))%featureSize);
      }
    }
  }
  return buckets;
}

test("changes earlier token gradients only when later chapters stay in-window",()=>{
  const firstText="qzxvornith quietly guards the ancient silver observatory at dawn.";
  const secondText="mellow otters wander beside copper rivers.";
  const thirdText="violet geckos climb beneath amber lanterns.";
  const locale="es-ES";
  const featureSize=256;
  const seed=7407;
  const firstBuckets=sequenceFeatureBuckets(firstText,featureSize,seed,locale);
  const laterBuckets=new Set([
    ...sequenceFeatureBuckets(secondText,featureSize,seed,locale),
    ...sequenceFeatureBuckets(thirdText,featureSize,seed,locale)
  ]);
  const earlyOnlyBucket=testHash(seed.toString(36)+":w:qzxvornith")%featureSize;
  assert.ok(firstBuckets.has(earlyOnlyBucket));
  assert.equal(laterBuckets.has(earlyOnlyBucket),false,
    "the probe feature must be absent from both later-chapter input vectors");

  const firstChunkTokens=2+sampleNarrativeSequenceTokens(firstText,256,locale).length;
  const secondChunkTokens=1+sampleNarrativeSequenceTokens(secondText,256,locale).length;
  const thirdChunkTokens=1+sampleNarrativeSequenceTokens(thirdText,256,locale).length;
  const narrowHorizon=firstChunkTokens;
  const wideHorizon=firstChunkTokens+secondChunkTokens+thirdChunkTokens;
  assert.ok(narrowHorizon>=8&&wideHorizon<=2048);

  const rowsForLabelOrder=(secondLabel)=>{
    const workId="single-multitask-memory-work";
    const thirdLabel=secondLabel==="class-a"?"class-b":"class-a";
    return NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
      {...example("early-a-"+task,task,"class-a","train",workId),
        text:firstText,
        continuity:{continuityId:workId,sequenceIndex:0,sequenceOffset:0}},
      {...example("early-b-"+task,task,"class-b","train",workId),
        text:firstText,
        continuity:{continuityId:workId,sequenceIndex:0,sequenceOffset:0}},
      {...example("middle-"+task,task,secondLabel,"train",workId),
        text:secondText,
        continuity:{continuityId:workId,sequenceIndex:1,sequenceOffset:512}},
      {...example("late-"+task,task,thirdLabel,"train",workId),
        text:thirdText,
        continuity:{continuityId:workId,sequenceIndex:2,sequenceOffset:1024}}
    ]);
  };
  const config={
    allowSyntheticTestData:true,tokenSize:featureSize,hiddenSize:8,maxTokens:16,
    epochs:1,learningRate:0.025,seed
  };
  const train=(secondLabel,bpttTokens)=>NarrativeNeuralSequenceEngine.train(
    rowsForLabelOrder(secondLabel),{...config,bpttTokens}
  ).exportArtifact();
  const narrowA=train("class-a",narrowHorizon);
  const narrowB=train("class-b",narrowHorizon);
  const wideA=train("class-a",wideHorizon);
  const wideB=train("class-b",wideHorizon);

  const maxProbeDifference=(left,right)=>Math.max(...left.inputWeights.map((row,index)=>
    Math.abs(row[earlyOnlyBucket]-right.inputWeights[index][earlyOnlyBucket])));
  const detachedDifference=maxProbeDifference(narrowA,narrowB);
  const crossSpanDifference=maxProbeDifference(wideA,wideB);

  assert.ok(detachedDifference<1e-12,
    "later-label swaps must not change an earlier-only feature after the first chapter detaches");
  assert.ok(crossSpanDifference>1e-12,
    "swapping later chapter labels must change the gradient applied to an earlier-only feature");
  assert.ok(wideA.training.crossChunkBpttTokenStepsPerEpoch>=
    firstChunkTokens*2+secondChunkTokens);
  assert.ok(wideB.training.crossChunkBpttTokenStepsPerEpoch>=
    firstChunkTokens*2+secondChunkTokens);
});

test("retrieval adapter snapshots real recurrent states once in causal order",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:7741
  });
  const request={
    queryId:"memory-query-1",workId:"memory-work-1",sourceId:"memory-source-1",
    language:"es",variant:"es-ES",continuityId:"memory-work-1",
    querySequenceIndex:4,queryText:"¿Quién conservó la llave después de la tormenta?",
    queryEvidenceId:"question-evidence-1",split:"train",origin:"synthetic-test",
    annotation:{status:"synthetic-fixture",queryEvidenceId:"question-evidence-1",reviewerReferences:[]},
    precedingFragments:[
      {fragmentId:"fact-key",text:"Elena guardó la llave en el bolsillo.",sequenceIndex:0,
        evidenceId:"evidence-key",candidate:true,answer:true},
      {fragmentId:"context-rain",text:"La tormenta comenzó al anochecer.",sequenceIndex:1},
      {fragmentId:"fact-box",text:"Marcos dejó la caja junto a la puerta.",sequenceIndex:2,
        evidenceId:"evidence-box",candidate:true,answer:false}
    ]
  };
  const group=encodeNarrativeMemoryQuery(model,request);
  assert.equal(group.encoderModelVersion,model.encoderModelVersion);
  assert.equal(group.candidateRepresentation,"prefix-state");
  assert.equal(group.candidates.length,2);
  assert.equal(group.candidates[0].factId,"fact-key");
  assert.equal(group.candidates[0].sequenceIndex,0);
  assert.deepEqual(group.candidates[0].factState,
    [...model.advanceMemory(request.precedingFragments[0].text,"es","es-ES",
      model.createInitialMemoryState("es","es-ES","memory-work-1"),"memory-work-1").hiddenState]);
  assert.equal(group.queryState.length,8);
  assert.ok(group.queryState.every(Number.isFinite));
  const transition=encodeNarrativeMemoryQuery(model,{...request,candidateRepresentation:"transition-delta"});
  assert.equal(transition.candidateRepresentation,"transition-delta");
  const firstAfter=model.advanceMemory(request.precedingFragments[0].text,"es","es-ES",
    model.createInitialMemoryState("es","es-ES","memory-work-1"),"memory-work-1");
  assert.deepEqual(transition.candidates[0].factState,
    firstAfter.hiddenState.map((value,index)=>(value-0)/2));
  assert.notDeepEqual(transition.candidates[0].factState,group.candidates[0].factState);
  assert.throws(()=>encodeNarrativeMemoryQuery(model,{...request,precedingFragments:[
    request.precedingFragments[2],request.precedingFragments[0]
  ]}),/orden causal|temporal/u);
  assert.throws(()=>encodeNarrativeMemoryQuery(model,{...request,precedingFragments:[
    request.precedingFragments[0],{...request.precedingFragments[2],fragmentId:"fact-key"}
  ]}),/IDs duplicados/u);
  assert.throws(()=>encodeNarrativeMemoryQuery(model,{...request,precedingFragments:[
    request.precedingFragments[0],{...request.precedingFragments[2],evidenceId:"evidence-key"}
  ]}),/evidencia única/u);
});


test("clips the combined recurrent and multitask-head gradient and reports optimizer stability",()=>{
  const base={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:2,seed:88103};
  const clipped=NarrativeNeuralSequenceEngine.train(train,{...base,gradientClipNorm:0.01});
  const artifact=clipped.exportArtifact();
  const report=artifact.training;
  assert.equal(artifact.version,NARRATIVE_NEURAL_SEQUENCE_VERSION);
  assert.equal(report.gradientClipNorm,0.01);
  assert.ok(report.gradientClippedWindows>0,"el umbral pequeño debe activar clipping");
  assert.ok(report.gradientNormMax>report.gradientClipNorm);
  assert.ok(Number.isFinite(report.gradientNormMean)&&report.gradientNormMean>0);
  assert.ok(report.gradientClippedWindows<=report.truncatedBpttSegmentsPerEpoch*report.epochs);
  for(const row of artifact.inputWeights)for(const value of row)assert.ok(Number.isFinite(value));
  for(const row of artifact.recurrentWeights)for(const value of row)assert.ok(Number.isFinite(value));
  const restored=NarrativeNeuralSequenceEngine.fromArtifact(artifact);
  assert.equal(restored.exportArtifact().training.gradientClippedWindows,report.gradientClippedWindows);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(train,{...base,gradientClipNorm:0.009}),
    /gradientClipNorm/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(train,{...base,gradientClipNorm:101}),
    /gradientClipNorm/u);
});


test("BPTT mean-gradient clipping is invariant to duplicated labels on the same source span",()=>{
  const continuityId="clip-shared-narrative-work";
  const rows=(duplicate)=>NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:15},(_,index)=>({
      ...example("clip-"+task+"-class-a-"+index,task,"class-a","train",continuityId),
      text:"Mara conserva la carta y recuerda la promesa durante la tormenta.",
      continuity:{continuityId,sequenceIndex:0,sequenceOffset:0}
    })),
    {...example("clip-"+task+"-class-b",task,"class-b","train",continuityId),
      text:"Mara conserva la carta y recuerda la promesa durante la tormenta.",
      continuity:{continuityId,sequenceIndex:0,sequenceOffset:0}}
  ].flatMap(row=>duplicate?[row,{...row,id:row.id+"-copy"}]:[row]));
  const config={allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,
    epochs:3,learningRate:0.025,gradientClipNorm:0.01,seed:20261213,classLossWeightExponent:2};
  const single=NarrativeNeuralSequenceEngine.train(rows(false),config).exportArtifact();
  const repeated=NarrativeNeuralSequenceEngine.train(rows(true),config).exportArtifact();
  assert.equal(single.training.gradientClippingNormalization,"mean-per-supervised-example-v1");
  assert.equal(repeated.training.gradientClippingNormalization,"mean-per-supervised-example-v1");
  assert.ok(single.training.gradientClippedWindows>0,"the shared-span fixture must activate clipping");
  assert.equal(single.training.gradientClippedWindows,repeated.training.gradientClippedWindows);
  assert.ok(Math.abs(single.training.gradientNormMean-repeated.training.gradientNormMean)<1e-12);
  const compare=(left,right,label)=>{
    assert.equal(left.length,right.length,label+" row count");
    for(let row=0;row<left.length;row++){
      assert.equal(left[row].length,right[row].length,label+" column count");
      for(let column=0;column<left[row].length;column++)
        assert.ok(Math.abs(left[row][column]-right[row][column])<1e-12,label+" must be invariant to duplicate labels");
    }
  };
  compare(single.inputWeights,repeated.inputWeights,"input weights");
  compare(single.recurrentWeights,repeated.recurrentWeights,"recurrent weights");
  compare([single.recurrentBias],[repeated.recurrentBias],"recurrent bias");
  compare([single.recurrentCarryBias],[repeated.recurrentCarryBias],"carry bias");
  for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
    compare(single.heads[task].weights,repeated.heads[task].weights,task+" head weights");
    compare([single.heads[task].bias],[repeated.heads[task].bias],task+" head bias");
  }
});

test("blocks project-original task supervision without human-adjudication evidence",()=>{
  const encoder=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,epochs:2,seed:9136
  });
  const invalidated=NarrativeNeuralSequenceEngine.fromArtifact({
    ...encoder.exportArtifact(),headCompatibility:"requires-retraining"
  });
  const unreviewedTrain=train.map(row=>({
    ...row,provenance:{...row.provenance,origin:"project-original",rightsVerified:false},
    annotation:{status:"synthetic-fixture"}
  }));
  assert.throws(()=>invalidated.retrainInvalidatedTaskHeads(unreviewedTrain,{epochs:1}),
    /human-adjudicated, dos revisores independientes/u);
  const unreviewedCalibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    example("unreviewed-cal-a-"+task,task,"class-a","calibration","unreviewed-cal-a-"+task),
    example("unreviewed-cal-b-"+task,task,"class-b","calibration","unreviewed-cal-b-"+task)
  ]).map(row=>({
    ...row,provenance:{...row.provenance,origin:"project-original",rightsVerified:false},
    annotation:{status:"synthetic-fixture"}
  }));
  assert.throws(()=>invalidated.calibrateDecisionThresholds(unreviewedCalibration),
    /No se pueden calibrar cabezas multitarea obsoletas/u);
  const unreviewedTest=holdout.map(row=>({
    ...row,provenance:{...row.provenance,origin:"project-original",rightsVerified:false},
    annotation:{status:"synthetic-fixture"}
  }));
  assert.throws(()=>invalidated.evaluate(unreviewedTest,"test"),
    /human-adjudicated, dos revisores independientes/u);
});

test("task-head clipping is invariant to duplicated batch size",()=>{
  const headExamples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:15},(_,index)=>example(
      "clip-head-a-"+task+"-"+index,task,"class-a","train","clip-head-a-work-"+task+"-"+index)),
    example("clip-head-b-"+task,task,"class-b","train","clip-head-b-work-"+task)
  ]);
  const base=NarrativeNeuralSequenceEngine.train(headExamples,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:8,maxTokens:16,bpttTokens:64,
    epochs:2,seed:91371,classLossWeightExponent:2
  });
  const invalidated=NarrativeNeuralSequenceEngine.fromArtifact({
    ...base.exportArtifact(),headCompatibility:"requires-retraining"
  });
  const duplicated=headExamples.map((row,index)=>({
    ...row,id:row.id+"-duplicate-"+index,
    provenance:{...row.provenance,workId:row.provenance.workId}
  }));
  const config={allowSyntheticTestData:true,epochs:16,learningRate:0.03,gradientClipNorm:0.01};
  const single=invalidated.retrainInvalidatedTaskHeads(headExamples,config);
  const repeated=invalidated.retrainInvalidatedTaskHeads([...headExamples,...duplicated],config);
  assert.ok(single.report.gradientClippedHeadUpdates>0,
    "the imbalanced fixture must exercise active gradient clipping");
  assert.equal(single.report.gradientClippedHeadUpdates,repeated.report.gradientClippedHeadUpdates);
  for(const task of NARRATIVE_NEURAL_SEQUENCE_TASKS){
    const a=single.engine.exportArtifact().heads[task],b=repeated.engine.exportArtifact().heads[task];
    assert.deepEqual(a.labels,b.labels);
    for(let output=0;output<a.labels.length;output++){
      for(let hidden=0;hidden<a.weights[output].length;hidden++){
        assert.ok(Math.abs(a.weights[output][hidden]-b.weights[output][hidden])<1e-12,
          "duplicating task examples must preserve mean-gradient updates: "+task);
      }
      assert.ok(Math.abs(a.bias[output]-b.bias[output])<1e-12,
        "duplicating task examples must preserve mean-bias updates: "+task);
    }
  }
});

test("reconstructs all eight task heads after retrieval-driven encoder tuning without invalidating retrieval vectors",()=>{
  const trained=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:16,bpttTokens:64,epochs:2,seed:9137
  });
  const invalidated=NarrativeNeuralSequenceEngine.fromArtifact({
    ...trained.exportArtifact(),headCompatibility:"requires-retraining"
  });
  const oldEncoderVersion=invalidated.encoderModelVersion;
  const oldCheckpointVersion=invalidated.memoryModelVersion;
  const oldWeights=invalidated.exportArtifact().heads;
  const retrievalRequest={
    queryId:"head-refresh-query",workId:"head-refresh-work",sourceId:"head-refresh-source",
    language:"es",variant:"es-ES",continuityId:"head-refresh-work",querySequenceIndex:2,
    queryText:"¿Quién guardó la llave?",queryEvidenceId:"head-refresh-query-evidence",
    split:"train",origin:"synthetic-test",
    annotation:{status:"synthetic-fixture",queryEvidenceId:"head-refresh-query-evidence",reviewerReferences:[]},
    precedingFragments:[
      {fragmentId:"head-refresh-key",text:"Mara guardó la llave.",sequenceIndex:0,
        evidenceId:"head-refresh-key-evidence",candidate:true,answer:true},
      {fragmentId:"head-refresh-box",text:"Luis dejó la caja.",sequenceIndex:1,
        evidenceId:"head-refresh-box-evidence",candidate:true,answer:false}
    ]
  };
  const retrievalBefore=encodeNarrativeMemoryQuery(invalidated,retrievalRequest);
  const result=invalidated.retrainInvalidatedTaskHeads(train,{
    allowSyntheticTestData:true,epochs:16,learningRate:0.03,gradientClipNorm:5
  });
  const artifact=result.engine.exportArtifact();
  assert.equal(artifact.headCompatibility,"requires-calibration");
  assert.equal(result.report.examples,train.length);
  assert.ok(result.report.finalLoss<result.report.initialLoss);
  assert.equal(result.report.retrievalHeadRemainsCompatible,true);
  assert.equal(artifact.training.headRetraining.headTrainingWorkHashes.length,train.length,
    "persisted head-training work provenance");
  const retrievalAfter=encodeNarrativeMemoryQuery(result.engine,retrievalRequest);
  assert.equal(retrievalAfter.encoderModelVersion,retrievalBefore.encoderModelVersion);
  assert.deepEqual(retrievalAfter.queryState,retrievalBefore.queryState);
  assert.deepEqual(retrievalAfter.candidates.map(item=>item.factState),
    retrievalBefore.candidates.map(item=>item.factState));
  assert.ok(artifact.training.headRetraining.headTrainingWorkHashes.every(hash=>
    artifact.trainingWorkHashes.includes(hash)));
  assert.doesNotThrow(()=>NarrativeNeuralSequenceEngine.fromArtifact(artifact));
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,training:{...artifact.training,headRetraining:{
      ...artifact.training.headRetraining,headTrainingWorkHashes:["0".repeat(64)]
    }}
  }),/Metadatos de reentrenamiento de cabezas inválidos/u);
  assert.equal(result.report.decisionThresholdsInvalidated,true);
  assert.equal(result.report.annotationPolicyVersion,"two-independent-reviewers-v1");
  assert.equal(result.report.humanAdjudicatedExamples,0);
  assert.equal(result.report.syntheticFixtureExamples,train.length);
  assert.match(result.report.annotationLedgerSha256,/^[0-9a-f]{64}$/u);
  assert.equal(artifact.training.headRetraining.annotationLedgerSha256,result.report.annotationLedgerSha256);
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,training:{...artifact.training,headRetraining:{
      ...artifact.training.headRetraining,syntheticFixtureExamples:train.length-1,
      humanAdjudicatedExamples:1
    }}
  }),/Metadatos de reentrenamiento de cabezas inválidos/u);
  assert.equal(result.engine.encoderModelVersion,oldEncoderVersion,
    "retraining task heads must not change the recurrent encoder identity");
  assert.notEqual(result.engine.memoryModelVersion,oldCheckpointVersion,
    "the complete sequence checkpoint must change after its heads are retrained");
  assert.equal(artifact.decisionThresholds,undefined,
    "thresholds fitted to the old heads must be discarded");
  assert.ok(NARRATIVE_NEURAL_SEQUENCE_TASKS.every(task=>
    artifact.heads[task].weights.some((row,index)=>row.some((weight,h)=>weight!==oldWeights[task].weights[index][h]))||
    artifact.heads[task].bias.some((value,index)=>value!==oldWeights[task].bias[index])));
  const state=result.engine.createInitialMemoryState("es","es-ES","head-retrain-smoke");
  assert.equal(result.engine.predictFromMemoryState("memory",state,0).abstained,true,
    "newly retrained task heads must abstain until their thresholds are calibrated");
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([invalidated],"es","es-ES"),undefined);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([result.engine],"es","es-ES"),undefined);
  const calibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:6},(_,index)=>example("head-cal-"+task+"-absent-"+index,task,"class-a","calibration","head-cal-work-"+task+"-absent-"+index)),
    ...Array.from({length:2},(_,index)=>example("head-cal-"+task+"-present-"+index,task,"class-b","calibration","head-cal-work-"+task+"-present-"+index))
  ]);
  assert.throws(()=>invalidated.retrainInvalidatedTaskHeads(calibration,{
    allowSyntheticTestData:true,epochs:1
  }),/Partición incorrecta|Finalidad incorrecta/u);
  const calibrated=result.engine.calibrateDecisionThresholds(calibration,undefined,{allowSyntheticTestData:true});
  assert.equal(calibrated.exportArtifact().headCompatibility,"current");
  assert.equal(Object.keys(calibrated.exportArtifact().decisionThresholds).length,8);
  assert.equal(calibrated.encoderModelVersion,oldEncoderVersion);
  assert.equal(selectNarrativeNeuralSequenceEngineForDocument([calibrated],"es","es-ES"),calibrated);
  assert.throws(()=>invalidated.retrainInvalidatedTaskHeads(holdout,{
    allowSyntheticTestData:true,epochs:1
  }),/Partición incorrecta|Finalidad incorrecta/u);
  assert.throws(()=>invalidated.retrainInvalidatedTaskHeads(train,{
    epochs:1
  }),/solo admite fixtures sintéticos/u);
  assert.throws(()=>result.engine.retrainInvalidatedTaskHeads(train,{
    allowSyntheticTestData:true,epochs:1
  }),/solo pueden reentrenarse después de una invalidación/u);
});


test("incremental memory rejects a long span using the gate-aware operation budget",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:128,hiddenSize:128,maxTokens:256,epochs:1,seed:20261213
  });
  const tooLong="a ".repeat(20_000);
  assert.throws(()=>estimateNarrativeNeuralMemorySpanCost([tooLong],128,128,"es-ES"),
    /presupuesto acumulado de inferencia/u);
  assert.throws(()=>model.advanceMemory(tooLong,"es","es-ES",undefined,"long-span-budget"),
    /presupuesto de inferencia secuencial/u);
});

test("reports observed retention-gate distributions on train only by task and exact locale",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:2,seed:20261213
  });
  const artifact=model.exportArtifact();
  const diagnostics=artifact.training.stateCarryGateDiagnostics;
  assert.ok(diagnostics,"newly trained checkpoints must expose observed gate diagnostics");
  assert.equal(diagnostics.scope,"train-only-post-update");
  assert.deepEqual(diagnostics.histogramBinEdges,[0,0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9,1]);
  assert.equal(diagnostics.overall.tokenSteps,artifact.training.statefulTokensPerEpoch);
  assert.equal(diagnostics.overall.hiddenValues,diagnostics.overall.tokenSteps*artifact.hiddenSize);
  assert.equal(diagnostics.overall.histogram.reduce((sum,value)=>sum+value,0),diagnostics.overall.hiddenValues);
  assert.ok(diagnostics.overall.mean>=0&&diagnostics.overall.mean<=1);
  assert.ok(diagnostics.overall.min>=0&&diagnostics.overall.max<=1&&diagnostics.overall.min<=diagnostics.overall.max);
  assert.deepEqual(Object.keys(diagnostics.byTask),[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort());
  assert.deepEqual(Object.keys(diagnostics.byLanguageVariant),["es/es-ES"]);
  for(const distribution of [...Object.values(diagnostics.byTask),...Object.values(diagnostics.byLanguageVariant)]){
    assert.equal(distribution.hiddenValues,distribution.tokenSteps*artifact.hiddenSize);
    assert.equal(distribution.histogram.reduce((sum,value)=>sum+value,0),distribution.hiddenValues);
    assert.ok(distribution.mean>=0&&distribution.mean<=1);
  }
  assert.equal(JSON.stringify(diagnostics).includes("La narración"),false,
    "retention diagnostics must not persist source text or excerpts");
  const malformed=JSON.parse(JSON.stringify(artifact));
  malformed.training.stateCarryGateDiagnostics.overall.histogram[0]+=1;
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(malformed),/Diagnósticos agregados de compuerta de retención inválidos/u);
});

test("preflights cumulative inference cost across ordered narrative spans",()=>{
  const first="Mara encontró la llave y la guardó cuidadosamente.";
  const second="Luis dejó la caja junto a la ventana abierta.";
  const cost=estimateNarrativeNeuralMemorySpanCost([first,second],24,12,"es-ES");
  const expectedTokens=2+
    sampleNarrativeSequenceTokens(first,256,"es-ES").length+
    1+sampleNarrativeSequenceTokens(second,256,"es-ES").length;
  assert.equal(cost.tokenSteps,expectedTokens);
  assert.equal(cost.operations,4*expectedTokens*12*(24+12));
  const longFirst="a ".repeat(10_000),longSecond="b ".repeat(10_000);
  assert.ok(estimateNarrativeNeuralMemorySpanCost([longFirst],128,128,"es-ES").operations<
    1_500_000_000);
  assert.ok(estimateNarrativeNeuralMemorySpanCost([longSecond],128,128,"es-ES").operations<
    1_500_000_000);
  assert.throws(()=>estimateNarrativeNeuralMemorySpanCost([
    longFirst,longSecond
  ],128,128,"es-ES"),/presupuesto acumulado de inferencia/u);
});


test("applies locale-sensitive Unicode case folding before recurrent tokenization", () => {
  assert.deepEqual(
    sampleNarrativeSequenceTokens("IĞDIR İZMİR", 16, "tr-TR"),
    ["ığdır", "izmir"]
  );
});

test("canonicalizes locale tags and keeps deterministic fallback for invalid locales", () => {
  assert.deepEqual(
    sampleNarrativeSequenceTokens("IĞDIR İZMİR", 16, "TR-tr"),
    ["ığdır", "izmir"]
  );
  assert.deepEqual(
    sampleNarrativeSequenceTokens("مرحبا بالعالم 你好世界", 16, "not_a_valid_locale"),
    ["مرحبا", "بالعالم", "你好世界"]
  );
});


test("preserves locale-sensitive casing when Intl.Segmenter is unavailable", () => {
  const originalSegmenter = Intl.Segmenter;
  try {
    Intl.Segmenter = class {
      constructor() { throw new RangeError("segmenter unavailable"); }
    };
    assert.deepEqual(
      sampleNarrativeSequenceTokens("IĞDIR İZMİR", 16, "tr-TR"),
      ["ığdır", "izmir"]
    );
  } finally {
    Intl.Segmenter = originalSegmenter;
  }
});


test("applies Turkic casing rules to Azerbaijani variants as well as Turkish", () => {
  assert.deepEqual(
    sampleNarrativeSequenceTokens("I İ", 8, "az-Latn"),
    ["ı", "i"]
  );
});


test("preserves Lithuanian dot-above casing for accented uppercase I", () => {
  assert.deepEqual(
    sampleNarrativeSequenceTokens("I\u0301", 8, "lt-LT"),
    ["i\u0307\u0301"]
  );
});
