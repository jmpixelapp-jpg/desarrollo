import test from "node:test";
import assert from "node:assert/strict";
import {
  selectBalancedBaseLanguageSamples,
  summarizeBalancedSamplesByLanguage
} from "../scripts/balanced-neural-sampling.mjs";

function makeCatalog() {
  const languages = Array.from({ length: 30 }, (_, index) =>
    "l" + String(index).padStart(2, "0"));
  const variants = new Map(languages.map((language, index) => [
    language,
    Array.from({ length: index < 7 ? 4 : 3 }, (_, variantIndex) =>
      language + (variantIndex === 0 ? "" : "-" + String.fromCharCode(65 + variantIndex)))
  ]));
  return { languages, variants };
}

test("DATA-30 gives each of 30 base languages the same sample budget across 97 exact tags", () => {
  const { languages, variants } = makeCatalog();
  assert.equal([...variants.values()].flat().length, 97);

  const localeSamples = new Map();
  for (const language of languages) {
    for (const locale of variants.get(language)) {
      const available = locale === language ? 40 : 8;
      // The source queues have already been interleaved before this selection.
      localeSamples.set(locale, Array.from({ length: available }, (_, index) => ({
        id: locale + "-" + index,
        locale,
        sourceId: index % 2 === 0 ? "project-original" : "licensed-external"
      })));
    }
  }

  const selected = selectBalancedBaseLanguageSamples(localeSamples, {
    maxSamples: 6000,
    perLocaleSampleLimit: 12
  });
  const byLanguage = summarizeBalancedSamplesByLanguage(selected, item => item.locale);
  const byLocale = new Map();
  for (const item of selected) byLocale.set(item.locale, (byLocale.get(item.locale) ?? 0) + 1);

  assert.equal(Object.keys(byLanguage).length, 30);
  assert.equal(Object.keys(byLocale).length, 97);
  assert.deepEqual([...new Set(Object.values(byLanguage))], [28]);
  assert.equal(selected.length, 840);
  assert.ok([...byLocale.values()].every(count => count > 0 && count <= 12));
  assert.equal(new Set(selected.map(item => item.id)).size, selected.length);
  assert.deepEqual(
    selected.map(item => item.id),
    selectBalancedBaseLanguageSamples(localeSamples, {
      maxSamples: 6000,
      perLocaleSampleLimit: 12
    }).map(item => item.id),
    "La selección debe ser determinista."
  );
});

test("DATA-30 caps all languages to the least-supported base language without repeating windows", () => {
  const localeSamples = new Map();
  for (let languageIndex = 0; languageIndex < 30; languageIndex += 1) {
    const language = "l" + String(languageIndex).padStart(2, "0");
    const baseCapacity = languageIndex === 29 ? 5 : 50;
    localeSamples.set(language + "/" + language, Array.from({ length: baseCapacity }, (_, index) => ({
      id: language + "-base-" + index, locale: language + "/" + language
    })));
    localeSamples.set(language + "/" + language + "-R", Array.from({ length: languageIndex === 29 ? 0 : 20 }, (_, index) => ({
      id: language + "-regional-" + index, locale: language + "/" + language + "-R"
    })));
  }

  const selected = selectBalancedBaseLanguageSamples(localeSamples, {
    maxSamples: 900,
    perLocaleSampleLimit: 10
  });
  const byLanguage = summarizeBalancedSamplesByLanguage(selected, item => item.locale);

  assert.equal(Object.keys(byLanguage).length, 30);
  assert.deepEqual([...new Set(Object.values(byLanguage))], [5]);
  assert.equal(selected.length, 150);
  assert.equal(new Set(selected.map(item => item.id)).size, selected.length);
  assert.equal(byLanguage.l29, 5);
});

test("DATA-30 rejects a locale with no unique samples instead of fabricating repeated windows", () => {
  const localeSamples = new Map([
    ["en/en", [{ id: "one" }]],
    ["ta/ta", []]
  ]);
  assert.throws(() => selectBalancedBaseLanguageSamples(localeSamples, {
    maxSamples: 100,
    perLocaleSampleLimit: 10
  }), /carece de ventanas únicas/u);
});
