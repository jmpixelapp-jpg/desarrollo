import test from "node:test";
import assert from "node:assert/strict";
import { literaryQualityAdapter } from "../dist/index.js";

const request = operation => ({
  requestId: "capability-test",
  projectId: "project-a",
  documentIds: ["document-a"],
  operation
});

test("advertises the complete implemented analysis capability registry", () => {
  const capabilities = literaryQualityAdapter.getCapabilities();
  assert.equal(capabilities.length, 28);
  assert.equal(new Set(capabilities).size, capabilities.length);
  assert.ok(Object.isFrozen(capabilities));
  for (const expected of [
    "text-quality", "style-metrics", "narrative-assertion-recurrence",
    "narrative-relationship-audit", "narrative-timeline-audit",
    "character-motivation-audit", "character-action-audit",
    "character-knowledge-audit", "character-memory-audit",
    "character-relationship-audit", "character-development-audit",
    "character-dialogue-audit", "dialogue-quality-audit",
    "conversation-flow-audit", "narrative-exposition-audit",
    "narrative-context-gap-audit", "narrative-preparation-audit",
    "narrative-subplot-audit", "narrative-causality-audit",
    "narrative-rhythm-audit", "narrative-conflict-audit",
    "character-narrative-agency-audit", "character-goal-decision-audit",
    "character-conflict-interaction-audit",
    "character-consequence-propagation-audit",
    "narrative-thread-impact-audit", "narrative-global-coherence-audit"
  ]) assert.ok(capabilities.includes(expected), "missing capability: " + expected);
});

test("validates every advertised operation identifier", () => {
  for (const operation of literaryQualityAdapter.getCapabilities()) {
    assert.doesNotThrow(() => literaryQualityAdapter.validateRequest(request(operation)));
  }
});

test("rejects an operation that is not implemented", () => {
  assert.throws(
    () => literaryQualityAdapter.validateRequest(request("automatic-manuscript-rewrite")),
    /no está implementada/u
  );
});

test("rejects malformed request identity and document lists", () => {
  assert.throws(() => literaryQualityAdapter.validateRequest(null), /solicitud/u);
  assert.throws(() => literaryQualityAdapter.validateRequest({
    ...request("text-quality"), requestId: " "
  }), /requestId/u);
  assert.throws(() => literaryQualityAdapter.validateRequest({
    ...request("text-quality"), documentIds: []
  }), /documentIds/u);
});

test("keeps the public capability list stable and does not imply automatic execution", () => {
  assert.equal(literaryQualityAdapter.areaId, "literary-quality");
  assert.equal(literaryQualityAdapter.contractVersion, "1.0.0");
  assert.ok(!literaryQualityAdapter.getCapabilities().includes("automatic-execution"));
});
