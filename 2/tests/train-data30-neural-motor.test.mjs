import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp,readFile,readdir,rm,stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { loadData30OriginalDocuments,rebalanceData30OriginalWritingSplits,runData30NeuralTraining } from "../scripts/train-data30-neural-motor.mjs";
import { encodeNeuralSubwordTrainingDocuments,validateNeuralSubwordTrainingDocumentCache } from "../scripts/neural-subword-language-model.mjs";
import { trainMultilingualSubwordTokenizer } from "../scripts/multilingual-subword-tokenizer.mjs";
const ROOT=resolve(fileURLToPath(new URL("../../",import.meta.url)));
test("DATA-30 standalone neural motor trains the owned original corpus across all 30 languages and 97 variants",async()=>{
 const targets=await loadArea2SourceCorpusTargetCatalog(),documents=await loadData30OriginalDocuments({root:ROOT,targetCatalog:targets});
 const split=rebalanceData30OriginalWritingSplits(documents,targets);
 for(const name of ["train","validation","test"]){const rows=split.filter(x=>x.split===name);
  assert.equal(new Set(rows.map(x=>x.baseLanguage)).size,30);assert.equal(new Set(rows.map(x=>x.variantTag)).size,97);}
 const expectedLocaleKeys=new Set(targets.targets.map(target=>target.baseLanguage+"|"+target.languageTag));
 const output=await mkdtemp(join(tmpdir(),"data30-neural-motor-test-"));
 try{const result=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:output}),r=result.report;
  assert.equal(r.status,"experimental-trained-owned-original-corpus-only");assert.equal(r.sourceData.documentCount,1940);
  assert.equal(r.sourceData.humanAuthored,false);assert.equal(r.sourceData.thirdPartyContentUsed,false);
  assert.equal(r.trainingPolicy.externalSourcesUsed.length,0);assert.equal(r.trainingPolicy.humanGold,false);assert.equal(r.trainingPolicy.productionEligible,false);
  assert.deepEqual(r.trainingPreparation,{optimizerInputTokenizationPasses:1,encodedTrainingDocuments:r.targetCoverage.train.documents,
   reusedByArchitectures:["subwordMlp","subwordTransformer"],retokenizedPerArchitecture:false});
  assert.equal(r.runtimeMeasurements.clock,"process.hrtime.bigint");
  assert.equal(r.runtimeMeasurements.unit,"milliseconds");
  for(const key of ["tokenizerTrainingMs","sharedBpeEncodingMs","mlpTrainingMs","transformerTrainingMs","evaluationMs","totalRunMs"]){
   assert.ok(Number.isFinite(r.runtimeMeasurements[key])&&r.runtimeMeasurements[key]>=0,`runtime measurement ${key} must be finite and non-negative`);
  }
  assert.match(r.runtimeMeasurements.note,/not a before\/after benchmark/u);
  assert.equal(r.targetCoverage.train.baseLanguageCount,30);assert.equal(r.targetCoverage.train.exactVariantTagCount,97);
  assert.equal(r.targetCoverage.validation.exactVariantTagCount,97);assert.equal(r.targetCoverage.test.exactVariantTagCount,97);
  for(const splitName of ["train","validation","test"]){
   const summary=r.targetCoverage[splitName];
   assert.ok(summary.utf8Bytes>0&&summary.unicodeCodepoints>0);
   assert.ok(Number.isFinite(summary.meanDocumentCodepoints)&&summary.meanDocumentCodepoints>0);
   assert.ok(summary.minDocumentCodepoints>0&&summary.maxDocumentCodepoints>=summary.minDocumentCodepoints);
   for(const key of ["documentsByLanguage","utf8BytesByLanguage","codepointsByLanguage"]){
    assert.equal(Object.keys(summary[key]).length,30,`${splitName} ${key} must cover 30 languages`);
    assert.equal(Object.values(summary[key]).reduce((a,b)=>a+b,0),key==="documentsByLanguage"?summary.documents:key==="utf8BytesByLanguage"?summary.utf8Bytes:summary.unicodeCodepoints);
   }
   for(const key of ["documentsByVariant","utf8BytesByVariant","codepointsByVariant"]){
    assert.equal(Object.keys(summary[key]).length,97,`${splitName} ${key} must cover 97 variants`);
    assert.equal(Object.values(summary[key]).reduce((a,b)=>a+b,0),key==="documentsByVariant"?summary.documents:key==="utf8BytesByVariant"?summary.utf8Bytes:summary.unicodeCodepoints);
   }
  }
  assert.ok(r.models.subwordMlp.training.samples>=100);assert.ok(r.models.subwordTransformer.training.samples>=100);
  for(const model of [r.models.subwordMlp,r.models.subwordTransformer]){
   const byLanguage=model.training.selectedSamplesByLanguage,byVariant=model.training.selectedSamplesByVariant;
   assert.equal(Object.keys(byLanguage).length,30,"optimizer-consumed samples must represent all 30 languages");
   assert.equal(Object.keys(byVariant).length,97,"optimizer-consumed samples must represent all 97 exact variants");
   assert.deepEqual(new Set(Object.keys(byVariant)),expectedLocaleKeys,"optimizer must consume the exact registered 97 language-variant pairs");
   const totalsFromVariants={};
   for(const [locale,count] of Object.entries(byVariant)){
    const separator=locale.indexOf("|");assert.ok(separator>0,"variant key must contain language and exact tag");
    const language=locale.slice(0,separator),variant=locale.slice(separator+1);
    assert.ok(expectedLocaleKeys.has(language+"|"+variant),"variant key must match the registered target catalog");
    totalsFromVariants[language]=(totalsFromVariants[language]??0)+count;
   }
   assert.deepEqual(totalsFromVariants,byLanguage,"per-language consumption must equal the sum of its exact variants");
   assert.equal(Object.values(byLanguage).reduce((sum,count)=>sum+count,0),model.training.samples);
   assert.equal(Object.values(byVariant).reduce((sum,count)=>sum+count,0),model.training.samples);
   assert.ok(Object.values(byVariant).every(count=>Number.isSafeInteger(count)&&count>0));
  }
  assert.ok(Number.isFinite(r.models.subwordTransformer.test.bitsPerByte));assert.ok(Number.isFinite(r.models.subwordTransformer.test.perplexity));
  assert.equal(Object.keys(r.models.subwordTransformer.testByLanguage).length,30);
  assert.equal(Object.keys(r.models.subwordTransformer.testByVariant).length,97);
  assert.equal(r.generationSmoke.outputCount,30);assert.equal(r.generationSmoke.generatedTextPublished,false);
  const names=await readdir(output);for(const name of ["data30-tokenizer.json","data30-subword-mlp.json","data30-subword-transformer.json","report.json"])assert.ok(names.includes(name));
  const info=await stat(join(output,"report.json"));if(process.platform!=="win32")assert.equal(info.mode&0o077,0);
  assert.equal(JSON.parse(await readFile(join(output,"report.json"),"utf8")).runId,r.runId);
  assert.equal(r.checkpointing.enabled,true);
  assert.equal(r.checkpointing.mlp.completedEpochs,1);
  assert.equal(r.checkpointing.transformer.completedEpochs,1);
  for(const name of ["data30-subword-mlp.epoch.json","data30-subword-transformer.epoch.json"])
   assert.ok(names.includes(name),"each architecture must persist a private epoch checkpoint");
  const resumed=await runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:output,
   trainingOptions:{resume:true,mlp:{epochs:2},transformer:{epochs:2}}});
  assert.equal(resumed.report.checkpointing.resumeRequested,true);
  assert.equal(resumed.report.checkpointing.mlp.resumedFromEpoch,1);
  assert.equal(resumed.report.checkpointing.transformer.resumedFromEpoch,1);
  assert.equal(resumed.report.checkpointing.mlp.completedEpochs,2);
  assert.equal(resumed.report.checkpointing.transformer.completedEpochs,2);
  await assert.rejects(runData30NeuralTraining({root:ROOT,documents,targetCatalog:targets,outputDirectory:output,
   trainingOptions:{resume:true,mlp:{epochs:3,learningRate:0.026},transformer:{epochs:3}}}),
   /checkpoint.*no coincide|no coincide.*checkpoint/iu,
   "resume must reject a checkpoint when the optimizer configuration changes");
  console.log("DATA30_NEURAL_MOTOR_RESUME "+JSON.stringify(resumed.report.checkpointing));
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

