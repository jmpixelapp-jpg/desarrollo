import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import {
  createSourceAcquisitionAttestationPayload,
  observeSourceAcquisitionBatch,
  observeVerifiedSourceAcquisitionBatch,
  sha256Utf8,
  signSourceAcquisitionBatchDocument,
  utf8ByteLength
} from "../dist/index.js";

const SHA_A = "a".repeat(64);
const DEFAULT_SCRIPT_TAGS = Object.freeze({ en: "Latn", zh: "Hans", es: "Latn", fr: "Latn", de: "Latn", ru: "Cyrl", ja: "Jpan", pt: "Latn", it: "Latn", ar: "Arab", ko: "Kore", nl: "Latn", hi: "Deva", bn: "Beng", ur: "Arab", tr: "Latn", pl: "Latn", sv: "Latn", fa: "Arab", id: "Latn", vi: "Latn", el: "Grek", he: "Hebr", uk: "Cyrl", ro: "Latn", cs: "Latn", th: "Thai", da: "Latn", no: "Latn", ta: "Taml" });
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
    scriptTag: DEFAULT_SCRIPT_TAGS[language] ?? "Latn",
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
  assert.ok(result.documents[0].familyCounts["punctuation-mark"] >= 2);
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

test("rechaza fechas UTC imposibles que Date.parse normalizaría", () => {
  for (const reviewedAt of [
    "2026-02-31T12:00:00.000Z",
    "2025-02-29T12:00:00.000Z",
    "1900-02-29T12:00:00.000Z",
    "2026-04-31T12:00:00Z",
    "2026-13-01T12:00:00.000Z"
  ]) {
    assert.throws(() => observeSourceAcquisitionBatch(batch([
      makeDocument("de", "de-DE", "doc-invalid-date-" + reviewedAt, "Ein Originaltext.", {
        evidence: { reviewedAt }
      })
    ])), /fecha y hora UTC reales/u);
  }
});

