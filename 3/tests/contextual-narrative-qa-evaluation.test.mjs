import test from "node:test";
import assert from "node:assert/strict";
import { scoreNarrativeContextualQaPredictions } from "../dist/contextual-narrative-qa-evaluation.js";

const gold = [{
  caseId: "qa-1",
  datasetId: "storysparkqa-peter-rabbit-en",
  storyId: "peter-rabbit",
  language: "en",
  sectionId: "1",
  sectionOrder: 1,
  sectionText: "Peter went into the garden and ate vegetables.",
  fullStoryText: "Peter went into the garden and ate vegetables. Mr McGregor chased him.",
  conceptWordIndex: 4,
  question: "What is an accident referred to?",
  answer: "A mistake.",
  knowledgeTriple: { subject: "accident", relation: "is a", object: "mistake" },
  requiresExternalKnowledge: true
}];

test("scores exact answer, story evidence and external knowledge triple separately", () => {
  const report = scoreNarrativeContextualQaPredictions(gold, [{
    caseId: "qa-1",
    answer: "A mistake.",
    evidenceQuotes: ["Peter went into the garden"],
    knowledgeTriple: { subject: "accident", relation: "is a", object: "mistake" }
  }]);
  assert.equal(report.exactMatchRate, 1);
  assert.equal(report.macroTokenF1, 1);
  assert.equal(report.evidenceGroundingRate, 1);
  assert.equal(report.knowledgeTripleMatchRate, 1);
});

test("scores paraphrase overlap without marking it as exact", () => {
  const report = scoreNarrativeContextualQaPredictions(gold, [{ caseId: "qa-1", answer: "It means a mistake." }]);
  assert.equal(report.exactMatchRate, 0);
  assert.ok(report.macroTokenF1 > 0);
  assert.equal(report.evidenceGroundingRate, 0);
  assert.equal(report.knowledgeTripleMatchRate, 0);
});

test("counts missing and unexpected predictions without inflating accuracy", () => {
  const report = scoreNarrativeContextualQaPredictions(gold, [{ caseId: "unknown", answer: "wrong" }]);
  assert.equal(report.missingPredictionCount, 1);
  assert.equal(report.unexpectedPredictionCount, 1);
  assert.equal(report.exactMatchRate, 0);
  assert.equal(report.macroTokenF1, 0);
});

test("rejects duplicate gold or prediction IDs", () => {
  assert.throws(() => scoreNarrativeContextualQaPredictions([...gold, ...gold], []), /unique/u);
  assert.throws(() => scoreNarrativeContextualQaPredictions(gold, [{ caseId: "qa-1", answer: "a" }, { caseId: "qa-1", answer: "b" }]), /unique/u);
});
