import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  ALLOWLIST_PATH,
  TARGETS_PATH,
  COMMON_VOICE_COMMIT,
  COMMON_VOICE_REPOSITORY,
  gitBlobSha1,
  prepareCommonVoiceSentenceText,
  selectArea1CommonVoiceSentenceCollectors,
  prepareRuntime30ApprovedCommonVoiceCollectors
} from "../scripts/prepare-runtime30-approved-common-voice.mjs";

const README = [
  "# Common Voice",
  "Public domain sentence-collector text for language technology.",
  "Sentence contribution guidelines and source documentation."
].join("\n");
const LICENSE = [
  "CC0 1.0 Universal",
  "Statement of Purpose",
  "1. A person or the organization affixing CC0 to a Work.",
  "4. Limitations and Disclaimers.",
  "For more information, please see",
  "<https://creativecommons.org/publicdomain/zero/1.0/>"
].join("\n");

const REAL_ALLOWLIST = JSON.parse(await readFile(ALLOWLIST_PATH, "utf8"));
const TARGET_REGISTRY = JSON.parse(await readFile(TARGETS_PATH, "utf8"));

function response(value, status = 200, url = "") {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value, "utf8");
  return {
    ok: status >= 200 && status < 300,
    status,
    url,
    async arrayBuffer() {
      return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    }
  };
}

function makeFixture(content = "This is an English sentence.\nThis is an English sentence.\nOK\n\nContact me at hello@example.org.\nCall +1 (415) 555-0134 today.\nA second useful sentence for training.\n") {
  const allowlist = JSON.parse(JSON.stringify(REAL_ALLOWLIST));
  const candidate = allowlist.sources.find(source =>
    source.sourceType === "common-voice-sentence-collector" &&
    source.languageBase === "en" &&
    source.locale === "en"
  );
  assert.ok(candidate, "The current approved allowlist must contain the English collector.");
  const bytes = Buffer.from(content, "utf8");
  candidate.blobSha = gitBlobSha1(bytes);
  candidate.blobSize = bytes.length;
  const proofLicense = Buffer.from(LICENSE, "utf8");
  const proofReadme = Buffer.from(README, "utf8");
  const files = allowlist.sources
    .filter(source => source.sourceType === "common-voice-sentence-collector")
    .map(source => ({
      sourceId: source.sourceId,
      languageBase: source.languageBase,
      locale: source.locale,
      path: source.path,
      gitBlobSha1: source.blobSha,
      sizeBytes: source.blobSize
    }));
  const manifest = {
    schemaVersion: "1.0.0",
    datasetId: "runtime30-approved-common-voice-sentence-collectors",
    repository: COMMON_VOICE_REPOSITORY,
    commitSha: COMMON_VOICE_COMMIT,
    area1RegistryId: allowlist.registryId,
    area1PolicyId: allowlist.policyId,
    neuralTrainingPolicyId: allowlist.neuralTrainingPolicyId,
    approvedSourceCount: files.length,
    totalBytes: files.reduce((sum, item) => sum + item.sizeBytes, 0),
    rights: {
      license: "CC0-1.0",
      licensePath: "server/data/LICENSE",
      licenseBlobSha1: gitBlobSha1(proofLicense),
      licenseSizeBytes: proofLicense.length,
      repositoryReadmePath: "README.md",
      repositoryReadmeBlobSha1: gitBlobSha1(proofReadme),
      repositoryReadmeSizeBytes: proofReadme.length,
      termsUrl: "https://commonvoice.mozilla.org/terms/en.html",
      sentenceGuidelinesUrl: "https://common-voice.github.io/common-voice-docs/en/contribute/guidelines/sentences/"
    },
    privacy: {
      allowedField: "sentence text only",
      excluded: ["audio", "speaker identifiers", "client identifiers", "age", "gender", "accent metadata", "demographic metadata"],
      sourceUse: "public-text-sentence-collector-only"
    },
    files
  };
  const rawBase = "https://raw.githubusercontent.com/" + COMMON_VOICE_REPOSITORY + "/" + COMMON_VOICE_COMMIT + "/";
  const sourcePath = candidate.path.split("/").map(encodeURIComponent).join("/");
  const calls = [];
  const fetchImpl = async url => {
    calls.push(url);
    if (url === rawBase + "README.md") return response(README, 200, url);
    if (url === rawBase + "server/data/LICENSE") return response(LICENSE, 200, url);
    if (url === rawBase + sourcePath) return response(content, 200, url);
    return response("not found", 404, url);
  };
  return { allowlist, candidate, manifest, fetchImpl, calls, sourceContent: content };
}

