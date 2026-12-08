import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {parseOptions,stripMarkdownFrontmatter,stripProjectGutenberg,sampleTextEvenly,splitRuntimeChunks,authorIdentityMatches,getBytes,validateApprovedLiteratureRuntime30,verifyAndAcquireGutenbergWork,summarizeRuntime30LayerEvidence,summarizeRuntimeLayerCoverage} from "../scripts/acquire-train-approved-literature-runtime30.mjs";
import {assertApprovedTestValidationSource,assertExternalTrainingDisabled,EXTERNAL_CORPUS_POLICY_ID} from "../scripts/external-corpus-policy.mjs";

test("approved corpus downloads retry transient server errors with bounded backoff",async()=>{
 let calls=0;const delays=[];
 const bytes=await getBytes("https://raw.githubusercontent.com/owner/repo/file.txt","fixture",100,{
  fetchImpl:async()=>{calls++;return calls<3?{ok:false,status:503}:{ok:true,status:200,url:"https://raw.githubusercontent.com/owner/repo/file.txt",arrayBuffer:async()=>new TextEncoder().encode("approved text").buffer};},
  sleepImpl:async milliseconds=>delays.push(milliseconds)
 });
 assert.equal(new TextDecoder().decode(bytes),"approved text");
 assert.equal(calls,3);
 assert.deepEqual(delays,[250,500]);
});

test("approved corpus downloads do not retry permanent HTTP failures",async()=>{
 let calls=0;
 await assert.rejects(()=>getBytes("https://raw.githubusercontent.com/owner/repo/file.txt","fixture",100,{
  fetchImpl:async()=>{calls++;return {ok:false,status:404};},
  sleepImpl:async()=>{throw new Error("must not sleep for a permanent 404");}
 }),{code:"SOURCE_HTTP_404"});
 assert.equal(calls,1);
});

test("Wikimedia upload uses bounded HTTPS-only fallback after Node fetch network errors",async()=>{
 let calls=0,curlCalls=0;
 const bytes=await getBytes("https://upload.wikimedia.org/wikipedia/commons/3/33/Si_Djamin_dan_si_Djohan.pdf","Indonesian scan",100,{
  fetchImpl:async()=>{calls++;throw new TypeError("fetch failed");},
  sleepImpl:async()=>{},
  wikimediaCurlImpl:async(url,max)=>{curlCalls++;assert.equal(max,100);return {bytes:new TextEncoder().encode("%PDF-1.4"),finalUrl:url};}
 });
 assert.equal(calls,8);
 assert.equal(curlCalls,1);
 assert.equal(new TextDecoder().decode(bytes),"%PDF-1.4");
});

test("Wikimedia fallback rejects redirects outside the pinned upload host",async()=>{
 await assert.rejects(()=>getBytes("https://upload.wikimedia.org/wikipedia/commons/3/33/Si_Djamin_dan_si_Djohan.pdf","Indonesian scan",100,{
  fetchImpl:async()=>{throw new TypeError("fetch failed");},
  sleepImpl:async()=>{},
  wikimediaCurlImpl:async()=>({bytes:new TextEncoder().encode("%PDF-1.4"),finalUrl:"https://example.org/scan.pdf"})
 }),{code:"SOURCE_HOST_NOT_ALLOWLISTED"});
});

test("approved corpus downloads stop after eight bounded network failures",async()=>{
 let calls=0;const delays=[];
 const error=await getBytes("https://raw.githubusercontent.com/owner/repo/file.txt","fixture",100,{
  fetchImpl:async()=>{calls++;throw new Error("temporary network outage");},
  sleepImpl:async milliseconds=>delays.push(milliseconds)
 }).then(()=>null,caught=>caught);
 assert.ok(error instanceof Error);
 assert.equal(error.code,"SOURCE_NETWORK_RETRIES_EXHAUSTED");
 assert.match(error.message,/after eight bounded attempts/u);
 assert.doesNotMatch(error.message,/five bounded attempts/u);
 assert.equal(calls,8);
 assert.deepEqual(delays,[1000,2000,4000,8000,10000,10000,10000]);
});

