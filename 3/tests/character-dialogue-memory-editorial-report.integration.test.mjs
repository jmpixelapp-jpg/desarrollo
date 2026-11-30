import test from "node:test";
import assert from "node:assert/strict";
import {
  auditCharacterDialogue,
  auditCharacterMemoryContinuity,
  adaptCharacterDialogueReportToEditorialFindings,
  adaptCharacterMemoryReportToEditorialFindings,
  aggregateEditorialFindingBatches,
  createPrioritizedEditorialReport
} from "../dist/index.js";

const text = "Lina preguntó por la carta. Omar respondió primero. Mara recordó el incendio. Mara aprendió del incendio.";
const snapshot = {
  projectId: "dialogue-memory-project",
  documentId: "chapter-12",
  revision: 12,
  language: "es",
  sourceFormat: "txt",
  text
};
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return {
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}
function source(sourceId, adapted) {
  return {
    sourceId,
    result: {
      status: adapted.status,
      findings: adapted.findings,
      warnings: adapted.skippedReviewItemCount
        ? ["La fuente omitió elementos de revisión no convertibles."] : [],
      omissions: [],
      limitations: adapted.limitations
    }
  };
}
function dialogueResult() {
  const report = auditCharacterDialogue({
    requestId: "dialogue-audit-12",
    snapshot,
    events: [
      {
        utteranceId: "question-letter",
        speakerId: "lina",
        recipientId: "omar",
        timelineId: "main",
        chronologyOrder: 2,
        status: "supported",
        eventKind: "question",
        evidence: evidence("Lina preguntó por la carta.")
      },
      {
        utteranceId: "answer-letter",
        speakerId: "omar",
        recipientId: "lina",
        timelineId: "main",
        chronologyOrder: 1,
        status: "supported",
        eventKind: "answer",
        linkedQuestionId: "question-letter",
        evidence: evidence("Omar respondió primero.")
      }
    ]
  });
  return adaptCharacterDialogueReportToEditorialFindings({
    auditId: "dialogue-adapter-12", snapshot, report
  });
}
function memoryResult() {
  const report = auditCharacterMemoryContinuity({
    requestId: "memory-audit-12",
    snapshot,
    events: [
      {
        eventId: "memory-use",
        characterId: "mara",
        memoryId: "fire",
        timelineId: "main",
        chronologyOrder: 1,
        status: "supported",
        eventKind: "recalled",
        originKind: "personal-experience",
        useMode: "relied-on",
        evidence: evidence("Mara recordó el incendio.")
      },
      {
        eventId: "memory-formation",
        characterId: "mara",
        memoryId: "fire",
        timelineId: "main",
        chronologyOrder: 2,
        status: "supported",
        eventKind: "formed",
        originKind: "personal-experience",
        evidence: evidence("Mara aprendió del incendio.")
      }
    ]
  });
  return adaptCharacterMemoryReportToEditorialFindings({
    auditId: "memory-adapter-12", snapshot, report
  });
}

test("integra auditorías reales de diálogo y memoria en el informe editorial priorizado", () => {
  const dialogue = dialogueResult();
  const memory = memoryResult();
  assert.equal(dialogue.convertedReviewItemCount, 1);
  assert.equal(memory.convertedReviewItemCount, 1);

  const batch = aggregateEditorialFindingBatches([
    source("character-dialogue", dialogue),
    source("character-memory", memory)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "complete");
  assert.equal(report.status, "complete");
  assert.equal(report.totalFindings, 2);
  assert.deepEqual(report.sources.map(item => item.sourceId), [
    "character-dialogue", "character-memory"
  ]);
  assert.deepEqual(
    report.items.map(item => item.sourceId).sort(),
    ["character-dialogue", "character-memory"]
  );
  assert.ok(report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
  const dialogueItem = report.items.find(item => item.sourceId === "character-dialogue");
  const memoryItem = report.items.find(item => item.sourceId === "character-memory");
  assert.deepEqual(dialogueItem.evidence.map(item => item.excerpt), [
    "Omar respondió primero.", "Lina preguntó por la carta."
  ]);
  assert.deepEqual(memoryItem.evidence.map(item => item.excerpt), [
    "Mara recordó el incendio.", "Mara aprendió del incendio."
  ]);
  assert.equal(report.confidence.status, "not-calibrated");
  assert.ok(report.sources.every(item => item.limitations.length > 0));
});

test("propaga una fuente de diálogo parcial sin ocultar la memoria completa", () => {
  const completeDialogue = dialogueResult();
  const partialDialogue = adaptCharacterDialogueReportToEditorialFindings({
    auditId: "dialogue-adapter-partial-12",
    snapshot,
    report: {
      ...auditCharacterDialogue({
        requestId: "dialogue-audit-partial-12",
        snapshot,
        events: [{
          utteranceId: "answer-letter",
          speakerId: "omar",
          recipientId: "lina",
          timelineId: "main",
          chronologyOrder: 1,
          status: "supported",
          eventKind: "answer",
          linkedQuestionId: "question-outside-batch",
          evidence: evidence("Omar respondió primero.")
        }]
      }),
      reviewItems: [
        ...auditCharacterDialogue({
          requestId: "dialogue-audit-partial-12b",
          snapshot,
          events: [{
            utteranceId: "answer-letter",
            speakerId: "omar",
            recipientId: "lina",
            timelineId: "main",
            chronologyOrder: 1,
            status: "supported",
            eventKind: "answer",
            linkedQuestionId: "question-outside-batch",
            evidence: evidence("Omar respondió primero.")
          }]
        }).reviewItems,
        { reason: "unmapped-review-reason" }
      ]
    }
  });
  const memory = memoryResult();
  assert.equal(completeDialogue.status, "complete");
  assert.equal(partialDialogue.status, "partial");
  assert.equal(partialDialogue.convertedReviewItemCount, 1);
  assert.equal(partialDialogue.skippedReviewItemCount, 1);

  const batch = aggregateEditorialFindingBatches([
    source("character-dialogue", partialDialogue),
    source("character-memory", memory)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "partial");
  assert.equal(report.status, "partial");
  assert.equal(report.totalFindings, 2);
  assert.ok(report.warnings.some(item => item.sourceId === "character-dialogue"));
  assert.ok(report.sources.find(item => item.sourceId === "character-dialogue")
    .limitations.length > 0);
  assert.ok(report.items.some(item => item.sourceId === "character-memory"));
});
