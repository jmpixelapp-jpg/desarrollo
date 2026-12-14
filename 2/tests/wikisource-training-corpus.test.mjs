import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  DEFAULT_PRIVATE_ROOT,
  decodeHtmlEntities,
  extractWikisourceText,
  fetchWikisourceResponse,
  resolveWikisourcePrivateOutputRoot,
  main,
  prepareWikisourceTrainingCorpus,
  validateWikisourceSourceAuthorization,
  validateRightsReview,
  validateVariantReview,
  sanitizeDirectContactDetails,
  resolveTranscriptionLicense
} from "../scripts/prepare-wikisource-training-corpus.mjs";

const catalog = Object.freeze({
  targets: Object.freeze([
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "en", languageTag: "en-US" },
    { baseLanguage: "es", languageTag: "es" }
  ]),
  packages: new Map([
    ["en", { baseLanguage: "en", targetVariantTags: ["en", "en-US"] }],
    ["es", { baseLanguage: "es", targetVariantTags: ["es"] }]
  ])
});

const html = [
  "<html><body>",
  "<nav>Navigation must not be retained</nav>",
  "<aside>Sidebar must not be retained</aside>",
  "<h1>Title</h1>",
  "<p>This is an original public-domain text prepared as a realistic test passage.</p>",
  "<p>It contains a second paragraph with enough material to verify extraction and metadata.</p>",
  "<span class='mw-editsection'>edit</span>",
  "<script>secret javascript must not be retained</script>",
  "</body></html>"
].join("");

function pageSpec(overrides = {}) {
  return {
    baseLanguage: "en",
    languageTag: "en",
    pageTitle: "A sample work",
    title: "A Sample Work",
    creator: "Example Author",
    workLicense: "public-domain",
    workLicenseEvidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
    expectedPageId: 73,
    expectedRevisionId: 914,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0",
    rightsReview: {
      status: "approved",
      jurisdiction: "United States",
      reviewerReference: "reviewer-001",
      reviewedAt: "2026-12-03",
      evidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
      evidenceReference: "rights-review-ticket-001"
    },
    ...overrides
  };
}

async function manifestFile(root, pages) {
  const path = join(root, "manifest.json");
  const manifest = {
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource",
    pages
  };
  const { writeFile } = await import("node:fs/promises");
  await writeFile(path, JSON.stringify(manifest), "utf8");
  return path;
}

test("DATA-206 pins the reviewed Turkish historical chapter and its separate transcription license", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const pages = manifest.pages.filter(page => page.baseLanguage === "tr" && page.languageTag === "tr");
  assert.equal(pages.length, 1);
  const page = pages[0];
  assert.equal(page.sourceEdition, "tr");
  assert.equal(page.pageTitle, "Aşk-ı Memnu/Bölüm 1");
  assert.equal(page.expectedPageId, 18592);
  assert.equal(page.expectedRevisionId, 152077);
  assert.equal(page.workLicense, "public-domain");
  assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(page.rightsReview.status, "approved");
  assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(page.rightsReview.jurisdiction, "Brazil");
  assert.match(page.rightsReview.reviewBasis, /turco histórico\/otomano/u);
  assert.match(page.rightsReview.reviewBasis, /no revisión humana independiente/u);
});

test("DATA-206 pins the Indonesian public-domain chapter and CC BY-SA transcription", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const pages = manifest.pages.filter(page => page.baseLanguage === "id" && page.languageTag === "id");
  assert.equal(pages.length, 1);
  const page = pages[0];
  assert.equal(page.sourceEdition, "id");
  assert.equal(page.pageTitle, "Azab dan Sengsara/Bab 1");
  assert.equal(page.expectedPageId, 6930);
  assert.equal(page.expectedRevisionId, 26589);
  assert.equal(page.workLicense, "public-domain");
  assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(page.rightsReview.status, "approved");
  assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(page.rightsReview.jurisdiction, "Brazil");
  assert.match(page.rightsReview.reviewBasis, /Merari Siregar \(1896–1941\)/u);
  assert.match(page.rightsReview.reviewBasis, /Bahasa Indonesia \(id\)/u);
  assert.match(page.rightsReview.reviewBasis, /no revisión humana independiente/u);
});

test("DATA-206 pins the Arabic medieval work and its CC BY-SA transcription", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const pages = manifest.pages.filter(page => page.baseLanguage === "ar" && page.languageTag === "ar");
  assert.equal(pages.length, 1);
  const page = pages[0];
  assert.equal(page.sourceEdition, "ar");
  assert.equal(page.pageTitle, "حي بن يقظان");
  assert.equal(page.expectedPageId, 1987);
  assert.equal(page.expectedRevisionId, 374590);
  assert.equal(page.workLicense, "public-domain");
  assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(page.rightsReview.status, "approved");
  assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(page.rightsReview.jurisdiction, "Brazil");
  assert.match(page.rightsReview.reviewBasis, /Ibn Ṭufayl \(1105–1185\)/u);
  assert.match(page.rightsReview.reviewBasis, /Qatar Digital Library/u);
  assert.match(page.rightsReview.reviewBasis, /no revisión humana independiente/u);
});

