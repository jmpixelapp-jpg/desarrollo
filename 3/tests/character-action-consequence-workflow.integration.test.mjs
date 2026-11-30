import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Ana entregó el mapa al enemigo. La ciudad quedó aislada.";
const document = {
  projectId: "workflow-action-project",
  documentId: "chapter-14",
  revision: 14,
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
const references = [{
  characterId: "ana",
  actionId: "give-map",
  motivationId: "protect-city",
  status: "supported",
  motivationRelation: "conflicts",
  evidence: evidence("Ana entregó el mapa al enemigo.")
}];
const impacts = [{
  impactId: "city-isolation",
  consequenceId: "isolation",
  sourceEventId: "map-transfer",
  sourceCharacterId: "ana",
  targetCharacterId: "city",
  timelineId: "main",
  impactKind: "harms",
  relation: "direct",
  parentImpactIds: ["unavailable-parent"],
  chronologyOrder: 2,
  status: "supported",
  evidence: evidence("La ciudad quedó aislada.")
}];
function execute(sourceRequests) {
  return createLiteraryOperationExecutor().execute({
    requestId: "action-consequence-workflow",
    projectId: document.projectId,
    documentIds: [document.documentId],
    operation: "editorial-analysis-workflow",
    options: { sourceRequests }
  }, createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: (projectId, ids) => {
      assert.equal(projectId, document.projectId);
      assert.deepEqual(ids, [document.documentId]);
      return [document];
    }
  });
}
test("editorial workflow executes character action and consequence sources explicitly", async () => {
  const result = await execute([
    {
      sourceId: "character-action",
      operation: "character-action-audit",
      options: { references }
    },
    {
      sourceId: "character-consequence",
      operation: "character-consequence-propagation-audit",
      options: { impacts }
    }
  ]);
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.equal(result.data.report.totalFindings, 2);
  assert.deepEqual(result.data.batch.sources.map(source => source.sourceId), [
    "character-action", "character-consequence"
  ]);
  assert.ok(result.data.report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("character-action")
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("consequence-propagation")
  ));
});
test("workflow preserves ambiguous action input as partial while retaining consequence findings", async () => {
  const result = await execute([
    {
      sourceId: "character-action",
      operation: "character-action-audit",
      options: { references: [
        ...references,
        {
          characterId: "ana",
          actionId: "uncertain-action",
          status: "ambiguous",
          motivationRelation: "unknown",
          evidence: evidence("La ciudad quedó aislada.")
        }
      ] }
    },
    {
      sourceId: "character-consequence",
      operation: "character-consequence-propagation-audit",
      options: { impacts }
    }
  ]);
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.totalFindings, 2);
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "character-action"
  ));
  assert.equal(result.data.batch.sources.find(item =>
    item.sourceId === "character-consequence"
  ).status, "complete");
});
