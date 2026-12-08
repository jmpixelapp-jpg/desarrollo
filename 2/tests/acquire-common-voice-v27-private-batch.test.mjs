import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_TAGS, parseCommonVoiceTagSelection, buildCommonVoiceV27LicenseManifest } from "../scripts/acquire-common-voice-v27-private-batch.mjs";

const approved = [
  {languageTag:"he",baseLanguage:"he",datasetId:"cmu5pryjm010xmi07rcfd1gs1",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5pryjm010xmi07rcfd1gs1",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"ko",baseLanguage:"ko",datasetId:"cmu5rwtaf003dnq07e7n3q6tf",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5rwtaf003dnq07e7n3q6tf",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"nb-NO",baseLanguage:"no",datasetId:"cmu5p575y00zkmi07xsde3jep",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5p575y00zkmi07xsde3jep",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"nn-NO",baseLanguage:"no",datasetId:"cmu5ox9rt00ylmh073m7dl7ij",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5ox9rt00ylmh073m7dl7ij",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"da",baseLanguage:"da",datasetId:"cmu5unqiw008jnq079btgdfgm",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5unqiw008jnq079btgdfgm",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"vi",baseLanguage:"vi",datasetId:"cmu5vci3w00agnq07hy4nbauv",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5vci3w00agnq07hy4nbauv",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"hi",baseLanguage:"hi",datasetId:"cmu5vlext009to107ev1s9lk8",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5vlext009to107ev1s9lk8",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"he",baseLanguage:"he",datasetId:"cmu5pryjm010xmi07rcfd1gs1",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5pryjm010xmi07rcfd1gs1",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"},
  {languageTag:"ko",baseLanguage:"ko",datasetId:"cmu5rwtaf003dnq07e7n3q6tf",datasetUrl:"https://mozilladatacollective.com/datasets/cmu5rwtaf003dnq07e7n3q6tf",license:"CC0-1.0",release:"v27.0",verifiedAt:"2026-12-08"}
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
\ntest("license manifest preserves exact regional tags and official dataset pages",()=>{
  const manifest=buildCommonVoiceV27LicenseManifest(approved,["he","nb-NO"]);
  assert.equal(manifest.provider,"Mozilla Data Collective");
  assert.equal(manifest.release,"v27.0");
  assert.deepEqual(manifest.datasets.map(item=>item.languageTag),["he","nb-NO"]);
  assert.ok(manifest.datasets.every(item=>item.license==="CC0-1.0" && item.datasetUrl.startsWith("https://mozilladatacollective.com/datasets/")));
  assert.throws(()=>buildCommonVoiceV27LicenseManifest([{...approved[0],license:"CC-BY-4.0"}],["he"]),/falta la evidencia CC0/u);
});
