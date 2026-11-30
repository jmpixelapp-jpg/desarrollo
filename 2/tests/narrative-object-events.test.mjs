import test from "node:test";
import assert from "node:assert/strict";
import {
  validateNarrativeObjectEventBatch,
  NARRATIVE_OBJECT_EVENT_CONTRACT_VERSION
} from "../dist/index.js";

function snapshot(text = "Ana entrega la llave a Luis y ambos salen del salón.") {
  return {
    projectId: "novel-a",
    documentId: "chapter-1",
    revision: 3,
    language: "es",
    text,
    sourceFormat: "txt"
  };
}
function evidence(source, excerpt) {
  const start = source.text.indexOf(excerpt);
  return {
    projectId: source.projectId,
    documentId: source.documentId,
    revision: source.revision,
    start,
    end: start + excerpt.length,
    excerpt
  };
}
function transfer(source, overrides = {}) {
  return {
    eventId: "event-transfer-1",
    objectId: "key-1",
    timelineId: "main",
    chronologyOrder: 2,
    status: "supported",
    eventKind: "transferred",
    fromHolderCharacterId: "ana",
    toHolderCharacterId: "luis",
    evidence: evidence(source, "entrega la llave a Luis"),
    ...overrides
  };
}

test("valida transferencia con ambos extremos y evidencia literal", () => {
  const source = snapshot();
  const result = validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [transfer(source)]
  });
  assert.equal(result.contractVersion, NARRATIVE_OBJECT_EVENT_CONTRACT_VERSION);
  assert.equal(result.supportedCount, 1);
  assert.equal(result.events[0].fromHolderCharacterId, "ana");
  assert.equal(result.events[0].toHolderCharacterId, "luis");
  assert.equal(Object.isFrozen(result.events), true);
});

test("valida movimiento solo con ubicación de origen y destino", () => {
  const source = snapshot();
  const result = validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [{
      eventId: "move-1",
      objectId: "key-1",
      timelineId: "main",
      chronologyOrder: 3,
      status: "supported",
      eventKind: "moved",
      fromLocationId: "room-a",
      toLocationId: "room-b",
      evidence: evidence(source, "ambos salen del salón")
    }]
  });
  assert.equal(result.events.length, 1);
});

test("rechaza transferencias sin ambos poseedores o con el mismo poseedor", () => {
  const source = snapshot();
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [transfer(source, { toHolderCharacterId: undefined })]
  }), /poseedor de origen y destino/u);
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [transfer(source, { toHolderCharacterId: "ana" })]
  }), /distintos/u);
});

test("rechaza movimientos sin ambas ubicaciones", () => {
  const source = snapshot();
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [{
      eventId: "move-1", objectId: "key-1", timelineId: "main",
      chronologyOrder: 1, status: "supported", eventKind: "moved",
      fromLocationId: "room-a",
      evidence: evidence(source, "ambos salen del salón")
    }]
  }), /ubicación de origen y destino/u);
});

test("conserva eventos ambiguos como tales sin elevarlos a soportados", () => {
  const source = snapshot();
  const result = validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [transfer(source, { status: "ambiguous" })]
  });
  assert.equal(result.supportedCount, 0);
  assert.equal(result.ambiguousCount, 1);
  assert.equal(result.events[0].status, "ambiguous");
});

test("rechaza evidencia manipulada, de otra revisión y IDs de evento duplicados", () => {
  const source = snapshot();
  const item = transfer(source);
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [{ ...item, evidence: { ...item.evidence, excerpt: "texto alterado" } }]
  }), /no coincide literalmente/u);
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [{ ...item, evidence: { ...item.evidence, revision: 2 } }]
  }), /otra revisión/u);
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [item, { ...item, objectId: "key-2" }]
  }), /eventId duplicados/u);
});

test("rechaza orden temporal inválido, tipo desconocido y límite excedido", () => {
  const source = snapshot();
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [transfer(source, { chronologyOrder: -1 })]
  }), /chronologyOrder/u);
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: [transfer(source, { eventKind: "stolen" })]
  }), /Tipo de evento/u);
  assert.throws(() => validateNarrativeObjectEventBatch({
    snapshot: source,
    events: new Array(10_001)
  }), /límite/u);
});
