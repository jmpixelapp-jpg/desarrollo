import test from "node:test";
import assert from "node:assert/strict";
import { correctClassWeightedProbabilities, NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS, NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE, NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT, NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO, NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS, sampleNarrativeSequenceTokens, sampleNarrativeContextTokens, selectNarrativeNeuralSequenceEngineForDocument } from "../dist/index.js";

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

test("trains over complete prior/current narrative context while truncating only the BPTT gradient horizon",()=>{
  const orderedTrain=train.map(row=>{
    const continuityId="streamed-"+row.task;
    const sequenceIndex=row.label==="class-a"?0:1;
    const chapter=Array.from({length:12},(_,index)=>
      "Mara recordó la carta y el cambio narrativo "+index+".").join(" ");
    return {...row,text:chapter+" "+row.label,
      provenance:{...row.provenance,workId:continuityId},
      continuity:{continuityId,sequenceIndex}};
  });
  const tokenCounts=orderedTrain.map(row=>{
    const prior=orderedTrain.find(candidate=>candidate.task===row.task&&
      candidate.continuity.sequenceIndex<row.continuity.sequenceIndex);
    const completeText=prior?prior.text+" "+row.text:row.text;
    return sampleNarrativeSequenceTokens(completeText,256,row.variant).length;
  });
  const expectedTokens=tokenCounts.reduce((sum,count)=>sum+count,0);
  const expectedOperations=tokenCounts.reduce((sum,count)=>{
    const sequenceLength=count+2;
    return sum+sequenceLength*2*8*(16+8)+Math.min(sequenceLength,8)*8*(16+16);
  },0);
  const model=NarrativeNeuralSequenceEngine.train(orderedTrain,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1,seed:4511
  });
  const report=model.exportArtifact().training;
  assert.equal(report.continuityGroups,8);
  assert.equal(report.continuityExamples,16);
  assert.equal(report.sampledExamples,0);
  assert.equal(report.truncatedBpttExamples,16);
  assert.equal(report.backpropagationHorizonTokens,8);
  assert.equal(report.totalSequenceTokens,expectedTokens);
  assert.equal(report.trainingOperations,expectedOperations,
    "the estimate must count forward MACs and the extra input/recurrent BPTT gradients");
  assert.ok(report.totalSequenceTokens>orderedTrain.length*8);
  assert.equal(report.averageTokenCoverage,1);
  assert.ok(report.trainingOperations>0&&report.trainingOperations<=NARRATIVE_NEURAL_MAX_TRAINING_OPERATIONS);
  assert.deepEqual(NarrativeNeuralSequenceEngine.fromArtifact(
    JSON.parse(JSON.stringify(model.exportArtifact()))
  ).exportArtifact(),model.exportArtifact());
});

test("chapter-by-chapter recurrent inference is identical to one concatenated stream",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1,seed:4512
  });
  const firstChapter="Mara encontró una carta y recordó la promesa.";
  const secondChapter="Al día siguiente abrió la puerta y regresó.";
  const first=model.advanceMemory(firstChapter,"es","es-ES",undefined,"novel-4512");
  const continued=model.advanceMemory(secondChapter,"es","es-ES",first,"novel-4512");
  const concatenated=model.advanceMemory(firstChapter+" "+secondChapter,"es","es-ES",undefined,"novel-4512");
  assert.deepEqual(continued.hiddenState,concatenated.hiddenState);
  assert.equal(continued.chaptersSeen,2);
  assert.equal(concatenated.chaptersSeen,1);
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
  const continuityId="shared-document-test";
  const batch=model.predictAllForDocument(chapter,"es","es-ES",0,undefined,continuityId);
  assert.deepEqual(Object.keys(batch.predictions).sort(),[...NARRATIVE_NEURAL_SEQUENCE_TASKS].sort());
  assert.equal(batch.memoryState.chaptersSeen,1);
  assert.ok(batch.memoryState.processedChunks>1);
  assert.equal(batch.memoryState.processedChunks,model.advanceMemory(chapter,"es","es-ES",undefined,continuityId).processedChunks);
  const independent=model.advanceMemory(chapter,"es","es-ES",undefined,continuityId);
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

