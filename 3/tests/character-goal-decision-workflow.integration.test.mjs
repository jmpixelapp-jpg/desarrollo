import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Mara prometió proteger el puerto. Mara entregó las llaves al enemigo. El puerto quedó expuesto.";
const document = {
  projectId: "workflow-goal-decision",
  documentId: "chapter-17",
  revision: 17,
  language: "es",
  sourceFormat: "txt",
  text
};
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return {
    projectId: document.projectId,
    documentId: document.documentId,
    revision: document.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}
const goals = [{
  goalId: "protect-port",
  characterId: "mara",
  timelineId: "main",
  phase: "established",
  expectation: "expected-outcome",
  status: "supported",
  chronologyOrder: 1,
  evidence: evidence("Mara prometió proteger el puerto.")
}];
const decisions = [{
  decisionId: "give-keys",
  characterId: "mara",
  timelineId: "main",
  goalId: "protect-port",
  alignment: "conflicts-with-goal",
  consequenceIds: [],
  consequenceExpected: false,
  status: "supported",
  chronologyOrder: 2,
  evidence: evidence("Mara entregó las llaves al enemigo.")
}];
const consequences = [];
function execute(coverage, decisionItems = decisions) {
  return createLiteraryOperationExecutor().execute({
    requestId: "goal-decision-workflow",
    projectId: document.projectId,
    documentIds: [document.documentId],
    operation: "editorial-analysis-workflow",
    options: {
      sourceRequests: [{
        sourceId: "character-goal-decision",
        operation: "character-goal-decision-audit",
        options: { coverage, goals, decisions: decisionItems, consequences }
      }]
    }
  }, createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: (projectId, ids) => {
      assert.equal(projectId, document.projectId);
      assert.deepEqual(ids, [document.documentId]);
      return [document];
    }
  });
}
test("workflow executes the goal decision consequence audit and adapts its signals", async () => {
  const result = await execute("complete-document");
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.ok(result.data.report.totalFindings >= 1);
  assert.equal(result.data.batch.sources[0].sourceId, "character-goal-decision");
  assert.ok(result.data.report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
});
test("partial goal coverage propagates to the editorial batch", async () => {
  const result = await execute("partial");
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "character-goal-decision"
  ));
});
