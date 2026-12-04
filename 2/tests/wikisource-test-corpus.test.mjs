import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  DEFAULT_MANIFEST,
  fetchWikisourceWithRetry,
  normalizeTranscriptionLicense,
  prepareWikisourceTestCorpus,
  screenCandidateForTesting
} from "../scripts/prepare-wikisource-test-corpus.mjs";

const LANGUAGES = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
];
const catalog = Object.freeze({
  targets: Object.freeze(LANGUAGES.map(baseLanguage => Object.freeze({ baseLanguage, languageTag: baseLanguage }))),
  packages: new Map(LANGUAGES.map(baseLanguage => [
    baseLanguage,
    Object.freeze({ baseLanguage, targetVariantTags: Object.freeze([baseLanguage]) })
  ]))
});
const sampleHtml = [
  "<html><body>",
  "<nav>Do not retain the navigation text.</nav>",
  "<h1>Sample public-domain work</h1>",
  "<p>This is a sufficiently long original literary passage used only to exercise the real source observer.</p>",
  "<p>A second paragraph verifies that extraction preserves boundaries and does not publish the manuscript in reports.</p>",
  "<script>Do not retain script payload.</script>",
  "</body></html>"
].join("");

function candidate(overrides = {}) {
  return {
    baseLanguage: "en",
    languageTag: "en",
    status: "candidate",
    sourceEdition: "en",
    pageTitle: "Sample_work",
    title: "Sample Work",
    author: "Example Author",
    authorDeathYear: 1900,
    firstPublicationYear: 1890,
    sourceEditionYear: 1900,
    authorEvidenceUrl: "https://en.wikisource.org/wiki/Author:Example",
    workEvidenceUrl: "https://en.wikisource.org/wiki/Sample_work",
    ...overrides
  };
}
function manifestRows() {
  return [
    candidate(),
    ...LANGUAGES.filter(language => language !== "en").map(language => ({
      baseLanguage: language,
      languageTag: language,
      status: "pending-source-verification",
      reason: "No verified test candidate in this isolated unit test."
    }))
  ];
}
async function writeManifest(root, candidates) {
  const path = join(root, "manifest.json");
  await writeFile(path, JSON.stringify({
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource-test-only",
    purpose: "test-only-not-training-not-data30",
    candidates
  }), "utf8");
  return path;
}
function response(url, body, contentType = "application/json") {
  return {
    ok: true,
    status: 200,
    url,
    headers: { get(name) { return name.toLowerCase() === "content-type" ? contentType : null; } },
    async text() { return body; }
  };
}
function fakeFetch() {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    const parsed = new URL(url);
    if (parsed.pathname.endsWith("/bare")) {
      return response(parsed.origin + parsed.pathname, JSON.stringify({
        id: 42,
        title: "Sample Work",
        latest: { id: 99, timestamp: "2026-12-03T20:00:00Z" },
        content_model: "wikitext",
        license: {
          title: "Creative Commons Attribution-ShareAlike 4.0",
          url: "https://creativecommons.org/licenses/by-sa/4.0/"
        }
      }));
    }
    if (parsed.pathname.endsWith("/html")) {
      return response(parsed.origin + parsed.pathname, sampleHtml, "text/html; charset=utf-8");
    }
    return { ok: false, status: 404, url: parsed.origin + parsed.pathname, headers: { get: () => null }, text: async () => "" };
  };
  return { fetchImpl, calls };
}

test("DATA-154 respeta Retry-After y limita la frecuencia de peticiones entre endpoints", async () => {
  let calls = 0;
  const waits = [];
  const fakeClock = { value: 0 };
  const retryFetch = async () => {
    calls += 1;
    if (calls === 1) {
      return {
        ok: false,
        status: 429,
        headers: { get(name) { return name.toLowerCase() === "retry-after" ? "0" : null; } }
      };
    }
    return { ok: true, status: 200 };
  };
  const retryResult = await fetchWikisourceWithRetry(retryFetch, "https://en.wikisource.org/test", {}, {
    requestDelayMs: 0,
    maxRetries: 1,
    state: { lastRequestStartedAt: null },
    clock: () => fakeClock.value,
    wait: async milliseconds => { waits.push(milliseconds); fakeClock.value += milliseconds; }
  });
  assert.equal(retryResult.status, 200);
  assert.equal(calls, 2);
  assert.deepEqual(waits, [0, 0]);

  const pacingState = { lastRequestStartedAt: null };
  let pacedCalls = 0;
  const okFetch = async () => ({ ok: true, status: 200, call: ++pacedCalls });
  await fetchWikisourceWithRetry(okFetch, "https://en.wikisource.org/one", {}, {
    requestDelayMs: 2_000, maxRetries: 0, state: pacingState,
    clock: () => fakeClock.value,
    wait: async milliseconds => { waits.push(milliseconds); fakeClock.value += milliseconds; }
  });
  await fetchWikisourceWithRetry(okFetch, "https://en.wikisource.org/two", {}, {
    requestDelayMs: 2_000, maxRetries: 0, state: pacingState,
    clock: () => fakeClock.value,
    wait: async milliseconds => { waits.push(milliseconds); fakeClock.value += milliseconds; }
  });
  assert.equal(pacedCalls, 2);
  assert.equal(waits.at(-1), 2_000);
});