test("extractors strip only metadata and transport markers",()=>{
 assert.equal(stripMarkdownFrontmatter("---\ntitle: x\n---\n# Chapter\nText."),"Chapter\nText.");
 assert.equal(stripProjectGutenberg("*** START OF THE PROJECT GUTENBERG EBOOK X ***\nStory.\n*** END OF THE PROJECT GUTENBERG EBOOK X ***"),"Story.");
 assert.throws(()=>stripProjectGutenberg("no markers"),{code:"SOURCE_FORMAT_INVALID"});
});
test("sampling is bounded by Unicode code points and preserves real text only in memory",()=>{
 const value="あ🙂".repeat(5000),sample=sampleTextEvenly(value,4000);
 assert.equal(Array.from(sample).length,4000);
 assert.equal(Array.from(sampleTextEvenly(value,6000)).length,6000);
 assert.equal(sample.includes("あ"),true);
 assert.equal(sample.includes("🙂"),true);
});
test("runtime chunks preserve locale-aware sentence boundaries and exact source reconstruction",()=>{
 const first="A".repeat(7000)+". ";
 const second="B".repeat(7000)+"!";
 const english=first+second;
 const englishChunks=splitRuntimeChunks(english,"en-GB");
 assert.deepEqual(englishChunks,[first,second]);
 assert.equal(englishChunks.join(""),english);
 assert.ok(englishChunks.every(chunk=>Array.from(chunk).length<=12000));

 const cjkFirst="字".repeat(7000)+"。";
 const cjkSecond="語".repeat(7000)+"！";
 const cjk=cjkFirst+cjkSecond;
 const cjkChunks=splitRuntimeChunks(cjk,"zh-Hans");
 assert.deepEqual(cjkChunks,[cjkFirst,cjkSecond]);
 assert.equal(cjkChunks.join(""),cjk);
});

test("oversized sentences fall back to grapheme-safe Unicode chunks",()=>{
 const emoji="👩‍💻";
 const source=emoji.repeat(5000);
 const chunks=splitRuntimeChunks(source,"en");
 assert.equal(chunks.length,2);
 assert.equal(chunks.join(""),source);
 assert.ok(chunks.every(chunk=>Array.from(chunk).length<=12000));
 assert.ok(chunks.every(chunk=>Array.from(chunk).length%3===0));

 const combining="e\u0301".repeat(6500);
 const combiningChunks=splitRuntimeChunks(combining,"fr-FR");
 assert.equal(combiningChunks.join(""),combining);
 assert.ok(combiningChunks.every(chunk=>Array.from(chunk).length<=12000));
 assert.ok(combiningChunks.every(chunk=>Array.from(chunk).length%2===0));
});