test("acepta precisión UTC ISO válida con y sin fracción de segundo", () => {
  for (const reviewedAt of [
    "2000-02-29T23:59:59.999Z",
    "2024-02-29T23:59:59.999Z",
    "2026-12-01T12:00:00Z",
    "2026-12-01T12:00:00.1Z",
    "2026-12-01T12:00:00.123Z"
  ]) {
    assert.doesNotThrow(() => observeSourceAcquisitionBatch(batch([
      makeDocument("de", "de-DE", "doc-valid-date-" + reviewedAt, "Ein Originaltext.", {
        evidence: { reviewedAt }
      })
    ])));
  }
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


function createSignedDocument(document = makeDocument("es", "es-ES", "doc-signed", "Contenido original reservado.")) {
  const signerRoles = [
    ["creator-a", "creator", "key-creator"],
    ["reviewer-a", "reviewer", "key-reviewer-a"],
    ["reviewer-b", "reviewer", "key-reviewer-b"]
  ];
  const keys = [];
  const attestations = [];
  for (const [signerReference, role, keyId] of signerRoles) {
    const pair = generateKeyPairSync("ed25519");
    const privateKeyPem = pair.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const publicKeyPem = pair.publicKey.export({ type: "spki", format: "pem" }).toString();
    keys.push({
      keyId,
      signerReference,
      algorithm: "Ed25519",
      publicKeyPem,
      roles: [role],
      status: "active"
    });
    attestations.push(signSourceAcquisitionBatchDocument(
      document,
      signerReference,
      keyId,
      role,
      privateKeyPem
    ));
  }
  return {
    document: { ...document, attestations },
    trustStore: {
      version: "1",
      projectId: "project-real-data",
      keys
    }
  };
}

test("payload de atestación es canónico, determinista y no incluye el texto original", () => {
  const document = makeDocument("pt", "pt-BR", "doc-payload", "SEGREDO-TEXTO-ORIGINAL");
  const first = createSourceAcquisitionAttestationPayload(document);
  const second = createSourceAcquisitionAttestationPayload(document);
  assert.equal(first, second);
  assert.equal(first.includes("SEGREDO-TEXTO-ORIGINAL"), false);
  assert.ok(first.includes(document.evidence.canonicalTextSha256));
});

test("verifica las firmas Ed25519 del creador y de todos los revisores declarados", () => {
  const signed = createSignedDocument();
  const result = observeVerifiedSourceAcquisitionBatch(batch([signed.document]), signed.trustStore);
  assert.equal(result.status, "partial");
  assert.equal(result.documentCount, 1);
  assert.equal(result.evidenceAssurance, "first-party-ed25519-signatures-verified");
  assert.equal(result.authenticatedDocumentCount, 1);
  assert.equal(result.authenticatedSignerCount, 3);
  assert.equal(result.trustStoreVersion, "1");
  assert.equal(result.gateEffect, "none");
  assert.equal(JSON.stringify(result).includes("Contenido original reservado."), false);
});

test("una firma no autentica un documento cuyo hash fuente declarado fue alterado", () => {
  const signed = createSignedDocument();
  const tampered = {
    ...signed.document,
    evidence: { ...signed.document.evidence, sourceSha256: "b".repeat(64) }
  };
  assert.throws(
    () => observeVerifiedSourceAcquisitionBatch(batch([tampered]), signed.trustStore),
    /firma inválida|payload alterado/
  );
});

test("el intake firmado rechaza una firma ausente de cualquiera de los revisores", () => {
  const signed = createSignedDocument();
  const incomplete = {
    ...signed.document,
    attestations: signed.document.attestations.filter(item => item.signerReference !== "reviewer-b")
  };
  assert.throws(
    () => observeVerifiedSourceAcquisitionBatch(batch([incomplete]), signed.trustStore),
    /exactamente una firma/
  );
});

test("el intake firmado rechaza claves no inscritas, revocadas y de otro proyecto", () => {
  const signed = createSignedDocument();
  const otherProject = { ...signed.trustStore, projectId: "another-project" };
  assert.throws(
    () => observeVerifiedSourceAcquisitionBatch(batch([signed.document]), otherProject),
    /otro proyecto/
  );

  const revoked = {
    ...signed.trustStore,
    keys: signed.trustStore.keys.map(key => key.keyId === "key-reviewer-a"
      ? { ...key, status: "revoked" }
      : key)
  };
  assert.throws(
    () => observeVerifiedSourceAcquisitionBatch(batch([signed.document]), revoked),
    /revocada/
  );

  const untrusted = {
    ...signed.trustStore,
    keys: signed.trustStore.keys.filter(key => key.keyId !== "key-reviewer-b")
  };
  assert.throws(
    () => observeVerifiedSourceAcquisitionBatch(batch([signed.document]), untrusted),
    /clave no inscrita/
  );
});

test("el trust store solo admite claves públicas Ed25519 y roles explícitos", () => {
  const signed = createSignedDocument();
  const privateKeyInTrustStore = {
    ...signed.trustStore,
    keys: signed.trustStore.keys.map(key => ({
      ...key,
      privateKeyPem: "-----BEGIN PRIVATE KEY----- forbidden"
    }))
  };
  assert.throws(
    () => observeVerifiedSourceAcquisitionBatch(batch([signed.document]), privateKeyInTrustStore),
    /no admite la propiedad privateKeyPem/
  );
  const noCreatorRole = {
    ...signed.trustStore,
    keys: signed.trustStore.keys.map(key => key.keyId === "key-creator"
      ? { ...key, roles: ["reviewer"] }
      : key)
  };
  assert.throws(
    () => observeVerifiedSourceAcquisitionBatch(batch([signed.document]), noCreatorRole),
    /sin autorización para el rol/
  );
});

test("el intake ordinario conserva la advertencia de que las declaraciones no están autenticadas", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("de", "de-DE", "doc-unsigned")
  ]));
  assert.equal(result.evidenceAssurance, "caller-attested-not-authenticated");
});


