import test from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGE_CATALOG,
  LANGUAGE_PUNCTUATION_POLICIES,
  analyzeLanguagePunctuation
} from "../dist/index.js";

function analyze(languageTag, text, startUtf16 = 0) {
  return analyzeLanguagePunctuation({
    projectId:"punctuation-runtime-tests",
    documentId:"punctuation-" + languageTag,
    revision:1,
    blockId:"block-1",
    startUtf16,
    text,
    languageTag
  });
}

test("has one explicit first-party candidate punctuation policy for each of the 30 base languages", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length,30);
  assert.deepEqual(
    LANGUAGE_PUNCTUATION_POLICIES.map(item=>item.baseLanguage),
    LANGUAGE_CATALOG.map(item=>item.tag)
  );
  for (const policy of LANGUAGE_PUNCTUATION_POLICIES) {
    assert.ok(policy.decimalSeparators.length > 0, policy.baseLanguage + ": decimal separator policy");
    assert.ok(policy.groupingSeparators.length > 0, policy.baseLanguage + ": grouping separator policy");
    assert.ok(policy.decimalSeparators.every(value => value.length > 0), policy.baseLanguage);
    assert.ok(policy.groupingSeparators.every(value => value.length > 0), policy.baseLanguage);
  }
});


test("applies six regional number-format candidates without changing source offsets", () => {
  const cases = [
    { tag: "de-CH", text: "Betrag: 1'234.56 CHF. Ende.", decimal: ".", grouping: "'" },
    { tag: "de-AT", text: "Betrag: 1\u00a0234,56 €. Ende.", decimal: ",", grouping: "\u00a0" },
    { tag: "es-419", text: "Total: 1,234.56. Fin.", decimal: ".", grouping: "," },
    { tag: "fr-CA", text: "Total : 1\u00a0234,56 $. Fin.", decimal: ",", grouping: "\u00a0" },
    { tag: "it-CH", text: "Importo: 1'234.56 CHF. Fine.", decimal: ".", grouping: "'" },
    { tag: "pt-PT", text: "Total: 1\u00a0234,56 €. Fim.", decimal: ",", grouping: "\u00a0" }
  ];

  for (const sample of cases) {
    const startUtf16 = 41;
    const result = analyze(sample.tag, sample.text, startUtf16);
    assert.equal(result.status, "complete", sample.tag);
    assert.equal(result.localePolicyScope, "variant-specific-candidate", sample.tag);
    assert.equal(result.regionalVariantRulesApplied, true, sample.tag);

    const decimalSignals = result.signals.filter(signal => signal.kind === "decimal-separator");
    const groupingSignals = result.signals.filter(signal => signal.kind === "numeric-group-separator");
    assert.equal(decimalSignals.length, 1, sample.tag + ": decimal");
    assert.equal(groupingSignals.length, 1, sample.tag + ": grouping");
    assert.equal(decimalSignals[0].text, sample.decimal, sample.tag);
    assert.equal(groupingSignals[0].text, sample.grouping, sample.tag);
    assert.equal(decimalSignals[0].sentenceBoundaryCandidate, false, sample.tag);
    assert.equal(groupingSignals[0].sentenceBoundaryCandidate, false, sample.tag);
    assert.equal(decimalSignals[0].suppressionReason, "decimal-number", sample.tag);
    assert.equal(groupingSignals[0].suppressionReason, "numeric-number-format", sample.tag);

    for (const signal of result.signals) {
      assert.equal(signal.text, sample.text.slice(signal.startUtf16 - startUtf16, signal.endUtf16 - startUtf16),
        sample.tag + ": each signal must preserve the exact source slice");
    }
  }
});

