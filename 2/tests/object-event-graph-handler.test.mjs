import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  getBuiltInNarrativeHandlers,
  NARRATIVE_BUILT_IN_HANDLER_SET_VERSION,
  getBuiltInNarrativeHandlerModuleIds,
  getNarrativeModuleById
} from "../dist/index.js";

const projectId = "object-event-graph-book";
const source = {
  projectId,
  documentId: "chapter-1",
  revision: 7,
  language: "es",
  text: "Ana perdió la llave antigua en la torre.",
  sourceFormat: "md"
};
const documentIds = [source.documentId];
const documentRevisions = { [source.documentId]: source.revision };
const timestamp = "2026-11-30T21:00:00.000Z";

const snapshotArtifact = {
  artifactId: "narrative.document-snapshot-set",
  projectId,
  documentRevisions,
  payload: { documents: [source] }
};
const objectCatalogArtifact = {
  artifactId: "narrative.object-catalog",
  projectId,
  documentRevisions: {},
  payload: {
    contractVersion: "1.0.0",
    objects: [{
      projectId,
      id: "key-1",
      canonicalName: "la llave antigua",
      aliases: ["la llave"]
    }]
  }
};
const actionLexiconArtifact = {
  artifactId: "narrative.object-action-lexicon",
  projectId,
  documentRevisions: {},
  payload: {
    contractVersion: "1.0.0",
    entries: [{ phrase: "perdió", eventKind: "lost" }]
  }
};
const contextMarkersArtifact = {
  artifactId: "narrative.object-event-context-markers",
  projectId,
  documentRevisions: {},
  payload: {
    contractVersion: "1.0.0",
    markers: [{ phrase: "no", kind: "negation" }]
  }
};

function decisionsArtifact(outcome = "confirmed", overrides = {}) {
  return {
    artifactId: "narrative.object-event-review-decisions",
    projectId,
    documentRevisions,
    payload: {
      contractVersion: "1.0.0",
      reviewId: "review-object-graph",
      reviewerId: "author-1",
      reviewedAt: timestamp,
      documents: [{
        documentId: source.documentId,
        revision: source.revision,
        decisions: outcome === "none" ? [] : [{
          candidateId: overrides.candidateId ?? overrides.candidateIdOverride ?? "resolved-at-runtime",
          outcome,
          ...(outcome === "confirmed" ? {
            timelineId: "main-timeline",
            chronologyOrder: 12,
            ...(overrides.holderCharacterId ? { holderCharacterId: overrides.holderCharacterId } : {}),
            ...(overrides.locationId ? { locationId: overrides.locationId } : {})
          } : {})
        }]
      }]
    }
  };
}

function plan(inputArtifacts, budgetOverrides = {}) {
  return createNarrativeExecutionPlan({
    requestId: "object-event-graph-plan",
    projectId,
    documentIds,
    documentRevisions,
    requestedModuleIds: ["object-event-graph-aggregation"],
    availableArtifacts: inputArtifacts.map(item => ({
      artifactId: item.artifactId,
      projectId: item.projectId,
      documentRevisions: item.documentRevisions
    })),
    budgetOverrides
  });
}

async function executeWith(inputArtifacts, budgetOverrides = {}, executionId = "object-event-graph-run") {
  const executionPlan = plan(inputArtifacts, budgetOverrides);
  return {
    plan: executionPlan,
    run: await executeNarrativeExecutionPlan({
      executionId,
      plan: executionPlan,
      initialArtifacts: inputArtifacts,
      handlers: getBuiltInNarrativeHandlers(executionPlan.includedModuleIds),
      now: (() => { let value = 0; return () => value++; })()
    })
  };
}

async function confirmedInputs(overrides = {}) {
  const initial = [
    snapshotArtifact,
    objectCatalogArtifact,
    actionLexiconArtifact,
    contextMarkersArtifact
  ];
  const discoveryPlan = createNarrativeExecutionPlan({
    requestId: "object-event-candidate-plan",
    projectId,
    documentIds,
    documentRevisions,
    requestedModuleIds: ["object-event-mentions"],
    availableArtifacts: initial.map(item => ({
      artifactId: item.artifactId,
      projectId: item.projectId,
      documentRevisions: item.documentRevisions
    }))
  });
  const discoveryRun = await executeNarrativeExecutionPlan({
    executionId: "object-event-candidate-run",
    plan: discoveryPlan,
    initialArtifacts: initial,
    handlers: getBuiltInNarrativeHandlers(discoveryPlan.includedModuleIds),
    now: (() => { let value = 0; return () => value++; })()
  });
  const discovery = discoveryRun.artifacts.find(item =>
    item.artifactId === "narrative.object-event-mention-discoveries"
  );
  const candidateId = discovery.payload.documents[0].discovery.candidates[0].candidateId;
  const decisions = {
    ...decisionsArtifact("confirmed", {
      candidateId,
      ...overrides
    })
  };
  return [...initial, decisions];
}