test("rejects one recurrent continuity group that mixes exact locales or source releases",()=>{
  const mixedLocales=train.map((row,index)=>({
    ...row,
    language:index===0?"en":"es",
    variant:index===0?"en-US":"es-ES",
    provenance:{...row.provenance,workId:"mixed-locale-continuity"},
    continuity:{continuityId:"mixed-locale-continuity",sequenceIndex:index}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(mixedLocales,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1
  }),/no puede mezclar idiomas, variantes, fuentes, obras, releases o licencias/u);

  const mixedSources=train.map((row,index)=>({
    ...row,
    provenance:{
      ...row.provenance,
      sourceId:index===0?"source-a":"source-b",
      workId:"mixed-source-continuity"
    },
    continuity:{continuityId:"mixed-source-continuity",sequenceIndex:index}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(mixedSources,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1
  }),/no puede mezclar idiomas, variantes, fuentes, obras, releases o licencias/u);
});

test("requires explicit offsets to order multiple distinct spans from the same chapter",()=>{
  const unordered=train.map((row,index)=>({
    ...row,
    provenance:{...row.provenance,workId:"unordered-chapter-work"},
    continuity:{
      continuityId:"unordered-chapter-work",
      sequenceIndex:0,
      ...(index===0?{sequenceOffset:0}:{})
    }
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(unordered,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1
  }),/sequenceOffset explícito/u);

  const ordered=train.map((row,index)=>({
    ...row,
    provenance:{...row.provenance,workId:"ordered-chapter-work"},
    continuity:{
      continuityId:"ordered-chapter-work",
      sequenceIndex:0,
      sequenceOffset:index*100
    }
  }));
  const model=NarrativeNeuralSequenceEngine.train(ordered,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1,seed:8841
  });
  assert.equal(model.exportArtifact().training.continuityGroups,1);
  assert.equal(model.exportArtifact().training.continuityExamples,16);
  assert.ok(model.exportArtifact().training.maximumContinuityDepth>1);
});

test("does not silently deduplicate identical same-chapter spans without source offsets",()=>{
  const repeatedSpans=train.map(row=>({
    ...row,
    text:"La misma frase aparece dos veces en la narración.",
    provenance:{...row.provenance,workId:"repeated-identical-span-work"},
    continuity:{continuityId:"repeated-identical-span-work",sequenceIndex:0}
  }));
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(repeatedSpans,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1
  }),/sequenceOffset explícito/u);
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
  const first=model.advanceMemory("Mara encontró la carta y recordó la promesa.","es","es-ES",undefined,"novel-memory-a");
  const second=model.advanceMemory("Al día siguiente regresó a la casa.","es","es-ES",first,"novel-memory-a");
  const fresh=model.advanceMemory("Al día siguiente regresó a la casa.","es","es-ES",undefined,"novel-memory-b");
  assert.equal(first.chaptersSeen,1);
  assert.equal(second.chaptersSeen,2);
  assert.ok(second.processedChunks>first.processedChunks);
  assert.notDeepEqual(second.hiddenState,fresh.hiddenState);
  assert.equal(second.continuityId,"novel-memory-a");
  assert.throws(()=>model.advanceMemory("Otro capítulo.","es","es-ES",first,"novel-memory-b"),/otra obra/u);
  assert.throws(()=>model.advanceMemory("Otro capítulo.","es","es-ES",first),/ContinuityId explícito/u);
  assert.throws(()=>model.advanceMemory("Otro capítulo.","es","es-MX",first,"novel-memory-a"),/no cubre/u);
  assert.throws(()=>model.predictFromMemoryState("event",{...second,continuityId:" "}),/obra/u);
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
      continuity:{continuityId:"ext-"+task,sequenceIndex:0,sequenceScope:{
        sequenceIndexes:[0,1],evidenceUrl:"https://example.org/source-toc/ext-"+task,
        reviewerReference:"fixture-sequence-reviewer",reviewedAt:"2026-12-07",
        method:"fixture-only complete table-of-contents review"
      }},
      rightsManifest:externalRightsFixture(),annotationProvenance:externalAnnotationFixture()},
    {...example("ext-"+task+"-b",task,"class-b"),language:"en",variant:"en",
      provenance:{origin:"external-corpus",sourceId:"approved-pd-fixture",workId:"ext-"+task,release:"1.0.0",licenseId:"CC0-1.0",rightsVerified:true,
        rightsEvidenceUrl:"https://example.org/rights/public-domain",jurisdiction:"Brazil",purpose:"training",split:"train"},
      continuity:{continuityId:"ext-"+task,sequenceIndex:1,sequenceScope:{
        sequenceIndexes:[0,1],evidenceUrl:"https://example.org/source-toc/ext-"+task,
        reviewerReference:"fixture-sequence-reviewer",reviewedAt:"2026-12-07",
        method:"fixture-only complete table-of-contents review"
      }},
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
  assert.equal(artifact.version,"0.6.2");
  assert.ok(artifact.trainingWorkHashes.length>0);
  assert.ok(artifact.trainingWorkHashes.every(value=>/^[a-f0-9]{64}$/u.test(value)));
  const legacyHash=JSON.parse(JSON.stringify(artifact));
  legacyHash.trainingWorkHashes[0]="deadbeef";
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(legacyHash),/Hashes de obras inválidos/u);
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

test("admits only CC0/public-domain licenses and blocks broader external licenses",()=>{
  const makeExternal=(licenseId="CC0-1.0")=>({
    ...train[0],
    id:"external-"+licenseId,
    provenance:{...train[0].provenance,origin:"external-corpus",sourceId:"approved-source",
      workId:"external-work",release:"1.0.0",licenseId,rightsVerified:true,
      rightsEvidenceUrl:"https://example.org/rights/text",jurisdiction:"Brazil"},
    continuity:{continuityId:"external-work",sequenceIndex:0,sequenceScope:{
      sequenceIndexes:[0],evidenceUrl:"https://example.org/source-toc/external-work",
      reviewerReference:"fixture-sequence-reviewer",reviewedAt:"2026-12-07",
      method:"fixture-only source table-of-contents review"
    }},
    rightsManifest:externalRightsFixture(licenseId),
    variantReview:{status:"approved",reviewerReference:"fixture-locale-reviewer",reviewedAt:"2026-12-07",
      method:"fixture exact-variant review",evidenceUrl:"https://example.org/variant"},
    annotationProvenance:externalAnnotationFixture()
  });
  for(const licenseId of ["CC0-1.0","public-domain","PUBLIC-DOMAIN-MARK-1.0"]){
    const admitted=makeExternal(licenseId);
    if(licenseId==="CC-BY-SA-4.0")admitted.rightsManifest.rightsLayers[0].shareAlikeRequired=true;
    assert.doesNotThrow(()=>NarrativeNeuralSequenceEngine.train([admitted,...train.slice(1)],{allowSyntheticTestData:true}));
  }
  for(const licenseId of ["CC-BY-3.0","CC-BY-4.0","CC-BY-SA-3.0","CC-BY-SA-4.0","CC-BY-NC-4.0","CC-BY-NC-SA-4.0","CC-BY-ND-4.0","CC-BY-NC-ND-4.0"]){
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
  assert.throws(()=>NarrativeNeuralSequenceEngine.train([mit,...train.slice(1)],{allowSyntheticTestData:true}),/Corpus externo bloqueado|etiquetas externas/u);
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
  assert.throws(()=>second.advanceMemory("Mara volvió a casa.","es","es-ES",state,state.continuityId),/no corresponde a este modelo/u);
  assert.throws(()=>second.predictFromMemoryState("memory",state),/incompatible con el checkpoint/u);
});


test("rejects forged or numerically impossible persistent recurrent memory states",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:1,seed:6103
  });
  const state=model.advanceMemory("Mara recordó la promesa.","es","es-ES");
  const outOfRange={...state,hiddenState:state.hiddenState.map((value,index)=>index===0?1.001:value)};
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",outOfRange,state.continuityId),
    /no corresponde a este modelo/u);
  assert.throws(()=>model.predictFromMemoryState("memory",outOfRange),
    /incompatible con el checkpoint/u);
  const inconsistentCounters={...state,processedChunks:0,chaptersSeen:2};
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",inconsistentCounters,state.continuityId),
    /no corresponde a este modelo/u);
  const legacyState={...state};
  delete legacyState.memoryStateVersion;
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",legacyState,state.continuityId),
    /no corresponde a este modelo/u);
  assert.throws(()=>model.predictFromMemoryState("memory",legacyState),
    /incompatible con el checkpoint\/obra/u);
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
      continuity:{continuityId,sequenceIndex:Math.floor(index/2)%2,sequenceOffset:index}};
  });
  const model=NarrativeNeuralSequenceEngine.train(chapterGrouped,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:2,seed:301211
  });
  assert.equal(model.exportArtifact().training.continuityGroups,2);
  assert.equal(model.exportArtifact().training.continuityExamples,16);
  assert.equal(model.exportArtifact().training.maximumContinuityDepth,8);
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

