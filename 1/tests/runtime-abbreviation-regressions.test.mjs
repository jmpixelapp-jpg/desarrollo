import test from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGE_PUNCTUATION_POLICIES,
  processLanguageDocument
} from "../dist/index.js";

const samples = [
  {tag:"en", text:"The old brass compass rests beside a folded map."},
  {tag:"zh", text:"窗边的陶杯盛着半杯温茶。"},
  {tag:"es", text:"Una luciérnaga cruzó el patio después de la lluvia."},
  {tag:"fr", text:"Le carnet bleu garde les esquisses d’un vieux phare."},
  {tag:"de", text:"Zwischen den Tannen blieb ein schmaler Pfad sichtbar."},
  {tag:"ru", text:"В маленькой мастерской пахло деревом и свежей краской."},
  {tag:"ja", text:"古い時計は真夜中に三度だけ鳴った。"},
  {tag:"pt", text:"A janela aberta deixava entrar o cheiro das laranjeiras."},
  {tag:"it", text:"Sul tavolo riposava una conchiglia raccolta in estate."},
  {tag:"ar", text:"وضعت مريم المفتاح النحاسي قرب النافذة."},
  {tag:"ko", text:"작은 배는 안개 속에서 천천히 항구를 떠났다."},
  {tag:"nl", text:"De tuinman zette de lege potten onder het afdak."},
  {tag:"hi", text:"पुरानी डायरी के पन्नों पर नीले फूल बने थे।"},
  {tag:"bn", text:"বৃষ্টির পরে উঠোনে ছোট ছোট পায়ের ছাপ দেখা গেল।"},
  {tag:"ur", text:"کتاب کے درمیان ایک خشک پتا محفوظ تھا۔"},
  {tag:"tr", text:"Kıyıdaki fener her akşam aynı saatte yanardı."},
  {tag:"pl", text:"Na półce czekała drewniana szkatułka bez zamka."},
  {tag:"sv", text:"Den sista färjan lämnade ön före solnedgången."},
  {tag:"fa", text:"در حیاط کوچک، گلدانی کنار در باقی مانده بود."},
  {tag:"id", text:"Penjaga museum mencatat nomor pada setiap kotak."},
  {tag:"vi", text:"Chiếc đèn giấy treo trước hiên khẽ lay động."},
  {tag:"el", text:"Στο λιμάνι περίμενε ένα καράβι με λευκά πανιά."},
  {tag:"he", text:"המכתב האחרון נשאר סגור בתוך המגירה."},
  {tag:"uk", text:"На полиці стояла чашка з тріснутою ручкою."},
  {tag:"ro", text:"În sertar se afla o cheie învelită într-o pânză."},
  {tag:"cs", text:"Za mostem začínala cesta vedoucí k mlýnu."},
  {tag:"th", text:"บนชั้นไม้มีตะเกียงเก่าวางอยู่ข้างหนังสือ"},
  {tag:"da", text:"Fyrtårnet blinkede gennem regnen hele natten."},
  {tag:"no", text:"En liten fugl bygde rede under takskjegget."},
  {tag:"ta", text:"மழைக்குப் பிறகு தோட்டத்தில் புதிய இலைகள் முளைத்தன."}
];

const policies = new Map(LANGUAGE_PUNCTUATION_POLICIES.map(policy => [policy.baseLanguage, policy]));
const DICTIONARY_REQUIRED_WORD_BASES = new Set(["zh", "ja", "th", "vi"]);
function expectedDocumentStatus(tag) {
  return DICTIONARY_REQUIRED_WORD_BASES.has(String(tag).split("-")[0]) ? "partial" : "complete";
}

const samplesWithAbbreviations = samples.flatMap(sample => {
  const policy = policies.get(sample.tag);
  const abbreviation = policy?.abbreviations[0];
  return abbreviation ? [{...sample, policy, abbreviation}] : [];
});

test("the public runtime has explicit abbreviation fixtures for every base policy that declares them", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length, 30);
  assert.equal(samples.length, 30);
  assert.equal(samplesWithAbbreviations.length, 27);
});

