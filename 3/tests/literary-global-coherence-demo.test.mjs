import test from "node:test";
import assert from "node:assert/strict";
import { runGlobalCoherenceDemo } from "../scripts/run-global-coherence-demo.mjs";

test("demo ejecuta el pipeline real de coherencia global con evidencia UTF-16 exacta", async () => {
  const result = await runGlobalCoherenceDemo();
  assert.equal(result.status, "completed");
  assert.equal(result.operation, "narrative-global-coherence-audit");
  assert.equal(result.data.report.indexedObservations, 2);
  assert.equal(result.data.report.indexedAudits, 2);
  assert.equal(result.data.report.indexedLinks, 1);
  assert.ok(result.data.report.signals.some(
    signal => signal.reason === "explicit-observation-contradiction"
  ));
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.omissions, []);
});
