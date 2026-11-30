import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterActionReportToEditorialFindings,
  adaptCharacterKnowledgeReportToEditorialFindings,
  aggregateEditorialFindingBatches
} from "../dist/index.js";

const text = "Ana entrega el mapa al enemigo. Mara utilizó la clave. Mara oyó el rumor.";
const snapshot = {
  projectId: "character-batch-project",
  documentId: "chapter-4",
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

test("aggregates action and knowledge findings while preserving each adapter's limitations", () => {
  const actionResult = adaptCharacterActionReportToEditorialFindings({
    auditId: "action-audit-12",
    snapshot,
    report: {
      indexedActions: 1,
      indexedCharacters: 1,
      excludedAmbiguousActions: 0,
      reviewItems: [{
        characterId: "ana",
        actionId: "give-map",
        motivationId: "protect-city",
        motivationRelation: "conflicts",
        reason: "action-conflicts-with-motivation",
        evidence: evidence("Ana entrega el mapa al enemigo.")
      }],
      limitations: ["Las motivaciones proceden de anotaciones previas."]
    }
  });
  const knowledgeResult = adaptCharacterKnowledgeReportToEditorialFindings({
    auditId: "knowledge-audit-12",
    snapshot,
    report: {
      indexedEvents: 2,
      indexedCharacters: 1,
      indexedKnowledgeItems: 1,
      excludedAmbiguousEvents: 0,
      reviewItems: [{
        characterId: "mara",
        knowledgeId: "secret-code",
        timelineId: "main",
        eventId: "knowledge-use-2",
        eventKind: "used",
        epistemicKind: "rumor",
        reason: "relied-on-rumor",
        evidence: evidence("Mara utilizó la clave.")
      }],
      limitations: ["La etiqueta rumor no confirma creencia ni verdad."]
    }
  });

  const batch = aggregateEditorialFindingBatches(JSON.parse(JSON.stringify([
    {
      sourceId: "character-actions",
      result: {
        status: "complete",
        findings: actionResult.findings,
        warnings: actionResult.skippedReviewItemCount
          ? [`Se omitieron ${actionResult.skippedReviewItemCount} elementos no convertibles.`]
          : [],
        omissions: [],
        limitations: actionResult.limitations
      }
    },
    {
      sourceId: "character-knowledge",
      result: {
        status: "complete",
        findings: knowledgeResult.findings,
        warnings: knowledgeResult.skippedReviewItemCount
          ? [`Se omitieron ${knowledgeResult.skippedReviewItemCount} elementos no convertibles.`]
          : [],
        omissions: [],
        limitations: knowledgeResult.limitations
      }
    }
  ])));

  assert.equal(batch.status, "complete");
  assert.equal(batch.findings.length, 2);
  assert.deepEqual(batch.sources.map(source => source.sourceId), [
    "character-actions", "character-knowledge"
  ]);
  assert.deepEqual(batch.sources.map(source => source.limitations), [
    actionResult.limitations,
    knowledgeResult.limitations
  ]);
  assert.ok(batch.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
  assert.equal(batch.findings[0].evidence[0].excerpt, "Ana entrega el mapa al enemigo.");
  assert.equal(batch.findings[1].evidence[0].excerpt, "Mara utilizó la clave.");
  assert.ok(Object.isFrozen(batch.sources[0].limitations));
  assert.equal(snapshot.text, text);
});

test("retains skipped-item warnings separately from adapter limitations", () => {
  const result = adaptCharacterActionReportToEditorialFindings({
    auditId: "action-audit-skips",
    snapshot,
    report: {
      indexedActions: 1,
      indexedCharacters: 1,
      excludedAmbiguousActions: 0,
      reviewItems: [{
        characterId: "ana",
        actionId: "bad-row",
        motivationRelation: "unknown",
        reason: "not-a-known-reason",
        evidence: evidence("Ana entrega el mapa al enemigo.")
      }],
      limitations: ["El análisis no infiere motivaciones."]
    }
  });
  const batch = aggregateEditorialFindingBatches([{
    sourceId: "character-actions",
    result: {
      status: "complete",
      findings: result.findings,
      warnings: [`Elementos no convertidos: ${result.skippedReviewItemCount}.`],
      omissions: [],
      limitations: result.limitations
    }
  }]);
  assert.equal(batch.findings.length, 0);
  assert.equal(batch.warnings[0].message, "Elementos no convertidos: 1.");
  assert.match(batch.sources[0].limitations[1], /no infiere motivaciones/u);
});
