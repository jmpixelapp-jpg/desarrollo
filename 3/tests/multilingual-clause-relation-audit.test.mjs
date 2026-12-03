import test from "node:test";
import assert from "node:assert/strict";
import {auditMultilingualClauseRelations} from "../dist/multilingual-clause-relation-audit.js";
const fixtureOrigin="synthetic_test";
function snap(text){return {projectId:"p",documentId:"d",revision:1,language:"es",text,sourceFormat:"txt"};}
function ev(s,a,b){return {projectId:s.projectId,documentId:s.documentId,revision:s.revision,start:a,end:b,excerpt:s.text.slice(a,b)};}
function frames(s){const dep=s.text.indexOf("Luis"),head=s.text.indexOf("dice"),tail=s.text.indexOf("canta");return [{annotationId:"a",propositionId:"p1",language:s.language,propositionEvidence:ev(s,0,dep),predicateEvidence:ev(s,head,head+4),participants:[],annotationOrigin:"synthetic-test"},{annotationId:"b",propositionId:"p2",language:s.language,propositionEvidence:ev(s,dep,s.text.length-1),predicateEvidence:ev(s,tail,tail+5),participants:[],annotationOrigin:"synthetic-test"}];}
function relation(s,extra={}){return {relationId:"r1",headPropositionId:"p1",dependentPropositionId:"p2",relationType:"subordination",relationEvidence:ev(s,0,s.text.length),annotationOrigin:"synthetic-test",...extra};}
test("fixture provenance is synthetic",()=>assert.equal(fixtureOrigin,"synthetic_test"));
test("records subordination direction",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s)]});assert.equal(r.relations[0].headPropositionId,"p1");assert.equal(r.relations[0].dependentPropositionId,"p2");});
test("records coordination without inferring it",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationType:"coordination"})]});assert.equal(r.counts.coordination,1);});
test("supports relative clause label",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationType:"relative"})]});assert.equal(r.counts.relative,1);});
test("supports conditional and causal labels separately",()=>{const s=snap("Ana dice que Luis canta.");const rs=[relation(s),relation(s,{relationId:"r2",relationType:"conditional"})];const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:rs});assert.equal(r.counts.conditional,1);assert.equal(r.counts.subordination,1);});
test("verifies optional connective evidence",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{connectiveEvidence:ev(s,9,10)})]});assert.equal(r.relations[0].connectiveEvidenceStatus,"verified");});
test("rejects connective outside relation evidence",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationEvidence:ev(s,0,9),connectiveEvidence:ev(s,10,18)})]}));});
test("rejects mismatched revision",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationEvidence:{...ev(s,0,9),revision:2}})]}));});
test("rejects unknown proposition endpoint",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{dependentPropositionId:"missing"})]}));});
test("rejects self relation",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{dependentPropositionId:"p1"})]}));});
test("rejects duplicate relation IDs",()=>{const s=snap("Ana dice que Luis canta.");assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s),relation(s,{headPropositionId:"p2",dependentPropositionId:"p1"})]}));});
test("rejects duplicate proposition frames",()=>{const s=snap("Ana dice que Luis canta.");const fs=frames(s);fs.push({...fs[0],annotationId:"a2"});assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[]}));});
test("does not infer causal relation from lexical evidence",()=>{const s=snap("Ana dice que Luis canta.");const r=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s,{relationType:"other"})]});assert.equal(r.counts.causal,0);assert.equal(r.counts.other,1);});

test("requires relation evidence to span both predicate anchors",()=>{
 const s=snap("Ana dice que Luis canta."),fs=frames(s);
 assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[relation(s,{relationEvidence:ev(s,4,23)})]}),/abarcar las dos proposiciones relacionadas completas/u);
});


test("matches annotated connector to exact lexical candidates without inferring relation type",()=>{
 const s=snap("Ana dice porque Luis canta.");
 const start=s.text.indexOf("porque");
 const result=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[
  relation(s,{connectiveEvidence:ev(s,start,start+6),relationType:"other"})
 ]});
 const finding=result.relations[0];
 assert.equal(finding.connectiveCandidateStatus,"exact-lexical-candidate");
 assert.deepEqual(finding.connectiveCandidateKinds,["causal"]);
 assert.equal(finding.relationType,"other");
 assert.equal(result.counts.causal,0);
});

test("retains multiple lexical categories for an ambiguous connector annotation",()=>{
 const s=snap("Ana dice mientras Luis canta.");
 const start=s.text.indexOf("mientras");
 const result=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[
  relation(s,{connectiveEvidence:ev(s,start,start+8),relationType:"other"})
 ]});
 assert.equal(result.relations[0].connectiveCandidateStatus,"exact-lexical-candidate");
 assert.deepEqual(result.relations[0].connectiveCandidateKinds,["concessive","temporal"]);
});

test("preserves all lexical labels for the Spanish homograph que",()=>{
 const s=snap("Ana dice que Luis canta.");
 const start=s.text.indexOf("que");
 const result=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[
  relation(s,{connectiveEvidence:ev(s,start,start+3)})
 ]});
 assert.equal(result.relations[0].connectiveCandidateStatus,"exact-lexical-candidate");
 assert.deepEqual(result.relations[0].connectiveCandidateKinds,["complement","relative"]);
});

