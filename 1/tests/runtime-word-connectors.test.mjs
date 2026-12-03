import test from "node:test";
import assert from "node:assert/strict";
import { processLanguageDocument } from "../dist/index.js";

const cases = [
  {
    tag: "en",
    text: "The author's well-known note is ready; the word- after it is separate.",
    expectedWords: ["The", "author's", "well-known", "note", "is", "ready", "the", "word", "after", "it", "is", "separate"]
  },
  {
    tag: "fr",
    text: "L’homme a noté un arc‑en‑ciel dans le carnet.",
    expectedWords: ["L’homme", "a", "noté", "un", "arc‑en‑ciel", "dans", "le", "carnet"]
  },
  {
    tag: "fa",
    text: "کتاب‌ها را می‌خوانم.",
    expectedWords: ["کتاب‌ها", "را", "می‌خوانم"]
  },
  {
    tag: "he",
    text: "ד״ר כהן פגש את גב׳ לוי.",
    expectedWords: ["ד״ר", "כהן", "פגש", "את", "גב׳", "לוי"]
  }
];

for (const sample of cases) {
  test("RUNTIME public API preserves internal orthographic connectors: " + sample.tag, () => {
    const prefix = "🧭 ";
    const text = prefix + sample.text;
    const result = processLanguageDocument({
      projectId: "runtime-word-connectors",
      documentId: "connectors-" + sample.tag,
      revision: 1,
      fileName: "connectors.txt",
      bytes: new TextEncoder().encode(text),
      languageTag: sample.tag
    });

    assert.equal(result.status, "complete", sample.tag + ": " +
      (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.language.baseLanguage, sample.tag);
    assert.equal(result.source.reconstructionExact, true);
    assert.equal(result.document.text, text);

    const wordResult = result.segmentation.word;
    assert.equal(wordResult.status, "complete", sample.tag + ": word segmentation");
    assert.equal(wordResult.blocks.length, 1, sample.tag + ": one terminal text block");
    assert.equal(wordResult.blocks[0].locales[0].requestedTag, sample.tag);
    assert.equal(wordResult.blocks[0].locales[0].resolvedTag, sample.tag);
    assert.equal(wordResult.blocks[0].locales[0].resolution, "exact");

    const words = wordResult.segments
      .filter((part) => part.kind === "word")
      .map((part) => part.text);
    assert.deepEqual(words, sample.expectedWords, sample.tag + ": orthographic candidates");

    let expectedStart = 0;
    for (const part of wordResult.segments) {
      assert.equal(part.startUtf16, expectedStart, sample.tag + ": contiguous UTF-16 spans");
      assert.equal(part.endUtf16, part.startUtf16 + part.text.length,
        sample.tag + ": UTF-16 width");
      assert.equal(part.text, text.slice(part.startUtf16, part.endUtf16),
        sample.tag + ": each span maps to the original source");
      expectedStart = part.endUtf16;
    }
    assert.equal(expectedStart, text.length, sample.tag + ": complete word segmentation coverage");
    assert.equal(wordResult.segments.map((part) => part.text).join(""), text,
      sample.tag + ": exact source reconstruction");
  });
}



test("RUNTIME public API does not absorb undeclared Hebrew trailing punctuation into a word", () => {
  const prefix = "🧭 ";
  const body = "שלום׳ עולם";
  const text = prefix + body;
  const result = processLanguageDocument({
    projectId: "runtime-hebrew-abbreviation-boundaries",
    documentId: "hebrew-unlisted-geresh",
    revision: 1,
    fileName: "hebrew-geresh.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "he"
  });

  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.source.reconstructionExact, true);
  assert.equal(result.document.text, text);
  const wordResult = result.segmentation.word;
  assert.equal(wordResult.status, "complete");
  assert.deepEqual(
    wordResult.segments.filter(part => part.kind === "word").map(part => part.text),
    ["שלום", "עולם"]
  );
  assert.ok(wordResult.segments.some(part => part.kind === "punctuation" && part.text === "׳"));
  assert.equal(wordResult.segments.map(part => part.text).join(""), text);
  for (const part of wordResult.segments) {
    assert.equal(part.text, text.slice(part.startUtf16, part.endUtf16));
  }
});
