import test from "node:test";
import assert from "node:assert/strict";
import { understandMultilingualProject } from "../dist/multilingual-project-understanding.js";

const snap=(documentId,text,language="es",revision=1)=>({
 projectId:"project-a",documentId,revision,language,text,sourceFormat:"txt"
});
const ev=(s,start,end)=>({
 projectId:s.projectId,documentId:s.documentId,revision:s.revision,
 start,end,excerpt:s.text.slice(start,end)
});

test("runs complete document analysis and cross-document character recurrence without merging offsets",()=>{
 const a=snap("chapter-1","Ana llegó.","es",1);
 const b=snap("chapter-2","Ana volvió.","es",2);
 const report=understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,entityMentions:[{entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:ev(a,0,3)}]},
  {snapshot:b,entityMentions:[{entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:ev(b,0,3)}]}
 ]});
 assert.equal(report.counts.documents,2);
 assert.equal(report.counts.languages,1);
 assert.equal(report.counts.recurringCharacters,1);
 assert.equal(report.continuity.recurringCharacters[0].documentCount,2);
 assert.deepEqual(report.continuity.recurringCharacters[0].occurrences.map(x=>x.evidence.documentId),["chapter-1","chapter-2"]);
 assert.ok(report.documents.every(x=>x.projectId==="project-a"));
 assert.ok(report.documents.every(x=>x.sentenceUnits.units.every(unit=>unit.evidence.documentId===x.documentId)));
});

test("excludes ambiguous character mentions from cross-document recurrence",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const b=snap("chapter-2","Ana volvió.","es",2);
 const report=understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,entityMentions:[{entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:ev(a,0,3)}]},
  {snapshot:b,entityMentions:[{entityId:"ana",entityKind:"character",status:"ambiguous",annotationOrigin:"human-authored",evidence:ev(b,0,3)}]}
 ]});
 assert.equal(report.counts.recurringCharacters,0);
 assert.equal(report.counts.ambiguousMentionsExcludedFromContinuity,1);
});

test("supports mixed target languages while preserving each document language",()=>{
 const a=snap("chapter-es","Ana llegó.","es");
 const b=snap("chapter-en","She arrived.","en");
 const report=understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a},{snapshot:b}]});
 assert.equal(report.counts.languages,2);
 assert.equal(report.languageCounts.es,1);
 assert.equal(report.languageCounts.en,1);
 assert.deepEqual(report.documents.map(x=>x.language),["es","en"]);
});

test("rejects duplicate document IDs and cross-project snapshots",()=>{
 const a=snap("chapter-1","Ana llegó.");
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a},{snapshot:a}]}),/duplicado/u);
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:{...a,projectId:"other"}}]}),/projectId/u);
});

test("rejects a project whose document evidence is from another revision",()=>{
 const a=snap("chapter-1","Ana llegó.");
 const bad={entityId:"ana",entityKind:"character",status:"supported",annotationOrigin:"human-authored",evidence:{...ev(a,0,3),revision:9}};
 assert.throws(()=>understandMultilingualProject({projectId:"project-a",documents:[{snapshot:a,entityMentions:[bad]}]}),/snapshot|evidencia/u);
});


test("accepts upstream-extractor provenance for cross-chapter character continuity",()=>{
 const a=snap("chapter-1","Mara llegó.");
 const b=snap("chapter-2","Mara volvió.","es",2);
 const report=understandMultilingualProject({projectId:"project-a",documents:[
  {snapshot:a,entityMentions:[{entityId:"mara",entityKind:"character",status:"supported",
   annotationOrigin:"upstream-extractor",evidence:ev(a,0,4)}]},
  {snapshot:b,entityMentions:[{entityId:"mara",entityKind:"character",status:"supported",
   annotationOrigin:"upstream-extractor",evidence:ev(b,0,4)}]}
 ]});
 assert.equal(report.counts.recurringCharacters,1);
 assert.equal(report.continuity.recurringCharacters[0].entityId,"mara");
});
