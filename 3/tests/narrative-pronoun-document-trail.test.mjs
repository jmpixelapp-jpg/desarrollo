import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativePronounDocumentTrails } from "../dist/index.js";

const languages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

function evidence(projectId, documentId, revision, start, excerpt) {
  return { projectId, documentId, revision, start, end: start + excerpt.length, excerpt };
}
function fixture(language) {
  const projectId = "synthetic-" + language;
  const first = evidence(projectId, "doc-a", 1, 0, "NAME_A");
  const local = evidence(projectId, "doc-b", 2, 0, "NAME_A");
  const later = evidence(projectId, "doc-c", 1, 0, "NAME_A");
  const continuity = {
    status: "complete", version: "0.2.0", projectId, documentCount: 3,
    processedMentions: 3, excludedAmbiguousMentions: 0,
    recurringCharacters: [{
      entityId: "character-a", entityKind: "character",
      identityStatus: "upstream-id-unverified", documentCount: 3,
      occurrenceCount: 3, observedForms: ["NAME_A"],
      surfaceVariationStatus: "single-form",
      occurrences: [
        { documentId: "doc-a", documentOrder: 0, evidence: first },
        { documentId: "doc-b", documentOrder: 1, evidence: local },
        { documentId: "doc-c", documentOrder: 2, evidence: later }
      ]
    }]
  };
  const reference = {
    findingId: "finding-" + language, role: "speaker", pronoun: "PRONOUN",
    pronounEvidence: evidence(projectId, "doc-b", 2, 8, "PRONOUN"),
    candidates: [{
      entityId: "character-a", entityKind: "character",
      matchedForm: "NAME_A", matchType: "canonical-name",
      matchTypeVerification: "upstream-unverified",
      mentionEvidence: local, distanceInUtf16: 2,
      grammaticalCompatibility: "not-assessed"
    }],
    candidateStatus: "single-candidate", resolutionStatus: "not-confirmed",
    reviewStatus: "candidate"
  };
  return { continuity, reference };
}

test("expone menciones anteriores y posteriores sin crear nuevos antecedentes", () => {
  const { continuity, reference } = fixture("es");
  const result = buildNarrativePronounDocumentTrails({ continuity, references: [reference] });
  const candidate = result.items[0].candidates[0];
  assert.equal(candidate.candidateMentionVerified, true);
  assert.equal(candidate.distinctDocumentCount, 3);
  assert.equal(candidate.earlierDocumentOccurrenceCount, 1);
  assert.equal(candidate.laterDocumentOccurrenceCount, 1);
  assert.deepEqual(candidate.occurrences.map(item => item.relationToCandidateDocument), [
    "earlier-document", "same-document", "later-document"
  ]);
  assert.equal(result.items[0].resolutionStatus, "not-confirmed");
});

test("mantiene trazabilidad estructural sintética para los 30 códigos", () => {
  for (const language of languages) {
    const { continuity, reference } = fixture(language);
    const result = buildNarrativePronounDocumentTrails({ continuity, references: [reference] });
    assert.equal(result.items[0].candidates[0].occurrences.length, 3, language);
    assert.equal(result.items[0].resolutionStatus, "not-confirmed", language);
  }
});

test("rechaza proyectos ajenos y findingId duplicados", () => {
  const { continuity, reference } = fixture("es");
  assert.throws(() => buildNarrativePronounDocumentTrails({
    continuity, references: [{ ...reference, pronounEvidence: {
      ...reference.pronounEvidence, projectId: "other-project"
    } }]
  }), /proyecto/u);
  assert.throws(() => buildNarrativePronounDocumentTrails({
    continuity, references: [reference, reference]
  }), /duplicado/u);
});

test("no inventa historial si la mención candidata no está en el informe", () => {
  const { continuity, reference } = fixture("es");
  const changed = { ...reference, candidates: [{
    ...reference.candidates[0],
    mentionEvidence: evidence("synthetic-es", "doc-b", 2, 1, "OTHER")
  }] };
  const result = buildNarrativePronounDocumentTrails({ continuity, references: [changed] });
  assert.equal(result.items[0].candidates[0].candidateMentionVerified, false);
  assert.equal(result.items[0].candidates[0].occurrenceCount, 0);
  assert.equal(result.items[0].resolutionStatus, "not-confirmed");
});
