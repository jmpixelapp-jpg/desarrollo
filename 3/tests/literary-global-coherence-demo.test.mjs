import test from "node:test";
import assert from "node:assert/strict";
import { runGlobalCoherenceDemo } from "../scripts/run-global-coherence-demo.mjs";

test("demo adapta hallazgos editoriales tipados y ejecuta el pipeline real de coherencia global", async () => {
  const result = await runGlobalCoherenceDemo();
  assert.equal(result.status, "completed");
  assert.equal(result.operation, "narrative-global-coherence-audit");
  assert.equal(result.data.transport.producerId, "demo-editorial-findings-adapter-v1");
  assert.equal(result.data.report.indexedObservations, 2);
  assert.equal(result.data.report.indexedAudits, 2);
  assert.equal(result.data.report.indexedLinks, 1);
  assert.ok(result.data.report.signals.some(
    signal => signal.reason === "explicit-observation-contradiction"
  ));
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(result.omissions, []);
});
