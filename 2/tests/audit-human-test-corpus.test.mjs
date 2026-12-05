import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import test from "node:test";
import { auditHumanTestCorpus } from "../scripts/audit-human-test-corpus.mjs";

// Fixture strings are synthetic test inputs for the validator, not human corpus.
const EN_TEXT = "The river moved slowly beneath the old stone bridge. A keeper recorded the changing water level.";
const EN_CA_TEXT = "At the harbour東京, the neighbours gathered to repair the small wooden boat.";

function sha256(text) {
  return createHash("sha256").update(Buffer.from(text, "utf8")).digest("hex");
}

function review(reference = "rights-review-test", jurisdiction = "BR") {
  return {
    status: "approved",
    reviewerReference: reference,
    jurisdictionCode: jurisdiction,
    legalBasis: "Synthetic fixture only; review fields exercise the manifest validator.",
    evidenceUrl: "https://en.wikisource.org/wiki/Example",
    reviewedAt: "2026-12-04T00:00:00Z"
  };
}

function resource({
  documentId = "doc-en-1",
  sourceWorkId = "work-en-1",
  languageTag = "en",
  text = EN_TEXT,
  family = "literary-corpus",
  variantReview = null
} = {}) {
  const item = {
    documentId,
    sourceWorkId,
    author: "Example Human Author",
    title: "Example work title",
    sourceProvider: "Wikisource test fixture",
    baseLanguage: "en",
    languageTag,
    originalLanguageTag: languageTag,
    family,
    publicationYear: 1900,
    authorDeathYear: 1920,
    sourcePageUrl: "https://en.wikisource.org/wiki/Example",
    sourceWorkUrl: "https://en.wikisource.org/wiki/Example",
    authorshipEvidenceUrl: "https://en.wikisource.org/wiki/Example",
    rights: {
      ...review(),
      workBasis: "public-domain",
      editionBasis: "CC0-1.0",
      transcriptionBasis: "CC0-1.0",
      workStatus: "approved",
      editionStatus: "approved",
      transcriptionStatus: "approved"
    },
    authorship: {
      status: "human-authored",
      evidenceUrl: "https://en.wikisource.org/wiki/Example"
    },
    usage: {
      testOnly: true,
      product: false,
      training: false,
      gold: false,
      redistribution: false
    },
    retrieval: {
      retrievedAt: "2026-12-04T00:00:00Z",
      relativePath: "texts/en/" + documentId + ".txt",
      byteLength: Buffer.byteLength(text, "utf8"),
      sha256: sha256(text)
    }
  };
  if (variantReview) item.variantReview = variantReview;
  return item;
}

function manifest(resources) {
  return {
    schemaVersion: "1.0.0",
    corpusId: "AREA2-HUMAN-PD-CC0-TEST-CORPUS",
    purpose: "internal-tests-only",
    rightsScope: "per-work-edition-transcription-and-jurisdiction",
    usage: {
      testOnly: true,
      product: false,
      training: false,
      gold: false,
      redistribution: false
    },
    resources
  };
}

