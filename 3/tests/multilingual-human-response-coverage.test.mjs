import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildMultilingualHumanResponseCoverageReport } from "../scripts/multilingual-human-response-coverage.mjs";

function receipt(bytes, overrides = {}) {
  return {
    responseId: "response:es-mx:0001", intakeId: "intake:es-mx:0001",
    language: "es", variantTag: "es-MX",
    responseArtifactReference: "vault:responses/0001", privateCustodyReference: "vault:custody/0001",
    responseSha256: createHash("sha256").update(bytes).digest("hex"), responseByteLength: bytes.byteLength,
    authorReference: "vault:authors/pseudo-0001", consentRecordReference: "vault/consent/0001",
    consentScope: "Uso voluntario para evaluación lingüística.", consentStatus: "granted",
    consentRecordedAt: "2026-12-01T12:00:00Z", originalityAttestationReference: "vault/originality/0001",
    receivedAt: "2026-12-01T12:10:00Z", digestIndependentlyVerified: true,
    sourceIsThirdPartyMaterial: false, translatedFromSharedSeed: false, privatePayloadIncluded: false,
    ...overrides
  };
}
async function makeManifest(t, rows = []) {
  const root = await mkdtemp(path.join(os.tmpdir(), "human-response-coverage-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "responses"));
  const lines = [];
  for (let i = 0; i < rows.length; i += 1) {
    const bytes = Buffer.from(rows[i].text ?? "respuesta privada");
    const filename = "responses/" + i + ".bin";
    await writeFile(path.join(root, filename), bytes);
    lines.push(JSON.stringify({ receipt: receipt(bytes, { responseId: "response:" + i, ...rows[i].overrides }), responseFile: filename }));
  }
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, lines.join("\n") + (lines.length ? "\n" : ""), "utf8");
  return manifest;
}

test("el manifiesto vacío informa 30 idiomas y 97 variantes sin inventar cobertura", async t => {
  const manifest = await makeManifest(t);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest);
  assert.equal(report.summary.targetLanguages, 30);
  assert.equal(report.summary.targetVariants, 97);
  assert.equal(report.summary.parseableResponses, 0);
  assert.equal(report.summary.admittedHumanResponses, 0);
  assert.equal(report.variants.length, 97);
  assert.equal(report.variants.every(row => row.status === "no-human-responses-received"), true);
});

test("asigna una respuesta con bytes verificados solo a su variante exacta", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest);
  const target = report.variants.find(row => row.variantTag === "es-MX");
  const sibling = report.variants.find(row => row.variantTag === "es-AR");
  assert.equal(target.receivedResponses, 1);
  assert.equal(target.byteVerifiedAwaitingIndependentReview, 1);
  assert.equal(target.admittedHumanResponses, 0);
  assert.equal(target.status, "awaiting-independent-review");
  assert.equal(sibling.receivedResponses, 0);
  assert.equal(report.summary.variantsWithByteVerifiedResponses, 1);
});

test("no asigna variantes ajenas al catálogo y mantiene el registro visible", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-CL" } }]);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest);
  assert.equal(report.summary.unassignedResponses, 1);
  assert.equal(report.summary.admittedHumanResponses, 0);
  assert.equal(report.unassignedRows[0].reason, "language-or-variant-outside-target-scope");
});

test("un consentimiento retirado bloquea la respuesta y no eleva cobertura", async t => {
  const manifest = await makeManifest(t, [{ overrides: { consentStatus: "withdrawn" } }]);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest);
  const target = report.variants.find(row => row.variantTag === "es-MX");
  assert.equal(target.receivedResponses, 1);
  assert.equal(target.blockedResponses, 1);
  assert.equal(target.byteVerifiedAwaitingIndependentReview, 0);
  assert.equal(report.summary.admittedHumanResponses, 0);
});

test("resume los 30 idiomas sin mezclar respuestas recibidas y verificadas", async t => {
  const manifest = await makeManifest(t, [
    { overrides: { language: "pt", variantTag: "pt-BR" } },
    { overrides: { language: "ar", variantTag: "ar-EG", consentStatus: "pending" } }
  ]);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest);
  assert.equal(report.languages.length, 30);
  assert.equal(report.languages.find(row => row.language === "pt").receivedResponses, 1);
  assert.equal(report.languages.find(row => row.language === "ar").blockedResponses, 1);
});


