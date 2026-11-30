import test from "node:test";
import assert from "node:assert/strict";
import {
  aggregateNarrativeObjectEventGraphProjections,
  NarrativeObjectEventGraphBudgetError,
  projectReviewedNarrativeObjectEventsToGraph,
  validateNarrativeObjectEventGraphProjection,
  NARRATIVE_OBJECT_EVENT_GRAPH_AGGREGATION_CONTRACT_VERSION,
  NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION
} from "../dist/index.js";
import { createTextEvidence } from "../dist/index.js";

const projectId = "book-events";
const snapshot1 = {
  projectId,
  documentId: "chapter-1",
  revision: 4,
  language: "es",
  text: "Ana encontró la llave antigua en la torre.",
  sourceFormat: "md"
};
const snapshot2 = {
  projectId,
  documentId: "chapter-2",
  revision: 2,
  language: "es",
  text: "Bruno entregó la llave antigua a Ana.",
  sourceFormat: "md"
};
const reviewMeta = {
  reviewId: "review-events-1",
  reviewerId: "author-1",
  reviewedAt: "2026-11-30T21:00:00.000Z"
};

function makeReview(snapshot, input = {}) {
  const start = input.start ?? snapshot.text.indexOf("la llave antigua");
  const end = input.end ?? start + "la llave antigua".length;
  const event = {
    eventId: input.eventId ?? "evt-" + snapshot.documentId,
    objectId: input.objectId ?? "object-key",
    timelineId: input.timelineId ?? "main-timeline",
    chronologyOrder: input.chronologyOrder ?? 1,
    status: "supported",
    eventKind: input.eventKind ?? "found",
    ...(input.holderCharacterId ? { holderCharacterId: input.holderCharacterId } : {}),
    ...(input.locationId ? { locationId: input.locationId } : {}),
    ...(input.fromHolderCharacterId ? { fromHolderCharacterId: input.fromHolderCharacterId } : {}),
    ...(input.toHolderCharacterId ? { toHolderCharacterId: input.toHolderCharacterId } : {}),
    ...(input.fromLocationId ? { fromLocationId: input.fromLocationId } : {}),
    ...(input.toLocationId ? { toLocationId: input.toLocationId } : {}),
    evidence: {
      ...createTextEvidence(snapshot, start, end),
      projectId
    }
  };
  return {
    batch: {
      contractVersion: "0.1.0",
      projectId,
      documentId: snapshot.documentId,
      revision: snapshot.revision,
      events: [event],
      supportedCount: 1,
      ambiguousCount: 0
    },
    confirmedCount: 1,
    rejectedCount: input.rejectedCount ?? 0,
    pendingCount: input.pendingCount ?? 0,
    rejectedCandidateIds: input.rejectedCandidateIds ?? [],
    pendingCandidateIds: input.pendingCandidateIds ?? [],
    discoveryStatus: "complete",
    discoveryWarnings: [],
    discoveryOmissions: []
  };
}

function projection(snapshot, review = makeReview(snapshot), extra = {}) {
  return projectReviewedNarrativeObjectEventsToGraph({
    snapshot,
    ...reviewMeta,
    review,
    ...extra
  });
}

test("projects only explicitly reviewed object events with evidence and reviewer provenance", () => {
  const result = projection(snapshot1, makeReview(snapshot1, {
    holderCharacterId: "character-ana",
    locationId: "location-tower",
    chronologyOrder: 3
  }));

  assert.equal(result.contractVersion, NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION);
  assert.equal(result.projectId, projectId);
  assert.equal(result.eventCount, 1);
  assert.equal(result.confirmedCount, 1);
  assert.equal(result.nodes.filter(node => node.kind === "object-event").length, 1);
  assert.equal(result.nodes.find(node => node.kind === "object-event").evidence.excerpt, "la llave antigua");
  assert.equal(result.nodes.find(node => node.kind === "object-event").reviewerId, reviewMeta.reviewerId);
  assert.deepEqual(result.edges.map(edge => edge.role).sort(), ["holder", "location", "object"]);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.nodes), true);
  assert.equal(Object.isFrozen(result.edges), true);
});

