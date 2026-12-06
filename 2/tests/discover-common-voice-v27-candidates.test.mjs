import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeCommonVoiceCandidate,
  verifyCommonVoiceDatasetDetail,
  fetchCommonVoiceCatalog,
  buildCoverageReport
} from "../scripts/discover-common-voice-v27-candidates.mjs";

const valid = (id, locale) => ({
  id,
  name: "Common Voice Scripted Speech 27.0 - " + locale,
  locale,
  licenseAbbreviation: "CC0-1.0",
  datasetUrl: "https://mozilladatacollective.com/datasets/" + id,
  format: "MP3",
  sizeBytes: 1024,
  filename: "common-voice.tar.gz"
});

test("normalizes only exact v27 CC0 dataset metadata with canonical MDC URL", () => {
  const candidate = normalizeCommonVoiceCandidate(valid("cmu1234567890abc", "en"));
  assert.equal(candidate.languageTag, "en");
  assert.equal(candidate.status, "candidate-metadata-only-needs-dataset-page-and-file-review");
  assert.equal(candidate.textFilePresence, "not-verified");
  assert.equal(verifyCommonVoiceDatasetDetail(candidate, valid("cmu1234567890abc", "en")), true);
  assert.equal(verifyCommonVoiceDatasetDetail(candidate, { ...valid("cmu1234567890abc", "en"), locale: "en-US" }), false);
  assert.equal(normalizeCommonVoiceCandidate({ ...valid("cmu1234567890abc", "en"), licenseAbbreviation: "CC-BY-4.0" }), null);
  assert.equal(normalizeCommonVoiceCandidate({ ...valid("cmu1234567890abc", "en"), name: "Common Voice Scripted Speech 26.0 - English" }), null);
  assert.equal(normalizeCommonVoiceCandidate({ ...valid("cmu1234567890abc", "en"), datasetUrl: "https://evil.example/datasets/cmu1234567890abc" }), null);
});

test("paginates public metadata and removes duplicate dataset IDs", async () => {
  const calls = [];
  const fetchImpl = async url => {
    const parsed = new URL(url);
    if (parsed.pathname.startsWith("/api/datasets/")) {
      const id = parsed.pathname.split("/").at(-1);
      const detail = id === "cmu1234567890abc" ? valid(id, "en") : valid(id, "es");
      return { status: 200, json: async () => detail };
    }
    calls.push(parsed.searchParams.get("page"));
    const page = Number(parsed.searchParams.get("page"));
    if (page === 1) return { status: 200, json: async () => ({ total: 101, items: [valid("cmu1234567890abc", "en"), valid("cmu1234567890abc", "en")] }) };
    return { status: 200, json: async () => ({ total: 101, items: [valid("cmu0987654321xyz", "es")] }) };
  };
  const result = await fetchCommonVoiceCatalog({ fetchImpl });
  assert.deepEqual(calls, ["1", "2"]);
  assert.equal(result.catalogTotal, 101);
  assert.equal(result.candidateRecords.length, 2);
  assert.equal(result.candidateRecords.every(item => item.detailVerified === true), true);
  assert.deepEqual(result.rejectedDetails, []);
});

test("rejects a candidate when the public detail endpoint disagrees", async () => {
  const fetchImpl = async url => {
    const parsed = new URL(url);
    if (parsed.pathname === "/api/datasets") {
      return { status: 200, json: async () => ({ total: 1, items: [valid("cmu1234567890abc", "en")] }) };
    }
    return { status: 200, json: async () => ({ ...valid("cmu1234567890abc", "en"), locale: "en-US" }) };
  };
  const result = await fetchCommonVoiceCatalog({ fetchImpl });
  assert.equal(result.candidateRecords.length, 0);
  assert.deepEqual(result.rejectedDetails, [
    { datasetId: "cmu1234567890abc", reason: "catalog-detail-mismatch" }
  ]);
});

test("coverage report requires exact target tags and does not infer regional variants", () => {
  const catalog = {
    baseLanguageCount: 2,
    targetVariantCount: 3,
    targets: [
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "es", languageTag: "es" },
      { baseLanguage: "es", languageTag: "es-MX" }
    ]
  };
  const report = buildCoverageReport({
    catalog,
    candidates: [
      { ...normalizeCommonVoiceCandidate(valid("cmu1234567890abc", "es")), detailVerified: true },
      normalizeCommonVoiceCandidate(valid("cmu0987654321xyz", "es-MX"))
    ],
    generatedAt: "2026-12-06T00:00:00.000Z"
  });
  assert.deepEqual(report.targetCoverage, {
    baseLanguageCount: 2,
    targetVariantCount: 3,
    candidateTagsWithExactMatch: 1,
    targetTagsWithoutExactMatch: 2
  });
  assert.equal(report.targets[2].candidateCount, 0);
  assert.equal(report.source.rawDatasetContentAcquired, false);
});
