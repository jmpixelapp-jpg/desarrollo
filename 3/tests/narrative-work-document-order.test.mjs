import test from "node:test";
import assert from "node:assert/strict";
import { buildNarrativeWorkDocumentOrder } from "../dist/index.js";

const work = {
  version: "0.1.0",
  projectId: "work-order-project",
  documents: [
    { documentId: "chapter-a", revision: 2, language: "es", title: "Capítulo A", eventIds: [] },
    { documentId: "chapter-b", revision: 1, language: "pt", title: "Capítulo B", eventIds: [] },
    { documentId: "appendix", revision: 1, language: "es", eventIds: [] }
  ]
};

test("builds a complete explicit editorial order independent of input order", () => {
  const report = buildNarrativeWorkDocumentOrder({
    work,
    orders: [
      { documentId: "chapter-b", revision: 1, documentOrder: 20 },
      { documentId: "chapter-a", revision: 2, documentOrder: 10 },
      { documentId: "appendix", revision: 1, documentOrder: 30 }
    ]
  });
  assert.equal(report.status, "complete");
  assert.deepEqual(report.orderedDocuments.map(x => x.documentId), ["chapter-a", "chapter-b", "appendix"]);
  assert.equal(report.counts.expectedDocuments, 3);
  assert.equal(report.counts.orderedDocuments, 3);
  assert.equal(report.counts.missingDocuments, 0);
  assert.ok(Object.isFrozen(report.orderedDocuments));
  assert.ok(Object.isFrozen(report.orderedDocuments[0]));
});

test("keeps incomplete editorial order explicit instead of inferring missing chapters", () => {
  const report = buildNarrativeWorkDocumentOrder({
    work,
    orders: [{ documentId: "chapter-a", revision: 2, documentOrder: 4 }]
  });
  assert.equal(report.status, "partial");
  assert.deepEqual(report.missingDocumentIds, ["appendix", "chapter-b"]);
  assert.equal(report.counts.missingDocuments, 2);
});

test("allows an empty order list but reports all documents missing", () => {
  const report = buildNarrativeWorkDocumentOrder({ work, orders: [] });
  assert.equal(report.status, "partial");
  assert.deepEqual(report.orderedDocuments, []);
  assert.equal(report.counts.missingDocuments, 3);
});

test("rejects duplicate document orders and duplicate document assignments", () => {
  assert.throws(() => buildNarrativeWorkDocumentOrder({
    work,
    orders: [
      { documentId: "chapter-a", revision: 2, documentOrder: 1 },
      { documentId: "chapter-b", revision: 1, documentOrder: 1 }
    ]
  }), /mismo orden editorial/u);
  assert.throws(() => buildNarrativeWorkDocumentOrder({
    work,
    orders: [
      { documentId: "chapter-a", revision: 2, documentOrder: 1 },
      { documentId: "chapter-a", revision: 2, documentOrder: 2 }
    ]
  }), /más de un orden editorial/u);
});

test("rejects unknown documents, stale revisions and malformed ordering values", () => {
  assert.throws(() => buildNarrativeWorkDocumentOrder({
    work, orders: [{ documentId: "missing", revision: 1, documentOrder: 1 }]
  }), /documento ajeno/u);
  assert.throws(() => buildNarrativeWorkDocumentOrder({
    work, orders: [{ documentId: "chapter-a", revision: 1, documentOrder: 1 }]
  }), /revisión documental distinta/u);
  assert.throws(() => buildNarrativeWorkDocumentOrder({
    work, orders: [{ documentId: "chapter-a", revision: 2, documentOrder: -1 }]
  }), /enteros no negativos/u);
});

test("rejects duplicate document inventory and invalid work contracts", () => {
  assert.throws(() => buildNarrativeWorkDocumentOrder({
    work: { ...work, documents: [work.documents[0], work.documents[0]] },
    orders: []
  }), /documentId duplicado/u);
  assert.throws(() => buildNarrativeWorkDocumentOrder({
    work: { ...work, version: "0.2.0" }, orders: []
  }), /contexto de obra/u);
});