test("DATA-206 source snapshot contains all 30 base languages without inferred regional tags", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  assert.equal(manifest.datasetVersion, "2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works");
  assert.equal(manifest.pages.length, 47);
  assert.equal(new Set(manifest.pages.map(page => page.baseLanguage)).size, 30);
  assert.equal(manifest.pages.filter(page => page.expectedTranscriptionLicenseId === "cc-by-sa-4.0").length, 46);
  assert.equal(manifest.pages.filter(page => page.expectedTranscriptionLicenseId === "cc-by-sa-3.0").length, 1);
  assert.equal(manifest.pages.some(page => page.languageTag !== page.baseLanguage), false);
});

test("DATA-216 pins three additional works and retains Hebrew text coverage with separate public-domain and transcription reviews", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const expected = [
    { language: "zh", page: "西遊記", pageId: 305, revisionId: 7905272 },
    { language: "ja", page: "羅生門", pageId: 10055, revisionId: 146965 },
    { language: "th", page: "นิราศเมืองแกลง", pageId: 15280, revisionId: 227074 }
  ];
  for (const item of expected) {
    const matches = manifest.pages.filter(page =>
      page.baseLanguage === item.language && page.pageTitle === item.page);
    assert.equal(matches.length, 1, item.page);
    const page = matches[0];
    assert.equal(page.expectedPageId, item.pageId, item.page);
    assert.equal(page.expectedRevisionId, item.revisionId, item.page);
    assert.equal(page.workLicense, "public-domain", item.page);
    assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0", item.page);
    assert.equal(page.rightsReview.status, "approved", item.page);
    assert.equal(page.rightsReview.jurisdiction, "Brazil", item.page);
    assert.equal(page.rightsReview.confidence, "high", item.page);
    assert.ok(page.rightsReview.evidenceReference.includes("https://"), item.page);
    assert.match(page.rightsReview.reviewBasis, /no es certificación jurídica|no es certificación jurídica|not legal certification/iu, item.page);
  }
  assert.equal(manifest.pages.length, 47);
  assert.equal(new Set(manifest.pages.map(page => page.sourceEdition + "|" + page.creator + "|" + page.pageTitle.split("/")[0])).size, 36);
  assert.equal(manifest.pages.some(page => page.baseLanguage === "he" && page.pageTitle === "אל הציפור"), false);
  assert.equal(manifest.pages.some(page => page.baseLanguage === "he" && page.pageTitle === "אל הציפור (ביאליק)"), true);
  assert.equal(manifest.pages.some(page => page.baseLanguage === "he" && page.pageTitle === "המתמיד"), true);
});

test("Wikisource transport retries transient fetch errors and exposes host diagnostics", async () => {
  let attempts = 0;
  const response = { status: 200, body: null };
  const result = await fetchWikisourceResponse(async () => {
    attempts += 1;
    if (attempts === 1) {
      throw Object.assign(new TypeError("fetch failed"), {
        cause: Object.assign(new Error("socket hang up"), { code: "ECONNRESET" })
      });
    }
    return response;
  }, "https://es.wikisource.org/w/rest.php/v1/page/Test/bare", {}, "metadata", {
    maxAttempts: 2, retryDelayMs: 0
  });
  assert.equal(result, response);
  assert.equal(attempts, 2);
});

test("Wikisource honors bounded Retry-After before retrying a rate-limited request", async () => {
  let attempts = 0;
  const delays = [];
  const result = await fetchWikisourceResponse(async () => {
    attempts += 1;
    if (attempts === 1) return {
      status: 429,
      body: { async cancel() {} },
      headers: { get(name) { return name.toLowerCase() === "retry-after" ? "3" : null; } }
    };
    return { status: 200, body: null };
  }, "https://ta.wikisource.org/w/rest.php/v1/page/Test/bare", {}, "metadata", {
    maxAttempts: 2,
    retryDelayMs: 1,
    sleepImpl: async milliseconds => { delays.push(milliseconds); },
    nowMs: () => Date.parse("2026-12-14T00:00:00Z")
  });
  assert.equal(result.status, 200);
  assert.equal(attempts, 2);
  assert.deepEqual(delays, [3000]);
});

test("Wikisource retries use a fresh request timeout after Retry-After", async () => {
  const signals = [];
  let attempts = 0;
  await fetchWikisourceResponse(async (_url, options) => {
    signals.push(options.signal);
    attempts += 1;
    return attempts === 1
      ? { status: 503, headers: { get() { return null; } }, body: { async cancel() {} } }
      : { status: 200, ok: true, headers: { get() { return null; } }, body: null };
  }, "https://ta.wikisource.org/w/rest.php/v1/page/Test/bare", {}, "metadata", {
    maxAttempts: 2,
    retryDelayMs: 0,
    sleepImpl: async () => {}
  });
  assert.equal(attempts, 2);
  assert.notEqual(signals[0], signals[1]);
  assert.equal(signals.every(signal => signal instanceof AbortSignal), true);
});

test("Wikisource transport fails fast for non-transient errors with the source host", async () => {
  await assert.rejects(
    () => fetchWikisourceResponse(async () => {
      throw Object.assign(new TypeError("invalid redirect"), {
        cause: Object.assign(new Error("redirect rejected"), { code: "ERR_FR_REDIRECTION_FAILURE" })
      });
    }, "https://cs.wikisource.org/w/rest.php/v1/page/Test/bare", {}, "metadata", {
      maxAttempts: 3, retryDelayMs: 0
    }),
    /cs\.wikisource\.org.*ERR_FR_REDIRECTION_FAILURE/u
  );
});