test("unoverridden regional variants continue to inherit the base-language candidate policy", () => {
  const cases = [
    { tag: "de-DE", text: "Betrag: 1.234,56 €. Ende." },
    { tag: "es-ES", text: "Total: 1.234,56 €. Fin." },
    { tag: "fr-FR", text: "Total : 1\u202f234,56 €. Fin." },
    { tag: "pt-BR", text: "Total: 1.234,56 €. Fim." }
  ];
  for (const sample of cases) {
    const result = analyze(sample.tag, sample.text, 13);
    assert.equal(result.status, "complete", sample.tag);
    assert.equal(result.localePolicyScope, "base-language-inherited", sample.tag);
    assert.equal(result.regionalVariantRulesApplied, false, sample.tag);
    assert.equal(result.signals.filter(signal => signal.kind === "decimal-separator").length, 1, sample.tag);
    assert.equal(result.signals.filter(signal => signal.kind === "numeric-group-separator").length, 1, sample.tag);
  }
});

test("Chinese and Japanese use ideographic terminal and clause separators", () => {
  const chinese=analyze("zh-Hans","你好，世界。你好吗？");
  assert.equal(chinese.status,"complete");
  assert.equal(chinese.counts["sentence-terminal"],1);
  assert.equal(chinese.counts["question-mark"],1);
  assert.equal(chinese.counts["clause-separator"],1);
  const japanese=analyze("ja-JP","今日は、雨です。");
  assert.equal(japanese.status,"complete");
  assert.equal(japanese.counts["sentence-terminal"],1);
  assert.equal(japanese.counts["clause-separator"],1);
});

test("Arabic, Urdu and Persian preserve their distinct question and comma signals", () => {
  const arabic=analyze("ar-EG","هل وصلت؟ نعم، وصلت.");
  assert.equal(arabic.status,"complete");
  assert.equal(arabic.counts["question-mark"],1);
  assert.equal(arabic.counts["clause-separator"],1);
  const urdu=analyze("ur-PK","کیا آپ آئے؟ جی، میں آیا۔");
  assert.equal(urdu.status,"complete");
  assert.equal(urdu.counts["question-mark"],1);
  assert.ok(urdu.signals.some(s=>s.text==="۔"&&s.kind==="sentence-terminal"));
  const persian=analyze("fa-IR","آیا می‌آیید؟ بله، می‌آیم.");
  assert.equal(persian.status,"complete");
  assert.equal(persian.counts["question-mark"],1);
  assert.equal(persian.counts["clause-separator"],1);
});

test("Indic scripts recognize danda and double danda where declared", () => {
  const hindi=analyze("hi-IN","वह आया। फिर चला गया॥");
  assert.equal(hindi.status,"complete");
  assert.equal(hindi.counts["sentence-terminal"],2);
  const bengali=analyze("bn-BD","সে এল। তারপর গেল॥");
  assert.equal(bengali.status,"complete");
  assert.equal(bengali.counts["sentence-terminal"],2);
});

test("Greek semicolon is a question mark candidate rather than a generic clause comma", () => {
  const result=analyze("el-GR","Πού είναι; Εδώ.");
  assert.equal(result.status,"complete");
  assert.equal(result.counts["question-mark"],1);
  assert.equal(result.counts["sentence-terminal"],1);
  assert.equal(result.counts["clause-separator"],0);
});

test("Spanish opening question and exclamation signs are opening delimiters", () => {
  const result=analyze("es-ES","¿Vienes? ¡Qué bien!");
  assert.equal(result.status,"complete");
  assert.equal(result.counts["opening-delimiter"],2);
  assert.equal(result.counts["question-mark"],1);
  assert.equal(result.counts["exclamation-mark"],1);
});

test("Thai abbreviation/pause marker is surfaced separately from sentence punctuation", () => {
  const result=analyze("th-TH","เช่น ก.ฯ");
  assert.equal(result.status,"complete");
  assert.ok(result.signals.some(s=>s.text==="ฯ"&&s.kind==="pause-or-abbreviation"));
});

