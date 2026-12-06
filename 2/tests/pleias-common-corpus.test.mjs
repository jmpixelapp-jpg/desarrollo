import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  acquirePleiasCommonCorpus,
  classifyPleiasLicense,
  mapPleiasLanguage,
  preparePleiasRows,
  PLEIAS_DATASET_ID,
  PLEIAS_DATASET_REVISION
} from "../scripts/acquire-pleias-common-corpus.mjs";

const catalog = {
  targets: [
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "en", languageTag: "en-US" },
    { baseLanguage: "pt", languageTag: "pt" },
    { baseLanguage: "pt", languageTag: "pt-BR" },
    { baseLanguage: "no", languageTag: "no" },
    { baseLanguage: "no", languageTag: "nb" },
    { baseLanguage: "no", languageTag: "nn" }
  ],
  packages: new Map([
    ["en", {}], ["pt", {}], ["no", {}]
  ])
};

const validText = ("A historical book records the life of a community, its language, work, places, and the changes remembered by its readers. ").repeat(12);
function validRow(overrides = {}) {
  return {
    identifier: "https://archive.example.org/item/001",
    source_url: "https://archive.example.org/item/001",
    collection: "LiterarySourceA",
    open_type: "Open Culture",
    license: "Public Domain",
    date: "1890",
    title: "A historical record",
    creator: "Public archive",
    language: "en",
    word_count: 240,
    token_count: 300,
    text: validText,
    ...overrides
  };
}
function response(url, payload, status = 200) {
  const result = new Response(typeof payload === "string" ? payload : JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" }
  });
  Object.defineProperty(result, "url", { value: url });
  return result;
}
function installFetchFixture(t, {
  rows = [{ row_idx: 0, row: validRow(), truncated_cells: [] }],
  revision = PLEIAS_DATASET_REVISION,
  partial = false
} = {}) {
  const calls = [];
  const fetchImpl = async (input, options = {}) => {
    const url = new URL(String(input));
    calls.push({ url: url.href, options });
    if (url.href === "https://huggingface.co/api/datasets/PleIAs/common_corpus") {
      return response(url.href, { id: PLEIAS_DATASET_ID, sha: revision });
    }
    if (url.origin === "https://datasets-server.huggingface.co" && url.pathname === "/splits") {
      return response(url.href, {
        splits: [{ dataset: PLEIAS_DATASET_ID, config: "default", split: "train" }]
      });
    }
    if (url.origin === "https://datasets-server.huggingface.co" && url.pathname === "/rows") {
      return response(url.href, {
        dataset: PLEIAS_DATASET_ID,
        config: url.searchParams.get("config"),
        split: url.searchParams.get("split"),
        features: [],
        rows,
        num_rows_total: 1000,
        num_rows_per_page: Number(url.searchParams.get("length")),
        partial
      });
    }
    return response(url.href, { error: "unexpected URL" }, 404);
  };
  return { fetchImpl, calls };
}

test("DATA-183 accepts only the exact dataset tags and never infers a regional variant", () => {
  assert.deepEqual(mapPleiasLanguage("en", catalog), {
    baseLanguage: "en", languageTag: "en", languageTagWasExact: true
  });
  assert.deepEqual(mapPleiasLanguage("en-US", catalog), {
    baseLanguage: "en", languageTag: "en-US", languageTagWasExact: true
  });
  assert.deepEqual(mapPleiasLanguage("eng", catalog), {
    baseLanguage: "en", languageTag: "en", languageTagWasExact: false
  });
  assert.deepEqual(mapPleiasLanguage("nob", catalog), {
    baseLanguage: "no", languageTag: "no", languageTagWasExact: false
  });
  assert.equal(mapPleiasLanguage("pt-PT", catalog), null);
  assert.equal(mapPleiasLanguage("xx", catalog), null);
});

