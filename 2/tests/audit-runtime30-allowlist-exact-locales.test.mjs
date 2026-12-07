import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { auditRuntime30AllowlistExactLocales } from "../scripts/audit-runtime30-allowlist-exact-locales.mjs";

const TARGETS = JSON.parse(await readFile(
  new URL("../data/source-corpus-intake/target-registry.json", import.meta.url),
  "utf8"
));

function makeAllowlist(sources) {
  return {
    schemaVersion: "1.0.0",
    registryId: "RUNTIME-30-LITERATURE-TRAINING-2026-12-05",
    policyId: "OWNER-CC0-PD-TRAINING-2026-12-05",
    neuralTrainingPolicyId: "OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06",
    neuralTrainingAllowed: true,
    requiredLanguageCount: 30,
    deniedLicenses: ["CC-BY-4.0", "unknown", "unverified"],
    sources
  };
}

test("DATA-243 reports all 97 tags and counts only exact source locales", () => {
  const report = auditRuntime30AllowlistExactLocales({
    allowlist: makeAllowlist([
      { sourceId: "en-us-1", sourceType: "cc0-literature", languageBase: "en", locale: "en-US" },
      { sourceId: "en-jm-1", sourceType: "cc0-literature", languageBase: "en", locale: "en-JM" },
      { sourceId: "no-nb-1", sourceType: "cc0-literature", languageBase: "no", locale: "nb-NO" },
      { sourceId: "en-no-locale", sourceType: "cc0-literature", languageBase: "en" }
    ]),
    targetRegistry: TARGETS
  });

  assert.equal(report.status, "allowlist-metadata-audit-only");
  assert.equal(report.targetLanguageCount, 30);
  assert.equal(report.targetVariantCount, 97);
  assert.equal(report.allowlistedSourceCount, 4);
  assert.equal(report.sourceRecordsWithExactTargetLocale, 2);
  assert.equal(report.sourceRecordsWithNonTargetLocale, 1);
  assert.equal(report.sourceRecordsWithoutLocale, 1);
  assert.equal(report.exactTargetTagCountWithAtLeastOneSource, 2);
  assert.equal(report.exactTargetTagCountMissing, 95);
  assert.equal(report.byTargetTag.length, 97);
  assert.equal(report.byTargetTag.find(x => x.languageTag === "en-US").sourceRecordCount, 1);
  assert.equal(report.byTargetTag.find(x => x.languageTag === "nb-NO").sourceRecordCount, 1);
  assert.equal(report.byTargetTag.find(x => x.languageTag === "en").sourceRecordCount, 0);
  assert.equal(report.evidenceBoundary.noInferenceFromBaseLanguage, true);
  assert.equal(report.evidenceBoundary.separateVariantTrainingProven, false);
});

test("DATA-243 does not copy a base-language record to a regional tag", () => {
  const report = auditRuntime30AllowlistExactLocales({
    allowlist: makeAllowlist([
      { sourceId: "en-base", sourceType: "cc0-literature", languageBase: "en", locale: "en" }
    ]),
    targetRegistry: TARGETS
  });
  assert.equal(report.byTargetTag.find(x => x.languageTag === "en").sourceRecordCount, 1);
  assert.equal(report.byTargetTag.find(x => x.languageTag === "en-US").sourceRecordCount, 0);
  assert.equal(report.byTargetTag.find(x => x.languageTag === "en-GB").sourceRecordCount, 0);
});

test("DATA-243 accepts a locale alias only when the target registry maps it to the declared base", () => {
  const valid = auditRuntime30AllowlistExactLocales({
    allowlist: makeAllowlist([
      { sourceId: "no-nynorsk", sourceType: "cc0-sentences", languageBase: "no", locale: "nn-NO" }
    ]),
    targetRegistry: TARGETS
  });
  assert.equal(valid.byTargetTag.find(x => x.languageTag === "nn-NO").sourceRecordCount, 1);
  assert.throws(() => auditRuntime30AllowlistExactLocales({
    allowlist: makeAllowlist([
      { sourceId: "mismatch", sourceType: "cc0-sentences", languageBase: "en", locale: "nn-NO" }
    ]),
    targetRegistry: TARGETS
  }), /no pertenece al idioma base/u);
});

test("DATA-243 rejects duplicated source identities and bases outside the 30-language target", () => {
  assert.throws(() => auditRuntime30AllowlistExactLocales({
    allowlist: makeAllowlist([
      { sourceId: "dup", sourceType: "cc0", languageBase: "en", locale: "en" },
      { sourceId: "dup", sourceType: "cc0", languageBase: "fr", locale: "fr" }
    ]),
    targetRegistry: TARGETS
  }), /duplicado/u);
  assert.throws(() => auditRuntime30AllowlistExactLocales({
    allowlist: makeAllowlist([
      { sourceId: "outside", sourceType: "cc0", languageBase: "xx", locale: "xx" }
    ]),
    targetRegistry: TARGETS
  }), /metadatos base inválidos/u);
});

test("DATA-243 exposes aggregate metadata only and never publishes source titles, IDs or URLs", () => {
  const report = auditRuntime30AllowlistExactLocales({
    allowlist: makeAllowlist([
      { sourceId: "private-source-id", sourceType: "cc0-literature", languageBase: "en", locale: "en-US", title: "Private title", sourceUrl: "https://example.org/private" }
    ]),
    targetRegistry: TARGETS
  });
  const serialized = JSON.stringify(report);
  assert.doesNotMatch(serialized, /private-source-id|Private title|example\\.org/u);
  assert.equal(report.evidenceBoundary.metadataOnly, true);
  assert.equal(report.evidenceBoundary.textDownloadedByThisAudit, false);
  assert.equal(report.evidenceBoundary.trainingPerformedByThisAudit, false);
});
