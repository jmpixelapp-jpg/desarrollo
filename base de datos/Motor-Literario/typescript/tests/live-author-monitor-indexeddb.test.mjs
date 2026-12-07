import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { IDBFactory } from "fake-indexeddb";

globalThis.indexedDB = new IDBFactory();
const { IndexedDbProjectStore } = await import("../dist/motor-literario.js");

async function acquireLease(store, projectId, documentId, ownerId = "owner-" + randomUUID(), now = Date.now(), durationMs = 30_000) {
  const lease = await store.acquireLiveAuthorMonitorLease(
    projectId,
    documentId,
    ownerId,
    now,
    durationMs
  );
  assert.ok(lease, "el lease debe quedar adquirido por este propietario");
  return lease;
}

function checkpoint(projectId, documentId, savedAt, overrides = {}) {
  return {
    version: 1,
    projectId,
    documentId,
    sessionId: "session-" + projectId,
    savedAt,
    sessionDurationMs: 100,
    activeDurationMs: 50,
    idleDurationMs: 50,
    lastActivityAgeMs: 20,
    pauseCount: 1,
    acceptedChanges: 1,
    rejectedChanges: 0,
    committedChanges: 1,
    failedChanges: 0,
    insertedCharacters: 5,
    deletedCharacters: 0,
    currentDocumentLength: 5,
    revision: 1,
    sequence: 1,
    resynchronizations: 0,
    lastCommitLatencyMs: 5,
    totalCommitLatencyMs: 5,
    commitLatencies: [5],
    ...overrides
  };
}

test("IndexedDB conserva las unidades typing e IME y la cobertura histórica del checkpoint", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-ime-units-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const complete = checkpoint(projectId, documentId, Date.now(), {
      insertedCharacters: 8,
      deletedCharacters: 3,
      typingInsertedCharacters: 2,
      compositionInsertedCharacters: 3,
      compositionDeletedCharacters: 3,
      activityUnitMetricsComplete: true
    });
    await store.saveLiveAuthorMonitorCheckpoint(complete, lease);
    const loaded = await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId);
    assert.deepEqual(loaded, complete);
    assert.notEqual(loaded, complete);

    const legacy = checkpoint(projectId, documentId, Date.now() + 1, {
      sessionId: "legacy-session-" + projectId
    });
    await store.saveLiveAuthorMonitorCheckpoint(legacy, lease);
    const legacyLoaded = await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId);
    assert.deepEqual(legacyLoaded, legacy,
      "un checkpoint histórico sin contadores de procedencia sigue siendo compatible");
  } finally {
    await store.close();
  }
});

test("IndexedDB persiste, clona, ordena por timestamp y elimina checkpoints del monitor", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const first = checkpoint(projectId, documentId, Date.now());
    await store.saveLiveAuthorMonitorCheckpoint(first, lease);

    const loaded = await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId);
    assert.deepEqual(loaded, first);
    assert.notEqual(loaded, first);
    assert.notEqual(loaded.commitLatencies, first.commitLatencies);

    // La lectura devuelve una copia aislada, no una referencia viva del almacén.
    loaded.commitLatencies[0] = 999;
    const reread = await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId);
    assert.deepEqual(reread.commitLatencies, [5]);

    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(checkpoint(projectId, documentId, first.savedAt - 1), lease),
      /checkpoint anterior/
    );

    const newer = checkpoint(projectId, documentId, Date.now() + 1, {
      sessionDurationMs: 250,
      activeDurationMs: 120,
      idleDurationMs: 130,
      committedChanges: 2,
      acceptedChanges: 2,
      insertedCharacters: 9,
      currentDocumentLength: 9,
      revision: 2,
      sequence: 2,
      lastCommitLatencyMs: 7,
      totalCommitLatencyMs: 12,
      commitLatencies: [5, 7]
    });
    await store.saveLiveAuthorMonitorCheckpoint(newer, lease);
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      newer
    );
    assert.equal(
      await store.loadLiveAuthorMonitorCheckpoint(projectId + "-other", documentId),
      undefined
    );

    // close() no invalida la instancia: su próxima operación vuelve a abrir IndexedDB.
    await store.close();
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      newer
    );

    await store.deleteLiveAuthorMonitorCheckpoint(projectId, documentId);
    assert.equal(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      undefined
    );
  } finally {
    await store.close();
  }
});


