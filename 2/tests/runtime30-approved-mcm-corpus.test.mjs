import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  MCM_COMMIT,
  MCM_REPOSITORY,
  MCM_TREE_SHA,
  TARGETS_PATH,
  gitBlobSha1,
  parseMcmFrontmatter,
  prepareMcmMarkdown,
  prepareRuntime30ApprovedMcmCorpus,
  selectArea1McmAllowlist
} from "../scripts/prepare-runtime30-approved-mcm-corpus.mjs";

const LICENSE_CONTENT = [
  "Every work under books/ is public domain in the United States.",
  "The content collection is released under the CC0 1.0 Universal Public Domain Dedication."
].join("\n");
const README = "This repository contains public domain literary texts and a CC0 content collection.";
const LICENSE_CODE = "MIT License\nPermission is hereby granted...";
const TARGET_REGISTRY = JSON.parse(
  await readFile(TARGETS_PATH, "utf8")
);

function makeSource(overrides = {}) {
  return {
    sourceId: "mcm-test-en-au-001",
    sourceType: "cc0-repository-file",
    languageBase: "en",
    locale: "en-AU",
    sourceRepo: MCM_REPOSITORY,
    sourceCommit: MCM_COMMIT,
    path: "books/en-AU/Test Author/Test Book.md",
    title: "Test Book",
    author: "Test Author",
    workLicense: "Public domain in the United States",
    collectionLicense: "CC0-1.0",
    publicDomainVerified: true,
    licenseProofUrl: "https://github.com/tideswellgroup/multilingual-classics-markdown/blob/" + MCM_COMMIT + "/LICENSE-CONTENT.md",
    ...overrides
  };
}

function makeArea1Registry(source = makeSource(), overrides = {}) {
  const baseLanguages = TARGET_REGISTRY.languages.map(row => row.baseLanguage);
  const otherSources = baseLanguages
    .filter(language => language !== source.languageBase)
    .map((language, index) => ({
      sourceId: "other-approved-" + language + "-" + index,
      sourceType: "approved-test-fixture",
      languageBase: language
    }));
  return {
    schemaVersion: "1.0.0",
    registryId: "RUNTIME-30-LITERATURE-TRAINING-2026-12-05",
    policyId: "OWNER-CC0-PD-TRAINING-2026-12-05",
    neuralTrainingPolicyId: "OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06",
    neuralTrainingAllowed: true,
    neuralCheckpointCreationAllowed: true,
    neuralCheckpointPublicArtifactsAllowed: false,
    neuralCheckpointRepositoryCommitAllowed: false,
    requiredLanguageCount: 30,
    deniedLicenses: [
      "CC-BY-2.0", "CC-BY-2.0-FR", "CC-BY-3.0", "CC-BY-4.0",
      "CC-BY-SA", "CC-BY-NC", "CC-BY-ND", "PROBLEM", "unknown", "unverified"
    ],
    sources: [source, ...otherSources],
    ...overrides
  };
}

function response(value, status = 200, url = "") {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value);
  return {
    ok: status >= 200 && status < 300,
    status,
    url,
    async arrayBuffer() {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  };
}

function makeDocument(source = makeSource(), body = "This is a prepared literary paragraph. ".repeat(80)) {
  const frontmatter = [
    "---",
    "title: " + source.title,
    "author: " + source.author,
    "language: " + source.locale,
    "year: 1895",
    "source: Project Gutenberg",
    'source_url: "https://www.gutenberg.org/ebooks/1"',
    "license: " + source.workLicense,
    "---",
    ""
  ].join("\n");
  return frontmatter + "# " + source.title + "\n\n" + body + "\n";
}

