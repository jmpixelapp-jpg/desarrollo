import test from "node:test";
import assert from "node:assert/strict";
import { discoverCommonVoiceV27, normalizeCommonVoiceV27CatalogRows } from "../scripts/discover-common-voice-v27-locales.mjs";

const catalog = {
  targets: [{baseLanguage:"en",languageTag:"en"},{baseLanguage:"en",languageTag:"en-US"},
    {baseLanguage:"pt",languageTag:"pt"},{baseLanguage:"pt",languageTag:"pt-BR"}],
  packages: new Map([["en",{targetVariantTags:["en","en-US"]}],["pt",{targetVariantTags:["pt","pt-BR"]}]])
};
const row = (id,name,locale,license="CC0-1.0",task="ASR",format="MP3") => ({
  id, name, locale, licenseAbbreviation:license, task, format,
  datasetUrl:"https://mozilladatacollective.com/datasets/"+id, sizeBytes:1234
});

test("discovers only exact Common Voice Scripted Speech v27.0 CC0 target locales",()=>{
  const report=normalizeCommonVoiceV27CatalogRows([
    row("cmu12345678901234567890","Common Voice Scripted Speech 27.0 - English","en"),
    row("cmu12345678901234567891","Common Voice Scripted Speech 27.0 - US English","en-US"),
    row("cmu12345678901234567892","Common Voice Scripted Speech 27.0 - Brazilian Portuguese","pt-BR"),
    row("cmu12345678901234567893","Common Voice Scripted Speech 26.0 - Portuguese","pt"),
    row("cmu12345678901234567894","Common Voice Scripted Speech 27.0 - Portuguese","pt","CC-BY-4.0"),
    row("cmu12345678901234567895","Common Voice Scripted Speech 27.0 - Portuguese","pt","CC0-1.0","ASR","CSV")
  ],catalog);
  assert.equal(report.candidateDatasetCount,3);
  assert.deepEqual(report.presentTargetTags,["en","en-US","pt-BR"]);
  assert.deepEqual(report.missingTargetTags,["pt"]);
  assert.equal(report.metadataOnly,true);
  assert.equal(report.downloadPerformed,false);
  assert.equal(report.textOrAudioRead,false);
  assert.equal(report.exclusions.wrongReleaseOrTitle,1);
  assert.equal(report.exclusions.wrongLicense,1);
  assert.equal(report.exclusions.wrongTaskOrFormat,1);
  assert.equal(report.catalogFieldPresence.name,6);
  assert.equal(report.catalogFieldPresence.locale,6);
});

test("accepts compact MDC v27 titles while excluding other releases",()=>{
  const report=normalizeCommonVoiceV27CatalogRows([
    row("cmu12345678901234567896","CV 27 Arabic","en"),
    row("cmu12345678901234567897","CV 27.0 - English","en-US"),
    row("cmu12345678901234567898","CV 26 English","en"),
    row("cmu12345678901234567899","CV 27.1 English","en")
  ],catalog);
  assert.equal(report.candidateDatasetCount,2);
  assert.deepEqual(report.presentTargetTags,["en","en-US"]);
  assert.equal(report.exclusions.wrongReleaseOrTitle,2);
});

test("does not accept malformed or ambiguous compact release labels",()=>{
  const report=normalizeCommonVoiceV27CatalogRows([
    row("cmu12345678901234567890","CV 270 English","en"),
    row("cmu12345678901234567891","CV 27","en"),
    row("cmu12345678901234567892","CV 27beta English","en"),
    row("cmu12345678901234567893","CV 27.0.1 English","en")
  ],catalog);
  assert.equal(report.candidateDatasetCount,0);
  assert.equal(report.exclusions.wrongReleaseOrTitle,4);
});

