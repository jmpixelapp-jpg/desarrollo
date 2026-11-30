import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterDialogueReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Nora preguntó por la llave. Ivo respondió antes. Nora reveló el secreto. Ivo corrigió a Nora.";
const snapshot = { projectId: "p", documentId: "d", revision: 6, language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 6, start, end: start + excerpt.length, excerpt };
}
function item(reason, extra = {}) {
  return {
    utteranceId: "utterance-answer", speakerId: "ivo", recipientId: "nora",
    evidence: evidence("Ivo respondió antes."), reason, ...extra
  };
}
function report(reviewItems) {
  return { indexedUtterances: 4, indexedCharacters: 2, excludedAmbiguousUtterances: 0,
    reviewItems, limitations: ["Fuente conversacional anotada previamente."] };
}
function convert(reviewItems) {
  return adaptCharacterDialogueReportToEditorialFindings({
    auditId: "character-dialogue-audit", snapshot, report: report(reviewItems)
  });
}

test("converts all five supported character dialogue review reasons", () => {
  const result = convert([
    item("recipient-did-not-yet-know-information", { informationId: "secret" }),
    item("answer-linked-question-not-in-input", { relatedUtteranceId: "question-outside-batch" }),
    item("answer-precedes-question", {
      relatedUtteranceId: "question-1", relatedEvidence: evidence("Nora preguntó por la llave.")
    }),
    item("answer-participants-do-not-match", {
      relatedUtteranceId: "question-2", relatedEvidence: evidence("Nora preguntó por la llave.")
    }),
    item("answer-question-order-unresolved", {
      relatedUtteranceId: "question-3", relatedEvidence: evidence("Nora preguntó por la llave.")
    })
  ]);
  assert.equal(result.convertedReviewItemCount, 5);
  assert.equal(result.skippedReviewItemCount, 0);
  assert.ok(result.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
});

test("maps dialogue knowledge, missing linked question and participant/time issues", () => {
  const result = convert([
    item("recipient-did-not-yet-know-information"),
    item("answer-linked-question-not-in-input", { relatedUtteranceId: "q-outside" }),
    item("answer-precedes-question", {
      relatedUtteranceId: "q-1", relatedEvidence: evidence("Nora preguntó por la llave.")
    }),
    item("answer-participants-do-not-match", {
      relatedUtteranceId: "q-2", relatedEvidence: evidence("Nora preguntó por la llave.")
    }),
    item("answer-question-order-unresolved", {
      relatedUtteranceId: "q-3", relatedEvidence: evidence("Nora preguntó por la llave.")
    })
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.category), [
    "character-continuity", "missing-information", "temporal-continuity", "character-continuity",
    "temporal-continuity"
  ]);
  assert.deepEqual(result.findings.map(finding => finding.value.severity), [
    "info", "minor", "moderate", "moderate", "info"
  ]);
});

test("preserves utterance, participants, information ID and exact evidence", () => {
  const finding = convert([item("recipient-did-not-yet-know-information", {
    informationId: "hidden-key"
  })]).findings[0];
  assert.match(finding.value.impact, /utterance-answer/u);
  assert.match(finding.value.impact, /ivo/u);
  assert.match(finding.value.impact, /nora/u);
  assert.match(finding.value.impact, /hidden-key/u);
  assert.equal(finding.evidence[0].excerpt, "Ivo respondió antes.");
  assert.equal(finding.extractor.name, "character-dialogue-finding-adapter");
});

test("does not call an absent question absent from the whole book", () => {
  const finding = convert([item("answer-linked-question-not-in-input", {
    relatedUtteranceId: "question-other-chapter"
  })]).findings[0];
  assert.equal(finding.value.severity, "minor");
  assert.match(finding.explanation, /otro fragmento, capítulo o documento/u);
});

test("requires paired evidence only for in-batch question comparisons", () => {
  const result = convert([
    item("answer-precedes-question", { relatedUtteranceId: "q-only" }),
    item("answer-question-order-unresolved", { relatedUtteranceId: "q-tie" }),
    item("answer-precedes-question", {
      relatedEvidence: evidence("Nora preguntó por la llave.")
    }),
    item("answer-linked-question-not-in-input", {
      relatedUtteranceId: "q-outside", relatedEvidence: evidence("Nora preguntó por la llave.")
    })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedReviewItemCount, 4);
});

test("skips unknown and malformed items", () => {
  const result = convert([
    item("unknown-reason"),
    item("answer-precedes-question", {
      relatedUtteranceId: "q", relatedEvidence: null
    }),
    item("recipient-did-not-yet-know-information", { speakerId: "x".repeat(257) }),
    item("recipient-did-not-yet-know-information", { informationId: "x".repeat(257) })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedReviewItemCount, 4);
});

test("rejects primary or related evidence from a different revision", () => {
  assert.throws(() => convert([
    item("recipient-did-not-yet-know-information", {
      evidence: { ...evidence("Ivo respondió antes."), revision: 5 }
    })
  ]), /no coincide/u);
  assert.throws(() => convert([
    item("answer-precedes-question", {
      relatedUtteranceId: "q",
      relatedEvidence: { ...evidence("Nora preguntó por la llave."), revision: 5 }
    })
  ]), /no coincide/u);
});

test("requires bounded audit ID and review item collection", () => {
  assert.throws(() => adaptCharacterDialogueReportToEditorialFindings({
    auditId: "", snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterDialogueReportToEditorialFindings({
    auditId: "x".repeat(161), snapshot, report: report([])
  }), /auditId/u);
  assert.throws(() => adaptCharacterDialogueReportToEditorialFindings({
    auditId: "audit", snapshot, report: report(Array(10_001).fill(null))
  }), /10.000/u);
});

test("does not promote dialogue candidates into global coherence observations", () => {
  const result = convert([item("answer-precedes-question", {
    relatedUtteranceId: "q", relatedEvidence: evidence("Nora preguntó por la llave.")
  })]);
  const global = adaptEditorialFindingsForGlobalCoherence(snapshot,
    result.findings.map(finding => ({
      auditId: "character-dialogue-audit", finding, subjectIds: ["nora", "ivo"]
    }))
  );
  assert.equal(global.observations.length, 0);
  assert.equal(global.skippedFindings.length, 1);
  assert.equal(global.skippedFindings[0].reason, "not-supported");
});

test("returns frozen deterministic findings", () => {
  const entries = [item("answer-linked-question-not-in-input", {
    relatedUtteranceId: "question-outside"
  })];
  const first = convert(entries);
  const second = convert(entries);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.ok(Object.isFrozen(first.findings[0].evidence));
});

test("preserves source audit limitations and marks skipped input as partial", () => {
  const complete = convert([]);
  assert.equal(complete.status, "complete");
  assert.ok(complete.limitations.length >= 4);
  const partial = convert([{ reason: "unknown-reason" }]);
  assert.equal(partial.status, "partial");
  assert.equal(partial.findings.length, 0);
  assert.ok(partial.limitations.length >= 4);
});
