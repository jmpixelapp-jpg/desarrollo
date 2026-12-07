import test from "node:test";
import assert from "node:assert/strict";
import {
  assessSourceLanguageVariant,
  resolveSourceLanguageVariantProfile,
  SOURCE_LANGUAGE_VARIANT_ACQUISITION_VERSION,
  SOURCE_LANGUAGE_VARIANT_MIN_DISTINCT_CONTRAST_PAIRS
} from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const SIMPLIFIED = "汉语书车门学习体国爱爱情时空电子脑话读写见听开关长万为这个们来";
const TRADITIONAL = "漢語書車門學習體國愛愛情時空電子腦話讀寫見聽開關長萬為這個們來";

test("resuelve cada uno de los 97 tags y separa reglas regionales implementadas de fallback", async () => {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  assert.equal(catalog.baseLanguageCount, 30);
  assert.equal(catalog.targetVariantCount, 97);

  let count = 0;
  let scriptSpecificCount = 0;
  let fallbackCount = 0;
  for (const target of catalog.targets) {
    const profile = resolveSourceLanguageVariantProfile(target.baseLanguage, target.languageTag);
    assert.equal(profile.version, SOURCE_LANGUAGE_VARIANT_ACQUISITION_VERSION);
    assert.equal(profile.baseLanguage, target.baseLanguage);
    assert.equal(profile.languageTag, target.languageTag);
    if (profile.ruleCoverage === "project-authored-script-specific-rules") {
      scriptSpecificCount += 1;
      const sample = profile.expectedChineseOrthography === "simplified" ? SIMPLIFIED : TRADITIONAL;
      const result = assessSourceLanguageVariant(target.baseLanguage, target.languageTag, sample);
      assert.equal(result.status, "consistent", target.languageTag);
      assert.ok(result.matchingMarkerCount > 0, target.languageTag);
    } else {
      fallbackCount += 1;
      assert.equal(profile.ruleCoverage, "base-language-rules-only");
      assert.equal(profile.regionalRulesStatus, "not-yet-profiled");
    }
    count += 1;
  }
  assert.equal(count, 97);
  assert.equal(scriptSpecificCount, 8);
  assert.equal(fallbackCount, 89);
});

test("distingue las variantes chinas con script explícito y las señales regionales del catálogo", () => {
  const cases = [
    ["zh", "zh-Hans", "simplified"],
    ["zh", "zh-Hant", "traditional"],
    ["zh", "zh-Hans-CN", "simplified"],
    ["zh", "zh-Hant-TW", "traditional"],
    ["zh", "zh-Hant-HK", "traditional"],
    ["zh", "zh-CN", "simplified"],
    ["zh", "zh-TW", "traditional"],
    ["zh", "zh-HK", "traditional"]
  ];
  for (const [base, tag, expected] of cases) {
    const profile = resolveSourceLanguageVariantProfile(base, tag);
    assert.equal(profile.expectedChineseOrthography, expected, tag);
    assert.equal(profile.ruleSetId, "zh-hans-hant-contrast-set-v1", tag);
  }
});

test("detecta una muestra compatible con simplificado sin alterar los caracteres", () => {
  const result = assessSourceLanguageVariant("zh", "zh-CN", SIMPLIFIED);
  assert.equal(result.status, "consistent");
  assert.equal(result.observedChineseOrthography, "simplified");
  assert.equal(result.matchingMarkerCount, result.observedMarkerCount);
  assert.equal(result.contraryMarkerCount, 0);
  assert.equal(SIMPLIFIED, "汉语书车门学习体国爱爱情时空电子脑话读写见听开关长万为这个们来");
});

test("detecta incompatibilidad entre señales tradicionales y el tag simplificado", () => {
  const result = assessSourceLanguageVariant("zh", "zh-Hans-CN", TRADITIONAL);
  assert.equal(result.status, "mismatch");
  assert.equal(result.observedChineseOrthography, "traditional");
  assert.equal(result.matchingMarkerCount, 0);
  assert.ok(result.contraryMarkerCount > 0);
});

