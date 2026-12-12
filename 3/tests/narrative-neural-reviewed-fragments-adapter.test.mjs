import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildNarrativeExternalExamplesFromReviewedFragments,
  runReviewedFragmentsPreparation
} from "../scripts/prepare-narrative-neural-reviewed-fragments.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";

const rightsUrl="https://commons.wikimedia.org/wiki/File:Dom_Casmurro.djvu";
const permissions={download:true,storage:true,processing:true,training:true,evaluation:true,commercialUse:true,redistribution:false};
const narrative="Bentinho remembered the promise and returned to the old house. At dawn, Capitu opened the letter and spoke about the past.";
const hash=text=>createHash("sha256").update(text,"utf8").digest("hex");
function makeRecord(id,index,text=narrative) {
  const checksum=hash(text);
  const review=(layer)=>({status:"approved",reviewerReference:"DATA30-reviewer-"+layer,
    reviewedAt:"2026-12-08",method:"independent-per-work-rights-review",
    jurisdiction:"Brazil",evidenceUrl:rightsUrl});
  const layer=(name,license)=>({layer:name,licenseId:license,evidenceUrl:rightsUrl,
    rightsReview:review(name),permissions:{...permissions},attributionRequired:false});
  return {
    sourceRecordId:id,title:"Dom Casmurro",creator:"Machado de Assis",
    sourceId:"wikimedia-commons-scan-ocr",sourceUrl:rightsUrl,release:"commons-scan-1899-r1",
    text,textSha256:checksum,language:"pt",variant:"pt",languageTagWasExplicit:true,
    speakerMetadataIncluded:false,audioIncluded:false,workId:"dom-casmurro",
    continuity:{continuityId:"dom-casmurro",sequenceIndex:index,sequenceOffset:index*100000},
    licenseId:"CC0-1.0",rightsEvidenceUrl:rightsUrl,jurisdiction:"Brazil",
    rightsManifest:{
      provider:"Wikimedia Commons",sourceUrl:rightsUrl,release:"commons-scan-1899-r1",
      retrievedAt:"2026-12-08T00:00:00.000Z",checksumSha256:checksum,
      textLicenseId:"CC0-1.0",annotationLicenseId:"project-owned-internal",
      jurisdiction:"Brazil",permissions:{...permissions},attributionRequired:false,
      rightsLayers:[layer("text","CC0-1.0"),layer("underlying-work","public-domain"),layer("edition","public-domain")]
    }
  };
}
function manifest(records) {
  return {
    schemaVersion:"1.1.0",datasetId:"data30-reviewed-narrative",
    datasetVersion:"data30-test-release",retrievedAt:"2026-12-08T00:00:00.000Z",
    records:records.map(record=>({sourceRecordId:record.sourceRecordId,workId:"dom-casmurro",
      sequenceIndex:record.continuity.sequenceIndex,sequenceOffset:record.continuity.sequenceOffset,split:"train"})),
    workScopes:[{workId:"dom-casmurro",
      sequenceIndexes:[...new Set(records.map(record=>record.continuity.sequenceIndex))].sort((a,b)=>a-b),
      evidenceUrl:rightsUrl,reviewerReference:"DATA30-sequence-reviewer",reviewedAt:"2026-12-08",
      method:"human-reviewed-complete-table-of-contents"}],
    privacyReviews:[{workId:"dom-casmurro",status:"approved",reviewerReference:"DATA30-privacy-reviewer",
      reviewedAt:"2026-12-08",evidenceUrl:rightsUrl,method:"human-per-work-privacy-review"}]
  };
}
test("adapts a privately reviewed non-Wikisource scan/OCR into all eight weak-label tasks",()=>{
  const records=[makeRecord("scan-fragment-1",0),makeRecord("scan-fragment-2",1)];
  const result=buildNarrativeExternalExamplesFromReviewedFragments(records,manifest(records));
  assert.equal(result.examples.length,records.length*8);
  assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage(result.examples).length,result.examples.length);
  assert.deepEqual(new Set(result.examples.map(item=>item.task)),new Set([
    "character","memory","event","dialogue","reference","temporal","causal","coherence"
  ]));
  assert.ok(result.examples.every(item=>item.provenance.sourceId==="wikimedia-commons-scan-ocr"));
  assert.ok(result.examples.every(item=>item.provenance.origin==="external-corpus"));
  assert.ok(result.examples.every(item=>item.annotationProvenance.status==="weak"));
  assert.ok(result.examples.every(item=>item.rightsManifest.rightsLayers.some(layer=>
    layer.layer==="annotation"&&layer.ownershipAttestation?.project==="COMPRENSION-30")));
  assert.ok(result.examples.every(item=>item.rightsManifest.privacyReview.status==="approved"));
  assert.equal(result.report.annotationQuality,"project-generated-weak-cue-labels-not-human-gold");
  assert.equal(result.report.works,1);
  assert.equal(result.report.languages.pt,2);
});
test("uses source-reviewed chapter indexes without assuming a zero-based start",()=>{
  const records=[makeRecord("scan-chapter-1",1),makeRecord("scan-chapter-2",2)];
  const result=buildNarrativeExternalExamplesFromReviewedFragments(records,manifest(records));
  assert.deepEqual(result.examples[0].continuity.sequenceScope.sequenceIndexes,[1,2]);
  assert.ok(result.examples.every(item=>item.continuity.sequenceScope.evidenceUrl===rightsUrl));
});
test("rejects an incomplete source-declared chapter inventory at either end",()=>{
  const records=[makeRecord("scan-chapter-1",1),makeRecord("scan-chapter-2",2)];
  const missingOpening=manifest(records);
  missingOpening.workScopes[0].sequenceIndexes=[0,1,2];
  assert.throws(()=>buildNarrativeExternalExamplesFromReviewedFragments(records,missingOpening),/no cubren exactamente el inventario/u);
  const missingEnding=manifest(records);
  missingEnding.workScopes[0].sequenceIndexes=[1,2,3];
  assert.throws(()=>buildNarrativeExternalExamplesFromReviewedFragments(records,missingEnding),/no cubren exactamente el inventario/u);
});
test("rejects a source layer without its own review, altered text and work leakage",()=>{
  const valid=makeRecord("valid",0);
  const missingReview=makeRecord("missing-review",1);
  delete missingReview.rightsManifest.rightsLayers[1].rightsReview;
  assert.throws(()=>buildNarrativeExternalExamplesFromReviewedFragments(
    [valid,missingReview],manifest([valid,missingReview])),/cada capa requiere licencia, revisión y permisos/u);
  const altered=makeRecord("altered",0);
  altered.textSha256="0".repeat(64);
  assert.throws(()=>buildNarrativeExternalExamplesFromReviewedFragments([altered],manifest([altered])),/checksum/u);
  const second=makeRecord("split-leak",1);
  const leaked=manifest([valid,second]);leaked.records[1].split="test";
  assert.throws(()=>buildNarrativeExternalExamplesFromReviewedFragments([valid,second],leaked),/una misma obra aparece en más de una partición/u);
});
test("requires Brazil review for public-domain claims and an exact regional variant review",()=>{
  const outside=makeRecord("outside-brazil",0);
  outside.jurisdiction="United States";
  outside.rightsManifest.jurisdiction="United States";
  for(const layer of outside.rightsManifest.rightsLayers)layer.rightsReview.jurisdiction="United States";
  assert.throws(()=>buildNarrativeExternalExamplesFromReviewedFragments([outside],manifest([outside])),/dominio público requiere/u);
  const regional=makeRecord("regional",0);
  regional.variant="pt-BR";
  regional.variantReview={status:"approved",languageTag:"pt-BR",method:"human-native-language-review",
    reviewerReference:"DATA30-variant-reviewer",reviewedAt:"2026-12-08",evidenceUrl:rightsUrl};
  const prepared=buildNarrativeExternalExamplesFromReviewedFragments([regional],manifest([regional]));
  assert.ok(prepared.examples.every(item=>item.variantReview.languageTag==="pt-BR"));
});

