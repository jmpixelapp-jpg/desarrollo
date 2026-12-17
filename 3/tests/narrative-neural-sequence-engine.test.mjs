import test from "node:test";
import assert from "node:assert/strict";
import { correctClassWeightedProbabilities, NarrativeNeuralSequenceEngine, NARRATIVE_NEURAL_SEQUENCE_TASKS, NARRATIVE_NEURAL_SEQUENCE_ARCHITECTURE, NARRATIVE_NEURAL_CLASS_LOSS_WEIGHT_EXPONENT, NARRATIVE_NEURAL_MAX_CLASS_LOSS_WEIGHT_RATIO, sampleNarrativeSequenceTokens, sampleNarrativeContextTokens, selectNarrativeNeuralSequenceEngineForDocument, selectNarrativeNeuralRecallAwareThreshold } from "../dist/index.js";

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

test("prefers calibration thresholds meeting the positive precision-enrichment floor when feasible",()=>{
  const rows=[
    ...[0.95,0.9,0.85,...Array(7).fill(0.2)].map(probability=>({probability,positive:true})),
    ...Array(30).fill(0.8).map(probability=>({probability,positive:false})),
    ...Array(60).fill(0.1).map(probability=>({probability,positive:false}))
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows);
  let tp=0,fp=0,tn=0,fn=0;
  for(const row of rows){
    const predicted=row.probability>=threshold;
    if(row.positive&&predicted)tp++;
    else if(row.positive)fn++;
    else if(predicted)fp++;
    else tn++;
  }
  const precision=tp/(tp+fp);
  const recall=tp/(tp+fn);
  const negativeRecall=tn/(tn+fp);
  assert.ok(precision>=1.5*(10/100),"La precisión calibrada debe superar 1,5x la prevalencia cuando existe un umbral viable.");
  assert.ok((recall+negativeRecall)/2>0.5,"La selección no debe sacrificar el baseline balanceado.");
});

test("supports a stricter calibration-only precision enrichment floor",()=>{
  const rows=[
    ...[0.99,0.97,0.95,0.93,0.91,0.2,0.19,0.18,0.17,0.16].map(probability=>({probability,positive:true})),
    ...Array(30).fill(0.8).map(probability=>({probability,positive:false})),
    ...Array(60).fill(0.1).map(probability=>({probability,positive:false}))
  ];
  const threshold=selectNarrativeNeuralRecallAwareThreshold(rows,2);
  let tp=0,fp=0,tn=0,fn=0;
  for(const row of rows){
    const predicted=row.probability>=threshold;
    if(row.positive&&predicted)tp++;
    else if(row.positive)fn++;
    else if(predicted)fp++;
    else tn++;
  }
  assert.ok(tp/(tp+fp)>=2*(10/100));
  assert.ok((tp/(tp+fn)+tn/(tn+fp))/2>0.5);
  assert.throws(()=>selectNarrativeNeuralRecallAwareThreshold(rows,0),/entre 0 y 10/u);
});

test("normalizes extreme finite calibration weights without changing the selected threshold",()=>{
  const rows=[
    {probability:0.95,positive:true,weight:1e308},
    {probability:0.80,positive:true,weight:5e307},
    {probability:0.70,positive:false,weight:1e307},
    {probability:0.20,positive:false,weight:1e308},
    {probability:0.10,positive:false,weight:1e308}
  ];
  const scaled=rows.map(row=>({...row,weight:row.weight/1e308}));
  assert.equal(selectNarrativeNeuralRecallAwareThreshold(rows),
    selectNarrativeNeuralRecallAwareThreshold(scaled));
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
  const calibrated=model.calibrateDecisionThresholds(calibration,[...train.map(x=>({...x,provenance:{...x.provenance,origin:"project-original"}})),...calibration]);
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
  assert.equal(artifact.recurrentCarryBias.length,artifact.hiddenSize);
  assert.equal(artifact.recurrentCarryInputWeights.length,artifact.hiddenSize);
  assert.ok(artifact.recurrentCarryInputWeights.every(row=>row.length===artifact.tokenSize));
  assert.ok(artifact.recurrentCarryInputWeights.every(row=>row.every(value=>Number.isFinite(value)&&Math.abs(value)<=10)));
  assert.ok(Number.isFinite(artifact.training.recurrentCarryRate)&&artifact.training.recurrentCarryRate>0.05&&artifact.training.recurrentCarryRate<0.99);
  assert.equal(artifact.training.gradientClipNorm,1000);
  assert.equal(artifact.training.gradientClippedSteps,0);
  assert.equal(artifact.training.priorContextSamplingStrategy,"recent-tail-v1");
  assert.equal(Object.keys(artifact.heads).length,8);
  assert.equal(artifact.training.examplesSeen,16);
  assert.ok(artifact.training.tokenVectorCacheHits>0,"El lote reutiliza vectores de tokens repetidos.");
  assert.ok(artifact.training.tokenVectorCacheEntries>0);
  assert.ok(artifact.training.tokenVectorCacheEntries<=65536);
  assert.ok(Number.isFinite(artifact.training.finalTrainingLoss));
  assert.equal(artifact.training.trainingAccuracyByTask.event.examples,2);
  assert.ok(model.predict("event","La reina abrió la puerta y salió.",0).confidence>0);
});
test("binds recurrent memory state identity to input-conditioned carry weights",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:44092
  });
  const artifact=model.exportArtifact();
  const changed={
    ...artifact,
    recurrentCarryInputWeights:artifact.recurrentCarryInputWeights.map((row,h)=>
      row.map((value,i)=>h===0&&i===0?value+0.01:value))
  };
  const other=NarrativeNeuralSequenceEngine.fromArtifact(changed);
  assert.notEqual(other.memoryModelVersion,model.memoryModelVersion);
  const state=model.advanceMemory("Mara recuerda la llave y vuelve a la casa.","es","es-ES");
  assert.throws(()=>other.predictFromMemoryState("memory",state),/Estado de memoria incompatible/u);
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

