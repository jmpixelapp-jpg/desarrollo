#!/usr/bin/env node
/**
 * Synthetic-only benchmark comparing per-occurrence hashing with the
 * production unique-gram aggregation strategy. Never downloads corpus data.
 */
import { performance } from "node:perf_hooks";
import {
  addCharacterNgramRecord,
  createCharacterNgramAccumulator,
  finalizeCharacterNgramModel,
  hashCharacterNgram,
  normalizeCharacterModelText
} from "../scripts/train-character-ngram-profiles.mjs";
import { loadSourceRegistry } from "../scripts/acquire-tatoeba-corpus.mjs";

const REPEATS_PER_LANGUAGE = 120;
const MANIFEST_SHA256 = "a".repeat(64);
const TEXT_TEMPLATES = Object.freeze([
  "A quiet harbor opens before sunrise and closes at dusk.",
  "The archive stores letters beside maps and travel journals.",
  "Workers carried sealed boxes into the northern reading room.",
  "A narrow river crosses the old garden behind the station.",
  "The editor marked each page before the final chapter began.",
  "Small lanterns illuminated the path between the wooden houses.",
  "A careful reader compared the notes with the original document.",
  "The morning train arrived while the market slowly awakened."
]);

function buildSyntheticRecords(languages) {
  const rows = [];
  for (const language of languages) {
    for (let index = 0; index < REPEATS_PER_LANGUAGE; index++) {
      const template = TEXT_TEMPLATES[index % TEXT_TEMPLATES.length];
      rows.push({
        languageBase: language.base,
        sourceLanguageCode: language.tatoebaCode ?? language.iso639_3,
        text: template + " Entry " + (index % 17) + ".",
        source: "synthetic-benchmark",
        license: "CC0 1.0"
      });
    }
  }
  return rows;
}

function runLegacyPerOccurrenceHash(records) {
  const languages = new Map();
  let hashOperations = 0;
  let totalWindows = 0;

  for (const record of records) {
    const bucket = languages.get(record.languageBase) ?? new Map([
      [1, new Map()], [2, new Map()], [3, new Map()]
    ]);
    const characters = Array.from(normalizeCharacterModelText(record.text, record.languageBase));
    for (const order of [1, 2, 3]) {
      const counts = bucket.get(order);
      for (let index = 0; index + order <= characters.length; index++) {
        const gram = characters.slice(index, index + order).join("");
        const key = hashCharacterNgram(order, gram);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        hashOperations++;
        totalWindows++;
      }
    }
    languages.set(record.languageBase, bucket);
  }

  return { languages, hashOperations, totalWindows };
}

function runUniqueGramAggregation(records) {
  const accumulator = createCharacterNgramAccumulator();
  for (const record of records) addCharacterNgramRecord(accumulator, record);

  let hashOperations = 0;
  for (const bucket of accumulator.languages.values()) {
    for (const counts of bucket.counts.values()) hashOperations += counts.size;
  }

  const model = finalizeCharacterNgramModel(accumulator, {
    manifestSha256: MANIFEST_SHA256,
    alpha: 0.1
  });
  return { accumulator, model, hashOperations };
}

function assertSameFrequencies(legacy, optimized) {
  for (const language of optimized.model.languages) {
    const expected = legacy.languages.get(language.languageBase);
    if (!expected) throw new Error("Falta un idioma en el resultado legado: " + language.languageBase);
    for (const order of [1, 2, 3]) {
      const expectedCounts = expected.get(order);
      const actualCounts = language.orders[String(order)].countsBySha256;
      if (expectedCounts.size !== Object.keys(actualCounts).length) {
        throw new Error("El vocabulario hash difiere para " + language.languageBase + ", orden " + order + ".");
      }
      for (const [key, count] of expectedCounts) {
        if (actualCounts[key] !== count) {
          throw new Error("La frecuencia hash difiere para " + language.languageBase + ", orden " + order + ".");
        }
      }
    }
  }
  if (optimized.model.languageCount !== legacy.languages.size) {
    throw new Error("La cobertura de idiomas difiere entre los algoritmos.");
  }
}

function median(values) {
  return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
}

function measure(run, records, iterations = 3) {
  run(records); // warm-up
  const durations = [];
  let last;
  for (let iteration = 0; iteration < iterations; iteration++) {
    const started = performance.now();
    last = run(records);
    durations.push(performance.now() - started);
  }
  return { medianMs: median(durations), durationsMs: durations, result: last };
}

async function main() {
  const { tatoeba } = await loadSourceRegistry();
  const records = buildSyntheticRecords(tatoeba.languageCodes);
  const legacy = measure(runLegacyPerOccurrenceHash, records);
  const optimized = measure(runUniqueGramAggregation, records);
  assertSameFrequencies(legacy.result, optimized.result);

  const uniqueNgrams = optimized.result.hashOperations;
  const reductionPercent = legacy.result.hashOperations === 0
    ? 0
    : Math.round((1 - uniqueNgrams / legacy.result.hashOperations) * 10000) / 100;
  const speedup = optimized.medianMs > 0
    ? Math.round((legacy.medianMs / optimized.medianMs) * 100) / 100
    : null;

  const report = {
    benchmark: "synthetic-character-ngram-hash-aggregation",
    status: "passed",
    records: records.length,
    languages: tatoeba.languageCodes.length,
    orders: [1, 2, 3],
    legacyHashOperations: legacy.result.hashOperations,
    optimizedHashOperations: uniqueNgrams,
    hashOperationReductionPercent: reductionPercent,
    legacyMedianMs: Math.round(legacy.medianMs * 100) / 100,
    optimizedMedianMs: Math.round(optimized.medianMs * 100) / 100,
    measuredSpeedup: speedup,
    frequenciesAndHashesIdentical: true,
    source: "synthetic-only; no external corpus accessed",
    rawSentencesStored: false,
    rawSentencesPrinted: false,
    ngramStringsStoredInModel: false
  };

  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}

main().catch((error) => {
  process.stderr.write(JSON.stringify({
    code: "ngram-aggregation-benchmark-failed",
    message: String(error?.message ?? error)
  }) + "\n");
  process.exitCode = 1;
});
