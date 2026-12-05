import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  addCharacterNgramRecord,
  createCharacterNgramAccumulator,
  finalizeCharacterNgramModel
} from "../scripts/train-character-ngram-profiles.mjs";
import {
  LANGUAGE_CATALOG,
  LANGUAGE_PUNCTUATION_POLICIES,
  processLanguageDocument,
  processLanguageDocumentBatch,
  MAX_LANGUAGE_DOCUMENT_RUNTIME_BATCH_DOCUMENTS
} from "../dist/index.js";
import { segmentExtendedGraphemes } from "../dist/unicode-grapheme-segmentation.js";

const samples = [
  {tag:"en", text:"The old brass compass rests beside a folded map.", scripts:["Latn"], direction:"ltr"},
  {tag:"zh", text:"窗边的陶杯盛着半杯温茶。", scripts:["Hani"], direction:"ltr"},
  {tag:"es", text:"Una luciérnaga cruzó el patio después de la lluvia.", scripts:["Latn"], direction:"ltr"},
  {tag:"fr", text:"Le carnet bleu garde les esquisses d’un vieux phare.", scripts:["Latn"], direction:"ltr"},
  {tag:"de", text:"Zwischen den Tannen blieb ein schmaler Pfad sichtbar.", scripts:["Latn"], direction:"ltr"},
  {tag:"ru", text:"В маленькой мастерской пахло деревом и свежей краской.", scripts:["Cyrl"], direction:"ltr"},
  {tag:"ja", text:"古い時計は真夜中に三度だけ鳴った。", scripts:["Hani","Hira"], direction:"ltr"},
  {tag:"pt", text:"A janela aberta deixava entrar o cheiro das laranjeiras.", scripts:["Latn"], direction:"ltr"},
  {tag:"it", text:"Sul tavolo riposava una conchiglia raccolta in estate.", scripts:["Latn"], direction:"ltr"},
  {tag:"ar", text:"وضعت مريم المفتاح النحاسي قرب النافذة.", scripts:["Arab"], direction:"rtl"},
  {tag:"ko", text:"작은 배는 안개 속에서 천천히 항구를 떠났다.", scripts:["Hang"], direction:"ltr"},
  {tag:"nl", text:"De tuinman zette de lege potten onder het afdak.", scripts:["Latn"], direction:"ltr"},
  {tag:"hi", text:"पुरानी डायरी के पन्नों पर नीले फूल बने थे।", scripts:["Deva"], direction:"ltr"},
  {tag:"bn", text:"বৃষ্টির পরে উঠোনে ছোট ছোট পায়ের ছাপ দেখা গেল।", scripts:["Beng"], direction:"ltr"},
  {tag:"ur", text:"کتاب کے درمیان ایک خشک پتا محفوظ تھا۔", scripts:["Arab"], direction:"rtl"},
  {tag:"tr", text:"Kıyıdaki fener her akşam aynı saatte yanardı.", scripts:["Latn"], direction:"ltr"},
  {tag:"pl", text:"Na półce czekała drewniana szkatułka bez zamka.", scripts:["Latn"], direction:"ltr"},
  {tag:"sv", text:"Den sista färjan lämnade ön före solnedgången.", scripts:["Latn"], direction:"ltr"},
  {tag:"fa", text:"در حیاط کوچک، گلدانی کنار در باقی مانده بود.", scripts:["Arab"], direction:"rtl"},
  {tag:"id", text:"Penjaga museum mencatat nomor pada setiap kotak.", scripts:["Latn"], direction:"ltr"},
  {tag:"vi", text:"Chiếc đèn giấy treo trước hiên khẽ lay động.", scripts:["Latn"], direction:"ltr"},
  {tag:"el", text:"Στο λιμάνι περίμενε ένα καράβι με λευκά πανιά.", scripts:["Grek"], direction:"ltr"},
  {tag:"he", text:"המכתב האחרון נשאר סגור בתוך המגירה.", scripts:["Hebr"], direction:"rtl"},
  {tag:"uk", text:"На полиці стояла чашка з тріснутою ручкою.", scripts:["Cyrl"], direction:"ltr"},
  {tag:"ro", text:"În sertar se afla o cheie învelită într-o pânză.", scripts:["Latn"], direction:"ltr"},
  {tag:"cs", text:"Za mostem začínala cesta vedoucí k mlýnu.", scripts:["Latn"], direction:"ltr"},
  {tag:"th", text:"บนชั้นไม้มีตะเกียงเก่าวางอยู่ข้างหนังสือ", scripts:["Thai"], direction:"ltr"},
  {tag:"da", text:"Fyrtårnet blinkede gennem regnen hele natten.", scripts:["Latn"], direction:"ltr"},
  {tag:"no", text:"En liten fugl bygde rede under takskjegget.", scripts:["Latn"], direction:"ltr"},
  {tag:"ta", text:"மழைக்குப் பிறகு தோட்டத்தில் புதிய இலைகள் முளைத்தன.", scripts:["Taml"], direction:"ltr"}
];

function run(sample, overrides = {}) {
  return processLanguageDocument({
    projectId:"runtime-document-tests",
    documentId:"document-" + sample.tag,
    revision:1,
    fileName:sample.fileName ?? "sample.txt",
    bytes:new TextEncoder().encode(sample.text),
    languageTag:sample.tag,
    ...overrides
  });
}

function makeFullCoverageCharacterNgramProfile() {
  const accumulator = createCharacterNgramAccumulator();
  for (const sample of samples) {
    addCharacterNgramRecord(accumulator, {
      languageBase: sample.tag,
      sourceLanguageCode: "eng",
      text: sample.text,
      source: "synthetic-contract-fixture",
      license: "CC0 1.0"
    });
  }
  const profile = finalizeCharacterNgramModel(accumulator, {
    alpha: 0.1,
    manifestSha256: "c".repeat(64)
  });
  const profileJson = JSON.stringify(profile, null, 2) + "\n";
  const profileSha256 = createHash("sha256").update(profileJson, "utf8").digest("hex");
  return { profileJson, profileSha256 };
}

const FULL_CHARACTER_NGRAM_PROFILE = makeFullCoverageCharacterNgramProfile();

const DICTIONARY_REQUIRED_WORD_BASES = new Set(["zh", "ja", "th", "vi"]);
function expectedDocumentStatus(...tags) {
  return tags.some(tag => DICTIONARY_REQUIRED_WORD_BASES.has(String(tag).split("-")[0]))
    ? "partial"
    : "complete";
}
function expectedSegmentationStatus(granularity, ...tags) {
  return granularity === "word" ? expectedDocumentStatus(...tags) : "complete";
}

