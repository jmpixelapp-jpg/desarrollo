import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateGraphemeSegmentationDraftText, verifyGraphemeSegmentationDrafts } from "../scripts/verify-grapheme-segmentation-drafts.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DRAFT = resolve(ROOT, "data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0");
const DATA = resolve(DRAFT, "samples.jsonl");
const REGISTRY = resolve(DRAFT, "registry.json");
const SEEDS = resolve(ROOT, "data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl");

async function inputs() {
 const [source, registry, seedText] = await Promise.all([
  readFile(DATA, "utf8"), readFile(REGISTRY, "utf8"), readFile(SEEDS, "utf8")
 ]);
 return {
  source,
  registry: JSON.parse(registry),
  seeds: seedText.trimEnd().split("\n").map(JSON.parse)
 };
}

test("valida 402 sondas candidatas de grafemas para las 67 variantes", async () => {
 const result = await verifyGraphemeSegmentationDrafts();
 assert.equal(result.status, "DRAFT_INTEGRITY_VERIFIED");
 assert.equal(result.languageCount, 30);
 assert.equal(result.variantCount, 67);
 assert.equal(result.sampleCount, 402);
 assert.equal(result.samplesPerVariant, 6);
 assert.equal(result.goldContribution, 0);
 assert.equal(result.empiricalCorpusContribution, 0);
 assert.equal(result.packageIntegration, false);
 assert.equal(result.gData30, "BLOCKED");
 assert.match(result.sha256, /^[a-f0-9]{64}$/u);
});

test("cada texto se reconstruye desde clusters y offsets UTF-16 candidatos", async () => {
 const { source } = await inputs();
 const rows = source.trimEnd().split("\n").map(JSON.parse);
 assert.equal(rows.length, 402);
 for (const row of rows) {
  assert.equal(row.text, row.candidateClusters.join(""));
  assert.equal(row.candidateBoundariesUtf16[0], 0);
  assert.equal(row.candidateBoundariesUtf16.at(-1), row.text.length);
  assert.equal(row.clusterCount, row.candidateClusters.length);
 }
});

test("rechaza offsets UTF-16 candidatos alterados", async () => {
 const { source, registry, seeds } = await inputs();
 const rows = source.trimEnd().split("\n").map(JSON.parse);
 rows[0].candidateBoundariesUtf16[1] += 1;
 assert.throws(
  () => validateGraphemeSegmentationDraftText(rows.map(JSON.stringify).join("\n") + "\n", seeds, registry),
  /Offsets UTF-16 no coinciden/u
 );
});

test("rechaza lote incompleto y no lo presenta como gold", async () => {
 const { source, registry, seeds } = await inputs();
 const lines = source.trimEnd().split("\n");
 assert.throws(
  () => validateGraphemeSegmentationDraftText(lines.slice(0, -1).join("\n") + "\n", seeds, registry),
  /exactamente 402 filas/u
 );
 assert.equal(registry.goldStatus, "not-gold");
 assert.equal(registry.packageIntegration, false);
});
