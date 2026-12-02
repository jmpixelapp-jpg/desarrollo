import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL(
  "../data/own-language-packs/drafts/own-original-meronymy-material-composition-60-v0.1.0.jsonl",
  import.meta.url
);
export const EXPECTED_CODES = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar",
  "ko","nl","hi","bn","ur","tr","pl","sv","fa","id",
  "vi","el","he","uk","ro","cs","th","da","no","ta"
];

function assertSpan(sentence, span, field) {
  assert.ok(span && typeof span.text === "string", field + ": span inválido");
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), field + ": offsets inválidos");
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 >= span.startUtf16, field + ": rango inválido");
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, field + ": span UTF-16 distinto de la subcadena");
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string", "La entrada debe ser texto UTF-8");
  const lines = raw.split(/\\r?\\n/u).filter(Boolean);
  const rows = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("JSONL inválido en línea " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "El lote debe contener exactamente 60 filas");
  const ids = rows.map(row => row.entryId);
  assert.equal(new Set(ids).size, 60, "Hay IDs duplicados");
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...EXPECTED_CODES].sort(), "Cobertura distinta de los 30 idiomas");

  const perCode = new Map();
  const kinds = new Map();
  const sentences = new Set();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-MERONYMY-MATERIAL-COMPOSITION-60-2026-12-02");
    assert.equal(row.languageTag, row.languageCode);
    assert.equal(row.variantTag, row.languageCode);
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.offsetUnit, "utf16");
    assert.equal(row.packageIntegration, false);
    assert.equal(row.authorship?.status, "assistant-authored-original-draft");
    assert.equal(row.authorship?.writtenDirectlyInTargetLanguage, true);
    assert.equal(row.authorship?.translatedFrom, null);
    assert.equal(row.authorship?.externalTextCopied, false);
    assert.equal(row.sourcePolicy, "no-third-party-dataset-used");
    assert.equal(row.review?.nativeSpeakerStatus, "pending");
    assert.equal(row.review?.rightsStatus, "pending-human-review");
    assert.equal(row.review?.privacyStatus, "pending");
    assert.equal(row.review?.goldStatus, "not-gold");
    assert.equal(row.review?.empiricalCorpusStatus, "not-empirical-corpus");
    assert.ok(typeof row.languageName === "string" && row.languageName.length > 0);
    assert.ok(Array.isArray(row.scriptCodes) && row.scriptCodes.length > 0);
    assert.ok(row.direction === "ltr" || row.direction === "rtl");
    assert.ok(typeof row.sentence === "string" && row.sentence.length > 0);
    assert.ok(!sentences.has(row.sentence), "Oración duplicada");
    sentences.add(row.sentence);
    assertSpan(row.sentence, row.sentenceSpan, "sentenceSpan");

    perCode.set(row.languageCode, (perCode.get(row.languageCode) ?? 0) + 1);
    kinds.set(row.sampleKind, (kinds.get(row.sampleKind) ?? 0) + 1);

    if (row.sampleKind === "meronymic-part-whole-relation") {
      assert.equal(row.family, "semantics-pragmatics");
      assert.equal(row.semanticRelation, "structural-part-is-a-constituent-of-a-whole");
      assert.equal(row.meronymyType, "component-of-an-artifact");
      assert.ok(typeof row.markingStrategy === "string" && row.markingStrategy.length > 0);
      for (const field of ["partSpan", "wholeSpan", "relationMarkerSpan"]) assertSpan(row.sentence, row[field], field);
    } else if (row.sampleKind === "material-composition") {
      assert.equal(row.family, "semantics-pragmatics");
      assert.equal(row.semanticRelation, "artifact-is-constituted-from-source-material");
      assert.ok(typeof row.compositionStrategy === "string" && row.compositionStrategy.length > 0);
      for (const field of ["artifactSpan", "materialSpan", "compositionMarkerSpan"]) assertSpan(row.sentence, row[field], field);
    } else {
      assert.fail("Clase inesperada: " + row.sampleKind);
    }
  }
  for (const code of EXPECTED_CODES) assert.equal(perCode.get(code), 2, "El idioma " + code + " debe tener dos filas");
  assert.equal(kinds.get("meronymic-part-whole-relation"), 30);
  assert.equal(kinds.get("material-composition"), 30);
  assert.equal(kinds.size, 2);
  return {
    records: rows.length,
    languages: new Set(rows.map(row => row.languageCode)).size,
    meronymyExamples: 30,
    materialCompositionExamples: 30,
    uniqueIds: ids.length,
    uniqueSentences: sentences.size
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log(
      "OWN-BASE-MERONYMY-MATERIAL-COMPOSITION-60: " + result.records + " filas, " +
      result.languages + "/30 idiomas, " + result.meronymyExamples +
      " relaciones parte-todo, " + result.materialCompositionExamples + " de composición material; válido."
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
