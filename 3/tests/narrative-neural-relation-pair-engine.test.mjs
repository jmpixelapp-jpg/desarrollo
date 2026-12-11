import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralRelationPairEngine,
  NARRATIVE_NEURAL_RELATION_MODEL_VERSION
} from "../dist/narrative-neural-relation-pair-engine.js";

function pair(id, task, source, target, label, workId, split="train", language="es", variant="es") {
  const purpose = split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
  return {
    id, task, sourceEventText:source, targetEventText:target, relationLabel:label,
    language, variant,
    provenance:{
      origin:"project-original",sourceId:"project-authored-relation-fixture",
      workId,release:"1",licenseId:"project-owned-original",rightsVerified:true,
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
});
test("trains a memory relation head for recall, misattribution, contradiction, current fact and future intention",()=>{
  const labels=["recalls","misattributes","contradicts","unrelated","current-fact","future-intention"];
  const training=[];
  for(let repeat=0;repeat<8;repeat+=1)for(const label of labels){
    training.push(pair("memory-train-"+repeat+"-"+label,"memory",
      "Ivo hid the brass key beneath the cedar box.",
      label==="recalls"?"Mara remembered that Ivo had hidden the brass key beneath the cedar box.":
      label==="misattributes"?"Mara remembered that Mara had hidden the brass key beneath the cedar box.":
      label==="contradicts"?"Mara remembered that Ivo had hidden the brass key inside the red drawer.":
      label==="unrelated"?"Mara remembered the sound of the small bell near the garden bench.":
      label==="current-fact"?"Mara saw that the brass key was in the cedar box now.":
      "Mara remembered to put the brass key in the cedar box the next morning.",
      label,"memory-train-"+repeat+"-"+label));
  }
  const engine=NarrativeNeuralRelationPairEngine.train(training,{
    featureSize:32,hiddenSize:24,epochs:16,learningRate:0.02,seed:20261211
  });
  const artifact=engine.exportArtifact();
  assert.ok(artifact.heads.memory);
  assert.equal(artifact.version,"0.2.0");
  const heldout=labels.map(label=>pair("memory-test-"+label,"memory",
    "Lena placed the silver coin inside the stone jar.",
    label==="recalls"?"Nia recalled that Lena had placed the silver coin inside the stone jar.":
    label==="misattributes"?"Nia recalled that Nia had placed the silver coin inside the stone jar.":
    label==="contradicts"?"Nia recalled that Lena had placed the silver coin beneath the green basket.":
    label==="unrelated"?"Nia recalled the scent of the wool scarf near the north window.":
    label==="current-fact"?"Nia saw that the silver coin was inside the stone jar now.":
    "Nia remembered to place the silver coin inside the stone jar the following morning.",
    label,"memory-test-"+label,"test"));
  const metrics=engine.evaluate(heldout,"evaluation").memory;
  assert.equal(metrics.examples,6);
  assert.ok(Number.isFinite(metrics.macroF2));
  assert.ok(Number.isFinite(metrics.byLabel.recalls.f2));
  assert.ok(metrics.byLabel.recalls.falsePositive>=0);
  assert.ok(metrics.byLabel.recalls.falseNegative>=0);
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
