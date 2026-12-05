import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  acquireAuthorizedDevelopmentCorpus,
  auditAuthorizedDevelopmentCorpus,
  buildPrivacySafeAggregateSummary,
  findUnexpectedScriptLineCandidates,
  exportPrivateSourceFitReviewQueue,
  PRIVATE_DATA189_REVIEW_QUEUE_FILENAME,
  readResponseBodyBounded,
  parseArguments
} from "../scripts/acquire-authorized-development-corpus.mjs";

const CATALOG_PATH = new URL("../data/development-corpus/verified-development-source-catalog.json", import.meta.url);
const CATALOG = JSON.parse(await readFile(CATALOG_PATH, "utf8"));
const CC0_LICENSE = [
  "# Content license",
  "CC0 1.0 Universal Public Domain Dedication",
  "The dedication covers what this repository contributes: the curation, arrangement, frontmatter metadata, the markdown rendition of each text, and the accompanying notes.",
  "The dedication cannot reach rights this repository does not hold, and does not claim to.",
  "Full legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode"
].join("\n");

const SAMPLE_BODIES = {
  "es-tomochic-1911-pd-cc0": (
    "La comunidad observó el movimiento del río y anotó los cambios del agua durante la mañana. " +
    "Los vecinos conversaron sobre el camino, la lluvia y el trabajo de cada familia. "
  ).repeat(190),
  "en-leaves-grass-1855-pd-cc0": (
    "The people gathered beneath the wide sky, and the quiet fields held the day's work and memory. " +
    "Their words described the river, the town, the seasons and the shared responsibilities of life. "
  ).repeat(190),
  "fr-candide-beuchot-1829-pd-cc0": (
    "Les habitants se réunirent près du jardin et parlèrent du travail, de la pluie et des saisons. " +
    "Chacun décrivit les chemins, les maisons et les changements observés dans la communauté. "
  ).repeat(190),
  "pt-memorias-posthumas-1881-pd-cc0": (
    "A comunidade reuniu os seus registos e descreveu com atenção as mudanças observadas ao longo do caminho. " +
    "Cada pessoa apresentou os factos, distinguiu as dúvidas das certezas e propôs uma forma responsável de continuar o trabalho. "
  ).repeat(190),
  "it-i-canti-leopardi-1920-pd-cc0": (
    "La memoria del viaggio rimase nei quaderni, dove ogni osservazione era registrata con precisione e cura. " +
    "I compagni confrontarono le testimonianze, distinsero i fatti dalle ipotesi e conservarono le differenze tra le voci. "
  ).repeat(190)
};

const SAMPLES = new Map(CATALOG.sources.map(record => {
  const sourceNote = record.sourceNoteIncludes.join(" ");
  const book = { ...record.manifestBook, source_note: sourceNote };
  const markdown = [
    "---",
    ...Object.entries(record.expectedFrontmatter).map(([key, value]) =>
      key + ": " + JSON.stringify(String(value))
    ),
    "---",
    "",
    "# " + record.title,
    "",
    SAMPLE_BODIES[record.sampleId]
  ].join("\n");
  return [record.sampleId, { record, book, markdown }];
}));

const UPSTREAM_MANIFEST = {
  corpus: "multilingual-classics-markdown",
  bookCount: 144,
  localeCount: 66,
  books: [...SAMPLES.values()].map(sample => sample.book)
};

function mockResponse(url, body) {
  const response = new Response(body, {
    status: 200,
    headers: { "content-type": "text/plain; charset=utf-8" }
  });
  Object.defineProperty(response, "url", { value: url });
  return response;
}
function installFetchFixture(t, { license = CC0_LICENSE } = {}) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const files = new Map([...SAMPLES.values()].map(({ record, markdown }) => [
    record.sourcePath, markdown
  ]));
  globalThis.fetch = async input => {
    const url = new URL(String(input));
    requests.push(url.href);
    const commit = [...SAMPLES.values()][0].record.pinnedCommit;
    const marker = "/" + commit + "/";
    const position = url.pathname.indexOf(marker);
    if (position < 0) return new Response("not found", { status: 404 });
    const path = decodeURIComponent(url.pathname.slice(position + marker.length));
    if (path === "manifest.json") {
      return mockResponse(url.href, JSON.stringify(UPSTREAM_MANIFEST));
    }
    if (path === "LICENSE-CONTENT.md") {
      return mockResponse(url.href, license);
    }
    if (files.has(path)) return mockResponse(url.href, files.get(path));
    return new Response("not found", { status: 404 });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  return requests;
}

