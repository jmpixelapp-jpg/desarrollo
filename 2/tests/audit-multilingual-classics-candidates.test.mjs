import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";
import { auditMultilingualClassicsCandidateCatalog } from "../scripts/audit-multilingual-classics-candidates.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(readFileSync(resolve(HERE, "../data/source-corpus-intake/multilingual-classics-metadata-candidate-catalog-2026-12-15.json"), "utf8"));

test("pinned multilingual classics candidates are metadata-only and remain rights-held", async () => {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const report = auditMultilingualClassicsCandidateCatalog(catalog, targets);
  assert.equal(report.candidateCount, 96);
  assert.equal(report.representedBaseLanguageCount, 27);
  assert.deepEqual(report.missingBaseLanguages, ["id", "ro", "da"]);
  assert.equal(report.representedExactTargetTagCount, 35);
  assert.equal(report.uncoveredExactTargetTagCount, 62);
  assert.equal(report.sourceTextDownloaded, false);
  assert.equal(report.trainingAuthorized, false);
  assert.equal(report.data30OwnedCorpusEffect, "none");
});

test("candidate locales must match an exact one of the 97 target tags", async () => {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const changed = structuredClone(catalog);
  changed.candidates[0].languageTag = "id-ID";
  changed.candidates[0].baseLanguage = "id";
  assert.throws(() => auditMultilingualClassicsCandidateCatalog(changed, targets), /exact target tag/u);
});

test("candidate records cannot bypass the Brazil rights hold", async () => {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const changed = structuredClone(catalog);
  changed.candidates[0].trainingAuthorized = true;
  assert.throws(() => auditMultilingualClassicsCandidateCatalog(changed, targets), /rights and edition review gate/u);
});

test("candidate records require an immutable upstream blob pin", async () => {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const changed = structuredClone(catalog);
  changed.candidates[0].upstreamGitBlobSha1 = "unverified";
  assert.throws(() => auditMultilingualClassicsCandidateCatalog(changed, targets), /pinned Git blob SHA-1/u);
});

test("candidate catalog cannot treat the CC0 collection declaration as underlying-work clearance", async () => {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  const changed = structuredClone(catalog);
  changed.upstream.declaredUnderlyingWorkRights = "CC0-1.0";
  assert.throws(() => auditMultilingualClassicsCandidateCatalog(changed, targets), /distinct license layers/u);
});
