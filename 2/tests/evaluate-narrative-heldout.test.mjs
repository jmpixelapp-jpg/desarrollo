import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildNarrativeEvaluationSet, scoreNarrativePredictions } from "../scripts/evaluate-narrative-heldout.mjs";

const path = fileURLToPath(new URL("../data/narrative-supervision/pilot.jsonl", import.meta.url));
const stories = (await readFile(path, "utf8")).trim().split(/\r?\n/u).map(line => JSON.parse(line));

test("builds a held-out evaluation set from test stories only", () => {
 const set = buildNarrativeEvaluationSet(stories, { split: "test", trainingStoryIds: ["narrative-pilot-es-001"] });
 assert.equal(set.length, 8);
 assert.deepEqual([...new Set(set.map(row => row.storyId))].sort(), ["narrative-pilot-en-002", "narrative-pilot-es-002"]);
 assert.ok(set.every(row => row.split === "test"));
 assert.ok(set.some(row => row.goldAnswer === null));
 assert.ok(!set.some(row => row.storyId === "narrative-pilot-es-001"));
});

test("rejects story leakage and invalid evaluation partitions", () => {
 assert.throws(() => buildNarrativeEvaluationSet(stories, {
  split: "test", trainingStoryIds: ["narrative-pilot-es-002"]
 }), /overlaps training/u);
 assert.throws(() => buildNarrativeEvaluationSet(stories, { split: "train" }), /held-out split/u);
});

test("scores exact answers, abstention and paragraph evidence separately", () => {
 const set = buildNarrativeEvaluationSet(stories, { split: "test", trainingStoryIds: ["narrative-pilot-es-001"] });
 const predictions = set.map(row => ({
  id: row.id, answer: row.goldAnswer,
  evidenceParagraphIds: row.goldEvidenceParagraphIds
 }));
 const perfect = scoreNarrativePredictions(set, predictions);
 assert.equal(perfect.questions, 8);
 assert.equal(perfect.evaluationStoryCount, 2);
 assert.equal(perfect.exactMatch, 1);
 assert.equal(perfect.abstentionAccuracy, 1);
 assert.equal(perfect.evidencePrecision, 1);
 assert.equal(perfect.evidenceRecall, 1);
 assert.equal(perfect.evidenceF1, 1);
 const degraded = predictions.map(row => ({ ...row }));
 degraded[0].answer = "Incorrect answer";
 degraded[0].evidenceParagraphIds = ["invented-paragraph"];
 const score = scoreNarrativePredictions(set, degraded);
 assert.ok(score.exactMatch < 1);
 assert.ok(score.evidencePrecision < 1);
 assert.ok(score.evidenceRecall < 1);
});

test("requires one prediction for each held-out question and rejects duplicate IDs", () => {
 const set = buildNarrativeEvaluationSet(stories, { split: "test", trainingStoryIds: ["narrative-pilot-es-001"] });
 const complete = set.map(row => ({ id: row.id, answer: row.goldAnswer, evidenceParagraphIds: row.goldEvidenceParagraphIds }));
 assert.throws(() => scoreNarrativePredictions(set, complete.slice(1)), /missing prediction/u);
 const duplicate = [...complete, complete[0]];
 assert.throws(() => scoreNarrativePredictions(set, duplicate), /unique IDs/u);
});