test("DATA-183 defaults to PD/CC0 and requires explicit attribution approval", () => {
  assert.equal(classifyPleiasLicense("Public Domain").accepted, true);
  assert.equal(classifyPleiasLicense("CC0-1.0").accepted, true);
  assert.equal(classifyPleiasLicense("Public Domain (US)").accepted, false);
  assert.equal(classifyPleiasLicense("US federal public domain").accepted, false);
  assert.equal(classifyPleiasLicense("Publc Domain").accepted, false);
  assert.equal(classifyPleiasLicense("CC BY 4.0").accepted, false);
  assert.equal(classifyPleiasLicense("CC BY 4.0", { allowAttribution: true }).accepted, true);
  assert.equal(classifyPleiasLicense("ODC-By-1.0", { allowAttribution: true }).licenseId, "odc-by-1.0");
  assert.equal(classifyPleiasLicense("CC BY-NC 4.0", { allowAttribution: true }).accepted, false);
  assert.equal(classifyPleiasLicense("CC BY-SA 4.0", { allowAttribution: true }).accepted, false);
  assert.equal(classifyPleiasLicense("All rights reserved", { allowAttribution: true }).accepted, false);
});

test("DATA-183 filters by exact Open Culture open_type, document rights, source URL and language", () => {
  const result = preparePleiasRows([
    { row_idx: 0, row: validRow() },
    { row_idx: 1, row: validRow({ open_type: "Open Web" }) },
    { row_idx: 2, row: validRow({ license: "CC BY-NC 4.0" }) },
    { row_idx: 3, row: validRow({ language: "pt-PT" }) },
    { row_idx: 4, row: validRow({ source_url: "not-a-url", identifier: "record-5" }) },
    { row_idx: 5, row: validRow({ open_type: "OpenCulture" }) },
    { row_idx: 6, row: validRow({ collection: "" }) }
  ], { catalog, datasetVersion: "2026-05-06" });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].collection, "LiterarySourceA");
  assert.equal(result.accepted[0].openType, "Open Culture");
  assert.equal(result.report.targetOpenType, "Open Culture");
  assert.equal(result.report.openTypes["Open Culture"], 1);
  assert.equal(result.report.collections.LiterarySourceA, 1);
  assert.equal(result.accepted[0].license, "public-domain");
  assert.equal(result.report.rejectedDocuments, 6);
  assert.equal(result.report.rejectedByReason["outside-openculture-open-type"], 2);
  assert.equal(result.report.rejectedByReason["missing-subcollection-name"], 1);
  assert.equal(result.report.languages.en, 1);
  assert.equal(result.report.languageTags.en, 1);
  assert.equal(result.report.missingTargetLanguageTags.includes("en-US"), true);
  assert.equal(result.report.trainingOnly, true);
  assert.equal(result.report.data30InventoryEffect, "none");
  assert.equal(result.report.productRuntimeIntake, false);
  assert.equal(JSON.stringify(result.report).includes(validText), false);
  assert.equal(JSON.stringify(result.report).includes("archive.example.org"), false);
});

test("DATA-183 accepts the descriptive open type alias only as a compatibility fallback", () => {
  const result = preparePleiasRows([{
    row_idx: 9,
    row: validRow({ open_type: undefined, "open type": "Open Culture" })
  }], { catalog, datasetVersion: "2026-05-06" });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].openType, "Open Culture");
});

test("DATA-183 keeps attribution for CC-BY only when explicitly enabled", () => {
  const result = preparePleiasRows([{
    row_idx: 8,
    row: validRow({ license: "CC BY 4.0" })
  }], { catalog, datasetVersion: "2026-05-06", allowAttribution: true });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.accepted[0].attributionRequired, true);
  assert.equal(result.accepted[0].attribution.creator, "Public archive");
  assert.equal(result.accepted[0].attribution.license, "cc-by-4.0");
});

test("DATA-183 rejects likely direct personal data and duplicate text", () => {
  const result = preparePleiasRows([
    { row_idx: 1, row: validRow() },
    { row_idx: 2, row: validRow({ identifier: "https://archive.example.org/item/002", text: validText + " contact person@example.org" }) },
    { row_idx: 3, row: validRow({ identifier: "https://archive.example.org/item/003" }) }
  ], { catalog, datasetVersion: "2026-05-06" });
  assert.equal(result.accepted.length, 1);
  assert.equal(result.report.rejectedByReason["possible-direct-personal-data"], 1);
  assert.equal(result.report.rejectedByReason["duplicate-text-in-language-tag"], 1);
});