test("DATA-185 allowlist contains five individually reviewed base-language sources", () => {
  assert.equal(CATALOG.catalogId, "AREA2-DATA185-OWNER-AUTHORIZED-LINGUISTIC-DEVELOPMENT-SOURCES");
  assert.equal(CATALOG.purpose, "internal-component-development");
  assert.equal(CATALOG.sources.length, 5);
  assert.deepEqual(
    CATALOG.sources.map(record => record.baseLanguage).sort(),
    ["en", "es", "fr", "it", "pt"]
  );
  for (const record of CATALOG.sources) {
    assert.equal(record.rightsBases.work, "public-domain");
    assert.equal(record.rightsBases.edition, "public-domain");
    assert.equal(record.rightsBases.transcription, "CC0-1.0");
    assert.equal(record.developmentUseApproved, true);
  }
});

test("DATA-185 acquires, privately stores and audits all five pinned sources", async t => {
  const requests = installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data185-dev-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));

  const result = await acquireAuthorizedDevelopmentCorpus({ workspace });

  assert.equal(requests.length, 15);
  assert.equal(result.status, "acquired-and-audited");
  assert.equal(result.sourceCount, 5);
  assert.equal(result.representedBaseLanguageCount, 5);
  assert.equal(result.representedTargetTagCount, 5);
  assert.equal(result.audit.every(item => item.complete), true);
  assert.equal(result.audit.every(item => item.sha256Verified), true);
  assert.equal(result.audit.every(item => item.omissionCount === 0), true);
  assert.equal(result.audit.every(item => item.languageTag === item.baseLanguage), true);
  assert.equal(result.audit.every(item => item.scriptFit === "consistent"), true);
  assert.equal(result.audit.every(item => item.directionFit === "consistent"), true);
  assert.equal(result.audit.every(item => item.mixedScriptUnitCount === 0), true);
  assert.equal(result.audit.every(item => Object.keys(item.unexpectedScriptChunkCounts).length === 0), true);
  assert.equal(result.audit.every(item => Object.keys(item.mixedScriptPairUnitCounts).length === 0), true);

  const index = JSON.parse(await readFile(join(workspace, "index.json"), "utf8"));
  assert.equal(index.purpose, "internal-component-development");
  assert.equal(index.coverage.targetBaseLanguageCount, 30);
  assert.equal(index.coverage.targetVariantCount, 97);
  assert.equal(index.coverage.representedBaseLanguageCount, 5);
  assert.equal(index.coverage.representedTargetTagCount, 5);

  for (const [sourceId, sample] of SAMPLES) {
    const resourceRoot = join(workspace, sourceId);
    const manifest = JSON.parse(await readFile(join(resourceRoot, "manifest.json"), "utf8"));
    assert.equal(manifest.purpose, "internal-component-development");
    assert.equal(manifest.usage.development, true);
    assert.equal(manifest.usage.training, false);
    assert.equal(manifest.usage.product, false);
    assert.equal(manifest.usage.gold, false);
    assert.equal(manifest.resource.languageTag, sample.record.baseLanguage);
    assert.equal(manifest.resource.acquisitionTrace.sourceFitLineCandidates.schemaVersion, "1.0.0");
    assert.equal(
      manifest.resource.acquisitionTrace.sourceFitLineCandidates.coordinateSpace,
      "raw-upstream-markdown-including-frontmatter"
    );
    const text = await readFile(join(resourceRoot, manifest.resource.retrieval.relativePath), "utf8");
    assert.ok(text.includes(SAMPLE_BODIES[sourceId].slice(0, 120)), sourceId);
    assert.ok(Array.from(text).length >= 10_000);
    assert.equal(JSON.stringify(result).includes(SAMPLE_BODIES[sourceId]), false);
  }
  assert.equal((await readdir(workspace)).includes("index.json"), true);
});

test("DATA-185 can re-audit an existing private development workspace without network access", async t => {
  const requests = installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data185-audit-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await acquireAuthorizedDevelopmentCorpus({ sourceIds: ["en-leaves-grass-1855-pd-cc0"], workspace });
  requests.length = 0;

  const audit = await auditAuthorizedDevelopmentCorpus({ workspace });

  assert.equal(audit.status, "audit-passed");
  assert.equal(audit.sourceCount, 1);
  assert.equal(audit.representedBaseLanguageCount, 1);
  assert.equal(audit.audit[0].baseLanguage, "en");
  assert.equal(requests.length, 0);
});