test("all punctuation signal spans are exact absolute UTF-16 slices", () => {
  const text="🦊 ¿Qué tal? คาเฟ่。";
  const start=23;
  const result=analyze("es",text,start);
  assert.equal(result.status,"complete");
  for(const signal of result.signals) {
    assert.equal(signal.text,text.slice(signal.startUtf16-start,signal.endUtf16-start));
    assert.equal(signal.endUtf16-signal.startUtf16,signal.text.length);
  }
  assert.equal(result.source.startUtf16,start);
  assert.equal(result.source.endUtf16,start+text.length);
});

test("does not mutate text and tags candidates as non-normative", () => {
  const text="Wait... Really?";
  const original=text;
  const result=analyze("en-US",text);
  assert.equal(result.status,"complete");
  assert.equal(text,original);
  assert.equal(result.policyStatus,"candidate-project-rules");
  assert.equal(result.language.isVariant,true);
  assert.equal(result.localePolicyScope,"base-language-inherited");
  assert.equal(result.regionalVariantRulesApplied,false);
  const base = analyze("en", text);
  assert.equal(base.status, "complete");
  assert.equal(base.language.isVariant, false);
  assert.equal(base.localePolicyScope, "base-language-native");
  assert.equal(base.regionalVariantRulesApplied, false);
  assert.ok(result.limitations.some(x=>x.includes("requieren revisión")));
});


test("declara explícitamente cuando los tags regionales heredan reglas del idioma base", () => {
  for (const [tag, base] of [
    ["de-DE", "de"],
    ["fr-FR", "fr"],
    ["es-MX", "es"],
    ["en-GB", "en"],
    ["pt-BR", "pt"],
    ["zh-Hant", "zh"]
  ]) {
    const result = analyze(tag, "Value 1,234.56.");
    assert.equal(result.status, "complete", tag);
    assert.equal(result.language.requestedTag, tag);
    assert.equal(result.language.baseLanguage, base);
    assert.equal(result.language.isVariant, true);
    assert.equal(result.localePolicyScope, "base-language-inherited");
    assert.equal(result.regionalVariantRulesApplied, false);
  }
});

test("rejects unsupported locales, malformed UTF-16, and budget overflow", () => {
  assert.equal(analyze("en-XX","Hello.").status,"rejected");
  assert.equal(analyze("und","Hello.").status,"rejected");
  assert.equal(analyze("en","bad\ud800text").status,"rejected");
  const long=analyzeLanguagePunctuation({
    projectId:"p",documentId:"d",revision:1,blockId:"b",startUtf16:0,text:"too long",
    languageTag:"en",limits:{maxTextUnits:3}
  });
  assert.equal(long.status,"rejected");
  assert.equal(long.error.code,"text-budget-exceeded");
});


test("clasifica separadores decimales y de agrupación según cada idioma", () => {
  const cases = [
    ["en-US", "Value 1,234.56."],
    ["es-ES", "Valor 1.234,56."],
    ["de-DE", "Betrag 1.234,56."],
    ["fr-FR", "Montant 1 234,56."],
    ["tr-TR", "Tutar 1.234,56."],
    ["ar-EG", "القيمة ١٬٢٣٤٫٥٦."],
    ["ur-PK", "رقم ۱٬۲۳۴٫۵۶۔"],
    ["zh-Hans", "数值１，２３４．５６。"]
  ];
  for (const [tag, text] of cases) {
    const result = analyze(tag, text, 120);
    assert.equal(result.status, "complete", tag);
    const decimals = result.signals.filter((signal) => signal.kind === "decimal-separator");
    const groupings = result.signals.filter((signal) => signal.kind === "numeric-group-separator");
    assert.equal(decimals.length, 1, tag + ": decimal separator");
    assert.equal(groupings.length, 1, tag + ": grouping separator");
    assert.equal(decimals[0].sentenceBoundaryCandidate, false);
    assert.equal(decimals[0].suppressionReason, "decimal-number");
    assert.equal(groupings[0].sentenceBoundaryCandidate, false);
    assert.equal(groupings[0].suppressionReason, "numeric-number-format");
    for (const signal of result.signals) {
      assert.equal(signal.text, text.slice(signal.startUtf16 - 120, signal.endUtf16 - 120), tag);
    }
    const terminal = result.signals.filter((signal) => signal.kind === "sentence-terminal");
    assert.equal(terminal.length, 1, tag);
    assert.equal(terminal[0].sentenceBoundaryCandidate, true);
  }
});


