import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL(
  "../data/own-language-packs/drafts/own-original-contrastive-focus-indirect-questions-60-v0.1.0.jsonl",
  import.meta.url
);

export const EXPECTED_CODES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

function assertSpan(sentence, span, fieldName) {
  if (span === null) return;
  assert.ok(span && typeof span.text === "string", `${fieldName}: span inválido`);
  assert.ok(Number.isInteger(span.startUtf16), `${fieldName}: startUtf16 inválido`);
  assert.ok(Number.isInteger(span.endUtf16), `${fieldName}: endUtf16 inválido`);
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 >= span.startUtf16, `${fieldName}: rango inválido`);
  assert.equal(
    sentence.slice(span.startUtf16, span.endUtf16),
    span.text,
    `${fieldName}: el span no coincide con la subcadena UTF-16`
  );
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string", "La entrada debe ser texto UTF-8");
  const lines = raw.split(/\r?\n/u).filter(line => line.length > 0);
  const rows = lines.map((line, index) => {
    try {
      return JSON.parse(line);
    } catch (error) {
      throw new Error(`JSONL inválido en línea ${index + 1}: ${error.message}`);
    }
  });

  assert.equal(rows.length, 60, "El lote debe contener exactamente 60 filas");
  const ids = rows.map(row => row.entryId);
  assert.equal(new Set(ids).size, 60, "Hay IDs duplicados");
  const codes = new Set(rows.map(row => row.languageCode));
  assert.deepEqual([...codes].sort(), [...EXPECTED_CODES].sort(), "La cobertura no coincide con los 30 idiomas base");

  const counts = new Map();
  const kinds = new Map();
  const sentences = new Set();
  const questionTypes = new Map();

  for (const row of rows) {
    assert.equal(row.schemaVersion, "0.1.0");
    assert.equal(row.family, "syntax");
    assert.equal(row.annotationStatus, "candidate");
    assert.equal(row.offsetUnit, "utf16");
    assert.equal(row.languageTag, row.languageCode);
    assert.equal(row.variantTag, row.languageCode);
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

    assert.ok(typeof row.sentence === "string" && row.sentence.length > 0);
    assert.ok(!sentences.has(row.sentence), "Hay oraciones duplicadas");
    sentences.add(row.sentence);
    assertSpan(row.sentence, row.sentenceSpan, "sentenceSpan");

    counts.set(row.languageCode, (counts.get(row.languageCode) ?? 0) + 1);
    kinds.set(row.sampleKind, (kinds.get(row.sampleKind) ?? 0) + 1);

    if (row.sampleKind === "contrastive-focus") {
      assert.ok(row.focus, "Falta anotación focus");
      assert.equal(row.focus.type, "contrastive");
      assertSpan(row.sentence, row.focus.focusedConstituent, "focusedConstituent");
      assertSpan(row.sentence, row.focus.contrastAlternative, "contrastAlternative");
      assert.ok(typeof row.focus.strategy === "string");
    } else if (row.sampleKind === "indirect-interrogative-clause") {
      assert.ok(row.indirectQuestion, "Falta anotación indirectQuestion");
      assert.ok(["content-question", "polar-question"].includes(row.indirectQuestion.type));
      assertSpan(row.sentence, row.indirectQuestion.reportingPredicate, "reportingPredicate");
      assertSpan(row.sentence, row.indirectQuestion.embeddedInterrogativeClause, "embeddedInterrogativeClause");
      assertSpan(row.sentence, row.indirectQuestion.interrogativeElement, "interrogativeElement");
      assert.ok(["wh-question", "polar-indirect-question"].includes(row.indirectQuestion.subtype));
      questionTypes.set(row.indirectQuestion.type, (questionTypes.get(row.indirectQuestion.type) ?? 0) + 1);
    } else {
      assert.fail(`Clase de muestra inesperada: ${row.sampleKind}`);
    }
  }

  for (const code of EXPECTED_CODES) {
    assert.equal(counts.get(code), 2, `El idioma ${code} debe tener dos filas`);
  }

  assert.equal(kinds.get("contrastive-focus"), 30);
  assert.equal(kinds.get("indirect-interrogative-clause"), 30);
  assert.equal(kinds.size, 2);
  assert.equal(questionTypes.get("content-question"), 23);
  assert.equal(questionTypes.get("polar-question"), 7);

  return {
    records: rows.length,
    languages: codes.size,
    contrastiveFocus: kinds.get("contrastive-focus"),
    indirectQuestions: kinds.get("indirect-interrogative-clause"),
    contentQuestions: questionTypes.get("content-question"),
    polarQuestions: questionTypes.get("polar-question"),
    uniqueIds: new Set(ids).size
  };
}

export async function verifyFile() {
  const raw = await readFile(DATA_URL, "utf8");
  return validateBatch(raw);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log(
      `OWN-BASE-CONTRASTIVE-FOCUS-INDIRECT-QUESTIONS-60: ${result.records} filas, ${result.languages}/30 idiomas, ${result.contrastiveFocus} foco contrastivo, ${result.indirectQuestions} interrogativas indirectas; válido.`
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
