import test from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { IndexedDbProjectStore } from "../dist/motor-literario.js";

const DATABASE_NAME = "motor-literario-local";
const key = {
  projectId: "neural-memory-project",
  narrativeId: "novel-1",
  modelVersion: "narrative-neural-sequence-v1",
  language: "es",
  variant: "es-ES"
};
function record(generation, chaptersSeen = generation) {
  return {
    ...key, generation, hiddenState: [0.125, -0.25, 0.5],
    processedChunks: generation * 3, chaptersSeen, updatedAt: generation * 100
  };
}
function openDatabase(version) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, version);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir la base de prueba."));
    request.onblocked = () => reject(new Error("La apertura de la base de prueba quedó bloqueada."));
  });
}
function deleteDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("No se pudo limpiar IndexedDB."));
    request.onblocked = () => reject(new Error("La limpieza de IndexedDB quedó bloqueada."));
  });
}

test("la migración 27→28 crea memoria neuronal durable y conserva su estado al reabrir", async () => {
  globalThis.indexedDB = new IDBFactory();
  await deleteDatabase();
  const legacy = await openDatabase(27);
  legacy.close();
  const store = new IndexedDbProjectStore();
  try {
    await store.saveNarrativeNeuralSequenceMemoryIfUnchanged(record(1));
    assert.deepEqual(await store.loadNarrativeNeuralSequenceMemory(key), record(1));
    await store.close();

    const reopened = new IndexedDbProjectStore();
    try {
      assert.deepEqual(await reopened.loadNarrativeNeuralSequenceMemory(key), record(1));
      const db = await openDatabase(28);
      try {
        assert.equal(db.version, 28);
        assert.ok(db.objectStoreNames.contains("narrative-neural-sequence-memory"));
        assert.deepEqual(
          Array.from(db.transaction("narrative-neural-sequence-memory")
            .objectStore("narrative-neural-sequence-memory").indexNames),
          ["by-project", "by-project-narrative"]
        );
      } finally {
        db.close();
      }
    } finally {
      await reopened.close();
    }
  } finally {
    await store.close();
    await deleteDatabase();
  }
});

test("dos instancias aplican CAS por generación y aíslan obra, idioma y variante", async () => {
  globalThis.indexedDB = new IDBFactory();
  await deleteDatabase();
  const first = new IndexedDbProjectStore();
  const second = new IndexedDbProjectStore();
  try {
    await first.saveNarrativeNeuralSequenceMemoryIfUnchanged(record(1));
    const stale = await second.loadNarrativeNeuralSequenceMemory(key);
    assert.deepEqual(stale, record(1));

    await first.saveNarrativeNeuralSequenceMemoryIfUnchanged(record(2), 1);
    await assert.rejects(
      second.saveNarrativeNeuralSequenceMemoryIfUnchanged(record(2, 9), 1),
      /Conflicto CAS/u
    );
    assert.deepEqual(await second.loadNarrativeNeuralSequenceMemory(key), record(2));

    const otherVariant = { ...key, variant: "es-MX" };
    assert.equal(await second.loadNarrativeNeuralSequenceMemory(otherVariant), undefined);
    await second.deleteNarrativeNeuralSequenceMemoryIfUnchanged(key, 2);
    assert.equal(await first.loadNarrativeNeuralSequenceMemory(key), undefined);
    await assert.rejects(
      first.deleteNarrativeNeuralSequenceMemoryIfUnchanged(key, 2),
      /Conflicto CAS/u
    );
  } finally {
    await first.close();
    await second.close();
    await deleteDatabase();
  }
});

test("rechaza vectores corruptos, generaciones incorrectas y claves incompletas", async () => {
  globalThis.indexedDB = new IDBFactory();
  await deleteDatabase();
  const store = new IndexedDbProjectStore();
  try {
    await assert.rejects(
      store.saveNarrativeNeuralSequenceMemoryIfUnchanged({ ...record(1), hiddenState: [0, Number.NaN] }),
      /malformado/u
    );
    await assert.rejects(
      store.saveNarrativeNeuralSequenceMemoryIfUnchanged(record(3)),
      /avanzar exactamente una unidad/u
    );
    await assert.rejects(
      store.loadNarrativeNeuralSequenceMemory({ ...key, variant: " " }),
      /Clave de memoria neuronal/u
    );
  } finally {
    await store.close();
    await deleteDatabase();
  }
});
