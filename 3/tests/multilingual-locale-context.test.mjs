import test from "node:test";
import assert from "node:assert/strict";
import {
  parseMultilingualLocaleTag,
  resolveMultilingualLocaleContext
} from "../dist/multilingual-locale-context.js";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE } from "../dist/multilingual-corpus-target-variants.js";

test("canonicalizes language, script, region and variant casing", () => {
  const parsed = parseMultilingualLocaleTag("ZH-hans-cn");
  assert.equal(parsed?.canonicalTag, "zh-Hans-CN");
  assert.equal(parsed?.language, "zh");
  assert.equal(parsed?.script, "Hans");
  assert.equal(parsed?.region, "CN");
});

test("accepts explicit regional contexts without inventing linguistic rules", () => {
  for (const [language, localeTag] of [
    ["pt", "pt-BR"], ["pt", "pt-PT"], ["zh", "zh-Hans"], ["zh", "zh-Hant"],
    ["no", "no-NO"], ["no", "nb-NO"], ["no", "nn-NO"], ["en", "en-US"], ["en", "en-GB"]
  ]) {
    const result = resolveMultilingualLocaleContext({ language, localeTag });
    assert.equal(result.status, "valid");
    assert.equal(result.locale?.language, localeTag.split("-")[0]?.toLowerCase());
  }
});

test("does not silently accept a locale whose base language conflicts", () => {
  const result = resolveMultilingualLocaleContext({ language: "pt", localeTag: "es-MX" });
  assert.equal(result.status, "language-mismatch");
  assert.equal(result.locale, null);
});

test("abstains on malformed tags and unsupported extensions", () => {
  for (const localeTag of ["", "pt_BR", "zh-Hans-CN-u-nu-hanidec", "en-x-private", "pt-", " pt-BR"]) {
    assert.equal(resolveMultilingualLocaleContext({ language: "pt", localeTag }).status, "malformed");
  }
});

test("distinguishes absent locale from malformed or mismatched locale", () => {
  assert.equal(resolveMultilingualLocaleContext({ language: "fr" }).status, "absent");
  assert.equal(resolveMultilingualLocaleContext({ language: "und" }).status, "absent");
  assert.equal(resolveMultilingualLocaleContext({ language: "und", localeTag: "en-US" }).status, "language-mismatch");
});

test("retains variant subtags in canonical order", () => {
  const parsed = parseMultilingualLocaleTag("sl-rozaj-biske");
  assert.equal(parsed?.canonicalTag, "sl-rozaj-biske");
  assert.deepEqual(parsed?.variants, ["rozaj", "biske"]);
});

test("rejects unsupported empty, malformed, duplicate and overlong components", () => {
  for (const tag of ["", "-en", "en--US", "english-US", "en-ABCDE1234", "en-US-extra!", "sl-rozaj-ROZAJ"]) {
    assert.equal(parseMultilingualLocaleTag(tag), null);
  }
});

test("rejects runtime language codes outside the declared 30-language contract", () => {
  assert.throws(() => resolveMultilingualLocaleContext({ language: "xx", localeTag: "xx-XX" }), /código declarado/u);
});

test("accepts every explicitly declared target variant tag under its assigned base language", () => {
  let count = 0;
  for (const [language, tags] of Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)) {
    for (const localeTag of tags) {
      const result = resolveMultilingualLocaleContext({ language, localeTag });
      assert.equal(result.status, "valid", language + " / " + localeTag);
      assert.equal(result.locale?.canonicalTag, localeTag);
      count += 1;
    }
  }
  assert.equal(count, 97);
});
