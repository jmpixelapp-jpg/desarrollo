import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { buildMultilingualCorpusReadinessReport } from "../scripts/multilingual-corpus-readiness-report.mjs";

test("produces explicit blockers for all 97 target variants when no evidence has been received", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-empty-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, "", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.status, "blocked");
  assert.equal(report.summary.targetLanguageCount, 30);
  assert.equal(report.summary.targetVariantCount, 97);
  assert.equal(report.summary.manifestRows, 0);
  assert.equal(report.summary.byteVerifiedRows, 0);
  assert.equal(report.summary.structurallyAcceptedDocuments, 0);
  assert.equal(report.summary.candidateReadyVariants, 0);
  assert.equal(report.summary.blockedVariants, 97);
  assert.equal(report.languages.length, 30);
  assert.ok(report.languages.every(language => language.receivedRows === 0 && language.byteVerifiedRows === 0 && language.blockedVariantCount > 0));
  assert.ok(report.variants.every(variant => variant.blockers.includes("requires-at-least-3-independent-original-documents")));
  assert.ok(report.variants.every(variant => variant.receivedRows === 0 && variant.byteVerifiedRows === 0 && variant.structurallyAcceptedRecordCount === 0));
  assert.ok(report.variants.every(variant => variant.missing.documents === 3 && variant.missing.independentSources === 3 && variant.missing.partitions.length === 3));
});