test("deduplicates object references shared by multiple reviewed events in one document", () => {
  const review = makeReview(snapshot1, {
    holderCharacterId: "character-ana",
    locationId: "location-tower"
  });
  const twoEvents = {
    ...review,
    batch: {
      ...review.batch,
      events: [
        review.batch.events[0],
        {
          ...review.batch.events[0],
          eventId: "evt-second",
          chronologyOrder: 4,
          eventKind: "used"
        }
      ],
      supportedCount: 2
    },
    confirmedCount: 2
  };
  const result = projection(snapshot1, twoEvents);
  assert.equal(result.eventCount, 2);
  assert.equal(result.nodes.filter(node => node.kind === "object-event").length, 2);
  assert.equal(result.nodes.filter(node => node.kind === "object-reference").length, 1);
  assert.equal(result.edges.filter(edge => edge.role === "object").length, 2);
});

test("does not project ambiguous, stale, partial, or foreign-project events", () => {
  const ambiguous = makeReview(snapshot1);
  ambiguous.batch.events[0].status = "ambiguous";
  assert.throws(() => projection(snapshot1, ambiguous), /Solo los eventos confirmados/u);

  const foreign = makeReview(snapshot1);
  foreign.batch.projectId = "other-book";
  assert.throws(() => projection(snapshot1, foreign), /no corresponde/u);

  const partial = makeReview(snapshot1);
  partial.discoveryStatus = "partial";
  assert.throws(() => projection(snapshot1, partial), /descubrimiento de eventos fue parcial/u);

  const stale = makeReview(snapshot1);
  stale.batch.events[0].evidence.status = "stale";
  assert.throws(() => projection(snapshot1, stale), /evidencia/u);
});

test("rejects inconsistent review counters and duplicate rejected/pending identities", () => {
  const inconsistent = makeReview(snapshot1);
  inconsistent.confirmedCount = 0;
  assert.throws(() => projection(snapshot1, inconsistent), /contadores de eventos confirmados/u);

  const duplicate = makeReview(snapshot1, {
    rejectedCount: 2,
    rejectedCandidateIds: ["candidate-a", "candidate-a"]
  });
  assert.throws(() => projection(snapshot1, duplicate), /listas de decisiones/u);
});

test("validates evidence against the exact document revision and UTF-16 text offsets", () => {
  const result = projection(snapshot1);
  const changed = structuredClone(result);
  changed.nodes.find(node => node.kind === "object-event").evidence.excerpt = "llave antigua";
  assert.throws(() => validateNarrativeObjectEventGraphProjection({
    snapshot: snapshot1,
    projection: changed,
    ...reviewMeta
  }), /evidencia|offsets|fragmento/u);

  const oldRevision = { ...snapshot1, revision: snapshot1.revision + 1 };
  assert.throws(() => validateNarrativeObjectEventGraphProjection({
    snapshot: oldRevision,
    projection: result,
    ...reviewMeta
  }), /no coincide/u);
});

test("aggregates multi-document event graphs, retaining document revisions and timeline order", () => {
  const first = projection(snapshot1, makeReview(snapshot1, {
    holderCharacterId: "character-ana",
    chronologyOrder: 3
  }));
  const second = projection(snapshot2, makeReview(snapshot2, {
    eventId: "evt-chapter-2",
    eventKind: "transferred",
    fromHolderCharacterId: "character-bruno",
    toHolderCharacterId: "character-ana",
    chronologyOrder: 8
  }));
  const graph = aggregateNarrativeObjectEventGraphProjections({
    projectId,
    documentIds: [snapshot1.documentId, snapshot2.documentId],
    documentRevisions: {
      [snapshot1.documentId]: snapshot1.revision,
      [snapshot2.documentId]: snapshot2.revision
    },
    snapshots: [snapshot1, snapshot2],
    projections: {
      contractVersion: NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
      ...reviewMeta,
      documents: [
        { documentId: snapshot1.documentId, revision: snapshot1.revision, projection: first },
        { documentId: snapshot2.documentId, revision: snapshot2.revision, projection: second }
      ]
    }
  });
  assert.equal(graph.contractVersion, NARRATIVE_OBJECT_EVENT_GRAPH_AGGREGATION_CONTRACT_VERSION);
  assert.deepEqual({ ...graph.documentRevisions }, {
    "chapter-1": 4,
    "chapter-2": 2
  });
  assert.equal(graph.eventCount, 2);
  assert.equal(graph.nodes.filter(node => node.kind === "object-event").length, 2);
  assert.equal(graph.nodes.filter(node => node.kind === "object-reference").length, 1);
  assert.equal(graph.nodes.filter(node => node.kind === "character-reference").length, 2);
  assert.equal(graph.edges.filter(edge => edge.role === "object").length, 2);
});

