import test from "node:test";
import assert from "node:assert/strict";
import {
  iterateConlluSentences,
  parseConlluSentence
} from "../scripts/read-conllu-word-segmentation-corpus.mjs";

function token(id, form, misc = "_") {
  return [String(id), form, "_", "NOUN", "_", "_", "0", "root", "_", misc].join("\t");
}

test("preserva fronteras anotadas de chino, japonés y tailandés sin depender de espacios", () => {
  const fixtures = [
    {
      id: "zh-train-1",
      text: "我喜歡書。",
      lines: [
        "# sent_id = zh-train-1",
        "# text = 我喜歡書。",
        token(1, "我", "SpaceAfter=No"),
        token(2, "喜歡", "SpaceAfter=No"),
        token(3, "書", "SpaceAfter=No"),
        token(4, "。")
      ],
      expected: ["我", "喜歡", "書", "。"]
    },
    {
      id: "ja-train-1",
      text: "猫が窓辺にいる。",
      lines: [
        "# sent_id = ja-train-1",
        "# text = 猫が窓辺にいる。",
        token(1, "猫", "SpaceAfter=No"),
        token(2, "が", "SpaceAfter=No"),
        token(3, "窓辺", "SpaceAfter=No"),
        token(4, "に", "SpaceAfter=No"),
        token(5, "いる", "SpaceAfter=No"),
        token(6, "。")
      ],
      expected: ["猫", "が", "窓辺", "に", "いる", "。"]
    },
    {
      id: "th-train-1",
      text: "ไทยไม่มีช่องว่าง",
      lines: [
        "# sent_id = th-train-1",
        "# text = ไทยไม่มีช่องว่าง",
        token(1, "ไทย", "SpaceAfter=No"),
        token(2, "ไม่มี", "SpaceAfter=No"),
        token(3, "ช่องว่าง")
      ],
      expected: ["ไทย", "ไม่มี", "ช่องว่าง"]
    }
  ];

  for (const fixture of fixtures) {
    const result = parseConlluSentence(fixture.lines);
    assert.equal(result.sentenceId, fixture.id);
    assert.equal(result.text, fixture.text);
    assert.equal(result.reconstructionExact, true, fixture.id);
    assert.deepEqual(result.tokens.map(item => item.form), fixture.expected);
  }
});

test("conserva como un único token las palabras vietnamitas con espacios internos", () => {
  const result = parseConlluSentence([
    "# sent_id = vi-train-1",
    "# text = Tôi nhớ chủ tịch xã .",
    token(1, "Tôi"),
    token(2, "nhớ"),
    token(3, "chủ tịch"),
    token(4, "xã"),
    token(5, ".")
  ]);
  assert.equal(result.reconstructionExact, true);
  assert.deepEqual(result.tokens.map(item => item.form), [
    "Tôi", "nhớ", "chủ tịch", "xã", "."
  ]);
  assert.equal(result.tokens[2].form.includes(" "), true);
  assert.equal(result.tokenCount, 5);
});

test("omite filas de rango multiword y nodos vacíos sin alterar los IDs de token", () => {
  const result = parseConlluSentence([
    "# sent_id = vi-mwt-1",
    "# text = chủ tịch",
    ["1-2", "chủ tịch", "_", "_", "_", "_", "_", "_", "_", "_"].join("\t"),
    token(1, "chủ"),
    token(2, "tịch"),
    ["2.1", "extra", "_", "X", "_", "_", "_", "_", "_", "_"].join("\t")
  ]);
  assert.deepEqual(result.tokens.map(item => item.form), ["chủ", "tịch"]);
  assert.equal(result.tokenCount, 2);
  assert.equal(result.surfaceTokenCount, 1);
  assert.equal(result.multiwordTokenCount, 1);
  assert.equal(result.reconstructionExact, true);
});

