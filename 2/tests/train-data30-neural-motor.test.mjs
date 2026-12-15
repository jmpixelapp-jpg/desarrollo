import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp,readFile,readdir,rm,stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { loadData30OriginalDocuments,rebalanceData30OriginalWritingSplits,runData30NeuralTraining } from "../scripts/train-data30-neural-motor.mjs";
const ROOT=resolve(fileURLToPath(new URL("../../",import.meta.url)));
test("DATA-30 standalone neural motor trains the owned original corpus across all 30 languages and 97 variants",async()=>{
 const targets=await loadArea2SourceCorpusTargetCatalog(),documents=await loadData30OriginalDocuments({root:ROOT,targetCatalog:targets});
 const split=rebalanceData30OriginalWritingSplits(documents,targets);
 for(const name of ["train","validation","test"]){const rows=split.filter(x=>x.split===name);
  assert.equal(new Set(rows.map(x=>x.baseLanguage)).size,30);assert.equal(new Set(rows.map(x=>x.variantTag)).size,97);}
 const output=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-"));
 try{const result=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:output,trainingOptions:{mlp:{epochs:2},transformer:{epochs:2}}}),r=result.report;
  assert.equal(r.status,"experimental-trained-owned-original-corpus-only");assert.equal(r.sourceData.documentCount,1940);
  assert.equal(r.sourceData.humanAuthored,false);assert.equal(r.sourceData.thirdPartyContentUsed,false);
  assert.equal(r.trainingPolicy.externalSourcesUsed.length,0);assert.equal(r.trainingPolicy.humanGold,false);assert.equal(r.trainingPolicy.productionEligible,false);
  assert.equal(r.targetCoverage.train.baseLanguageCount,30);assert.equal(r.targetCoverage.train.exactVariantTagCount,97);
  assert.equal(r.targetCoverage.validation.exactVariantTagCount,97);assert.equal(r.targetCoverage.test.exactVariantTagCount,97);
  assert.ok(r.models.subwordMlp.training.samples>=100);assert.ok(r.models.subwordTransformer.training.samples>=100);
  for(const model of [r.models.subwordMlp,r.models.subwordTransformer]){
   assert.equal(Object.keys(model.training.samplesByLanguage).length,30);
   assert.equal(Object.keys(model.training.samplesByLocale).length,97);
   assert.ok(Object.values(model.training.samplesByLanguage).every(count=>count>0));
   assert.ok(Object.values(model.training.samplesByLocale).every(count=>count>0));
   assert.equal(new Set(Object.values(model.training.samplesByLanguage)).size,1);
   assert.deepEqual(Object.keys(model.training.samplesByLanguage).sort(),[...targets.packages.keys()].sort());
   assert.deepEqual(Object.keys(model.training.samplesByLocale).sort(),targets.targets.map(item=>item.baseLanguage+"/"+item.languageTag).sort());
   assert.ok(Object.values(model.training.samplesByLanguage).every(Number.isSafeInteger));
   assert.ok(Object.values(model.training.samplesByLocale).every(Number.isSafeInteger));
   assert.equal(Object.values(model.training.samplesByLanguage).reduce((sum,count)=>sum+count,0),model.training.samples);
   assert.equal(Object.values(model.training.samplesByLocale).reduce((sum,count)=>sum+count,0),model.training.samples);
   assert.equal(model.consumptionBalance.reconciledConsumedSamples,model.training.samples);
  }
  assert.equal(r.models.subwordMlp.training.completedEpochs,2);assert.equal(r.models.subwordTransformer.training.completedEpochs,2);
  assert.equal(r.checkpointPolicy.enabled,true);assert.equal(r.checkpointPolicy.saveFrequency,"after-each-completed-epoch");
  assert.ok(Number.isFinite(r.models.subwordTransformer.test.bitsPerByte));assert.ok(Number.isFinite(r.models.subwordTransformer.test.perplexity));
  assert.equal(Object.keys(r.models.subwordTransformer.testByLanguage).length,30);
  assert.equal(Object.keys(r.models.subwordTransformer.testByVariant).length,97);
  assert.equal(r.generationSmoke.outputCount,30);assert.equal(r.generationSmoke.generatedTextPublished,false);
  const names=await readdir(output);for(const name of ["data30-tokenizer.json","data30-subword-mlp.json","data30-subword-transformer.json","data30-owned-subword-mlp.json","data30-owned-subword-transformer.json","report.json"])assert.ok(names.includes(name));
  const info=await stat(join(output,"report.json"));if(process.platform!=="win32")assert.equal(info.mode&0o077,0);
  assert.equal(JSON.parse(await readFile(join(output,"report.json"),"utf8")).runId,r.runId);
  const resumed=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:output});
  assert.equal(resumed.report.models.subwordMlp.training.resumedFromEpoch,2);
  assert.equal(resumed.report.models.subwordTransformer.training.resumedFromEpoch,2);
  assert.equal(resumed.report.models.subwordMlp.training.completedEpochs,4);
  assert.equal(resumed.report.models.subwordTransformer.training.completedEpochs,4);
  console.log("DATA30_NEURAL_MOTOR_RUN "+JSON.stringify({sourceDocuments:r.sourceData.documentCount,
   trainDocuments:r.targetCoverage.train.documents,validationDocuments:r.targetCoverage.validation.documents,testDocuments:r.targetCoverage.test.documents,
   mlpSamples:r.models.subwordMlp.training.samples,transformerSamples:r.models.subwordTransformer.training.samples,
   heldOutBitsPerByte:r.models.subwordTransformer.test.bitsPerByte,heldOutPerplexity:r.models.subwordTransformer.test.perplexity,
   evaluatedLanguages:Object.keys(r.models.subwordTransformer.testByLanguage).length,evaluatedVariants:Object.keys(r.models.subwordTransformer.testByVariant).length}));
 }finally{await rm(output,{recursive:true,force:true});}
});
test("DATA-30 standalone motor has no Area 3 imports or external-text bridge",async()=>{
 const source=await readFile(new URL("../scripts/train-data30-neural-motor.mjs",import.meta.url),"utf8");
 assert.equal(source.includes("../../3/"),false);assert.equal(source.includes("COMPRENSION30_EXTERNAL_PACKAGE"),false);
 assert.equal(source.includes("COMPRENSIÓN-30"),false);
});
