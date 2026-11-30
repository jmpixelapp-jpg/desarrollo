import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeGlobalCoherenceTransport,
  NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_VERSION
} from "../dist/index.js";

const snapshot = {
  projectId: "project-a", documentId: "document-a", revision: 7,
  language: "es", sourceFormat: "txt", text: "Mara guardó la carta."
};
const dto = (overrides = {}) => ({
  contractVersion: "1.0.0",
  producerArea: "literary-host",
  producerId: "host-review",
  projectId: "project-a",
  documentId: "document-a",
  revision: 7,
  observations: [],
  links: [],
  ...overrides
});

test("exports the initial transport contract version", () => {
  assert.equal(NARRATIVE_GLOBAL_COHERENCE_TRANSPORT_VERSION, "1.0.0");
});
test("adapts a versioned host envelope and preserves its typed collections", () => {
  const observations = [{ observationId: "o1" }];
  const links = [{ linkId: "l1" }];
  const result = adaptNarrativeGlobalCoherenceTransport(snapshot, dto({ observations, links }));
  assert.equal(result.contractVersion, "1.0.0");
  assert.equal(result.producerId, "host-review");
  assert.equal(result.observations, observations);
  assert.equal(result.links, links);
  assert.ok(Object.isFrozen(result));
});
test("rejects missing, future, or incompatible contract versions", () => {
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot, {}), /contractVersion/u);
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ contractVersion: "2.0.0" })), /no es compatible/u);
});
test("rejects a producer area that is not the orchestration host", () => {
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ producerArea: "narrative-knowledge" })), /producerArea/u);
});
test("requires a bounded producer identifier", () => {
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ producerId: "" })), /producerId/u);
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ producerId: "x".repeat(129) })), /producerId/u);
});
test("rejects project, document, and revision mismatches", () => {
  for (const change of [
    { projectId: "other" }, { documentId: "other" }, { revision: 8 }
  ]) {
    assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot, dto(change)),
      /no coincide con el proyecto, documento y revisión/u);
  }
});
test("requires bounded observation and link arrays", () => {
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ observations: null })), /observations/u);
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ links: null })), /links/u);
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ observations: Array(10_001).fill({}) })), /hasta 10.000/u);
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot,
    dto({ links: Array(20_001).fill({}) })), /hasta 20.000/u);
});
test("rejects non-object transport inputs", () => {
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot, null), /DTO de transporte/u);
  assert.throws(() => adaptNarrativeGlobalCoherenceTransport(snapshot, []), /DTO de transporte/u);
});
