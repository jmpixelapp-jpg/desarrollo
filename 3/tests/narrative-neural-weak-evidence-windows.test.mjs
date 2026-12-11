import test from "node:test";
import assert from "node:assert/strict";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "../scripts/narrative-neural-weak-evidence-windows.mjs";

function example(id, { split = "train", origin = "project-original", label = "signal-present", text = "" } = {}) {
  return {
    id, task: "causal", text, label, language: "en", variant: "en",
    provenance: { origin, split, workId: "work-" + id, sourceId: "source-" + id }
  };
}

test("adds bounded local evidence windows only for positive project-original train examples", () => {
  const text = "neutral ".repeat(25) + "CAUSE first relation. " +
    "neutral ".repeat(35) + "CAUSE second relation. " + "neutral ".repeat(25);
  const inputs = [
    example("train-positive", { text }),
    example("calibration-positive", { split: "calibration", text }),
    example("test-positive", { split: "test", text }),
    example("external-positive", { origin: "external-corpus", text }),
    example("train-negative", { label: "signal-absent", text })
  ];
  const result = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, {
    windowChars: 120,
    stride: 60,
    maxWindowsPerExample: 2,
    signalDetector: (task, window) => task === "causal" && window.includes("CAUSE")
  });
  assert.equal(result.examples.length, inputs.length + 2);
  assert.equal(result.addedExamples, 2);
  assert.deepEqual(result.byTask, { causal: 2 });
  assert.equal(result.policy.calibrationAndTestModified, false);
  assert.equal(result.policy.labelsRemainWeak, true);
  const windows = result.examples.filter(item => item.id.startsWith("train-positive:weak-window:"));
  assert.equal(windows.length, 2);
  assert.ok(windows.every(item => item.text.length > 0 && item.text === item.text.trim() && item.text.includes("CAUSE")));
  assert.ok(windows.every(item => item.provenance.split === "train"));
  assert.equal(new Set(result.examples.map(item => item.id)).size, result.examples.length);
});

test("does not duplicate short examples or invent windows without a local weak signal", () => {
  const inputs = [
    example("short", { text: "CAUSE short." }),
    example("long-no-cue", { text: "neutral ".repeat(100) })
  ];
  const result = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, {
    windowChars: 100,
    stride: 50,
    signalDetector: (_task, window) => window.includes("CAUSE")
  });
  assert.equal(result.addedExamples, 0);
  assert.equal(result.examples.length, inputs.length);
});

test("selects deterministic windows and respects the per-example cap", () => {
  const text = "CAUSE " + "neutral ".repeat(20) + "CAUSE " +
    "neutral ".repeat(20) + "CAUSE " + "neutral ".repeat(20);
  const input = [example("many-cues", { text })];
  const options = {
    windowChars: 100,
    stride: 40,
    maxWindowsPerExample: 1,
    signalDetector: (_task, window) => window.includes("CAUSE")
  };
  const first = augmentTrainingExamplesWithWeakEvidenceWindows(input, options);
  const second = augmentTrainingExamplesWithWeakEvidenceWindows(input, options);
  assert.deepEqual(first.examples, second.examples);
  assert.equal(first.addedExamples, 1);
  assert.equal(first.examples.filter(item => item.id.includes(":weak-window:")).length, 1);
});

test("rejects duplicate input IDs and invalid window configuration", () => {
  const duplicate = example("same", { text: "CAUSE " + "neutral ".repeat(100) });
  assert.throws(() => augmentTrainingExamplesWithWeakEvidenceWindows([duplicate, duplicate], {
    signalDetector: () => true
  }), /IDs únicos/u);
  assert.throws(() => augmentTrainingExamplesWithWeakEvidenceWindows([duplicate], {
    windowChars: 20, signalDetector: () => true
  }), /Configuración/u);
});


test("normalizes sliced evidence windows to NFC without mutating the source narrative", () => {
  const text = "neutral ".repeat(10) + "CAUSE e\u0301 relation. " + "neutral ".repeat(60);
  const input = example("decomposed-source", { text });
  const result = augmentTrainingExamplesWithWeakEvidenceWindows([input], {
    windowChars: 120,
    stride: 60,
    signalDetector: (_task, window) => window.includes("CAUSE")
  });
  const windows = result.examples.filter(item => item.id.includes(":weak-window:"));
  assert.ok(windows.length > 0);
  assert.ok(windows.every(item => item.text === item.text.normalize("NFC") && item.text === item.text.trim()));
  assert.equal(input.text, text);
});

test("adds sentence-local evidence windows with adjacent context for short original training documents", () => {
  const text = "The door was open. Mara entered the room. She remembered the promise because her brother had saved the letter. The rain stopped. A clock chimed.";
  const input = example("sentence-context", { text });
  const result = augmentTrainingExamplesWithWeakEvidenceWindows([input], {
    windowChars: 480,
    signalDetector: (task, window) => task === "causal" && /because/u.test(window)
  });
  assert.equal(result.addedExamples, 1);
  const local = result.examples.find(item => item.id.includes(":weak-window:sentence:"));
  assert.ok(local);
  assert.match(local.text, /Mara entered/u);
  assert.match(local.text, /because/u);
  assert.match(local.text, /rain stopped/u);
  assert.equal(result.policy.calibrationAndTestModified, false);
  assert.equal(result.policy.labelsRemainWeak, true);
});

test("sentence evidence windows remain deterministic, bounded and train-only", () => {
  const text = "A arrived. Because B called, C left. D returned. Because E waited, F stayed.";
  const inputs = [
    example("train", { text }),
    example("calibration", { split: "calibration", text }),
    example("test", { split: "test", text })
  ];
  const options = { windowChars: 480, maxSentenceWindowsPerExample: 1,
    signalDetector: (_task, window) => /Because/u.test(window) };
  const first = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, options);
  const second = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, options);
  assert.deepEqual(first.examples, second.examples);
  assert.equal(first.addedExamples, 1);
  assert.ok(first.examples.filter(item => item.id.includes(":weak-window:")).every(item => item.provenance.split === "train"));
});
