import test from "node:test";
import assert from "node:assert/strict";
import { validateHumanGoldStory, HUMAN_GOLD_TASKS } from "../dist/narrative-human-gold-evaluation.js";

const text = "Ana recordó la carta.";
const evidence = [{ start: 0, end: 3, quote: "Ana" }];
function segment(split = "test") {
  return {
    segmentId: "s1", workId: "w1", storyId: "story1", sequenceIndex: 0,
    text, language: "es", variant: "es", split,
    annotatorJudgments: HUMAN_GOLD_TASKS.flatMap(task => [
      { task, annotatorId: "annotator-a", polarity: "present", evidence, rationale: "Evidencia identificada." },
      { task, annotatorId: "annotator-b", polarity: "present", evidence, rationale: "Evidencia identificada." }
    ]),
    adjudicated: HUMAN_GOLD_TASKS.map(task => ({
      task, polarity: "present", evidence, rationale: "Acuerdo revisado.",
      adjudicatorId: "adjudicator-c", resolvedDisagreement: false
    }))
  };
}

test("accepts complete double-annotated and adjudicated story segment", () => {
  const report = validateHumanGoldStory([segment()]);
  assert.equal(report.valid, true, JSON.stringify(report.issues));
  assert.equal(report.segmentCount, 1);
  assert.equal(report.taskCoverage.character, 1);
});

test("rejects evidence spans that do not match exact source text", () => {
  const value = segment();
  value.adjudicated[0].evidence = [{ start: 0, end: 3, quote: "Eva" }];
  const report = validateHumanGoldStory([value]);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some(issue => issue.code === "EVIDENCE_SPAN_INVALID"));
});

test("rejects split leakage across chapters of the same story", () => {
  const first = segment("train");
  const second = { ...segment("test"), segmentId: "s2", sequenceIndex: 1 };
  const report = validateHumanGoldStory([first, second]);
  assert.ok(report.issues.some(issue => issue.code === "STORY_SPLIT_LEAKAGE"));
});

test("rejects one annotator masquerading as independent double annotation", () => {
  const value = segment();
  value.annotatorJudgments = value.annotatorJudgments.map(j => ({ ...j, annotatorId: "same-person" }));
  const report = validateHumanGoldStory([value]);
  assert.ok(report.issues.some(issue => issue.code === "DOUBLE_ANNOTATION_REQUIRED"));
});

test("rejects adjudication by one of the original annotators", () => {
  const value = segment();
  value.adjudicated = value.adjudicated.map(j => ({ ...j, adjudicatorId: "annotator-a" }));
  const report = validateHumanGoldStory([value]);
  assert.ok(report.issues.some(issue => issue.code === "ADJUDICATOR_NOT_INDEPENDENT"));
});

test("reports per-task inter-annotator agreement without treating it as model accuracy", () => {
  const value = segment();
  const report = validateHumanGoldStory([value]);
  for (const task of HUMAN_GOLD_TASKS) {
    assert.equal(report.annotatorAgreementByTask[task].pairCount, 1);
    assert.equal(report.annotatorAgreementByTask[task].agreementRate, 1);
  }
});

test("reports disagreement rate when independent annotators differ", () => {
  const value = segment();
  value.annotatorJudgments = value.annotatorJudgments.map(j =>
    j.task === "causal" && j.annotatorId === "annotator-b" ? { ...j, polarity: "absent" } : j
  );
  value.adjudicated = value.adjudicated.map(j =>
    j.task === "causal" ? { ...j, resolvedDisagreement: true } : j
  );
  const report = validateHumanGoldStory([value]);
  assert.equal(report.annotatorAgreementByTask.causal.agreementRate, 0);
  assert.equal(report.adjudicatedDisagreements, 1);
});

