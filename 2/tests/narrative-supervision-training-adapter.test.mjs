import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { adaptNarrativeSupervisionRecords } from "../scripts/narrative-supervision-training-adapter.mjs";

const path=fileURLToPath(new URL("../data/narrative-supervision/pilot.jsonl",import.meta.url));
const records=(await readFile(path,"utf8")).trim().split(/\r?\n/u).map(line=>JSON.parse(line));

test("exports only train story questions as explicit autoregressive training records",()=>{
 const docs=adaptNarrativeSupervisionRecords(records);
 assert.equal(docs.length,7);
 assert.ok(docs.every(x=>x.split==="train"&&x.sourceId==="AREA2-DATA30-NARRATIVE-SUPERVISION"));
 assert.ok(docs.every(x=>x.narrativeSupervision.humanGold===false));
 assert.ok(docs.every(x=>x.text.includes("Narrative:")&&x.text.includes("Question:")&&x.text.includes("Answer:")));
 assert.ok(docs.every(x=>x.narrativeSupervision.memoryFormat==="data30-narrative-evidence-memory-v1"));
 assert.ok(docs.every(x=>x.narrativeSupervision.memoryEventIds.length===8));
 assert.deepEqual(docs[0].narrativeSupervision.memoryActorIndex.elena,["e1","e2","e6"]);
});
test("does not export calibration or held-out test stories to the optimizer feed",()=>{
 const docs=adaptNarrativeSupervisionRecords(records);
 assert.ok(docs.every(x=>x.narrativeSupervision.storyId==="narrative-pilot-es-001"));
 assert.ok(!docs.some(x=>x.language==="en"));
});
test("preserves evidence, multi-event requirements and epistemic status",()=>{
 const docs=adaptNarrativeSupervisionRecords(records);
 const pronoun=docs.find(x=>x.narrativeSupervision.questionId==="q2");
 assert.deepEqual(pronoun.narrativeSupervision.evidenceParagraphIds,["p1","p2"]);
 assert.deepEqual(pronoun.narrativeSupervision.requiredEventIds,["e2","e4"]);
 assert.equal(pronoun.narrativeSupervision.epistemicStatus,"inferred");
});
test("trains explicit abstention wording rather than inventing missing answers",()=>{
 const docs=adaptNarrativeSupervisionRecords(records);
 const abstention=docs.find(x=>x.narrativeSupervision.answerability==="insufficient");
 assert.ok(abstention);
 assert.ok(abstention.text.endsWith("Answer:\nI do not know from the story."));
 const contradiction=docs.find(x=>x.narrativeSupervision.answerability==="contradicted");
 assert.ok(contradiction);
 assert.ok(contradiction.text.endsWith("Answer:\nThe story contains conflicting evidence; I cannot resolve it."));
});
test("trains unresolved contradiction as a distinct abstention target",()=>{
 const copy=structuredClone(records);
 copy[0].questions.push({
  id:"q-contradiction",task:"contradiction",
  question:"Can the key have been both found beside the bridge and already inside the archive?",
  answer:null,answerability:"contradicted",epistemicStatus:"inferred",
  evidenceParagraphIds:["p1","p3"],requiredEventIds:["e1","e5"]
 });
 const docs=adaptNarrativeSupervisionRecords(copy);
 const row=docs.find(x=>x.narrativeSupervision.questionId==="q-contradiction");
 assert.ok(row);
 assert.equal(row.narrativeSupervision.answerability,"contradicted");
 assert.ok(row.text.endsWith("Answer:\nThe story contains conflicting evidence; I cannot resolve it."));
});
test("rejects contradiction labels without multiple evidence paragraphs",()=>{
 const copy=structuredClone(records);
 copy[0].questions.push({
  id:"q-bad-contradiction",task:"contradiction",question:"Is this contradictory?",
  answer:null,answerability:"contradicted",epistemicStatus:"inferred",
  evidenceParagraphIds:["p1"],requiredEventIds:["e1"]
 });
 assert.throws(()=>adaptNarrativeSupervisionRecords(copy),/at least two evidence paragraphs/u);
});
test("rejects a synthetic fixture falsely labelled as human gold",()=>{
 const copy=structuredClone(records);
 copy[0].provenance.humanGold=true;
 assert.throws(()=>adaptNarrativeSupervisionRecords(copy),/overstated provenance/u);
});
test("rejects supported answers without evidence",()=>{
 const copy=structuredClone(records);
 copy[0].questions[0].evidenceParagraphIds=[];
 assert.throws(()=>adaptNarrativeSupervisionRecords(copy),/lacks a supported answer/u);
});
test("does not emit a story moved out of the train partition",()=>{
 const copy=structuredClone(records);
 copy[0].split="calibration";
 assert.throws(()=>adaptNarrativeSupervisionRecords(copy),/no approved train-partition questions/u);
});

test("rejects duplicate paragraph, event and question identifiers before training",()=>{
 const duplicateParagraph=structuredClone(records);
 duplicateParagraph[0].paragraphs[1].id="p1";
 assert.throws(()=>adaptNarrativeSupervisionRecords(duplicateParagraph),/duplicate ID/u);
 const duplicateEvent=structuredClone(records);
 duplicateEvent[0].events[1].id="e1";
 assert.throws(()=>adaptNarrativeSupervisionRecords(duplicateEvent),/duplicate ID/u);
 const duplicateQuestion=structuredClone(records);
 duplicateQuestion[0].questions[1].id="q1";
 assert.throws(()=>adaptNarrativeSupervisionRecords(duplicateQuestion),/duplicate ID/u);
});
test("rejects event evidence outside its own narrative and non-contiguous chronology",()=>{
 const badEvidence=structuredClone(records);
 badEvidence[0].events[0].evidenceParagraphIds=["missing"];
 assert.throws(()=>adaptNarrativeSupervisionRecords(badEvidence),/unique positive order.*local paragraph evidence/u);
 const badOrder=structuredClone(records);
 badOrder[0].events[1].order=8;
 assert.throws(()=>adaptNarrativeSupervisionRecords(badOrder),/contiguous chronological order/u);
});
test("rejects supported questions whose required event evidence is empty",()=>{
 const copy=structuredClone(records);
 copy[0].questions[0].requiredEventIds=[];
 assert.throws(()=>adaptNarrativeSupervisionRecords(copy),/lacks a supported answer/u);
});