test("DATA-154 normaliza la licencia de transcripción CC BY-SA aunque la URL termine en barra", () => {
  assert.deepEqual(
    normalizeTranscriptionLicense({
      title: "Creative Commons Attribution-ShareAlike 4.0",
      url: "https://creativecommons.org/licenses/by-sa/4.0/"
    }),
    {
      id: "cc-by-sa-4.0",
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
      declaredUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      title: "Creative Commons Attribution-ShareAlike 4.0"
    }
  );
  assert.equal(
    normalizeTranscriptionLicense({
      title: "Not an allowed licence",
      url: "https://example.org/licenses/by-sa/4.0"
    }),
    null
  );
  for (const locale of ["en", "es", "zh", "pt-br"]) {
    const localized = normalizeTranscriptionLicense({
      title: "Creative Commons Attribution-ShareAlike 4.0",
      url: "https://creativecommons.org/licenses/by-sa/4.0/deed." + locale
    });
    assert.equal(localized.id, "cc-by-sa-4.0");
    assert.equal(localized.url, "https://creativecommons.org/licenses/by-sa/4.0/");
    assert.equal(localized.declaredUrl, "https://creativecommons.org/licenses/by-sa/4.0/deed." + locale);
  }
});

test("DATA-154 keeps the Brazilian life-plus-70 and US pre-1931 screen conservative", () => {
  assert.equal(screenCandidateForTesting(candidate()).eligibleForTestDownload, true);
  assert.deepEqual(
    screenCandidateForTesting(candidate({ authorDeathYear: 1956 })).reasons,
    ["author-death-too-recent-for-BR-life-plus-70-2026"]
  );
  assert.deepEqual(
    screenCandidateForTesting(candidate({ sourceEditionYear: 1937 })).reasons,
    ["source-edition-after-conservative-US-1930-cutoff"]
  );
  assert.equal(screenCandidateForTesting(candidate({ firstPublicationYear: 1931 })).eligibleForTestDownload, false);
});

test("DATA-154 acquires one real revision into private test staging and runs the Area 2 observer", async t => {
  const root = await mkdtemp(join(tmpdir(), "data154-wikisource-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await writeManifest(root, manifestRows());
  const { fetchImpl, calls } = fakeFetch();
  const report = await prepareWikisourceTestCorpus({
    manifestPath,
    datasetVersion: "test-snapshot",
    outputRoot: join(root, "private"),
    catalog,
    fetchImpl,
    minCodePoints: 30,
    delayMs: 0,
    requestDelayMs: 0
  });

  assert.equal(report.status, "completed-with-real-test-candidates-pending-rights-review");
  assert.equal(report.acquiredDocuments, 1);
  assert.equal(report.representedBaseLanguages, 1);
  assert.deepEqual(report.missingBaseLanguages.length, 29);
  assert.equal(report.quality.sourceTextProcessedByRealObserver, true);
  assert.equal(report.licensing.rightsCertified, false);
  assert.equal(report.separation.data30InventoryEffect, "none");
  assert.equal(report.separation.gData30Effect, "none");
  assert.equal(report.separation.comprehension30Enabled, false);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(calls[1].options.redirect, "error");
  assert.match(calls[1].url, /revision\/99\/html$/u);

  const directory = join(root, "private", "test-snapshot");
  const rows = (await readFile(join(directory, "prepared-test-corpus.jsonl"), "utf8"))
    .trim().split("\n").map(line => JSON.parse(line));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].pageId, 42);
  assert.equal(rows[0].revisionId, 99);
  assert.equal(rows[0].purpose, "test-only-not-training-not-data30");
  assert.equal(rows[0].candidateStatus, "candidate-only-pending-independent-rights-review");
  assert.equal(rows[0].transcriptionLicense, "cc-by-sa-4.0");
  assert.equal(rows[0].attributionRequired, true);
  assert.equal(rows[0].text.includes("sufficiently long original literary passage"), true);

  const publicReport = await readFile(join(directory, "preparation-report.json"), "utf8");
  assert.equal(publicReport.includes("sufficiently long original literary passage"), false);
  assert.equal(publicReport.includes(rows[0].textSha256), false);
});