test("DATA-244 normalizes sentence lines, drops exact duplicates and filters probable personal contact data", () => {
  const prepared = prepareCommonVoiceSentenceText([
    "This is a valid sentence.",
    "This is a valid sentence.",
    "  Another sentence with e\u0301 accents.  ",
    "OK",
    "hello@example.org",
    "Phone +1 (415) 555-0134.",
    "\u0000invalid control line",
    "",
    "x".repeat(5001)
  ].join("\n"));

  assert.equal(prepared.records.length, 2);
  assert.equal(prepared.records[0].text, "This is a valid sentence.");
  assert.equal(prepared.records[1].text, "Another sentence with é accents.");
  assert.equal(prepared.audit.duplicateLines, 1);
  assert.equal(prepared.audit.tooShortLines, 1);
  assert.equal(prepared.audit.potentialPersonalDataLines, 2);
  assert.equal(prepared.audit.controlCharacterLines, 1);
  assert.equal(prepared.audit.tooLongLines, 1);
  assert.equal(prepared.audit.normalization, "NFC");
});

test("DATA-244 selects exactly the 31 source collectors already approved by Area 1", () => {
  const fixture = makeFixture();
  const selected = selectArea1CommonVoiceSentenceCollectors(
    fixture.allowlist,
    TARGET_REGISTRY,
    fixture.manifest,
    { strictCounts: true }
  );
  assert.equal(selected.candidates.length, 31);
  assert.equal(selected.target.baseLanguageCount, 30);
  assert.equal(selected.target.targetVariantCount, 97);
  assert.ok(selected.candidates.some(source => source.locale === "nb-NO"));
  assert.ok(selected.candidates.some(source => source.locale === "nn-NO"));
  assert.ok(selected.candidates.some(source => source.languageBase === "id" && source.locale === "id"));
  assert.ok(selected.candidates.some(source => source.languageBase === "ro" && source.locale === "ro"));
  assert.ok(selected.candidates.some(source => source.languageBase === "da" && source.locale === "da"));
});

test("DATA-244 blocks a collector with a non-CC0 licence", () => {
  const fixture = makeFixture();
  const allowlist = JSON.parse(JSON.stringify(fixture.allowlist));
  const first = allowlist.sources.find(source => source.sourceType === "common-voice-sentence-collector");
  first.collectionLicense = "CC-BY-4.0";
  assert.throws(
    () => selectArea1CommonVoiceSentenceCollectors(allowlist, TARGET_REGISTRY, fixture.manifest),
    /licencia\/hash\/pin aprobado/u
  );
});