for (const sample of samples) {
  test("RUNTIME-30 public document processor: " + sample.tag, () => {
    const result = run(sample);
    assert.equal(result.status,expectedDocumentStatus(sample.tag),sample.tag + ": " + (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.operation,"process-language-document");
    assert.equal(result.language.requestedTag,sample.tag);
    assert.equal(result.language.canonicalTag,sample.tag);
    assert.equal(result.language.baseLanguage,sample.tag);
    assert.equal(result.language.declaration,"caller-explicit");
    assert.equal(result.language.detection,"not-performed");
    assert.equal(result.source.reconstructionExact,true);
    assert.equal(result.document.text,sample.text);
    assert.equal(result.document.integrity.reconstructionExact,true);

    assert.equal(result.scriptProfiles.length,1,sample.tag + ": script profile count");
    assert.deepEqual(
      result.scriptProfiles[0].observedScripts,
      sample.scripts,
      sample.tag + ": script evidence"
    );
    assert.equal(result.scriptProfiles[0].compatibility,"compatible",sample.tag + ": script compatibility");
    assert.equal(result.scriptProfiles[0].profile.status,"complete");
    assert.equal(result.scriptProfiles[0].profile.direction.flow,sample.direction);
    assert.equal(result.languageEvidenceProfiles.length,1,sample.tag + ": language evidence profiles");
    const languageEvidence = result.languageEvidenceProfiles[0].evidence;
    assert.equal(languageEvidence.status,"complete",sample.tag + ": language evidence scan");
    assert.equal(languageEvidence.language.tag,"und",sample.tag + ": evidence never assigns language");
    assert.ok(languageEvidence.candidates.some(candidate => candidate.baseLanguage === sample.tag),
      sample.tag + ": declared language remains among reviewable candidates");
    assert.equal(result.languageEvidenceProfiles[0].selection.language.tag,"und",
      sample.tag + ": provisional selection never assigns language");
    assert.ok(
      result.languageEvidenceProfiles[0].selection.status === "candidate" ||
      result.languageEvidenceProfiles[0].selection.status === "abstained",
      sample.tag + ": candidate selection or explicit abstention"
    );
    assert.equal(result.languageEvidenceProfiles[0].startUtf16,0);
    assert.equal(result.languageEvidenceProfiles[0].endUtf16,sample.text.length);
    for (const candidate of languageEvidence.candidates) {
      for (const span of candidate.evidence) {
        assert.equal(sample.text.slice(span.startUtf16,span.endUtf16),span.text,
          sample.tag + ": language evidence source span");
      }
    }
    assert.equal(result.punctuationProfiles.length,1,sample.tag + ": punctuation profiles");
    assert.equal(result.punctuationProfiles[0].analysis.status,"complete",sample.tag + ": punctuation analysis");
    assert.equal(result.punctuationProfiles[0].analysis.language.baseLanguage,sample.tag);
    for (const signal of result.punctuationProfiles[0].analysis.signals) {
      assert.equal(sample.text.slice(signal.startUtf16,signal.endUtf16),signal.text,
        sample.tag + ": punctuation UTF-16 span");
    }

    for (const granularity of ["grapheme","word","sentence"]) {
      const segmentation = result.segmentation[granularity];
      assert.equal(segmentation.status,expectedSegmentationStatus(granularity,sample.tag),sample.tag + ": " + granularity);
      assert.equal(segmentation.coverage.terminalTextBlocks,1);
      assert.equal(segmentation.coverage.processedBlocks,1);
      assert.equal(segmentation.coverage.omittedBlocks,0);
      assert.equal(segmentation.coverage.uncoveredTextUnitsUtf16,0);
      assert.equal(segmentation.coverage.structuralCoverageComplete,true);
      assert.equal(segmentation.segments.map(piece=>piece.text).join(""),sample.text,
        sample.tag + ": exact reconstruction " + granularity);
      let expectedStart=0;
      for (const piece of segmentation.segments) {
        assert.equal(piece.startUtf16,expectedStart,sample.tag + ": contiguous " + granularity);
        assert.equal(piece.endUtf16,piece.startUtf16+piece.text.length);
        assert.equal(piece.text,sample.text.slice(piece.startUtf16,piece.endUtf16));
        expectedStart=piece.endUtf16;
        assert.equal(piece.languageTag,granularity==="grapheme"?"und":sample.tag);
      }
      assert.equal(expectedStart,sample.text.length);
      if (granularity!=="grapheme") {
        assert.equal(segmentation.blocks[0].locales.length,1);
        assert.equal(segmentation.blocks[0].locales[0].resolution,"exact");
        assert.equal(segmentation.blocks[0].locales[0].resolvedTag,sample.tag);
      }
    }
    const documentWordBlock = result.segmentation.word.blocks[0];
    assert.ok(documentWordBlock.lexicalCoverage, sample.tag + ": lexical coverage reaches the document runtime");
    assert.equal(documentWordBlock.lexicalCoverage.byLocale.length, 1, sample.tag);
    assert.equal(documentWordBlock.lexicalCoverage.byLocale[0].languageTag, sample.tag);
    if (DICTIONARY_REQUIRED_WORD_BASES.has(sample.tag)) {
      assert.equal(documentWordBlock.lexicalCoverage.strategy, "no-approved-lexicon", sample.tag);
      assert.equal(documentWordBlock.lexicalCoverage.status, "unclassified", sample.tag);
      assert.equal(documentWordBlock.lexicalCoverage.wordCandidateCount, 0, sample.tag);
      assert.ok(documentWordBlock.lexicalCoverage.unclassifiedLexicalRunCount > 0, sample.tag);
    } else {
      assert.equal(documentWordBlock.lexicalCoverage.strategy, "orthographic-candidate", sample.tag);
      assert.equal(documentWordBlock.lexicalCoverage.status, "candidate-only", sample.tag);
      assert.ok(documentWordBlock.lexicalCoverage.wordCandidateCount > 0, sample.tag);
      assert.equal(documentWordBlock.lexicalCoverage.unclassifiedLexicalRunCount, 0, sample.tag);
    }

    assert.equal(result.capabilities.sourceReading,"implemented");
    assert.equal(result.capabilities.graphemeSegmentation,"project-owned-uax29-unicode-18.0.0");
    assert.equal(result.capabilities.wordSegmentation,"project-owned-whitespace-or-reviewed-lexicon-with-explicit-partial-for-zh-ja-th-vi");
    assert.equal(result.capabilities.sentenceSegmentation,"project-owned-punctuation-candidate-boundaries");
    assert.equal(result.capabilities.pairedDelimiterAudit,"implemented-policy-declared-pairs");
    assert.equal(result.capabilities.languageSpecificWordRules,"not-implemented");
    assert.equal(result.capabilities.automaticLanguageDetection,"not-implemented");
    assert.equal(result.capabilities.interpretationReconciliation,
      "same-sentence-six-layer-evidence-ledger-with-exact-source-spans-recomputed-contextual-pragmatic-decisions-and-semantic-role-morphology-provenance");
  });
}


test("RUNTIME-30: conserva separadores numéricos regionales en la API pública", () => {
  const cases = [
    {tag:"en", text:"Value 1,234.56.", decimal:".", grouping:","},
    {tag:"es", text:"Valor 1.234,56.", decimal:",", grouping:"."},
    {tag:"de", text:"Betrag 1.234,56.", decimal:",", grouping:"."},
    {tag:"fr", text:"Montant 1 234,56.", decimal:",", grouping:" "},
    {tag:"ar", text:"القيمة ١٬٢٣٤٫٥٦.", decimal:"٫", grouping:"٬"},
    {tag:"ur", text:"رقم ۱٬۲۳۴٫۵۶۔", decimal:"٫", grouping:"٬"},
    {tag:"zh", text:"数值１，２３４．５６。", decimal:"．", grouping:"，"}
  ];
  for (const sample of cases) {
    const result = run(sample);
    assert.equal(result.status,expectedDocumentStatus(sample.tag),sample.tag);
    const signals = result.punctuationProfiles[0].analysis.signals;
    assert.ok(signals.some(signal => signal.kind==="decimal-separator" && signal.text===sample.decimal),sample.tag);
    assert.ok(signals.some(signal => signal.kind==="numeric-group-separator" && signal.text===sample.grouping),sample.tag);
    assert.ok(signals.every(signal =>
      sample.text.slice(signal.startUtf16,signal.endUtf16)===signal.text
    ),sample.tag + ": UTF-16 offsets");
    assert.equal(result.source.reconstructionExact,true,sample.tag);
  }
});


test("RUNTIME-30 public pipeline classifies signed native-script amounts end to end", () => {
  const cases = [
    {
      tag: "ta",
      text: "மொத்தம் −௧,௨௩௪.௫௬% நிறைவு.",
      numeric: "−௧,௨௩௪.௫௬%",
      decimal: ".",
      grouping: ","
    },
    {
      tag: "ur",
      text: "رقم ₨−۱۲٬۳۴۵٫۶۷٪ مکمل۔",
      numeric: "₨−۱۲٬۳۴۵٫۶۷٪",
      decimal: "٫",
      grouping: "٬"
    },
    {
      tag: "ar",
      text: "الإجمالي −١٬٢٣٤٫٥٦؉ تم.",
      numeric: "−١٬٢٣٤٫٥٦؉",
      decimal: "٫",
      grouping: "٬"
    },
    {
      tag: "en",
      text: "Total -$1,234.56 now.",
      numeric: "-$1,234.56",
      decimal: ".",
      grouping: ","
    },
    {
      tag: "fr",
      text: "Montant 1 234,56 € total.",
      numeric: "1 234,56 €",
      decimal: ",",
      grouping: " "
    },
    {
      tag: "hi",
      text: "कुल ₹ −१२,३४५.६७% पूरा।",
      numeric: "₹ −१२,३४५.६७%",
      decimal: ".",
      grouping: ","
    },
    {
      tag: "fr",
      text: "Montant € 1 234,56 total.",
      numeric: "€ 1 234,56",
      decimal: ",",
      grouping: " "
    }
  ];

  for (const sample of cases) {
    const result = run(sample);
    assert.equal(result.status, expectedDocumentStatus(sample.tag), sample.tag + ": " + (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.source.reconstructionExact, true, sample.tag);
    assert.equal(result.document.text, sample.text, sample.tag);

    const numericTokens = result.segmentation.word.segments.filter(piece => piece.kind === "number");
    assert.deepEqual(numericTokens.map(piece => piece.text), [sample.numeric], sample.tag + ": one whole amount token");
    assert.equal(numericTokens[0].startUtf16, sample.text.indexOf(sample.numeric), sample.tag + ": absolute numeric start");
    assert.equal(numericTokens[0].endUtf16, sample.text.indexOf(sample.numeric) + sample.numeric.length,
      sample.tag + ": absolute numeric end");
    assert.equal(sample.text.slice(numericTokens[0].startUtf16, numericTokens[0].endUtf16), sample.numeric,
      sample.tag + ": numeric source slice");

    const signals = result.punctuationProfiles[0].analysis.signals;
    assert.ok(signals.some(signal => signal.kind === "decimal-separator" && signal.text === sample.decimal),
      sample.tag + ": decimal signal");
    assert.ok(signals.some(signal => signal.kind === "numeric-group-separator" && signal.text === sample.grouping),
      sample.tag + ": grouping signal");
    assert.ok(signals.filter(signal => signal.kind === "sentence-terminal").length >= 1,
      sample.tag + ": sentence terminator remains visible");
    for (const signal of signals) {
      assert.equal(sample.text.slice(signal.startUtf16, signal.endUtf16), signal.text,
        sample.tag + ": absolute punctuation source slice");
    }
  }
});


test("RUNTIME-30 public pipeline applies regional number separators for all six explicit candidates", () => {
  const cases = [
    { tag: "de-CH", base: "de", text: "Betrag 1'234.56 CHF bleibt.", decimal: ".", grouping: "'" },
    { tag: "de-AT", base: "de", text: "Betrag 1\u00a0234,56 € bleibt.", decimal: ",", grouping: "\u00a0" },
    { tag: "es-419", base: "es", text: "Total 1,234.56 dólares queda.", decimal: ".", grouping: "," },
    { tag: "fr-CA", base: "fr", text: "Total 1\u00a0234,56 $ reste.", decimal: ",", grouping: "\u00a0" },
    { tag: "it-CH", base: "it", text: "Importo 1'234.56 CHF resta.", decimal: ".", grouping: "'" },
    { tag: "pt-PT", base: "pt", text: "Total 1\u00a0234,56 € permanece.", decimal: ",", grouping: "\u00a0" }
  ];

  for (const sample of cases) {
    const result = run(sample);
    assert.equal(result.status, expectedDocumentStatus(sample.tag), sample.tag);
    assert.equal(result.language.requestedTag, sample.tag);
    assert.equal(result.language.baseLanguage, sample.base);
    assert.equal(result.source.reconstructionExact, true, sample.tag);
    assert.equal(result.document.text, sample.text, sample.tag);

    const punctuation = result.punctuationProfiles[0].analysis;
    assert.equal(punctuation.status, "complete", sample.tag);
    assert.equal(punctuation.localePolicyScope, "variant-specific-candidate", sample.tag);
    assert.equal(punctuation.regionalVariantRulesApplied, true, sample.tag);
    const decimal = punctuation.signals.find(signal => signal.kind === "decimal-separator");
    const grouping = punctuation.signals.find(signal => signal.kind === "numeric-group-separator");
    assert.ok(decimal, sample.tag + ": decimal signal");
    assert.ok(grouping, sample.tag + ": grouping signal");
    assert.equal(decimal.text, sample.decimal, sample.tag);
    assert.equal(grouping.text, sample.grouping, sample.tag);
    assert.equal(decimal.sentenceBoundaryCandidate, false, sample.tag);
    assert.equal(grouping.sentenceBoundaryCandidate, false, sample.tag);
    for (const signal of punctuation.signals) {
      assert.equal(sample.text.slice(signal.startUtf16, signal.endUtf16), signal.text,
        sample.tag + ": exact absolute source offsets");
    }
  }
});

test("RUNTIME-30 variant tags report inherited or variant-specific candidate punctuation rules", () => {
  for (const sample of [
    { tag: "de-CH", base: "de", text: "Betrag 1.234,56." },
    { tag: "fr-CA", base: "fr", text: "Montant 1 234,56." },
    { tag: "es-MX", base: "es", text: "Total 1.234,56." },
    { tag: "en-GB", base: "en", text: "Value 1,234.56." },
    { tag: "pt-BR", base: "pt", text: "Valor 1.234,56." },
    { tag: "zh-Hant", base: "zh", text: "金額１，２３４．５６。" }
  ]) {
    const result = run(sample);
    assert.equal(result.status, expectedDocumentStatus(sample.tag), sample.tag);
    const punctuation = result.punctuationProfiles[0].analysis;
    assert.equal(punctuation.language.requestedTag, sample.tag);
    assert.equal(punctuation.language.baseLanguage, sample.base);
    assert.equal(punctuation.language.isVariant, true);
    const hasVariantCandidate = ["de-CH", "fr-CA"].includes(sample.tag);
    assert.equal(punctuation.localePolicyScope,
      hasVariantCandidate ? "variant-specific-candidate" : "base-language-inherited");
    assert.equal(punctuation.regionalVariantRulesApplied, hasVariantCandidate);
    assert.equal(result.document.text, sample.text);
    assert.equal(result.source.reconstructionExact, true);
  }
});

test("RUNTIME-30 catalog order and public runtime cover precisely all 30 base languages", () => {
  assert.equal(samples.length,30);
  assert.deepEqual(samples.map(s=>s.tag),LANGUAGE_CATALOG.map(item=>item.tag));
  assert.equal(new Set(samples.map(s=>s.tag)).size,30);
});

test("RUNTIME-30 public document processor resolves all 97 catalogued locale tags", () => {
  const targets = LANGUAGE_CATALOG.flatMap(entry =>
    [entry.tag, ...entry.variants].map(tag => ({ entry, tag }))
  );
  assert.equal(targets.length, 97);
  assert.equal(new Set(targets.map(item => item.tag.toLowerCase())).size, 97);

  for (const { entry, tag } of targets) {
    const sample = samples.find(item => item.tag === entry.tag);
    assert.ok(sample, entry.tag + ": base-language fixture");

    const result = run({ ...sample, tag });
    assert.equal(
      result.status,
      expectedDocumentStatus(tag),
      tag + ": " + (result.error?.message ?? result.warnings?.join("; "))
    );
    assert.equal(result.operation, "process-language-document", tag + ": public operation");
    assert.equal(result.language.requestedTag, tag, tag + ": requested locale");
    assert.equal(result.language.canonicalTag, tag, tag + ": canonical locale");
    assert.equal(result.language.baseLanguage, entry.tag, tag + ": base language");
    assert.equal(result.language.isVariant, tag !== entry.tag, tag + ": variant flag");
    assert.equal(result.language.declaration, "caller-explicit", tag + ": explicit declaration");
    assert.equal(result.language.detection, "not-performed", tag + ": no guessed language");
    assert.equal(result.source.reconstructionExact, true, tag + ": source reconstruction");
    assert.equal(result.document.integrity.reconstructionExact, true, tag + ": canonical reconstruction");
    assert.equal(result.document.text, sample.text, tag + ": source text preserved");
    assert.equal(result.language.blockLanguages.length, 1, tag + ": declared block count");
    assert.equal(result.language.blockLanguages[0].canonicalTag, tag, tag + ": block locale");

    for (const granularity of ["grapheme", "word", "sentence"]) {
      const segmentation = result.segmentation[granularity];
      assert.equal(
        segmentation.status,
        expectedSegmentationStatus(granularity, tag),
        tag + ": " + granularity + " status"
      );
      assert.equal(segmentation.coverage.uncoveredTextUnitsUtf16, 0, tag + ": " + granularity + " gap-free");
      assert.equal(segmentation.coverage.omittedBlocks, 0, tag + ": " + granularity + " no omitted blocks");
      assert.equal(
        segmentation.segments.map(part => part.text).join(""),
        sample.text,
        tag + ": " + granularity + " exact reconstruction"
      );
    }
  }
});

test("rejects missing, ambiguous and unsupported locale tags instead of guessing", () => {
  const base={projectId:"p",documentId:"d",revision:1,fileName:"sample.txt",bytes:new TextEncoder().encode("Hello.")};
  for (const languageTag of [undefined,"und","mul","en-XX","x-private","i-klingon"]) {
    const result=processLanguageDocument({...base,...(languageTag===undefined?{}:{languageTag})});
    assert.equal(result.status,"rejected",String(languageTag));
    assert.equal(result.source,null);
  }
});

test("rejects unsupported formats, invalid UTF-8 and invalid input limits", () => {
  const base={projectId:"p",documentId:"d",revision:1,languageTag:"en"};
  const unsupported=processLanguageDocument({...base,fileName:"book.pdf",bytes:new TextEncoder().encode("PDF")});
  assert.equal(unsupported.status,"rejected");
  assert.equal(unsupported.error.stage,"reader");

  const malformed=processLanguageDocument({...base,fileName:"book.txt",bytes:new Uint8Array([0xc3,0x28])});
  assert.equal(malformed.status,"rejected");
  assert.equal(malformed.error.stage,"reader");

  const limits=processLanguageDocument({...base,fileName:"book.txt",bytes:new TextEncoder().encode("Hello"),limits:{maxTextUnits:0}});
  assert.equal(limits.status,"rejected");
  assert.equal(limits.error.stage,"input");
});

test("preserves absolute UTF-16 offsets through astral symbols and combining marks", () => {
  const text="A cafe\u0301 🦊 waits. Then it leaves.";
  const result=processLanguageDocument({
    projectId:"p",documentId:"unicode",revision:9,fileName:"unicode.txt",
    bytes:new TextEncoder().encode(text),languageTag:"en"
  });
  assert.equal(result.status,"complete");
  for (const granularity of ["grapheme","word","sentence"]) {
    const segments=result.segmentation[granularity].segments;
    assert.equal(segments.map(x=>x.text).join(""),text);
    for (const segment of segments) {
      assert.equal(segment.text,text.slice(segment.startUtf16,segment.endUtf16));
    }
  }
  const fox=result.segmentation.grapheme.segments.find(x=>x.text==="🦊");
  assert.ok(fox);
  assert.equal(fox.endUtf16-fox.startUtf16,2);
});

test("reports mixed-script evidence without overwriting the declared language", () => {
  const text="Hello مرحبا.";
  const result=processLanguageDocument({
    projectId:"p",documentId:"mixed",revision:1,fileName:"mixed.txt",
    bytes:new TextEncoder().encode(text),languageTag:"en"
  });
  assert.equal(result.status,"complete");
  assert.equal(result.language.canonicalTag,"en");
  assert.equal(result.scriptProfiles[0].compatibility,"mixed-or-unexpected-script");
  assert.deepEqual(result.scriptProfiles[0].observedScripts,["Latn","Arab"]);
  assert.ok(result.warnings.some(x=>x.includes("mixed-or-unexpected-script")));
});

test("processes structured Markdown blocks with a canonical document and block-level evidence", () => {
  const text="# Chapter\n\nFirst paragraph.\n\n- One item.\n- Second item.\n";
  const result=processLanguageDocument({
    projectId:"p",documentId:"markdown",revision:2,fileName:"book.md",
    bytes:new TextEncoder().encode(text),languageTag:"en"
  });
  assert.equal(result.status,"complete");
  assert.equal(result.source.sourceFormat,"md");
  assert.equal(result.document.text,text);
  assert.ok(result.scriptProfiles.length>=4);
  for (const granularity of ["grapheme","word","sentence"]) {
    assert.equal(result.segmentation[granularity].status,"complete");
    assert.equal(result.segmentation[granularity].coverage.uncoveredTextUnitsUtf16,0);
    assert.ok(result.segmentation[granularity].coverage.excludedSeparators>0);
  }
});

test("accepts exact regional tags without replacing them with a base-language fallback", () => {
  const result=processLanguageDocument({
    projectId:"p",documentId:"region",revision:1,fileName:"region.txt",
    bytes:new TextEncoder().encode("A neighbourhood library opens at nine."),
    languageTag:"en-GB"
  });
  assert.equal(result.status,"complete");
  assert.equal(result.language.requestedTag,"en-GB");
  assert.equal(result.language.canonicalTag,"en-GB");
  assert.equal(result.segmentation.word.blocks[0].locales[0].resolution,"exact");
  assert.equal(result.segmentation.sentence.blocks[0].locales[0].resolvedTag,"en-GB");
});


test("RUNTIME-30 public document processor executes all 97 catalogued tags without silent locale fallback", () => {
  const targets = LANGUAGE_CATALOG.flatMap(entry =>
    [entry.tag, ...entry.variants].map(tag => ({ baseLanguage: entry.tag, tag }))
  );
  assert.equal(LANGUAGE_CATALOG.length, 30);
  assert.equal(targets.length, 97);
  assert.equal(new Set(targets.map(item => item.tag.toLowerCase())).size, 97);

  for (const entry of LANGUAGE_CATALOG) {
    const sample = samples.find(item => item.tag === entry.tag);
    assert.ok(sample, entry.tag + ": base-language sample");

    for (const tag of [entry.tag, ...entry.variants]) {
      const isVariant = tag !== entry.tag;
      const graphemeAudit = segmentExtendedGraphemes(sample.text, sample.text.length);
      assert.ok(graphemeAudit, tag + ": lexicon fixture graphemes");
      const lemma = ["zh", "ja", "th"].includes(entry.tag)
        ? sample.text.slice(0, graphemeAudit.boundariesUtf16[1])
        : sample.text.trim().split(/\s+/u)[0];
      assert.ok(lemma, tag + ": reviewed lexicon fixture lemma");
      const lexicon = approvedLexiconEntry({
        languageTag: entry.tag,
        variantTag: tag,
        lemma,
        id: tag + "-variant-reviewed-lexicon"
      });
      const result = run(sample, {
        documentId: "runtime-variant-" + tag,
        languageTag: tag,
        approvedLexiconEntries: [lexicon]
      });

      assert.equal(result.status, "complete", tag + ": " + (result.error?.message ?? result.warnings?.join("; ")));
      assert.equal(result.language.requestedTag, tag);
      assert.equal(result.language.canonicalTag, tag);
      assert.equal(result.language.baseLanguage, entry.tag);
      assert.equal(result.language.isVariant, isVariant);
      assert.equal(result.source.reconstructionExact, true);
      assert.equal(result.document.text, sample.text);
      assert.equal(result.scriptProfiles.length, 1);
      assert.equal(result.scriptProfiles[0].compatibility, "compatible");

      const punctuation = result.punctuationProfiles[0].analysis;
      assert.equal(punctuation.status, "complete", tag + ": punctuation");
      assert.equal(punctuation.language.requestedTag, tag);
      const hasVariantCandidate = ["de-CH", "de-AT", "es-419", "fr-CA", "it-CH", "pt-PT"].includes(tag);
      assert.equal(
        punctuation.localePolicyScope,
        hasVariantCandidate ? "variant-specific-candidate"
          : isVariant ? "base-language-inherited" : "base-language-native",
        tag + ": declared policy scope"
      );
      assert.equal(punctuation.regionalVariantRulesApplied, hasVariantCandidate);

      assert.equal(result.segmentation.word.segmenter, "project-owned", tag + ": reviewed lexicon engine");
      assert.ok(
        result.segmentation.word.segments.some(piece => piece.kind === "word" && piece.text === lemma),
        tag + ": reviewed lexicon matches native-script sample"
      );

      for (const granularity of ["grapheme", "word", "sentence"]) {
        const segmentation = result.segmentation[granularity];
        assert.equal(segmentation.status, "complete", tag + ": " + granularity);
        assert.equal(segmentation.coverage.uncoveredTextUnitsUtf16, 0, tag + ": " + granularity + " coverage");
        assert.equal(segmentation.coverage.omittedBlocks, 0, tag + ": " + granularity + " omissions");
        assert.equal(segmentation.segments.map(part => part.text).join(""), sample.text,
          tag + ": " + granularity + " reconstruction");

        let expectedStart = 0;
        for (const part of segmentation.segments) {
          assert.equal(part.startUtf16, expectedStart, tag + ": " + granularity + " contiguous offsets");
          assert.equal(part.endUtf16, part.startUtf16 + part.text.length, tag + ": " + granularity + " UTF-16 width");
          assert.equal(part.text, sample.text.slice(part.startUtf16, part.endUtf16),
            tag + ": " + granularity + " literal slice");
          expectedStart = part.endUtf16;
        }
        assert.equal(expectedStart, sample.text.length, tag + ": " + granularity + " final offset");

        if (granularity !== "grapheme") {
          assert.equal(segmentation.blocks[0].locales.length, 1, tag + ": " + granularity + " locale count");
          assert.equal(segmentation.blocks[0].locales[0].requestedTag, tag);
          assert.equal(segmentation.blocks[0].locales[0].resolvedTag, tag);
          assert.equal(segmentation.blocks[0].locales[0].resolution, "exact");
        }
      }
    }
  }
});

test("RUNTIME-30 public processor audits balanced and unbalanced bidi controls in all four RTL base languages", () => {
  const lri = String.fromCodePoint(0x2066);
  const rli = String.fromCodePoint(0x2067);
  const pdi = String.fromCodePoint(0x2069);
  const rtlSamples = samples.filter(sample => sample.direction === "rtl");
  assert.deepEqual(rtlSamples.map(sample => sample.tag), ["ar", "ur", "fa", "he"]);

  for (const sample of rtlSamples) {
    const balancedText = [
      "# " + sample.text,
      "",
      sample.text + " " + lri + "USD" + pdi,
      ""
    ].join("\n");
    const balanced = processLanguageDocument({
      projectId: "p", documentId: "rtl-balanced-" + sample.tag, revision: 1,
      fileName: "book.md", bytes: new TextEncoder().encode(balancedText), languageTag: sample.tag
    });
    assert.equal(balanced.status, "complete", sample.tag + ": balanced");
    assert.equal(balanced.source.reconstructionExact, true, sample.tag + ": balanced reconstruction");
    assert.equal(balanced.document.text, balancedText, sample.tag + ": balanced source");
    const balancedBlock = balanced.scriptProfiles.find(item =>
      item.profile.status === "complete" && item.profile.direction.controlAudit.controlCount > 0
    );
    assert.ok(balancedBlock, sample.tag + ": balanced bidi profile");
    assert.equal(balancedBlock.profile.direction.firstStrong, "rtl", sample.tag + ": first strong");
    assert.equal(balancedBlock.profile.direction.controlAudit.balanced, true, sample.tag + ": balanced controls");
    assert.equal(balancedBlock.profile.direction.controlAudit.controlCount, 2, sample.tag + ": control count");
    assert.equal(balancedBlock.profile.direction.controlAudit.matchedPairCount, 1, sample.tag + ": matched pair");
    assert.equal(
      balanced.warnings.some(warning => warning.startsWith("unbalanced-bidi-controls:")),
      false,
      sample.tag + ": no false warning"
    );

    const unbalancedText = [
      "# " + sample.text,
      "",
      sample.text + " " + rli + "USD",
      ""
    ].join("\n");
    const unbalanced = processLanguageDocument({
      projectId: "p", documentId: "rtl-unbalanced-" + sample.tag, revision: 2,
      fileName: "book.md", bytes: new TextEncoder().encode(unbalancedText), languageTag: sample.tag
    });
    assert.equal(unbalanced.status, "complete", sample.tag + ": unbalanced remains analyzable");
    assert.equal(unbalanced.source.reconstructionExact, true, sample.tag + ": unbalanced reconstruction");
    assert.equal(unbalanced.document.text, unbalancedText, sample.tag + ": unbalanced source");
    const unbalancedBlock = unbalanced.scriptProfiles.find(item =>
      item.profile.status === "complete" && !item.profile.direction.controlAudit.balanced
    );
    assert.ok(unbalancedBlock, sample.tag + ": unbalanced bidi profile");
    const audit = unbalancedBlock.profile.direction.controlAudit;
    assert.equal(audit.unclosedIsolateCount, 1, sample.tag + ": unclosed isolate");
    assert.equal(audit.issues.length, 1, sample.tag + ": issue count");
    assert.equal(audit.issues[0].code, "unclosed-isolate", sample.tag + ": issue code");
    assert.equal(audit.issues[0].startUtf16, unbalancedText.indexOf(rli), sample.tag + ": absolute offset");
    assert.equal(audit.issues[0].endUtf16, unbalancedText.indexOf(rli) + 1, sample.tag + ": issue span");
    assert.ok(
      unbalanced.warnings.includes("unbalanced-bidi-controls:" + unbalancedBlock.nodeId),
      sample.tag + ": document warning"
    );
  }
});



test("RUNTIME-30 adds independent language clues for mixed-language paragraphs without assigning either language", () => {
  const spanish = "Aunque la puerta estaba cerrada, la llave seguía dentro. Sin embargo, nadie quiso entrar porque la luz parecía apagada.";
  const english = "The old house was quiet, and the garden was still. They walked through the gate because the rain had stopped. However, their friends were already waiting near the bridge.";
  const text = spanish + "\n\n" + english;
  const result = processLanguageDocument({
    projectId: "p",
    documentId: "mixed-language-evidence",
    revision: 1,
    fileName: "mixed.md",
    bytes: new TextEncoder().encode(text),
    languageTag: "es"
  });
  assert.equal(result.status, "complete");
  assert.equal(result.language.baseLanguage, "es");
  assert.equal(result.language.detection, "not-performed");
  assert.equal(result.languageEvidenceProfiles.length, 2);

  const firstEvidence = result.languageEvidenceProfiles[0].evidence;
  const secondEvidence = result.languageEvidenceProfiles[1].evidence;
  assert.equal(firstEvidence.language.tag, "und");
  assert.equal(secondEvidence.language.tag, "und");
  assert.ok(firstEvidence.candidates.some(candidate => candidate.baseLanguage === "es"));
  assert.ok(secondEvidence.candidates.some(candidate => candidate.baseLanguage === "en"));
  assert.equal(result.languageEvidenceProfiles[0].selection.status,"candidate");
  assert.equal(result.languageEvidenceProfiles[0].selection.provisionalCandidate?.baseLanguage,"es");
  assert.equal(result.languageEvidenceProfiles[1].selection.status,"candidate");
  assert.equal(result.languageEvidenceProfiles[1].selection.provisionalCandidate?.baseLanguage,"en");
  assert.equal(result.languageEvidenceProfiles[0].selection.language.tag,"und");
  assert.equal(result.languageEvidenceProfiles[1].selection.language.tag,"und");
  const languageMismatchWarnings = result.warnings.filter(warning =>
    warning.startsWith("provisional-language-candidate-differs-from-declared-locale:")
  );
  assert.equal(languageMismatchWarnings.length,1);
  assert.ok(languageMismatchWarnings[0].endsWith(":en"));
  assert.ok(languageMismatchWarnings[0].includes(result.languageEvidenceProfiles[1].nodeId));

  for (const profile of result.languageEvidenceProfiles) {
    for (const candidate of profile.evidence.candidates) {
      for (const span of candidate.evidence) {
        assert.equal(text.slice(span.startUtf16, span.endUtf16), span.text);
      }
    }
  }
});



test("RUNTIME-30 processes decimal, grouping and sentence signals for all 30 locales end to end", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length, 30);
  assert.deepEqual(
    LANGUAGE_PUNCTUATION_POLICIES.map(policy => policy.baseLanguage),
    LANGUAGE_CATALOG.map(language => language.tag)
  );

  for (const policy of LANGUAGE_PUNCTUATION_POLICIES) {
    const decimal = policy.decimalSeparators[0];
    const grouping = policy.groupingSeparators[0];
    const terminal = policy.sentenceTerminators[0];
    assert.ok(decimal, policy.baseLanguage + ": decimal policy");
    assert.ok(grouping, policy.baseLanguage + ": grouping policy");
    assert.ok(terminal, policy.baseLanguage + ": sentence terminator policy");

    const number = "1" + grouping + "234" + decimal + "56";
    const text = "🧭 Amount " + number + terminal + " Next" + terminal;
    const result = processLanguageDocument({
      projectId: "runtime-30-numeric-punctuation",
      documentId: "document-" + policy.baseLanguage,
      revision: 1,
      fileName: "sample.txt",
      bytes: new TextEncoder().encode(text),
      languageTag: policy.baseLanguage
    });

    assert.equal(result.status, expectedDocumentStatus(policy.baseLanguage), policy.baseLanguage + ": " + (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.source.reconstructionExact, true, policy.baseLanguage + ": source reconstruction");
    assert.equal(result.document.text, text, policy.baseLanguage + ": source remains unchanged");

    const analysis = result.punctuationProfiles[0].analysis;
    assert.equal(analysis.status, "complete", policy.baseLanguage + ": punctuation analysis");
    assert.ok(analysis.signals.some(signal =>
      signal.kind === "decimal-separator" && signal.text === decimal
    ), policy.baseLanguage + ": decimal separator");
    assert.ok(analysis.signals.some(signal =>
      signal.kind === "numeric-group-separator" && signal.text === grouping
    ), policy.baseLanguage + ": grouping separator");
    assert.ok(analysis.signals.some(signal =>
      signal.kind === "sentence-terminal" && signal.text === terminal && signal.sentenceBoundaryCandidate
    ), policy.baseLanguage + ": active sentence terminal");

    for (const signal of analysis.signals) {
      assert.equal(text.slice(signal.startUtf16, signal.endUtf16), signal.text,
        policy.baseLanguage + ": absolute UTF-16 punctuation span");
    }

    const sentences = result.segmentation.sentence.segments;
    assert.equal(sentences.length, 2, policy.baseLanguage + ": two sentence candidates");
    assert.equal(sentences.map(part => part.text).join(""), text,
      policy.baseLanguage + ": sentence reconstruction");
    let expectedStart = 0;
    for (const part of sentences) {
      assert.equal(part.startUtf16, expectedStart, policy.baseLanguage + ": contiguous sentence offset");
      assert.equal(part.text, text.slice(part.startUtf16, part.endUtf16),
        policy.baseLanguage + ": literal sentence slice");
      expectedStart = part.endUtf16;
    }
    assert.equal(expectedStart, text.length, policy.baseLanguage + ": complete sentence coverage");
  }
});


test("RUNTIME-30 public API suppresses abbreviation periods for every base locale with declared abbreviation data", () => {
  const policiesWithAbbreviations = LANGUAGE_PUNCTUATION_POLICIES.filter(policy => policy.abbreviations.length > 0);
  assert.ok(policiesWithAbbreviations.length >= 25);

  for (const policy of policiesWithAbbreviations) {
    const abbreviation = policy.abbreviations[0];
    const terminal = policy.sentenceTerminators[0];
    const text = abbreviation + ". Next" + terminal;
    const result = processLanguageDocument({
      projectId: "runtime-30-abbreviation-punctuation",
      documentId: "document-" + policy.baseLanguage,
      revision: 1,
      fileName: "sample.txt",
      bytes: new TextEncoder().encode(text),
      languageTag: policy.baseLanguage
    });

    assert.equal(result.status, expectedDocumentStatus(policy.baseLanguage),
      policy.baseLanguage + ": " + (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.source.reconstructionExact, true, policy.baseLanguage + ": reconstruction");
    assert.equal(result.document.text, text, policy.baseLanguage + ": source remains literal");

    const analysis = result.punctuationProfiles[0].analysis;
    assert.equal(analysis.status, "complete", policy.baseLanguage + ": punctuation analysis");
    const expectedAbbreviationMarkers = [...abbreviation].filter(char => /\p{Punctuation}/u.test(char)).length + 1;
    const suppressed = analysis.signals.filter(signal =>
      signal.kind === "pause-or-abbreviation" &&
      signal.suppressionReason === "known-abbreviation"
    );
    assert.equal(suppressed.length, expectedAbbreviationMarkers,
      policy.baseLanguage + "/" + abbreviation + ": abbreviation marker suppression");
    const finalTerminal = analysis.signals.find(signal =>
      signal.kind === "sentence-terminal" &&
      signal.startUtf16 === text.length - terminal.length
    );
    assert.ok(finalTerminal, policy.baseLanguage + ": final terminal");
    assert.equal(finalTerminal.sentenceBoundaryCandidate, true, policy.baseLanguage + ": final terminal is active");

    for (const signal of analysis.signals) {
      assert.equal(text.slice(signal.startUtf16, signal.endUtf16), signal.text,
        policy.baseLanguage + ": absolute UTF-16 source span");
    }
    const sentences = result.segmentation.sentence.segments;
    assert.equal(sentences.length, 1, policy.baseLanguage + ": abbreviation does not create a false sentence");
    assert.equal(sentences[0].text, text, policy.baseLanguage + ": sentence reconstruction");
  }
});


test("RUNTIME-30 API keeps straight closing quotes with the sentence terminal", () => {
  const text = [
    "The note said, ", '"Wait here."', " Then the lights went out. ",
    "'Who is there?'", " Nobody answered!"
  ].join("");
  const result = processLanguageDocument({
    projectId: "runtime-30-quoted-sentence",
    documentId: "quoted-sentence",
    revision: 1,
    fileName: "quoted.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en"
  });

  assert.equal(result.status, "complete");
  assert.equal(result.source.reconstructionExact, true);
  assert.equal(result.document.text, text);
  assert.deepEqual(
    result.segmentation.sentence.segments.map(segment => segment.text),
    [
      ["The note said, ", '"Wait here."', " "].join(""),
      "Then the lights went out. ",
      ["'Who is there?'", " "].join(""),
      "Nobody answered!"
    ]
  );
  for (const segment of result.segmentation.sentence.segments) {
    assert.equal(segment.text, text.slice(segment.startUtf16, segment.endUtf16));
  }
});


test("RUNTIME-30: las comillas rectas de cierre funcionan en todas las políticas base", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length, 30);
  for (const policy of LANGUAGE_PUNCTUATION_POLICIES) {
    const terminal = policy.sentenceTerminators[0];
    for (const [quoteIndex, quote] of ['"', "'"].entries()) {
      const text = ["Alpha", terminal, quote, " Beta", terminal].join("");
      const result = processLanguageDocument({
        projectId: "runtime-30-quote-matrix",
        documentId: "quote-" + policy.baseLanguage + "-" + quoteIndex,
        revision: 1,
        fileName: "quoted.txt",
        bytes: new TextEncoder().encode(text),
        languageTag: policy.baseLanguage
      });
      assert.equal(result.status, expectedDocumentStatus(policy.baseLanguage), policy.baseLanguage + ": " + (result.error?.message ?? ""));
      assert.equal(result.source.reconstructionExact, true, policy.baseLanguage + ": reconstruction");
      assert.equal(result.document.text, text, policy.baseLanguage + ": source text");
      assert.deepEqual(
        result.segmentation.sentence.segments.map(piece => piece.text),
        ["Alpha" + terminal + quote + " ", "Beta" + terminal],
        policy.baseLanguage + "/" + quote + ": public API segmentation"
      );
      for (const piece of result.segmentation.sentence.segments) {
        assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16),
          policy.baseLanguage + ": public API absolute UTF-16 span");
      }
    }
  }
});

