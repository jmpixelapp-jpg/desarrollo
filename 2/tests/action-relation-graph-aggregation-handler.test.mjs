import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  getBuiltInNarrativeHandlerModuleIds,
  getBuiltInNarrativeHandlers,
  NARRATIVE_BUILT_IN_HANDLER_SET_VERSION,
  discoverNarrativeActionRelationCandidates,
  discoverNarrativeObjectEventMentions,
  discoverSharedSubjectCandidates
} from "../dist/index.js";

const projectId = "novel-graph-aggregate";
const documents = [
  {
    projectId, documentId: "chapter-01", revision: 4, language: "es",
    text: "Ana abrió la puerta y sonrió.", sourceFormat: "txt"
  },
  {
    projectId, documentId: "chapter-02", revision: 9, language: "es",
    text: "Ana abrió la puerta y esperó.", sourceFormat: "txt"
  }
];
const documentRevisions = Object.fromEntries(documents.map(item => [item.documentId, item.revision]));
const entityEntries = [{
  projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: []
}];
const objectEntries = [{
  projectId, id: "door", canonicalName: "la puerta", aliases: []
}];
const actionEntries = [{ phrase: "abrió", eventKind: "used" }];
const projectArtifact = (artifactId, payload) => ({
  artifactId, projectId, documentRevisions: {}, payload
});
const documentArtifact = (artifactId, payload) => ({
  artifactId, projectId, documentRevisions, payload
});
const snapshotArtifact = documentArtifact("narrative.document-snapshot-set", {
  documents
});
const entityArtifact = projectArtifact("narrative.entity-catalog", {
  entities: entityEntries
});
const objectArtifact = projectArtifact("narrative.object-catalog", {
  contractVersion: "1.0.0", objects: objectEntries
});
const lexiconArtifact = projectArtifact("narrative.object-action-lexicon", {
  contractVersion: "1.0.0", entries: actionEntries
});
const markerArtifact = projectArtifact("narrative.object-event-context-markers", {
  contractVersion: "1.0.0", markers: []
});

function directDiscovery(snapshot) {
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot, objects: objectEntries, actionLexicon: actionEntries
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot, entities: entityEntries
  });
  return discoverNarrativeActionRelationCandidates({
    snapshot, objectDiscovery, sharedSubjectDiscovery
  });
}

function decisionsArtifact() {
  return documentArtifact("narrative.action-relation-review-decisions", {
    contractVersion: "1.0.0",
    reviewId: "review-aggregate-1",
    reviewerId: "reviewer-aggregate",
    reviewedAt: "2026-11-30T21:00:00.000Z",
    documents: documents.map(snapshot => {
      const discovery = directDiscovery(snapshot);
      assert.equal(discovery.status, "complete");
      assert.equal(discovery.candidates.length, 1);
      return {
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        decisions: [{
          candidateId: discovery.candidates[0].id,
          outcome: "accept"
        }]
      };
    })
  });
}

function plan(artifacts, budgetOverrides) {
  return createNarrativeExecutionPlan({
    requestId: "graph-aggregation-plan",
    projectId,
    documentIds: documents.map(item => item.documentId),
    documentRevisions,
    requestedModuleIds: ["action-relation-graph-aggregation"],
    availableArtifacts: artifacts.map(item => ({
      artifactId: item.artifactId,
      projectId: item.projectId,
      documentRevisions: item.documentRevisions
    })),
    ...(budgetOverrides ? { budgetOverrides } : {})
  });
}

function now() {
  let value = 0;
  return () => value++;
}

async function execute(options = {}) {
  const artifacts = [
    snapshotArtifact, entityArtifact, objectArtifact, lexiconArtifact, markerArtifact,
    decisionsArtifact()
  ];
  const executionPlan = plan(artifacts, options.budgetOverrides);
  const run = await executeNarrativeExecutionPlan({
    executionId: "graph-aggregation-execution",
    plan: executionPlan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(executionPlan.includedModuleIds),
    now: now()
  });
  return { run, executionPlan };
}

