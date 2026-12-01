import test from "node:test";
import assert from "node:assert/strict";
import { adaptArea1CorpusJsonlBatch } from "../dist/multilingual-corpus-area1-jsonl-adapter.js";
import { assessMultilingualCorpusReadiness } from "../dist/multilingual-corpus-readiness.js";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";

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
    projectCreationMode: "commissioned-for-project",
    projectCreationReference: "commission:private-001",
    originalityDeclarationReference: "originality:private-001",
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
  assert.equal(adapted.records[0].projectCreationMode, "commissioned-for-project");
  assert.equal(adapted.records[0].projectCreationReference, "commission:private-001");
  assert.equal(adapted.records[0].originalityDeclarationReference, "originality:private-001");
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

test("el límite Área 1→3 no convierte metadatos de creación ausentes en evidencia admisible", () => {
  const scope = createTargetCorpusVariantScope();
  const batch = {
    schemaVersion: "1.0.0",
    status: "valid",
    baseLanguage: "es",
    targetVariantTags: ["es-ES"],
    documents: [documentEvidence({
      projectCreationMode: undefined,
      projectCreationReference: undefined,
      originalityDeclarationReference: undefined
    })]
  };
  const adapted = adaptArea1CorpusJsonlBatch(batch, scope);
  const report = assessMultilingualCorpusReadiness(adapted);
  const rejected = report.languages.find(item => item.language === "es").rejectedRecords[0];
  assert.ok(rejected.reasons.includes("work-not-created-specifically-for-this-project"));
  assert.ok(rejected.reasons.includes("project-specific-creation-reference-missing"));
  assert.ok(rejected.reasons.includes("originality-declaration-not-traceable"));
  assert.equal(report.languages.find(item => item.language === "es").acceptedDocumentCount, 0);
});

test("el límite Área 1→3 excluye obra preexistente y materiales públicos o de licencia abierta", () => {
  const scope = createTargetCorpusVariantScope();
  const cases = [
    {
      label: "obra preexistente",
      overrides: { projectCreationMode: "pre-existing-work" },
      expected: "work-not-created-specifically-for-this-project"
    },
    {
      label: "dominio público",
      overrides: { rightsBasis: "public-domain", dataClassification: "public-nonpersonal" },
      expected: "third-party-public-or-open-license-material-not-admissible"
    },
    {
      label: "licencia abierta",
      overrides: { rightsBasis: "open-license", dataClassification: "public-nonpersonal" },
      expected: "third-party-public-or-open-license-material-not-admissible"
    },
    {
      label: "traducción derivada",
      overrides: { sourceOrigin: "translated" },
      expected: "source-is-not-confirmed-original-language"
    }
  ];
  for (const item of cases) {
    const batch = {
      schemaVersion: "1.0.0",
      status: "valid",
      baseLanguage: "es",
      targetVariantTags: ["es-ES"],
      documents: [documentEvidence(item.overrides)]
    };
    const report = assessMultilingualCorpusReadiness(adaptArea1CorpusJsonlBatch(batch, scope));
    const language = report.languages.find(value => value.language === "es");
    assert.equal(language.acceptedDocumentCount, 0, item.label);
    assert.ok(language.rejectedRecords[0].reasons.includes(item.expected), item.label);
  }
});