test("Wikisource transport follows only bounded same-origin HTTPS redirects", async () => {
  const calls = [];
  const result = await fetchWikisourceResponse(async (url, options) => {
    calls.push({ url, options });
    if (calls.length === 1) return {
      status: 302,
      body: { async cancel() {} },
      headers: { get(name) { return name.toLowerCase() === "location" ? "/w/rest.php/v1/page/Test/bare" : null; } }
    };
    return { status: 200, body: null, url, ok: true };
  }, "https://es.wikisource.org/w/rest.php/v1/page/Test/bare", {}, "metadata", {
    maxAttempts: 1, retryDelayMs: 0
  });
  assert.equal(result.status, 200);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.redirect, "manual");
  assert.equal(calls[1].url, "https://es.wikisource.org/w/rest.php/v1/page/Test/bare");
});

test("Wikisource transport blocks cross-origin and insecure redirects", async () => {
  for (const location of ["https://example.org/steal", "http://es.wikisource.org/insecure"]) {
    await assert.rejects(
      () => fetchWikisourceResponse(async () => ({
        status: 302, body: null,
        headers: { get(name) { return name.toLowerCase() === "location" ? location : null; } }
      }), "https://es.wikisource.org/w/rest.php/v1/page/Test/bare", {}, "metadata", {
        maxAttempts: 1, retryDelayMs: 0
      }),
      /redirect target is outside/u
    );
  }
});


test("Wikisource requests identify the API client using Api-User-Agent", async () => {
  const calls = [];
  await fetchWikisourceResponse(async (url, options) => {
    calls.push({ url, options });
    return { status: 200, ok: true, url, headers: { get() { return "application/json"; } } };
  }, "https://es.wikisource.org/w/rest.php/v1/page/Test/bare", {
    headers: { "api-user-agent": "MotorLiterario-DATA-148/0.3.1" }
  }, "metadata", { maxAttempts: 1, retryDelayMs: 0 });
  assert.equal(calls[0].options.headers["api-user-agent"], "MotorLiterario-DATA-148/0.3.1");
});

test("DATA-148 supports an isolated private output root outside the repository", () => {
  assert.equal(resolveWikisourcePrivateOutputRoot(undefined, "/workspace/repo"), DEFAULT_PRIVATE_ROOT);
  assert.equal(resolveWikisourcePrivateOutputRoot("/tmp/wikisource-private", "/workspace/repo"), "/tmp/wikisource-private");
  assert.throws(
    () => resolveWikisourcePrivateOutputRoot("/workspace/repo/2/.private-training-corpus", "/workspace/repo"),
    /fuera del repositorio/u
  );
});

test("DATA-181 habilita solo Wikisource inscrito con revisión por obra y sin efecto en DATA-30", async () => {
  const { readFile } = await import("node:fs/promises");
  const registryPath = new URL("../data/external-training-sources/registry.json", import.meta.url);
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const authorization = validateWikisourceSourceAuthorization(registry);
  assert.equal(authorization.datasetId, "wikimedia-wikisource");
  assert.equal(authorization.status, "approved-with-per-work-license-review");
  assert.equal(authorization.rightsReviewPolicy, "per-work-and-jurisdiction-not-site-wide");
  assert.deepEqual([...authorization.allowedWorkLicenses].sort(), ["cc0-1.0", "public-domain"]);
  assert.equal(authorization.data30InventoryEffect, "none");
  assert.equal(authorization.productRuntimeIntake, false);
});

test("DATA-181 bloquea Wikisource si el registro revoca la aprobación o permite impacto de inventario", async () => {
  const { readFile } = await import("node:fs/promises");
  const registryPath = new URL("../data/external-training-sources/registry.json", import.meta.url);
  const registry = JSON.parse(await readFile(registryPath, "utf8"));
  const source = registry.sources.find(item => item.datasetId === "wikimedia-wikisource");
  const revoked = structuredClone(registry);
  revoked.sources.find(item => item.datasetId === "wikimedia-wikisource").status = "quarantined";
  assert.throws(
    () => validateWikisourceSourceAuthorization(revoked),
    /no valid source-specific license authorization/u
  );
  const promoted = structuredClone(registry);
  promoted.sources.find(item => item.datasetId === "wikimedia-wikisource").data30InventoryEffect = "count-as-owned";
  assert.throws(
    () => validateWikisourceSourceAuthorization(promoted),
    /no valid source-specific license authorization/u
  );
  assert.equal(source.data30InventoryEffect, "none");
});

function response(url, body, { status = 200, contentType = "application/json" } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    url,
    headers: { get(name) { return name.toLowerCase() === "content-type" ? contentType : null; } },
    async text() { return body; }
  };
}

function createFetch({ htmlText = html, redirectOrigin = null, metadataLicense = null } = {}) {
  const calls = [];
  let pageCounter = 72;
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const parsed = new URL(url);
    const canonicalOrigin = redirectOrigin ?? parsed.origin;
    if (parsed.pathname.endsWith("/bare")) {
      pageCounter += 1;
      const metadata = {
        id: pageCounter,
        title: "A sample work",
        latest: { id: 841 + pageCounter, timestamp: "2026-12-02T18:22:00Z" },
        content_model: "wikitext",
        html_url: "https://en.wikisource.org/w/rest.php/v1/page/A_sample_work/html",
        license: {
          title: metadataLicense?.title ?? "CC BY-SA 4.0",
          url: metadataLicense?.url ?? "https://creativecommons.org/licenses/by-sa/4.0/"
        }
      };
      return response(canonicalOrigin + parsed.pathname, JSON.stringify(metadata));
    }
    if (parsed.pathname.endsWith("/html")) {
      return response(canonicalOrigin + parsed.pathname, htmlText, { contentType: "text/html" });
    }
    return response(canonicalOrigin + parsed.pathname, "not found", { status: 404 });
  };
  return { fetchImpl, calls };
}