test("las 30 políticas base separan decimal, agrupación y terminación sin perder offsets", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length, 30);
  for (const policy of LANGUAGE_PUNCTUATION_POLICIES) {
    const decimal = policy.decimalSeparators[0];
    const grouping = policy.groupingSeparators[0];
    const terminal = policy.sentenceTerminators[0];
    assert.ok(decimal && grouping && terminal, policy.baseLanguage + ": complete numeric punctuation policy");
    assert.notEqual(decimal, grouping, policy.baseLanguage + ": decimal/grouping must differ");
    const text = "1" + grouping + "234" + decimal + "56" + terminal;
    const result = analyze(policy.baseLanguage, text, 40);
    assert.equal(result.status, "complete", policy.baseLanguage);
    const decimalSignals = result.signals.filter(signal => signal.kind === "decimal-separator");
    const groupingSignals = result.signals.filter(signal => signal.kind === "numeric-group-separator");
    const terminalSignals = result.signals.filter(signal => signal.kind === "sentence-terminal");
    assert.equal(decimalSignals.length, 1, policy.baseLanguage + ": decimal");
    assert.equal(groupingSignals.length, 1, policy.baseLanguage + ": grouping");
    assert.equal(terminalSignals.length, 1, policy.baseLanguage + ": terminator");
    assert.equal(decimalSignals[0].startUtf16, 40 + 1 + grouping.length + 3);
    assert.equal(groupingSignals[0].startUtf16, 41);
    assert.equal(decimalSignals[0].sentenceBoundaryCandidate, false);
    assert.equal(groupingSignals[0].sentenceBoundaryCandidate, false);
    assert.equal(terminalSignals[0].sentenceBoundaryCandidate, true);
    for (const signal of result.signals) {
      assert.equal(signal.text, text.slice(signal.startUtf16 - 40, signal.endUtf16 - 40), policy.baseLanguage);
    }
  }
});

test("el formato numérico no elimina ni reescribe el texto fuente", () => {
  const text = "Importe: 1.234,56 €; total.";
  const result = analyze("es", text);
  assert.equal(result.status, "complete");
  assert.equal(text, "Importe: 1.234,56 €; total.");
  assert.deepEqual(
    result.signals.filter((signal) => signal.kind === "numeric-group-separator" || signal.kind === "decimal-separator")
      .map((signal) => signal.text),
    [".", ","]
  );
});

test("Tamil, Urdu and Hindi native numbers keep decimal/group separators from becoming sentence boundaries", () => {
  const cases = [
    {
      tag: "ta-IN",
      text: "மொத்தம் −௧,௨௩௪.௫௬%."
    },
    {
      tag: "ur-PK",
      text: "قیمت ₨−۱۲٬۳۴۵٫۶۷٪۔",
    },
    {
      tag: "hi-IN",
      text: "कुल ₹−१२,३४५.६७%।"
    },
    {
      tag: "ar-EG",
      text: "الإجمالي −١٬٢٣٤٫٥٦؉."
    }
  ];

  for (const sample of cases) {
    const startUtf16 = 61;
    const result = analyze(sample.tag, sample.text, startUtf16);
    assert.equal(result.status, "complete", sample.tag);
    const decimals = result.signals.filter(signal => signal.kind === "decimal-separator");
    const groupings = result.signals.filter(signal => signal.kind === "numeric-group-separator");
    assert.equal(decimals.length, 1, sample.tag + ": exactly one decimal signal");
    assert.equal(groupings.length, 1, sample.tag + ": exactly one grouping signal");
    assert.equal(decimals[0].sentenceBoundaryCandidate, false, sample.tag + ": decimal is not a sentence end");
    assert.equal(groupings[0].sentenceBoundaryCandidate, false, sample.tag + ": grouping is not a sentence end");
    const terminals = result.signals.filter(signal => signal.kind === "sentence-terminal");
    assert.equal(terminals.length, 1, sample.tag + ": only the final sentence terminator");
    assert.equal(terminals[0].sentenceBoundaryCandidate, true, sample.tag + ": final terminator remains active");
    for (const signal of result.signals) {
      assert.equal(signal.text, sample.text.slice(signal.startUtf16 - startUtf16, signal.endUtf16 - startUtf16),
        sample.tag + ": exact UTF-16 source slice");
    }
  }
});

