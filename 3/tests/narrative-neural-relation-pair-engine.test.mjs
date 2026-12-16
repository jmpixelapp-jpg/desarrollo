import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralRelationPairEngine,
  NARRATIVE_NEURAL_RELATION_MODEL_VERSION,
  NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL,
  encodeNarrativeRelationEventFeatures
} from "../dist/narrative-neural-relation-pair-engine.js";
import { classifyNarrativeEventRelationsWithNeuralEngine, analyzeNarrativeDocumentRelationsWithNeuralEngine } from "../dist/narrative-neural-relation-evidence-adapter.js";

function pair(id, task, source, target, label, workId, split="train", language="es", variant="es") {
  const purpose = split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
  return {
    id, task, sourceEventText:source, targetEventText:target, relationLabel:label,
    language, variant,
    provenance:{
      origin:"project-original",sourceId:"project-authored-relation-fixture",
      workId,release:"1",licenseId:"project-created-internal",rightsVerified:true,
      purpose,split
    }
  };
}
function trainingRows() {
  const rows=[];
  for(let index=0;index<12;index+=1) {
    rows.push(pair("cause-"+index,"causal",
      "La lluvia comenzó sobre el camino "+index+".",
      "El camino se mojó por la lluvia "+index+".","cause-before","train-cause-"+index));
    rows.push(pair("prevent-"+index,"causal",
      "El muro bloqueó el agua "+index+".",
      "El pueblo permaneció seco "+index+".","prevent","train-prevent-"+index));
    rows.push(pair("before-"+index,"temporal",
      "Mara salió de casa "+index+".",
      "Después Mara llegó al puerto "+index+".","before","train-before-"+index));
    rows.push(pair("after-"+index,"temporal",
      "El puerto cerró "+index+".",
      "Más tarde el barco partió "+index+".","after","train-after-"+index));
    rows.push(pair("supports-"+index,"coherence",
      "La carta confirma la promesa "+index+".",
      "Mara cumple la promesa "+index+".","supports","train-support-"+index));
    rows.push(pair("contradicts-"+index,"coherence",
      "La carta afirma que Mara nunca viajó "+index+".",
      "Mara recuerda su viaje al norte "+index+".","contradicts","train-contradict-"+index));
  }
  return rows;
}
test("trains three directed relation heads and exposes class-level metrics",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:32,hiddenSize:24,epochs:8,learningRate:0.02,seed:20261208
  });
  const artifact=engine.exportArtifact();
  assert.equal(artifact.version,NARRATIVE_NEURAL_RELATION_MODEL_VERSION);
  assert.equal(artifact.trainingExamples,72);
  assert.equal(artifact.trainingWorkCount,72);
  assert.ok(artifact.trainingWorkHashes.every(value=>/^[a-f0-9]{64}$/u.test(value)));
  assert.equal(new Set(artifact.trainingWorkHashes).size,72);
  for(const task of ["causal","temporal","coherence"]) assert.ok(artifact.heads[task]);
  const prediction=engine.predict("causal","La lluvia comenzó.","El camino se mojó.","es","es");
  assert.ok(prediction.alternatives.length===2);
  assert.ok(prediction.confidence>=0&&prediction.confidence<=1);
  assert.equal(prediction.abstained,false);
  assert.equal(prediction.relationPresent,true);
});
test("abstains on an exact language-variant pair absent from training",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:2,seed:71
  });
  const prediction=engine.predict("causal","La lluvia comenzó.","El camino se mojó.","es","es-MX");
  assert.equal(prediction.abstained,true);
  assert.equal(prediction.label,"");
  assert.equal(prediction.confidence,0);
});
test("evaluates only held-out works and reports minority-class recall",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:2,seed:72
  });
  const heldout=[
    pair("held-cause","causal","La tormenta empezó.","La calle se inundó.","cause-before","held-cause","test"),
    pair("held-prevent","causal","La compuerta detuvo el río.","El valle quedó seco.","prevent","held-prevent","test")
  ];
  const metrics=engine.evaluate(heldout,"evaluation");
  assert.equal(metrics.causal.examples,2);
  assert.equal(metrics.causal.byLabel["cause-before"].support,1);
  assert.ok(Number.isFinite(metrics.causal.byLabel.prevent.recall));
});
test("does not cancel minority-class loss weighting during inference",()=>{
  const rows=[];
  for(let index=0;index<40;index+=1) {
    rows.push(pair("major-"+index,"causal",
      "La lluvia empezó y el río creció "+index+".",
      "El valle quedó inundado después de la lluvia "+index+".","cause-before","major-"+index));
  }
  for(let index=0;index<4;index+=1) {
    rows.push(pair("minor-"+index,"causal",
      "La compuerta bloqueó el caudal "+index+".",
      "El pueblo permaneció seco por la barrera "+index+".","prevent","minor-"+index));
  }
  for(let index=0;index<8;index+=1) {
    rows.push(pair("time-a-"+index,"temporal","Mara salió "+index+".","Luego llegó "+index+".","before","time-a-"+index));
    rows.push(pair("time-b-"+index,"temporal","El barco zarpó "+index+".","Más tarde anocheció "+index+".","after","time-b-"+index));
    rows.push(pair("coh-a-"+index,"coherence","La carta apoya la promesa "+index+".","Mara cumple la promesa "+index+".","supports","coh-a-"+index));
    rows.push(pair("coh-b-"+index,"coherence","La carta niega el viaje "+index+".","Mara recuerda el viaje "+index+".","contradicts","coh-b-"+index));
  }
  const engine=NarrativeNeuralRelationPairEngine.train(rows,{
    featureSize:48,hiddenSize:32,epochs:80,learningRate:0.025,seed:20261208
  });
  const artifact=engine.exportArtifact();
  assert.ok(artifact.heads.causal.classWeights.prevent > artifact.heads.causal.classWeights["cause-before"]);
  const prediction=engine.predict("causal",
    "La compuerta bloqueó el caudal.",
    "El pueblo permaneció seco por la barrera.","es","es");
  assert.equal(prediction.label,"prevent");
});
test("counts same workId from distinct source catalogs as separate training works",()=>{
  const rows=trainingRows();
  const extra=pair("catalog-collision","causal","La lluvia comenzó en otra fuente.",
    "El camino se mojó en otra fuente.","cause-before","train-cause-0","train");
  extra.provenance={...extra.provenance,sourceId:"another-independent-source"};
  rows.push(extra);
  const engine=NarrativeNeuralRelationPairEngine.train(rows,{epochs:1,seed:7405});
  assert.equal(engine.exportArtifact().trainingExamples,73);
  assert.equal(engine.exportArtifact().trainingWorkCount,73);
});

