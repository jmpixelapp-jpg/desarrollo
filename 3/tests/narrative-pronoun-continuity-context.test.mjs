import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeDocumentContinuity, buildNarrativePronounContinuityContext } from "../dist/index.js";

function evidence(documentId, text, start, revision = 1) {
  return { projectId: "p", documentId, revision, start, end: start + 3, excerpt: text.slice(start, start + 3) };
}
function continuity() {
  return analyzeNarrativeDocumentContinuity({ projectId: "p", documents: [
    { snapshot: { projectId: "p", documentId: "d1", revision: 1, language: "es", sourceFormat: "txt", text: "Ana llegó." },
      entityMentions: [{ entityId: "ana", entityKind: "character", status: "supported", evidence: evidence("d1", "Ana llegó.", 0) }] },
    { snapshot: { projectId: "p", documentId: "d2", revision: 1, language: "es", sourceFormat: "txt", text: "Ana volvió." },
      entityMentions: [{ entityId: "ana", entityKind: "character", status: "supported", evidence: evidence("d2", "Ana volvió.", 0) }] }
  ] });
}
function reference(overrides = {}) {
  return {
    findingId: "f1", role: "speaker", pronoun: "Ella",
    pronounEvidence: { projectId: "p", documentId: "d1", revision: 1, start: 11, end: 15, excerpt: "Ella" },
    candidates: [{ entityId: "ana", entityKind: "character", mentionEvidence: evidence("d1", "Ana llegó.", 0) }],
    candidateStatus: "single-candidate", resolutionStatus: "not-confirmed", reviewStatus: "candidate",
    ...overrides
  };
}
test("attaches exact cross-document recurrence without confirming a pronoun antecedent", () => {
  const result = buildNarrativePronounContinuityContext({ continuity: continuity(), references: [reference()] });
  assert.equal(result.contexts[0].candidates[0].recursAcrossDocuments, true);
  assert.equal(result.contexts[0].candidates[0].recurringDocumentCount, 2);
  assert.equal(result.contexts[0].candidates[0].identityBasis, "upstream-entity-id");
  assert.equal(result.contexts[0].candidates[0].identityStatus, "upstream-id-unverified");
  assert.equal(result.contexts[0].resolutionStatus, "not-confirmed");
});
test("does not attach recurrence if the candidate mention is not an exact continuity occurrence", () => {
  const ref = reference({ candidates: [{ entityId: "ana", entityKind: "character",
    mentionEvidence: { ...evidence("d1", "Ana llegó.", 4), excerpt: "llegó", start: 4, end: 9 } }] });
  const result = buildNarrativePronounContinuityContext({ continuity: continuity(), references: [ref] });
  assert.equal(result.contexts[0].candidates[0].continuityOccurrenceVerified, false);
  assert.equal(result.contexts[0].candidates[0].recursAcrossDocuments, false);
});
test("preserves ambiguous candidates and unresolved references", () => {
  const ambiguous = reference({ candidateStatus: "ambiguous", candidates: [
    reference().candidates[0],
    { entityId: "other", entityKind: "character", mentionEvidence: evidence("d1", "Ana llegó.", 0) }
  ] });
  const unresolved = reference({ findingId: "f2", candidateStatus: "unresolved", candidates: [] });
  const result = buildNarrativePronounContinuityContext({ continuity: continuity(), references: [ambiguous, unresolved] });
  assert.deepEqual(result.contexts[0].candidates.map(x => x.candidateStatus), ["ambiguous", "ambiguous"]);
  assert.equal(result.contexts[1].candidateStatus, "unresolved");
  assert.deepEqual(result.contexts[1].candidates, []);
});
test("rejects duplicate finding IDs and cross-project candidate evidence", () => {
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [reference(), reference()]
  }), /repite un hallazgo/u);
  const foreign = reference({ candidates: [{ entityId: "ana", entityKind: "character",
    mentionEvidence: { ...evidence("d1", "Ana llegó.", 0), projectId: "other" } }] });
  assert.throws(() => buildNarrativePronounContinuityContext({ continuity: continuity(), references: [foreign] }), /mismo proyecto/u);
});
test("rejects continuity occurrences that mix project identities", () => {
  const base = continuity();
  const character = base.recurringCharacters[0];
  const malformed = { ...base, recurringCharacters: [{
    ...character,
    occurrences: character.occurrences.map((occurrence, index) => index === 1
      ? { ...occurrence, evidence: { ...occurrence.evidence, projectId: "other-project" } }
      : occurrence)
  }] };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformed, references: [reference()]
  }), /mismo proyecto/u);
});

test("rejects continuity reports that assign different documents to the same order", () => {
  const base = continuity();
  const character = base.recurringCharacters[0];
  const malformed = { ...base, recurringCharacters: [{
    ...character,
    occurrences: character.occurrences.map((occurrence, index) =>
      index === 1 ? { ...occurrence, documentOrder: 0 } : occurrence)
  }] };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformed, references: [reference()]
  }), /orden documental debe identificar/u);
});

