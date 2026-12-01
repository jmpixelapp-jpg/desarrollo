import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { auditMultilingualCorpusManifest } from "../scripts/multilingual-corpus-file-audit.mjs";

function hash(bytes) { return createHash("sha256").update(bytes).digest("hex"); }

async function fixture(t, sourceBytes = Buffer.from("original-source"), canonicalBytes = Buffer.from("नमस्ते 😀")) {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-corpus-audit-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "originals"));
  await mkdir(path.join(root, "snapshots"));
  await writeFile(path.join(root, "originals", "source.bin"), sourceBytes);
  await writeFile(path.join(root, "snapshots", "canonical.txt"), canonicalBytes);
  const canonicalText = new TextDecoder("utf-8", { fatal: true }).decode(canonicalBytes);
  const record = {
    recordId: "audit-fixture-001",
    language: "hi",
    scripts: ["Deva"],
    sourceFile: "originals/source.bin",
    canonicalTextFile: "snapshots/canonical.txt",
    sourceSha256: hash(sourceBytes),
    sourceByteLength: sourceBytes.byteLength,
    canonicalTextSha256: hash(canonicalBytes),
    canonicalTextUtf8ByteLength: canonicalBytes.byteLength,
    canonicalTextLengthUtf16: canonicalText.length
  };
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  return { root, manifest, record };
}

test("audits actual source and canonical bytes, including UTF-16 length", async t => {
  const { manifest, record } = await fixture(t);
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.status, "verified-bytes");
  assert.equal(report.manifestRecordCount, 1);
  assert.equal(report.verifiedRecordCount, 1);
  assert.deepEqual(report.records[0].findings, []);
  assert.equal(record.canonicalTextLengthUtf16, "नमस्ते 😀".length);
});

test("detects source and canonical tampering after manifest creation", async t => {
  const { root, manifest } = await fixture(t);
  await writeFile(path.join(root, "originals", "source.bin"), "changed-source");
  await writeFile(path.join(root, "snapshots", "canonical.txt"), "texto cambiado");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("source-sha256-mismatch"));
  assert.ok(report.records[0].findings.includes("canonical-sha256-mismatch"));
});

test("rejects malformed UTF-8 in canonical snapshot even when its byte digest matches", async t => {
  const { manifest, record, root } = await fixture(t);
  const invalid = Buffer.from([0xff, 0xfe]);
  await writeFile(path.join(root, "snapshots", "canonical.txt"), invalid);
  record.canonicalTextSha256 = hash(invalid);
  record.canonicalTextUtf8ByteLength = invalid.byteLength;
  record.canonicalTextLengthUtf16 = 2;
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("canonical-text-invalid-utf8"));
});

test("rejects empty and whitespace-only canonical snapshots even when hashes match", async t => {
  for (const content of ["", " \t\n "]) {
    const { manifest, record, root } = await fixture(t, Buffer.from("source"), Buffer.from(content));
    record.canonicalTextSha256 = hash(Buffer.from(content));
    record.canonicalTextUtf8ByteLength = Buffer.byteLength(content);
    record.canonicalTextLengthUtf16 = content.length;
    await writeFile(path.join(root, "snapshots", "canonical.txt"), content, "utf8");
    await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
    const report = await auditMultilingualCorpusManifest(manifest);
    assert.ok(report.records[0].findings.includes("canonical-text-empty-or-whitespace"));
  }
});

test("rejects canonical snapshots that are not Unicode NFC", async t => {
  const content = "Cafe\u0301";
  const bytes = Buffer.from(content, "utf8");
  const { manifest, record, root } = await fixture(t, Buffer.from("source"), bytes);
  record.canonicalTextSha256 = hash(bytes);
  record.canonicalTextUtf8ByteLength = bytes.byteLength;
  record.canonicalTextLengthUtf16 = content.length;
  await writeFile(path.join(root, "snapshots", "canonical.txt"), bytes);
    await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.ok(report.records[0].findings.includes("canonical-text-not-nfc"));
});