test("scopes training/evaluation isolation by source and release, not bare workId",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{epochs:1,seed:7404});
  const independent=pair("independent-catalog","causal","La lluvia empezó.","El camino se mojó.",
    "cause-before","train-cause-0","test");
  independent.provenance={...independent.provenance,sourceId:"another-independent-source"};
  assert.doesNotThrow(()=>engine.evaluate([independent],"evaluation"));
  const sameCatalog=pair("same-catalog-leak","causal","La lluvia empezó.","El camino se mojó.",
    "cause-before","train-cause-0","test");
  assert.throws(()=>engine.evaluate([sameCatalog],"evaluation"),/Fuga de obra/u);
});

test("rejects duplicate relation identifiers before optimization",()=>{
  const rows=trainingRows();
  rows.push(pair("cause-0","causal","La lluvia empezó.","El camino se mojó.","cause-before",
    "another-work","train"));
  assert.throws(()=>NarrativeNeuralRelationPairEngine.train(rows),/Identificador de par duplicado/u);
});
test("rejects an evaluation work that was already used for training",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{epochs:1,seed:73});
  const leaked=[pair("leak-test","causal","La lluvia empezó.","El camino se mojó.","cause-before",
    "train-cause-0","test")];
  assert.throws(()=>engine.evaluate(leaked,"evaluation"),/Fuga de obra/u);
});

test("restores an exported checkpoint and preserves exact inference",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:2,seed:7401
  });
  const restored=NarrativeNeuralRelationPairEngine.fromArtifact(engine.exportArtifact());
  const before=engine.predict("causal","La lluvia comenzó.","El camino se mojó.","es","es");
  const after=restored.predict("causal","La lluvia comenzó.","El camino se mojó.","es","es");
  assert.deepEqual(after,before);
});

