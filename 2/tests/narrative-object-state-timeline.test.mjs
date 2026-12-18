import test from "node:test";
import assert from "node:assert/strict";
import {
  buildNarrativeObjectStateTimelines,
  queryNarrativeObjectState,
  NARRATIVE_OBJECT_STATE_TIMELINE_CONTRACT_VERSION
} from "../dist/index.js";

function snapshot(documentId, text, revision = 1) {
  return { projectId: "novel-a", documentId, revision, language: "es", text, sourceFormat: "txt" };
}
function event(source, overrides = {}) {
  const excerpt = overrides.excerpt ?? source.text;
  const start = source.text.indexOf(excerpt);
  return {
    eventId: "event-1",
    objectId: "key-1",
    timelineId: "main",
    chronologyOrder: 1,
    status: "supported",
    eventKind: "introduced",
    evidence: {
      projectId: source.projectId,
      documentId: source.documentId,
      revision: source.revision,
      start,
      end: start + excerpt.length,
      excerpt
    },
    ...overrides
  };
}

test("reconstruye cambios explícitos de poseedor y ubicación entre capítulos", () => {
  const chapter1 = snapshot("chapter-1", "Ana encuentra la llave en la cocina.");
  const chapter2 = snapshot("chapter-2", "Ana entrega la llave a Luis.");
  const chapter3 = snapshot("chapter-3", "Luis lleva la llave al archivo.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [
      { snapshot: chapter1, events: [event(chapter1, {
        eventId: "introduced-key", chronologyOrder: 1, holderCharacterId: "ana", locationId: "kitchen"
      })] },
      { snapshot: chapter2, events: [event(chapter2, {
        eventId: "transfer-key", chronologyOrder: 2, eventKind: "transferred",
        fromHolderCharacterId: "ana", toHolderCharacterId: "luis"
      })] },
      { snapshot: chapter3, events: [event(chapter3, {
        eventId: "move-key", chronologyOrder: 3, eventKind: "moved",
        fromLocationId: "kitchen", toLocationId: "archive"
      })] }
    ]
  });
  assert.equal(result.contractVersion, NARRATIVE_OBJECT_STATE_TIMELINE_CONTRACT_VERSION);
  assert.equal(result.documentCount, 3);
  assert.equal(result.eventCount, 3);
  assert.equal(result.appliedEventCount, 3);
  assert.equal(result.conflictingEventCount, 0);
  const timeline = result.timelines[0];
  assert.equal(timeline.finalState.existence, "present");
  assert.equal(timeline.finalState.holderCharacterId, "luis");
  assert.equal(timeline.finalState.locationId, "archive");
  assert.deepEqual(timeline.events.map(item => item.status), ["applied", "applied", "applied"]);
});

test("no aplica eventos ambiguos ni inventa orden cuando dos eventos comparten chronologyOrder", () => {
  const first = snapshot("chapter-1", "La llave aparece.");
  const second = snapshot("chapter-2", "Alguien mueve la llave.");
  const third = snapshot("chapter-3", "La llave se transfiere.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [
      { snapshot: first, events: [event(first, { eventId: "introduce", chronologyOrder: 1 })] },
      { snapshot: second, events: [event(second, {
        eventId: "ambiguous-move", chronologyOrder: 2, status: "ambiguous",
        eventKind: "moved", fromLocationId: "room-a", toLocationId: "room-b"
      })] },
      { snapshot: third, events: [event(third, {
        eventId: "transfer-a", chronologyOrder: 3, eventKind: "transferred",
        fromHolderCharacterId: "ana", toHolderCharacterId: "luis"
      }), event(third, {
        eventId: "transfer-b", chronologyOrder: 3, eventKind: "transferred",
        fromHolderCharacterId: "luis", toHolderCharacterId: "mara",
        evidence: event(third, { excerpt: "La llave se transfiere." }).evidence
      })] }
    ]
  });
  const timeline = result.timelines[0];
  assert.equal(result.ambiguousEventCount, 1);
  assert.equal(result.conflictingEventCount, 2);
  assert.equal(timeline.events[1].status, "ambiguous");
  assert.equal(timeline.events[2].status, "conflict");
  assert.equal(timeline.events[2].conflicts[0], "same-chronology-order");
  assert.equal(timeline.events[3].status, "conflict");
  assert.equal(timeline.finalState.holderKnown, false);
});

