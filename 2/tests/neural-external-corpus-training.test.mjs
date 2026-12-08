import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { buildNeuralCorpusPlans, encodeNeuralTokenDocuments, trainNeuralModelsFromPreparedRecords } from "../scripts/train-neural-external-corpus.mjs";
import { trainBytePairTokenizer } from "../dist/byte-pair-tokenizer.js";

const sha = value => createHash("sha256").update(value).digest("hex");
const record = (id, languageTag, baseLanguage, text, overrides = {}) => ({
  schemaVersion: "1.0.0",
  documentId: "mozilla-common-voice-v27.0-" + id,
  datasetId: "mozilla-common-voice",
  datasetVersion: "v27.0",
  baseLanguage,
  languageTag,
  languageTagWasExplicit: true,
  sourceLanguageCode: languageTag,
  textType: "sentence",
  sourceRecordId: id,
  sourceUrl: "https://mozilladatacollective.com/datasets/cmu-test-" + id,
  license: "cc0-1.0",
  creator: "Mozilla Common Voice contributors",
  title: "Common Voice scripted-speech sentence",
  text,
  textSha256: sha(text),
  audioIncluded: false,
  speakerMetadataIncluded: false,
  ...overrides
});
const catalog = {
  packages: new Map([["th", {}], ["no", {}], ["en", {}]]),
  targets: [
    { languageTag: "th", baseLanguage: "th" },
    { languageTag: "nb-NO", baseLanguage: "no" },
    { languageTag: "nn-NO", baseLanguage: "no" }
  ]
};

test("separa train y holdout por tag exacto y conserva la clase externa autorizada", () => {
  const records = [];
  for (let i = 0; i < 30; i += 1) {
    records.push(record("th-" + i, "th", "th", "ภาษาไทยตัวอย่าง " + i));
    records.push(record("nb-" + i, "nb-NO", "no", "Dette er en norsk setning " + i));
  }
  records.push(record("nn-1", "nn-NO", "no", "Dette er ei nynorsk setning"));
  const result = buildNeuralCorpusPlans(records, { catalog });
  assert.deepEqual(result.representedLanguageTags, ["nb-NO", "nn-NO", "th"]);
  for (const plan of result.plans) {
    assert.ok(plan.trainingDocuments.length > 0);
    const trainIds = new Set(plan.trainingDocuments.map(item => item.documentId));
    assert.ok(plan.evaluationDocuments.every(item => !trainIds.has(item.documentId)));
    assert.ok([...plan.trainingDocuments, ...plan.evaluationDocuments].every(item =>
      item.corpusClass === "external-authorized" && item.languageTag === plan.languageTag
    ));
  }
});

test("expone cobertura exacta del catálogo y tags sin datos entrenables", () => {
  const result = buildNeuralCorpusPlans([
    record("only-th", "th", "th", "ข้อความตัวอย่าง")
  ], { catalog });
  assert.deepEqual(result.targetLanguageTags, ["nb-NO", "nn-NO", "th"]);
  assert.deepEqual(result.representedLanguageTags, ["th"]);
  assert.deepEqual(result.missingLanguageTags, ["nb-NO", "nn-NO"]);
  assert.equal(result.targetLanguageTags.length, 3);
  assert.equal(result.representedLanguageTags.length, 1);
});

test("rechaza licencia/URL/hash/audio/hablante y no infiere tags", () => {
  const invalid = [
    record("bad-license", "th", "th", "ข้อความตัวอย่าง", { license: "cc-by-4.0" }),
    record("bad-url", "th", "th", "ข้อความอีกชุด", { sourceUrl: "https://example.com/file" }),
    record("bad-hash", "th", "th", "ข้อความที่สาม", { textSha256: "0".repeat(64) }),
    record("bad-audio", "th", "th", "ข้อความที่สี่", { audioIncluded: true }),
    record("bad-speaker", "th", "th", "ข้อความที่ห้า", { speakerMetadataIncluded: true })
  ];
  for (const item of invalid) {
    assert.throws(() => buildNeuralCorpusPlans([item], { catalog }));
  }
  const unlistedTag = record("bad-tag", "en-US", "en", "A valid English sentence");
  const result = buildNeuralCorpusPlans([unlistedTag], { catalog });
  assert.equal(result.plans.length, 0);
  assert.equal(result.rejectedRecords, 1);
});

test("deduplica texto normalizado por tag y aplica el presupuesto", () => {
  const records = [
    record("one", "th", "th", "ข้อความทดสอบ"),
    record("two", "th", "th", "ข้อความทดสอบ"),
    record("three", "th", "th", "ข้อความอื่น"),
    record("four", "th", "th", "ข้อความอีกประโยค")
  ];
  const result = buildNeuralCorpusPlans(records, {
    catalog, maxDocumentsPerLanguage: 2, maxCodePointsPerLanguage: 100
  });
  assert.equal(result.duplicateTexts, 1);
  assert.ok(result.plans[0].selectedDocuments <= 2);
});


