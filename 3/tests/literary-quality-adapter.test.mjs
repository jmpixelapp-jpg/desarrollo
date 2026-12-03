import test from "node:test";
import assert from "node:assert/strict";
import { literaryQualityAdapter, LITERARY_OPERATION_IDS } from "../dist/index.js";

const request = operation => ({
  requestId: "capability-test",
  projectId: "project-a",
  documentIds: ["document-a"],
  operation
});

test("advertises only operations connected to the built-in snapshot handler registry", () => {
  const capabilities = literaryQualityAdapter.getCapabilities();
  assert.deepEqual(capabilities, [
    "text-quality",
    "style-metrics",
    "narrative-entity-recurrence",
    "narrative-assertion-recurrence",
    "narrative-perspective-audit",
    "narrative-relationship-audit",
    "narrative-timeline-audit",
    "character-motivation-audit",
    "character-action-audit",
    "character-knowledge-audit",
    "character-memory-audit",
    "character-relationship-audit",
    "character-dialogue-audit",
    "conversation-flow-audit",
    "dialogue-quality-audit",
    "character-conflict-interaction-audit",
    "character-consequence-propagation-audit",
    "character-narrative-agency-audit",
    "character-goal-decision-audit",
    "narrative-context-gap-audit",
    "narrative-exposition-audit",
    "narrative-preparation-audit",
    "narrative-subplot-audit",
    "narrative-causality-audit",
    "narrative-rhythm-audit",
    "narrative-conflict-audit",
    "narrative-thread-impact-audit",
    "character-development-audit",
    "narrative-open-thread-findings",
    "editorial-prioritized-report",
    "editorial-analysis-workflow",
    "narrative-global-coherence-audit",
    "multilingual-document-understanding",
    "multilingual-document-understanding-batch"
  ]);
  assert.equal(new Set(capabilities).size, capabilities.length);
  assert.ok(Object.isFrozen(capabilities));
});

test("validates every advertised operation identifier", () => {
  for (const operation of literaryQualityAdapter.getCapabilities()) {
    assert.doesNotThrow(() => literaryQualityAdapter.validateRequest(request(operation)));
  }
});

test("distinguishes recognized operation IDs from currently executable built-in capabilities", () => {
  assert.equal(LITERARY_OPERATION_IDS.length, 34);
  assert.ok(LITERARY_OPERATION_IDS.includes("narrative-causality-audit"));
  assert.ok(!literaryQualityAdapter.getCapabilities().includes("narrative-causality-audit"));
  assert.doesNotThrow(() => literaryQualityAdapter.validateRequest(request("narrative-causality-audit")));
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
