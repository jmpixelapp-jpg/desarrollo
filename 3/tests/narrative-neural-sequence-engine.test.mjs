import test from "node:test";
import assert from "node:assert/strict";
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

test("undoes locale-specific class-prior distortion during inference and calibration",()=>{
  const labels=["signal-absent","signal-present"];
  const classWeights={"event:signal-absent":1,"event:signal-present":1};
  const localeWeights={
    "event:signal-absent:en/en-US":0.5,
    "event:signal-present:en/en-US":2
  };
  const weighted=correctClassWeightedProbabilities(labels,[0,0],"event",classWeights,localeWeights,"en/en-US");
  assert.ok(Math.abs(weighted[0]-0.8)<1e-12);
  assert.ok(Math.abs(weighted[1]-0.2)<1e-12);
  const noLocale=correctClassWeightedProbabilities(labels,[0,0],"event",classWeights,localeWeights);
  assert.ok(Math.abs(noLocale[0]-0.5)<1e-12);
  assert.ok(Math.abs(noLocale[1]-0.5)<1e-12);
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
  assert.throws(()=>model.calibrateDecisionThresholds(holdout),/calibration|Calibración|Fuga|Finalidad sintética|Partición/u);
});

test("trains one original recurrent neural model with eight simultaneous task heads",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:3,seed:44});
  const artifact=model.exportArtifact();
  assert.equal(artifact.architecture,NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE);
  assert.equal(Object.keys(artifact.heads).length,8);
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

test("routes external English specialist and project multilingual model by exact variant",()=>{
  const externalExamples=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    {...example("ext-"+task+"-a",task,"class-a"),language:"en",variant:"en",
      provenance:{origin:"external-corpus",sourceId:"approved-pd-fixture",workId:"ext-"+task,release:"1.0.0",licenseId:"CC0-1.0",rightsVerified:true,
        rightsEvidenceUrl:"https://example.org/rights/public-domain",jurisdiction:"Brazil",purpose:"training",split:"train"},
      continuity:{continuityId:"ext-"+task,sequenceIndex:0},
      rightsManifest:externalRightsFixture(),annotationProvenance:externalAnnotationFixture()},
    {...example("ext-"+task+"-b",task,"class-b"),language:"en",variant:"en",
      provenance:{origin:"external-corpus",sourceId:"approved-pd-fixture",workId:"ext-"+task,release:"1.0.0",licenseId:"CC0-1.0",rightsVerified:true,
        rightsEvidenceUrl:"https://example.org/rights/public-domain",jurisdiction:"Brazil",purpose:"training",split:"train"},
      continuity:{continuityId:"ext-"+task,sequenceIndex:1},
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
    continuity:{continuityId:"external-work",sequenceIndex:0},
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


test("groups multiple evidence spans from one chapter in explicit source-offset order",()=>{
  const chapterGrouped=train.map((row,index)=>{
    const continuityId=index%2===0?"story-chapter-a":"story-chapter-b";
    return {...row,provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex:Math.floor(index/2)%2,sequenceOffset:index}};
  });
  const model=NarrativeNeuralSequenceEngine.train(chapterGrouped,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301211
  });
  assert.equal(model.exportArtifact().training.continuityGroups,2);
  assert.equal(model.exportArtifact().training.continuityExamples,16);
  assert.equal(model.exportArtifact().training.maximumContinuityDepth,8);
});

test("rejects multiple distinct chapter spans when source offsets are absent or mixed",()=>{
  const missing=train.map((row,index)=>{
    const continuityId=index%2===0?"ambiguous-story-a":"ambiguous-story-b";
    return {...row,provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex:0}};
  });
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(missing,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301213
  }),/offsets de origen completos/u);
  const mixed=missing.map((row,index)=>index===0
    ? {...row,continuity:{...row.continuity,sequenceOffset:0}}
    : row);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(mixed,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301214
  }),/offsets de origen completos/u);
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
  const esEs=model.advanceMemory(text,"es","es-ES");
  const esMx=model.advanceMemory(text,"es","es-MX");
  assert.notDeepEqual(esEs.hiddenState,esMx.hiddenState);
});


