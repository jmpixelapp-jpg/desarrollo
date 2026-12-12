import test from "node:test";
import assert from "node:assert/strict";
import {
  summarizeTrainingSourceCoverage,
  summarizeTrainingSampleSourceCoverage,
  filterTatoebaTrainOnlyDocuments,
  resolveMotTrainingPolicy,
  classifyMotTrainingFailure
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

test("MOT failure receipts expose a stable diagnostic class without raw source details", () => {
  const cases = [
    [{name:"TimeoutError",message:"The operation was aborted due to timeout"}, "download-timeout"],
    [new Error("MDC API HTTP 503 para /api/releases/tag/v1.11"), "release-api-unavailable"],
    [new Error("SHA-256 del asset no coincide con el pin inmutable"), "archive-integrity-mismatch"],
    [new Error("tar: el archivo comprimido contiene traversal"), "unsafe-archive-or-layout"],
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


test("filters Tatoeba CC0 train records against project train, calibration, test and normalized duplicates", () => {
  const projectTrainingDocuments = [{ text: "Project original sentence", language: "en" }];
  const calibrationDocuments = [{ text: "Calibration-only sentence", language: "en" }];
  const heldOutDocuments = [{ text: "Held-out test sentence", language: "en" }];
  const candidateDocuments = [
    { text: "Calibration-only sentence", language: "en", variant: "en", split: "train", sourceId: "tatoeba-cc0" },
    { text: "Project original sentence", language: "en", variant: "en", split: "train", sourceId: "tatoeba-cc0" },
    { text: "Project original sentence", language: "fr", variant: "fr", split: "train", sourceId: "tatoeba-cc0" },
    { text: "Café au lait", language: "fr", variant: "fr", split: "train", sourceId: "tatoeba-cc0" },
    { text: "Cafe\u0301 au lait", language: "fr", variant: "fr", split: "train", sourceId: "tatoeba-cc0" },
    { text: "Held-out test sentence", language: "en", variant: "en", split: "train", sourceId: "tatoeba-cc0" },
    { text: "Eine neue Tatoeba-Zeile", language: "de", variant: "de", split: "train", sourceId: "tatoeba-cc0" }
  ];
  const result = filterTatoebaTrainOnlyDocuments(candidateDocuments, {
    projectTrainingDocuments, calibrationDocuments, heldOutDocuments
  });
  assert.equal(result.documents.length, 3);
  assert.deepEqual(result.documents.map(item => item.text), [
    "Project original sentence",
    "Café au lait",
    "Eine neue Tatoeba-Zeile"
  ]);
  assert.deepEqual(result.documents.map(item => item.language), ["fr", "fr", "de"]);
  assert.equal(result.duplicateTrainingTextsRejected, 2);
  assert.equal(result.calibrationOrTestOverlapRejected, 2);
  assert.ok(result.documents.every(item => item.split === "train" && item.sourceId === "tatoeba-cc0"));
});

test("rejects non-training or malformed Tatoeba candidates at the overlap gate", () => {
  assert.throws(() => filterTatoebaTrainOnlyDocuments([
    { text: "Must not enter test", language: "en", variant: "en", split: "test", sourceId: "tatoeba-cc0" }
  ]), /provenance invalid/u);
  assert.throws(() => filterTatoebaTrainOnlyDocuments(null), /array/u);
});
