import test from "node:test";
import assert from "node:assert/strict";
import {
  appendNarrativeActionRelationGraphHistory,
  createEmptyNarrativeActionRelationGraphHistory,
  NarrativeActionRelationGraphHistoryBudgetError
} from "../dist/index.js";

const projectId = "novel-history";

function makeGraph(revision = 1, reviewId = "review-1", documentIds = ["chapter-1"]) {
  const nodes = [
    { id: "person-ana", projectId, referenceId: "ana", kind: "person-reference" },
    { id: "object-door", projectId, referenceId: "door", kind: "object-reference" }
  ];
  const documents = documentIds.map(documentId => ({
    documentId, revision, reviewId, reviewerId: "author",
    reviewedAt: "2026-11-30T20:00:00.000Z",
    acceptedCount: 1, rejectedCount: 0, pendingCount: 0,
    ambiguousPendingCount: 0, excludedCount: 0, omissions: []
  }));
  const edges = documentIds.map(documentId => ({
    id: "edge-" + documentId + "-r" + revision + "-" + reviewId,
    kind: "reviewed-action-object-association",
    documentId, revision,
    personReferenceNodeId: "person-ana",
    objectReferenceNodeId: "object-door",
    actionPhrase: "abrió",
    eventKind: "used",
    sourceCandidateId: "candidate-" + documentId + "-" + reviewId,
    sourceObjectEventCandidateId: "object-event-" + documentId,
    sourceSharedSubjectFindingId: "subject-" + documentId,
    reviewId, reviewerId: "author", reviewedAt: "2026-11-30T20:00:00.000Z",
    evidence: {
      person: { documentId, revision, start: 0, end: 1, excerpt: "x" },
      action: { documentId, revision, start: 1, end: 2, excerpt: "y" },
      objectEvent: { projectId, documentId, revision, start: 2, end: 3, excerpt: "z" }
    },
    limitations: ["La asociación requiere revisión; no acredita rol sintáctico ni causalidad."]
  }));
  return {
    contractVersion: "1.0.0",
    sourceProjectionContractVersion: "1.0.0",
    projectId,
    documentRevisions: Object.fromEntries(documentIds.map(documentId => [documentId, revision])),
    documents, nodes: documentIds.length ? nodes : [], edges,
    acceptedCount: edges.length, rejectedCount: 0, pendingCount: 0,
    ambiguousPendingCount: 0, excludedCount: 0, omissions: []
  };
}

const empty = () => createEmptyNarrativeActionRelationGraphHistory({ projectId });

test("appends the first immutable snapshot and emits initial document deltas", () => {
  const result = appendNarrativeActionRelationGraphHistory({ history: empty(), graph: makeGraph() });
  assert.equal(result.appended, true);
  assert.equal(result.snapshotId, "graph-history-1");
  assert.equal(result.duplicateOfSnapshotId, null);
  assert.equal(result.history.lastSequence, 1);
  assert.equal(result.history.entries[0].previousSnapshotId, null);
  assert.equal(result.history.entries[0].documentChanges[0].changeKind, "initial");
  assert.deepEqual(result.history.entries[0].documentChanges[0].addedEdgeIds, [
    "edge-chapter-1-r1-review-1"
  ]);
  assert.equal(Object.isFrozen(result.history), true);
  assert.equal(Object.isFrozen(result.history.entries), true);
  assert.equal(Object.isFrozen(result.history.entries[0].graph.edges), true);
});

test("is idempotent for a graph already present, including after a JSON roundtrip", () => {
  const first = appendNarrativeActionRelationGraphHistory({ history: empty(), graph: makeGraph() });
  const replay = appendNarrativeActionRelationGraphHistory({
    history: first.history,
    graph: JSON.parse(JSON.stringify(makeGraph()))
  });
  assert.equal(replay.appended, false);
  assert.equal(replay.snapshotId, "graph-history-1");
  assert.equal(replay.duplicateOfSnapshotId, "graph-history-1");
  assert.equal(replay.history.lastSequence, 1);
});

test("records added/removed edge IDs and retained nodes when a document revision advances", () => {
  const first = appendNarrativeActionRelationGraphHistory({ history: empty(), graph: makeGraph(1) });
  const second = appendNarrativeActionRelationGraphHistory({ history: first.history, graph: makeGraph(2) });
  const change = second.history.entries[1].documentChanges[0];
  assert.equal(change.changeKind, "revision-advanced");
  assert.equal(change.previousRevision, 1);
  assert.equal(change.revision, 2);
  assert.deepEqual(change.addedEdgeIds, ["edge-chapter-1-r2-review-1"]);
  assert.deepEqual(change.removedEdgeIds, ["edge-chapter-1-r1-review-1"]);
  assert.deepEqual(change.retainedNodeIds, ["object-door", "person-ana"]);
  assert.equal(second.history.entries[1].previousSnapshotId, "graph-history-1");
});

