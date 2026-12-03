import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  validateLanguageCorpusManifest,
  verifyLanguageCorpusDigest,
  LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
  MAX_LANGUAGE_CORPUS_MANIFEST_RECORDS,
  MAX_LANGUAGE_CORPUS_RECORD_BYTES,
  MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES
} from "../dist/language-corpus-manifest.js";

const timestamp = "2026-11-30T12:00:00.000Z";
const digest = (text) => createHash("sha256").update(text).digest("hex");

function record(overrides = {}) {
  return {
    recordId: "record-001",
    sourceDocumentReference: "source:synthetic-book-01",
    sourceRevision: 1,
    sourceStartUtf16: 0,
    partition: "test",
    contentSha256: "a".repeat(64),
    byteLength: 32,
    canonicalTextSha256: "e".repeat(64),
    canonicalTextUtf8ByteLength: 32,
    textLengthUtf16: 32,
    format: "txt",
    genre: "Fantasy   Adventure",
    kind: "single-language",
    goldBaseLanguages: ["en"],
    goldVariantTags: ["en-US"],
    observedScripts: ["Latn"],
    direction: "ltr",
    rightsBasis: "synthetic",
    rightsHolderReference: "owner:internal",
    licenseIdentifier: "internal-synthetic",
    attributionText: "Fixture sintético generado para pruebas internas.",
    rightsEvidenceReference: "evidence:synthetic-rights-01",
    dataClassification: "synthetic",
    piiDisposition: "none-identified",
    goldReview: {
      status: "approved",
      reviewReference: "gold-review:001",
      reviewerReferences: ["reviewer:alpha", "reviewer:beta"],
      reviewedAt: timestamp,
      adjudicationNote: "Etiqueta gold revisada."
    },
    ...overrides
  };
}

function manifest(records = [record()], overrides = {}) {
  return {
    schemaVersion: LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION,
    manifestId: "manifest-synthetic-001",
    datasetId: "dataset-synthetic-001",
    datasetVersion: "1.0.0",
    title: "Fixture de evaluación sintético",
    provenance: {
      sourceName: "Synthetic fixture generator",
      sourceReference: "internal:test-fixtures",
      collectedAt: timestamp
    },
    rightsReview: {
      status: "approved",
      usageScope: "evaluation-only",
      reviewerReference: "reviewer:rights",
      reviewReference: "rights-review:001",
      evidenceReference: "evidence:synthetic-only",
      reviewedAt: timestamp
    },
    privacyReview: {
      status: "approved",
      reviewerReference: "reviewer:privacy",
      reviewReference: "privacy-review:001",
      evidenceReference: "evidence:no-personal-data",
      retentionPolicyReference: "policy:synthetic-retention",
      reviewedAt: timestamp
    },
    records,
    ...overrides
  };
}

async function* byteChunks(bytes, chunkSize = 5) {
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    yield bytes.slice(offset, Math.min(bytes.length, offset + chunkSize));
  }
}

test("valida un manifiesto sintético completo y produce hash determinista", () => {
  const input = manifest();
  const first = validateLanguageCorpusManifest(input);
  const second = validateLanguageCorpusManifest(input);
  assert.equal(first.status, "valid");
  assert.equal(first.schemaVersion, LANGUAGE_CORPUS_MANIFEST_SCHEMA_VERSION);
  assert.equal(first.manifest.records[0].genre, "fantasy adventure");
  assert.equal(first.manifest.records[0].goldVariantTags[0], "en-US");
  assert.equal(first.manifestSha256, second.manifestSha256);
  assert.match(first.manifestSha256, /^[a-f0-9]{64}$/u);
  assert.equal(first.summary.recordCount, 1);
  assert.equal(first.summary.testRecordCount, 1);
  assert.equal(first.summary.variantAnnotatedRecordCount, 1);
  assert.ok(first.warnings.some((warning) => warning.includes("validation")));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.manifest));
  assert.ok(Object.isFrozen(first.manifest.records));
  assert.ok(Object.isFrozen(first.manifest.records[0].goldBaseLanguages));
});

