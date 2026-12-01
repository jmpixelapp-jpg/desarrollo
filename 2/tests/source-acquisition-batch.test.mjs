import test from "node:test";
import assert from "node:assert/strict";
import { observeSourceAcquisitionBatch, sha256Utf8, utf8ByteLength } from "../dist/index.js";

const SHA_A = "a".repeat(64);
const TARGET_VARIANTS = [
  "en", "en-US", "zh", "zh-Hans", "es", "es-ES", "es-MX", "fr", "fr-FR",
  "de", "de-DE", "ru", "ja", "ja-JP", "pt", "pt-BR", "it", "it-IT",
  "ar", "ar-EG", "ko", "nl", "nl-NL", "hi", "bn", "ur", "tr", "pl",
  "sv", "fa", "id", "vi", "el", "he", "uk", "ro", "cs", "th", "da",
  "no", "nb-NO", "nn-NO", "ta"
];

function makeDocument(language, languageTag, documentId, text = "Texto original.", overrides = {}) {
  const evidenceOverrides = overrides.evidence ?? {};
  const snapshotOverrides = overrides.snapshot ?? {};
  const snapshot = {
    projectId: "project-real-data",
    documentId,
    revision: 1,
    language,
    text,
    sourceFormat: "txt",
    ...snapshotOverrides
  };
  const evidence = {
    sourceResourceId: "resource-" + documentId,
    sourceSha256: SHA_A,
    sourceByteLength: 512,
    canonicalTextSha256: sha256Utf8(text),
    canonicalTextByteLength: utf8ByteLength(text),
    origin: "project-created",
    creatorReference: "creator-a",
    sourceReference: "source-" + documentId,
    genreId: "narrative-prose",
    partition: "development",
    rightsGrantReference: "rights-" + documentId,
    rightsReviewReference: "rights-review-" + documentId,
    rightsReviewStatus: "approved",
    privacyReviewReference: "privacy-review-" + documentId,
    privacyReviewStatus: "approved",
    originalityDeclarationReference: "originality-" + documentId,
    originalityStatus: "declared-original",
    humanAuthorshipDeclarationReference: "human-author-" + documentId,
    humanAuthorshipStatus: "human-authored",
    linguisticReviewReference: "language-review-" + documentId,
    linguisticReviewStatus: "approved",
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    reviewedAt: "2026-12-01T12:00:00.000Z",
    scriptTag: "Latn",
    direction: "ltr",
    ...evidenceOverrides
  };
  return { snapshot, languageTag, evidence };
}

function batch(documents = []) {
  return { projectId: "project-real-data", targetVariantTags: TARGET_VARIANTS, documents };
}

test("informa los 30 idiomas como no recibidos cuando no existen documentos", () => {
  const result = observeSourceAcquisitionBatch(batch());
  assert.equal(result.status, "empty");
  assert.equal(result.documentCount, 0);
  assert.equal(result.expectedVariantCount, TARGET_VARIANTS.length);
  assert.equal(result.variantCoverage.length, TARGET_VARIANTS.length);
  assert.ok(result.variantCoverage.every(item => item.status === "not-received"));
  assert.ok(result.variantCoverage.every(item => item.familyMetrics.every(metric => metric.status === "not-evaluated")));
  assert.equal(result.languageCoverage.length, 30);
  assert.ok(result.languageCoverage.every(item => item.status === "not-received"));
  assert.ok(result.languageCoverage.every(item => item.documentCount === 0));
  assert.equal(result.gateEffect, "none");
});

test("procesa una fuente declarada y mantiene separado lo observado de la cobertura suficiente", () => {
  const text = "Capítulo ١: una entrada original.";
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("ar", "ar-EG", "doc-ar-1", text, {
      evidence: { scriptTag: "Arab", direction: "rtl" }
    })
  ]));
  assert.equal(result.status, "partial");
  assert.equal(result.documentCount, 1);
  const language = result.languageCoverage.find(item => item.language === "ar");
  assert.equal(language.status, "partial");
  assert.deepEqual(language.variants, ["ar-EG"]);
  assert.ok(language.missingVariants.includes("ar"));
  const variant = result.variantCoverage.find(item => item.languageTag === "ar-EG");
  assert.equal(variant.status, "partial");
  assert.equal(variant.meetsMinimumCorpusStructure, false);
  assert.equal(variant.readyForGoldAnnotation, false);
  assert.ok(variant.missingRequirements.length > 0);
  assert.ok(result.documents[0].familyCounts["numeric-sequence"] >= 1);
});

