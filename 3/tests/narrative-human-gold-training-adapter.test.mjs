import test from "node:test";
import assert from "node:assert/strict";
import {
  buildHumanGoldNarrativeExamples,
  HUMAN_GOLD_TASKS
} from "../dist/index.js";

const text = "Ana recordó la carta.";
const evidence = [{ start: 0, end: 3, quote: "Ana" }];

function segment(id, split, uncertainTask = null) {
  return {
    segmentId: id,
    workId: "work-" + id,
    storyId: "story-" + id,
    sequenceIndex: 0,
    text,
    language: "es",
    variant: "es",
    split,
    annotatorJudgments: HUMAN_GOLD_TASKS.flatMap(task => {
      const polarity = task === uncertainTask ? "uncertain" : "present";
      const spans = polarity === "uncertain" ? [] : evidence;
      return [
        { task, annotatorId: "annotator-a", polarity, evidence: spans, rationale: "Revisión independiente A." },
        { task, annotatorId: "annotator-b", polarity, evidence: spans, rationale: "Revisión independiente B." }
      ];
    }),
    adjudicated: HUMAN_GOLD_TASKS.map(task => {
      const polarity = task === uncertainTask ? "uncertain" : "present";
      return {
        task,
        polarity,
        evidence: polarity === "uncertain" ? [] : evidence,
        rationale: "Adjudicación humana.",
        adjudicatorId: "adjudicator-c",
        resolvedDisagreement: false
      };
    })
  };
}

const rights = {
  datasetId: "owned-story-gold-v1",
  release: "2026-12-09",
  rightsHolder: "Project owner",
  licenseId: "project-owned",
  trainingPermission: true,
  rightsVerified: true,
  rightsEvidenceUrl: "https://example.org/rights-review",
  evidenceReference: "rights-review-2026-12-09"
};

test("converts only adjudicated human labels and preserves story split provenance", () => {
  const result = buildHumanGoldNarrativeExamples({
    rights,
    segments: [
      segment("train-1", "train", "memory"),
      segment("cal-1", "calibration"),
      segment("test-1", "test")
    ]
  });
  assert.equal(result.report.status, "admitted-human-adjudicated");
  assert.equal(result.report.labelsAreHumanAdjudicated, true);
  assert.equal(result.report.rawTextPublished, false);
  assert.equal(result.report.uncertainJudgmentsSkipped, 1);
  assert.equal(result.report.examplesBySplit.train, 7);
  assert.equal(result.report.examplesBySplit.calibration, 8);
  assert.equal(result.report.examplesBySplit.test, 8);
  const memory = result.examples.find(example => example.id.includes("train-1") && example.task === "memory");
  assert.equal(memory, undefined);
  const character = result.examples.find(example => example.id.includes("train-1") && example.task === "character");
  assert.equal(character.label, "signal-present");
  assert.equal(character.provenance.origin, "project-original");
  assert.equal(character.provenance.split, "train");
  assert.equal(character.provenance.purpose, "training");
  assert.equal(character.continuity.continuityId, "work-train-1::story-train-1");
});

test("rejects human-gold packages without explicit training permission evidence", () => {
  assert.throws(() => buildHumanGoldNarrativeExamples({
    rights: { ...rights, trainingPermission: false },
    segments: [segment("test-1", "test")]
  }), /autorización de entrenamiento/u);
});

test("rejects malformed, single-annotator, or split-leaking gold instead of converting it", () => {
  const oneAnnotator = segment("bad-1", "train");
  oneAnnotator.annotatorJudgments = oneAnnotator.annotatorJudgments.filter(
    judgment => judgment.annotatorId === "annotator-a"
  );
  assert.throws(() => buildHumanGoldNarrativeExamples({
    rights,
    segments: [oneAnnotator]
  }), /validación humana/u);

  const first = segment("same-story-a", "train");
  const second = {
    ...segment("same-story-b", "test"),
    workId: first.workId,
    storyId: first.storyId,
    sequenceIndex: 1
  };
  assert.throws(() => buildHumanGoldNarrativeExamples({
    rights,
    segments: [first, second]
  }), /validación humana/u);

  const sameWorkTrain = segment("same-work-train", "train");
  const sameWorkTest = {
    ...segment("same-work-test", "test"),
    workId: sameWorkTrain.workId,
    storyId: "different-story"
  };
  assert.throws(() => buildHumanGoldNarrativeExamples({
    rights,
    segments: [sameWorkTrain, sameWorkTest]
  }), /misma obra no puede repartirse/u);
});