test("rejects more than two annotators because the gold protocol requires an exact independent pair", () => {
  const value = segment();
  value.annotatorJudgments = value.annotatorJudgments.flatMap(j => [
    j,
    j.annotatorId === "annotator-a" ? { ...j, annotatorId: "annotator-extra" } : j
  ]);
  const report = validateHumanGoldStory([value]);
  assert.ok(report.issues.some(issue => issue.code === "DOUBLE_ANNOTATION_REQUIRED"));
});

test("rejects different stories from the same work being assigned to different splits", () => {
  const first = segment("train");
  const second = {
    ...segment("test"),
    segmentId: "s2",
    storyId: "story2",
    sequenceIndex: 0
  };
  const report = validateHumanGoldStory([first, second]);
  assert.ok(report.issues.some(issue => issue.code === "WORK_SPLIT_LEAKAGE"));
});

test("rejects adjudication that contradicts unanimous annotator agreement", () => {
  const value = segment();
  value.adjudicated = value.adjudicated.map(j =>
    j.task === "memory" ? { ...j, polarity: "absent" } : j
  );
  const report = validateHumanGoldStory([value]);
  assert.ok(report.issues.some(issue => issue.code === "ADJUDICATION_CONTRADICTS_AGREEMENT"));
});

test("rejects adjudication that invents a third polarity after disagreement", () => {
  const value = segment();
  value.annotatorJudgments = value.annotatorJudgments.map(j =>
    j.task === "causal" && j.annotatorId === "annotator-b" ? { ...j, polarity: "absent" } : j
  );
  value.adjudicated = value.adjudicated.map(j =>
    j.task === "causal" ? { ...j, polarity: "uncertain", resolvedDisagreement: true } : j
  );
  const report = validateHumanGoldStory([value]);
  assert.ok(report.issues.some(issue => issue.code === "ADJUDICATION_INVENTS_POLARITY"));
});

test("rejects false disagreement flags when both annotators agree", () => {
  const value = segment();
  value.adjudicated = value.adjudicated.map(j =>
    j.task === "event" ? { ...j, resolvedDisagreement: true } : j
  );
  const report = validateHumanGoldStory([value]);
  assert.ok(report.issues.some(issue => issue.code === "FALSE_DISAGREEMENT"));
});

test("reports malformed null evidence spans instead of throwing", () => {
  const value = segment();
  value.adjudicated[0].evidence = [null];
  assert.doesNotThrow(() => validateHumanGoldStory([value]));
  const report = validateHumanGoldStory([value]);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some(issue => issue.code === "EVIDENCE_SPAN_INVALID"));
});


test("reports explicit gold coverage for every target variant, including zero-coverage locales", () => {
  const report = validateHumanGoldStory([segment()]);
  assert.equal(Object.keys(report.localeCoverageByVariant).length, 97);
  assert.equal(report.localeCoverageByVariant.es.storyCount, 1);
  assert.equal(report.localeCoverageByVariant.es.segmentCount, 1);
  assert.equal(report.localeCoverageByVariant["pt-BR"].storyCount, 0);
  assert.equal(report.localeCoverageByVariant["pt-BR"].taskCoverage.causal, 0);
});

test("rejects story segments that mix exact locale variants", () => {
  const first = segment();
  const second = { ...segment(), segmentId: "s2", sequenceIndex: 1, language: "es", variant: "es-MX" };
  const report = validateHumanGoldStory([first, second]);
  assert.ok(report.issues.some(issue => issue.code === "STORY_LOCALE_MISMATCH"));
});

test("rejects locale tags outside the audited 30-language 97-variant target catalog", () => {
  const value = { ...segment(), language: "es", variant: "es-XX" };
  const report = validateHumanGoldStory([value]);
  assert.ok(report.issues.some(issue => issue.code === "LOCALE_NOT_IN_TARGET"));
});

test("rejects incomplete chapter sequences when evaluating complete stories", () => {
  const first = segment();
  const third = { ...segment(), segmentId: "s3", sequenceIndex: 2 };
  const report = validateHumanGoldStory([first, third]);
  assert.ok(report.issues.some(issue => issue.code === "STORY_SEQUENCE_INCOMPLETE"));
});
