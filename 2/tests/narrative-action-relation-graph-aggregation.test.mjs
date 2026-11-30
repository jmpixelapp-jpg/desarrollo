import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateNarrativeActionRelationGraphProjections,
  NarrativeActionRelationGraphBudgetError,
  discoverNarrativeActionRelationCandidates,
  discoverNarrativeObjectEventMentions,
  discoverSharedSubjectCandidates,
  projectReviewedNarrativeActionRelationsToGraph,
  reviewNarrativeActionRelationCandidates
} from "../dist/index.js";

const projectId = "novel-aggregate";
const sourceA = {
  projectId, documentId: "chapter-01", revision: 4, language: "es",
  text: "Ana abrió la puerta y sonrió.", sourceFormat: "txt"
};
const sourceB = {
  projectId, documentId: "chapter-02", revision: 9, language: "es",
  text: "Ana abrió la puerta y esperó.", sourceFormat: "txt"
};
const entity = { projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: [] };
const objects = [
  { projectId, id: "door", canonicalName: "la puerta", aliases: [] },
  { projectId, id: "window", canonicalName: "la ventana", aliases: [] }
];
const actionLexicon = [{ phrase: "abrió", eventKind: "used" }];
const metadata = {
  reviewId: "aggregate-review-1",
  reviewerId: "author-reviewer",
  reviewedAt: "2026-11-30T21:00:00.000Z"
};

function makeProjection(snapshot, objectCatalog = objects, decisions = "accept") {
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot, objects: objectCatalog, actionLexicon
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot, entities: [entity]
  });
  const discovery = discoverNarrativeActionRelationCandidates({
    snapshot, objectDiscovery, sharedSubjectDiscovery
  });
  assert.equal(discovery.status, "complete");
  const selected = discovery.candidates[0];
  assert.ok(selected);
  const review = reviewNarrativeActionRelationCandidates({
    snapshot,
    discovery,
    decisions: decisions === "accept" ? [{ candidateId: selected.id, outcome: "accept" }]
      : decisions === "reject" ? [{ candidateId: selected.id, outcome: "reject" }]
      : []
  });
  return projectReviewedNarrativeActionRelationsToGraph({
    snapshot, ...metadata, review
  });
}

function aggregate(snapshots, projections, options = {}) {
  const documentRevisions = Object.fromEntries(snapshots.map(item => [item.documentId, item.revision]));
  return aggregateNarrativeActionRelationGraphProjections({
    projectId, documentIds: snapshots.map(item => item.documentId),
    documentRevisions, snapshots,
    projections: {
      contractVersion: "1.0.0", ...metadata,
      documents: snapshots.map((snapshot, index) => ({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        projection: projections[index]
      }))
    },
    ...options
  });
}

test("aggregates chapter projections and deduplicates only matching project-scoped typed references", () => {
  const projectionA = makeProjection(sourceA);
  const projectionB = makeProjection(sourceB);
  const graph = aggregate([sourceA, sourceB], [projectionA, projectionB]);

  assert.equal(graph.contractVersion, "1.0.0");
  assert.equal(graph.sourceProjectionContractVersion, "1.0.0");
  assert.equal(graph.projectId, projectId);
  assert.deepEqual({ ...graph.documentRevisions }, {
    "chapter-01": 4,
    "chapter-02": 9
  });
  assert.equal(graph.documents.length, 2);
  assert.equal(graph.nodes.length, 2);
  assert.equal(graph.edges.length, 2);
  assert.equal(graph.acceptedCount, 2);
  assert.equal(graph.rejectedCount, 0);
  assert.equal(graph.pendingCount, 0);
  assert.equal(graph.excludedCount, 0);
  assert.equal(graph.edges[0].personReferenceNodeId, graph.edges[1].personReferenceNodeId);
  assert.equal(graph.edges[0].objectReferenceNodeId, graph.edges[1].objectReferenceNodeId);
  assert.deepEqual(
    graph.edges.map(edge => [edge.documentId, edge.revision]).sort(),
    [["chapter-01", 4], ["chapter-02", 9]]
  );
  assert.equal(graph.edges.find(edge => edge.documentId === "chapter-01").evidence.action.excerpt, "abrió");
  assert.equal(graph.edges.find(edge => edge.documentId === "chapter-02").evidence.objectEvent.documentId, "chapter-02");
});

