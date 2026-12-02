import test from "node:test";
import assert from "node:assert/strict";

import {
  discoverPronounAntecedentCandidates,
  discoverReviewedDescriptiveReferences,
  discoverVerbatimAssertionRecurrence,
  provideNarrativeAssertionRecurrence,
  provideNarrativeKnowledge,
  reviewNarrativeObjectEventMentions
} from "../../../2/dist/index.js";
import {
  adaptNarrativePronounAntecedents,
  adaptPronounAntecedentReportToEditorialFindings,
  adaptNarrativeDescriptiveReferences,
  adaptNarrativeDescriptiveReferencesToEditorialFindings,
  aggregateEditorialFindingBatches,
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry,
  auditNarrativeObjectEventBatchToEditorialFindings,
  auditCharacterMotivationGoalAlignment,
  adaptCharacterMotivationGoalAlignmentReportToEditorialFindings
} from "../../dist/index.js";

function snapshot(documentId, revision, text, language = "es") {
  return {
    projectId: "project-area-2-3-e2e",
    documentId,
    revision,
    language,
    text,
    sourceFormat: "txt"
  };
}

function evidence(source, excerpt) {
  const start = source.text.indexOf(excerpt);
  assert.notEqual(start, -1, "evidence must occur literally in the source snapshot");
  return {
    projectId: source.projectId,
    documentId: source.documentId,
    revision: source.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}

function approvedLabel(source, label, reviewId) {
  return {
    text: label,
    sourceEvidence: evidence(source, label),
    review: { status: "approved", reviewId, reviewedAt: 1_800_000_000_000 }
  };
}



test("bridges the shared Folder 2 narrative provider into Folder 3 entity recurrence execution", async () => {
  const source = snapshot(
    "chapter-entity-provider",
    13,
    "Mara llegó temprano. Después, Mara volvió."
  );
  const request = {
    requestId: "entity-recurrence-provider-e2e",
    projectId: source.projectId,
    documentIds: [source.documentId],
    operation: "narrative-entity-recurrence",
    options: {
      entityCatalog: [{
        projectId: source.projectId,
        id: "entity-mara",
        kind: "character",
        canonicalName: "Mara",
        aliases: []
      }]
    }
  };
  const envelope = provideNarrativeKnowledge(request, [source]);
  assert.ok(envelope);
  const serializedEnvelope = JSON.parse(JSON.stringify(envelope));
  const executor = createLiteraryOperationExecutor();
  const result = await executor.execute(request, createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: () => [source],
    narrativeProvider: () => serializedEnvelope
  });

  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.equal(result.data.recurrence.processedMentions, 2);
  const mara = result.data.recurrence.recurringEntities.find(item =>
    item.entityId === "entity-mara"
  );
  assert.ok(mara);
  assert.equal(mara.occurrenceCount, 2);
  for (const evidence of mara.evidence) {
    assert.equal(source.text.slice(
      evidence.start,
      evidence.end
    ), evidence.excerpt);
    assert.equal(evidence.documentId, source.documentId);
    assert.equal(evidence.revision, source.revision);
  }
  assert.equal(source.text, "Mara llegó temprano. Después, Mara volvió.");
});

test("bridges the real Folder 2 assertion recurrence producer into the Folder 3 literary executor", async () => {
  const source = snapshot(
    "chapter-assertion-recurrence",
    12,
    "La llave antigua apareció durante la tormenta. La llave antigua apareció durante la tormenta."
  );
  const discovery = discoverVerbatimAssertionRecurrence({ snapshot: source });
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.references.length, 2);
  assert.equal(discovery.references[0].relation, "initial");
  assert.equal(discovery.references[1].relation, "repetition");

  // El JSON roundtrip representa el límite real entre los procesos/áreas.
  const request = {
    requestId: "assertion-recurrence-e2e",
    projectId: source.projectId,
    documentIds: [source.documentId],
    operation: "narrative-assertion-recurrence"
  };
  const narrativeEnvelope = provideNarrativeAssertionRecurrence(request, [source]);
  assert.ok(narrativeEnvelope);
  const serializedNarrative = JSON.parse(JSON.stringify(narrativeEnvelope));
  const executor = createLiteraryOperationExecutor();
  const result = await executor.execute(request, createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: () => [source],
    narrativeProvider: () => serializedNarrative
  });

  assert.equal(result.status, "completed");
  assert.equal(result.data.status, "complete");
  assert.equal(result.data.report.repeatedAssertions.length, 1);
  assert.equal(result.data.report.repeatedAssertions[0].occurrenceCount, 2);
  for (const occurrence of result.data.report.repeatedAssertions[0].occurrences) {
    assert.equal(source.text.slice(
      occurrence.evidence.start,
      occurrence.evidence.end
    ), occurrence.evidence.excerpt);
    assert.equal(occurrence.evidence.documentId, source.documentId);
    assert.equal(occurrence.evidence.revision, source.revision);
  }
  assert.equal(source.text, "La llave antigua apareció durante la tormenta. La llave antigua apareció durante la tormenta.");
});