test("DATA-148 prepara obra con metadatos de revisión, revisión MediaWiki y SHA-256", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-wikisource-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec()]);
  const { fetchImpl, calls } = createFetch();
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath,
    datasetVersion: "2026-12-03",
    outputRoot: join(root, "private"),
    catalog,
    fetchImpl,
    minCodePoints: 40,
    delayMs: 0
  });

  assert.equal(report.status, "prepared-external-candidates-not-independent-rights-certification");
  assert.equal(report.sourceAuthorization.status, "approved-with-per-work-license-review");
  assert.equal(report.sourceAuthorization.rightsReviewPolicy, "per-work-and-jurisdiction-not-site-wide");
  assert.equal(report.sourceAuthorization.data30InventoryEffect, "none");
  assert.equal(report.sourceAuthorization.productRuntimeIntake, false);
  assert.equal(report.pagesPrepared, 1);
  assert.equal(report.languageCount, 1);
  assert.deepEqual(report.byLanguage, { en: 1, es: 0 });
  assert.deepEqual(report.byTargetTag, { en: 1, "en-US": 0, es: 0 });
  assert.deepEqual(report.regionalVariantCoverage.representedTargetTags, ["en"]);
  assert.deepEqual(report.regionalVariantCoverage.missingTargetTags, ["en-US", "es"]);
  assert.equal(report.regionalVariantCoverage.regionalVariantPageCount, 0);
  assert.equal(report.completeBaseLanguageCoverage, false);
  assert.deepEqual(report.missingBaseLanguages, ["es"]);
  assert.equal(report.gates.data30InventoryEffect, "none");
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.headers["user-agent"].includes("DATA-148/0.3.1"), true);
  assert.equal(calls[1].options.headers["user-agent"].includes("DATA-148/0.3.1"), true);
  assert.equal(calls[0].options.headers["api-user-agent"].includes("DATA-148/0.3.1"), true);
  assert.equal(calls[1].options.headers["api-user-agent"].includes("DATA-148/0.3.1"), true);
  assert.equal(calls[0].options.redirect, "manual");
  assert.equal(calls[1].url, "https://en.wikisource.org/w/rest.php/v1/revision/914/html");
  assert.equal(calls[1].options.redirect, "manual");

  const outputPath = join(root, "private", "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl");
  const rows = (await readFile(outputPath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
  assert.equal(rows.length, 1);
  const record = rows[0];
  assert.equal(record.datasetId, "wikimedia-wikisource");
  assert.equal(record.baseLanguage, "en");
  assert.equal(record.languageTag, "en");
  assert.equal(record.languageTagWasExplicit, true);
  assert.equal(record.wikisource.pageId, 73);
  assert.equal(record.wikisource.revisionId, 914);
  assert.deepEqual(record.wikisource.reviewedSourcePin, {
    expectedPageId: 73,
    expectedRevisionId: 914,
    expectedTranscriptionLicenseId: "cc-by-sa-4.0",
    declaredTranscriptionLicenseId: null,
    status: "exact-match"
  });
  assert.equal(record.wikisource.rightsReview.reviewerReference, "reviewer-001");
  assert.equal(record.wikisource.extractorVersion, "0.3.0");
  assert.equal(record.wikisource.sourceEdition, "en");
  assert.equal(record.wikisource.variantReview, null);
  assert.equal(record.textSha256.length, 64);
  assert.equal(record.text.includes("Navigation"), false);
  assert.equal(record.text.includes("Sidebar"), false);
  assert.equal(record.text.includes("javascript"), false);
  assert.equal(record.license, "cc-by-sa-4.0");
  assert.equal(record.attributionRequired, true);
  assert.equal(record.wikisource.workLicense, "public-domain");
  assert.equal(record.wikisource.transcriptionLicense, "cc-by-sa-4.0");
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.directContactDetailsRetained, false);
  assert.equal(report.privacy.contactRedactions.totalMatches, 0);
});

