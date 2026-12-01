import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";
import { TARGET_CORPUS_LANGUAGES } from "../dist/multilingual-corpus-readiness.js";

const plan = readFileSync(new URL("../docs/PLAN_OPERATIVO_ADQUISICION_CORPUS_PROPIO_30_IDIOMAS.md", import.meta.url), "utf8");

function rows() {
  const section = plan.split("## 6. Matriz de recepción por idioma")[1]?.split("## 7. Flujo de trabajo")[0];
  assert.ok(section, "falta la matriz de recepción");
  return [...section.matchAll(/^\| ([a-z]{2}) \| ([^|]+) \| (\d+) \| ([A-Z_]+) \| ([^|]+) \| 0\/(\d+) \| 0\/2 \|/gm)]
    .map(match => ({
      language: match[1],
      variants: Number(match[3]),
      brief: match[4],
      sourcesAndOwners: match[5].trim(),
      minimumDocuments: Number(match[6])
    }));
}

test("el plan calcula el mínimo de documentos por cada una de las 97 variantes", () => {
  const scope = createTargetCorpusVariantScope();
  const inventory = rows();
  assert.equal(inventory.length, 30);
  assert.deepEqual(inventory.map(row => row.language), [...TARGET_CORPUS_LANGUAGES]);
  let totalVariants = 0;
  let totalDocuments = 0;
  for (const row of inventory) {
    const variantCount = scope[row.language].length;
    assert.equal(row.variants, variantCount, "número de variantes incorrecto para " + row.language);
    assert.equal(row.minimumDocuments, variantCount * 3, "mínimo de documentos incorrecto para " + row.language);
    assert.equal(row.brief, "NOT_REQUESTED");
    assert.equal(row.sourcesAndOwners, "0/3 fuentes; 0/2 titulares");
    totalVariants += row.variants;
    totalDocuments += row.minimumDocuments;
  }
  assert.equal(totalVariants, 97);
  assert.equal(totalDocuments, 291);
});

test("el plan exige tres fuentes, dos titulares y dos géneros por variante", () => {
  assert.match(plan, /al menos \*\*3 fuentes independientes\*\*/);
  assert.match(plan, /al menos \*\*2 titulares\/creadores distintos\*\*/);
  assert.match(plan, /al menos \*\*2 géneros o registros\*\*/);
  assert.match(plan, /development/);
  assert.match(plan, /validation/);
  assert.match(plan, /test/);
});

test("el plan distingue metas mínimas de datos realmente recibidos", () => {
  const inventory = rows();
  assert.ok(inventory.every(row => row.brief === "NOT_REQUESTED"));
  assert.match(plan, /0\/97 variantes/);
  assert.match(plan, /0\/291 documentos mínimos/);
  assert.match(plan, /Los contadores de la matriz son metas mínimas, no datos recibidos/);
});
