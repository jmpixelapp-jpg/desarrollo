import test from "node:test";
import assert from "node:assert/strict";
import { buildData30SourcePriorityMatrix } from "../scripts/report-data30-source-priority-matrix.mjs";

function fixture() {
  const languages = Array.from({ length: 30 }, (_, i) => "l" + String(i).padStart(2, "0"));
  const targets = [];
  for (let i = 0; i < 30; i += 1) {
    targets.push({ baseLanguage: languages[i], languageTag: languages[i] });
    targets.push({ baseLanguage: languages[i], languageTag: languages[i] + "-R1" });
    targets.push({ baseLanguage: languages[i], languageTag: languages[i] + "-R2" });
    if (i < 7) targets.push({ baseLanguage: languages[i], languageTag: languages[i] + "-R3" });
  }
  const packages = new Map(languages.map(language => [language, {}]));
  const massiveTags = ["l00-R1", "l00-R2", "l03-R1", ...Array.from({ length: 26 }, (_, index) => "l" + String(index + 4).padStart(2, "0") + "-R1")];
  const cvRows = [
    { languageTag: "l00-R2", baseLanguage: "l00", license: "CC0-1.0", release: "v27.0", imported: false, downloaded: false, packageSizeBytes: 100 },
    { languageTag: "l02-R2", baseLanguage: "l02", license: "CC0-1.0", release: "v27.0", imported: false, downloaded: false, packageSizeBytes: 100 }
  ];
  const perLanguage = languages.map((baseLanguage, index) => ({
    baseLanguage,
    massiveIntentExamples: massiveTags.some(tag => tag.startsWith(baseLanguage)) ? 1 : 0,
    tatoebaVolumeStatus: index === 0 || index === 2 ? "trained-provisional" :
      index === 3 ? "absent" : "low-volume",
    externalSourcePresent: true
  }));
  const registry = {
    registryId: "AREA2-EXTERNAL-TRAINING-SOURCES",
    sources: [
      { datasetId: "amazon-massive", license: "CC-BY-4.0", status: "approved-auxiliary-with-attribution",
        exactLocaleTags: massiveTags, lastImport: { workflowConclusion: "success", datasetVersion: "1.1", exactLocaleTags: massiveTags } },
      { datasetId: "tatoeba-cc0", license: "CC0-1.0", lastImport: { workflowConclusion: "success", datasetVersion: "2026-12-08" } },
      { datasetId: "mozilla-common-voice", license: "CC0-1.0", status: "approved-text-only-bulk-directory-import",
        verifiedRelease: "v27.0", releaseDiscovery: { verifiedPublishedLocales: cvRows } }
    ]
  };
  const coverageReport = {
    reportId: "DATA30-EXTERNAL-CORPUS-UNION-COVERAGE",
    sources: { "tatoeba-cc0": { datasetVersion: "2026-12-08" } },
    union: { perLanguage },
    interpretation: { variantCoverage97Proven: false, narrativeTrainingCoverageProven: false }
  };
  return { catalog: { targets, packages }, registry, coverageReport };
}

test("prioritizes absent exact locales and low-volume sources without claiming competence", () => {
  const matrix = buildData30SourcePriorityMatrix(fixture());
  assert.equal(matrix.variants.length, 97);
  assert.equal(matrix.counts.targetBaseLanguages, 30);
  assert.equal(matrix.priorities[0].baseLanguage, "l01");
  assert.equal(matrix.priorities[0].priority, "P0");
  assert.equal(matrix.priorities[1].baseLanguage, "l02");
  assert.equal(matrix.priorities[1].priority, "P1");
  assert.equal(matrix.priorities[2].baseLanguage, "l03");
  assert.equal(matrix.priorities[2].priority, "P2");
  assert.equal(matrix.interpretation.exactVariantCoverageProven, false);
  assert.equal(matrix.interpretation.narrativeTrainingCoverageProven, false);
});

test("a base-language-only record never satisfies a regional tag", () => {
  const data = fixture();
  data.registry.sources[0].lastImport.exactLocaleTags = data.registry.sources[0].lastImport.exactLocaleTags.map(tag => tag === "l00-R2" ? "l00" : tag);
  data.registry.sources[0].exactLocaleTags = [...data.registry.sources[0].lastImport.exactLocaleTags];
  const matrix = buildData30SourcePriorityMatrix(data);
  const regional = matrix.variants.find(row => row.languageTag === "l00-R2");
  assert.equal(regional.massiveExactLocalePresent, false);
  assert.equal(regional.tatoebaExactVariantEvidence, false);
  assert.equal(regional.evidenceStatus, "catalog-candidate-within-importer-limit-not-downloaded");
});

test("rejects Common Voice locale records with wrong license", () => {
  const data = fixture();
  data.registry.sources[2].releaseDiscovery.verifiedPublishedLocales[0].license = "CC-BY-4.0";
  assert.throws(() => buildData30SourcePriorityMatrix(data), /Common Voice/);
});


test("flags Common Voice candidates whose full archive exceeds the private importer limit", () => {
  const data = fixture();
  data.registry.sources[2].releaseDiscovery.verifiedPublishedLocales[0].packageSizeBytes = 2 * 1024 * 1024 * 1024 + 1;
  const matrix = buildData30SourcePriorityMatrix(data);
  const regional = matrix.variants.find(row => row.languageTag === "l00-R2");
  assert.equal(regional.commonVoiceExactCatalogCandidate, true);
  assert.equal(regional.commonVoiceFitsImporterArchiveLimit, false);
  assert.equal(regional.evidenceStatus, "catalog-candidate-over-importer-limit");
});