test("mantiene variantes del mismo idioma como grupos independientes", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("es", "es-ES", "doc-es-es", "El texto."),
    makeDocument("es", "es-MX", "doc-es-mx", "El texto.")
  ]));
  const variants = result.variantCoverage.filter(item => item.language === "es").map(item => item.languageTag).sort();
  assert.deepEqual(variants, ["es", "es-ES", "es-MX"]);
  const es = result.languageCoverage.find(item => item.language === "es");
  assert.deepEqual(es.targetVariants, ["es", "es-ES", "es-MX"]);
  assert.deepEqual(es.missingVariants, ["es"]);
  assert.deepEqual(es.variants, ["es-ES", "es-MX"]);
  assert.equal(result.variantCoverage.length, TARGET_VARIANTS.length);
});

test("solo marca listo para anotación gold cuando se cumplen mínimos por variante", () => {
  const docs = [
    makeDocument("en", "en-US", "doc-en-1", "Original one.", {
      evidence: { creatorReference: "creator-a", sourceReference: "source-a", genreId: "fiction", partition: "development" }
    }),
    makeDocument("en", "en-US", "doc-en-2", "Original two.", {
      evidence: { creatorReference: "creator-b", sourceReference: "source-b", genreId: "nonfiction", partition: "validation" }
    }),
    makeDocument("en", "en-US", "doc-en-3", "Original three.", {
      evidence: { creatorReference: "creator-a", sourceReference: "source-c", genreId: "fiction", partition: "test" }
    })
  ];
  const result = observeSourceAcquisitionBatch(batch(docs));
  const variant = result.variantCoverage.find(item => item.languageTag === "en-US");
  assert.equal(variant.documentCount, 3);
  assert.equal(variant.distinctSourceReferenceCount, 3);
  assert.equal(variant.distinctCreatorReferenceCount, 2);
  assert.equal(variant.distinctGenreCount, 2);
  assert.deepEqual(variant.partitions, ["development", "test", "validation"]);
  assert.equal(variant.meetsMinimumCorpusStructure, true);
  assert.equal(variant.readyForGoldAnnotation, true);
  assert.equal(result.status, "partial");
  assert.equal(result.gateEffect, "none");
});

test("no permite que una misma fuente cruce particiones", () => {
  const docs = [
    makeDocument("es", "es-ES", "doc-split-a", "Texto A.", {
      evidence: { sourceReference: "same-work", partition: "development" }
    }),
    makeDocument("es", "es-ES", "doc-split-b", "Texto B.", {
      evidence: { sourceReference: "same-work", partition: "test" }
    })
  ];
  assert.throws(() => observeSourceAcquisitionBatch(batch(docs)), /no puede cruzar particiones/);
});

test("rechaza un tag cuyo idioma base no coincide con el snapshot", () => {
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("es", "pt-BR", "doc-wrong-tag")
  ])), /compatible con language/);
  assert.throws(() => observeSourceAcquisitionBatch({
    projectId: "project-real-data",
    targetVariantTags: [...TARGET_VARIANTS, "xx-US"],
    documents: []
  }), /no pertenece al catálogo/);
  assert.throws(() => observeSourceAcquisitionBatch({
    projectId: "project-real-data",
    targetVariantTags: TARGET_VARIANTS.filter(tag => tag !== "ta"),
    documents: []
  }), /cada uno de los 30 idiomas/);
});

test("exige derechos, privacidad, originalidad y revisión lingüística aprobados", () => {
  for (const evidence of [
    { rightsReviewStatus: "pending" },
    { privacyReviewStatus: "pending" },
    { originalityStatus: "unknown" },
    { humanAuthorshipStatus: "ai-generated" },
    { linguisticReviewStatus: "pending" }
  ]) {
    assert.throws(() => observeSourceAcquisitionBatch(batch([
      makeDocument("fr", "fr-FR", "doc-unapproved-" + Object.keys(evidence)[0], "Texte.", { evidence })
    ])), /no acredita declaraciones aprobadas/);
  }
});

test("rechaza material encargado o creado fuera del proyecto", () => {
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("fr", "fr-FR", "doc-commissioned", "Texte.", {
      evidence: { origin: "project-commissioned" }
    })
  ])), /solo admite project-created|terceros/);
});

test("exige dos revisores distintos y el creador no puede revisarse a sí mismo", () => {
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("de", "de-DE", "doc-reviewers-1", "Text.", {
      evidence: { reviewerReferences: ["reviewer-a", "reviewer-a"] }
    })
  ])), /dos referencias distintas/);
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("de", "de-DE", "doc-reviewers-2", "Text.", {
      evidence: { reviewerReferences: ["creator-a", "reviewer-b"] }
    })
  ])), /creador figure como su propio revisor/);
});