test("does not promote known abbreviations and decimal points to sentence boundaries", () => {
  const english=analyze("en","Dr. Smith measured 3.14 cm. Next.");
  assert.equal(english.status,"complete");
  const doctor=english.signals.find(s=>s.text==="."&&s.startUtf16===2);
  assert.ok(doctor);
  assert.equal(doctor.kind,"pause-or-abbreviation");
  assert.equal(doctor.sentenceBoundaryCandidate,false);
  assert.equal(doctor.suppressionReason,"known-abbreviation");

  const decimal=english.signals.find(s=>s.kind==="decimal-separator");
  assert.ok(decimal);
  assert.equal(decimal.text,".");
  assert.equal(decimal.sentenceBoundaryCandidate,false);
  assert.equal(decimal.suppressionReason,"decimal-number");

  const final=english.signals.filter(s=>s.kind==="sentence-terminal");
  assert.equal(final.length,2);
  assert.ok(final.every(s=>s.sentenceBoundaryCandidate===true));

  const german=analyze("de","z.B. im Text. Weiter.");
  const abbreviationDots=german.signals.filter(s=>s.kind==="pause-or-abbreviation");
  assert.equal(abbreviationDots.length,2);
  assert.ok(abbreviationDots.every(s=>s.sentenceBoundaryCandidate===false));
});

test("CJK sentence-terminal candidates can be adjacent without whitespace", () => {
  for (const [tag,text] of [["zh-Hans","你好。你来。"],["ja-JP","雨です。帰ります。"]]) {
    const result=analyze(tag,text);
    assert.equal(result.status,"complete");
    const terminals=result.signals.filter(s=>s.kind==="sentence-terminal");
    assert.equal(terminals.length,2,tag);
    assert.ok(terminals.every(s=>s.sentenceBoundaryCandidate),tag);
  }
});

test("does not promote a Western period followed immediately by a letter to a boundary", () => {
  const result=analyze("en","version.next");
  const period=result.signals.find(s=>s.text===".");
  assert.ok(period);
  assert.equal(period.sentenceBoundaryCandidate,false);
  assert.equal(period.suppressionReason,"missing-boundary-spacing");
});



test("suppresses every declared first-party abbreviation candidate across the 30 base-language policies", () => {
  const policiesWithAbbreviations = LANGUAGE_PUNCTUATION_POLICIES.filter(policy => policy.abbreviations.length > 0);
  assert.ok(policiesWithAbbreviations.length >= 25, "abbreviation data remains available for most base languages");

  let checkedAbbreviations = 0;
  for (const policy of policiesWithAbbreviations) {
    for (const abbreviation of policy.abbreviations) {
      const startUtf16 = 37;
      const text = abbreviation + ". Next.";
      const result = analyze(policy.baseLanguage, text, startUtf16);
      assert.equal(result.status, "complete", policy.baseLanguage + "/" + abbreviation);

      const abbreviationPunctuationCount = [...abbreviation].filter(char => /\p{Punctuation}/u.test(char)).length + 1;
      const suppressed = result.signals.filter(signal =>
        signal.kind === "pause-or-abbreviation" &&
        signal.suppressionReason === "known-abbreviation" &&
        signal.startUtf16 >= startUtf16 &&
        signal.startUtf16 < startUtf16 + abbreviation.length + 1
      );
      assert.equal(suppressed.length, abbreviationPunctuationCount,
        policy.baseLanguage + "/" + abbreviation + ": every abbreviation dot is suppressed");

      const sentenceEnd = result.signals.find(signal =>
        signal.kind === "sentence-terminal" &&
        signal.startUtf16 === startUtf16 + text.length - 1
      );
      assert.ok(sentenceEnd, policy.baseLanguage + "/" + abbreviation + ": final sentence terminal");
      assert.equal(sentenceEnd.sentenceBoundaryCandidate, true,
        policy.baseLanguage + "/" + abbreviation + ": final sentence terminal remains active");

      for (const signal of result.signals) {
        assert.equal(signal.text, text.slice(signal.startUtf16 - startUtf16, signal.endUtf16 - startUtf16),
          policy.baseLanguage + "/" + abbreviation + ": exact UTF-16 span");
      }
      checkedAbbreviations++;
    }
  }
  assert.ok(checkedAbbreviations >= 100, "all declared abbreviation entries were exercised");
});