test("CLI accepts only a bounded sample size and refuses model/output paths",()=>{
 assert.deepEqual(parseOptions([]),{maxCodePoints:120000});
 assert.equal(parseOptions(["--max-code-points=4000"]).maxCodePoints,4000);
 assert.throws(()=>parseOptions(["--output-dir=/tmp/out"]),{code:"INVALID_ARGUMENT"});
 assert.throws(()=>parseOptions(["--max-code-points=2000"]),{code:"INVALID_ARGUMENT"});
 assert.throws(()=>parseOptions(["--train=true"]),{code:"INVALID_ARGUMENT"});
});
test("registry has the exact 30 base languages and only allowlisted source families",async()=>{
 const registry=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));
 const expected=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
 assert.equal(EXTERNAL_CORPUS_POLICY_ID,"OWNER-CC0-PD-TRAINING-2026-12-05");
 assert.equal(registry.registryId,"RUNTIME-30-LITERATURE-TRAINING-2026-12-05");
 assert.equal(registry.policyId,EXTERNAL_CORPUS_POLICY_ID);
 assert.equal(registry.purpose,"unbounded-by-source-count statistical, private own-neural-model and specialist pretraining for RUNTIME-30 across 30 target languages, using any individually verified CC0/public-domain works in the versioned allowlist");
 assert.equal(registry.neuralTrainingPolicyId,"OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06");
 assert.equal(registry.neuralTrainingAllowed,true);
 assert.equal(registry.neuralCheckpointCreationAllowed,true);
 assert.equal(registry.neuralCheckpointPublicArtifactsAllowed,false);
 assert.equal(registry.neuralCheckpointRepositoryCommitAllowed,false);
 assert.equal(registry.trainingAllowed,true);
 assert.equal(registry.modelCreationAllowed,true);
 assert.equal(registry.derivedProfileCreationAllowed,true);
 assert.equal(registry.derivedProfileUseInRuntimeAllowed,true);
 assert.equal(registry.rawTextPersistenceAllowed,false);
 assert.equal(registry.rawTextPrintedAllowed,false);
 assert.equal(registry.rawTextUploadedAllowed,false);
 assert.equal(registry.rawTextCommittedAllowed,false);
 assert.equal(registry.productIncorporationAllowed,false);
 assert.match(registry.outputPolicy,/hashed Unicode character n-gram profile/i);
 assert.deepEqual([...new Set(registry.sources.map(source=>source.languageBase))],expected);
 assert.ok(registry.sources.length>30,"the owner allowlist must support more than one source per language");
 assert.equal(new Set(registry.sources.map(source=>source.sourceId)).size,registry.sources.length);
 assert.equal(registry.sources.filter(source=>source.languageBase==="en").length>1,true);
 const types=registry.sources.reduce((counts,source)=>(counts[source.sourceType]=(counts[source.sourceType]??0)+1,counts),{});
 assert.deepEqual(types,{"cc0-repository-file":102,"common-voice-sentence-collector":31,"project-gutenberg":10,"commons-public-domain-scan":1});
 for(const source of registry.sources)assert.equal(assertApprovedTestValidationSource(source),true,source.languageBase);
});
test("unlisted, CC-BY, unpinned and generic external-training operations are rejected",()=>{
 assert.throws(()=>assertApprovedTestValidationSource({sourceId:"tatoeba",languageBase:"en",sourceType:"tatoeba"}),{code:"SOURCE_NOT_ALLOWLISTED"});
 const base={sourceId:"x",languageBase:"en",sourceType:"cc0-repository-file",collectionLicense:"CC0-1.0",workLicense:"Public domain in the United States",publicDomainVerified:true,sourceRepo:"tideswellgroup/multilingual-classics-markdown",sourceCommit:"9b46e42725b2a7409d057eed93498682a3801099",path:"books/en/x.md",licenseProofUrl:"https://example.invalid/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md"};
 assert.throws(()=>assertApprovedTestValidationSource({...base,collectionLicense:"CC-BY-SA"}),{code:"SOURCE_LICENSE_DENIED"});
 assert.throws(()=>assertApprovedTestValidationSource({...base,sourceCommit:"main"}),{code:"SOURCE_NOT_ALLOWLISTED"});
 assert.throws(()=>assertExternalTrainingDisabled("train character n-gram profiles"),{code:"EXTERNAL_TRAINING_DISABLED"});
});
test("new Portuguese Gutenberg work is rights-checked and acquired without returning or persisting source text",async()=>{
 const rights="<html><title>A escrava Isaura : romance</title><p>Bernardo Guimarães</p><p>Portuguese</p><p>Public domain in the USA</p></html>";
 const body="*** START OF THE PROJECT GUTENBERG EBOOK A ESCRAVA ISAURA ***\\n"+("Texto público de teste. ".repeat(300))+"\\n*** END OF THE PROJECT GUTENBERG EBOOK A ESCRAVA ISAURA ***";
 const payloads=[rights,body];
 let calls=0;
 const fetchImpl=async()=>{
  const value=payloads[calls++];
  if(value===undefined)throw new Error("Unexpected extra fetch.");
  return new Response(value,{status:200,headers:{"content-type":"text/plain; charset=utf-8"}});
 };
 const report=await verifyAndAcquireGutenbergWork("project-gutenberg-pt-a-escrava-isaura-74475",{fetchImpl,sleepImpl:async()=>{}});
 assert.equal(calls,2);
 assert.equal(report.languageBase,"pt");
 assert.equal(report.ebookId,74475);
 assert.equal(report.workLicense,"Public domain in the USA");
 assert.equal(report.rightsPageVerified,true);
 assert.equal(report.gutenbergStartEndMarkersVerified,true);
 assert.ok(report.textCodePoints>=4000);
 assert.match(report.rawSha256,/^[a-f0-9]{64}$/u);
 assert.match(report.textSha256,/^[a-f0-9]{64}$/u);
 assert.equal(report.rawTextReturned,false);
 assert.equal(report.rawTextPersisted,false);
 assert.equal(Object.hasOwn(report,"text"),false);
});