test("DATA-185 rejects incomplete CC0 evidence before writing a source document", async t => {
  installFetchFixture(t, { license: "CC BY 4.0; no valid CC0 dedication." });
  const workspace = await mkdtemp(join(tmpdir(), "data185-no-cc0-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await assert.rejects(
    acquireAuthorizedDevelopmentCorpus({
      sourceIds: ["fr-candide-beuchot-1829-pd-cc0"],
      workspace
    }),
    /evidencia CC0 está incompleta/u
  );
  assert.deepEqual(await readdir(workspace), []);
});

test("DATA-185 audit detects a changed source byte after acquisition", async t => {
  installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data185-tamper-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await acquireAuthorizedDevelopmentCorpus({ sourceIds: ["en-leaves-grass-1855-pd-cc0"], workspace });
  const manifest = JSON.parse(await readFile(
    join(workspace, "en-leaves-grass-1855-pd-cc0", "manifest.json"), "utf8"
  ));
  const textPath = join(
    workspace, "en-leaves-grass-1855-pd-cc0", manifest.resource.retrieval.relativePath
  );
  const tamperedBytes = "x".repeat(manifest.resource.retrieval.byteLength);
  await writeFile(textPath, tamperedBytes, "utf8");
  await assert.rejects(
    auditAuthorizedDevelopmentCorpus({ workspace }),
    /SHA-256 no coincide/u
  );
});

test("DATA-185 source selection accepts only catalog IDs and no duplicate IDs", () => {
  assert.throws(
    () => parseArguments(["--sources", "en-leaves-grass-1855-pd-cc0,en-leaves-grass-1855-pd-cc0"]),
    /duplicados/u
  );
  assert.equal(parseArguments(["--sources", "all"]).sourceIds, null);
  assert.equal(parseArguments(["--audit-only", "--export-review-queue"]).exportReviewQueue, true);
  assert.throws(
    () => parseArguments(["--unexpected", "value"]),
    /Opción no reconocida/u
  );
});


test("DATA-186 records mixed-script source reviews without source text or excerpts", async () => {
  const queue = JSON.parse(await readFile(
    new URL("../data/development-corpus/source-fit-review-queue.json", import.meta.url),
    "utf8"
  ));
  assert.equal(queue.schemaVersion, "1.0.0");
  assert.equal(queue.queueId, "AREA2-DATA186-SOURCE-FIT-MANUAL-REVIEW");
  assert.equal(queue.safety.sourceTextEmbedded, false);
  assert.equal(queue.safety.excerptsEmbedded, false);
  assert.equal(queue.safety.correctionsApplied, false);
  assert.equal(queue.safety.automaticCharacterRemovalAllowed, false);
  assert.equal(queue.safety.gatePromotionAllowed, false);
  assert.deepEqual(
    queue.entries.map(item => item.sourceId).sort(),
    ["es-tomochic-1911-pd-cc0", "it-i-canti-leopardi-1920-pd-cc0"]
  );
  assert.equal(queue.entries.every(item => item.status.startsWith("pending-")), true);
  assert.equal(queue.entries.every(item => item.observed.mixedScriptUnitCount === 0), true);
  assert.equal(queue.entries.every(item => item.observed.complete && item.observed.sha256Verified), true);
  const serialized = JSON.stringify(queue);
  assert.equal(/"excerpt"|"surface"|"sourceText"|"textBody"/u.test(serialized), false);
});


test("DATA-187 exposes aggregate-only metrics and redacts per-source metadata", async t => {
  installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data185-public-report-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));

  const privateResult = await acquireAuthorizedDevelopmentCorpus({ workspace });
  const publicReport = buildPrivacySafeAggregateSummary(privateResult);
  const serialized = JSON.stringify(publicReport);

  assert.equal(publicReport.schemaVersion, "1.0.0");
  assert.equal(publicReport.reportType, "aggregate-only-no-source-rows");
  assert.equal(publicReport.sourceCount, 5);
  assert.equal(publicReport.representedBaseLanguageCount, 5);
  assert.equal(publicReport.representedTargetTagCount, 5);
  assert.equal(publicReport.completeSourceCount, 5);
  assert.equal(publicReport.sha256VerifiedSourceCount, 5);
  assert.equal(publicReport.byteLength, privateResult.audit.reduce((sum, item) => sum + item.byteLength, 0));
  assert.equal(publicReport.observedCodePoints, privateResult.audit.reduce((sum, item) => sum + item.observedCodePoints, 0));
  assert.equal(publicReport.warningCount, privateResult.audit.reduce((sum, item) => sum + item.warningCount, 0));

  for (const [sourceId, sample] of SAMPLES) {
    assert.equal(serialized.includes(sourceId), false, "no debe publicar sourceId: " + sourceId);
    assert.equal(serialized.includes(sample.record.title), false, "no debe publicar el título de la obra");
    assert.equal(serialized.includes(sample.record.author), false, "no debe publicar el nombre del autor");
    assert.equal(serialized.includes(sample.record.sourcePath), false, "no debe publicar la ruta de la fuente");
    assert.equal(serialized.includes(sample.record.pinnedCommit), false, "no debe publicar el commit de origen");
  }
  assert.equal(
    /"sourceId"|"sourceLocale"|"documentId"|"sourceRawUrl"|"manifestRawUrl"|"licenseRawUrl"|"sha256"|"title"|"author"|"sourcePath"|"sourceFitLineCandidates"|"lineNumbers"|"lineNumberBase"|"excerpt"|"surface"|"text"/u.test(serialized),
    false
  );
  assert.equal(Object.hasOwn(publicReport, "audit"), false);
  assert.equal(Object.hasOwn(publicReport, "sourceIds"), false);
});


