import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  extractCommonVoiceValidatedSentencesArchive
} from "../scripts/extract-common-voice-text-archive.mjs";
import { PRIVATE_ROOT } from "../scripts/prepare-external-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

function makeTarEntry(name, content, type = "0") {
  const data = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
  const header = Buffer.alloc(512);
  header.write(name, 0, 100, "utf8");
  header.write("0000644\0", 100, 8, "ascii");
  header.write("0000000\0", 108, 8, "ascii");
  header.write("0000000\0", 116, 8, "ascii");
  header.write(data.length.toString(8).padStart(11, "0") + "\0", 124, 12, "ascii");
  header.write("0000000\0", 136, 8, "ascii");
  header.fill(0x20, 148, 156);
  header[156] = type.charCodeAt(0);
  header.write("ustar\0", 257, 6, "ascii");
  header.write("00", 263, 2, "ascii");
  const checksum = header.reduce((sum, value) => sum + value, 0);
  header.write(checksum.toString(8).padStart(6, "0") + "\0 ", 148, 8, "ascii");
  const padding = Buffer.alloc((512 - (data.length % 512)) % 512);
  return Buffer.concat([header, data, padding]);
}

function makeTarGz(entries) {
  return gzipSync(Buffer.concat([
    ...entries.map(entry => makeTarEntry(entry.name, entry.content, entry.type)),
    Buffer.alloc(1024)
  ]));
}

const hash = value => createHash("sha256").update(value).digest("hex");

test("stream extractor stores only validated_sentences.tsv and discards audio members", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-stream-"));
  const version = "test-stream-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "ur.tar.gz");
    const tsv = [
      "sentence_id\tsentence\tvariant\tsentence_domain\tsource\tis_used\tclips_count",
      "501\tیہ ایک اصل تصدیق شدہ مثال ہے۔\tur-PK\tgeneral\tcommunity\ttrue\t3"
    ].join("\n") + "\n";
    const archive = makeTarGz([
      { name: "cv-corpus-27.0-2026-09-11/ur/clips/audio-secret.mp3", content: Buffer.from([0, 1, 2, 3, 4]) },
      { name: "cv-corpus-27.0-2026-09-11/ur/validated_sentences.tsv", content: tsv }
    ]);
    await writeFile(archivePath, archive);

    const catalog = await loadArea2SourceCorpusTargetCatalog();
    const result = await extractCommonVoiceValidatedSentencesArchive(archivePath, {
      language: "ur", datasetVersion: version, catalog
    });

    assert.equal(result.languageTag, "ur");
    assert.equal(result.baseLanguage, "ur");
    assert.equal(result.extractedBytes, Buffer.byteLength(tsv));
    assert.equal(result.tarEntryPath, "cv-corpus-27.0-2026-09-11/ur/validated_sentences.tsv");
    assert.equal(result.extractedSha256, hash(tsv));
    assert.equal(result.sourceArchiveFilename, "ur.tar.gz");
    assert.equal(result.sourceArchiveSha256, hash(archive));
    assert.equal(result.audioExtracted, false);
    assert.equal(result.speakerMetadataExtracted, false);
    assert.equal(result.datasetRehosted, false);
    assert.equal(await readFile(result.extractedFile, "utf8"), tsv);

    const extractionReport = JSON.parse(await readFile(result.extractionReportPath, "utf8"));
    assert.equal(extractionReport.sourceArchiveSha256, hash(archive));
    assert.equal(extractionReport.extractedSha256, hash(tsv));
    assert.equal(extractionReport.extractionMethod, "streaming-tar-gzip-single-member");
    assert.equal(extractionReport.audioExtracted, false);
    assert.equal(extractionReport.speakerMetadataExtracted, false);

    const files = await readdir(join(privateVersionRoot, "ur"));
    assert.deepEqual(files.sort(), ["extraction-report.json", "validated_sentences.tsv"]);
    assert.equal(files.some(file => file.endsWith(".mp3")), false);
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});

test("stream extractor rejects archive entries from a different locale", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-wrong-locale-"));
  const version = "test-wrong-locale-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "pt.tar.gz");
    await writeFile(archivePath, makeTarGz([
      { name: "cv-corpus-27.0-2026-09-11/pt/validated_sentences.tsv", content: "sentence_id\tsentence\n1\tOlá\n" }
    ]));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /No se encontró validated_sentences.tsv/u
    );
    assert.deepEqual(await readdir(join(privateVersionRoot, "ur")), []);
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});

