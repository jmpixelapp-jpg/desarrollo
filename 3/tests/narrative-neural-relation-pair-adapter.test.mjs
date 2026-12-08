import test from "node:test";
import assert from "node:assert/strict";
import {
  toNarrativeNeuralRelationExample,
  prepareNarrativeNeuralRelationExamples
} from "../dist/index.js";

const pair=(overrides={})=>({
  id:"story-1-pair-1",task:"causal",sourceEventText:"La lluvia comenzó.",
  targetEventText:"El camino se mojó.",relationLabel:"cause-before",
  language:"es",variant:"es",
  provenance:{origin:"external-corpus",sourceId:"two-annotator-stories-v1",
    workId:"story-1",release:"v1",licenseId:"CC-BY-4.0",rightsVerified:true,
    purpose:"training",split:"train"},
  ...overrides
});

test("encodes a directed event pair with source and target roles",()=>{
  const example=toNarrativeNeuralRelationExample(pair());
  assert.equal(example.task,"causal");
  assert.equal(example.label,"cause-before");
  assert.ok(example.text.indexOf("SOURCE_EVENT")<example.text.indexOf("La lluvia comenzó."));
  assert.ok(example.text.indexOf("TARGET_EVENT")<example.text.indexOf("El camino se mojó."));
  assert.equal(example.language,"es");
  assert.equal(example.variant,"es");
});

test("preserves temporal and coherence relation types without collapsing them",()=>{
  const temporal=toNarrativeNeuralRelationExample(pair({id:"story-1-pair-2",task:"temporal",relationLabel:"before"}));
  const coherence=toNarrativeNeuralRelationExample(pair({id:"story-1-pair-3",task:"coherence",relationLabel:"supports"}));
  assert.equal(temporal.task,"temporal");
  assert.equal(temporal.label,"before");
  assert.equal(coherence.task,"coherence");
  assert.equal(coherence.label,"supports");
});

test("rejects unverified rights, invalid labels and non-relation tasks",()=>{
  assert.throws(()=>toNarrativeNeuralRelationExample(pair({
    provenance:{...pair().provenance,rightsVerified:false}
  })),/derechos verificados/u);
  assert.throws(()=>toNarrativeNeuralRelationExample(pair({relationLabel:"Cause before"})),/Etiqueta de relación inválida/u);
  assert.throws(()=>toNarrativeNeuralRelationExample(pair({task:"character"})),/causalidad, temporalidad o coherencia/u);
});

test("rejects work leakage across train, calibration and test splits",()=>{
  const train=pair();
  const testPair=pair({
    id:"story-1-pair-2",
    provenance:{...pair().provenance,purpose:"evaluation",split:"test"}
  });
  assert.throws(()=>prepareNarrativeNeuralRelationExamples([train,testPair]),/más de un split/u);
});

test("rejects identical source and target events and duplicate pair IDs",()=>{
  assert.throws(()=>toNarrativeNeuralRelationExample(pair({targetEventText:"La lluvia comenzó."})),/duplicado/u);
  assert.throws(()=>prepareNarrativeNeuralRelationExamples([pair(),pair()]),/Identificador de par duplicado/u);
});
