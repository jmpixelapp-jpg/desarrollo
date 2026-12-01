import test from "node:test";
import assert from "node:assert/strict";
import { segmentMultilingualText } from "../dist/multilingual-segmentation.js";

const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

test("accepts all 30 declared language profiles", () => {
  for (const language of languages) {
    const result = segmentMultilingualText({ language, text: "Alpha. Beta!" });
    assert.equal(result.language, language);
    assert.equal(result.sentences.length, 2, language);
  }
});

test("keeps exact UTF-16 spans, including supplementary characters before a sentence", () => {
  const text = "😀 Hola. Adiós.";
  const result = segmentMultilingualText({ language: "es", text });
  assert.deepEqual(result.sentences.map(s => s.text), ["😀 Hola.", "Adiós."]);
  for (const item of [...result.paragraphs, ...result.sentences, ...result.tokens]) {
    assert.equal(text.slice(item.start, item.end), item.text);
  }
  assert.equal(result.sentences[1].start, text.indexOf("Adiós."));
});

test("preserves original text and separates paragraph blocks", () => {
  const text = "Primera línea.\r\nSegunda línea.\r\n\r\nTercer párrafo.";
  const result = segmentMultilingualText({ language: "es", text });
  assert.equal(result.paragraphs.length, 2);
  assert.equal(result.sentences.length, 3);
  assert.equal(text, "Primera línea.\r\nSegunda línea.\r\n\r\nTercer párrafo.");
});

test("recognizes language-specific sentence punctuation", () => {
  assert.deepEqual(segmentMultilingualText({ language: "zh", text: "你好。再见！" }).sentences.map(x => x.text), ["你好。", "再见！"]);
  assert.deepEqual(segmentMultilingualText({ language: "hi", text: "नमस्ते। फिर मिलेंगे।" }).sentences.map(x => x.text), ["नमस्ते।", "फिर मिलेंगे।"]);
  assert.deepEqual(segmentMultilingualText({ language: "ar", text: "أهلاً؟ مرحباً!" }).sentences.map(x => x.text), ["أهلاً؟", "مرحباً!"]);
});

test("uses a bounded internal longest-match lexicon for Chinese, Japanese and Thai", () => {
  const cases = [
    ["zh", "我们今天学习语言", ["我们", "今天", "学习", "语言"]],
    ["ja", "今日は公園です", ["今日", "は", "公園", "です"]],
    ["th", "วันนี้พวกเราเรียนภาษา", ["วันนี้", "พวกเรา", "เรียน", "ภาษา"]]
  ];
  for (const [language, text, expected] of cases) {
    const result = segmentMultilingualText({ language, text });
    assert.deepEqual(result.tokens.map(x => x.text), expected, language);
    assert.equal(result.tokenization, "lexicon-baseline-with-unknowns");
    assert.ok(result.tokens.every(x => ["lexicon-match", "unresolved-unit"].includes(x.kind)));
    for (const token of result.tokens) assert.equal(text.slice(token.start, token.end), token.text);
  }
});

test("marks unknown CJK units instead of claiming lexical certainty", () => {
  const text = "我们𠮷野家";
  const result = segmentMultilingualText({ language: "zh", text });
  assert.equal(result.tokens[0].text, "我们");
  assert.equal(result.tokens[0].kind, "lexicon-match");
  assert.ok(result.tokens.slice(1).every(x => x.kind === "unresolved-unit"));
});

test("uses explicit whitespace baseline for the other target languages", () => {
  for (const language of languages.filter(x => !["zh", "ja", "th"].includes(x))) {
    const result = segmentMultilingualText({ language, text: "uno dos\ntres" });
    assert.deepEqual(result.tokens.map(x => x.text), ["uno", "dos", "tres"]);
    assert.equal(result.tokenization, "whitespace-baseline");
  }
});

test("handles punctuation closers and trailing text conservatively", () => {
  const result = segmentMultilingualText({ language: "en", text: '“Wait!” she said. Then left' });
  assert.deepEqual(result.sentences.map(x => x.text), ['“Wait!”', "she said.", "Then left"]);
});

test("rejects malformed inputs and configured size overflow", () => {
  assert.throws(() => segmentMultilingualText(null), /entrada/u);
  assert.throws(() => segmentMultilingualText({ language: "xx", text: "x" }), /30 idiomas/u);
  assert.throws(() => segmentMultilingualText({ language: "es", text: "12345", maxUnits: 4 }), /límite/u);
  assert.throws(() => segmentMultilingualText({ language: "es", text: "", maxUnits: -1 }), /entero/u);
});
