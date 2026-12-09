import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeStoryGraph } from "../dist/narrative-story-graph.js";

test("reports duplicated entity identifiers instead of silently merging entities", () => {
  const value = {
    workId: "w", storyId: "s",
    segments: [{ id: "seg", text: "Ana.", sequenceIndex: 0 }],
    characters: [
      { id: "ana", canonicalName: "Ana", aliases: [] },
      { id: "ana", canonicalName: "Ana María", aliases: [] }
    ],
    events: [], references: [], dialogueTurns: [], memories: [],
    temporalBefore: [], causal: [], coherenceClaims: []
  };
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "ID_DUPLICATE"));
});
