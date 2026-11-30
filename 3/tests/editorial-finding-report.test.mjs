import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateEditorialFindingBatches,
  createEditorialFinding, createEditorialFindingAcrossSnapshots,
  createPrioritizedEditorialReport
} from "../dist/index.js";

const snapshot = {
  projectId: "report-project", documentId: "chapter-1", revision: 4,
  language: "es", sourceFormat: "txt",
  text: "La viajera llegó. Él habló. La puerta se cerró."
};
function makeFinding(id, excerpt, severity, recommendation) {
  const start = snapshot.text.indexOf(excerpt);
  return createEditorialFinding(snapshot, {
    id, status: "candidate", domain: "continuity", category: "ambiguity",
    severity, scope: "sentence", reviewState: "unreviewed",
    impact: "Puede afectar la comprensión de la escena.",
    ...(recommendation ? { recommendation } : {}),
    evidence: [{
      projectId: snapshot.projectId, documentId: snapshot.documentId,
      revision: snapshot.revision, start, end: start + excerpt.length, excerpt
    }],
    explanation: "La señal requiere revisión humana.",
    limitations: ["No confirma una contradicción."],
    extractor: { name: "report-test", version: "1.0.0" }
  });
}
function buildBatch(rows, status = "complete", limitations = []) {
  return aggregateEditorialFindingBatches([{
    sourceId: "continuity-audit",
    result: {
      status, findings: rows, warnings: [],
      omissions: status === "partial" ? ["La fuente omitió señales no procesadas."] : [],
      limitations
    }
  }]);
}

test("preserves related evidence from another document and revision in the prioritized report", () => {
  const relatedSnapshot = {
    projectId: snapshot.projectId, documentId: "character-bible", revision: 2,
    language: "es", sourceFormat: "txt", text: "La viajera nunca había visto la llave."
  };
  const relatedExcerpt = "nunca había visto la llave";
  const relatedStart = relatedSnapshot.text.indexOf(relatedExcerpt);
  const finding = createEditorialFindingAcrossSnapshots(snapshot, [relatedSnapshot], {
    id: "f-cross-document", status: "candidate", domain: "continuity",
    category: "object-continuity", severity: "major", scope: "scene",
    impact: "La escena puede contradecir el antecedente documental.",
    evidence: [{
      projectId: snapshot.projectId, documentId: snapshot.documentId,
      revision: snapshot.revision, start: snapshot.text.indexOf("La viajera"),
      end: snapshot.text.indexOf("La viajera") + "La viajera".length,
      excerpt: "La viajera"
    }],
    relatedEvidence: [{
      projectId: snapshot.projectId, documentId: relatedSnapshot.documentId,
      revision: relatedSnapshot.revision, start: relatedStart,
      end: relatedStart + relatedExcerpt.length, excerpt: relatedExcerpt,
      relationKind: "approved-profile-source", sourceId: "character-bible-approved",
      sourceTimestamp: 1_700_000_000
    }],
    explanation: "La evidencia relacionada aporta un antecedente de otro documento.",
    limitations: ["La contradicción requiere revisión humana."],
    extractor: { name: "cross-document-test", version: "1.0.0" }
  });
  const report = createPrioritizedEditorialReport(buildBatch([finding]));
  const related = report.items[0].relatedEvidence[0];
  assert.equal(related.documentId, "character-bible");
  assert.equal(related.revision, 2);
  assert.equal(related.excerpt, relatedExcerpt);
  assert.equal(related.relationKind, "approved-profile-source");
  assert.equal(related.sourceId, "character-bible-approved");
  assert.equal(related.sourceTimestamp, 1_700_000_000);
  assert.equal(related.index, 0);
  assert.ok(Object.isFrozen(report.items[0].relatedEvidence));
});

test("orders findings by declared severity without inventing numeric confidence", () => {
  const report = createPrioritizedEditorialReport(buildBatch([
    makeFinding("f-moderate", "Él habló", "moderate"),
    makeFinding("f-critical", "La puerta", "critical"),
    makeFinding("f-minor", "La viajera", "minor"),
    makeFinding("f-major", "llegó", "major")
  ]));
  assert.deepEqual(report.items.map(item => item.findingId), [
    "f-critical", "f-major", "f-moderate", "f-minor"
  ]);
  assert.deepEqual(report.items.map(item => item.priority), ["critical", "high", "normal", "low"]);
  assert.equal(report.confidence.status, "not-calibrated");
  assert.equal("confidence" in report.items[0], false);
  assert.equal(report.priorityModel, "severity-only-v1");
});

test("exposes exact navigable evidence and separates diagnosis from recommendation", () => {
  const report = createPrioritizedEditorialReport(buildBatch([
    makeFinding("f-1", "Él habló", "major", "Revisar el antecedente en el contexto inmediato.")
  ]));
  const item = report.items[0];
  assert.equal(item.sourceId, "continuity-audit");
  assert.equal(item.evidence[0].projectId, snapshot.projectId);
  assert.equal(item.evidence[0].documentId, snapshot.documentId);
  assert.equal(item.evidence[0].revision, snapshot.revision);
  assert.equal(snapshot.text.slice(item.evidence[0].start, item.evidence[0].end), item.evidence[0].excerpt);
  assert.equal(item.explanation, "La señal requiere revisión humana.");
  assert.equal(item.recommendation, "Revisar el antecedente en el contexto inmediato.");
  assert.ok(Object.isFrozen(report));
  assert.ok(Object.isFrozen(item.evidence));
});

test("propagates partial status, source omissions and limitations", () => {
  const report = createPrioritizedEditorialReport(buildBatch(
    [makeFinding("f-partial", "La puerta", "moderate")], "partial",
    ["La auditoría no infiere intención."]
  ));
  assert.equal(report.status, "partial");
  assert.equal(report.sources[0].status, "partial");
  assert.deepEqual(report.omissions, [{
    sourceId: "continuity-audit", message: "La fuente omitió señales no procesadas."
  }]);
  assert.deepEqual(report.sources[0].limitations, ["La auditoría no infiere intención."]);
});

test("uses finding identifier as deterministic tie-breaker", () => {
  const batch = buildBatch([
    makeFinding("zeta", "La viajera", "major"),
    makeFinding("alfa", "Él habló", "major")
  ]);
  const first = createPrioritizedEditorialReport(batch);
  const second = createPrioritizedEditorialReport(batch);
  assert.deepEqual(first.items.map(item => item.findingId), ["alfa", "zeta"]);
  assert.deepEqual(first.items.map(item => item.findingId), second.items.map(item => item.findingId));
});

test("rejects a batch with missing or invalid finding provenance", () => {
  const batch = buildBatch([makeFinding("f-1", "Él habló", "major")]);
  assert.throws(() => createPrioritizedEditorialReport({ ...batch, findingSources: [] }), /procedencia/u);
  assert.throws(() => createPrioritizedEditorialReport({
    ...batch, findingSources: [{ sourceId: "unknown-source", findingId: "f-1" }]
  }), /fuente inexistente/u);
});