test("Project Gutenberg author evidence accepts bibliography order but rejects false initial matches",()=>{
 assert.equal(authorIdentityMatches("Caragiale, I. L. (Ion Luca), 1852-1912","Ion Luca Caragiale"),true);
 assert.equal(authorIdentityMatches("Hjortø, Knud, 1869-1931","Knud Hjortø"),true);
 assert.equal(authorIdentityMatches("Verne, Jules, 1828-1905","Jules Verne"),true);
 assert.equal(authorIdentityMatches("Cervantes Saavedra, Miguel de, 1547-1616","Miguel de Cervantes Saavedra"),true);
 assert.equal(authorIdentityMatches("Assis, Machado de, 1839-1908","Machado de Assis"),true);
 assert.equal(authorIdentityMatches("Dante Alighieri, 1265-1321","Dante Alighieri"),true);
 assert.equal(authorIdentityMatches("Multatuli, 1820-1887","Multatuli"),true);
 assert.equal(authorIdentityMatches("Guimarães, Bernardo, 1825-1884","Bernardo Guimarães"),true);
 assert.equal(authorIdentityMatches("Slavici, Ioan, 1848-1925","Ioan Slavici"),true);
 assert.equal(authorIdentityMatches("Wergeland, Henrik Arnold, 1808-1845","Henrik Arnold Wergeland"),true);
 assert.equal(authorIdentityMatches("Montgomery, Lucy Maud, 1874-1942","L. M. Montgomery"),true);
 assert.equal(authorIdentityMatches("Knud Hansen, 1869-1931","Knud Hjortø"),false);
 assert.equal(authorIdentityMatches("Adam","A. A."),false);
 assert.equal(authorIdentityMatches("","Ion Luca Caragiale"),false);
});

test("real-text layer report distinguishes absent reviewed resources from executed coverage",()=>{
 const evidence=summarizeRuntime30LayerEvidence(null);
 assert.equal(evidence.morphosyntax.status,"not-executed-no-reviewed-resource");
 assert.equal(evidence.contextualMeaning.status,"not-executed-no-reviewed-resource");
 assert.equal(evidence.grammaticalSemanticRelations.status,"not-executed-no-reviewed-resource");
 assert.equal(evidence.ambiguityIdiomsPragmaticsCulturalNuance.status,"not-executed-no-reviewed-resource");
 assert.equal(evidence.ambiguityIdiomsPragmaticsCulturalNuance.culturalNotes.status,"not-executed-no-reviewed-resource");
 assert.equal(evidence.independentHumanValidation.status,"not-performed-in-this-runtime-test");
});

test("layer report preserves partial states and counts cultural notes without exposing text",()=>{
 const evidence=summarizeRuntime30LayerEvidence({
  morphologyProfiles:[{analysis:{status:"complete"}}],
  syntaxProfiles:[{analysis:{status:"partial"}}],
  grammaticalRelationProfiles:[],
  semanticContextProfiles:[{analysis:{status:"unavailable"}}],
  semanticRelationProfiles:[{analysis:{status:"complete"}}],
  interpretationProfiles:[{analysis:{status:"partial"}}],
  pragmaticsProfiles:[{analysis:{status:"complete",occurrences:[{candidates:[{culturalNote:"Regional note."},{interpretation:"no note"}]}]}}]
 });
 assert.equal(evidence.morphosyntax.status,"partial");
 assert.equal(evidence.contextualMeaning.status,"unavailable");
 assert.equal(evidence.grammaticalSemanticRelations.status,"partial");
 assert.equal(evidence.ambiguityIdiomsPragmaticsCulturalNuance.status,"partial");
 assert.equal(evidence.ambiguityIdiomsPragmaticsCulturalNuance.culturalNotes.status,"cultural-note-present-in-reviewed-resource");
 assert.equal(evidence.ambiguityIdiomsPragmaticsCulturalNuance.culturalNotes.candidateCount,1);
 assert.equal(JSON.stringify(evidence).includes("Regional note."),false);
});

