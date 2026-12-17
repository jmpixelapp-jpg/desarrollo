import test from "node:test";
import assert from "node:assert/strict";
import {
  summarizeTrainingSourceCoverage,
  summarizeTrainingSampleSourceCoverage,
  assertRequiredTrainingSources,
  resolveMotTrainingPolicy,
  classifyMotTrainingFailure,
  createMotTrainOnlyAdmissionError
} from "../scripts/training-source-coverage.mjs";

const rows = [
  {text:"Hola mundo",language:"es",variant:"es-ES",split:"train",sourceId:"project-original"},
  {text:"Buenos días",language:"es",variant:"es-MX",split:"train",sourceId:"tatoeba-cc0"},
  {text:"Hello world",language:"en",variant:"en",split:"train",sourceId:"tatoeba-cc0"},
  {text:"日本語",language:"ja",variant:"ja",split:"train",sourceId:"wikimedia-wikisource"},
  {text:"Norsk tekst",language:"no",variant:"nb-NO",split:"train",sourceId:"project-original"}
];

test("accounts training volume and locale coverage independently by source",()=>{
  const report=summarizeTrainingSourceCoverage(rows);
  assert.equal(report.total.documents,5);
  assert.equal(report.total.unicodeCodePoints,46);
  assert.equal(report.sourceCount,3);
  assert.equal(report.bySource["tatoeba-cc0"].documents,2);
  assert.deepEqual(report.bySource["tatoeba-cc0"].baseLanguages,["en","es"]);
  assert.equal(report.bySourceAndExactLocale["tatoeba-cc0"]["en/en"].documents,1);
  assert.equal(report.bySourceAndExactLocale["tatoeba-cc0"]["es/es-MX"].documents,1);
  assert.deepEqual(report.bySourceAndExactLocale["tatoeba-cc0"]["es/es-MX"].exactVariantTags,["es-MX"]);
  assert.deepEqual(report.byBaseLanguage.es.exactVariantTags,["es-ES","es-MX"]);
  assert.equal(report.byExactVariant.ja.documents,1);
  assert.equal(report.byExactVariant["nb-NO"].documents,1);
  assert.deepEqual(report.privacy,{sourceTextIncluded:false,documentIdsIncluded:false,hashesIncluded:false});
  assert.equal(JSON.stringify(report).includes("Hola mundo"),false);
});
test("rejects invalid provenance, locale tags and non-training partitions",()=>{
  assert.throws(()=>summarizeTrainingSourceCoverage([]),/al menos un documento/u);
  assert.throws(()=>summarizeTrainingSourceCoverage([{...rows[0],sourceId:""}]),/inválido/u);
  assert.throws(()=>summarizeTrainingSourceCoverage([{...rows[0],variant:"en-US"}]),/inválido/u);
  assert.throws(()=>summarizeTrainingSourceCoverage([{...rows[0],split:"test"}]),/inválido/u);
});


test("reports source-language pairs that contributed actual optimizer samples", () => {
  const trainingDocuments = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"corpus-a"},
    {text:"Hello",language:"en",variant:"en",split:"train",sourceId:"corpus-a"},
    {text:"Buenas",language:"es",variant:"es-MX",split:"train",sourceId:"corpus-b"}
  ];
  const trainingReceipt = {
    samples:12,
    samplesBySource:{"corpus-a":8,"corpus-b":4},
    samplesByLocaleAndSource:{
      "en/en|corpus-a":4,
      "es/es|corpus-a":4,
      "es/es-MX|corpus-b":4
    }
  };
  const report=summarizeTrainingSampleSourceCoverage(trainingDocuments,trainingReceipt);
  assert.equal(report.status,"all-selected-source-locale-pairs-reached-optimizer");
  assert.equal(report.sourceCount,2);
  assert.equal(report.sourceLanguagePairs,3);
  assert.equal(report.sourceLocalePairs,3);
  assert.deepEqual(report.bySource["corpus-a"].sampledLanguages,["en","es"]);
  assert.deepEqual(report.bySource["corpus-b"].samplesByLanguage,{es:4});
  assert.deepEqual(report.bySource["corpus-b"].inputLocales,["es/es-MX"]);
  assert.deepEqual(report.bySource["corpus-b"].samplesByLocale,{"es/es-MX":4});
  assert.equal(report.samples,12);
});

