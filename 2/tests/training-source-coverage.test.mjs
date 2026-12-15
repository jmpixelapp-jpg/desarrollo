import test from "node:test";
import assert from "node:assert/strict";
import {
  summarizeTrainingSourceCoverage,
  summarizeTrainingSampleSourceCoverage,
  findMissingSampledExternalLanguages,
  summarizeTrainingExternalSampleShare,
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


test("accepts partial external coverage when every available language reached the optimizer", () => {
  const missing = findMissingSampledExternalLanguages(
    ["bn", "hi", "ta", "ur"],
    { bn: 12, hi: 18, ta: 9, ur: 7 }
  );
  assert.deepEqual(missing, []);
});

test("reports a missing optimizer sample only for a language actually offered by that source", () => {
  const missing = findMissingSampledExternalLanguages(
    ["bn", "hi", "ta", "ur"],
    { bn: 12, hi: 0, ta: 9 }
  );
  assert.deepEqual(missing, ["hi", "ur"]);
});

test("does not mistake absent external languages for failed source acquisition", () => {
  const available = ["en", "es", "ja"];
  const samples = { en: 20, es: 11, ja: 4 };
  assert.deepEqual(findMissingSampledExternalLanguages(available, samples), []);
  assert.equal(available.includes("bn"), false);
});

test("rejects malformed external language availability and optimizer counts", () => {
  assert.throws(() => findMissingSampledExternalLanguages([], { en: 1 }), /idiomas externos/u);
  assert.throws(() => findMissingSampledExternalLanguages(["en", "en"], { en: 1 }), /inválidos o duplicados/u);
  assert.throws(() => findMissingSampledExternalLanguages(["en"], { en: -1 }), /recuento inválido/u);
  assert.throws(() => findMissingSampledExternalLanguages(["eng-USA"], { "eng-USA": 1 }), /inválidos/u);
});


test("reports actual external optimizer sample share and retains admitted zero-sample sources", () => {
  const report = summarizeTrainingExternalSampleShare({
    samples: 100,
    samplesBySource: { "project-original": 80, "indiccorp-cc0": 15, "tatoeba-cc0": 5 }
  }, ["indiccorp-cc0", "tatoeba-cc0", "wikimedia-wikisource"]);
  assert.equal(report.totalSamples, 100);
  assert.equal(report.externalSamples, 20);
  assert.equal(report.externalSampleShare, 0.2);
  assert.equal(report.externalSourceCount, 3);
  assert.deepEqual(report.externalSamplesBySource, {
    "indiccorp-cc0": 15,
    "tatoeba-cc0": 5,
    "wikimedia-wikisource": 0
  });
});

test("rejects an external sample receipt whose source totals do not reconcile", () => {
  assert.throws(() => summarizeTrainingExternalSampleShare({
    samples: 10,
    samplesBySource: { "project-original": 8, "indiccorp-cc0": 1 }
  }, ["indiccorp-cc0"]), /no coincide con training.samples/u);
});

test("rejects duplicate or invalid external source IDs in sample-share receipts", () => {
  const training = { samples: 2, samplesBySource: { "project-original": 2 } };
  assert.throws(() => summarizeTrainingExternalSampleShare(training, ["indiccorp-cc0", "indiccorp-cc0"]), /duplicados/u);
  assert.throws(() => summarizeTrainingExternalSampleShare(training, [""]), /vacíos o duplicados/u);
  assert.throws(() => summarizeTrainingExternalSampleShare(training, "indiccorp-cc0"), /fuentes externas admitidas/u);
});
