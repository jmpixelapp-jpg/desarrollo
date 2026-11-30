import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { evaluateLanguageCorpusPartition } from "../dist/language-corpus-evaluation.js";

const timestamp = "2026-11-30T12:00:00.000Z";
const sha = (text) => createHash("sha256").update(text).digest("hex");
const record = (text, overrides = {}) => ({
  recordId: "chapter-001",
  sourceDocumentReference: "source:book-01",
  sourceRevision: 3,
  sourceStartUtf16: 0,
  partition: "test",
  contentSha256: "a".repeat(64),
  byteLength: 1234,
  canonicalTextSha256: sha(text),
  canonicalTextUtf8ByteLength: new TextEncoder().encode(text).byteLength,
  textLengthUtf16: text.length,
  format: "txt",
  genre: "Fantasy Adventure",
  kind: "single-language",
  goldBaseLanguages: ["en"],
  goldVariantTags: [],
  observedScripts: ["Latn"],
  direction: "ltr",
  rightsBasis: "synthetic",
  rightsHolderReference: "owner:internal",
  licenseIdentifier: "synthetic",
  attributionText: "Generated internal fixture.",
  rightsEvidenceReference: "rights:synthetic",
  dataClassification: "synthetic",
  piiDisposition: "none-identified",
  goldReview: {
    status: "approved",
    reviewReference: "gold:001",
    reviewerReferences: ["reviewer:a", "reviewer:b"],
    reviewedAt: timestamp
  },
  ...overrides
});
const manifest = (records) => ({
  schemaVersion: "1.1.0",
  manifestId: "manifest-eval-01",
  datasetId: "dataset-eval-01",
  datasetVersion: "1.0.0",
  title: "Synthetic integration fixture",
  provenance: {
    sourceName: "Internal generator",
    sourceReference: "internal:synthetic",
    collectedAt: timestamp
  },
  rightsReview: {
    status: "approved",
    usageScope: "evaluation-only",
    reviewerReference: "reviewer:rights",
    reviewReference: "rights:review",
    evidenceReference: "rights:evidence",
    reviewedAt: timestamp
  },
  privacyReview: {
    status: "approved",
    reviewerReference: "reviewer:privacy",
    reviewReference: "privacy:review",
    evidenceReference: "privacy:evidence",
    retentionPolicyReference: "retention:synthetic",
    reviewedAt: timestamp
  },
  records
});

test("evalúa una partición desde manifiesto y no devuelve el texto", () => {
  const text = "The moon and the stars are bright.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text)]),
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }]
  });
  assert.equal(result.status, "complete");
  assert.equal(result.partition, "test");
  assert.equal(result.evaluation.metrics.fixtureCount, 1);
  assert.equal(result.evaluation.metrics.languageAssignmentCount, 0);
  assert.ok(!JSON.stringify(result).includes(text));
  assert.match(result.manifestSha256, /^[a-f0-9]{64}$/u);
});

test("rechaza texto cuyo hash o longitud no coincide con el manifiesto", () => {
  const expected = "The moon and the stars are bright.";
  const altered = "The Mars and the stars are bright.";
  const m = manifest([record(expected)]);
  const digestMismatch = evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text: altered }]
  });
  const lengthMismatch = evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text: "short" }]
  });
  assert.equal(digestMismatch.status, "rejected");
  assert.equal(digestMismatch.error.code, "canonical-text-digest-mismatch");
  assert.equal(lengthMismatch.status, "rejected");
  assert.equal(lengthMismatch.error.code, "canonical-text-length-mismatch");
});

test("solo evalúa la partición seleccionada y exige su conjunto completo de textos", () => {
  const devText = "The draft is still evolving.";
  const testText = "The final chapter starts here.";
  const m = manifest([
    record(devText, {
      recordId: "development-01",
      sourceDocumentReference: "source:dev",
      partition: "development",
      contentSha256: "b".repeat(64)
    }),
    record(testText, {
      recordId: "test-01",
      sourceDocumentReference: "source:test",
      partition: "test",
      contentSha256: "c".repeat(64)
    })
  ]);
  const result = evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "test-01", text: testText }]
  });
  assert.equal(result.status, "complete");
  assert.equal(result.evaluation.metrics.fixtureCount, 1);
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [
      { recordId: "test-01", text: testText },
      { recordId: "development-01", text: devText }
    ]
  }).status, "rejected");
});

test("rechaza fuentes duplicadas, faltantes o con campos adicionales", () => {
  const text = "The story begins.";
  const m = manifest([record(text)]);
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }, { recordId: "chapter-001", text }]
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: []
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text, raw: text }]
  }).status, "rejected");
});

test("mantiene offsets absolutos y señala variantes todavía no medidas", () => {
  const text = "The house and moon.";
  const result = evaluateLanguageCorpusPartition({
    manifest: manifest([record(text, {
      sourceStartUtf16: 4096,
      goldVariantTags: ["en-GB"]
    })]),
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }]
  });
  assert.equal(result.status, "complete");
  assert.ok(result.warnings.some((warning) => warning.includes("variantes gold")));
  assert.equal(result.evaluation.fixtures[0].fixtureId, "chapter-001");
  assert.equal(result.evaluation.metrics.languageAssignmentCount, 0);
});

test("rechaza particiones vacías, manifiestos inválidos y UTF-16 malformado", () => {
  const text = "The story.";
  const m = manifest([record(text)]);
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "validation",
    textSources: []
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: { ...m, rightsReview: { status: "pending" } },
    partition: "test",
    textSources: [{ recordId: "chapter-001", text }]
  }).status, "rejected");
  assert.equal(evaluateLanguageCorpusPartition({
    manifest: m,
    partition: "test",
    textSources: [{ recordId: "chapter-001", text: "\ud800" }]
  }).status, "rejected");
});