test("incluye marcas de puntuación en el recibo del lote y propaga su presupuesto", () => {
  const text = "Hola, mundo! ¿Todo bien?";
  const complete = observeSourceAcquisitionBatch(batch([
    makeDocument("es", "es-ES", "doc-punctuation-family", text)
  ]));
  const receipt = complete.documents[0];
  assert.equal(receipt.familyCounts["punctuation-mark"], 4);
  assert.equal(receipt.partialFamilies.includes("punctuation-mark"), false);
  const metric = complete.variantCoverage.find(item => item.languageTag === "es-ES")
    .familyMetrics.find(item => item.family === "punctuation-mark");
  assert.equal(metric.observedCount, 4);
  assert.equal(metric.status, "complete");

  const partial = observeSourceAcquisitionBatch(batch([
    makeDocument("es", "es-ES", "doc-punctuation-budget", text)
  ]), { maxPunctuationMarks: 1 });
  assert.equal(partial.documents[0].familyCounts["punctuation-mark"], 1);
  assert.ok(partial.documents[0].partialFamilies.includes("punctuation-mark"));
  assert.equal(partial.documents[0].extractionStatus, "partial");
  const partialMetric = partial.variantCoverage.find(item => item.languageTag === "es-ES")
    .familyMetrics.find(item => item.family === "punctuation-mark");
  assert.equal(partialMetric.status, "partial");
});

test("cuenta eojeol coreanos como familia de adquisición por documento y variante", () => {
  const text = "나는 학교에 간다.";
  const complete = observeSourceAcquisitionBatch(batch([
    makeDocument("ko", "ko", "doc-ko-eojeol", text, {
      evidence: { scriptTag: "Kore", direction: "ltr" }
    })
  ]));
  const receipt = complete.documents[0];
  assert.equal(receipt.familyCounts["eojeol-candidate"], 3);
  assert.equal(receipt.partialFamilies.includes("eojeol-candidate"), false);
  const metric = complete.variantCoverage.find(item => item.languageTag === "ko")
    .familyMetrics.find(item => item.family === "eojeol-candidate");
  assert.equal(metric.observedCount, 3);
  assert.equal(metric.status, "complete");

  const partial = observeSourceAcquisitionBatch(batch([
    makeDocument("ko", "ko", "doc-ko-eojeol-partial", text, {
      evidence: { scriptTag: "Kore", direction: "ltr" }
    })
  ]), { maxCodePoints: 2 });
  assert.ok(partial.documents[0].partialFamilies.includes("eojeol-candidate"));
  assert.equal(partial.documents[0].extractionStatus, "partial");
});

test("rechaza un presupuesto inválido de marcas de puntuación en el lote", () => {
  assert.throws(
    () => observeSourceAcquisitionBatch(batch([
      makeDocument("es", "es-ES", "doc-invalid-punctuation-budget", "Hola!")
    ]), { maxPunctuationMarks: 0 }),
    /maxPunctuationMarks/
  );
});


test("el recibo expone el ajuste de escritura y bloquea la variante cuando la etiqueta no coincide", () => {
  const doc = makeDocument("hi", "hi", "doc-hi-mismatch", "مرحبا", {
    evidence: { scriptTag: "Arab", direction: "rtl" }
  });
  const result = observeSourceAcquisitionBatch(batch([doc]));
  const receipt = result.documents[0];
  const variant = result.variantCoverage.find(item => item.languageTag === "hi");
  assert.equal(result.status, "partial");
  assert.equal(receipt.extractionStatus, "complete");
  assert.equal(receipt.languageFit.status, "mismatch");
  assert.equal(receipt.languageFit.profileId, "hi-devanagari");
  assert.deepEqual(receipt.languageFit.observedScripts, ["arabic"]);
  assert.equal(variant.profileFitStatusCounts.mismatch, 1);
  assert.equal(variant.profileFitStatusCounts.consistent, 0);
  assert.equal(variant.readyForGoldAnnotation, false);
  assert.ok(variant.missingRequirements.some(item => item.includes("ajuste de perfil mismatch")));
});