test("rejects checkpoints with missing training-work isolation metadata",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{epochs:1,seed:7417});
  const missingHashes=engine.exportArtifact();
  missingHashes.trainingWorkHashes=[];
  missingHashes.trainingWorkCount=0;
  assert.throws(()=>NarrativeNeuralRelationPairEngine.fromArtifact(missingHashes),
    /Metadatos de entrenamiento del checkpoint inválidos/u);

  const missingCount=engine.exportArtifact();
  missingCount.trainingWorkCount=0;
  assert.throws(()=>NarrativeNeuralRelationPairEngine.fromArtifact(missingCount),
    /Metadatos de entrenamiento del checkpoint inválidos/u);
});

test("rejects malformed locale catalogs and non-finite checkpoint weights",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:1,seed:7402
  });
  const malformedLocale=engine.exportArtifact();
  malformedLocale.languageVariants=["not-a-valid-locale"];
  assert.throws(()=>NarrativeNeuralRelationPairEngine.fromArtifact(malformedLocale),TypeError);

  const malformedWeights=engine.exportArtifact();
  malformedWeights.inputWeights[0][0]=Number.NaN;
  assert.throws(()=>NarrativeNeuralRelationPairEngine.fromArtifact(malformedWeights),TypeError);
});

test("connects exact document event evidence to directed relation hypotheses",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:2,seed:7403
  });
  const snapshot={
    projectId:"project-1",documentId:"chapter-1",revision:3,language:"es",
    text:"La lluvia comenzó. El camino se mojó."
  };
  const secondStart=snapshot.text.indexOf("El camino");
  const evidence=(start,end)=>({
    projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    start,end,excerpt:snapshot.text.slice(start,end)
  });
  const signalReport={
    projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    language:"es",eventCandidateCount:2,
    eventCandidates:[
      {id:"ne-1",sentenceIndex:0,evidence:evidence(0,18),kind:"action",status:"candidate",
       predicateSignals:[],temporalSignals:[],negationSignals:[],modalitySignals:[],
       participantReferenceSignals:[],dialogueSignals:[]},
      {id:"ne-2",sentenceIndex:1,evidence:evidence(secondStart,snapshot.text.length),kind:"action",status:"candidate",
       predicateSignals:[],temporalSignals:[],negationSignals:[],modalitySignals:[],
       participantReferenceSignals:[],dialogueSignals:[]}
    ]
  };
  const result=classifyNarrativeEventRelationsWithNeuralEngine({
    snapshot,signalReport,variant:"es",engine
  });
  assert.equal(result.productionEligible,false);
  assert.equal(result.sourceEventCount,2);
  assert.equal(result.candidateCount,6);
  assert.equal(result.abstainedCount,6);
  assert.equal(result.nonRelationCount,0);
  assert.ok(result.results.every(row=>row.prediction.abstained && row.prediction.relationPresent===null));
  assert.ok(result.results.every(row=>row.sourceEvidence.excerpt!==row.targetEvidence.excerpt));
  assert.ok(result.results.every(row=>row.sourceEvidence.revision===3&&row.targetEvidence.revision===3));

  const negativeRows=[];
  for(const task of ["causal","temporal","coherence"]) {
    for(let index=0;index<2;index+=1) {
      negativeRows.push(pair("no-relation-"+task+"-"+index,task,
        "La montaña permanece inmóvil "+index+".",
        "El reloj marca la tarde "+index+".",
        NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL,
        "negative-"+task+"-"+index));
    }
  }
  const rejectCapableEngine=NarrativeNeuralRelationPairEngine.train(
    [...trainingRows(),...negativeRows],{featureSize:24,hiddenSize:16,epochs:2,seed:74031}
  );
  const rejectCapable=classifyNarrativeEventRelationsWithNeuralEngine({
    snapshot,signalReport,variant:"es",engine:rejectCapableEngine
  });
  assert.equal(rejectCapable.abstainedCount,0);
  assert.ok(rejectCapable.results.every(row=>!row.prediction.abstained));

  assert.throws(()=>classifyNarrativeEventRelationsWithNeuralEngine({
    snapshot,signalReport:{...signalReport,revision:2},variant:"es",engine
  }),/snapshot documental exacto/u);
});