test("reconoce abreviaturas Unicode en forma descompuesta sin cambiar los offsets de origen", () => {
  const startUtf16 = 37;
  const text = "Consulte el nu\u0301m. 12 antes de continuar. Después.";
  const result = analyze("es", text, startUtf16);
  assert.equal(result.status, "complete");

  const abbreviationStart = text.indexOf("nu\u0301m");
  const periodOffset = startUtf16 + abbreviationStart + "nu\u0301m".length;
  const period = result.signals.find(signal => signal.startUtf16 === periodOffset);
  assert.ok(period, "el punto original debe seguir teniendo su span");
  assert.equal(period.text, ".");
  assert.equal(period.kind, "pause-or-abbreviation");
  assert.equal(period.sentenceBoundaryCandidate, false);
  assert.equal(period.suppressionReason, "known-abbreviation");

  for (const signal of result.signals) {
    assert.equal(signal.text, text.slice(signal.startUtf16 - startUtf16, signal.endUtf16 - startUtf16),
      "la señal conserva el fragmento literal y los offsets UTF-16 originales");
  }
});


test("clasifica geresh y gershayim como marcas internas de abreviaturas hebreas", () => {
  const startUtf16 = 53;
  const text = "ד״ר כהן הגיע, ואז פגש את גב׳ לוי ענתה. אחר כך נפרדו.";
  const result = analyze("he", text, startUtf16);
  assert.equal(result.status, "complete");

  for (const marker of ["״", "׳"]) {
    const localOffset = text.indexOf(marker);
    assert.ok(localOffset >= 0, "la muestra debe incluir " + marker);
    const signal = result.signals.find(item => item.startUtf16 === startUtf16 + localOffset);
    assert.ok(signal, "la marca hebrea debe producir una señal");
    assert.equal(signal.text, marker);
    assert.equal(signal.kind, "pause-or-abbreviation");
    assert.equal(signal.sentenceBoundaryCandidate, false);
    assert.equal(signal.suppressionReason, "known-abbreviation");
  }

  const commaOffset = text.indexOf(",");
  const comma = result.signals.find(item => item.startUtf16 === startUtf16 + commaOffset);
  assert.ok(comma);
  assert.equal(comma.kind, "clause-separator",
    "una coma después de la abreviatura no debe confundirse con puntuación interna");

  const terminators = result.signals.filter(item => item.kind === "sentence-terminal");
  assert.equal(terminators.length, 2);
  assert.ok(terminators.every(item => item.sentenceBoundaryCandidate));
  for (const signal of result.signals) {
    assert.equal(signal.text, text.slice(signal.startUtf16 - startUtf16, signal.endUtf16 - startUtf16));
  }
});