test("rejects recurring-character occurrences that run backwards through document order", () => {
  const base = continuity();
  const character = base.recurringCharacters[0];
  const malformed = { ...base, recurringCharacters: [{
    ...character, occurrences: [...character.occurrences].reverse()
  }] };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformed, references: [reference()]
  }), /orden documental y textual/u);
});

test("rejects duplicate recurring identities in malformed continuity reports", () => {
  const report = continuity();
  const duplicate = { ...report, recurringCharacters: [...report.recurringCharacters, report.recurringCharacters[0]] };
  assert.throws(() => buildNarrativePronounContinuityContext({ continuity: duplicate, references: [] }), /repite una identidad/u);
});

test("rejects candidate-status cardinality mismatches before adding continuity context", () => {
  const oneCandidateMarkedAmbiguous = reference({ candidateStatus: "ambiguous" });
  const twoCandidatesMarkedSingle = reference({ candidates: [
    reference().candidates[0],
    { entityId: "other", entityKind: "character", mentionEvidence: evidence("d1", "Ana llegó.", 0) }
  ] });
  const unresolvedWithCandidate = reference({ candidateStatus: "unresolved" });
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [oneCandidateMarkedAmbiguous]
  }), /candidateStatus/u);
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [twoCandidatesMarkedSingle]
  }), /candidateStatus/u);
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [unresolvedWithCandidate]
  }), /candidateStatus/u);
});
test("rejects a candidate mention from another document revision", () => {
  const foreignRevision = reference({ candidates: [{
    entityId: "ana", entityKind: "character",
    mentionEvidence: { ...evidence("d1", "Ana llegó.", 0), revision: 2 }
  }] });
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [foreignRevision]
  }), /mismo documento y revisión/u);
});

test("rejects internally inconsistent continuity occurrence counts and document identities", () => {
  const base = continuity();
  const character = base.recurringCharacters[0];
  const wrongCount = { ...base, recurringCharacters: [{ ...character, documentCount: 3 }] };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: wrongCount, references: [reference()]
  }), /documentCount no coincide/u);

  const wrongDocument = { ...base, recurringCharacters: [{
    ...character,
    occurrences: character.occurrences.map((occurrence, index) => index === 0
      ? { ...occurrence, evidence: { ...occurrence.evidence, documentId: "foreign-document" } }
      : occurrence)
  }] };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: wrongDocument, references: [reference()]
  }), /metadatos o evidencia incoherentes/u);

  const wrongOccurrenceCount = { ...base, recurringCharacters: [{
    ...character, occurrenceCount: character.occurrenceCount + 1
  }] };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: wrongOccurrenceCount, references: [reference()]
  }), /identidad recurrente/u);
});

test("rejects non-canonical IDs and candidates that occur after the pronoun", () => {
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [reference({ findingId: " f1 " })]
  }), /identificador canónico/u);

  const paddedEntity = reference({ candidates: [{
    ...reference().candidates[0], entityId: " ana "
  }] });
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [paddedEntity]
  }), /identificador canónico/u);

  const afterPronoun = reference({ candidates: [{
    entityId: "ana", entityKind: "character",
    mentionEvidence: { ...evidence("d1", "Ana llegó.", 0), start: 12, end: 15, excerpt: "gó." }
  }] });
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [afterPronoun]
  }), /debe preceder/u);
});

test("rejects evidence whose UTF-16 excerpt length disagrees with its offsets", () => {
  const badPronoun = reference({
    pronounEvidence: { ...reference().pronounEvidence, excerpt: "Ella!" }
  });
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [badPronoun]
  }), /evidencia válida/u);

  const badMention = reference({ candidates: [{
    ...reference().candidates[0],
    mentionEvidence: { ...evidence("d1", "Ana llegó.", 0), excerpt: "A" }
  }] });
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: continuity(), references: [badMention]
  }), /evidencia válida/u);

  const base = continuity();
  const character = base.recurringCharacters[0];
  const malformedOccurrence = {
    ...base,
    recurringCharacters: [{
      ...character,
      occurrences: character.occurrences.map((occurrence, index) => index === 0
        ? { ...occurrence, evidence: { ...occurrence.evidence, excerpt: "A" } }
        : occurrence)
    }]
  };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformedOccurrence, references: []
  }), /metadatos o evidencia incoherentes/u);
});

