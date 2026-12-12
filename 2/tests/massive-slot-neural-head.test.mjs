import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import {
  parseAnnotatedSlots,
  tokenizeText,
  labelTokens,
  extractTokenFeatures,
  decodeBioEntities,
  scoreEntitySets,
  scoreSequenceBatch,
  deriveClassWeights,
  selectBalancedTrainingIndices,
  trainMassiveSlotHead
} from "../scripts/train-massive-slot-neural-head.mjs";

test("parses MASSIVE annotations and reconstructs the exact source utterance", () => {
  const utterance = "wake me up at five am this week";
  const slots = parseAnnotatedSlots(utterance,
    "wake me up at [time : five am] [date : this week]");
  assert.deepEqual(slots, [
    { slot: "time", entity: "five am", start: 14, end: 21 },
    { slot: "date", entity: "this week", start: 22, end: 31 }
  ]);
});

test("accepts unannotated utterances without inventing entity spans", () => {
  assert.deepEqual(parseAnnotatedSlots("hello there", "hello there"), []);
});

test("rejects annotation corruption, empty slots and text drift", () => {
  assert.throws(() => parseAnnotatedSlots("hello there", "hello [greeting : hello]"), /no reconstruye/u);
  assert.throws(() => parseAnnotatedSlots("hello", "[ : hello]"), /reconstruye|vacía/u);
  assert.throws(() => parseAnnotatedSlots("hello there", "hello [place : somewhere]"), /no reconstruye/u);
});

test("tokenizer preserves exact Unicode source slices and UTF-16 offsets", () => {
  const text = "¿Dónde está la estación? 你好世界";
  const tokens = tokenizeText(text, "es-ES");
  assert.ok(tokens.length > 5);
  for (const token of tokens) {
    assert.equal(text.slice(token.start, token.end), token.text);
    assert.ok(token.end > token.start);
  }
  const chinese = "北京天气";
  const zhTokens = tokenizeText(chinese, "zh-CN");
  assert.ok(zhTokens.length > 0);
  assert.equal(zhTokens.map(token => token.text).join(""), chinese);
});

test("BIO labeling aligns entities to exact intersecting source tokens", () => {
  const text = "wake me up at five am this week";
  const tokens = tokenizeText(text, "en-US");
  const spans = parseAnnotatedSlots(text, "wake me up at [time : five am] [date : this week]");
  const labels = labelTokens(tokens, spans);
  assert.deepEqual(labels.filter(label => label !== "O"), [
    "B:time", "I:time", "B:date", "I:date"
  ]);
  assert.equal(labels.length, tokens.length);
});

test("BIO labeling rejects overlapping annotations that would corrupt token supervision", () => {
  const tokens = tokenizeText("New York City", "en-US");
  assert.throws(() => labelTokens(tokens, [
    { slot: "city", start: 0, end: 8 },
    { slot: "name", start: 4, end: 13 }
  ]), /solapan/u);
});

test("contextual Unicode token features are deterministic, bounded and context-sensitive", () => {
  const a = tokenizeText("please play music", "en-US");
  const b = tokenizeText("really play music", "en-US");
  const first = extractTokenFeatures(a, 1, "en-US", { vocabSize: 512, maxFeatures: 8 });
  const repeat = extractTokenFeatures(a, 1, "en-US", { vocabSize: 512, maxFeatures: 8 });
  const changedContext = extractTokenFeatures(b, 1, "en-US", { vocabSize: 512, maxFeatures: 8 });
  assert.deepEqual(first, repeat);
  assert.ok(first.length > 0 && first.length <= 8);
  assert.ok(first.every(id => Number.isInteger(id) && id >= 0 && id < 512));
  assert.notDeepEqual(first, changedContext);
});

test("BIO decoder closes entities and repairs orphan/mismatched I tags conservatively", () => {
  const tokens = tokenizeText("five am next week", "en-US");
  const entities = decodeBioEntities(
    ["B:time", "I:time", "I:date", "I:date"], tokens
  );
  assert.deepEqual(entities, [
    { type: "time", start: 0, end: 7 },
    { type: "date", start: 8, end: 17 }
  ]);
});

test("exact entity score distinguishes type and span boundaries", () => {
  const result = scoreEntitySets(
    [{ type: "city", start: 0, end: 8 }, { type: "date", start: 9, end: 13 }],
    [{ type: "city", start: 0, end: 8 }, { type: "time", start: 9, end: 13 }]
  );
  assert.equal(result.truePositive, 1);
  assert.equal(result.falsePositive, 1);
  assert.equal(result.falseNegative, 1);
  assert.equal(result.f1, 0.5);
});

test("sequence evaluation reports per-locale and per-slot exact entity F1", () => {
  const tokens = tokenizeText("New York today", "en-US");
  const result = scoreSequenceBatch([
    {
      locale: "en-US",
      tokens,
      goldLabels: ["B:city", "I:city", "B:date"],
      predictedLabels: ["B:city", "I:city", "O"]
    },
    {
      locale: "es-ES",
      tokens,
      goldLabels: ["B:city", "I:city", "O"],
      predictedLabels: ["B:city", "O", "O"]
    }
  ]);
  assert.equal(result.documents, 2);
  assert.equal(result.tokens, 6);
  assert.equal(result.truePositive, 1);
  assert.equal(result.falsePositive, 1);
  assert.equal(result.falseNegative, 2);
  assert.equal(result.byLocale["en-US"].documents, 1);
  assert.equal(result.byLocale["es-ES"].falseNegative, 1);
  assert.equal(result.byBaseLanguage.en.documents, 1);
  assert.equal(result.byBaseLanguage.es.documents, 1);
  assert.equal(result.bySlotType.city.truePositive, 1);
  assert.equal(result.bySlotType.date.falseNegative, 1);
  assert.equal(result.macroSlotF1, 0.25);
});

