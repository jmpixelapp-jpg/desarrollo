import test from "node:test";
import assert from "node:assert/strict";
import {
  provideNarrativeAssertionRecurrence,
  provideNarrativeKnowledge,
  NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION
} from "../dist/index.js";

function snapshot(overrides = {}) {
  return {
    projectId: "project-bridge",
    documentId: "chapter-bridge",
    revision: 8,
    language: "es",
    text: "La llave antigua apareció durante la tormenta. La llave antigua apareció durante la tormenta.",
    sourceFormat: "txt",
    ...overrides
  };
}

function request(overrides = {}) {
  return {
    requestId: "request-bridge",
    projectId: "project-bridge",
    documentIds: ["chapter-bridge"],
    operation: "narrative-assertion-recurrence",
    ...overrides
  };
}

test("provides a versioned narrative envelope from the real assertion recurrence producer", () => {
  const source = snapshot();
  const result = provideNarrativeAssertionRecurrence(request(), [source]);
  assert.equal(result.producerArea, "narrative-knowledge");
  assert.equal(result.contractVersion, NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION);
  assert.equal(result.projectId, source.projectId);
  assert.deepEqual(result.documentIds, [source.documentId]);
  const discovery = result.payload.assertionDiscovery;
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.references.length, 2);
  for (const reference of discovery.references) {
    assert.equal(reference.evidence.projectId, source.projectId);
    assert.equal(reference.evidence.documentId, source.documentId);
    assert.equal(reference.evidence.revision, source.revision);
    assert.equal(source.text.slice(reference.evidence.start, reference.evidence.end), reference.evidence.excerpt);
  }
  assert.equal(source.text, snapshot().text);
});

test("does not produce narrative input for unrelated literary operations", () => {
  assert.equal(provideNarrativeAssertionRecurrence(
    request({ operation: "text-quality" }),
    [snapshot()]
  ), undefined);
});

test("preserves partial producer state when the caller constrains the reference budget", () => {
  const result = provideNarrativeAssertionRecurrence(
    request({ budgets: { maxItems: 1 } }),
    [snapshot()]
  );
  const discovery = result.payload.assertionDiscovery;
  assert.equal(discovery.status, "partial");
  assert.equal(discovery.references.length, 1);
  assert.ok(discovery.warnings.length > 0);
  assert.ok(discovery.omissions.length > 0);
});

test("rejects snapshots that do not match the requested project and document", () => {
  assert.throws(() => provideNarrativeAssertionRecurrence(
    request(),
    [snapshot({ documentId: "other-document" })]
  ), /no coincide/u);
});

test("requires one document for the current single-document literary handler", () => {
  assert.throws(() => provideNarrativeAssertionRecurrence(
    request({ documentIds: ["chapter-bridge", "chapter-other"] }),
    [snapshot(), snapshot({ documentId: "chapter-other" })]
  ), /exactamente un documento/u);
});

test("provides entity mention discovery from an explicit project catalog", () => {
  const source = snapshot({ text: "Mara llegó temprano. Después, Mara volvió." });
  const result = provideNarrativeKnowledge(request({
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
  }), [source]);
  assert.equal(result.producerArea, "narrative-knowledge");
  assert.deepEqual(result.documentIds, [source.documentId]);
  const discovery = result.payload.entityMentionDiscovery;
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.findings.length, 2);
  assert.ok(discovery.findings.every(item => item.value.entityIds.includes("entity-mara")));
  for (const finding of discovery.findings) {
    const evidence = finding.evidence[0];
    assert.equal(source.text.slice(evidence.start, evidence.end), evidence.excerpt);
    assert.equal(evidence.documentId, source.documentId);
    assert.equal(evidence.revision, source.revision);
  }
});

