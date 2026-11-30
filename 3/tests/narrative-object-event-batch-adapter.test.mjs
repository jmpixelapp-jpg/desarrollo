import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeObjectEventBatch, auditNarrativeObjectEventBatchToEditorialFindings } from "../dist/narrative-object-event-batch-adapter.js";

function snapshot(text = "Ana pierde la llave. Luis la encuentra y la usa.") {
  return {
    projectId: "novel-a", documentId: "chapter-1", revision: 2,
    language: "es", text, sourceFormat: "txt"
  };
}
function ev(source, excerpt) {
  const start = source.text.indexOf(excerpt);
  return {
    projectId: source.projectId,
    documentId: source.documentId,
    revision: source.revision,
    start, end: start + excerpt.length, excerpt
  };
}
function batch(source) {
  return {
    contractVersion: "0.1.0",
    projectId: source.projectId,
    documentId: source.documentId,
    revision: source.revision,
    events: [
      {
        eventId: "lost-1", objectId: "key-1", timelineId: "main",
        chronologyOrder: 1, status: "supported", eventKind: "lost",
        evidence: ev(source, "pierde la llave")
      },
      {
        eventId: "used-1", objectId: "key-1", timelineId: "main",
        chronologyOrder: 3, status: "supported", eventKind: "used",
        evidence: ev(source, "la usa")
      }
    ]
  };
}

test("adapta un lote de Carpeta 2 al auditor de objetos sin reextraer eventos", () => {
  const source = snapshot();
  const report = auditNarrativeObjectEventBatch({
    requestId: "req-objects-1", snapshot: source, batch: batch(source)
  });
  assert.equal(report.indexedEvents, 2);
  assert.equal(report.reviewItems.length, 1);
  assert.equal(report.reviewItems[0].reason, "object-used-while-lost");
});

test("rechaza lote con contrato, proyecto, documento o revisión diferentes", () => {
  const source = snapshot();
  const original = batch(source);
  assert.throws(() => auditNarrativeObjectEventBatch({
    requestId: "req-1", snapshot: source,
    batch: { ...original, contractVersion: "0.2.0" }
  }), /contrato esperado/u);
  assert.throws(() => auditNarrativeObjectEventBatch({
    requestId: "req-2", snapshot: source,
    batch: { ...original, projectId: "other-project" }
  }), /snapshot/u);
  assert.throws(() => auditNarrativeObjectEventBatch({
    requestId: "req-3", snapshot: source,
    batch: { ...original, revision: 1 }
  }), /snapshot/u);
});

test("conserva exclusión de eventos ambiguos recibidos desde Carpeta 2", () => {
  const source = snapshot();
  const input = batch(source);
  input.events[0].status = "ambiguous";
  const report = auditNarrativeObjectEventBatch({
    requestId: "req-ambiguous", snapshot: source, batch: input
  });
  assert.equal(report.excludedAmbiguousEvents, 1);
  assert.equal(report.reviewItems.length, 0);
});


test("compone el lote validado, la auditoría y los hallazgos editoriales con dos evidencias", () => {
  const source = snapshot();
  const result = auditNarrativeObjectEventBatchToEditorialFindings({
    requestId: "req-editorial-objects",
    auditId: "audit-objects-1",
    snapshot: source,
    batch: batch(source)
  });
  assert.equal(result.report.reviewItems.length, 1);
  assert.equal(result.editorial.findings.length, 1);
  assert.equal(result.editorial.findings[0].status, "candidate");
  assert.equal(result.editorial.findings[0].evidence.length, 2);
  assert.equal(result.editorial.findings[0].value.reviewState, "unreviewed");
});
