import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeEntityRecurrence } from "../dist/index.js";
const text = "Ana entró. Bruno miró a Ana. Ana salió.";
const snapshot = { projectId:"project-a", documentId:"document-a", revision:7, language:"es", sourceFormat:"txt", text };
function mention(entityId,start,end,overrides={}) {
 return { entityId, entityKind:"character", status:"supported",
  evidence:{ projectId:"project-a",documentId:"document-a",revision:7,start,end,excerpt:text.slice(start,end) }, ...overrides };
}
function analyze(entityMentions,overrides={}) { return analyzeNarrativeEntityRecurrence({requestId:"recurrence-test",snapshot,entityMentions,...overrides}); }
test("groups already-resolved entity mentions with exact evidence",()=>{
 const r=analyze([mention("ana",0,3),mention("ana",23,26),mention("ana",32,35)]);
 assert.equal(r.recurringEntities.length,1); assert.equal(r.recurringEntities[0].occurrenceCount,3);
 assert.deepEqual(r.recurringEntities[0].evidence.map(x=>x.excerpt),["Ana","Ana","Ana"]);
});
test("does not classify recurring entities as redundancy",()=>{
 assert.match(analyze([mention("ana",0,3),mention("ana",23,26)]).limitations[0],/no determina redundancia textual/u);
});
test("excludes ambiguous homonyms",()=>{
 const r=analyze([mention("ana",0,3),mention("ana",23,26,{status:"ambiguous"})]);
 assert.equal(r.recurringEntities.length,0); assert.equal(r.processedMentions,1); assert.equal(r.excludedAmbiguousMentions,1);
});
test("keeps separate entity identities separate",()=>{
 const r=analyze([mention("ana",0,3),mention("ana",23,26),mention("other",32,35)]);
 assert.deepEqual(r.recurringEntities.map(x=>x.entityId),["ana"]);
});
test("honors minimum occurrence threshold",()=>{
 assert.deepEqual(analyze([mention("ana",0,3),mention("ana",23,26)],{minOccurrences:3}).recurringEntities,[]);
});
test("rejects evidence from another project or revision",()=>{
 assert.throws(()=>analyze([mention("ana",0,3,{evidence:{...mention("ana",0,3).evidence,projectId:"other"}})]),/snapshot exacto/u);
 assert.throws(()=>analyze([mention("ana",0,3,{evidence:{...mention("ana",0,3).evidence,revision:6}})]),/snapshot exacto/u);
});
test("rejects excerpts and offsets that do not match snapshot",()=>{
 assert.throws(()=>analyze([mention("ana",0,3,{evidence:{...mention("ana",0,3).evidence,excerpt:"Ana "}})]),/snapshot exacto/u);
 assert.throws(()=>analyze([mention("ana",0,3,{evidence:{...mention("ana",0,3).evidence,end:text.length+1}})]),/snapshot exacto/u);
});
test("rejects duplicate occurrence records and inconsistent entity kinds",()=>{
 assert.throws(()=>analyze([mention("ana",0,3),mention("ana",0,3)]),/duplicada/u);
 assert.throws(()=>analyze([mention("ana",0,3),mention("ana",23,26,{entityKind:"object"})]),/entityKind/u);
});
test("validates thresholds and input budgets",()=>{
 assert.throws(()=>analyze([],{minOccurrences:1}),/minOccurrences/u);
 assert.throws(()=>analyze([],{minOccurrences:10001}),/minOccurrences/u);
 assert.throws(()=>analyze(new Array(10001)),/10.000 menciones/u);
});
test("returns deterministic ordering and immutable report structures",()=>{
 const entries=[mention("z",32,35),mention("z",0,3),mention("a",23,26),mention("a",0,3)];
 const first=analyze(entries); assert.deepEqual(first,analyze(entries));
 assert.deepEqual(first.recurringEntities.map(x=>x.entityId),["a","z"]);
 assert.ok(Object.isFrozen(first)); assert.ok(Object.isFrozen(first.recurringEntities));
 assert.ok(Object.isFrozen(first.recurringEntities[0].evidence));
});