test("DATA-154 does not download pending rows or infer regional tags", async t => {
  const root = await mkdtemp(join(tmpdir(), "data154-pending-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const rows = LANGUAGES.map(language => ({
    baseLanguage: language,
    languageTag: language,
    status: "pending-source-verification",
    reason: "No verified work source."
  }));
  const manifestPath = await writeManifest(root, rows);
  const { fetchImpl, calls } = fakeFetch();
  await assert.rejects(
    prepareWikisourceTestCorpus({
      manifestPath, datasetVersion: "pending-only", outputRoot: join(root, "private"),
      catalog, fetchImpl, delayMs: 0, requestDelayMs: 0
    }),
    /zero real pages were acquired/
  );
  assert.equal(calls.length, 0);
});

test("DATA-154 rejects a regional language tag instead of copying base text into it", async t => {
  const root = await mkdtemp(join(tmpdir(), "data154-regional-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const candidates = manifestRows();
  candidates[0] = candidate({ languageTag: "en-US", baseLanguage: "en" });
  const manifestPath = await writeManifest(root, candidates);
  const { fetchImpl, calls } = fakeFetch();
  await assert.rejects(
    prepareWikisourceTestCorpus({
      manifestPath, datasetVersion: "regional-reject", outputRoot: join(root, "private"),
      catalog, fetchImpl, delayMs: 0
    }),
    /one exact base tag/
  );
  assert.equal(calls.length, 0);
});


test("DATA-165 registra candidatos HTML recuperados con edición y evidencia anteriores a 1931", async () => {
  const manifest = JSON.parse(await readFile(DEFAULT_MANIFEST, "utf8"));
  assert.equal(manifest.candidates.length, 30);
  const byLanguage = new Map(manifest.candidates.map(item => [item.baseLanguage, item]));
  assert.equal(byLanguage.size, 30);

  const expected = [
    {
      language: "zh", pageTitle: "故乡", edition: 1921,
      evidence: "https://zh.wikisource.org/zh-hans/故乡"
    },
    {
      language: "ru", pageTitle: "Евгений Онегин (Пушкин)/1837 (ДО)/Глава 1", edition: 1837,
      evidence: "https://ru.wikisource.org/wiki/Евгений_Онегин_(Пушкин)/1837_(ДО)/Глава_1"
    },
    {
      language: "nl", pageTitle: "Max Havelaar/Manuscriptindeling/Deel 29", edition: 1881,
      evidence: "https://nl.wikisource.org/wiki/Max_Havelaar/Manuscriptindeling/Deel_29"
    },
    {
      language: "th", pageTitle: "นิราศเมืองเพชร", edition: 1923,
      evidence: "https://th.wikisource.org/wiki/ไฟล์:ประชุมนิราศ_(๒)_-_๒๔๖๖.pdf"
    },
    {
      language: "el", pageTitle: "Η καταστροφή των Ψαρών", edition: 1824,
      evidence: "https://el.wikisource.org/wiki/Η_καταστροφή_των_Ψαρών"
    },
    {
      language: "da", pageTitle: "Nattergalen", edition: 1843,
      evidence: "https://da.wikisource.org/wiki/Nattergalen"
    }
  ];

  for (const item of expected) {
    const candidateRow = byLanguage.get(item.language);
    assert.ok(candidateRow, "missing base language " + item.language);
    assert.equal(candidateRow.status, "candidate");
    assert.equal(candidateRow.languageTag, item.language);
    assert.equal(candidateRow.sourceEdition, item.language);
    assert.equal(candidateRow.pageTitle, item.pageTitle);
    assert.equal(candidateRow.sourceEditionYear, item.edition);
    assert.ok(candidateRow.firstPublicationYear <= 1930);
    assert.ok(candidateRow.authorDeathYear <= 1955);
    assert.equal(candidateRow.workEvidenceUrl, item.evidence);
    assert.ok(candidateRow.authorEvidenceUrl.startsWith("https://"));
    assert.equal(screenCandidateForTesting(candidateRow).eligibleForTestDownload, true);
  }
});
