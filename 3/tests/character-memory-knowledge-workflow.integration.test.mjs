import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Mara usó el recuerdo antiguo. Mara formó el recuerdo antiguo. Ivo usó la clave secreta. Ivo adquirió la clave secreta. Mara recordó algo incierto.";
const document = {
  projectId: "workflow-memory-knowledge",
  documentId: "chapter-18",
  revision: 18,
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
const memoryEvents = [
  {
    eventId: "memory-use", characterId: "mara", memoryId: "old-memory",
    timelineId: "main", chronologyOrder: 1, status: "supported",
    eventKind: "used", originKind: "personal-experience",
    useMode: "relied-on", evidence: evidence("Mara usó el recuerdo antiguo.")
  },
  {
    eventId: "memory-formation", characterId: "mara", memoryId: "old-memory",
    timelineId: "main", chronologyOrder: 2, status: "supported",
    eventKind: "formed", originKind: "personal-experience",
    evidence: evidence("Mara formó el recuerdo antiguo.")
  }
];
const knowledgeEvents = [
  {
    eventId: "knowledge-use", characterId: "ivo", knowledgeId: "secret-key",
    timelineId: "main", chronologyOrder: 1, status: "supported",
    eventKind: "used", epistemicKind: "fact", useMode: "relied-on",
    evidence: evidence("Ivo usó la clave secreta.")
  },
  {
    eventId: "knowledge-acquisition", characterId: "ivo", knowledgeId: "secret-key",
    timelineId: "main", chronologyOrder: 2, status: "supported",
    eventKind: "acquired", epistemicKind: "fact",
    evidence: evidence("Ivo adquirió la clave secreta.")
  }
];
function execute(memory) {
  return createLiteraryOperationExecutor().execute({
    requestId: "memory-knowledge-workflow",
    projectId: document.projectId,
    documentIds: [document.documentId],
    operation: "editorial-analysis-workflow",
    options: {
      sourceRequests: [
        {
          sourceId: "character-memory",
          operation: "character-memory-audit",
          options: { events: memory }
        },
        {
          sourceId: "character-knowledge",
          operation: "character-knowledge-audit",
          options: { events: knowledgeEvents }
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
test("workflow executes memory and knowledge audits as editorial sources", async () => {
  const result = await execute(memoryEvents);
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.equal(result.data.report.totalFindings, 2);
  assert.deepEqual(result.data.batch.sources.map(source => source.sourceId), [
    "character-memory", "character-knowledge"
  ]);
  assert.ok(result.data.report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("character-memory")
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("character-knowledge")
  ));
});
test("ambiguous memory events propagate partial status without discarding knowledge findings", async () => {
  const result = await execute([
    ...memoryEvents,
    {
      eventId: "memory-ambiguous", characterId: "mara", memoryId: "uncertain-memory",
      timelineId: "main", chronologyOrder: 3, status: "ambiguous",
      eventKind: "recalled", originKind: "unknown", useMode: "mentioned",
      evidence: evidence("Mara recordó algo incierto.")
    }
  ]);
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.totalFindings, 2);
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "character-memory"
  ));
  assert.equal(result.data.batch.sources.find(item =>
    item.sourceId === "character-knowledge"
  ).status, "complete");
});