test("does not merge different object references or different node kinds", () => {
  const sourceC = {
    ...sourceB, documentId: "chapter-03", revision: 10,
    text: "Ana abrió la ventana y esperó."
  };
  const projectionA = makeProjection(sourceA);
  const projectionC = makeProjection(sourceC);
  const graph = aggregate([sourceA, sourceC], [projectionA, projectionC]);
  assert.equal(graph.edges.length, 2);
  assert.equal(graph.nodes.length, 3);
  assert.equal(new Set(graph.nodes.map(node => node.id)).size, 3);

  const sameReferenceEntity = { ...entity, id: "door" };
  const sameKindSource = { ...sourceA, documentId: "chapter-same-kind" };
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: sameKindSource, objects: objects.slice(0, 1), actionLexicon
  });
  const subjects = discoverSharedSubjectCandidates({
    snapshot: sameKindSource, entities: [sameReferenceEntity]
  });
  const relations = discoverNarrativeActionRelationCandidates({
    snapshot: sameKindSource, objectDiscovery, sharedSubjectDiscovery: subjects
  });
  const review = reviewNarrativeActionRelationCandidates({
    snapshot: sameKindSource, discovery: relations,
    decisions: [{ candidateId: relations.candidates[0].id, outcome: "accept" }]
  });
  const sameIdProjection = projectReviewedNarrativeActionRelationsToGraph({
    snapshot: sameKindSource, ...metadata, review
  });
  assert.equal(sameIdProjection.nodes.length, 2);
  assert.equal(new Set(sameIdProjection.nodes.map(node => node.id)).size, 2);
  assert.notEqual(sameIdProjection.nodes[0].kind, sameIdProjection.nodes[1].kind);
});

test("preserves rejected and pending document counts without manufacturing edges", () => {
  const projectionA = makeProjection(sourceA, objects, "reject");
  const projectionB = makeProjection(sourceB, objects, "pending");
  const graph = aggregate([sourceA, sourceB], [projectionA, projectionB]);
  assert.equal(graph.edges.length, 0);
  assert.equal(graph.nodes.length, 0);
  assert.equal(graph.acceptedCount, 0);
  assert.equal(graph.rejectedCount, 1);
  assert.equal(graph.pendingCount, 1);
  assert.equal(graph.excludedCount, 2);
  assert.equal(graph.documents[0].rejectedCount, 1);
  assert.equal(graph.documents[1].pendingCount, 1);
});

test("is deterministic and retains each revision in evidence and edge identity", () => {
  const projections = [makeProjection(sourceA), makeProjection(sourceB)];
  const first = aggregate([sourceA, sourceB], projections);
  const second = aggregate([sourceA, sourceB], projections);
  assert.deepEqual(first, second);
  assert.notEqual(first.edges[0].id, first.edges[1].id);
  for (const edge of first.edges) {
    const snapshot = [sourceA, sourceB].find(item => item.documentId === edge.documentId);
    assert.ok(snapshot);
    for (const evidence of Object.values(edge.evidence)) {
      assert.equal(evidence.revision, snapshot.revision);
      assert.equal(evidence.excerpt, snapshot.text.slice(evidence.start, evidence.end));
    }
  }
});

test("rejects wrong projects, stale revisions, duplicate or missing documents", () => {
  const projections = [makeProjection(sourceA), makeProjection(sourceB)];
  assert.throws(() => aggregateNarrativeActionRelationGraphProjections({
    projectId: "another-project",
    documentIds: [sourceA.documentId, sourceB.documentId],
    documentRevisions: { [sourceA.documentId]: sourceA.revision, [sourceB.documentId]: sourceB.revision },
    snapshots: [sourceA, sourceB],
    projections: {
      contractVersion: "1.0.0", ...metadata,
      documents: [
        { documentId: sourceA.documentId, revision: sourceA.revision, projection: projections[0] },
        { documentId: sourceB.documentId, revision: sourceB.revision, projection: projections[1] }
      ]
    }
  }), /otro proyecto|revisión/u);

  assert.throws(() => aggregate([sourceA, { ...sourceB, revision: 10 }], projections), /revisión/u);
  assert.throws(
    () => aggregate([sourceA, sourceB], [projections[0], projections[0]]),
    /mezcla proyecto, revisión o metadatos/u
  );
  assert.throws(() => aggregateNarrativeActionRelationGraphProjections({
    projectId,
    documentIds: [sourceA.documentId, sourceB.documentId],
    documentRevisions: { [sourceA.documentId]: sourceA.revision, [sourceB.documentId]: sourceB.revision },
    snapshots: [sourceA, sourceB],
    projections: {
      contractVersion: "1.0.0", ...metadata,
      documents: [{ documentId: sourceA.documentId, revision: sourceA.revision, projection: projections[0] }]
    }
  }), /exactamente/u);
  assert.throws(() => aggregateNarrativeActionRelationGraphProjections({
    projectId,
    documentIds: [sourceA.documentId, sourceB.documentId],
    documentRevisions: { [sourceA.documentId]: sourceA.revision, [sourceB.documentId]: sourceB.revision },
    snapshots: [sourceA, sourceB],
    projections: {
      contractVersion: "1.0.0", ...metadata,
      documents: [
        { documentId: sourceA.documentId, revision: sourceA.revision, projection: projections[0] },
        { documentId: sourceA.documentId, revision: sourceA.revision, projection: projections[0] }
      ]
    }
  }), /no seleccionados o duplicados/u);
  assert.throws(() => aggregateNarrativeActionRelationGraphProjections({
    projectId, documentIds: [sourceA.documentId, sourceA.documentId],
    documentRevisions: { [sourceA.documentId]: sourceA.revision },
    snapshots: [sourceA, sourceA],
    projections: {
      contractVersion: "1.0.0", ...metadata,
      documents: [{ documentId: sourceA.documentId, revision: sourceA.revision, projection: projections[0] }]
    }
  }), /duplicados/u);
});

