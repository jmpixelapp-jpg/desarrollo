import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeRhythm } from "../dist/index.js";

const text = "La puerta se abrió. El enemigo apareció. Nadie respiró. La batalla comenzó.";
const snapshot = { projectId: "p", documentId: "d", revision: 4,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 4,
    start, end: start + excerpt.length, excerpt };
}
function beat(id, sceneId, excerpt, order, level, movement = "hold", fn = "action", overrides = {}) {
  return { beatId: id, sceneId, status: "supported", beatFunction: fn,
    tensionMovement: movement, tensionLevel: level, chronologyOrder: order,
    evidence: evidence(excerpt), ...overrides };
}
function scene(id, order, wordCount, beats, overrides = {}) {
  return { sceneId: id, sceneOrder: order, status: "supported", wordCount, beats, ...overrides };
}
function audit(scenes, options = {}) {
  return auditNarrativeRhythm({ requestId: "rhythm", snapshot, scenes, ...options });
}

test("summarizes tension, range, beat density and functions per scene", () => {
  const result = audit([scene("s1", 1, 1000, [
    beat("b1", "s1", "La puerta se abrió.", 1, 3, "rise", "action"),
    beat("b2", "s1", "El enemigo apareció.", 2, 7, "peak", "revelation")
  ])]);
  const summary = result.sceneSummaries[0];
  assert.equal(summary.averageTension, 5);
  assert.equal(summary.minimumTension, 3);
  assert.equal(summary.maximumTension, 7);
  assert.equal(summary.tensionRange, 4);
  assert.equal(summary.beatsPerThousandWords, 2);
  assert.equal(summary.functionCounts.revelation, 1);
});

test("calculates the overall average only from supported beats", () => {
  const result = audit([scene("s1", 1, 100, [
    beat("b1", "s1", "La puerta se abrió.", 1, 2),
    beat("b2", "s1", "El enemigo apareció.", 2, 8, "hold", "action", { status: "ambiguous" })
  ])]);
  assert.equal(result.overallAverageTension, 2);
  assert.equal(result.excludedAmbiguousBeats, 1);
});

test("reports a sharp shift between adjacent scenes when the configured threshold is reached", () => {
  const result = audit([
    scene("s1", 1, 500, [beat("a", "s1", "La puerta se abrió.", 1, 2)]),
    scene("s2", 2, 500, [beat("b", "s2", "El enemigo apareció.", 2, 8)])
  ]);
  assert.ok(result.signals.some(item => item.reason === "sharp-tension-shift-between-scenes"));
});

test("does not report a tension shift below threshold", () => {
  const result = audit([
    scene("s1", 1, 500, [beat("a", "s1", "La puerta se abrió.", 1, 3)]),
    scene("s2", 2, 500, [beat("b", "s2", "El enemigo apareció.", 2, 6)])
  ]);
  assert.ok(!result.signals.some(item => item.reason === "sharp-tension-shift-between-scenes"));
});

test("reports long scenes with high annotated tension without judging them defective", () => {
  const result = audit([scene("s1", 1, 1800, [
    beat("a", "s1", "La puerta se abrió.", 1, 8),
    beat("b", "s1", "El enemigo apareció.", 2, 8)
  ])]);
  assert.ok(result.signals.some(item => item.reason === "long-scene-with-high-annotated-tension"));
});

test("reports a terminal peak without a subsequent release annotation", () => {
  const result = audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 4, "rise"),
    beat("b", "s1", "El enemigo apareció.", 2, 10, "peak")
  ])]);
  assert.ok(result.signals.some(item => item.reason === "peak-without-subsequent-annotated-release"));
});

test("does not report a peak when a later release is annotated", () => {
  const result = audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 10, "peak"),
    beat("b", "s1", "Nadie respiró.", 2, 3, "release")
  ])]);
  assert.ok(!result.signals.some(item => item.reason === "peak-without-subsequent-annotated-release"));
});

test("excludes ambiguous scenes and their beats", () => {
  const result = audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 9)
  ], { status: "ambiguous" })]);
  assert.equal(result.indexedScenes, 0);
  assert.equal(result.indexedBeats, 0);
  assert.equal(result.excludedAmbiguousScenes, 1);
  assert.equal(result.excludedAmbiguousBeats, 1);
});

test("validates exact evidence, revision and scene ownership", () => {
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 4, "hold", "action", {
      evidence: { ...evidence("La puerta se abrió."), revision: 5 }
    })
  ])]), /snapshot/u);
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("a", "elsewhere", "La puerta se abrió.", 1, 4)
  ])]), /no coincide/u);
});

