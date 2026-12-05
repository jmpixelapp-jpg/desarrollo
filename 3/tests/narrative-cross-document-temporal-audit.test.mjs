import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeCrossDocumentTemporalAudit } from "../dist/index.js";

const a = { documentId: "chapter-1", revision: 1, language: "es", title: "Uno", eventIds: ["e1"] };
const b = { documentId: "chapter-2", revision: 1, language: "es", title: "Dos", eventIds: ["e2"] };
const snapshots = [
  { projectId: "p", documentId: "chapter-1", revision: 1, language: "es", title: "Uno", text: "Antes ocurre algo." },
  { projectId: "p", documentId: "chapter-2", revision: 1, language: "es", title: "Dos", text: "Después ocurre algo." }
];
const work = {
  version: "0.1.0", projectId: "p", documents: [a,b],
  events: [
    { eventId: "e1", evidence: { projectId: "p", documentId: "chapter-1", revision: 1, start: 0, end: 5, excerpt: "Antes" } },
    { eventId: "e2", evidence: { projectId: "p", documentId: "chapter-2", revision: 1, start: 0, end: 7, excerpt: "Después" } }
  ]
};
const annotation = (relationId, fromEventId, toEventId, relation = "before", documentId = "chapter-1", start = 0, end = 5, excerpt = "Antes") => ({
  relationId, fromEventId, toEventId, relation, status: "candidate",
  evidence: { projectId: "p", documentId, revision: 1, start, end, excerpt }
});

test("admits explicit cross-document temporal candidates with exact source evidence", () => {
  const report = buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots, annotations: [annotation("r1", "e1", "e2")]
  });
  assert.equal(report.counts.crossDocumentRelations, 1);
  assert.equal(report.relations[0].normalizedBeforeEdge, true);
  assert.equal(report.relations[0].status, "candidate");
  assert.deepEqual(report.cycles, []);
});

test("normalizes after into strict precedence and detects a contradictory cycle", () => {
  const report = buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots,
    annotations: [
      annotation("r1", "e1", "e2", "before"),
      annotation("r2", "e2", "e1", "after", "chapter-2", 0, 7, "Después")
    ]
  });
  assert.equal(report.counts.precedenceCycles, 1);
  assert.equal(report.cycles[0].relationIds.length, 2);
});

test("keeps interval relations outside the strict precedence graph", () => {
  const report = buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots, annotations: [annotation("r1", "e1", "e2", "overlaps")]
  });
  assert.equal(report.relations[0].normalizedBeforeEdge, false);
  assert.equal(report.counts.precedenceCycles, 0);
});

test("rejects same-document links, missing events and duplicate relation IDs", () => {
  assert.throws(() => buildNarrativeCrossDocumentTemporalAudit({
    work: { ...work, events: [work.events[0], { ...work.events[1], evidence: { ...work.events[1].evidence, documentId: "chapter-1" } }] },
    snapshots, annotations: [annotation("r1", "e1", "e2")]
  }), /documentos distintos/u);
  assert.throws(() => buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots, annotations: [annotation("r1", "e1", "missing")]
  }), /no está en el contexto/u);
  assert.throws(() => buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots, annotations: [annotation("r1", "e1", "e2"), annotation("r1", "e1", "e2")]
  }), /duplicado/u);
});

test("rejects evidence from a stale or mismatched snapshot", () => {
  assert.throws(() => buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots, annotations: [annotation("r1", "e1", "e2", "before", "chapter-1", 0, 6, "Antes ")]
  }), /no coincide exactamente/u);
  assert.throws(() => buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots: snapshots.map(s => ({ ...s, revision: 2 })),
    annotations: [annotation("r1", "e1", "e2")]
  }), /no coincide exactamente/u);
});

test("returns immutable, deterministic output and preserves ambiguity", () => {
  const report = buildNarrativeCrossDocumentTemporalAudit({
    work, snapshots, annotations: [ { ...annotation("r2", "e1", "e2"), status: "ambiguous" } ]
  });
  assert.equal(report.relations[0].status, "ambiguous");
  assert.ok(Object.isFrozen(report));
  assert.ok(Object.isFrozen(report.relations));
  assert.ok(Object.isFrozen(report.relations[0]));
});