test("rejects altered evidence, detached nodes, malformed counters and duplicate edge IDs", () => {
  const projectionA = makeProjection(sourceA);
  const projectionB = makeProjection(sourceB);
  const projections = [projectionA, projectionB];
  const payload = () => ({
    contractVersion: "1.0.0", ...metadata,
    documents: [sourceA, sourceB].map((snapshot, index) => ({
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      projection: projections[index]
    }))
  });
  const alteredEvidence = payload();
  alteredEvidence.documents[0].projection = {
    ...projectionA,
    edges: projectionA.edges.map(edge => ({
      ...edge,
      evidence: { ...edge.evidence, action: { ...edge.evidence.action, excerpt: "cerró" } }
    }))
  };
  assert.throws(() => aggregateNarrativeActionRelationGraphProjections({
    projectId, documentIds: [sourceA.documentId, sourceB.documentId],
    documentRevisions: { [sourceA.documentId]: 4, [sourceB.documentId]: 9 },
    snapshots: [sourceA, sourceB], projections: alteredEvidence
  }), /evidencia|excerpt|no coincide/u);

  const detachedNode = payload();
  detachedNode.documents[0].projection = {
    ...projectionA,
    nodes: [...projectionA.nodes, {
      id: "narrative-graph-node:extra", projectId, referenceId: "extra", kind: "person-reference"
    }]
  };
  assert.throws(() => aggregateNarrativeActionRelationGraphProjections({
    projectId, documentIds: [sourceA.documentId, sourceB.documentId],
    documentRevisions: { [sourceA.documentId]: 4, [sourceB.documentId]: 9 },
    snapshots: [sourceA, sourceB], projections: detachedNode
  }), /presupuesto|ID no determinista|nodos aislados/u);

  const invalidCount = payload();
  invalidCount.documents[0].projection = { ...projectionA, acceptedCount: 0 };
  assert.throws(() => aggregateNarrativeActionRelationGraphProjections({
    projectId, documentIds: [sourceA.documentId, sourceB.documentId],
    documentRevisions: { [sourceA.documentId]: 4, [sourceB.documentId]: 9 },
    snapshots: [sourceA, sourceB], projections: invalidCount
  }), /contadores/u);
});

test("returns explicit budget errors so the runner can suppress an incomplete artifact", () => {
  const projections = [makeProjection(sourceA), makeProjection(sourceB)];
  assert.throws(
    () => aggregate([sourceA, sourceB], projections, { maxEdges: 1 }),
    error => error instanceof NarrativeActionRelationGraphBudgetError &&
      error.resource === "edges" && error.actual === 2 && error.maximum === 1
  );
  assert.throws(
    () => aggregate([sourceA, sourceB], projections, { maxNodes: 1 }),
    error => error instanceof NarrativeActionRelationGraphBudgetError &&
      error.resource === "nodes" && error.maximum === 1
  );
});

test("rejects a source projection with mismatched review metadata", () => {
  const projectionA = makeProjection(sourceA);
  const projectionB = makeProjection(sourceB);
  const mismatched = { ...projectionB, reviewerId: "another-reviewer" };
  assert.throws(() => aggregate([sourceA, sourceB], [projectionA, mismatched]), /metadatos/u);
});