test("does not recognize declared abbreviations when embedded in a longer word", () => {
  const policiesWithAbbreviations = LANGUAGE_PUNCTUATION_POLICIES.filter(policy => policy.abbreviations.length > 0);
  let checkedContexts = 0;

  for (const policy of policiesWithAbbreviations) {
    for (const abbreviation of policy.abbreviations) {
      const contexts = [
        "x" + abbreviation + ". Next.",
        abbreviation + "x. Next."
      ];
      for (const text of contexts) {
        const result = analyze(policy.baseLanguage, text, 19);
        assert.equal(result.status, "complete", policy.baseLanguage + "/" + abbreviation);
        assert.equal(
          result.signals.some(signal =>
            signal.kind === "pause-or-abbreviation" && signal.suppressionReason === "known-abbreviation"
          ),
          false,
          policy.baseLanguage + "/" + abbreviation + ": " + text + ": embedded form must not match"
        );
        for (const signal of result.signals) {
          assert.equal(signal.text, text.slice(signal.startUtf16 - 19, signal.endUtf16 - 19),
            policy.baseLanguage + "/" + abbreviation + ": exact UTF-16 span");
        }
        checkedContexts++;
      }
    }
  }
  assert.ok(checkedContexts >= 300, "both left- and right-embedded contexts are exercised for every abbreviation");
});


test("rechaza overflow de offsets absolutos antes de emitir spans de puntuación", () => {
  const overflow = analyzeLanguagePunctuation({
    projectId: "p",
    documentId: "overflow",
    revision: 1,
    blockId: "body",
    startUtf16: Number.MAX_SAFE_INTEGER,
    text: ".",
    languageTag: "en"
  });
  assert.equal(overflow.status, "rejected");
  assert.equal(overflow.error.code, "source-offset-overflow");

  const emptyAtSafeEdge = analyzeLanguagePunctuation({
    projectId: "p",
    documentId: "empty-safe-edge",
    revision: 1,
    blockId: "body",
    startUtf16: Number.MAX_SAFE_INTEGER,
    text: "",
    languageTag: "en"
  });
  assert.equal(emptyAtSafeEdge.status, "complete");
  assert.equal(emptyAtSafeEdge.source.endUtf16, Number.MAX_SAFE_INTEGER);
  assert.equal(emptyAtSafeEdge.signals.length, 0);
});


test("el analizador de puntuación contiene getters y proxies hostiles", () => {
  const input = {
    projectId: "p",
    documentId: "d",
    revision: 1,
    blockId: "b",
    startUtf16: 0,
    text: "A sentence.",
    languageTag: "en"
  };
  Object.defineProperty(input, "text", {
    enumerable: true,
    get() { throw new Error("private text getter"); }
  });
  const getterResult = analyzeLanguagePunctuation(input);
  assert.equal(getterResult.status, "rejected");
  assert.equal(getterResult.error.code, "invalid-input");
  assert.equal(getterResult.error.message.includes("private text getter"), false);

  const proxy = new Proxy({}, {
    get(_target, property) {
      if (property === "projectId") throw new Error("punctuation proxy trap");
      return undefined;
    }
  });
  const proxyResult = analyzeLanguagePunctuation(proxy);
  assert.equal(proxyResult.status, "rejected");
  assert.equal(proxyResult.error.code, "invalid-input");
});