test("runs Spanish event extraction and directed neural relations end to end",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:2,seed:7404
  });
  const snapshot={
    projectId:"project-2",documentId:"chapter-2",revision:1,language:"es",
    text:"Mara salió. Luego corrió."
  };
  const result=analyzeNarrativeDocumentRelationsWithNeuralEngine({
    requestId:"request-2",snapshot,variant:"es",engine
  });
  assert.equal(result.productionEligible,false);
  assert.equal(result.sourceEventCount,2);
  assert.equal(result.candidateCount,6);
  assert.equal(result.abstainedCount,6);
  assert.ok(result.results.every(row=>row.prediction.abstained && row.prediction.relationPresent===null));
  assert.ok(result.results.every(row=>
    snapshot.text.slice(row.sourceEvidence.start,row.sourceEvidence.end)===row.sourceEvidence.excerpt &&
    snapshot.text.slice(row.targetEvidence.start,row.targetEvidence.end)===row.targetEvidence.excerpt
  ));
});

test("encodes participant permutations differently despite identical token bags",()=>{
  const first="Mara golpeó a Luis durante la tormenta.";
  const second="Luis golpeó a Mara durante la tormenta.";
  const bag = text => (text.toLocaleLowerCase("es").match(/[\p{L}\p{M}\p{N}]+/gu) ?? []).sort();
  assert.deepEqual(bag(first),bag(second));
  const firstFeatures=encodeNarrativeRelationEventFeatures(first,"es",128,20261211);
  const secondFeatures=encodeNarrativeRelationEventFeatures(second,"es",128,20261211);
  assert.equal(firstFeatures.length,128);
  assert.equal(secondFeatures.length,128);
  assert.notDeepEqual(firstFeatures,secondFeatures);
});
test("abstains when a locale was trained for another task but not this task",()=>{
  const causalRows=trainingRows().filter(row=>row.task==="causal").map(row=>({...row,variant:"es-MX"}));
  const engine=NarrativeNeuralRelationPairEngine.train(causalRows,{
    featureSize:24,hiddenSize:16,epochs:2,seed:7414
  });
  const artifact=engine.exportArtifact();
  assert.deepEqual(artifact.taskLanguageVariants.causal,["es/es-MX"]);
  assert.equal(artifact.taskLanguageVariants.temporal,undefined);
  const unsupported=engine.predict("temporal","Mara salió de casa.","Después llegó al puerto.","es","es-MX");
  assert.equal(unsupported.abstained,true);
  assert.equal(unsupported.relationPresent,null);
  assert.equal(unsupported.label,"");
  const supported=engine.predict("causal","La lluvia comenzó.","El camino se mojó.","es","es-MX");
  assert.equal(supported.abstained,false);
});
test("restricts locale predictions to observed classes and abstains on single-class locales",()=>{
  const base=trainingRows().filter(row=>row.task==="causal").map(row=>({...row,variant:"es"}));
  const mx=base.filter(row=>row.relationLabel==="prevent").map(row=>({...row,
    id:"mx-"+row.id,relationLabel:"enables",variant:"es-MX",
    provenance:{...row.provenance,workId:"mx-"+row.provenance.workId}
  }));
  const ar=[{...base[0],id:"ar-single",variant:"es-AR",
    provenance:{...base[0].provenance,workId:"ar-single-work"}}];
  const engine=NarrativeNeuralRelationPairEngine.train([...base,
    ...base.filter(row=>row.relationLabel==="prevent").map(row=>({...row,
      id:"mx-source-"+row.id,variant:"es-MX",
      provenance:{...row.provenance,workId:"mx-source-"+row.provenance.workId}
    })),...mx,...ar],{featureSize:24,hiddenSize:16,epochs:2,seed:7416});
  const es=engine.predict("causal","La lluvia comenzó.","El camino se mojó.","es","es");
  assert.deepEqual(es.alternatives.map(item=>item.label).sort(),["cause-before","prevent"]);
  const mxPrediction=engine.predict("causal","La compuerta bloqueó el caudal.","El pueblo permaneció seco.","es","es-MX");
  assert.deepEqual(mxPrediction.alternatives.map(item=>item.label).sort(),["enables","prevent"]);
  const singleClass=engine.predict("causal","La lluvia empezó.","El camino se mojó.","es","es-AR");
  assert.equal(singleClass.abstained,true);
  assert.equal(singleClass.relationPresent,null);
});
test("rejects checkpoints with inconsistent per-task locale coverage",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{epochs:1,seed:7415});
  const malformed=engine.exportArtifact();
  malformed.taskLanguageVariants.temporal=["fr/fr-FR"];
  assert.throws(()=>NarrativeNeuralRelationPairEngine.fromArtifact(malformed),/Cobertura idioma\/variante/u);
});
test("rejects checkpoints produced by the previous order-insensitive encoder",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:1,seed:7411
  });
  const oldArtifact=engine.exportArtifact();
  oldArtifact.version="0.1.1";
  assert.throws(()=>NarrativeNeuralRelationPairEngine.fromArtifact(oldArtifact),/versión de checkpoint/u);
});

