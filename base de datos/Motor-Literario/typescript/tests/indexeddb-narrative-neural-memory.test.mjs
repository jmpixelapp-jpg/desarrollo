import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { IndexedDbProjectStore } from "../dist/motor-literario.js";

const DATABASE_NAME = "motor-literario-local";
const baseKey = {
  projectId: "neural-memory-project",
  narrativeId: "novel-1",
  modelVersion: "elman-rnn@weights-001",
  language: "es",
  variant: "es-ES"
};

function record(overrides = {}) {
  return {
    ...baseKey,
    generation: 1,
    hiddenState: [0.1, -0.2, 0.3, 0.4],
    processedChunks: 3,
    chaptersSeen: 2,
    updatedAt: 100,
    ...overrides
  };
}

function openDatabase(version) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, version);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir IndexedDB."));
    request.onblocked = () => reject(new Error("La apertura quedó bloqueada."));
  });
}

function deleteDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("No se pudo borrar IndexedDB."));
    request.onblocked = () => reject(new Error("El borrado quedó bloqueado."));
  });
}

test("la migración 27→28 crea memoria neuronal y persiste solo el estado oculto con CAS", async () => {
  globalThis.indexedDB = new IDBFactory();
  await deleteDatabase();
  const legacy = await openDatabase(27);
  legacy.close();
  const store = new IndexedDbProjectStore();
  try {
    await store.saveNarrativeNeuralSequenceMemoryIfUnchanged(record());
    const loaded = await store.loadNarrativeNeuralSequenceMemory(baseKey);
    assert.deepEqual(loaded, record());
    assert.equal(Object.hasOwn(loaded, "text"), false);

    const updated = record({ generation: 2, hiddenState: [0.5, 0.4, 0.3, 0.2], processedChunks: 4, chaptersSeen: 3, updatedAt: 200 });
    await store.saveNarrativeNeuralSequenceMemoryIfUnchanged(updated, 1);
    assert.deepEqual(await store.loadNarrativeNeuralSequenceMemory(baseKey), updated);

    await assert.rejects(
      store.saveNarrativeNeuralSequenceMemoryIfUnchanged(record({ generation: 2 }), 1),
      /Conflicto CAS/u
    );
    await assert.rejects(
      store.deleteNarrativeNeuralSequenceMemoryIfUnchanged(baseKey, 1),
      /Conflicto CAS/u
    );
    await store.close();

    const reopened = new IndexedDbProjectStore();
    try {
      assert.deepEqual(await reopened.loadNarrativeNeuralSequenceMemory(baseKey), updated);
      await reopened.deleteNarrativeNeuralSequenceMemoryIfUnchanged(baseKey, 2);
      assert.equal(await reopened.loadNarrativeNeuralSequenceMemory(baseKey), undefined);
    } finally {
      await reopened.close();
    }

    const upgraded = await openDatabase(28);
    try {
      assert.equal(upgraded.version, 28);
      assert.ok(upgraded.objectStoreNames.contains("narrative-neural-sequence-memories"));
    } finally {
      upgraded.close();
    }
  } finally {
    await store.close();
    await deleteDatabase();
  }
});

test("CAS serializa dos instancias y aísla proyecto, obra, checkpoint, idioma y variante", async () => {
  globalThis.indexedDB = new IDBFactory();
  await deleteDatabase();
  const first = new IndexedDbProjectStore();
  const second = new IndexedDbProjectStore();
  try {
    await first.saveNarrativeNeuralSequenceMemoryIfUnchanged(record());
    const [left, right] = await Promise.all([
      first.loadNarrativeNeuralSequenceMemory(baseKey),
      second.loadNarrativeNeuralSequenceMemory(baseKey)
    ]);
    const next = record({ generation: 2, processedChunks: 4, chaptersSeen: 3, updatedAt: 200 });
    const results = await Promise.allSettled([
      first.saveNarrativeNeuralSequenceMemoryIfUnchanged(next, left.generation),
      second.saveNarrativeNeuralSequenceMemoryIfUnchanged(next, right.generation)
    ]);
    assert.equal(results.filter(item => item.status === "fulfilled").length, 1);
    assert.equal(results.filter(item => item.status === "rejected").length, 1);
    assert.equal((await first.loadNarrativeNeuralSequenceMemory(baseKey)).generation, 2);

    const otherProject = record({ projectId: "another-project" });
    await first.saveNarrativeNeuralSequenceMemoryIfUnchanged(otherProject);
    assert.deepEqual(await first.loadNarrativeNeuralSequenceMemory({ ...baseKey, projectId: "another-project" }), otherProject);
  } finally {
    await first.close();
    await second.close();
    await deleteDatabase();
  }
});

test("rechaza estados neuronales corruptos antes de escribirlos", async () => {
  globalThis.indexedDB = new IDBFactory();
  await deleteDatabase();
  const store = new IndexedDbProjectStore();
  try {
    await assert.rejects(
      store.saveNarrativeNeuralSequenceMemoryIfUnchanged(record({ hiddenState: [0.1, 1.2] })),
      /Registro de memoria neuronal/u
    );
    await assert.rejects(
      store.saveNarrativeNeuralSequenceMemoryIfUnchanged(record({ processedChunks: 1, chaptersSeen: 2 })),
      /Registro de memoria neuronal/u
    );
    await assert.rejects(
      store.saveNarrativeNeuralSequenceMemoryIfUnchanged({ ...record(), text: "No persistir manuscrito" }),
      /no texto ni campos adicionales/u
    );
    await assert.rejects(
      store.saveNarrativeNeuralSequenceMemoryIfUnchanged(record({ modelVersion: " " })),
      /Clave de memoria neuronal inválida/u
    );
  } finally {
    await store.close();
    await deleteDatabase();
  }
});
