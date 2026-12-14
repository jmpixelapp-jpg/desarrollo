import test from "node:test";
import assert from "node:assert/strict";
import {
  summarizeTrainingSourceCoverage,
  summarizeTrainingSampleSourceCoverage,
  summarizeRequiredSourceOptimizerConsumption,
  summarizeHeldOutSourceAblation,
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


test("reconciles MOT optimizer consumption for every admitted language across all neural models", () => {
  const receipt = (motByLanguage, projectSamples = 5) => {
    const samplesByLocaleAndSource = { "es/es|project-original": projectSamples };
    let motSamples = 0;
    for (const [language, count] of Object.entries(motByLanguage)) {
      samplesByLocaleAndSource[language + "/" + language + "|multilingual-open-text-mot"] = count;
      motSamples += count;
    }
    return {
      samples: projectSamples + motSamples,
      samplesBySource: {
        "project-original": projectSamples,
        "multilingual-open-text-mot": motSamples
      },
      samplesByLocaleAndSource
    };
  };
  const report = summarizeRequiredSourceOptimizerConsumption(
    "multilingual-open-text-mot",
    {
      characterLm: receipt({ bn: 4, th: 3 }),
      subwordMlp: receipt({ bn: 6, th: 5 }),
      transformer: receipt({ bn: 7, th: 8 })
    },
    ["bn", "th"]
  );
  assert.equal(report.status, "consumed-by-every-reported-optimizer");
  assert.equal(report.consumedByEveryModel, true);
  assert.deepEqual(report.byLanguage.bn, { characterLm: 4, subwordMlp: 6, transformer: 7 });
  assert.deepEqual(report.byLanguage.th, { characterLm: 3, subwordMlp: 5, transformer: 8 });
  assert.equal(report.models.transformer.samples, 15);
});

test("distinguishes MOT documents admitted from optimizer consumption missing in one language", () => {
  const receipt = (byLanguage) => {
    const pairs = { "multilingual-open-text-mot": 0 };
    const samplesByLocaleAndSource = {};
    for (const [language, count] of Object.entries(byLanguage)) {
      pairs["multilingual-open-text-mot"] += count;
      samplesByLocaleAndSource[language + "/" + language + "|multilingual-open-text-mot"] = count;
    }
    return {
      samples: pairs["multilingual-open-text-mot"],
      samplesBySource: { "multilingual-open-text-mot": pairs["multilingual-open-text-mot"] },
      samplesByLocaleAndSource
    };
  };
  const report = summarizeRequiredSourceOptimizerConsumption(
    "multilingual-open-text-mot",
    {
      characterLm: receipt({ bn: 4, th: 3 }),
      subwordMlp: receipt({ bn: 6 }),
      transformer: receipt({ bn: 7, th: 8 })
    },
    ["bn", "th"]
  );
  assert.equal(report.consumedByEveryModel, false);
  assert.deepEqual(report.models.subwordMlp.missingLanguages, ["th"]);
  assert.equal(report.byLanguage.th.subwordMlp, 0);
});

test("rejects MOT optimizer receipts whose source and locale counters do not reconcile", () => {
  assert.throws(() => summarizeRequiredSourceOptimizerConsumption(
    "multilingual-open-text-mot",
    { characterLm: {
      samples: 4,
      samplesBySource: { "multilingual-open-text-mot": 4 },
      samplesByLocaleAndSource: { "bn/bn|multilingual-open-text-mot": 3 }
    } },
    ["bn"]
  ), /no concilian/u);
});


test("rejects MOT optimizer receipts that contain samples for a language not admitted by the source audit", () => {
  assert.throws(() => summarizeRequiredSourceOptimizerConsumption(
    "multilingual-open-text-mot",
    { characterLm: {
      samples: 9,
      samplesBySource: { "multilingual-open-text-mot": 9 },
      samplesByLocaleAndSource: {
        "bn/bn|multilingual-open-text-mot": 4,
        "en/en|multilingual-open-text-mot": 5
      }
    } },
    ["bn"]
  ), /idioma no admitido/u);
});


test("reports MOT as not requested when the audit admits no training documents", () => {
  const report = summarizeRequiredSourceOptimizerConsumption(
    "multilingual-open-text-mot",
    {},
    []
  );
  assert.equal(report.status, "not-requested-no-admitted-documents");
  assert.equal(report.modelCount, 0);
  assert.equal(report.consumedByEveryModel, null);
  assert.deepEqual(report.expectedLanguages, []);
});

test("rejects optimizer receipts when per-source totals do not reconcile with locale ledgers", () => {
  assert.throws(() => summarizeRequiredSourceOptimizerConsumption(
    "multilingual-open-text-mot",
    { characterLm: {
      samples: 12,
      samplesBySource: {
        "project-original": 5,
        "multilingual-open-text-mot": 7
      },
      samplesByLocaleAndSource: {
        "es/es|project-original": 5,
        "bn/bn|multilingual-open-text-mot": 6
      }
    } },
    ["bn"]
  ), /no concilian/u);
});


test("reports controlled held-out source ablation with per-language and per-variant deltas", () => {
  const included = {
    overall: { samples: 100, crossEntropy: 1.0, bitsPerByte: 1.44 },
    byLanguage: {
      bn: { samples: 40, crossEntropy: 0.8, bitsPerByte: 1.15, nextCharacterAccuracy: 0.6 },
      th: { samples: 60, crossEntropy: 1.2, bitsPerByte: 1.73, nextCharacterAccuracy: 0.5 }
    },
    byVariant: {
      bn: { samples: 40, crossEntropy: 0.8 },
      th: { samples: 60, crossEntropy: 1.2 }
    }
  };
  const control = {
    overall: { samples: 100, crossEntropy: 1.2, bitsPerByte: 1.73 },
    byLanguage: {
      bn: { samples: 40, crossEntropy: 1.0, bitsPerByte: 1.44, nextCharacterAccuracy: 0.55 },
      th: { samples: 60, crossEntropy: 1.4, bitsPerByte: 2.02, nextCharacterAccuracy: 0.45 }
    },
    byVariant: {
      bn: { samples: 40, crossEntropy: 1.0 },
      th: { samples: 60, crossEntropy: 1.4 }
    }
  };
  const report = summarizeHeldOutSourceAblation({
    sourceId: "multilingual-open-text-mot",
    targetLanguages: ["bn", "th"],
    excludedTrainingDocuments: 64,
    withSourceTrainingDocuments: 500,
    withoutSourceTrainingDocuments: 436,
    selectedHyperparameters: { epochs: 3, learningRate: 0.02 },
    withSource: included,
    withoutSource: control
  });
  assert.equal(report.status, "same-selected-hyperparameters-same-held-out-test-source-ablation");
  assert.ok(Math.abs(report.globalCrossEntropyImprovement - 0.2) < 1e-12);
  assert.ok(Math.abs(report.globalBitsPerByteImprovement - 0.29) < 1e-12);
  assert.ok(Math.abs(report.macroLanguageCrossEntropyImprovement - 0.2) < 1e-12);
  assert.deepEqual(report.targetLanguagesImproved, ["bn", "th"]);
  assert.deepEqual(report.targetLanguagesRegressed, []);
  assert.equal(report.variantsEvaluated, 2);
  assert.equal(report.testUsedForHyperparameterSelection, false);
  assert.equal(report.selectedForProduction, false);
});

test("rejects source ablation comparisons with different held-out sample counts or locales", () => {
  const metrics = {
    overall: { samples: 100, crossEntropy: 1, bitsPerByte: 1.44 },
    byLanguage: { bn: { samples: 100, crossEntropy: 1 } },
    byVariant: { bn: { samples: 100, crossEntropy: 1 } }
  };
  assert.throws(() => summarizeHeldOutSourceAblation({
    sourceId: "multilingual-open-text-mot",
    targetLanguages: ["bn"],
    excludedTrainingDocuments: 1,
    withSourceTrainingDocuments: 10,
    withoutSourceTrainingDocuments: 9,
    selectedHyperparameters: {},
    withSource: metrics,
    withoutSource: { ...metrics, overall: { ...metrics.overall, samples: 99 } }
  }), /mismas muestras/u);
  assert.throws(() => summarizeHeldOutSourceAblation({
    sourceId: "multilingual-open-text-mot",
    targetLanguages: ["bn"],
    excludedTrainingDocuments: 1,
    withSourceTrainingDocuments: 10,
    withoutSourceTrainingDocuments: 9,
    selectedHyperparameters: {},
    withSource: metrics,
    withoutSource: {
      ...metrics,
      byVariant: { "bn-Latn": { samples: 100, crossEntropy: 1 } }
    }
  }), /misma cobertura held-out/u);
});
