import test from "node:test";
import assert from "node:assert/strict";
import {
  auditRuntimeOnExternalCorpus,
  RUNTIME_EXTERNAL_CORPUS_AUDIT_DICTIONARY_LANGUAGES,
  RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES
} from "../scripts/audit-runtime-on-external-corpus.mjs";

const samples = [
  ["en", "The brass compass rests beside a folded map."],
  ["zh", "窗边的陶杯盛着半杯温茶。"],
  ["es", "Una luciérnaga cruzó el patio después de la lluvia."],
  ["fr", "Le carnet bleu garde les esquisses d’un vieux phare."],
  ["de", "Zwischen den Tannen blieb ein schmaler Pfad sichtbar."],
  ["ru", "В маленькой мастерской пахло деревом и свежей краской."],
  ["ja", "古い時計は真夜中に三度だけ鳴った。"],
  ["pt", "A janela aberta deixava entrar o cheiro das laranjeiras."],
  ["it", "Sul tavolo riposava una conchiglia raccolta in estate."],
  ["ar", "وضعت مريم المفتاح النحاسي قرب النافذة."],
  ["ko", "작은 배는 안개 속에서 천천히 항구를 떠났다."],
  ["nl", "De tuinman zette de lege potten onder het afdak."],
  ["hi", "पुरानी डायरी के पन्नों पर नीले फूल बने थे।"],
  ["bn", "বৃষ্টির পরে উঠোনে ছোট ছোট পায়ের ছাপ দেখা গেল।"],
  ["ur", "کتاب کے درمیان ایک خشک پتا محفوظ تھا۔"],
  ["tr", "Kıyıdaki fener her akşam aynı saatte yanardı."],
  ["pl", "Na półce czekała drewniana szkatułka bez zamka."],
  ["sv", "Den sista färjan lämnade ön före solnedgången."],
  ["fa", "در حیاط کوچک، گلدانی کنار در باقی مانده بود."],
  ["id", "Penjaga museum mencatat nomor pada setiap kotak."],
  ["vi", "Chiếc đèn giấy treo trước hiên khẽ lay động."],
  ["el", "Στο λιμάνι περίμενε ένα καράβι με λευκά πανιά."],
  ["he", "המכתב האחרון נשאר סגור בתוך המגירה."],
  ["uk", "На полиці стояла чашка з тріснутою ручкою."],
  ["ro", "În sertar se afla o cheie învelită într-o pânză."],
  ["cs", "Za mostem začínala cesta vedoucí k mlýnu."],
  ["th", "บนชั้นไม้มีตะเกียงเก่าวางอยู่ข้างหนังสือ"],
  ["da", "Fyrtårnet blinkede gennem regnen hele natten."],
  ["no", "En liten fugl bygde rede under takskjegget."],
  ["ta", "மழைக்குப் பிறகு தோட்டத்தில் புதிய இலைகள் முளைத்தன."]
];

function fakeReader(records) {
  return async (_options, onRecord) => {
    for (const record of records) await onRecord(record);
    return Object.freeze({
      status: "consumed",
      recordCount: records.length,
      fileCount: 30,
      totalVerifiedBytes: 98765,
      manifestSha256: "a".repeat(64)
    });
  };
}

function record(languageBase, text, id) {
  return Object.freeze({
    languageBase,
    text,
    recordId: "fixture:" + languageBase + ":" + id
  });
}

