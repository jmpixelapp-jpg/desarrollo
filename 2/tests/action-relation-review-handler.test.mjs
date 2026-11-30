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

const projectId = "novel-a";
const documentId = "chapter-1";
const revision = 7;
const documentRevisions = { [documentId]: revision };
const source = {
  projectId, documentId, revision, language: "es",
  text: "Ana perdió la llave antigua y sonrió.", sourceFormat: "txt"
};
const projectArtifact = (artifactId, payload) => ({
  artifactId, projectId, documentRevisions: {}, payload
});
const documentArtifact = (artifactId, payload, rev = revision) => ({
  artifactId, projectId, documentRevisions: { [documentId]: rev }, payload
});
const snapshotArtifact = documentArtifact("narrative.document-snapshot-set", { documents: [source] });
const entityArtifact = projectArtifact("narrative.entity-catalog", {
  entities: [{
    projectId, id: "ana", kind: "character",
    canonicalName: "Ana", aliases: ["Anita"]
  }]
});
const objectArtifact = projectArtifact("narrative.object-catalog", {
  contractVersion: "1.0.0",
  objects: [{ projectId, id: "key", canonicalName: "la llave antigua", aliases: ["la llave"] }]
});
const lexiconArtifact = projectArtifact("narrative.object-action-lexicon", {
  contractVersion: "1.0.0", entries: [{ phrase: "perdió", eventKind: "lost" }]
});
const markerArtifact = projectArtifact("narrative.object-event-context-markers", {
  contractVersion: "1.0.0", markers: [{ phrase: "no", kind: "negation" }]
});
function directDiscovery(target = source, entityEntries = entityArtifact.payload.entities) {
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot: target, objects: objectArtifact.payload.objects,
    actionLexicon: lexiconArtifact.payload.entries, contextMarkers: markerArtifact.payload.markers
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot: target, entities: entityEntries
  });
  return discoverNarrativeActionRelationCandidates({
    snapshot: target, objectDiscovery, sharedSubjectDiscovery
  });
}
function decisionsArtifact(decisions, options = {}) {
  return documentArtifact("narrative.action-relation-review-decisions", {
    contractVersion: "1.0.0",
    reviewId: options.reviewId ?? "review-session-2",
    reviewerId: options.reviewerId ?? "reviewer-2",
    reviewedAt: options.reviewedAt ?? "2026-11-30T20:00:00.000Z",
    documents: [{
      documentId, revision: options.decisionRevision ?? revision, decisions
    }]
  }, options.artifactRevision ?? revision);
}
function plan(artifacts) {
  return createNarrativeExecutionPlan({
    requestId: "action-relation-review-plan", projectId,
    documentIds: [documentId], documentRevisions,
    requestedModuleIds: ["action-relation-review"],
    availableArtifacts: artifacts.map(item => ({
      artifactId: item.artifactId, projectId: item.projectId,
      documentRevisions: item.documentRevisions
    }))
  });
}
function now() { let value = 0; return () => value++; }
async function execute(decisions, target = source, options = {}) {
  const sourceArtifact = documentArtifact(
    "narrative.document-snapshot-set", { documents: [target] }, target.revision
  );
  const selectedEntityArtifact = options.entityArtifact ?? entityArtifact;
  const artifacts = [
    sourceArtifact, selectedEntityArtifact, objectArtifact, lexiconArtifact, markerArtifact,
    decisionsArtifact(decisions, options)
  ];
  const executionPlan = plan(artifacts);
  const run = await executeNarrativeExecutionPlan({
    executionId: "action-relation-review-execution",
    plan: executionPlan, initialArtifacts: artifacts,
    handlers: getBuiltInNarrativeHandlers(executionPlan.includedModuleIds),
    now: now()
  });
  return { run, executionPlan };
}

test("executes same-run relation discovery followed by an explicit human acceptance", async () => {
  const discovery = directDiscovery();
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 1);
  const result = await execute([{
    candidateId: discovery.candidates[0].id, outcome: "accept"
  }]);
  assert.equal(result.executionPlan.status, "schedulable");
  assert.ok(result.executionPlan.includedModuleIds.includes("action-relation-candidates"));
  assert.ok(result.executionPlan.includedModuleIds.includes("action-relation-review"));
  assert.equal(result.run.status, "complete");
  const candidateArtifact = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-candidates"
  );
  const reviewArtifact = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-reviews"
  );
  assert.equal(candidateArtifact.producedBy, "action-relation-candidates");
  assert.ok(reviewArtifact);
  assert.equal(reviewArtifact.producedBy, "action-relation-review");
  assert.equal(reviewArtifact.payload.contractVersion, "1.0.0");
  assert.equal(reviewArtifact.payload.reviewId, "review-session-2");
  const review = reviewArtifact.payload.documents[0].review;
  assert.equal(review.acceptedCount, 1);
  assert.equal(review.items[0].reviewStatus, "accepted");
  assert.equal(review.items[0].finding.status, "candidate");
  assert.equal(review.items[0].finding.value.status, "review-required");
  assert.equal(review.items[0].finding.value.relation, "explicit-subject-shared-predicate");
});

test("leaves proposals pending when the caller submits an empty decision list", async () => {
  const result = await execute([]);
  assert.equal(result.run.status, "complete");
  const artifact = result.run.artifacts.find(item =>
    item.artifactId === "narrative.action-relation-reviews"
  );
  assert.ok(artifact);
  assert.equal(artifact.payload.documents[0].review.pendingCount, 1);
  assert.equal(artifact.payload.documents[0].review.acceptedCount, 0);
});

test("blocks acceptance of ambiguous relation proposals in the DAG handler", async () => {
  const ambiguousSnapshot = { ...source, text: "Ana perdió la llave antigua y sonrió." };
  const ambiguousEntityArtifact = projectArtifact("narrative.entity-catalog", {
    entities: [
      { projectId, id: "ana-a", kind: "character", canonicalName: "Ana", aliases: [] },
      { projectId, id: "ana-b", kind: "character", canonicalName: "Ana", aliases: [] }
    ]
  });
  const discovery = directDiscovery(ambiguousSnapshot, ambiguousEntityArtifact.payload.entities);
  assert.ok(discovery.candidates.length > 0);
  assert.ok(discovery.candidates.every(item => item.status === "ambiguous"));
  const result = await execute([{
    candidateId: discovery.candidates[0].id, outcome: "accept"
  }], ambiguousSnapshot, { entityArtifact: ambiguousEntityArtifact });
  assert.equal(result.run.status, "partial");
  const stage = result.run.stages.find(item => item.moduleId === "action-relation-review");
  assert.equal(stage.status, "failed");
  assert.match(stage.error, /relación ambigua/u);
  assert.equal(result.run.artifacts.some(item =>
    item.artifactId === "narrative.action-relation-reviews"
  ), false);
});

test("blocks scheduling without versioned caller decisions and exposes the new handler set", () => {
  const result = plan([
    snapshotArtifact, entityArtifact, objectArtifact, lexiconArtifact, markerArtifact
  ]);
  assert.equal(result.status, "partial");
  const review = result.stages.find(item => item.moduleId === "action-relation-review");
  assert.ok(review);
  assert.equal(review.status, "blocked");
  assert.deepEqual(review.missingArtifacts, ["narrative.action-relation-review-decisions"]);
  assert.ok(getBuiltInNarrativeHandlerModuleIds().includes("action-relation-review"));
  assert.equal(NARRATIVE_BUILT_IN_HANDLER_SET_VERSION, "0.11.0");
});
