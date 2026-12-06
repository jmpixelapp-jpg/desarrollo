import test from "node:test";
import assert from "node:assert/strict";
import {
  NarrativeMemoryStore,
  NARRATIVE_MEMORY_FORMAT
} from "../dist/narrative-memory-store.js";

function fact(id, value, validFrom = 0, validTo = 10) {
  return {
    id, entityId: "character:mara", predicate: "location", value, confidence: 0.9,
    validFrom, validTo,
    evidence: {
      documentId: "doc-1", workId: "work-1", unitId: "chapter-" + id,
      sourceId: "project-original-1", evidenceId: "evidence-" + id
    }
  };
}

test("retains evidence-backed narrative facts and detects overlapping contradictions", () => {
  const memory = new NarrativeMemoryStore();
  memory.add(fact("m1", "north tower"));
  const result = memory.add(fact("m2", "south tower", 5, 12));
  assert.equal(result.conflicts.length, 1);
  assert.equal(result.conflicts[0].reason, "overlapping-values");
  assert.equal(memory.contradictions().length, 1);
  assert.equal(memory.retrieve("character:mara", "location").length, 2);
});

test("does not flag facts whose narrative intervals do not overlap", () => {
  const memory = new NarrativeMemoryStore();
  memory.add(fact("m1", "north tower", 0, 4));
  memory.add(fact("m2", "south tower", 5, 12));
  assert.equal(memory.contradictions().length, 0);
});

test("supersedes only an active fact for the same entity and predicate", () => {
  const memory = new NarrativeMemoryStore();
  memory.add(fact("m1", "north tower"));
  memory.supersede("m1", fact("m2", "south tower", 0, 10));
  assert.deepEqual(memory.retrieve("character:mara", "location").map(item => item.id), ["m2"]);
  assert.equal(memory.contradictions().length, 0);
  assert.throws(() => memory.supersede("m1", fact("m3", "west gate")), /No existe un hecho activo/u);
  assert.throws(() => memory.supersede("m2", {
    ...fact("m3", "west gate"), predicate: "age"
  }), /conservar entityId y predicate/u);
});

test("round-trips a versioned snapshot and rejects duplicate identifiers", () => {
  const memory = new NarrativeMemoryStore();
  memory.add(fact("m1", "north tower"));
  const snapshot = memory.exportSnapshot();
  assert.equal(snapshot.format, NARRATIVE_MEMORY_FORMAT);
  const restored = new NarrativeMemoryStore(JSON.parse(JSON.stringify(snapshot)));
  assert.deepEqual(restored.retrieve("character:mara"), memory.retrieve("character:mara"));
  assert.throws(() => new NarrativeMemoryStore({
    ...snapshot, facts: [snapshot.facts[0], snapshot.facts[0]]
  }), /duplicado/u);
});