test("keeps the current narrative span intact and samples opening, middle and ending of prior story",()=>{
  const prior=Array.from({length:20},(_,index)=>"prior"+index).join(" ");
  const current="alpha beta gamma";
  const sampled=sampleNarrativeContextTokens(prior,current,8);
  assert.deepEqual(sampled,["prior0","prior5","prior10","prior14","prior19","alpha","beta","gamma"]);
});

test("uses document-wide sampling while retaining prior evidence when the current narrative span exceeds the window",()=>{
  const current=Array.from({length:200},(_,index)=>"target"+index).join(" ");
  const sampled=sampleNarrativeContextTokens("old context",current,8);
  assert.equal(sampled.length,8);
  assert.deepEqual(sampled.slice(0,2),["old","context"]);
  assert.ok(sampled.includes("target0"));
  assert.equal(sampled.at(-1),"target199");
  assert.ok(sampled.slice(2).every(token=>token.startsWith("target")));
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


test("preserves recent cross-chapter evidence when the current passage exceeds the training context window", () => {
  const prior = "opening clue middle clue priorlast";
  const current = Array.from({ length: 20 }, (_, index) => "current" + index).join(" ");
  const tokens = sampleNarrativeContextTokens(prior, current, 8, "es-ES");
  assert.equal(tokens.length, 8);
  assert.ok(tokens.includes("opening"), "the opening of the prior narrative survives bounded sampling");
  assert.ok(tokens.includes("priorlast"), "the most recent prior evidence survives bounded sampling");
  assert.ok(tokens.indexOf("opening")<tokens.indexOf("priorlast"), "sampled history preserves source order");
  assert.ok(tokens.includes("current0"), "the current passage keeps its opening evidence");
  assert.ok(tokens.includes("current19"), "the current passage keeps its ending evidence");
});

test("keeps the complete current passage when it fits and fills only the remaining budget with prior context", () => {
  const tokens = sampleNarrativeContextTokens("older evidence recent evidence", "current opening current ending", 8, "es-ES");
  assert.deepEqual(tokens, ["older", "evidence", "recent", "evidence", "current", "opening", "current", "ending"]);
});

test("samples the full prior story in source order when the current passage leaves a short history budget",()=>{
  const tokens=sampleNarrativeContextTokens(
    "opening clue chapter-two revelation chapter-three ending",
    "current scene starts",8,"en"
  );
  assert.equal(tokens.length,8);
  assert.equal(tokens[0],"opening");
  assert.equal(tokens[4],"ending");
  assert.deepEqual(tokens.slice(-3),["current","scene","starts"]);
});


test("downweights external weak labels without discarding or reclassifying them",()=>{
  const weakAnnotation={status:"weak",method:"fixture weak labels",reviewerReference:"fixture-generator",
    reviewedAt:"2026-12-07",licenseId:"project-owned-internal",rightsVerified:true,
    rightsEvidenceUrl:"https://example.org/rights/weak-labels"};
  const external=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...["signal-absent","signal-present"].map((label,index)=>({
      ...example("weak-"+task+"-"+index,task,label),
      language:"en",variant:"en",
      continuity:{continuityId:"weak-work-"+task,sequenceIndex:index,sequenceOffset:index},
      provenance:{origin:"external-corpus",sourceId:"approved-source",workId:"weak-work-"+task,
        release:"1.0.0",licenseId:"CC0-1.0",rightsVerified:true,
        rightsEvidenceUrl:"https://example.org/rights/text",jurisdiction:"Brazil",
        purpose:"training",split:"train"},
      rightsManifest:externalRightsFixture(),
      annotationProvenance:weakAnnotation
    }))
  ]);
  const combined=[...train,...external];
  const base={allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:2,seed:61210,
    hardExampleMiningStrength:0};
  const conservative=NarrativeNeuralSequenceEngine.train(combined,{...base,externalWeakLabelLossWeight:0.25}).exportArtifact();
  const full=NarrativeNeuralSequenceEngine.train(combined,{...base,externalWeakLabelLossWeight:1}).exportArtifact();
  assert.equal(conservative.training.externalWeakLabelExamples,16);
  assert.equal(conservative.training.externalWeakLabelLossWeight,0.25);
  assert.equal(conservative.training.meanExternalWeakLabelLossWeight,0.25);
  assert.equal(full.training.externalWeakLabelLossWeight,1);
  assert.equal(full.training.meanExternalWeakLabelLossWeight,1);
  assert.equal(conservative.training.examplesSeen,combined.length);
  assert.notDeepEqual(conservative.heads,full.heads,
    "weak-label confidence weight must change the actual gradient updates");
});
test("applies online hard-example weights from corrected target confidence and is reproducible",()=>{
  const balanced=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:5},(_,index)=>({
      ...example(task+"-absent-"+index,task,"signal-absent"),
      text:index===0?"rarely observed counterexample with unusual lexical structure": "ordinary recurring narrative passage with stable vocabulary "+index
    })),
    ...Array.from({length:5},(_,index)=>({
      ...example(task+"-present-"+index,task,"signal-present"),
      text:index===0?"unexpected difficult positive example with a different narrative construction": "ordinary recurring positive narrative passage with stable vocabulary "+index
    }))
  ]);
  const base={allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:4,seed:44117};
  const disabled=NarrativeNeuralSequenceEngine.train(balanced,{...base,hardExampleMiningStrength:0}).exportArtifact();
  const mined=NarrativeNeuralSequenceEngine.train(balanced,{...base,hardExampleMiningStrength:2}).exportArtifact();
  const repeated=NarrativeNeuralSequenceEngine.train(balanced,{...base,hardExampleMiningStrength:2}).exportArtifact();
  assert.equal(disabled.training.hardExampleMining.enabled,false);
  assert.equal(disabled.training.hardExampleMining.reweightedExamples,0);
  assert.equal(disabled.training.hardExampleMining.upweightRate,0);
  assert.equal(disabled.training.hardExampleMining.meanWeight,1);
  assert.equal(mined.training.hardExampleMining.enabled,true);
  assert.equal(mined.training.hardExampleMining.strength,2);
  assert.ok(mined.training.hardExampleMining.meanWeight>1);
  assert.ok(mined.training.hardExampleMining.maximumWeight<=3);
  assert.ok(mined.training.hardExampleMining.upweightRate>=0&&mined.training.hardExampleMining.upweightRate<=1);
  assert.deepEqual(mined,repeated,"same seed and hard-example strength must reproduce the same checkpoint");
  assert.notDeepEqual(disabled.heads,mined.heads,"hard-example mining must alter gradient updates");
  assert.equal(mined.training.examplesSeen,balanced.length,
    "hard-example mining must keep every original sample in every epoch");
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(balanced,{...base,hardExampleMiningStrength:4.1}),
    /hardExampleMiningStrength/u);
});


