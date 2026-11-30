import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Mara quiso proteger el puerto. Mara dudó ante el consejo. Mara observó la tormenta.";
const document = {
  projectId: "workflow-agency-motivation",
  documentId: "chapter-16",
  revision: 16,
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
const events = [
  {
    eventId: "mara-expectation",
    characterId: "mara",
    characterRole: "protagonist",
    timelineId: "main",
    chronologyOrder: 1,
    eventKind: "reaction",
    agencyLink: "unknown",
    agencyExpectation: "expected-agency",
    status: "supported",
    relatedEntityIds: [],
    evidence: evidence("Mara quiso proteger el puerto.")
  },
  {
    eventId: "mara-hesitation",
    characterId: "mara",
    characterRole: "protagonist",
    timelineId: "main",
    chronologyOrder: 2,
    eventKind: "reaction",
    agencyLink: "unknown",
    agencyExpectation: "unknown",
    status: "supported",
    relatedEntityIds: [],
    evidence: evidence("Mara dudó ante el consejo.")
  },
  {
    eventId: "mara-observation",
    characterId: "mara",
    characterRole: "protagonist",
    timelineId: "main",
    chronologyOrder: 3,
    eventKind: "reaction",
    agencyLink: "unknown",
    agencyExpectation: "unknown",
    status: "supported",
    relatedEntityIds: [],
    evidence: evidence("Mara observó la tormenta.")
  }
];
const references = [
  {
    characterId: "mara",
    motivationId: "protect-port",
    status: "supported",
    phase: "initial",
    evidence: evidence("Mara quiso proteger el puerto.")
  },
  {
    characterId: "mara",
    motivationId: "protect-port",
    status: "supported",
    phase: "changed",
    evidence: evidence("Mara observó la tormenta.")
  }
];
function execute(sourceRequests) {
  return createLiteraryOperationExecutor().execute({
    requestId: "agency-motivation-workflow",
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
test("workflow executes character agency and motivation audits as editorial sources", async () => {
  const result = await execute([
    {
      sourceId: "character-agency",
      operation: "character-narrative-agency-audit",
      options: { coverage: "complete-document", events }
    },
    {
      sourceId: "character-motivation",
      operation: "character-motivation-audit",
      options: { references }
    }
  ]);
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.equal(result.data.report.totalFindings, 2);
  assert.deepEqual(result.data.batch.sources.map(source => source.sourceId), [
    "character-agency", "character-motivation"
  ]);
  assert.ok(result.data.report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("character-agency")
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("character-motivation")
  ));
});
test("partial agency coverage propagates without discarding motivation findings", async () => {
  const result = await execute([
    {
      sourceId: "character-agency",
      operation: "character-narrative-agency-audit",
      options: { coverage: "partial", events }
    },
    {
      sourceId: "character-motivation",
      operation: "character-motivation-audit",
      options: { references }
    }
  ]);
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.totalFindings, 1);
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "character-agency"
  ));
  assert.equal(result.data.batch.sources.find(item =>
    item.sourceId === "character-motivation"
  ).status, "complete");
});