test("uses every locale-aware training token and truncates only the BPTT gradient horizon",()=>{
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
  assert.equal(report.truncatedBpttExamples,16);
  assert.equal(report.backpropagationHorizonTokens,32);
  assert.equal(report.averageTokenCoverage,1);
  assert.ok(report.totalSequenceTokens>16*32);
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


test("persists calibration work hashes and rejects calibration/test leakage by work",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4492
  });
  assert.deepEqual(model.exportArtifact().calibrationWorkHashes,[]);
  const calibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:6},(_,index)=>example(
      "isolation-cal-"+task+"-absent-"+index,task,"class-a","calibration",
      "isolation-cal-work-"+task+"-absent-"+index
    )),
    ...Array.from({length:2},(_,index)=>example(
      "isolation-cal-"+task+"-present-"+index,task,"class-b","calibration",
      "isolation-cal-work-"+task+"-present-"+index
    ))
  ]).map(row=>({...row,provenance:{...row.provenance,origin:"project-original"}}));
  const calibrated=model.calibrateDecisionThresholds(calibration);
  const artifact=calibrated.exportArtifact();
  const calibrationHashes=artifact.calibrationWorkHashes;
  assert.equal(calibrationHashes.length,calibration.length);
  assert.deepEqual(calibrationHashes,[...calibrationHashes].sort());
  assert.ok(calibrationHashes.every(value=>/^[0-9a-f]{64}$/u.test(value)));
  assert.ok(!JSON.stringify(calibrationHashes).includes("isolation-cal-work"));

  const overlappingHoldout=[
    {...holdout[0],provenance:{...holdout[0].provenance,workId:calibration[0].provenance.workId}},
    ...holdout.slice(1)
  ];
  assert.throws(()=>calibrated.evaluate(overlappingHoldout),/Fuga calibration\/test por obra/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(artifact).evaluate(overlappingHoldout),
    /Fuga calibration\/test por obra/u);
  assert.equal(NarrativeNeuralSequenceEngine.fromArtifact(artifact).evaluate(holdout).examples,holdout.length);
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,calibrationWorkHashes:[...calibrationHashes,"invalid"]
  }),/Hashes de obras de calibración inválidos/u);
});