test("stream extractor rejects path traversal in archive headers", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-tar-traversal-"));
  const version = "test-tar-traversal-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "malicious.tar.gz");
    await writeFile(archivePath, makeTarGz([
      { name: "../ur/validated_sentences.tsv", content: "sentence_id\tsentence\n1\tunsafe\n" }
    ]));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /ruta insegura/u
    );
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});


test("stream extractor rejects a target nested below the locale directory", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-nested-locale-"));
  const version = "test-nested-locale-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "ur.tar.gz");
    await writeFile(archivePath, makeTarGz([
      { name: "cv-corpus-27.0-2026-09-11/ur/backup/validated_sentences.tsv", content: "sentence_id\tsentence\n1\tunsafe\n" }
    ]));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /No se encontró validated_sentences.tsv/u
    );
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});

test("stream extractor rejects tar headers without a checksum", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-no-checksum-"));
  const version = "test-no-checksum-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "ur-no-checksum.tar.gz");
    const entry = makeTarEntry(
      "cv-corpus-27.0-2026-09-11/ur/validated_sentences.tsv",
      "sentence_id\tsentence\n1\tunsafe\n"
    );
    entry.fill(0, 148, 156);
    await writeFile(archivePath, gzipSync(Buffer.concat([entry, Buffer.alloc(1024)])));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /sin checksum obligatorio/u
    );
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});


test("stream extractor rejects a tar archive missing its second end block", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-short-end-"));
  const version = "test-short-end-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "short-end.tar.gz");
    const entry = makeTarEntry(
      "cv-corpus-27.0-2026-09-11/ur/validated_sentences.tsv",
      "sentence_id\tsentence\n1\tvalid\n"
    );
    await writeFile(archivePath, gzipSync(Buffer.concat([entry, Buffer.alloc(512)])));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /dos bloques de fin obligatorios/u
    );
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});

test("stream extractor rejects partial trailing tar headers after the selected member", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-partial-header-"));
  const version = "test-partial-header-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "partial-header.tar.gz");
    const entry = makeTarEntry(
      "cv-corpus-27.0-2026-09-11/ur/validated_sentences.tsv",
      "sentence_id\tsentence\n1\tvalid\n"
    );
    await writeFile(archivePath, gzipSync(Buffer.concat([entry, Buffer.from([1, 2, 3])])));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /truncado/u
    );
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});


test("stream extractor rejects nonzero bytes after tar end markers", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-trailing-data-"));
  const version = "test-trailing-data-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "trailing-data.tar.gz");
    const entry = makeTarEntry(
      "cv-corpus-27.0-2026-09-11/ur/validated_sentences.tsv",
      "sentence_id\\tsentence\\n1\\tvalid\\n"
    );
    await writeFile(archivePath, gzipSync(Buffer.concat([entry, Buffer.alloc(1024), Buffer.from([1])])));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /datos no nulos después del bloque de fin/u
    );
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});

test("stream extractor rejects tar end padding that is not block-aligned", async () => {
  const root = await mkdtemp(join(tmpdir(), "area2-cv-unaligned-end-"));
  const version = "test-unaligned-end-" + Date.now().toString(36);
  const privateVersionRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "source-" + version);
  try {
    const archivePath = join(root, "unaligned-end.tar.gz");
    const entry = makeTarEntry(
      "cv-corpus-27.0-2026-09-11/ur/validated_sentences.tsv",
      "sentence_id\tsentence\n1\tvalid\n"
    );
    await writeFile(archivePath, gzipSync(Buffer.concat([entry, Buffer.alloc(1024), Buffer.from([0])])));
    const catalog = await loadArea2SourceCorpusTargetCatalog();
    await assert.rejects(
      extractCommonVoiceValidatedSentencesArchive(archivePath, {
        language: "ur", datasetVersion: version, catalog
      }),
      /dos bloques de fin obligatorios completos y alineados/u
    );
  } finally {
    await rm(privateVersionRoot, { recursive: true, force: true });
    await rm(root, { recursive: true, force: true });
  }
});