test("rejects entity catalogs from another project and duplicate catalog identities", () => {
  const source = snapshot();
  const entity = {
    projectId: source.projectId,
    id: "entity-mara",
    kind: "character",
    canonicalName: "Mara"
  };
  const makeRequest = catalog => request({
    operation: "narrative-entity-recurrence",
    options: { entityCatalog: catalog }
  });
  assert.throws(() => provideNarrativeKnowledge(makeRequest([
    { ...entity, projectId: "other-project" }
  ]), [source]), /otro proyecto/u);
  assert.throws(() => provideNarrativeKnowledge(makeRequest([
    entity, entity
  ]), [source]), /IDs duplicados/u);
});

test("rejects missing entity catalogs and out-of-range mention budgets", () => {
  const source = snapshot();
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-entity-recurrence"
  }), [source]), /entityCatalog/u);
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-entity-recurrence",
    options: { entityCatalog: [] },
    budgets: { maxItems: 10_001 }
  }), [source]), /Presupuesto desconocido o fuera de límites/u);
});



test("provides review-required object action mentions from explicit object and action catalogs", () => {
  const source = snapshot({ text: "Mara perdió la llave antigua en el jardín." });
  const result = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions",
    options: {
      objectCatalog: [{
        projectId: source.projectId,
        id: "object-key",
        canonicalName: "la llave",
        aliases: ["llave antigua"]
      }],
      objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
    }
  }), [source]);
  const discovery = result.payload.objectEventMentionDiscovery;
  assert.equal(discovery.candidates.length, 1);
  assert.equal(discovery.candidates[0].status, "review-required");
  assert.equal(discovery.candidates[0].objectId, "object-key");
  assert.equal(discovery.candidates[0].eventKind, "lost");
  assert.equal(source.text.slice(
    discovery.candidates[0].evidence.start,
    discovery.candidates[0].evidence.end
  ), discovery.candidates[0].evidence.excerpt);
});

test("rejects object action requests without both explicit catalogs", () => {
  const source = snapshot({ text: "Mara perdió la llave." });
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions",
    options: { objectCatalog: [] }
  }), [source]), /objectActionLexicon/u);
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions",
    options: {
      objectCatalog: [{ projectId: "other", id: "key", canonicalName: "la llave" }],
      objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
    }
  }), [source]), /otro proyecto/u);
});


test("passes explicit context markers to object event discovery through the public provider", () => {
  const source = snapshot({ text: "Mara no perdió la llave antigua." });
  const result = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions",
    options: {
      objectCatalog: [{
        projectId: source.projectId,
        id: "object-key",
        canonicalName: "la llave antigua"
      }],
      objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
      objectEventContextMarkers: [{ phrase: "no", kind: "negation" }]
    }
  }), [source]);
  const candidate = result.payload.objectEventMentionDiscovery.candidates[0];
  assert.equal(candidate.status, "ambiguous");
  assert.deepEqual(candidate.contextFlags, ["negation"]);
});

test("rejects malformed or duplicate object event context markers", () => {
  const source = snapshot({ text: "Mara perdió la llave antigua." });
  const options = {
    objectCatalog: [{
      projectId: source.projectId,
      id: "object-key",
      canonicalName: "la llave antigua"
    }],
    objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  };
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions",
    options: {
      ...options,
      objectEventContextMarkers: [{ phrase: "no", kind: "unknown" }]
    }
  }), [source]), /objectEventContextMarkers/u);
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions",
    options: {
      ...options,
      objectEventContextMarkers: [
        { phrase: "no", kind: "negation" },
        { phrase: "no", kind: "negation" }
      ]
    }
  }), [source]), /duplicados/u);
});