test("IndexedDB rechaza ventanas de latencia dispersas antes de persistir el checkpoint", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-sparse-storage-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const sparseLatencies = new Array(1);
    assert.equal(sparseLatencies.length, 1);
    assert.equal(0 in sparseLatencies, false);

    const malformed = checkpoint(projectId, documentId, Date.now(), {
      commitLatencies: sparseLatencies
    });
    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(malformed, lease),
      /commitLatencies\.values/
    );
    assert.equal(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      undefined,
      "un checkpoint rechazado no debe quedar parcialmente persistido"
    );
  } finally {
    await store.close();
  }
});

test("IndexedDB rechaza balances imposibles de pausas, caracteres, commits y latencias", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-metric-balance-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const variants = [
      {
        label: "pauseCount",
        overrides: { pauseCount: 2 },
        expected: /pauseCount\.activity-balance/
      },
      {
        label: "character-balance",
        overrides: { insertedCharacters: 6 },
        expected: /character-balance/
      },
      {
        label: "activity-unit-metrics.partial",
        overrides: { typingInsertedCharacters: 1 },
        expected: /activity-unit-metrics\.partial/
      },
      {
        label: "activity-unit-metrics.missing",
        overrides: { activityUnitMetricsComplete: true },
        expected: /activity-unit-metrics\.missing/
      },
      {
        label: "activity-unit-metrics.values",
        overrides: {
          typingInsertedCharacters: -1,
          compositionInsertedCharacters: 0,
          compositionDeletedCharacters: 0,
          activityUnitMetricsComplete: true
        },
        expected: /activity-unit-metrics\.values/
      },
      {
        label: "activity-unit-metrics.balance",
        overrides: {
          typingInsertedCharacters: 4,
          compositionInsertedCharacters: 2,
          compositionDeletedCharacters: 0,
          activityUnitMetricsComplete: true
        },
        expected: /activity-unit-metrics\.balance/
      },
      {
        label: "activity-unit-metrics.deleted-balance",
        overrides: {
          typingInsertedCharacters: 2,
          compositionInsertedCharacters: 1,
          compositionDeletedCharacters: 1,
          activityUnitMetricsComplete: true
        },
        expected: /activity-unit-metrics\.balance/
      },
      {
        label: "commit-counts",
        overrides: { committedChanges: 0 },
        expected: /commit-counts/
      },
      {
        label: "commitLatencies.last",
        overrides: { lastCommitLatencyMs: 4 },
        expected: /commitLatencies\.last/
      },
      {
        label: "commitLatencies.count",
        overrides: { commitLatencies: [] },
        expected: /commitLatencies\.count/
      }
    ];

    for (const variant of variants) {
      await assert.rejects(
        store.saveLiveAuthorMonitorCheckpoint(
          checkpoint(projectId, documentId, Date.now(), variant.overrides),
          lease
        ),
        variant.expected,
        variant.label + " debe rechazarse antes de persistir"
      );
    }

    assert.equal(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      undefined,
      "ninguna variante inválida debe dejar un checkpoint durable"
    );
  } finally {
    await store.close();
  }
});

test("IndexedDB propaga QuotaExceededError del request y aborta sin reemplazar el checkpoint anterior", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-quota-" + randomUUID();
  const documentId = "chapter-" + randomUUID();
  const lease = await acquireLease(store, projectId, documentId);
  const durable = checkpoint(projectId, documentId, Date.now());
  await store.saveLiveAuthorMonitorCheckpoint(durable, lease);

  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open("motor-literario-local");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const probeTransaction = database.transaction("live-author-monitor-checkpoints", "readonly");
  const storePrototype = Object.getPrototypeOf(
    probeTransaction.objectStore("live-author-monitor-checkpoints")
  );
  probeTransaction.oncomplete = () => undefined;
  probeTransaction.onabort = () => undefined;

  const originalPut = storePrototype.put;
  const quotaError = new Error("simulated quota exhaustion");
  quotaError.name = "QuotaExceededError";
  try {
    storePrototype.put = function(value, ...keys) {
      if (this.name === "live-author-monitor-checkpoints" &&
          value?.projectId === projectId && value?.documentId === documentId) {
        // Emula el error asíncrono del IDBRequest sin introducir escrituras
        // parciales: el handler instalado por el store debe abortar la tx.
        const failedRequest = { error: quotaError, onerror: null };
        Object.defineProperty(failedRequest, "onerror", {
          configurable: true,
          set(handler) {
            queueMicrotask(() => handler.call(failedRequest, new Event("error")));
          }
        });
        return failedRequest;
      }
      return originalPut.call(this, value, ...keys);
    };

    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(
        checkpoint(projectId, documentId, durable.savedAt + 1, {
          sessionDurationMs: 150,
          activeDurationMs: 75,
          idleDurationMs: 75,
          acceptedChanges: 2,
          committedChanges: 2,
          insertedCharacters: 6,
          currentDocumentLength: 6,
          revision: 2,
          sequence: 2,
          totalCommitLatencyMs: 10,
          lastCommitLatencyMs: 5,
          commitLatencies: [5, 5]
        }),
        lease
      ),
      error => error?.name === "QuotaExceededError"
    );
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      durable,
      "el checkpoint anterior debe conservarse si IndexedDB agota la cuota"
    );
  } finally {
    storePrototype.put = originalPut;
    database.close();
    await store.close();
  }
});

