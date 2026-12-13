import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { DEFAULT_TAGS, parseCommonVoiceTagSelection, buildCommonVoiceV27LicenseManifest, buildCommonVoiceV27AcquisitionPlan } from "../scripts/acquire-common-voice-v27-private-batch.mjs";

const approved = [
  {languageTag:"he",baseLanguage:"he",datasetId:"cmu5pryjm010xmi07rcfd1gs1",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5pryjm010xmi07rcfd1gs1",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"ko",baseLanguage:"ko",datasetId:"cmu5rwtaf003dnq07e7n3q6tf",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5rwtaf003dnq07e7n3q6tf",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"nb-NO",baseLanguage:"no",datasetId:"cmu5p575y00zkmi07xsde3jep",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5p575y00zkmi07xsde3jep",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"nn-NO",baseLanguage:"no",datasetId:"cmu5ox9rt00ylmh073m7dl7ij",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5ox9rt00ylmh073m7dl7ij",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"da",baseLanguage:"da",datasetId:"cmu5unqiw008jnq079btgdfgm",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5unqiw008jnq079btgdfgm",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"vi",baseLanguage:"vi",datasetId:"cmu5vci3w00agnq07hy4nbauv",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5vci3w00agnq07hy4nbauv",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"hi",baseLanguage:"hi",datasetId:"cmu5vlext009to107ev1s9lk8",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5vlext009to107ev1s9lk8",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
 ];

test("private Common Voice batch accepts only exact registered tags and at most seven datasets",()=>{
  assert.deepEqual(parseCommonVoiceTagSelection("he,ko",approved),["he","ko"]);
  assert.throws(()=>parseCommonVoiceTagSelection("no",approved),/no tiene un dataset/u);
  assert.throws(()=>parseCommonVoiceTagSelection("he,he",approved),/duplicados/u);
  assert.throws(()=>parseCommonVoiceTagSelection(["he","ko","nb-NO","he","ko","nb-NO","he","ko"],approved),/siete/u);
});

test("default private batch prioritizes seven small exact CC0 locales including both Norwegian variants",()=>{
  assert.deepEqual(DEFAULT_TAGS,["nn-NO","nb-NO","he","ko","da","vi","hi"]);
  assert.deepEqual(parseCommonVoiceTagSelection(DEFAULT_TAGS,approved),DEFAULT_TAGS);
});

test("license manifest preserves exact regional tags and official dataset pages",()=>{
  const manifest=buildCommonVoiceV27LicenseManifest(approved,["he","nb-NO"]);
  assert.equal(manifest.provider,"Mozilla Data Collective");
  assert.equal(manifest.release,"v27.0");
  assert.deepEqual(manifest.datasets.map(item=>item.languageTag),["he","nb-NO"]);
  assert.ok(manifest.datasets.every(item=>item.license==="CC0-1.0" && item.datasetUrl.startsWith("https://mozilladatacollective.com/datasets/")));
  assert.throws(()=>buildCommonVoiceV27LicenseManifest([{...approved[0],license:"CC-BY-4.0"}],["he"]),/falta la evidencia CC0/u);
});


test("credential-free acquisition plan batches exact CC0 locales without claiming download or training",()=>{
  const rows=[
    {...approved[0],packageSizeBytes:150},
    {...approved[1],packageSizeBytes:250},
    {...approved[2],packageSizeBytes:350},
    {...approved[3],packageSizeBytes:450},
    {...approved[4],packageSizeBytes:550},
    {...approved[5],packageSizeBytes:650},
    {...approved[6],packageSizeBytes:750},
    {languageTag:"en",baseLanguage:"en",datasetId:"oversized",datasetUrl:"https://mozilladatacollective.com/datasets/oversized",license:"CC0-1.0",release:"v27.0",packageSizeBytes:2048}
  ];
  const plan=buildCommonVoiceV27AcquisitionPlan(rows,["he","ko","nb-NO","nn-NO","da","vi","hi","en","fr"],{maxDatasetsPerBatch:3,maxArchiveBytes:1024});
  assert.equal(plan.status,"metadata-plan-only-no-download");
  assert.equal(plan.cataloguedEligibleTagCount,7);
  assert.equal(plan.oversizedTagCount,1);
  assert.equal(plan.missingOrUnverifiedTagCount,1);
  assert.equal(plan.batches.length,3);
  assert.deepEqual(plan.batches.map(item=>item.datasetCount),[3,3,1]);
  assert.equal(plan.acquiredDatasets,0);
  assert.equal(plan.importedDatasets,0);
  assert.equal(plan.trainingSamples,0);
  assert.equal(plan.apiKeyRequiredForActualDownload,true);
  assert.deepEqual(plan.batches[0].datasets.map(item=>item.languageTag),["he","ko","nb-NO"]);
});

test("credential-free acquisition plan rejects duplicate registered tags",()=>{
  assert.throws(()=>buildCommonVoiceV27AcquisitionPlan([approved[0],approved[0]],["he"]),/duplicados/u);
});


test("Common Voice --plan CLI runs from the real DATA-30 registry without an API key",()=>{
  const script=fileURLToPath(new URL("../scripts/acquire-common-voice-v27-private-batch.mjs",import.meta.url));
  const result=spawnSync(process.execPath,[script,"--plan"],{
    encoding:"utf8",
    env:{...process.env,MDC_API_KEY:""}
  });
  assert.equal(result.status,0,result.stderr);
  const plan=JSON.parse(result.stdout);
  assert.equal(plan.status,"metadata-plan-only-no-download");
  assert.equal(plan.targetTagCount,97);
  assert.equal(plan.acquiredDatasets,0);
  assert.equal(plan.importedDatasets,0);
  assert.equal(plan.trainingSamples,0);
  assert.equal(plan.apiKeyRequiredForActualDownload,true);
  assert.equal(plan.privacy.sourceTextIncluded,false);
});


test("credential-free plan rejects duplicate or malformed target tags",()=>{
  assert.throws(()=>buildCommonVoiceV27AcquisitionPlan(approved,["he","he"]),/duplicados/u);
  assert.throws(()=>buildCommonVoiceV27AcquisitionPlan(approved,[" he "]),/exactos/u);
});

test("credential-free plan rejects dataset URL and ID mismatch",()=>{
  const forged={...approved[0],datasetUrl:"https://mozilladatacollective.com/datasets/another-id"};
  assert.equal(buildCommonVoiceV27AcquisitionPlan([forged],[forged.languageTag]).missingOrUnverifiedTagCount,1);
});