test("DATA-148 resumes validated page checkpoints after a later page fails", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-wikisource-resume-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const privateRoot = join(root, "private");
  const manifestPath = await manifestFile(root, [
    pageSpec(),
    pageSpec({
      pageTitle: "A second sample work",
      title: "A Second Sample Work",
      expectedPageId: 74,
      expectedRevisionId: 915,
      rightsReview: {
        status: "approved",
        jurisdiction: "United States",
        reviewerReference: "reviewer-002",
        reviewedAt: "2026-12-03",
        evidenceUrl: "https://en.wikisource.org/wiki/A_second_sample_work",
        evidenceReference: "rights-review-ticket-002"
      }
    })
  ]);
  const firstAttempt = createFetch();
  const failedFetch = async (url, options) => {
    if (new URL(url).pathname.endsWith("/915/html")) {
      firstAttempt.calls.push({ url, options });
      return response(url, "temporary failure", { status: 404 });
    }
    return firstAttempt.fetchImpl(url, options);
  };
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath,
      datasetVersion: "2026-12-14-resume-test",
      outputRoot: privateRoot,
      catalog,
      fetchImpl: failedFetch,
      minCodePoints: 40,
      delayMs: 0
    }),
    /HTTP 404|status 404/u
  );
  const checkpointDirectory = join(privateRoot, "wikimedia-wikisource", "2026-12-14-resume-test", ".checkpoints");
  const checkpointFiles = await readdir(checkpointDirectory);
  assert.equal(checkpointFiles.length, 1, "the first validated page must survive the failed second page");

  const secondHtml = html
    .replace("Title", "Second Title")
    .replace("original public-domain text", "distinct public-domain passage")
    .replace("a second paragraph", "a different second paragraph");
  const secondAttempt = createFetch({ htmlText: secondHtml });
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath,
    datasetVersion: "2026-12-14-resume-test",
    outputRoot: privateRoot,
    catalog,
    fetchImpl: secondAttempt.fetchImpl,
    minCodePoints: 40,
    delayMs: 0
  });
  assert.equal(report.pagesPrepared, 2);
  assert.deepEqual(report.recovery, {
    resumedPages: 1,
    downloadedPages: 1,
    discardedCheckpointRecords: 0,
    checkpointRetainedOnFailure: true
  });
  assert.equal(secondAttempt.calls.length, 3, "resume must revalidate both metadata pins but redownload only the incomplete page HTML");
  assert.equal(secondAttempt.calls.some(call => new URL(call.url).pathname.endsWith("/914/html")), false);
  assert.equal(secondAttempt.calls.some(call => new URL(call.url).pathname.endsWith("/915/html")), true);
  const preparedPath = join(privateRoot, "wikimedia-wikisource", "2026-12-14-resume-test", "prepared-training.jsonl");
  const rows = (await readFile(preparedPath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
  assert.equal(rows.length, 2);
  assert.equal(rows[0].wikisource.pageId, 73);
  assert.equal(rows[1].wikisource.pageId, 74);
  await assert.rejects(readdir(checkpointDirectory), { code: "ENOENT" });
});

test("DATA-182 bloquea si el pageId o revisionId actuales difieren del expediente revisado", async t => {
  for (const [override, expectedError] of [
    [{ expectedPageId: 999 }, /pageId observado no coincide con expectedPageId/u],
    [{ expectedRevisionId: 999 }, /revisionId observado no coincide con expectedRevisionId/u]
  ]) {
    const root = await mkdtemp(join(tmpdir(), "data182-revision-pin-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const manifestPath = await manifestFile(root, [pageSpec(override)]);
    const { fetchImpl, calls } = createFetch();
    await assert.rejects(
      prepareWikisourceTrainingCorpus({
        manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
        catalog, fetchImpl, minCodePoints: 20, delayMs: 0
      }),
      expectedError
    );
    assert.equal(calls.length, 1, "debe bloquear antes de solicitar el HTML no aprobado");
  }
});

test("DATA-182 bloquea si cambia la licencia de transcripción desde la revisión aprobada", async t => {
  const root = await mkdtemp(join(tmpdir(), "data182-license-pin-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    expectedTranscriptionLicenseId: "cc-by-4.0"
  })]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /licencia específica de transcripción no coincide con la evidencia revisada/u
  );
  assert.equal(calls.length, 1, "no debe descargar HTML con una licencia distinta");
});

test("DATA-182 exige los tres pins revisados antes de hacer solicitudes de red", async t => {
  const requiredPins = [
    ["expectedPageId", /expectedPageId exacto revisado/u],
    ["expectedRevisionId", /expectedRevisionId exacto revisado/u],
    ["expectedTranscriptionLicenseId", /expectedTranscriptionLicenseId compatible y revisada/u]
  ];
  for (const [field, expectedError] of requiredPins) {
    const root = await mkdtemp(join(tmpdir(), "data182-required-pin-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const page = pageSpec();
    delete page[field];
    const manifestPath = await manifestFile(root, [page]);
    const { fetchImpl, calls } = createFetch();
    await assert.rejects(
      prepareWikisourceTrainingCorpus({
        manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
        catalog, fetchImpl, minCodePoints: 20, delayMs: 0
      }),
      expectedError
    );
    assert.equal(calls.length, 0, field + " debe bloquearse antes de cualquier petición de red");
  }
});

test("DATA-151 bloquea una variante regional sin revisión humana explícita del tag", async t => {
  const root = await mkdtemp(join(tmpdir(), "data151-region-hold-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    languageTag: "en-US",
    sourceEdition: "en"
  })]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /atestación humana independiente/
  );
  assert.equal(calls.length, 0);
});

