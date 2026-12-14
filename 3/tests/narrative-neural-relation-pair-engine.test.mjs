import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeNeuralRelationPairEngine,
  NARRATIVE_NEURAL_RELATION_MODEL_VERSION
} from "../dist/narrative-neural-relation-pair-engine.js";
import { prepareNarrativeNeuralRelationExamples } from "../dist/narrative-neural-relation-pair-adapter.js";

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

test("rejects one canonical work split across editions and partitions",()=>{
  const training=pair("canonical-train","causal","La lluvia comenzó.","El camino se mojó.",
    "cause-before","edition-one","train");
  training.provenance.canonicalWorkId="canonical-work-identity";
  const evaluation=pair("canonical-test","causal","La lluvia comenzó.","El camino se mojó.",
    "cause-before","edition-two","test");
  evaluation.provenance={
    ...evaluation.provenance,sourceId:"independent-source",
    canonicalWorkId:"canonical-work-identity"
  };
  assert.throws(()=>prepareNarrativeNeuralRelationExamples([training,evaluation]),
    /identidad de obra aparece en más de un split/u);
});

test("rejects canonical-work overlap at model evaluation across source IDs",()=>{
  const rows=trainingRows();
  rows[0].provenance.canonicalWorkId="canonical-shared-work";
  const engine=NarrativeNeuralRelationPairEngine.train(rows,{epochs:1,seed:20261213});
  const leaked=pair("canonical-leak","causal","La lluvia empezó.","El camino se mojó.",
    "cause-before","different-edition","test");
  leaked.provenance={
    ...leaked.provenance,sourceId:"different-source",
    canonicalWorkId:"canonical-shared-work"
  };
  assert.throws(()=>engine.evaluate([leaked],"evaluation"),/Fuga de obra/u);
});

test("uses locale-specific casing for Turkish dotted and dotless I", async () => {
  const { segmentNarrativeRelationWords } = await import("../dist/narrative-neural-relation-pair-engine.js");
  assert.deepEqual(segmentNarrativeRelationWords("I İ", "tr-TR"), ["ı", "i"]);
});

test("Unicode fallback keeps combining marks and non-Latin words intact", async () => {
  const { segmentNarrativeRelationWords } = await import("../dist/narrative-neural-relation-pair-engine.js");
  const originalSegmenter = Intl.Segmenter;
  try {
    Intl.Segmenter = class {
      constructor() { throw new RangeError("segmenter unavailable"); }
    };
    assert.deepEqual(segmentNarrativeRelationWords("বাংলা ভাষা १२३", "bn-BD-x-fallback"),
      ["বাংলা", "ভাষা", "१२३"]);
  } finally {
    Intl.Segmenter = originalSegmenter;
  }
});
