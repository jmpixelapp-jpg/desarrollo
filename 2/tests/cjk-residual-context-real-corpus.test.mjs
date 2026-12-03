import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

test("DATA-100 ejecuta diagnóstico contextual sobre el corpus real DATA-30 y DATA-92 a DATA-100", async t => {
  const { stdout } = await execFileAsync(
    process.execPath,
    ["scripts/report-cjk-residual-contexts.mjs"],
    { cwd: process.cwd(), maxBuffer: 8 * 1024 * 1024 }
  );
  const summary = JSON.parse(stdout);
  assert.equal(summary.status, "complete");
  assert.equal(summary.sourceDocuments, 2813);
  assert.equal(summary.partialDocuments, 0);
  assert.equal(summary.languages.length, 3);
  assert.deepEqual(summary.languages.map(item => item.language), ["zh", "ja", "th"]);
  assert.equal(summary.targetDocuments,
    summary.languages.reduce((total, item) => total + item.documents, 0));
  assert.ok(summary.contextPatterns > 0);
  assert.ok(summary.recurringResidualFingerprints >= 0);

  const reportPath = resolve(process.cwd(), "reports/cjk-residual-context-diagnostics-30-97.json");
  const report = JSON.parse(await readFile(reportPath, "utf8"));
  assert.equal(report.sourceDocumentCount, 2813);
  assert.equal(report.targetDocumentCount, summary.targetDocuments);
  assert.equal(report.sourceTextIncluded, false);
  assert.equal(report.documentIdentifiersIncluded, false);
  assert.equal(report.diagnostics.sourceTextIncluded, false);
  assert.equal(report.diagnostics.documentIdentifiersIncluded, false);
  assert.ok(report.diagnostics.recurringResiduals.every(item =>
    /^[a-f0-9]{64}$/.test(item.fingerprint)));
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes("A2-DATA100-zh"), false);
  assert.equal(serialized.includes("A2-DATA100-ja"), false);
  assert.equal(serialized.includes("A2-DATA100-th"), false);

  t.diagnostic(stdout.trim());
});