test("DATA-151 adquiere un tag regional solo con edición y atestación explícitas por obra", async t => {
  const root = await mkdtemp(join(tmpdir(), "data151-region-approved-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    languageTag: "en-US",
    sourceEdition: "en",
    variantReview: {
      status: "approved",
      languageTag: "en-US",
      method: "human-native-language-review",
      reviewerReference: "native-reviewer-001",
      reviewedAt: "2026-12-04",
      evidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
      evidenceReference: "regional-language-review-001"
    }
  })]);
  const { fetchImpl, calls } = createFetch();
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath,
    datasetVersion: "2026-12-04",
    outputRoot: join(root, "private"),
    catalog,
    fetchImpl,
    minCodePoints: 20,
    delayMs: 0
  });
  assert.equal(report.pagesPrepared, 1);
  assert.equal(report.regionalVariantCoverage.status, "exact-tag-per-work-human-attestation");
  assert.deepEqual(report.byTargetTag, { en: 0, "en-US": 1, es: 0 });
  assert.deepEqual(report.regionalVariantCoverage.representedTargetTags, ["en-US"]);
  assert.deepEqual(report.regionalVariantCoverage.missingTargetTags, ["en", "es"]);
  assert.equal(report.regionalVariantCoverage.regionalVariantPageCount, 1);
  assert.equal(new URL(calls[0].url).hostname, "en.wikisource.org");
  const outputPath = join(root, "private", "wikimedia-wikisource", "2026-12-04", "prepared-training.jsonl");
  const record = JSON.parse((await readFile(outputPath, "utf8")).trim());
  assert.equal(record.baseLanguage, "en");
  assert.equal(record.languageTag, "en-US");
  assert.equal(record.languageTagWasExplicit, true);
  assert.equal(record.sourceLanguageCode, "en");
  assert.equal(record.sourceUrl, "https://en.wikisource.org/wiki/A_sample_work");
  assert.equal(record.wikisource.sourceEdition, "en");
  assert.equal(record.wikisource.variantReview.languageTag, "en-US");
  assert.equal(record.wikisource.variantReview.reviewerReference, "native-reviewer-001");
  assert.equal(record.wikisource.variantReviewAssurance, "operator-attested-not-authenticated");
});

test("DATA-151 impide asignar a una variante regional una edición Wikisource de otro idioma base", async t => {
  const root = await mkdtemp(join(tmpdir(), "data151-edition-mismatch-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    languageTag: "en-US",
    sourceEdition: "es",
    variantReview: {
      status: "approved",
      languageTag: "en-US",
      method: "human-native-language-review",
      reviewerReference: "native-reviewer-001",
      reviewedAt: "2026-12-04",
      evidenceUrl: "https://es.wikisource.org/wiki/A_sample_work",
      evidenceReference: "regional-language-review-001"
    }
  })]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-04", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /no pertenece al idioma base declarado/
  );
  assert.equal(calls.length, 0);
});

test("DATA-148 requiere revisión humana por obra y evidencia de derechos HTTPS", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-rights-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const incomplete = pageSpec({
    rightsReview: { status: "pending" },
    workLicenseEvidenceUrl: "not-a-url"
  });
  const manifestPath = await manifestFile(root, [incomplete]);
  const { fetchImpl, calls } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /licencia admitida y evidencia HTTPS/
  );
  assert.equal(calls.length, 0);
});

test("DATA-148 aborta si la API redirige fuera del host de la edición", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-redirect-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec()]);
  const { fetchImpl } = createFetch({ redirectOrigin: "https://example.org" });
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /redirigió fuera/
  );
});

test("DATA-148 rechaza obras repetidas dentro del mismo idioma por hash de texto", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-duplicate-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [
    pageSpec({ pageTitle: "Work One", title: "Work One" }),
    pageSpec({ pageTitle: "Work Two", title: "Work Two", expectedPageId: 74, expectedRevisionId: 915 })
  ]);
  const { fetchImpl } = createFetch();
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /texto duplicado/
  );
});

test("DATA-148 elimina correos y números telefónicos/ISBN antes del staging privado sin cambiar texto restante", () => {
  const result = sanitizeDirectContactDetails(
    "Publicado en 1901. Contacto editor@example.org; teléfono +1 (415) 555-0199; ISBN 978-1-2345-6789-0."
  );
  assert.doesNotMatch(result.text, /editor@example\\.org/iu);
  assert.equal(result.text.includes("415"), false);
  assert.equal(result.text.includes("978-1-2345-6789-0"), false);
  assert.match(result.text, /1901/u);
  assert.equal(result.redactions.emailMatches, 1);
  assert.equal(result.redactions.phoneLikeMatches, 2);
  assert.equal(result.redactions.totalMatches, 3);
});

test("DATA-148 respeta la licencia declarada por página frente al valor por defecto del wiki", () => {
  const resolved = resolveTranscriptionLicense(
    { platformLicenseId: "cc-by-sa-4.0", platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/" },
    {
      expectedTranscriptionLicenseId: "cc-by-sa-3.0",
      declaredTranscriptionLicenseId: "cc-by-sa-3.0",
      licenseEvidenceUrl: "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)"
    }
  );
  assert.equal(resolved.transcriptionLicense, "cc-by-sa-3.0");
  assert.equal(resolved.siteDefaultTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(resolved.evidenceKind, "page-specific-dc-rights-manually-reviewed");
});

test("DATA-148 rechaza una licencia específica por página sin evidencia HTTPS", () => {
  assert.throws(
    () => resolveTranscriptionLicense(
      { platformLicenseId: "cc-by-sa-4.0" },
      { expectedTranscriptionLicenseId: "cc-by-sa-3.0", declaredTranscriptionLicenseId: "cc-by-sa-3.0" }
    ),
    /evidencia HTTPS específica/u
  );
});

test("DATA-148 decodifica entidades numéricas y comunes sin corromper Unicode", () => {
  assert.equal(decodeHtmlEntities("&amp; &nbsp; &#x1F600; &#233;"), "&   😀 é");
  assert.equal(
    extractWikisourceText("<p>Uno &amp; dos.</p><p>Tres &#x1F600;.</p>"),
    "Uno & dos.\n\nTres 😀."
  );
});

test("DATA-148 bloquea una licencia de transcripción ausente o no reconocida por URL canónica", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-license-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec()]);
  const { fetchImpl, calls } = createFetch({
    metadataLicense: { title: "All rights reserved", url: "https://example.org/license" }
  });
  await assert.rejects(
    prepareWikisourceTrainingCorpus({
      manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
      catalog, fetchImpl, minCodePoints: 20, delayMs: 0
    }),
    /licencia de transcripción admitida/
  );
  assert.equal(calls.length, 1);
});

