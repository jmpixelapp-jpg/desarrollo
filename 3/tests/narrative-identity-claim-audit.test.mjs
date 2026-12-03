import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeIdentityClaims } from "../dist/index.js";

function snapshot(documentId, text) {
  return { projectId: "p", documentId, revision: 1, language: "es", sourceFormat: "txt", text };
}
function claim(claimId, documentId, text, assertedValue, overrides = {}) {
  return {
    claimId, entityId: "person-1", attributeId: "age", assertedValue, status: "supported",
    evidence: { projectId: "p", documentId, revision: 1, start: 0, end: text.length, excerpt: text },
    ...overrides
  };
}
function run(claims, snapshots = [snapshot("d1", "30 años"), snapshot("d2", "31 años")]) {
  return auditNarrativeIdentityClaims({ projectId: "p", snapshots, claims });
}

test("flags different explicit values as review candidates and preserves both evidence excerpts", () => {
  const result = run([
    claim("c1", "d1", "30 años", "30"),
    claim("c2", "d2", "31 años", "31")
  ]);
  assert.equal(result.conflictCandidates.length, 1);
  const candidate = result.conflictCandidates[0];
  assert.equal(candidate.status, "conflict-candidate");
  assert.equal(candidate.reviewStatus, "requires-human-review");
  assert.equal(candidate.left.evidence.excerpt, "30 años");
  assert.equal(candidate.right.evidence.excerpt, "31 años");
  assert.equal(result.comparedPairCount, 1);
});

test("treats NFC/case/outer-space equivalent values as equal", () => {
  const result = run([
    claim("c1", "d1", "30 años", "  ÁRBOL "),
    claim("c2", "d2", "31 años", "árbol")
  ]);
  assert.equal(result.conflictCandidates.length, 0);
  assert.equal(result.equalValuePairCount, 1);
});

test("does not compare ambiguous claims", () => {
  const result = run([
    claim("c1", "d1", "30 años", "30", { status: "ambiguous" }),
    claim("c2", "d2", "31 años", "31")
  ]);
  assert.equal(result.conflictCandidates.length, 0);
  assert.equal(result.excludedAmbiguousPairCount, 1);
});

test("does not compare claims from the same document", () => {
  const one = snapshot("d1", "30 y 31");
  const result = run([
    claim("c1", "d1", "30", "30", { evidence: { projectId: "p", documentId: "d1", revision: 1, start: 0, end: 2, excerpt: "30" } }),
    claim("c2", "d1", "31", "31", { evidence: { projectId: "p", documentId: "d1", revision: 1, start: 5, end: 7, excerpt: "31" } })
  ], [one]);
  assert.equal(result.comparedPairCount, 0);
  assert.equal(result.conflictCandidates.length, 0);
});

test("keeps different entities and different attributes in separate groups", () => {
  const result = run([
    claim("c1", "d1", "30 años", "30"),
    claim("c2", "d2", "31 años", "31", { entityId: "person-2" }),
    claim("c3", "d2", "31 años", "31", { attributeId: "height" })
  ]);
  assert.equal(result.conflictCandidates.length, 0);
});

test("rejects evidence from another project, revision, or text range", () => {
  const base = claim("c1", "d1", "30 años", "30");
  assert.throws(() => run([{ ...base, evidence: { ...base.evidence, projectId: "other" } }]), /snapshot/u);
  assert.throws(() => run([{ ...base, evidence: { ...base.evidence, revision: 2 } }]), /snapshot/u);
  assert.throws(() => run([{ ...base, evidence: { ...base.evidence, excerpt: "31 años" } }]), /snapshot/u);
});

test("rejects duplicate IDs, noncanonical identifiers, and unsupported states", () => {
  const one = claim("c1", "d1", "30 años", "30");
  assert.throws(() => run([one, one]), /claimId/u);
  assert.throws(() => run([{ ...one, entityId: " person-1 " }]), /canónico/u);
  assert.throws(() => run([{ ...one, status: "confirmed" }]), /estado/u);
});

test("does not treat missing claims as negative assertions", () => {
  const result = run([claim("c1", "d1", "30 años", "30")]);
  assert.equal(result.conflictCandidates.length, 0);
  assert.equal(result.comparedPairCount, 0);
  assert.ok(result.limitations.some(item => item.includes("ausencia de una afirmación no significa negación")));
});

test("rejects malformed snapshots and invalid UTF-16 evidence boundaries", () => {
  const emoji = snapshot("emoji", "😀");
  const invalid = claim("c1", "emoji", "😀", "yes", {
    evidence: { projectId: "p", documentId: "emoji", revision: 1, start: 0, end: 1, excerpt: "\ud83d" }
  });
  assert.throws(() => run([invalid], [emoji]), /snapshot/u);
  assert.throws(() => run([], [snapshot("d1", "x"), snapshot("d1", "y")]), /repetir/u);
});


test("rejects workloads exceeding the cross-document pair budget before comparison", async () => {
  const { MAX_IDENTITY_CLAIM_PAIRS } = await import("../dist/index.js");
  const total = 708;
  const snapshots = Array.from({ length: total }, (_, i) => snapshot("doc-" + i, "x"));
  const claims = snapshots.map((item, i) => claim("claim-" + i, item.documentId, "x", "value-" + i));
  assert.ok(total * (total - 1) / 2 > MAX_IDENTITY_CLAIM_PAIRS);
  assert.throws(() => auditNarrativeIdentityClaims({ projectId: "p", snapshots, claims }), /250000 pares interdocumentales/u);
});


test("scales comparison work with cross-document pairs, not same-document combinations", () => {
  const sameDocument = snapshot("d1", "x");
  const otherDocument = snapshot("d2", "y");
  const manySameDocumentClaims = Array.from({ length: 6000 }, (_, index) =>
    claim("same-" + index, "d1", "x", "shared-value")
  );
  const crossDocumentClaim = claim("other", "d2", "y", "shared-value");
  const result = run(
    [...manySameDocumentClaims, crossDocumentClaim],
    [sameDocument, otherDocument]
  );
  assert.equal(result.receivedClaimCount, 6001);
  assert.equal(result.comparedPairCount, 6000);
  assert.equal(result.equalValuePairCount, 6000);
  assert.equal(result.conflictCandidates.length, 0);
});