for (const sample of samplesWithAbbreviations) {
  test("RUNTIME public document flow suppresses known abbreviation boundary: " + sample.tag, () => {
    const {policy, abbreviation} = sample;
    const terminal = policy.sentenceTerminators[0];
    const nativeContent = sample.text.replace(/[.!?؟۔॥।。！？…]+$/u, "");
    const prefix = "🧭 ";
    const firstBody = nativeContent + " " + abbreviation + ". " + nativeContent + terminal;
    const secondBody = nativeContent + terminal;
    const text = prefix + firstBody + " " + secondBody;

    const result = processLanguageDocument({
      projectId: "runtime-abbreviation-regressions",
      documentId: "abbreviation-" + sample.tag,
      revision: 1,
      fileName: "abbreviation.txt",
      bytes: new TextEncoder().encode(text),
      languageTag: sample.tag
    });

    assert.equal(result.status, expectedDocumentStatus(sample.tag), sample.tag + ": " +
      (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.language.baseLanguage, sample.tag);
    assert.equal(result.source.reconstructionExact, true);
    assert.equal(result.document.text, text);

    const analysis = result.punctuationProfiles[0].analysis;
    assert.equal(analysis.status, "complete", sample.tag + ": punctuation analysis");
    const abbreviationStart = text.indexOf(abbreviation, prefix.length + nativeContent.length + 1);
    assert.ok(abbreviationStart >= 0, sample.tag + ": abbreviation present in source");
    const abbreviationPeriodOffset = abbreviationStart + abbreviation.length;
    const abbreviationPeriod = analysis.signals.find(
      signal => signal.startUtf16 === abbreviationPeriodOffset
    );
    assert.ok(abbreviationPeriod, sample.tag + ": final abbreviation period is traced");
    assert.equal(abbreviationPeriod.kind, "pause-or-abbreviation", sample.tag);
    assert.equal(abbreviationPeriod.suppressionReason, "known-abbreviation", sample.tag);

    for (const signal of analysis.signals) {
      assert.equal(signal.text, text.slice(signal.startUtf16, signal.endUtf16),
        sample.tag + ": punctuation signal maps to original UTF-16 source");
    }

    const sentences = result.segmentation.sentence.segments;
    assert.equal(result.segmentation.sentence.status, "complete", sample.tag);
    assert.equal(sentences.length, 2, sample.tag + ": abbreviation is not a false sentence boundary");
    assert.ok(sentences[0].text.includes(abbreviation + ". "), sample.tag);
    assert.equal(sentences[1].text, secondBody, sample.tag + ": the next real sentence remains separate");
    assert.equal(sentences.map(sentence => sentence.text).join(""), text,
      sample.tag + ": exact reconstruction");
  });
}


test("RUNTIME public API suppresses a decomposed Unicode abbreviation without rewriting its source", () => {
  const prefix = "🧭 ";
  const body = "Consulte el nu\u0301m. 12 antes de continuar. Después se confirma.";
  const text = prefix + body;
  const result = processLanguageDocument({
    projectId: "runtime-abbreviation-nfc",
    documentId: "spanish-decomposed-abbreviation",
    revision: 1,
    fileName: "abbreviation-nfc.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "es"
  });

  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.source.reconstructionExact, true);
  assert.equal(result.document.text, text);

  const abbreviationStart = text.indexOf("nu\u0301m");
  const periodOffset = abbreviationStart + "nu\u0301m".length;
  const period = result.punctuationProfiles[0].analysis.signals.find(
    signal => signal.startUtf16 === periodOffset
  );
  assert.ok(period);
  assert.equal(period.kind, "pause-or-abbreviation");
  assert.equal(period.suppressionReason, "known-abbreviation");
  assert.equal(period.sentenceBoundaryCandidate, false);

  const sentences = result.segmentation.sentence.segments;
  assert.equal(result.segmentation.sentence.status, "complete");
  assert.equal(sentences.length, 2, "solo los dos finales de oración reales deben separar el texto");
  assert.ok(sentences[0].text.includes("nu\u0301m. 12"), "la abreviatura y su continuación permanecen juntas");
  assert.equal(sentences[1].text, "Después se confirma.");
  assert.equal(sentences.map(sentence => sentence.text).join(""), text);
  for (const signal of result.punctuationProfiles[0].analysis.signals) {
    assert.equal(signal.text, text.slice(signal.startUtf16, signal.endUtf16));
  }
});


test("RUNTIME public API preserves Hebrew geresh/gershayim abbreviations and sentence boundaries", () => {
  const prefix = "🧭 ";
  const body = "ד״ר כהן הגיע, ואז פגש את גב׳ לוי. היא חזרה הביתה.";
  const text = prefix + body;
  const result = processLanguageDocument({
    projectId: "runtime-hebrew-abbreviations",
    documentId: "hebrew-geresh-gershayim",
    revision: 1,
    fileName: "hebrew-abbreviations.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "he"
  });

  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.source.reconstructionExact, true);
  assert.equal(result.document.text, text);

  const analysis = result.punctuationProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  for (const marker of ["״", "׳"]) {
    const markerOffset = text.indexOf(marker);
    const signal = analysis.signals.find(item => item.startUtf16 === markerOffset);
    assert.ok(signal, "la marca se conserva en el inventario: " + marker);
    assert.equal(signal.text, marker);
    assert.equal(signal.kind, "pause-or-abbreviation");
    assert.equal(signal.suppressionReason, "known-abbreviation");
    assert.equal(signal.sentenceBoundaryCandidate, false);
  }

  const comma = analysis.signals.find(item => item.text === ",");
  assert.ok(comma);
  assert.equal(comma.kind, "clause-separator");
  const sentences = result.segmentation.sentence.segments;
  assert.equal(result.segmentation.sentence.status, "complete");
  assert.equal(sentences.length, 2);
  assert.equal(sentences.map(sentence => sentence.text).join(""), text);
  assert.equal(sentences[1].text, "היא חזרה הביתה.");
  for (const signal of analysis.signals) {
    assert.equal(signal.text, text.slice(signal.startUtf16, signal.endUtf16));
  }
});