test("bridges a real single-candidate pronoun result from Folder 2 without confirming identity", () => {
  const source = snapshot("chapter-pronoun", 4, "Ana abrió la puerta. Ella entró en silencio.");
  const discovery = discoverPronounAntecedentCandidates({
    snapshot: source,
    entities: [{ projectId: source.projectId, id: "ana", kind: "character", canonicalName: "Ana" }],
    references: [{
      role: "speaker",
      pronoun: "Ella",
      resolutionStatus: "unresolved",
      evidence: evidence(source, "Ella")
    }]
  });
  const result = adaptNarrativePronounAntecedents({ snapshot: source, discovery });
  assert.equal(discovery.findings[0].value.candidateStatus, "single-candidate");
  assert.equal(result.references[0].candidates[0].entityId, "ana");
  assert.equal(result.references[0].resolutionStatus, "not-confirmed");
  assert.equal(source.text, "Ana abrió la puerta. Ella entró en silencio.");
});

test("bridges real ambiguous pronoun candidates without choosing an antecedent", () => {
  const source = snapshot("chapter-pronoun-ambiguous", 2, "Ana habló con Bruno. Él salió después.");
  const discovery = discoverPronounAntecedentCandidates({
    snapshot: source,
    entities: [
      { projectId: source.projectId, id: "ana", kind: "character", canonicalName: "Ana" },
      { projectId: source.projectId, id: "bruno", kind: "character", canonicalName: "Bruno" }
    ],
    references: [{
      role: "speaker",
      pronoun: "Él",
      resolutionStatus: "unresolved",
      evidence: evidence(source, "Él")
    }]
  });
  const result = adaptNarrativePronounAntecedents({ snapshot: source, discovery });
  assert.equal(discovery.findings[0].status, "ambiguous");
  assert.equal(result.source.ambiguousCount, 1);
  assert.equal(result.references[0].candidates.length, 2);
  assert.equal(result.references[0].resolutionStatus, "not-confirmed");
});

test("bridges a reviewed descriptive profile with its exact historical snapshot", () => {
  const profileSource = snapshot("chapter-profile", 1, "Ana, la heredera, llegó.");
  const target = snapshot("chapter-current", 3, "La heredera volvió.");
  const discovery = discoverReviewedDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [profileSource],
    entities: [{
      projectId: target.projectId, id: "ana", kind: "character",
      canonicalName: "Ana", aliases: []
    }],
    profiles: [{
      entityId: "ana",
      labels: [approvedLabel(profileSource, "la heredera", "review:ana:heir")]
    }]
  });
  const result = adaptNarrativeDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [profileSource],
    discovery
  });
  assert.equal(result.references[0].status, "candidate");
  assert.equal(result.references[0].entityIds[0], "ana");
  assert.equal(result.references[0].candidates[0].profileEvidence.documentId, "chapter-profile");
  assert.equal(result.references[0].evidence.excerpt, "La heredera");
});

test("bridges a shared approved description as ambiguous across character profiles", () => {
  const sourceA = snapshot("profile-ana", 1, "Ana, la viajera, llegó.");
  const sourceB = snapshot("profile-bruno", 2, "Bruno, la viajera, volvió.");
  const target = snapshot("chapter-shared-description", 5, "La viajera cruzó el puente.");
  const discovery = discoverReviewedDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [sourceA, sourceB],
    entities: [
      { projectId: target.projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: [] },
      { projectId: target.projectId, id: "bruno", kind: "character", canonicalName: "Bruno", aliases: [] }
    ],
    profiles: [
      { entityId: "ana", labels: [approvedLabel(sourceA, "la viajera", "review:ana:traveler")] },
      { entityId: "bruno", labels: [approvedLabel(sourceB, "la viajera", "review:bruno:traveler")] }
    ]
  });
  const result = adaptNarrativeDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [sourceA, sourceB],
    discovery
  });
  assert.equal(discovery.findings[0].status, "ambiguous");
  assert.equal(result.source.ambiguousReferences, 1);
  assert.deepEqual(result.references[0].entityIds, ["ana", "bruno"]);
  assert.equal(result.references[0].status, "ambiguous");
});