async function createWorkspace(t) {
  const workspace = await mkdtemp(join(tmpdir(), "data163-human-test-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await mkdir(join(workspace, "texts", "en"), { recursive: true });
  return workspace;
}

async function writeSource(workspace, item, text) {
  await writeFile(join(workspace, item.retrieval.relativePath), text, "utf8");
}
async function writeManifest(workspace, value) {
  await writeFile(join(workspace, "manifest.json"), JSON.stringify(value), "utf8");
}

test("DATA-163 processes private PD/CC0 test fixtures and emits aggregate signals only", async t => {
  const workspace = await createWorkspace(t);
  const first = resource();
  const second = resource({
    documentId: "doc-en-ca-1",
    sourceWorkId: "work-en-ca-1",
    languageTag: "en-CA",
    text: EN_CA_TEXT,
    family: "dialogue-corpus",
    variantReview: review("regional-review-test", "CA")
  });
  await writeSource(workspace, first, EN_TEXT);
  await writeSource(workspace, second, EN_CA_TEXT);
  await writeManifest(workspace, manifest([first, second]));

  const report = await auditHumanTestCorpus({ workspace });
  assert.equal(report.auditStatus, "passed");
  assert.equal(report.resourceCount, 2);
  assert.equal(report.distinctTextCount, 2);
  assert.equal(report.representedBaseLanguageCount, 1);
  assert.equal(report.representedTargetTagCount, 2);
  assert.equal(report.completeDocumentCount, 2);
  assert.equal(report.partialDocumentCount, 0);
  assert.equal(report.byFamily["literary-corpus"], 1);
  assert.equal(report.byFamily["dialogue-corpus"], 1);
  assert.ok((report.warningCategoryCounts["mixed-script-units"] ?? 0) >= 1);
  assert.equal(
    Object.values(report.warningCategoryCounts).reduce((sum, value) => sum + value, 0),
    report.warningCount
  );
  assert.equal(report.warningCategoryPolicy, "stable-categories-no-source-warning-text");
  assert.equal(report.scriptCountPolicy, "per-codepoint-script-counts-no-source-text");
  assert.equal(report.maxObservedCodePointsPerChunk, 250_000);
  const englishProgress = report.languageProgress.find(item => item.baseLanguage === "en");
  assert.ok(englishProgress.scriptCodePointCounts.latin > 0);
  assert.ok(englishProgress.scriptCodePointCounts.han > 0);
  assert.equal(
    Object.values(englishProgress.scriptCodePointCounts).reduce((sum, value) => sum + value, 0),
    englishProgress.codePoints
  );
  assert.equal(report.warningLayerPolicy, "per-observation-layer-counts-no-warning-text");
  assert.equal(
    Object.values(report.warningLayerCounts).reduce((sum, value) => sum + value, 0),
    report.warningCount
  );
  assert.ok(Object.hasOwn(report.warningLayerCounts, "textUnits"));
  assert.equal(report.languageProgress.find(item => item.baseLanguage === "en")
    .languageFitStatusCounts.mixed, 1);
  assert.equal(report.privacy.sourceTextIncluded, false);
  assert.equal(report.privacy.authorNamesIncluded, false);
  assert.equal(report.usage.data30Admission, false);
  assert.equal(report.usage.gData30Effect, "none");
  assert.equal(report.usage.comprehension30, "VALIDATION_ONLY");
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes(EN_TEXT), false);
  assert.equal(serialized.includes(EN_CA_TEXT), false);
  assert.equal(serialized.includes("Example Human Author"), false);
  assert.equal(serialized.includes("doc-en-1"), false);
});

test("DATA-163 refuses rights bases outside public domain or CC0", async t => {
  const workspace = await createWorkspace(t);
  const item = resource();
  item.rights.workBasis = "CC-BY-SA-4.0";
  await writeSource(workspace, item, EN_TEXT);
  await writeManifest(workspace, manifest([item]));
  await assert.rejects(
    auditHumanTestCorpus({ workspace }),
    /workBasis debe ser public-domain, CC0-1.0 o CC-BY-SA-4.0/u
  );
});

test("DATA-163 refuses regional tags without independent variant review", async t => {
  const workspace = await createWorkspace(t);
  const item = resource({
    documentId: "doc-en-ca-no-review",
    sourceWorkId: "work-en-ca-no-review",
    languageTag: "en-CA",
    text: EN_CA_TEXT
  });
  await writeSource(workspace, item, EN_CA_TEXT);
  await writeManifest(workspace, manifest([item]));
  await assert.rejects(
    auditHumanTestCorpus({ workspace }),
    /variantReview debe ser un objeto JSON/u
  );
});

test("DATA-163 rejects path traversal before reading a source file", async t => {
  const workspace = await createWorkspace(t);
  const item = resource();
  item.retrieval.relativePath = "../outside.txt";
  await writeManifest(workspace, manifest([item]));
  await assert.rejects(
    auditHumanTestCorpus({ workspace }),
    /ruta relativa segura/u
  );
});

test("DATA-163 rejects corrupted bytes and source hash mismatches", async t => {
  const workspace = await createWorkspace(t);
  const item = resource();
  const corruptedText = EN_TEXT + " changed";
  item.retrieval.byteLength = Buffer.byteLength(corruptedText, "utf8");
  await writeSource(workspace, item, corruptedText);
  await writeManifest(workspace, manifest([item]));
  await assert.rejects(auditHumanTestCorpus({ workspace }), /SHA-256 no coincide/u);
});

test("DATA-163 rejects third-party content declared for product or training use", async t => {
  const workspace = await createWorkspace(t);
  const item = resource();
  item.usage.training = true;
  await writeSource(workspace, item, EN_TEXT);
  await writeManifest(workspace, manifest([item]));
  await assert.rejects(
    auditHumanTestCorpus({ workspace }),
    /usage.training no coincide con el límite test-only/u
  );
});

test("DATA-163 rejects translated material declared as an original-language document", async t => {
  const workspace = await createWorkspace(t);
  const item = resource();
  item.originalLanguageTag = "fr";
  await writeSource(workspace, item, EN_TEXT);
  await writeManifest(workspace, manifest([item]));
  await assert.rejects(
    auditHumanTestCorpus({ workspace }),
    /no está escrito originalmente en el tag declarado/u
  );
});

test("DATA-163 rejects duplicate document text even when document identifiers differ", async t => {
  const workspace = await createWorkspace(t);
  const first = resource();
  const second = resource({
    documentId: "doc-en-duplicate",
    sourceWorkId: "work-en-duplicate"
  });
  await writeSource(workspace, first, EN_TEXT);
  await writeSource(workspace, second, EN_TEXT);
  await writeManifest(workspace, manifest([first, second]));
  await assert.rejects(
    auditHumanTestCorpus({ workspace }),
    /repite contenido exacto/u
  );
});


test("DATA-163 production CLI is pinned to the ignored private workspace", async () => {
  const scriptPath = fileURLToPath(new URL("../scripts/audit-human-test-corpus.mjs", import.meta.url));
  const help = spawnSync(process.execPath, [scriptPath, "--help"], {
    encoding: "utf8",
    timeout: 10_000
  });
  assert.equal(help.error, undefined, help.error?.message);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /npm --prefix 2 run audit:human-test-corpus/u);

  const override = spawnSync(process.execPath, [scriptPath, "--workspace", tmpdir()], {
    encoding: "utf8",
    timeout: 10_000
  });
  assert.equal(override.error, undefined, override.error?.message);
  assert.equal(override.status, 1);
  assert.match(override.stderr, /Opción no reconocida: --workspace/u);

  const ignore = await readFile(new URL("../.gitignore", import.meta.url), "utf8");
  assert.match(ignore, /^\.private-human-test-corpus\/$/mu);
});


