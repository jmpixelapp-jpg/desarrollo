import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import {
  auditGlobalVoicesCandidate,
  inspectGlobalVoicesXmlArchive,
  readSafeZipEntries
} from "../scripts/audit-global-voices-candidate.mjs";

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let value = n;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? (value >>> 1) ^ 0xedb88320 : (value >>> 1);
    }
    table[n] = value >>> 0;
  }
  return table;
})();
function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function buildZip(files) {
  const locals = [];
  const centrals = [];
  let localOffset = 0;
  for (const file of files) {
    const name = Buffer.from(file.name, "utf8");
    const raw = Buffer.from(file.content, "utf8");
    const compressed = deflateRawSync(raw);
    const checksum = crc32(raw);
    const flags = 0x0800;
    const method = 8;

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, name, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE((3 << 8) | 20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(file.externalAttributes ?? ((0o100644 << 16) >>> 0), 38);
    central.writeUInt32LE(localOffset, 42);
    centrals.push(central, name);
    localOffset += local.length + name.length + compressed.length;
  }
  const centralBytes = Buffer.concat(centrals);
  const localBytes = Buffer.concat(locals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBytes.length, 12);
  eocd.writeUInt32LE(localBytes.length, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([localBytes, centralBytes, eocd]);
}

const validXml = `<?xml version="1.0" encoding="UTF-8"?>
<cesDoc>
  <header>
    <title>Sample title</title>
    <author>Sample Author</author>
    <sourceUrl>https://globalvoices.example/article</sourceUrl>
    <license>CC BY 3.0</license>
    <date>2016-01-01</date>
  </header>
  <text><p>A paragraph with &amp; escaped text.</p></text>
</cesDoc>`;

test("Global Voices candidate audit safely reads bounded XML ZIP entries and aggregates attribution fields", () => {
  const archiveBytes = buildZip([
    { name: "documents/one.xml", content: validXml },
    { name: "README.txt", content: "non-XML archive metadata is ignored" }
  ]);
  const archive = readSafeZipEntries(archiveBytes);
  assert.equal(archive.entryCount, 2);
  assert.equal(archive.entries.length, 1);
  assert.equal(archive.entries[0].name, "documents/one.xml");

  const inspection = inspectGlobalVoicesXmlArchive(archive.entries);
  assert.equal(inspection.documentsInspected, 1);
  assert.equal(inspection.documentsWithTitle, 1);
  assert.equal(inspection.documentsWithAuthor, 1);
  assert.equal(inspection.documentsWithSourceUrl, 1);
  assert.equal(inspection.documentsWithLicenseMetadata, 1);
  assert.equal(inspection.completeAttributionMetadataCoverage, true);
  assert.equal(inspection.rawTextRetained, false);
  assert.equal(inspection.perDocumentMetadataRetained, false);
  assert.ok(inspection.topElementNames.title > 0);
  assert.ok(inspection.topElementNames.sourceurl > 0);
});

test("Global Voices candidate XML audit rejects unsafe declarations and malformed roots", () => {
  for (const xml of [
    "<!DOCTYPE foo [<!ENTITY x SYSTEM 'file:///etc/passwd'>]><foo/>",
    "<foo><bar></foo>",
    "<foo/><secondRoot/>",
    "<foo/>unapproved trailing text"
  ]) {
    assert.throws(() => inspectGlobalVoicesXmlArchive([{ name: "x.xml", bytes: Buffer.from(xml) }]));
  }
});

test("Global Voices ZIP auditor rejects path traversal and symbolic links", () => {
  const traversal = buildZip([{ name: "../outside.xml", content: validXml }]);
  assert.throws(() => readSafeZipEntries(traversal), /traversal|unsafe/u);

  const symlink = buildZip([{
    name: "linked.xml",
    content: validXml,
    externalAttributes: ((0o120777 << 16) >>> 0)
  }]);
  assert.throws(() => readSafeZipEntries(symlink), /symbolic links/u);
});

test("Global Voices ZIP auditor verifies decompressed CRC32", () => {
  const archive = buildZip([{ name: "doc.xml", content: validXml }]);
  const eocd = archive.length - 22;
  const centralOffset = archive.readUInt32LE(eocd + 16);
  const localOffset = archive.readUInt32LE(centralOffset + 42);
  const nameLength = archive.readUInt16LE(localOffset + 26);
  const extraLength = archive.readUInt16LE(localOffset + 28);
  const dataOffset = localOffset + 30 + nameLength + extraLength;
  archive[dataOffset] ^= 0x01;
  assert.throws(() => readSafeZipEntries(archive), /CRC32|inflate|invalid/u);
});

test("Global Voices candidate audit returns aggregate-only evidence without admitting source text", async () => {
  const bytes = buildZip([{ name: "docs/article.xml", content: validXml }]);
  const url = "https://nlp.ilsp.gr/pgv/archives/heb.zip";
  const report = await auditGlobalVoicesCandidate({
    languageTag: "he",
    languageCode: "heb",
    fetchImpl: async requested => ({
      ok: true,
      status: 200,
      url: String(requested),
      headers: { get: name => name.toLowerCase() === "content-length" ? String(bytes.length) : null },
      arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
    })
  });
  assert.equal(report.status, "archive-inspected-attribution-fields-present-review-required");
  assert.match(report.archiveSha256, /^[a-f0-9]{64}$/u);
  assert.equal(report.xmlDocumentsInspected, 1);
  assert.equal(report.importedDocuments, 0);
  assert.equal(report.acceptedDocuments, 0);
  assert.equal(report.optimizerSamples, 0);
  assert.equal(report.trainingEligible, false);
  assert.equal(report.rawTextPublished, false);
});

test("Global Voices candidate audit fails closed when the source is unavailable", async () => {
  const report = await auditGlobalVoicesCandidate({
    fetchImpl: async () => ({ ok: false, status: 503, url: "https://nlp.ilsp.gr/pgv/archives/heb.zip" })
  });
  assert.equal(report.status, "blocked-or-unavailable");
  assert.equal(report.optimizerSamples, 0);
  assert.equal(report.trainingEligible, false);
  assert.match(report.blockReason, /HTTP 503/u);
});

test("Global Voices candidate audit only accepts exact registered language mappings", async () => {
  await assert.rejects(() => auditGlobalVoicesCandidate({
    languageTag: "he-IL",
    languageCode: "heb",
    fetchImpl: async () => { throw new Error("must not run"); }
  }), /exact registered base-language pair/u);
});
