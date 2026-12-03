import test from "node:test";
import assert from "node:assert/strict";
import { analyzeDocumentSnapshotJSON, runDocumentUnderstandingCli } from "../scripts/analyze-document-understanding.mjs";

const snapshot = {
  projectId: "cli-project",
  documentId: "chapter-1",
  revision: 4,
  language: "es",
  sourceFormat: "txt",
  text: 'Ana dijo: “Ella no puede volver porque llueve”.'
};

test("accepts one original snapshot JSON and returns document-level evidence", () => {
  const report = analyzeDocumentSnapshotJSON(JSON.stringify(snapshot));
  assert.equal(report.projectId, snapshot.projectId);
  assert.equal(report.documentId, snapshot.documentId);
  assert.equal(report.revision, snapshot.revision);
  assert.equal(report.language, "es");
  assert.ok(report.counts.sentences > 0);
  assert.ok(report.dialogueAttribution.candidates.some(item => item.speechCue === "dijo"));
});

test("rejects malformed JSON and non-object snapshots", () => {
  assert.throws(() => analyzeDocumentSnapshotJSON("{"), /JSON válido/u);
  assert.throws(() => analyzeDocumentSnapshotJSON("[]"), /objeto/u);
});

test("stdin mode emits a machine-readable report without changing source", async () => {
  const output = { value: "", write(chunk) { this.value += chunk; } };
  const errors = { value: "", write(chunk) { this.value += chunk; } };
  const code = await runDocumentUnderstandingCli([], {
    stdinText: JSON.stringify(snapshot),
    stdout: output,
    stderr: errors
  });
  assert.equal(code, 0);
  assert.equal(errors.value, "");
  const report = JSON.parse(output.value);
  assert.equal(report.documentId, "chapter-1");
  assert.equal(snapshot.text, 'Ana dijo: “No puede volver porque llueve”.');
});

test("help mode documents file and stdin usage", async () => {
  const output = { value: "", write(chunk) { this.value += chunk; } };
  const code = await runDocumentUnderstandingCli(["--help"], {stdout:output});
  assert.equal(code, 0);
  assert.match(output.value, /snapshot\.json/u);
  assert.match(output.value, /stdin/u);
});

test("invalid payload returns a nonzero result and a readable error", async () => {
  const output = { value: "", write(chunk) { this.value += chunk; } };
  const errors = { value: "", write(chunk) { this.value += chunk; } };
  const code = await runDocumentUnderstandingCli([], {stdinText:"not-json",stdout:output,stderr:errors});
  assert.equal(code, 1);
  assert.match(errors.value, /JSON válido/u);
});
