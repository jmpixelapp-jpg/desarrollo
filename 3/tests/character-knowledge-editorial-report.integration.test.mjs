import test from "node:test";
import assert from "node:assert/strict";
import {
  auditCharacterKnowledgeProgression,
  adaptCharacterKnowledgeReportToEditorialFindings,
  aggregateEditorialFindingBatches,
  createPrioritizedEditorialReport
} from "../dist/index.js";

const text = "Mara utilizó la clave secreta. Mara adquirió la clave secreta.";
const snapshot = {
  projectId: "knowledge-editorial-project",
  documentId: "chapter-13",
  revision: 13,
  language: "es",
  sourceFormat: "txt",
  text
};
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return {
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}
function knowledgeAudit() {
  return auditCharacterKnowledgeProgression({
    requestId: "knowledge-audit-13",
    snapshot,
    events: [
      {
        eventId: "knowledge-use",
        characterId: "mara",
        knowledgeId: "secret-key",
        timelineId: "main",
        chronologyOrder: 1,
        status: "supported",
        eventKind: "used",
        epistemicKind: "fact",
        useMode: "relied-on",
        evidence: evidence("Mara utilizó la clave secreta.")
      },
      {
        eventId: "knowledge-acquisition",
        characterId: "mara",
        knowledgeId: "secret-key",
        timelineId: "main",
        chronologyOrder: 2,
        status: "supported",
        eventKind: "acquired",
        epistemicKind: "fact",
        evidence: evidence("Mara adquirió la clave secreta.")
      }
    ]
  });
}
function adapt(report, auditId = "knowledge-adapter-13") {
  return adaptCharacterKnowledgeReportToEditorialFindings({
    auditId, snapshot, report
  });
}
function source(sourceId, result) {
  return {
    sourceId,
    result: {
      status: result.status,
      findings: result.findings,
      warnings: result.skippedReviewItemCount > 0
        ? ["La fuente de conocimiento omitió señales no convertibles."] : [],
      omissions: [],
      limitations: result.limitations
    }
  };
}

test("integra auditoría epistemológica real con el informe editorial priorizado", () => {
  const audit = knowledgeAudit();
  assert.equal(audit.reviewItems.length, 1);
  assert.equal(audit.reviewItems[0].reason, "used-before-first-acquisition");

  const adapted = adapt(audit);
  assert.equal(adapted.status, "complete");
  assert.equal(adapted.convertedReviewItemCount, 1);

  const batch = aggregateEditorialFindingBatches([
    source("character-knowledge", adapted)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "complete");
  assert.equal(report.status, "complete");
  assert.equal(report.totalFindings, 1);
  assert.equal(report.items[0].sourceId, "character-knowledge");
  assert.equal(report.items[0].evidenceStatus, "candidate");
  assert.equal(report.items[0].reviewState, "unreviewed");
  assert.deepEqual(report.items[0].evidence.map(item => item.excerpt), [
    "Mara utilizó la clave secreta.",
    "Mara adquirió la clave secreta."
  ]);
  assert.equal(report.confidence.status, "not-calibrated");
  assert.ok(report.sources[0].limitations.length > 0);
});

test("propaga señales epistemológicas no convertibles sin perder hallazgos válidos", () => {
  const audit = knowledgeAudit();
  const adapted = adapt({
    ...audit,
    reviewItems: [
      ...audit.reviewItems,
      { ...audit.reviewItems[0], reason: "unregistered-epistemic-reason" }
    ]
  }, "knowledge-adapter-partial-13");

  assert.equal(adapted.status, "partial");
  assert.equal(adapted.convertedReviewItemCount, 1);
  assert.equal(adapted.skippedReviewItemCount, 1);

  const batch = aggregateEditorialFindingBatches([
    source("character-knowledge", adapted)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "partial");
  assert.equal(report.status, "partial");
  assert.equal(report.totalFindings, 1);
  assert.equal(report.warnings[0].sourceId, "character-knowledge");
  assert.equal(report.items[0].sourceId, "character-knowledge");
});
