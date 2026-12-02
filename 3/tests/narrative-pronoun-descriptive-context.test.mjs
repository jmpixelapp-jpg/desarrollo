import test from "node:test";
import assert from "node:assert/strict";
import { connectPronounsToDescriptiveContext } from "../dist/index.js";

const languages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];
function makeSnapshot(language) {
  const text = "DESCRIPTIVE_MARKER " + language + " GAP PRONOUN_MARKER " + language;
  return { projectId: "project-" + language, documentId: "doc-" + language,
    revision: 1, language, sourceFormat: "txt", text };
}
function ev(snapshot, excerpt) {
  const start = snapshot.text.indexOf(excerpt);
  return { projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end: start + excerpt.length, excerpt };
}
function descriptive(snapshot, id = "desc-1", entityIds = ["character-1"]) {
  const surface = "DESCRIPTIVE_MARKER";
  const profile = { projectId: snapshot.projectId, documentId: "profile-" + snapshot.language,
    revision: 1, start: 0, end: 7, excerpt: "PROFILE" };
  return { findingId: id, surface, normalizedLabel: surface.toLowerCase(),
    entityIds, candidates: entityIds.map((entityId, i) => ({
      entityId, entityKind: "character", approvedLabel: "PROFILE",
      formKind: "base", reviewId: "review-" + i,
      reviewedAt: 1_700_000_000_000, profileEvidence: profile
    })), status: entityIds.length > 1 ? "ambiguous" : "candidate",
    reviewStatus: "candidate", evidence: ev(snapshot, surface) };
}
function reference(snapshot, id = "pronoun-1") {
  const pronoun = "PRONOUN_MARKER";
  return { findingId: id, role: "speaker", pronoun,
    pronounEvidence: ev(snapshot, pronoun), candidates: [],
    candidateStatus: "unresolved", resolutionStatus: "not-confirmed",
    reviewStatus: "candidate" };
}

test("exposes only descriptive mentions preceding the pronoun, without resolving it", () => {
  const snapshot = makeSnapshot("en");
  const report = connectPronounsToDescriptiveContext({
    snapshot, references: [reference(snapshot)],
    descriptiveReferences: [descriptive(snapshot)]
  });
  assert.equal(report.items[0].contextStatus, "candidate-context");
  assert.equal(report.items[0].precedingDescriptiveMentions.length, 1);
  assert.equal(report.items[0].precedingDescriptiveMentions[0].distanceInUtf16,
    snapshot.text.indexOf("PRONOUN_MARKER") - snapshot.text.indexOf("DESCRIPTIVE_MARKER") - "DESCRIPTIVE_MARKER".length);
  assert.equal(report.items[0].resolutionStatus, "not-confirmed");
});

test("preserves ambiguity and validates structural fixtures for all 30 language codes", () => {
  for (const language of languages) {
    const snapshot = makeSnapshot(language);
    const report = connectPronounsToDescriptiveContext({
      snapshot, references: [reference(snapshot)],
      descriptiveReferences: [descriptive(snapshot, "desc-" + language, ["one", "two"])]
    });
    assert.equal(report.items[0].contextStatus, "ambiguous-context", language);
    assert.deepEqual(report.items[0].precedingDescriptiveMentions[0].entityIds, ["one", "two"]);
    assert.equal(report.items[0].resolutionStatus, "not-confirmed");
  }
});

test("does not treat a descriptive mention after the pronoun as preceding context", () => {
  const snapshot = makeSnapshot("es");
  const later = { ...descriptive(snapshot), evidence: ev(snapshot, "DESCRIPTIVE_MARKER") };
  const shifted = { ...snapshot, text: "PRONOUN_MARKER antes DESCRIPTIVE_MARKER" };
  const laterReference = { ...reference(shifted), pronounEvidence: ev(shifted, "PRONOUN_MARKER") };
  const laterMention = { ...later, evidence: ev(shifted, "DESCRIPTIVE_MARKER") };
  const report = connectPronounsToDescriptiveContext({
    snapshot: shifted, references: [laterReference], descriptiveReferences: [laterMention]
  });
  assert.equal(report.items[0].contextStatus, "no-descriptive-context");
});

test("rejects foreign evidence, duplicate IDs and malformed identity lists", () => {
  const snapshot = makeSnapshot("pt");
  const foreign = { ...descriptive(snapshot), evidence: { ...ev(snapshot, "DESCRIPTIVE_MARKER"), documentId: "foreign" } };
  assert.throws(() => connectPronounsToDescriptiveContext({
    snapshot, references: [reference(snapshot)], descriptiveReferences: [foreign]
  }), /snapshot/u);
  assert.throws(() => connectPronounsToDescriptiveContext({
    snapshot, references: [reference(snapshot), reference(snapshot)],
    descriptiveReferences: []
  }), /duplicado/u);
  const mismatch = { ...descriptive(snapshot), entityIds: ["different"] };
  assert.throws(() => connectPronounsToDescriptiveContext({
    snapshot, references: [reference(snapshot)], descriptiveReferences: [mismatch]
  }), /entityIds\/status/u);
});

test("rejects descriptive profile evidence attributed to another project", () => {
  const snapshot = makeSnapshot("es");
  const foreignProfile = {
    ...descriptive(snapshot),
    candidates: descriptive(snapshot).candidates.map(candidate => ({
      ...candidate,
      profileEvidence: { ...candidate.profileEvidence, projectId: "foreign-project" }
    }))
  };
  assert.throws(() => connectPronounsToDescriptiveContext({
    snapshot, references: [reference(snapshot)], descriptiveReferences: [foreignProfile]
  }), /procedencia estructural/u);
});

test("returns preceding descriptive mentions in textual order, independent of input order", () => {
  const snapshot = makeSnapshot("es");
  const first = descriptive(snapshot, "first");
  const second = { ...descriptive(snapshot, "second"), evidence: {
    ...ev(snapshot, "DESCRIPTIVE_MARKER"),
    start: ev(snapshot, "DESCRIPTIVE_MARKER").start + 1,
    end: ev(snapshot, "DESCRIPTIVE_MARKER").end + 1,
    excerpt: snapshot.text.slice(ev(snapshot, "DESCRIPTIVE_MARKER").start + 1,
      ev(snapshot, "DESCRIPTIVE_MARKER").end + 1)
  }, surface: snapshot.text.slice(ev(snapshot, "DESCRIPTIVE_MARKER").start + 1,
      ev(snapshot, "DESCRIPTIVE_MARKER").end + 1) };
  const report = connectPronounsToDescriptiveContext({
    snapshot, references: [reference(snapshot)], descriptiveReferences: [second, first]
  });
  assert.deepEqual(report.items[0].precedingDescriptiveMentions.map(item => item.descriptiveFindingId),
    ["first", "second"]);
});

test("bounds the expanded reference-to-description context report", () => {
  const snapshot = makeSnapshot("es");
  const descriptions = Array.from({ length: 5_000 }, (_, i) =>
    descriptive(snapshot, "desc-" + i));
  const pronouns = Array.from({ length: 51 }, (_, i) => reference(snapshot, "pronoun-" + i));
  assert.throws(() => connectPronounsToDescriptiveContext({
    snapshot, references: pronouns, descriptiveReferences: descriptions
  }), /límite de enlaces/u);
});
