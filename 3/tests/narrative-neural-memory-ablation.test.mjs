import assert from "node:assert/strict";
import test from "node:test";
import { buildNarrativeMemoryCueOnlyAblation } from "../dist/narrative-neural-memory-ablation.js";

const detector = (_task, text) => /recuerda|recordó|remember/i.test(text);

test("cue-only ablation changes only v2 prior-context memory labels", () => {
  const examples = [
    { id: "anchor-positive", task: "memory", label: "signal-present", text: "Ana lleva el anillo.", annotationProvenance: { ruleId: "memory-prior-context-lexical-anchor-v4" } },
    { id: "anchor-negative", task: "memory", label: "signal-absent", text: "Ana recuerda la promesa.", annotationProvenance: { ruleId: "memory-prior-context-lexical-anchor-v4" } },
    { id: "cue-only", task: "memory", label: "signal-present", text: "Ana recuerda la promesa.", annotationProvenance: { ruleId: "memory-cue-v2" } },
    { id: "other-task", task: "event", label: "signal-absent", text: "Ana lleva el anillo.", annotationProvenance: { ruleId: "memory-prior-context-lexical-anchor-v4" } }
  ];
  const result = buildNarrativeMemoryCueOnlyAblation(examples, detector);
  assert.equal(result.eligibleExamples, 2);
  assert.equal(result.changedExamples, 2);
  assert.equal(result.combinedPositiveExamples, 1);
  assert.equal(result.cueOnlyPositiveExamples, 1);
  assert.equal(result.labelsByExampleId.get("anchor-positive"), "signal-absent");
  assert.equal(result.labelsByExampleId.get("anchor-negative"), "signal-present");
  assert.equal(result.labelsByExampleId.has("cue-only"), false);
  assert.equal(result.labelsByExampleId.has("other-task"), false);
  assert.equal(examples[0].label, "signal-present");
});

test("cue-only ablation is deterministic and reports unchanged labels", () => {
  const examples = [
    { id: "same-positive", task: "memory", label: "signal-present", text: "Ana recuerda el mapa.", annotationProvenance: { ruleId: "memory-prior-context-lexical-anchor-v4" } },
    { id: "same-negative", task: "memory", label: "signal-absent", text: "El tren llegó tarde.", annotationProvenance: { ruleId: "memory-prior-context-lexical-anchor-v4" } }
  ];
  const first = buildNarrativeMemoryCueOnlyAblation(examples, detector);
  const second = buildNarrativeMemoryCueOnlyAblation(examples, detector);
  assert.deepEqual([...first.labelsByExampleId], [...second.labelsByExampleId]);
  assert.equal(first.changedExamples, 0);
  assert.equal(first.eligibleExamples, 2);
});

test("cue-only ablation rejects duplicate or invalid example identities", () => {
  const duplicate = [
    { id: "same", task: "memory", label: "signal-absent", text: "A", annotationProvenance: { ruleId: "memory-prior-context-lexical-anchor-v4" } },
    { id: "same", task: "event", label: "signal-absent", text: "B" }
  ];
  assert.throws(() => buildNarrativeMemoryCueOnlyAblation(duplicate, detector), /unique/u);
  assert.throws(() => buildNarrativeMemoryCueOnlyAblation([], null), /signal detector/u);
});
