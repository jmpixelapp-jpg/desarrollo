import test from "node:test";
import assert from "node:assert/strict";
import { Runtime30LanguageDocumentSpecialistEngine } from "../dist/runtime30-language-specialist-engine.js";
import { trainRuntime30SpecialistCorpusProfiles } from "../dist/runtime30-specialist-corpus-training.js";
import { LANGUAGE_CATALOG } from "../dist/language-catalog.js";

test("runs the project-owned linguistic runtime and abstains without reviewed resources",async()=>{
 const engine=new Runtime30LanguageDocumentSpecialistEngine();
 const result=await engine.analyze({
  text:"The old key opened the door.",
  languageTag:"en",
  requestedLayers:["morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","ambiguity","idioms","cultural-pragmatics"],
 });
 assert.equal(result.engine,"linguistic-specialist");
 assert.equal(result.evidence.length,9);
 assert.ok(result.evidence.every(item=>item.status==="unavailable"));
 assert.deepEqual(result.evidence.map(item=>item.layer),["morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","ambiguity","idioms","cultural-pragmatics"]);
 assert.ok(result.diagnostics.some(item=>item.includes("explicit abstentions are preserved")));
 assert.ok(result.diagnostics.length>0);
});

test("safely abstains for all 30 base languages when no reviewed linguistic resources exist", async () => {
 const engine = new Runtime30LanguageDocumentSpecialistEngine();
 for (const language of LANGUAGE_CATALOG) {
  const result = await engine.analyze({
   text: "A short neutral sentence for coverage.",
   languageTag: language.tag,
   requestedLayers: ["morphology", "syntax", "semantics", "pragmatics"],
  });
  assert.equal(result.engine, "linguistic-specialist", language.tag);
  assert.ok(result.evidence.every(item => item.status === "unavailable"), language.tag);
  assert.ok(result.evidence.length > 0, language.tag);
 }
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


test("passes caller-supplied adjacent context into the runtime and clips evidence spans to the requested text",async()=>{
 let observedText="";
 let observedDocumentId="";
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:input=>{
   observedText=new TextDecoder().decode(input.bytes);
   observedDocumentId=input.documentId;
   return {
    status:"complete",engineVersion:"context-runtime",warnings:[],limitations:[],
    morphologyProfiles:[{nodeId:"m-context",startUtf16:6,endUtf16:10,analysis:{status:"complete",lemma:"word"}}],
    syntaxProfiles:[],grammaticalRelationProfiles:[],semanticContextProfiles:[],
    semanticRelationProfiles:[],pragmaticsProfiles:[],interpretationProfiles:[]
   };
  }
 });
 const result=await engine.analyze({
  text:"word",contextBefore:"prior!",contextAfter:"after",
  languageTag:"en",requestedLayers:["morphology"]
 });
 assert.equal(observedText,"prior!wordafter");
 assert.ok(observedDocumentId.includes("1"));
 assert.deepEqual(result.evidence[0].span,{start:0,end:4});
 assert.ok(result.diagnostics.some(item=>item.includes("Caller-supplied context")));
});

test("separates idiom evidence from explicit cultural notes without universalizing culture",async()=>{
 const provenance={
  resourceId:"own-pragmatics-en-v1",resourceSha256:"a".repeat(64),
  sourceReference:"project-owned:en:idiom-pack",reviewEvidenceReference:"ai-review:en:idiom-pack",
  reviewerReferences:["ai-reviewer:runtime30"],reviewedAt:"2026-12-06T00:00:00.000Z"
 };
 const candidate={
  entryId:"en-spill-beans",expression:"spill the beans",patternType:"idiom",
  interpretation:"reveal a secret",literalInterpretation:"spill beans",
  culturalNote:"A figurative expression recorded for this exact locale and register.",
  register:"colloquial",score:3,positiveCueHits:2,counterCueHits:0,
  positiveEvidence:[],counterEvidence:[],minimumEvidenceHits:2,minimumScoreMargin:1,provenance
 };
 const analysis={
  schemaVersion:"1.1.0",engineVersion:"0.5.0",operation:"analyze-language-pragmatics",
  status:"complete",language:{tag:"en",baseLanguage:"en",resolution:"exact-variant"},
  source:{startUtf16:0,endUtf16:15,textLengthUtf16:15},
  contextWindow:{startUtf16:0,endUtf16:15,textLengthUtf16:15,scope:"target-sentence"},
  method:"reviewed-expression-match-with-context-evidence-abstention-and-score-margin",
  coverage:{occurrenceCount:1,recognizedCount:1,ambiguousCount:0,candidateCount:0,complete:true},
  occurrences:[{expression:"spill the beans",startUtf16:0,endUtf16:15,decision:"recognized",
    interpretationStatus:"figurative",selectedEntryId:"en-spill-beans",candidates:[candidate],
    reason:"context-evidence-supports-one-reviewed-pattern"}],
  warnings:[],limitations:[]
 };
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:()=>({
   status:"complete",engineVersion:"idiom-runtime",warnings:[],limitations:[],
   morphologyProfiles:[],syntaxProfiles:[],grammaticalRelationProfiles:[],
   semanticContextProfiles:[],semanticRelationProfiles:[],
   pragmaticsProfiles:[{nodeId:"p-idiom",sentenceIndex:0,startUtf16:0,endUtf16:15,analysis}],
   interpretationProfiles:[]
  })
 });
 const result=await engine.analyze({text:"spill the beans",languageTag:"en",requestedLayers:["idioms","cultural-pragmatics"]});
 const idioms=result.evidence.find(item=>item.layer==="idioms");
 const culture=result.evidence.find(item=>item.layer==="cultural-pragmatics");
 assert.equal(idioms?.status,"candidate");
 assert.equal(idioms?.payload.matchCount,1);
 assert.equal(culture?.status,"candidate");
 assert.equal(culture?.payload.matchCount,1);
 assert.match(culture?.payload.culturalNotes[0]??"",/exact locale/u);
 assert.ok(culture?.provenance.includes("own-pragmatics-en-v1"));
});

