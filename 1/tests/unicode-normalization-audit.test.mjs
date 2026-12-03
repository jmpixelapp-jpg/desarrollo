import test from "node:test";
import assert from "node:assert/strict";
import { findHostNormalizationReferences } from "../scripts/audit-project-unicode-normalization.mjs";

test("el auditor ignora referencias a normalización dentro de comentarios y literales", () => {
  const source = [
    "/** text.normalize('NFC') and String.prototype.normalize are documentation only. */",
    "// text.toLocaleLowerCase('tr')",
    "const message = \"text.normalize('NFC')\";",
    "const template = `String.prototype.normalize('NFD')`;"
  ].join("\n");

  assert.deepEqual(findHostNormalizationReferences(source, "fixture.ts"), []);
});

test("el auditor detecta métodos de normalización ejecutables en notación de punto e indexada", () => {
  const source = [
    "const first = text.normalize('NFC');",
    "const second = text['normalize']('NFD');",
    "const third = value.toLocaleLowerCase('tr');",
    "const fourth = value['toLocaleLowerCase']('tr');"
  ].join("\n");

  const matches = findHostNormalizationReferences(source, "fixture.ts");
  assert.deepEqual(matches.map(match => match.line), [1, 2, 3, 4]);
  assert.deepEqual(matches.map(match => match.text), [
    "text.normalize",
    "text['normalize']",
    "value.toLocaleLowerCase",
    "value['toLocaleLowerCase']"
  ]);
});

test("el auditor exige texto fuente de tipo cadena", () => {
  assert.throws(() => findHostNormalizationReferences(null), TypeError);
});