test("RUNTIME-30 procesa grafemas en el pipeline público sin Intl.Segmenter", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", { configurable: true, writable: true, value: undefined });
    const sample = { tag: "hi", text: "क्षि e\u0301 👩‍💻" };
    const result = run(sample);
    assert.equal(result.status, "complete", result.error?.message);
    assert.equal(result.capabilities.graphemeSegmentation, "project-owned-uax29-unicode-18.0.0");
    assert.equal(result.segmentation.grapheme.status, "complete");
    assert.equal(result.segmentation.grapheme.segments.map(piece => piece.text).join(""), sample.text);
    assert.ok(result.segmentation.grapheme.segments.some(piece => piece.text === "क्षि"));
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});


test("RUNTIME-30 tokeniza dígitos decimales Unicode y no confunde Nl/No en las 30 bases", () => {
  const decimalRuns = [
    "123",       // Latin
    "١٢٣",       // Arabic-Indic
    "۱۲۳",       // Extended Arabic-Indic
    "१२३",       // Devanagari
    "১২৩",       // Bengali
    "๑๒๓",       // Thai
    "௧௨௩",       // Tamil
    "１２３",     // Fullwidth
    "𝟙𝟚𝟛"        // Mathematical double-struck digits (supplementary plane)
  ];
  for (const [index, sample] of samples.entries()) {
    const decimal = decimalRuns[index % decimalRuns.length];
    const text = sample.text + " " + decimal + " Ⅳ ² ½ ①";
    const result = run({ ...sample, text });
    assert.equal(
      result.status,
      expectedDocumentStatus(sample.tag),
      sample.tag + ": " + (result.error?.message ?? result.warnings?.join("; "))
    );
    assert.equal(result.source.reconstructionExact, true, sample.tag + ": source reconstruction");
    assert.equal(result.document.text, text, sample.tag + ": source remains intact");
    const numberTokens = result.segmentation.word.segments.filter(piece => piece.kind === "number");
    assert.deepEqual(numberTokens.map(piece => piece.text), [decimal], sample.tag + ": decimal Nd token");
    for (const nonDecimalNumber of ["Ⅳ", "²", "½", "①"]) {
      assert.equal(
        numberTokens.some(piece => piece.text.includes(nonDecimalNumber)),
        false,
        sample.tag + ": " + nonDecimalNumber + " must not enter a decimal token"
      );
    }
    for (const piece of result.segmentation.word.segments) {
      assert.equal(
        piece.text,
        result.document.text.slice(piece.startUtf16, piece.endUtf16),
        sample.tag + ": absolute UTF-16 source slice"
      );
    }
  }
});