test("provides evidence-aligned agent-action-object candidates through the public provider", () => {
  const source = snapshot({ text: "Mara perdió la llave y sonrió." });
  const result = provideNarrativeKnowledge(request({
    operation: "narrative-action-relations",
    options: {
      entityCatalog: [{
        projectId: source.projectId,
        id: "character-mara",
        kind: "character",
        canonicalName: "Mara",
        aliases: []
      }],
      objectCatalog: [{
        projectId: source.projectId,
        id: "object-key",
        canonicalName: "la llave",
        aliases: []
      }],
      objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
    }
  }), [source]);
  const discovery = result.payload.actionRelationDiscovery;
  assert.equal(discovery.status, "complete");
  assert.equal(discovery.candidates.length, 1);
  const candidate = discovery.candidates[0];
  assert.equal(candidate.kind, "narrative-action-relation");
  assert.equal(candidate.value.agentEntityIds[0], "character-mara");
  assert.equal(candidate.value.objectId, "object-key");
  assert.equal(candidate.value.actionPhrase, "perdió");
  assert.equal(candidate.status, "candidate");
  assert.deepEqual(candidate.evidence.map(item => item.excerpt), [
    "Mara", "perdió", "perdió la llave"
  ]);
});

test("does not provide an agent when the public provider has no explicit character catalog", () => {
  const source = snapshot({ text: "Mara perdió la llave y sonrió." });
  const result = provideNarrativeKnowledge(request({
    operation: "narrative-action-relations",
    options: {
      entityCatalog: [],
      objectCatalog: [{
        projectId: source.projectId,
        id: "object-key",
        canonicalName: "la llave"
      }],
      objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
    }
  }), [source]);
  assert.equal(result.payload.actionRelationDiscovery.candidates.length, 0);
  assert.equal(result.payload.actionRelationDiscovery.unmatchedObjectActionCandidates, 1);
});


test("recalcula el descubrimiento y publica solo los eventos aprobados explícitamente por el proveedor", () => {
  const source = snapshot({ text: "Mara perdió la llave antigua en el jardín." });
  const catalogs = {
    objectCatalog: [{
      projectId: source.projectId, id: "object-key", canonicalName: "la llave antigua", aliases: []
    }],
    objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  };
  const firstPass = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions", options: catalogs
  }), [source]);
  const candidate = firstPass.payload.objectEventMentionDiscovery.candidates[0];
  const reviewed = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-review",
    options: {
      ...catalogs,
      objectEventReviewDecisions: [{
        candidateId: candidate.candidateId, outcome: "confirmed",
        timelineId: "main", chronologyOrder: 12
      }]
    }
  }), [source]);
  assert.equal(reviewed.contractVersion, NARRATIVE_KNOWLEDGE_BRIDGE_CONTRACT_VERSION);
  assert.equal(reviewed.payload.objectEventMentionDiscovery.candidates[0].candidateId, candidate.candidateId);
  const review = reviewed.payload.objectEventReview;
  assert.equal(review.confirmedCount, 1);
  assert.equal(review.batch.events.length, 1);
  assert.equal(review.batch.events[0].status, "supported");
  assert.equal(review.batch.events[0].eventKind, "lost");
  assert.equal(review.batch.events[0].chronologyOrder, 12);
  assert.equal(review.batch.events[0].evidence.excerpt, candidate.evidence.excerpt);
  assert.equal(source.text.slice(review.batch.events[0].evidence.start, review.batch.events[0].evidence.end),
    review.batch.events[0].evidence.excerpt);
});

test("la revisión del proveedor permite una lista vacía y conserva todo como pendiente", () => {
  const source = snapshot({ text: "Mara perdió la llave antigua." });
  const result = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-review",
    options: {
      objectCatalog: [{ projectId: source.projectId, id: "object-key", canonicalName: "la llave antigua" }],
      objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
      objectEventReviewDecisions: []
    }
  }), [source]);
  const review = result.payload.objectEventReview;
  assert.equal(review.batch.events.length, 0);
  assert.equal(review.confirmedCount, 0);
  assert.equal(review.pendingCount, 1);
  assert.equal(review.pendingCandidateIds.length, 1);
});