test("component coverage separates all RUNTIME-30 linguistic fronts by status",()=>{
 const notExecuted="not-executed-no-reviewed-resource";
 const coverage=summarizeRuntimeLayerCoverage([
  {languageBase:"en",layersByChunk:[{
   morphosyntax:{status:"partial",components:{morphology:"complete",syntax:"partial",grammaticalRelations:"complete"}},
   contextualMeaning:{status:"complete"},
   grammaticalSemanticRelations:{status:"partial",components:{grammaticalRelations:"complete",semanticRelations:"partial"}},
   ambiguityIdiomsPragmaticsCulturalNuance:{status:"partial",components:{ambiguityReconciliation:"complete",idiomsAndPragmatics:"partial"},culturalNotes:{status:"no-note-in-observed-candidates"}}
  }]},
  {languageBase:"es",layersByChunk:[{
   morphosyntax:{status:notExecuted,components:{morphology:notExecuted,syntax:notExecuted,grammaticalRelations:notExecuted}},
   contextualMeaning:{status:notExecuted},
   grammaticalSemanticRelations:{status:notExecuted,components:{grammaticalRelations:notExecuted,semanticRelations:notExecuted}},
   ambiguityIdiomsPragmaticsCulturalNuance:{status:notExecuted,components:{ambiguityReconciliation:notExecuted,idiomsAndPragmatics:notExecuted},culturalNotes:{status:notExecuted}}
  }]}
 ]);
 assert.equal(coverage.componentCoverage.morphology.executedLanguages,1);
 assert.equal(coverage.componentCoverage.morphology.notExecutedLanguages,1);
 assert.deepEqual(coverage.componentCoverage.morphology.statusCounts,{complete:1,[notExecuted]:1});
 assert.equal(coverage.componentCoverage.syntax.statusCounts.partial,1);
 assert.equal(coverage.componentCoverage.contextualMeaning.statusCounts.complete,1);
 assert.equal(coverage.componentCoverage.semanticRelations.statusCounts.partial,1);
 assert.equal(coverage.componentCoverage.ambiguityReconciliation.statusCounts.complete,1);
 assert.equal(coverage.componentCoverage.idiomsAndPragmatics.statusCounts.partial,1);
 assert.equal(coverage.componentCoverage.culturalNotes.statusCounts["no-note-in-observed-candidates"],1);
 assert.equal(coverage.componentCoverage.culturalNotes.executedLanguages,1);
});


test("cultural-note inspection is counted as executed even when no note is found",()=>{
 const coverage=summarizeRuntimeLayerCoverage([
  {languageBase:"en",layersByChunk:[{
   morphosyntax:{status:"not-executed-no-reviewed-resource",components:{morphology:"not-executed-no-reviewed-resource",syntax:"not-executed-no-reviewed-resource",grammaticalRelations:"not-executed-no-reviewed-resource"}},
   contextualMeaning:{status:"not-executed-no-reviewed-resource"},
   grammaticalSemanticRelations:{status:"not-executed-no-reviewed-resource",components:{grammaticalRelations:"not-executed-no-reviewed-resource",semanticRelations:"not-executed-no-reviewed-resource"}},
   ambiguityIdiomsPragmaticsCulturalNuance:{status:"partial",components:{ambiguityReconciliation:"not-executed-no-reviewed-resource",idiomsAndPragmatics:"partial"},culturalNotes:{status:"cultural-note-present-in-reviewed-resource"}}
  }]}
 ]);
 assert.equal(coverage.componentCoverage.culturalNotes.executedLanguages,1);
 assert.equal(coverage.componentCoverage.culturalNotes.statusCounts["cultural-note-present-in-reviewed-resource"],1);
});

