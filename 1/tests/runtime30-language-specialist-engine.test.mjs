import test from "node:test";
import assert from "node:assert/strict";
import { Runtime30LanguageDocumentSpecialistEngine } from "../dist/runtime30-language-specialist-engine.js";

test("runs the project-owned linguistic runtime and abstains without reviewed resources",async()=>{
 const engine=new Runtime30LanguageDocumentSpecialistEngine();
 const result=await engine.analyze({
  text:"The old key opened the door.",
  languageTag:"en",
  requestedLayers:["morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","ambiguity"],
 });
 assert.equal(result.engine,"linguistic-specialist");
 assert.equal(result.evidence.length,7);
 assert.ok(result.evidence.every(item=>item.status==="unavailable"));
 assert.deepEqual(result.evidence.map(item=>item.layer),["morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","ambiguity"]);
 assert.ok(result.diagnostics.some(item=>item.includes("explicit abstentions are preserved")));
 assert.ok(result.diagnostics.length>0);
});

test("maps only requested layers from the actual runtime result to candidate evidence",async()=>{
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:()=>({
   status:"complete",engineVersion:"test-runtime",
   warnings:[],limitations:[],
   morphologyProfiles:[{nodeId:"m1",startUtf16:0,endUtf16:3,analysis:{status:"complete",lemma:"run"}}],
   syntaxProfiles:[{nodeId:"s1",startUtf16:0,endUtf16:9,analysis:{status:"partial",pattern:"SVO"}}],
   grammaticalRelationProfiles:[],semanticContextProfiles:[],semanticRelationProfiles:[],
   pragmaticsProfiles:[],interpretationProfiles:[],
  }),
 });
 const result=await engine.analyze({text:"ran quickly",languageTag:"en",requestedLayers:["morphology"]});
 assert.equal(result.evidence.length,1);
 assert.equal(result.evidence[0].layer,"morphology");
 assert.equal(result.evidence[0].status,"candidate");
 assert.deepEqual(result.evidence[0].span,{start:0,end:3});
 assert.equal(result.evidence[0].payload.lemma,"run");
 assert.equal(result.evidence[0].sourceKind,"project-owned");
});

test("preserves runtime rejection as a diagnostic rather than inventing evidence",async()=>{
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:()=>({status:"rejected",engineVersion:"test-runtime",error:{code:"bad-input",message:"Rejected",stage:"input"}}),
 });
 const result=await engine.analyze({text:"x",languageTag:"en",requestedLayers:["syntax"]});
 assert.equal(result.evidence.length,0);
 assert.match(result.diagnostics[0]??"",/bad-input/);
});
