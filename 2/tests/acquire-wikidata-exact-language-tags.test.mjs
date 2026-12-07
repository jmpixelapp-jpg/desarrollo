import test from "node:test";
import assert from "node:assert/strict";
import { queryTag } from "../scripts/acquire-wikidata-exact-language-tags.mjs";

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
    assert.match(sparql, /LCASE\("pt-BR"\)/u);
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
