import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterGoalDecisionReportToEditorialFindings,
  adaptCharacterMotivationReportToEditorialFindings,
  adaptCharacterNarrativeAgencyReportToEditorialFindings,
  aggregateEditorialFindingBatches,
  createPrioritizedEditorialReport
} from "../dist/index.js";

const text = "Mara protege el archivo. Mara duda de su misión. Mara espera ante la puerta.";
const snapshot = {
  projectId: "character-arc-project", documentId: "chapter-9",
  revision: 8, language: "es", sourceFormat: "txt", text
};
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return {
    projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end: start + excerpt.length, excerpt
  };
}
function source(sourceId, adapted) {
  return {
    sourceId,
    result: {
      status: adapted.status,
      findings: adapted.findings,
      warnings: adapted.skippedTransitionCount || adapted.skippedSignalCount
        ? ["La fuente omitió elementos no convertibles."] : [],
      omissions: [],
      limitations: adapted.limitations
    }
  };
}

test("integra motivaciones, objetivos/decisiones y agencia en el informe editorial común", () => {
  const motivation = adaptCharacterMotivationReportToEditorialFindings({
    auditId: "motivation-arc-8", snapshot,
    report: {
      indexedReferences: 2, indexedCharacters: 1, indexedMotivations: 1,
      excludedAmbiguousReferences: 0,
      transitionsForReview: [{
        characterId: "mara", motivationId: "protect-archive",
        previousPhase: "initial", currentPhase: "changed",
        previousEvidence: evidence("Mara protege el archivo."),
        currentEvidence: evidence("Mara duda de su misión."),
        reviewReason: "motivation-changed"
      }],
      limitations: ["Motivaciones procedentes de anotaciones explícitas."]
    }
  });
  const goals = adaptCharacterGoalDecisionReportToEditorialFindings({
    auditId: "goal-decision-arc-8", snapshot,
    report: {
      signals: [{
        reason: "goal-link-unresolved", characterId: "mara",
        timelineId: "main", itemIds: ["goal-1", "decision-2"],
        evidence: [evidence("Mara protege el archivo.")]
      }],
      limitations: ["Objetivos y decisiones proceden de anotaciones explícitas."]
    }
  });
  const agency = adaptCharacterNarrativeAgencyReportToEditorialFindings({
    auditId: "agency-arc-8", snapshot,
    report: {
      signals: [{
        reason: "expected-character-agency-not-observed",
        characterId: "mara", characterRole: "protagonist",
        timelineId: "main", eventIds: ["event-1"],
        evidence: [evidence("Mara espera ante la puerta.")]
      }],
      limitations: ["Expectativa de agencia anotada por separado."]
    }
  });

  const batch = aggregateEditorialFindingBatches([
    source("character-motivations", motivation),
    source("character-goals-decisions", goals),
    source("character-narrative-agency", agency)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(batch.status, "complete");
  assert.equal(report.status, "complete");
  assert.equal(report.totalFindings, 3);
  assert.deepEqual(report.sources.map(item => item.sourceId), [
    "character-motivations", "character-goals-decisions", "character-narrative-agency"
  ]);
  assert.deepEqual(report.items.map(item => item.sourceId), [
    "character-motivations", "character-goals-decisions", "character-narrative-agency"
  ]);
  assert.ok(report.items.every(item =>
    item.evidenceStatus === "candidate" && item.reviewState === "unreviewed"
  ));
  assert.deepEqual(report.items[0].evidence.map(item => item.excerpt), [
    "Mara protege el archivo.", "Mara duda de su misión."
  ]);
  assert.equal(report.confidence.status, "not-calibrated");
  assert.ok(report.sources.every(item => item.limitations.length > 0));
});

test("propaga una fuente incompleta y sus advertencias sin ocultar las demás fuentes", () => {
  const motivation = adaptCharacterMotivationReportToEditorialFindings({
    auditId: "motivation-partial-8", snapshot,
    report: {
      indexedReferences: 1, indexedCharacters: 1, indexedMotivations: 1,
      excludedAmbiguousReferences: 0,
      transitionsForReview: [{
        characterId: "mara", motivationId: "protect-archive",
        previousPhase: "initial", currentPhase: "changed",
        previousEvidence: evidence("Mara protege el archivo."),
        currentEvidence: evidence("Mara duda de su misión."),
        reviewReason: "unknown-transition"
      }],
      limitations: ["Transición no reconocida por el adaptador."]
    }
  });
  const goals = adaptCharacterGoalDecisionReportToEditorialFindings({
    auditId: "goal-complete-8", snapshot,
    report: { signals: [{
      reason: "goal-link-unresolved", characterId: "mara",
      timelineId: "main", itemIds: ["goal-1"],
      evidence: [evidence("Mara protege el archivo.")]
    }], limitations: ["Fuente completa."] }
  });
  const batch = aggregateEditorialFindingBatches([
    source("character-motivations", motivation),
    source("character-goals-decisions", goals)
  ]);
  const report = createPrioritizedEditorialReport(batch);

  assert.equal(motivation.status, "partial");
  assert.equal(batch.status, "partial");
  assert.equal(report.status, "partial");
  assert.equal(report.totalFindings, 1);
  assert.equal(report.items[0].sourceId, "character-goals-decisions");
  assert.ok(report.warnings.some(item => /no convertibles/u.test(item.message)));
  assert.ok(report.sources.find(item => item.sourceId === "character-motivations")
    .limitations.some(item => /no reconocida/u.test(item)));
});
