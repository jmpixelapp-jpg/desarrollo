import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeCharacterRoleTimelines } from "../dist/index.js";

const languages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];
function snapshot(projectId, documentId, text) {
  return { projectId, documentId, revision: 1, language: "und", sourceFormat: "txt", text };
}
function roleClaim(claimId, entityId, roleId, roleLabel, s, status = "supported") {
  const start = s.text.indexOf(roleLabel);
  return { claimId, entityId, roleId, roleLabel, status,
    evidence: { projectId: s.projectId, documentId: s.documentId,
      revision: s.revision, start, end: start + roleLabel.length, excerpt: roleLabel } };
}

test("records explicit role transitions across ordered documents without treating them as identity conflicts", () => {
  const a = snapshot("p", "chapter-1", "GUARD");
  const b = snapshot("p", "chapter-2", "CAPTAIN");
  const report = analyzeNarrativeCharacterRoleTimelines({ projectId: "p", snapshots: [a, b],
    claims: [roleClaim("c1", "person-1", "guard", "GUARD", a),
      roleClaim("c2", "person-1", "captain", "CAPTAIN", b)] });
  assert.equal(report.transitionCount, 1);
  const transition = report.timelines[0].transitions[0];
  assert.equal(transition.fromRoleId, "guard");
  assert.equal(transition.toRoleId, "captain");
  assert.equal(transition.status, "temporal-role-change-candidate");
  assert.equal(transition.reviewStatus, "requires-human-review");
});

test("does not let an ambiguous role overwrite the previous supported role", () => {
  const a = snapshot("p", "chapter-1", "GUARD");
  const b = snapshot("p", "chapter-2", "UNKNOWN");
  const c = snapshot("p", "chapter-3", "CAPTAIN");
  const report = analyzeNarrativeCharacterRoleTimelines({ projectId: "p", snapshots: [a, b, c],
    claims: [roleClaim("c1", "person-1", "guard", "GUARD", a),
      roleClaim("c2", "person-1", "captain", "UNKNOWN", b, "ambiguous"),
      roleClaim("c3", "person-1", "captain", "CAPTAIN", c)] });
  assert.equal(report.timelines[0].ambiguousOccurrenceCount, 1);
  assert.equal(report.transitionCount, 1);
  assert.equal(report.timelines[0].transitions[0].fromRoleId, "guard");
  assert.equal(report.timelines[0].transitions[0].toRoleId, "captain");
  assert.equal(report.timelines[0].status, "ambiguous-role-history");
});

test("keeps structural synthetic fixtures separate for all 30 language codes", () => {
  for (const language of languages) {
    const a = snapshot("p-" + language, "d1-" + language, "ROLE_A");
    const b = snapshot("p-" + language, "d2-" + language, "ROLE_B");
    const report = analyzeNarrativeCharacterRoleTimelines({ projectId: a.projectId, snapshots: [a, b],
      claims: [roleClaim("a-" + language, "person-" + language, "role-a", "ROLE_A", a),
        roleClaim("b-" + language, "person-" + language, "role-b", "ROLE_B", b)] });
    assert.equal(report.transitionCount, 1, language);
    assert.equal(report.timelines[0].entityId, "person-" + language, language);
  }
});

test("rejects duplicate claim IDs, evidence mismatch, foreign documents and mixed projects", () => {
  const a = snapshot("p", "d1", "GUARD");
  const b = snapshot("p", "d2", "CAPTAIN");
  const claim = roleClaim("c1", "person-1", "guard", "GUARD", a);
  assert.throws(() => analyzeNarrativeCharacterRoleTimelines({ projectId: "p",
    snapshots: [a, b], claims: [claim, claim] }), /duplicado/u);
  const altered = { ...claim, evidence: { ...claim.evidence, excerpt: "OTHER" } };
  assert.throws(() => analyzeNarrativeCharacterRoleTimelines({ projectId: "p",
    snapshots: [a, b], claims: [altered] }), /no coincide/u);
  const foreign = snapshot("p", "d3", "GUARD");
  const foreignClaim = roleClaim("c2", "person-1", "guard", "GUARD", foreign);
  assert.throws(() => analyzeNarrativeCharacterRoleTimelines({ projectId: "p",
    snapshots: [a, b], claims: [foreignClaim] }), /no incluido/u);
  const otherProject = snapshot("other", "d4", "GUARD");
  assert.throws(() => analyzeNarrativeCharacterRoleTimelines({ projectId: "p",
    snapshots: [a, otherProject], claims: [] }), /pertenecer al proyecto/u);
});