test("RUNTIME-30 preserva documentos zh/ja/th/vi como partial sin depender del ICU del host", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  const samplesWithoutWhitespace = samples.filter(sample => ["zh", "ja", "th", "vi"].includes(sample.tag));
  assert.equal(samplesWithoutWhitespace.length, 4);
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
    for (const sample of samplesWithoutWhitespace) {
      const result = run(sample);
      assert.equal(result.engineVersion, "0.6.41", sample.tag + ": runtime engine version");
      assert.ok(Array.isArray(result.grammaticalRelationProfiles), sample.tag + ": cross-layer grammar profile is part of the public result");
      assert.equal(result.status, "partial", sample.tag + ": explicit partial, not invented words");
      assert.equal(result.capabilities.wordSegmentation, "project-owned-whitespace-or-reviewed-lexicon-with-explicit-partial-for-zh-ja-th-vi",
        sample.tag + ": declared no-host-fallback capability");
      assert.doesNotMatch(result.capabilities.wordSegmentation, /host|ICU|CLDR/iu);
      assert.equal(result.source.reconstructionExact, true, sample.tag + ": exact source");
      assert.equal(result.document.text, sample.text, sample.tag + ": source retained");
      assert.equal(result.segmentation.grapheme.status, "complete", sample.tag + ": own graphemes complete");
      assert.equal(result.segmentation.grapheme.segmenter, "project-owned", sample.tag + ": own grapheme engine");
      assert.equal(result.segmentation.sentence.status, "complete", sample.tag + ": own sentence candidates complete");
      assert.equal(result.segmentation.sentence.segmenter, "project-owned", sample.tag + ": own sentence engine");
      assert.equal(result.segmentation.word.status, "partial", sample.tag + ": word result is honestly partial");
      assert.equal(result.segmentation.word.segmenter, "project-owned", sample.tag + ": no host ICU");
      assert.ok(result.segmentation.word.segments.some(piece => piece.kind === "other"),
        sample.tag + ": unknown lexical runs remain visible");
      assert.equal(result.segmentation.word.segments.some(piece => piece.kind === "word"), false,
        sample.tag + ": no guessed lexical boundaries");
      assert.equal(result.segmentation.word.segments.map(piece => piece.text).join(""), sample.text,
        sample.tag + ": no text loss");
      assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")),
        sample.tag + ": missing reviewed lexicon reported");
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

function approvedLexiconEntry({ languageTag, variantTag, lemma, id }) {
  return {
    schemaVersion: "1.0.0",
    entryId: id,
    conceptId: "C_" + id.toUpperCase().replace(/[^A-Z0-9_]/gu, "_"),
    languageTag,
    variantTag,
    lemma,
    partOfSpeech: "lexeme",
    glossEs: "entrada de prueba",
    definitionEs: "Entrada controlada para una prueba de segmentación.",
    authorship: "project-original-human-authored",
    sourcePolicy: "no-third-party-dataset-used",
    reviewStatus: "approved-native-speaker-review",
    reviewerReferences: ["native-reviewer-a", "native-reviewer-b"],
    reviewEvidenceReference: "review-evidence:" + id,
    reviewedAt: "2026-12-03T00:00:00.000Z"
  };
}

test("processLanguageDocument conecta el léxico aprobado de punta a punta para chino", () => {
  const text = "我喜欢人工智能。";
  const result = processLanguageDocument({
    projectId: "runtime-lexicon",
    documentId: "zh-document",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "zh-Hans",
    approvedLexiconEntries: [
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-runtime-wo" }),
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "喜欢", id: "zh-runtime-xihuan" }),
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工智能", id: "zh-runtime-ai" }),
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工", id: "zh-runtime-rengong" })
    ]
  });
  assert.equal(result.status, "complete", result.error?.message);
  assert.equal(result.segmentation.word.segmenter, "project-owned");
  assert.deepEqual(result.segmentation.word.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
    ["我", "喜欢", "人工智能"]);
  assert.equal(result.segmentation.word.segments.map(piece => piece.text).join(""), text);
  assert.equal(result.segmentation.grapheme.segmenter, "project-owned");
  assert.ok(result.warnings.some(warning => warning.includes("coincidencia máxima")));
});