test("rejects unexpected control characters in canonical text", async t => {
  const content = "texto\u0000corrupto";
  const bytes = Buffer.from(content, "utf8");
  const { manifest, record, root } = await fixture(t, Buffer.from("source"), bytes);
  record.canonicalTextSha256 = hash(bytes);
  record.canonicalTextUtf8ByteLength = bytes.byteLength;
  record.canonicalTextLengthUtf16 = content.length;
  await writeFile(path.join(root, "snapshots", "canonical.txt"), bytes);
    await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.ok(report.records[0].findings.includes("canonical-text-control-character"));
});

test("detects canonical text whose Unicode script conflicts with the declared language", async t => {
  const bytes = Buffer.from("Привет мир", "utf8");
  const { manifest, record, root } = await fixture(t, Buffer.from("source"), bytes);
  record.language = "es";
  record.scripts = ["Latn"];
  record.canonicalTextSha256 = hash(bytes);
  record.canonicalTextUtf8ByteLength = bytes.byteLength;
  record.canonicalTextLengthUtf16 = "Привет мир".length;
  await writeFile(path.join(root, "snapshots", "canonical.txt"), bytes);
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.ok(report.records[0].findings.includes("canonical-text-script-mismatch"));
});

test("rejects a declared ISO 15924 code incompatible with the language", async t => {
  const content = "Texto original en español";
  const bytes = Buffer.from(content, "utf8");
  const { manifest, record, root } = await fixture(t, Buffer.from("source"), bytes);
  record.language = "es";
  record.scripts = ["Cyrl"];
  record.canonicalTextSha256 = hash(bytes);
  record.canonicalTextUtf8ByteLength = bytes.byteLength;
  record.canonicalTextLengthUtf16 = content.length;
  await writeFile(path.join(root, "snapshots", "canonical.txt"), bytes);
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.ok(report.records[0].findings.includes("gold-script-language-mismatch"));
});

test("recognizes mixed Han and Kana writing in Japanese canonical text", async t => {
  const content = "駅の古い時計の下に鍵がある";
  const bytes = Buffer.from(content, "utf8");
  const { manifest, record, root } = await fixture(t, Buffer.from("source"), bytes);
  record.language = "ja";
  record.scripts = ["Jpan"];
  record.canonicalTextSha256 = hash(bytes);
  record.canonicalTextUtf8ByteLength = bytes.byteLength;
  record.canonicalTextLengthUtf16 = content.length;
  await writeFile(path.join(root, "snapshots", "canonical.txt"), bytes);
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.records[0].status, "verified-bytes");
  assert.deepEqual(report.records[0].findings, []);
});

test("prevents manifest paths from escaping the staging directory", async t => {
  const { manifest, record } = await fixture(t);
  record.sourceFile = "../outside.bin";
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("source-path-invalid"));
});

test("rejects duplicate record identifiers in a JSONL manifest", async t => {
  const { manifest, record } = await fixture(t);
  await writeFile(manifest, JSON.stringify(record) + "\n" + JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.manifestRecordCount, 2);
  assert.equal(report.verifiedRecordCount, 1);
  assert.ok(report.records[1].findings.includes("duplicate-record-id"));
});

