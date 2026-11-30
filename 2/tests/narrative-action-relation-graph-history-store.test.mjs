import test from "node:test";
import assert from "node:assert/strict";
import {
  appendNarrativeActionRelationGraphHistoryToStore,
  loadNarrativeActionRelationGraphHistoryFromStore,
  NarrativeActionRelationGraphHistoryStorageConflictError,
  NarrativeActionRelationGraphHistoryStorageProtocolError,
  NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_ADAPTER_VERSION,
  NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_CONTRACT_VERSION
} from "../dist/index.js";

const projectId = "novel-history-store";

function makeGraph(revision = 1, reviewId = "review-a") {
  const documentId = "chapter-1";
  const nodes = [
    { id: "person-ana", projectId, referenceId: "ana", kind: "person-reference" },
    { id: "object-door", projectId, referenceId: "door", kind: "object-reference" }
  ];
  const edge = {
    id: "edge-" + documentId + "-r" + revision + "-" + reviewId,
    kind: "reviewed-action-object-association",
    documentId,
    revision,
    personReferenceNodeId: "person-ana",
    objectReferenceNodeId: "object-door",
    actionPhrase: "abrió",
    eventKind: "used",
    sourceCandidateId: "candidate-" + reviewId,
    sourceObjectEventCandidateId: "object-event-" + documentId,
    sourceSharedSubjectFindingId: "subject-" + documentId,
    reviewId,
    reviewerId: "author",
    reviewedAt: "2026-11-30T20:00:00.000Z",
    evidence: {
      person: { documentId, revision, start: 0, end: 1, excerpt: "x" },
      action: { documentId, revision, start: 1, end: 2, excerpt: "y" },
      objectEvent: { projectId, documentId, revision, start: 2, end: 3, excerpt: "z" }
    },
    limitations: ["La asociación requiere revisión humana."]
  };
  return {
    contractVersion: "1.0.0",
    sourceProjectionContractVersion: "1.0.0",
    projectId,
    documentRevisions: { [documentId]: revision },
    documents: [{
      documentId,
      revision,
      reviewId,
      reviewerId: "author",
      reviewedAt: "2026-11-30T20:00:00.000Z",
      acceptedCount: 1,
      rejectedCount: 0,
      pendingCount: 0,
      ambiguousPendingCount: 0,
      excludedCount: 0,
      omissions: []
    }],
    nodes,
    edges: [edge],
    acceptedCount: 1,
    rejectedCount: 0,
    pendingCount: 0,
    ambiguousPendingCount: 0,
    excludedCount: 0,
    omissions: []
  };
}

function memoryStore() {
  let state = null;
  let token = null;
  let sequence = 0;
  let casCalls = 0;
  return {
    async read(requestedProjectId) {
      assert.equal(requestedProjectId, projectId);
      if (state === null) return { status: "not-found", versionToken: null };
      return {
        status: "found",
        versionToken: token,
        state: JSON.parse(JSON.stringify(state))
      };
    },
    async compareAndSwap(input) {
      casCalls += 1;
      assert.equal(input.contractVersion, "1.0.0");
      assert.equal(input.projectId, projectId);
      if (input.expectedVersionToken !== token) return { status: "conflict" };
      state = JSON.parse(JSON.stringify(input.nextState));
      token = "version-" + (++sequence);
      return { status: "committed", versionToken: token };
    },
    inspect() {
      return {
        state: state === null ? null : JSON.parse(JSON.stringify(state)),
        token,
        casCalls
      };
    }
  };
}

function twoReaderBarrierStore() {
  const base = memoryStore();
  let reads = 0;
  let release;
  const bothReaders = new Promise(resolve => { release = resolve; });
  return {
    async read(requestedProjectId) {
      reads += 1;
      if (reads === 2) release();
      await bothReaders;
      return base.read(requestedProjectId);
    },
    compareAndSwap: input => base.compareAndSwap(input),
    inspect: () => base.inspect()
  };
}

test("loads an absent project as an immutable empty state without writing it", async () => {
  const store = memoryStore();
  const loaded = await loadNarrativeActionRelationGraphHistoryFromStore({ projectId, store });
  assert.equal(loaded.found, false);
  assert.equal(loaded.versionToken, null);
  assert.equal(loaded.history.projectId, projectId);
  assert.equal(loaded.history.lastSequence, 0);
  assert.equal(Object.isFrozen(loaded.history), true);
  assert.equal(store.inspect().casCalls, 0);
  assert.equal(store.inspect().state, null);
});

