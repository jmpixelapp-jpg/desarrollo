import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  extractAndImportCommonVoiceArchive,
  extractTrainTsvFromTarGz,
  parseArchiveOptions
} from "../scripts/extract-common-voice-train-from-archive.mjs";

const TEST_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const DATASET_ID = "cmu5x7cbc00dqo1071wdidlpf";
const CAPTURED_AT = "2026-12-03T23:59:00.000Z";
const HEADER = "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale";
const SENTENCE = "வணக்கம் உலகம்";

function tarHeader(name, size, type = "0") {
  const header = Buffer.alloc(512);
  header.write(name, 0, 100, "utf8");
  header.write("0000644\0", 100, 8, "ascii");
  header.write("0000000\0", 108, 8, "ascii");
  header.write("0000000\0", 116, 8, "ascii");
  header.write(size.toString(8).padStart(11, "0") + "\0", 124, 12, "ascii");
  header.write("00000000000\0", 136, 12, "ascii");
  header.fill(0x20, 148, 156);
  header[156] = type.charCodeAt(0);
  header.write("ustar\0", 257, 6, "ascii");
  header.write("00", 263, 2, "ascii");
  let checksum = 0;
  for (const value of header) checksum += value;
  header.write(checksum.toString(8).padStart(6, "0") + "\0 ", 148, 8, "ascii");
  return header;
}

function tarMember(name, value, type = "0") {
  const bytes = Buffer.isBuffer(value) ? value : Buffer.from(value, "utf8");
  const header = tarHeader(name, bytes.length, type);
  const padding = Buffer.alloc((512 - (bytes.length % 512)) % 512);
  return Buffer.concat([header, bytes, padding]);
}

function makeArchive(members) {
  return gzipSync(Buffer.concat([
    ...members.map(member => tarMember(member.name, member.value, member.type ?? "0")),
    Buffer.alloc(1024)
  ]));
}

async function makeOptions(root, archivePath, extra = []) {
  const outputDirectory = path.join(root, "private-output");
  const options = parseArchiveOptions([
    "--archive=" + archivePath,
    "--language=ta",
    "--locale=ta",
    "--release=27.0",
    "--license=CC0-1.0",
    "--dataset-id=" + DATASET_ID,
    "--captured-at=" + CAPTURED_AT,
    "--output-dir=" + outputDirectory,
    ...extra
  ]);
  return { options, outputDirectory };
}

