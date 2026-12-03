import test from "node:test";
import assert from "node:assert/strict";
import { adaptArea1CorpusJsonlBatch, MAX_AREA1_CORPUS_JSONL_BATCH_DOCUMENTS } from "../dist/multilingual-corpus-area1-jsonl-adapter.js";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";
import { assessMultilingualCorpusReadiness } from "../dist/multilingual-corpus-readiness.js";

function documentEvidence(overrides = {}) {
  return {
    recordId: "doc-es-001",
    sourceDocumentId: "doc-es-001",
    sourceOwnerId: "owner-001",
    sourceReference: "source-001",
    language: "es",
    variantTag: "es-ES",
    scripts: ["Latn"],
    genre: "narrativa",
    partition: "development",
    sourceOrigin: "original",
    recordKind: "single-language",
    goldBaseLanguages: ["es"],
    rightsBasis: "direct-permission",
    dataClassification: "owned-nonpersonal",
    piiDisposition: "none-identified",
    sourceAvailable: true,
    sourceSha256: "a".repeat(64),
    sourceByteLength: 120,
    canonicalTextSha256: "a".repeat(64),
    canonicalTextUtf8ByteLength: 120,
    canonicalTextLengthUtf16: 120,
    rightsStatus: "approved",
    rightsReviewReference: "rights:001",
    privacyStatus: "approved",
    privacyReviewReference: "privacy:001",
    goldReviewStatus: "pending",
    goldReviewerReferences: [],
    goldAdjudicated: false,
    sourceDigestStatus: "verified",
    canonicalDigestStatus: "verified",
    extractionStatus: "complete",
    snapshotReference: "jsonl-text:doc-es-001:" + "a".repeat(64),
    ...overrides
  };
}

test("adapta un lote incremental sin confundirlo con el alcance total de los manifiestos", () => {
  const scope = createTargetCorpusVariantScope();
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: [documentEvidence()]
  };
  const adapted = adaptArea1CorpusJsonlBatch(batch, scope);
  assert.equal(adapted.records.length, 1);
  assert.equal(adapted.records[0].variantTag, "es-ES");
  assert.deepEqual(adapted.records[0].scripts, ["Latn"]);
  assert.deepEqual(adapted.targetVariantTagsByLanguage.es, ["es", "es-ES", "es-MX", "es-AR", "es-419"]);
  assert.equal(Object.values(adapted.targetVariantTagsByLanguage).flat().length, 97);
});

test("no acepta tags del lote que no figuren en el manifiesto vigente", () => {
  const scope = createTargetCorpusVariantScope();
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-XX"],
    documents: []
  };
  assert.throws(() => adaptArea1CorpusJsonlBatch(batch, scope), /no pertenecen al manifiesto/);
});

test("exige alcance de los 30 manifiestos y documentos coherentes con el lote", () => {
  const scope = createTargetCorpusVariantScope();
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: [documentEvidence({ language: "pt" })]
  };
  const incompleteScope = { ...scope };
  delete incompleteScope.ta;
  assert.throws(() => adaptArea1CorpusJsonlBatch(batch, incompleteScope), /exactamente los 30 idiomas/);
  assert.throws(() => adaptArea1CorpusJsonlBatch(batch, scope), /no coincide con el idioma base/);
});


test("rechaza manifiestos cuyo catálogo completo difiere de la instantánea auditada", () => {
  const scope = createTargetCorpusVariantScope();
  const missingVariant = { ...scope, es: scope.es.filter(tag => tag !== "es-419") };
  const unexpectedVariant = { ...scope, es: [...scope.es, "es-XX"] };
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: []
  };
  assert.throws(() => adaptArea1CorpusJsonlBatch(batch, missingVariant), /no coincide con la instantánea auditada/);
  assert.throws(() => adaptArea1CorpusJsonlBatch(batch, unexpectedVariant), /no coincide con la instantánea auditada/);
});

test("rechaza resultados rechazados o con versión desconocida", () => {
  const scope = createTargetCorpusVariantScope();
  assert.throws(() => adaptArea1CorpusJsonlBatch({ schemaVersion: "1.0.0", status: "rejected" }, scope), /JSONL 1.0.0 válido/);
  assert.throws(() => adaptArea1CorpusJsonlBatch({ schemaVersion: "2.0.0", status: "valid" }, scope), /JSONL 1.0.0 válido/);
});


