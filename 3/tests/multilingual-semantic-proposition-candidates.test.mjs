import test from "node:test";
import assert from "node:assert/strict";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

test("derives traceable proposition hypotheses from raw Spanish text without upstream annotations", () => {
  const text = "Mara va a casa. Pedro ve a Ana.";
  const report = understandMultilingualDocument({
    projectId: "semantic-kernel-test", documentId: "raw-text", revision: 1,
    language: "es", sourceFormat: "txt", text
  });
  const semantic = report.semanticPropositions;
  assert.equal(semantic.counts.sentences, 2);
  assert.ok(semantic.counts.predicateHypotheses >= 2);
  assert.ok(semantic.propositions.some(item => item.predicateLexeme === "va"));
  assert.ok(semantic.propositions.some(item => item.predicateLexeme === "ve"));
  for (const proposition of semantic.propositions) {
    assert.equal(proposition.syntacticRoleStatus, "unresolved");
    assert.equal(proposition.semanticRoleStatus, "unresolved");
    assert.equal(proposition.eventStatus, "not-confirmed");
    assert.equal(text.slice(proposition.predicateEvidence.start, proposition.predicateEvidence.end),
      proposition.predicateEvidence.excerpt);
    assert.equal(text.slice(proposition.sentenceEvidence.start, proposition.sentenceEvidence.end),
      proposition.sentenceEvidence.excerpt);
  }
});

test("does not turn homographic verbal candidates into confirmed semantic roles or facts", () => {
  const report = understandMultilingualDocument({
    projectId: "semantic-kernel-test", documentId: "ambiguous", revision: 1,
    language: "es", sourceFormat: "txt", text: "Mara es médica."
  });
  assert.ok(report.semanticPropositions.propositions.length >= 1);
  assert.ok(report.semanticPropositions.propositions.every(item =>
    item.semanticRoleStatus === "unresolved" && item.eventStatus === "not-confirmed"));
});
