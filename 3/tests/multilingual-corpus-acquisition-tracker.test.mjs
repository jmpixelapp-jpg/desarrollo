import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createTargetCorpusVariantScope } from "../dist/multilingual-corpus-target-variants.js";
import { TARGET_CORPUS_LANGUAGES } from "../dist/multilingual-corpus-readiness.js";

const tracker = readFileSync(new URL("../docs/REGISTRO_OPERATIVO_97_VARIANTES_ADQUISICION_REAL.md", import.meta.url), "utf8");

function trackerRows() {
  const section = tracker.split("## Tablero de las 97 variantes")[1]?.split("## Estados permitidos")[0];
  assert.ok(section, "falta el tablero de adquisición");
  return [...section.matchAll(/^\| ([a-z]{2}) \| ([^|]+) \| `([^\`]+)` \| ([A-Z_]+) \| (\d+) \| (\d+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)]
    .map(match => ({
      language: match[1],
      tag: match[3],
      status: match[4],
      documents: Number(match[5]),
      creators: Number(match[6]),
      rights: match[7].trim(),
      privacy: match[8].trim(),
      file: match[9].trim()
    }));
}

test("el tablero de adquisición cubre exactamente los 97 tags de los 30 idiomas", () => {
  const rows = trackerRows();
  const catalog = createTargetCorpusVariantScope();
  assert.equal(rows.length, 97);
  assert.deepEqual([...new Set(rows.map(row => row.language))].sort(), [...TARGET_CORPUS_LANGUAGES].sort());
  for (const language of TARGET_CORPUS_LANGUAGES) {
    assert.deepEqual(
      rows.filter(row => row.language === language).map(row => row.tag),
      catalog[language],
      "variantes del tablero divergentes para " + language
    );
  }
});

test("el registro declara el umbral mínimo de 291 documentos sin contarlos como recibidos", () => {
  assert.match(tracker, /3 documentos originales distintos, 3 fuentes independientes, 2 titulares\/creadores, 2 géneros/);
  assert.match(tracker, /291 documentos mínimos/);
  assert.ok(trackerRows().every(row => row.documents === 0));
});

test("el tablero no eleva estados sin evidencia de recepción, creadores o derechos", () => {
  const rows = trackerRows();
  assert.ok(rows.every(row => row.status === "NOT_REQUESTED"));
  assert.ok(rows.every(row => row.documents === 0 && row.creators === 0));
  assert.ok(rows.every(row => row.rights === "No iniciado"));
  assert.ok(rows.every(row => row.privacy === "No revisada"));
  assert.ok(rows.every(row => row.file === "No recibido"));
});

test("la secuencia documental distingue brief preparado de contacto y recepción", () => {
  const section = tracker.split("## Estados permitidos")[1]?.split("## Tablero de las 97 variantes")[0];
  assert.ok(section);
  const states = ["NOT_REQUESTED", "BRIEF_READY", "CREATOR_IDENTIFIED", "COMMISSION_AGREED", "RIGHTS_REVIEWED", "RECEIVED_PRIVATE", "PRIVACY_REVIEWED", "STAGED_PENDING_REVIEW", "LINGUISTIC_REVIEW_APPROVED", "HASH_VERIFIED", "READY_OFFLINE"];
  let previous = -1;
  for (const state of states) {
    const index = section.indexOf(state);
    assert.ok(index > previous, "orden de estados incorrecto: " + state);
    previous = index;
  }
  assert.match(tracker, /NOT_REQUESTED.*No equivale a «brief enviado»/);
});