test("balances training contribution by exact language-variant pair within each task and class", () => {
  const localeImbalanced = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task =>
    ["signal-absent", "signal-present"].flatMap(label => [
      ...Array.from({ length: 8 }, (_, index) =>
        example(task + "-es-" + label + "-" + index, task, label)),
      example(task + "-en-" + label, task, label)
    ])
  ).map(item => item.id.includes("-en-")
    ? { ...item, language: "en", variant: "en-US" }
    : item);
  const report = NarrativeNeuralSequenceEngine.train(localeImbalanced, {
    allowSyntheticTestData: true,
    tokenSize: 16,
    hiddenSize: 8,
    maxTokens: 16,
    epochs: 1,
    seed: 20261210
  }).exportArtifact().training;
  const common = report.localeLossWeights["event:signal-absent:es/es-ES"];
  const rare = report.localeLossWeights["event:signal-absent:en/en-US"];
  assert.ok(rare > common, "La variante con menor cobertura debe recibir mayor peso por ejemplo.");
  assert.ok(Math.abs((8 * common + rare) / 9 - 1) < 1e-9,
    "La ponderación media por ejemplo debe conservarse en 1 dentro de tarea/clase.");
  assert.ok(report.localeBalance.maximumWeight / report.localeBalance.minimumWeight <=
    report.localeBalance.maximumRatio + 1e-9);
  assert.equal(report.localeBalance.strategy, "sqrt-inverse-task-class-locale-variant-frequency-v1");
  assert.equal(report.localeBalance.groups, 32);
});
