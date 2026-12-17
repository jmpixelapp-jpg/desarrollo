import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { auditNarrativeSupervision } from "../scripts/audit-narrative-supervision.mjs";

const dataPath=fileURLToPath(new URL("../data/narrative-supervision/pilot.jsonl",import.meta.url));
const records=(await readFile(dataPath,"utf8")).trim().split(/\r?\n/u).map(line=>JSON.parse(line));

test("audits bilingual pilot with isolated train, calibration and held-out test stories",()=>{
 const report=auditNarrativeSupervision(records);
 assert.equal(report.stories,4);
 assert.equal(report.splitStories.train,1);
 assert.equal(report.splitStories.calibration,1);
 assert.equal(report.splitStories.test,2);
 assert.equal(report.safeguards.humanGold,false);
 assert.equal(report.safeguards.modelTrainingExecuted,false);
});
test("counts multi-hop, explicit, inferred and abstention supervision separately",()=>{
 const report=auditNarrativeSupervision(records);
 assert.ok(report.multiHopQuestions>=4);
 assert.ok(report.epistemicStatus.explicit>0);
 assert.ok(report.epistemicStatus.inferred>0);
 assert.equal(report.answerability.insufficient,4);
 assert.equal(report.answerability.contradicted,1);
});
test("rejects evidence references outside the story",()=>{
 const copy=structuredClone(records);
 copy[0].questions[0].evidenceParagraphIds=["not-a-paragraph"];
 assert.throws(()=>auditNarrativeSupervision(copy),/outside its story/u);
});
test("rejects answer fabrication on an insufficient question",()=>{
 const copy=structuredClone(records);
 copy[0].questions.at(-1).answer="Tuesday";
 assert.throws(()=>auditNarrativeSupervision(copy),/must abstain/u);
});
test("rejects test story duplication across splits",()=>{
 const copy=structuredClone(records);
 copy[3].narrative=copy[0].narrative;
 copy[3].paragraphs=structuredClone(copy[0].paragraphs);
 assert.throws(()=>auditNarrativeSupervision(copy),/duplicates narrative text/u);
});
test("rejects synthetic annotations presented as human gold",()=>{
 const copy=structuredClone(records);
 copy[0].annotationStatus="human-gold";
 copy[0].provenance.humanGold=true;
 assert.throws(()=>auditNarrativeSupervision(copy),/must retain controlled-fixture provenance/u);
});
test("rejects non-sequential event order",()=>{
 const copy=structuredClone(records);
 copy[0].events[1].order=8;
 assert.throws(()=>auditNarrativeSupervision(copy),/invalid event, order/u);
});
