import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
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
    ownerAuthorization: "OWNER-APPROVED-TEST-CORPUS-2026-12-03",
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
  assert.deepEqual(waits, [], "zero-delay retry and pacing must not create timers");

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
  const fakeClock = { value: 0 };
  const requestWaits = [];
  const report = await prepareWikisourceTestCorpus({
    manifestPath,
    datasetVersion: "test-snapshot",
    outputRoot: join(root, "private"),
    catalog,
    fetchImpl,
    minCodePoints: 30,
    delayMs: 0,
    requestDelayMs: 2_000,
    clock: () => fakeClock.value,
    wait: async milliseconds => { requestWaits.push(milliseconds); fakeClock.value += milliseconds; }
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
  assert.deepEqual(requestWaits, [2_000], "the HTML revision request must share pacing with the preceding metadata request");
  assert.equal(report.ownerAuthorization, "OWNER-APPROVED-TEST-CORPUS-2026-12-03");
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


test("DATA-166 retries transient HTTP and network failures without dropping the shared request lease", async () => {
  const { fetchWikisourceWithRetry } = await import("../scripts/prepare-wikisource-test-corpus.mjs");
  const waits = [];
  const state = { lastRequestStartedAt: null };
  let attempts = 0;
  const response = await fetchWikisourceWithRetry(async () => {
    attempts += 1;
    if (attempts === 1) throw new TypeError("temporary network reset");
    if (attempts === 2) return { status: 503, headers: { get: () => "0" } };
    return { ok: true, status: 200, url: "https://en.wikisource.org/test", headers: { get: () => null }, text: async () => "ok" };
  }, "https://en.wikisource.org/test", { method: "GET" }, {
    requestDelayMs: 0,
    maxRetries: 3,
    state,
    clock: () => attempts * 100,
    wait: async ms => { waits.push(ms); }
  });
  assert.equal(response.status, 200);
  assert.equal(attempts, 3);
  assert.equal(state.lastRequestStartedAt, 200);
  assert.deepEqual(waits, [2000]);
});

test("DATA-166 requires the exact owner authorization ID before any external page is fetched", async () => {
  const { readFile } = await import("node:fs/promises");
  const { dirname, resolve } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const script = await readFile(resolve(dirname(fileURLToPath(import.meta.url)), "../scripts/prepare-wikisource-test-corpus.mjs"), "utf8");
  assert.ok(script.includes('ownerAuthorization !== "OWNER-APPROVED-TEST-CORPUS-2026-12-03"'));
  assert.match(script, /state: requestPacingState/u);
  assert.match(script, /privateOutput/u);
  assert.match(script, /rightsCertified: false/u);
});


test("DATA-166 rejects a manifest without the exact owner approval before making network calls", async t => {
  const root = await mkdtemp(join(tmpdir(), "data166-owner-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifestPath = await writeManifest(root, manifestRows());
  const body = JSON.parse(await readFile(manifestPath, "utf8"));
  body.ownerAuthorization = "OWNER-APPROVED-TEST-CORPUS-OTHER";
  await writeFile(manifestPath, JSON.stringify(body), "utf8");
  const { fetchImpl, calls } = fakeFetch();
  await assert.rejects(
    prepareWikisourceTestCorpus({
      manifestPath, datasetVersion: "wrong-approval", outputRoot: join(root, "private"),
      catalog, fetchImpl, delayMs: 0
    }),
    /manifest must declare the 30-language test-only contract/
  );
  assert.equal(calls.length, 0);
});

test("DATA-166 keeps the Swedish replacement candidate on the documented 1902 Jerusalem edition", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/external-training-sources/wikisource-test-candidates-30.json", import.meta.url), "utf8"));
  const row = manifest.candidates.find(item => item.baseLanguage === "sv");
  assert.ok(row, "Swedish base language row must exist");
  assert.equal(row.status, "candidate");
  assert.equal(row.sourceEdition, "sv");
  assert.equal(row.languageTag, "sv");
  assert.equal(row.pageTitle, "Jerusalem/Kapitel 18");
  assert.equal(row.sourceEditionYear, 1902);
  assert.equal(row.firstPublicationYear, 1901);
  assert.equal(row.author, "Selma Lagerlöf");
  assert.equal(row.authorDeathYear, 1940);
  assert.equal(row.workEvidenceUrl, "https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemII/sida/III/etext");
});

test("DATA-166 pins the Chinese 1922 periodical publication of 匆匆", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/external-training-sources/wikisource-test-candidates-30.json", import.meta.url), "utf8"));
  const row = manifest.candidates.find(item => item.baseLanguage === "zh");
  assert.ok(row, "Chinese base language row must exist");
  assert.equal(row.status, "candidate");
  assert.equal(row.sourceEdition, "zh");
  assert.equal(row.languageTag, "zh");
  assert.equal(row.pageTitle, "匆匆");
  assert.equal(row.sourceEditionYear, 1922);
  assert.equal(row.firstPublicationYear, 1922);
  assert.equal(row.author, "朱自清 (Zhu Ziqing)");
  assert.equal(row.authorDeathYear, 1948);
  assert.equal(row.workEvidenceUrl, "https://zh.wikisource.org/zh-hans/匆匆");
});

test("DATA-166 pins the Persian 1857 Paris edition of Mantiq al-Tayr", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/external-training-sources/wikisource-test-candidates-30.json", import.meta.url), "utf8"));
  const row = manifest.candidates.find(item => item.baseLanguage === "fa");
  assert.ok(row, "Persian base language row must exist");
  assert.equal(row.status, "candidate");
  assert.equal(row.sourceEdition, "fa");
  assert.equal(row.languageTag, "fa");
  assert.equal(row.pageTitle, "منطق‌الطیر/فی نعت سیدالمرسلین");
  assert.equal(row.sourceEditionYear, 1857);
  assert.equal(row.firstPublicationYear, 1857);
  assert.equal(row.author, "Farid al-Din Attar");
  assert.equal(row.authorDeathYear, 1221);
  assert.equal(row.workEvidenceUrl, "https://fa.wikisource.org/wiki/منطق‌الطیر");
});

test("DATA-166 pins the transcribed Turkish page to the exact 1897 Mai ve Siyah edition", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/external-training-sources/wikisource-test-candidates-30.json", import.meta.url), "utf8"));
  const row = manifest.candidates.find(item => item.baseLanguage === "tr");
  assert.ok(row, "Turkish base language row must exist");
  assert.equal(row.status, "candidate");
  assert.equal(row.sourceEdition, "tr");
  assert.equal(row.languageTag, "tr");
  assert.equal(row.pageTitle, "Sayfa:Mai ve Siyah (1897).pdf/7");
  assert.equal(row.sourceEditionYear, 1897);
  assert.equal(row.firstPublicationYear, 1897);
  assert.equal(row.author, "Halit Ziya Uşaklıgil");
  assert.equal(row.authorDeathYear, 1945);
  assert.equal(row.workEvidenceUrl, "https://tr.wikisource.org/wiki/Dizin:Mai_ve_Siyah_(1897).pdf");
});