test("composes the real Folder 2 pronoun producer with the editorial finding adapter after JSON roundtrip", () => {
  const source = snapshot(
    "chapter-pronoun-editorial",
    9,
    "Ana habló con Bruno. Él salió después."
  );
  const discovery = discoverPronounAntecedentCandidates({
    snapshot: source,
    entities: [
      { projectId: source.projectId, id: "ana", kind: "character", canonicalName: "Ana" },
      { projectId: source.projectId, id: "bruno", kind: "character", canonicalName: "Bruno" }
    ],
    references: [{
      role: "speaker",
      pronoun: "Él",
      resolutionStatus: "unresolved",
      evidence: evidence(source, "Él")
    }]
  });
  const serializedDiscovery = JSON.parse(JSON.stringify(discovery));
  const antecedentReport = adaptNarrativePronounAntecedents({
    snapshot: source,
    discovery: serializedDiscovery
  });
  const serializedReport = JSON.parse(JSON.stringify(antecedentReport));
  const editorial = adaptPronounAntecedentReportToEditorialFindings({
    auditId: "audit-pronoun-e2e",
    snapshot: source,
    report: serializedReport
  });

  assert.equal(editorial.convertedAmbiguousCount, 1);
  assert.equal(editorial.findings.length, 1);
  assert.equal(editorial.findings[0].status, "candidate");
  assert.equal(editorial.findings[0].value.category, "ambiguity");
  assert.equal(editorial.findings[0].value.reviewState, "unreviewed");
  assert.equal(editorial.findings[0].evidence.length, 3);
  assert.ok(editorial.findings[0].evidence.every(item =>
    item.projectId === source.projectId &&
    item.documentId === source.documentId &&
    item.revision === source.revision &&
    source.text.slice(item.start, item.end) === item.excerpt
  ));
  assert.equal(source.text, "Ana habló con Bruno. Él salió después.");
});


test("composes reviewed descriptive profiles into editorial findings across JSON boundaries", () => {
  const sourceA = snapshot("profile-ana-editorial", 11, "Ana, la viajera, llegó.");
  const sourceB = snapshot("profile-bruno-editorial", 12, "Bruno, la viajera, volvió.");
  const target = snapshot("chapter-description-editorial", 13, "La viajera cruzó el puente.");
  const discovery = discoverReviewedDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [sourceA, sourceB],
    entities: [
      { projectId: target.projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: [] },
      { projectId: target.projectId, id: "bruno", kind: "character", canonicalName: "Bruno", aliases: [] }
    ],
    profiles: [
      { entityId: "ana", labels: [approvedLabel(sourceA, "la viajera", "review:ana:traveler:e2e")] },
      { entityId: "bruno", labels: [approvedLabel(sourceB, "la viajera", "review:bruno:traveler:e2e")] }
    ]
  });
  const serializedDiscovery = JSON.parse(JSON.stringify(discovery));
  const referenceReport = adaptNarrativeDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [sourceA, sourceB],
    discovery: serializedDiscovery
  });
  const serializedReport = JSON.parse(JSON.stringify(referenceReport));
  const editorial = adaptNarrativeDescriptiveReferencesToEditorialFindings({
    auditId: "audit-descriptive-e2e",
    snapshot: target,
    sourceSnapshots: [sourceA, sourceB],
    report: serializedReport
  });

  assert.equal(editorial.convertedAmbiguousCount, 1);
  assert.equal(editorial.skippedSingleCandidateCount, 0);
  assert.equal(editorial.findings.length, 1);
  assert.equal(editorial.findings[0].status, "candidate");
  assert.equal(editorial.findings[0].value.domain, "continuity");
  assert.equal(editorial.findings[0].value.category, "ambiguity");
  assert.equal(editorial.findings[0].value.reviewState, "unreviewed");
  assert.equal(editorial.findings[0].evidence.length, 1);
  assert.equal(editorial.findings[0].evidence[0].documentId, target.documentId);
  assert.equal(editorial.findings[0].evidence[0].excerpt, "La viajera");
  assert.equal(editorial.findings[0].value.relatedEvidence.length, 2);
  assert.deepEqual(
    editorial.findings[0].value.relatedEvidence.map(item => item.documentId).sort(),
    ["profile-ana-editorial", "profile-bruno-editorial"]
  );
  assert.ok(editorial.findings[0].value.relatedEvidence.every(item =>
    item.relationKind === "approved-profile-source" &&
    [sourceA, sourceB].some(source =>
      source.documentId === item.documentId &&
      source.revision === item.revision &&
      source.text.slice(item.start, item.end) === item.excerpt
    )
  ));
  assert.equal(target.text, "La viajera cruzó el puente.");
  assert.equal(sourceA.text, "Ana, la viajera, llegó.");
  assert.equal(sourceB.text, "Bruno, la viajera, volvió.");
});


