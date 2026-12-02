import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeIndirectReferenceEvidence } from "../dist/index.js";

const languages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];
function snapshot(language, documentId, text) {
  return { projectId: "project-" + language, documentId, revision: 1,
    language, text, sourceFormat: "txt" };
}
function evidence(s, excerpt) {
  const start = s.text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: s.projectId, documentId: s.documentId,
    revision: s.revision, start, end: start + excerpt.length, excerpt };
}
function claim(s1, s2, id = "claim-1") {
  const sourceExcerpt = ["door", "puerta", "ENTITY_A"].find(value => s1.text.includes(value)) ?? s1.text;
  const targetExcerpt = ["hinge", "bisagra", "ENTITY_B"].find(value => s2.text.includes(value)) ?? s2.text;
  return { claimId: id, sourceEntityId: "entity-source",
    targetEntityId: "entity-target", relationKind: "part-whole",
    status: "supported", sourceEvidence: evidence(s1, sourceExcerpt),
    targetEvidence: evidence(s2, targetExcerpt), annotationId: "annotation-1" };
}

test("validates an explicit cross-document indirect relation without confirming it", () => {
  const a = snapshot("en", "doc-a", "A door stood open.");
  const b = snapshot("en", "doc-b", "The hinge was damaged.");
  const result = validateNarrativeIndirectReferenceEvidence({
    snapshots: [a, b], claims: [claim(a, b)]
  });
  assert.equal(result.supportedCount, 1);
  assert.equal(result.claims[0].relationKind, "part-whole");
  assert.equal(result.claims[0].resolutionStatus, "not-confirmed");
});

test("preserves ambiguous annotation and validates synthetic fixtures for all 30 codes", () => {
  for (const language of languages) {
    const a = snapshot(language, "doc-a", "ENTITY_A is present.");
    const b = snapshot(language, "doc-b", "ENTITY_B is mentioned.");
    const c = claim(a, b, "claim-" + language);
    const result = validateNarrativeIndirectReferenceEvidence({
      snapshots: [a, b], claims: [{ ...c, status: "ambiguous" }]
    });
    assert.equal(result.ambiguousCount, 1, language);
    assert.equal(result.claims[0].resolutionStatus, "not-confirmed", language);
  }
});

test("rejects altered evidence, mixed projects, duplicate claims and self-relations", () => {
  const a = snapshot("es", "doc-a", "La puerta está abierta.");
  const b = snapshot("es", "doc-b", "La bisagra está rota.");
  const valid = claim(a, b);
  assert.throws(() => validateNarrativeIndirectReferenceEvidence({
    snapshots: [a, b], claims: [{ ...valid,
      sourceEvidence: { ...valid.sourceEvidence, excerpt: "otra" } }]
  }), /snapshot|offsets|fragmento/u);
  const foreign = { ...snapshot("es", "doc-c", "Other text."), projectId: "foreign-project" };
  assert.throws(() => validateNarrativeIndirectReferenceEvidence({
    snapshots: [a, foreign], claims: []
  }), /mezclar proyectos/u);
  assert.throws(() => validateNarrativeIndirectReferenceEvidence({
    snapshots: [a, b], claims: [valid, valid]
  }), /claimId duplicado/u);
  assert.throws(() => validateNarrativeIndirectReferenceEvidence({
    snapshots: [a, b], claims: [{ ...valid, targetEntityId: valid.sourceEntityId }]
  }), /distinguir entidad/u);
});

test("rejects offsets that split a Unicode surrogate pair", () => {
  const s = snapshot("es", "doc-u", "A😀B");
  const bad = { projectId: s.projectId, documentId: s.documentId, revision: 1,
    start: 2, end: 3, excerpt: "\ud83d" };
  assert.throws(() => validateNarrativeIndirectReferenceEvidence({
    snapshots: [s], claims: [{
      claimId: "unicode-1", sourceEntityId: "a", targetEntityId: "b",
      relationKind: "other-explicit", status: "supported",
      sourceEvidence: bad, targetEvidence: evidence(s, "B"), annotationId: "ann"
    }]
  }), /snapshot|Unicode/u);
});