test("DATA-163 chunks long works at grapheme boundaries and accounts for every code point", async t => {
  const workspace = await createWorkspace(t);
  const longText = EN_TEXT.repeat(3_000) + "A\u0301😀東京";
  const totalCodePoints = Array.from(longText).length;
  assert.ok(totalCodePoints > 250_000);
  assert.ok(totalCodePoints < 500_000);
  const item = resource({
    documentId: "doc-en-long-1",
    sourceWorkId: "work-en-long-1",
    text: longText
  });
  await writeSource(workspace, item, longText);
  await writeManifest(workspace, manifest([item]));

  const report = await auditHumanTestCorpus({ workspace });
  assert.equal(report.auditStatus, "passed");
  assert.equal(report.resourceCount, 1);
  assert.equal(report.completeDocumentCount, 1);
  assert.equal(report.partialDocumentCount, 0);
  assert.equal(report.chunkedDocumentCount, 1);
  assert.equal(report.observationChunkCount, 2);
  assert.equal(report.chunkBoundaryCount, 1);
  assert.equal(report.documentChunkingPolicy,
    "Intl.Segmenter-grapheme-boundaries; aggregate-observations-per-source-document");
  assert.equal(report.observedCodePoints, totalCodePoints);
  assert.equal(report.omissionCount, 0);
  const progress = report.languageProgress.find(item => item.baseLanguage === "en");
  assert.equal(progress.documentCount, 1);
  assert.equal(progress.completeDocumentCount, 1);
  assert.equal(
    Object.values(progress.scriptCodePointCounts).reduce((sum, value) => sum + value, 0),
    totalCodePoints
  );
  const serialized = JSON.stringify(report);
  assert.equal(serialized.includes(longText), false);
  assert.equal(serialized.includes("doc-en-long-1"), false);
});