test("aggregates real pronoun and descriptive editorial findings without losing partial status or provenance", () => {
  const profileAna = snapshot("profile-ana-batch", 2, "Ana, la viajera, llegó.");
  const profileBruno = snapshot("profile-bruno-batch", 3, "Bruno, la viajera, volvió.");
  const target = snapshot(
    "chapter-editorial-batch",
    14,
    "Ana habló con Bruno. Él vio a la viajera."
  );
  const entities = [
    { projectId: target.projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: [] },
    { projectId: target.projectId, id: "bruno", kind: "character", canonicalName: "Bruno", aliases: [] }
  ];
  const pronounDiscovery = discoverPronounAntecedentCandidates({
    snapshot: target,
    entities,
    references: [{
      role: "speaker",
      pronoun: "Él",
      resolutionStatus: "unresolved",
      evidence: evidence(target, "Él")
    }]
  });
  const pronounReport = adaptNarrativePronounAntecedents({
    snapshot: target,
    discovery: JSON.parse(JSON.stringify(pronounDiscovery))
  });
  const pronounFindings = adaptPronounAntecedentReportToEditorialFindings({
    auditId: "audit-batch-pronouns",
    snapshot: target,
    report: JSON.parse(JSON.stringify(pronounReport))
  });

  const descriptiveDiscovery = discoverReviewedDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [profileAna, profileBruno],
    entities,
    profiles: [
      { entityId: "ana", labels: [approvedLabel(profileAna, "la viajera", "review:ana:batch")] },
      { entityId: "bruno", labels: [approvedLabel(profileBruno, "la viajera", "review:bruno:batch")] }
    ]
  });
  const descriptiveReport = adaptNarrativeDescriptiveReferences({
    snapshot: target,
    sourceSnapshots: [profileAna, profileBruno],
    discovery: JSON.parse(JSON.stringify(descriptiveDiscovery))
  });
  const descriptiveFindings = adaptNarrativeDescriptiveReferencesToEditorialFindings({
    auditId: "audit-batch-descriptions",
    snapshot: target,
    sourceSnapshots: [profileAna, profileBruno],
    report: JSON.parse(JSON.stringify(descriptiveReport))
  });

  const batch = aggregateEditorialFindingBatches(JSON.parse(JSON.stringify([
    { sourceId: "pronoun-antecedents", result: pronounFindings },
    { sourceId: "descriptive-references", result: descriptiveFindings }
  ])));
  assert.equal(batch.status, "complete");
  assert.equal(batch.findings.length, 2);
  assert.deepEqual(batch.sources.map(item => item.sourceId), [
    "pronoun-antecedents", "descriptive-references"
  ]);
  assert.ok(batch.findings.every(item =>
    item.status === "candidate" && item.value.reviewState === "unreviewed"
  ));
  assert.equal(batch.findings[0].evidence[0].excerpt, "Él");
  assert.equal(batch.findings[1].evidence[0].excerpt, "la viajera");
  assert.equal(batch.findings[1].value.relatedEvidence.length, 2);
  assert.equal(target.text, "Ana habló con Bruno. Él vio a la viajera.");
  assert.equal(profileAna.text, "Ana, la viajera, llegó.");
  assert.equal(profileBruno.text, "Bruno, la viajera, volvió.");
});