test("DATA-148 reconoce CC BY-SA 3.0 y normaliza la URL relativa devuelta por MediaWiki", async t => {
  const root = await mkdtemp(join(tmpdir(), "data148-cc-by-sa-3-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await manifestFile(root, [pageSpec({
    workLicense: "public-domain",
    workLicenseEvidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
    expectedTranscriptionLicenseId: "cc-by-sa-3.0"
  })]);
  const { fetchImpl } = createFetch({
    metadataLicense: {
      title: "Creative Commons Attribution-Share Alike 3.0",
      url: "//creativecommons.org/licenses/by-sa/3.0/deed.es"
    }
  });
  const report = await prepareWikisourceTrainingCorpus({
    manifestPath, datasetVersion: "2026-12-03", outputRoot: join(root, "private"),
    catalog, fetchImpl, minCodePoints: 20, delayMs: 0
  });
  assert.equal(report.pagesPrepared, 1);
  const path = join(root, "private", "wikimedia-wikisource", "2026-12-03", "prepared-training.jsonl");
  const record = JSON.parse((await readFile(path, "utf8")).trim());
  assert.equal(record.license, "cc-by-sa-3.0");
  assert.equal(record.attributionRequired, true);
  assert.equal(record.wikisource.workLicense, "public-domain");
  assert.equal(record.wikisource.platformLicenseUrl, "https://creativecommons.org/licenses/by-sa/3.0/");
});

test("DATA-148 CLI rejects custom output roots and keeps production output private", async () => {
  await assert.rejects(
    main(["--manifest", "/tmp/manifest.json", "--dataset-version", "2026-12-03", "--output-root", "/tmp/public"]),
    /opción desconocida/
  );
});

test("DATA-148 admite revisión asistida por IA con evidencia por obra sin fingir revisión humana", () => {
  const reviewed = validateRightsReview({
    status: "approved",
    reviewMethod: "assistant-ai-evidence-review",
    jurisdiction: "United States",
    reviewerReference: "assistant-ai",
    reviewedAt: "2026-12-08",
    evidenceUrl: "https://en.wikisource.org/wiki/A_sample_work",
    evidenceReference: "La página identifica la obra y enlaza la evidencia bibliográfica y de dominio público; la edición se contrastó con los metadatos de la fuente.",
    reviewBasis: "La revisión asistida por IA comprueba por obra la identidad del autor, la fecha de fallecimiento, la fecha de publicación y la regla de dominio público aplicable en la jurisdicción declarada. Si cualquiera de estos datos no tiene evidencia verificable, el registro no se aprueba y queda en cuarentena.",
    confidence: "high"
  }, 1);
  assert.equal(reviewed.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(reviewed.reviewerReference, "assistant-ai");
  assert.equal(reviewed.assurance, "assistant-ai-reviewed-not-human-or-legal-certification");
  assert.equal(reviewed.confidence, "high");
  assert.throws(() => validateRightsReview({
    status:"approved", reviewMethod:"assistant-ai-evidence-review",
    jurisdiction:"United States", reviewerReference:"assistant-ai", reviewedAt:"2026-12-08",
    evidenceUrl:"https://en.wikisource.org/wiki/A_sample_work", evidenceReference:"weak",
    reviewBasis:"not enough", confidence:"medium"
  }, 1), /revisión asistida por IA/u);
});

test("DATA-151 admite revisión asistida por IA de una edición regional exacta con evidencia", () => {
  const reviewed = validateRightsReview({
    status:"approved", reviewMethod:"assistant-ai-evidence-review",
    jurisdiction:"United States", reviewerReference:"assistant-ai", reviewedAt:"2026-12-08",
    evidenceUrl:"https://en.wikisource.org/wiki/A_sample_work",
    evidenceReference:"La ficha bibliográfica y la evidencia enlazada identifican la obra, autor y fechas relevantes.",
    reviewBasis:"Se contrastaron autor, fecha de fallecimiento, fecha de publicación y regla de dominio público aplicable en Estados Unidos. La fuente de la obra coincide con la edición declarada y no hay datos contradictorios.",
    confidence:"high"
  }, 1);
  assert.equal(reviewed.assurance, "assistant-ai-reviewed-not-human-or-legal-certification");
});

test("DATA-151 admite revisión regional asistida por IA y la marca sin certificación nativa humana", () => {
  const result = validateVariantReview({
    status:"approved", languageTag:"en-US",
    method:"assistant-ai-locale-evidence-review", reviewerReference:"assistant-ai",
    reviewedAt:"2026-12-08", evidenceUrl:"https://en-US.wikisource.org/wiki/A_sample_work",
    evidenceReference:"La edición fuente es explícitamente en-US y la evidencia de la obra está asociada a esa edición.",
    reviewBasis:"La página pertenece a la edición regional en-US, se verificó el contenido lingüístico y las convenciones regionales visibles; no se infiere la variante desde una página en inglés genérico. Si el contenido no distingue la variante o la evidencia de edición no coincide, se rechaza.",
    confidence:"high"
  }, "en-US", 1);
  assert.equal(result.method, "assistant-ai-locale-evidence-review");
  assert.equal(result.assurance, "assistant-ai-locale-reviewed-not-human-native-speaker-certification");
  assert.equal(result.confidence, "high");
});

test("DATA-218 admits ten exact-pinned Bengali BoroDidi chapters with separate work and transcription rights", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const expected = [
    ["প্রথম", 14822, 1924207],
    ["দ্বিতীয়", 14915, 1924204],
    ["তৃতীয়", 14916, 1924202],
    ["চতুর্থ", 14825, 1924201],
    ["পঞ্চম", 14917, 1924206],
    ["ষষ্ঠ", 14918, 1924208],
    ["সপ্তম", 14919, 1924209],
    ["অষ্টম", 14920, 1924200],
    ["নবম", 14921, 1924205],
    ["দশম", 14823, 1924203]
  ];
  for (const [chapter, pageId, revisionId] of expected) {
    const pageTitle = "বড়দিদি (শরৎচন্দ্র চট্টোপাধ্যায়)/" + chapter + " পরিচ্ছেদ";
    const matches = manifest.pages.filter(page => page.baseLanguage === "bn" && page.pageTitle === pageTitle);
    assert.equal(matches.length, 1, pageTitle);
    const page = matches[0];
    assert.equal(page.languageTag, "bn");
    assert.equal(page.expectedPageId, pageId);
    assert.equal(page.expectedRevisionId, revisionId);
    assert.equal(page.workLicense, "public-domain");
    assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
    assert.equal(page.rightsReview.status, "approved");
    assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
    assert.equal(page.rightsReview.jurisdiction, "Brazil");
    assert.equal(page.rightsReview.confidence, "high");
    assert.match(page.rightsReview.reviewBasis, /1938/u);
    assert.match(page.rightsReview.reviewBasis, /1 January 2009/u);
    assert.match(page.rightsReview.reviewBasis, /site-default metadata/u);
    assert.match(page.rightsReview.reviewBasis, /not human independent review or legal certification/u);
  }
});