test("señala origen de transferencia/ubicación inconsistente y no altera estado", () => {
  const first = snapshot("chapter-1", "Ana tiene la llave.");
  const second = snapshot("chapter-2", "Luis recibe la llave.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [
      { snapshot: first, events: [event(first, {
        eventId: "introduce", chronologyOrder: 1, holderCharacterId: "ana"
      })] },
      { snapshot: second, events: [event(second, {
        eventId: "bad-transfer", chronologyOrder: 2, eventKind: "transferred",
        fromHolderCharacterId: "mara", toHolderCharacterId: "luis"
      })] }
    ]
  });
  const timeline = result.timelines[0];
  assert.equal(timeline.events[1].status, "conflict");
  assert.equal(timeline.events[1].conflicts[0], "holder-origin-mismatch");
  assert.equal(timeline.finalState.holderCharacterId, "ana");
});

test("rechaza mezcla de proyectos y snapshots duplicados", () => {
  const source = snapshot("chapter-1", "La llave aparece.");
  assert.throws(() => buildNarrativeObjectStateTimelines({
    projectId: "other-project",
    batches: [{ snapshot: source, events: [] }]
  }), /pertenecer al proyecto/u);
  assert.throws(() => buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [{ snapshot: source, events: [] }, { snapshot: source, events: [] }]
  }), /lotes duplicados/u);
});

test("impide resucitar un objeto marcado como destruido", () => {
  const first = snapshot("chapter-1", "La llave aparece.");
  const second = snapshot("chapter-2", "La llave queda destruida.");
  const third = snapshot("chapter-3", "La llave vuelve a aparecer.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [
      { snapshot: first, events: [event(first, { eventId: "introduced", chronologyOrder: 1 })] },
      { snapshot: second, events: [event(second, {
        eventId: "destroyed", chronologyOrder: 2, eventKind: "destroyed"
      })] },
      { snapshot: third, events: [event(third, {
        eventId: "found-after-destruction", chronologyOrder: 3, eventKind: "found"
      })] }
    ]
  });
  const timeline = result.timelines[0];
  assert.equal(timeline.events[1].status, "applied");
  assert.equal(timeline.events[2].status, "conflict");
  assert.equal(timeline.events[2].conflicts[0], "event-after-destruction");
  assert.equal(timeline.finalState.existence, "destroyed");
  assert.equal(result.appliedEventCount, 2);
  assert.equal(result.conflictingEventCount, 1);
});

test("marca atributos afectados por eventos ambiguos y permite resolverlos con evidencia posterior", () => {
  const first = snapshot("chapter-1", "Ana tiene la llave.");
  const second = snapshot("chapter-2", "Quizá Ana entrega la llave a Luis.");
  const third = snapshot("chapter-3", "Luis entrega la llave a Mara.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [
      { snapshot: first, events: [event(first, {
        eventId: "initial-holder", chronologyOrder: 1, holderCharacterId: "ana"
      })] },
      { snapshot: second, events: [event(second, {
        eventId: "uncertain-transfer", chronologyOrder: 2, status: "ambiguous",
        eventKind: "transferred", fromHolderCharacterId: "ana", toHolderCharacterId: "luis"
      })] },
      { snapshot: third, events: [event(third, {
        eventId: "confirmed-transfer", chronologyOrder: 3, eventKind: "transferred",
        fromHolderCharacterId: "luis", toHolderCharacterId: "mara"
      })] }
    ]
  });
  const timeline = result.timelines[0];
  assert.deepEqual(timeline.events[1].after.uncertainFields, ["holder"]);
  assert.equal(timeline.events[1].after.holderCharacterId, "ana");
  assert.equal(timeline.events[2].status, "applied");
  assert.equal(timeline.finalState.holderCharacterId, "mara");
  assert.deepEqual(timeline.finalState.uncertainFields, []);
});

test("una contradicción de transferencia invalida la certeza del poseedor sin borrar el último valor confirmado", () => {
  const first = snapshot("chapter-1", "Ana tiene la llave.");
  const second = snapshot("chapter-2", "Mara entrega la llave a Luis.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [
      { snapshot: first, events: [event(first, {
        eventId: "initial-holder", chronologyOrder: 1, holderCharacterId: "ana"
      })] },
      { snapshot: second, events: [event(second, {
        eventId: "contradictory-transfer", chronologyOrder: 2, eventKind: "transferred",
        fromHolderCharacterId: "mara", toHolderCharacterId: "luis"
      })] }
    ]
  });
  const finalState = result.timelines[0].finalState;
  assert.equal(finalState.holderCharacterId, "ana");
  assert.deepEqual(finalState.uncertainFields, ["holder"]);
});