test("IndexedDB aborta una transacción tras validar lease sin confirmar un checkpoint parcial", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-abort-" + randomUUID();
  const documentId = "chapter-" + randomUUID();
  const lease = await acquireLease(store, projectId, documentId);
  const durable = checkpoint(projectId, documentId, Date.now());
  await store.saveLiveAuthorMonitorCheckpoint(durable, lease);

  const database = await new Promise((resolve, reject) => {
    const request = indexedDB.open("motor-literario-local");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const probeTransaction = database.transaction("live-author-monitor-checkpoints", "readonly");
  const storePrototype = Object.getPrototypeOf(
    probeTransaction.objectStore("live-author-monitor-checkpoints")
  );
  const originalPut = storePrototype.put;

  try {
    storePrototype.put = function(value, ...keys) {
      const request = originalPut.call(this, value, ...keys);
      if (this.name === "live-author-monitor-checkpoints" &&
          value?.projectId === projectId && value?.documentId === documentId) {
        // Simula cierre/aborto de la tx después de encolar el put y antes del commit.
        this.transaction.abort();
      }
      return request;
    };

    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(
        checkpoint(projectId, documentId, durable.savedAt + 1, {
          sessionDurationMs: 150,
          activeDurationMs: 75,
          idleDurationMs: 75,
          acceptedChanges: 2,
          committedChanges: 2,
          insertedCharacters: 6,
          currentDocumentLength: 6,
          revision: 2,
          sequence: 2,
          totalCommitLatencyMs: 10,
          lastCommitLatencyMs: 5,
          commitLatencies: [5, 5]
        }),
        lease
      ),
      error => error?.name === "AbortError" || /transacción|canceló/i.test(error?.message ?? "")
    );
  } finally {
    storePrototype.put = originalPut;
    database.close();
  }

  try {
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      durable,
      "el aborto debe revertir el put y preservar el checkpoint anterior"
    );
    const recovered = checkpoint(projectId, documentId, durable.savedAt + 2, {
      sessionDurationMs: 200,
      activeDurationMs: 100,
      idleDurationMs: 100,
      acceptedChanges: 2,
      committedChanges: 2,
      insertedCharacters: 6,
      currentDocumentLength: 6,
      revision: 2,
      sequence: 2,
      totalCommitLatencyMs: 10,
      lastCommitLatencyMs: 5,
      commitLatencies: [5, 5]
    });
    await store.saveLiveAuthorMonitorCheckpoint(recovered, lease);
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      recovered,
      "la instancia debe poder persistir normalmente después de una transacción abortada"
    );
  } finally {
    await store.close();
  }
});

test("IndexedDB reabre tras el evento close externo e intacta el checkpoint durable", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-external-close-" + randomUUID();
  const documentId = "chapter-" + randomUUID();
  const lease = await acquireLease(store, projectId, documentId);
  const durable = checkpoint(projectId, documentId, Date.now());
  await store.saveLiveAuthorMonitorCheckpoint(durable, lease);

  try {
    // open() es un método privado de TypeScript, accesible en la clase compilada;
    // se usa aquí para simular la conexión cerrada por el navegador/entorno.
    const connection = await store.open();
    connection.close();
    assert.equal(typeof connection.onclose, "function",
      "el adaptador debe registrar el handler de cierre externo");
    connection.onclose.call(connection, new Event("close"));

    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      durable,
      "la siguiente operación debe crear una conexión nueva y restaurar el checkpoint"
    );
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      durable,
      "la conexión recuperada debe poder reutilizarse"
    );
  } finally {
    await store.close();
  }
});

