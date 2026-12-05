import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import { scoreAuthorizedDevelopmentText } from "../scripts/score-authorized-development-profile.mjs";
import { compareAuthorizedDevelopmentFile } from "../scripts/compare-authorized-development-text.mjs";
import {
  acquireAuthorizedDevelopmentCorpus,
  auditAuthorizedDevelopmentCorpus,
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
function installFetchFixture(t, { license = CC0_LICENSE, bodyOverrides = {} } = {}) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const files = new Map([...SAMPLES.values()].map(({ record, markdown }) => {
    const body = bodyOverrides[record.sampleId];
    const prepared = typeof body === "string"
      ? markdown.replace(SAMPLE_BODIES[record.sampleId], body)
      : markdown;
    return [record.sourcePath, prepared];
  }));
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
  assert.equal(CATALOG.usePolicy.training, true);
  assert.ok(CATALOG.usePolicy.permitted.includes("statistical-profile-training"));
  assert.equal(CATALOG.trainingProfile.enabled, true);
  assert.equal(CATALOG.trainingProfile.runtime, false);
  assert.equal(CATALOG.trainingProfile.product, false);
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
  assert.equal(index.training.status, "trained-private-profile");
  assert.equal(index.training.trainedSourceCount, 5);
  assert.equal(index.training.trainedLanguageCount, 5);
  assert.equal(index.training.excludedSourceCount, 0);
  assert.match(index.training.profileSha256, /^[a-f0-9]{64}$/u);
  const profilePath = join(workspace, index.training.profileRelativePath);
  const profileText = await readFile(profilePath, "utf8");
  const profile = JSON.parse(profileText);
  assert.equal(profile.schemaVersion, "data30-authorized-character-ngram-profile/0.1.0");
  assert.equal(profile.training.trainedSourceCount, 5);
  assert.equal(profile.languageCount, 5);
  const comparison = scoreAuthorizedDevelopmentText(profile, SAMPLE_BODIES["en-leaves-grass-1855-pd-cc0"]);
  assert.equal(comparison.status, "reference-profile-comparison-only");
  assert.equal(comparison.languageDetection, false);
  assert.equal(comparison.languageAssignment, false);
  assert.equal(comparison.regionalVariantInference, false);
  assert.equal(comparison.calibratedProbability, false);
  assert.equal(comparison.comparedLanguageCount, 5);
  assert.ok(comparison.comparisons.every(item => Number.isFinite(item.score)));
  assert.equal(JSON.stringify(comparison).includes(SAMPLE_BODIES["en-leaves-grass-1855-pd-cc0"].slice(0, 80)), false);
  assert.throws(() => scoreAuthorizedDevelopmentText(profile, ""), /no vacía/u);
  assert.throws(() => scoreAuthorizedDevelopmentText(profile, "x".repeat(250_001)), /máximo/u);
  const incomingPath = join(workspace, "incoming-diagnostic.txt");
  await writeFile(incomingPath, SAMPLE_BODIES["en-leaves-grass-1855-pd-cc0"], "utf8");
  const cliResult = await compareAuthorizedDevelopmentFile({ workspace, textFile: incomingPath });
  assert.equal(cliResult.auditStatus, "audit-passed");
  assert.equal(cliResult.comparison.status, "reference-profile-comparison-only");
  assert.equal(cliResult.trainedLanguageCount, 5);
  assert.equal(profile.privacy.rawTextStored, false);
  assert.equal(profile.privacy.literalNgramStringsStored, false);
  assert.deepEqual(profile.languages.map(item => item.languageBase), ["en", "es", "fr", "it", "pt"]);
  assert.equal(/"text"\s*:|"excerpt"\s*:|"sourceText"\s*:/u.test(profileText), false);
  for (const language of profile.languages) {
    for (const order of [1, 2, 3]) {
      const bucket = language.orders[String(order)];
      assert.ok(bucket.totalNgrams > 0);
      assert.ok(bucket.vocabularySize > 0);
      assert.ok(Object.keys(bucket.countsBySha256).every(key => /^[a-f0-9]{64}$/u.test(key)));
    }
  }
  for (const body of Object.values(SAMPLE_BODIES)) {
    assert.equal(profileText.includes(body.slice(0, 100)), false);
  }

  for (const [sourceId, sample] of SAMPLES) {
    const resourceRoot = join(workspace, sourceId);
    const manifest = JSON.parse(await readFile(join(resourceRoot, "manifest.json"), "utf8"));
    assert.equal(manifest.purpose, "internal-component-development");
    assert.equal(manifest.usage.development, true);
    assert.equal(manifest.usage.training, true);
    assert.equal(manifest.usage.product, false);
    assert.equal(manifest.usage.gold, false);
    assert.equal(manifest.resource.languageTag, sample.record.baseLanguage);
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
  assert.equal(audit.training.status, "profile-audit-passed");
  assert.equal(audit.training.trainedLanguageCount, 1);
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
  const spanish = queue.entries.find(item => item.sourceId === "es-tomochic-1911-pd-cc0");
  assert.equal(spanish.metadataDiscrepancies[0].value, "French");
  assert.equal(spanish.metadataDiscrepancies[0].expectedSourceLocale, "es-MX");
  assert.equal(spanish.metadataDiscrepancies[0].status, "unresolved-metadata-conflict");
  assert.equal(spanish.scanInspection.status, "not-yet-verified");
  const serialized = JSON.stringify(queue);
  assert.equal(/"excerpt"|"surface"|"sourceText"|"textBody"/u.test(serialized), false);
});


test("DATA-194 excludes mixed-script sources from training but retains their acquisition", async t => {
  const mixedSpanish = SAMPLE_BODIES["es-tomochic-1911-pd-cc0"] + " العربية ";
  installFetchFixture(t, {
    bodyOverrides: { "es-tomochic-1911-pd-cc0": mixedSpanish }
  });
  const workspace = await mkdtemp(join(tmpdir(), "data194-quality-gate-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));

  const result = await acquireAuthorizedDevelopmentCorpus({ workspace });
  assert.equal(result.sourceCount, 5);
  assert.equal(result.training.status, "trained-private-profile");
  assert.equal(result.training.trainedSourceCount, 4);
  assert.equal(result.training.trainedLanguageCount, 4);
  assert.equal(result.training.excludedSourceCount, 1);

  const profilePath = join(workspace, "derived", "character-ngram-profile.json");
  const profileText = await readFile(profilePath, "utf8");
  const profile = JSON.parse(profileText);
  assert.equal(profile.trainingSources.some(item => item.languageBase === "es"), false);
  const excluded = profile.excludedSources.find(item => item.sourceId === "es-tomochic-1911-pd-cc0");
  assert.ok(excluded);
  assert.ok(excluded.reasonCodes.includes("script-fit-not-consistent"));
  assert.equal(profileText.includes("العربية"), false);
  assert.equal(result.audit.find(item => item.baseLanguage === "es").complete, true);
});

test("DATA-194 detects a changed derived profile by SHA-256", async t => {
  installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data194-profile-tamper-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await acquireAuthorizedDevelopmentCorpus({
    sourceIds: ["en-leaves-grass-1855-pd-cc0"],
    workspace
  });
  const profilePath = join(workspace, "derived", "character-ngram-profile.json");
  await writeFile(profilePath, "{\"tampered\":true}\n", "utf8");
  await assert.rejects(
    auditAuthorizedDevelopmentCorpus({ workspace }),
    /SHA-256 del perfil DATA-194 no coincide/u
  );
});