test("processLanguageDocument rechaza léxicos aprobados con variante o idioma ajeno", () => {
  const result = processLanguageDocument({
    projectId: "runtime-lexicon",
    documentId: "invalid-variant",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode("我喜欢。"),
    languageTag: "zh-Hans",
    approvedLexiconEntries: [
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hant", lemma: "我", id: "zh-wrong-variant" })
    ]
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.stage, "input");
});

test("RUNTIME-30 no etiqueta sílabas vietnamitas como palabras sin léxico aprobado", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  const text = "Tôi là sinh viên.";
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
    const result = run({ tag: "vi", text });
    assert.equal(result.status, "partial");
    assert.equal(result.engineVersion, "0.6.41");
    assert.ok(Array.isArray(result.grammaticalRelationProfiles));
    assert.equal(result.segmentation.word.status, "partial");
    assert.equal(result.segmentation.word.segmenter, "project-owned");
    assert.equal(result.segmentation.word.segments.some(piece => piece.kind === "word"), false);
    assert.ok(result.segmentation.word.segments.some(piece => piece.kind === "other"));
    assert.equal(result.segmentation.word.segments.map(piece => piece.text).join(""), text);
    for (const piece of result.segmentation.word.segments) {
      assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16));
    }
    assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")));
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

test("processLanguageDocument une términos vietnamitas multisilábicos con léxico revisado", () => {
  const text = "Tôi là sinh viên.";
  const result = processLanguageDocument({
    projectId: "runtime-vietnamese-lexicon",
    documentId: "vi-document",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "vi-VN",
    approvedLexiconEntries: [
      approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "Tôi", id: "vi-runtime-toi" }),
      approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "là", id: "vi-runtime-la" }),
      approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "sinh viên", id: "vi-runtime-sinh-vien" })
    ]
  });
  assert.equal(result.status, "complete", result.error?.message);
  assert.equal(result.segmentation.word.segmenter, "project-owned");
  assert.deepEqual(result.segmentation.word.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
    ["Tôi", "là", "sinh viên"]);
  assert.equal(result.segmentation.word.segments.map(piece => piece.text).join(""), text);
});

test("processLanguageDocument usa segmentación léxica propia predeterminada en las 26 bases con espacios sin ICU", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  const whitespaceBasedSamples = samples.filter(sample => !["zh", "ja", "th", "vi"].includes(sample.tag));
  assert.equal(whitespaceBasedSamples.length, 26);
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
    for (const sample of whitespaceBasedSamples) {
      const result = run(sample);
      assert.equal(result.status, "complete", sample.tag + ": " + result.error?.message);
      assert.equal(result.segmentation.word.status, "complete", sample.tag + ": word");
      assert.equal(result.segmentation.word.segmenter, "project-owned", sample.tag + ": default word engine");
      assert.equal(result.segmentation.grapheme.segmenter, "project-owned", sample.tag + ": grapheme engine");
      assert.equal(result.segmentation.sentence.segmenter, "project-owned", sample.tag + ": sentence engine");
      assert.equal(result.source.reconstructionExact, true, sample.tag + ": canonical reconstruction");
      assert.equal(result.segmentation.word.segments.map(piece => piece.text).join(""), sample.text,
        sample.tag + ": no character loss");
      for (const piece of result.segmentation.word.segments) {
        assert.equal(piece.text, sample.text.slice(piece.startUtf16, piece.endUtf16),
          sample.tag + ": absolute UTF-16 span");
      }
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});

test("processLanguageDocument ejecuta las 30 bases con motores propios sin Intl.Segmenter", () => {
  // These synthetic entries exercise API plumbing only; they are not native-speaker
  // approvals, gold lexicons, or evidence of segmentation quality.
  const segmenterDescriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(segmenterDescriptor, "se necesita guardar el descriptor original del host");
  try {
    Object.defineProperty(Intl, "Segmenter", {
      ...segmenterDescriptor,
      value: undefined
    });
    for (const sample of samples) {
    const graphemes = segmentExtendedGraphemes(sample.text, sample.text.length);
    assert.ok(graphemes, sample.tag + ": segmentación inicial de grafemas");

    const lemma = ["zh", "ja", "th"].includes(sample.tag)
      ? sample.text.slice(0, graphemes.boundariesUtf16[1])
      : sample.text.trim().split(/\s+/u)[0];
    assert.ok(lemma, sample.tag + ": lema fixture no vacío");

    const result = processLanguageDocument({
      projectId: "runtime-30-lexicon-fixtures",
      documentId: sample.tag + "-lexicon-document",
      revision: 1,
      fileName: sample.tag + ".txt",
      bytes: new TextEncoder().encode(sample.text),
      languageTag: sample.tag,
      approvedLexiconEntries: [
        approvedLexiconEntry({
          languageTag: sample.tag,
          variantTag: sample.tag,
          lemma,
          id: sample.tag + "-runtime-lexicon-fixture"
        })
      ]
    });

    assert.equal(result.status, "complete", sample.tag + ": " + result.error?.message);
    const segmentation = result.segmentation.word;
    assert.equal(segmentation.status, "complete", sample.tag + ": segmentación de palabras completa");
    assert.equal(segmentation.segmenter, "project-owned", sample.tag + ": motor propio seleccionado");
    assert.ok(
      segmentation.segments.some(piece => piece.kind === "word" && piece.text === lemma),
      sample.tag + ": debe coincidir el lema fixture exacto"
    );

    let expectedStart = 0;
    for (const piece of segmentation.segments) {
      assert.equal(piece.startUtf16, expectedStart, sample.tag + ": spans contiguos");
      assert.equal(piece.text, sample.text.slice(piece.startUtf16, piece.endUtf16),
        sample.tag + ": texto y offsets UTF-16");
      expectedStart = piece.endUtf16;
    }
    assert.equal(expectedStart, sample.text.length, sample.tag + ": reconstrucción literal completa");
    assert.equal(result.segmentation.grapheme.segmenter, "project-owned",
      sample.tag + ": grafemas sin ICU/CLDR");
    assert.equal(result.segmentation.sentence.segmenter, "project-owned",
      sample.tag + ": oraciones con políticas propias");
    assert.equal(result.source.reconstructionExact, true,
      sample.tag + ": la API pública conserva exactamente la fuente");
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", segmenterDescriptor);
  }
});

test("processLanguageDocument accepts reviewed lexicon for an English regional variant", () => {
  const text = "The old moon.";
  const result = processLanguageDocument({
    projectId: "runtime-english-lexicon",
    documentId: "en-document",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en-US",
    approvedLexiconEntries: [
      approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "The", id: "en-runtime-the" }),
      approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "old", id: "en-runtime-old" }),
      approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "moon", id: "en-runtime-moon" })
    ]
  });
  assert.equal(result.status, "complete", result.error?.message);
  assert.equal(result.segmentation.word.segmenter, "project-owned");
  assert.deepEqual(result.segmentation.word.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
    ["The", "old", "moon"]);
  assert.equal(result.segmentation.word.segments.map(piece => piece.text).join(""), text);
});

test("RUNTIME-30 public API processes explicit mixed-language blocks with per-block rules", () => {
  const sample = {
    tag: "en",
    fileName: "mixed-language.txt",
    text: [
      "The lighthouse stayed dark beyond midnight.",
      "وصل القطار بعد الغروب؟",
      "La pluie a cessé après minuit."
    ].join("\n\n")
  };
  const baseline = run(sample);
  assert.equal(baseline.status, "complete", baseline.error?.message);
  const indexContaining = (profiles, fragment) => profiles.findIndex(profile =>
    baseline.document.text.slice(profile.startUtf16, profile.endUtf16).includes(fragment)
  );
  const arabicIndex = indexContaining(baseline.scriptProfiles, "وصل القطار");
  const frenchIndex = indexContaining(baseline.scriptProfiles, "La pluie");
  assert.ok(arabicIndex >= 0, "Arabic terminal block must exist");
  assert.ok(frenchIndex >= 0, "French terminal block must exist");
  assert.notEqual(arabicIndex, frenchIndex);

  const result = run(sample, {
    blockLanguageOverrides: [
      { blockIndex: arabicIndex, languageTag: "ar" },
      { blockIndex: frenchIndex, languageTag: "fr" }
    ]
  });
  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.capabilities.mixedLanguageBlocks, "explicit-per-block-locale-overrides");
  assert.equal(result.language.scope, "multiple-locales");
  assert.equal(result.language.blockLanguages.length, 3);

  const declarations = new Map(result.language.blockLanguages.map(item => [item.canonicalTag, item]));
  assert.deepEqual([...declarations.keys()].sort(), ["ar", "en", "fr"]);
  const arabic = declarations.get("ar");
  const english = declarations.get("en");
  const french = declarations.get("fr");
  assert.ok(arabic && english && french);

  const profileFor = (items, declaration) => items.find(item => item.nodeId === declaration.nodeId);
  const arabicScript = profileFor(result.scriptProfiles, arabic);
  const englishScript = profileFor(result.scriptProfiles, english);
  const frenchScript = profileFor(result.scriptProfiles, french);
  assert.deepEqual(arabicScript.expectedScripts, ["Arab"]);
  assert.equal(arabicScript.compatibility, "compatible");
  assert.equal(arabicScript.profile.direction.flow, "rtl");
  assert.deepEqual(englishScript.expectedScripts, ["Latn"]);
  assert.equal(englishScript.compatibility, "compatible");
  assert.deepEqual(frenchScript.expectedScripts, ["Latn"]);
  assert.equal(frenchScript.compatibility, "compatible");

  assert.equal(profileFor(result.punctuationProfiles, arabic).analysis.language.baseLanguage, "ar");
  assert.ok(profileFor(result.punctuationProfiles, arabic).analysis.signals.some(signal =>
    signal.kind === "question-mark" && signal.text === "؟"
  ));
  assert.equal(profileFor(result.punctuationProfiles, french).analysis.language.baseLanguage, "fr");

  for (const granularity of ["grapheme", "word", "sentence"]) {
    const segmentation = result.segmentation[granularity];
    assert.equal(segmentation.status, "complete", granularity);
    assert.equal(segmentation.coverage.omittedBlocks, 0, granularity);
    assert.equal(segmentation.coverage.uncoveredTextUnitsUtf16, 0, granularity);
    assert.equal(segmentation.language.scope, granularity === "grapheme" ? "language-neutral" : "multiple-locales");
    for (const declaration of [english, arabic, french]) {
      const block = segmentation.blocks.find(item => item.nodeId === declaration.nodeId);
      assert.ok(block, granularity + ": declared block exists");
      if (granularity !== "grapheme") {
        assert.deepEqual(block.locales.map(locale => locale.resolvedTag), [declaration.canonicalTag]);
      }
      const pieces = segmentation.segments.filter(piece => piece.blockId === declaration.nodeId);
      assert.ok(pieces.length > 0, granularity + ": block has output pieces");
      assert.equal(pieces.map(piece => piece.text).join(""),
        sample.text.slice(declaration.startUtf16, declaration.endUtf16),
        granularity + ": block reconstructs exact source");
      let expectedStart = declaration.startUtf16;
      for (const piece of pieces) {
        assert.equal(piece.startUtf16, expectedStart, granularity + ": absolute UTF-16 offsets are contiguous");
        assert.equal(piece.text, sample.text.slice(piece.startUtf16, piece.endUtf16));
        expectedStart = piece.endUtf16;
        assert.equal(piece.languageTag, granularity === "grapheme" ? "und" : declaration.canonicalTag);
      }
      assert.equal(expectedStart, declaration.endUtf16, granularity + ": full block coverage");
    }
    assert.ok(segmentation.coverage.excludedSeparators > 0, granularity + ": structural separators are explicit");
  }
  assert.equal(result.document.text, sample.text);
  assert.equal(result.source.reconstructionExact, true);
});