test("DATA-183 verifies the dataset revision before and after row retrieval and writes only private files", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "data183-pleias-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const { fetchImpl, calls } = installFetchFixture(t);
  const result = await acquirePleiasCommonCorpus({
    datasetVersion: "2026-05-06",
    catalog,
    fetchImpl,
    outputRoot: workspace,
    runId: "test-run",
    pageSize: 5,
    minAcceptedDocuments: 1
  });
  assert.equal(calls.length, 4, "Hub revision fence and split discovery around one rows request");
  assert.equal(new URL(calls[2].url).searchParams.get("length"), "5");
  assert.equal(result.report.datasetViewer.config, "default");
  assert.equal(result.report.datasetViewer.split, "train");
  assert.equal(result.report.sourceRevisionCheck.status, "hub-metadata-matched-before-and-after");
  assert.equal(result.report.acceptedDocuments, 1);
  assert.equal(result.report.datasetViewer.revisionBinding.includes("does-not-expose"), true);
  const content = await readFile(result.preparedPath, "utf8");
  const preparedRecord = JSON.parse(content.trim());
  assert.equal(preparedRecord.text, validText.trim());
  assert.equal(preparedRecord.sourceUrl, "https://archive.example.org/item/001");
  const reportContent = await readFile(result.reportPath, "utf8");
  assert.equal(reportContent.includes(validText), false);
  assert.equal(reportContent.includes("archive.example.org"), false);
  const runFiles = await readdir(join(workspace, "pleias-common-corpus", "2026-05-06", "test-run"));
  assert.deepEqual(runFiles.sort(), ["preparation-report.json", "prepared-training.jsonl"]);
});

test("DATA-183 blocks a dataset revision mismatch before querying rows", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "data183-revision-block-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const { fetchImpl, calls } = installFetchFixture(t, { revision: "f".repeat(40) });
  await assert.rejects(acquirePleiasCommonCorpus({
    datasetVersion: "2026-05-06",
    catalog,
    fetchImpl,
    outputRoot: workspace
  }), /revisión pública actual del dataset no coincide/u);
  assert.equal(calls.length, 1);
});

test("DATA-183 refuses partial data-viewer responses", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "data183-partial-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const { fetchImpl } = installFetchFixture(t, { partial: true });
  await assert.rejects(acquirePleiasCommonCorpus({
    datasetVersion: "2026-05-06",
    catalog,
    fetchImpl,
    outputRoot: workspace
  }), /vista de filas como parcial/u);
});

test("DATA-183 requires at least one approved document and never writes an empty receipt", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "data183-empty-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const { fetchImpl } = installFetchFixture(t, { rows: [] });
  await assert.rejects(acquirePleiasCommonCorpus({
    datasetVersion: "2026-05-06",
    catalog,
    fetchImpl,
    outputRoot: workspace,
    minAcceptedDocuments: 1
  }), /mínimo exigido/u);
  await assert.rejects(readdir(join(workspace, "pleias-common-corpus")));
});

test("DATA-183 reports the HTTP status and provider detail without accepting an error payload", async () => {
  const workspace = await mkdtemp(join(tmpdir(), "data183-http-error-"));
  try {
    const fetchImpl = async input => {
      const url = String(input);
      if (url === "https://huggingface.co/api/datasets/PleIAs/common_corpus") {
        return response(url, { id: PLEIAS_DATASET_ID, sha: PLEIAS_DATASET_REVISION });
      }
      return response(url, { error: "dataset viewer unavailable" }, 503);
    };
    await assert.rejects(acquirePleiasCommonCorpus({
      datasetVersion: "2026-05-06", catalog, fetchImpl, outputRoot: workspace
    }), /HTTP 503.*dataset viewer unavailable/u);
  } finally {
    await rm(workspace, { recursive: true, force: true });
  }
});

test("DATA-183 rejects unbounded pagination and oversized page requests", async () => {
  const { fetchImpl } = installFetchFixture();
  await assert.rejects(acquirePleiasCommonCorpus({
    datasetVersion: "2026-05-06",
    catalog,
    fetchImpl,
    maxPages: 101
  }), /maxPages/u);
  await assert.rejects(acquirePleiasCommonCorpus({
    datasetVersion: "2026-05-06",
    catalog,
    fetchImpl,
    pageSize: 101
  }), /pageSize/u);
});
