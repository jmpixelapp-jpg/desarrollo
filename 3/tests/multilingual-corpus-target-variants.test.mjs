import test from "node:test";
import assert from "node:assert/strict";
import { TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE, TARGET_CORPUS_VARIANT_TAG_COUNT, createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";
import { TARGET_CORPUS_LANGUAGES } from "../dist/multilingual-corpus-readiness.js";

test("el catálogo auditado cubre exactamente los 30 idiomas y 97 tags", () => {
  assert.deepEqual(Object.keys(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).sort(), [...TARGET_CORPUS_LANGUAGES].sort());
  assert.equal(TARGET_CORPUS_VARIANT_TAG_COUNT, 97);
  assert.equal(new Set(Object.values(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE).flat()).size, 97);
});

test("cada tag pertenece al idioma base de su clave", () => {
  for (const [language, tags] of Object.entries(TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE)) {
    assert.ok(tags.length > 0, language);
    for (const tag of tags) {
      const matchesBase = tag === language || tag.startsWith(language + "-");
      const matchesNorwegianStandard = language === "no" &&
        (tag === "nb" || tag.startsWith("nb-") || tag === "nn" || tag.startsWith("nn-"));
      assert.ok(matchesBase || matchesNorwegianStandard, tag);
    }
  }
});

test("el ámbito entregado al readiness es una copia serializable y no altera el catálogo", () => {
  const scope = createTargetCorpusVariantScope();
  assert.deepEqual(JSON.parse(JSON.stringify(scope)), TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE);
  assert.notEqual(scope.en, TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE.en);
  assert.ok(Object.isFrozen(scope));
  assert.ok(Object.isFrozen(scope.en));
});