test("el recibo y la cobertura preservan escrituras mixtas como revisión, no como idioma inferido", () => {
  const doc = makeDocument("ar", "ar-EG", "doc-ar-mixed", "مرحبا English", {
    evidence: { scriptTag: "Arab", direction: "rtl" }
  });
  const result = observeSourceAcquisitionBatch(batch([doc]));
  const receipt = result.documents[0];
  const variant = result.variantCoverage.find(item => item.languageTag === "ar-EG");
  assert.equal(receipt.languageFit.status, "mixed");
  assert.deepEqual(receipt.languageFit.observedScripts, ["arabic", "latin"]);
  assert.equal(variant.profileFitStatusCounts.mixed, 1);
  assert.equal(variant.readyForGoldAnnotation, false);
  assert.ok(result.warnings.some(item => item.includes("doc-ar-mixed") && item.includes("mixed")));
});

test("el recibo conserva el perfil consistente cuando idioma y escritura declarados coinciden", () => {
  const doc = makeDocument("es", "es-ES", "doc-es-profile-ok", "El libro llegó.");
  const result = observeSourceAcquisitionBatch(batch([doc]));
  assert.equal(result.documents[0].languageFit.status, "consistent");
  assert.equal(result.documents[0].languageFit.profileId, "es-latin");
  assert.equal(result.variantCoverage.find(item => item.languageTag === "es-ES").profileFitStatusCounts.consistent, 1);
});


test("contrasta scriptTag ISO 15924 con las letras realmente observadas", () => {
  const cases = [
    ["en", "Latn", "The cat."], ["ru", "Cyrl", "Кот дома."],
    ["zh", "Hans", "中文。"], ["ja", "Jpan", "私は猫。"],
    ["hi", "Deva", "नमस्ते।"], ["ar", "Arab", "مرحبا؟"],
    ["ta", "Taml", "தமிழ்."]
  ];
  for (const [language, scriptTag, text] of cases) {
    const result = observeSourceAcquisitionBatch(batch([
      makeDocument(language, language, "doc-script-" + language, text, { evidence: { scriptTag } })
    ]));
    assert.equal(result.documents[0].scriptTagFit.status, "consistent", language);
    assert.equal(result.documents[0].scriptTagFit.declaredScriptTag, scriptTag, language);
  }
});

test("detecta scriptTag falso aunque el idioma base y el texto coincidan", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("hi", "hi", "doc-script-false", "नमस्ते।", { evidence: { scriptTag: "Arab" } })
  ]));
  const receipt = result.documents[0];
  const variant = result.variantCoverage.find(item => item.languageTag === "hi");
  assert.equal(receipt.languageFit.status, "consistent");
  assert.equal(receipt.scriptTagFit.status, "mismatch");
  assert.deepEqual(receipt.scriptTagFit.observedScripts, ["devanagari"]);
  assert.equal(variant.scriptTagFitStatusCounts.mismatch, 1);
  assert.equal(variant.readyForGoldAnnotation, false);
  assert.ok(variant.missingRequirements.some(item => item.includes("scriptTag Arab")));
});

test("marca como mezcla un scriptTag cuando la fuente contiene dos escrituras", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("ar", "ar-EG", "doc-script-mixed", "مرحبا English", { evidence: { scriptTag: "Arab" } })
  ]));
  const receipt = result.documents[0];
  assert.equal(receipt.scriptTagFit.status, "mixed");
  assert.deepEqual(receipt.scriptTagFit.unexpectedScripts, ["latin"]);
  assert.equal(result.variantCoverage.find(item => item.languageTag === "ar-EG").scriptTagFitStatusCounts.mixed, 1);
});

test("no declara scriptTag válido sin letras ni para tags sin regla implementada", () => {
  const noLetters = observeSourceAcquisitionBatch(batch([
    makeDocument("ja", "ja", "doc-script-empty", "1234！？", { evidence: { scriptTag: "Jpan" } })
  ]));
  assert.equal(noLetters.documents[0].scriptTagFit.status, "unverifiable");
  assert.equal(noLetters.variantCoverage.find(item => item.languageTag === "ja").readyForGoldAnnotation, false);

  const unsupported = observeSourceAcquisitionBatch(batch([
    makeDocument("es", "es-ES", "doc-script-unknown", "El texto.", { evidence: { scriptTag: "Zyyy" } })
  ]));
  assert.equal(unsupported.documents[0].scriptTagFit.status, "unsupported-tag");
  assert.equal(unsupported.variantCoverage.find(item => item.languageTag === "es-ES").readyForGoldAnnotation, false);
});