test("reports invalid JSONL rows instead of silently skipping them", async t => {
  const { manifest } = await fixture(t);
  await writeFile(manifest, "{not-json}\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.deepEqual(report.records[0].findings, ["invalid-json"]);
});

test("detects declared byte and UTF-16 lengths that do not match actual files", async t => {
  const { manifest, record } = await fixture(t);
  record.sourceByteLength += 1;
  record.canonicalTextUtf8ByteLength += 1;
  record.canonicalTextLengthUtf16 += 1;
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await auditMultilingualCorpusManifest(manifest);
  assert.equal(report.status, "blocked");
  assert.ok(report.records[0].findings.includes("source-byte-length-mismatch"));
  assert.ok(report.records[0].findings.includes("canonical-utf8-byte-length-mismatch"));
  assert.ok(report.records[0].findings.includes("canonical-utf16-length-mismatch"));
});

test("blocks Unicode replacement characters",async t=>{
 const content="Texto con carácter de reemplazo "+String.fromCodePoint(0xfffd),bytes=Buffer.from(content);
 const {manifest,record,root}=await fixture(t,Buffer.from("source"),bytes);
 Object.assign(record,{language:"es",scripts:["Latn"],canonicalTextSha256:hash(bytes),canonicalTextUtf8ByteLength:bytes.byteLength,canonicalTextLengthUtf16:content.length});
 await writeFile(path.join(root,"snapshots","canonical.txt"),bytes); await writeFile(manifest,JSON.stringify(record)+"\n","utf8");
 const report=await auditMultilingualCorpusManifest(manifest); assert.equal(report.records[0].status,"blocked");
 assert.ok(report.records[0].findings.includes("canonical-text-replacement-character"));
});
test("reports repeated paragraphs as non-blocking observations",async t=>{
 const p="A distinctive original paragraph long enough to inspect repeated extraction content across a snapshot.",content=p+"\n\n"+p,bytes=Buffer.from(content);
 const {manifest,record,root}=await fixture(t,Buffer.from("source"),bytes);
 Object.assign(record,{language:"en",scripts:["Latn"],canonicalTextSha256:hash(bytes),canonicalTextUtf8ByteLength:bytes.byteLength,canonicalTextLengthUtf16:content.length});
 await writeFile(path.join(root,"snapshots","canonical.txt"),bytes); await writeFile(manifest,JSON.stringify(record)+"\n","utf8");
 const report=await auditMultilingualCorpusManifest(manifest); assert.equal(report.records[0].status,"verified-bytes");
 assert.ok(report.records[0].observations.includes("canonical-text-repeated-paragraph-review")); assert.equal(report.observedRecordCount,1);
});
test("flags short text for review without blocking byte verification",async t=>{
 const {manifest}=await fixture(t),report=await auditMultilingualCorpusManifest(manifest);
 assert.equal(report.records[0].status,"verified-bytes"); assert.ok(report.records[0].observations.includes("canonical-text-short-review"));
});

test("flags bidi formatting controls but preserves legitimate joiners",async t=>{
 const content="Texto árabe legítimo يستخدم رابطًا بين الحروف"+String.fromCodePoint(0x202e,0x061c,0x200f),bytes=Buffer.from(content);
 const {manifest,record,root}=await fixture(t,Buffer.from("source"),bytes);
 Object.assign(record,{language:"ar",scripts:["Arab"],canonicalTextSha256:hash(bytes),canonicalTextUtf8ByteLength:bytes.byteLength,canonicalTextLengthUtf16:content.length});
 await writeFile(path.join(root,"snapshots","canonical.txt"),bytes);await writeFile(manifest,JSON.stringify(record)+"\n","utf8");
 const report=await auditMultilingualCorpusManifest(manifest);
 assert.ok(report.records[0].observations.includes("canonical-text-bidi-control-review"));
 const joinerText="می‌خواهم این متن فارسی با نیم‌فاصله حفظ شود و نباید به عنوان کنترل bidi علامت بخورد.";
 const joinerBytes=Buffer.from(joinerText);
 Object.assign(record,{canonicalTextSha256:hash(joinerBytes),canonicalTextUtf8ByteLength:joinerBytes.byteLength,canonicalTextLengthUtf16:joinerText.length});
 await writeFile(path.join(root,"snapshots","canonical.txt"),joinerBytes);await writeFile(manifest,JSON.stringify(record)+"\n","utf8");
 const joinerReport=await auditMultilingualCorpusManifest(manifest);
 assert.ok(!joinerReport.records[0].observations.includes("canonical-text-bidi-control-review"));
});
test("flags low expected-script proportion for human review without replacing the minimum script check",async t=>{
 const content="abc "+ "1234567890 ".repeat(15),bytes=Buffer.from(content);
 const {manifest,record,root}=await fixture(t,Buffer.from("source"),bytes);
 Object.assign(record,{language:"en",scripts:["Latn"],canonicalTextSha256:hash(bytes),canonicalTextUtf8ByteLength:bytes.byteLength,canonicalTextLengthUtf16:content.length});
 await writeFile(path.join(root,"snapshots","canonical.txt"),bytes);await writeFile(manifest,JSON.stringify(record)+"\n","utf8");
 const report=await auditMultilingualCorpusManifest(manifest);
 assert.ok(report.records[0].observations.includes("canonical-text-low-expected-script-ratio-review"));
 assert.equal(report.records[0].status,"verified-bytes");
});
