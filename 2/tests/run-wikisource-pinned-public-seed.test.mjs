import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fetchWikisourceResponse } from "../scripts/prepare-wikisource-training-corpus.mjs";
import {
  buildWikisourceBareUrl,
  buildWikisourceRevisionHtmlUrl,
  createPinnedSnapshotFetch,
  normalizeWikisourceLicenseId,
  runWikisourcePinnedPublicSeed,
  validateWikisourcePinnedMetadata,
  validateWikisourceSeedManifest
} from "../scripts/run-wikisource-pinned-public-seed.mjs";

const rightsReview = {
  status: "approved",
  reviewMethod: "assistant-ai-evidence-review",
  jurisdiction: "Brazil",
  reviewerReference: "assistant-ai",
  reviewedAt: "2026-12-08",
  evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
  evidenceReference: "A verified source edition and author record establish the work and the author's death date; Brazil Law 9.610/1998 Article 41 supplies the 70-year term.",
  reviewBasis: "Assistant AI reviewed the exact original-language work, its edition, author lifespan evidence and Brazilian copyright term. The digital transcription license is separately preserved. This is not human review or legal certification.",
  confidence: "high"
};

const pages = [
  {
    baseLanguage: "cs", languageTag: "cs", sourceEdition: "cs",
    pageTitle: "Babička/I", title: "Babička, chapter I", creator: "Božena Němcová",
    workLicense: "public-domain", workLicenseEvidenceUrl: "https://cs.wikisource.org/wiki/Babi%C4%8Dka",
    rightsReview, expectedPageId: 3046, expectedRevisionId: 284292,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0"
  },
  {
    baseLanguage: "uk", languageTag: "uk", sourceEdition: "uk",
    pageTitle: "Микола Джеря (1926)/I", title: "Микола Джеря, chapter I", creator: "Іван Нечуй-Левицький",
    workLicense: "public-domain", workLicenseEvidenceUrl: "https://uk.wikisource.org/wiki/%D0%9C%D0%B8%D0%BA%D0%BE%D0%BB%D0%B0_%D0%94%D0%B6%D0%B5%D1%80%D1%8F_(1926)",
    rightsReview, expectedPageId: 424962, expectedRevisionId: 792696,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0"
  }
];

const manifest = {
  schemaVersion: "1.0.0",
  datasetId: "wikimedia-wikisource",
  datasetVersion: "2026-12-08-test-wikisource",
  reviewPolicy: "assistant-ai-evidence-review",
  reviewAssurance: "assistant-ai-reviewed-not-human-or-legal-certification",
  pages
};

function metadata(page, overrides = {}) {
  return {
    id: page.expectedPageId,
    title: page.pageTitle,
    latest: { id: page.expectedRevisionId, timestamp: "2024-04-14T12:37:00Z" },
    content_model: "wikitext",
    license: { url: "https://creativecommons.org/licenses/by-sa/4.0/", title: "CC BY-SA 4.0" },
    ...overrides
  };
}

test("builds exact language-specific bare and revision HTML URLs", () => {
  assert.equal(
    buildWikisourceBareUrl(pages[0]),
    "https://cs.wikisource.org/w/rest.php/v1/page/Babi%C4%8Dka%2FI/bare"
  );
  assert.equal(
    buildWikisourceRevisionHtmlUrl(pages[1]),
    "https://uk.wikisource.org/w/rest.php/v1/revision/792696/html"
  );
});

test("normalizes the exact CC BY-SA 4.0 transcription license", () => {
  assert.equal(normalizeWikisourceLicenseId("https://creativecommons.org/licenses/by-sa/4.0/deed.es"), "cc-by-sa-4.0");
});

test("validates exact pinned page, revision, title, content model and license", () => {
  const result = validateWikisourcePinnedMetadata(pages[0], metadata(pages[0]));
  assert.equal(result.pageId, 3046);
  assert.equal(result.revisionId, 284292);
  assert.equal(result.licenseId, "cc-by-sa-4.0");
});

test("accepts the exact page-declared CC BY-SA 3.0 license while preserving the REST site default", () => {
  const page = {
    ...pages[0],
    expectedTranscriptionLicenseId: "cc-by-sa-3.0",
    declaredTranscriptionLicenseId: "cc-by-sa-3.0",
    licenseEvidenceUrl: "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)"
  };
  const result = validateWikisourcePinnedMetadata(page, metadata(page));
  assert.equal(result.licenseId, "cc-by-sa-3.0");
  assert.equal(result.siteDefaultLicenseId, "cc-by-sa-4.0");
  assert.equal(result.licenseEvidenceKind, "page-specific-dublin-core-license");
  assert.equal(result.licenseEvidenceUrl, page.licenseEvidenceUrl);
  assert.equal(validateWikisourceSeedManifest({ ...manifest, pages: [page] }).pages.length, 1);
  assert.throws(
    () => validateWikisourceSeedManifest({ ...manifest, pages: [{ ...page, licenseEvidenceUrl: "http://example.org" }] }),
    /evidencia HTTPS/u
  );
});