test("declara evidencia mixta cuando el mismo texto contiene señales de ambos sistemas", () => {
  const result = assessSourceLanguageVariant("zh", "zh-CN", "汉語");
  assert.equal(result.status, "mixed");
  assert.equal(result.observedChineseOrthography, "mixed");
  assert.equal(result.mixedEvidence, true);
  assert.equal(result.matchingMarkerCount, 1);
  assert.equal(result.contraryMarkerCount, 1);
});

test("no afirma una variante cuando el texto no contiene caracteres discriminantes", () => {
  const result = assessSourceLanguageVariant("zh", "zh-TW", "你好世界");
  assert.equal(result.status, "unverifiable");
  assert.equal(result.observedChineseOrthography, "none");
  assert.equal(result.observedMarkerCount, 0);
});

test("exige dos pares ortográficos distintos antes de clasificar una variante china", () => {
  assert.equal(SOURCE_LANGUAGE_VARIANT_MIN_DISTINCT_CONTRAST_PAIRS, 2);
  for (const text of ["汉", "汉汉汉汉", "漢", "漢漢漢", "汉漢"]) {
    const result = assessSourceLanguageVariant("zh", "zh-Hans-CN", text);
    assert.equal(result.distinctContrastPairCount, 1, text);
    assert.equal(result.status, "unverifiable", text);
  }

  const repeatedOnePair = assessSourceLanguageVariant("zh", "zh-Hans-CN", "汉".repeat(40));
  assert.equal(repeatedOnePair.observedMarkerCount, 40);
  assert.equal(repeatedOnePair.distinctContrastPairCount, 1);
  assert.equal(repeatedOnePair.status, "unverifiable");

  const twoDifferentPairs = assessSourceLanguageVariant("zh", "zh-Hans-CN", "汉语");
  assert.equal(twoDifferentPairs.distinctContrastPairCount, 2);
  assert.equal(twoDifferentPairs.status, "consistent");

  const twoDifferentPairsMixed = assessSourceLanguageVariant("zh", "zh-Hans-CN", "汉語");
  assert.equal(twoDifferentPairsMixed.distinctContrastPairCount, 2);
  assert.equal(twoDifferentPairsMixed.status, "mixed");
});
test("no inventa reglas regionales para las otras lenguas ni para aliases noruegos", () => {
  const english = resolveSourceLanguageVariantProfile("en", "en-GB");
  assert.equal(english.variantKind, "region");
  assert.equal(english.ruleCoverage, "base-language-rules-only");
  assert.equal(assessSourceLanguageVariant("en", "en-GB", "colour").status, "not-profiled");

  const bokmal = resolveSourceLanguageVariantProfile("no", "nb-NO");
  assert.equal(bokmal.variantKind, "language-alias-and-region");
  assert.equal(bokmal.primaryLanguageSubtag, "nb");
  assert.equal(bokmal.regionSubtag, "NO");
  assert.equal(bokmal.ruleCoverage, "base-language-rules-only");
  assert.match(bokmal.warning, /alias de idioma/);

  const nynorsk = resolveSourceLanguageVariantProfile("no", "nn");
  assert.equal(nynorsk.variantKind, "language-alias");
  assert.equal(nynorsk.primaryLanguageSubtag, "nn");
});

test("rechaza tags malformados o que pertenecen a otro idioma base", () => {
  assert.throws(() => resolveSourceLanguageVariantProfile("es", "fr-CA"), /no pertenece/);
  assert.throws(() => resolveSourceLanguageVariantProfile("es", "es--MX"), /BCP 47/);
  assert.throws(() => resolveSourceLanguageVariantProfile("es", " es-MX"), /BCP 47/);
  assert.throws(() => assessSourceLanguageVariant("es", "es-MX", null), /cadena/);
});