test("uses Unicode-aware tokenization when Intl.Segmenter is unavailable",()=>{
  const original=Intl.Segmenter;
  try {
    Intl.Segmenter=class { constructor(){ throw new RangeError("segmenter unavailable"); } };
    const rows=[
      pair("fr-cause","causal","Élise déclenche l'alarme.","L'alarme retentit ensuite.","cause-before",
        "fr-cause","train","fr","fr-BE"),
      pair("fr-prevent","causal","Élise bloque la porte.","Le voleur reste dehors.","prevent",
        "fr-prevent","train","fr","fr-BE")
    ];
    const engine=NarrativeNeuralRelationPairEngine.train(rows,{
      featureSize:24,hiddenSize:16,epochs:2,seed:7412
    });
    const prediction=engine.predict("causal","Élise déclenche l'alarme.",
      "L'alarme retentit ensuite.","fr","fr-BE");
    assert.equal(prediction.abstained,false);
    assert.equal(prediction.alternatives.length,2);
  } finally {
    Intl.Segmenter=original;
  }
});

test("distinguishes explicit no-relation predictions from unsupported abstentions",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:1,seed:7413
  });
  const artifact=engine.exportArtifact();
  const head=artifact.heads.causal;
  head.labels.push(NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL);
  artifact.taskLocaleLabels.causal["es/es"].push(NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL);
  head.weights.push(new Array(artifact.hiddenSize).fill(0));
  head.bias.push(100);
  head.classWeights[NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL]=1;
  const restored=NarrativeNeuralRelationPairEngine.fromArtifact(artifact);
  const negative=restored.predict("causal","Mara abrió la ventana.","El barco cruzó el océano.","es","es");
  assert.equal(negative.label,NARRATIVE_NEURAL_RELATION_NO_RELATION_LABEL);
  assert.equal(negative.relationPresent,false);
  assert.equal(negative.abstained,false);
  const unsupported=restored.predict("causal","Mara abrió la ventana.","El barco cruzó el océano.","es","es-MX");
  assert.equal(unsupported.abstained,true);
  assert.equal(unsupported.relationPresent,null);
});


test("uses signed feature hashing independent of bucket parity",()=>{
  const samples=[
    "Mara golpeó a Luis durante la tormenta.",
    "Luis golpeó a Mara durante la tormenta.",
    "La lluvia comenzó sobre el camino.",
    "El camino se mojó por la lluvia.",
    "Aunque nadie esperaba la noticia, Elena regresó."
  ];
  const vectors=samples.map(text=>encodeNarrativeRelationEventFeatures(text,"es",128,20261211));
  const negativeEven=vectors.some(vector=>vector.some((value,index)=>index%2===0&&value < -1e-9));
  const positiveOdd=vectors.some(vector=>vector.some((value,index)=>index%2===1&&value > 1e-9));
  assert.equal(negativeEven,true,"an even bucket must be able to carry a negative feature");
  assert.equal(positiveOdd,true,"an odd bucket must be able to carry a positive feature");
});