test("reports malformed manifest rows without counting them as human evidence", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-malformed-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, "{not-json}\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.summary.manifestRows, 1);
  assert.equal(report.summary.parseableEvidenceRows, 0);
  assert.equal(report.summary.malformedRows, 1);
  assert.equal(report.summary.structurallyAcceptedDocuments, 0);
  assert.equal(report.malformedRows[0].reason, "invalid-json");
  assert.equal(report.summary.blockedVariants, 97);
});
test("does not trust producer digest flags when actual files do not match", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-digest-mismatch-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await import("node:fs/promises").then(({ mkdir }) => mkdir(path.join(root, "files")));
  await writeFile(path.join(root, "files", "source.bin"), "actual source bytes");
  await writeFile(path.join(root, "files", "canonical.txt"), "texto real");
  const record = {
    recordId: "record-001", sourceDocumentId: "doc-001", sourceOwnerId: "owner-001", sourceReference: "source-ref-001",
    language: "en", variantTag: "en", scripts: ["Latn"], genre: "narrative", partition: "development",
    sourceOrigin: "original", recordKind: "single-language", goldBaseLanguages: ["en"],
    rightsBasis: "author-owned", dataClassification: "owned-nonpersonal", piiDisposition: "none-identified",
    sourceAvailable: true, sourceSha256: "a".repeat(64), sourceByteLength: 18,
    canonicalTextSha256: "b".repeat(64), canonicalTextUtf8ByteLength: 10, canonicalTextLengthUtf16: 10,
    rightsStatus: "approved", rightsReviewReference: "rights-review", privacyStatus: "approved", privacyReviewReference: "privacy-review",
    goldReviewStatus: "approved", goldReviewReference: "gold-review", goldReviewerReferences: ["reviewer-a", "reviewer-b"],
    goldAdjudicated: true, sourceDigestStatus: "verified", canonicalDigestStatus: "verified", extractionStatus: "complete",
    snapshotReference: "snapshot-ref", sourceFile: "files/source.bin", canonicalTextFile: "files/canonical.txt"
  };
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.summary.byteVerifiedRows, 0);
  assert.equal(report.summary.byteBlockedRows, 1);
  const rejected = report.rejectedRecords.find(item => item.recordId === "record-001");
  assert.ok(rejected?.reasons.includes("source-digest-not-verified"));
  assert.ok(rejected?.reasons.includes("canonical-digest-not-verified"));
  const english = report.variants.find(variant => variant.language === "en" && variant.variantTag === "en");
  assert.equal(english.receivedRows, 1);
  assert.equal(english.byteVerifiedRows, 0);
  assert.equal(english.byteBlockedRows, 1);
  assert.equal(english.structurallyAcceptedRecordCount, 0);
  assert.equal(english.missing.documents, 3);
});
test("separates received rows from bytes verified and structurally accepted records", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-count-states-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = path.join(root, "manifest.jsonl");
  const record = { recordId: "unassigned-001", language: "es", variantTag: "es-CL", sourceFile: "missing.bin", canonicalTextFile: "missing.txt" };
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.summary.parseableEvidenceRows, 1);
  assert.equal(report.summary.unassignedParseableRows, 1);
  assert.equal(report.summary.byteBlockedRows, 0);
  assert.equal(report.summary.rawFileAuditRows, 1);
  assert.equal(report.summary.rawFileAuditBlockedRows, 1);
  assert.equal(report.summary.structurallyAcceptedDocuments, 0);
  assert.equal(report.unassignedRows[0].reason, "variant-outside-target-scope");
  assert.equal(report.unassignedRows[0].variantTag, "es-CL");
  assert.equal(report.variants.find(item => item.language === "es" && item.variantTag === "es-AR").receivedRows, 0);
});
test("classifies duplicate IDs and languages outside the 30-language scope as malformed evidence rows", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-invalid-scope-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = path.join(root, "manifest.jsonl");
  const duplicate = { recordId: "same-id", language: "es", variantTag: "es" };
  const outside = { recordId: "outside-id", language: "xx", variantTag: "xx" };
  await writeFile(manifest, [duplicate, duplicate, outside].map(item => JSON.stringify(item)).join("\n") + "\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.summary.manifestRows, 3);
  assert.equal(report.summary.parseableEvidenceRows, 1);
  assert.equal(report.summary.malformedRows, 2);
  assert.equal(report.summary.byteBlockedRows, 1);
  assert.equal(report.summary.rawFileAuditBlockedRows, 3);
  assert.deepEqual(report.malformedRows.map(item => item.reason), ["duplicate-record-id", "language-outside-target-scope"]);
  assert.equal(report.summary.structurallyAcceptedDocuments, 0);
});
test("counts a real byte-verified row separately from its incomplete variant readiness", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-byte-verified-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = path.join(root, "files");
  await import("node:fs/promises").then(({ mkdir }) => mkdir(files));
  const source = Buffer.from("original source bytes", "utf8");
  const canonical = Buffer.from("original canonical text", "utf8");
  await writeFile(path.join(files, "source.bin"), source);
  await writeFile(path.join(files, "canonical.txt"), canonical);
  const digest = bytes => createHash("sha256").update(bytes).digest("hex");
  const record = {
    recordId: "verified-en-001", sourceDocumentId: "document-en-001", sourceOwnerId: "owner-en-001", sourceReference: "source-en-001",
    language: "en", variantTag: "en", scripts: ["Latn"], genre: "narrative", partition: "development",
    sourceOrigin: "original", recordKind: "single-language", goldBaseLanguages: ["en"], rightsBasis: "author-owned",
    dataClassification: "owned-nonpersonal", piiDisposition: "none-identified", sourceAvailable: true,
    sourceSha256: digest(source), sourceByteLength: source.byteLength, canonicalTextSha256: digest(canonical),
    canonicalTextUtf8ByteLength: canonical.byteLength, canonicalTextLengthUtf16: canonical.toString("utf8").length,
    rightsStatus: "approved", rightsReviewReference: "rights-review-001", privacyStatus: "approved", privacyReviewReference: "privacy-review-001",
    goldReviewStatus: "approved", goldReviewReference: "gold-review-001", goldReviewerReferences: ["reviewer-001", "reviewer-002"],
    goldAdjudicated: true, sourceDigestStatus: "not-checked", canonicalDigestStatus: "not-checked", extractionStatus: "complete",
    snapshotReference: "snapshot-001", sourceFile: "files/source.bin", canonicalTextFile: "files/canonical.txt"
  };
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  const english = report.variants.find(variant => variant.language === "en" && variant.variantTag === "en");
  assert.equal(report.summary.byteVerifiedRows, 1);
  assert.equal(report.summary.byteBlockedRows, 0);
  assert.equal(english.receivedRows, 1);
  assert.equal(english.byteVerifiedRows, 1);
  assert.equal(english.structurallyAcceptedRecordCount, 1);
  assert.equal(english.acceptedDocumentCount, 1);
  assert.equal(english.missing.documents, 2);
  assert.equal(english.missing.independentSources, 2);
  assert.deepEqual(english.missing.partitions, ["validation", "test"]);
});
test("reserves record IDs even when the first row is outside the language scope", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-id-scope-order-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const manifest = path.join(root, "manifest.jsonl");
  const outside = { recordId: "reused-id", language: "xx", variantTag: "xx" };
  const inScope = { recordId: "reused-id", language: "es", variantTag: "es" };
  await writeFile(manifest, [outside, inScope].map(item => JSON.stringify(item)).join("\n") + "\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.summary.parseableEvidenceRows, 0);
  assert.equal(report.summary.malformedRows, 2);
  assert.deepEqual(report.malformedRows.map(item => item.reason), ["language-outside-target-scope", "duplicate-record-id"]);
  assert.equal(report.summary.byteVerifiedRows, 0);
  assert.equal(report.summary.byteBlockedRows, 0);
  assert.equal(report.summary.rawFileAuditRows, 2);
});
test("does not admit a byte-verified record whose BCP-47 tag is absent from the target catalog", async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), "area3-readiness-unassigned-valid-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const files = path.join(root, "files");
  await import("node:fs/promises").then(({ mkdir }) => mkdir(files));
  const source = Buffer.from("original Spanish source bytes", "utf8");
  const canonical = Buffer.from("Texto original de prueba", "utf8");
  await writeFile(path.join(files, "source.bin"), source);
  await writeFile(path.join(files, "canonical.txt"), canonical);
  const digest = bytes => createHash("sha256").update(bytes).digest("hex");
  const record = {
    recordId: "unassigned-es-001", sourceDocumentId: "document-es-001", sourceOwnerId: "owner-es-001", sourceReference: "source-es-001",
    language: "es", variantTag: "es-CL", scripts: ["Latn"], genre: "narrative", partition: "development",
    sourceOrigin: "original", recordKind: "single-language", goldBaseLanguages: ["es"], rightsBasis: "author-owned",
    dataClassification: "owned-nonpersonal", piiDisposition: "none-identified", sourceAvailable: true,
    sourceSha256: digest(source), sourceByteLength: source.byteLength, canonicalTextSha256: digest(canonical),
    canonicalTextUtf8ByteLength: canonical.byteLength, canonicalTextLengthUtf16: canonical.toString("utf8").length,
    rightsStatus: "approved", rightsReviewReference: "rights-review-001", privacyStatus: "approved", privacyReviewReference: "privacy-review-001",
    goldReviewStatus: "approved", goldReviewReference: "gold-review-001", goldReviewerReferences: ["reviewer-001", "reviewer-002"],
    goldAdjudicated: true, sourceDigestStatus: "not-checked", canonicalDigestStatus: "not-checked", extractionStatus: "complete",
    snapshotReference: "snapshot-001", sourceFile: "files/source.bin", canonicalTextFile: "files/canonical.txt"
  };
  const manifest = path.join(root, "manifest.jsonl");
  await writeFile(manifest, JSON.stringify(record) + "\n", "utf8");
  const report = await buildMultilingualCorpusReadinessReport(manifest);
  assert.equal(report.summary.parseableEvidenceRows, 1);
  assert.equal(report.summary.unassignedParseableRows, 1);
  assert.equal(report.summary.byteVerifiedRows, 0);
  assert.equal(report.summary.byteBlockedRows, 0);
  assert.equal(report.summary.structurallyAcceptedDocuments, 0);
  assert.equal(report.summary.rawFileAuditVerifiedRows, 1);
  assert.equal(report.unassignedRows[0].variantTag, "es-CL");
  assert.equal(report.rejectedRecords.length, 0);
  assert.equal(report.languages.find(item => item.language === "es").structurallyAcceptedDocuments, 0);
});