test("unknown or malformed layer states never inflate executed coverage",()=>{
 const unknown=summarizeRuntimeLayerCoverage([
  {languageBase:"en",layersByChunk:[{
   morphosyntax:{status:"partial",components:{morphology:"missing-status",syntax:"not-executed-no-reviewed-resource",grammaticalRelations:"not-executed-no-reviewed-resource"}},
   contextualMeaning:{status:"not-executed-no-reviewed-resource"},
   grammaticalSemanticRelations:{status:"not-executed-no-reviewed-resource"},
   ambiguityIdiomsPragmaticsCulturalNuance:{status:"not-executed-no-reviewed-resource",culturalNotes:{status:"not-executed-no-reviewed-resource"}}
  }]}
 ]);
 const morphology=unknown.componentCoverage.morphology;
 assert.equal(morphology.executedLanguages,0);
 assert.equal(morphology.unknownLanguages,1);
 assert.equal(morphology.notExecutedLanguages,0);
 assert.equal(morphology.statusCounts["missing-status"],1);
 const syntax=unknown.componentCoverage.syntax;
 assert.equal(syntax.executedLanguages,0);
 assert.equal(syntax.notExecutedLanguages,1);
 assert.equal(syntax.unknownLanguages,0);
});

test("transient HTTP 5xx source failures are quarantined without dropping 30-language coverage",async()=>{
 const registry=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));
 const skipped=registry.sources.find(source=>source.languageBase==="en");
 const progress=[];
 const report=await validateApprovedLiteratureRuntime30({maxCodePoints:8000},{
  registry,cc0Proof:{manifest:{books:[]}},onProgress:event=>progress.push(event),
  acquireImpl:async source=>{
   if(source.sourceId===skipped.sourceId)throw Object.assign(new Error("upstream unavailable"),{code:"SOURCE_HTTP_504"});
   const text=("Approved sample "+source.languageBase+" — 真实文本🙂. ").repeat(1200);
   return {text,rawSha256:"a".repeat(64),textSha256:"b".repeat(64),rawBytes:1234,license:source.collectionLicense??source.workLicense,sourceUrl:"https://example.invalid/test",proofUrl:"https://example.invalid/rights",ocr:null};
  },
  runtimeImpl:(_languageBase,chunk)=>({status:"partial",reconstructionExact:true,codePointsSubmitted:Array.from(chunk).length})
 });
 assert.equal(report.languagesRuntimeValidated,30);
 assert.equal(report.worksAcquired,registry.sources.length-1);
 assert.equal(report.sources.length,registry.sources.length-1);
 assert.deepEqual(report.sourceFailures,[{sourceId:skipped.sourceId,languageBase:"en",errorCode:"SOURCE_HTTP_504"}]);
 assert.equal(report.runtime.length,30);
 assert.ok(report.runtime.find(row=>row.languageBase==="en").sourceCount>0);
 assert.equal(progress.filter(event=>event.event==="source-acquisition-or-validation-failed").length,1);
});

