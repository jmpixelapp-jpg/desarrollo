import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { extractTrainTsvFromTarGz } from "../scripts/extract-common-voice-train-from-archive.mjs";
import { ensurePrivateOutputDirectory } from "../scripts/acquire-tatoeba-corpus.mjs";

function paxPathRecord(value) {
  let length = Buffer.byteLength("path=" + value + "\n", "utf8") + 2;
  while (true) {
    const record = String(length) + " path=" + value + "\n";
    const next = Buffer.byteLength(record, "utf8");
    if (next === length) return Buffer.from(record, "utf8");
    length = next;
  }
}

function header(name, size, type) {
  const block = Buffer.alloc(512);
  block.write(name, 0, 100, "utf8");
  block.write("0000644\0", 100, 8, "ascii");
  block.write("0000000\0", 108, 8, "ascii");
  block.write("0000000\0", 116, 8, "ascii");
  block.write(size.toString(8).padStart(11, "0") + "\0", 124, 12, "ascii");
  block.write("00000000000\0", 136, 12, "ascii");
  block.fill(0x20, 148, 156);
  block[156] = type.charCodeAt(0);
  block.write("ustar\0", 257, 6, "ascii");
  block.write("00", 263, 2, "ascii");
  let checksum = 0;
  for (const byte of block) checksum += byte;
  block.write(checksum.toString(8).padStart(6, "0") + "\0 ", 148, 8, "ascii");
  return block;
}

function member(name, body, type = "0") {
  const bytes = Buffer.isBuffer(body) ? body : Buffer.from(body, "utf8");
  const padding = Buffer.alloc((512 - bytes.length % 512) % 512);
  return Buffer.concat([header(name, bytes.length, type), bytes, padding]);
}

test("resuelve rutas TAR extendidas PAX y escribe solo el miembro train.tsv", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-pax-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const archivePath = path.join(root, "pax.tar.gz");
  const outputPath = path.join(root, "stage", "train.tsv");
  await ensurePrivateOutputDirectory(path.dirname(outputPath));

  const expected = "client_id\tpath\tsentence\tlocale\nprivate\tclip.mp3\t\"PAX-TRANSCRIPT\"\tta\n";
  const longPath = "common_voice_ta_27.0/" + "nested-directory-name/".repeat(8) + "train.tsv";
  const pax = paxPathRecord(longPath);
  const archive = gzipSync(Buffer.concat([
    member("PaxHeaders.0/train", pax, "x"),
    member("placeholder-name", expected, "0"),
    Buffer.alloc(1024)
  ]));
  await writeFile(archivePath, archive);

  const result = await extractTrainTsvFromTarGz(archivePath, outputPath);
  assert.equal(result.status, "extracted");
  assert.equal(result.onlyTrainTsvWritten, true);
  assert.equal((await readFile(result.outputPath, "utf8")), expected);
  assert.equal(result.trainTsvSha256.length, 64);
  assert.equal(result.archiveSha256.length, 64);
});
