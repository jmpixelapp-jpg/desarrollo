import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { link, mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { auditMultilingualHumanResponseManifest } from "../scripts/multilingual-human-response-audit.mjs";

const goodReceipt = bytes => ({
  responseId: "response:es-mx:0001",
  intakeId: "intake:es-mx:0001",
  language: "es",
  variantTag: "es-MX",
  responseArtifactReference: "vault:responses/es-mx/0001",
  privateCustodyReference: "vault:custody/0001",
  responseSha256: createHash("sha256").update(bytes).digest("hex"),
  responseByteLength: bytes.byteLength,
  authorReference: "vault:authors/pseudonym-0001",
  consentRecordReference: "vault:consent/0001",
  consentScope: "Uso voluntario para evaluación lingüística del proyecto.",
  consentStatus: "granted",
  consentRecordedAt: "2026-12-01T12:00:00Z",
  originalityAttestationReference: "vault:originality/0001",
  receivedAt: "2026-12-01T12:10:00Z",
  digestIndependentlyVerified: true,
  sourceIsThirdPartyMaterial: false,
  translatedFromSharedSeed: false,
  privatePayloadIncluded: false
});
async function fixture(t, bytes = Buffer.from("respuesta original en español")) {
  const root = await mkdtemp(path.join(os.tmpdir(), "human-response-audit-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "responses"));
  await writeFile(path.join(root, "responses", "response.bin"), bytes);
  const manifest = path.join(root, "manifest.jsonl");
  const row = { receipt: goodReceipt(bytes), responseFile: "responses/response.bin" };
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  return { root, manifest, row };
}

test("verifica bytes reales y mantiene el recibo pendiente de revisión", async t => {
  const { manifest } = await fixture(t);
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "bytes-verified-awaiting-independent-review");
  assert.equal(report.byteVerifiedAwaitingReviewCount, 1);
  assert.equal(report.countsAsHumanCorpus, false);
  assert.deepEqual(report.records[0].findings, []);
  assert.equal(JSON.stringify(report).includes("respuesta original"), false);
});

test("detecta alteración de bytes y tamaño declarado", async t => {
  const { manifest, root, row } = await fixture(t);
  await writeFile(path.join(root, "responses", "response.bin"), "respuesta alterada");
  row.receipt.responseByteLength += 1;
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("response-sha256-mismatch"));
  assert.ok(report.records[0].findings.includes("response-byte-length-mismatch"));
});

test("bloquea consentimiento retirado aunque el hash coincida", async t => {
  const { manifest, row } = await fixture(t);
  row.receipt.consentStatus = "withdrawn";
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("consent-must-be-explicitly-granted"));
});

test("bloquea rutas fuera de staging", async t => {
  const { manifest, row } = await fixture(t);
  row.responseFile = "../private.bin";
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.ok(report.records[0].findings.includes("response-path-invalid"));
});

test("bloquea identificadores de respuesta duplicados", async t => {
  const { manifest, row } = await fixture(t);
  await writeFile(manifest, JSON.stringify(row) + "\n" + JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.blockedCount, 1);
  assert.ok(report.records[1].findings.includes("duplicate-response-id"));
});

test("no devuelve contenido privado ni acepta recibos estructuralmente inválidos", async t => {
  const { manifest, row } = await fixture(t);
  row.receipt.privatePayloadIncluded = true;
  row.receipt.responseSha256 = "f".repeat(64);
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("private-response-text-must-not-be-included-in-receipt"));
  assert.equal(JSON.stringify(report).includes("respuesta original"), false);
});

test("el digest real recalculado prevalece sobre la declaración del emisor", async t => {
  const { manifest, row } = await fixture(t);
  row.receipt.digestIndependentlyVerified = false;
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "bytes-verified-awaiting-independent-review");
  assert.deepEqual(report.records[0].findings, []);
});


test("bloquea campos extra en la fila del manifiesto sin exponerlos", async t => {
  const { manifest, row } = await fixture(t);
  row.responseText = "contenido privado no permitido";
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("unexpected-manifest-fields"));
  assert.equal(JSON.stringify(report).includes("contenido privado"), false);
});

test("bloquea campos extra dentro del recibo sin exponerlos", async t => {
  const { manifest, row } = await fixture(t);
  row.receipt.authorEmail = "private@example.invalid";
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("unexpected-receipt-fields"));
  assert.equal(JSON.stringify(report).includes("private@example"), false);
});

test("rechaza recibos representados como arrays", async t => {
  const { manifest, row } = await fixture(t);
  row.receipt = [];
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.deepEqual(report.records[0].findings, ["receipt-object-required"]);
});

test("bloquea dos recibos que reutilizan el mismo artefacto privado", async t => {
  const { manifest, row } = await fixture(t);
  const second = {
    ...row,
    receipt: {
      ...row.receipt,
      responseId: "response:es-mx:0002",
      intakeId: "intake:es-mx:0002",
      responseArtifactReference: "vault:responses/es-mx/0002",
      privateCustodyReference: "vault:custody/0002",
      authorReference: "vault:authors/pseudonym-0002",
      consentRecordReference: "vault:consent/0002",
      originalityAttestationReference: "vault:originality/0002"
    }
  };
  await writeFile(manifest, JSON.stringify(row) + "\n" + JSON.stringify(second) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.blockedCount, 1);
  assert.ok(report.records[1].findings.includes("duplicate-response-artifact"));
});

test("bloquea artefactos privados con enlaces duros", async t => {
  const { manifest, root, row } = await fixture(t);
  await link(path.join(root, "responses", "response.bin"), path.join(root, "responses", "alias.bin"));
  row.responseFile = "responses/alias.bin";
  await writeFile(manifest, JSON.stringify(row) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("response-artifact-hard-linked"));
});


test("bloquea la reutilización de un identificador de intake con otro recibo", async t => {
  const { manifest, row } = await fixture(t);
  const second = {
    ...row,
    receipt: {
      ...row.receipt,
      responseId: "response:es-mx:0002",
      responseArtifactReference: "vault:responses/es-mx/0002",
      privateCustodyReference: "vault:custody/0002",
      authorReference: "vault:authors/pseudonym-0002",
      consentRecordReference: "vault:consent/0002",
      originalityAttestationReference: "vault:originality/0002"
    }
  };
  await writeFile(manifest, JSON.stringify(row) + "\n" + JSON.stringify(second) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.blockedCount, 1);
  assert.ok(report.records[1].findings.includes("duplicate-intake-id"));
});

test("bloquea la reutilización de una referencia de custodia privada", async t => {
  const { manifest, row } = await fixture(t);
  const second = {
    ...row,
    receipt: {
      ...row.receipt,
      responseId: "response:es-mx:0002",
      intakeId: "intake:es-mx:0002",
      responseArtifactReference: "vault:responses/es-mx/0002",
      authorReference: "vault:authors/pseudonym-0002",
      consentRecordReference: "vault:consent/0002",
      originalityAttestationReference: "vault:originality/0002"
    }
  };
  await writeFile(manifest, JSON.stringify(row) + "\n" + JSON.stringify(second) + "\n", "utf8");
  const report = await auditMultilingualHumanResponseManifest(manifest);
  assert.equal(report.blockedCount, 1);
  assert.ok(report.records[1].findings.includes("duplicate-private-custody-reference"));
});