test("propagates extraction observations without changing byte verification",async t=>{
 const root=await mkdtemp(path.join(os.tmpdir(),"area3-readiness-observations-"));t.after(()=>rm(root,{recursive:true,force:true}));
 const files=path.join(root,"files");await import("node:fs/promises").then(({mkdir})=>mkdir(files));
 const source=Buffer.from("original source bytes"),canonical=Buffer.from("A short original text for review.");
 await writeFile(path.join(files,"source.bin"),source);await writeFile(path.join(files,"canonical.txt"),canonical);
 const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
 const record={recordId:"observed-en-001",sourceDocumentId:"document-observed-001",sourceOwnerId:"owner-observed-001",sourceReference:"source-observed-001",language:"en",variantTag:"en",scripts:["Latn"],genre:"narrative",partition:"development",sourceOrigin:"original",recordKind:"single-language",goldBaseLanguages:["en"],rightsBasis:"author-owned",dataClassification:"owned-nonpersonal",piiDisposition:"none-identified",sourceAvailable:true,sourceSha256:digest(source),sourceByteLength:source.byteLength,canonicalTextSha256:digest(canonical),canonicalTextUtf8ByteLength:canonical.byteLength,canonicalTextLengthUtf16:canonical.toString("utf8").length,rightsStatus:"approved",rightsReviewReference:"rights-review-001",privacyStatus:"approved",privacyReviewReference:"privacy-review-001",goldReviewStatus:"approved",goldReviewReference:"gold-review-001",goldReviewerReferences:["reviewer-001","reviewer-002"],goldAdjudicated:true,sourceDigestStatus:"not-checked",canonicalDigestStatus:"not-checked",extractionStatus:"complete",snapshotReference:"snapshot-observed-001",sourceFile:"files/source.bin",canonicalTextFile:"files/canonical.txt"};
 const manifest=path.join(root,"manifest.jsonl");await writeFile(manifest,JSON.stringify(record)+"\n","utf8");
 const report=await buildMultilingualCorpusReadinessReport(manifest),variant=report.variants.find(x=>x.language==="en"&&x.variantTag==="en");
 assert.equal(report.summary.byteVerifiedRows,1);assert.equal(report.summary.observedRows,1);assert.equal(variant.byteVerifiedRows,1);assert.equal(variant.observedRows,1);
 assert.ok(variant.observations.includes("canonical-text-short-review"));assert.equal(report.languages.find(x=>x.language==="en").observedRows,1);assert.ok(report.languages.find(x=>x.language==="en").observations.includes("canonical-text-short-review"));
});
