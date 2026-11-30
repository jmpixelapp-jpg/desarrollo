import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeExposition } from "../dist/index.js";

const text = "La puerta estaba abierta. —La puerta está abierta— dijo Ana. Luis respondió. El viento entró.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt };
}
function block(id, excerpt, mode, overrides = {}, from = 0) {
  return { blockId: id, sceneId: "s1", blockOrder: 1, mode,
    status: "supported", evidence: evidence(excerpt, from), ...overrides };
}
function audit(blocks, overrides = {}) {
  return auditNarrativeExposition({ requestId: "expo", snapshot, blocks, ...overrides });
}

test("reports information explicitly shared by narration and dialogue", () => {
  const result = audit([
    block("n", "La puerta estaba abierta.", "narration", { informationIds: ["door"] }),
    block("d", "—La puerta está abierta— dijo Ana.", "dialogue", {
      informationIds: ["door"], blockOrder: 2
    }, 26)
  ]);
  assert.ok(result.signals.some(signal =>
    signal.reason === "information-repeated-across-narration-and-dialogue" &&
    signal.informationIds?.[0] === "door"));
});

test("does not compare different information identifiers", () => {
  const result = audit([
    block("n", "La puerta estaba abierta.", "narration", { informationIds: ["door"] }),
    block("d", "—La puerta está abierta— dijo Ana.", "dialogue", {
      informationIds: ["window"], blockOrder: 2
    }, 26)
  ]);
  assert.ok(!result.signals.some(signal =>
    signal.reason === "information-repeated-across-narration-and-dialogue"));
});

test("measures narration and dialogue word shares", () => {
  const result = audit([
    block("n", "La puerta estaba abierta.", "narration"),
    block("d", "Luis respondió.", "dialogue", { blockOrder: 2 }, 66)
  ]);
  const scene = result.sceneDistributions[0];
  assert.ok(scene.narrationWords > 0);
  assert.ok(scene.dialogueWords > 0);
  assert.equal(scene.totalWords, scene.narrationWords + scene.dialogueWords);
});

test("flags narration-dominant scenes only above minimum word count", () => {
  const result = audit([
    block("n", "La puerta estaba abierta.", "narration"),
    block("d", "Luis respondió.", "dialogue", { blockOrder: 2 }, 66)
  ], { minSceneWords: 1, narrativeDominanceRatio: 0.6 });
  assert.ok(result.signals.some(signal => signal.reason === "narration-dominates-scene"));
});

test("flags dialogue-dominant scenes only above minimum word count", () => {
  const result = audit([
    block("n", "Luis respondió.", "narration"),
    block("d", "—La puerta está abierta— dijo Ana.", "dialogue", { blockOrder: 2 }, 26)
  ], { minSceneWords: 1, dialogueDominanceRatio: 0.6 });
  assert.ok(result.signals.some(signal => signal.reason === "dialogue-dominates-scene"));
});

test("does not apply dominance ratios below minimum scene size", () => {
  const result = audit([
    block("n", "La puerta estaba abierta.", "narration"),
    block("d", "Luis respondió.", "dialogue", { blockOrder: 2 }, 66)
  ], { minSceneWords: 1000, narrativeDominanceRatio: 0.6 });
  assert.ok(!result.signals.some(signal =>
    signal.reason === "narration-dominates-scene" || signal.reason === "dialogue-dominates-scene"));
});

test("isolates scene distributions and comparisons", () => {
  const result = audit([
    block("n", "La puerta estaba abierta.", "narration", { informationIds: ["door"] }),
    block("d", "—La puerta está abierta— dijo Ana.", "dialogue", {
      sceneId: "s2", informationIds: ["door"], blockOrder: 2
    }, 26)
  ]);
  assert.equal(result.indexedScenes, 2);
  assert.ok(!result.signals.some(signal =>
    signal.reason === "information-repeated-across-narration-and-dialogue"));
});

test("excludes ambiguous blocks from all metrics", () => {
  const result = audit([block("a", "La puerta estaba abierta.", "narration", {
    status: "ambiguous"
  })]);
  assert.equal(result.excludedAmbiguousBlocks, 1);
  assert.equal(result.indexedBlocks, 0);
  assert.equal(result.sceneDistributions.length, 0);
});

test("validates exact evidence and duplicate block IDs", () => {
  assert.throws(() => audit([block("bad", "La puerta estaba abierta.", "narration", {
    evidence: { ...evidence("La puerta estaba abierta."), revision: 8 }
  })]), /snapshot/u);
  assert.throws(() => audit([
    block("same", "La puerta estaba abierta.", "narration"),
    block("same", "—La puerta está abierta— dijo Ana.", "dialogue", { blockOrder: 2 }, 26)
  ]), /blockId duplicado/u);
});

test("validates information identifiers and enums", () => {
  assert.throws(() => audit([block("dup", "La puerta estaba abierta.", "narration", {
    informationIds: ["door", "door"]
  })]), /duplicados/u);
  assert.throws(() => audit([block("mode", "La puerta estaba abierta.", "narrative")]), /mode/u);
  assert.throws(() => audit([block("status", "La puerta estaba abierta.", "narration", {
    status: "maybe"
  })]), /status/u);
});

test("validates thresholds and text budget", () => {
  assert.throws(() => audit([], { minSceneWords: 0 }), /minSceneWords/u);
  assert.throws(() => audit([], { narrativeDominanceRatio: 0.5 }), /narrativeDominanceRatio/u);
  const oversized = { ...snapshot, text: "x".repeat(2_000_001) };
  assert.throws(() => auditNarrativeExposition({ requestId: "x", snapshot: oversized, blocks: [] }), /2.000.000/u);
});

test("retains all distinct evidence blocks for a shared information identifier", () => {
  const result = audit([
    block("n1", "La puerta estaba abierta.", "narration", { informationIds: ["door"] }),
    block("n2", "La puerta estaba abierta.", "narration", {
      informationIds: ["door"], blockOrder: 2
    }, 0),
    block("d1", "—La puerta está abierta— dijo Ana.", "dialogue", {
      informationIds: ["door"], blockOrder: 3
    }, 26)
  ]);
  const signal = result.signals.find(item =>
    item.reason === "information-repeated-across-narration-and-dialogue");
  assert.deepEqual(signal.blockIds, ["n1", "n2", "d1"]);
  assert.equal(signal.evidence.length, 3);
});

test("returns deterministic frozen reports without changing the manuscript", () =>
  const blocks = [block("n", "La puerta estaba abierta.", "narration")];
  const before = snapshot.text;
  const result = audit(blocks);
  assert.deepEqual(result, audit(blocks));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.sceneDistributions));
  assert.ok(Object.isFrozen(result.signals));
  assert.equal(snapshot.text, before);
});