test("fails closed when a selected source-language pair has no optimizer samples", () => {
  const trainingDocuments = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"corpus-a"},
    {text:"Hello",language:"en",variant:"en",split:"train",sourceId:"corpus-a"}
  ];
  const trainingReceipt = {
    samples:4,
    samplesBySource:{"corpus-a":4},
    samplesByLocaleAndSource:{"en/en|corpus-a":4}
  };
  assert.throws(
    () => summarizeTrainingSampleSourceCoverage(trainingDocuments,trainingReceipt),
    /no aportó muestras al optimizador para las etiquetas: es\/es/u
  );
});

test("rejects optimizer sample receipts with inconsistent aggregate totals", () => {
  const trainingDocuments = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"corpus-a"}
  ];
  assert.throws(
    () => summarizeTrainingSampleSourceCoverage(trainingDocuments,{
      samples:5,
      samplesBySource:{"corpus-a":5},
      samplesByLocaleAndSource:{"es/es|corpus-a":4}
    }),
    /no coincide con training.samples/u
  );
});

test("preserves special source identifiers as ordinary report keys", () => {
  const documents = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"__proto__"}
  ];
  const report = summarizeTrainingSampleSourceCoverage(documents, {
    samples:3,
    samplesBySource:Object.fromEntries([["__proto__",3]]),
    samplesByLocaleAndSource:{"es/es|__proto__":3}
  });
  assert.equal(Object.hasOwn(report.bySource,"__proto__"),true);
  assert.equal(report.bySource["__proto__"].samples,3);
  assert.equal(Object.getPrototypeOf(report.bySource),Object.prototype);
});

test("fails closed when one selected exact variant has no optimizer samples", () => {
  const trainingDocuments = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"regional-corpus"},
    {text:"Buenas",language:"es",variant:"es-MX",split:"train",sourceId:"regional-corpus"},
    {text:"Qué tal",language:"es",variant:"es-AR",split:"train",sourceId:"regional-corpus"}
  ];
  const trainingReceipt = {
    samples:8,
    samplesBySource:{"regional-corpus":8},
    samplesByLocaleAndSource:{"es/es|regional-corpus":8}
  };
  assert.throws(
    () => summarizeTrainingSampleSourceCoverage(trainingDocuments,trainingReceipt),
    /no aportó muestras al optimizador para las etiquetas: es\/es-AR, es\/es-MX/u
  );
});

test("rejects optimizer receipts that add an unselected regional locale", () => {
  const trainingDocuments = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"regional-corpus"}
  ];
  assert.throws(
    () => summarizeTrainingSampleSourceCoverage(trainingDocuments,{
      samples:8,
      samplesBySource:{"regional-corpus":8},
      samplesByLocaleAndSource:{"es/es-MX|regional-corpus":8}
    }),
    /fuente\/locale no presente en el lote/u
  );
});

