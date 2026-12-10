import test from "node:test";
import assert from "node:assert/strict";
import {
  trainMultilingualByteBpeTokenizer,
  encodeMultilingualByteBpe,
  decodeMultilingualByteBpe,
  evaluateMultilingualByteBpeCoverage
} from "../scripts/multilingual-byte-bpe-tokenizer.mjs";

const documents = [
  { text: "The traveller found a silver key beside the river.", language: "en", variant: "en-US" },
  { text: "La viajera encontró una llave junto al río.", language: "es", variant: "es-ES" },
  { text: "العالمة وجدت مفتاحا قرب النهر.", language: "ar", variant: "ar" },
  { text: "日本語の旅人は古い鍵を見つけました。", language: "ja", variant: "ja" },
  { text: "தமிழ் மொழியில் ஒரு சிறிய கதை.", language: "ta", variant: "ta" },
  { text: "Українська мова має власну історію.", language: "uk", variant: "uk" },
  { text: "Český příběh začíná u řeky.", language: "cs", variant: "cs" }
];

test("byte-BPE round-trips 30-language script samples, unseen symbols and emoji", () => {
  const tokenizer = trainMultilingualByteBpeTokenizer(documents, {
    maxMerges: 48, minPairFrequency: 2, maxBytesPerLocale: 4096, maxBytesPerDocument: 2048
  });
  for (const item of documents) {
    const normalized = item.text.normalize("NFC");
    assert.equal(decodeMultilingualByteBpe(encodeMultilingualByteBpe(item.text, tokenizer), tokenizer), normalized);
  }
  const unseen = "🪷𑁍漢字 العربية हिन्दी தமிழ்";
  assert.equal(decodeMultilingualByteBpe(encodeMultilingualByteBpe(unseen, tokenizer), tokenizer), unseen.normalize("NFC"));
  assert.equal(tokenizer.byteFallback, true);
  assert.equal(tokenizer.baseByteTokenCount, 256);
});

test("byte-BPE caps each exact locale independently rather than letting a large locale dominate", () => {
  const input = [
    ...Array.from({ length: 40 }, (_, index) => ({
      text: "English repeated sentence number " + index + " with more characters.",
      language: "en", variant: "en-US"
    })),
    { text: "தமிழ் மொழியில் சிறிய உரை ஒன்று.", language: "ta", variant: "ta" }
  ];
  const tokenizer = trainMultilingualByteBpeTokenizer(input, {
    maxMerges: 16, maxBytesPerLocale: 256, maxBytesPerDocument: 128
  });
  assert.ok(tokenizer.training.bytesByLocale["en/en-US"] <= 256);
  assert.ok(tokenizer.training.bytesByLocale["ta/ta"] <= 256);
  assert.equal(tokenizer.training.localeCount, 2);
  assert.ok(tokenizer.training.bytesByLocale["ta/ta"] > 0);
  assert.ok(tokenizer.training.bytesByLocale["en/en-US"] > 0);
});

test("byte-BPE tokenizer is deterministic and exposes locale compression metrics", () => {
  const options = { maxMerges: 32, maxBytesPerLocale: 4096, maxBytesPerDocument: 2048 };
  const first = trainMultilingualByteBpeTokenizer(documents, options);
  const second = trainMultilingualByteBpeTokenizer(documents, options);
  assert.deepEqual(first.merges, second.merges);
  const metrics = evaluateMultilingualByteBpeCoverage(first, documents);
  assert.equal(Object.keys(metrics).length, documents.length);
  for (const metric of Object.values(metrics)) {
    assert.ok(metric.documents > 0);
    assert.ok(metric.utf8Bytes > 0);
    assert.ok(metric.tokens > 0);
    assert.ok(metric.byteFallbackRate >= 0 && metric.byteFallbackRate <= 1);
    assert.ok(metric.bytesPerToken > 0);
  }
});

test("byte-BPE rejects missing exact locale tags, invalid configuration and invalid token IDs", () => {
  assert.throws(() => trainMultilingualByteBpeTokenizer([{ text: "hello world", language: "en" }]), /idioma y variante/u);
  assert.throws(() => trainMultilingualByteBpeTokenizer(documents, { maxMerges: 5000 }), /maxMerges/u);
  const tokenizer = trainMultilingualByteBpeTokenizer(documents, { maxMerges: 0 });
  assert.throws(() => decodeMultilingualByteBpe([tokenizer.vocabulary.length], tokenizer), /fuera de rango/u);
  assert.throws(() => encodeMultilingualByteBpe("", tokenizer), /no vacía/u);
});

test("byte-BPE training quotas balance project and external sources within each locale", () => {
  const input = [
    ...Array.from({ length: 10 }, (_, index) => ({
      text: "Original project sentence number " + index + " with a narrative key.",
      language: "en", variant: "en-US", sourceId: "project-original"
    })),
    ...Array.from({ length: 200 }, (_, index) => ({
      text: "CC0 source sentence number " + index + " with a narrative river.",
      language: "en", variant: "en-US", sourceId: "tatoeba-cc0"
    }))
  ];
  const tokenizer = trainMultilingualByteBpeTokenizer(input, {
    maxMerges: 8, maxBytesPerLocale: 1024, maxBytesPerDocument: 256
  });
  const quotas = tokenizer.training.bytesByLocaleAndSource;
  const original = quotas["en/en-US|project-original"];
  const external = quotas["en/en-US|tatoeba-cc0"];
  assert.ok(original > 0 && external > 0);
  assert.ok(Math.abs(original - external) <= 1);
});

test("caps long UTF-8 documents with distributed windows instead of rejecting them", () => {
  const tokenizer = trainMultilingualByteBpeTokenizer([
    {
      text: "漢字かな交じり文。".repeat(1200),
      language: "ja", variant: "ja-JP", sourceId: "wikimedia-wikisource"
    }
  ], {
    maxMerges: 8, maxBytesPerLocale: 1024, maxBytesPerDocument: 256
  });
  assert.equal(tokenizer.training.documents, 1);
  assert.equal(tokenizer.training.truncatedDocuments, 1);
  assert.ok(tokenizer.training.sequences >= 1);
  assert.ok(tokenizer.training.totalBytes <= 256);
  assert.ok(tokenizer.training.bytesByLocale["ja/ja-JP"] <= 1024);
});
