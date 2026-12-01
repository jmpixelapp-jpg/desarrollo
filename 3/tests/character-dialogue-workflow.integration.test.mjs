import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Nora mencionó la llave a Ivo. Ivo guardó silencio.";
const document = {
  projectId: "workflow-character-dialogue",
  documentId: "chapter-19",
  revision: 19,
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
const events = [{
  utteranceId: "mention-key",
  speakerId: "nora",
  recipientId: "ivo",
  timelineId: "main",
  chronologyOrder: 1,
  status: "supported",
  eventKind: "reference",
  informationId: "key-location",
  recipientKnowledgeBefore: "not-yet-known",
  evidence: evidence("Nora mencionó la llave a Ivo.")
}];
function execute(utterances) {
  return createLiteraryOperationExecutor().execute({
    requestId: "character-dialogue-workflow",
    projectId: document.projectId,
    documentIds: [document.documentId],
    operation: "editorial-analysis-workflow",
    options: {
      sourceRequests: [{
        sourceId: "character-dialogue",
        operation: "character-dialogue-audit",
        options: { events: utterances }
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
test("workflow executes the character dialogue audit and adapts annotated knowledge signals", async () => {
  const result = await execute(events);
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.equal(result.data.report.totalFindings, 1);
  assert.equal(result.data.batch.sources[0].sourceId, "character-dialogue");
  assert.equal(result.data.report.items[0].evidenceStatus, "candidate");
  assert.equal(result.data.report.items[0].reviewState, "unreviewed");
  assert.ok(result.data.report.items[0].impact.includes("key-location"));
});
test("ambiguous dialogue utterances propagate partial status without fabricated findings", async () => {
  const result = await execute([
    ...events,
    {
      utteranceId: "ambiguous-secret",
      speakerId: "ivo",
      recipientId: "nora",
      timelineId: "main",
      chronologyOrder: 2,
      status: "ambiguous",
      eventKind: "secret",
      informationId: "unknown-secret",
      evidence: evidence("Ivo guardó silencio.")
    }
  ]);
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.totalFindings, 1);
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "character-dialogue"
  ));
});
