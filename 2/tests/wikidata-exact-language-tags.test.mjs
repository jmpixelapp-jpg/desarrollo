import test from "node:test";
import assert from "node:assert/strict";
import { buildExactLanguageTagQuery } from "../scripts/acquire-wikidata-exact-language-tags.mjs";

test("Wikidata exact-tag query uses a literal BCP-47 string", () => {
  const query = buildExactLanguageTagQuery("pt-BR");
  assert.match(query, /LCASE\("pt-BR"\)/u);
  assert.doesNotMatch(query, /\[object Object\]/u);
});

test("Wikidata exact-tag query rejects objects and malformed values before network access", () => {
  assert.throws(() => buildExactLanguageTagQuery({ languageTag: "pt-BR" }), /tag BCP-47 literal/u);
  assert.throws(() => buildExactLanguageTagQuery("pt BR"), /tag BCP-47 literal/u);
  assert.throws(() => buildExactLanguageTagQuery(""), /tag BCP-47 literal/u);
});