test("rejects changed page/revision/license before HTML is downloaded", () => {
  assert.throws(
    () => validateWikisourcePinnedMetadata(pages[0], metadata(pages[0], { latest: { id: 999, timestamp: "2024-04-14T12:37:00Z" } })),
    /revisionId distinto/u
  );
  assert.throws(
    () => validateWikisourcePinnedMetadata(pages[0], metadata(pages[0], { license: { url: "https://creativecommons.org/licenses/by/4.0/", title: "CC BY 4.0" } })),
    /licencia de transcripción distinta/u
  );
});

test("requires AI rights evidence and exact page pins for every page", () => {
  assert.equal(validateWikisourceSeedManifest(manifest).pages.length, 2);
  assert.throws(
    () => validateWikisourceSeedManifest({ ...manifest, pages: [{ ...pages[0], rightsReview: { ...rightsReview, status: "pending" } }] }),
    /revisión IA de derechos incompleta/u
  );
  assert.throws(
    () => validateWikisourceSeedManifest({ ...manifest, pages: [{ ...pages[0], expectedRevisionId: null }] }),
    /faltan pins pageId\/revisionId/u
  );
});

test("only serves URLs included in the pinned private snapshot", async () => {
  const fetchImpl = createPinnedSnapshotFetch([
    { url: "https://cs.wikisource.org/w/rest.php/v1/page/Babi%C4%8Dka%2FI/bare", body: "{}", contentType: "application/json" }
  ]);
  const response = await fetchImpl("https://cs.wikisource.org/w/rest.php/v1/page/Babi%C4%8Dka%2FI/bare");
  assert.equal(response.headers.get("content-type"), "application/json");
  assert.equal(await response.text(), "{}");
  await assert.rejects(() => fetchImpl("https://cs.wikisource.org/w/rest.php/v1/page/other/bare"), /fuera del snapshot/u);
});

