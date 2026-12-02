import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL(
  "../data/own-language-packs/drafts/own-original-possession-existential-60-v0.1.0.jsonl",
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
  const lines = raw.split(/\r?\n/u).filter(Boolean);
  const rows = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error("JSONL inválido en línea " + (index + 1) + ": " + error.message); }
  });
  assert.equal(rows.length, 60, "El lote debe contener exactamente 60 filas");
  const ids = rows.map(row => row.entryId);
  assert.equal(new Set(ids).size, 60, "Hay IDs duplicados");
  const codes = new Set(rows.map(row => row.languageCode));
  assert.deepEqual([...codes].sort(), [...EXPECTED_CODES].sort(), "Cobertura distinta de los 30 idiomas");

  const perCode = new Map();
  const kinds = new Map();
  const sentences = new Set();
  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.batchId, "OWN-BASE-POSSESSION-EXISTENTIAL-60-2026-12-02");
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

    if (row.sampleKind === "possessive-predication") {
      assert.equal(row.family, "semantics-pragmatics");
      assert.equal(row.possessionRelation, "possessor-has-or-is-associated-with-possessed-entity");
      assert.ok(typeof row.possessionStrategy === "string" && row.possessionStrategy.length > 0);
      assertSpan(row.sentence, row.possessorSpan, "possessorSpan");
      assertSpan(row.sentence, row.possessedEntitySpan, "possessedEntitySpan");
      assertSpan(row.sentence, row.possessionMarkerSpan, "possessionMarkerSpan");
      assertSpan(row.sentence, row.possessionPredicateSpan, "possessionPredicateSpan");
    } else if (row.sampleKind === "existential-predication") {
      assert.equal(row.family, "syntax");
      assert.equal(row.existentialRelation, "introduces-presence-of-entity-in-temporal-locative-scene");
      assert.ok(typeof row.existentialStrategy === "string" && row.existentialStrategy.length > 0);
      assertSpan(row.sentence, row.temporalFrameSpan, "temporalFrameSpan");
      assertSpan(row.sentence, row.existentialMarkerSpan, "existentialMarkerSpan");
      assertSpan(row.sentence, row.existentialThemeSpan, "existentialThemeSpan");
      assertSpan(row.sentence, row.locationSpan, "locationSpan");
    } else {
      assert.fail("Clase inesperada: " + row.sampleKind);
    }
  }
  for (const code of EXPECTED_CODES) assert.equal(perCode.get(code), 2, "El idioma " + code + " debe tener dos filas");
  assert.equal(kinds.get("possessive-predication"), 30);
  assert.equal(kinds.get("existential-predication"), 30);
  assert.equal(kinds.size, 2);
  return {
    records: rows.length,
    languages: codes.size,
    possessivePredications: 30,
    existentialPredications: 30,
    uniqueIds: ids.length
  };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log(
      "OWN-BASE-POSSESSION-EXISTENTIAL-60: " + result.records + " filas, " +
      result.languages + "/30 idiomas, " + result.possessivePredications +
      " posesivas, " + result.existentialPredications + " existenciales; válido."
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}