test("DATA-30 admits the exact Tamil Pattini Upadesam poem and keeps the prior short page on a quality hold", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const catalog = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json", import.meta.url), "utf8"));
  const matches = manifest.pages.filter(page => page.baseLanguage === "ta" && page.pageTitle === "மகாகவி பாரதியார்/பட்டினி உபதேசம்");
  assert.equal(matches.length, 1);
  const page = matches[0];
  assert.equal(page.languageTag, "ta");
  assert.equal(page.expectedPageId, 538361);
  assert.equal(page.expectedRevisionId, 1641350);
  assert.equal(page.workLicense, "public-domain");
  assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(page.rightsReview.status, "approved");
  assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(page.rightsReview.jurisdiction, "Brazil");
  assert.equal(page.rightsReview.confidence, "high");
  assert.match(page.rightsReview.reviewBasis, /11 September 1921/u);
  assert.match(page.rightsReview.reviewBasis, /1 January 1992/u);
  assert.match(page.rightsReview.reviewBasis, /462 codepoints/u);
  assert.match(page.rightsReview.reviewBasis, /excluding separately authored anthology introductions/u);
  assert.match(page.rightsReview.reviewBasis, /not human independent review or legal certification/u);
  assert.ok(page.rightsReview.additionalEvidenceUrls.includes("https://www.pib.gov.in/newsite/printrelease.aspx?lang=2&reg=3&relid=148927"));
  const held = catalog.qualityHolds.find(candidate => candidate.candidateId === "ta-puthiya-aathichudi-1946");
  assert.ok(held);
  assert.equal(held.pageId, 868);
  assert.equal(held.revisionId, 1965);
  assert.equal(held.holdDecision, "hold-insufficient-useful-text");
  assert.equal(held.trainingAuthorized, false);
});

test("DATA-30 pins Bialik's full Project Ben-Yehuda public-domain poem with exact Wikisource transcription rights", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const matches = manifest.pages.filter(page => page.baseLanguage === "he" && page.pageTitle === "אל הציפור (ביאליק)");
  assert.equal(matches.length, 1);
  const page = matches[0];
  assert.equal(page.languageTag, "he");
  assert.equal(page.expectedPageId, 3736);
  assert.equal(page.expectedRevisionId, 2708764);
  assert.equal(page.workLicense, "public-domain");
  assert.equal(page.workLicenseEvidenceUrl, "https://benyehuda.org/read/20");
  assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(page.transcriptionSource, "Wikisource transcription copied from Project Ben-Yehuda");
  assert.equal(page.sourceTextQualityStatus, "unproofread-transcription");
  assert.equal(page.sourceTextValidationStatus, "pending-acquisition-validation");
  assert.equal(page.rightsReview.status, "approved");
  assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(page.rightsReview.jurisdiction, "Brazil");
  assert.equal(page.rightsReview.confidence, "high");
  assert.match(page.rightsReview.reviewBasis, /נחלת הכלל/u);
  assert.match(page.rightsReview.reviewBasis, /1934/u);
  assert.match(page.rightsReview.reviewBasis, /1 January 2005/u);
  assert.match(page.rightsReview.reviewBasis, /site's default transcription license/u);
  assert.match(page.rightsReview.reviewBasis, /marked unproofread/u);
  assert.match(page.rightsReview.reviewBasis, /not human independent review or legal certification/u);
  assert.ok(page.rightsReview.additionalEvidenceUrls.includes("https://benyehuda.org/page/about"));
});
