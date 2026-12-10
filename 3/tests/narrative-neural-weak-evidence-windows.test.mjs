import test from "node:test";
import assert from "node:assert/strict";
import { augmentTrainingExamplesWithWeakEvidenceWindows } from "../scripts/narrative-neural-weak-evidence-windows.mjs";

function example(id, {
  split = "train", origin = "project-original", label = "signal-present",
  text = "", rightsReviewed = false, annotationStatus = "weak", task = "causal"
} = {}) {
  const workId = "work-" + id;
  const base = {
    id, task, text, label, language: "en", variant: "en",
    provenance: { origin, split, workId, sourceId: "source-" + id }
  };
  if (origin !== "external-corpus" || !rightsReviewed) return base;
  return {
    ...base,
    continuity: { continuityId: workId, sequenceIndex: 0, sequenceOffset: 100 },
    rightsManifest: {
      checksumSha256: "a".repeat(64),
      permissions: { training: true },
      rightsLayers: [{layer:"text"},{layer:"underlying-work"},{layer:"transcription"},{layer:"annotation"}]
    },
    annotationProvenance: {
      status: annotationStatus, rightsVerified: true,
      rightsEvidenceUrl: "https://example.org/rights/annotation"
    }
  };
}

test("adds bounded windows to project originals and rights-reviewed external weak-label train positives only", () => {
  const text = "neutral ".repeat(25) + "CAUSE first relation. " +
    "neutral ".repeat(35) + "CAUSE second relation. " + "neutral ".repeat(25);
  const inputs = [
    example("train-positive", { text }),
    example("calibration-positive", { split: "calibration", text }),
    example("test-positive", { split: "test", text }),
    example("external-unreviewed", { origin: "external-corpus", text }),
    example("external-reviewed", { origin: "external-corpus", text, rightsReviewed: true }),
    example("external-source-annotation", { origin: "external-corpus", text, rightsReviewed: true, annotationStatus: "source-annotation" }),
    example("train-negative", { label: "signal-absent", text })
  ];
  const result = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, {
    windowChars: 120, stride: 60, maxWindowsPerExample: 2,
    maxWindowsPerExternalExample: 1,
    signalDetector: (task, window) => task === "causal" && window.includes("CAUSE")
  });
  assert.equal(result.examples.length, inputs.length + 3);
  assert.equal(result.addedExamples, 3);
  assert.deepEqual(result.byTask, { causal: 3 });
  assert.deepEqual(result.byOrigin, { "project-original": 2, "external-corpus": 1 });
  assert.deepEqual(result.byTaskAndOrigin, { causal: { "project-original": 2, "external-corpus": 1 } });
  assert.equal(result.policy.calibrationAndTestModified, false);
  assert.equal(result.policy.labelsRemainWeak, true);
  assert.equal(result.policy.sourceOffsetsPreserved, true);
  const originalWindows = result.examples.filter(item => item.id.startsWith("train-positive:weak-window:"));
  assert.equal(originalWindows.length, 2);
  assert.ok(originalWindows.every(item => item.text.length > 0 && item.text === item.text.trim() && item.text.includes("CAUSE")));
  assert.ok(originalWindows.every(item => item.provenance.split === "train"));
  const externalWindows = result.examples.filter(item => item.id.startsWith("external-reviewed:weak-window:"));
  assert.equal(externalWindows.length, 1);
  const externalWindow = externalWindows[0];
  const externalSource = inputs.find(item => item.id === "external-reviewed");
  assert.equal(externalWindow.rightsManifest, externalSource.rightsManifest);
  assert.equal(externalWindow.annotationProvenance, externalSource.annotationProvenance);
  assert.equal(externalWindow.provenance.workId, externalSource.provenance.workId);
  assert.equal(externalWindow.continuity.continuityId, externalSource.continuity.continuityId);
  assert.ok(externalWindow.continuity.sequenceOffset > externalSource.continuity.sequenceOffset);
  assert.equal(externalWindow.weakEvidenceWindow.sourceExampleId, externalSource.id);
  assert.equal(result.examples.some(item => item.id.startsWith("external-unreviewed:weak-window:")), false);
  assert.equal(result.examples.some(item => item.id.startsWith("external-source-annotation:weak-window:")), false);
  assert.equal(new Set(result.examples.map(item => item.id)).size, result.examples.length);
});

