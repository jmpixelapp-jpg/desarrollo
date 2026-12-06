import test from "node:test";
import assert from "node:assert/strict";

test("Common Voice spontaneous v5 discovery is metadata-only and CC0-gated",async()=>{
 const source=await import("../scripts/discover-common-voice-spontaneous-cc0-candidates.mjs");
 assert.equal(typeof source.discoverCommonVoiceSpontaneousCandidates,"function");
 assert.equal(typeof source.verifySummary,"function");
 assert.equal(typeof source.verifyCroissant,"function");
 const summary={id:"spontaneous-1",name:"Common Voice Spontaneous Speech 5.0 - English",locale:"en",licenseAbbreviation:"CC0-1.0",license:"Creative Commons Zero v1.0 Universal (CC0-1.0)",task:"ASR"};
 assert.equal(source.verifySummary(summary),true);
 assert.equal(source.verifySummary({...summary,licenseAbbreviation:"CC-BY-4.0"}),false);
 const detail={...summary};
 const metadata={"@type":"sc:Dataset",name:summary.name,inLanguage:"en",license:"https://spdx.org/licenses/CC0-1.0.html",version:"1.0",encodingFormat:["audio/mpeg"]};
 assert.equal(source.verifyCroissant(metadata,detail),true);
 assert.equal(source.verifyCroissant({...metadata,license:"https://creativecommons.org/licenses/by/4.0/"},detail),false);
});