test("migra IndexedDB v22 a v28 creando stores narrativos, memoria neuronal y checkpoints sin perder documentos", async () => {
  globalThis.indexedDB = new IDBFactory();
  const databaseName = "motor-literario-local";
  const projectId = "monitor-migration-" + randomUUID();
  const documentId = "chapter-" + randomUUID();
  const mappingUrl = new URL("../../MLDB/storage_mapping_v0.4.3.json", import.meta.url);
  const mapping = JSON.parse(await readFile(mappingUrl, "utf8"));
  const existingStores = mapping.runtime.object_stores.filter(
    descriptor => ![
      "live-author-monitor-checkpoints",
      "live-author-monitor-leases",
      "narrative-reference-repair-audits",
      "narrative-reference-repair-pending",
      "narrative-neural-sequence-memories"
    ].includes(descriptor.name)
  );

  const legacyDatabase = await new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 22);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const descriptor of existingStores) {
        const objectStore = db.createObjectStore(descriptor.name, {
          keyPath: descriptor.keyPath
        });
        for (const [indexName, keyPath, unique = false] of descriptor.indexes ?? []) {
          objectStore.createIndex(indexName, keyPath, { unique });
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  const seedTransaction = legacyDatabase.transaction("documents", "readwrite");
  seedTransaction.objectStore("documents").put({
    projectId,
    documentId,
    text: "documento anterior a la migración",
    revision: 0,
    sequence: 0,
    updatedAt: 1
  });
  await new Promise((resolve, reject) => {
    seedTransaction.oncomplete = resolve;
    seedTransaction.onerror = () => reject(seedTransaction.error);
    seedTransaction.onabort = () => reject(seedTransaction.error);
  });
  assert.equal(legacyDatabase.version, 22);
  legacyDatabase.close();

  const store = new IndexedDbProjectStore();
  try {
    const lease = await acquireLease(store, projectId, documentId);
    await store.saveLiveAuthorMonitorCheckpoint(
      checkpoint(projectId, documentId, Date.now()),
      lease
    );
    const restoredCheckpoint = await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId);
    assert.equal(restoredCheckpoint.sequence, 1);
    await store.close();

    const migratedDatabase = await new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      assert.equal(migratedDatabase.version, 28);
      assert.equal(migratedDatabase.objectStoreNames.contains("live-author-monitor-checkpoints"), true);
      assert.equal(migratedDatabase.objectStoreNames.contains("live-author-monitor-leases"), true);
      assert.equal(migratedDatabase.objectStoreNames.contains("narrative-neural-sequence-memories"), true);
      const neuralMemoryStore = migratedDatabase.transaction(
        "narrative-neural-sequence-memories", "readonly"
      ).objectStore("narrative-neural-sequence-memories");
      assert.deepEqual(neuralMemoryStore.keyPath, ["projectId", "narrativeId", "modelVersion", "language", "variant"]);
      for (const storeName of [
        "narrative-reference-repair-audits",
        "narrative-reference-repair-pending"
      ]) {
        assert.equal(migratedDatabase.objectStoreNames.contains(storeName), true);
        const repairStore = migratedDatabase.transaction(storeName, "readonly").objectStore(storeName);
        assert.deepEqual(repairStore.keyPath, ["projectId", "operationId"]);
        assert.equal(repairStore.indexNames.contains("by-project"), true);
      }

      const leaseStore = migratedDatabase.transaction(
        "live-author-monitor-leases",
        "readonly"
      ).objectStore("live-author-monitor-leases");
      assert.deepEqual(leaseStore.keyPath, ["projectId", "documentId"]);
      assert.equal(leaseStore.indexNames.contains("by-project"), true);

      const checkpointStore = migratedDatabase.transaction(
        "live-author-monitor-checkpoints",
        "readonly"
      ).objectStore("live-author-monitor-checkpoints");
      assert.deepEqual(checkpointStore.keyPath, ["projectId", "documentId"]);
      assert.equal(checkpointStore.indexNames.contains("by-project"), true);
      assert.equal(checkpointStore.index("by-project").keyPath, "projectId");

      const document = await new Promise((resolve, reject) => {
        const transaction = migratedDatabase.transaction("documents", "readonly");
        const request = transaction.objectStore("documents").get([projectId, documentId]);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      assert.equal(document.text, "documento anterior a la migración");
      assert.equal(document.revision, 0);
    } finally {
      migratedDatabase.close();
    }
  } finally {
    await store.close();
  }
});


