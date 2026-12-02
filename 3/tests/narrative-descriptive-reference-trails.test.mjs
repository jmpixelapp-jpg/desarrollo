import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeDescriptiveReferenceTrails } from "../dist/index.js";

const languages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];
function snapshot(language, documentId, surface) {
  return { projectId: "project-" + language, documentId, revision: 1,
    language, sourceFormat: "txt", text: "BEGIN " + surface + " END" };
}
function evidence(s, surface) {
  const start = s.text.indexOf(surface);
  return { projectId: s.projectId, documentId: s.documentId,
    revision: s.revision, start, end: start + surface.length, excerpt: surface };
}
function reference(s, findingId, entityIds = ["character-a"], status = "candidate") {
  return { findingId, surface: "LABEL", normalizedLabel: "label", entityIds,
    candidates: entityIds.map((entityId, i) => ({
      entityId, entityKind: "character", approvedLabel: "PROFILE",
      formKind: "base", reviewId: "review-" + i, reviewedAt: 1_700_000_000_000,
      profileEvidence: { projectId: s.projectId, documentId: "profile-" + entityId,
        revision: 1, start: 0, end: 7, excerpt: "PROFILE" }
    })),
    status, reviewStatus: "candidate", evidence: evidence(s, "LABEL") };
}

test("orders descriptive occurrences across documents without confirming identity", () => {
  const a = snapshot("en", "chapter-1", "LABEL");
  const b = snapshot("en", "chapter-2", "LABEL");
  const report = buildNarrativeDescriptiveReferenceTrails({
    documents: [a, b], references: [reference(a, "f1"), reference(b, "f2")]
  });
  assert.equal(report.trails.length, 1);
  assert.equal(report.trails[0].occurrenceCount, 2);
  assert.equal(report.trails[0].distinctDocumentCount, 2);
  assert.equal(report.trails[0].identityStatus, "upstream-id-unverified");
  assert.deepEqual(report.trails[0].occurrences.map(item => item.documentId), ["chapter-1", "chapter-2"]);
});

test("keeps ambiguous mentions visible but does not mark them supported across all 30 codes", () => {
  for (const language of languages) {
    const a = snapshot(language, "chapter-a", "LABEL");
    const b = snapshot(language, "chapter-b", "LABEL");
    const report = buildNarrativeDescriptiveReferenceTrails({
      documents: [a, b],
      references: [reference(a, "amb-" + language, ["character-a", "character-b"], "ambiguous")]
    });
    assert.equal(report.ambiguousReferences, 1, language);
    assert.equal(report.trails.length, 2, language);
    assert.equal(report.trails.every(t => t.occurrences[0].status === "ambiguous"), true, language);
    assert.equal(report.trails.every(t => t.identityStatus === "upstream-id-unverified"), true, language);
  }
});

test("rejects evidence outside sequence, modified offsets, duplicate IDs and mixed projects", () => {
  const a = snapshot("es", "chapter-a", "LABEL");
  const b = snapshot("es", "chapter-b", "LABEL");
  const invalid = reference(a, "bad");
  invalid.evidence = { ...invalid.evidence, excerpt: "OTHER" };
  assert.throws(() => buildNarrativeDescriptiveReferenceTrails({
    documents: [a, b], references: [invalid]
  }), /snapshot exacto/u);
  assert.throws(() => buildNarrativeDescriptiveReferenceTrails({
    documents: [a, b], references: [reference(a, "same"), reference(a, "same")]
  }), /duplicado/u);
  const foreign = snapshot("pt", "chapter-c", "LABEL");
  assert.throws(() => buildNarrativeDescriptiveReferenceTrails({
    documents: [a, foreign], references: []
  }), /mezclar proyectos/u);
  assert.throws(() => buildNarrativeDescriptiveReferenceTrails({
    documents: [a, b], references: [reference(a, "outside"), reference(foreign, "foreign")]
  }), /fuera de la secuencia/u);
});