test("acepta etiquetas unknown y mixed con revisión gold doble", () => {
  const unknown = record({
    recordId: "unknown-001",
    sourceDocumentReference: "source:unknown-01",
    contentSha256: "b".repeat(64),
    kind: "unknown",
    goldBaseLanguages: [],
    goldVariantTags: [],
    observedScripts: [],
    direction: "neutral"
  });
  const mixed = record({
    recordId: "mixed-001",
    sourceDocumentReference: "source:mixed-01",
    contentSha256: "c".repeat(64),
    kind: "mixed-language",
    goldBaseLanguages: ["es", "en"],
    goldVariantTags: ["es-MX", "en-GB"]
  });
  const result = validateLanguageCorpusManifest(manifest([unknown, mixed]));
  assert.equal(result.status, "valid");
  assert.deepEqual(result.manifest.records.map((item) => item.recordId), ["mixed-001", "unknown-001"]);
});

test("rechaza la inclusión accidental de texto fuente en el manifiesto", () => {
  const input = manifest([record({ text: "This source must not be copied into metadata." })]);
  const result = validateLanguageCorpusManifest(input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "unexpected-record-field");
});

test("rechaza derechos, privacidad o procedencia incompletos", () => {
  assert.equal(validateLanguageCorpusManifest(manifest([record()], {
    rightsReview: { status: "pending" }
  })).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record()], {
    privacyReview: { status: "pending" }
  })).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record()], {
    provenance: { sourceName: "x", sourceReference: "y", collectedAt: "yesterday" }
  })).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record()], {
    rightsReview: {
      ...manifest().rightsReview,
      evidenceReference: ""
    }
  })).status, "rejected");
});

test("rechaza etiquetas gold, variantes y escrituras no catalogadas", () => {
  assert.equal(validateLanguageCorpusManifest(manifest([record({ goldBaseLanguages: ["zz"] })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({ goldVariantTags: ["pt-BR"] })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({ observedScripts: ["Fake"] })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({ kind: "mixed-language" })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({ kind: "unknown", goldBaseLanguages: ["en"] })])).status, "rejected");
});

test("exige particiones válidas y evita fuga del mismo documento entre particiones", () => {
  const first = record({ recordId: "dev", partition: "development" });
  const second = record({
    recordId: "test",
    partition: "test",
    contentSha256: "d".repeat(64)
  });
  const leakage = validateLanguageCorpusManifest(manifest([first, second]));
  assert.equal(leakage.status, "rejected");
  assert.equal(leakage.error.code, "document-partition-leakage");
  assert.equal(validateLanguageCorpusManifest(manifest([record({ partition: "holdout" })])).status, "rejected");
});

test("permite varios segmentos del mismo archivo dentro de una sola partición", () => {
  const first = record({
    recordId: "segment-001",
    sourceStartUtf16: 0,
    canonicalTextSha256: "c".repeat(64)
  });
  const second = record({
    recordId: "segment-002",
    sourceStartUtf16: 32,
    canonicalTextSha256: "d".repeat(64)
  });
  const result = validateLanguageCorpusManifest(manifest([first, second]));
  assert.equal(result.status, "valid");
  assert.equal(result.summary.recordCount, 2);
  assert.equal(result.summary.uniqueSourceDocumentCount, 1);
});

test("rechaza segmentos solapados del mismo documento y revisión, pero permite límites adyacentes", () => {
  const first = record({
    recordId: "segment-overlap-001",
    sourceStartUtf16: 0,
    textLengthUtf16: 32,
    canonicalTextSha256: "c".repeat(64)
  });
  const overlapping = record({
    recordId: "segment-overlap-002",
    sourceStartUtf16: 31,
    textLengthUtf16: 32,
    canonicalTextSha256: "d".repeat(64)
  });
  const rejected = validateLanguageCorpusManifest(manifest([first, overlapping]));
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.error.code, "overlapping-source-ranges");

  const adjacent = record({
    ...overlapping,
    sourceStartUtf16: 32,
    canonicalTextSha256: "d".repeat(64)
  });
  const accepted = validateLanguageCorpusManifest(manifest([first, adjacent]));
  assert.equal(accepted.status, "valid");
});