test("Tatoeba CC0 creates source-separated train/holdout plans on exact base tags only", () => {
  const records = [];
  for (let i = 0; i < 30; i += 1) {
    const text = "ประโยคภาษาไทยสำหรับการฝึก " + i;
    records.push({
      schemaVersion: "1.0.0",
      documentId: "tatoeba-cc0-2026-12-07-" + (900000 + i),
      datasetId: "tatoeba-cc0",
      datasetVersion: "2026-12-07",
      baseLanguage: "th",
      languageTag: "th",
      languageTagWasExplicit: false,
      sourceLanguageCode: "tha",
      textType: "sentence",
      sourceRecordId: String(900000 + i),
      sourceUrl: "https://tatoeba.org/en/sentences/show/" + (900000 + i),
      license: "cc0-1.0",
      creator: "Tatoeba CC0 contributors",
      title: "Tatoeba CC0 sentence " + (900000 + i),
      text,
      textSha256: sha(text),
      audioIncluded: false,
      speakerMetadataIncluded: false
    });
  }
  const result = buildNeuralCorpusPlans(records, {
    catalog, datasetId: "tatoeba-cc0", datasetVersion: "2026-12-07"
  });
  assert.deepEqual(result.representedLanguageTags, ["th"]);
  assert.equal(result.plans.length, 1);
  assert.ok(result.plans[0].trainingDocuments.length > 0);
  assert.ok(result.plans[0].evaluationDocuments.length > 0);
  assert.ok([...result.plans[0].trainingDocuments, ...result.plans[0].evaluationDocuments]
    .every(item => item.rightsOrAuthorshipReference.includes("tatoeba-cc0 2026-12-07")));
  const regional = { ...records[0], documentId: "tatoeba-regional", languageTag: "nb-NO", baseLanguage: "no" };
  assert.throws(() => buildNeuralCorpusPlans([regional], {
    catalog, datasetId: "tatoeba-cc0", datasetVersion: "2026-12-07"
  }), /exact base-language/u);
});


test("entrena el RNN con los tres tokens reservados y genera métricas train/holdout", async () => {
  const records = [];
  for (let i = 0; i < 40; i += 1) {
    records.push(record("rnn-" + i, "th", "th", "ภาษาไทยทดสอบประโยคสำหรับแบบจำลอง " + i));
  }
  const result = await trainNeuralModelsFromPreparedRecords(records, {
    catalog,
    datasetId: "mozilla-common-voice",
    datasetVersion: "v27.0",
    maxDocumentsPerLanguage: 40,
    maxCodePointsPerLanguage: 3000,
    embeddingSize: 8,
    maxVocabularySize: 64,
    epochs: 1
  });
  assert.equal(result.models.length, 1);
  const item = result.models[0];
  assert.deepEqual(item.rnnModel.vocabulary.slice(0, 3), ["<bos>", "<eos>", "<unk>"]);
  assert.equal(item.rnnModel.vocabulary.filter(token => token === "<unk>").length, 1);
  assert.ok(item.rnnModel.vocabulary.length >= 4);
  assert.ok(item.rnnModel.metrics[0].trainingTokens > 0);
  assert.ok(item.rnnModel.metrics[0].evaluationTokens > 0);
  assert.equal(item.rnnModel.trainingCompleted, true);
});

test("conserva todos los tokens de documentos largos en segmentos ordenados de hasta 512", () => {
  const tokenizer = trainBytePairTokenizer([
    { documentId: "tokenizer-train", text: "abababababababab" }
  ], { maxVocabularySize: 16, minPairFrequency: 2 });
  const vocabulary = ["<bos>", "<eos>", ...tokenizer.vocabulary];
  const tokenToId = new Map(vocabulary.map((token, index) => [token, index]));
  const longText = Array.from({ length: 600 }, (_, index) =>
    String.fromCodePoint(0x1000 + index)
  ).join("");
  const chunks = encodeNeuralTokenDocuments([
    { documentId: "long-source-document", text: longText }
  ], tokenizer, tokenToId);

  assert.equal(chunks.length, 2);
  assert.deepEqual(chunks.map(chunk => chunk.tokenIds.length), [512, 88]);
  assert.equal(chunks.reduce((sum, chunk) => sum + chunk.tokenIds.length, 0), 600);
  assert.deepEqual(chunks.map(chunk => chunk.documentId), [
    "long-source-document::chunk-0",
    "long-source-document::chunk-1"
  ]);
  assert.ok(chunks.every(chunk => chunk.tokenIds.every(tokenId => tokenId === 2)));
});

test("no cambia los IDs de documentos cortos y rechaza límites de secuencia incompatibles", () => {
  const tokenizer = trainBytePairTokenizer([
    { documentId: "tokenizer-train", text: "abababababababab" }
  ], { maxVocabularySize: 16, minPairFrequency: 2 });
  const tokenToId = new Map([
    ["<bos>", 0], ["<eos>", 1], ...tokenizer.vocabulary.map((token, index) => [token, index + 2])
  ]);
  const chunks = encodeNeuralTokenDocuments([
    { documentId: "short-document", text: "abab" }
  ], tokenizer, tokenToId);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].documentId, "short-document");
  assert.throws(() => encodeNeuralTokenDocuments([], tokenizer, tokenToId, 513), /entre 1 y 512/u);
});