test("redacts rejected runtime messages that may contain manuscript text",async()=>{
 const secret="PRIVATE-SENTENCE-MUST-NOT-LEAK";
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:()=>({status:"rejected",engineVersion:"test-runtime",error:{code:"unsafe-input",message:"Rejected near "+secret,stage:"input"}})
 });
 const result=await engine.analyze({text:"x",languageTag:"en",requestedLayers:["syntax"]});
 assert.doesNotMatch(JSON.stringify(result),new RegExp(secret));
 assert.match(result.diagnostics[0]??"",/details withheld to protect source text/);
});


test("skips specialist runtime execution when no specialist layer is requested",async()=>{
 let calls=0;
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:()=>{calls++;throw new Error("must not run");}
 });
 const result=await engine.analyze({
  text:"only orthography",languageTag:"en",requestedLayers:["orthography"]
 });
 assert.equal(calls,0);
 assert.equal(result.evidence.length,0);
 assert.match(result.diagnostics.join(" "),/parsing was skipped/);
});

test("uses distinct evidence IDs for repeated unavailable specialist analyses",async()=>{
 const engine=new Runtime30LanguageDocumentSpecialistEngine();
 const request={
  text:"The old key opened the door.",languageTag:"en",
  requestedLayers:["morphology","idioms"]
 };
 const first=await engine.analyze(request);
 const second=await engine.analyze(request);
 assert.equal(first.evidence.length,2);
 assert.equal(second.evidence.length,2);
 assert.notEqual(first.evidence[0]?.evidenceId,second.evidence[0]?.evidenceId);
 assert.notEqual(first.evidence[1]?.evidenceId,second.evidence[1]?.evidenceId);
});


test("abstains before specialist runtime for unsupported and non-canonical language tags",async()=>{
 let calls=0;
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:()=>{calls++;throw new Error("runtime must not be called");}
 });
 for(const languageTag of ["xx","EN-us","es-CO","pt-AO"]){
  const result=await engine.analyze({
   text:"The manuscript fragment",languageTag,requestedLayers:["morphology","idioms"]
  });
  assert.equal(result.evidence.length,0);
  assert.match(result.diagnostics.join(" "),/not an exact canonical RUNTIME-30 catalogue entry/);
 }
 assert.equal(calls,0);
});

test("allows exact catalogue variants to reach the specialist runtime",async()=>{
 let calls=0;
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  runtime:input=>{
   calls++;
   assert.equal(input.languageTag,"pt-BR");
   return {status:"complete",engineVersion:"variant-runtime",warnings:[],limitations:[],
    morphologyProfiles:[],syntaxProfiles:[],grammaticalRelationProfiles:[],
    semanticContextProfiles:[],semanticRelationProfiles:[],pragmaticsProfiles:[],interpretationProfiles:[]};
  }
 });
 const result=await engine.analyze({text:"A menina chegou.",languageTag:"pt-BR",requestedLayers:["morphology"]});
 assert.equal(calls,1);
 assert.equal(result.evidence.length,1);
 assert.equal(result.evidence[0]?.status,"unavailable");
});


test("keeps specialist evidence non-assertive across every catalogued language variant and all nine layers",async()=>{
 const engine=new Runtime30LanguageDocumentSpecialistEngine();
 const layers=["morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","idioms","cultural-pragmatics","ambiguity"];
 let checked=0;
 for(const language of LANGUAGE_CATALOG){
  for(const languageTag of [language.tag,...language.variants]){
   const result=await engine.analyze({
    text:"A neutral sentence used only to verify safe runtime coverage.",
    languageTag,
    requestedLayers:layers,
   });
   assert.equal(result.engine,"linguistic-specialist",languageTag);
   for(const layer of layers){
    const items=result.evidence.filter(item=>item.layer===layer);
    assert.ok(items.length>0,languageTag+":"+layer);
    assert.ok(items.every(item=>["candidate","unavailable","abstained"].includes(item.status)),languageTag+":"+layer);
   }
   checked++;
  }
 }
 assert.equal(checked,97);
});

