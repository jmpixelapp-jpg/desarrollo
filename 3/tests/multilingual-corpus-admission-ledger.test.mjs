import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { auditMultilingualCorpusAdmissionLedger, computeAdmissionLedgerEventHash } from "../scripts/multilingual-corpus-admission-ledger.mjs";

function event(sequence, previousEventHash, eventId, responseId, eventType, payload, occurredAt = "2026-12-01T14:00:00Z") {
  const row = { eventId, sequence, previousEventHash, eventType, responseId, occurredAt, payload };
  return { ...row, eventHash: computeAdmissionLedgerEventHash(row) };
}
function admission(previous = "0".repeat(64)) {
  return event(1, previous, "event:001", "response:es-mx:001", "admission-authorized", {
    authorizationId: "authorization:001", authorizedByReference: "officer:001",
    authorReference: "author:001", reviewerReferences: ["reviewer:001", "reviewer:002"],
    rationaleReference: "vault:rationale/001", policyVersion: "policy:v1",
    prerequisitesSatisfied: true, decision: "admit", authorizedAt: "2026-12-01T14:00:00Z"
  });
}
async function audit(t, events) {
  const root = await mkdtemp(path.join(os.tmpdir(), "admission-ledger-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = path.join(root, "ledger.jsonl");
  await writeFile(file, events.map(x => JSON.stringify(x)).join("\n") + (events.length ? "\n" : ""), "utf8");
  return auditMultilingualCorpusAdmissionLedger(file);
}

test("valida ledger encadenado sin afirmar admisión empírica", async t => {
  const row = admission();
  const report = await audit(t, [row]);
  assert.equal(report.status, "ledger-chain-valid");
  assert.equal(report.activeAdmissionCount, 1);
  assert.equal(report.countsAsHumanCorpus, false);
});
test("detecta manipulación del payload", async t => {
  const row = admission();
  row.payload.decision = "deny";
  const report = await audit(t, [row]);
  assert.equal(report.status, "ledger-invalid");
  assert.ok(report.findings.some(x => x.code === "event-hash-mismatch"));
  assert.equal(report.activeAdmissionCount, 0);
});
test("detecta reordenamiento y salto de secuencia", async t => {
  const first = admission();
  const second = event(3, first.eventHash, "event:002", first.responseId, "consent-revoked", {
    reasonReference: "vault:withdrawal/001"
  });
  const report = await audit(t, [second, first]);
  assert.equal(report.status, "ledger-invalid");
  assert.ok(report.findings.some(x => x.code === "non-contiguous-sequence"));
});
test("revocación válida retira admisión activa", async t => {
  const first = admission();
  const second = event(2, first.eventHash, "event:002", first.responseId, "consent-revoked", {
    reasonReference: "vault:withdrawal/001"
  });
  const report = await audit(t, [first, second]);
  assert.equal(report.status, "ledger-chain-valid");
  assert.equal(report.activeAdmissionCount, 0);
  assert.equal(report.revokedAdmissionCount, 1);
});
test("rechaza revocación sin admisión previa", async t => {
  const row = event(1, "0".repeat(64), "event:001", "response:001", "admission-revoked", {
    reasonReference: "vault:reason/001"
  });
  const report = await audit(t, [row]);
  assert.equal(report.status, "ledger-invalid");
  assert.ok(report.findings.some(x => x.code === "revocation-without-active-admission"));
});
test("exige que la autoridad sea distinta y los prerrequisitos estén confirmados", async t => {
  const row = admission();
  row.payload.authorizedByReference = "reviewer:001";
  row.eventHash = computeAdmissionLedgerEventHash(row);
  const report = await audit(t, [row]);
  assert.equal(report.status, "ledger-invalid");
  assert.ok(report.findings.some(x => x.code === "authorizer-must-be-distinct-from-author-and-reviewers"));
});
test("ledger vacío es válido pero no acredita corpus", async t => {
  const report = await audit(t, []);
  assert.equal(report.status, "ledger-chain-valid");
  assert.equal(report.activeAdmissionCount, 0);
  assert.equal(report.countsAsHumanCorpus, false);
});