test("real-text validation exercises every allowlisted language without training or persistence",async()=>{
 const registry=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));
 const sourceTextByLanguage=new Map();
 let activeAcquisitions=0,maxObservedAcquisitions=0;
 const progressEvents=[];
 const report=await validateApprovedLiteratureRuntime30({maxCodePoints:16000},{
  registry,cc0Proof:{manifest:{books:[]}},
  onProgress:event=>progressEvents.push(event),
  acquireImpl:async source=>{
   activeAcquisitions++;
   maxObservedAcquisitions=Math.max(maxObservedAcquisitions,activeAcquisitions);
   await new Promise(resolve=>setTimeout(resolve,2));
   const text=("Runtime check for "+source.languageBase+" — 真实文本🙂. ").repeat(1500);
   sourceTextByLanguage.set(source.languageBase,text);
   activeAcquisitions--;
   return {text,rawSha256:"a".repeat(64),textSha256:"b".repeat(64),rawBytes:1234,license:source.collectionLicense??source.workLicense,sourceUrl:"https://example.invalid/test",proofUrl:"https://example.invalid/rights",ocr:null};
  },
  runtimeImpl:(languageBase,chunk)=>({status:"partial",reconstructionExact:true,codePointsSubmitted:Array.from(chunk).length})
 });
 assert.equal(maxObservedAcquisitions,4,"source acquisition must use the bounded four-worker default");
 assert.equal(report.maxConcurrentSources,4);
 assert.equal(report.languagesWithTemporaryText,30);
 assert.equal(report.languagesRuntimeValidated,30);
 assert.equal(report.trainingPerformed,false);
 assert.equal(report.externalModelCreated,false);
 assert.equal(report.derivedProfileCreated,false);
 assert.equal(report.productIncorporation,false);
 assert.equal(report.independentGoldValidation,false);
 assert.equal(report.independentHumanReview,false);
 assert.equal(report.rawTextPersisted,false);
 assert.equal(report.rawTextPrinted,false);
 assert.equal(report.rawTextUploaded,false);
 assert.equal(report.sources.length,registry.sources.length);
 assert.equal(report.authorizedSourceCount,registry.sources.length);
 assert.equal(report.worksAcquired,registry.sources.length);
 assert.equal(progressEvents.filter(event=>event.event==="source-acquisition-started").length,registry.sources.length);
 assert.equal(progressEvents.filter(event=>event.event==="source-acquisition-completed").length,registry.sources.length);
 assert.equal(progressEvents.filter(event=>event.event==="source-runtime-validation-completed").length,registry.sources.length);
 assert.equal(progressEvents.every(event=>!Object.hasOwn(event,"text")&&!Object.hasOwn(event,"sample")),true);
 assert.equal(report.runtime.length,30);
 assert.ok(report.totalRuntimeSegmentsTested>=30);
 assert.equal(report.schemaVersion,"runtime30-real-text-validation-report/1.2.0");
 assert.ok(report.runtime.every(row=>row.layersByChunk.every(chunk=>chunk.morphosyntax.status==="not-executed-no-reviewed-resource")));
 assert.equal(report.layerCoverage.morphosyntax.executedLanguages,0);
 assert.equal(report.layerCoverage.contextualMeaning.executedLanguages,0);
 assert.equal(report.layerCoverage.grammaticalSemanticRelations.executedLanguages,0);
 assert.equal(report.layerCoverage.ambiguityIdiomsPragmaticsCulturalNuance.executedLanguages,0);
 for(const component of ["morphology","syntax","grammaticalRelations","contextualMeaning","semanticRelations","ambiguityReconciliation","idiomsAndPragmatics","culturalNotes"]){
  assert.equal(report.layerCoverage.componentCoverage[component].executedLanguages,0,component);
  assert.equal(report.layerCoverage.componentCoverage[component].notExecutedLanguages,30,component);
 }
 assert.equal(Object.hasOwn(report,"model"),false);
 assert.equal(Object.hasOwn(report,"profile"),false);
 assert.equal(JSON.stringify(report).includes("Runtime check for"),false);
});

test("runtime validation aggregates multiple individually allowlisted works under one language",async()=>{
 const base=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));
 const first=base.sources.find(source=>source.sourceType==="cc0-repository-file"&&source.languageBase==="en");
 const second={...first,sourceId:"mcm-test-second-en-work",title:"Second approved test work",path:"books/en-test/second-work.md"};
 const registry={...base,sources:[...base.sources,second]};
 const report=await validateApprovedLiteratureRuntime30({maxCodePoints:8000},{
  registry,cc0Proof:{manifest:{books:[]}},
  acquireImpl:async source=>{
   const text=("Distinct work "+source.sourceId+" — real text 🙂. ").repeat(500);
   return {text,rawSha256:"a".repeat(64),textSha256:"b".repeat(64),rawBytes:1234,license:source.collectionLicense,sourceUrl:"https://example.invalid/"+source.sourceId,proofUrl:"https://example.invalid/rights",ocr:null};
  },
  runtimeImpl:(_languageBase,chunk)=>({status:"partial",reconstructionExact:true,codePointsSubmitted:Array.from(chunk).length})
 });
 assert.equal(report.authorizedSourceCount,registry.sources.length);
 assert.equal(report.worksAcquired,registry.sources.length);
 assert.equal(report.languagesWithTemporaryText,30);
 assert.equal(report.languagesRuntimeValidated,30);
 assert.equal(report.sources.length,registry.sources.length);
 assert.equal(report.runtime.length,30);
 assert.equal(report.runtime.find(row=>row.languageBase==="en").sourceCount,base.sources.filter(source=>source.languageBase==="en").length+1);
 assert.equal(report.runtime.find(row=>row.languageBase==="en").sourceIds.length,base.sources.filter(source=>source.languageBase==="en").length+1);
});