test("rejects non-official dataset URLs and never infers regional tags",()=>{
  const invalid=row("cmu12345678901234567890","Common Voice Scripted Speech 27.0 - English","en");
  const wrongUrl={...invalid,datasetUrl:"https://example.org/datasets/cmu12345678901234567890"};
  const baseOnly=row("cmu12345678901234567891","Common Voice Scripted Speech 27.0 - English","eng");
  const report=normalizeCommonVoiceV27CatalogRows([wrongUrl,baseOnly],catalog);
  assert.equal(report.candidateDatasetCount,1);
  assert.equal(report.candidates[0].exactTargetTag,"en");
  assert.equal(report.candidates[0].localeMatchesTargetTag,false);
  assert.equal(report.missingTargetTags.includes("en-US"),true);
  assert.deepEqual(report.presentTargetTags, []);
  assert.deepEqual(report.missingTargetTags, ["en", "en-US", "pt", "pt-BR"]);
  assert.deepEqual(report.aliasOnlyLanguages, ["en"]);
  assert.equal(report.exclusions.invalidDatasetIdentity,1);
});



test("revalidates pinned Common Voice v27 dataset IDs against live public details",async()=>{
  const pinnedLocales=[{
    languageTag:"en",title:"Common Voice Scripted Speech 27.0 - English",
    datasetId:"cmu12345678901234567890",
    datasetUrl:"https://mozilladatacollective.com/datasets/cmu12345678901234567890",
    license:"CC0-1.0",release:"v27.0"
  }];
  const calls=[];
  const fetchImpl=async input=>{
    calls.push(String(input));
    return {ok:true,status:200,json:async()=>({
      id:pinnedLocales[0].datasetId,name:pinnedLocales[0].title,locale:"en",
      licenseAbbreviation:"CC0-1.0",task:"ASR",format:"MP3",
      datasetUrl:pinnedLocales[0].datasetUrl,sizeBytes:1234
    })};
  };
  const report=await discoverCommonVoiceV27({fetchImpl,catalog,pinnedLocales});
  assert.deepEqual(calls,["https://mozilladatacollective.com/api/datasets/"+pinnedLocales[0].datasetId]);
  assert.equal(report.pinnedDatasetLookupCount,1);
  assert.equal(report.verifiedPinnedDatasetCount,1);
  assert.equal(report.candidateDatasetCount,1);
  assert.deepEqual(report.presentTargetTags,["en"]);
  assert.equal(report.discoveryMethod,"live-public-dataset-detail-revalidation-of-pinned-v27-ids");
  assert.equal(report.downloadPerformed,false);
});

test("does not count pinned Common Voice metadata when live detail fields differ",async()=>{
  const pinnedLocales=[{
    languageTag:"en",title:"Common Voice Scripted Speech 27.0 - English",
    datasetId:"cmu12345678901234567890",
    datasetUrl:"https://mozilladatacollective.com/datasets/cmu12345678901234567890",
    license:"CC0-1.0",release:"v27.0"
  }];
  const fetchImpl=async()=>({ok:true,status:200,json:async()=>({
    id:pinnedLocales[0].datasetId,name:"Common Voice Scripted Speech 26.0 - English",locale:"en",
    licenseAbbreviation:"CC0-1.0",task:"ASR",format:"MP3",
    datasetUrl:pinnedLocales[0].datasetUrl,sizeBytes:1234
  })});
  const report=await discoverCommonVoiceV27({fetchImpl,catalog,pinnedLocales});
  assert.equal(report.verifiedPinnedDatasetCount,0);
  assert.equal(report.mismatchedPinnedDatasetCount,1);
  assert.equal(report.candidateDatasetCount,0);
  assert.deepEqual(report.missingTargetTags,["en","en-US","pt","pt-BR"]);
});


test("records HTTP 403 as inaccessible metadata instead of treating it as a public dataset",async()=>{
  const pinnedLocales=[{
    languageTag:"en",title:"Common Voice Scripted Speech 27.0 - English",
    datasetId:"cmu12345678901234567890",
    datasetUrl:"https://mozilladatacollective.com/datasets/cmu12345678901234567890",
    license:"CC0-1.0",release:"v27.0"
  }];
  const fetchImpl=async()=>({ok:false,status:403,json:async()=>({})});
  const report=await discoverCommonVoiceV27({fetchImpl,catalog,pinnedLocales});
  assert.equal(report.inaccessiblePinnedDatasetCount,1);
  assert.equal(report.verifiedPinnedDatasetCount,0);
  assert.equal(report.candidateDatasetCount,0);
  assert.equal(report.pinnedDatasetStatuses[0].status,"inaccessible-private-or-access-restricted");
});
