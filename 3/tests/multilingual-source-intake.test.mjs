import test from "node:test";
import assert from "node:assert/strict";
import { assessMultilingualSourceIntake } from "../dist/multilingual-source-intake.js";

const hash = "a".repeat(64);
function humanRecord(overrides = {}) {
  return {
    intakeId: "intake:sample-001",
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

test("keeps synthetic and project-authored material out of empirical intake", () => {
  assert.equal(assessMultilingualSourceIntake({ materialClass: "synthetic-test" }).status, "excluded-synthetic");
  assert.equal(assessMultilingualSourceIntake({ materialClass: "project-authored-unreviewed" }).status, "excluded-project-authored-unreviewed");
});

test("a complete human original only reaches independent-verification queue", () => {
  const result = assessMultilingualSourceIntake(humanRecord());
  assert.equal(result.status, "awaiting-independent-verification");
  assert.deepEqual(result.reasons, []);
  assert.ok(result.limitations.some(value => value.includes("nunca equivale")));
});

test("blocks third-party, translated-seed, and unverified material", () => {
  const result = assessMultilingualSourceIntake(humanRecord({
    sourceIsThirdPartyMaterial: true,
    translatedFromSharedSeed: true,
    sourceDigestVerified: false
  }));
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("third-party-material-is-prohibited"));
  assert.ok(result.reasons.includes("shared-seed-translation-is-not-independent-original"));
  assert.ok(result.reasons.includes("source-digest-must-be-independently-verified"));
});

test("requires direct rights, privacy approval, and two distinct reviewers", () => {
  const result = assessMultilingualSourceIntake(humanRecord({
    directRightsReference: "",
    privacyStatus: "pending",
    independentReviewReferences: ["private:reviewer-a", "private:reviewer-a"]
  }));
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("direct-rights-grant-reference-required"));
  assert.ok(result.reasons.includes("privacy-review-must-be-approved"));
  assert.ok(result.reasons.includes("two-distinct-independent-review-references-required"));
});

test("rejects malformed hashes, lengths, dates, and missing private custody", () => {
  const result = assessMultilingualSourceIntake(humanRecord({
    sourceSha256: "bad",
    sourceByteLength: 0,
    receivedAt: "yesterday",
    privateCustodyReference: ""
  }));
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("valid-source-sha256-required"));
  assert.ok(result.reasons.includes("positive-source-byte-length-required"));
  assert.ok(result.reasons.includes("valid-utc-received-at-required"));
  assert.ok(result.reasons.includes("private-custody-reference-required"));
});

test("unknown or null input is blocked and does not claim evidence", () => {
  const result = assessMultilingualSourceIntake(null);
  assert.equal(result.status, "blocked");
  assert.ok(result.reasons.includes("intake-record-required"));
  assert.equal(result.intakeId, null);
});

test("requires language and locale tag to match the declared 30-language target catalogue", () => {
  const unknownLanguage = assessMultilingualSourceIntake(humanRecord({ language: "xx", variantTag: "xx-XX" }));
  assert.ok(unknownLanguage.reasons.includes("language-not-in-30-language-target"));
  const wrongVariant = assessMultilingualSourceIntake(humanRecord({ language: "es", variantTag: "pt-BR" }));
  assert.ok(wrongVariant.reasons.includes("variant-not-in-declared-target-scope"));
  const wrongCase = assessMultilingualSourceIntake(humanRecord({ language: "es", variantTag: "es-mx" }));
  assert.ok(wrongCase.reasons.includes("variant-not-in-declared-target-scope"));
});
