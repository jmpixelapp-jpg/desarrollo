import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeCharacterRelationTimelines } from "../dist/index.js";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
function snap(projectId, documentId, text) {
  return { projectId, documentId, revision: 1, language: "und", sourceFormat: "txt", text };
}
function evidence(s, phrase) {
  const start = s.text.indexOf(phrase);
  return { projectId: s.projectId, documentId: s.documentId, revision: s.revision,
    start, end: start + phrase.length, excerpt: phrase };
}
function claim(id, s, relationId, relationLabel, status = "supported") {
  return { claimId: id, sourceEntityId: "alice", targetEntityId: "bob",
    relationId, relationLabel, status,
    sourceEvidence: evidence(s, "ALICE"), targetEvidence: evidence(s, "BOB"),
    relationEvidence: evidence(s, relationLabel) };
}

test("tracks an explicitly evidenced relation change for the same directed character pair", () => {
  const a = snap("p", "d1", "ALICE TRUSTS BOB");
  const b = snap("p", "d2", "ALICE DISTRUSTS BOB");
  const report = analyzeNarrativeCharacterRelationTimelines({ projectId: "p", snapshots: [a, b],
    claims: [claim("c1", a, "trust", "TRUSTS"), claim("c2", b, "distrust", "DISTRUSTS")] });
  assert.equal(report.transitionCount, 1);
  assert.equal(report.timelines[0].sourceEntityId, "alice");
  assert.equal(report.timelines[0].targetEntityId, "bob");
  assert.equal(report.timelines[0].transitions[0].fromRelationId, "trust");
  assert.equal(report.timelines[0].transitions[0].toRelationId, "distrust");
  assert.equal(report.timelines[0].transitions[0].fromEvidence.length, 3);
  assert.equal(report.timelines[0].transitions[0].reviewStatus, "requires-human-review");
});

test("does not interpret absence as a broken relationship and preserves ambiguous claims", () => {
  const a = snap("p", "d1", "ALICE TRUSTS BOB");
  const b = snap("p", "d2", "ALICE MAYBE BOB");
  const c = snap("p", "d3", "ALICE DISTRUSTS BOB");
  const report = analyzeNarrativeCharacterRelationTimelines({ projectId: "p", snapshots: [a, b, c],
    claims: [claim("c1", a, "trust", "TRUSTS"),
      claim("c2", b, "uncertain", "MAYBE", "ambiguous"),
      claim("c3", c, "distrust", "DISTRUSTS")] });
  assert.equal(report.timelines[0].ambiguousOccurrenceCount, 1);
  assert.equal(report.transitionCount, 1);
  assert.equal(report.timelines[0].status, "ambiguous-relationship-history");
});

test("keeps synthetic structural fixtures for all 30 language codes", () => {
  for (const language of languages) {
    const a = snap("p-" + language, "a-" + language, "ALICE TRUSTS BOB");
    const b = snap("p-" + language, "b-" + language, "ALICE DISTRUSTS BOB");
    const report = analyzeNarrativeCharacterRelationTimelines({ projectId: a.projectId,
      snapshots: [a, b], claims: [
        { ...claim("a-" + language, a, "trust", "TRUSTS"), sourceEntityId: "alice-" + language, targetEntityId: "bob-" + language },
        { ...claim("b-" + language, b, "distrust", "DISTRUSTS"), sourceEntityId: "alice-" + language, targetEntityId: "bob-" + language }
      ] });
    assert.equal(report.transitionCount, 1, language);
  }
});

test("rejects duplicate IDs, cross-snapshot evidence, and relation-label mismatch", () => {
  const a = snap("p", "d1", "ALICE TRUSTS BOB");
  const b = snap("p", "d2", "ALICE DISTRUSTS BOB");
  const first = claim("c1", a, "trust", "TRUSTS");
  assert.throws(() => analyzeNarrativeCharacterRelationTimelines({ projectId: "p",
    snapshots: [a], claims: [first, first] }), /duplicado/u);
  const cross = { ...first, targetEvidence: evidence(b, "BOB") };
  assert.throws(() => analyzeNarrativeCharacterRelationTimelines({ projectId: "p",
    snapshots: [a, b], claims: [cross] }), /mismo snapshot/u);
  const mismatch = { ...first, relationLabel: "ALLY" };
  assert.throws(() => analyzeNarrativeCharacterRelationTimelines({ projectId: "p",
    snapshots: [a], claims: [mismatch] }), /evidencia exacta/u);
});
