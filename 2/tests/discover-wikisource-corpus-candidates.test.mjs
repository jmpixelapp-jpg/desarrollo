import test from "node:test";
import assert from "node:assert/strict";
import { CANDIDATES, discoverWikisourceCandidates, normalizeCandidateMetadata } from "../scripts/discover-wikisource-corpus-candidates.mjs";

test("normalizes pinned candidate metadata without claiming rights approval", () => {
  const result = normalizeCandidateMetadata(CANDIDATES[0], {
    id: 123, title: CANDIDATES[0].pageTitle,
    latest: { id: 456, timestamp: "2026-12-08T00:00:00Z" },
    content_model: "wikitext",
    license: { url: "https://creativecommons.org/licenses/by-sa/4.0/" }
  });
  assert.equal(result.baseLanguage, "ta");
  assert.equal(result.expectedPageId, 123);
  assert.equal(result.expectedRevisionId, 456);
  assert.equal(result.transcriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(result.status, "metadata-candidate-not-rights-reviewed");
  assert.equal("text" in result, false);
});

test("metadata discovery fetches only exact edition metadata and never page text", async () => {
  const calls = [];
  const report = await discoverWikisourceCandidates({
    fetchImpl: async url => {
      calls.push(String(url));
      const candidate = CANDIDATES.find(item => String(url).includes(encodeURIComponent(item.pageTitle)));
      assert.ok(candidate);
      return {
        ok: true, status: 200,
        async text() {
          return JSON.stringify({
            id: 100 + calls.length, title: candidate.pageTitle,
            latest: { id: 200 + calls.length, timestamp: "2026-12-08T00:00:00Z" },
            content_model: "wikitext",
            license: { url: "https://creativecommons.org/licenses/by-sa/4.0/" }
          });
        }
      };
    }
  });
  assert.equal(calls.length, 3);
  assert.equal(report.counts.candidatePages, 3);
  assert.equal(report.counts.baseLanguages, 3);
  assert.equal(report.sourceTextDownloaded, false);
  assert.equal(report.htmlDownloaded, false);
  assert.equal(report.rightsApproved, false);
  assert.deepEqual(report.candidates.map(item => item.baseLanguage), ["ta", "bn", "hi"]);
});

test("rejects missing revision pins and unknown transcription licenses remain unapproved", () => {
  assert.throws(() => normalizeCandidateMetadata(CANDIDATES[1], { id: 1, title: "x" }), /metadata is incomplete/u);
  const result = normalizeCandidateMetadata(CANDIDATES[2], {
    id: 1, title: CANDIDATES[2].pageTitle,
    latest: { id: 2, timestamp: "2026-12-08T00:00:00Z" },
    license: { url: "https://example.org/license" }
  });
  assert.equal(result.transcriptionLicenseId, "unknown");
});
