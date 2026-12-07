import test from "node:test";
import assert from "node:assert/strict";
import { summarizeNarrativeNeuralTrainingCoverage, summarizeNarrativeNeuralTrainingPairSufficiency } from "../dist/index.js";

const tasks=["character","memory","event","dialogue","reference","temporal","causal","coherence"];
function example(id,task,label,language,variant,workId){
  return {id,task,text:"original fixture",label,language,variant,
    provenance:{origin:"project-original",sourceId:"DATA-77",workId,release:"fixture",
      licenseId:"project-owned-internal",rightsVerified:true,purpose:"training",split:"train"}};
}
test("reports privacy-safe per-language, per-variant and per-pair counts with task class distributions",()=>{
  const examples=[];
  for(const task of tasks){
    examples.push(example(task+"-en-a",task,"present","en","en-US","work-en-a"));
    examples.push(example(task+"-en-b",task,"absent","en","en-US","work-en-b"));
    examples.push(example(task+"-es-a",task,"present","es","es-MX","work-es-a"));
  }
  const report=summarizeNarrativeNeuralTrainingCoverage(examples);
  assert.equal(report.totalExamples,24);
  assert.equal(report.byLanguage.en.examples,16);
  assert.equal(report.byLanguage.en.works,2);
  assert.equal(report.byLanguage.es.examples,8);
  assert.equal(report.byVariant["en-US"].examples,16);
  assert.equal(report.byVariant["es-MX"].works,1);
  assert.equal(report.byLanguageVariant["en/en-US"].taskCounts.character,2);
  assert.equal(report.byLanguageVariant["es/es-MX"].labelCountsByTask.character.present,1);
  assert.deepEqual(report.taskLabelCounts.character,{absent:1,present:2});
});
test("rejects empty or incomplete training coverage input",()=>{
  assert.throws(()=>summarizeNarrativeNeuralTrainingCoverage([]),/ejemplos de entrenamiento/u);
  assert.throws(()=>summarizeNarrativeNeuralTrainingCoverage([{
    language:"en",variant:"en-US",task:"character",label:"present",provenance:{workId:""}
  }]),/Ejemplo incompleto/u);
});

test("distinguishes nominal locale coverage from independent-work sufficiency",()=>{
 const report=summarizeNarrativeNeuralTrainingPairSufficiency({
  "en/en-US":{examples:80,works:10,taskCounts:{},labelCountsByTask:{}},
  "es/es-MX":{examples:8,works:1,taskCounts:{},labelCountsByTask:{}},
  "pt/pt-BR":{examples:24,works:3,taskCounts:{},labelCountsByTask:{}}
 });
 assert.equal(report.exactLanguageVariantPairs,3);
 assert.equal(report.minimumExamplesPerPair,8);
 assert.equal(report.medianExamplesPerPair,24);
 assert.equal(report.maximumExamplesPerPair,80);
 assert.equal(report.minimumIndependentWorksPerPair,1);
 assert.equal(report.medianIndependentWorksPerPair,3);
 assert.equal(report.maximumIndependentWorksPerPair,10);
 assert.equal(report.pairsBelowTwoIndependentWorks,1);
 assert.equal(report.pairsBelowEightIndependentWorks,2);
 assert.equal(report.pairsWithAtLeastEightIndependentWorks,1);
 assert.equal(report.lowestIndependentWorkCoveragePairs[0].pair,"es/es-MX");
 assert.throws(()=>summarizeNarrativeNeuralTrainingPairSufficiency({"en/en-US":{examples:-1,works:1}}),/Cobertura por pareja/u);
});