test("class weights remain finite and favour underrepresented BIO tags", () => {
  const weights = deriveClassWeights([900, 90, 10]);
  assert.ok(weights.every(value => Number.isFinite(value) && value > 0 && value <= 4));
  assert.ok(weights[2] > weights[1] && weights[1] > weights[0]);
  assert.ok(Math.abs(weights.reduce((sum, value) => sum + value, 0) / weights.length - 1) < 1e-12);
  assert.throws(() => deriveClassWeights([10, 0]), /positivos/u);
});


test("macro slot F1 penalizes predictions for unsupported gold slot types", () => {
  const tokens = tokenizeText("hello", "en-US");
  const result = scoreSequenceBatch([{
    locale: "en-US",
    tokens,
    goldLabels: ["O"],
    predictedLabels: ["B:city"]
  }]);
  assert.equal(result.bySlotType.city.goldEntities, 0);
  assert.equal(result.bySlotType.city.predictedEntities, 1);
  assert.equal(result.macroSlotF1, 0);
});


test("balanced training selection keeps locales equal and preserves positive BIO classes", () => {
  const data = {
    docs: [
      { split: "train", locale: 0, start: 0, count: 8 },
      { split: "validation", locale: 0, start: 8, count: 2 },
      { split: "train", locale: 1, start: 10, count: 6 },
      { split: "test", locale: 1, start: 16, count: 2 }
    ],
    labels: Uint16Array.from([0, 1, 2, 0, 0, 3, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0]),
    labelStrings: ["O", "B:city", "I:city", "B:date"],
    localeNames: ["en-US", "es-ES"]
  };
  const result = selectBalancedTrainingIndices(data, { maxTokensPerLocale: 6 });
  assert.equal(result.selectedTokens, 12);
  assert.equal(result.selectedPositiveTokens, 3);
  assert.equal(result.selectedOutsideTokens, 9);
  assert.deepEqual(
    Object.fromEntries(Object.entries(result.tokenCountsByLocale).map(([locale, row]) =>
      [locale, row.selectedTokens])),
    { "en-US": 6, "es-ES": 6 }
  );
  assert.equal(result.tokenCountsByLocale["en-US"].selectedPositiveTokens, 3);
  assert.equal(result.tokenCountsByLocale["es-ES"].selectedPositiveTokens, 0);
  assert.ok([...result.indices].every(index =>
    (index >= 0 && index < 8) || (index >= 10 && index < 16)));
  const selectedLabels = [...result.indices].map(index => data.labelStrings[data.labels[index]]);
  assert.ok(selectedLabels.includes("B:city"));
  assert.ok(selectedLabels.includes("I:city"));
  assert.ok(selectedLabels.includes("B:date"));
  assert.equal(result.strategy,
    "deterministic-per-locale-positive-negative-cap-with-bio-class-stratification-v1");
});

test("balanced training selection rejects budgets that cannot be applied safely", () => {
  assert.throws(() => selectBalancedTrainingIndices({}, { maxTokensPerLocale: 0 }), /entre 1 y 100000/u);
});

test("production MASSIVE training rejects undersized locale budgets before acquisition or file reads", async () => {
  await assert.rejects(
    () => trainMassiveSlotHead({ maxTrainTokensPerLocale: 99 }),
    /maxTrainTokensPerLocale debe estar entre 100 y 100000/u
  );
});

test("private acquisition-to-training runner parses without triggering network access", () => {
  const runnerPath = fileURLToPath(new URL(
    "../scripts/run-massive-slot-neural-training.mjs", import.meta.url
  ));
  const result = spawnSync(process.execPath, ["--check", runnerPath], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});


test("small locale budgets prioritize the rarest BIO labels rather than aborting training selection", () => {
  const data = {
    docs: [
      { split: "train", locale: 0, start: 0, count: 8 },
      { split: "validation", locale: 0, start: 8, count: 2 },
      { split: "train", locale: 1, start: 10, count: 6 },
      { split: "test", locale: 1, start: 16, count: 2 }
    ],
    labels: Uint16Array.from([0, 1, 2, 0, 0, 3, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0]),
    labelStrings: ["O", "B:city", "I:city", "B:date"],
    localeNames: ["en-US", "es-ES"]
  };
  const result = selectBalancedTrainingIndices(data, { maxTokensPerLocale: 2 });
  assert.equal(result.selectedTokens, 4);
  assert.equal(result.selectedPositiveTokens, 1);
  assert.equal(result.selectedOutsideTokens, 3);
  const selectedLabels = [...result.indices].map(index => data.labelStrings[data.labels[index]]);
  assert.equal(selectedLabels.filter(label => label !== "O").length, 1);
});