test("keeps private fragments and reports outside the repository and never copies source text into reports",async()=>{
  const root=await mkdtemp(path.join(os.tmpdir(),"comprension30-data30-adapter-"));
  try {
    const records=[makeRecord("io-fragment-1",0),makeRecord("io-fragment-2",1)];
    const manifestValue=manifest(records);
    const input=path.join(root,"fragments.jsonl");
    const sequence=path.join(root,"sequence-manifest.json");
    const output=path.join(root,"narrative-package.jsonl");
    const report=path.join(root,"adapter-report.json");
    await writeFile(input,records.map(item=>JSON.stringify(item)).join("\n")+"\n",{mode:0o600});
    await writeFile(sequence,JSON.stringify(manifestValue),{mode:0o600});
    const result=await runReviewedFragmentsPreparation({inputPath:input,sequenceManifestPath:sequence,outputPath:output,reportPath:report});
    const reportText=await readFile(report,"utf8");
    assert.equal(result.status,"data30-reviewed-fragments-package-prepared");
    assert.equal(result.rawTextWrittenToReport,false);
    assert.doesNotMatch(reportText,/Bentinho remembered the promise/u);
    assert.equal((await stat(output)).mode&0o777,0o600);
    assert.equal((await stat(report)).mode&0o777,0o600);
    assert.match(await readFile(output,"utf8"),/Bentinho remembered the promise/u);
  } finally { await rm(root,{recursive:true,force:true}); }
});
test("rejects reviewed-fragment input from a public repository path",async()=>{
  const repositoryFile=fileURLToPath(import.meta.url);
  await assert.rejects(runReviewedFragmentsPreparation({
    inputPath:repositoryFile,sequenceManifestPath:repositoryFile,
    outputPath:path.join(os.tmpdir(),"c30-forbidden-output.jsonl"),
    reportPath:path.join(os.tmpdir(),"c30-forbidden-report.json")
  }),/solo puede estar en DATA-148 privado o fuera del repositorio/u);
});