test("runs relation discovery, human review, document projections and project aggregation in DAG order", async () => {
  const result = await execute();
  assert.equal(result.executionPlan.status, "schedulable");
  for (const id of [
    "action-relation-candidates",
    "action-relation-review",
    "action-relation-graph-projection",
    "action-relation-graph-aggregation"
  ]) assert.ok(result.executionPlan.includedModuleIds.includes(id));

  const projectionStage = result.run.stages.find(item => item.moduleId === "action-relation-graph-projection");
  const aggregateStage = result.run.stages.find(item => item.moduleId === "action-relation-graph-aggregation");
  assert.equal(projectionStage.status, "completed");
  assert.equal(aggregateStage.status, "completed", JSON.stringify(aggregateStage));
  assert.equal(aggregateStage.inputArtifactCount, 2);

  const projectionArtifact = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-graph-projections"
  );
  assert.ok(projectionArtifact);
  assert.equal(projectionArtifact.producedBy, "action-relation-graph-projection");
  const graphArtifact = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-graphs"
  );
  assert.ok(graphArtifact);
  assert.equal(graphArtifact.producedBy, "action-relation-graph-aggregation");
  assert.deepEqual({ ...graphArtifact.documentRevisions }, documentRevisions);
  assert.equal(graphArtifact.payload.projectId, projectId);
  assert.equal(graphArtifact.payload.documents.length, 2);
  assert.equal(graphArtifact.payload.edges.length, 2);
  assert.equal(graphArtifact.payload.nodes.length, 2);
  assert.equal(graphArtifact.payload.acceptedCount, 2);
  assert.equal(graphArtifact.payload.edges[0].personReferenceNodeId, graphArtifact.payload.edges[1].personReferenceNodeId);
  assert.equal(graphArtifact.payload.edges[0].objectReferenceNodeId, graphArtifact.payload.edges[1].objectReferenceNodeId);
});

test("suppresses the project graph artifact when aggregate edge budget is exceeded", async () => {
  const result = await execute({
    budgetOverrides: { "action-relation-graph-aggregation": { edges: 1 } }
  });
  assert.equal(result.run.status, "partial");
  const stage = result.run.stages.find(item => item.moduleId === "action-relation-graph-aggregation");
  assert.equal(stage.status, "partial", JSON.stringify(stage));
  assert.ok(stage.omissions.some(item => /No se publicó un grafo incompleto/u.test(item)));
  assert.equal(result.run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-graphs"
  ), false);
  assert.ok(result.run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-graph-projections"
  ));
});

test("suppresses the aggregate when the document budget is exceeded", async () => {
  const result = await execute({
    budgetOverrides: { "action-relation-graph-aggregation": { documents: 1 } }
  });
  assert.equal(result.run.status, "partial");
  const stage = result.run.stages.find(item => item.moduleId === "action-relation-graph-aggregation");
  assert.equal(stage.status, "partial");
  assert.ok(stage.omissions.some(item => /No se publicó un grafo incompleto/u.test(item)));
  assert.equal(result.run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-graphs"
  ), false);
});

test("suppresses the aggregate when the deduplicated node budget is exceeded", async () => {
  const result = await execute({
    budgetOverrides: { "action-relation-graph-aggregation": { nodes: 1 } }
  });
  assert.equal(result.run.status, "partial");
  const stage = result.run.stages.find(item => item.moduleId === "action-relation-graph-aggregation");
  assert.equal(stage.status, "partial");
  assert.ok(stage.omissions.some(item => /No se publicó un grafo incompleto/u.test(item)));
  assert.equal(result.run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-graphs"
  ), false);
});

test("blocks aggregation planning when review decisions required by its upstream DAG are missing", () => {
  const available = [
    snapshotArtifact, entityArtifact, objectArtifact, lexiconArtifact, markerArtifact
  ];
  const executionPlan = plan(available);
  const aggregateStage = executionPlan.stages.find(item => item.moduleId === "action-relation-graph-aggregation");
  const projectionStage = executionPlan.stages.find(item => item.moduleId === "action-relation-graph-projection");
  assert.ok(aggregateStage && projectionStage);
  assert.equal(projectionStage.status, "blocked");
  assert.equal(aggregateStage.status, "blocked");
  assert.ok(aggregateStage.blockedByPrerequisites.includes("action-relation-graph-projection"));
});

test("registers the aggregation handler and preserves the supported handler set version", () => {
  assert.ok(getBuiltInNarrativeHandlerModuleIds().includes("action-relation-graph-aggregation"));
  assert.equal(NARRATIVE_BUILT_IN_HANDLER_SET_VERSION, "0.10.0");
});