test("evenly distributed sampling never duplicates overlapping source windows",()=>{
 const value=Array.from({length:5000},(_,index)=>String.fromCodePoint(0x1000+index)).join("");
 const sample=sampleTextEvenly(value,4000);
 const selected=sample.replace(/\n/gu,"");
 assert.equal(Array.from(selected).length,3993);
 assert.equal(new Set(Array.from(selected)).size,3993);
 assert.equal(selected.startsWith(value.slice(0,500)),true);
 assert.equal(selected.endsWith(value.slice(-499)),true);
});

test("short works are accepted when their combined language sample reaches the minimum",async()=>{
 const base=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));
 const english=base.sources.find(source=>source.sourceType==="cc0-repository-file"&&source.languageBase==="en");
 assert.ok(english,"fixture must clone a source from the pinned CC0 literary family");
 const secondEnglish={...english,sourceId:"mcm-test-second-short-en-work",title:"Second short approved English work",path:"books/en-test/second-short-work.md"};
 const registry={...base,sources:[...base.sources.filter(source=>source.languageBase!=="en"),english,secondEnglish]};
 const acquiredLengths=new Map();
 const report=await validateApprovedLiteratureRuntime30({maxCodePoints:120000},{
  registry,cc0Proof:{manifest:{books:[]}},
  acquireImpl:async source=>{
   const points=source.languageBase==="en"?3000:4000;
   const text=Array.from(("Text "+source.languageBase+" — 真实🙂. ").repeat(points)).slice(0,points).join("");
   acquiredLengths.set(source.sourceId,Array.from(text).length);
   return {text,rawSha256:"a".repeat(64),textSha256:"b".repeat(64),rawBytes:1234,license:source.collectionLicense??source.workLicense,sourceUrl:"https://example.invalid/test",proofUrl:"https://example.invalid/rights",ocr:null};
  },
  runtimeImpl:(_languageBase,chunk)=>({status:"partial",reconstructionExact:true,codePointsSubmitted:Array.from(chunk).length})
 });
 assert.equal(acquiredLengths.get(english.sourceId),3000);
 assert.equal(acquiredLengths.get(secondEnglish.sourceId),3000);
 assert.equal(report.languagesRuntimeValidated,30);
 assert.equal(report.runtime.find(row=>row.languageBase==="en").codePointsTested>=4000,true);
});

test("combined text below the language minimum is rejected after all short works are acquired",async()=>{
 const base=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));
 const english=base.sources.find(source=>source.sourceType==="cc0-repository-file"&&source.languageBase==="en");
 assert.ok(english,"fixture must clone a source from the pinned CC0 literary family");
 const secondEnglish={...english,sourceId:"mcm-test-second-insufficient-en-work",title:"Second insufficient English work",path:"books/en-test/second-insufficient-work.md"};
 const registry={...base,sources:[...base.sources.filter(source=>source.languageBase!=="en"),english,secondEnglish]};
 await assert.rejects(()=>validateApprovedLiteratureRuntime30({maxCodePoints:120000},{
  registry,cc0Proof:{manifest:{books:[]}},
  acquireImpl:async source=>{
   const points=source.languageBase==="en"?1000:4000;
   const text=Array.from(("Short "+source.languageBase+" 🙂. ").repeat(points)).slice(0,points).join("");
   return {text,rawSha256:"a".repeat(64),textSha256:"b".repeat(64),rawBytes:1234,license:source.collectionLicense??source.workLicense,sourceUrl:"https://example.invalid/test",proofUrl:"https://example.invalid/rights",ocr:null};
  },
  runtimeImpl:(_languageBase,chunk)=>({status:"partial",reconstructionExact:true,codePointsSubmitted:Array.from(chunk).length})
 }),{code:"LANGUAGE_TEXT_TOO_SHORT"});
});
