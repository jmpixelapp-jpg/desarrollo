import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCharacterActionReportToEditorialFindings,
  adaptCharacterConflictInteractionReportToEditorialFindings,
  adaptCharacterConsequenceReportToEditorialFindings,
  adaptCharacterDevelopmentReportToEditorialFindings,
  adaptCharacterKnowledgeReportToEditorialFindings,
  aggregateEditorialFindingBatches
} from "../dist/index.js";

const text = "Ana entrega el mapa al enemigo. Mara utilizó la clave. Mara oyó el rumor. Mara desafió a Leo. Ana recibió la noticia. Ana teme perder su libertad. Ana acepta su destino.";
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

  const conflictResult = adaptCharacterConflictInteractionReportToEditorialFindings({
    auditId: "conflict-audit-12",
    snapshot,
    report: {
      indexedConflictEvents: 1, indexedInteractions: 1, indexedConflicts: 1,
      indexedCharacters: 2, excludedAmbiguousItems: 0, summaries: [],
      signals: [{
        reason: "interaction-without-explicit-effect",
        conflictId: "siege", timelineId: "main",
        characterIds: ["mara", "leo"], itemIds: ["interaction-1"],
        evidence: [evidence("Mara desafió a Leo.")]
      }],
      limitations: ["La anotación de conflicto no demuestra causalidad."]
    }
  });
  const consequenceResult = adaptCharacterConsequenceReportToEditorialFindings({
    auditId: "consequence-audit-12",
    snapshot,
    report: {
      indexedImpacts: 1, indexedCharacters: 1, indexedChains: 1,
      excludedAmbiguousImpacts: 0, summaries: [], chains: [],
      signals: [{
        reason: "impact-effect-unclassified",
        characterIds: ["ana"], itemIds: ["impact-1"],
        evidence: [evidence("Ana recibió la noticia.")]
      }],
      limitations: ["Las cadenas de impactos proceden de anotaciones previas."]
    }
  });
  const developmentResult = adaptCharacterDevelopmentReportToEditorialFindings({
    auditId: "development-audit-12",
    snapshot,
    report: {
      transitionsForReview: [{
        characterId: "ana", aspectId: "freedom-fear", aspectKind: "fear",
        timelineId: "main", previousEventId: "event-1", currentEventId: "event-2",
        previousEventKind: "introduced", currentEventKind: "changed",
        reason: "character-aspect-changed",
        previousEvidence: evidence("Ana teme perder su libertad."),
        currentEvidence: evidence("Ana acepta su destino.")
      }],
      limitations: ["Los aspectos de personalidad son etiquetas narrativas."]
    }
  });

  const batch = aggregateEditorialFindingBatches(JSON.parse(JSON.stringify([
    {
      sourceId: "character-actions",
      result: {
        status: actionResult.status,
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
        status: knowledgeResult.status,
        findings: knowledgeResult.findings,
        warnings: knowledgeResult.skippedReviewItemCount
          ? [`Se omitieron ${knowledgeResult.skippedReviewItemCount} elementos no convertibles.`]
          : [],
        omissions: [],
        limitations: knowledgeResult.limitations
      }
    },
    {
      sourceId: "character-conflict-interactions",
      result: { status: conflictResult.status, findings: conflictResult.findings,
        warnings: [], omissions: [], limitations: conflictResult.limitations }
    },
    {
      sourceId: "character-consequences",
      result: { status: consequenceResult.status, findings: consequenceResult.findings,
        warnings: [], omissions: [], limitations: consequenceResult.limitations }
    },
    {
      sourceId: "character-development",
      result: { status: developmentResult.status, findings: developmentResult.findings,
        warnings: [], omissions: [], limitations: developmentResult.limitations }
    }
  ])));

  assert.equal(batch.status, "complete");
  assert.equal(batch.findings.length, 5);
  assert.deepEqual(batch.sources.map(source => source.sourceId), [
    "character-actions", "character-knowledge", "character-conflict-interactions",
    "character-consequences", "character-development"
  ]);
  assert.deepEqual(batch.sources.map(source => source.limitations), [
    actionResult.limitations,
    knowledgeResult.limitations,
    conflictResult.limitations,
    consequenceResult.limitations,
    developmentResult.limitations
  ]);
  assert.ok(batch.findings.every(finding =>
    finding.status === "candidate" && finding.value.reviewState === "unreviewed"
  ));
  assert.equal(batch.findings[0].evidence[0].excerpt, "Ana entrega el mapa al enemigo.");
  assert.equal(batch.findings[1].evidence[0].excerpt, "Mara utilizó la clave.");
  assert.equal(batch.findings[2].evidence[0].excerpt, "Mara desafió a Leo.");
  assert.equal(batch.findings[3].evidence[0].excerpt, "Ana recibió la noticia.");
  assert.deepEqual(batch.findings[4].evidence.map(item => item.excerpt), [
    "Ana teme perder su libertad.", "Ana acepta su destino."
  ]);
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
      status: result.status,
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
