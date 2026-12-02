import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL(
  "../data/own-language-packs/drafts/own-original-reportative-evidence-discourse-self-repair-60-v0.1.0.jsonl",
  import.meta.url
);
export const EXPECTED_CODES = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar",
  "ko","nl","hi","bn","ur","tr","pl","sv","fa","id",
  "vi","el","he","uk","ro","cs","th","da","no","ta"
];

function assertSpan(sentence, span, name) {
  assert.ok(span && typeof span.text === "string", `${name}: span inválido`);
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), `${name}: offsets inválidos`);
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 >= span.startUtf16, `${name}: rango inválido`);
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, `${name}: el span no coincide con la subcadena UTF-16`);
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string");
  const lines = raw.split(/\r?\n/u).filter(Boolean);
  const rows = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error(`JSONL inválido en línea ${index + 1}: ${error.message}`); }
  });
  assert.equal(rows.length, 60, "El lote debe contener 60 filas");
  const ids = rows.map(r => r.entryId);
  assert.equal(new Set(ids).size, 60, "Hay IDs duplicados");
  const codes = new Set(rows.map(r => r.languageCode));
  assert.deepEqual([...codes].sort(), [...EXPECTED_CODES].sort(), "Cobertura distinta de 30 idiomas");
  const perCode = new Map(), kinds = new Map(), sentences = new Set();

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
    assert.ok(!sentences.has(row.sentence), "Oración duplicada");
    sentences.add(row.sentence);
    assertSpan(row.sentence, row.sentenceSpan, "sentenceSpan");
    perCode.set(row.languageCode, (perCode.get(row.languageCode) ?? 0) + 1);
    kinds.set(row.sampleKind, (kinds.get(row.sampleKind) ?? 0) + 1);

    if (row.sampleKind === "reportative-evidential-source") {
      assert.ok(row.evidentiality);
      assert.equal(row.evidentiality.type, "reportative");
      assert.equal(row.evidentiality.sourceKind, "document-record");
      assertSpan(row.sentence, row.evidentiality.evidenceSource, "evidenceSource");
      assertSpan(row.sentence, row.evidentiality.reportativeMarker, "reportativeMarker");
      assertSpan(row.sentence, row.evidentiality.reportedProposition, "reportedProposition");
    } else if (row.sampleKind === "discourse-self-repair-echo-correction") {
      assert.ok(row.discourseRepair);
      assert.equal(row.discourseRepair.type, "self-repair");
      assertSpan(row.sentence, row.discourseRepair.initialExpression, "initialExpression");
      assertSpan(row.sentence, row.discourseRepair.correctionMarker, "correctionMarker");
      assertSpan(row.sentence, row.discourseRepair.correctedExpression, "correctedExpression");
    } else {
      assert.fail(`Clase inesperada: ${row.sampleKind}`);
    }
  }
  for (const code of EXPECTED_CODES) assert.equal(perCode.get(code), 2, `El idioma ${code} debe tener dos filas`);
  assert.equal(kinds.get("reportative-evidential-source"), 30);
  assert.equal(kinds.get("discourse-self-repair-echo-correction"), 30);
  assert.equal(kinds.size, 2);
  return { records: rows.length, languages: codes.size, reportativeEvidence: 30, discourseSelfRepair: 30, uniqueIds: ids.length };
}

export async function verifyFile() {
  return validateBatch(await readFile(DATA_URL, "utf8"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyFile();
    console.log(`OWN-BASE-REPORTATIVE-EVIDENCE-DISCOURSE-SELF-REPAIR-60: ${result.records} filas, ${result.languages}/30 idiomas; válido.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