test("MOT train-only quota failures expose per-language counts without source content", () => {
  const error = createMotTrainOnlyAdmissionError({
    preparedDocuments: 1800,
    admittedUniqueDocuments: 250,
    duplicateTrainingTextsRejected: 1400,
    duplicateTextsWithinSource: 1100,
    duplicateTextsAgainstExistingTrain: 300,
    calibrationOrTestOverlapRejected: 150,
    minimumDocumentsPerLanguage: 32,
    targetLanguages: ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"],
    preparedDocumentsByLanguage: {
      bn: 200, el: 200, fa: 200, ko: 200, pt: 200, th: 200, ur: 200, vi: 200, zh: 200
    },
    duplicateTextsWithinSourceByLanguage: {
      bn: 120, el: 130, fa: 110, ko: 120, pt: 120, th: 120, ur: 120, vi: 130, zh: 130
    },
    duplicateTextsAgainstExistingTrainByLanguage: {
      bn: 30, el: 40, fa: 30, ko: 40, pt: 30, th: 35, ur: 30, vi: 30, zh: 35
    },
    calibrationOrTestOverlapRejectedByLanguage: {
      bn: 16, el: 18, fa: 20, ko: 20, pt: 19, th: 17, ur: 15, vi: 13, zh: 12
    },
    admittedDocumentsByLanguage: {
      bn: 34, el: 12, fa: 40, ko: 20, pt: 31, th: 28, ur: 35, vi: 27, zh: 23
    }
  });
  assert.equal(error.motStage, "train-only-admission");
  assert.equal(classifyMotTrainingFailure(error), "train-only-dedup-or-volume-gate-failed");
  assert.equal(error.motFailureMetrics.underfilledLanguages.length, 6);
  assert.equal(error.motFailureMetrics.admittedDocumentsByLanguage.el, 12);
  assert.equal(error.motFailureMetrics.preparedDocumentsByLanguage.el, 200);
  assert.equal(error.motFailureMetrics.duplicateTextsWithinSource, 1100);
  assert.equal(error.motFailureMetrics.duplicateTextsAgainstExistingTrain, 300);
  assert.equal(error.motFailureMetrics.duplicateTextsWithinSourceByLanguage.el, 130);
  assert.equal(error.motFailureMetrics.duplicateTextsAgainstExistingTrainByLanguage.el, 40);
  assert.equal(error.motFailureMetrics.calibrationOrTestOverlapRejectedByLanguage.el, 18);
  assert.match(error.message, /admittedDocumentsByLanguage/u);
  assert.equal(error.message.includes("documentId"), false);
  assert.equal(error.message.includes("sourceUrl"), false);
  assert.throws(() => createMotTrainOnlyAdmissionError({
    preparedDocuments: 12,
    admittedUniqueDocuments: 12,
    duplicateTrainingTextsRejected: 0,
    calibrationOrTestOverlapRejected: 0,
    targetLanguages: ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"],
    duplicateTextsWithinSourceByLanguage: { bn: 0, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0 },
    duplicateTextsAgainstExistingTrainByLanguage: { bn: 0, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0 },
    calibrationOrTestOverlapRejectedByLanguage: { bn: 0, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0 },
    preparedDocumentsByLanguage: { bn: 12, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0 },
    admittedDocumentsByLanguage: { bn: 12, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0, en: 1 }
  }), /unapproved language/u);
  assert.throws(() => createMotTrainOnlyAdmissionError({
    preparedDocuments: 10,
    admittedUniqueDocuments: 9,
    duplicateTrainingTextsRejected: 1,
    duplicateTextsWithinSource: 1,
    duplicateTextsAgainstExistingTrain: 0,
    calibrationOrTestOverlapRejected: 0,
    targetLanguages: ["bn", "el", "fa", "ko", "pt", "th", "ur", "vi", "zh"],
    duplicateTextsWithinSourceByLanguage: { bn: 0, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0 },
    duplicateTextsAgainstExistingTrainByLanguage: { bn: 0, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0 },
    calibrationOrTestOverlapRejectedByLanguage: { bn: 0, el: 0, fa: 0, ko: 0, pt: 0, th: 0, ur: 0, vi: 0, zh: 0 },
    preparedDocumentsByLanguage: { bn: 2, el: 1, fa: 1, ko: 1, pt: 1, th: 1, ur: 1, vi: 1, zh: 1 },
    admittedDocumentsByLanguage: { bn: 1, el: 1, fa: 1, ko: 1, pt: 1, th: 1, ur: 1, vi: 1, zh: 1 }
  }), /totals do not reconcile/u);
});