test("importa solo train.tsv del TAR.GZ y no conserva audio, speaker, rutas ni demografía", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-archive-import-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const archivePath = path.join(root, "common_voice_ta_27.0.tar.gz");
  const train = [
    HEADER,
    ["speaker-private-1", "clips/private-clip.mp3", JSON.stringify(SENTENCE), "3", "0", "twenties", "female", "accent-private", "ta"].join("\t")
  ].join("\n") + "\n";
  const dev = HEADER + "\n" + ["speaker-dev-only", "clips/dev.mp3", "\"SENTENCE-DEV-SECRET\"", "3", "0", "thirties", "male", "accent", "ta"].join("\t") + "\n";
  const audio = Buffer.from("AUDIO-BINARY-SECRET");
  await writeFile(archivePath, makeArchive([
    { name: "common_voice_ta_27.0/", value: "", type: "5" },
    { name: "common_voice_ta_27.0/clips/clip.mp3", value: audio },
    { name: "common_voice_ta_27.0/dev.tsv", value: dev },
    { name: "common_voice_ta_27.0/train.tsv", value: train }
  ]));
  const { options, outputDirectory } = await makeOptions(root, archivePath);
  const result = await extractAndImportCommonVoiceArchive(options);

  assert.equal(result.status, "acquired");
  assert.equal(result.languageBase, "ta");
  assert.equal(result.import.acceptedRecords, 1);
  assert.equal(result.privacy.audioExtracted, false);
  assert.equal(result.privacy.devExtracted, false);
  assert.equal(result.privacy.testExtracted, false);
  assert.equal(result.privacy.speakerIdentifiersRetained, false);
  assert.equal(result.privacy.clipPathsRetained, false);
  assert.equal(result.privacy.demographicsRetained, false);
  assert.equal(result.privacy.temporaryTrainTsvDeleted, true);
  assert.match(result.archive.sha256, /^[a-f0-9]{64}$/u);
  assert.match(result.trainTsv.sha256, /^[a-f0-9]{64}$/u);
  await assert.rejects(stat(path.join(root, "train.tsv")), { code: "ENOENT" });
  const outputText = await readFile(result.import.outputPath, "utf8");
  assert.ok(outputText.includes(SENTENCE));
  assert.ok(!outputText.includes("speaker-private-1"));
  assert.ok(!outputText.includes("private-clip"));
  assert.ok(!outputText.includes("accent-private"));
  assert.ok(!outputText.includes("SENTENCE-DEV-SECRET"));
  assert.ok(!outputText.includes("AUDIO-BINARY-SECRET"));
  const manifest = JSON.parse(await readFile(result.import.manifestPath, "utf8"));
  assert.equal(manifest.mediaImported, false);
  assert.equal(manifest.speakerIdentifiersRetained, false);
  assert.equal(manifest.demographicsImported, false);

  const { prepareExternalTrainingManifest } = await import("../scripts/prepare-external-training-manifest.mjs");
  const trainingManifest = await prepareExternalTrainingManifest({
    tatoebaDirectory: path.join(root, "empty-tatoeba"),
    commonVoiceDirectory: outputDirectory,
    outputDirectory: path.join(root, "private-training-manifests"),
    createdAt: CAPTURED_AT,
    write: false
  }, {
    auditTatoeba: async () => ({
      status: "no-corpus-found",
      totalRecords: 0,
      issueCount: 0
    })
  });
  assert.equal(trainingManifest.status, "ready-with-coverage-gaps");
  assert.equal(trainingManifest.totalRecords, 1);
  assert.equal(trainingManifest.fileCount, 1);
  assert.equal(trainingManifest.recordsBySource["mozilla-common-voice"], 1);
  assert.equal(
    trainingManifest.audits.find(item => item.source === "mozilla-common-voice").status,
    "pass-with-coverage-gaps"
  );

  const { prepareExternalTrainingManifest } = await import("../scripts/prepare-external-training-manifest.mjs");
  const trainingManifest = await prepareExternalTrainingManifest({
    tatoebaDirectory: path.join(root, "empty-tatoeba"),
    commonVoiceDirectory: outputDirectory,
    outputDirectory: path.join(root, "private-training-manifests"),
    createdAt: CAPTURED_AT,
    write: false
  }, {
    auditTatoeba: async () => ({
      status: "no-corpus-found",
      totalRecords: 0,
      issueCount: 0
    })
  });
  assert.equal(trainingManifest.status, "ready-with-coverage-gaps");
  assert.equal(trainingManifest.totalRecords, 1);
  assert.equal(trainingManifest.fileCount, 1);
  assert.equal(trainingManifest.recordsBySource["mozilla-common-voice"], 1);
  assert.equal(trainingManifest.audits.find(item => item.source === "mozilla-common-voice").status,
    "pass-with-coverage-gaps");
  assert.ok(outputDirectory.includes(path.join("data", "external-corpus", "acquired")) ||
    outputDirectory.startsWith(os.tmpdir()));
});

test("el extractor solo crea el TSV temporal y verifica hashes del TAR y del miembro", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-archive-extract-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const archivePath = path.join(root, "source.tar.gz");
  const outputPath = path.join(root, "stage", "train.tsv");
  const content = HEADER + "\n" + ["private-speaker", "clip.mp3", "\"Hola\"", "2", "0", "", "", "", "ta"].join("\t") + "\n";
  const archiveBytes = makeArchive([
    { name: "clips/skip.mp3", value: "audio" },
    { name: "train.tsv", value: content },
    { name: "test.tsv", value: "should-not-be-written" }
  ]);
  await writeFile(archivePath, archiveBytes);
  const { ensurePrivateOutputDirectory } = await import("../scripts/acquire-tatoeba-corpus.mjs");
  await ensurePrivateOutputDirectory(path.dirname(outputPath));
  const result = await extractTrainTsvFromTarGz(archivePath, outputPath);
  const extracted = await readFile(result.outputPath);
  assert.equal(extracted.toString("utf8"), content);
  assert.equal(result.status, "extracted");
  assert.equal(result.onlyTrainTsvWritten, true);
  assert.equal(result.audioMembersWritten, 0);
  assert.equal(result.nonTrainMembersWritten, 0);
  assert.equal(result.trainTsvSha256, createHash("sha256").update(content).digest("hex"));
  assert.equal(result.archiveSha256, createHash("sha256").update(archiveBytes).digest("hex"));
});