test("rejects an aggregate with stale revisions, missing documents, or mismatched review metadata", () => {
  const one = projection(snapshot1);
  const payload = {
    contractVersion: NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
    ...reviewMeta,
    documents: [{ documentId: snapshot1.documentId, revision: snapshot1.revision, projection: one }]
  };
  const base = {
    projectId,
    documentIds: [snapshot1.documentId],
    documentRevisions: { [snapshot1.documentId]: snapshot1.revision },
    snapshots: [snapshot1],
    projections: payload
  };
  assert.throws(() => aggregateNarrativeObjectEventGraphProjections({
    ...base,
    documentRevisions: { [snapshot1.documentId]: snapshot1.revision + 1 }
  }), /revisiones inconsistentes/u);
  assert.throws(() => aggregateNarrativeObjectEventGraphProjections({
    ...base,
    projections: { ...payload, documents: [] }
  }), /no cubren exactamente/u);
  assert.throws(() => aggregateNarrativeObjectEventGraphProjections({
    ...base,
    projections: {
      ...payload,
      documents: [{
        documentId: snapshot1.documentId,
        revision: snapshot1.revision,
        projection: { ...one, reviewerId: "forged-reviewer" }
      }]
    }
  }), /metadatos humanos/u);
});

test("rejects malformed graph links, node IDs and invalid review metadata", () => {
  const result = projection(snapshot1);
  const malformed = structuredClone(result);
  malformed.edges[0].targetNodeId = "not-a-node";
  assert.throws(() => validateNarrativeObjectEventGraphProjection({
    snapshot: snapshot1,
    projection: malformed,
    ...reviewMeta
  }), /referencia nodos inválidos/u);

  assert.throws(() => projection(snapshot1, makeReview(snapshot1), {
    reviewedAt: "2026-11-30T21:00:00"
  }), /ISO 8601/u);

  const unknownEventKind = makeReview(snapshot1);
  unknownEventKind.batch.events[0].eventKind = "teleports";
  assert.throws(() => projectReviewedNarrativeObjectEventsToGraph({
    snapshot: snapshot1,
    ...reviewMeta,
    review: unknownEventKind
  }), /Tipo de evento de objeto desconocido/u);
});

test("rejects accessor-backed graph data and unknown event kinds in the public validator", () => {
  const result = projection(snapshot1);
  const accessorNode = structuredClone(result);
  let getterCalls = 0;
  Object.defineProperty(accessorNode.nodes[0], "referenceId", {
    enumerable: true,
    get() {
      getterCalls += 1;
      return "object-key";
    }
  });
  assert.throws(() => validateNarrativeObjectEventGraphProjection({
    snapshot: snapshot1,
    projection: accessorNode,
    ...reviewMeta
  }), /getters|setters/u);
  assert.equal(getterCalls, 0);

  const unknownKind = structuredClone(result);
  const eventNode = unknownKind.nodes.find(node => node.kind === "object-event");
  eventNode.eventKind = "teleports";
  assert.throws(() => validateNarrativeObjectEventGraphProjection({
    snapshot: snapshot1,
    projection: unknownKind,
    ...reviewMeta
  }), /tipo de evento desconocido/u);
});

test("enforces event/node/edge budgets atomically", () => {
  assert.throws(() => projection(snapshot1, makeReview(snapshot1), { maxEvents: 0 }),
    /maxEvents/u);
  assert.throws(() => aggregateNarrativeObjectEventGraphProjections({
    projectId,
    documentIds: [snapshot1.documentId],
    documentRevisions: { [snapshot1.documentId]: snapshot1.revision },
    snapshots: [snapshot1],
    projections: {
      contractVersion: NARRATIVE_OBJECT_EVENT_GRAPH_PROJECTION_CONTRACT_VERSION,
      ...reviewMeta,
      documents: [{
        documentId: snapshot1.documentId,
        revision: snapshot1.revision,
        projection: projection(snapshot1)
      }]
    },
    maxEvents: 1,
    maxNodes: 1
  }), error => error instanceof NarrativeObjectEventGraphBudgetError &&
    error.resource === "nodes");
});
