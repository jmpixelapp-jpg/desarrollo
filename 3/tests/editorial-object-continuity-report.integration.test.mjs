import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateEditorialFindingBatches,
  auditNarrativeObjectEventBatchToEditorialFindings,
  createPrioritizedEditorialReport
} from "../dist/index.js";

function snapshot(text = "Ana pierde la llave. Luis la encuentra y la usa.") {
  return {
    projectId: "novel-a", documentId: "chapter-1", revision: 2,
    language: "es", text, sourceFormat: "txt"
  };
}
function evidence(source, excerpt) {
  const start = source.text.indexOf(excerpt);
  return {
    projectId: source.projectId, documentId: source.documentId,
    revision: source.revision, start, end: start + excerpt.length, excerpt
  };
}
function eventBatch(source, firstStatus = "supported") {
  return {
    contractVersion: "0.1.0",
    projectId: source.projectId, documentId: source.documentId,
    revision: source.revision,
    events: [
      {
        eventId: "lost-1", objectId: "key-1", timelineId: "main",
        chronologyOrder: 1, status: firstStatus, eventKind: "lost",
        evidence: evidence(source, "pierde la llave")
      },
      {
        eventId: "used-1", objectId: "key-1", timelineId: "main",
        chronologyOrder: 3, status: "supported", eventKind: "used",
        evidence: evidence(source, "la usa")
      }
    ]
  };
}

test("integra eventos de objetos con lote y reporte editorial priorizado sin perder evidencia ni procedencia", () => {
  const source = snapshot();
  const adapted = auditNarrativeObjectEventBatchToEditorialFindings({
    requestId: "req-object-report", auditId: "audit-object-report",
    snapshot: source, batch: eventBatch(source)
  });
  const batch = aggregateEditorialFindingBatches([{
    sourceId: "narrative-object-continuity",
    result: adapted.editorial
  }]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(adapted.report.reviewItems.length, 1);
  assert.equal(batch.status, "complete");
  assert.equal(report.status, "complete");
  assert.equal(report.totalFindings, 1);
  assert.equal(report.items[0].sourceId, "narrative-object-continuity");
  assert.equal(report.items[0].reviewState, "unreviewed");
  assert.equal(report.items[0].evidence.length, 2);
  assert.deepEqual(report.items[0].evidence.map(item => item.excerpt), [
    "pierde la llave", "la usa"
  ]);
  assert.equal(report.items[0].priority, "low");
  assert.equal(report.confidence.status, "not-calibrated");
});

test("propaga exclusiones ambiguas hasta el informe final sin fabricar hallazgos", () => {
  const source = snapshot();
  const adapted = auditNarrativeObjectEventBatchToEditorialFindings({
    requestId: "req-object-partial", auditId: "audit-object-partial",
    snapshot: source, batch: eventBatch(source, "ambiguous")
  });
  const batch = aggregateEditorialFindingBatches([{
    sourceId: "narrative-object-continuity",
    result: adapted.editorial
  }]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(adapted.editorial.status, "partial");
  assert.equal(batch.status, "partial");
  assert.equal(report.status, "partial");
  assert.equal(report.totalFindings, 0);
  assert.ok(report.omissions.length > 0 || report.warnings.length > 0);
});

test("mantiene rechazo de revisión cuando un lote contiene evidencia de otra revisión", () => {
  const source = snapshot();
  const invalid = eventBatch(source);
  invalid.events[0].evidence.revision = source.revision - 1;
  assert.throws(() => auditNarrativeObjectEventBatchToEditorialFindings({
    requestId: "req-object-stale", auditId: "audit-object-stale",
    snapshot: source, batch: invalid
  }), /snapshot exacto/u);
});