test("DATA-244 prepares text-only private records with exact locale and no speaker metadata", async t => {
  const fixture = makeFixture();
  const root = await mkdtemp(join(tmpdir(), "data244-commonvoice-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const outputRoot = join(root, "private", "sample");
  const report = await prepareRuntime30ApprovedCommonVoiceCollectors({
    allowlist: fixture.allowlist,
    targetRegistry: TARGET_REGISTRY,
    manifest: fixture.manifest,
    outputRoot,
    limit: 1,
    concurrency: 1
  }, { fetchImpl: fixture.fetchImpl, strictCounts: true });

  assert.equal(report.status, "partial-external-sentence-data-candidate");
  assert.equal(report.sourceFilesPrepared, 1);
  assert.equal(report.bytesAcquired, Buffer.byteLength(fixture.sourceContent, "utf8"));
  assert.equal(report.acceptedSentences, 2);
  assert.equal(report.baseLanguagesRepresented, 1);
  assert.equal(report.exactTargetLocalesRepresented, 1);
  assert.equal(report.exactTargetTagsRepresented, 1);
  assert.equal(report.byExactLocale.en, 2);
  assert.equal(report.neuralTrainingPerformedByAdapter, false);
  assert.equal(report.independentGoldValidation, false);
  assert.equal(fixture.calls.length, 3);

  const jsonl = await readFile(join(outputRoot, "prepared-training.jsonl"), "utf8");
  const records = jsonl.trim().split("\n").map(line => JSON.parse(line));
  assert.equal(records.length, 2);
  assert.equal(records[0].datasetId, "runtime30-approved-common-voice-sentence-collectors");
  assert.equal(records[0].languageBase, "en");
  assert.equal(records[0].sourceLocale, "en");
  assert.equal(records[0].targetVariantTag, "en");
  assert.equal(records[0].exactTargetTagMatch, true);
  assert.equal(records[0].rights.license, "CC0-1.0");
  assert.equal(records[0].rights.privacyScope, "sentence-text-only-no-speaker-or-demographic-metadata");
  assert.match(records[0].text, /This is an English sentence/u);
  assert.doesNotMatch(records[0].text, /hello@example.org|415/u);
  assert.doesNotMatch(await readFile(join(outputRoot, "aggregate-report.json"), "utf8"), /This is an English sentence/u);
});

test("DATA-244 never turns Norwegian base text into a sibling locale", () => {
  const fixture = makeFixture();
  const baseSource = fixture.allowlist.sources.find(source => source.sourceId === "common-voice-sentence-collector-en");
  assert.equal(baseSource.locale, "en");
  const otherSource = fixture.allowlist.sources.find(source => source.sourceId === "common-voice-sentence-collector-nb-no");
  assert.equal(otherSource.languageBase, "no");
  assert.equal(otherSource.locale, "nb-NO");
  assert.notEqual(otherSource.locale, "nn-NO");
});

test("DATA-244 rejects a source blob with the wrong SHA-1 or size", async () => {
  const fixture = makeFixture();
  const changed = fixture.sourceContent + "\nChanged.";
  const rawBase = "https://raw.githubusercontent.com/" + COMMON_VOICE_REPOSITORY + "/" + COMMON_VOICE_COMMIT + "/";
  const sourceUrl = rawBase + fixture.candidate.path.split("/").map(encodeURIComponent).join("/");
  const fetchImpl = async url => url === sourceUrl
    ? response(changed, 200, url)
    : fixture.fetchImpl(url);
  await assert.rejects(
    () => prepareRuntime30ApprovedCommonVoiceCollectors({
      allowlist: fixture.allowlist,
      targetRegistry: TARGET_REGISTRY,
      manifest: fixture.manifest,
      limit: 1
    }, { fetchImpl }),
    /Git blob SHA-1\/tamaño no coincide/u
  );
});

test("DATA-244 rejects invalid UTF-8 source bytes", async () => {
  const fixture = makeFixture();
  const rawBase = "https://raw.githubusercontent.com/" + COMMON_VOICE_REPOSITORY + "/" + COMMON_VOICE_COMMIT + "/";
  const sourceUrl = rawBase + fixture.candidate.path.split("/").map(encodeURIComponent).join("/");
  const fetchImpl = async url => url === sourceUrl
    ? response(Buffer.from([0xc3, 0x28]), 200, url)
    : fixture.fetchImpl(url);
  const invalidBytes = Buffer.from([0xc3, 0x28]);
  fixture.candidate.blobSha = gitBlobSha1(invalidBytes);
  fixture.candidate.blobSize = invalidBytes.length;
  fixture.manifest.files[0].gitBlobSha1 = gitBlobSha1(invalidBytes);
  fixture.manifest.files[0].sizeBytes = invalidBytes.length;
  fixture.manifest.totalBytes = fixture.manifest.files.reduce((n, item) => n + item.sizeBytes, 0);
  await assert.rejects(
    () => prepareRuntime30ApprovedCommonVoiceCollectors({
      allowlist: fixture.allowlist,
      targetRegistry: TARGET_REGISTRY,
      manifest: fixture.manifest,
      limit: 1
    }, { fetchImpl }),
    /no es UTF-8 válido/u
  );
});

test("DATA-244 handles a large collector without argument-stack overflow", async () => {
  const fixture = makeFixture();
  const lines = Array.from(
    { length: 120000 },
    (_, index) => "Sentence number " + index + " is distinct and ready for language training."
  );
  const content = lines.join("\n") + "\n";
  const largeFixture = makeFixture(content);
  const report = await prepareRuntime30ApprovedCommonVoiceCollectors({
    allowlist: largeFixture.allowlist,
    targetRegistry: TARGET_REGISTRY,
    manifest: largeFixture.manifest,
    limit: 1,
    concurrency: 1
  }, { fetchImpl: largeFixture.fetchImpl, strictCounts: true });
  assert.equal(report.acceptedSentences, 120000);
  assert.equal(report.sourceFilesPrepared, 1);
  assert.equal(report.byExactLocale.en, 120000);
  assert.equal(report.neuralTrainingPerformedByAdapter, false);
});

test("DATA-244 refuses to overwrite existing private staging", async t => {
  const fixture = makeFixture();
  const root = await mkdtemp(join(tmpdir(), "data244-existing-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const outputRoot = join(root, "existing");
  await mkdir(outputRoot, { recursive: true });
  await writeFile(join(outputRoot, "keep.txt"), "preserve", "utf8");
  await assert.rejects(
    () => prepareRuntime30ApprovedCommonVoiceCollectors({
      allowlist: fixture.allowlist,
      targetRegistry: TARGET_REGISTRY,
      manifest: fixture.manifest,
      outputRoot,
      limit: 1
    }, { fetchImpl: fixture.fetchImpl }),
    /no se sobrescriben datos/u
  );
  assert.equal(await readFile(join(outputRoot, "keep.txt"), "utf8"), "preserve");
});
