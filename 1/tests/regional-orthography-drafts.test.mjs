import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateLanguageOrthographyJsonl, ORTHOGRAPHY_SAMPLE_TYPES } from "../dist/language-orthography-jsonl.js";
import { verifyRegionalOrthographyDrafts } from "../scripts/verify-regional-orthography-drafts.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DATA = resolve(ROOT, "data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0/samples.jsonl");
const REGISTRY = resolve(ROOT, "data/own-language-packs/drafts/orthography-regional-variants-67-v0.1.0/registry.json");

test("valida 402 muestras ortográficas originales para las 67 variantes regionales", async () => {
  const result = await verifyRegionalOrthographyDrafts();
  assert.equal(result.status, "DRAFT_INTEGRITY_VERIFIED");
  assert.equal(result.languageCount, 30);
  assert.equal(result.variantCount, 67);
  assert.equal(result.sampleCount, 402);
  assert.equal(result.verifiedVariantCount, 67);
  assert.equal(result.approvedSampleCount, 0);
  assert.equal(result.packageIntegration, false);
  assert.equal(result.empiricalCorpusContribution, 0);
  assert.equal(result.gData30, "BLOCKED");
  assert.match(result.sha256, /^[a-f0-9]{64}$/u);
});

test("cada variante tiene seis tipos exactos y revisión pendiente", async () => {
  const registry = JSON.parse(await readFile(REGISTRY, "utf8"));
  const source = await readFile(DATA, "utf8");
  const rows = source.trimEnd().split("\n").map(JSON.parse);
  assert.equal(rows.length, 402);
  for (const meta of registry.variants) {
    const group = rows.filter((x) => x.variantTag === meta.variantTag);
    assert.equal(group.length, 6, meta.variantTag);
    assert.deepEqual(group.map((x) => x.sampleType), [...ORTHOGRAPHY_SAMPLE_TYPES], meta.variantTag);
    assert.ok(group.every((x) => x.reviewStatus === "pending-native-speaker-review"), meta.variantTag);
    assert.ok(group.every((x) => x.sourcePolicy === "no-third-party-dataset-used"), meta.variantTag);
  }
});

test("el contrato rechaza codePoints alterados sin normalizar el texto", async () => {
  const registry = JSON.parse(await readFile(REGISTRY, "utf8"));
  const source = await readFile(DATA, "utf8");
  const tag = registry.variants[0].variantTag;
  const group = source.trimEnd().split("\n").map(JSON.parse).filter((x) => x.variantTag === tag);
  group[0].codePoints[0] = "U+005A";
  const result = validateLanguageOrthographyJsonl({
    text: group.map(JSON.stringify).join("\n") + "\n",
    baseLanguage: registry.variants[0].languageTag,
    targetVariantTags: [tag]
  });
  assert.equal(result.status, "rejected");
  if (result.status === "rejected") assert.equal(result.error.code, "code-point-mismatch");
});

test("el contrato rechaza una variante incompleta", async () => {
  const registry = JSON.parse(await readFile(REGISTRY, "utf8"));
  const source = await readFile(DATA, "utf8");
  const tag = registry.variants[0].variantTag;
  const group = source.trimEnd().split("\n").map(JSON.parse).filter((x) => x.variantTag === tag).slice(0, 5);
  const result = validateLanguageOrthographyJsonl({
    text: group.map(JSON.stringify).join("\n") + "\n",
    baseLanguage: registry.variants[0].languageTag,
    targetVariantTags: [tag]
  });
  assert.equal(result.status, "rejected");
  if (result.status === "rejected") assert.equal(result.error.code, "variant-sample-count-below-minimum");
});
