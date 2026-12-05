import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {parseOptions,stripMarkdownFrontmatter,stripProjectGutenberg,sampleTextEvenly,splitTrainingHoldout,authorIdentityMatches} from "../scripts/acquire-train-approved-literature-runtime30.mjs";
import {assertLicensedTrainingSource,EXTERNAL_CORPUS_POLICY_ID} from "../scripts/external-corpus-policy.mjs";
test("extractors strip only metadata and transport markers",()=>{assert.equal(stripMarkdownFrontmatter("---\ntitle: x\n---\n# Chapter\nText."),"Chapter\nText.");assert.equal(stripProjectGutenberg("*** START OF THE PROJECT GUTENBERG EBOOK X ***\nStory.\n*** END OF THE PROJECT GUTENBERG EBOOK X ***"),"Story.");assert.throws(()=>stripProjectGutenberg("no markers"),{code:"SOURCE_FORMAT_INVALID"});});
test("sample and holdout are bounded by Unicode code points",()=>{const s=sampleTextEvenly("abcdefghij".repeat(4000),4000);assert.ok(Array.from(s).length<=4000);assert.equal(Array.from(s).length,3999);const x=splitTrainingHoldout(s);assert.equal(x.totalCodePoints,3999);assert.equal(x.trainingCodePoints,3199);assert.equal(x.holdoutCodePoints,800);});
test("CLI requires private output and valid point count",()=>{assert.throws(()=>parseOptions([]),{code:"INVALID_ARGUMENT"});assert.equal(parseOptions(["--output-dir=/tmp/out","--max-code-points=4000"]).maxCodePoints,4000);assert.throws(()=>parseOptions(["--output-dir=/tmp/out","--max-code-points=2000"]),{code:"INVALID_ARGUMENT"});});
test("registry has exactly the 30 required languages and allowed source families",async()=>{const r=JSON.parse(await readFile(new URL("../data/external-corpus/authorized-literature-sources-v1.json",import.meta.url),"utf8"));const expected=["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];assert.equal(EXTERNAL_CORPUS_POLICY_ID,"OWNER-CC0-PD-VERIFIED-TRAINING-2026-12-05");assert.equal(r.policyId,EXTERNAL_CORPUS_POLICY_ID);assert.deepEqual(r.sources.map(x=>x.languageBase),expected);assert.equal(new Set(r.sources.map(x=>x.sourceId)).size,30);const t=r.sources.reduce((m,x)=>(m[x.sourceType]=(m[x.sourceType]??0)+1,m),{});assert.deepEqual(t,{"cc0-repository-file":27,"project-gutenberg":2,"commons-public-domain-scan":1});for(const s of r.sources)assert.equal(assertLicensedTrainingSource(s),true,s.languageBase);});
test("unlisted, CC-BY and unpinned sources are rejected",()=>{assert.throws(()=>assertLicensedTrainingSource({sourceId:"tatoeba",languageBase:"en",sourceType:"tatoeba"}),{code:"SOURCE_NOT_ALLOWLISTED"});const b={sourceId:"x",languageBase:"en",sourceType:"cc0-repository-file",collectionLicense:"CC0-1.0",workLicense:"Public domain in the United States",publicDomainVerified:true,sourceRepo:"tideswellgroup/multilingual-classics-markdown",sourceCommit:"9b46e42725b2a7409d057eed93498682a3801099",path:"books/en/x.md",licenseProofUrl:"https://example.invalid/9b46e42725b2a7409d057eed93498682a3801099/LICENSE-CONTENT.md"};assert.throws(()=>assertLicensedTrainingSource({...b,collectionLicense:"CC-BY-SA"}),{code:"SOURCE_LICENSE_DENIED"});assert.throws(()=>assertLicensedTrainingSource({...b,sourceCommit:"main"}),{code:"SOURCE_NOT_ALLOWLISTED"});});

test("Project Gutenberg author evidence accepts catalog name order and initials but rejects mismatches",()=>{
 assert.equal(authorIdentityMatches("Caragiale, I. L. (Ion Luca), 1852-1912","Ion Luca Caragiale"),true);
 assert.equal(authorIdentityMatches("Hjortø, Knud, 1869-1931","Knud Hjortø"),true);
 assert.equal(authorIdentityMatches("Montgomery, Lucy Maud, 1874-1942","L. M. Montgomery"),true);
 assert.equal(authorIdentityMatches("Knud Hansen, 1869-1931","Knud Hjortø"),false);
 assert.equal(authorIdentityMatches("Caragiale, I. L. (Ion Luca)","Ion Luca Caragiale"),true);
 assert.equal(authorIdentityMatches("","Ion Luca Caragiale"),false);
});

test("Project Gutenberg author initials must map to distinct observed name tokens",()=>{
 assert.equal(authorIdentityMatches("Adam","A. A."),false);
 assert.equal(authorIdentityMatches("Montgomery, Lucy Maud, 1874-1942","L. M. Montgomery"),true);
});