test("RUNTIME-30 rejects invalid, duplicate and out-of-range per-block language declarations", () => {
  const sample = {
    tag: "en",
    fileName: "mixed-invalid.txt",
    text: "First English paragraph.\n\nSecond English paragraph."
  };
  const invalidLocale = run(sample, {
    blockLanguageOverrides: [{ blockIndex: 0, languageTag: "xx" }]
  });
  assert.equal(invalidLocale.status, "rejected");
  assert.equal(invalidLocale.error.code, "unsupported-block-language-tag");

  const duplicate = run(sample, {
    blockLanguageOverrides: [
      { blockIndex: 0, languageTag: "es" },
      { blockIndex: 0, languageTag: "fr" }
    ]
  });
  assert.equal(duplicate.status, "rejected");
  assert.equal(duplicate.error.code, "duplicate-block-language-override");

  const outOfRange = run(sample, {
    blockLanguageOverrides: [{ blockIndex: 9, languageTag: "es" }]
  });
  assert.equal(outOfRange.status, "rejected");
  assert.equal(outOfRange.error.code, "unknown-block-language-override-index");
});

test("RUNTIME-30 executes all 30 explicitly declared locales in one mixed document", () => {
  const text = samples.map(sample => sample.text).join("\n\n");
  const overrides = samples
    .map((sample, blockIndex) => ({ blockIndex, languageTag: sample.tag }))
    .filter(item => item.languageTag !== "en");
  const result = processLanguageDocument({
    projectId: "runtime-30-mixed-document",
    documentId: "all-thirty-explicit-locales",
    revision: 1,
    fileName: "all-thirty-languages.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    blockLanguageOverrides: overrides
  });
  assert.equal(result.status, expectedDocumentStatus(...samples.map(sample => sample.tag)), result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.language.scope, "multiple-locales");
  assert.equal(result.language.blockLanguages.length, 30);
  assert.equal(result.document.text, text);
  assert.equal(result.source.reconstructionExact, true);

  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index];
    const declaration = result.language.blockLanguages.find(item => item.blockIndex === index);
    assert.ok(declaration, sample.tag + ": explicit block declaration");
    assert.equal(declaration.canonicalTag, sample.tag);
    assert.equal(declaration.startUtf16, text.indexOf(sample.text, index === 0 ? 0 : result.language.blockLanguages[index - 1].endUtf16));
    assert.equal(text.slice(declaration.startUtf16, declaration.endUtf16).replace(/\r?\n$/u, ""), sample.text, sample.tag + ": exact content with source line ending");

    const script = result.scriptProfiles.find(item => item.nodeId === declaration.nodeId);
    assert.ok(sample.scripts.every(code => script.expectedScripts.includes(code)), sample.tag + ": expected script policy contains observed scripts");
    assert.deepEqual(script.observedScripts, sample.scripts, sample.tag + ": observed script");
    assert.equal(script.compatibility, "compatible", sample.tag + ": script compatibility");

    const punctuation = result.punctuationProfiles.find(item => item.nodeId === declaration.nodeId);
    assert.equal(punctuation.analysis.language.baseLanguage, sample.tag,
      sample.tag + ": block-specific punctuation policy");
  }

  for (const granularity of ["grapheme", "word", "sentence"]) {
    const segmentation = result.segmentation[granularity];
    assert.equal(segmentation.status, expectedSegmentationStatus(granularity, ...samples.map(sample => sample.tag)), granularity);
    assert.equal(segmentation.coverage.terminalTextBlocks, 30, granularity);
    assert.equal(segmentation.coverage.processedBlocks, 30, granularity);
    assert.equal(segmentation.coverage.omittedBlocks, 0, granularity);
    assert.equal(segmentation.coverage.uncoveredTextUnitsUtf16, 0, granularity);
    assert.ok(segmentation.coverage.excludedSeparators > 0, granularity + ": structural separators retained");
    assert.equal(segmentation.language.scope, granularity === "grapheme" ? "language-neutral" : "multiple-locales");

    for (const declaration of result.language.blockLanguages) {
      const block = segmentation.blocks.find(item => item.nodeId === declaration.nodeId);
      assert.ok(block, granularity + ": block metadata");
      if (granularity !== "grapheme") {
        assert.deepEqual(block.locales.map(locale => locale.resolvedTag), [declaration.canonicalTag]);
        assert.equal(block.locales[0].resolution, "exact");
      }
      const pieces = segmentation.segments.filter(item => item.blockId === declaration.nodeId);
      assert.ok(pieces.length > 0, granularity + ": segment output");
      assert.equal(pieces.map(item => item.text).join(""),
        text.slice(declaration.startUtf16, declaration.endUtf16),
        granularity + ": each locale block reconstructs literally");
      let offset = declaration.startUtf16;
      for (const piece of pieces) {
        assert.equal(piece.startUtf16, offset, granularity + ": contiguous absolute UTF-16 spans");
        assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16));
        assert.equal(piece.languageTag, granularity === "grapheme" ? "und" : declaration.canonicalTag);
        offset = piece.endUtf16;
      }
      assert.equal(offset, declaration.endUtf16, granularity + ": full block coverage");
    }
  }
});

test("RUNTIME-30 isolates approved lexicons by each mixed block's exact locale variant", () => {
  const english = "The old moon.";
  const chinese = "我喜欢人工智能。";
  const text = [english, chinese].join("\n\n");
  const result = processLanguageDocument({
    projectId: "runtime-mixed-lexicon",
    documentId: "en-us-zh-hans",
    revision: 1,
    fileName: "mixed-lexicons.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en-US",
    blockLanguageOverrides: [{ blockIndex: 1, languageTag: "zh-Hans" }],
    approvedLexiconEntries: [
      approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "The", id: "en-mixed-the" }),
      approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "old", id: "en-mixed-old" }),
      approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "moon", id: "en-mixed-moon" }),
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-mixed-wo" }),
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "喜欢", id: "zh-mixed-xihuan" }),
      approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工智能", id: "zh-mixed-ai" })
    ]
  });
  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.language.scope, "multiple-locales");
  assert.deepEqual(result.language.blockLanguages.map(item => item.canonicalTag), ["en-US", "zh-Hans"]);

  const word = result.segmentation.word;
  assert.equal(word.status, "complete");
  assert.equal(word.segmenter, "project-owned");
  const expected = new Map([["en-US", ["The", "old", "moon"]], ["zh-Hans", ["我", "喜欢", "人工智能"]]]);
  for (const declaration of result.language.blockLanguages) {
    const block = word.blocks.find(item => item.nodeId === declaration.nodeId);
    assert.deepEqual(block.locales.map(locale => locale.resolvedTag), [declaration.canonicalTag]);
    const pieces = word.segments.filter(item => item.blockId === declaration.nodeId);
    assert.deepEqual(pieces.filter(item => item.kind === "word").map(item => item.text),
      expected.get(declaration.canonicalTag), declaration.canonicalTag + ": variant-specific dictionary");
    assert.equal(pieces.map(item => item.text).join(""),
      text.slice(declaration.startUtf16, declaration.endUtf16),
      declaration.canonicalTag + ": exact source reconstruction");
    let offset = declaration.startUtf16;
    for (const piece of pieces) {
      assert.equal(piece.startUtf16, offset);
      assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16));
      assert.equal(piece.languageTag, declaration.canonicalTag);
      offset = piece.endUtf16;
    }
    assert.equal(offset, declaration.endUtf16);
  }
});

test("RUNTIME-30 procesa bloques mayores de 256 KiB hasta el máximo común de 1 MiB", () => {
  const text = "a" + "\u0301".repeat(256 * 1024);
  assert.equal(text.length, 256 * 1024 + 1);
  const result = run({
    tag: "es",
    fileName: "large-grapheme-cluster.txt",
    text
  }, {
    limits: { maxTextUnitsPerBlock: 300_000 }
  });

  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.source.textLengthUtf16, text.length);
  assert.equal(result.source.reconstructionExact, true);
  assert.equal(result.document.text, text);
  assert.equal(result.scriptProfiles[0].profile.status, "complete");
  assert.equal(result.languageEvidenceProfiles[0].evidence.status, "complete");
  assert.equal(result.punctuationProfiles[0].analysis.status, "complete");

  for (const granularity of ["grapheme", "word", "sentence"]) {
    const segmentation = result.segmentation[granularity];
    assert.equal(segmentation.status, "complete", granularity);
    assert.equal(segmentation.coverage.uncoveredTextUnitsUtf16, 0, granularity);
    assert.equal(segmentation.coverage.omittedBlocks, 0, granularity);
    assert.equal(segmentation.segments.map(piece => piece.text).join(""), text, granularity);
    let offset = 0;
    for (const piece of segmentation.segments) {
      assert.equal(piece.startUtf16, offset, granularity + ": contiguous UTF-16 offsets");
      assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16));
      offset = piece.endUtf16;
    }
    assert.equal(offset, text.length, granularity + ": complete source coverage");
  }
});


test("RUNTIME-30 aplica full case folding por locale en documentos con bloques mixtos", () => {
  const german = "STRASSE.";
  const turkish = "IŞIK.";
  const text = [german, turkish].join("\n\n");
  const result = processLanguageDocument({
    projectId: "runtime-mixed-case-fold",
    documentId: "de-tr-mixed",
    revision: 1,
    fileName: "mixed-case-fold.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en-US",
    blockLanguageOverrides: [
      { blockIndex: 0, languageTag: "de" },
      { blockIndex: 1, languageTag: "tr-TR" }
    ],
    approvedLexiconEntries: [
      approvedLexiconEntry({ languageTag: "de", variantTag: "de", lemma: "Straße", id: "de-fold-strasse" }),
      approvedLexiconEntry({ languageTag: "tr", variantTag: "tr-TR", lemma: "ışık", id: "tr-fold-isik" })
    ]
  });
  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  assert.equal(result.source.reconstructionExact, true);
  assert.equal(result.document.text, text);
  assert.equal(result.language.scope, "multiple-locales");
  assert.deepEqual(result.language.blockLanguages.map(item => item.canonicalTag), ["de", "tr-TR"]);

  const word = result.segmentation.word;
  assert.equal(word.status, "complete");
  for (const declaration of result.language.blockLanguages) {
    const pieces = word.segments.filter(item => item.blockId === declaration.nodeId);
    const expected = declaration.canonicalTag === "de" ? german : turkish;
    assert.deepEqual(pieces.filter(item => item.kind === "word").map(item => item.text),
      [expected.slice(0, -1)], declaration.canonicalTag + ": folded lexicon match");
    assert.equal(pieces.map(item => item.text).join(""),
      text.slice(declaration.startUtf16, declaration.endUtf16),
      declaration.canonicalTag + ": original source reconstruction");
    for (const piece of pieces) {
      assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16));
      assert.equal(piece.languageTag, declaration.canonicalTag);
    }
  }
});


