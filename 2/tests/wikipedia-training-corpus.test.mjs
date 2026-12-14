import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  acquireWikipediaTrainingCorpus,
  buildWikipediaApiUrl,
  buildWikipediaSiteInfoUrl,
  MAX_DOCUMENTS_PER_LANGUAGE,
  classifyWikipediaSiteLicense,
  classifyWikipediaPageLanguage,
  prepareWikipediaApiPage
} from "../scripts/acquire-wikipedia-training-corpus.mjs";
import { assertArea2WikipediaPreparedRecords } from "../scripts/external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const rights40 = {
  text: "Creative Commons Attribution-ShareAlike 4.0 International License",
  url: "https://creativecommons.org/licenses/by-sa/4.0/"
};
const rights30 = {
  text: "Creative Commons Attribution-ShareAlike 3.0 Unported License",
  url: "https://creativecommons.org/licenses/by-sa/3.0/"
};
const bodyFor = (language, index = 1) =>
  (language + " Wikipedia article introduction contains descriptive prose and factual context for source sample " +
    index + ". ").repeat(12);
const requireHash = value => createHash("sha256").update(value, "utf8").digest("hex");

function pageFor(language, index = 1) {
  const title = "DATA-30 sample " + language + " " + index;
  return {
    ns: 0,
    pageid: 1000 + index,
    title,
    pagelanguage: language === "no" ? "nb" : language,
    contentmodel: "wikitext",
    fullurl: "https://" + language + ".wikipedia.org/wiki/" + encodeURIComponent(title).replaceAll("%20", "_"),
    extract: bodyFor(language, index),
    revisions: [{
      revid: 9000 + index,
      timestamp: "2026-12-13T10:00:00Z",
      sha1: (String(index).padStart(40, "a")).slice(-40)
    }]
  };
}

test("Wikipedia API query is public, exact-language, namespace-zero and metadata-pinned", () => {
  assert.equal(MAX_DOCUMENTS_PER_LANGUAGE, 30);
  const url = new URL(buildWikipediaApiUrl("ja", 10));
  assert.equal(url.origin, "https://ja.wikipedia.org");
  assert.equal(url.pathname, "/w/api.php");
  assert.equal(url.searchParams.get("action"), "query");
  assert.equal(url.searchParams.get("generator"), "random");
  assert.equal(url.searchParams.get("grnnamespace"), "0");
  assert.equal(url.searchParams.get("grnlimit"), "10");
  assert.equal(url.searchParams.get("meta"), null);
  assert.equal(url.searchParams.get("siprop"), null);
  assert.equal(url.searchParams.get("rvprop"), "ids|timestamp|sha1");
  const siteInfoUrl = new URL(buildWikipediaSiteInfoUrl("ja"));
  assert.equal(siteInfoUrl.origin, "https://ja.wikipedia.org");
  assert.equal(siteInfoUrl.searchParams.get("action"), "query");
  assert.equal(siteInfoUrl.searchParams.get("meta"), "siteinfo");
  assert.equal(siteInfoUrl.searchParams.get("siprop"), "rightsinfo");
  assert.equal(siteInfoUrl.searchParams.get("generator"), null);
  assert.equal(url.searchParams.get("explaintext"), "1");
  assert.equal(url.searchParams.get("exintro"), "1");
  assert.throws(() => buildWikipediaApiUrl("ja-JP", 10), /base-language code/u);
  assert.throws(() => buildWikipediaApiUrl("en", 11), /capped at 10/u);
});

test("site rightsinfo accepts only explicit CC BY-SA 3.0 or 4.0", () => {
  assert.deepEqual(classifyWikipediaSiteLicense(rights40), {
    status: "approved",
    licenseId: "cc-by-sa-4.0",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/"
  });
  assert.equal(classifyWikipediaSiteLicense(rights30).licenseId, "cc-by-sa-3.0");
  assert.equal(classifyWikipediaSiteLicense({
    text: "Creative Commons Attribution 4.0 International",
    url: "https://creativecommons.org/licenses/by/4.0/"
  }).status, "blocked");
  assert.equal(classifyWikipediaSiteLicense({
    text: "Creative Commons Attribution-ShareAlike 4.0",
    url: "https://example.org/licenses/by-sa/4.0/"
  }).status, "blocked");
  assert.equal(classifyWikipediaSiteLicense(null).status, "blocked");
});