test("audits declared paired delimiters for all 30 base-language policies", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length, 30);
  for (const policy of LANGUAGE_PUNCTUATION_POLICIES) {
    const opening = policy.openingDelimiters[0];
    const closing = policy.closingDelimiters[0];
    assert.ok(opening && closing, policy.baseLanguage + ": declared pair");
    const startUtf16 = 73;
    const text = "Before " + opening + "inside" + closing + " after.";
    const result = analyze(policy.baseLanguage, text, startUtf16);
    assert.equal(result.status, "complete", policy.baseLanguage);
    assert.equal(result.schemaVersion, "1.1.0", policy.baseLanguage);
    assert.equal(result.policyVersion, "0.2.8", policy.baseLanguage);
    assert.ok(result.delimiterAudit.supportedPairTypes > 0, policy.baseLanguage);
    assert.equal(result.delimiterAudit.balanced, true, policy.baseLanguage);
    assert.equal(result.delimiterAudit.matchedPairCount, 1, policy.baseLanguage);
    assert.equal(result.delimiterAudit.unmatchedOpeningDelimiters.length, 0, policy.baseLanguage);
    assert.equal(result.delimiterAudit.unmatchedClosingDelimiters.length, 0, policy.baseLanguage);
    for (const signal of result.signals) {
      assert.equal(signal.text, text.slice(signal.startUtf16 - startUtf16, signal.endUtf16 - startUtf16),
        policy.baseLanguage + ": exact source span");
    }

    const unbalancedText = "Before " + opening + "inside";
    const unbalanced = analyze(policy.baseLanguage, unbalancedText, startUtf16);
    assert.equal(unbalanced.status, "complete", policy.baseLanguage);
    assert.equal(unbalanced.delimiterAudit.balanced, false, policy.baseLanguage);
    assert.equal(unbalanced.delimiterAudit.unmatchedOpeningDelimiters.length, 1, policy.baseLanguage);
    assert.equal(unbalanced.delimiterAudit.unmatchedClosingDelimiters.length, 0, policy.baseLanguage);
    assert.equal(unbalanced.delimiterAudit.unmatchedOpeningDelimiters[0].text, opening, policy.baseLanguage);
    assert.equal(unbalanced.delimiterAudit.unmatchedOpeningDelimiters[0].startUtf16,
      startUtf16 + "Before ".length, policy.baseLanguage);
  }
});

test("audits nested pairs, crossed delimiters and apostrophes without losing source spans", () => {
  const nestedText = "Outer «inner “quoted” text» end.";
  const nested = analyze("en", nestedText, 41);
  assert.equal(nested.status, "complete");
  assert.equal(nested.delimiterAudit.balanced, true);
  assert.equal(nested.delimiterAudit.matchedPairCount, 2);

  const mismatchedText = "([)]";
  const mismatched = analyze("en", mismatchedText, 90);
  assert.equal(mismatched.status, "complete");
  assert.equal(mismatched.delimiterAudit.balanced, false);
  assert.equal(mismatched.delimiterAudit.matchedPairCount, 1);
  assert.equal(mismatched.delimiterAudit.unmatchedClosingDelimiters.length, 1);
  assert.equal(mismatched.delimiterAudit.unmatchedOpeningDelimiters.length, 1);
  assert.equal(mismatched.delimiterAudit.unmatchedClosingDelimiters[0].startUtf16, 92);
  assert.equal(mismatched.delimiterAudit.unmatchedOpeningDelimiters[0].startUtf16, 90);

  for (const sample of [
    { tag: "fr", text: "L’homme garde le carnet." },
    { tag: "fr", text: "“L’homme garde le carnet.”" },
    { tag: "es", text: "¿Vienes? ¡Sí!" },
    { tag: "ar", text: "النص (بين قوسين) ثم انتهى." }
  ]) {
    const result = analyze(sample.tag, sample.text, 113);
    assert.equal(result.status, "complete", sample.tag);
    assert.equal(result.delimiterAudit.balanced, true, sample.tag);
  }
});


test("los separadores numéricos solo se activan entre dígitos decimales Unicode Nd",()=>{
 const text="Ⅳ.Ⅴ ²,³ y 1,234.56";const result=analyze("en",text);
 assert.equal(result.status,"complete");
 const romanDot=result.signals.find(s=>s.startUtf16===text.indexOf("."));
 assert.equal(romanDot?.kind,"sentence-terminal");assert.equal(romanDot?.sentenceBoundaryCandidate,false);
 const superscriptComma=result.signals.find(s=>s.startUtf16===text.indexOf(","));
 assert.equal(superscriptComma?.kind,"clause-separator");
 assert.ok(result.signals.some(s=>s.kind==="numeric-group-separator"&&s.startUtf16===text.indexOf(",",text.indexOf("1,234"))));
 assert.ok(result.signals.some(s=>s.kind==="decimal-separator"&&s.startUtf16===text.lastIndexOf(".")));
});
