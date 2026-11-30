import test from "node:test";
import assert from "node:assert/strict";
import {
  runNarrativeActionRelationGraphHistoryStoragePortConformance
} from "./helpers/narrative-action-relation-graph-history-storage-port-conformance.mjs";

function createMemoryBackend({ compareTokens = true } = {}) {
  const records = new Map();
  let tokenSequence = 0;

  return {
    createClient() {
      return {
        async read(projectId) {
          const record = records.get(projectId);
          if (!record) return { status: "not-found", versionToken: null };
          return {
            status: "found",
            versionToken: record.versionToken,
            state: JSON.parse(JSON.stringify(record.state))
          };
        },

        async compareAndSwap(input) {
          assert.equal(input.contractVersion, "1.0.0");
          assert.equal(typeof input.projectId, "string");

          const current = records.get(input.projectId);
          const currentToken = current?.versionToken ?? null;
          if (compareTokens && input.expectedVersionToken !== currentToken) {
            return { status: "conflict" };
          }

          if (!input.nextState || input.nextState.projectId !== input.projectId) {
            throw new Error("El estado no pertenece a la clave de proyecto solicitada.");
          }

          const token = "host-revision-" + (++tokenSequence);
          records.set(input.projectId, {
            versionToken: token,
            state: JSON.parse(JSON.stringify(input.nextState))
          });
          return { status: "committed", versionToken: token };
        }
      };
    }
  };
}

test("the reusable host conformance suite accepts an atomic multi-client store", async () => {
  const backend = createMemoryBackend();
  const report = await runNarrativeActionRelationGraphHistoryStoragePortConformance({
    createClient: () => backend.createClient(),
    projectIdPrefix: "conformance-valid"
  });

  assert.equal(report.contractVersion, "1.0.0");
  assert.equal(report.passed, 8);
  assert.deepEqual(report.checks, [
    "isolated-project-initial-read",
    "atomic-create-and-complete-state-readback",
    "independent-client-readback",
    "project-isolation",
    "version-token-rotation",
    "stale-token-rejected-without-write",
    "simultaneous-cas-single-winner",
    "cross-project-state-rejected"
  ]);
});

test("the reusable host conformance suite rejects a store that ignores stale tokens", async () => {
  const backend = createMemoryBackend({ compareTokens: false });
  await assert.rejects(
    runNarrativeActionRelationGraphHistoryStoragePortConformance({
      createClient: () => backend.createClient(),
      projectIdPrefix: "conformance-broken-cas"
    }),
    /CAS con token obsoleto devolvió status inesperado/u
  );
});

test("the reusable host conformance suite rejects clients backed by different stores", async () => {
  await assert.rejects(
    runNarrativeActionRelationGraphHistoryStoragePortConformance({
      createClient: () => createMemoryBackend().createClient(),
      projectIdPrefix: "conformance-not-shared"
    }),
    /lectura desde cliente independiente devolvió status inesperado/u
  );
});
