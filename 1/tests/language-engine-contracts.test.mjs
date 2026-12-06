import assert from "node:assert/strict";
import test from "node:test";
import {
  reconcileRuntime30Evidence,
  type Runtime30Evidence,
} from "../dist/language-engine-contracts.js";

function item(
  evidenceId: string,
  status: Runtime30Evidence["status"],
  layer: Runtime30Evidence["layer"] = "semantics",
): Runtime30Evidence {
  return {
    evidenceId,
    engine: "linguistic-specialist",
    engineVersion: "0.1.0",
    languageTag: "en",
    layer,
    status,
    payload: { reading: evidenceId },
    scoreMeaning: "test fixture; not a probability",
    sourceKind: "project-owned",
    provenance: ["internal-test-fixture"],
  };
}

test("selects a single supported reading without dropping the evidence ledger", () => {
  const evidence = [item("one", "supported"), item("two", "candidate")];
  const result = reconcileRuntime30Evidence(evidence);
  assert.equal(result.status, "resolved");
  assert.deepEqual(result.selectedEvidenceIds, ["one"]);
  assert.equal(result.evidence.length, 2);
  assert.deepEqual(result.unresolvedEvidenceIds, ["two"]);
});

test("preserves ambiguity when multiple readings are supported", () => {
  const result = reconcileRuntime30Evidence([
    item("one", "supported"),
    item("two", "supported"),
  ]);
  assert.equal(result.status, "ambiguous");
  assert.deepEqual(result.selectedEvidenceIds, []);
  assert.deepEqual(result.unresolvedEvidenceIds, ["one", "two"]);
});

test("does not resolve supported evidence when a contradiction overlaps", () => {
  const result = reconcileRuntime30Evidence([
    {
      ...item("one", "supported"),
      span: { start: 0, end: 4 },
    },
    {
      ...item("counter", "contradicted"),
      span: { start: 3, end: 7 },
    },
  ]);
  assert.equal(result.status, "ambiguous");
  assert.deepEqual(result.selectedEvidenceIds, []);
});

test("abstains when no evidence is supported", () => {
  const result = reconcileRuntime30Evidence([
    item("candidate", "candidate"),
    item("unavailable", "unavailable"),
  ]);
  assert.equal(result.status, "insufficient-evidence");
  assert.deepEqual(result.selectedEvidenceIds, []);
});