test("rejects references from another project even when continuity has no recurring characters", () => {
  const emptyContinuity = analyzeNarrativeDocumentContinuity({ projectId: "p", documents: [
    { snapshot: { projectId: "p", documentId: "d1", revision: 1, language: "es", sourceFormat: "txt", text: "Ella llegó." },
      entityMentions: [] }
  ] });
  assert.equal(emptyContinuity.projectId, "p");
  assert.deepEqual(emptyContinuity.recurringCharacters, []);
  const foreignReference = reference({
    pronounEvidence: { ...reference().pronounEvidence, projectId: "other" },
    candidates: [{ ...reference().candidates[0], mentionEvidence: { ...reference().candidates[0].mentionEvidence, projectId: "other" } }]
  });
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: emptyContinuity, references: [foreignReference]
  }), /otro proyecto/u);
});

test("rejects continuity occurrences that disagree with the report project identity", () => {
  const base = continuity();
  const malformed = { ...base, recurringCharacters: base.recurringCharacters.map(character => ({
    ...character,
    occurrences: character.occurrences.map(occurrence => ({
      ...occurrence, evidence: { ...occurrence.evidence, projectId: "other-project" }
    }))
  })) };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformed, references: []
  }), /metadatos o evidencia incoherentes/u);
});

test("propagates unverified name variation instead of presenting recurrence as stable identity", () => {
  const variation = analyzeNarrativeDocumentContinuity({ projectId: "p", documents: [
    { snapshot: { projectId: "p", documentId: "d1", revision: 1, language: "es", sourceFormat: "txt", text: "Ana llegó." },
      entityMentions: [{ entityId: "person-1", entityKind: "character", status: "supported", evidence: evidence("d1", "Ana llegó.", 0) }] },
    { snapshot: { projectId: "p", documentId: "d2", revision: 1, language: "es", sourceFormat: "txt", text: "Eva volvió." },
      entityMentions: [{ entityId: "person-1", entityKind: "character", status: "supported", evidence: evidence("d2", "Eva volvió.", 0) }] }
  ] });
  const result = buildNarrativePronounContinuityContext({
    continuity: variation,
    references: [reference({ candidates: [{
      entityId: "person-1", entityKind: "character",
      mentionEvidence: evidence("d1", "Ana llegó.", 0)
    }] })]
  });
  const candidate = result.contexts[0].candidates[0];
  assert.equal(candidate.recursAcrossDocuments, true);
  assert.deepEqual(candidate.observedForms, ["Ana", "Eva"]);
  assert.equal(candidate.surfaceVariationStatus, "multiple-forms-unverified");
  assert.equal(result.contexts[0].resolutionStatus, "not-confirmed");
});

test("rejects continuity reports whose surface variation label contradicts observed forms", () => {
  const base = continuity();
  const malformed = { ...base, recurringCharacters: base.recurringCharacters.map(item => ({
    ...item, observedForms: ["Ana", "Eva"], surfaceVariationStatus: "single-form"
  })) };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformed, references: []
  }), /identidad recurrente de personaje inválida/u);
});

test("marks candidates without an exact recurring occurrence as not recurring", () => {
  const result = buildNarrativePronounContinuityContext({
    continuity: continuity(),
    references: [reference({ candidates: [{
      entityId: "not-in-continuity", entityKind: "character",
      mentionEvidence: evidence("d1", "Ana llegó.", 0)
    }] })]
  });
  const candidate = result.contexts[0].candidates[0];
  assert.equal(candidate.surfaceVariationStatus, "not-recurring");
  assert.deepEqual(candidate.observedForms, []);
  assert.equal(candidate.continuityOccurrenceVerified, false);
});

test("rejects observed name forms that are not present in the exact continuity occurrences", () => {
  const base = continuity();
  const malformed = { ...base, recurringCharacters: base.recurringCharacters.map(item => ({
    ...item, observedForms: ["Ana", "Eva"], surfaceVariationStatus: "multiple-forms-unverified"
  })) };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformed, references: []
  }), /no coincide exactamente/u);
});

test("publishes the revised pronoun continuity context contract version", () => {
  const result = buildNarrativePronounContinuityContext({ continuity: continuity(), references: [] });
  assert.equal(result.version, "0.3.0");
});


test("rejects continuity groups that omit or falsify upstream identity verification status", () => {
  const base = continuity();
  const malformed = { ...base, recurringCharacters: base.recurringCharacters.map(item => ({
    ...item, identityStatus: "verified"
  })) };
  assert.throws(() => buildNarrativePronounContinuityContext({
    continuity: malformed, references: []
  }), /identidad recurrente de personaje inválida/u);
});

test("retains upstream-unverified identity status when no exact recurrence is available", () => {
  const result = buildNarrativePronounContinuityContext({
    continuity: continuity(),
    references: [reference({ candidates: [{
      entityId: "external-candidate", entityKind: "character",
      mentionEvidence: evidence("d1", "Ana llegó.", 0)
    }] })]
  });
  assert.equal(result.contexts[0].candidates[0].identityStatus, "upstream-id-unverified");
  assert.equal(result.contexts[0].candidates[0].continuityOccurrenceVerified, false);
});