test("incluye evidencia de variante zh-Hans por documento y por cobertura", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("zh", "zh-Hans", "doc-zh-hans-consistent", "汉语", {
      evidence: { scriptTag: "Hans" }
    })
  ]));
  const receipt = result.documents[0];
  const variant = result.variantCoverage.find(item => item.languageTag === "zh-Hans");
  assert.equal(receipt.languageVariantAssessment.status, "consistent");
  assert.equal(receipt.languageVariantAssessment.distinctContrastPairCount, 2);
  assert.equal(variant.variantAssessmentStatusCounts.consistent, 1);
  assert.equal(variant.variantAssessmentStatusCounts["not-profiled"], 0);
});

test("no valida zh-Hans a partir de caracteres tradicionales", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("zh", "zh-Hans", "doc-zh-hans-mismatch", "漢語", {
      evidence: { scriptTag: "Hans" }
    })
  ]));
  const receipt = result.documents[0];
  const variant = result.variantCoverage.find(item => item.languageTag === "zh-Hans");
  assert.equal(receipt.languageVariantAssessment.status, "mismatch");
  assert.equal(variant.variantAssessmentStatusCounts.mismatch, 1);
  assert.ok(variant.missingRequirements.some(item => item.includes("evidencia de variante zh-Hans mismatch")));
  assert.equal(result.status, "partial");
});

test("repetir un solo carácter no sustituye dos pares ortográficos distintos", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("zh", "zh-Hans", "doc-zh-hans-one-pair", "汉".repeat(40), {
      evidence: { scriptTag: "Hans" }
    })
  ]));
  const assessment = result.documents[0].languageVariantAssessment;
  const variant = result.variantCoverage.find(item => item.languageTag === "zh-Hans");
  assert.equal(assessment.status, "unverifiable");
  assert.equal(assessment.observedMarkerCount, 40);
  assert.equal(assessment.distinctContrastPairCount, 1);
  assert.equal(variant.variantAssessmentStatusCounts.unverifiable, 1);
  assert.ok(variant.missingRequirements.some(item => item.includes("evidencia de variante zh-Hans unverifiable")));
});

test("mantiene diagnóstico mixto cuando aparecen pares simplificados y tradicionales", () => {
  const result = observeSourceAcquisitionBatch(batch([
    makeDocument("zh", "zh-Hans", "doc-zh-hans-mixed", "汉語", {
      evidence: { scriptTag: "Hans" }
    })
  ]));
  assert.equal(result.documents[0].languageVariantAssessment.status, "mixed");
  assert.equal(result.documents[0].languageVariantAssessment.mixedEvidence, true);
  assert.equal(result.variantCoverage.find(item => item.languageTag === "zh-Hans")
    .variantAssessmentStatusCounts.mixed, 1);
});

test("registra tags regionales sin perfil propio sin fingir validación ni bloquearlos por ese motivo", () => {
  const regional = observeSourceAcquisitionBatch(batch([
    makeDocument("es", "es-MX", "doc-es-mx-not-profiled", "¡Qué padre!")
  ]));
  const base = observeSourceAcquisitionBatch(batch([
    makeDocument("zh", "zh", "doc-zh-base-not-applicable", "汉语", {
      evidence: { scriptTag: "Hans" }
    })
  ]));
  assert.equal(regional.documents[0].languageVariantAssessment.status, "not-profiled");
  assert.equal(regional.variantCoverage.find(item => item.languageTag === "es-MX")
    .variantAssessmentStatusCounts["not-profiled"], 1);
  assert.ok(!regional.variantCoverage.find(item => item.languageTag === "es-MX")
    .missingRequirements.some(item => item.includes("evidencia de variante")));
  assert.equal(base.documents[0].languageVariantAssessment.status, "not-applicable");
  assert.equal(base.variantCoverage.find(item => item.languageTag === "zh")
    .variantAssessmentStatusCounts["not-applicable"], 1);
});
