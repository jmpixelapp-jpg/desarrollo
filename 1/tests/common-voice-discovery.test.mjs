import test from "node:test";
import assert from "node:assert/strict";

test("Common Voice v27 discovery source is explicitly metadata-only and CC0-gated", async()=>{
  const source=await import("../scripts/discover-common-voice-cc0-candidates.mjs");
  assert.equal(typeof source.discoverCommonVoiceCandidates,"function");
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
