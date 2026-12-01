import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeGraphEnvelope,
  validateNarrativeGraphEnvelope,
  NARRATIVE_GRAPH_ENVELOPE_CONTRACT_VERSION,
  NARRATIVE_GRAPH_ENVELOPE_SCHEMA_ID
} from "../dist/index.js";

const projectId = "novel-envelope";
const documentId = "chapter-01";
const revision = 7;
const reviewedAt = "2026-11-30T21:00:00.000Z";

function evidence(start, excerpt, includeProject = false) {
  return {
    documentId,
    revision,
    start,
    end: start + excerpt.length,
    excerpt,
    ...(includeProject ? { projectId } : {})
  };
}

function makeActionRelationGraph() {
  return {
    contractVersion: "1.0.0",
    sourceProjectionContractVersion: "1.0.0",
    projectId,
    documentRevisions: { [documentId]: revision },
    documents: [{
      documentId,
      revision,
      reviewId: "review-action-1",
      reviewerId: "author-1",
      reviewedAt,
      acceptedCount: 1,
      rejectedCount: 0,
      pendingCount: 0,
      ambiguousPendingCount: 0,
      excludedCount: 0,
      omissions: []
    }],
    nodes: [
      {
        id: "person-node-1",
        projectId,
        referenceId: "character-ana",
        kind: "person-reference"
      },
      {
        id: "object-node-1",
        projectId,
        referenceId: "shared-object-reference",
        kind: "object-reference"
      }
    ],
    edges: [{
      id: "action-edge-1",
      kind: "reviewed-action-object-association",
      documentId,
      revision,
      personReferenceNodeId: "person-node-1",
      objectReferenceNodeId: "object-node-1",
      actionPhrase: "abrió",
      eventKind: "used",
      sourceCandidateId: "candidate-1",
      sourceObjectEventCandidateId: "object-candidate-1",
      sourceSharedSubjectFindingId: "subject-finding-1",
      reviewId: "review-action-1",
      reviewerId: "author-1",
      reviewedAt,
      evidence: {
        person: evidence(0, "Ana"),
        action: evidence(4, "abrió"),
        objectEvent: evidence(4, "abrió la puerta")
      },
      limitations: ["No confirma un rol sintáctico."]
    }],
    acceptedCount: 1,
    rejectedCount: 0,
    pendingCount: 0,
    ambiguousPendingCount: 0,
    excludedCount: 0,
    omissions: []
  };
}

function makeObjectEventGraph() {
  return {
    contractVersion: "1.0.0",
    projectId,
    documentIds: [documentId],
    documentRevisions: { [documentId]: revision },
    documents: [{
      documentId,
      revision,
      reviewId: "review-object-1",
      reviewerId: "author-2",
      reviewedAt,
      eventCount: 1,
      confirmedCount: 1,
      rejectedCount: 0,
      pendingCount: 0,
      ambiguousCount: 0,
      warnings: [],
      omissions: []
    }],
    nodes: [
      {
        id: "event-node-1",
        projectId,
        kind: "object-event",
        referenceId: "event-1",
        eventId: "event-1",
        eventKind: "found",
        timelineId: "timeline-main",
        chronologyOrder: 2,
        documentId,
        revision,
        evidence: evidence(11, "la puerta", true),
        reviewId: "review-object-1",
        reviewerId: "author-2",
        reviewedAt
      },
      {
        id: "object-node-2",
        projectId,
        kind: "object-reference",
        referenceId: "shared-object-reference"
      }
    ],
    edges: [{
      id: "object-event-edge-1",
      projectId,
      documentId,
      revision,
      kind: "object-event-participant",
      role: "object",
      sourceEventNodeId: "event-node-1",
      targetNodeId: "object-node-2"
    }],
    eventCount: 1,
    confirmedCount: 1,
    rejectedCount: 0,
    pendingCount: 0,
    ambiguousCount: 0,
    omissions: []
  };
}

function baseInput(overrides = {}) {
  return {
    projectId,
    documentIds: [documentId],
    documentRevisions: { [documentId]: revision },
    actionRelationGraph: makeActionRelationGraph(),
    objectEventGraph: makeObjectEventGraph(),
    ...overrides
  };
}