test("MOT failure receipts expose a stable diagnostic class without raw source details", () => {
  const cases = [
    [{name:"TimeoutError",message:"The operation was aborted due to timeout"}, "download-timeout"],
    [new Error("MDC API HTTP 503 para /api/releases/tag/v1.11"), "release-api-unavailable"],
    [new Error("SHA-256 del asset no coincide con el pin inmutable"), "archive-integrity-mismatch"],
    [new Error("tar: el archivo comprimido contiene traversal"), "unsafe-archive-member-path"],
    [new Error("no se pudo verificar el tipo, tamaño y ruta del miembro tar."), "archive-listing-format-invalid"],
    [new Error("la lista tar vacía o sus listados simple/verbose no concilian."), "archive-listing-format-invalid"],
    [new Error("el archivo tar no contiene miembros."), "archive-listing-format-invalid"],
    [new Error("el listado verbose contiene una línea inválida."), "archive-listing-format-invalid"],
    [new Error("el tamaño del miembro tar no es un entero válido."), "archive-listing-format-invalid"],
    [new Error("los listados simple y verbose no coinciden en la ruta de un miembro."), "archive-listing-format-invalid"],
    [new Error("el archivo comprimido contiene un tipo de miembro no permitido (symlink, hardlink, device u otro)."), "unsafe-archive-member-type"],
    [new Error("una ruta de miembro tar excede el límite de longitud."), "archive-member-path-too-long"],
    [new Error("el contenido descomprimido supera el límite de seguridad."), "archive-expansion-limit"],
    [new Error("se detectó un symlink durante el recorrido de artículos."), "unsafe-archive-symlink"],
    [new Error("tar falló al listar el archivo."), "archive-command-failed"],
    [new Error("no se encontró directorio article en el asset."), "article-directory-missing"],
    [new Error("se detectó un miembro que no es un archivo regular."), "unsafe-extracted-member-type"],
    [new Error("JSON de artículo vacío o superior a 32 MiB."), "article-json-size-limit"],
    [new Error("site_language no coincide con el idioma esperado"), "site-language-gate-failed"],
    [new Error("la URL de origen no es HTTPS"), "source-url-gate-failed"],
    [new Error("licencia CC BY 4.0 y atribución incompletas"), "license-attribution-gate-failed"],
    [new Error("artículo JSON inválido o UTF-8 incorrecto"), "article-content-gate-failed"],
    [new Error("MOT no aportó al menos 32 documentos únicos"), "train-only-dedup-or-volume-gate-failed"],
    [new Error("unexpected upstream state"), "unclassified-source-error"]
  ];
  for (const [error, expected] of cases) assert.equal(classifyMotTrainingFailure(error), expected);
});

test("MOT is automatically attempted for real external training and fails open unless explicitly required", () => {
  assert.deepEqual(resolveMotTrainingPolicy({ externalCorpusPresent: true }), {
    enabled: true, required: false, reason: "automatic-external-training"
  });
  assert.deepEqual(resolveMotTrainingPolicy({ externalCorpusPresent: false }), {
    enabled: false, required: false, reason: "no-external-corpus"
  });
  assert.deepEqual(resolveMotTrainingPolicy({ requestedValue: "false", externalCorpusPresent: true }), {
    enabled: false, required: false, reason: "disabled-by-operator"
  });
  assert.deepEqual(resolveMotTrainingPolicy({ requestedValue: "true", externalCorpusPresent: false }), {
    enabled: true, required: true, reason: "explicit-opt-in"
  });
  assert.throws(() => resolveMotTrainingPolicy({ requestedValue: "yes" }), /true o false/u);
});


