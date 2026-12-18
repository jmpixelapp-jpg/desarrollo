import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNarrativeCharacterActionTimelines,
  queryNarrativeCharacterActions,
  discoverNarrativeActionRelationCandidates,
  discoverNarrativeObjectEventMentions,
  discoverSharedSubjectCandidates,
  projectReviewedNarrativeActionRelationsToGraph,
  reviewNarrativeActionRelationCandidates
} from "../dist/index.js";

const projectId = "novel-character-memory";
const chapterA = {
  projectId, documentId: "chapter-a", revision: 1, language: "es",
  text: "Ana abrió la puerta y sonrió.", sourceFormat: "txt"
};
const chapterB = {
  projectId, documentId: "chapter-b", revision: 2, language: "es",
  text: "Ana abrió la puerta y esperó.", sourceFormat: "txt"
};
const entity = { projectId, id: "ana", kind: "character", canonicalName: "Ana", aliases: [] };
const objects = [{ projectId, id: "door", canonicalName: "la puerta", aliases: [] }];
const actionLexicon = [{ phrase: "abrió", eventKind: "used" }];
const metadata = {
  reviewId: "character-memory-review",
  reviewerId: "reviewer-a",
  reviewedAt: "2026-12-18T10:00:00.000Z"
};

function projection(snapshot) {
  const objectDiscovery = discoverNarrativeObjectEventMentions({
    snapshot, objects, actionLexicon
  });
  const sharedSubjectDiscovery = discoverSharedSubjectCandidates({
    snapshot, entities: [entity]
  });
  const discovery = discoverNarrativeActionRelationCandidates({
    snapshot, objectDiscovery, sharedSubjectDiscovery
  });
  const review = reviewNarrativeActionRelationCandidates({
    snapshot,
    discovery,
    decisions: [{ candidateId: discovery.candidates[0].id, outcome: "accept" }]
  });
  return projectReviewedNarrativeActionRelationsToGraph({
    snapshot, ...metadata, review
  });
}

function graphInput(snapshots) {
  const projections = snapshots.map(projection);
  return {
    projectId,
    documentIds: snapshots.map(item => item.documentId),
    documentRevisions: Object.fromEntries(snapshots.map(item => [item.documentId, item.revision])),
    snapshots,
    projections: {
      contractVersion: "1.0.0",
      ...metadata,
      documents: snapshots.map((snapshot, index) => ({
        documentId: snapshot.documentId,
        revision: snapshot.revision,
        projection: projections[index]
      }))
    }
  };
}

test("reúne acciones revisadas del mismo personaje entre capítulos y conserva la procedencia", () => {
  const graph = graphInput([chapterA, chapterB]);
  const aggregated = buildNarrativeCharacterActionTimelines({
    graph,
    assignments: [
      { edgeId: projection(chapterA).edges[0].id, timelineId: "novel-main", chronologyOrder: 10 },
      { edgeId: projection(chapterB).edges[0].id, timelineId: "novel-main", chronologyOrder: 20 }
    ]
  });
  assert.equal(aggregated.projectId, projectId);
  assert.equal(aggregated.documentCount, 2);
  assert.equal(aggregated.acceptedActionCount, 2);
  assert.equal(aggregated.characterCount, 1);
  assert.equal(aggregated.ambiguousOrderCount, 0);
  const timeline = aggregated.timelines[0];
  assert.equal(timeline.characterReferenceId, "ana");
  assert.equal(timeline.entries.length, 2);
  assert.deepEqual(timeline.entries.map(item => item.documentId), ["chapter-a", "chapter-b"]);
  assert.deepEqual(timeline.entries.map(item => item.chronologyStatus), ["ordered", "ordered"]);
  assert.equal(timeline.entries[0].objectReferenceId, "door");
  assert.equal(timeline.entries[0].actionPhrase, "abrió");
  assert.equal(timeline.entries[0].reviewId, metadata.reviewId);
  assert.equal(timeline.entries[0].evidence.action.excerpt, "abrió");
});

test("marca empates cronológicos sin inventar orden entre capítulos", () => {
  const graph = graphInput([chapterA, chapterB]);
  const edgeIds = [projection(chapterA).edges[0].id, projection(chapterB).edges[0].id];
  const result = buildNarrativeCharacterActionTimelines({
    graph,
    assignments: edgeIds.map(edgeId => ({ edgeId, timelineId: "novel-main", chronologyOrder: 10 }))
  });
  assert.equal(result.ambiguousOrderCount, 2);
  assert.deepEqual(result.timelines[0].entries.map(item => item.chronologyStatus), [
    "ambiguous-order", "ambiguous-order"
  ]);
});

test("exige asignación global explícita y única para cada arista aceptada", () => {
  const graph = graphInput([chapterA, chapterB]);
  const ids = [projection(chapterA).edges[0].id, projection(chapterB).edges[0].id];
  assert.throws(() => buildNarrativeCharacterActionTimelines({
    graph, assignments: [{ edgeId: ids[0], timelineId: "novel-main", chronologyOrder: 1 }]
  }), /exactamente una asignación/u);
  assert.throws(() => buildNarrativeCharacterActionTimelines({
    graph, assignments: [
      { edgeId: ids[0], timelineId: "novel-main", chronologyOrder: 1 },
      { edgeId: ids[0], timelineId: "novel-main", chronologyOrder: 2 }
    ]
  }), /dos asignaciones/u);
  assert.throws(() => buildNarrativeCharacterActionTimelines({
    graph, assignments: [
      { edgeId: ids[0], timelineId: "novel-main", chronologyOrder: 1 },
      { edgeId: "not-an-accepted-edge", timelineId: "novel-main", chronologyOrder: 2 }
    ]
  }), /no aceptada/u);
});