function createSourceManifest(source, document) {
  const book = Buffer.from(document, "utf8");
  const proofContent = [
    ["README.md", README],
    ["LICENSE-CONTENT.md", LICENSE_CONTENT],
    ["LICENSE-CODE.md", LICENSE_CODE]
  ].map(([path, text]) => {
    const bytes = Buffer.from(text, "utf8");
    return { path, gitBlobSha1: gitBlobSha1(bytes), sizeBytes: bytes.length };
  });
  return {
    schemaVersion: "1.0.0",
    datasetId: "runtime30-approved-mcm",
    repository: MCM_REPOSITORY,
    commitSha: MCM_COMMIT,
    treeSha: MCM_TREE_SHA,
    area1RegistryId: "RUNTIME-30-LITERATURE-TRAINING-2026-12-05",
    area1PolicyId: "OWNER-CC0-PD-TRAINING-2026-12-05",
    neuralTrainingPolicyId: "OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06",
    approvedSourceCount: 1,
    totalBytes: book.length,
    proofFiles: proofContent,
    files: [{
      sourceId: source.sourceId,
      path: source.path,
      languageBase: source.languageBase,
      locale: source.locale,
      gitBlobSha1: gitBlobSha1(book),
      sizeBytes: book.length
    }]
  };
}

function createFetch(source, document, options = {}) {
  const rawBase = "https://raw.githubusercontent.com/" + MCM_REPOSITORY + "/" + MCM_COMMIT + "/";
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    if (url === rawBase + "README.md") return response(README, 200, url);
    if (url === rawBase + "LICENSE-CONTENT.md") return response(LICENSE_CONTENT, 200, url);
    if (url === rawBase + "LICENSE-CODE.md") return response(LICENSE_CODE, 200, url);
    if (url === rawBase + source.path.split("/").map(encodeURIComponent).join("/")) {
      return response(options.changedDocument ?? document, 200, url);
    }
    return response("not found", 404, url);
  };
  return { fetchImpl, calls };
}

test("DATA-242 calculates a Git blob SHA-1 compatible with Git object identity", () => {
  assert.equal(gitBlobSha1(Buffer.from("hello\n")), "ce013625030ba8dba906f756967f9e9ca394464a");
});

test("DATA-242 parses quoted Unicode frontmatter and excludes it from prepared text", () => {
  const md = [
    "---",
    'title: "Títulô de prueba"',
    "author: 'Autor d''Oro'",
    "language: pt-BR",
    'source_url: "https://example.org/work"',
    "---",
    "# Título",
    "",
    "Texto **literario** con [referencia](https://example.org)."
  ].join("\n");
  const metadata = parseMcmFrontmatter(md);
  assert.equal(metadata.fields.title, "Títulô de prueba");
  assert.equal(metadata.fields.author, "Autor d'Oro");
  const prepared = prepareMcmMarkdown(md);
  assert.equal(prepared.text, "Título\n\nTexto literario con referencia.");
  assert.doesNotMatch(prepared.text, /example\.org/u);
});

test("DATA-242 selects only MCM books already present in Area 1 allowlist", () => {
  const source = makeSource();
  const selected = selectArea1McmAllowlist(makeArea1Registry(source), TARGET_REGISTRY, { strictCounts: false });
  assert.equal(selected.sources.length, 1);
  assert.equal(selected.sources[0].sourceId, source.sourceId);
  assert.equal(selected.target.bases.size, 30);
  assert.equal(selected.target.tags.size, 97);
});

test("DATA-242 blocks a source that is not in Area 1 CC0/public-domain scope", () => {
  const source = makeSource({ collectionLicense: "CC-BY-4.0" });
  assert.throws(
    () => selectArea1McmAllowlist(makeArea1Registry(source), TARGET_REGISTRY, { strictCounts: false }),
    /fuera de la allowlist\/pin\/licencia/u
  );
  assert.throws(
    () => selectArea1McmAllowlist(
      makeArea1Registry(makeSource(), { neuralTrainingAllowed: false }),
      TARGET_REGISTRY,
      { strictCounts: false }
    ),
    /allowlist vigente/u
  );
});