test("retains prior calibration work exclusions across repeated calibration calls",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4493
  });
  const makeCalibration=(prefix)=>NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:6},(_,index)=>example(
      prefix+"-"+task+"-absent-"+index,task,"class-a","calibration",
      prefix+"-work-"+task+"-absent-"+index
    )),
    ...Array.from({length:2},(_,index)=>example(
      prefix+"-"+task+"-present-"+index,task,"class-b","calibration",
      prefix+"-work-"+task+"-present-"+index
    ))
  ]).map(row=>({...row,provenance:{...row.provenance,origin:"project-original"}}));
  const first=makeCalibration("repeat-first");
  const second=makeCalibration("repeat-second");
  const once=model.calibrateDecisionThresholds(first);
  const twice=once.calibrateDecisionThresholds(second);
  const firstHash=once.exportArtifact().calibrationWorkHashes[0];
  const twiceHashes=twice.exportArtifact().calibrationWorkHashes;
  assert.ok(twiceHashes.includes(firstHash));
  assert.equal(twiceHashes.length,first.length+second.length);
  const overlapFirst=[
    {...holdout[0],provenance:{...holdout[0].provenance,workId:first[0].provenance.workId}},
    ...holdout.slice(1)
  ];
  const overlapSecond=[
    {...holdout[0],provenance:{...holdout[0].provenance,workId:second[0].provenance.workId}},
    ...holdout.slice(1)
  ];
  assert.throws(()=>twice.evaluate(overlapFirst),/Fuga calibration\/test por obra/u);
  assert.throws(()=>twice.evaluate(overlapSecond),/Fuga calibration\/test por obra/u);
  assert.equal(twice.evaluate(holdout).examples,holdout.length);
});