test("creates a deterministic complete envelope without merging graph families", () => {
  const first = createNarrativeGraphEnvelope(baseInput());
  const second = createNarrativeGraphEnvelope(baseInput());

  assert.equal(first.schemaId, NARRATIVE_GRAPH_ENVELOPE_SCHEMA_ID);
  assert.equal(first.contractVersion, NARRATIVE_GRAPH_ENVELOPE_CONTRACT_VERSION);
  assert.equal(first.status, "complete");
  assert.deepEqual(first.availableFamilies, ["action-relation", "object-event"]);
  assert.deepEqual(first.missingFamilies, []);
  assert.deepEqual(first.omissions, []);
  assert.deepEqual(first.families.map(item => item.familyId), ["action-relation", "object-event"]);
  assert.equal(first.families[0].artifactId, "narrative.action-relation-graphs");
  assert.equal(first.families[1].artifactId, "narrative.object-event-graphs");

  const actionFamily = first.families[0];
  const eventFamily = first.families[1];
  assert.equal(actionFamily.graph.nodes.length, 2);
  assert.equal(eventFamily.graph.nodes.length, 2);
  assert.equal(actionFamily.graph.nodes[1].referenceId, eventFamily.graph.nodes[1].referenceId);
  assert.notEqual(actionFamily.graph.nodes, eventFamily.graph.nodes);
  assert.notEqual(actionFamily.graph.edges, eventFamily.graph.edges);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.families), true);
  assert.equal(Object.isFrozen(actionFamily.graph.nodes), true);
  assert.equal(Object.isFrozen(eventFamily.graph.edges), true);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
});

test("marks a one-family envelope partial and identifies the missing family", () => {
  const envelope = createNarrativeGraphEnvelope({
    projectId,
    documentIds: [documentId],
    documentRevisions: { [documentId]: revision },
    objectEventGraph: makeObjectEventGraph()
  });

  assert.equal(envelope.status, "partial");
  assert.deepEqual(envelope.availableFamilies, ["object-event"]);
  assert.deepEqual(envelope.missingFamilies, ["action-relation"]);
  assert.deepEqual(envelope.omissions, ["FAMILY_NOT_INCLUDED:action-relation"]);
});

test("accepts a JSON round-trip and returns a defensive immutable copy", () => {
  const source = createNarrativeGraphEnvelope(baseInput());
  const roundTrip = validateNarrativeGraphEnvelope(JSON.parse(JSON.stringify(source)));

  assert.deepEqual(JSON.parse(JSON.stringify(roundTrip)), JSON.parse(JSON.stringify(source)));
  assert.equal(Object.isFrozen(roundTrip), true);
  assert.equal(Object.isFrozen(roundTrip.families[0].graph), true);
  assert.throws(() => {
    roundTrip.families[0].graph.acceptedCount = 9;
  }, TypeError);
});

test("rejects cross-project graphs and stale or incomplete revision maps", () => {
  const foreign = makeObjectEventGraph();
  foreign.projectId = "another-project";
  assert.throws(() => createNarrativeGraphEnvelope(baseInput({ objectEventGraph: foreign })), /proyecto|contrato/u);

  const stale = makeActionRelationGraph();
  stale.documentRevisions[documentId] = revision - 1;
  assert.throws(() => createNarrativeGraphEnvelope(baseInput({ actionRelationGraph: stale })), /revisión/u);

  assert.throws(() => createNarrativeGraphEnvelope(baseInput({
    documentRevisions: {}
  })), /exactamente las revisiones/u);

  assert.throws(() => createNarrativeGraphEnvelope(baseInput({
    documentIds: [documentId, "chapter-02"]
  })), /exactamente las revisiones/u);
});

