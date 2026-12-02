import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

export const DATA_URL = new URL(
  "../data/own-language-packs/drafts/own-original-testimonial-observation-metalinguistic-reformulation-60-v0.1.0.jsonl",
  import.meta.url
);
export const EXPECTED_CODES = [
  "en","zh","es","fr","de","ru","ja","pt","it","ar",
  "ko","nl","hi","bn","ur","tr","pl","sv","fa","id",
  "vi","el","he","uk","ro","cs","th","da","no","ta"
];

function assertSpan(sentence, span, field) {
  assert.ok(span && typeof span.text === "string", `${field}: span inválido`);
  assert.ok(Number.isInteger(span.startUtf16) && Number.isInteger(span.endUtf16), `${field}: offsets inválidos`);
  assert.ok(span.startUtf16 >= 0 && span.endUtf16 >= span.startUtf16, `${field}: rango inválido`);
  assert.equal(sentence.slice(span.startUtf16, span.endUtf16), span.text, `${field}: span distinto de la subcadena UTF-16`);
}

export function validateBatch(raw) {
  assert.equal(typeof raw, "string", "La entrada debe ser texto");
  const lines = raw.split(/\r?\n/u).filter(Boolean);
  const rows = lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch (error) { throw new Error(`JSONL inválido en línea ${index + 1}: ${error.message}`); }
  });
  assert.equal(rows.length, 60, "El lote debe tener 60 filas");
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

    if (row.sampleKind === "testimonial-observational-witness") {
      assert.ok(row.evidentiality, "Falta evidentiality");
      assert.equal(row.evidentiality.type, "testimonial-observational");
      assert.equal(row.evidentiality.sensoryModality, "auditory");
      assert.equal(row.evidentiality.evidenceAccess, "direct-personal-perception");
      assertSpan(row.sentence, row.evidentiality.witness, "witness");
      assertSpan(row.sentence, row.evidentiality.witnessRole, "witnessRole");
      assertSpan(row.sentence, row.evidentiality.perceptionPredicate, "perceptionPredicate");
      assertSpan(row.sentence, row.evidentiality.observedEvent, "observedEvent");
    } else if (row.sampleKind === "metalinguistic-reformulation") {
      assert.ok(row.discourseRepair, "Falta discourseRepair");
      assert.equal(row.discourseRepair.type, "metalinguistic-reformulation");
      assert.equal(row.discourseRepair.repairStrategy, "replace-imprecise-lexical-label");
      assert.equal(row.discourseRepair.relation, "lexical-precision");
      assertSpan(row.sentence, row.discourseRepair.initialTerm, "initialTerm");
      assertSpan(row.sentence, row.discourseRepair.metalinguisticMarker, "metalinguisticMarker");
      assertSpan(row.sentence, row.discourseRepair.correctedTerm, "correctedTerm");
    } else {
      assert.fail(`Clase de muestra inesperada: ${row.sampleKind}`);
    }
  }
  for (const code of EXPECTED_CODES) assert.equal(perCode.get(code), 2, `El idioma ${code} debe tener dos filas`);
  assert.equal(kinds.get("testimonial-observational-witness"), 30);
  assert.equal(kinds.get("metalinguistic-reformulation"), 30);
  assert.equal(kinds.size, 2);
  return {
    records: rows.length,
    languages: codes.size,
    testimonialObservation: kinds.get("testimonial-observational-witness"),
    metalinguisticReformulation: kinds.get("metalinguistic-reformulation"),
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
      `OWN-BASE-TESTIMONIAL-OBSERVATION-METALINGUISTIC-60: ${result.records} filas, ${result.languages}/30 idiomas, ${result.testimonialObservation} observaciones, ${result.metalinguisticReformulation} reformulaciones; válido.`
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
