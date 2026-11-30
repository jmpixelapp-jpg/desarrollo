import test from "node:test";
import assert from "node:assert/strict";
import {
  createNarrativeExecutionPlan,
  executeNarrativeExecutionPlan,
  getBuiltInNarrativeHandlerModuleIds,
  getBuiltInNarrativeHandlers,
  NARRATIVE_BUILT_IN_HANDLER_SET_VERSION,
  createEmptyNarrativeActionRelationGraphHistory,
  discoverNarrativeActionRelationCandidates,
  discoverNarrativeObjectEventMentions,
  discoverSharedSubjectCandidates
} from "../dist/index.js";

const projectId = "novel-graph-history";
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
    reviewId: "review-history-1",
    reviewerId: "reviewer-history",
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

const emptyHistoryArtifact = projectArtifact(
  "narrative.action-relation-graph-history-state",
  createEmptyNarrativeActionRelationGraphHistory({ projectId })
);

function plan(artifacts) {
  return createNarrativeExecutionPlan({
    requestId: "graph-history-plan",
    projectId,
    documentIds: documents.map(item => item.documentId),
    documentRevisions,
    requestedModuleIds: ["action-relation-graph-history"],
    availableArtifacts: artifacts.map(item => ({
      artifactId: item.artifactId,
      projectId: item.projectId,
      documentRevisions: item.documentRevisions
    }))
  });
}

function now() {
  let value = 0;
  return () => value++;
}

async function execute(options = {}) {
  const artifacts = [
    documentArtifact("narrative.document-snapshot-set", { documents }),
    projectArtifact("narrative.entity-catalog", { entities: entityEntries }),
    projectArtifact("narrative.object-catalog", { contractVersion: "1.0.0", objects: objectEntries }),
    projectArtifact("narrative.object-action-lexicon", { contractVersion: "1.0.0", entries: actionEntries }),
    projectArtifact("narrative.object-event-context-markers", { contractVersion: "1.0.0", markers: [] }),
    decisionsArtifact(),
    ...(options.includeHistory === false ? [] : [emptyHistoryArtifact])
  ];
  const executionPlan = plan(artifacts);
  if (options.includeHistory === false) return { run: null, executionPlan };
  const run = await executeNarrativeExecutionPlan({
    executionId: "graph-history-execution",
    plan: executionPlan,
    initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(executionPlan.includedModuleIds),
    now: now()
  });
  return { run, executionPlan };
}

test("appends the aggregate graph to an explicitly supplied caller history state", async () => {
  const result = await execute();
  assert.equal(result.executionPlan.status, "schedulable");
  for (const id of [
    "action-relation-candidates",
    "action-relation-review",
    "action-relation-graph-projection",
    "action-relation-graph-aggregation",
    "action-relation-graph-history"
  ]) assert.ok(result.executionPlan.includedModuleIds.includes(id));

  const aggregate = result.run.stages.find(item => item.moduleId === "action-relation-graph-aggregation");
  const historyStage = result.run.stages.find(item => item.moduleId === "action-relation-graph-history");
  assert.equal(aggregate.status, "completed", JSON.stringify(aggregate));
  assert.equal(historyStage.status, "completed", JSON.stringify(historyStage));
  assert.equal(historyStage.inputArtifactCount, 2);

  const graph = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-graphs"
  );
  const history = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-graph-history"
  );
  assert.ok(graph && history);
  assert.equal(graph.producedBy, "action-relation-graph-aggregation");
  assert.equal(history.producedBy, "action-relation-graph-history");
  assert.deepEqual({ ...history.documentRevisions }, {});
  assert.equal(history.payload.projectId, projectId);
  assert.equal(history.payload.lastSequence, 1);
  assert.equal(history.payload.entries.length, 1);
  assert.equal(history.payload.entries[0].graph.edges.length, 2);
  assert.equal(history.payload.entries[0].documentChanges.length, 2);
  assert.ok(history.payload.entries[0].documentChanges.every(item => item.changeKind === "initial"));
});

test("blocks history planning when no caller-provided project state is supplied", async () => {
  const result = await execute({ includeHistory: false });
  assert.equal(result.executionPlan.status, "partial");
  const stage = result.executionPlan.stages.find(item => item.moduleId === "action-relation-graph-history");
  assert.ok(stage);
  assert.equal(stage.status, "blocked");
  assert.deepEqual(stage.missingArtifacts, ["narrative.action-relation-graph-history-state"]);
});

test("registers the history stage and increments the additive handler-set version", () => {
  assert.ok(getBuiltInNarrativeHandlerModuleIds().includes("action-relation-graph-history"));
  assert.equal(NARRATIVE_BUILT_IN_HANDLER_SET_VERSION, "0.11.0");
});