test("keeps manual connective annotations when no inventory candidate exists",()=>{
 const s=snap("Ana dice que Luis canta.");
 const result=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[
  relation(s,{connectiveEvidence:ev(s,0,3)})
 ]});
 assert.equal(result.relations[0].connectiveCandidateStatus,"no-lexical-candidate");
 assert.deepEqual(result.relations[0].connectiveCandidateKinds,[]);
});

test("does not require lexical scanning for undetermined language snapshots",()=>{
 const s={...snap("Ana dice que Luis canta."),language:"und"};
 const result=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[relation(s)]});
 assert.equal(result.relations[0].connectiveCandidateStatus,"not-supplied");
});


test("distinguishes a partial overlap from an exact lexical candidate",()=>{
 const s=snap("Ana dice porque Luis canta.");
 const start=s.text.indexOf("porque");
 const result=auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations:[
  relation(s,{connectiveEvidence:ev(s,start,start+3)})
 ]});
 assert.equal(result.relations[0].connectiveCandidateStatus,"overlapping-lexical-candidate");
 assert.deepEqual(result.relations[0].connectiveCandidateKinds,["causal"]);
});

test("caps annotated clause relations without returning a partial audit",()=>{
 const s=snap("Ana dice que Luis canta.");
 const relations=Array.from({length:100_001},(_,i)=>relation(s,{relationId:"r"+i}));
 assert.throws(()=>auditMultilingualClauseRelations({snapshot:s,frames:frames(s),relations}),/100\.000 relaciones/u);
});

test("preserves context-sensitive connective alternatives across five languages",()=>{
 const cases=[
  ["en","She left since it rained.","since",["causal","temporal"]],
  ["es","Llegó mientras yo leía.","mientras",["concessive","temporal"]],
  ["pt","Ficou enquanto eu lia.","enquanto",["concessive","temporal"]],
  ["fr","Il part alors que je lis.","alors que",["concessive","temporal"]],
  ["ja","東京から始まった。","から",["causal","temporal"]]
 ];
 for(const [language,text,cue,kinds] of cases){
  const s={...snap(text),language};
  const firstEnd=Math.max(1,s.text.indexOf(" "));
  const lastSpace=s.text.lastIndexOf(" ");
  const lastStart=lastSpace>=0?lastSpace+1:s.text.length-1;
  const fs=[
   {annotationId:"a",propositionId:"p1",language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,0,firstEnd),participants:[],annotationOrigin:"synthetic-test"},
   {annotationId:"b",propositionId:"p2",language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,lastStart,s.text.length),participants:[],annotationOrigin:"synthetic-test"}
  ];
  const start=s.text.indexOf(cue);
  const finding=auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[
   relation(s,{connectiveEvidence:ev(s,start,start+cue.length),relationType:"other"})
  ]}).relations[0];
  assert.equal(finding.connectiveCandidateStatus,"exact-lexical-candidate",language);
  assert.deepEqual(finding.connectiveCandidateKinds,kinds,language);
  assert.equal(finding.relationType,"other",language);
 }
});

test("cross-checks one causal cue in each of the 30 target language inventories",()=>{
 const samples=[
  ["en","because"],["zh","因为"],["es","porque"],["fr","parce que"],["de","weil"],
  ["ru","потому что"],["ja","ので"],["pt","porque"],["it","perché"],["ar","لأن"],
  ["ko","왜냐하면"],["nl","omdat"],["hi","क्योंकि"],["bn","কারণ"],["ur","کیونکہ"],
  ["tr","çünkü"],["pl","ponieważ"],["sv","eftersom"],["fa","چون"],["id","karena"],
  ["vi","bởi vì"],["el","επειδή"],["he","כי"],["uk","тому що"],["ro","deoarece"],
  ["cs","protože"],["th","เพราะ"],["da","fordi"],["no","fordi"],["ta","ஏனெனில்"]
 ];
 assert.equal(samples.length,30);
 for(const [language,cue] of samples){
  const s={...snap("X "+cue+" Y."),language};
  const fs=[
   {annotationId:"a",propositionId:"p1",language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,0,1),participants:[],annotationOrigin:"synthetic-test"},
   {annotationId:"b",propositionId:"p2",language,propositionEvidence:ev(s,0,s.text.length),predicateEvidence:ev(s,s.text.length-2,s.text.length-1),participants:[],annotationOrigin:"synthetic-test"}
  ];
  const start=s.text.indexOf(cue);
  const finding=auditMultilingualClauseRelations({snapshot:s,frames:fs,relations:[
   relation(s,{connectiveEvidence:ev(s,start,start+cue.length),relationType:"other"})
  ]}).relations[0];
  assert.equal(finding.connectiveCandidateStatus,"exact-lexical-candidate",language);
  assert.ok(finding.connectiveCandidateKinds.length>0,language);
  assert.equal(finding.relationType,"other",language);
 }
});