test("downloads every pinned page, prepares all languages and writes aggregate report only", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data148-wikisource-"));
  try {
    const manifestPath = join(directory, "manifest.json");
    const reportPath = join(directory, "report.json");
    await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
    const curlCalls = [];
    const delays = [];
    const progressEvents = [];
    let prepareCalls = 0;
    const result = await runWikisourcePinnedPublicSeed({
      progress: event => progressEvents.push(event),
      manifestPath,
      reportPath,
      curlImpl: url => {
        curlCalls.push(url);
        const page = pages.find(item => url === buildWikisourceBareUrl(item) || url === buildWikisourceRevisionHtmlUrl(item));
        assert.ok(page, "unexpected URL");
        return url.endsWith("/bare")
          ? JSON.stringify(metadata(page))
          : "<html><body><p>private source text for test only</p></body></html>";
      },
      catalogLoader: async () => ({ fixture: true }),
      delayMs: 5,
      sleepImpl: async ms => { delays.push(ms); },
      prepareImpl: async options => {
        prepareCalls += 1;
        for (const page of pages) {
          const bare = await options.fetchImpl(buildWikisourceBareUrl(page));
          const html = await options.fetchImpl(buildWikisourceRevisionHtmlUrl(page));
          assert.equal(bare.headers.get("content-type"), "application/json");
          assert.equal(html.headers.get("content-type"), "text/html; charset=utf-8");
          assert.ok((await html.text()).includes("private source text"));
        }
        return {
          status: "prepared-external-candidates-not-independent-rights-certification",
          pagesPrepared: 2,
          languageCount: 2,
          byLanguage: { cs: 1, uk: 1 },
          licenseCounts: { "cc-by-sa-4.0": 2 },
          privacy: {
            sourceTextIncluded: false,
            individualDocumentIdsIncluded: false,
            individualHashesIncluded: false
          }
        };
      }
    });
    assert.equal(curlCalls.length, 4);
    assert.deepEqual(delays, [5, 5, 5]);
    assert.equal(prepareCalls, 1);
    assert.deepEqual(progressEvents.map(event => event.event), [
      "page-started", "metadata-verified", "page-complete",
      "page-started", "metadata-verified", "page-complete"
    ]);
    assert.ok(progressEvents.every(event => !Object.hasOwn(event, "title") &&
      !Object.hasOwn(event, "url") && !Object.hasOwn(event, "text")));
    assert.deepEqual(result.expectedByLanguage, { cs: 1, uk: 1 });
    assert.equal(result.report.pagesPrepared, 2);
    assert.equal(result.metadataSummary.length, 2);
    const reportText = await readFile(reportPath, "utf8");
    assert.equal(reportText.includes("private source text"), false);
    assert.equal(JSON.parse(reportText).privacy.sourceTextIncluded, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("pinned seed runner permits only same-origin redirects while streaming into the preparer", async t => {
  const directory = await mkdtemp(join(tmpdir(), "data148-wikisource-stream-redirect-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const manifestPath = join(directory, "manifest.json");
  const reportPath = join(directory, "report.json");
  await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
  const calls = [];
  const redirectUrl = buildWikisourceBareUrl(pages[0]) + "?redirected=1";
  const progressEvents = [];
  const result = await runWikisourcePinnedPublicSeed({
    manifestPath, reportPath, delayMs: 0,
    progress: event => progressEvents.push(event),
    curlImpl: async (url) => {
      calls.push(url);
      if (url === buildWikisourceBareUrl(pages[0])) {
        return new Response(null, { status: 302, headers: { location: redirectUrl } });
      }
      const page = pages.find(item =>
        url === buildWikisourceBareUrl(item) || url === redirectUrl ||
        url === buildWikisourceRevisionHtmlUrl(item));
      assert.ok(page, "unexpected redirected URL");
      if (url.endsWith("/bare") || url === redirectUrl) {
        return new Response(JSON.stringify(metadata(page)), {
          status: 200, headers: { "content-type": "application/json" }
        });
      }
      return new Response("<html><body><p>private source text for redirect test</p></body></html>", {
        status: 200, headers: { "content-type": "text/html; charset=utf-8" }
      });
    },
    catalogLoader: async () => ({ fixture: true }),
    prepareImpl: async options => {
      for (const page of pages) {
        const bareResponse = await fetchWikisourceResponse(
          options.fetchImpl, buildWikisourceBareUrl(page), {}, "metadata",
          { maxAttempts: 2, retryDelayMs: 0, sleepImpl: async () => {} }
        );
        const htmlResponse = await fetchWikisourceResponse(
          options.fetchImpl, buildWikisourceRevisionHtmlUrl(page), {}, "HTML",
          { maxAttempts: 2, retryDelayMs: 0, sleepImpl: async () => {} }
        );
        assert.equal(bareResponse.status, 200);
        assert.equal(htmlResponse.status, 200);
        assert.ok((await htmlResponse.text()).includes("redirect test"));
      }
      return {
        status: "prepared-external-candidates-not-independent-rights-certification",
        pagesPrepared: 2,
        languageCount: 2,
        byLanguage: { cs: 1, uk: 1 },
        licenseCounts: { "cc-by-sa-4.0": 2 },
        privacy: {
          sourceTextIncluded: false,
          individualDocumentIdsIncluded: false,
          individualHashesIncluded: false
        }
      };
    }
  });
  assert.ok(calls.includes(redirectUrl));
  assert.equal(result.metadataSummary.length, 2);
  assert.ok(progressEvents.some(event => event.event === "metadata-verified"));
});

test("reports the exact pinned-language stage of a Wikisource request failure without source text", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data148-wikisource-progress-failure-"));
  try {
    const manifestPath = join(directory, "manifest.json");
    const reportPath = join(directory, "report.json");
    await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
    const events = [];
    await assert.rejects(runWikisourcePinnedPublicSeed({
      manifestPath, reportPath, delayMs: 0,
      progress: event => events.push(event),
      curlImpl: () => { throw Object.assign(new Error("private transport detail must not be copied into progress"), { code: "EPERM" }); },
      catalogLoader: async () => ({ fixture: true }),
      prepareImpl: async options => {
        await fetchWikisourceResponse(
          options.fetchImpl, buildWikisourceBareUrl(pages[0]), {}, "metadata",
          { maxAttempts: 1, retryDelayMs: 0 }
        );
      }
    }), /private transport detail/u);
    assert.deepEqual(events.map(event => event.event), ["page-started", "page-failed"]);
    assert.equal(events[1].stage, "metadata");
    assert.equal(events[1].baseLanguage, "cs");
    assert.equal(events[1].pageIndex, 1);
    assert.equal(events[1].pageCount, 2);
    assert.equal(events[1].errorCode, "EPERM");
    assert.equal(Object.hasOwn(events[1], "url"), false);
    assert.equal(Object.hasOwn(events[1], "message"), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