test("DATA-30 rejects malformed or misbound shared BPE training caches",()=>{
 const source={text:"word",language:"en",variant:"en-US",split:"train",sourceId:"owned-corpus",
  documentId:"doc-1",provenanceId:"source-1"};
 const tokenizer=trainMultilingualSubwordTokenizer([source],{maxVocabulary:300,maxMergeOperations:0,minPairFrequency:2});
 const valid=encodeNeuralSubwordTrainingDocuments(tokenizer,[source]);
 assert.equal(validateNeuralSubwordTrainingDocumentCache(tokenizer,[source],valid),valid);
 const cases=[
  {name:"out-of-range token ID",cache:[{...valid[0],tokenIds:[99,...valid[0].tokenIds.slice(1)]}]},
  {name:"in-range token mutation",cache:[{...valid[0],tokenIds:[...valid[0].tokenIds].map((id,index)=>index===0?((id+1)%tokenizer.vocabulary.length):id)}]},
  {name:"negative token byte length",cache:[{...valid[0],tokenByteLengths:[-1,...valid[0].tokenByteLengths.slice(1)]}]},
  {name:"non-integer token byte length",cache:[{...valid[0],tokenByteLengths:[1.5,...valid[0].tokenByteLengths.slice(1)]}]},
  {name:"tokenizer vocabulary changed",cache:valid.map(item=>({...item})),mutateTokenizer:true},
  {name:"different source document",cache:[{...valid[0],documentId:"other-doc"}]},
  {name:"different provenance",cache:[{...valid[0],provenanceId:"other-source"}]},
  {name:"truncated token metadata",cache:[{...valid[0],tokenByteLengths:[4]}]},
  {name:"missing document",cache:[]}
 ];
 for(const item of cases) {
  if(item.mutateTokenizer){const altered={...tokenizer,vocabulary:[...tokenizer.vocabulary]};altered.vocabulary[0]="<ALTERED>";
   assert.throws(()=>validateNeuralSubwordTrainingDocumentCache(altered,[source],item.cache),TypeError,item.name);
  }else assert.throws(()=>validateNeuralSubwordTrainingDocumentCache(tokenizer,[source],item.cache),TypeError,item.name);
 }
});
