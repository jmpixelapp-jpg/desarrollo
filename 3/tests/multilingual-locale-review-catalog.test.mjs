import test from "node:test";
import assert from "node:assert/strict";
import {
  MULTILINGUAL_LOCALE_REVIEW_CATALOG_VERSION,
  MULTILINGUAL_LOCALE_REVIEW_PROFILES,
  MULTILINGUAL_LOCALE_REVIEW_PROFILE_COUNT,
  assertMultilingualLocaleReviewCatalogIntegrity,
  getMultilingualLocaleReviewProfile,
  listMultilingualLocaleReviewProfiles
} from "../dist/multilingual-locale-review-catalog.js";

test("el catálogo cubre exactamente las 97 variantes target sin duplicados", () => {
  assert.equal(MULTILINGUAL_LOCALE_REVIEW_CATALOG_VERSION, "0.1.0");
  assert.equal(MULTILINGUAL_LOCALE_REVIEW_PROFILE_COUNT, 97);
  assert.equal(new Set(Object.keys(MULTILINGUAL_LOCALE_REVIEW_PROFILES)).size, 97);
  assertMultilingualLocaleReviewCatalogIntegrity();
});

test("cada uno de los 30 grupos tiene perfiles y conserva sus etiquetas exactas", () => {
  const languages = new Set(Object.values(MULTILINGUAL_LOCALE_REVIEW_PROFILES).map(profile => profile.corpusLanguage));
  assert.equal(languages.size, 30);
  for (const language of languages) {
    assert.ok(listMultilingualLocaleReviewProfiles(language).length > 0, language);
  }
});

test("distingue tags con script explícito sin inferirlo desde la región", () => {
  const hans = getMultilingualLocaleReviewProfile("zh-Hans-CN");
  const hant = getMultilingualLocaleReviewProfile("zh-Hant-TW");
  const regionalOnly = getMultilingualLocaleReviewProfile("zh-CN");
  assert.equal(hans?.scriptSubtag, "Hans");
  assert.equal(hans?.regionSubtag, "CN");
  assert.equal(hant?.scriptSubtag, "Hant");
  assert.equal(hant?.regionSubtag, "TW");
  assert.equal(regionalOnly?.scriptSubtag, null);
  assert.equal(regionalOnly?.regionSubtag, "CN");
});

test("mantiene nb y nn como subtags lingüísticos diferenciados dentro del grupo no", () => {
  const bokmal = getMultilingualLocaleReviewProfile("nb-NO");
  const nynorsk = getMultilingualLocaleReviewProfile("nn-NO");
  assert.equal(bokmal?.corpusLanguage, "no");
  assert.equal(bokmal?.languageSubtag, "nb");
  assert.equal(bokmal?.scopeKind, "language-alias");
  assert.equal(nynorsk?.languageSubtag, "nn");
  assert.equal(nynorsk?.scopeKind, "language-alias");
});

test("todos los perfiles permanecen en borrador y exigen revisión humana independiente", () => {
  for (const profile of Object.values(MULTILINGUAL_LOCALE_REVIEW_PROFILES)) {
    assert.equal(profile.status, "draft-unreviewed", profile.variantTag);
    assert.equal(profile.regionalNormsApproved, false, profile.variantTag);
    assert.equal(profile.requiredIndependentReviewers, 2, profile.variantTag);
    assert.equal(profile.requiresDistinctAdjudicator, true, profile.variantTag);
    assert.ok(profile.notes.length >= 3, profile.variantTag);
  }
});

test("rechaza consultas de variantes fuera del catálogo sin normalizar aliases", () => {
  assert.equal(getMultilingualLocaleReviewProfile("es-CL"), null);
  assert.equal(getMultilingualLocaleReviewProfile("ES-MX"), null);
  assert.equal(getMultilingualLocaleReviewProfile(""), null);
});

test("el catálogo y sus perfiles son inmutables", () => {
  assert.ok(Object.isFrozen(MULTILINGUAL_LOCALE_REVIEW_PROFILES));
  assert.ok(Object.isFrozen(getMultilingualLocaleReviewProfile("ar-EG")));
  assert.ok(Object.isFrozen(getMultilingualLocaleReviewProfile("ar-EG")?.notes));
});