test("RUNTIME-30 integra full case folding y léxico propio por la API pública en los 30 idiomas sin ICU", () => {
  const fixtures = [
    { tag: "en", lemma: "book", text: "BOOK" },
    { tag: "zh", lemma: "人工智能", text: "人工智能" },
    { tag: "es", lemma: "árbol", text: "ÁRBOL" },
    { tag: "fr", lemma: "été", text: "ÉTÉ" },
    { tag: "de", lemma: "straße", text: "STRASSE" },
    { tag: "ru", lemma: "книга", text: "КНИГА" },
    { tag: "ja", lemma: "本", text: "本" },
    { tag: "pt", lemma: "ação", text: "AÇÃO" },
    { tag: "it", lemma: "casa", text: "CASA" },
    { tag: "ar", lemma: "كتاب", text: "كتاب" },
    { tag: "ko", lemma: "책", text: "책" },
    { tag: "nl", lemma: "huis", text: "HUIS" },
    { tag: "hi", lemma: "किताब", text: "किताब" },
    { tag: "bn", lemma: "বই", text: "বই" },
    { tag: "ur", lemma: "کتاب", text: "کتاب" },
    { tag: "tr", lemma: "ışık", text: "IŞIK" },
    { tag: "pl", lemma: "łódź", text: "ŁÓDŹ" },
    { tag: "sv", lemma: "år", text: "ÅR" },
    { tag: "fa", lemma: "کتاب", text: "کتاب" },
    { tag: "id", lemma: "rumah", text: "RUMAH" },
    { tag: "vi", lemma: "đất", text: "ĐẤT" },
    { tag: "el", lemma: "ος", text: "ΟΣ" },
    { tag: "he", lemma: "ספר", text: "ספר" },
    { tag: "uk", lemma: "книга", text: "КНИГА" },
    { tag: "ro", lemma: "școală", text: "ȘCOALĂ" },
    { tag: "cs", lemma: "čas", text: "ČAS" },
    { tag: "th", lemma: "ภาษาไทย", text: "ภาษาไทย" },
    { tag: "da", lemma: "år", text: "ÅR" },
    { tag: "no", lemma: "øl", text: "ØL" },
    { tag: "ta", lemma: "புத்தகம்", text: "புத்தகம்" }
  ];
  assert.equal(fixtures.length, 30);
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
    for (const fixture of fixtures) {
      const result = run({ tag: fixture.tag, text: fixture.text }, {
        approvedLexiconEntries: [
          approvedLexiconEntry({
            languageTag: fixture.tag,
            variantTag: fixture.tag,
            lemma: fixture.lemma,
            id: "public-fold-" + fixture.tag
          })
        ]
      });
      assert.equal(result.status, "complete",
        fixture.tag + ": " + (result.error?.message ?? result.warnings?.join("; ")));
      assert.equal(result.language.canonicalTag, fixture.tag);
      assert.equal(result.source.reconstructionExact, true);
      assert.equal(result.document.text, fixture.text);
      const word = result.segmentation.word;
      assert.equal(word.status, "complete", fixture.tag + ": word segmentation");
      assert.equal(word.segmenter, "project-owned", fixture.tag + ": no host ICU");
      assert.deepEqual(word.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
        [fixture.text], fixture.tag + ": folded approved lemma");
      assert.equal(word.segments.map(piece => piece.text).join(""), fixture.text,
        fixture.tag + ": source reconstruction");
      for (const piece of word.segments) {
        assert.equal(piece.text, fixture.text.slice(piece.startUtf16, piece.endUtf16));
        assert.equal(piece.languageTag, fixture.tag);
      }
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});


test("RUNTIME-30 no mezcla las 67 variantes BCP 47 declaradas al usar léxicos exactos sin ICU", () => {
  const seeds = new Map([
    ["en", { lemma: "book", text: "BOOK" }],
    ["zh", { lemma: "人工智能", text: "人工智能" }],
    ["es", { lemma: "árbol", text: "ÁRBOL" }],
    ["fr", { lemma: "été", text: "ÉTÉ" }],
    ["de", { lemma: "straße", text: "STRASSE" }],
    ["ru", { lemma: "книга", text: "КНИГА" }],
    ["ja", { lemma: "本", text: "本" }],
    ["pt", { lemma: "ação", text: "AÇÃO" }],
    ["it", { lemma: "casa", text: "CASA" }],
    ["ar", { lemma: "كتاب", text: "كتاب" }],
    ["ko", { lemma: "책", text: "책" }],
    ["nl", { lemma: "huis", text: "HUIS" }],
    ["hi", { lemma: "किताब", text: "किताब" }],
    ["bn", { lemma: "বই", text: "বই" }],
    ["ur", { lemma: "کتاب", text: "کتاب" }],
    ["tr", { lemma: "ışık", text: "IŞIK" }],
    ["pl", { lemma: "łódź", text: "ŁÓDŹ" }],
    ["sv", { lemma: "år", text: "ÅR" }],
    ["fa", { lemma: "کتاب", text: "کتاب" }],
    ["id", { lemma: "rumah", text: "RUMAH" }],
    ["vi", { lemma: "đất", text: "ĐẤT" }],
    ["el", { lemma: "ος", text: "ΟΣ" }],
    ["he", { lemma: "ספר", text: "ספר" }],
    ["uk", { lemma: "книга", text: "КНИГА" }],
    ["ro", { lemma: "școală", text: "ȘCOALĂ" }],
    ["cs", { lemma: "čas", text: "ČAS" }],
    ["th", { lemma: "ภาษาไทย", text: "ภาษาไทย" }],
    ["da", { lemma: "år", text: "ÅR" }],
    ["no", { lemma: "øl", text: "ØL" }],
    ["ta", { lemma: "புத்தகம்", text: "புத்தகம்" }]
  ]);
  const variants = LANGUAGE_CATALOG.flatMap(language =>
    language.variants.map(variantTag => ({ language, variantTag }))
  );
  assert.equal(variants.length, 67);
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value: undefined });
    for (const { language, variantTag } of variants) {
      const seed = seeds.get(language.tag);
      assert.ok(seed, language.tag + ": base-language fixture exists");
      const safeVariant = variantTag.replace(/[^A-Za-z0-9]/gu, "-");
      const result = run({ tag: variantTag, text: seed.text }, {
        approvedLexiconEntries: [
          approvedLexiconEntry({
            languageTag: language.tag,
            variantTag,
            lemma: seed.lemma,
            id: "variant-fold-" + language.tag + "-" + safeVariant
          })
        ]
      });
      assert.equal(result.status, "complete",
        variantTag + ": " + (result.error?.message ?? result.warnings?.join("; ")));
      assert.equal(result.language.canonicalTag, variantTag, variantTag + ": exact locale");
      assert.equal(result.language.baseLanguage, language.tag, variantTag + ": base language");
      assert.equal(result.source.reconstructionExact, true, variantTag + ": exact source");
      const word = result.segmentation.word;
      assert.equal(word.status, "complete", variantTag + ": word segmentation");
      assert.equal(word.segmenter, "project-owned", variantTag + ": no host ICU");
      assert.deepEqual(word.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
        [seed.text], variantTag + ": exact-variant lexicon");
      assert.equal(word.segments.map(piece => piece.text).join(""), seed.text,
        variantTag + ": source reconstruction");
      for (const piece of word.segments) {
        assert.equal(piece.text, seed.text.slice(piece.startUtf16, piece.endUtf16));
        assert.equal(piece.languageTag, variantTag);
      }
    }
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});


test("RUNTIME-30 publica riesgos LRO/RLO del bloque RTL sin afirmar UBA visual", () => {
  const text = "العنوان " + String.fromCodePoint(0x202e) + "txt" + String.fromCodePoint(0x202c);
  const result = run({ tag: "ar", text });
  assert.equal(result.status, "complete", result.error?.message ?? result.warnings?.join("; "));
  const audit = result.scriptProfiles[0].profile.direction.controlAudit;
  const expectedStart = text.indexOf(String.fromCodePoint(0x202e));
  assert.equal(audit.balanced, true);
  assert.equal(audit.overrideControlCount, 1);
  assert.ok(result.warnings.includes("bidi-directional-overrides:" + result.scriptProfiles[0].nodeId));
  assert.deepEqual(audit.overrideControls, [{
    kind: "right-to-left-override",
    startUtf16: expectedStart,
    endUtf16: expectedStart + 1
  }]);
  assert.equal(result.scriptProfiles[0].profile.direction.limitation, "not-full-unicode-bidi-resolution");
  assert.equal(result.document.text, text);
  assert.equal(result.source.reconstructionExact, true);
});


test("RUNTIME-30 public API decodes a stable snapshot, not caller-overridden subarray bytes", () => {
  const text = "The source bytes remain authoritative.";
  const bytes = new TextEncoder().encode(text);
  Object.defineProperty(bytes, "subarray", {
    value: () => new TextEncoder().encode("The forged bytes replace the source.")
  });
  const result = processLanguageDocument({
    projectId: "runtime-byte-snapshot",
    documentId: "authoritative-source",
    revision: 1,
    fileName: "source.txt",
    bytes,
    languageTag: "en"
  });
  assert.equal(result.status, "complete", result.error?.message);
  assert.equal(result.document.text, text);
  assert.equal(result.source.reconstructionExact, true);
  for (const granularity of ["grapheme", "word", "sentence"]) {
    assert.equal(result.segmentation[granularity].segments.map(piece => piece.text).join(""), text);
  }
});

