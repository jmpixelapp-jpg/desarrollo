import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildDownloadPlan, validateDatasetMetadata, fetchWithTransientRetries } from "../scripts/download-common-voice-v27.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const manifest = JSON.parse(await readFile(new URL("../data/external-training-sources/common-voice-v27-cc0-manifest.json", import.meta.url), "utf8"));
const registry = JSON.parse(await readFile(new URL("../data/external-training-sources/registry.json", import.meta.url), "utf8"));
const catalog = await loadArea2SourceCorpusTargetCatalog();

test("crea un plan de descarga solo con tags exactos verificados y CC0", () => {
  const plan = buildDownloadPlan(["he", "nb-NO", "nn-NO"], manifest, registry, catalog);
  assert.deepEqual(plan.map(item => item.languageTag), ["he", "nb-NO", "nn-NO"]);
  assert.ok(plan.every(item => item.datasetId && item.license === "CC0-1.0" && item.release === "v27.0"));
  assert.equal(new Set(plan.map(item => item.datasetId)).size, 3);
});

test("rechaza tags sin attestation y duplicados", () => {
  assert.throws(() => buildDownloadPlan(["en-US"], manifest, registry, catalog));
  assert.throws(() => buildDownloadPlan(["he", "he"], manifest, registry, catalog));
});

test("verifica metadata pública del proveedor antes de solicitar la descarga", () => {
  const item = buildDownloadPlan(["he"], manifest, registry, catalog)[0];
  assert.equal(validateDatasetMetadata({
    id: item.datasetId,
    locale: "he",
    licenseAbbreviation: "CC0-1.0",
    name: "Common Voice Scripted Speech 27.0 - Hebrew",
    datasetUrl: item.datasetUrl,
    task: "ASR",
    pricing: { isPaid: false }
  }, item), true);
  assert.throws(() => validateDatasetMetadata({
    id: item.datasetId,
    locale: "he",
    licenseAbbreviation: "CC-BY-4.0",
    name: "Common Voice Scripted Speech 27.0 - Hebrew",
    datasetUrl: item.datasetUrl,
    task: "ASR"
  }, item));
});


test("reintenta HTTP 504/503 y continúa cuando el proveedor vuelve a responder", async () => {
  const statuses = [504, 503, 200];
  const delays = [];
  let calls = 0;
  const response = await fetchWithTransientRetries("https://mozilladatacollective.com/api/test", {}, {
    label: "prueba MDC",
    fetchImpl: async () => new Response(statuses[calls++] === 200 ? '{"ok":true}' : "gateway", {
      status: statuses[calls - 1],
      headers: { "content-type": "application/json" }
    }),
    sleep: async milliseconds => { delays.push(milliseconds); }
  });
  assert.equal(response.status, 200);
  assert.equal(calls, 3);
  assert.deepEqual(delays, [500, 1000]);
  assert.deepEqual(await response.json(), { ok: true });
});

test("no reintenta 401, 402, 403 ni 429 y falla rápido", async () => {
  for (const status of [401, 402, 403, 429]) {
    let calls = 0;
    let sleeps = 0;
    const response = await fetchWithTransientRetries("https://mozilladatacollective.com/api/test", {}, {
      fetchImpl: async () => { calls += 1; return new Response("blocked", { status }); },
      sleep: async () => { sleeps += 1; }
    });
    assert.equal(response.status, status);
    assert.equal(calls, 1);
    assert.equal(sleeps, 0);
  }
});

test("reintenta errores transitorios de red con límite de intentos", async () => {
  let calls = 0;
  let sleeps = 0;
  await assert.rejects(fetchWithTransientRetries("https://mozilladatacollective.com/api/test", {}, {
    label: "prueba de red",
    attempts: 3,
    fetchImpl: async () => {
      calls += 1;
      throw new TypeError("fetch failed");
    },
    sleep: async () => { sleeps += 1; }
  }), /prueba de red: fetch failed/u);
  assert.equal(calls, 3);
  assert.equal(sleeps, 2);
});

test("respeta Retry-After sin superar ocho segundos", async () => {
  let calls = 0;
  const delays = [];
  const response = await fetchWithTransientRetries("https://mozilladatacollective.com/api/test", {}, {
    fetchImpl: async () => new Response("busy", {
      status: ++calls === 1 ? 503 : 200,
      headers: calls === 1 ? { "retry-after": "30" } : {}
    }),
    sleep: async milliseconds => { delays.push(milliseconds); }
  });
  assert.equal(response.status, 200);
  assert.deepEqual(delays, [8000]);
});