test("DATA-188 rejects oversized Content-Length before reading the response body", async () => {
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) {
      controller.enqueue(new Uint8Array([1, 2, 3]));
    },
    cancel() {
      cancelled = true;
    }
  });
  const response = new Response(body, { headers: { "content-length": "9" } });

  await assert.rejects(
    readResponseBodyBounded(response, 8, "fixture de tamaño declarado"),
    /supera el máximo de bytes/u
  );
  assert.equal(cancelled, true);
});

test("DATA-188 cancels a chunked response as soon as the cumulative byte budget is exceeded", async () => {
  const chunks = [
    new Uint8Array([1, 2, 3, 4]),
    new Uint8Array([5, 6, 7, 8]),
    new Uint8Array([9])
  ];
  let nextChunk = 0;
  let cancelled = false;
  const body = new ReadableStream({
    pull(controller) {
      if (nextChunk < chunks.length) {
        controller.enqueue(chunks[nextChunk++]);
      } else {
        controller.close();
      }
    },
    cancel() {
      cancelled = true;
    }
  });
  const response = new Response(body);

  await assert.rejects(
    readResponseBodyBounded(response, 8, "fixture de transferencia fragmentada"),
    /supera el máximo de bytes/u
  );
  assert.equal(cancelled, true);
});

test("DATA-188 reads a response within the declared byte budget without changing UTF-8 bytes", async () => {
  const expected = Buffer.from("á漢🙂", "utf8");
  const response = new Response(expected);

  const actual = await readResponseBodyBounded(response, expected.byteLength, "fixture UTF-8");

  assert.deepEqual(actual, expected);
});


test("DATA-189 localizes unexpected Unicode scripts by raw Markdown line without storing glyphs", () => {
  const rawMarkdown = [
    "---",
    'title: "Line fixture"',
    "---",
    "Latin text belongs to the expected writing system.",
    "Arabic: سلام",
    "Hebrew: שלום and Greek Ω",
    "Thai: ก and Cyrillic Ж"
  ].join("\n");

  const result = findUnexpectedScriptLineCandidates(rawMarkdown, ["Latin"]);
  assert.equal(result.schemaVersion, "1.0.0");
  assert.equal(result.lineNumberBase, 1);
  assert.equal(result.coordinateSpace, "raw-upstream-markdown-including-frontmatter");
  assert.deepEqual(result.expectedScripts, ["Latin"]);
  assert.deepEqual(Object.keys(result.scripts).sort(), [
    "Arabic", "Cyrillic", "Greek", "Hebrew", "Thai"
  ]);
  assert.deepEqual(result.scripts.Arabic, {
    codePointCount: 4, lineCount: 1, lineNumbers: [5], lineNumbersTruncated: false
  });
  assert.deepEqual(result.scripts.Hebrew, {
    codePointCount: 4, lineCount: 1, lineNumbers: [6], lineNumbersTruncated: false
  });
  assert.deepEqual(result.scripts.Greek, {
    codePointCount: 1, lineCount: 1, lineNumbers: [6], lineNumbersTruncated: false
  });
  assert.deepEqual(result.scripts.Thai, {
    codePointCount: 1, lineCount: 1, lineNumbers: [7], lineNumbersTruncated: false
  });
  assert.deepEqual(result.scripts.Cyrillic, {
    codePointCount: 1, lineCount: 1, lineNumbers: [7], lineNumbersTruncated: false
  });

  const serialized = JSON.stringify(result);
  for (const glyphSequence of ["سلام", "שלום", "Ω", "ก", "Ж"]) {
    assert.equal(serialized.includes(glyphSequence), false);
  }
  assert.equal(/excerpt|surface|rawMarkdown|textBody/u.test(serialized), false);
});