test("transmite oraciones completas desde un flujo y procesa la última sin salto final", async () => {
  async function* lines() {
    yield "# sent_id = one";
    yield "# text = A.";
    yield token(1, "A", "SpaceAfter=No");
    yield token(2, ".", "SpaceAfter=No");
    yield "";
    yield "# sent_id = two";
    yield "# text = B.";
    yield token(1, "B", "SpaceAfter=No");
    yield token(2, ".");
  }

  const results = [];
  for await (const item of iterateConlluSentences(lines())) results.push(item);
  assert.equal(results.length, 2);
  assert.deepEqual(results.map(item => item.sentenceId), ["one", "two"]);
  assert.ok(results.every(item => item.reconstructionExact));
});

test("rechaza sentencias con metadatos, columnas, IDs o límites inválidos", () => {
  assert.throws(
    () => parseConlluSentence([token(1, "word")]),
    error => error.code === "missing-sent-id"
  );
  assert.throws(
    () => parseConlluSentence(["# sent_id = x", token(1, "word")]),
    error => error.code === "missing-sentence-text"
  );
  assert.throws(
    () => parseConlluSentence(["# sent_id = x", "# text = word", "1\tword"]),
    error => error.code === "invalid-column-count"
  );
  assert.throws(
    () => parseConlluSentence(["# sent_id = x", "# text = word", token("1-2x", "word")]),
    error => error.code === "invalid-token-id"
  );
  const unavailable = parseConlluSentence([
    "# sent_id = x",
    "# text = word",
    token(1, "_"),
    token(2, "word")
  ]);
  assert.equal(unavailable.tokenCount, 2);
  assert.equal(unavailable.surfaceTokenCount, 1);
  assert.equal(unavailable.unavailableFormTokenCount, 1);
  assert.equal(unavailable.unavailableSurfaceFormTokenCount, 1);
  assert.equal(unavailable.literalUnderscoreTokenCount, 0);
  assert.equal(unavailable.reconstructionExact, true);

  const unresolved = parseConlluSentence([
    "# sent_id = x",
    "# text = extra word",
    token(1, "_"),
    token(2, "word")
  ]);
  assert.equal(unresolved.unavailableFormTokenCount, 1);
  assert.equal(unresolved.unavailableSurfaceFormTokenCount, 1);
  assert.equal(unresolved.reconstructionExact, false,
    "el marcador ausente no debe ocultar texto que no pueda reconstruirse");
  assert.throws(
    () => parseConlluSentence(["# sent_id = x", "# text = a", token(1, "a")], {
      maxSentenceLines: 1
    }),
    error => error.code === "sentence-line-budget-exceeded"
  );
});

test("resuelve FORM '_' como guion bajo literal cuando # text lo exige", () => {
  const result = parseConlluSentence([
    "# sent_id = literal-underscore",
    "# text = _ word",
    token(1, "_", "SpaceAfter=No"),
    token(2, "word")
  ]);
  assert.equal(result.reconstructionExact, true);
  assert.equal(result.reconstructionAmbiguous, false);
  assert.equal(result.literalUnderscoreTokenCount, 1);
  assert.equal(result.unavailableFormTokenCount, 0);
  assert.deepEqual(result.tokens.map(item => item.form), ["_", "word"]);
});

test("rechaza reconstrucciones ambiguas cuando más de un FORM '_' puede ser literal", () => {
  const result = parseConlluSentence([
    "# sent_id = ambiguous-underscore",
    "# text = _",
    token(1, "_", "SpaceAfter=No"),
    token(2, "_", "SpaceAfter=No")
  ]);
  assert.equal(result.reconstructionExact, false);
  assert.equal(result.reconstructionAmbiguous, true);
  assert.equal(result.literalUnderscoreTokenCount, 0);
  assert.equal(result.tokens.length, 0);
});
test("reconstruye con la forma del token superficial y conserva las palabras internas para entrenar", () => {
  const result = parseConlluSentence([
    "# sent_id = es-mwt-1",
    "# text = al",
    ["1-2", "al", "_", "_", "_", "_", "_", "_", "_", "_"].join("\t"),
    token(1, "a"),
    token(2, "el")
  ]);
  assert.deepEqual(result.tokens.map(item => item.form), ["a", "el"]);
  assert.equal(result.tokenCount, 2);
  assert.equal(result.surfaceTokenCount, 1);
  assert.equal(result.reconstructedText, "al");
  assert.equal(result.reconstructionExact, true);
});