test("bridges real object mention discovery through explicit review into Folder 3 continuity findings", () => {
  const source = snapshot(
    "chapter-object-event-review",
    21,
    "Ana perdió la llave. Ana usó la llave."
  );
  const request = {
    requestId: "object-event-review-e2e",
    projectId: source.projectId,
    documentIds: [source.documentId],
    operation: "narrative-object-event-mentions",
    options: {
      objectCatalog: [{
        projectId: source.projectId,
        id: "object-key",
        canonicalName: "la llave",
        aliases: ["llave"]
      }],
      objectActionLexicon: [
        { phrase: "perdió", eventKind: "lost" },
        { phrase: "usó", eventKind: "used" }
      ]
    }
  };

  const envelope = provideNarrativeKnowledge(request, [source]);
  assert.ok(envelope);
  const discovery = JSON.parse(JSON.stringify(
    envelope.payload.objectEventMentionDiscovery
  ));
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 2);
  assert.ok(discovery.candidates.every(candidate =>
    candidate.status === "review-required"
  ));

  const reviewed = reviewNarrativeObjectEventMentions({
    snapshot: source,
    discovery,
    decisions: discovery.candidates.map((candidate, index) => ({
      candidateId: candidate.candidateId,
      outcome: "confirmed",
      timelineId: "main",
      chronologyOrder: index + 1
    }))
  });
  assert.equal(reviewed.confirmedCount, 2);
  assert.equal(reviewed.discoveryStatus, "complete");

  // El JSON roundtrip representa el contrato entre la producción/revisión y el consumidor.
  const serializedBatch = JSON.parse(JSON.stringify(reviewed.batch));
  const result = auditNarrativeObjectEventBatchToEditorialFindings({
    requestId: "object-event-audit-e2e",
    auditId: "object-event-editorial-e2e",
    snapshot: source,
    batch: serializedBatch
  });

  assert.equal(result.report.indexedEvents, 2);
  assert.equal(result.report.reviewItems.length, 1);
  assert.equal(result.report.reviewItems[0].reason, "object-used-while-lost");
  assert.equal(result.editorial.findings.length, 1);
  assert.equal(result.editorial.findings[0].status, "candidate");
  assert.equal(result.editorial.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.editorial.findings[0].evidence.length, 2);
  for (const item of result.editorial.findings[0].evidence) {
    assert.equal(item.projectId, source.projectId);
    assert.equal(item.documentId, source.documentId);
    assert.equal(item.revision, source.revision);
    assert.equal(source.text.slice(item.start, item.end), item.excerpt);
  }
  assert.equal(source.text, "Ana perdió la llave. Ana usó la llave.");
});


test("routes explicitly linked motivation-goal audit signals into the editorial batch across JSON boundaries", () => {
  const source = snapshot(
    "chapter-motivation-goal-e2e",
    22,
    "Mara abandonó la búsqueda. Mara sigue buscando la llave."
  );
  const exactEvidence = excerpt => {
    const start = source.text.indexOf(excerpt);
    assert.notEqual(start, -1);
    return {
      projectId: source.projectId, documentId: source.documentId,
      revision: source.revision, start, end: start + excerpt.length, excerpt
    };
  };
  const audit = auditCharacterMotivationGoalAlignment({
    requestId: "motivation-goal-e2e",
    snapshot: source,
    goals: [{
      goalId: "find-key", characterId: "mara", timelineId: "main",
      phase: "pursued", expectation: "unknown", status: "supported",
      chronologyOrder: 2, evidence: exactEvidence("Mara sigue buscando la llave.")
    }],
    motivations: [{
      characterId: "mara", motivationId: "find-key-motivation",
      status: "supported", phase: "abandoned",
      evidence: exactEvidence("Mara abandonó la búsqueda.")
    }],
    links: [{
      characterId: "mara", goalId: "find-key",
      motivationId: "find-key-motivation", status: "supported"
    }]
  });
  assert.equal(audit.checkedLinks, 1);
  assert.equal(audit.signals.length, 1);
  const editorial = adaptCharacterMotivationGoalAlignmentReportToEditorialFindings({
    auditId: "motivation-goal-editorial-e2e",
    snapshot: source,
    report: JSON.parse(JSON.stringify(audit))
  });
  assert.equal(editorial.status, "complete");
  assert.equal(editorial.findings.length, 1);
  assert.equal(editorial.findings[0].status, "candidate");
  assert.equal(editorial.findings[0].value.reviewState, "unreviewed");
  assert.equal(editorial.findings[0].evidence.length, 2);
  const batch = aggregateEditorialFindingBatches(JSON.parse(JSON.stringify([{
    sourceId: "motivation-goal-alignment", result: editorial
  }])));
  assert.equal(batch.status, "complete");
  assert.equal(batch.findings.length, 1);
  assert.equal(batch.sources[0].sourceId, "motivation-goal-alignment");
  assert.ok(batch.findings[0].evidence.every(item =>
    item.projectId === source.projectId &&
    item.documentId === source.documentId &&
    item.revision === source.revision &&
    source.text.slice(item.start, item.end) === item.excerpt
  ));
  assert.equal(source.text, "Mara abandonó la búsqueda. Mara sigue buscando la llave.");
});
