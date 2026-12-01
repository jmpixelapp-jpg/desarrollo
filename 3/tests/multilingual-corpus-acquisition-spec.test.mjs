import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";
import { TARGET_CORPUS_LANGUAGES } from "../dist/multilingual-corpus-readiness.js";

const spec = readFileSync(new URL("../docs/ESPECIFICACION_CAPTURA_LINGUISTICA_97_VARIANTES.md", import.meta.url), "utf8");

test("la especificación de captura declara los 30 idiomas del catálogo", () => {
  const section = spec.split("## Matriz de captura y riesgos lingüísticos")[1]?.split("## Inventario exacto de tags")[0];
  assert.ok(section, "falta la matriz de captura");
  const codes = [...section.matchAll(/^\| ([a-z]{2}) \|/gm)].map(match => match[1]);
  assert.deepEqual(codes, [...TARGET_CORPUS_LANGUAGES]);
  assert.equal(codes.length, 30);
});

test("el inventario documental reproduce exactamente los 97 tags del catálogo", () => {
  const section = spec.split("## Inventario exacto de tags")[1]?.split("## Condiciones especiales")[0];
  assert.ok(section, "falta el inventario exacto");
  const rows = [...section.matchAll(/^\| ([a-z]{2}) \| (.+) \|$/gm)];
  const documented = Object.fromEntries(rows.map(([, language, tags]) => [language, tags.split(" · ").map(tag => tag.trim())]));
  const catalog = createTargetCorpusVariantScope();
  assert.deepEqual(Object.keys(documented).sort(), [...TARGET_CORPUS_LANGUAGES].sort());
  for (const language of TARGET_CORPUS_LANGUAGES) {
    assert.deepEqual(documented[language], catalog[language], "tags divergentes para " + language);
  }
  assert.equal(Object.values(documented).flat().length, 97);
});

test("las decisiones sensibles de variantes permanecen documentadas", () => {
  for (const term of ["fa-AF", "zh-Hans-CN", "ar-MA", "nb-NO", "nn-NO", "Nastaliq", "ISO 15924"]) {
    assert.ok(spec.includes(term), "falta requisito de captura: " + term);
  }
});