test("persistent classification uses the same final-plus-max recurrent pooling as training",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:8,epochs:2,seed:53011
  });
  const text=Array.from({length:48},(_,index)=>
    index%3===0?"Mara encontró la carta junto al río.":
      index%3===1?"Después recordó la promesa de su hermano.":
        "La puerta permaneció cerrada hasta el amanecer."
  ).join(" ");
  const state=model.advanceMemory(text,"es","es-ES");
  const artifact=model.exportArtifact();
  const head=artifact.heads.event;
  const pooled=state.hiddenState.map((value,index)=>0.5*(value+state.maxState[index]));
  const pooledProbabilities=correctClassWeightedProbabilities(
    head.labels,
    head.weights.map((row,index)=>row.reduce((sum,weight,hidden)=>sum+weight*pooled[hidden],head.bias[index])),
    "event",artifact.training.classLossWeights
  );
  const expected= head.labels.map((label,index)=>({label,probability:pooledProbabilities[index]}))
    .sort((a,b)=>b.probability-a.probability||(a.label<b.label?-1:a.label>b.label?1:0));
  const actual=model.predictFromMemoryState("event",state,0);
  assert.deepEqual(actual.alternatives,expected);
  assert.equal(state.maxState.length,artifact.hiddenSize);
  assert.ok(state.maxState.every((value,index)=>value>=state.hiddenState[index]-1e-12));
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
  const firstText="Mara encontró la carta y recordó la promesa.";
  const secondText="Al día siguiente regresó a la casa.";
  const first=model.advanceMemory(firstText,"es","es-ES");
  const second=model.advanceMemory(secondText,"es","es-ES",first);
  const fresh=model.advanceMemory(secondText,"es","es-ES");
  const combined=model.advanceMemory(firstText+" "+secondText,"es","es-ES");
  assert.equal(first.chaptersSeen,1);
  assert.equal(second.chaptersSeen,2);
  assert.ok(second.processedChunks>first.processedChunks);
  assert.notDeepEqual(second.hiddenState,fresh.hiddenState);
  assert.ok(second.maxState.every((value,index)=>value>=first.maxState[index]-1e-12));
  // Chapter-by-chapter processing must equal one continuous pass: locale
  // markers occur once and the pooled max activation survives chapter edges.
  assert.deepEqual(second.hiddenState,combined.hiddenState);
  assert.deepEqual(second.maxState,combined.maxState);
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
  const outOfRangeMax={...state,maxState:state.maxState.map((value,index)=>index===0?1.001:value)};
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",outOfRangeMax),
    /no corresponde a este modelo/u);
  assert.throws(()=>model.predictFromMemoryState("memory",outOfRangeMax),
    /incompatible con el checkpoint/u);
  const legacyState={...state};delete legacyState.maxState;
  assert.throws(()=>model.advanceMemory("Mara volvió a casa.","es","es-ES",legacyState),
    /no corresponde a este modelo/u);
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
  assert.equal(model.exportArtifact().training.maximumContinuityDepth,5);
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