test("required external sources must reach each neural optimizer", () => {
  const training = { samplesBySource: { "tatoeba-cc0": 120, "wikimedia-wikisource": 85 } };
  assert.deepEqual(
    assertRequiredTrainingSources(training, ["tatoeba-cc0", "wikimedia-wikisource"], {
      modelName: "BPE Transformer"
    }),
    { "tatoeba-cc0": 120, "wikimedia-wikisource": 85 }
  );
  assert.throws(
    () => assertRequiredTrainingSources(training, ["tatoeba-cc0", "wikimedia-wikisource", "indiccorp-v2"]),
    /indiccorp-v2/u
  );
  assert.throws(
    () => assertRequiredTrainingSources({ samplesBySource: { "tatoeba-cc0": 0 } }, ["tatoeba-cc0"]),
    /tatoeba-cc0/u
  );
  assert.throws(
    () => assertRequiredTrainingSources(training, ["tatoeba-cc0", "tatoeba-cc0"]),
    /duplicados/u
  );
  assert.throws(
    () => assertRequiredTrainingSources(training, ["tatoeba-cc0"], { minimumSamples: 0 }),
    /umbral inválidos/u
  );
});

test("rejects unselected source/locale keys even when their recorded sample count is zero", () => {
  const trainingDocuments = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"corpus-a"}
  ];
  assert.throws(
    () => summarizeTrainingSampleSourceCoverage(trainingDocuments,{
      samples:4,
      samplesBySource:{"corpus-a":4},
      samplesByLocaleAndSource:{
        "es/es|corpus-a":4,
        "ja/ja|unselected-source":0
      }
    }),
    /fuente\/locale no presente en el lote/u
  );
});

test("preserves prototype-like source identifiers in source and exact-locale summaries", () => {
  const documents = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"__proto__"},
    {text:"Hello",language:"en",variant:"en",split:"train",sourceId:"constructor"}
  ];
  const report = summarizeTrainingSourceCoverage(documents);
  assert.equal(Object.hasOwn(report.bySource,"__proto__"),true);
  assert.equal(report.bySource["__proto__"].documents,1);
  assert.equal(Object.hasOwn(report.bySourceAndExactLocale,"__proto__"),true);
  assert.equal(report.bySourceAndExactLocale["__proto__"]["es/es"].documents,1);
  assert.equal(Object.hasOwn(report.bySource,"constructor"),true);
  assert.equal(report.bySource.constructor.documents,1);
  assert.equal(Object.getPrototypeOf(report.bySource),Object.prototype);
  assert.equal(Object.getPrototypeOf(report.bySourceAndExactLocale),Object.prototype);
});

test("reconciles optimizer receipts with prototype-like source identifiers safely", () => {
  const documents = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"__proto__"},
    {text:"Hello",language:"en",variant:"en",split:"train",sourceId:"constructor"}
  ];
  const training = {
    samples: 2,
    samplesBySource: JSON.parse('{"__proto__":1,"constructor":1}'),
    samplesByLocaleAndSource: JSON.parse('{"es/es|__proto__":1,"en/en|constructor":1}')
  };
  const report = summarizeTrainingSampleSourceCoverage(documents, training);
  assert.equal(report.samples, 2);
  assert.equal(Object.hasOwn(report.bySource, "__proto__"), true);
  assert.equal(report.bySource["__proto__"].samples, 1);
  assert.equal(Object.hasOwn(report.bySource, "constructor"), true);
  assert.equal(report.bySource.constructor.samples, 1);
});


test("rejects source identifiers that collide with optimizer receipt separators", () => {
  const documents = [
    {text:"Hola",language:"es",variant:"es",split:"train",sourceId:"invalid|source"}
  ];
  assert.throws(
    () => summarizeTrainingSourceCoverage(documents),
    /Documento de entrenamiento inválido/u
  );
  assert.throws(
    () => summarizeTrainingSampleSourceCoverage(documents, {
      samples:1,
      samplesBySource:{"invalid|source":1},
      samplesByLocaleAndSource:{"es/es|invalid|source":1}
    }),
    /Documento de entrenamiento inválido/u
  );
});
