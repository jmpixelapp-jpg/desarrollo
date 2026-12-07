import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildDownloadPlan, validateDatasetMetadata } from "../scripts/download-common-voice-v27.mjs";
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
