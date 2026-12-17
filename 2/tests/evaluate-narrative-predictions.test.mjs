import test from "node:test";
import assert from "node:assert/strict";
import { evaluateNarrativePredictions } from "../scripts/evaluate-narrative-predictions.mjs";

const row = (overrides = {}) => ({
  id: "story-01-q1", goldStatus: "adjudicated", language: "es", variant: "es-ES",
  task: "character", goldAnswers: ["María"], predictedAnswer: "MARÍA",
  abstained: false, goldEvidenceIds: ["span-1"], predictedEvidenceIds: ["span-1"],
  ...overrides
});

test("scores adjudicated answers and evidence with language, variant and task breakdowns", () => {
  const report = evaluateNarrativePredictions([
    row(),
    row({ id: "story-01-q2", task: "causal", goldAnswers: ["la lluvia"], predictedAnswer: "La lluvia.",
      goldEvidenceIds: ["span-2"], predictedEvidenceIds: ["span-2", "span-3"] }),
    row({ id: "story-02-q1", variant: "es-MX", predictedAnswer: "Pedro", goldEvidenceIds: ["span-4"],
      predictedEvidenceIds: [], abstained: false })
  ]);
  assert.equal(report.status, "scored-adjudicated-predictions");
  assert.equal(report.overall.examples, 3);
  assert.equal(report.overall.exactMatchAmongAll, 2 / 3);
  assert.equal(report.overall.evidencePrecision, 2 / 3);
  assert.equal(report.overall.evidenceRecall, 2 / 3);
  assert.equal(report.byLanguage.es.examples, 3);
  assert.equal(report.byVariant["es-MX"].examples, 1);
  assert.equal(report.byTask.causal.examples, 1);
});

test("counts abstention as a non-answer rather than silently removing it", () => {
  const report = evaluateNarrativePredictions([
    row(),
    row({ id: "q2", abstained: true, predictedAnswer: null, predictedEvidenceIds: [] })
  ]);
  assert.equal(report.overall.answered, 1);
  assert.equal(report.overall.abstained, 1);
  assert.equal(report.overall.exactMatchAmongAll, 0.5);
  assert.equal(report.overall.exactMatchAmongAnswered, 1);
});

test("rejects weak labels, duplicate IDs and malformed abstentions", () => {
  assert.throws(() => evaluateNarrativePredictions([row({ goldStatus: "weak" })]), /not independently adjudicated/u);
  assert.throws(() => evaluateNarrativePredictions([row(), row()]), /record IDs must be unique/u);
  assert.throws(() => evaluateNarrativePredictions([row({ abstained: true })]), /predictedAnswer=null/u);
});

test("rejects empty answers and duplicate evidence identifiers", () => {
  assert.throws(() => evaluateNarrativePredictions([row({ goldAnswers: [] })]), /goldAnswers must be a non-empty array/u);
  assert.throws(() => evaluateNarrativePredictions([row({ goldEvidenceIds: ["s", "s"] })]), /must not contain duplicate IDs/u);
});

test("allows answerable records without supplied evidence spans without fabricating an evidence score", () => {
  const report = evaluateNarrativePredictions([
    row({ goldEvidenceIds: [], predictedEvidenceIds: [] })
  ]);
  assert.equal(report.overall.examples, 1);
  assert.equal(report.overall.evidenceEvaluatedExamples, 0);
  assert.equal(report.overall.evidencePrecision, null);
  assert.equal(report.overall.evidenceRecall, null);
  assert.equal(report.overall.evidenceF1, null);
});

test("rejects malformed optional evidence identifier lists", () => {
  assert.throws(() => evaluateNarrativePredictions([row({ goldEvidenceIds: null })]), /goldEvidenceIds must be an array/u);
  assert.throws(() => evaluateNarrativePredictions([row({ predictedEvidenceIds: "span-1" })]), /predictedEvidenceIds must be an array/u);
  assert.throws(() => evaluateNarrativePredictions([row({ predictedEvidenceIds: ["span-1", "span-1"] })]), /must not contain duplicate IDs/u);
});
