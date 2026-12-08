import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  NARRATIVE_NEURAL_LABELS, assignWorkSplit, buildNarrativeNeuralExample, exportNarrativeNeuralFeed
} from "../scripts/narrative-neural-feed-contract.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const catalog=await loadArea2SourceCorpusTargetCatalog();
const registry=JSON.parse(await readFile(new URL("../data/external-training-sources/registry.json",import.meta.url),"utf8"));
const rightsReview=JSON.parse(await readFile(new URL("../data/external-training-sources/mot-neural-rights-review.json",import.meta.url),"utf8"));
const textA="Η Μαρία είπε: «Θα επιστρέψω αύριο».";
const textB="Η πόλη ήταν ήσυχη εκείνο το πρωί.";
function findWork(prefix,split) {
  for(let i=0;i<10000;i+=1) { const value=prefix+"-"+i; if(assignWorkSplit("mot-voa-news",value)===split) return value; }
  throw new Error("No deterministic work ID for "+split);
}
function sourceRecord(id,text,workId) {
  return {sourceRecordId:id,datasetId:"mot-voa-news",datasetVersion:"v1.11",
    baseLanguage:"el",languageTag:"el",language:"el",license:"cc-by-4.0",
    sourceUrl:"https://www.example.com/article/"+id,text,textSha256:undefined,retrievedAt:"2026-12-08T06:00:00.000Z",workId};
}
function annotation(source,label,evidenceText,workId) {
  const evidenceStart=source.text.indexOf(evidenceText);
  return {sourceRecordId:source.sourceRecordId,task:"dialogue",label,language:"el",variant:"el",
    workId,sequenceIndex:0,segmentStart:0,segmentEnd:source.text.length,
    evidenceStart,evidenceEnd:evidenceStart+evidenceText.length,evidenceText,
    review:{status:"accepted",method:"assistant-reviewed",reviewer:"assistant",confidence:0.95,
      rationale:"La evidencia textual citada coincide exactamente con el fragmento y sustenta la etiqueta.",
      reviewedAt:"2026-12-08",evidenceUrl:"https://github.com/jmpixelapp-jpg/desarrollo/blob/main/2/docs/DATA30_NEURAL_FEED_ANNOTATION_CONTRACT_2026-12-08.md"}};
}

test("declares the eight engine tasks and bounded label vocabularies",()=>{
  assert.deepEqual(Object.keys(NARRATIVE_NEURAL_LABELS).sort(),
    ["causal","character","coherence","dialogue","event","memory","reference","temporal"]);
  for(const labels of Object.values(NARRATIVE_NEURAL_LABELS)) assert.equal(labels.length,2);
});

test("builds an engine-compatible external example with verified rights and deterministic work split",()=>{
  const work=findWork("work-a","train"),source=sourceRecord("mot-test-a",textA,work);
  const built=buildNarrativeNeuralExample(source,annotation(source,"direct-dialogue","«Θα επιστρέψω αύριο»",work),catalog,registry,rightsReview);
  assert.equal(built.example.task,"dialogue");
  assert.equal(built.example.provenance.origin,"external-corpus");
  assert.equal(built.example.provenance.rightsVerified,true);
  assert.equal(built.example.provenance.split,"train");
  assert.equal(built.example.rightsManifest.textLicenseId,built.example.provenance.licenseId);
  assert.equal(built.example.rightsManifest.annotationLicenseId,built.example.annotationProvenance.licenseId);
  assert.equal(built.example.annotationProvenance.status,"weak");
  assert.equal(built.example.rightsManifest.rightsLayers.length,4);
  assert.equal(built.example.continuity.continuityId,"mot-voa-news:"+work);
});

test("exports separate private train/calibration/test feeds and excludes evidence from aggregate report",async()=>{
  const workA=findWork("work-a","train"),workB=findWork("work-b","train");
  const a=sourceRecord("mot-test-a",textA,workA),b=sourceRecord("mot-test-b",textB,workB);
  const annotations=[
    annotation(a,"direct-dialogue","«Θα επιστρέψω αύριο»",workA),
    annotation(b,"no-direct-dialogue","Η πόλη ήταν ήσυχη",workB)
  ];
  const outputDir=await mkdtemp(join(tmpdir(),"data30-neural-feed-"));
  try {
    const report=await exportNarrativeNeuralFeed({sourceRecords:[a,b],annotations,outputDir,catalog,registry});
    assert.equal(report.status,"validated-assistant-reviewed-feed");
    assert.equal(report.trainCount,2);
    assert.deepEqual(report.trainableTasks,["dialogue"]);
    assert.equal(report.splitByWorkVerified,true);
    assert.equal(report.sourceTextIncludedInReport,false);
    const train=(await readFile(join(outputDir,"train.jsonl"),"utf8")).trim().split("\n").map(JSON.parse);
    assert.equal(train.length,2);
    assert.ok(train.every(item=>item.provenance.split==="train"&&item.provenance.purpose==="training"));
    const audit=await readFile(join(outputDir,"annotation-audit.jsonl"),"utf8");
    assert.ok(audit.includes("«Θα επιστρέψω αύριο»"));
    const reportText=await readFile(join(outputDir,"feed-report.json"),"utf8");
    assert.equal(reportText.includes("«Θα επιστρέψω αύριο»"),false);
  } finally { await rm(outputDir,{recursive:true,force:true}); }
});

test("rejects non-assistant review, low confidence, wrong variant, unsupported label and false evidence",()=>{
  const work=findWork("invalid","train"),source=sourceRecord("mot-invalid",textA,work);
  const base=annotation(source,"direct-dialogue","«Θα επιστρέψω αύριο»",work);
  assert.throws(()=>buildNarrativeNeuralExample(source,{...base,review:{...base.review,reviewer:"human"}},catalog,registry,rightsReview));
  assert.throws(()=>buildNarrativeNeuralExample(source,{...base,review:{...base.review,confidence:0.4}},catalog,registry,rightsReview));
  assert.throws(()=>buildNarrativeNeuralExample(source,{...base,variant:"el-XX"},catalog,registry,rightsReview));
  assert.throws(()=>buildNarrativeNeuralExample(source,{...base,evidenceText:"texto inventado"},catalog,registry,rightsReview));
  assert.throws(()=>buildNarrativeNeuralExample(source,{...base,label:"invented-label"},catalog,registry,rightsReview));
});

test("rejects a partition override that would split a work across train/calibration/test",()=>{
  const work=findWork("single-work","train"),source=sourceRecord("mot-split",textA,work);
  const base=annotation(source,"direct-dialogue","«Θα επιστρέψω αύριο»",work);
  assert.throws(()=>buildNarrativeNeuralExample(source,{...base,split:"test"},catalog,registry,rightsReview));
});
