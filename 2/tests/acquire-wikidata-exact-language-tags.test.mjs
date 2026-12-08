import test from "node:test";
import assert from "node:assert/strict";
import { classificationTargets, queryTag, queryTags } from "../scripts/acquire-wikidata-exact-language-tags.mjs";

test("Wikidata acquisition queries receive the exact BCP-47 string", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  try {
    globalThis.fetch = async url => {
      requestedUrl = new URL(String(url));
      return { ok: true, json: async () => ({ results: { bindings: [] } }) };
    };
    await queryTag("pt-BR");
    const sparql = requestedUrl.searchParams.get("query");
    assert.ok(sparql.includes('("pt-BR" AS ?tag)'));
    assert.ok(sparql.includes("LIMIT 10"));
    assert.ok(sparql.includes('LANG(?label)) = "pt-br"'));
    assert.doesNotMatch(sparql, /\[object Object\]/u);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Wikidata acquisition rejects non-string language targets before network access", async () => {
  const originalFetch = globalThis.fetch;
  let called = false;
  try {
    globalThis.fetch = async () => { called = true; throw new Error("network should not be called"); };
    await assert.rejects(queryTag({ languageTag: "pt-BR" }), /tag BCP-47 inválido/u);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("Wikidata language recognition uses base language while regional recognition keeps the exact tag", () => {
  assert.deepEqual(classificationTargets({ baseLanguage: "pt", languageTag: "pt-BR" }), {
    languageRecognition: "pt",
    regionalVariant: "pt-BR"
  });
  assert.deepEqual(classificationTargets({ baseLanguage: "en", languageTag: "en-GB" }), {
    languageRecognition: "en",
    regionalVariant: "en-GB"
  });
  assert.throws(() => classificationTargets({ baseLanguage: "pt" }), /target DATA-30 incompleto/u);
});

test("Wikidata batches exact base and regional tags in one bounded SPARQL request", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  try {
    globalThis.fetch = async url => {
      requestedUrl = new URL(String(url));
      return { ok: true, json: async () => ({ results: { bindings: [] } }) };
    };
    await queryTags(["pt", "pt-BR", "pt-PT"]);
    const sparql = requestedUrl.searchParams.get("query");
    assert.ok(sparql.includes('("pt" AS ?tag)'));
    assert.ok(sparql.includes('("pt-BR" AS ?tag)'));
    assert.ok(sparql.includes('("pt-PT" AS ?tag)'));
    assert.equal((sparql.match(/LIMIT 10/gu)??[]).length,3);
    assert.equal((sparql.match(/ UNION /gu)??[]).length,2);
    assert.ok(!sparql.includes("VALUES ?tag"));
    assert.ok(!sparql.includes("schema:description"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});