test("rechaza IDs y hashes duplicados", () => {
  const first = record();
  const duplicateId = { ...record({ contentSha256: "b".repeat(64) }) };
  assert.equal(validateLanguageCorpusManifest(manifest([first, duplicateId])).status, "rejected");
  const duplicateHash = record({
    recordId: "record-002",
    sourceDocumentReference: "source:other-book",
    partition: "test"
  });
  assert.equal(validateLanguageCorpusManifest(manifest([first, duplicateHash])).status, "rejected");
  const differentRevision = record({
    recordId: "record-revision-2",
    sourceRevision: 2
  });
  const revisionDigest = validateLanguageCorpusManifest(manifest([first, differentRevision]));
  assert.equal(revisionDigest.status, "rejected");
  assert.equal(revisionDigest.error.code, "duplicate-content-digest");
});

test("impone coherencia entre derechos y clasificación de privacidad", () => {
  assert.equal(validateLanguageCorpusManifest(manifest([record({
    rightsBasis: "public-domain",
    dataClassification: "synthetic"
  })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({
    dataClassification: "deidentified",
    piiDisposition: "none-identified"
  })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({
    dataClassification: "owned-nonpersonal",
    rightsBasis: "open-license"
  })])).status, "rejected");
});

test("rechaza revisiones gold con menos de dos revisores", () => {
  const result = validateLanguageCorpusManifest(manifest([record({
    goldReview: {
      status: "approved",
      reviewReference: "gold-review:weak",
      reviewerReferences: ["reviewer:solo"],
      reviewedAt: timestamp
    }
  })]));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "gold-reviewer-count-invalid");
});

test("aplica límites de registros, texto y bytes declarados", () => {
  assert.ok(MAX_LANGUAGE_CORPUS_MANIFEST_RECORDS > 0);
  assert.ok(MAX_LANGUAGE_CORPUS_RECORD_BYTES > 0);
  assert.ok(MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES > 0);
  assert.equal(validateLanguageCorpusManifest(manifest(
    Array.from({ length: MAX_LANGUAGE_CORPUS_MANIFEST_RECORDS + 1 }, (_, index) =>
      record({
        recordId: "r-" + index,
        sourceDocumentReference: "source:" + index,
        contentSha256: index.toString(16).padStart(64, "0")
      })
    )
  )).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({
    textLengthUtf16: 3 * 1024 * 1024
  })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({
    byteLength: MAX_LANGUAGE_CORPUS_RECORD_BYTES + 1
  })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({
    sourceStartUtf16: -1
  })])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record({
    canonicalTextSha256: "invalid"
  })])).status, "rejected");
  const aggregate = Array.from({ length: 9 }, (_, index) => record({
    recordId: "aggregate-" + index,
    sourceDocumentReference: "source:aggregate-" + index,
    contentSha256: index.toString(16).padStart(64, "0"),
    textLengthUtf16: 2 * 1024 * 1024
  }));
  assert.equal(validateLanguageCorpusManifest(manifest(aggregate)).status, "rejected");
});

test("verifica SHA-256 incremental por chunks sin concatenar el archivo", async () => {
  const bytes = new TextEncoder().encode("Synthetic local corpus bytes — chunked.");
  const expectedSha256 = digest(bytes);
  const result = await verifyLanguageCorpusDigest({
    expectedSha256,
    expectedByteLength: bytes.byteLength,
    chunks: byteChunks(bytes, 3)
  });
  assert.equal(result.status, "verified");
  assert.equal(result.actualSha256, expectedSha256);
  assert.equal(result.actualByteLength, bytes.byteLength);
});