test("rechaza archivos sin train.tsv, train.tsv duplicado y rutas traversal sin dejar parciales", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-archive-reject-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const outputPath = path.join(root, "stage", "train.tsv");
  const { ensurePrivateOutputDirectory } = await import("../scripts/acquire-tatoeba-corpus.mjs");
  await ensurePrivateOutputDirectory(path.dirname(outputPath));

  const noTrain = path.join(root, "no-train.tar.gz");
  await writeFile(noTrain, makeArchive([{ name: "dev.tsv", value: "dev" }]));
  await assert.rejects(extractTrainTsvFromTarGz(noTrain, outputPath), error => error.code === "train-tsv-not-found");

  const duplicate = path.join(root, "duplicate.tar.gz");
  await writeFile(duplicate, makeArchive([
    { name: "a/train.tsv", value: "a" },
    { name: "b/train.tsv", value: "b" }
  ]));
  await assert.rejects(extractTrainTsvFromTarGz(duplicate, outputPath), error => error.code === "duplicate-train-tsv");

  const traversal = path.join(root, "traversal.tar.gz");
  await writeFile(traversal, makeArchive([{ name: "../train.tsv", value: "escape" }]));
  await assert.rejects(extractTrainTsvFromTarGz(traversal, outputPath), error => error.code === "tar-member-path-traversal");
  await assert.rejects(stat(outputPath), { code: "ENOENT" });
});

test("rechaza la expansión TAR que supera el presupuesto y no deja TSV parcial", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-expanded-limit-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const archivePath = path.join(root, "oversized.tar.gz");
  const outputPath = path.join(root, "stage", "train.tsv");
  await writeFile(archivePath, makeArchive([{ name: "train.tsv", value: HEADER + "\\n" + "x".repeat(2048) }]));
  const { ensurePrivateOutputDirectory } = await import("../scripts/acquire-tatoeba-corpus.mjs");
  await ensurePrivateOutputDirectory(path.dirname(outputPath));
  await assert.rejects(
    extractTrainTsvFromTarGz(archivePath, outputPath, { maxExpandedBytes: 512 }),
    error => error.code === "tar-expanded-size-exceeded"
  );
  await assert.rejects(stat(outputPath), { code: "ENOENT" });
});

test("permite configurar hasta un millón de transcripciones y rechaza exceder el límite", () => {
  const valid = [
    "--archive=/tmp/common_voice_ta.tar.gz",
    "--language=ta",
    "--locale=ta",
    "--release=27.0",
    "--license=CC0-1.0",
    "--dataset-id=" + DATASET_ID
  ];
  assert.equal(parseArchiveOptions([...valid, "--max-records=1000000"]).maxRecords, 1_000_000);
  assert.throws(
    () => parseArchiveOptions([...valid, "--max-records=1000001"]),
    /max-records debe estar entre/u
  );
});

test("el parser exige un paquete exacto y la licencia CC0 del catálogo", () => {
  const valid = [
    "--archive=/tmp/common_voice_ta.tar.gz",
    "--language=ta",
    "--locale=ta",
    "--release=27.0",
    "--license=CC0-1.0",
    "--dataset-id=" + DATASET_ID
  ];
  assert.equal(parseArchiveOptions(valid).languageBase, "ta");
  assert.throws(() => parseArchiveOptions(valid.map(value =>
    value.startsWith("--license=") ? "--license=CC BY-SA 4.0" : value
  )));
  assert.throws(() => parseArchiveOptions(valid.map(value =>
    value.startsWith("--release=") ? "--release=28.0" : value
  )));
});
