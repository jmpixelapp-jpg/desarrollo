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
