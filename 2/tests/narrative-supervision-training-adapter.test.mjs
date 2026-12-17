import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { adaptNarrativeSupervisionRecords } from "../scripts/narrative-supervision-training-adapter.mjs";

const path=fileURLToPath(new URL("../data/narrative-supervision/pilot.jsonl",import.meta.url));
const records=(await readFile(path,"utf8")).trim().split(/\r?\n/u).map(line=>JSON.parse(line));

test("exports only train story questions as explicit autoregressive training records",()=>{
 const docs=adaptNarrativeSupervisionRecords(records);
 assert.equal(docs.length,6);
 assert.ok(docs.every(x=>x.split==="train"&&x.sourceId==="AREA2-DATA30-NARRATIVE-SUPERVISION"));
 assert.ok(docs.every(x=>x.narrativeSupervision.humanGold===false));
 assert.ok(docs.every(x=>x.text.includes("Narrative:")&&x.text.includes("Question:")&&x.text.includes("Answer:")));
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
test("rejects answer leakage from a held-out split if the story is relabelled train without provenance review",()=>{
 const copy=structuredClone(records);
 copy[2].split="train";
 assert.throws(()=>adaptNarrativeSupervisionRecords(copy),/no approved train-partition questions/u);
});