test("DATA-166 pins the Indonesian Student Hidjo serial and 1919 book edition", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/external-training-sources/wikisource-test-candidates-30.json", import.meta.url), "utf8"));
  const row = manifest.candidates.find(item => item.baseLanguage === "id");
  assert.ok(row, "Indonesian base language row must exist");
  assert.equal(row.status, "candidate");
  assert.equal(row.sourceEdition, "id");
  assert.equal(row.languageTag, "id");
  assert.equal(row.pageTitle, "Student Hidjo");
  assert.equal(row.firstPublicationYear, 1918);
  assert.equal(row.sourceEditionYear, 1919);
  assert.equal(row.author, "Marco Kartodikromo");
  assert.equal(row.authorDeathYear, 1932);
  assert.equal(row.workEvidenceUrl, "https://ensiklopedia.kemendikdasmen.go.id/sastra/artikel/Student_Hidjo");
});

test("DATA-166 publishes only safe per-language outcomes and caps both HTTP endpoint timeouts", async () => {
  const { readFile } = await import("node:fs/promises");
  const { dirname, resolve } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const script = await readFile(resolve(dirname(fileURLToPath(import.meta.url)), "../scripts/prepare-wikisource-test-corpus.mjs"), "utf8");
  assert.equal((script.match(/AbortSignal\.timeout\(20_000\)/gu) ?? []).length, 2);
  assert.match(script, /DATA-166_OUTCOME/u);
  assert.match(script, /JSON\.stringify\(outcomes\.at\(-1\)\)/u);
  assert.doesNotMatch(script, /console\.log\(.*\btext\b.*\)/u);
});

test("DATA-166 uses shorter documented replacements for the four timeout languages", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/external-training-sources/wikisource-test-candidates-30.json", import.meta.url), "utf8"));
  const expected = {
    ru: ["Воды глубокие (Пушкин)", 1930, 1930, "Александр Сергеевич Пушкин", 1837],
    nl: ["De Génestet/Een liedje aan een jong student", 1877, 1877, "P.A. de Génestet", 1861],
    fa: ["منطق‌الطیر/فی نعت سیدالمرسلین", 1857, 1857, "Farid al-Din Attar", 1221],
    ro: ["Somnoroase păsărele...", 1883, 1884, "Mihai Eminescu", 1889]
  };
  for (const [language, [pageTitle, firstYear, editionYear, author, deathYear]] of Object.entries(expected)) {
    const row = manifest.candidates.find(item => item.baseLanguage === language);
    assert.ok(row, language + " base language row must exist");
    assert.equal(row.status, "candidate");
    assert.equal(row.sourceEdition, language);
    assert.equal(row.languageTag, language);
    assert.equal(row.pageTitle, pageTitle);
    assert.equal(row.firstPublicationYear, firstYear);
    assert.equal(row.sourceEditionYear, editionYear);
    assert.equal(row.author, author);
    assert.equal(row.authorDeathYear, deathYear);
    assert.ok(row.workEvidenceUrl.startsWith("https://"));
    assert.ok(row.authorEvidenceUrl.startsWith("https://"));
  }
});

test("DATA-166 emits only structured per-language outcome diagnostics", async () => {
  const { readFile } = await import("node:fs/promises");
  const { dirname, resolve } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const source = await readFile(resolve(dirname(fileURLToPath(import.meta.url)), "../scripts/prepare-wikisource-test-corpus.mjs"), "utf8");
  const count = [...source.matchAll(/process\\.stdout\\.write\\("DATA-166_OUTCOME "/gu)].length;
  assert.equal(count, 3, "the two pending/block paths and one terminal outcome path must emit a diagnostic");
  assert.equal([...source.matchAll(/JSON\\.stringify\\(outcomes\\.at\\(-1\\)\\)/gu)].length, 3);
  assert.doesNotMatch(source, /DATA-166_OUTCOME[^\\n]*\\.text(?:Sha256)?/u);
});;
