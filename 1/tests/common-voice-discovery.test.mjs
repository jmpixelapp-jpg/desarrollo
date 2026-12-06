import test from "node:test";
import assert from "node:assert/strict";

test("Common Voice v27 discovery source is explicitly metadata-only and CC0-gated", async()=>{
  const source=await import("../scripts/discover-common-voice-cc0-candidates.mjs");
  assert.equal(typeof source.discoverCommonVoiceCandidates,"function");
  assert.equal(typeof source.verifySummary,"function");
  assert.equal(typeof source.verifyCroissant,"function");
});

test("the discovery implementation contains all 30 target language bases", async()=>{
  const fs=await import("node:fs/promises");
  const content=await fs.readFile(new URL("../scripts/discover-common-voice-cc0-candidates.mjs",import.meta.url),"utf8");
  for(const code of ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"]) {
    assert.match(content,new RegExp('language:"'+code+'"'));
  }
  assert.match(content,/CC0-1\.0/u);
  assert.match(content,/registryType:"discovery-candidates-not-training-allowlist"/u);
  assert.match(content,/acquisitionStatus:"not-acquired"/u);
  assert.match(content,/trainingStatus:"not-trained"/u);
});

test("MDC metadata accepts canonical SPDX CC0 and rejects other rights or releases", async()=>{
  const {verifyCroissant,verifySummary}=await import("../scripts/discover-common-voice-cc0-candidates.mjs");
  const summary={
    id:"dataset-1",
    name:"Common Voice Scripted Speech 27.0 - English",
    locale:"en",
    licenseAbbreviation:"CC0-1.0",
    license:"Creative Commons Zero v1.0 Universal (CC0-1.0)",
    task:"ASR"
  };
  assert.equal(verifySummary(summary),true);
  assert.equal(verifySummary({...summary,licenseAbbreviation:"CC-BY-4.0"}),false);
  assert.equal(verifySummary({...summary,name:"Common Voice Scripted Speech 26.0 - English"}),false);
  const detail={...summary};
  const croissant={
    "@type":"sc:Dataset",
    name:"Common Voice Scripted Speech 27.0 - English",
    inLanguage:"en",
    license:"https://spdx.org/licenses/CC0-1.0.html",
    version:"1.0",
    encodingFormat:["audio/mpeg"]
  };
  assert.equal(verifyCroissant(croissant,detail),true);
  assert.equal(verifyCroissant({...croissant,license:"https://creativecommons.org/licenses/by/4.0/"},detail),false);
  assert.equal(verifyCroissant({...croissant,name:"Common Voice Scripted Speech 26.0 - English"},detail),false);
});