test("aísla y congela las listas anidadas para que el productor no pueda mutar evidencia ya adaptada", () => {
  const scope = createTargetCorpusVariantScope();
  const scripts = ["Latn"];
  const goldBaseLanguages = ["es"];
  const goldReviewerReferences = ["reviewer-a"];
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: [documentEvidence({ scripts, goldBaseLanguages, goldReviewerReferences })]
  };

  const adapted = adaptArea1CorpusJsonlBatch(batch, scope);
  const record = adapted.records[0];

  scripts.push("Cyrl");
  goldBaseLanguages.push("pt");
  goldReviewerReferences.push("reviewer-b");

  assert.deepEqual(record.scripts, ["Latn"]);
  assert.deepEqual(record.goldBaseLanguages, ["es"]);
  assert.deepEqual(record.goldReviewerReferences, ["reviewer-a"]);
  assert.equal(Object.isFrozen(record.scripts), true);
  assert.equal(Object.isFrozen(record.goldBaseLanguages), true);
  assert.equal(Object.isFrozen(record.goldReviewerReferences), true);
  assert.throws(() => record.scripts.push("Cyrl"), TypeError);
  assert.throws(() => record.goldBaseLanguages.push("pt"), TypeError);
  assert.throws(() => record.goldReviewerReferences.push("reviewer-b"), TypeError);
});


test("copia y congela el alcance de variantes de los manifiestos y las colecciones de salida", () => {
  const originalScope = createTargetCorpusVariantScope();
  const mutableScope = Object.fromEntries(
    Object.entries(originalScope).map(([language, tags]) => [language, [...tags]])
  );
  const expectedSpanishTags = [...mutableScope.es];
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: [documentEvidence()]
  };

  const adapted = adaptArea1CorpusJsonlBatch(batch, mutableScope);
  mutableScope.es.push("es-XX");
  mutableScope.pt.push("pt-XX");

  assert.deepEqual(adapted.targetVariantTagsByLanguage.es, expectedSpanishTags);
  assert.deepEqual(adapted.targetVariantTagsByLanguage.pt, originalScope.pt);
  assert.equal(Object.isFrozen(adapted.targetVariantTagsByLanguage), true);
  assert.equal(Object.isFrozen(adapted.targetVariantTagsByLanguage.es), true);
  assert.equal(Object.isFrozen(adapted.targetVariantTagsByLanguage.pt), true);
  assert.equal(Object.isFrozen(adapted.records), true);
  assert.equal(Object.isFrozen(adapted.records[0]), true);
  assert.throws(() => adapted.targetVariantTagsByLanguage.es.push("es-XX"), TypeError);
  assert.throws(() => adapted.records.push(documentEvidence()), TypeError);
});


test("conserva evidencia anidada malformada para que readiness la rechace sin normalizarla", () => {
  const scope = createTargetCorpusVariantScope();
  const malformedEvidence = documentEvidence({
    scripts: ["Latn", "ABCD"],
    goldBaseLanguages: ["es", "pt"],
    goldReviewerReferences: ["reviewer-a", ""]
  });
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: [malformedEvidence]
  };

  const adapted = adaptArea1CorpusJsonlBatch(batch, scope);
  assert.deepEqual(adapted.records[0].scripts, ["Latn", "ABCD"]);
  assert.deepEqual(adapted.records[0].goldBaseLanguages, ["es", "pt"]);
  assert.deepEqual(adapted.records[0].goldReviewerReferences, ["reviewer-a", ""]);
  assert.equal(Object.isFrozen(adapted.records[0].scripts), true);
  assert.equal(Object.isFrozen(adapted.records[0].goldBaseLanguages), true);
  assert.equal(Object.isFrozen(adapted.records[0].goldReviewerReferences), true);

  const report = assessMultilingualCorpusReadiness(adapted);
  const spanish = report.languages.find(item => item.language === "es");
  assert.equal(spanish.acceptedDocumentCount, 0);
  assert.ok(spanish.rejectedRecords[0].reasons.includes("gold-script-invalid"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("gold-base-language-does-not-match-record-language"));
  assert.ok(spanish.rejectedRecords[0].reasons.includes("two-independent-gold-reviewers-required"));
});

test("rechaza lotes JSONL que exceden el límite antes de mapear sus documentos", () => {
  const scope = createTargetCorpusVariantScope();
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: new Array(MAX_AREA1_CORPUS_JSONL_BATCH_DOCUMENTS + 1)
  };
  assert.throws(() => adaptArea1CorpusJsonlBatch(batch, scope), /hasta 30.000 evidencias/u);
});

