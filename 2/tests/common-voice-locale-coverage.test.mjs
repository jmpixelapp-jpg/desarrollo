import test from "node:test";
import assert from "node:assert/strict";
import { buildCommonVoiceLocaleCoverage } from "../scripts/report-common-voice-v27-locale-coverage.mjs";

const targets = Array.from({ length: 97 }, (_, index) => ({
  languageTag: "x" + String(index).padStart(2, "0"),
  baseLanguage: "b" + String(index % 30).padStart(2, "0")
}));
const catalog = {
  packages: new Map(Array.from({ length: 30 }, (_, index) => ["b" + String(index).padStart(2, "0"), {}])),
  targets
};
const locale = {
  languageTag: "x00",
  baseLanguage: "b00",
  evidenceKind: "dataset-detail",
  datasetId: "dataset-x00",
  datasetUrl: "https://mozilladatacollective.com/datasets/dataset-x00",
  license: "CC0-1.0",
  release: "v27.0"
};
const registry = {
  registryId: "AREA2-EXTERNAL-TRAINING-SOURCES",
  sources: [{
    datasetId: "mozilla-common-voice",
    status: "approved-text-only-bulk-directory-import",
    releaseDiscovery: {
      release: "v27.0",
      verifiedPublishedLocales: [
        { ...locale, evidenceKind: "catalog-listing", datasetId: null, datasetUrl: undefined,
          catalogUrl: "https://mozilladatacollective.com/datasets?page=1" },
        locale, { ...locale }
      ]
    }
  }]
};
const manifest = {
  schemaVersion: "1.0.0",
  release: "v27.0",
  license: "CC0-1.0",
  datasets: [{ languageTag: "x00", datasetUrl: locale.datasetUrl, license: "CC0-1.0" }]
};

test("counts unique exact-tag metadata/attestations without claiming corpus import", () => {
  const report = buildCommonVoiceLocaleCoverage({ catalog, registry, manifest });
  assert.equal(report.targetVariantTags, 97);
  assert.equal(report.publishedUniqueTargetTags, 1);
  assert.equal(report.manifestAttestedTargetTags, 1);
  assert.equal(report.publishedAndAttestedTags, 1);
  assert.equal(report.coveragePercentOf97, 1.03);
  assert.equal(report.targetTagsWithoutPublishedLocaleEvidence.length, 96);
  assert.deepEqual(report.importedCorpusTags, []);
  assert.equal(report.corpusImportStatus, "no-import-receipt-provided; metadata-is-not-imported-corpus");
});

test("prefers verified dataset detail over preliminary catalog listing evidence", () => {
  const report = buildCommonVoiceLocaleCoverage({ catalog, registry, manifest });
  assert.deepEqual(report.publishedAndAttestedLanguageTags, ["x00"]);
});

test("rejects conflicting duplicate published locale metadata", () => {
  const invalid = structuredClone(registry);
  invalid.sources[0].releaseDiscovery.verifiedPublishedLocales.push({
    ...locale,
    datasetId: "different-dataset",
    datasetUrl: "https://mozilladatacollective.com/datasets/different-dataset"
  });
  assert.throws(() => buildCommonVoiceLocaleCoverage({ catalog, registry: invalid, manifest }), /Conflicting duplicate/u);
});

test("rejects a manifest locale not backed by exact published target evidence", () => {
  const invalid = {
    ...manifest,
    datasets: [{ languageTag: "x01", datasetUrl: locale.datasetUrl, license: "CC0-1.0" }]
  };
  assert.throws(() => buildCommonVoiceLocaleCoverage({ catalog, registry, manifest: invalid }), /does not match/u);
});