test("uses Turkish locale casing before tokenization",()=>{
  assert.deepEqual(
    encodeNarrativeRelationEventFeatures("IĞDIR İZMİR","tr-TR",64,19),
    encodeNarrativeRelationEventFeatures("ığdır izmir","tr-TR",64,19)
  );
});
test("uses Azerbaijani locale casing before tokenization",()=>{
  assert.deepEqual(
    encodeNarrativeRelationEventFeatures("I İ","az-Latn",64,23),
    encodeNarrativeRelationEventFeatures("ı i","az-Latn",64,23)
  );
});
test("canonicalizes equivalent locale tags and falls back deterministically for invalid tags",()=>{
  assert.deepEqual(
    encodeNarrativeRelationEventFeatures("IĞDIR İZMİR","TR-tr",64,29),
    encodeNarrativeRelationEventFeatures("ığdır izmir","tr-TR",64,29)
  );
  assert.deepEqual(
    encodeNarrativeRelationEventFeatures("I İ","not_a_locale",64,31),
    encodeNarrativeRelationEventFeatures("I İ","und",64,31)
  );
});
test("versions locale-aware tokenization and rejects checkpoints from the prior encoder",()=>{
  const model=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:1,seed:32
  });
  assert.equal(model.exportArtifact().version,"0.1.7");
  const previous=model.exportArtifact();
  previous.version="0.1.6";
  assert.throws(()=>NarrativeNeuralRelationPairEngine.fromArtifact(previous),/versión de checkpoint/u);
});


test("relation training enforces project-original provenance and the exact internal license",()=>{
  const external=trainingRows();
  external[0]={...external[0],provenance:{...external[0].provenance,origin:"external-corpus"}};
  assert.throws(()=>NarrativeNeuralRelationPairEngine.train(external),/corpus externos y sintéticos quedan bloqueados/u);
  const synthetic=trainingRows();
  synthetic[0]={...synthetic[0],provenance:{...synthetic[0].provenance,origin:"synthetic-test"}};
  assert.throws(()=>NarrativeNeuralRelationPairEngine.train(synthetic),/corpus externos y sintéticos quedan bloqueados/u);
  const missingLicense=trainingRows();
  missingLicense[0]={...missingLicense[0],provenance:{...missingLicense[0].provenance,licenseId:""}};
  assert.throws(()=>NarrativeNeuralRelationPairEngine.train(missingLicense),/licencia identificable/u);
});


test("abstains safely when distinct event occurrences have identical evidence text", () => {
  const engine = NarrativeNeuralRelationPairEngine.train(trainingRows(), {
    featureSize: 24, hiddenSize: 16, epochs: 2, seed: 7417
  });
  const sentence = "Mara volvió.";
  const snapshot = {
    projectId: "repeat-project", documentId: "repeat-chapter", revision: 1,
    language: "es", text: sentence + " " + sentence
  };
  const secondStart = snapshot.text.indexOf(sentence, sentence.length);
  const evidence = (start, end) => ({
    projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end, excerpt: snapshot.text.slice(start, end)
  });
  const signalReport = {
    projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, language: "es", eventCandidateCount: 2,
    eventCandidates: [
      { id: "repeat-1", sentenceIndex: 0, evidence: evidence(0, sentence.length), status: "candidate" },
      { id: "repeat-2", sentenceIndex: 1, evidence: evidence(secondStart, secondStart + sentence.length), status: "candidate" }
    ]
  };
  const result = classifyNarrativeEventRelationsWithNeuralEngine({
    snapshot, signalReport, variant: "es", engine
  });
  assert.equal(result.candidateCount, 6);
  assert.equal(result.abstainedCount, 6);
  assert.ok(result.results.every(item => item.prediction.relationPresent === null));
});


test("rejects malformed snapshot identity fields with controlled validation errors",()=>{
  const engine=NarrativeNeuralRelationPairEngine.train(trainingRows(),{
    featureSize:24,hiddenSize:16,epochs:1,seed:74032
  });
  const snapshot={
    projectId:"project-safe",documentId:"chapter-safe",revision:1,language:"es",
    text:"La lluvia comenzó. El camino se mojó."
  };
  const signalReport={
    projectId:snapshot.projectId,documentId:snapshot.documentId,revision:snapshot.revision,
    language:snapshot.language,eventCandidateCount:0,eventCandidates:[]
  };
  for(const malformed of [
    {...snapshot,projectId:null},
    {...snapshot,projectId:17},
    {...snapshot,documentId:null},
    {...snapshot,documentId:{}},
    {...snapshot,language:null}
  ]) {
    assert.throws(()=>classifyNarrativeEventRelationsWithNeuralEngine({
      snapshot:malformed,signalReport,variant:"es",engine
    }),RangeError);
  }
});
