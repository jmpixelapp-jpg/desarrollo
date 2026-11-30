import test from "node:test";
import assert from "node:assert/strict";
import {
  auditCharacterActionsAgainstMotivations,
  auditCharacterConsequencePropagation,
  adaptCharacterActionReportToEditorialFindings,
  adaptCharacterConsequenceReportToEditorialFindings,
  aggregateEditorialFindingBatches,
  createPrioritizedEditorialReport
} from "../dist/index.js";

const text = "Ana entregó el mapa al enemigo. La ciudad quedó aislada.";
const snapshot = {
  projectId: "action-consequence-project",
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
    projectId: snapshot.projectId,
    documentId: snapshot.documentId,
    revision: snapshot.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}
function actionSource() {
  const report = auditCharacterActionsAgainstMotivations({
    requestId: "action-audit-14",
    snapshot,
    references: [{
      characterId: "ana",
      actionId: "give-map",
      motivationId: "protect-city",
      status: "supported",
      motivationRelation: "conflicts",
      evidence: evidence("Ana entregó el mapa al enemigo.")
    }]
  });
  return adaptCharacterActionReportToEditorialFindings({
    auditId: "action-adapter-14", snapshot, report
  });
}
function consequenceSource() {
  const report = auditCharacterConsequencePropagation({
    requestId: "consequence-audit-14",
    snapshot,
    impacts: [{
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
    }]
  });
  return adaptCharacterConsequenceReportToEditorialFindings({
    auditId: "consequence-adapter-14", snapshot, report
  });
}
function source(sourceId, result) {
  return {
    sourceId,
    result: {
      status: result.status,
      findings: result.findings,
      warnings: result.skippedReviewItemCount || result.skippedSignalCount
        ? ["La fuente omitió señales no convertibles."] : [],
      omissions: [],
      limitations: result.limitations
    }
  };
}

test("integra auditorías de acción y propagación de consecuencias en un informe editorial", () => {
  const action = actionSource();
  const consequence = consequenceSource();
  assert.equal(action.convertedReviewItemCount, 1);
  assert.equal(consequence.convertedSignalCount, 1);

  const batch = aggregateEditorialFindingBatches([
    source("character-action", action),
    source("character-consequence", consequence)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "complete");
  assert.equal(report.status, "complete");
  assert.equal(report.totalFindings, 2);
  assert.deepEqual(report.sources.map(item => item.sourceId), [
    "character-action", "character-consequence"
  ]);
  assert.deepEqual(report.items.map(item => item.sourceId).sort(), [
    "character-action", "character-consequence"
  ]);
  const actionItem = report.items.find(item => item.sourceId === "character-action");
  const consequenceItem = report.items.find(item => item.sourceId === "character-consequence");
  assert.equal(actionItem.evidenceStatus, "candidate");
  assert.equal(actionItem.reviewState, "unreviewed");
  assert.equal(actionItem.evidence[0].excerpt, "Ana entregó el mapa al enemigo.");
  assert.equal(consequenceItem.evidenceStatus, "candidate");
  assert.equal(consequenceItem.reviewState, "unreviewed");
  assert.equal(consequenceItem.evidence[0].excerpt, "La ciudad quedó aislada.");
  assert.equal(report.confidence.status, "not-calibrated");
  assert.ok(report.sources.every(item => item.limitations.length > 0));
});
