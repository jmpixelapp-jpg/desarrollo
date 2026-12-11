import test from "node:test";
import assert from "node:assert/strict";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "../scripts/narrative-neural-weak-evidence-windows.mjs";

function example(id, { split = "train", origin = "project-original", label = "signal-present", text = "" } = {}) {
  return {
    id, task: "causal", text, label, language: "en", variant: "en",
    provenance: { origin, split, workId: "work-" + id, sourceId: "source-" + id }
  };
}

test("adds bounded local evidence windows for positive project-original and rights-admitted external train examples", () => {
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
    maxWindowsPerExampleByOrigin: { "external-corpus": 1 },
    signalDetector: (task, window) => task === "causal" && window.includes("CAUSE")
  });
  assert.equal(result.examples.length, inputs.length + 3);
  assert.equal(result.addedExamples, 3);
  assert.deepEqual(result.byTask, { causal: 3 });
  assert.equal(result.policy.calibrationAndTestModified, false);
  assert.equal(result.policy.labelsRemainWeak, true);
  assert.equal(result.policy.scope, "rights-admitted-train-positive-only");
  assert.equal(result.policy.maxWindowsPerExampleByOrigin["external-corpus"], 1);
  const windows = result.examples.filter(item => item.id.includes(":weak-window:"));
  const projectWindows = windows.filter(item => item.id.startsWith("train-positive:"));
  const externalWindows = windows.filter(item => item.id.startsWith("external-positive:"));
  assert.equal(projectWindows.length, 2);
  assert.equal(externalWindows.length, 1);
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


test("applies larger evidence-window caps only to explicitly targeted rare tasks", () => {
  const text = "CAUSE " + "neutral ".repeat(80) + "CAUSE " +
    "neutral ".repeat(80) + "CAUSE " + "neutral ".repeat(80);
  const inputs = [
    { ...example("memory-target", { text }), task: "memory" },
    { ...example("dialogue-control", { text }), task: "dialogue" }
  ];
  const result = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, {
    windowChars: 120,
    stride: 60,
    maxWindowsPerExample: 1,
    maxWindowsPerExampleByTask: { memory: 3 },
    signalDetector: (_task, window) => window.includes("CAUSE")
  });
  const memoryWindows = result.examples.filter(item => item.id.startsWith("memory-target:weak-window:"));
  const dialogueWindows = result.examples.filter(item => item.id.startsWith("dialogue-control:weak-window:"));
  assert.equal(memoryWindows.length, 3);
  assert.equal(dialogueWindows.length, 1);
  assert.equal(result.policy.maxWindowsPerExampleByTask.memory, 3);
  assert.equal(result.policy.labelsRemainWeak, true);
});

test("rejects unknown tasks or out-of-range task-specific window caps", () => {
  const input = [example("task-cap-invalid", { text: "CAUSE " + "neutral ".repeat(100) })];
  assert.throws(() => augmentTrainingExamplesWithWeakEvidenceWindows(input, {
    maxWindowsPerExampleByTask: { unknown: 2 }, signalDetector: () => true
  }), /Configuración/u);
  assert.throws(() => augmentTrainingExamplesWithWeakEvidenceWindows(input, {
    maxWindowsPerExampleByTask: { memory: 9 }, signalDetector: () => true
  }), /Configuración/u);
  assert.throws(() => augmentTrainingExamplesWithWeakEvidenceWindows(input, {
    maxWindowsPerExampleByOrigin: { "unreviewed-corpus": 2 }, signalDetector: () => true
  }), /Configuración/u);
  assert.throws(() => augmentTrainingExamplesWithWeakEvidenceWindows(input, {
    maxWindowsPerExampleByOrigin: { "external-corpus": 9 }, signalDetector: () => true
  }), /Configuración/u);
});

test("updates original UTF-16 offsets for each mined window instead of reusing the paragraph start", () => {
  const text = "neutral ".repeat(30) + "CAUSE relation. " + "neutral ".repeat(30);
  const baseOffset = 3726;
  const input = {
    ...example("japanese-source-offset", { origin: "external-corpus", text }),
    provenance: {
      ...example("japanese-source-offset", { origin: "external-corpus", text }).provenance,
      sourceRecordId: "source-page-146965"
    },
    continuity: { continuityId: "work-ja", sequenceIndex: 5, sequenceOffset: baseOffset }
  };
  const result = augmentTrainingExamplesWithWeakEvidenceWindows([input], {
    windowChars: 100,
    stride: 50,
    maxWindowsPerExample: 8,
    signalDetector: (_task, window) => window.includes("CAUSE")
  });
  const windows = result.examples.filter(item => item.id.includes(":weak-window:"));
  assert.ok(windows.length > 0);
  for (const window of windows) {
    const relativeOffset = text.indexOf(window.text);
    assert.ok(relativeOffset > 0);
    assert.equal(window.continuity.sequenceIndex, 5);
    assert.equal(window.continuity.sequenceOffset, baseOffset + relativeOffset);
    assert.equal(text.slice(relativeOffset, relativeOffset + window.text.length), window.text);
    assert.equal(window.provenance.sourceRecordId, "source-page-146965");
  }
});