test("rechaza identificadores de timeline con espacios exteriores y órdenes negativos", () => {
  const graph = graphInput([chapterA]);
  const edgeId = projection(chapterA).edges[0].id;
  assert.throws(() => buildNarrativeCharacterActionTimelines({
    graph, assignments: [{ edgeId, timelineId: " novel-main ", chronologyOrder: 1 }]
  }), /identificador no vacío/u);
  assert.throws(() => buildNarrativeCharacterActionTimelines({
    graph, assignments: [{ edgeId, timelineId: "novel-main", chronologyOrder: -1 }]
  }), /entero seguro no negativo/u);
});

test("consulta el historial por personaje y objeto y excluye cronología ambigua por defecto", () => {
  const graph = graphInput([chapterA, chapterB]);
  const ids = [projection(chapterA).edges[0].id, projection(chapterB).edges[0].id];
  const memory = buildNarrativeCharacterActionTimelines({
    graph,
    assignments: ids.map(edgeId => ({ edgeId, timelineId: "novel-main", chronologyOrder: 10 }))
  });
  const safe = queryNarrativeCharacterActions(memory, {
    characterReferenceId: "ana",
    objectReferenceId: "door"
  });
  assert.equal(safe.matchedCount, 0);
  assert.equal(safe.excludedAmbiguousOrderCount, 2);
  const inclusive = queryNarrativeCharacterActions(memory, {
    characterReferenceId: "ana",
    timelineId: "novel-main",
    objectReferenceId: "door",
    includeAmbiguousOrder: true,
    limit: 1
  });
  assert.equal(inclusive.matchedCount, 2);
  assert.equal(inclusive.returnedCount, 1);
  assert.equal(inclusive.omittedByLimit, 1);
  assert.equal(inclusive.entries[0].chronologyStatus, "ambiguous-order");
});

test("valida filtros de consulta y limita resultados", () => {
  const graph = graphInput([chapterA]);
  const edgeId = projection(chapterA).edges[0].id;
  const memory = buildNarrativeCharacterActionTimelines({
    graph,
    assignments: [{ edgeId, timelineId: "novel-main", chronologyOrder: 1 }]
  });
  assert.throws(() => queryNarrativeCharacterActions(memory, {
    characterReferenceId: "ana", eventKinds: ["not-a-kind"]
  }), /eventKinds/u);
  assert.throws(() => queryNarrativeCharacterActions(memory, {
    characterReferenceId: "ana", limit: 0
  }), /limit/u);
  assert.throws(() => queryNarrativeCharacterActions(memory, {
    characterReferenceId: " ana "
  }), /identificador no vacío/u);
});

test("rechaza resultados de memoria con contrato o referencias internas alteradas", () => {
  const graph = graphInput([chapterA]);
  const edgeId = projection(chapterA).edges[0].id;
  const memory = buildNarrativeCharacterActionTimelines({
    graph,
    assignments: [{ edgeId, timelineId: "novel-main", chronologyOrder: 1 }]
  });
  assert.throws(() => queryNarrativeCharacterActions({
    ...memory, contractVersion: "9.9.9"
  }, { characterReferenceId: "ana" }), /resultado válido/u);
  const corrupted = {
    ...memory,
    timelines: [{
      ...memory.timelines[0],
      entries: [{
        ...memory.timelines[0].entries[0],
        characterReferenceId: "another-person"
      }]
    }]
  };
  assert.throws(() => queryNarrativeCharacterActions(corrupted, {
    characterReferenceId: "ana"
  }), /entrada de acción inconsistente/u);
});

test("valida y limita toda la memoria aunque la consulta apunte a otro personaje", () => {
  const graph = graphInput([chapterA]);
  const edgeId = projection(chapterA).edges[0].id;
  const memory = buildNarrativeCharacterActionTimelines({
    graph,
    assignments: [{ edgeId, timelineId: "novel-main", chronologyOrder: 1 }]
  });
  const original = memory.timelines[0].entries[0];
  const unrelatedCorruption = {
    ...memory,
    timelines: [{
      characterReferenceId: "otro-personaje",
      timelineId: "otra-linea",
      entries: [{ ...original, characterReferenceId: "otro-personaje", timelineId: "otra-linea", eventKind: "invented" }]
    }]
  };
  assert.throws(() => queryNarrativeCharacterActions(unrelatedCorruption, {
    characterReferenceId: "ana"
  }), /entrada de acción inconsistente/u);
  const oversized = {
    ...memory,
    timelines: [{
      ...memory.timelines[0],
      entries: Array.from({ length: 5001 }, (_, index) => ({
        ...original, edgeId: "edge-" + index
      }))
    }]
  };
  assert.throws(() => queryNarrativeCharacterActions(oversized, {
    characterReferenceId: "ana"
  }), /límite de 5000/u);
});