test("DATA-242 downloads, hashes, validates metadata, retains exact locale and stages text privately", async t => {
  const source = makeSource();
  const document = makeDocument(source);
  const { fetchImpl, calls } = createFetch(source, document);
  const root = await mkdtemp(join(tmpdir(), "data242-mcm-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const outputRoot = join(root, "private", "batch-1");
  const report = await prepareRuntime30ApprovedMcmCorpus({
    registry: makeArea1Registry(source),
    targetRegistry: TARGET_REGISTRY,
    sourceManifest: createSourceManifest(source, document),
    outputRoot,
    limit: 1,
    concurrency: 1
  }, { fetchImpl, strictCounts: false });

  assert.equal(report.status, "partial-external-training-candidate");
  assert.equal(report.documentsPrepared, 1);
  assert.equal(report.baseLanguagesInSubset, 1);
  assert.equal(report.byExactTargetTag["en-AU"], 1);
  assert.equal(report.runtime30TrainingEligibility, "approved-by-area1-owner-allowlist-for-private-training");
  assert.equal(report.neuralTrainingPerformedByAdapter, false);
  assert.equal(calls.length, 4);

  const jsonl = await readFile(join(outputRoot, "prepared-training.jsonl"), "utf8");
  const record = JSON.parse(jsonl.trim());
  assert.equal(record.languageBase, "en");
  assert.equal(record.sourceLocale, "en-AU");
  assert.equal(record.targetVariantTag, "en-AU");
  assert.equal(record.exactTargetTagMatch, true);
  assert.equal(record.document.title, source.title);
  assert.equal(record.document.author, source.author);
  assert.equal(record.rights.collectionLicense, "CC0-1.0");
  assert.equal(record.rights.jurisdiction, "United States");
  assert.equal(record.rights.runtime30PrivateTrainingApproved, true);
  assert.match(record.source.gitBlobSha1, /^[a-f0-9]{40}$/u);
  assert.match(record.content.sha256, /^[a-f0-9]{64}$/u);
  assert.match(record.text, /This is a prepared literary paragraph/u);
  const reportText = await readFile(join(outputRoot, "aggregate-report.json"), "utf8");
  assert.doesNotMatch(reportText, /This is a prepared literary paragraph/u);
});

test("DATA-242 does not infer a project regional tag from a non-target source locale", async () => {
  const source = makeSource({ locale: "en-JM", path: "books/en-JM/Test Author/Test Book.md" });
  const document = makeDocument(source);
  const { fetchImpl } = createFetch(source, document);
  const report = await prepareRuntime30ApprovedMcmCorpus({
    registry: makeArea1Registry(source),
    targetRegistry: TARGET_REGISTRY,
    sourceManifest: createSourceManifest(source, document),
    limit: 1
  }, { fetchImpl, strictCounts: false });
  assert.equal(report.byExactTargetTag["en-JM"], undefined);
  assert.equal(report.exactProjectTargetTagsInSubset, 0);
  assert.equal(report.regionalVariantCoverage, "exact-source-locale-only-no-inference");
});

test("DATA-242 rejects mismatched Git blob content before preparing a record", async () => {
  const source = makeSource();
  const { fetchImpl } = createFetch(source, makeDocument(source), {
    changedDocument: makeDocument(source) + "\nmodified\n"
  });
  await assert.rejects(
    () => prepareRuntime30ApprovedMcmCorpus({
      registry: makeArea1Registry(source),
      targetRegistry: TARGET_REGISTRY,
      sourceManifest: createSourceManifest(source, makeDocument(source)),
      limit: 1
    }, { fetchImpl, strictCounts: false }),
    /Git blob SHA-1\/tamaño no coincide/u
  );
});

test("DATA-242 never overwrites an existing private staging directory", async t => {
  const source = makeSource();
  const { fetchImpl } = createFetch(source, makeDocument(source));
  const root = await mkdtemp(join(tmpdir(), "data242-existing-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const outputRoot = join(root, "existing");
  const { mkdir, writeFile } = await import("node:fs/promises");
  await mkdir(outputRoot, { recursive: true });
  await writeFile(join(outputRoot, "sentinel.txt"), "preserve", "utf8");
  await assert.rejects(
    () => prepareRuntime30ApprovedMcmCorpus({
      registry: makeArea1Registry(source),
      targetRegistry: TARGET_REGISTRY,
      sourceManifest: createSourceManifest(source, makeDocument(source)),
      outputRoot,
      limit: 1
    }, { fetchImpl, strictCounts: false }),
    /no se sobrescribe/u
  );
  assert.equal(await readFile(join(outputRoot, "sentinel.txt"), "utf8"), "preserve");
});
