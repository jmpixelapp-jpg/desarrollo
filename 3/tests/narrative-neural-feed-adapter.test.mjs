import test from "node:test";
import assert from "node:assert/strict";
import { adaptNarrativeNeuralFeedRows, parseNarrativeNeuralFeedJsonl } from "../scripts/narrative-neural-feed-adapter.mjs";

function row({id="external-event",split="train",workId="work-train",status="source-annotation",reviewer="human-reviewer-17",label="signal-present",evidenceText="door"}={}) {
  const text="The door opened because the guard returned.";
  const date="2026-12-10";
  const rightsReview=(name)=>({status:"approved",reviewerReference:"rights-review-"+name,reviewedAt:date,
    method:"source-specific layered rights review",jurisdiction:"United States",evidenceUrl:"https://example.org/review/"+name});
  const layer=(name,licenseId="CC0-1.0")=>({
    layer:name,licenseId,evidenceUrl:"https://example.org/rights/"+name,
    permissions:{download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false},
    ...(name==="annotation"?{ownershipAttestation:{status:"project-owned",project:"COMPRENSION-30",
      method:"DATA-195 annotation adapter",version:"1.0.0",evidenceUrl:"https://github.com/jmpixelapp-jpg/desarrollo"}}:
      {rightsReview:rightsReview(name)}),
    attributionRequired:false
  });
  const annotation={status,method:status==="source-annotation"?"independent-source-annotation":"weak-label-review",
    licenseId:"project-owned-internal",rightsVerified:true,rightsEvidenceUrl:"https://example.org/annotation-rights",
    reviewerReference:reviewer,reviewedAt:date};
  const example={id,task:"event",text,label,language:"en",variant:"en",
    continuity:{continuityId:workId,sequenceIndex:0,sequenceOffset:0},
    provenance:{origin:"external-corpus",sourceId:"sample-public-domain-source",workId,release:"release-1",
      licenseId:"CC0-1.0",rightsVerified:true,rightsEvidenceUrl:"https://example.org/work-rights",
      jurisdiction:"United States",purpose:split==="train"?"training":split==="calibration"?"calibration":"evaluation",split}};
  return {schemaVersion:"data30-neural-feed-example/1.0.0",example,
    evidence:{start:text.indexOf(evidenceText),end:text.indexOf(evidenceText)+evidenceText.length,text:evidenceText},
    annotationProvenance:annotation,
    rightsManifest:{provider:"SampleCorpus",title:"Sample narrative",authorOrRightsholder:"Public domain author",
      sourceUrl:"https://example.org/work",release:"release-1",retrievedAt:"2026-12-10T00:00:00Z",
      checksumSha256:"a".repeat(64),textLicenseId:"CC0-1.0",annotationLicenseId:"project-owned-internal",
      jurisdiction:"United States",permissions:{download:true,storage:true,processing:true,training:true,
        evaluation:true,commercialUse:true,redistribution:false},
      privacyReview:{status:"approved",reviewerReference:"privacy-reviewer",reviewedAt:date,
        evidenceUrl:"https://example.org/privacy",method:"privacy review"},
      retention:"private training workspace",accessControl:"restricted runner",
      attributionRequired:false,rightsLayers:[layer("text"),layer("underlying-work"),layer("transcription"),layer("annotation","project-owned-internal")]}};
}

test("adapts evidence-backed source annotations without replacing their labels",()=>{
  const result=adaptNarrativeNeuralFeedRows([row()]);
  assert.equal(result.examples.length,1);
  assert.equal(result.examples[0].label,"signal-present");
  assert.equal(result.examples[0].annotationProvenance.status,"source-annotation");
  assert.equal(result.report.annotationCounts["source-annotation"],1);
  assert.equal(result.report.rawTextPublished,false);
});

test("keeps weak annotations distinct from source annotations",()=>{
  const result=adaptNarrativeNeuralFeedRows([row({status:"weak",reviewer:"assistant-ai"})]);
  assert.equal(result.report.annotationCounts.weak,1);
  assert.equal(result.examples[0].annotationProvenance.reviewerReference,"assistant-ai");
});

test("rejects AI-generated labels presented as source annotations",()=>{
  assert.throws(()=>adaptNarrativeNeuralFeedRows([row({reviewer:"assistant-ai"})]),/no puede declararse source-annotation/u);
});

test("rejects evidence spans that do not exactly match the source text",()=>{
  assert.throws(()=>adaptNarrativeNeuralFeedRows([row({evidenceText:"missing"})]),/evidencia no coincide/u);
});

test("rejects work leakage across train, calibration and test",()=>{
  assert.throws(()=>adaptNarrativeNeuralFeedRows([
    row(),row({id:"external-event-test",split:"test",workId:"work-train"})
  ]),/más de una partición/u);
});

test("rejects labels outside the current binary task contract",()=>{
  assert.throws(()=>adaptNarrativeNeuralFeedRows([row({label:"caused-by"})]),/etiquetas binarias/u);
});

test("parses JSONL deterministically and rejects blank or malformed rows",()=>{
  const value=row();
  assert.equal(parseNarrativeNeuralFeedJsonl(JSON.stringify(value)).length,1);
  assert.throws(()=>parseNarrativeNeuralFeedJsonl(JSON.stringify(value)+"\n\n"),/líneas vacías/u);
  assert.throws(()=>parseNarrativeNeuralFeedJsonl("{"),/inválido en la línea 1/u);
});