test("rechaza checkpoints atrasados por revisión/secuencia aunque tengan timestamp más reciente", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-order-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const durable = checkpoint(projectId, documentId, Date.now(), {
      sessionDurationMs: 300,
      activeDurationMs: 180,
      idleDurationMs: 120,
      acceptedChanges: 5,
      committedChanges: 5,
      insertedCharacters: 15,
      currentDocumentLength: 20,
      revision: 5,
      sequence: 5,
      totalCommitLatencyMs: 25,
      commitLatencies: [5, 5, 5, 5, 5]
    });
    await store.saveLiveAuthorMonitorCheckpoint(durable, lease);

    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(checkpoint(projectId, documentId, Date.now() + 1, {
        revision: 4,
        sequence: 4,
        acceptedChanges: 99,
        committedChanges: 99
      }), lease),
      /revisión o secuencia durable anterior/
    );

    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(checkpoint(projectId, documentId, Date.now() + 2, {
        sessionId: durable.sessionId,
        sessionDurationMs: 200,
        activeDurationMs: 100,
        idleDurationMs: 100,
        acceptedChanges: 4,
        committedChanges: 4,
        insertedCharacters: 10,
        currentDocumentLength: 15,
        revision: 5,
        sequence: 5,
        totalCommitLatencyMs: 20,
        commitLatencies: [5, 5, 5, 5]
      }), lease),
      /hace retroceder la métrica/
    );

    const preserved = await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId);
    assert.deepEqual(preserved, durable);
  } finally {
    await store.close();
  }
});

test("rechaza retrocesos en composición IME aunque el total aceptado no cambie", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-activity-regression-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const durable = checkpoint(projectId, documentId, Date.now(), {
      acceptedChanges: 5,
      committedChanges: 5,
      typingChanges: 2,
      compositionChanges: 1,
      pasteChanges: 2,
      deletionChanges: 0,
      correctionChanges: 0,
      undoChanges: 0,
      redoChanges: 0,
      otherChanges: 0
    });
    await store.saveLiveAuthorMonitorCheckpoint(durable, lease);
    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint({ ...durable, savedAt: durable.savedAt + 1, compositionChanges: -1 }, lease),
      /activity-counts.values/
    );

    // El total sigue siendo cinco, pero el contador IME no puede retroceder
    // ni reclasificarse como otra categoría en la misma sesión.
    const regressed = checkpoint(projectId, documentId, durable.savedAt + 1, {
      sessionId: durable.sessionId,
      acceptedChanges: 5,
      committedChanges: 5,
      typingChanges: 2,
      compositionChanges: 0,
      pasteChanges: 2,
      deletionChanges: 0,
      correctionChanges: 0,
      undoChanges: 0,
      redoChanges: 0,
      otherChanges: 1
    });
    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(regressed, lease),
      /hace retroceder la métrica compositionChanges/
    );

    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      durable,
      "la clasificación durable anterior debe permanecer intacta"
    );
  } finally {
    await store.close();
  }
});

test("actualiza checkpoints v1 históricos sin desglose preservando su contador other implícito", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-legacy-activity-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const legacy = checkpoint(projectId, documentId, Date.now());
    assert.equal(Object.hasOwn(legacy, "typingChanges"), false);
    assert.equal(Object.hasOwn(legacy, "otherChanges"), false);
    await store.saveLiveAuthorMonitorCheckpoint(legacy, lease);

    const upgraded = checkpoint(projectId, documentId, legacy.savedAt + 1, {
      sessionId: legacy.sessionId,
      sessionDurationMs: 150,
      activeDurationMs: 75,
      idleDurationMs: 75,
      acceptedChanges: 2,
      committedChanges: 2,
      insertedCharacters: 6,
      currentDocumentLength: 6,
      revision: 2,
      sequence: 2,
      totalCommitLatencyMs: 10,
      lastCommitLatencyMs: 5,
      commitLatencies: [5, 5],
      typingChanges: 1,
      pasteChanges: 0,
      deletionChanges: 0,
      correctionChanges: 0,
      undoChanges: 0,
      redoChanges: 0,
      otherChanges: 1
    });
    await store.saveLiveAuthorMonitorCheckpoint(upgraded, lease);
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      upgraded
    );
  } finally {
    await store.close();
  }
});

test("permite iniciar una nueva identidad de sesión en el mismo snapshot durable", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-new-session-" + randomUUID();
  const documentId = "chapter-" + randomUUID();

  try {
    const lease = await acquireLease(store, projectId, documentId);
    const previous = checkpoint(projectId, documentId, Date.now());
    await store.saveLiveAuthorMonitorCheckpoint(previous, lease);

    const nextSession = checkpoint(projectId, documentId, Date.now() + 1, {
      sessionId: "new-session-" + randomUUID(),
      sessionDurationMs: 0,
      activeDurationMs: 0,
      idleDurationMs: 0,
      lastActivityAgeMs: null,
      pauseCount: 0,
      acceptedChanges: 0,
      rejectedChanges: 0,
      committedChanges: 0,
      failedChanges: 0,
      insertedCharacters: 0,
      deletedCharacters: 0,
      resynchronizations: 0,
      lastCommitLatencyMs: 0,
      totalCommitLatencyMs: 0,
      commitLatencies: []
    });
    await store.saveLiveAuthorMonitorCheckpoint(nextSession, lease);
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      nextSession
    );
  } finally {
    await store.close();
  }
});


