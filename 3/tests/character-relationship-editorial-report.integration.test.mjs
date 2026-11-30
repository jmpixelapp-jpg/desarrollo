import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterRelationshipReportToEditorialFindings,
  aggregateEditorialFindingBatches,
  auditCharacterRelationshipProgression,
  createPrioritizedEditorialReport
} from "../dist/index.js";

const text = "Ana confía en Bruno. Ana desconfía de Bruno. Ana perdona a Bruno.";
const snapshot = {
  projectId: "relationship-project", documentId: "chapter-7",
  revision: 5, language: "es", sourceFormat: "txt", text
};
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return {
    projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end: start + excerpt.length, excerpt
  };
}
function event(eventId, excerpt, chronologyOrder, overrides = {}) {
  return {
    eventId, relationshipId: "ana-bruno", observerCharacterId: "ana",
    otherCharacterId: "bruno", timelineId: "main", chronologyOrder,
    status: "supported", relationshipKind: "friendship",
    eventKind: "established", evidence: evidence(excerpt), ...overrides
  };
}
function pipeline(events) {
  const audit = auditCharacterRelationshipProgression({
    requestId: "relationship-report-request", snapshot, events
  });
  const adapted = adaptCharacterRelationshipReportToEditorialFindings({
    auditId: "relationship-report-audit", snapshot, report: audit
  });
  const batch = aggregateEditorialFindingBatches([{
    sourceId: "character-relationship-progression",
    result: {
      status: adapted.status, findings: adapted.findings,
      warnings: adapted.skippedTransitionCount
        ? [`Transiciones omitidas: ${adapted.skippedTransitionCount}.`] : [],
      omissions: [], limitations: adapted.limitations
    }
  }]);
  return { audit, adapted, batch, report: createPrioritizedEditorialReport(batch) };
}

test("integra progresión de relaciones en el informe editorial conservando ambas evidencias", () => {
  const result = pipeline([
    event("trust", "Ana confía en Bruno.", 1),
    event("distrust", "Ana desconfía de Bruno.", 2, {
      relationshipKind: "enmity", eventKind: "weakened"
    })
  ]);
  assert.equal(result.audit.transitionsForReview.length, 1);
  assert.equal(result.adapted.findings.length, 1);
  assert.equal(result.batch.status, "complete");
  assert.equal(result.report.totalFindings, 1);
  assert.equal(result.report.items[0].sourceId, "character-relationship-progression");
  assert.equal(result.report.items[0].category, "relationship-continuity");
  assert.equal(result.report.items[0].reviewState, "unreviewed");
  assert.deepEqual(result.report.items[0].evidence.map(item => item.excerpt), [
    "Ana confía en Bruno.", "Ana desconfía de Bruno."
  ]);
  assert.match(result.report.items[0].impact, /ana-bruno/u);
});

test("propaga cobertura parcial por eventos ambiguos sin convertirlos en transiciones", () => {
  const result = pipeline([
    event("trust", "Ana confía en Bruno.", 1),
    event("ambiguous", "Ana desconfía de Bruno.", 2, {
      status: "ambiguous", relationshipKind: "enmity", eventKind: "betrayed"
    })
  ]);
  assert.equal(result.audit.excludedAmbiguousEvents, 1);
  assert.equal(result.audit.transitionsForReview.length, 0);
  assert.equal(result.report.totalFindings, 0);
  assert.equal(result.report.status, "complete");
  assert.ok(result.report.sources[0].limitations.some(item => /ambiguos/u.test(item)));
});

test("no crea transiciones cuando el orden de eventos está empatado", () => {
  const result = pipeline([
    event("trust", "Ana confía en Bruno.", 1),
    event("distrust", "Ana desconfía de Bruno.", 2, {
      relationshipKind: "enmity", eventKind: "betrayed"
    }),
    event("forgive", "Ana perdona a Bruno.", 2, {
      eventKind: "reconciled"
    })
  ]);
  assert.equal(result.audit.transitionsForReview.length, 0);
  assert.equal(result.audit.excludedUnorderedEventPairs, 2);
  assert.equal(result.report.totalFindings, 0);
});
