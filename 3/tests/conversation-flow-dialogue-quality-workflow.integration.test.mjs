import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Nora habló de la llave que Ivo ya conocía. Nora preguntó dónde estaba la llave. Ivo guardó silencio.";
const document = {
  projectId: "workflow-conversation-dialogue-quality",
  documentId: "chapter-20",
  revision: 20,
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
const turns = [{
  turnId: "known-key-repeat",
  speakerId: "nora",
  recipientId: "ivo",
  sceneId: "scene-1",
  turnOrder: 1,
  status: "supported",
  turnFunction: "answer",
  topicId: "key-location",
  informationIds: ["key-location"],
  recipientKnowledge: { "key-location": "known" },
  evidence: evidence("Nora habló de la llave que Ivo ya conocía.")
}];
const utterances = [{
  utteranceId: "unanswered-question",
  speakerId: "nora",
  sceneId: "scene-1",
  turnOrder: 2,
  status: "supported",
  kind: "question",
  evidence: evidence("Nora preguntó dónde estaba la llave.")
}];
function execute(flowTurns, dialogueUtterances) {
  return createLiteraryOperationExecutor().execute({
    requestId: "conversation-dialogue-quality-workflow",
    projectId: document.projectId,
    documentIds: [document.documentId],
    operation: "editorial-analysis-workflow",
    options: {
      sourceRequests: [
        {
          sourceId: "conversation-flow",
          operation: "conversation-flow-audit",
          options: { turns: flowTurns }
        },
        {
          sourceId: "dialogue-quality",
          operation: "dialogue-quality-audit",
          options: { utterances: dialogueUtterances }
        }
      ]
    }
  }, createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: (projectId, ids) => {
      assert.equal(projectId, document.projectId);
      assert.deepEqual(ids, [document.documentId]);
      return [document];
    }
  });
}
test("workflow executes conversation flow and dialogue quality sources", async () => {
  const result = await execute(turns, utterances);
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.equal(result.data.report.totalFindings, 2);
  assert.deepEqual(result.data.batch.sources.map(source => source.sourceId), [
    "conversation-flow", "dialogue-quality"
  ]);
  assert.ok(result.data.report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("conversation-flow")
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("dialogue-quality")
  ));
});
test("ambiguous dialogue inputs propagate partial status without losing valid flow findings", async () => {
  const result = await execute([
    ...turns,
    {
      turnId: "ambiguous-turn",
      speakerId: "ivo",
      sceneId: "scene-1",
      turnOrder: 2,
      status: "ambiguous",
      turnFunction: "reaction",
      evidence: evidence("Ivo guardó silencio.")
    }
  ], utterances);
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.totalFindings, 2);
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "conversation-flow"
  ));
  assert.equal(result.data.batch.sources.find(item =>
    item.sourceId === "dialogue-quality"
  ).status, "complete");
});