test("la revisión pública conserva el truncamiento aunque confirme un candidato visible", () => {
  const source = snapshot({ text: "Mara perdió la llave antigua. Luis perdió la llave antigua." });
  const catalogs = {
    objectCatalog: [{ projectId: source.projectId, id: "object-key", canonicalName: "la llave antigua" }],
    objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  };
  const firstPass = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions", options: catalogs, budgets: { maxItems: 1 }
  }), [source]);
  const candidate = firstPass.payload.objectEventMentionDiscovery.candidates[0];
  assert.equal(firstPass.payload.objectEventMentionDiscovery.status, "partial");
  const result = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-review",
    options: {
      ...catalogs,
      objectEventReviewDecisions: [{
        candidateId: candidate.candidateId, outcome: "confirmed",
        timelineId: "main", chronologyOrder: 2
      }]
    },
    budgets: { maxItems: 1 }
  }), [source]);
  const review = result.payload.objectEventReview;
  assert.equal(review.batch.events.length, 1);
  assert.equal(review.discoveryStatus, "partial");
  assert.ok(review.discoveryWarnings.length > 0);
  assert.ok(review.discoveryOmissions.length > 0);
});

test("la revisión pública nunca promueve una propuesta ambigua por negación", () => {
  const source = snapshot({ text: "Mara no perdió la llave antigua." });
  const options = {
    objectCatalog: [{ projectId: source.projectId, id: "object-key", canonicalName: "la llave antigua" }],
    objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    objectEventContextMarkers: [{ phrase: "no", kind: "negation" }]
  };
  const firstPass = provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions", options
  }), [source]);
  const candidate = firstPass.payload.objectEventMentionDiscovery.candidates[0];
  assert.equal(candidate.status, "ambiguous");
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-object-event-review",
    options: {
      ...options,
      objectEventReviewDecisions: [{
        candidateId: candidate.candidateId, outcome: "confirmed",
        timelineId: "main", chronologyOrder: 1
      }]
    }
  }), [source]), /candidato ambiguo/u);
});

test("rechaza decisiones ausentes, campos extra y cronologías malformadas", () => {
  const source = snapshot({ text: "Mara perdió la llave antigua." });
  const options = {
    objectCatalog: [{ projectId: source.projectId, id: "object-key", canonicalName: "la llave antigua" }],
    objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }]
  };
  const makeRequest = objectEventReviewDecisions => request({
    operation: "narrative-object-event-review",
    options: { ...options, objectEventReviewDecisions }
  });
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-object-event-review", options
  }), [source]), /objectEventReviewDecisions/u);
  assert.throws(() => provideNarrativeKnowledge(makeRequest([{
    candidateId: "x", outcome: "confirmed", unexpected: true
  }]), [source]), /campos desconocidos/u);
  assert.throws(() => provideNarrativeKnowledge(makeRequest([{
    candidateId: "x", outcome: "confirmed", timelineId: "main", chronologyOrder: -1
  }]), [source]), /chronologyOrder/u);
  assert.throws(() => provideNarrativeKnowledge(makeRequest([{
    candidateId: "unknown", outcome: "rejected"
  }]), [source]), /desconocido/u);
});


test("deduplicates composed and decomposed context markers with the project Unicode view", () => {
  const source = snapshot({ text: "Mara quizá perdió la llave antigua." });
  const options = {
    objectCatalog: [{
      projectId: source.projectId,
      id: "object-key",
      canonicalName: "la llave antigua"
    }],
    objectActionLexicon: [{ phrase: "perdió", eventKind: "lost" }],
    objectEventContextMarkers: [
      { phrase: "quizá", kind: "modality" },
      { phrase: "quiza\u0301", kind: "modality" }
    ]
  };
  assert.throws(() => provideNarrativeKnowledge(request({
    operation: "narrative-object-event-mentions",
    options
  }), [source]), /duplicados/u);
});

test("context marker keys do not use runtime Unicode normalization APIs", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(
    new URL("../src/literary-narrative-provider.ts", import.meta.url),
    "utf8"
  );
  assert.equal(source.includes(".normalize("), false);
  assert.equal(source.includes(".toLocaleLowerCase("), false);
  assert.ok(source.includes('from "./project-unicode-view.js"'));
});
