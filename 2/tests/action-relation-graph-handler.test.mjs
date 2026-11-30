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

const projectId = "novel-graph";
const documentId = "chapter-graph";
const revision = 4;
const documentRevisions = { [documentId]: revision };
const source = {
  projectId, documentId, revision, language: "es",
  text: "Ana abrió la puerta y sonrió. Ana cerró la ventana y esperó.", sourceFormat: "txt"
};
const projectArtifact = (artifactId, payload) => ({
  artifactId, projectId, documentRevisions: {}, payload
});
const documentArtifact = (artifactId, payload) => ({
  artifactId, projectId, documentRevisions: { [documentId]: revision }, payload
});
const snapshotArtifact = documentArtifact("narrative.document-snapshot-set", { documents: [source] });
const entityArtifact = projectArtifact("narrative.entity-catalog", {
  entities: [{ projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: [] }]
});
const objectArtifact = projectArtifact("narrative.object-catalog", {
  contractVersion: "1.0.0",
  objects: [
    { projectId, id: "door", canonicalName: "la puerta", aliases: [] },
    { projectId, id: "window", canonicalName: "la ventana", aliases: [] }
  ]
});
const lexiconArtifact = projectArtifact("narrative.object-action-lexicon", {
  contractVersion: "1.0.0",
  entries: [
    { phrase: "abrió", eventKind: "used" },
    { phrase: "cerró", eventKind: "used" }
  ]
});
const markerArtifact = projectArtifact("narrative.object-event-context-markers", {
  contractVersion: "1.0.0", markers: []
});
function directDiscovery(target = source) {
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: target,
    objects: objectArtifact.payload.objects,
    actionLexicon: lexiconArtifact.payload.entries
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: target,
    entities: entityArtifact.payload.entities
  });
  return discoverNarrativeActionRelationCandidates({
    snapshot: target, objectDiscovery, sharedSubjectDiscovery
  });
}
function decisionsArtifact(decisions) {
  return documentArtifact("narrative.action-relation-review-decisions", {
    contractVersion: "1.0.0",
    reviewId: "review-graph-4",
    reviewerId: "reviewer-graph",
    reviewedAt: "2026-11-30T21:00:00.000Z",
    documents: [{ documentId, revision, decisions }]
  });
}
function plan(artifacts, budgetOverrides) {
  return createNarrativeExecutionPlan({
    requestId: "action-relation-graph-plan",
    projectId,
    documentIds: [documentId],
    documentRevisions,
    requestedModuleIds: ["action-relation-graph-projection"],
    availableArtifacts: artifacts.map(item => ({
      artifactId: item.artifactId,
      projectId: item.projectId,
      documentRevisions: item.documentRevisions
    })),
    ...(budgetOverrides ? { budgetOverrides } : {})
  });
}
function now() { let value = 0; return () => value++; }
async function execute(decisions, options = {}) {
  const artifacts = [
    snapshotArtifact, entityArtifact, objectArtifact, lexiconArtifact, markerArtifact,
    decisionsArtifact(decisions)
  ];
  const executionPlan = plan(artifacts, options.budgetOverrides);
  const run = await executeNarrativeExecutionPlan({
    executionId: "action-relation-graph-execution",
    plan: executionPlan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(executionPlan.includedModuleIds),
    now: now()
  });
  return { run, executionPlan };
}

test("executes relation review before projecting only accepted associations into the graph", async () => {
  const discovery = directDiscovery();
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 2);
  const result = await execute([{
    candidateId: discovery.candidates[0].id, outcome: "accept"
  }, {
    candidateId: discovery.candidates[1].id, outcome: "reject"
  }]);
  assert.equal(result.executionPlan.status, "schedulable");
  assert.ok(result.executionPlan.includedModuleIds.includes("action-relation-review"));
  assert.ok(result.executionPlan.includedModuleIds.includes("action-relation-graph-projection"));
  assert.equal(result.run.status, "complete", JSON.stringify(result.run.stages.map(item => ({ moduleId: item.moduleId, status: item.status, error: item.error, warnings: item.warnings, omissions: item.omissions }))));
  const graphArtifact = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-graph-projections"
  );
  assert.ok(graphArtifact);
  assert.equal(graphArtifact.producedBy, "action-relation-graph-projection");
  const projection = graphArtifact.payload.documents[0].projection;
  assert.equal(projection.acceptedCount, 1);
  assert.equal(projection.rejectedCount, 1);
  assert.equal(projection.pendingCount, 0);
  assert.equal(projection.edges.length, 1);
  assert.equal(projection.nodes.length, 2);
});

test("does not project pending relation candidates", async () => {
  const discovery = directDiscovery();
  const result = await execute([{
    candidateId: discovery.candidates[0].id, outcome: "accept"
  }]);
  assert.equal(result.run.status, "complete", JSON.stringify(result.run.stages.map(item => ({ moduleId: item.moduleId, status: item.status, error: item.error, warnings: item.warnings, omissions: item.omissions }))));
  const artifact = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-graph-projections"
  );
  assert.ok(artifact);
  const projection = artifact.payload.documents[0].projection;
  assert.equal(projection.acceptedCount, 1);
  assert.equal(projection.pendingCount, 1);
  assert.equal(projection.edges.length, 1);
});

test("suppresses the entire graph artifact when the accepted-edge budget is exceeded", async () => {
  const discovery = directDiscovery();
  const result = await execute(discovery.candidates.map(item => ({
    candidateId: item.id, outcome: "accept"
  })), { budgetOverrides: { "action-relation-graph-projection": { edges: 1 } } });
  assert.equal(result.run.status, "partial");
  const stage = result.run.stages.find(item => item.moduleId === "action-relation-graph-projection");
  assert.equal(stage.status, "partial", JSON.stringify(result.run.stages.map(item => ({ moduleId: item.moduleId, status: item.status, error: item.error, warnings: item.warnings, omissions: item.omissions }))));
  assert.equal(result.run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-graph-projections"
  ), false);
});

test("blocks graph projection unless versioned human relation reviews are available", () => {
  const result = plan([
    snapshotArtifact, entityArtifact, objectArtifact, lexiconArtifact, markerArtifact
  ]);
  const graphStage = result.stages.find(item => item.moduleId === "action-relation-graph-projection");
  assert.ok(graphStage);
  assert.equal(graphStage.status, "blocked");
  assert.ok(graphStage.blockedByPrerequisites.includes("action-relation-review"));
  assert.ok(getBuiltInNarrativeHandlerModuleIds().includes("action-relation-graph-projection"));
  assert.equal(NARRATIVE_BUILT_IN_HANDLER_SET_VERSION, "0.10.0");
});
