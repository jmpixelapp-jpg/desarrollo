import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import {
  DEFAULT_PRIVATE_OUTPUT_ROOT,
  buildWikisourceBareUrl,
  buildWikisourceRevisionHtmlUrl,
  createPinnedSnapshotFetch,
  normalizeWikisourceLicenseId,
  runWikisourcePinnedPublicSeed,
  validateWikisourcePinnedMetadata,
  validateWikisourceSeedManifest
} from "../scripts/run-wikisource-pinned-public-seed.mjs";
import { fetchWikisourceResponse } from "../scripts/prepare-wikisource-training-corpus.mjs";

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

test("default private Wikisource output remains inside Folder 2", () => {
  assert.match(DEFAULT_PRIVATE_OUTPUT_ROOT.replaceAll(sep, "/"), /\/2\/\.private-training-corpus$/u);
});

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
      privateOutputRoot: join(directory, "private"),
      curlImpl: async url => {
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
        const preparedDirectory = join(options.outputRoot, "wikimedia-wikisource", options.datasetVersion);
        await mkdir(preparedDirectory, { recursive: true });
        await writeFile(join(preparedDirectory, "prepared-training.jsonl"), "prepared source text for test only\\n", { mode: 0o600 });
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
    assert.equal(await readFile(result.privateTextPath, "utf8"), "prepared source text for test only\\n");
    assert.equal(await readFile(result.workflowCompatibilityPath, "utf8"), "prepared source text for test only\\n");
    assert.notEqual(result.privateTextPath, result.workflowCompatibilityPath);
    const reportText = await readFile(reportPath, "utf8");
    assert.equal(reportText.includes("private source text"), false);
    assert.equal(JSON.parse(reportText).privacy.sourceTextIncluded, false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("resumes pinned pages from private hash-verified checkpoints and refetches only a corrupt stage", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data148-wikisource-checkpoint-"));
  try {
    const manifestPath = join(directory, "manifest.json");
    const reportPath = join(directory, "report.json");
    const privateOutputRoot = join(directory, "private");
    await writeFile(manifestPath, JSON.stringify(manifest), "utf8");
    let curlCalls = 0;
    const curlImpl = async url => {
      curlCalls += 1;
      const page = pages.find(item =>
        url === buildWikisourceBareUrl(item) || url === buildWikisourceRevisionHtmlUrl(item));
      assert.ok(page, "unexpected URL");
      return url.endsWith("/bare")
        ? JSON.stringify(metadata(page))
        : "<html><body><p>private checkpoint text for test only</p></body></html>";
    };
    const prepareImpl = async options => {
      const preparedDirectory = join(options.outputRoot, "wikimedia-wikisource", options.datasetVersion);
      await mkdir(preparedDirectory, { recursive: true });
      await writeFile(join(preparedDirectory, "prepared-training.jsonl"), "prepared checkpoint text\\n", { mode: 0o600 });
      for (const page of pages) {
        const html = await options.fetchImpl(buildWikisourceRevisionHtmlUrl(page));
        assert.ok((await html.text()).includes("private checkpoint text"));
      }
      return {
        status: "prepared-external-candidates-not-independent-rights-certification",
        pagesPrepared: 2, languageCount: 2, byLanguage: { cs: 1, uk: 1 },
        licenseCounts: { "cc-by-sa-4.0": 2 },
        privacy: { sourceTextIncluded: false, individualDocumentIdsIncluded: false, individualHashesIncluded: false }
      };
    };
    const options = {
      manifestPath, reportPath, privateOutputRoot, curlImpl,
      prepareImpl, catalogLoader: async () => ({ fixture: true }), delayMs: 0
    };
    const first = await runWikisourcePinnedPublicSeed(options);
    assert.equal(curlCalls, 4);
    assert.deepEqual(first.checkpointSummary, {
      metadataDownloaded: 2, htmlDownloaded: 2,
      metadataReused: 0, htmlReused: 0, invalidCheckpoints: 0
    });

    const corruptHtmlCheckpoint = join(privateOutputRoot, ".checkpoints", manifest.datasetVersion,
      pages[0].expectedPageId + "-" + pages[0].expectedRevisionId + ".html.json");
    await writeFile(corruptHtmlCheckpoint, "{corrupt", { mode: 0o600 });
    const second = await runWikisourcePinnedPublicSeed(options);
    assert.equal(curlCalls, 5, "only the corrupt HTML stage should be downloaded again");
    assert.deepEqual(second.checkpointSummary, {
      metadataDownloaded: 0, htmlDownloaded: 1,
      metadataReused: 2, htmlReused: 1, invalidCheckpoints: 1
    });
    assert.equal(second.report.pagesPrepared, 2);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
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
      curlImpl: () => { throw Object.assign(new Error("private transport detail must not be copied into progress"), { code: "ETIMEDOUT" }); },
      catalogLoader: async () => ({ fixture: true })
    }), /private transport detail/u);
    assert.deepEqual(events.map(event => event.event), ["page-started", "page-failed"]);
    assert.equal(events[1].stage, "metadata");
    assert.equal(events[1].baseLanguage, "cs");
    assert.equal(events[1].pageIndex, 1);
    assert.equal(events[1].pageCount, 2);
    assert.equal(events[1].errorCode, "ETIMEDOUT");
    assert.equal(Object.hasOwn(events[1], "url"), false);
    assert.equal(Object.hasOwn(events[1], "message"), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
  
test("honors Retry-After seconds and falls back to bounded exponential backoff", async () => {
  const delays = [];
  const responses = [
    { status: 429, retryAfter: "4" },
    { status: 503, retryAfter: null },
    { status: 200, retryAfter: null }
  ];
  let attempts = 0;
  const result = await fetchWikisourceResponse(
    async () => {
      const item = responses[attempts++];
      return {
        status: item.status,
        ok: item.status >= 200 && item.status < 300,
        headers: { get(name) { return name.toLowerCase() === "retry-after" ? item.retryAfter : null; } },
        body: { async cancel() {} },
        url: "https://cs.wikisource.org/test"
      };
    },
    "https://cs.wikisource.org/w/rest.php/v1/page/test/bare",
    {},
    "metadata",
    {
      maxAttempts: 3,
      retryDelayMs: 1_000,
      maxRetryDelayMs: 5_000,
      sleepImpl: async ms => { delays.push(ms); }
    }
  );
  assert.equal(result.status, 200);
  assert.equal(attempts, 3);
  assert.deepEqual(delays, [4_000, 2_000]);
});

test("honors an HTTP-date Retry-After header using the injected clock", async () => {
  const now = Date.parse("2026-12-14T00:00:00.000Z");
  const delays = [];
  let attempts = 0;
  const result = await fetchWikisourceResponse(
    async () => {
      attempts += 1;
      return attempts === 1
        ? {
            status: 429, ok: false,
            headers: { get(name) { return name.toLowerCase() === "retry-after" ? new Date(now + 7_000).toUTCString() : null; } },
            body: { async cancel() {} },
            url: "https://cs.wikisource.org/test"
          }
        : {
            status: 200, ok: true,
            headers: { get() { return null; } },
            body: { async cancel() {} },
            url: "https://cs.wikisource.org/test"
          };
    },
    "https://cs.wikisource.org/w/rest.php/v1/page/test/bare",
    {},
    "metadata",
    {
      maxAttempts: 2,
      retryDelayMs: 1_000,
      maxRetryDelayMs: 10_000,
      nowImpl: () => now,
      sleepImpl: async ms => { delays.push(ms); }
    }
  );
  assert.equal(result.status, 200);
  assert.deepEqual(delays, [7_000]);
});

test("does not retry early when numeric Retry-After exceeds the configured wait budget", async () => {
  const delays = [];
  let attempts = 0;
  const result = await fetchWikisourceResponse(
    async () => {
      attempts += 1;
      return {
        status: 429,
        ok: false,
        headers: { get(name) { return name.toLowerCase() === "retry-after" ? "300" : null; } },
        body: { async cancel() {} },
        url: "https://cs.wikisource.org/test"
      };
    },
    "https://cs.wikisource.org/w/rest.php/v1/page/test/bare",
    {},
    "metadata",
    {
      maxAttempts: 4,
      retryDelayMs: 1_000,
      maxRetryDelayMs: 180_000,
      sleepImpl: async ms => { delays.push(ms); }
    }
  );
  assert.equal(result.status, 429);
  assert.equal(attempts, 1);
  assert.deepEqual(delays, []);
});

test("does not retry early when an HTTP-date Retry-After exceeds the configured wait budget", async () => {
  const now = Date.parse("2026-12-14T00:00:00.000Z");
  const delays = [];
  let attempts = 0;
  const result = await fetchWikisourceResponse(
    async () => {
      attempts += 1;
      return {
        status: 503,
        ok: false,
        headers: { get(name) {
          return name.toLowerCase() === "retry-after"
            ? new Date(now + 300_000).toUTCString()
            : null;
        } },
        body: { async cancel() {} },
        url: "https://cs.wikisource.org/test"
      };
    },
    "https://cs.wikisource.org/w/rest.php/v1/page/test/bare",
    {},
    "metadata",
    {
      maxAttempts: 4,
      retryDelayMs: 1_000,
      maxRetryDelayMs: 180_000,
      nowImpl: () => now,
      sleepImpl: async ms => { delays.push(ms); }
    }
  );
  assert.equal(result.status, 503);
  assert.equal(attempts, 1);
  assert.deepEqual(delays, []);
});