function review(role, reviewerReference, decision = "accept", overrides = {}) {
  return {
    reviewId: "review:" + role, responseId: "response:0",
    responseSha256: createHash("sha256").update("respuesta privada").digest("hex"),
    language: "es", variantTag: "es-MX",
    reviewerReference, role, decision, reviewedAt: "2026-12-01T13:00:00Z",
    guidelineVersion: "guideline:es-mx:v1", evidenceReference: "vault:evidence/" + role,
    conflictOfInterest: false, independentReviewAttestation: true,
  qualityDimensions: {
    naturalness: "pass", orthography: "pass", grammar: "pass", lexicalFit: "pass",
    pragmatics: "pass", regionalFit: "pass", originality: "pass", privacy: "pass"
  }, ...overrides
  };
}
async function writeReviewManifest(t, reviews) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "human-review-coverage-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const filename = path.join(dir, "reviews.jsonl");
  await writeFile(filename, JSON.stringify({ responseId: "response:0", reviews }) + "\n", "utf8");
  return filename;
}

test("bloquea todas las filas cuando el manifiesto repite un responseId", async t => {
  const manifest = await makeManifest(t, [
    { overrides: { language: "es", variantTag: "es-MX" } },
    { overrides: { language: "es", variantTag: "es-MX" } }
  ]);
  const root = await mkdtemp(path.join(os.tmpdir(), "human-review-response-id-reuse-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const filename = path.join(root, "reviews.jsonl");
  const first = [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ];
  const duplicate = [
    { ...review("reviewer-1", "reviewer:003"), responseId: "response:0" },
    { ...review("reviewer-2", "reviewer:004"), responseId: "response:0" }
  ];
  await writeFile(filename, [
    JSON.stringify({ responseId: "response:0", reviews: first }),
    JSON.stringify({ responseId: "response:0", reviews: duplicate })
  ].join("\n") + "\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, filename);
  assert.equal(report.summary.independentlyReviewedResponses, 0);
  assert.equal(report.summary.reviewManifestMalformedRows, 2);
  assert.equal(report.summary.admittedHumanResponses, 0);
});

test("bloquea una respuesta si una fila duplicada tiene estructura inválida", async t => {
  const manifest = await makeManifest(t, [
    { overrides: { language: "es", variantTag: "es-MX" } }
  ]);
  const root = await mkdtemp(path.join(os.tmpdir(), "human-review-malformed-duplicate-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const filename = path.join(root, "reviews.jsonl");
  const validReviews = [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ];
  await writeFile(filename, [
    JSON.stringify({ responseId: "response:0", reviews: validReviews }),
    JSON.stringify({ responseId: "response:0", reviews: "not-an-array" })
  ].join("\n") + "\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, filename);
  assert.equal(report.summary.independentlyReviewedResponses, 0);
  assert.equal(report.summary.reviewManifestMalformedRows, 2);
});

test("bloquea la reutilización del mismo reviewId entre respuestas distintas", async t => {
  const manifest = await makeManifest(t, [
    { overrides: { language: "es", variantTag: "es-MX" } },
    { overrides: { language: "es", variantTag: "es-MX" } }
  ]);
  const root = await mkdtemp(path.join(os.tmpdir(), "human-review-id-reuse-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const filename = path.join(root, "reviews.jsonl");
  const first = [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ];
  const second = [
    { ...review("reviewer-1", "reviewer:003"), responseId: "response:1" },
    { ...review("reviewer-2", "reviewer:004"), responseId: "response:1" }
  ];
  second[0].reviewId = first[0].reviewId;
  await writeFile(filename, [
    JSON.stringify({ responseId: "response:0", reviews: first }),
    JSON.stringify({ responseId: "response:1", reviews: second })
  ].join("\n") + "\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, filename);
  assert.equal(report.summary.independentlyReviewedResponses, 0);
  assert.equal(report.summary.reviewManifestMalformedRows, 2);
  assert.equal(report.variants.find(row => row.variantTag === "es-MX").reviewAcceptedAwaitingAdmission, 0);
});

test("conecta dos revisiones coincidentes con la variante exacta sin admitir respuestas", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const reviews = await writeReviewManifest(t, [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ]);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, reviews);
  const target = report.variants.find(row => row.variantTag === "es-MX");
  assert.equal(target.independentlyReviewedResponses, 1);
  assert.equal(target.reviewAcceptedAwaitingAdmission, 1);
  assert.equal(target.admittedHumanResponses, 0);
  assert.equal(target.status, "reviewed-awaiting-admission");
  assert.equal(report.summary.independentlyReviewedResponses, 1);
  assert.equal(report.summary.admittedHumanResponses, 0);
});

test("no cuenta una revisión incompleta o de variante discordante", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const reviews = await writeReviewManifest(t, [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002", "accept", { variantTag: "es-AR" })
  ]);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, reviews);
  const target = report.variants.find(row => row.variantTag === "es-MX");
  assert.equal(target.independentlyReviewedResponses, 0);
  assert.equal(target.reviewAcceptedAwaitingAdmission, 0);
  assert.equal(target.admittedHumanResponses, 0);
});

test("un rechazo consensuado cuenta como revisado pero no como aceptación", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const reviews = await writeReviewManifest(t, [
    review("reviewer-1", "reviewer:001", "reject"),
    review("reviewer-2", "reviewer:002", "reject")
  ]);
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, reviews);
  const target = report.variants.find(row => row.variantTag === "es-MX");
  assert.equal(target.independentlyReviewedResponses, 1);
  assert.equal(target.reviewAcceptedAwaitingAdmission, 0);
  assert.equal(target.admittedHumanResponses, 0);
});


test("cruza ledger íntegro con bytes y revisión aceptada por responseId", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const reviews = await writeReviewManifest(t, [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ]);
  const { computeAdmissionLedgerEventHash } = await import("../scripts/multilingual-corpus-admission-ledger.mjs");
  const root = await mkdtemp(path.join(os.tmpdir(), "human-admission-coverage-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const ledger = path.join(root, "ledger.jsonl");
  const row = {
    eventId: "event:001", sequence: 1, previousEventHash: "0".repeat(64),
    eventType: "admission-authorized", responseId: "response:0",
    occurredAt: "2026-12-01T14:00:00Z",
    payload: {
      authorizationId: "authorization:001", authorizedByReference: "officer:001",
      authorReference: "vault:authors/pseudo-0001",
      reviewerReferences: ["reviewer:001", "reviewer:002"],
      rationaleReference: "vault:rationale/001", policyVersion: "policy:v1",
      prerequisitesSatisfied: true, decision: "admit", authorizedAt: "2026-12-01T14:00:00Z"
    }
  };
  row.eventHash = computeAdmissionLedgerEventHash(row);
  await writeFile(ledger, JSON.stringify(row) + "\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, reviews, ledger);
  const target = report.variants.find(item => item.variantTag === "es-MX");
  assert.equal(report.summary.admissionLedgerStatus, "ledger-chain-valid");
  assert.equal(target.ledgerActiveAdmissionAuthorizations, 1);
  assert.equal(target.admittedHumanResponses, 0);
  assert.equal(report.summary.admittedHumanResponses, 0);
});

test("no vincula una autorización del ledger a una respuesta si no coincide la autoría", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const reviews = await writeReviewManifest(t, [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ]);
  const { computeAdmissionLedgerEventHash } = await import("../scripts/multilingual-corpus-admission-ledger.mjs");
  const root = await mkdtemp(path.join(os.tmpdir(), "human-admission-mismatch-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const ledger = path.join(root, "ledger.jsonl");
  const row = {
    eventId: "event:001", sequence: 1, previousEventHash: "0".repeat(64),
    eventType: "admission-authorized", responseId: "response:0",
    occurredAt: "2026-12-01T14:00:00Z",
    payload: {
      authorizationId: "authorization:001", authorizedByReference: "officer:001",
      authorReference: "vault:authors/someone-else",
      reviewerReferences: ["reviewer:001", "reviewer:002"],
      rationaleReference: "vault:rationale/001", policyVersion: "policy:v1",
      prerequisitesSatisfied: true, decision: "admit", authorizedAt: "2026-12-01T14:00:00Z"
    }
  };
  row.eventHash = computeAdmissionLedgerEventHash(row);
  await writeFile(ledger, JSON.stringify(row) + "\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, reviews, ledger);
  const target = report.variants.find(item => item.variantTag === "es-MX");
  assert.equal(report.summary.admissionLedgerStatus, "ledger-chain-valid");
  assert.equal(target.ledgerActiveAdmissionAuthorizations, 0);
  assert.equal(target.ledgerAuthorizationProvenanceMismatches, 1);
});

test("no vincula una autorización del ledger a una respuesta si el panel de revisores es distinto", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const reviews = await writeReviewManifest(t, [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ]);
  const { computeAdmissionLedgerEventHash } = await import("../scripts/multilingual-corpus-admission-ledger.mjs");
  const root = await mkdtemp(path.join(os.tmpdir(), "human-admission-reviewer-mismatch-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const ledger = path.join(root, "ledger.jsonl");
  const row = {
    eventId: "event:001", sequence: 1, previousEventHash: "0".repeat(64),
    eventType: "admission-authorized", responseId: "response:0",
    occurredAt: "2026-12-01T14:00:00Z",
    payload: {
      authorizationId: "authorization:001", authorizedByReference: "officer:001",
      authorReference: "vault:authors/pseudo-0001",
      reviewerReferences: ["reviewer:001", "reviewer:099"],
      rationaleReference: "vault:rationale/001", policyVersion: "policy:v1",
      prerequisitesSatisfied: true, decision: "admit", authorizedAt: "2026-12-01T14:00:00Z"
    }
  };
  row.eventHash = computeAdmissionLedgerEventHash(row);
  await writeFile(ledger, JSON.stringify(row) + "\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, reviews, ledger);
  const target = report.variants.find(item => item.variantTag === "es-MX");
  assert.equal(target.ledgerActiveAdmissionAuthorizations, 0);
  assert.equal(target.ledgerAuthorizationProvenanceMismatches, 1);
});

test("no cuenta autorizaciones del ledger si no existe revisión positiva verificada", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const root = await mkdtemp(path.join(os.tmpdir(), "human-admission-empty-review-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const ledger = path.join(root, "ledger.jsonl");
  const { computeAdmissionLedgerEventHash } = await import("../scripts/multilingual-corpus-admission-ledger.mjs");
  const row = {
    eventId: "event:001", sequence: 1, previousEventHash: "0".repeat(64),
    eventType: "admission-authorized", responseId: "response:0",
    occurredAt: "2026-12-01T14:00:00Z",
    payload: {
      authorizationId: "authorization:001", authorizedByReference: "officer:001",
      authorReference: "vault:authors/pseudo-0001", reviewerReferences: [],
      rationaleReference: "vault:rationale/001", policyVersion: "policy:v1",
      prerequisitesSatisfied: true, decision: "admit", authorizedAt: "2026-12-01T14:00:00Z"
    }
  };
  row.eventHash = computeAdmissionLedgerEventHash(row);
  await writeFile(ledger, JSON.stringify(row) + "\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, undefined, ledger);
  assert.equal(report.summary.ledgerActiveAdmissionAuthorizations, 0);
  assert.equal(report.summary.admittedHumanResponses, 0);
});

test("no vincula revisiones aceptadas si su digest no corresponde a los bytes del recibo", async t => {
  const manifest = await makeManifest(t, [{ overrides: { language: "es", variantTag: "es-MX" } }]);
  const reviews = await writeReviewManifest(t, [
    review("reviewer-1", "reviewer:001"),
    review("reviewer-2", "reviewer:002")
  ]);
  const source = await (await import("node:fs/promises")).readFile(reviews, "utf8");
  const parsed = JSON.parse(source);
  parsed.reviews[0].responseSha256 = "b".repeat(64);
  await writeFile(reviews, JSON.stringify(parsed) + "\\n", "utf8");
  const report = await buildMultilingualHumanResponseCoverageReport(manifest, reviews);
  const target = report.variants.find(row => row.variantTag === "es-MX");
  assert.equal(target.independentlyReviewedResponses, 0);
  assert.equal(target.reviewAcceptedAwaitingAdmission, 0);
  assert.equal(target.admittedHumanResponses, 0);
});
