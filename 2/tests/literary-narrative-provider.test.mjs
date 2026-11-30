import test from "node:test";
import assert from "node:assert/strict";
import {
  provideNarrativeAssertionRecurrence,
  NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION
} from "../dist/index.js";

function snapshot(overrides = {}) {
  return {
    projectId: "project-bridge",
    documentId: "chapter-bridge",
    revision: 8,
    language: "es",
    text: "La llave antigua apareció durante la tormenta. La llave antigua apareció durante la tormenta.",
    sourceFormat: "txt",
    ...overrides
  };
}

function request(overrides = {}) {
  return {
    requestId: "request-bridge",
    projectId: "project-bridge",
    documentIds: ["chapter-bridge"],
    operation: "narrative-assertion-recurrence",
    ...overrides
  };
}

test("provides a versioned narrative envelope from the real assertion recurrence producer", () => {
  const source = snapshot();
  const result = provideNarrativeAssertionRecurrence(request(), [source]);
  assert.equal(result.producerArea, "narrative-knowledge");
  assert.equal(result.contractVersion, NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION);
  assert.equal(result.projectId, source.projectId);
  assert.deepEqual(result.documentIds, [source.documentId]);
  const discovery = result.payload.assertionDiscovery;
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.references.length, 2);
  for (const reference of discovery.references) {
    assert.equal(reference.evidence.projectId, source.projectId);
    assert.equal(reference.evidence.documentId, source.documentId);
    assert.equal(reference.evidence.revision, source.revision);
    assert.equal(source.text.slice(reference.evidence.start, reference.evidence.end), reference.evidence.excerpt);
  }
  assert.equal(source.text, snapshot().text);
});

test("does not produce narrative input for unrelated literary operations", () => {
  assert.equal(provideNarrativeAssertionRecurrence(
    request({ operation: "text-quality" }),
    [snapshot()]
  ), undefined);
});

test("preserves partial producer state when the caller constrains the reference budget", () => {
  const result = provideNarrativeAssertionRecurrence(
    request({ budgets: { maxItems: 1 } }),
    [snapshot()]
  );
  const discovery = result.payload.assertionDiscovery;
  assert.equal(discovery.status, "partial");
  assert.equal(discovery.references.length, 1);
  assert.ok(discovery.warnings.length > 0);
  assert.ok(discovery.omissions.length > 0);
});

test("rejects snapshots that do not match the requested project and document", () => {
  assert.throws(() => provideNarrativeAssertionRecurrence(
    request(),
    [snapshot({ documentId: "other-document" })]
  ), /no coincide/u);
});

test("requires one document for the current single-document literary handler", () => {
  assert.throws(() => provideNarrativeAssertionRecurrence(
    request({ documentIds: ["chapter-bridge", "chapter-other"] }),
    [snapshot(), snapshot({ documentId: "chapter-other" })]
  ), /exactamente un documento/u);
});