test("restores a persisted JSON snapshot after process restart and detaches it from the store", async () => {
  const store = memoryStore();
  await appendNarrativeActionRelationGraphHistoryToStore({
    projectId, graph: makeGraph(), store
  });
  const loaded = await loadNarrativeActionRelationGraphHistoryFromStore({ projectId, store });
  assert.equal(loaded.found, true);
  assert.equal(loaded.versionToken, "version-1");
  assert.equal(loaded.history.lastSequence, 1);
  assert.equal(loaded.history.entries[0].snapshotId, "graph-history-1");
  assert.equal(Object.isFrozen(loaded.history.entries[0].graph.edges), true);
  assert.notEqual(loaded.history, store.inspect().state);
});

test("persists one complete state with a new opaque version token", async () => {
  const store = memoryStore();
  const result = await appendNarrativeActionRelationGraphHistoryToStore({
    projectId, graph: makeGraph(), store
  });
  assert.equal(result.status, "committed");
  assert.equal(result.appended, true);
  assert.equal(result.snapshotId, "graph-history-1");
  assert.equal(result.duplicateOfSnapshotId, null);
  assert.equal(result.attempts, 1);
  assert.equal(result.versionToken, "version-1");
  assert.equal(store.inspect().state.lastSequence, 1);
});

test("does not write an already persisted graph a second time", async () => {
  const store = memoryStore();
  await appendNarrativeActionRelationGraphHistoryToStore({
    projectId, graph: makeGraph(), store
  });
  const replay = await appendNarrativeActionRelationGraphHistoryToStore({
    projectId, graph: JSON.parse(JSON.stringify(makeGraph())), store
  });
  assert.equal(replay.status, "already-present");
  assert.equal(replay.appended, false);
  assert.equal(replay.duplicateOfSnapshotId, "graph-history-1");
  assert.equal(replay.attempts, 0);
  assert.equal(store.inspect().state.lastSequence, 1);
  assert.equal(store.inspect().casCalls, 1);
});

test("concurrent writers of the same graph converge to one committed snapshot", async () => {
  const store = twoReaderBarrierStore();
  const [left, right] = await Promise.all([
    appendNarrativeActionRelationGraphHistoryToStore({ projectId, graph: makeGraph(), store }),
    appendNarrativeActionRelationGraphHistoryToStore({ projectId, graph: makeGraph(), store })
  ]);
  assert.deepEqual(
    [left.status, right.status].sort(),
    ["already-present", "committed"]
  );
  assert.equal(store.inspect().state.lastSequence, 1);
  assert.equal(store.inspect().casCalls, 2);
});

test("concurrent writers with different review snapshots retry without losing either update", async () => {
  const store = twoReaderBarrierStore();
  const [left, right] = await Promise.all([
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: makeGraph(1, "review-a"), store
    }),
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: makeGraph(1, "review-b"), store
    })
  ]);
  assert.ok([left, right].every(item => item.status === "committed"));
  const loaded = await loadNarrativeActionRelationGraphHistoryFromStore({ projectId, store });
  assert.equal(loaded.history.lastSequence, 2);
  assert.equal(loaded.history.entries[0].previousSnapshotId, null);
  assert.equal(loaded.history.entries[1].previousSnapshotId, "graph-history-1");
  assert.equal(loaded.history.entries[1].documentChanges[0].changeKind, "review-updated");
  assert.equal(store.inspect().casCalls, 3);
});

test("recovers a write whose acknowledgement was lost by reloading and replaying idempotently", async () => {
  const base = memoryStore();
  let first = true;
  const store = {
    read: input => base.read(input),
    async compareAndSwap(input) {
      const result = await base.compareAndSwap(input);
      if (first) {
        first = false;
        throw new Error("acknowledgement lost after durable commit");
      }
      return result;
    }
  };
  await assert.rejects(
    appendNarrativeActionRelationGraphHistoryToStore({ projectId, graph: makeGraph(), store }),
    /acknowledgement lost/u
  );
  const recovered = await loadNarrativeActionRelationGraphHistoryFromStore({ projectId, store });
  assert.equal(recovered.history.lastSequence, 1);
  const replay = await appendNarrativeActionRelationGraphHistoryToStore({
    projectId, graph: makeGraph(), store
  });
  assert.equal(replay.status, "already-present");
  assert.equal(replay.snapshotId, "graph-history-1");
  assert.equal(base.inspect().casCalls, 1);
});