test("dos pestañas compiten atómicamente y solo una adquiere el lease", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-race-" + randomUUID();
  const documentId = "chapter-" + randomUUID();
  const now = Date.now();

  try {
    const contenders = await Promise.all([
      store.acquireLiveAuthorMonitorLease(projectId, documentId, "tab-a", now, 30_000),
      store.acquireLiveAuthorMonitorLease(projectId, documentId, "tab-b", now, 30_000)
    ]);
    assert.equal(contenders.filter(Boolean).length, 1);
    const winner = contenders.find(Boolean);
    const loser = contenders[0] ? "tab-b" : "tab-a";
    assert.ok(winner);
    assert.equal(winner.fencingToken, 1);

    const lost = await store.acquireLiveAuthorMonitorLease(
      projectId,
      documentId,
      loser,
      now + 1,
      30_000
    );
    assert.equal(lost, undefined);

    const renewed = await store.renewLiveAuthorMonitorLease(winner, now + 2, 30_000);
    assert.ok(renewed);
    assert.equal(renewed.ownerId, winner.ownerId);
    assert.equal(renewed.fencingToken, winner.fencingToken);
    assert.ok(renewed.expiresAt > winner.expiresAt);

    const released = await store.releaseLiveAuthorMonitorLease(renewed, now + 3);
    assert.equal(released, true);
    const next = await store.acquireLiveAuthorMonitorLease(
      projectId,
      documentId,
      loser,
      now + 4,
      30_000
    );
    assert.ok(next);
    assert.equal(next.fencingToken, renewed.fencingToken + 1);
  } finally {
    await store.close();
  }
});

test("los leases de documentos distintos mantienen fencing y escrituras independientes", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-independent-documents-" + randomUUID();
  const documentA = "chapter-a";
  const documentB = "chapter-b";
  const now = Date.now();

  try {
    const [leaseA, leaseB] = await Promise.all([
      acquireLease(store, projectId, documentA, "same-tab-owner", now, 30_000),
      acquireLease(store, projectId, documentB, "same-tab-owner", now, 30_000)
    ]);
    assert.equal(leaseA.fencingToken, 1);
    assert.equal(leaseB.fencingToken, 1);

    const takeoverA = await store.acquireLiveAuthorMonitorLease(
      projectId,
      documentA,
      "replacement-tab",
      leaseA.expiresAt,
      30_000
    );
    assert.ok(takeoverA);
    assert.equal(takeoverA.fencingToken, leaseA.fencingToken + 1);

    const renewedB = await store.renewLiveAuthorMonitorLease(leaseB, now + 1, 30_000);
    assert.ok(renewedB);
    assert.equal(renewedB.ownerId, leaseB.ownerId);
    assert.equal(renewedB.fencingToken, leaseB.fencingToken);
    assert.ok(renewedB.expiresAt > leaseB.expiresAt);

    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(
        checkpoint(projectId, documentA, now + 2, {
          sessionId: "stale-document-a",
          revision: 1,
          sequence: 1
        }),
        leaseA
      ),
      /fencing token/
    );

    const checkpointB = checkpoint(projectId, documentB, now + 3);
    await store.saveLiveAuthorMonitorCheckpoint(checkpointB, leaseB);
    assert.equal(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentA),
      undefined,
      "la transferencia del documento A no puede escribir con el lease antiguo"
    );
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentB),
      checkpointB,
      "el takeover de A no debe afectar la renovación ni la escritura independiente de B"
    );

    assert.equal(await store.releaseLiveAuthorMonitorLease(leaseA, now + 4), false);
    assert.equal(await store.releaseLiveAuthorMonitorLease(leaseB, now + 5), true);
  } finally {
    await store.close();
  }
});

