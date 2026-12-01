import test from "node:test";
import assert from "node:assert/strict";
import {
  assessMultilingualSourceIntakeBatch,
  MULTILINGUAL_INTAKE_BATCH_AUDIT_VERSION
} from "../dist/multilingual-source-intake-batch.js";

const hash = "a".repeat(64);
function record(overrides = {}) {
  return {
    intakeId: "intake:001",
    materialClass: "human-commissioned-original",
    language: "es",
    variantTag: "es-MX",
    sourceArtifactReference: "private:artifact-001",
    privateCustodyReference: "private:custody-001",
    sourceSha256: hash,
    sourceByteLength: 2048,
    authorReference: "private:author-001",
    directRightsReference: "private:rights-001",
    originalityAttestationReference: "private:originality-001",
    privacyReviewReference: "private:privacy-001",
    privacyStatus: "approved",
    independentReviewReferences: ["private:reviewer-a", "private:reviewer-b"],
    receivedAt: "2026-12-01T12:00:00Z",
    sourceDigestVerified: true,
    sourceIsThirdPartyMaterial: false,
    translatedFromSharedSeed: false,
    ...overrides
  };
}

test("empty intake batch reports all 97 target variants without inventing evidence", () => {
  const report = assessMultilingualSourceIntakeBatch([]);
  assert.equal(report.version, MULTILINGUAL_INTAKE_BATCH_AUDIT_VERSION);
  assert.equal(report.receivedRows, 0);
  assert.equal(report.languageCount, 30);
  assert.equal(report.variantCount, 97);
  assert.equal(report.byVariant.length, 97);
  assert.ok(report.byVariant.every(item => item.receivedRows === 0));
  assert.equal(report.awaitingIndependentVerification, 0);
  assert.equal(report.blockedRows, 0);
});

test("a valid original remains in the independent-verification queue only", () => {
  const report = assessMultilingualSourceIntakeBatch([record()]);
  assert.equal(report.receivedRows, 1);
  assert.equal(report.awaitingIndependentVerification, 1);
  assert.equal(report.blockedRows, 0);
  const scope = report.byVariant.find(item => item.variantTag === "es-MX");
  assert.equal(scope.receivedRows, 1);
  assert.equal(scope.awaitingIndependentVerification, 1);
});

test("duplicate intake IDs, artifact references and source digests block every affected row", () => {
  const report = assessMultilingualSourceIntakeBatch([
    record(),
    record({
      intakeId: "intake:002",
      sourceArtifactReference: "private:artifact-001",
      sourceSha256: hash
    })
  ]);
  assert.equal(report.blockedRows, 2);
  assert.equal(report.awaitingIndependentVerification, 0);
  assert.equal(report.duplicateIntakeIdRows, 0);
  assert.equal(report.duplicateArtifactReferenceRows, 2);
  assert.equal(report.duplicateSourceDigestRows, 2);
  assert.ok(report.items.every(item => item.batchIssues.includes("duplicate-source-artifact-reference-in-batch")));
  assert.ok(report.items.every(item => item.batchIssues.includes("duplicate-source-digest-in-batch")));
});

test("duplicate intake identity blocks every row carrying that identity", () => {
  const report = assessMultilingualSourceIntakeBatch([
    record(),
    record({ language: "pt", variantTag: "pt-BR", intakeId: "intake:001", sourceArtifactReference: "private:artifact-002", sourceSha256: "b".repeat(64) })
  ]);
  assert.equal(report.duplicateIntakeIdRows, 2);
  assert.equal(report.blockedRows, 2);
  assert.ok(report.items.every(item => item.batchIssues.includes("duplicate-intake-id-in-batch")));
});

test("synthetic and project-authored drafts remain excluded, not promoted by batch processing", () => {
  const report = assessMultilingualSourceIntakeBatch([
    { materialClass: "synthetic-test" },
    { materialClass: "project-authored-unreviewed" }
  ]);
  assert.equal(report.excludedRows, 2);
  assert.equal(report.awaitingIndependentVerification, 0);
  assert.equal(report.blockedRows, 0);
});

test("duplicate evidence is detected across different variants, without cross-variant approval", () => {
  const report = assessMultilingualSourceIntakeBatch([
    record(),
    record({
      intakeId: "intake:003",
      language: "es",
      variantTag: "es-AR",
      sourceArtifactReference: "private:artifact-003",
      sourceSha256: "c".repeat(64)
    })
  ]);
  assert.equal(report.awaitingIndependentVerification, 2);
  assert.equal(report.byVariant.find(item => item.variantTag === "es-MX").awaitingIndependentVerification, 1);
  assert.equal(report.byVariant.find(item => item.variantTag === "es-AR").awaitingIndependentVerification, 1);
  assert.equal(report.byVariant.find(item => item.variantTag === "es-ES").receivedRows, 0);
});

test("reports out-of-scope rows separately from the closed 97-variant matrix", () => {
  const report = assessMultilingualSourceIntakeBatch([
    record({ intakeId: "intake:bad-language", language: "xx", variantTag: "xx-XX" }),
    record({ intakeId: "intake:bad-variant", variantTag: "es-CL", sourceArtifactReference: "private:artifact-other", sourceSha256: "d".repeat(64) })
  ]);
  assert.equal(report.outOfScopeRows, 2);
  assert.equal(report.variantCount, 97);
  assert.equal(report.byVariant.reduce((sum, item) => sum + item.receivedRows, 0), 0);
  assert.equal(report.receivedRows, 2);
});
