import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const text = "Mara enfrentó al consejo. Mara volvió a desafiar el acuerdo.";
const document = {
  projectId: "workflow-character-project",
  documentId: "chapter-15",
  revision: 15,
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
const conflictEvents = [{
  conflictEventId: "resolution-1",
  conflictId: "council-dispute",
  timelineId: "main",
  eventKind: "resolved",
  participantIds: ["mara"],
  chronologyOrder: 2,
  status: "supported",
  evidence: evidence("Mara enfrentó al consejo.")
}];
const interactions = [{
  interactionId: "interaction-after-resolution",
  conflictId: "council-dispute",
  conflictEventId: "resolution-1",
  characterId: "mara",
  timelineId: "main",
  interactionKind: "confronts",
  effect: "changes-conflict",
  chronologyOrder: 3,
  status: "supported",
  evidence: evidence("Mara volvió a desafiar el acuerdo.")
}];
const developmentEvents = [
  {
    eventId: "defiance-introduced",
    characterId: "mara",
    aspectId: "defiance",
    aspectKind: "behavior",
    timelineId: "main",
    chronologyOrder: 1,
    status: "supported",
    eventKind: "introduced",
    evidence: evidence("Mara enfrentó al consejo.")
  },
  {
    eventId: "defiance-changed",
    characterId: "mara",
    aspectId: "defiance",
    aspectKind: "behavior",
    timelineId: "main",
    chronologyOrder: 2,
    status: "supported",
    eventKind: "changed",
    evidence: evidence("Mara volvió a desafiar el acuerdo.")
  }
];
function execute(sourceRequests) {
  return createLiteraryOperationExecutor().execute({
    requestId: "character-workflow-request",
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
const requests = () => [
  {
    sourceId: "conflict-interactions",
    operation: "character-conflict-interaction-audit",
    options: { conflictEvents, interactions }
  },
  {
    sourceId: "character-development",
    operation: "character-development-audit",
    options: { events: developmentEvents }
  }
];

test("editorial workflow executes conflict and development sources explicitly", async () => {
  const result = await execute(requests());
  assert.equal(result.status, "completed");
  assert.equal(result.data.batch.status, "complete");
  assert.equal(result.data.report.totalFindings, 2);
  assert.deepEqual(result.data.batch.sources.map(source => source.sourceId), [
    "conflict-interactions", "character-development"
  ]);
  assert.ok(result.data.report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("character-conflict-interaction")
  ));
  assert.ok(result.data.report.items.some(item =>
    item.findingId.includes("character-development")
  ));
  assert.equal(result.data.report.confidence.status, "not-calibrated");
});

test("workflow preserves partial character-development coverage beside a complete conflict source", async () => {
  const partialDevelopment = [
    ...developmentEvents,
    {
      eventId: "ambiguous-development-event",
      characterId: "mara",
      aspectId: "defiance",
      aspectKind: "behavior",
      timelineId: "main",
      chronologyOrder: 3,
      status: "ambiguous",
      eventKind: "changed",
      evidence: evidence("Mara volvió a desafiar el acuerdo.")
    }
  ];
  const sources = requests();
  sources[1].options = { events: partialDevelopment };
  const result = await execute(sources);
  assert.equal(result.status, "partial");
  assert.equal(result.data.batch.status, "partial");
  assert.equal(result.data.report.totalFindings, 2);
  assert.ok(result.data.batch.omissions.some(item =>
    item.sourceId === "character-development"
  ));
  assert.equal(result.data.batch.sources.find(item =>
    item.sourceId === "conflict-interactions"
  ).status, "complete");
});