test("el fencing token invalida escrituras del propietario anterior tras expirar el lease", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-fence-" + randomUUID();
  const documentId = "chapter-" + randomUUID();
  const now = Date.now();

  try {
    const firstLease = await acquireLease(store, projectId, documentId, "tab-old", now, 30_000);
    const initial = checkpoint(projectId, documentId, now);
    await store.saveLiveAuthorMonitorCheckpoint(initial, firstLease);

    // Simula el instante exacto de expiración; el segundo propietario obtiene el fence siguiente.
    const takeover = await store.acquireLiveAuthorMonitorLease(
      projectId,
      documentId,
      "tab-new",
      firstLease.expiresAt,
      30_000
    );
    assert.ok(takeover);
    assert.equal(takeover.fencingToken, firstLease.fencingToken + 1);

    await assert.rejects(
      store.saveLiveAuthorMonitorCheckpoint(
        checkpoint(projectId, documentId, Date.now() + 1, {
          sessionId: "stale-session",
          revision: 1,
          sequence: 1
        }),
        firstLease
      ),
      /fencing token/
    );

    const nextCheckpoint = checkpoint(projectId, documentId, Date.now() + 2, {
      sessionId: "fresh-session",
      revision: 1,
      sequence: 1
    });
    await store.saveLiveAuthorMonitorCheckpoint(nextCheckpoint, takeover);
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      nextCheckpoint
    );

    assert.equal(await store.releaseLiveAuthorMonitorLease(firstLease, Date.now()), false);
    assert.equal(await store.releaseLiveAuthorMonitorLease(takeover, Date.now()), true);
  } finally {
    await store.close();
  }
});


test("un snapshot de lease anterior sigue válido mientras el fencing token persista y el lease se haya renovado", async () => {
  const store = new IndexedDbProjectStore();
  const projectId = "live-author-monitor-renewed-lease-" + randomUUID();
  const documentId = "chapter-" + randomUUID();
  const now = Date.now();

  try {
    const originalLease = await acquireLease(
      store,
      projectId,
      documentId,
      "same-tab",
      now,
      30_000
    );
    const renewedLease = await store.renewLiveAuthorMonitorLease(
      originalLease,
      now + 15_000,
      30_000
    );
    assert.ok(renewedLease);
    assert.equal(renewedLease.fencingToken, originalLease.fencingToken);

    // El snapshot original ya expiró según su expiresAt, pero el registro fue
    // renovado por el mismo propietario sin cambiar el fencing token.
    const renewedAgain = await store.renewLiveAuthorMonitorLease(
      originalLease,
      now + 31_000,
      30_000
    );
    assert.ok(renewedAgain);
    assert.equal(renewedAgain.fencingToken, originalLease.fencingToken);

    const currentCheckpoint = checkpoint(projectId, documentId, now + 32_000);
    await store.saveLiveAuthorMonitorCheckpoint(currentCheckpoint, originalLease);
    assert.deepEqual(
      await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      currentCheckpoint
    );
  } finally {
    await store.close();
  }
});

test("rechaza una apertura IndexedDB bloqueada y vuelve a abrir al cerrar la conexión externa", async () => {
  globalThis.indexedDB = new IDBFactory();
  const databaseName = "motor-literario-local";
  const blocker = await new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 23);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const store = new IndexedDbProjectStore();

  try {
    await assert.rejects(
      store.loadLiveAuthorMonitorCheckpoint("blocked-project", "chapter-1"),
      /bloqueada por otra conexión/
    );
    blocker.close();
    await new Promise(resolve => setTimeout(resolve, 0));
    assert.equal(
      await store.loadLiveAuthorMonitorCheckpoint("blocked-project", "chapter-1"),
      undefined,
      "una operación nueva debe abrir IndexedDB cuando desaparezca el bloqueo"
    );
  } finally {
    blocker.close();
    await store.close();
  }
});