test("DATA-163 accepts a CC BY-SA 4.0 transcription when its work basis and attribution are explicit", async t => {
  const workspace = await createWorkspace(t);
  const item = resource({ documentId:"doc-en-by-sa", sourceWorkId:"work-en-by-sa" });
  item.rights.workBasis = "public-domain";
  item.rights.editionBasis = "public-domain";
  item.rights.transcriptionBasis = "CC-BY-SA-4.0";
  item.rights.license = "CC-BY-SA-4.0";
  item.rights.attribution = "Example Human Author, Example work title, source URL, CC BY-SA 4.0.";
  item.attribution = item.rights.attribution;
  await writeSource(workspace,item,EN_TEXT);
  await writeManifest(workspace,manifest([item]));
  const report = await auditHumanTestCorpus({workspace});
  assert.equal(report.auditStatus,"passed");
  assert.equal(report.resourceCount,1);
  assert.equal(report.usage.data30Admission,false);
});

test("DATA-163 refuses CC BY-SA 4.0 records without an attribution statement", async t => {
  const workspace = await createWorkspace(t);
  const item = resource({ documentId:"doc-en-by-sa-no-attribution", sourceWorkId:"work-en-by-sa-no-attribution" });
  item.rights.workBasis = "public-domain";
  item.rights.editionBasis = "public-domain";
  item.rights.transcriptionBasis = "CC-BY-SA-4.0";
  item.rights.license = "CC-BY-SA-4.0";
  await writeSource(workspace,item,EN_TEXT);
  await writeManifest(workspace,manifest([item]));
  await assert.rejects(auditHumanTestCorpus({workspace}),/requiere licencia y atribución explícitas/u);
});

test("DATA-163 audits original source artifacts separately from prepared text and verifies Git blob identity", async t => {
  const workspace = await createWorkspace(t);
  const item = resource({ documentId:"doc-en-tei-trace", sourceWorkId:"work-en-tei-trace" });
  const sourceRelativePath = "sources/en/original.xml";
  const sourceBytes = Buffer.from('<?xml version="1.0"?><TEI><body><p>Original source.</p></body></TEI>',"utf8");
  await mkdir(join(workspace,"sources","en"),{recursive:true});
  await writeFile(join(workspace,sourceRelativePath),sourceBytes,{flag:"wx"});
  const header = Buffer.from("blob "+String(sourceBytes.length)+"\\0","utf8");
  const gitBlobSha1 = createHash("sha1").update(header).update(sourceBytes).digest("hex");
  item.acquisitionTrace = {
    sourceRelativePath,
    sourceByteLength:sourceBytes.length,
    sourceRelativeSha256:sha256(sourceBytes.toString("utf8")),
    sourceGitBlobSha1:gitBlobSha1,
    expectedGitBlobSha1:gitBlobSha1
  };
  await writeSource(workspace,item,EN_TEXT);
  await writeManifest(workspace,manifest([item]));
  const report = await auditHumanTestCorpus({workspace});
  assert.equal(report.auditStatus,"passed");
  assert.equal(report.resourceCount,1);
  assert.equal(report.sourceArtifactCount,1);
  assert.equal(report.sourceArtifactBytes,sourceBytes.length);
  assert.equal(report.sourceArtifactIntegrityPolicy,
    "original-artifacts-read-and-checked-by-byte-length-sha256-and-optional-git-blob-sha1");
});

test("DATA-163 refuses an original source artifact whose SHA-256 no longer matches its manifest", async t => {
  const workspace = await createWorkspace(t);
  const item = resource({ documentId:"doc-en-tei-trace-corrupt", sourceWorkId:"work-en-tei-trace-corrupt" });
  const sourceRelativePath = "sources/en/original.xml";
  const expected = Buffer.from("<TEI>original</TEI>","utf8");
  const tampered = Buffer.from("<TEI>tampered</TEI>","utf8");
  await mkdir(join(workspace,"sources","en"),{recursive:true});
  await writeFile(join(workspace,sourceRelativePath),tampered,{flag:"wx"});
  item.acquisitionTrace = {
    sourceRelativePath,
    sourceByteLength:expected.length,
    sourceRelativeSha256:sha256(expected.toString("utf8"))
  };
  await writeSource(workspace,item,EN_TEXT);
  await writeManifest(workspace,manifest([item]));
  await assert.rejects(auditHumanTestCorpus({workspace}),/SHA-256 no coincide para el artefacto original/u);
});