test("consulta el estado de un objeto y expone explícitamente los campos inciertos", () => {
  const first = snapshot("chapter-1", "Ana tiene la llave.");
  const second = snapshot("chapter-2", "Quizá Ana entrega la llave a Luis.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [
      { snapshot: first, events: [event(first, {
        eventId: "initial-holder", chronologyOrder: 1, holderCharacterId: "ana"
      })] },
      { snapshot: second, events: [event(second, {
        eventId: "uncertain-transfer", chronologyOrder: 2, status: "ambiguous",
        eventKind: "transferred", fromHolderCharacterId: "ana", toHolderCharacterId: "luis"
      })] }
    ]
  });
  const query = queryNarrativeObjectState(result, {
    objectId: "key-1", timelineId: "main", requireCertainFields: ["existence", "holder"]
  });
  assert.equal(query.certainty, "uncertain");
  assert.deepEqual(query.uncertainRequiredFields, ["holder"]);
  assert.equal(query.satisfiesCertaintyRequirement, false);
  assert.equal(query.state.holderCharacterId, "ana");
  assert.equal(query.events.length, 2);
});

test("permite recuperar solo el estado sin eventos y devuelve null si no existe la timeline", () => {
  const source = snapshot("chapter-1", "La llave aparece.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [{ snapshot: source, events: [event(source)] }]
  });
  const query = queryNarrativeObjectState(result, {
    objectId: "key-1", timelineId: "main", includeEvents: false
  });
  assert.equal(query.certainty, "uncertain");
  assert.deepEqual(query.events, []);
  assert.equal(query.satisfiesCertaintyRequirement, true);
  const holderQuery = queryNarrativeObjectState(result, {
    objectId: "key-1", timelineId: "main", requireCertainFields: ["holder"]
  });
  assert.deepEqual(holderQuery.uncertainRequiredFields, ["holder"]);
  assert.equal(holderQuery.satisfiesCertaintyRequirement, false);
  assert.equal(queryNarrativeObjectState(result, {
    objectId: "unknown-object", timelineId: "main"
  }), null);
});

test("valida campos requeridos, identificadores y versión de contrato", () => {
  const source = snapshot("chapter-1", "La llave aparece.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [{ snapshot: source, events: [event(source)] }]
  });
  assert.throws(() => queryNarrativeObjectState(result, {
    objectId: "key-1", timelineId: "main", requireCertainFields: ["holder", "holder"]
  }), /requireCertainFields/u);
  assert.throws(() => queryNarrativeObjectState(result, {
    objectId: " key-1 ", timelineId: "main"
  }), /identificador no vacío/u);
  assert.throws(() => queryNarrativeObjectState({
    ...result, contractVersion: "9.9.9"
  }, { objectId: "key-1", timelineId: "main" }), /resultado válido/u);
});

test("rechaza eventos de timeline manipulados antes de devolver la memoria", () => {
  const source = snapshot("chapter-1", "La llave aparece.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [{ snapshot: source, events: [event(source)] }]
  });
  const corrupted = {
    ...result,
    timelines: [{
      ...result.timelines[0],
      events: [{
        ...result.timelines[0].events[0],
        chronologyOrder: -1
      }]
    }]
  };
  assert.throws(() => queryNarrativeObjectState(corrupted, {
    objectId: "key-1", timelineId: "main"
  }), /evento inconsistente/u);
});

test("rechaza snapshots before/after incoherentes dentro de eventos recuperados", () => {
  const source = snapshot("chapter-1", "La llave aparece.");
  const result = buildNarrativeObjectStateTimelines({
    projectId: "novel-a",
    batches: [{ snapshot: source, events: [event(source)] }]
  });
  const corrupted = {
    ...result,
    timelines: [{
      ...result.timelines[0],
      events: [{
        ...result.timelines[0].events[0],
        after: {
          ...result.timelines[0].events[0].after,
          holderKnown: true,
          holderCharacterId: null
        }
      }]
    }]
  };
  assert.throws(() => queryNarrativeObjectState(corrupted, {
    objectId: "key-1", timelineId: "main"
  }), /estado posterior del evento inválido/u);
});
