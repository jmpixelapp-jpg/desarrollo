import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildControlledAdmissionSnapshot } from "../scripts/multilingual-corpus-admission-import.mjs";
import { computeAdmissionLedgerEventHash } from "../scripts/multilingual-corpus-admission-ledger.mjs";

async function fixture(t, options = {}) {
  const root = await mkdtemp(path.join(os.tmpdir(), "controlled-admission-import-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "responses"));
  const privateBytes = Buffer.from("Respuesta original privada para prueba.");
  await writeFile(path.join(root, "responses/one.bin"), privateBytes);
  const receipt = {
    responseId: "response:es-mx:001", intakeId: "intake:es-mx:001",
    language: "es", variantTag: "es-MX",
    responseArtifactReference: "vault:responses/001", privateCustodyReference: "vault:custody/001",
    responseSha256: createHash("sha256").update(privateBytes).digest("hex"),
    responseByteLength: privateBytes.byteLength, authorReference: "author:pseudo-001",
    consentRecordReference: "vault:consent/001", consentScope: "Evaluación lingüística voluntaria.",
    consentStatus: "granted", consentRecordedAt: "2026-12-01T12:00:00Z",
    originalityAttestationReference: "vault:originality/001", receivedAt: "2026-12-01T12:10:00Z",
    digestIndependentlyVerified: false, sourceIsThirdPartyMaterial: false,
    translatedFromSharedSeed: false, privatePayloadIncluded: false
  };
  const responseManifestPath = path.join(root, "responses.jsonl");
  await writeFile(responseManifestPath, JSON.stringify({ receipt, responseFile: "responses/one.bin" }) + "\n");
  const reviews = [
    { reviewId: "review:one", responseId: receipt.responseId, responseSha256: receipt.responseSha256, language: "es", variantTag: "es-MX",
      reviewerReference: "reviewer:pseudo-001", role: "reviewer-1", decision: "accept",
      reviewedAt: "2026-12-01T13:00:00Z", guidelineVersion: "guideline:es-mx:v1",
      evidenceReference: "vault:evidence/one", conflictOfInterest: false, independentReviewAttestation: true,
  qualityDimensions: {
    naturalness: "pass", orthography: "pass", grammar: "pass", lexicalFit: "pass",
    pragmatics: "pass", regionalFit: "pass", originality: "pass", privacy: "pass"
  } },
    { reviewId: "review:two", responseId: receipt.responseId, responseSha256: receipt.responseSha256, language: "es", variantTag: "es-MX",
      reviewerReference: "reviewer:pseudo-002", role: "reviewer-2", decision: "accept",
      reviewedAt: "2026-12-01T13:05:00Z", guidelineVersion: "guideline:es-mx:v1",
      evidenceReference: "vault:evidence/two", conflictOfInterest: false, independentReviewAttestation: true,
  qualityDimensions: {
    naturalness: "pass", orthography: "pass", grammar: "pass", lexicalFit: "pass",
    pragmatics: "pass", regionalFit: "pass", originality: "pass", privacy: "pass"
  } }
  ];
  const reviewManifestPath = path.join(root, "reviews.jsonl");
  await writeFile(reviewManifestPath, JSON.stringify({ responseId: receipt.responseId, reviews }) + "\n");
  const ledgerRow = {
    eventId: "event:001", sequence: 1, previousEventHash: "0".repeat(64),
    eventType: "admission-authorized", responseId: receipt.responseId,
    occurredAt: "2026-12-01T14:00:00Z",
    payload: {
      authorizationId: "authorization:001", authorizedByReference: "officer:001",
      authorReference: receipt.authorReference,
      reviewerReferences: reviews.map(row => row.reviewerReference),
      rationaleReference: "vault:rationale/001", policyVersion: "policy:v1",
      prerequisitesSatisfied: true, decision: "admit", authorizedAt: "2026-12-01T14:00:00Z"
    }
  };
  ledgerRow.eventHash = computeAdmissionLedgerEventHash(ledgerRow);
  const admissionLedgerPath = path.join(root, "ledger.jsonl");
  await writeFile(admissionLedgerPath, JSON.stringify(ledgerRow) + "\n");
  const externalAnchorPath = path.join(root, "anchor.json");
  await writeFile(externalAnchorPath, JSON.stringify({
    schemaVersion: "multilingual-corpus-admission-anchor-0.1.0",
    eventCount: 1, finalEventHash: ledgerRow.eventHash,
    anchoredAt: "2026-12-01T15:00:00Z", anchorReference: "external-vault:anchor/001"
  }));
  return { responseManifestPath, reviewManifestPath, admissionLedgerPath, externalAnchorPath, receipt, reviews, ledgerRow };
}

test("genera snapshot de referencias solo tras superar todas las puertas", async t => {
  const paths = await fixture(t);
  const snapshot = await buildControlledAdmissionSnapshot(paths);
  assert.equal(snapshot.admittedResponseReferences, 1);
  assert.equal(snapshot.records[0].admissionStatus, "admitted-reference-only");
  assert.equal(snapshot.records[0].responseId, paths.receipt.responseId);
  assert.equal(snapshot.countsAsHumanCorpus, false);
  assert.equal(JSON.stringify(snapshot).includes("Respuesta original privada"), false);
  assert.equal(Object.hasOwn(snapshot.records[0], "responseText"), false);
});

test("rechaza snapshot sin anclaje externo", async t => {
  const paths = await fixture(t);
  await assert.rejects(() => buildControlledAdmissionSnapshot({ ...paths, externalAnchorPath: undefined }), /anclaje externo/);
});

test("rechaza anclaje discordante y no emite admisiones", async t => {
  const paths = await fixture(t);
  await writeFile(paths.externalAnchorPath, JSON.stringify({
    schemaVersion: "multilingual-corpus-admission-anchor-0.1.0",
    eventCount: 1, finalEventHash: "f".repeat(64),
    anchoredAt: "2026-12-01T15:00:00Z", anchorReference: "external-vault:anchor/001"
  }));
  await assert.rejects(() => buildControlledAdmissionSnapshot(paths), /Ledger o anclaje externo inválido/);
});

test("rechaza discordancia entre revisores y referencias del ledger", async t => {
  const paths = await fixture(t);
  const row = { responseId: paths.receipt.responseId, reviews: paths.reviews.map(review => ({
    ...review, reviewerReference: review.role === "reviewer-1" ? "reviewer:other-001" : review.reviewerReference
  })) };
  await writeFile(paths.reviewManifestPath, JSON.stringify(row) + "\n");
  await assert.rejects(() => buildControlledAdmissionSnapshot(paths), /Autor\/revisores no coinciden/);
});