test("verifica la longitud UTF-8 del snapshot frente al manifiesto canónico", () => {
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("pt", "pt-BR", "doc-byte-length", "ação", {
      evidence: { canonicalTextByteLength: 1 }
    })
  ])), /canonicalTextByteLength no coincide/);
});

test("rechaza hashes inválidos, textos vacíos e IDs documentales duplicados", () => {
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("it", "it-IT", "doc-bad-hash", "Testo.", {
      evidence: { sourceSha256: "not-a-hash" }
    })
  ])), /SHA-256/);
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("it", "it-IT", "doc-bad-canonical-hash", "Testo.", {
      evidence: { canonicalTextSha256: SHA_A }
    })
  ])), /canonicalTextSha256 no coincide/);
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("it", "it-IT", "doc-empty", "")
  ])), /vacío/);
  assert.throws(() => observeSourceAcquisitionBatch(batch([
    makeDocument("it", "it-IT", "doc-duplicate"),
    makeDocument("it", "it-IT", "doc-duplicate")
  ])), /documentIds duplicados/);
});

test("propaga límites de extracción por familia, documento y variante", () => {
  const doc = makeDocument("en", "en-US", "doc-partial", "1 and 2");
  const result = observeSourceAcquisitionBatch(batch([doc]), { maxNumericCandidates: 1 });
  assert.equal(result.status, "partial");
  assert.equal(result.documents[0].extractionStatus, "partial");
  assert.ok(result.documents[0].partialFamilies.includes("numeric-sequence"));
  const variant = result.variantCoverage.find(item => item.languageTag === "en-US");
  assert.equal(variant.status, "partial");
  assert.equal(result.languageCoverage.find(item => item.language === "en").status, "partial");
  assert.equal(variant.readyForGoldAnnotation, false);
});

test("rechaza exceso de presupuesto de lote sin publicar un informe truncado", () => {
  const docs = [
    makeDocument("es", "es-ES", "doc-budget-1", "1234"),
    makeDocument("es", "es-ES", "doc-budget-2", "5678")
  ];
  assert.throws(() => observeSourceAcquisitionBatch(batch(docs), { maxTotalTextUnits: 7 }), /supera maxTotalTextUnits/);
});

test("no devuelve el texto original en recibos ni métricas", () => {
  const secret = "ORIGINAL-PRIVATE-CONTENT-92831";
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("nl", "nl-NL", "doc-private", secret)
  ]));
  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes(secret), false);
  assert.equal(Object.hasOwn(result.documents[0], "text"), false);
  assert.equal(result.evidenceAssurance, "caller-attested-not-authenticated");
});

test("rechaza propiedades ejecutables o ajenas al esquema", () => {
  const doc = makeDocument("ja", "ja-JP", "doc-hostile", "原文。");
  Object.defineProperty(doc.snapshot, "text", {
    enumerable: true,
    get() { throw new Error("must not execute"); }
  });
  assert.throws(() => observeSourceAcquisitionBatch(batch([doc])), /getters|propiedad ausente o ejecutable/);
  assert.throws(() => observeSourceAcquisitionBatch({
    projectId: "project-real-data",
    targetVariantTags: TARGET_VARIANTS,
    documents: [],
    fakeData: true
  }), /no admite la propiedad/);
});


test("agrupa nb y nn bajo noruego sin perder las variantes BCP 47", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("no", "nb-NO", "doc-nb", "Dette er bokmål."),
    makeDocument("no", "nn-NO", "doc-nn", "Dette er nynorsk.")
  ]));
  const norwegian = result.languageCoverage.find(item => item.language === "no");
  assert.deepEqual(norwegian.variants, ["nb-NO", "nn-NO"]);
  assert.ok(norwegian.targetVariants.includes("no"));
  assert.ok(norwegian.missingVariants.includes("no"));
  assert.equal(result.languageCoverage.length, 30);
  assert.equal(result.variantCoverage.filter(item => item.language === "no").length, 3);
});

test("una entrega de un idioma nunca marca las otras 29 filas como observadas", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("ta", "ta", "doc-ta", "இது ஒரு மூல உரை.")
  ]));
  assert.equal(result.languageCoverage.find(item => item.language === "ta").status, "partial");
  assert.ok(result.languageCoverage.filter(item => item.language !== "ta")
    .every(item => item.status === "not-received"));
  assert.equal(result.variantCoverage.find(item => item.languageTag === "en").status, "not-received");
});

test("requiere la lista explícita de variantes objetivo y no acepta un alcance vacío", () => {
  assert.throws(() => observeSourceAcquisitionBatch({
    projectId: "project-real-data", targetVariantTags: [], documents: []
  }), /no puede estar vacío/);
  assert.throws(() => observeSourceAcquisitionBatch({
    projectId: "project-real-data", documents: []
  }), /requiere targetVariantTags/);
});