test("audita el runtime público con muestras de 30 idiomas sin emitir texto de origen", async () => {
  assert.equal(samples.length, 30);
  const records = samples.flatMap(([languageBase, text]) => [
    record(languageBase, text, "first"),
    record(languageBase, text, "second")
  ]);
  const result = await auditRuntimeOnExternalCorpus({
    manifestPath: "/private-fixture/training.manifest.json",
    maxPerLanguage: 1
  }, {
    consumeExternalTrainingRecords: fakeReader(records)
  });

  assert.equal(result.status, "passed");
  assert.equal(result.operation, "audit-runtime-on-private-external-corpus");
  assert.equal(result.reader.status, "consumed");
  assert.equal(result.manifestRecordsRead, 60);
  assert.equal(result.totals.recordsSampled, 30);
  assert.equal(result.coverage.sampledLanguages, 30);
  assert.deepEqual(result.coverage.missingLanguages, []);
  assert.deepEqual(result.coverage.unexpectedPartialWordLanguages, []);
  assert.deepEqual(
    result.coverage.dictionaryLanguagesObserved,
    [...RUNTIME_EXTERNAL_CORPUS_AUDIT_DICTIONARY_LANGUAGES]
  );
  assert.deepEqual(
    result.languages.filter(item => item.wordPartial > 0).map(item => item.languageBase).sort(),
    [...RUNTIME_EXTERNAL_CORPUS_AUDIT_DICTIONARY_LANGUAGES].sort()
  );
  assert.equal(result.totals.rejectedDocuments, 0);
  assert.equal(result.totals.reconstructionFailures, 0);
  assert.equal(result.totals.nonProjectOwnedSegmentations, 0);
  assert.deepEqual(
    result.languages.map(item => item.languageBase),
    [...RUNTIME_EXTERNAL_CORPUS_AUDIT_EXPECTED_LANGUAGES]
  );
  assert.equal(result.privacy.rawTextsPersisted, false);
  assert.equal(result.privacy.rawTextsPrinted, false);

  const serialized = JSON.stringify(result);
  for (const [, text] of samples) assert.ok(!serialized.includes(text));
});

test("falla de forma explícita si el manifiesto no tiene muestras para todos los idiomas", async () => {
  const result = await auditRuntimeOnExternalCorpus({
    manifestPath: "/private-fixture/training.manifest.json",
    maxPerLanguage: 1
  }, {
    consumeExternalTrainingRecords: fakeReader([
      record("en", "A single verified sentence.", "only")
    ])
  });
  assert.equal(result.status, "failed");
  assert.equal(result.coverage.sampledLanguages, 1);
  assert.equal(result.coverage.missingLanguages.length, 29);
});

test("no acepta segmentaciones del host ni textos cuya reconstrucción no sea exacta", async () => {
  const result = await auditRuntimeOnExternalCorpus({
    manifestPath: "/private-fixture/training.manifest.json",
    maxPerLanguage: 1
  }, {
    consumeExternalTrainingRecords: fakeReader(
      samples.map(([languageBase, text]) => record(languageBase, text, "fixture"))
    ),
    processLanguageDocument: () => ({
      status: "complete",
      source: { reconstructionExact: false },
      document: { text: "different" },
      segmentation: {
        grapheme: { status: "complete", segmenter: "host" },
        word: { status: "complete", segmenter: "host" },
        sentence: { status: "complete", segmenter: "host" }
      }
    })
  });
  assert.equal(result.status, "failed");
  assert.equal(result.totals.reconstructionFailures, 30);
  assert.equal(result.totals.nonProjectOwnedSegmentations, 90);
});

test("solo cuenta el primer límite por idioma y no permite límites fuera del rango", async () => {
  await assert.rejects(
    auditRuntimeOnExternalCorpus({
      manifestPath: "/private-fixture/training.manifest.json",
      maxPerLanguage: 501
    }),
    error => error.code === "invalid-sample-limit"
  );
  const result = await auditRuntimeOnExternalCorpus({
    manifestPath: "/private-fixture/training.manifest.json",
    maxPerLanguage: 1
  }, {
    consumeExternalTrainingRecords: fakeReader([
      record("en", "A bounded sentence.", "one"),
      record("en", "A second bounded sentence.", "two")
    ])
  });
  assert.equal(result.languages.find(item => item.languageBase === "en").recordsSampled, 1);
  assert.equal(result.manifestRecordsRead, 2);
});