test("distingue hash incorrecto de tamaño incorrecto", async () => {
  const bytes = new TextEncoder().encode("corpus");
  const hashMismatch = await verifyLanguageCorpusDigest({
    expectedSha256: "0".repeat(64),
    expectedByteLength: bytes.byteLength,
    chunks: byteChunks(bytes, 2)
  });
  const lengthMismatch = await verifyLanguageCorpusDigest({
    expectedSha256: digest(bytes),
    expectedByteLength: bytes.byteLength + 1,
    chunks: byteChunks(bytes, 2)
  });
  assert.equal(hashMismatch.status, "mismatch");
  assert.equal(hashMismatch.reason, "sha256-mismatch");
  assert.equal(lengthMismatch.status, "mismatch");
  assert.equal(lengthMismatch.reason, "byte-length-mismatch");
});

test("rechaza chunks inválidos y presupuestos superados", async () => {
  const bytes = new Uint8Array(32);
  const tooMany = async function* () {
    yield new Uint8Array([1]);
    yield new Uint8Array([2]);
  };
  const oversized = async function* () {
    yield new Uint8Array(MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES + 1);
  };
  const badLimits = await verifyLanguageCorpusDigest({
    expectedSha256: "0".repeat(64),
    expectedByteLength: 1,
    chunks: byteChunks(bytes),
    limits: { maxChunks: 0 }
  });
  const invalidChunk = await verifyLanguageCorpusDigest({
    expectedSha256: "0".repeat(64),
    expectedByteLength: 1,
    chunks: (async function* () { yield "not-bytes"; })()
  });
  const extraText = await verifyLanguageCorpusDigest({
    expectedSha256: "0".repeat(64),
    expectedByteLength: 1,
    chunks: byteChunks(bytes),
    text: "must not be accepted"
  });
  const overChunks = await verifyLanguageCorpusDigest({
    expectedSha256: "0".repeat(64),
    expectedByteLength: 1,
    chunks: tooMany(),
    limits: { maxChunks: 1 }
  });
  const overChunkSize = await verifyLanguageCorpusDigest({
    expectedSha256: "0".repeat(64),
    expectedByteLength: MAX_LANGUAGE_CORPUS_DIGEST_CHUNK_BYTES + 1,
    chunks: oversized()
  });
  assert.equal(badLimits.status, "rejected");
  assert.equal(invalidChunk.status, "rejected");
  assert.equal(extraText.status, "rejected");
  assert.equal(overChunks.status, "rejected");
  assert.equal(overChunkSize.status, "rejected");
});

test("marca como unavailable una fuente que falla a mitad de la lectura", async () => {
  const chunks = async function* () {
    yield new Uint8Array([1, 2, 3]);
    throw new Error("synthetic read failure");
  };
  const result = await verifyLanguageCorpusDigest({
    expectedSha256: "0".repeat(64),
    expectedByteLength: 4,
    chunks: chunks()
  });
  assert.equal(result.status, "unavailable");
});

test("rechaza fechas, versiones, campos desconocidos y manifests vacíos", () => {
  assert.equal(validateLanguageCorpusManifest(manifest([])).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record()], {
    datasetVersion: "not-semver"
  })).status, "rejected");
  assert.equal(validateLanguageCorpusManifest(manifest([record()], {
    unexpected: true
  })).status, "rejected");
});


test("rejects C1 Unicode control characters in language corpus manifest labels", () => {
  const result = validateLanguageCorpusManifest(manifest([
    record({ genre: "fantasy\u0085adventure" })
  ]));
  assert.equal(result.status, "rejected");
});

test("treats identical offsets in different source revisions as separate coordinate spaces",()=>{
 const revisionOne=record({
  recordId:"revision-one",
  sourceRevision:1,
  sourceStartUtf16:12,
  textLengthUtf16:20,
  contentSha256:"a".repeat(64),
  canonicalTextSha256:"c".repeat(64)
 });
 const revisionTwo=record({
  recordId:"revision-two",
  sourceRevision:2,
  sourceStartUtf16:12,
  textLengthUtf16:20,
  contentSha256:"b".repeat(64),
  canonicalTextSha256:"d".repeat(64)
 });
 const result=validateLanguageCorpusManifest(manifest([revisionOne,revisionTwo]));
 assert.equal(result.status,"valid");
 assert.equal(result.summary.recordCount,2);
});