test("skips external windows that collide with the original span source offset", () => {
  const input = [example("external-offset-zero", {
    origin: "external-corpus",
    rightsReviewed: true,
    text: "CAUSE " + "neutral ".repeat(80)
  })];
  const result = augmentTrainingExamplesWithWeakEvidenceWindows(input, {
    windowChars: 120,
    stride: 60,
    signalDetector: (_task, window) => window.includes("CAUSE")
  });
  assert.equal(result.addedExamples, 0);
  assert.equal(result.examples.length, 1);
});

test("limits external weak windows to the low-recall narrative tasks", () => {
  const text = "CAUSE " + "neutral ".repeat(80);
  const inputs = [
    example("external-character", { origin: "external-corpus", rightsReviewed: true, task: "character", text }),
    example("external-memory", { origin: "external-corpus", rightsReviewed: true, task: "memory", text }),
    example("external-event", { origin: "external-corpus", rightsReviewed: true, task: "event", text }),
    example("external-causal", { origin: "external-corpus", rightsReviewed: true, task: "causal", text }),
    example("external-coherence", { origin: "external-corpus", rightsReviewed: true, task: "coherence", text }),
    example("external-dialogue", { origin: "external-corpus", rightsReviewed: true, task: "dialogue", text }),
    example("external-reference", { origin: "external-corpus", rightsReviewed: true, task: "reference", text }),
    example("external-temporal", { origin: "external-corpus", rightsReviewed: true, task: "temporal", text })
  ];
  const result = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, {
    windowChars: 120, stride: 60,
    signalDetector: () => true
  });
  const windowTasks = new Set(result.examples.filter(item => item.weakEvidenceWindow).map(item => item.task));
  assert.deepEqual([...windowTasks].sort(), ["causal", "character", "coherence", "event", "memory"]);
  assert.equal(result.policy.externalTaskAllowlist.length, 5);
  assert.equal(result.byOrigin["external-corpus"], 5);
});

test("does not duplicate short examples or invent windows without a local weak signal", () => {
  const inputs = [
    example("short", { text: "CAUSE short." }),
    example("long-no-cue", { text: "neutral ".repeat(100) })
  ];
  const result = augmentTrainingExamplesWithWeakEvidenceWindows(inputs, {
    windowChars: 100, stride: 50, signalDetector: (_task, window) => window.includes("CAUSE")
  });
  assert.equal(result.addedExamples, 0);
  assert.equal(result.examples.length, inputs.length);
});

test("selects deterministic windows and respects per-origin caps", () => {
  const text = "CAUSE " + "neutral ".repeat(20) + "CAUSE " +
    "neutral ".repeat(20) + "CAUSE " + "neutral ".repeat(20);
  const input = [example("many-cues", { text })];
  const options = {
    windowChars: 100, stride: 40, maxWindowsPerExample: 1,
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
  assert.throws(() => augmentTrainingExamplesWithWeakEvidenceWindows([duplicate], {
    maxWindowsPerExternalExample: 5, signalDetector: () => true
  }), /Configuración/u);
});

test("normalizes sliced evidence windows to NFC without mutating source narratives", () => {
  const text = "neutral ".repeat(10) + "CAUSE e\u0301 relation. " + "neutral ".repeat(60);
  const input = example("decomposed-source", { text });
  const result = augmentTrainingExamplesWithWeakEvidenceWindows([input], {
    windowChars: 120, stride: 60, signalDetector: (_task, window) => window.includes("CAUSE")
  });
  const windows = result.examples.filter(item => item.id.includes(":weak-window:"));
  assert.ok(windows.length > 0);
  assert.ok(windows.every(item => item.text === item.text.normalize("NFC") && item.text === item.text.trim()));
  assert.equal(input.text, text);
});
