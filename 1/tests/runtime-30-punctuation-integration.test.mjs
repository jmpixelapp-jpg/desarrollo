import test from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGE_CATALOG,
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

const catalogue = new Map(LANGUAGE_CATALOG.map(entry => [entry.tag, entry]));
const policies = new Map(LANGUAGE_PUNCTUATION_POLICIES.map(policy => [policy.baseLanguage, policy]));
const DICTIONARY_REQUIRED_WORD_BASES = new Set(["zh", "ja", "th", "vi"]);
function expectedDocumentStatus(tag) {
  return DICTIONARY_REQUIRED_WORD_BASES.has(String(tag).split("-")[0]) ? "partial" : "complete";
}

test("the runtime punctuation fixture covers exactly the 30 catalogued base languages", () => {
  assert.equal(samples.length, 30);
  assert.equal(new Set(samples.map(sample => sample.tag)).size, 30);
  assert.deepEqual(samples.map(sample => sample.tag), LANGUAGE_CATALOG.map(entry => entry.tag));
});

for (const sample of samples) {
  test("RUNTIME public punctuation signal and sentence path: " + sample.tag, () => {
    const entry = catalogue.get(sample.tag);
    const policy = policies.get(sample.tag);
    assert.ok(entry, sample.tag + ": catalog entry");
    assert.ok(policy, sample.tag + ": punctuation policy");
    const prefix = "🧭 ";
    const text = prefix + sample.text;

    const result = processLanguageDocument({
      projectId: "runtime-30-punctuation",
      documentId: "punctuation-" + sample.tag,
      revision: 1,
      fileName: "punctuation.txt",
      bytes: new TextEncoder().encode(text),
      languageTag: sample.tag
    });

    assert.equal(result.status, expectedDocumentStatus(sample.tag), sample.tag + ": " +
      (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.language.baseLanguage, sample.tag);
    assert.equal(result.source.reconstructionExact, true);
    assert.equal(result.document.text, text);

    const analysis = result.punctuationProfiles[0].analysis;
    assert.equal(analysis.status, "complete", sample.tag + ": punctuation profile");
    assert.equal(analysis.language.baseLanguage, sample.tag);
    assert.equal(analysis.regionalVariantRulesApplied, false);

    for (const signal of analysis.signals) {
      assert.equal(signal.text, text.slice(signal.startUtf16, signal.endUtf16),
        sample.tag + ": absolute UTF-16 punctuation span");
    }

    const lastCharacter = Array.from(sample.text).at(-1);
    assert.ok(lastCharacter, sample.tag + ": non-empty fixture");
    const finalCharacterIsTerminal =
      policy.sentenceTerminators.includes(lastCharacter) ||
      policy.questionMarks.includes(lastCharacter) ||
      policy.exclamationMarks.includes(lastCharacter);

    if (finalCharacterIsTerminal) {
      const startUtf16 = text.length - lastCharacter.length;
      const finalSignal = analysis.signals.find(signal =>
        signal.startUtf16 === startUtf16 && signal.endUtf16 === text.length
      );
      assert.ok(finalSignal, sample.tag + ": final punctuation is recognized");
      assert.ok(
        ["sentence-terminal", "question-mark", "exclamation-mark"].includes(finalSignal.kind),
        sample.tag + ": final signal has a terminal kind"
      );
    } else {
      assert.equal(sample.tag, "th", "only the Thai fixture intentionally has no terminal mark");
      assert.equal(
        analysis.signals.some(signal => signal.endUtf16 === text.length),
        false,
        "the final Thai letter is not invented as punctuation"
      );
    }

    const sentence = result.segmentation.sentence;
    assert.equal(sentence.status, "complete", sample.tag + ": sentence segmentation");
    assert.equal(sentence.segments.length, 1, sample.tag + ": one-sentence fixture");
    assert.equal(sentence.segments.map(piece => piece.text).join(""), text,
      sample.tag + ": exact sentence reconstruction");
    assert.equal(sentence.segments[0].startUtf16, 0);
    assert.equal(sentence.segments[0].endUtf16, text.length);
  });
}


test("RUNTIME-30 exposes paired-delimiter balance and block warnings for all 30 base languages", () => {
  for (const sample of samples) {
    const policy = policies.get(sample.tag);
    assert.ok(policy, sample.tag + ": punctuation policy");
    const opening = policy.openingDelimiters[0];
    const closing = policy.closingDelimiters[0];
    assert.ok(opening && closing, sample.tag + ": delimiter pair");

    const balancedText = opening + sample.text + closing;
    const balanced = processLanguageDocument({
      projectId: "runtime-30-delimiter-audit",
      documentId: "balanced-" + sample.tag,
      revision: 1,
      fileName: "balanced.txt",
      bytes: new TextEncoder().encode(balancedText),
      languageTag: sample.tag
    });
    assert.equal(balanced.status, expectedDocumentStatus(sample.tag), sample.tag);
    assert.equal(balanced.source.reconstructionExact, true, sample.tag);
    const balancedProfile = balanced.punctuationProfiles[0];
    assert.ok(balancedProfile, sample.tag + ": punctuation profile");
    assert.equal(balancedProfile.analysis.delimiterAudit.balanced, true,
      sample.tag + ": " + JSON.stringify(balancedProfile.analysis.delimiterAudit));
    assert.equal(balancedProfile.analysis.delimiterAudit.matchedPairCount, 1, sample.tag);
    assert.equal(balanced.warnings.includes("unbalanced-punctuation-delimiters:" + balancedProfile.nodeId), false,
      sample.tag + ": no warning for balanced pair");

    const unbalancedText = opening + sample.text;
    const unbalanced = processLanguageDocument({
      projectId: "runtime-30-delimiter-audit",
      documentId: "unbalanced-" + sample.tag,
      revision: 1,
      fileName: "unbalanced.txt",
      bytes: new TextEncoder().encode(unbalancedText),
      languageTag: sample.tag
    });
    assert.equal(unbalanced.status, expectedDocumentStatus(sample.tag), sample.tag);
    assert.equal(unbalanced.source.reconstructionExact, true, sample.tag);
    const unbalancedProfile = unbalanced.punctuationProfiles[0];
    assert.ok(unbalancedProfile, sample.tag + ": punctuation profile");
    assert.equal(unbalancedProfile.analysis.delimiterAudit.balanced, false, sample.tag);
    assert.equal(unbalancedProfile.analysis.delimiterAudit.unmatchedOpeningDelimiters.length, 1, sample.tag);
    assert.ok(unbalanced.warnings.includes("unbalanced-punctuation-delimiters:" + unbalancedProfile.nodeId),
      sample.tag + ": runtime block warning");

    const unmatchedClosingText = closing + sample.text;
    const unmatchedClosing = processLanguageDocument({
      projectId: "runtime-30-delimiter-audit",
      documentId: "unmatched-closing-" + sample.tag,
      revision: 1,
      fileName: "unmatched-closing.txt",
      bytes: new TextEncoder().encode(unmatchedClosingText),
      languageTag: sample.tag
    });
    assert.equal(unmatchedClosing.status, expectedDocumentStatus(sample.tag), sample.tag);
    assert.equal(unmatchedClosing.source.reconstructionExact, true, sample.tag);
    const closingProfile = unmatchedClosing.punctuationProfiles[0];
    assert.ok(closingProfile, sample.tag + ": punctuation profile for unmatched closer");
    assert.equal(closingProfile.analysis.delimiterAudit.balanced, false, sample.tag);
    assert.equal(closingProfile.analysis.delimiterAudit.unmatchedOpeningDelimiters.length, 0, sample.tag);
    assert.equal(closingProfile.analysis.delimiterAudit.unmatchedClosingDelimiters.length, 1, sample.tag);
    assert.equal(closingProfile.analysis.delimiterAudit.unmatchedClosingDelimiters[0].startUtf16, 0, sample.tag);
    assert.ok(unmatchedClosing.warnings.includes("unbalanced-punctuation-delimiters:" + closingProfile.nodeId),
      sample.tag + ": runtime reports unmatched closing delimiter");
  }
});
