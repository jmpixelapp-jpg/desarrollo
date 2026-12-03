import assert from "node:assert/strict";
import test from "node:test";
import { analyzeOriginalWrittenCorpusQuality } from "../scripts/audit-original-written-quality.mjs";

const PROVENANCE = {
  authorshipClass: "assistant-generated-original-project-writing",
  creatorReference: "assistant:openai-gpt-6",
  origin: "project-created",
  humanAuthored: false,
  thirdPartyContentUsed: false,
  translationSource: null,
  sharedSeedReference: null,
  goldStatus: "not-gold",
  productIntakeEligible: false
};

function makeRecord({ id, language, tag, family, genre, text }) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "AREA2-DATA125-FIXTURE",
    documentId: id,
    sourceId: id + "-source",
    baseLanguage: language,
    variantTag: tag,
    family,
    genre,
    text,
    ...PROVENANCE
  };
}

const catalog = {
  packages: new Map([
    ["en", { targetVariantTags: ["en", "en-US"] }],
    ["es", { targetVariantTags: ["es"] }],
    ["fr", { targetVariantTags: ["fr"] }]
  ]),
  targets: [
    { baseLanguage: "en", languageTag: "en" },
    { baseLanguage: "en", languageTag: "en-US" },
    { baseLanguage: "es", languageTag: "es" },
    { baseLanguage: "fr", languageTag: "fr" }
  ]
};

test("DATA-125 informa distribución exacta de familia y género por idioma y tag", () => {
  const records = [
    makeRecord({
      id: "en-1", language: "en", tag: "en",
      family: "literary-corpus", genre: "narrative",
      text: "A village archive records every repaired bridge before the winter season begins."
    }),
    makeRecord({
      id: "en-2", language: "en", tag: "en",
      family: "literary-corpus", genre: "dialogue",
      text: "The station manager explains which signal failed and how the crew restored it."
    }),
    makeRecord({
      id: "en-us-1", language: "en", tag: "en-US",
      family: "regional-literary-corpus", genre: "narrative",
      text: "Residents describe the new footpath and compare its route with the older road."
    }),
    makeRecord({
      id: "es-1", language: "es", tag: "es",
      family: "literary-corpus", genre: "narrative",
      text: "La comunidad registra cada reparación antes de comenzar la temporada de lluvias."
    })
  ];

  const report = analyzeOriginalWrittenCorpusQuality(records, {
    catalog,
    requireCompleteCatalog: false
  });

  const english = report.contentTaxonomy.byBaseLanguage.find(item => item.key === "en");
  assert.equal(english.documents, 3);
  assert.equal(english.uniqueFamilyCount, 2);
  assert.equal(english.uniqueGenreCount, 2);
  assert.deepEqual(english.families, [
    { family: "literary-corpus", documents: 2 },
    { family: "regional-literary-corpus", documents: 1 }
  ]);
  assert.deepEqual(english.genres, [
    { genre: "dialogue", documents: 1 },
    { genre: "narrative", documents: 2 }
  ]);

  const enTag = report.contentTaxonomy.byTag.find(item => item.key === "en");
  const enUsTag = report.contentTaxonomy.byTag.find(item => item.key === "en-US");
  const frenchTag = report.contentTaxonomy.byTag.find(item => item.key === "fr");
  assert.equal(enTag.documents, 2);
  assert.equal(enUsTag.documents, 1);
  assert.equal(enUsTag.genres[0].genre, "narrative");
  assert.equal(frenchTag.documents, 0);
  assert.deepEqual(frenchTag.families, []);
  assert.deepEqual(frenchTag.genres, []);
});

test("DATA-125 conserva orden determinista y no expone superficies ni IDs", () => {
  const records = [
    makeRecord({
      id: "one", language: "en", tag: "en",
      family: "z-family", genre: "z-genre",
      text: "One careful observer records the station clock before the evening train arrives."
    }),
    makeRecord({
      id: "two", language: "en", tag: "en",
      family: "a-family", genre: "a-genre",
      text: "Another careful observer checks the platform lamps after the evening train departs."
    })
  ];
  const report = analyzeOriginalWrittenCorpusQuality(records, {
    catalog,
    requireCompleteCatalog: false
  });
  const serialized = JSON.stringify(report);
  assert.deepEqual(report.contentTaxonomy.byTag[0].families.map(item => item.family), ["a-family", "z-family"]);
  assert.deepEqual(report.contentTaxonomy.byTag[0].genres.map(item => item.genre), ["a-genre", "z-genre"]);
  assert.equal(serialized.includes("One careful observer"), false);
  assert.equal(serialized.includes("one-source"), false);
  assert.equal(serialized.includes('"documentId"'), false);
});
