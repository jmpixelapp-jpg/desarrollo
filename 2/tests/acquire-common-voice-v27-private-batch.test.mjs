import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_TAGS, parseCommonVoiceTagSelection, buildCommonVoiceV27LicenseManifest } from "../scripts/acquire-common-voice-v27-private-batch.mjs";

const approved = [
  {languageTag:"he",baseLanguage:"he",datasetId:"cmu5pryjm010xmi07rcfd1gs1",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5pryjm010xmi07rcfd1gs1",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"ko",baseLanguage:"ko",datasetId:"cmu5rwtaf003dnq07e7n3q6tf",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5rwtaf003dnq07e7n3q6tf",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"nb-NO",baseLanguage:"no",datasetId:"cmu5p575y00zkmi07xsde3jep",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5p575y00zkmi07xsde3jep",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"}
];

test("private Common Voice batch accepts only exact registered tags and at most seven datasets",()=>{
  assert.deepEqual(parseCommonVoiceTagSelection("he,ko",approved),["he","ko"]);
  assert.throws(()=>parseCommonVoiceTagSelection("no",approved),/no tiene un dataset/u);
  assert.throws(()=>parseCommonVoiceTagSelection("he,he",approved),/duplicados/u);
  assert.throws(()=>parseCommonVoiceTagSelection(["he","ko","nb-NO","he","ko","nb-NO","he","ko"],approved),/siete/u);
});

test("license manifest preserves exact regional tags and official dataset pages",()=>{
  const manifest=buildCommonVoiceV27LicenseManifest(approved,["he","nb-NO"]);
  assert.equal(manifest.provider,"Mozilla Data Collective");
  assert.equal(manifest.release,"v27.0");
  assert.deepEqual(manifest.datasets.map(item=>item.languageTag),["he","nb-NO"]);
  assert.ok(manifest.datasets.every(item=>item.license==="CC0-1.0" && item.datasetUrl.startsWith("https://mozilladatacollective.com/datasets/")));
  assert.throws(()=>buildCommonVoiceV27LicenseManifest([{...approved[0],license:"CC-BY-4.0"}],["he"]),/falta la evidencia CC0/u);
});

test("default batch prioritizes seven low-coverage locales with exact CC0 manifests",()=>{
  assert.deepEqual(DEFAULT_TAGS,["el","id","ko","ro","hi","vi","he"]);
  assert.equal(DEFAULT_TAGS.length,7);
  assert.equal(new Set(DEFAULT_TAGS).size,7);
});