test("RUNTIME-30 public API enforces source byte limits against the intrinsic view length", () => {
  const bytes = new TextEncoder().encode("over budget");
  Object.defineProperty(bytes, "byteLength", { value: 1 });
  const result = processLanguageDocument({
    projectId: "runtime-byte-budget",
    documentId: "oversized-source",
    revision: 1,
    fileName: "source.txt",
    bytes,
    languageTag: "en",
    limits: { maxBytes: 2 }
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.stage, "reader");
  assert.equal(result.error.code, "source-byte-budget-exceeded");
});


test("RUNTIME-30 public API contains throwing getters and proxies in the result contract", () => {
  const valid = {
    projectId: "hostile-input",
    documentId: "throwing-getter",
    revision: 1,
    fileName: "source.txt",
    bytes: new TextEncoder().encode("This must not escape."),
    languageTag: "en"
  };
  Object.defineProperty(valid, "projectId", {
    enumerable: true,
    get() { throw new Error("sensitive internal detail must not be returned"); }
  });
  const getterResult = processLanguageDocument(valid);
  assert.equal(getterResult.status, "rejected");
  assert.equal(getterResult.error.code, "runtime-processing-failed");
  assert.equal(getterResult.error.stage, "internal");
  assert.equal(getterResult.error.message.includes("sensitive internal detail"), false);

  const proxy = new Proxy({}, {
    ownKeys() { throw new Error("proxy trap"); }
  });
  const proxyResult = processLanguageDocument(proxy);
  assert.equal(proxyResult.status, "rejected");
  assert.equal(proxyResult.error.code, "runtime-processing-failed");
  assert.equal(proxyResult.error.stage, "internal");
});

test("RUNTIME-30 public API contains throwing nested limits accessors", () => {
  const limits = {};
  Object.defineProperty(limits, "maxBytes", {
    enumerable: true,
    get() { throw new Error("nested getter"); }
  });
  const result = processLanguageDocument({
    projectId: "hostile-input",
    documentId: "nested-getter",
    revision: 1,
    fileName: "source.txt",
    bytes: new TextEncoder().encode("Safe input"),
    languageTag: "en",
    limits
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "runtime-processing-failed");
  assert.equal(result.error.stage, "internal");
});


test("RUNTIME-30 conecta perfil n-grama privado verificado sin asignar idioma", () => {
  const sample = samples.find(item => item.tag === "en");
  assert.ok(sample);
  const result = run(sample, {
    characterNgramProfileJson: FULL_CHARACTER_NGRAM_PROFILE.profileJson,
    characterNgramProfileSha256: FULL_CHARACTER_NGRAM_PROFILE.profileSha256
  });

  assert.equal(result.status, "complete", result.error?.message);
  assert.equal(result.language.canonicalTag, "en");
  assert.equal(result.language.detection, "not-performed");
  assert.equal(result.characterNgramEvidenceProfiles.length, 1);
  const block = result.characterNgramEvidenceProfiles[0];
  assert.equal(block.startUtf16, 0);
  assert.equal(block.endUtf16, sample.text.length);
  assert.equal(block.evidence.status, "complete");
  assert.equal(block.evidence.language.tag, "und");
  assert.equal(block.evidence.profile.languageCount, 30);
  assert.equal(block.evidence.scoring.profileCoversAllCataloguedLanguages, true);
  assert.equal(block.evidence.scoring.calibrated, false);
  assert.equal(block.evidence.scoring.independentGoldValidation, false);
  assert.equal(block.evidence.scoring.probabilitiesProduced, false);
  assert.equal(block.evidence.scoring.languageAssignmentProduced, false);
  assert.equal(block.evidence.candidates.length, 30);
  assert.equal(block.evidence.source.startUtf16, 0);
  assert.equal(block.evidence.source.endUtf16, sample.text.length);
  assert.equal(block.evidence.privacy.sourceTextStored, false);
  assert.equal(JSON.stringify(block.evidence).includes(sample.text), false);
  assert.equal(result.capabilities.characterNgramProfileEvidence,
    "optional-private-orthographic-log-likelihood-not-calibrated");
});

test("RUNTIME-30 rechaza perfiles n-grama incompletos o con SHA-256 incorrecto", () => {
  const sample = samples.find(item => item.tag === "ta");
  assert.ok(sample);
  const missingDigest = run(sample, {
    characterNgramProfileJson: FULL_CHARACTER_NGRAM_PROFILE.profileJson
  });
  assert.equal(missingDigest.status, "rejected");
  assert.equal(missingDigest.error.code, "incomplete-character-ngram-profile");
  assert.equal(missingDigest.error.stage, "input");

  const alteredDigest = run(sample, {
    characterNgramProfileJson: FULL_CHARACTER_NGRAM_PROFILE.profileJson,
    characterNgramProfileSha256: "0".repeat(64)
  });
  assert.equal(alteredDigest.status, "rejected");
  assert.equal(alteredDigest.error.code, "invalid-character-ngram-profile");
  assert.equal(alteredDigest.error.stage, "input");
});

test("RUNTIME-30 informa evidencia n-grama por bloque con offsets absolutos en Markdown", () => {
  const text = "# Chapter\n\nThe first paragraph carries a quiet memory.\n\nThe second paragraph preserves the detail.";
  const result = processLanguageDocument({
    projectId: "runtime-ngram-markdown",
    documentId: "ngram-multiple-blocks",
    revision: 3,
    fileName: "chapter.md",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    characterNgramProfileJson: FULL_CHARACTER_NGRAM_PROFILE.profileJson,
    characterNgramProfileSha256: FULL_CHARACTER_NGRAM_PROFILE.profileSha256
  });

  assert.equal(result.status, "complete", result.error?.message);
  assert.ok(result.characterNgramEvidenceProfiles.length >= 2);
  for (const item of result.characterNgramEvidenceProfiles) {
    assert.equal(item.evidence.source.startUtf16, item.startUtf16);
    assert.equal(item.evidence.source.endUtf16, item.endUtf16);
    assert.equal(text.slice(item.startUtf16, item.endUtf16).length, item.evidence.source.textLengthUtf16);
    assert.equal(item.evidence.language.tag, "und");
  }
});

test("RUNTIME-30 limita la puntuación n-grama a 128 bloques y marca el documento partial", () => {
  const paragraphs = Array.from({ length: 130 }, (_, index) =>
    "Paragraph " + index + " keeps a private orthographic signal."
  );
  const text = paragraphs.join("\n\n");
  const result = processLanguageDocument({
    projectId: "runtime-ngram-block-limit",
    documentId: "ngram-block-limit",
    revision: 1,
    fileName: "many-blocks.md",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    characterNgramProfileJson: FULL_CHARACTER_NGRAM_PROFILE.profileJson,
    characterNgramProfileSha256: FULL_CHARACTER_NGRAM_PROFILE.profileSha256
  });

  assert.equal(result.status, "partial", result.error?.message);
  assert.equal(result.characterNgramEvidenceProfiles.length, 128);
  assert.ok(result.warnings.some(item => item.includes("character-ngram-profile-block-limit-reached:128:")));
});



test("RUNTIME-30 public pipeline preserves emoji symbols outside lexical word candidates", () => {
  const sample = { tag: "en", text: "A note ❤️ e\u0301lan." };
  const result = run(sample);
  assert.equal(result.status, "complete");
  const words = result.segmentation.word.segments;
  assert.ok(words.some(piece => piece.text === "note" && piece.kind === "word"));
  assert.ok(words.some(piece => piece.text === "❤️" && piece.kind === "other"));
  assert.ok(words.some(piece => piece.text === "e\u0301lan" && piece.kind === "word"));
  assert.equal(words.map(piece => piece.text).join(""), sample.text);
  for (const piece of words) {
    assert.equal(piece.text, sample.text.slice(piece.startUtf16, piece.endUtf16));
  }
});


test("RUNTIME-30 ejecuta los 30 idiomas base en un lote ordenado y expone cobertura honesta", () => {
  const documents = samples.map(sample => ({
    projectId: "runtime-30-batch",
    documentId: "document-" + sample.tag,
    revision: 1,
    fileName: sample.tag + ".txt",
    bytes: new TextEncoder().encode(sample.text),
    languageTag: sample.tag
  }));
  const result = processLanguageDocumentBatch(documents, {
    coveragePolicy: "all-30-base-languages-exactly-once"
  });

  assert.equal(result.status, "partial");
  assert.equal(result.operation, "process-language-document-batch");
  assert.equal(result.coveragePolicy, "all-30-base-languages-exactly-once");
  assert.equal(result.coveragePolicySatisfied, true,
    "all 30 base languages satisfy the execution matrix even when four lexical paths are partial");
  assert.deepEqual(result.coverage.duplicateBaseLanguages, []);
  assert.equal(result.counts.submittedDocuments, 30);
  assert.equal(result.counts.processedDocuments, 30);
  assert.equal(result.counts.completeDocuments + result.counts.partialDocuments, 30);
  assert.equal(result.counts.rejectedDocuments, 0);
  assert.equal(result.counts.unavailableDocuments, 0);
  assert.equal(result.results.length, 30);
  assert.equal(result.coverage.cataloguedBaseLanguageCount, 30);
  assert.equal(result.coverage.allBaseLanguagesRepresented, true);
  assert.deepEqual([...result.coverage.processedBaseLanguages].sort(),
    LANGUAGE_CATALOG.map(language => language.tag).sort());
  assert.deepEqual(result.coverage.missingBaseLanguages, []);
  assert.equal(result.counts.partialDocuments, 4,
    "zh, ja, th and vi remain partial without approved locale lexicons");

  assert.equal(result.lexicalCoverage.strategy, "mixed");
  assert.equal(result.lexicalCoverage.status, "mixed");
  assert.equal(result.lexicalCoverage.documentCount, 30);
  assert.equal(result.lexicalCoverage.blockLocaleCount, 30);
  assert.equal(result.lexicalCoverage.byBaseLanguage.length, 30);
  assert.ok(result.lexicalCoverage.unclassifiedLexicalRunCount > 0);
  assert.ok(result.lexicalCoverage.wordCandidateCount > 0);
  assert.equal(result.lexicalCoverage.approvedLexiconEntryUses, 0);
  for (const sample of samples) {
    const lexical = result.lexicalCoverage.byBaseLanguage.find(item => item.baseLanguage === sample.tag);
    assert.ok(lexical, sample.tag + ": batch lexical report includes this base language");
    assert.equal(lexical.documentCount, 1, sample.tag);
    assert.equal(lexical.blockLocaleCount, 1, sample.tag);
    if (DICTIONARY_REQUIRED_WORD_BASES.has(sample.tag)) {
      assert.equal(lexical.strategy, "no-approved-lexicon", sample.tag);
      assert.equal(lexical.status, "unclassified", sample.tag);
      assert.equal(lexical.wordCandidateCount, 0, sample.tag);
      assert.ok(lexical.unclassifiedLexicalRunCount > 0, sample.tag);
    } else {
      assert.equal(lexical.strategy, "orthographic-candidate", sample.tag);
      assert.equal(lexical.status, "candidate-only", sample.tag);
      assert.ok(lexical.wordCandidateCount > 0, sample.tag);
      assert.equal(lexical.unclassifiedLexicalRunCount, 0, sample.tag);
    }
  }

  for (let index = 0; index < documents.length; index++) {
    const item = result.results[index];
    assert.equal(item.index, index);
    assert.equal(item.result.status, expectedDocumentStatus(documents[index].languageTag));
    assert.equal(item.result.source.reconstructionExact, true);
    assert.equal(item.result.document.text, samples[index].text);
    assert.equal(item.result.language.baseLanguage, samples[index].tag);
  }
});

test("RUNTIME-30 strict gate detects a duplicated base language and names the missing language", () => {
  const documents = samples.map(sample => ({
    projectId: "runtime-30-strict-duplicate",
    documentId: "document-" + sample.tag,
    revision: 1,
    fileName: sample.tag + ".txt",
    bytes: new TextEncoder().encode(sample.text),
    languageTag: sample.tag
  }));
  const omittedLanguage = documents.at(-1).languageTag;
  documents[documents.length - 1] = { ...documents.at(-1), languageTag: "en" };

  const result = processLanguageDocumentBatch(documents, {
    coveragePolicy: "all-30-base-languages-exactly-once"
  });

  assert.equal(result.status, "partial");
  assert.equal(result.coveragePolicySatisfied, false);
  assert.equal(result.counts.submittedDocuments, 30);
  assert.equal(result.counts.processedDocuments, 30);
  assert.equal(result.coverage.processedBaseLanguageCount, 29);
  assert.deepEqual(result.coverage.duplicateBaseLanguages, ["en"]);
  assert.ok(result.coverage.missingBaseLanguages.includes(omittedLanguage));
  assert.equal(result.results.length, 30,
    "strict coverage failure must not discard independently processed documents");
});

test("RUNTIME-30 strict gate requires 30 distinct base languages while the default accepts a valid subset", () => {
  const sample = samples.find(item => item.tag === "es");
  assert.ok(sample);
  const document = {
    projectId: "runtime-30-strict-subset",
    documentId: "spanish-only",
    revision: 1,
    fileName: "spanish.txt",
    bytes: new TextEncoder().encode(sample.text),
    languageTag: sample.tag
  };

  const defaultResult = processLanguageDocumentBatch([document]);
  assert.equal(defaultResult.status, "complete");
  assert.equal(defaultResult.coveragePolicy, "submitted-documents");
  assert.equal(defaultResult.coveragePolicySatisfied, true);
  assert.equal(defaultResult.coverage.allBaseLanguagesRepresented, false);

  const strictResult = processLanguageDocumentBatch([document], {
    coveragePolicy: "all-30-base-languages-exactly-once"
  });
  assert.equal(strictResult.status, "partial");
  assert.equal(strictResult.coveragePolicySatisfied, false);
  assert.equal(strictResult.coverage.missingBaseLanguages.length, 29);
  assert.equal(strictResult.counts.processedDocuments, 1);
  assert.equal(strictResult.results.length, 1);
});

test("RUNTIME-30 rejects unsupported batch coverage policies and unknown option keys", () => {
  const sample = samples.find(item => item.tag === "en");
  assert.ok(sample);
  const document = {
    projectId: "runtime-30-invalid-options",
    documentId: "english",
    revision: 1,
    fileName: "english.txt",
    bytes: new TextEncoder().encode(sample.text),
    languageTag: sample.tag
  };

  const invalidPolicy = processLanguageDocumentBatch([document], {
    coveragePolicy: "all-languages"
  });
  assert.equal(invalidPolicy.status, "rejected");
  assert.equal(invalidPolicy.error.code, "invalid-batch-options");
  assert.equal(invalidPolicy.coveragePolicySatisfied, false);

  const unknownKey = processLanguageDocumentBatch([document], {
    coveragePolicy: "submitted-documents",
    skipValidation: true
  });
  assert.equal(unknownKey.status, "rejected");
  assert.equal(unknownKey.error.code, "invalid-batch-options");
});

test("RUNTIME-30 un documento inválido no detiene los otros idiomas del lote", () => {
  const validEnglish = samples.find(sample => sample.tag === "en");
  const validSpanish = samples.find(sample => sample.tag === "es");
  assert.ok(validEnglish && validSpanish);
  const invalid = {
    projectId: "runtime-30-batch-isolation",
    documentId: "invalid-locale",
    revision: 1,
    fileName: "invalid.txt",
    bytes: new TextEncoder().encode("This locale is deliberately unsupported."),
    languageTag: "xx"
  };
  const result = processLanguageDocumentBatch([
    {
      projectId: "runtime-30-batch-isolation",
      documentId: "english",
      revision: 1,
      fileName: "english.txt",
      bytes: new TextEncoder().encode(validEnglish.text),
      languageTag: "en"
    },
    invalid,
    {
      projectId: "runtime-30-batch-isolation",
      documentId: "spanish",
      revision: 1,
      fileName: "spanish.txt",
      bytes: new TextEncoder().encode(validSpanish.text),
      languageTag: "es"
    }
  ]);

  assert.equal(result.status, "partial");
  assert.equal(result.results.length, 3);
  assert.equal(result.results[1].index, 1);
  assert.equal(result.results[1].result.status, "rejected");
  assert.equal(result.results[0].result.status, "complete");
  assert.equal(result.results[2].result.status, "complete");
  assert.equal(result.counts.processedDocuments, 2,
    "only complete/partial results count as processed documents");
  assert.equal(result.counts.completeDocuments, 2);
  assert.equal(result.counts.rejectedDocuments, 1);
  assert.deepEqual(result.coverage.processedBaseLanguages, ["en", "es"]);
  assert.equal(result.coverage.processedBaseLanguageCount, 2);
  assert.equal(result.coverage.allBaseLanguagesRepresented, false);
  assert.equal(result.lexicalCoverage.strategy, "orthographic-candidate");
  assert.equal(result.lexicalCoverage.status, "candidate-only");
  assert.equal(result.lexicalCoverage.documentCount, 2);
  assert.equal(result.lexicalCoverage.blockLocaleCount, 2);
  assert.deepEqual(result.lexicalCoverage.byBaseLanguage.map(item => item.baseLanguage), ["en", "es"]);
});

test("RUNTIME-30 limita el tamaño del lote y rechaza entradas vacías o no-listas", () => {
  const empty = processLanguageDocumentBatch([]);
  assert.equal(empty.status, "rejected");
  assert.equal(empty.error.code, "empty-batch");
  assert.equal(empty.lexicalCoverage.status, "not-applicable");
  assert.deepEqual(empty.lexicalCoverage.byBaseLanguage, []);

  const nonList = processLanguageDocumentBatch({ documents: [] });
  assert.equal(nonList.status, "rejected");
  assert.equal(nonList.error.code, "invalid-batch-input");

  const oversized = processLanguageDocumentBatch(
    Array.from({ length: MAX_LANGUAGE_DOCUMENT_RUNTIME_BATCH_DOCUMENTS + 1 }, () => ({}))
  );
  assert.equal(oversized.status, "rejected");
  assert.equal(oversized.error.code, "batch-document-limit-exceeded");
  assert.equal(oversized.counts.submittedDocuments, 31);
});
