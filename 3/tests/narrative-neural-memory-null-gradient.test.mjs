import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeMemoryRetrievalEngine } from "../dist/index.js";

function makeGroup(index, split = "train") {
  const key = index % 4;
  return {
    queryId: "null-gradient-train-" + index,
    workId: "null-gradient-work-" + index,
    sourceId: "null-gradient-fixture-v1",
    language: "es",
    variant: "es-ES",
    encoderModelVersion: "null-gradient-rnn-v1",
    querySequenceIndex: 5,
    queryState: Array.from({ length: 4 }, (_, dimension) => dimension === key ? 1 : 0),
    split,
    origin: "synthetic-test",
    annotation: {
      status: "synthetic-fixture",
      queryEvidenceId: "null-gradient-query-evidence-" + index,
      reviewerReferences: []
    },
    candidates: Array.from({ length: 4 }, (_, candidateIndex) => ({
      factId: "null-gradient-fact-" + index + "-" + candidateIndex,
      evidenceId: "null-gradient-evidence-" + index + "-" + candidateIndex,
      sequenceIndex: candidateIndex,
      answer: candidateIndex === key,
      factState: Array.from({ length: 4 }, (_, dimension) => dimension === candidateIndex ? 1 : 0)
    }))
  };
}

test("no-answer retrieval gradients match finite differences for query and every candidate state", () => {
  const training = Array.from({ length: 16 }, (_, index) => makeGroup(index));
  const model = NarrativeMemoryRetrievalEngine.train(training, {
    allowSyntheticTestData: true,
    hiddenSize: 4,
    epochs: 100,
    learningRate: 0.05,
    seed: 301213
  });
  const sample = {
    ...makeGroup(0),
    queryId: "null-gradient-unanswerable",
    queryState: makeGroup(0).queryState.map(value => value * 0.5),
    answerable: false,
    candidates: makeGroup(0).candidates.map(candidate => ({
      ...candidate, answer: false, factState: candidate.factState.map(value => value * 0.5)
    }))
  };
  const gradient = model.differentiateTrainingGroup(sample);
  const epsilon = 1e-5;
  const lossFor = group => -Math.log(Math.max(model.retrieve(group).noAnswerProbability, 1e-12));
  const perturbQuery = (dimension, offset) => ({
    ...sample,
    queryState: sample.queryState.map((value, index) =>
      index === dimension ? value + offset : value)
  });
  for (let dimension = 0; dimension < 4; dimension++) {
    const numeric = (lossFor(perturbQuery(dimension, epsilon)) -
      lossFor(perturbQuery(dimension, -epsilon))) / (2 * epsilon);
    assert.ok(Math.abs(numeric - gradient.queryStateGradient[dimension]) < 1e-5,
      "no-answer query gradient mismatch at dimension " + dimension);
  }
  for (const candidate of sample.candidates) {
    const candidateGradient = gradient.factStateGradients.find(item => item.factId === candidate.factId);
    assert.ok(candidateGradient);
    for (let dimension = 0; dimension < 4; dimension++) {
      const perturb = (offset) => ({
        ...sample,
        candidates: sample.candidates.map(item => item.factId !== candidate.factId ? item : ({
          ...item,
          factState: item.factState.map((value, index) =>
            index === dimension ? value + offset : value)
        }))
      });
      const numeric = (lossFor(perturb(epsilon)) - lossFor(perturb(-epsilon))) / (2 * epsilon);
      assert.ok(Math.abs(numeric - candidateGradient.gradient[dimension]) < 1e-5,
        "no-answer fact gradient mismatch for " + candidate.factId + " dimension " + dimension);
    }
  }
  assert.ok(gradient.queryStateGradient.some(value => Math.abs(value) > 1e-9));
  assert.ok(gradient.factStateGradients.some(item =>
    item.gradient.some(value => Math.abs(value) > 1e-9)));
  assert.throws(() => model.differentiateTrainingGroup({ ...sample, split: "test" }),
    /split train/u);
});