test("rejects invalid action relation endpoints, mismatched evidence revisions and counters", () => {
  const badEndpoint = makeActionRelationGraph();
  badEndpoint.edges[0].personReferenceNodeId = "missing-person";
  assert.throws(() => createNarrativeGraphEnvelope(baseInput({ actionRelationGraph: badEndpoint })), /nodos inexistentes/u);

  const badEvidence = makeActionRelationGraph();
  badEvidence.edges[0].evidence.action.revision = revision - 1;
  assert.throws(() => createNarrativeGraphEnvelope(baseInput({ actionRelationGraph: badEvidence })), /otro documento o revisión/u);

  const badCounter = makeActionRelationGraph();
  badCounter.acceptedCount = 0;
  assert.throws(() => createNarrativeGraphEnvelope(baseInput({ actionRelationGraph: badCounter })), /totales del grafo/u);
});

test("rejects object events without exactly one object participant edge", () => {
  const graph = makeObjectEventGraph();
  graph.nodes.push({
    id: "character-node-1",
    projectId,
    kind: "character-reference",
    referenceId: "character-ana"
  });
  graph.edges[0].role = "holder";
  graph.edges[0].targetNodeId = "character-node-1";
  assert.throws(() => createNarrativeGraphEnvelope(baseInput({ objectEventGraph: graph })), /exactamente un objeto/u);
});

test("rejects unknown, duplicate, reordered, or falsely complete family declarations", () => {
  const valid = createNarrativeGraphEnvelope(baseInput());

  const partial = createNarrativeGraphEnvelope({
    projectId,
    documentIds: [documentId],
    documentRevisions: { [documentId]: revision },
    objectEventGraph: makeObjectEventGraph()
  });
  const duplicate = structuredClone(partial);
  duplicate.families.push(structuredClone(duplicate.families[0]));
  assert.throws(() => validateNarrativeGraphEnvelope(duplicate), /familia duplicada/u);

  const reversed = structuredClone(valid);
  reversed.families.reverse();
  assert.throws(() => validateNarrativeGraphEnvelope(reversed), /orden|familia/u);

  const falseStatus = structuredClone(createNarrativeGraphEnvelope({
    projectId,
    documentIds: [documentId],
    documentRevisions: { [documentId]: revision },
    objectEventGraph: makeObjectEventGraph()
  }));
  falseStatus.status = "complete";
  assert.throws(() => validateNarrativeGraphEnvelope(falseStatus), /status/u);

  const unknown = { ...valid, extra: true };
  assert.throws(() => validateNarrativeGraphEnvelope(unknown), /propiedades/u);
});

test("rejects accessors, symbols, sparse arrays and cyclic graph data", () => {
  const valid = createNarrativeGraphEnvelope(baseInput());
  const accessor = structuredClone(valid);
  Object.defineProperty(accessor.families[0].graph, "hidden", {
    enumerable: true,
    get() { return true; }
  });
  assert.throws(() => validateNarrativeGraphEnvelope(accessor), /getters|propiedades/u);

  const symbolKeyed = structuredClone(valid);
  symbolKeyed.families[0].graph[Symbol("private")] = "x";
  assert.throws(() => validateNarrativeGraphEnvelope(symbolKeyed), /Symbol/u);

  const sparse = structuredClone(valid);
  sparse.families[0].graph.nodes = new Array(2);
  assert.throws(() => validateNarrativeGraphEnvelope(sparse), /array|huecos|propiedades adicionales/u);

  const cyclic = structuredClone(valid);
  cyclic.families[0].graph.cycle = cyclic.families[0].graph;
  assert.throws(() => validateNarrativeGraphEnvelope(cyclic), /propiedades|cíclica/u);
});

test("uses UTF-16 code-unit lengths for literal evidence excerpts", () => {
  const graph = makeObjectEventGraph();
  graph.nodes[0].evidence = evidence(0, "😀", true);
  const envelope = createNarrativeGraphEnvelope({
    projectId,
    documentIds: [documentId],
    documentRevisions: { [documentId]: revision },
    objectEventGraph: graph
  });
  assert.equal(envelope.status, "partial");
  assert.equal(envelope.families[0].graph.nodes[0].evidence.end, 2);
});


test("rejects an envelope with no available graph family", () => {
  assert.throws(() => createNarrativeGraphEnvelope({
    projectId,
    documentIds: [documentId],
    documentRevisions: { [documentId]: revision }
  }), /al menos una familia/u);
});