test("rejects corrupted or cross-project persisted state before attempting a write", async () => {
  const store = {
    async read() {
      return {
        status: "found",
        versionToken: "version-foreign",
        state: {
          contractVersion: "1.0.0",
          projectId: "another-project",
          lastSequence: 0,
          entries: []
        }
      };
    },
    async compareAndSwap() {
      assert.fail("No debe escribirse sobre un estado no válido.");
    }
  };
  await assert.rejects(
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: makeGraph(), store
    }),
    /otro proyecto/u
  );
});

test("requires a new storage token after every successful compare-and-swap", async () => {
  const store = {
    async read() {
      return {
        status: "found",
        versionToken: "version-1",
        state: {
          contractVersion: "1.0.0",
          projectId,
          lastSequence: 0,
          entries: []
        }
      };
    },
    async compareAndSwap() {
      return { status: "committed", versionToken: "version-1" };
    }
  };
  await assert.rejects(
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: makeGraph(), store
    }),
    NarrativeActionRelationGraphHistoryStorageProtocolError
  );
});

test("stops after a bounded number of compare-and-swap conflicts", async () => {
  let casCalls = 0;
  const store = {
    async read() {
      return { status: "not-found", versionToken: null };
    },
    async compareAndSwap() {
      casCalls += 1;
      return { status: "conflict" };
    }
  };
  await assert.rejects(
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: makeGraph(), store, maxAttempts: 2
    }),
    error => error instanceof NarrativeActionRelationGraphHistoryStorageConflictError &&
      error.attempts === 2
  );
  assert.equal(casCalls, 2);
});

test("rejects malformed store responses and invalid retry budgets before storage access", async () => {
  let reads = 0;
  const store = {
    async read() {
      reads += 1;
      return { status: "not-found", versionToken: "unexpected" };
    },
    async compareAndSwap() {
      return { status: "conflict" };
    }
  };
  await assert.rejects(
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: makeGraph(), store, maxAttempts: 0
    }),
    /maxAttempts/u
  );
  assert.equal(reads, 0);
  await assert.rejects(
    loadNarrativeActionRelationGraphHistoryFromStore({ projectId, store }),
    NarrativeActionRelationGraphHistoryStorageProtocolError
  );
});


test("validates graph ownership and budgets before reading the host store", async () => {
  let reads = 0;
  const store = {
    async read() {
      reads += 1;
      return { status: "not-found", versionToken: null };
    },
    async compareAndSwap() {
      return { status: "conflict" };
    }
  };
  const foreignGraph = makeGraph();
  foreignGraph.projectId = "another-project";
  await assert.rejects(
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: foreignGraph, store
    }),
    /otro proyecto/u
  );
  await assert.rejects(
    appendNarrativeActionRelationGraphHistoryToStore({
      projectId, graph: makeGraph(), store, maxSnapshots: 0
    }),
    /maxSnapshots/u
  );
  assert.equal(reads, 0);
});


test("rejects accessor-backed storage responses without invoking their getters", async () => {
  let getterCalls = 0;
  const store = {
    async read() {
      const response = { versionToken: null };
      Object.defineProperty(response, "status", {
        enumerable: true,
        get() {
          getterCalls += 1;
          throw new Error("getter must not run");
        }
      });
      return response;
    },
    async compareAndSwap() {
      return { status: "conflict" };
    }
  };
  await assert.rejects(
    loadNarrativeActionRelationGraphHistoryFromStore({ projectId, store }),
    NarrativeActionRelationGraphHistoryStorageProtocolError
  );
  assert.equal(getterCalls, 0);
});

test("publishes the versioned host storage port contract", () => {
  assert.equal(NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_ADAPTER_VERSION, "0.1.0");
  assert.equal(NARRATIVE_ACTION_RELATION_GRAPH_HISTORY_STORAGE_CONTRACT_VERSION, "1.0.0");
});