test("records a same-revision review update separately from a text revision", () => {
  const first = appendNarrativeActionRelationGraphHistory({
    history: empty(), graph: makeGraph(1, "review-1")
  });
  const second = appendNarrativeActionRelationGraphHistory({
    history: first.history, graph: makeGraph(1, "review-2")
  });
  const change = second.history.entries[1].documentChanges[0];
  assert.equal(change.changeKind, "review-updated");
  assert.equal(change.previousRevision, 1);
  assert.equal(change.revision, 1);
  assert.deepEqual(change.addedEdgeIds, ["edge-chapter-1-r1-review-2"]);
  assert.deepEqual(change.removedEdgeIds, ["edge-chapter-1-r1-review-1"]);
});

test("tracks each document against its latest stored version even when absent from an intermediate selection", () => {
  const first = appendNarrativeActionRelationGraphHistory({
    history: empty(), graph: makeGraph(1, "review-1", ["chapter-1", "chapter-2"])
  });
  const second = appendNarrativeActionRelationGraphHistory({
    history: first.history, graph: makeGraph(2, "review-2", ["chapter-2"])
  });
  assert.equal(second.history.entries.length, 2);
  assert.equal(second.history.entries[1].documentChanges.length, 1);
  assert.equal(second.history.entries[1].documentChanges[0].documentId, "chapter-2");
  assert.equal(second.history.entries[0].documentRevisions["chapter-1"], 1);
});

test("rejects project mixing and revision regression", () => {
  const first = appendNarrativeActionRelationGraphHistory({ history: empty(), graph: makeGraph(3) });
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: first.history, graph: { ...makeGraph(4), projectId: "another-project" }
  }), /otro proyecto/u);
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: first.history, graph: makeGraph(2)
  }), /retrocede/u);
});

test("rejects broken sequence chains and tampered document deltas", () => {
  const first = appendNarrativeActionRelationGraphHistory({ history: empty(), graph: makeGraph() });
  const brokenChain = {
    ...first.history,
    entries: [{ ...first.history.entries[0], snapshotId: "graph-history-9" }]
  };
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: brokenChain, graph: makeGraph(2)
  }), /cadena de secuencias/u);
  const brokenDelta = {
    ...first.history,
    entries: [{ ...first.history.entries[0], documentChanges: [] }]
  };
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: brokenDelta, graph: makeGraph(2)
  }), /delta documental/u);
});

test("rejects evidence whose excerpt length does not match UTF-16 offsets", () => {
  const graph = makeGraph();
  graph.edges[0].evidence.action.end = 9;
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: empty(), graph
  }), /offsets UTF-16/u);
});

test("rejects sparse arrays and unsupported graph contracts", () => {
  const sparse = makeGraph();
  sparse.edges = new Array(1);
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: empty(), graph: sparse
  }), /array ordinario|array válido|huecos/u);
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: empty(), graph: { ...makeGraph(), contractVersion: "2.0.0" }
  }), /contrato/u);
});

test("enforces snapshot and cumulative edge budgets atomically", () => {
  const first = appendNarrativeActionRelationGraphHistory({ history: empty(), graph: makeGraph() });
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: first.history, graph: makeGraph(2), maxSnapshots: 1
  }), error => error instanceof NarrativeActionRelationGraphHistoryBudgetError &&
    error.resource === "snapshots" && error.actual === 2);
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: first.history, graph: makeGraph(2), maxTotalEdges: 1
  }), error => error instanceof NarrativeActionRelationGraphHistoryBudgetError &&
    error.resource === "edges" && error.actual === 2);
  assert.equal(first.history.lastSequence, 1);
});

test("rejects nodes with a wrong kind or project ownership", () => {
  const wrongKind = makeGraph();
  wrongKind.nodes[0].kind = "object-reference";
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: empty(), graph: wrongKind
  }), /nodos inexistentes o de tipo incorrecto/u);
  const foreign = makeGraph();
  foreign.nodes[0].projectId = "another-project";
  assert.throws(() => appendNarrativeActionRelationGraphHistory({
    history: empty(), graph: foreign
  }), /nodo de otro proyecto/u);
});

test("creates an empty history without hidden mutable state", () => {
  const state = empty();
  assert.deepEqual({ ...state }, {
    contractVersion: "1.0.0", projectId, lastSequence: 0, entries: []
  });
  assert.equal(Object.isFrozen(state.entries), true);
});
