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
test("exige autor y al menos dos revisores distintos, válidos e independientes", async t => {
  const cases = [
    { name: "autor ausente", mutate: p => { delete p.authorReference; }, code: "admission-evidence-references-required" },
    { name: "sin revisores", mutate: p => { p.reviewerReferences = []; }, code: "reviewer-references-must-be-two-distinct-valid-identities" },
    { name: "un revisor", mutate: p => { p.reviewerReferences = ["reviewer:001"]; }, code: "reviewer-references-must-be-two-distinct-valid-identities" },
    { name: "revisor duplicado", mutate: p => { p.reviewerReferences = ["reviewer:001", "reviewer:001"]; }, code: "reviewer-references-must-be-two-distinct-valid-identities" },
    { name: "revisor igual al autor", mutate: p => { p.reviewerReferences = ["author:001", "reviewer:002"]; }, code: "reviewer-references-must-be-two-distinct-valid-identities" },
    { name: "referencia inválida", mutate: p => { p.reviewerReferences = ["reviewer:001", ""]; }, code: "reviewer-references-must-be-two-distinct-valid-identities" }
  ];
  for (const scenario of cases) {
    const row = admission();
    scenario.mutate(row.payload);
    row.eventHash = computeAdmissionLedgerEventHash(row);
    const report = await audit(t, [row]);
    assert.equal(report.status, "ledger-invalid", scenario.name);
    assert.ok(report.findings.some(x => x.code === scenario.code), scenario.name);
  }
});

test("rechaza campos no permitidos que podrían filtrar texto o datos personales", async t => {
  const extraPayload = admission();
  extraPayload.payload.responseText = "texto privado que no debe entrar al ledger";
  extraPayload.eventHash = computeAdmissionLedgerEventHash(extraPayload);
  const payloadReport = await audit(t, [extraPayload]);
  assert.equal(payloadReport.status, "ledger-invalid");
  assert.ok(payloadReport.findings.some(x => x.code === "payload-fields-not-allowlisted"));

  const extraEvent = admission();
  extraEvent.authorEmail = "persona@example.invalid";
  extraEvent.eventHash = computeAdmissionLedgerEventHash(extraEvent);
  const eventReport = await audit(t, [extraEvent]);
  assert.equal(eventReport.status, "ledger-invalid");
  assert.ok(eventReport.findings.some(x => x.code === "event-fields-not-allowlisted"));
});

test("ledger vacío es válido pero no acredita corpus", async t => {
  const report = await audit(t, []);
  assert.equal(report.status, "ledger-chain-valid");
  assert.equal(report.activeAdmissionCount, 0);
  assert.equal(report.countsAsHumanCorpus, false);
});


test("contrasta el hash final con un anclaje externo independiente", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "admission-ledger-anchor-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const ledger = path.join(root, "ledger.jsonl");
  const anchor = path.join(root, "anchor.json");
  const row = admission();
  await writeFile(ledger, JSON.stringify(row) + "\n", "utf8");
  await writeFile(anchor, JSON.stringify({
    schemaVersion: "multilingual-corpus-admission-anchor-0.1.0",
    eventCount: 1, finalEventHash: row.eventHash,
    anchoredAt: "2026-12-01T15:00:00Z", anchorReference: "external-vault:anchor/001"
  }), "utf8");
  const valid = await auditMultilingualCorpusAdmissionLedger(ledger, anchor);
  assert.equal(valid.status, "ledger-chain-valid");
  assert.equal(valid.anchorStatus, "anchor-matches-ledger");
  const wrong = JSON.parse(await (await import("node:fs/promises")).readFile(anchor, "utf8"));
  wrong.finalEventHash = "f".repeat(64);
  await writeFile(anchor, JSON.stringify(wrong), "utf8");
  const invalid = await auditMultilingualCorpusAdmissionLedger(ledger, anchor);
  assert.equal(invalid.status, "ledger-invalid");
  assert.equal(invalid.anchorStatus, "anchor-mismatch");
  assert.equal(invalid.activeAdmissionCount, 0);
});

 
test("rechaza fechas UTC imposibles aunque Date.parse las normalice", async t => {
  const invalidTime = "2026-02-30T14:00:00Z";
  const row = admission();
  row.occurredAt = invalidTime;
  row.payload.authorizedAt = invalidTime;
  row.eventHash = computeAdmissionLedgerEventHash(row);
  const report = await audit(t, [row]);
  assert.equal(report.status, "ledger-invalid");
  assert.ok(report.findings.some(x => x.code === "valid-utc-timestamp-required"));
});

test("acepta precisión UTC fraccionaria real y rechaza horas fuera de rango", async t => {
  const valid = admission();
  valid.occurredAt = "2026-12-01T14:00:00.12Z";
  valid.payload.authorizedAt = valid.occurredAt;
  valid.eventHash = computeAdmissionLedgerEventHash(valid);
  const accepted = await audit(t, [valid]);
  assert.equal(accepted.status, "ledger-chain-valid");
  const invalid = admission();
  invalid.occurredAt = "2026-12-01T25:00:00Z";
  invalid.payload.authorizedAt = invalid.occurredAt;
  invalid.eventHash = computeAdmissionLedgerEventHash(invalid);
  const rejected = await audit(t, [invalid]);
  assert.equal(rejected.status, "ledger-invalid");
  assert.ok(rejected.findings.some(x => x.code === "valid-utc-timestamp-required"));
});
