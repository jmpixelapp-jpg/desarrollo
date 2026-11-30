import test from "node:test";
import assert from "node:assert/strict";
import {
  auditCharacterConflictInteractions,
  adaptCharacterConflictInteractionReportToEditorialFindings,
  auditCharacterDevelopment,
  adaptCharacterDevelopmentReportToEditorialFindings,
  aggregateEditorialFindingBatches,
  createPrioritizedEditorialReport
} from "../dist/index.js";

const text = "Mara enfrentó al consejo. Mara volvió a desafiar el acuerdo.";
const snapshot = {
  projectId: "conflict-development-project",
  documentId: "chapter-15",
  revision: 15,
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
function conflictResult() {
  const report = auditCharacterConflictInteractions({
    requestId: "conflict-audit-15",
    snapshot,
    conflictEvents: [{
      conflictEventId: "resolution-1",
      conflictId: "council-dispute",
      timelineId: "main",
      eventKind: "resolved",
      participantIds: ["mara"],
      chronologyOrder: 2,
      status: "supported",
      evidence: evidence("Mara enfrentó al consejo.")
    }],
    interactions: [{
      interactionId: "interaction-after-resolution",
      conflictId: "council-dispute",
      conflictEventId: "resolution-1",
      characterId: "mara",
      timelineId: "main",
      interactionKind: "confronts",
      effect: "changes-conflict",
      chronologyOrder: 3,
      status: "supported",
      evidence: evidence("Mara volvió a desafiar el acuerdo.")
    }]
  });
  return adaptCharacterConflictInteractionReportToEditorialFindings({
    auditId: "conflict-adapter-15", snapshot, report
  });
}
function developmentResult() {
  const report = auditCharacterDevelopment({
    requestId: "development-audit-15",
    snapshot,
    events: [
      {
        eventId: "fear-introduced",
        characterId: "mara",
        aspectId: "defiance",
        aspectKind: "behavior",
        timelineId: "main",
        chronologyOrder: 1,
        status: "supported",
        eventKind: "introduced",
        evidence: evidence("Mara enfrentó al consejo.")
      },
      {
        eventId: "fear-changed",
        characterId: "mara",
        aspectId: "defiance",
        aspectKind: "behavior",
        timelineId: "main",
        chronologyOrder: 2,
        status: "supported",
        eventKind: "changed",
        evidence: evidence("Mara volvió a desafiar el acuerdo.")
      }
    ]
  });
  return adaptCharacterDevelopmentReportToEditorialFindings({
    auditId: "development-adapter-15", snapshot, report
  });
}
function source(sourceId, result) {
  return {
    sourceId,
    result: {
      status: result.status,
      findings: result.findings,
      warnings: (result.skippedSignalCount ?? result.skippedTransitionCount) > 0
        ? ["La fuente omitió señales no convertibles."] : [],
      omissions: [],
      limitations: result.limitations
    }
  };
}

test("integra conflictos e interacciones junto al desarrollo de personajes", () => {
  const conflict = conflictResult();
  const development = developmentResult();
  assert.equal(conflict.convertedSignalCount, 1);
  assert.equal(development.convertedTransitionCount, 1);

  const batch = aggregateEditorialFindingBatches([
    source("character-conflict-interaction", conflict),
    source("character-development", development)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "complete");
  assert.equal(report.status, "complete");
  assert.equal(report.totalFindings, 2);
  assert.deepEqual(report.sources.map(item => item.sourceId), [
    "character-conflict-interaction", "character-development"
  ]);
  assert.deepEqual(report.items.map(item => item.sourceId).sort(), [
    "character-conflict-interaction", "character-development"
  ]);
  const conflictItem = report.items.find(item =>
    item.sourceId === "character-conflict-interaction"
  );
  const developmentItem = report.items.find(item =>
    item.sourceId === "character-development"
  );
  assert.equal(conflictItem.evidenceStatus, "candidate");
  assert.equal(conflictItem.reviewState, "unreviewed");
  assert.equal(conflictItem.evidence[0].excerpt, "Mara enfrentó al consejo.");
  assert.equal(developmentItem.evidenceStatus, "candidate");
  assert.equal(developmentItem.reviewState, "unreviewed");
  assert.deepEqual(developmentItem.evidence.map(item => item.excerpt), [
    "Mara enfrentó al consejo.",
    "Mara volvió a desafiar el acuerdo."
  ]);
  assert.equal(report.confidence.status, "not-calibrated");
  assert.ok(report.sources.every(item => item.limitations.length > 0));
});

test("propaga una fuente parcial sin perder la otra fuente completa", () => {
  const conflict = conflictResult();
  const development = adaptCharacterDevelopmentReportToEditorialFindings({
    auditId: "development-adapter-partial-15",
    snapshot,
    report: {
      ...auditCharacterDevelopment({
        requestId: "development-audit-partial-15",
        snapshot,
        events: [{
          eventId: "fear-introduced",
          characterId: "mara",
          aspectId: "defiance",
          aspectKind: "behavior",
          timelineId: "main",
          chronologyOrder: 1,
          status: "supported",
          eventKind: "introduced",
          evidence: evidence("Mara enfrentó al consejo.")
        }, {
          eventId: "fear-changed",
          characterId: "mara",
          aspectId: "defiance",
          aspectKind: "behavior",
          timelineId: "main",
          chronologyOrder: 2,
          status: "supported",
          eventKind: "changed",
          evidence: evidence("Mara volvió a desafiar el acuerdo.")
        }]
      }),
      transitionsForReview: [
        ...auditCharacterDevelopment({
          requestId: "development-audit-partial-15b",
          snapshot,
          events: [{
            eventId: "fear-introduced",
            characterId: "mara",
            aspectId: "defiance",
            aspectKind: "behavior",
            timelineId: "main",
            chronologyOrder: 1,
            status: "supported",
            eventKind: "introduced",
            evidence: evidence("Mara enfrentó al consejo.")
          }, {
            eventId: "fear-changed",
            characterId: "mara",
            aspectId: "defiance",
            aspectKind: "behavior",
            timelineId: "main",
            chronologyOrder: 2,
            status: "supported",
            eventKind: "changed",
            evidence: evidence("Mara volvió a desafiar el acuerdo.")
          }]
        }).transitionsForReview,
        { reason: "unregistered-development-reason" }
      ]
    }
  });
  assert.equal(conflict.status, "complete");
  assert.equal(development.status, "partial");
  assert.equal(development.convertedTransitionCount, 1);
  assert.equal(development.skippedTransitionCount, 1);

  const batch = aggregateEditorialFindingBatches([
    source("character-conflict-interaction", conflict),
    source("character-development", development)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "partial");
  assert.equal(report.status, "partial");
  assert.equal(report.totalFindings, 2);
  assert.ok(report.warnings.some(item => item.sourceId === "character-development"));
  assert.ok(report.items.some(item => item.sourceId === "character-conflict-interaction"));
});
