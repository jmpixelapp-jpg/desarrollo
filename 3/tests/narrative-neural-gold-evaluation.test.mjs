import test from "node:test";
import assert from "node:assert/strict";
import { prepareNarrativeHumanGoldExamples } from "../dist/index.js";

const example=(id,label)=>({
  id,task:"causal",text:"La lluvia mojó el camino; el vehículo perdió adherencia.",
  label,language:"es",variant:"es",
  provenance:{origin:"project-original",sourceId:"human-gold-fixture",workId:"story-"+id,
    release:"unit-test",licenseId:"project-owned-original",rightsVerified:true,
    purpose:"evaluation",split:"test"}
});
const human=(annotatorId,label)=>({annotatorId,method:"independent-human",independent:true,label});

test("builds consensus gold, measures annotator agreement and adjudicates disagreements",()=>{
  const prepared=prepareNarrativeHumanGoldExamples([
    {example:example("g1","causal"),annotations:[human("annotator-1","cause"),human("annotator-2","cause")]},
    {example:example("g2","causal"),annotations:[human("annotator-1","enable"),human("annotator-2","prevent")],
      adjudication:{adjudicatorId:"adjudicator-1",method:"human-adjudication",label:"enable"}},
    {example:example("g3","causal"),annotations:[human("annotator-1","before"),human("annotator-2","after")]}
  ]);
  assert.equal(prepared.examples.length,2);
  assert.equal(prepared.consensusExamples,1);
  assert.equal(prepared.adjudicatedExamples,1);
  assert.equal(prepared.excludedDisagreements,1);
  assert.deepEqual(prepared.examples.map(row=>row.label),["cause","enable"]);
  assert.equal(prepared.agreementByTask.causal.examples,3);
  assert.ok(Math.abs(prepared.agreementByTask.causal.observedAgreement-1/3)<1e-12);
  assert.ok(Math.abs(prepared.agreementByTask.causal.cohenKappa-0.25)<1e-12);
});

test("rejects gold examples outside the independent evaluation split",()=>{
  const invalid={...example("g4","cause"),provenance:{...example("g4","cause").provenance,purpose:"training",split:"train"}};
  assert.throws(()=>prepareNarrativeHumanGoldExamples([
    {example:invalid,annotations:[human("annotator-1","cause"),human("annotator-2","cause")]}
  ]),/exclusivamente al split de evaluación/u);
});

test("rejects repeated annotators and AI-generated annotations as human gold",()=>{
  assert.throws(()=>prepareNarrativeHumanGoldExamples([
    {example:example("g5","cause"),annotations:[human("annotator-1","cause"),human("annotator-1","cause")]}
  ]),/no independiente o con identificador duplicado/u);
  assert.throws(()=>prepareNarrativeHumanGoldExamples([
    {example:example("g6","cause"),annotations:[
      human("annotator-1","cause"),
      {annotatorId:"annotator-2",method:"ai-assisted",independent:false,label:"cause"}
    ]}
  ]),/no independiente/u);
});

test("does not convert unresolved annotator disagreement into a gold label",()=>{
  assert.throws(()=>prepareNarrativeHumanGoldExamples([
    {example:example("g7","cause"),annotations:[human("annotator-1","cause"),human("annotator-2","enable")]}
  ]),/No quedan ejemplos gold/u);
});