test("consumes private corpus pretraining as provisional distributional evidence only",async()=>{
 const text="The quiet cat follows the old road.";
 const corpusPretraining=trainRuntime30SpecialistCorpusProfiles([
  {sourceId:"authorized-fixture-en",languageTag:"en",text},
  {sourceId:"authorized-fixture-en-2",languageTag:"en",text:"The old road follows the quiet river."},
 ]);
 const engine=new Runtime30LanguageDocumentSpecialistEngine({
  corpusPretraining,
  corpusPretrainingSha256:"a".repeat(64),
 });
 const result=await engine.analyze({
  text,languageTag:"en",
  requestedLayers:["morphology","syntax","grammatical-relations","semantics","semantic-relations","pragmatics","cultural-pragmatics","idioms","ambiguity"],
 });
 const distributional=result.evidence.filter(item=>item.sourceKind==="runtime-observation" && item.provenance.includes("authorized-CC0-or-public-domain-corpus-pretraining"));
 assert.equal(distributional.length,9);
 assert.ok(distributional.every(item=>item.status==="candidate"||item.status==="abstained"));
 assert.ok(distributional.every(item=>item.payload.evidenceKind==="self-supervised-distributional-observation"));
 assert.ok(distributional.every(item=>item.payload.interpretation.includes("not a")));
 assert.ok(distributional.every(item=>item.provenance.some(value=>value==="checkpoint-sha256:"+"a".repeat(64))));
 assert.ok(distributional.every(item=>item.score===undefined));
});

test("regional variants use an exact base-language profile, never a sibling regional profile",async()=>{
 const corpusPretraining=trainRuntime30SpecialistCorpusProfiles([
  {sourceId:"authorized-fixture-pt-base",languageTag:"pt",text:"A menina chegou cedo."},
  {sourceId:"authorized-fixture-pt-pt",languageTag:"pt-PT",text:"A rapariga chegou cedo."},
 ]);
 const engine=new Runtime30LanguageDocumentSpecialistEngine({corpusPretraining});
 const result=await engine.analyze({
  text:"A menina chegou cedo.",languageTag:"pt-BR",requestedLayers:["morphology"],
 });
 const signal=result.evidence.find(item=>item.sourceKind==="runtime-observation" && item.provenance.includes("authorized-CC0-or-public-domain-corpus-pretraining"));
 assert.equal(signal?.payload.profileResolution,"base-language-fallback");
 assert.equal(signal?.payload.profileLanguageTag,"pt");
 assert.equal(signal?.status,"candidate");
});

test("resolves Norwegian Bokmål and Nynorsk aliases to the catalogued Norwegian base profile",async()=>{
 const corpusPretraining=trainRuntime30SpecialistCorpusProfiles([
  {sourceId:"authorized-fixture-no-base",languageTag:"no",text:"Jeg leser en bok hver dag."},
 ]);
 const engine=new Runtime30LanguageDocumentSpecialistEngine({corpusPretraining});
 for(const languageTag of ["nb","nb-NO","nn","nn-NO"]){
  const result=await engine.analyze({
   text:"Jeg leser en bok hver dag.",languageTag,requestedLayers:["morphology","syntax"],
  });
  const signals=result.evidence.filter(item=>item.sourceKind==="runtime-observation" && item.provenance.includes("authorized-CC0-or-public-domain-corpus-pretraining"));
  assert.equal(signals.length,2,languageTag);
  assert.ok(signals.every(item=>item.payload.profileLanguageTag==="no"),languageTag);
  assert.ok(signals.every(item=>item.payload.profileResolution==="base-language-fallback"),languageTag);
 }
});

test("abstains when only a sibling regional profile exists for a requested variant",async()=>{
 const corpusPretraining=trainRuntime30SpecialistCorpusProfiles([
  {sourceId:"authorized-fixture-pt-pt-only",languageTag:"pt-PT",text:"A rapariga chegou cedo."},
 ]);
 const engine=new Runtime30LanguageDocumentSpecialistEngine({corpusPretraining});
 const result=await engine.analyze({
  text:"A menina chegou cedo.",languageTag:"pt-BR",requestedLayers:["morphology"],
 });
 assert.equal(result.evidence.some(item=>item.sourceKind==="runtime-observation" && item.provenance.includes("authorized-CC0-or-public-domain-corpus-pretraining")),false);
 assert.ok(result.evidence.some(item=>item.layer==="morphology"&&item.status==="unavailable"));
});