test("reports real token-level differences between context sampling strategies during training",()=>{
  const prior=Array.from({length:24},(_,index)=>"history"+index).join(" ");
  const examples=[];
  for(let group=0;group<8;group+=1){
    const workId="synthetic-context-work-"+group;
    const makeExample=(sequenceIndex,text,label)=>({
      ...example(workId+"-"+sequenceIndex,"dialogue",label,"train",workId),
      text,language:"en",variant:"en-US",
      continuity:{continuityId:workId,sequenceIndex}
    });
    examples.push(makeExample(0,prior,"signal-absent"));
    examples.push(makeExample(1,"current alpha beta group"+group,"signal-present"));
  }
  for(const task of ["character","memory","event","reference","temporal","causal","coherence"]){
    const workId="synthetic-context-extra-"+task;
    examples.push(
      {...example(workId+"-negative",task,"signal-absent","train",workId),language:"en",variant:"en-US"},
      {...example(workId+"-positive",task,"signal-present","train",workId),language:"en",variant:"en-US"}
    );
  }
  const model=NarrativeNeuralSequenceEngine.train(examples,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:12,epochs:1,seed:3012026
  });
  assert.equal(model.exportArtifact().training.contextSamplingInputComparison.strategyCompared,"global-plus-recent-v2");
  assert.equal(model.exportArtifact().training.contextSamplingInputComparison.examplesWithPrior,8);
  assert.equal(model.exportArtifact().training.contextSamplingInputComparison.differingExamples,8);
  assert.ok(model.exportArtifact().training.contextSamplingInputComparison.differingTokenPositions>0);
  assert.ok(model.exportArtifact().training.contextSamplingInputComparison.differingTokenPositions >=
    model.exportArtifact().training.contextSamplingInputComparison.differingExamples,
  "each affected example must contribute at least one changed token position");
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
  assert.ok(artifact.training.limitations.some(message=>message.includes(
    "event:"+artifact.training.classLossWeightExponentByTask.event)),
    "the training report must disclose the effective per-task class-loss exponent");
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



test("validates input-conditioned recurrent carry activation metadata range",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:44091
  });
  const artifact=model.exportArtifact();
  const rounded={...artifact,training:{
    ...artifact.training,recurrentCarryRate:artifact.training.recurrentCarryRate+4e-7
  }};
  assert.doesNotThrow(()=>NarrativeNeuralSequenceEngine.fromArtifact(rounded));
  const invalid={...artifact,training:{...artifact.training,recurrentCarryRate:1.000001}};
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact(invalid),/tasa media de compuerta recurrente/u);
});

test("preserves a measurable BPTT path beyond sixteen tokens on DATA-77-compatible sequence training",()=>{
  const longTrain=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>
    Array.from({length:4},(_,index)=>{
      const label=index%2===0?"signal-present":"signal-absent";
      const text=Array.from({length:90},(_,token)=>"personaje"+token).join(" ");
      return {...example("long-"+task+"-"+index,task,label),text};
    }));
  const model=NarrativeNeuralSequenceEngine.train(longTrain,{
    allowSyntheticTestData:true,tokenSize:24,hiddenSize:12,maxTokens:64,epochs:1,seed:91301
  });
  const artifact=model.exportArtifact();
  assert.equal(artifact.recurrentCarryBias.length,artifact.hiddenSize);
  assert.equal(artifact.recurrentCarryInputWeights.length,artifact.hiddenSize);
  assert.ok(Number.isFinite(artifact.training.recurrentCarryRate)&&artifact.training.recurrentCarryRate>0.05&&artifact.training.recurrentCarryRate<0.99);
  assert.ok(artifact.training.temporalStateGradientNormByLag["lag-16-plus"].tokens>0);
  assert.ok(artifact.training.temporalStateGradientNormByLag["lag-16-plus"].relativeToLagZero>0.001);
  assert.ok(artifact.training.temporalGradientNormByLag["lag-16-plus"].tokens>0);
  assert.ok(artifact.training.temporalGradientNormByLag["lag-16-plus"].relativeToLagZero>0,
    "candidate-state BPTT must carry a nonzero gradient beyond sixteen tokens");
  for(const bucket of ["lag-0","lag-1","lag-2-3","lag-4-7","lag-8-15","lag-16-plus"]){
    const state=artifact.training.temporalStateGradientNormByLag[bucket];
    const candidate=artifact.training.temporalGradientNormByLag[bucket];
    assert.ok(Number.isSafeInteger(state.tokens)&&state.tokens>0, "missing state-gradient samples for "+bucket);
    assert.ok(Number.isSafeInteger(candidate.tokens)&&candidate.tokens>0, "missing candidate-gradient samples for "+bucket);
    assert.ok(Number.isFinite(state.meanNorm)&&state.meanNorm>=0, "invalid state-gradient norm for "+bucket);
    assert.ok(Number.isFinite(candidate.meanNorm)&&candidate.meanNorm>=0, "invalid candidate-gradient norm for "+bucket);
    assert.ok(Number.isFinite(state.relativeToLagZero)&&state.relativeToLagZero>=0,
      "invalid state-gradient ratio for "+bucket);
    assert.ok(Number.isFinite(candidate.relativeToLagZero)&&candidate.relativeToLagZero>=0,
      "invalid candidate-gradient ratio for "+bucket);
  }
  assert.ok(model.advanceMemory(longTrain[0].text,"es","es-ES").hiddenState.every(
    value=>Number.isFinite(value)&&value>=-1&&value<=1
  ));
});

