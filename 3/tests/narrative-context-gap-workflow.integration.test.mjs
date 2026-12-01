import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "El guardia abrió la puerta. La llave apareció después.";
const document = {
  projectId: "workflow-context-gap",
  documentId: "chapter-21",
  revision: 21,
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
const dependencies = [{
  dependencyId: "missing-key",
  sceneId: "scene-1",
  requiredInformationId: "key-location",
  requirementKind: "object",
  state: "missing",
  status: "supported",
  dependentEvidence: evidence("El guardia abrió la puerta.")
}];
function execute(items) {
  return createLiteraryOperationExecutor().execute({
    requestId: "context-gap-workflow",
    projectId: document.projectId,
    documentIds: [document.documentId],
    operation: "editorial-analysis-workflow",
    options: {
      sourceRequests: [{
        sourceId: "narrative-context-gap",
        operation: "narrative-context-gap-audit",
        options: { dependencies: items }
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
test("workflow executes context dependency audit and adapts explicitly missing context", async () => {
  const result = await execute(dependencies);
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.equal(result.data.report.totalFindings, 1);
  assert.equal(result.data.batch.sources[0].sourceId, "narrative-context-gap");
  assert.equal(result.data.report.items[0].evidenceStatus, "candidate");
  assert.equal(result.data.report.items[0].reviewState, "unreviewed");
  assert.ok(result.data.report.items[0].impact.includes("key-location"));
});
test("ambiguous context dependencies propagate partial status without new findings", async () => {
  const result = await execute([
    ...dependencies,
    {
      dependencyId: "ambiguous-origin",
      sceneId: "scene-1",
      requiredInformationId: "key-origin",
      requirementKind: "background",
      state: "unknown",
      status: "ambiguous",
      dependentEvidence: evidence("La llave apareció después.")
    }
  ]);
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.totalFindings, 1);
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "narrative-context-gap"
  ));
});