test("DATA-189 caps retained line numbers while preserving total counts and truncation", () => {
  const rawMarkdown = ["سلام", "Latin", "مرحبا", "Latin"].join("\n");
  const result = findUnexpectedScriptLineCandidates(rawMarkdown, ["Latin"], 1);

  assert.deepEqual(result.scripts.Arabic, {
    codePointCount: 9, lineCount: 2, lineNumbers: [1], lineNumbersTruncated: true
  });
});

test("DATA-189 treats every declared language script as expected", () => {
  const rawMarkdown = "漢字かなカナ";
  const result = findUnexpectedScriptLineCandidates(
    rawMarkdown,
    ["Han", "Hiragana", "Katakana"]
  );
  assert.deepEqual(Object.keys(result.scripts), []);
});


test("DATA-190 exports a private, reproducible source-fit queue from an existing audit without text", async t => {
  installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data190-private-queue-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));

  const acquired = await acquireAuthorizedDevelopmentCorpus({
    sourceIds: ["en-leaves-grass-1855-pd-cc0"],
    workspace
  });
  const sourceAudit = acquired.audit[0];
  const auditWithCandidate = {
    ...acquired,
    audit: [{
      ...sourceAudit,
      scriptFit: "mixed",
      languageFit: "mixed",
      sourceFitLineCandidates: {
        ...sourceAudit.sourceFitLineCandidates,
        scripts: {
          Arabic: {
            codePointCount: 2,
            lineCount: 1,
            lineNumbers: [27],
            lineNumbersTruncated: false
          }
        }
      }
    }]
  };

  const exported = await exportPrivateSourceFitReviewQueue(auditWithCandidate, { workspace });
  const queuePath = join(workspace, PRIVATE_DATA189_REVIEW_QUEUE_FILENAME);
  const queue = JSON.parse(await readFile(queuePath, "utf8"));
  const fileInfo = await stat(queuePath);
  const serialized = JSON.stringify(queue);

  assert.equal(exported.fileName, PRIVATE_DATA189_REVIEW_QUEUE_FILENAME);
  assert.equal(exported.pendingReviewCount, 1);
  assert.equal(queue.queueId, "AREA2-DATA189-PRIVATE-SOURCE-FIT-REVIEW");
  assert.equal(queue.sourceCount, 1);
  assert.equal(queue.pendingReviewCount, 1);
  assert.equal(queue.entries[0].sourceId, "en-leaves-grass-1855-pd-cc0");
  assert.equal(queue.entries[0].sourcePath, SAMPLES.get("en-leaves-grass-1855-pd-cc0").record.sourcePath);
  assert.deepEqual(queue.entries[0].sourceFitLineCandidates.scripts.Arabic.lineNumbers, [27]);
  assert.equal(queue.safety.sourceTextEmbedded, false);
  assert.equal(queue.safety.excerptsEmbedded, false);
  assert.equal(queue.safety.glyphsEmbedded, false);
  assert.equal(queue.safety.lineTextEmbedded, false);
  assert.equal(queue.safety.automaticCharacterRemovalAllowed, false);
  assert.equal(queue.safety.gatePromotionAllowed, false);
  assert.equal((fileInfo.mode & 0o777), 0o600);
  assert.equal(/سلام|sourceText|excerptText|lineText/u.test(serialized), false);
  assert.equal(serialized.includes(SAMPLE_BODIES["en-leaves-grass-1855-pd-cc0"]), false);

  // Re-exporting replaces the private file atomically and remains parseable.
  const second = await exportPrivateSourceFitReviewQueue(auditWithCandidate, { workspace });
  assert.equal(second.pendingReviewCount, 1);
  assert.equal(JSON.parse(await readFile(queuePath, "utf8")).pendingReviewCount, 1);
});

test("DATA-190 refuses review-queue candidates outside the audited catalog contract", async t => {
  installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data190-invalid-queue-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const acquired = await acquireAuthorizedDevelopmentCorpus({
    sourceIds: ["en-leaves-grass-1855-pd-cc0"],
    workspace
  });
  const invalid = {
    ...acquired,
    audit: [{
      ...acquired.audit[0],
      sourceId: "not-in-approved-catalog"
    }]
  };

  await assert.rejects(
    exportPrivateSourceFitReviewQueue(invalid, { workspace }),
    /fuera del catálogo allowlist/u
  );
  assert.equal((await readdir(workspace)).includes(PRIVATE_DATA189_REVIEW_QUEUE_FILENAME), false);
});