test("retención elimina checkpoints vencidos sin lease activo y conserva leases y otros proyectos", async () => {
  globalThis.indexedDB = new IDBFactory();
  const store = new IndexedDbProjectStore();
  const projectId = "monitor-retention-" + randomUUID();
  const otherProjectId = projectId + "-other";
  const now = Date.now();
  const activeDocument = "chapter-active";
  const expiredDocument = "chapter-expired";
  const otherDocument = "chapter-other";
  let activeLease;
  let expiredLease;
  let otherLease;

  try {
    activeLease = await acquireLease(
      store, projectId, activeDocument, "active-owner-" + randomUUID(), now, 30_000
    );
    expiredLease = await acquireLease(
      store, projectId, expiredDocument, "expired-owner-" + randomUUID(), now, 30_000
    );
    otherLease = await acquireLease(
      store, otherProjectId, otherDocument, "other-owner-" + randomUUID(), now, 30_000
    );

    const oldTimestamp = now - 100_000;
    await store.saveLiveAuthorMonitorCheckpoint(
      checkpoint(projectId, activeDocument, oldTimestamp), activeLease
    );
    await store.saveLiveAuthorMonitorCheckpoint(
      checkpoint(projectId, expiredDocument, oldTimestamp), expiredLease
    );
    await store.saveLiveAuthorMonitorCheckpoint(
      checkpoint(otherProjectId, otherDocument, oldTimestamp), otherLease
    );

    // Simula la desaparición del dueño anterior sin borrar el registro de lease.
    // Se mantiene una entrada válida y expirada para proteger la secuencia fencing.
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("motor-literario-local");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction("live-author-monitor-leases", "readwrite");
        const leases = transaction.objectStore("live-author-monitor-leases");
        const request = leases.get([projectId, expiredDocument]);
        let failure;
        request.onsuccess = () => {
          const current = request.result;
          const expiredAt = now - 1;
          if (!current) {
            failure = new Error("No se encontró el lease que debe expirar.");
            try { transaction.abort(); } catch {}
            return;
          }
          leases.put({ ...current, acquiredAt: now - 1_000, expiresAt: expiredAt, updatedAt: expiredAt });
        };
        request.onerror = () => {
          failure = request.error ?? new Error("No se pudo leer el lease.");
          try { transaction.abort(); } catch {}
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(failure ?? transaction.error);
        transaction.onabort = () => reject(failure ?? transaction.error);
      });
    } finally {
      db.close();
    }

    const deleted = await store.cleanupLiveAuthorMonitorCheckpoints(
      projectId, now - 50_000, now
    );
    assert.equal(deleted, 1);
    assert.ok(await store.loadLiveAuthorMonitorCheckpoint(projectId, activeDocument),
      "un lease vigente protege su checkpoint aunque ya sea antiguo");
    assert.equal(await store.loadLiveAuthorMonitorCheckpoint(projectId, expiredDocument), undefined);
    assert.ok(await store.loadLiveAuthorMonitorCheckpoint(otherProjectId, otherDocument),
      "la limpieza queda limitada al proyecto solicitado");

    const nextOwner = await acquireLease(
      store, projectId, expiredDocument, "next-owner-" + randomUUID(), now + 1, 30_000
    );
    assert.equal(nextOwner.fencingToken, expiredLease.fencingToken + 1,
      "el lease expirado se conserva como tombstone y mantiene el fencing monotónico");
  } finally {
    await store.close();
  }
});

test("retención valida límites temporales antes de abrir IndexedDB", async () => {
  const store = new IndexedDbProjectStore();
  await assert.rejects(
    store.cleanupLiveAuthorMonitorCheckpoints("project", -1, 10),
    /límites temporales/
  );
  await assert.rejects(
    store.cleanupLiveAuthorMonitorCheckpoints("project", 11, 10),
    /límites temporales/
  );
  await assert.rejects(
    store.cleanupLiveAuthorMonitorCheckpoints(" ", 0, 10),
    /límites temporales/
  );
  await store.close();
});

test("retención conserva un checkpoint antiguo cuando su lease está malformado", async () => {
  globalThis.indexedDB = new IDBFactory();
  const store = new IndexedDbProjectStore();
  const projectId = "monitor-retention-invalid-lease-" + randomUUID();
  const documentId = "chapter-protected";
  const now = Date.now();
  let lease;
  try {
    lease = await acquireLease(store, projectId, documentId, "owner-" + randomUUID(), now, 30_000);
    await store.saveLiveAuthorMonitorCheckpoint(
      checkpoint(projectId, documentId, now - 100_000), lease
    );
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open("motor-literario-local");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise((resolve, reject) => {
        const transaction = db.transaction("live-author-monitor-leases", "readwrite");
        const leases = transaction.objectStore("live-author-monitor-leases");
        const request = leases.get([projectId, documentId]);
        let failure;
        request.onsuccess = () => {
          if (!request.result) {
            failure = new Error("No se encontró el lease que se debe corromper.");
            try { transaction.abort(); } catch {}
            return;
          }
          leases.put({ ...request.result, ownerId: "" });
        };
        request.onerror = () => {
          failure = request.error ?? new Error("No se pudo leer el lease.");
          try { transaction.abort(); } catch {}
        };
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(failure ?? transaction.error);
        transaction.onabort = () => reject(failure ?? transaction.error);
      });
    } finally {
      db.close();
    }

    assert.equal(await store.cleanupLiveAuthorMonitorCheckpoints(projectId, now - 50_000, now), 0);
    assert.ok(await store.loadLiveAuthorMonitorCheckpoint(projectId, documentId),
      "un lease malformado no se interpreta como permiso para borrar métricas");
  } finally {
    await store.close();
  }
});