test("registers and plans the reviewed object-event graph after same-run event review", async () => {
  const initial = await confirmedInputs({ holderCharacterId: "character-ana", locationId: "location-tower" });
  const executionPlan = plan(initial);

  assert.equal(executionPlan.status, "schedulable");
  assert.deepEqual(executionPlan.includedModuleIds, [
    "object-event-mentions",
    "object-event-review",
    "object-event-graph-projection",
    "object-event-graph-aggregation"
  ]);
  const projectionStage = executionPlan.stages.find(item => item.moduleId === "object-event-graph-projection");
  const aggregationStage = executionPlan.stages.find(item => item.moduleId === "object-event-graph-aggregation");
  assert.ok(projectionStage);
  assert.ok(aggregationStage);
  assert.deepEqual(projectionStage.executionPrerequisites, ["object-event-review"]);
  assert.equal(projectionStage.artifactProviders["narrative.object-event-reviews"], "object-event-review");
  assert.equal(aggregationStage.artifactProviders["narrative.object-event-graph-projections"],
    "object-event-graph-projection");
});

test("runs review, document projection and event graph aggregation through first-party handlers", async () => {
  const initial = await confirmedInputs({
    holderCharacterId: "character-ana",
    locationId: "location-tower"
  });
  const { run } = await executeWith(initial, {}, "object-event-graph-happy");

  assert.equal(run.status, "complete");
  const review = run.artifacts.find(item => item.artifactId === "narrative.object-event-reviews");
  const projection = run.artifacts.find(item => item.artifactId === "narrative.object-event-graph-projections");
  const graph = run.artifacts.find(item => item.artifactId === "narrative.object-event-graphs");
  assert.equal(review?.producedBy, "object-event-review");
  assert.equal(projection?.producedBy, "object-event-graph-projection");
  assert.equal(graph?.producedBy, "object-event-graph-aggregation");
  assert.equal(graph.payload.eventCount, 1);
  assert.equal(graph.payload.confirmedCount, 1);
  assert.equal(graph.payload.nodes.filter(node => node.kind === "object-event").length, 1);
  assert.deepEqual(graph.payload.edges.map(edge => edge.role).sort(), ["holder", "location", "object"]);
  const eventNode = graph.payload.nodes.find(node => node.kind === "object-event");
  assert.equal(eventNode.reviewId, "review-object-graph");
  assert.equal(eventNode.reviewerId, "author-1");
  assert.equal(source.text.slice(eventNode.evidence.start, eventNode.evidence.end), eventNode.evidence.excerpt);
});

test("does not create event graph nodes for rejected or pending review candidates", async () => {
  const initial = await confirmedInputs();
  const discovery = await executeWith(initial, {}, "object-event-pre-discovery");
  const reviewArtifact = discovery.run.artifacts.find(item =>
    item.artifactId === "narrative.object-event-reviews"
  );
  const candidateId = reviewArtifact.payload.documents[0].decisions[0].candidateId;
  const rejected = decisionsArtifact("rejected", { candidateId });
  const runRejected = await executeWith([
    snapshotArtifact, objectCatalogArtifact, actionLexiconArtifact, contextMarkersArtifact, rejected
  ], {}, "object-event-graph-rejected");
  assert.equal(runRejected.run.status, "complete");
  const graphRejected = runRejected.run.artifacts.find(item => item.artifactId === "narrative.object-event-graphs");
  assert.equal(graphRejected.payload.eventCount, 0);
  assert.equal(graphRejected.payload.rejectedCount, 1);
  assert.equal(graphRejected.payload.nodes.some(node => node.kind === "object-event"), false);

  const pending = decisionsArtifact("none");
  const runPending = await executeWith([
    snapshotArtifact, objectCatalogArtifact, actionLexiconArtifact, contextMarkersArtifact, pending
  ], {}, "object-event-graph-pending");
  const graphPending = runPending.run.artifacts.find(item => item.artifactId === "narrative.object-event-graphs");
  assert.equal(graphPending.payload.eventCount, 0);
  assert.equal(graphPending.payload.pendingCount, 1);
});

test("keeps the graph atomic when event or node budgets are exceeded", async () => {
  const initial = await confirmedInputs();
  const tooFewNodes = await executeWith(initial, {
    "object-event-graph-aggregation": { nodes: 1 }
  }, "object-event-graph-node-budget");
  assert.equal(tooFewNodes.run.status, "partial");
  assert.equal(tooFewNodes.run.artifacts.some(item =>
    item.artifactId === "narrative.object-event-graphs"
  ), false);
  const stage = tooFewNodes.run.stages.find(item => item.moduleId === "object-event-graph-aggregation");
  assert.equal(stage.status, "partial");
  assert.match(stage.warnings.join(" "), /presupuesto de nodes/u);
});

test("publishes versioned module and handler descriptors for the new graph family", () => {
  assert.equal(NARRATIVE_BUILT_IN_HANDLER_SET_VERSION, "0.11.0");
  const ids = getBuiltInNarrativeHandlerModuleIds();
  assert.ok(ids.includes("object-event-graph-projection"));
  assert.ok(ids.includes("object-event-graph-aggregation"));
  const projection = getNarrativeModuleById("object-event-graph-projection");
  const aggregation = getNarrativeModuleById("object-event-graph-aggregation");
  assert.ok(projection);
  assert.ok(aggregation);
  assert.deepEqual(projection.executionPrerequisites, ["object-event-review"]);
  assert.deepEqual(aggregation.executionPrerequisites, ["object-event-graph-projection"]);
  assert.deepEqual(projection.producedArtifacts, ["narrative.object-event-graph-projections"]);
  assert.deepEqual(aggregation.producedArtifacts, ["narrative.object-event-graphs"]);
});