test("validates tension, order, enumerations and word count", () => {
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 11)
  ])]), /tensionLevel/u);
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", -1, 4)
  ])]), /chronologyOrder/u);
  assert.throws(() => audit([scene("s1", 1, -1, [])]), /wordCount/u);
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 4, "unknown", "invalid")
  ])]), /beatFunction/u);
});

test("rejects duplicate scene IDs, beat IDs, evidence and scene order", () => {
  const first = scene("s1", 1, 500, [beat("a", "s1", "La puerta se abrió.", 1, 4)]);
  assert.throws(() => audit([first, first]), /sceneId duplicado/u);
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("same", "s1", "La puerta se abrió.", 1, 4),
    beat("same", "s1", "El enemigo apareció.", 2, 5)
  ])]), /beatId duplicado/u);
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 4),
    beat("b", "s1", "La puerta se abrió.", 2, 5)
  ])]), /Evidencia de beat duplicada/u);
  assert.throws(() => audit([
    scene("s1", 1, 500, [beat("a", "s1", "La puerta se abrió.", 1, 4)]),
    scene("s2", 1, 500, [beat("b", "s2", "El enemigo apareció.", 1, 4)])
  ]), /sceneOrder duplicado/u);
});

test("validates configurable thresholds and resource limits", () => {
  assert.throws(() => audit([], { tensionShiftThreshold: 0 }), /tensionShiftThreshold/u);
  assert.throws(() => audit([], { longSceneWordThreshold: 0 }), /longSceneWordThreshold/u);
  assert.throws(() => auditNarrativeRhythm({
    requestId: "x", snapshot: { ...snapshot, text: "x".repeat(2_000_001) }, scenes: []
  }), /2.000.000/u);
  assert.throws(() => auditNarrativeRhythm({
    requestId: "x", snapshot, scenes: Array(5_001).fill(null)
  }), /5.000/u);
  assert.throws(() => audit([scene("s1", 1, 500,
    Array(20_001).fill(null))]), /20.000/u);
});

test("sorts scenes and beats by declared narrative chronology", () => {
  const result = audit([
    scene("s2", 2, 500, [beat("b", "s2", "El enemigo apareció.", 20, 8)]),
    scene("s1", 1, 500, [beat("a", "s1", "La puerta se abrió.", 10, 2)])
  ]);
  assert.deepEqual(result.sceneSummaries.map(item => item.sceneId), ["s1", "s2"]);
});

test("returns deterministic immutable reports without mutating source data", () => {
  const scenes = [scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 4)
  ])];
  const first = audit(scenes);
  assert.deepEqual(first, audit(scenes));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.sceneSummaries));
  assert.ok(Object.isFrozen(first.sceneSummaries[0].functionCounts));
  assert.ok(Object.isFrozen(first.signals));
  assert.equal(scenes.length, 1);
});

test("handles scenes without supported beats without inventing zero tension", () => {
  const result = audit([scene("s1", 1, 700, [])]);
  assert.equal(result.sceneSummaries[0].averageTension, null);
  assert.equal(result.sceneSummaries[0].beatsPerThousandWords, 0);
  assert.equal(result.overallAverageTension, null);
});

test("keeps exposition, reflection, dialogue and action as separate functions", () => {
  const result = audit([scene("s1", 1, 700, [
    beat("a", "s1", "La puerta se abrió.", 1, 2, "hold", "exposition"),
    beat("b", "s1", "El enemigo apareció.", 2, 5, "rise", "dialogue"),
    beat("c", "s1", "Nadie respiró.", 3, 8, "peak", "reflection")
  ])]);
  assert.equal(result.sceneSummaries[0].functionCounts.exposition, 1);
  assert.equal(result.sceneSummaries[0].functionCounts.dialogue, 1);
  assert.equal(result.sceneSummaries[0].functionCounts.reflection, 1);
});

test("flags a peak without a release even when later beats maintain tension and rejects duplicate beat chronology", () => {
  const result = audit([scene("s1", 1, 500, [
    beat("a", "s1", "La puerta se abrió.", 1, 10, "peak"),
    beat("b", "s1", "El enemigo apareció.", 2, 8, "hold")
  ])]);
  assert.ok(result.signals.some(item => item.reason === "peak-without-subsequent-annotated-release"));
  assert.throws(() => audit([scene("s1", 1, 500, [
    beat("c", "s1", "La puerta se abrió.", 1, 4),
    beat("d", "s1", "El enemigo apareció.", 1, 5)
  ])]), /chronologyOrder duplicado/u);
});