test("maps only the no-to-nb Wikipedia content-language alias while preserving provenance", () => {
  assert.deepEqual(classifyWikipediaPageLanguage("en", "en"), {
    accepted: true, mapping: "exact-wiki-language-code"
  });
  assert.deepEqual(classifyWikipediaPageLanguage("no", "nb"), {
    accepted: true, mapping: "no-base-to-nb-wikipedia-content-language"
  });
  assert.equal(classifyWikipediaPageLanguage("no", "nn").accepted, false);
  assert.equal(classifyWikipediaPageLanguage("zh", "zh-hant").accepted, false);
  const prepared = prepareWikipediaApiPage("no", pageFor("no"), rights40, "2026-12-13T12:00:00.000Z");
  assert.equal(prepared.accepted, true, JSON.stringify(prepared));
  assert.equal(prepared.record.baseLanguage, "no");
  assert.equal(prepared.record.languageTag, "no");
  assert.equal(prepared.record.sourceWikiLanguageCode, "nb");
  assert.equal(prepared.record.sourceLanguageMapping, "no-base-to-nb-wikipedia-content-language");
});

test("page preparation pins language, revision, license, source and history attribution", () => {
  const prepared = prepareWikipediaApiPage("en", pageFor("en"), rights40, "2026-12-13T12:00:00.000Z");
  assert.equal(prepared.accepted, true);
  const row = prepared.record;
  assert.equal(row.datasetId, "wikimedia-wikipedia");
  assert.equal(row.baseLanguage, "en");
  assert.equal(row.languageTag, "en");
  assert.equal(row.languageTagWasExplicit, false);
  assert.equal(row.pageTitle, "DATA-30 sample en 1");
  assert.equal(row.license, "cc-by-sa-4.0");
  assert.equal(row.pageId, 1001);
  assert.equal(row.revisionId, 9001);
  assert.equal(row.sourceRevisionSha1, "a".repeat(39) + "1");
  assert.match(row.sourceUrl, /^https:\/\/en\.wikipedia\.org\/wiki\//u);
  assert.match(row.revisionUrl, /oldid=9001/u);
  assert.match(row.attributionUrl, /action=history/u);
  assert.equal(row.split, "train");
  assert.equal(row.sampleLimit, 8);
  assert.equal(row.textSha256.length, 64);
  assert.equal(row.text, bodyFor("en").trim());
  assert.equal(row.rawExtractSha256, requireHash(bodyFor("en")));
  assert.deepEqual(row.textTransformations, ["trim-boundary-whitespace"]);
  assert.equal(prepareWikipediaApiPage("en", { ...pageFor("en"), pagelanguage: "de" }, rights40,
    "2026-12-13T12:00:00.000Z").accepted, false);
  assert.equal(prepareWikipediaApiPage("en", { ...pageFor("en"), ns: 1 }, rights40,
    "2026-12-13T12:00:00.000Z").accepted, false);
  assert.equal(prepareWikipediaApiPage("en", { ...pageFor("en"), pageprops: { disambiguation: "" } }, rights40,
    "2026-12-13T12:00:00.000Z").accepted, false);
  assert.equal(prepareWikipediaApiPage("en", pageFor("en"), {
    text: "All rights reserved", url: "https://example.org/"
  }, "2026-12-13T12:00:00.000Z").accepted, false);
});

test("acquires private article introductions across all 30 languages and rechecks every row at training", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-wikipedia-"));
  try {
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const datasetVersion = new Date().toISOString().slice(0, 10);
    const calls = [];
    const siteInfoCalls = [];
    const delays = [];
    const result = await acquireWikipediaTrainingCorpus({
      privateRoot: join(directory, "private"),
      reportPath: join(directory, "private", "report.json"),
      datasetVersion,
      maxDocumentsPerLanguage: 1,
      delayMs: 0,
      catalog,
      sleepImpl: async ms => { delays.push(ms); },
      fetchImpl: async url => {
        const parsed = new URL(url);
        const language = parsed.hostname.split(".")[0];
        if (parsed.searchParams.get("meta") === "siteinfo") {
          siteInfoCalls.push(language);
          return {
            ok: true, status: 200, headers: { get: () => null },
            async json() { return { query: { rightsinfo: rights40 } }; }
          };
        }
        calls.push(language);
        return {
          ok: true, status: 200, headers: { get: () => null },
          async json() {
            return { query: { pages: [pageFor(language, catalog.packages.size + calls.length)] } };
          }
        };
      }
    });
    assert.equal(result.report.languageCount, 30);
    assert.equal(result.report.representedLanguages.length, 30);
    assert.equal(result.report.acceptedDocuments, 30, JSON.stringify(result.report));
    assert.equal(calls.length, 30);
    assert.equal(siteInfoCalls.length, 30);
    assert.equal(result.report.siteInfoRequestCount, 30);
    assert.equal(Object.keys(result.report.siteLicensesByLanguage).length, 30);
    assert.equal(delays.length, 0);
    assert.equal(result.report.trainingOnly, true);
    assert.equal(result.report.attributionRequired, true);
    assert.equal(result.report.sourceTextIncludedInReport, false);
    assert.equal(JSON.stringify(result.report).includes(bodyFor("en")), false);
    const jsonl = await readFile(result.preparedPath, "utf8");
    const rows = jsonl.trimEnd().split("\n").map(line => JSON.parse(line));
    assert.equal(rows.length, 30);
    assert.equal(assertArea2WikipediaPreparedRecords(rows), true);
    const broken = structuredClone(rows);
    broken[0].textSha256 = "0".repeat(64);
    assert.throws(() => assertArea2WikipediaPreparedRecords(broken), /integrity/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});



test("strict Wikipedia acquisition still fails closed when any wiki lacks an approved CC BY-SA site declaration", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-wikipedia-strict-license-"));
  try {
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const datasetVersion = new Date().toISOString().slice(0, 10);
    await assert.rejects(acquireWikipediaTrainingCorpus({
      privateRoot: join(directory, "private"),
      datasetVersion,
      maxDocumentsPerLanguage: 1,
      delayMs: 0,
      catalog,
      sleepImpl: async () => {},
      fetchImpl: async url => {
        const parsed = new URL(url);
        const language = parsed.hostname.split(".")[0];
        if (parsed.searchParams.get("meta") === "siteinfo") {
          return {
            ok: true, status: 200, headers: { get: () => null },
            async json() {
              return { query: { rightsinfo: language === "ar"
                ? { text: "GNU Free Documentation License", url: "https://www.gnu.org/copyleft/fdl.html" }
                : rights40 } };
            }
          };
        }
        throw new Error("Strict mode must not request page text from the blocked wiki.");
      }
    }), /ar no declara una licencia CC BY-SA compatible/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("optional Wikipedia acquisition skips a wiki without CC BY-SA while retaining a truthful 29-language subset", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-wikipedia-partial-license-"));
  try {
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const datasetVersion = new Date().toISOString().slice(0, 10);
    const pageCalls = [];
    const siteInfoCalls = [];
    const result = await acquireWikipediaTrainingCorpus({
      privateRoot: join(directory, "private"),
      reportPath: join(directory, "private", "report.json"),
      datasetVersion,
      maxDocumentsPerLanguage: 1,
      delayMs: 0,
      allowPartialLanguages: true,
      catalog,
      sleepImpl: async () => {},
      fetchImpl: async url => {
        const parsed = new URL(url);
        const language = parsed.hostname.split(".")[0];
        if (parsed.searchParams.get("meta") === "siteinfo") {
          siteInfoCalls.push(language);
          return {
            ok: true, status: 200, headers: { get: () => null },
            async json() {
              return { query: { rightsinfo: language === "ar"
                ? { text: "GNU Free Documentation License", url: "https://www.gnu.org/copyleft/fdl.html" }
                : rights40 } };
            }
          };
        }
        pageCalls.push(language);
        return {
          ok: true, status: 200, headers: { get: () => null },
          async json() { return { query: { pages: [pageFor(language, 20000 + pageCalls.length)] } }; }
        };
      }
    });
    assert.equal(siteInfoCalls.length, 30);
    assert.equal(result.report.siteInfoRequestCount, 30);
    assert.equal(result.report.pageQueryLanguages.length, 29);
    assert.equal(result.report.apiRequestCount, 29);
    assert.equal(result.report.languageCount, 29);
    assert.equal(result.report.acceptedDocuments, 29);
    assert.equal(result.report.allowPartialLanguages, true);
    assert.equal(pageCalls.length, 29);
    assert.equal(pageCalls.includes("ar"), false);
    assert.deepEqual(result.report.siteLicenseStatusesByLanguage.ar, {
      status: "blocked", reason: "site-license-not-cc-by-sa"
    });
    assert.equal(result.report.blockedLanguages.ar.status, "blocked");
    assert.equal(result.report.representedLanguages.includes("ar"), false);
    const jsonl = await readFile(result.preparedPath, "utf8");
    const rows = jsonl.split(/\\r?\\n/u).filter(line => line.length > 0).map(line => JSON.parse(line));
    assert.equal(rows.length, 29);
    assert.equal(assertArea2WikipediaPreparedRecords(rows, { requireAllBaseLanguages: false }), true);
    assert.throws(() => assertArea2WikipediaPreparedRecords(rows), /30 base languages/u);
    assert.ok(rows.every(row => row.license === "cc-by-sa-4.0"));
    assert.ok(rows.every(row => row.baseLanguage !== "ar"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("acquires more than one anonymous API batch per language without exceeding 10 pages per request", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-wikipedia-batches-"));
  try {
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const datasetVersion = new Date().toISOString().slice(0, 10);
    const requestsByLanguage = new Map();
    const requestLimits = [];
    const result = await acquireWikipediaTrainingCorpus({
      privateRoot: join(directory, "private"),
      reportPath: join(directory, "private", "report.json"),
      datasetVersion,
      maxDocumentsPerLanguage: 11,
      delayMs: 0,
      catalog,
      fetchImpl: async url => {
        const parsed = new URL(url);
        const language = parsed.hostname.split(".")[0];
        if (parsed.searchParams.get("meta") === "siteinfo") {
          return {
            ok: true, status: 200, headers: { get: () => null },
            async json() { return { query: { rightsinfo: rights40 } }; }
          };
        }
        const limit = Number(parsed.searchParams.get("grnlimit"));
        requestLimits.push(limit);
        assert.ok(limit >= 1 && limit <= 10);
        const requestNumber = (requestsByLanguage.get(language) ?? 0) + 1;
        requestsByLanguage.set(language, requestNumber);
        const start = (requestNumber - 1) * 10 + 1;
        return {
          ok: true,
          status: 200,
          headers: { get: () => null },
          async json() {
            return {
              query: { pages: Array.from({ length: limit }, (_, index) => pageFor(language, start + index)) }
            };
          }
        };
      }
    });
    assert.equal(result.report.acceptedDocuments, 330);
    assert.equal(result.report.languageCount, 30);
    assert.equal(result.report.apiRequestCount, 60);
    assert.equal(result.report.siteInfoRequestCount, 30);
    assert.equal(result.report.apiBatchSize, 10);
    assert.ok(requestLimits.every(limit => limit <= 10));
    assert.ok(Object.values(result.report.documentsByLanguage).every(count => count === 11));
    assert.ok(Object.values(result.report.apiRequestsByLanguage).every(count => count === 2));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("Wikipedia API acquisition retries transient network failures within the configured attempt budget", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-wikipedia-network-retry-"));
  try {
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const datasetVersion = new Date().toISOString().slice(0, 10);
    const delays = [];
    let arabicAttempts = 0;
    const result = await acquireWikipediaTrainingCorpus({
      privateRoot: join(directory, "private"),
      datasetVersion,
      maxDocumentsPerLanguage: 1,
      delayMs: 0,
      catalog,
      sleepImpl: async ms => { delays.push(ms); },
      fetchImpl: async url => {
        const parsed = new URL(url);
        const language = parsed.hostname.split(".")[0];
        if (parsed.searchParams.get("meta") === "siteinfo") {
          return {
            ok: true, status: 200, headers: { get: () => null },
            async json() { return { query: { rightsinfo: rights40 } }; }
          };
        }
        if (language === "ar") {
          arabicAttempts += 1;
          if (arabicAttempts === 1) throw new TypeError("temporary DNS failure");
        }
        return {
          ok: true, status: 200, headers: { get: () => null },
          async json() {
            return { query: { pages: [pageFor(language, catalog.packages.size + language.length + 20)] } };
          }
        };
      }
    });
    assert.equal(result.report.acceptedDocuments, 30);
    assert.equal(arabicAttempts, 2);
    assert.ok(delays.includes(2000));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("Wikipedia API acquisition retries HTTP 429 and honors Retry-After", async () => {
  const directory = await mkdtemp(join(tmpdir(), "data30-wikipedia-retry-"));
  try {
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const datasetVersion = new Date().toISOString().slice(0, 10);
    const delays = [];
    let englishAttempts = 0;
    await acquireWikipediaTrainingCorpus({
      privateRoot: join(directory, "private"),
      datasetVersion,
      maxDocumentsPerLanguage: 1,
      delayMs: 0,
      catalog,
      sleepImpl: async ms => { delays.push(ms); },
      fetchImpl: async url => {
        const parsed = new URL(url);
        const language = parsed.hostname.split(".")[0];
        if (parsed.searchParams.get("meta") === "siteinfo") {
          return {
            ok: true, status: 200, headers: { get: () => null },
            async json() { return { query: { rightsinfo: rights40 } }; }
          };
        }
        if (language === "ar") {
          englishAttempts += 1;
          if (englishAttempts === 1) {
            return {
              ok: false,
              status: 429,
              headers: { get: name => name === "retry-after" ? "0" : null },
              async json() { return {}; }
            };
          }
        }
        return {
          ok: true, status: 200, headers: { get: () => null },
          async json() {
            return { query: { pages: [pageFor(language, catalog.packages.size + language.length + 10)] } };
          }
        };
      }
    });
    assert.equal(englishAttempts, 2);
    assert.ok(delays.includes(0));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