test("applies full inverse-frequency exponent to memory while retaining baseline weights on other heads",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4401,
    classLossWeightExponent:0.5,classLossWeightExponentByTask:{memory:1.0}
  });
  const weights=model.exportArtifact().training.classLossWeightExponentByTask;
  assert.equal(weights.memory,1.0);
  assert.equal(weights.character,0.5);
  assert.equal(weights.dialogue,0.5);
});
test("rejects checkpoints with missing or inconsistent learned recurrent carry gates",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4400
  });
  const artifact=model.exportArtifact();
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,recurrentCarryBias:[]
  }),/Sesgos de compuerta recurrente inválidos/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,recurrentCarryInputWeights:[]
  }),/Pesos de entrada de compuerta recurrente inválidos/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,recurrentCarryInputWeights:artifact.recurrentCarryInputWeights.map((row,h)=>h===0?row.map((value,i)=>i===0?10.01:value):row)
  }),/Pesos de entrada de compuerta recurrente inválidos/u);
  assert.throws(()=>NarrativeNeuralSequenceEngine.fromArtifact({
    ...artifact,training:{...artifact.training,recurrentCarryRate:1.1}
  }),/tasa media de compuerta recurrente/u);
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
test("isolates task-head learning from shared recurrent BPTT gradients",()=>{
  const imbalancedTraining=[
    ...train,
    ...Array.from({length:6},(_,index)=>example("event-extra-negative-"+index,"event","class-b"))
  ];
  const frozenScales=Object.fromEntries(NARRATIVE_NEURAL_SEQUENCE_TASKS.map(task=>[task,0]));
  const common={
    tokenSize:16,hiddenSize:8,maxTokens:8,epochs:1,learningRate:0.025,seed:301215,
    allowSyntheticTestData:true,recurrentGradientScaleByTask:frozenScales
  };
  const baseline=NarrativeNeuralSequenceEngine.train(imbalancedTraining,{
    ...common,classLossWeightExponentByTask:{event:0.35}
  }).exportArtifact();
  const reweighted=NarrativeNeuralSequenceEngine.train(imbalancedTraining,{
    ...common,classLossWeightExponentByTask:{event:0.65}
  }).exportArtifact();
  assert.deepEqual(reweighted.inputWeights,baseline.inputWeights);
  assert.deepEqual(reweighted.recurrentWeights,baseline.recurrentWeights);
  assert.deepEqual(reweighted.recurrentBias,baseline.recurrentBias);
  assert.deepEqual(reweighted.recurrentCarryBias,baseline.recurrentCarryBias);
  assert.deepEqual(reweighted.recurrentCarryInputWeights,baseline.recurrentCarryInputWeights);
  assert.notDeepEqual(reweighted.heads.event.weights,baseline.heads.event.weights,
    "La cabeza de evento debe seguir aprendiendo aunque su gradiente recurrente esté aislado.");
  assert.deepEqual(reweighted.training.recurrentGradientScaleByTask,frozenScales);
  assert.throws(()=>NarrativeNeuralSequenceEngine.train(train,{
    allowSyntheticTestData:true,recurrentGradientScaleByTask:{event:1.5}
  }),/entre 0 y 1/u);
});



test("uses only original development and calibration partitions as prior reference and rejects test leakage",()=>{
  const model=NarrativeNeuralSequenceEngine.train(train,{allowSyntheticTestData:true,tokenSize:16,hiddenSize:8,maxTokens:16,epochs:1,seed:4488});
  const calibration=NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task=>[
    ...Array.from({length:6},(_,index)=>example("prior-cal-"+task+"-absent-"+index,task,"class-a","calibration","prior-cal-work-"+task+"-absent-"+index)),
    ...Array.from({length:2},(_,index)=>example("prior-cal-"+task+"-present-"+index,task,"class-b","calibration","prior-cal-work-"+task+"-present-"+index))
  ]).map(x=>({...x,provenance:{...x.provenance,origin:"project-original"}}));
  const calibrated=model.calibrateDecisionThresholds(calibration,calibration);
  assert.ok(Object.values(calibrated.exportArtifact().decisionThresholds).every(value=>Number.isFinite(value)));
  const testReference=calibration.map(x=>({...x,provenance:{...x.provenance,split:"test",purpose:"evaluation"}}));
  assert.throws(()=>model.calibrateDecisionThresholds(calibration,testReference),/test está prohibido/u);
});
