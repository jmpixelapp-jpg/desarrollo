import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeCharacterDenominations } from "../dist/index.js";

const languages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];
function snapshot(projectId, documentId, text) {
  return { projectId, documentId, revision: 1, language: "und", sourceFormat: "txt", text };
}
function claim(id, entityId, s, value, overrides = {}) {
  const start = s.text.indexOf(value);
  return { claimId: id, entityId, denomination: value, kind: "alias", status: "supported",
    evidence: { projectId: s.projectId, documentId: s.documentId, revision: s.revision,
      start, end: start + value.length, excerpt: value }, ...overrides };
}

test("groups explicit denominations across documents without asserting alias identity", () => {
  const a = snapshot("p", "d1", "The Raven arrived");
  const b = snapshot("p", "d2", "Raven spoke");
  const result = auditNarrativeCharacterDenominations({ projectId: "p", snapshots: [a, b],
    claims: [claim("c1", "person-1", a, "Raven"), claim("c2", "person-1", b, "Raven")] });
  assert.equal(result.trails.length, 1);
  assert.equal(result.trails[0].distinctDocumentCount, 2);
  assert.equal(result.trails[0].status, "continuity-candidate");
  assert.equal(result.trails[0].reviewStatus, "requires-human-review");
  assert.equal(result.crossEntityCollisions.length, 0);
});

test("flags the same surface attributed to different entities for human review", () => {
  const a = snapshot("p", "d1", "Raven");
  const b = snapshot("p", "d2", "RAVEN");
  const result = auditNarrativeCharacterDenominations({ projectId: "p", snapshots: [a, b],
    claims: [claim("c1", "person-1", a, "Raven"), claim("c2", "person-2", b, "RAVEN")] });
  assert.equal(result.crossEntityCollisions.length, 1);
  assert.deepEqual(result.crossEntityCollisions[0].entityIds, ["person-1", "person-2"]);
  assert.equal(result.crossEntityCollisions[0].status, "cross-entity-collision-candidate");
});

test("preserves ambiguous claims in all 30 structural language fixtures", () => {
  for (const language of languages) {
    const s = snapshot("p-" + language, "d-" + language, "MARKER");
    const result = auditNarrativeCharacterDenominations({ projectId: s.projectId, snapshots: [s],
      claims: [claim("c-" + language, "person-" + language, s, "MARKER",
        { status: "ambiguous", kind: "epithet" })] });
    assert.equal(result.trails[0].ambiguousOccurrenceCount, 1, language);
    assert.equal(result.trails[0].supportedOccurrenceCount, 0, language);
    assert.equal(result.trails[0].status, "ambiguous-continuity", language);
  }
});

test("rejects duplicate IDs, foreign documents and altered evidence", () => {
  const a = snapshot("p", "d1", "Raven");
  const b = snapshot("p", "d2", "Crow");
  const good = claim("c1", "person-1", a, "Raven");
  assert.throws(() => auditNarrativeCharacterDenominations({ projectId: "p", snapshots: [a, b],
    claims: [good, good] }), /duplicado/u);
  const altered = { ...good, evidence: { ...good.evidence, excerpt: "Crow" } };
  assert.throws(() => auditNarrativeCharacterDenominations({ projectId: "p", snapshots: [a, b],
    claims: [altered] }), /denominación/u);
  const foreign = claim("c2", "person-1", snapshot("p", "d3", "Raven"), "Raven");
  assert.throws(() => auditNarrativeCharacterDenominations({ projectId: "p", snapshots: [a, b],
    claims: [foreign] }), /no incluido/u);
});
