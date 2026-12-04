import test from "node:test";
import assert from "node:assert/strict";
import { segmentLanguageText, LANGUAGE_SEGMENTATION_SCHEMA_VERSION, LANGUAGE_SEGMENTATION_ENGINE_VERSION, DEFAULT_LANGUAGE_SEGMENTATION_SEGMENTS } from "../dist/language-segmenter.js";
import { LANGUAGE_CATALOG, resolveLanguageTag } from "../dist/language-catalog.js";
import { LANGUAGE_PUNCTUATION_POLICIES } from "../dist/language-punctuation-policy.js";
const base = (overrides = {}) => ({
  projectId:"project-1", documentId:"document-1", revision:4, blockId:"block-1",
  startUtf16:0, text:"The moon and stars.", granularity:"word", languageTag:"en", ...overrides
});
function assertCoverage(result, original) {
  assert.ok(result.status === "complete" || result.status === "partial");
  const text = result.segments.map((p)=>p.text).join("") + result.omissions.map((o)=>original.slice(o.startUtf16-result.source.startUtf16,o.endUtf16-result.source.startUtf16)).join("");
  assert.equal(text, original);
}
function withIntlSegmenterOverride(value, operation) {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor, "Intl.Segmenter debe existir para restaurar su descriptor");
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value });
    return operation();
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
}
test("inglés conserva texto y offsets absolutos",()=>{
  const text="The moon, and stars.", r=segmentLanguageText(base({text,startUtf16:40,documentTextLengthUtf16:200}));
  assert.equal(r.status,"complete"); assert.equal(r.schemaVersion,LANGUAGE_SEGMENTATION_SCHEMA_VERSION);
  assert.equal(r.source.endUtf16,40+text.length); assert.equal(r.segments.map((p)=>p.text).join(""),text);
  assert.ok(r.segments.some((p)=>p.kind==="word"&&p.isWordLike===true));
  assert.ok(r.segments.some((p)=>p.kind==="whitespace")); assert.ok(r.segments.some((p)=>p.kind==="punctuation"));
  assert.equal(r.lexicalCoverage.strategy,"orthographic-candidate");
  assert.equal(r.lexicalCoverage.status,"candidate-only");
  assert.equal(r.lexicalCoverage.wordCandidateCount,4);
  assert.equal(r.lexicalCoverage.unclassifiedLexicalRunCount,0);
  assert.equal(r.lexicalCoverage.approvedLexiconEntryCount,0);
  assert.deepEqual(r.lexicalCoverage.byLocale.map(item=>item.languageTag),["en"]);
  for(const p of r.segments) assert.equal(p.text,text.slice(p.startUtf16-40,p.endUtf16-40));
});
test("CJK y tailandés requieren diccionario propio y no delegan en ICU/CLDR", () => {
  const samples = [
    { languageTag: "zh-Hans", text: "你好，世界。" },
    { languageTag: "ja-JP", text: "私はAIを使います。" },
    { languageTag: "th-TH", text: "ภาษาไทยไม่มีช่องว่าง" }
  ];
  for (const sample of samples) {
    const result = segmentLanguageText(base({
      blockId: sample.languageTag,
      text: sample.text,
      languageTag: sample.languageTag,
      granularity: "word"
    }));
    assert.equal(result.status, "partial", sample.languageTag + ": no lexical boundaries guessed");
    assert.equal(result.lexicalCoverage.strategy, "no-approved-lexicon", sample.languageTag);
    assert.equal(result.lexicalCoverage.status, "unclassified", sample.languageTag);
    assert.equal(result.lexicalCoverage.wordCandidateCount, 0, sample.languageTag);
    assert.ok(result.lexicalCoverage.unclassifiedLexicalRunCount > 0, sample.languageTag);
    assert.equal(result.lexicalCoverage.approvedLexiconEntryCount, 0, sample.languageTag);
    assert.equal(result.lexicalCoverage.byLocale[0]?.languageTag, sample.languageTag);
    assert.equal(result.segmenter, "project-owned", sample.languageTag + ": no host segmenter");
    assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")),
      sample.languageTag + ": explicit first-party dictionary gate");
    assert.ok(result.segments.some(piece => piece.kind === "other"),
      sample.languageTag + ": unknown lexical run preserved");
    assert.equal(result.segments.some(piece => piece.kind === "word"), false,
      sample.languageTag + ": no fabricated lexical tokens");
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text);
  }
});

test("sin léxico aprobado, zh/ja/th conservan secuencias como other y devuelven partial", () => {
  const samples = [
    { languageTag: "zh-Hans", text: "你好，世界。" },
    { languageTag: "ja-JP", text: "私はAIを使います。" },
    { languageTag: "th-TH", text: "ภาษาไทยไม่มีช่องว่าง" }
  ];

  withIntlSegmenterOverride(undefined, () => {
    for (const sample of samples) {
      const result = segmentLanguageText(base({
        blockId: sample.languageTag,
        text: sample.text,
        languageTag: sample.languageTag,
        granularity: "word"
      }));
      assert.equal(result.engineVersion, LANGUAGE_SEGMENTATION_ENGINE_VERSION);
      assert.equal(result.engineVersion, "0.4.12");
      assert.equal(result.status, "partial", sample.languageTag + ": no lexical boundaries guessed");
      assert.equal(result.lexicalCoverage.status, "unclassified", sample.languageTag);
      assert.equal(result.segmenter, "project-owned", sample.languageTag + ": host segmenter not used");
      assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")),
        sample.languageTag + ": explicit limitation warning");
      assert.ok(result.segments.some(piece => piece.kind === "other"),
        sample.languageTag + ": unknown lexical sequence preserved as other");
      assert.equal(result.segments.some(piece => piece.kind === "word"), false,
        sample.languageTag + ": no fabricated word tokens");
      assert.equal(result.segments.map(piece => piece.text).join(""), sample.text,
        sample.languageTag + ": exact reconstruction");
      assert.equal(result.omissions.length, 0, sample.languageTag + ": no hidden omissions");
      for (const piece of result.segments) {
        assert.equal(piece.text, sample.text.slice(piece.startUtf16, piece.endUtf16),
          sample.languageTag + ": absolute UTF-16 offsets");
      }
    }
  });
});

test("sin ICU, la puntuación CJK y los números tailandeses aislados no fuerzan partial", () => {
  const samples = [
    { languageTag: "zh-Hans", text: "。！？" },
    { languageTag: "ja-JP", text: "、。！" },
    { languageTag: "th-TH", text: "๑๒๓" }
  ];
  withIntlSegmenterOverride(undefined, () => {
    for (const sample of samples) {
      const result = segmentLanguageText(base({
        blockId: sample.languageTag + "-punctuation",
        text: sample.text,
        languageTag: sample.languageTag,
        granularity: "word"
      }));
      assert.equal(result.status, "complete", sample.languageTag + ": no unknown lexical run");
      assert.equal(result.segmenter, "project-owned");
      assert.equal(result.segments.map(piece => piece.text).join(""), sample.text);
      assert.equal(result.segments.some(piece => piece.kind === "word" || piece.kind === "other"), false,
        sample.languageTag + ": punctuation is not an unknown word");
      assert.equal(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")), false);
    }
  });
});

test("tailandés sin léxico aprobado conserva el texto como other",()=>{
  const text="ภาษาไทยไม่มีช่องว่าง",r=segmentLanguageText(base({text,languageTag:"th-TH"}));
  assert.equal(r.status,"partial");
  assert.equal(r.segmenter,"project-owned");
  assert.equal(r.segments.some(piece=>piece.kind==="word"),false);
  assert.ok(r.segments.some(piece=>piece.kind==="other"));
  assert.equal(r.segments.map((p)=>p.text).join(""),text);
});
test("árabe con marcas conserva texto, orden lógico y offsets",()=>{
  const text="مَرْحَبًا بالعالم",r=segmentLanguageText(base({text,languageTag:"ar-EG",startUtf16:90}));
  assert.equal(r.status,"complete"); assert.ok(r.segments.some((p)=>p.kind==="word")); assert.equal(r.segments.map((p)=>p.text).join(""),text); assert.equal(r.segments[0].startUtf16,90);
});
test("oraciones conservan signos y espacios",()=>{
  const text="First sentence. Second sentence! ¿Tercera?",r=segmentLanguageText(base({text,granularity:"sentence",languageTag:"en"}));
  assert.equal(r.status,"complete"); assert.ok(r.segments.length>=3); assert.equal(r.segments.map((p)=>p.text).join(""),text); assert.ok(r.segments.every((p)=>p.kind==="sentence"));
});
test("mixed requiere franjas explícitas, contiguas y completas",()=>{
  const a="The cat.",b="猫がいる。",text=a+b,offset=500;
  const r=segmentLanguageText(base({text,granularity:"word",languageTag:"mul",startUtf16:offset,languageSpans:[
    {startUtf16:offset,endUtf16:offset+a.length,languageTag:"en"},
    {startUtf16:offset+a.length,endUtf16:offset+text.length,languageTag:"ja-JP"}
  ]}));
  assert.equal(r.status,"partial"); assert.equal(r.languageTag,"mul"); assert.equal(r.languageScope,"multiple-locales");
  assert.deepEqual(r.locales.map((x)=>x.requestedTag),["en","ja-JP"]); assert.equal(r.segments.map((p)=>p.text).join(""),text);
  assert.ok(r.segments.filter((p)=>p.startUtf16>=offset+a.length).every((p)=>p.languageTag==="ja-JP"));
});
test("rechaza franjas mixed con huecos, solapamientos u origen inválido",()=>{
  const text="Hello世界",offset=20,invalid=[
    [{startUtf16:offset,endUtf16:offset+4,languageTag:"en"},{startUtf16:offset+5,endUtf16:offset+text.length,languageTag:"zh"}],
    [{startUtf16:offset,endUtf16:offset+5,languageTag:"en"},{startUtf16:offset+4,endUtf16:offset+text.length,languageTag:"zh"}],
    [{startUtf16:offset+1,endUtf16:offset+text.length,languageTag:"en"}]
  ];
  for(const languageSpans of invalid) assert.equal(segmentLanguageText(base({text,startUtf16:offset,languageTag:"mul",languageSpans})).status,"rejected");
});
test("no permite cortar combinantes ni secuencias emoji al cambiar locale",()=>{
  const text="A🙂e\u0301猫",offset=7,r=segmentLanguageText(base({text,startUtf16:offset,languageTag:"mul",languageSpans:[
    {startUtf16:offset,endUtf16:offset+4,languageTag:"en"},
    {startUtf16:offset+4,endUtf16:offset+text.length,languageTag:"ja-JP"}
  ]}));
  assert.equal(r.status,"rejected"); assert.equal(r.error.code,"language-span-splits-grapheme");
});
test("rechaza variantes no catalogadas sin fallback al idioma base",()=>{
  const r=segmentLanguageText(base({languageTag:"pt-AO",text:"Olá mundo"}));
  assert.equal(r.status,"rejected"); assert.equal(r.error.code,"unsupported-language-tag");
});
test("no adivina locale para word/sentence ni acepta mul sin franjas",()=>{
  for(const granularity of ["word","sentence"]){
    const a=segmentLanguageText(base({granularity,languageTag:undefined}));
    assert.equal(a.status,"rejected"); assert.equal(a.error.code,"language-scope-required");
    assert.equal(segmentLanguageText(base({granularity,languageTag:"und"})).status,"rejected");
    assert.equal(segmentLanguageText(base({granularity,languageTag:"mul"})).status,"rejected");
  }
});
test("permite grafemas sin declarar idioma",()=>{
  const text="a👩‍🚀e\u0301",r=segmentLanguageText(base({text,granularity:"grapheme",languageTag:undefined}));
  assert.equal(r.status,"complete"); assert.equal(r.languageTag,"und"); assert.equal(r.languageScope,"language-neutral");
  assert.equal(r.segments.map((p)=>p.text).join(""),text); assert.ok(r.segments.every((p)=>p.kind==="grapheme"));
});
test("presupuesto de segmentos produce partial con continuación explícita",()=>{
  const text="one two three four",r=segmentLanguageText(base({text,limits:{maxSegments:2}}));
  assert.equal(r.status,"partial"); assert.equal(r.segments.length,2); assert.equal(r.omissions.length,1);
  assert.equal(r.omissions[0].startUtf16,r.nextStartUtf16); assert.equal(r.omissions[0].endUtf16,text.length); assertCoverage(r,text);
});
test("rechaza UTF-16 malformado, límites inválidos y desbordamiento",()=>{
  assert.equal(segmentLanguageText(base({text:"\ud800"})).status,"rejected");
  assert.equal(segmentLanguageText(base({limits:{maxSegments:0}})).status,"rejected");
  assert.equal(segmentLanguageText(base({startUtf16:Number.MAX_SAFE_INTEGER})).status,"rejected");
  assert.equal(segmentLanguageText(base({documentTextLengthUtf16:3})).status,"rejected");
});
test("no altera la fuente y devuelve estructuras inmutables",()=>{
  const input=base({text:"你好 世界。",languageTag:"zh-Hans"}),original=input.text,r=segmentLanguageText(input);
  assert.equal(input.text,original); assert.equal(r.status,"partial"); assert.equal(r.segmenter,"project-owned"); assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.segments));
  assert.ok(r.segments.every((p)=>Object.isFrozen(p))); assert.ok(Object.isFrozen(r.locales));
});
test("declara el requisito de léxico propio para palabras CJK y tailandesas", () => {
  const result = segmentLanguageText(base({ text: "ภาษาไทย", languageTag: "th-TH" }));
  assert.equal(result.status, "partial");
  assert.equal(result.segmenter, "project-owned");
  assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")));
  assert.ok(result.limitations.some(item => item.includes("morfológico")));
  assert.equal(DEFAULT_LANGUAGE_SEGMENTATION_SEGMENTS, 50_000);
});

test("la segmentación CJK/Thai ignora implementaciones host de Intl.Segmenter", () => {
  class HostSegmenterMustNotRun {
    static supportedLocalesOf() { throw new Error("host ICU must not be called"); }
  }
  for (const sample of [
    { languageTag: "zh-Hans", text: "你好世界。" },
    { languageTag: "ja-JP", text: "私は本を読む。" },
    { languageTag: "th-TH", text: "ภาษาไทยไม่มีช่องว่าง" }
  ]) {
    const result = withIntlSegmenterOverride(HostSegmenterMustNotRun, () =>
      segmentLanguageText(base({ text: sample.text, languageTag: sample.languageTag }))
    );
    assert.equal(result.status, "partial", sample.languageTag);
    assert.equal(result.segmenter, "project-owned", sample.languageTag);
    assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")),
      sample.languageTag + ": host implementation was not used");
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text);
  }
});

test("rechaza tags BCP 47 grandfathered y private-use-only con razones explícitas",()=>{
  const privateOnly=segmentLanguageText(base({languageTag:"x-local-book",text:"hello"}));
  assert.equal(privateOnly.status,"rejected"); assert.equal(privateOnly.error.code,"unsupported-language-tag");
  assert.match(privateOnly.error.message,/exclusivamente privada/i);
  const grandfathered=segmentLanguageText(base({languageTag:"i-klingon",text:"hello"}));
  assert.equal(grandfathered.status,"rejected"); assert.equal(grandfathered.error.code,"unsupported-language-tag");
  assert.match(grandfathered.error.message,/grandfathered/i);
  const extension=segmentLanguageText(base({languageTag:"en-x-project",text:"hello"}));
  assert.equal(extension.status,"rejected"); assert.equal(extension.error.code,"unsupported-language-tag");
  assert.match(extension.error.message,/allowlist/i);
});


test("guiones largos, rayas y guion bajo no se unen como palabras en las 26 bases con espacios", () => {
  const supported = LANGUAGE_CATALOG.filter(entry => !["zh", "ja", "th", "vi"].includes(entry.tag));
  assert.equal(supported.length, 26);
  const text = "alpha-beta alpha‐beta alpha‑beta alpha‒beta alpha–beta alpha_beta";
  const expectedWords = [
    "alpha-beta",
    "alpha‐beta",
    "alpha‑beta",
    "alpha", "beta",
    "alpha", "beta",
    "alpha", "beta"
  ];

  for (const entry of supported) {
    const startUtf16 = 89;
    const result = segmentLanguageText(base({
      text,
      languageTag: entry.tag,
      startUtf16
    }));
    assert.equal(result.status, "complete", entry.tag);
    assert.equal(result.segmenter, "project-owned", entry.tag);
    assert.deepEqual(
      result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
      expectedWords,
      entry.tag + ": only orthographic hyphens join word spans"
    );
    assert.equal(result.segments.map(piece => piece.text).join(""), text,
      entry.tag + ": source reconstruction");
    let expectedStart = startUtf16;
    for (const piece of result.segments) {
      assert.equal(piece.startUtf16, expectedStart, entry.tag + ": contiguous UTF-16 spans");
      assert.equal(piece.endUtf16, piece.startUtf16 + piece.text.length);
      assert.equal(piece.text, text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16),
        entry.tag + ": literal source slice");
      expectedStart = piece.endUtf16;
    }
    assert.equal(expectedStart, startUtf16 + text.length, entry.tag + ": complete coverage");
  }
});

test("motor propio tokeniza por límites ortográficos en 26 idiomas con espacios", () => {
  const supported = LANGUAGE_CATALOG.filter(entry => !["zh", "ja", "th", "vi"].includes(entry.tag));
  assert.equal(supported.length, 26);
  for (const entry of supported) {
    const punctuation = LANGUAGE_PUNCTUATION_POLICIES.find(item => item.baseLanguage === entry.tag);
    assert.ok(punctuation, entry.tag + ": punctuation policy");
    const grouping = punctuation.groupingSeparators[0];
    const decimal = punctuation.decimalSeparators[0];
    assert.ok(grouping !== undefined && decimal !== undefined, entry.tag + ": numeric separators");
    const numeric = "1" + grouping + "234" + decimal + "56";
    const text = "alpha beta's " + numeric + ".";
    const result = segmentLanguageText(base({ text, languageTag: entry.tag, startUtf16: 23 }));
    assert.equal(result.status, "complete", entry.tag);
    assert.equal(result.segmenter, "project-owned", entry.tag);
    assert.equal(result.locales[0].requestedTag, entry.tag);
    assert.equal(result.locales[0].resolvedTag, entry.tag);
    assert.equal(result.locales[0].resolution, "exact");
    assert.equal(result.segments.map(piece => piece.text).join(""), text, entry.tag + ": reconstruction");
    const words = result.segments.filter(piece => piece.kind === "word").map(piece => piece.text);
    assert.deepEqual(words, ["alpha", "beta's"], entry.tag + ": apostrophe joins inside word");
    const number = result.segments.find(piece => piece.kind === "number");
    assert.equal(number?.text, numeric, entry.tag + ": locale-specific numeric separators stay in number");
    for (const piece of result.segments) {
      assert.equal(piece.text, text.slice(piece.startUtf16 - 23, piece.endUtf16 - 23), entry.tag + ": UTF-16 slice");
    }
  }
});

test("el motor propio conserva cifras nativas, signos y sufijos monetarios/porcentuales", () => {
  const cases = [
    { tag: "ta-IN", text: "−௧,௨௩௪.௫௬%" },
    { tag: "ur-PK", text: "−۱۲٬۳۴۵٫۶۷٪" },
    { tag: "ar-EG", text: "−١٬٢٣٤٫٥٦؉" },
    { tag: "en", text: "-$1,234.56" },
    { tag: "fr-FR", text: "1 234,56 €" },
    { tag: "hi-IN", text: "+१२,३४५.६७%" }
  ];
  for (const sample of cases) {
    const startUtf16 = 73;
    const result = segmentLanguageText(base({
      text: sample.text,
      languageTag: sample.tag,
      startUtf16
    }));
    assert.equal(result.status, "complete", sample.tag);
    assert.equal(result.segmenter, "project-owned", sample.tag);
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text, sample.tag + ": reconstruction");
    const numbers = result.segments.filter(piece => piece.kind === "number");
    assert.equal(numbers.length, 1, sample.tag + ": one complete numeric token");
    assert.equal(numbers[0].text, sample.text, sample.tag + ": sign/digits/separators/suffix");
    assert.equal(numbers[0].startUtf16, startUtf16, sample.tag + ": absolute start");
    assert.equal(numbers[0].endUtf16, startUtf16 + sample.text.length, sample.tag + ": absolute end");
    for (const piece of result.segments) {
      assert.equal(piece.text, sample.text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16),
        sample.tag + ": source slice");
    }
  }
});

test("el tokenizador reserva los tokens numéricos para dígitos decimales Unicode Nd", () => {
  const text = "12 𝟛 Ⅳ ² ½ ①";
  const startUtf16 = 29;
  const result = segmentLanguageText(base({ text, languageTag: "en", startUtf16 }));
  assert.equal(result.status, "complete");
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  assert.deepEqual(
    result.segments.filter(piece => piece.kind === "number").map(piece => piece.text),
    ["12", "𝟛"]
  );
  for (const nonDecimalNumber of ["Ⅳ", "²", "½", "①"]) {
    assert.equal(
      result.segments.some(piece => piece.kind === "number" && piece.text.includes(nonDecimalNumber)),
      false,
      nonDecimalNumber + ": no se clasifica como dígito decimal"
    );
    assert.ok(
      result.segments.some(piece => piece.kind === "other" && piece.text.includes(nonDecimalNumber)),
      nonDecimalNumber + ": se conserva sin clasificación numérica falsa"
    );
  }
  for (const piece of result.segments) {
    assert.equal(piece.text, text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16));
  }
});

test("motor propio conserva escrituras complejas, marcas y ZWNJ sin cortar grafemas", () => {
  const cases = [
    { tag: "ar-EG", text: "مَرْحَبًا بِكُمْ" },
    { tag: "ur-PK", text: "کتاب کے درمیان ایک خشک پتا محفوظ تھا" },
    { tag: "fa-IR", text: "کتاب‌ها را می‌خوانم" },
    { tag: "hi-IN", text: "पुरानी किताब घर में है" },
    { tag: "bn-BD", text: "বৃষ্টির পরে ছোট পাতা পড়ল" },
    { tag: "ta-IN", text: "மழைக்குப் பிறகு புதிய இலைகள் முளைத்தன" }
  ];
  for (const sample of cases) {
    const result = segmentLanguageText(base({
      text: sample.text,
      languageTag: sample.tag,
      startUtf16: 41
    }));
    assert.equal(result.status, "complete", sample.tag);
    assert.equal(result.segmenter, "project-owned", sample.tag);
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text, sample.tag);
    assert.ok(result.segments.filter(piece => piece.kind === "word").length >= 2, sample.tag);
    if (sample.tag === "fa-IR") {
      assert.ok(result.segments.some(piece => piece.kind === "word" && piece.text === "می‌خوانم"),
        "fa-IR: ZWNJ must remain inside the orthographic word");
    }
    for (const piece of result.segments) {
      assert.equal(piece.text, sample.text.slice(piece.startUtf16 - 41, piece.endUtf16 - 41), sample.tag);
    }
  }
});

test("límites de oración propios aplican abreviaturas, números y comillas de cierre", () => {
  const text = "Dr. Imani counted 1,234.56 items. He left. “Really?” Yes!";
  const result = segmentLanguageText(base({ text, granularity: "sentence", languageTag: "en" }));
  assert.equal(result.status, "complete");
  assert.equal(result.segmenter, "project-owned");
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  assert.deepEqual(
    result.segments.map(piece => piece.text),
    ["Dr. Imani counted 1,234.56 items. ", "He left. ", "“Really?” ", "Yes!"]
  );
  assert.ok(result.warnings.some(warning => warning.includes("candidatos de puntuación")));
});

test("el motor propio de oración separa CJK sin requerir espacios", () => {
  const cases = [
    { tag: "zh-Hans", text: "第一句。第二句！第三句？" },
    { tag: "ja-JP", text: "最初の文。次の文！最後の文？" },
    { tag: "th-TH", text: "ประโยคแรก.ประโยคที่สอง!ประโยคสุดท้าย?" }
  ];
  for (const sample of cases) {
    const result = segmentLanguageText(base({
      text: sample.text,
      granularity: "sentence",
      languageTag: sample.tag
    }));
    assert.equal(result.status, "complete", sample.tag);
    assert.equal(result.segmenter, "project-owned", sample.tag);
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text);
    assert.equal(result.segments.length, 3, sample.tag);
  }
});

test("texto mixto conserva parcialidad CJK sin delegar palabras al host", () => {
  const left = "Hello world. ";
  const right = "你好世界。";
  const text = left + right;
  const offset = 300;
  const result = segmentLanguageText(base({
    text,
    startUtf16: offset,
    languageTag: "mul",
    languageSpans: [
      { startUtf16: offset, endUtf16: offset + left.length, languageTag: "en" },
      { startUtf16: offset + left.length, endUtf16: offset + text.length, languageTag: "zh-Hans" }
    ]
  }));
  assert.equal(result.status, "partial");
  assert.equal(result.segmenter, "project-owned");
  assert.deepEqual(result.locales.map(locale => locale.requestedTag), ["en", "zh-Hans"]);
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  assert.ok(result.segments.some(piece => piece.kind === "other" && piece.languageTag === "zh-Hans"));
  assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")));
});

test("grafemas language-neutral siguen disponibles sin declarar locale y usan motor propio", () => {
  const text = "a👩‍🚀e\u0301";
  const result = segmentLanguageText(base({ text, granularity: "grapheme", languageTag: undefined }));
  assert.equal(result.status, "complete");
  assert.equal(result.languageTag, "und");
  assert.equal(result.segmenter, "project-owned");
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
});

test("la segmentación pública de grafemas no requiere Intl.Segmenter", () => {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor);
  try {
    Object.defineProperty(Intl, "Segmenter", { configurable: true, writable: true, value: undefined });
    const text = "क्ष e\u0301 👩‍💻";
    const result = segmentLanguageText(base({ text, granularity: "grapheme", languageTag: undefined, startUtf16: 91 }));
    assert.equal(result.status, "complete");
    assert.equal(result.segmenter, "project-owned");
    assert.deepEqual(result.segments.map(piece => piece.text), ["क्ष", " ", "e\u0301", " ", "👩‍💻"]);
    assert.equal(result.segments[0].startUtf16, 91);
    assert.equal(result.segments.map(piece => piece.text).join(""), text);
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
});


test("motor propio de oración ejecuta las 30 políticas base de puntuación con reconstrucción exacta", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length, 30);
  for (const policy of LANGUAGE_PUNCTUATION_POLICIES) {
    const terminator = policy.sentenceTerminators[0];
    assert.ok(terminator, policy.baseLanguage + ": terminator declared");
    const separator = policy.sentenceBoundaryWithoutWhitespace ? "" : " ";
    const text = "Alpha" + terminator + separator + "Beta" + terminator;
    const result = segmentLanguageText(base({
      text,
      granularity: "sentence",
      languageTag: policy.baseLanguage
    }));
    assert.equal(result.status, "complete", policy.baseLanguage);
    assert.equal(result.segmenter, "project-owned", policy.baseLanguage);
    assert.equal(result.segments.length, 2, policy.baseLanguage);
    assert.equal(result.segments.map(piece => piece.text).join(""), text, policy.baseLanguage);
    let expectedStart = 0;
    for (const piece of result.segments) {
      assert.equal(piece.startUtf16, expectedStart, policy.baseLanguage + ": contiguous offset");
      assert.equal(piece.endUtf16, expectedStart + piece.text.length, policy.baseLanguage + ": span width");
      assert.equal(piece.text, text.slice(expectedStart, piece.endUtf16), policy.baseLanguage + ": literal span");
      expectedStart = piece.endUtf16;
    }
    assert.equal(expectedStart, text.length, policy.baseLanguage + ": complete coverage");
  }
});

test("el tokenizador conserva divisas iniciales separadas por espacios Unicode", () => {
  const cases = [
    { languageTag: "ur", amount: "₨ ۱۲٬۳۴۵٫۶۷" },
    { languageTag: "ta", amount: "₹ ௧,௨௩௪.௫௬" },
    { languageTag: "fr", amount: "€ 1 234,56" }
  ];
  for (const sample of cases) {
    const text = "Saldo " + sample.amount + " restante";
    const offset = 53;
    const result = segmentLanguageText(base({
      text,
      startUtf16: offset,
      languageTag: sample.languageTag
    }));
    assert.equal(result.status, "complete", sample.languageTag);
    assert.equal(result.segmenter, "project-owned", sample.languageTag);
    const numbers = result.segments.filter(piece => piece.kind === "number");
    assert.deepEqual(numbers.map(piece => piece.text), [sample.amount], sample.languageTag);
    assert.equal(numbers[0].startUtf16, offset + "Saldo ".length, sample.languageTag);
    assert.equal(numbers[0].endUtf16, offset + "Saldo ".length + sample.amount.length, sample.languageTag);
    assert.equal(text.slice(numbers[0].startUtf16 - offset, numbers[0].endUtf16 - offset),
      sample.amount, sample.languageTag + ": exact source slice");
    assert.equal(result.segments.map(piece => piece.text).join(""), text, sample.languageTag);
  }
});

test("el tokenizador no absorbe espacios repetidos después de una divisa inicial", () => {
  const text = "Saldo ₨  ۱۲٬۳۴۵ restante";
  const result = segmentLanguageText(base({ text, languageTag: "ur" }));
  assert.equal(result.status, "complete");
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  assert.equal(result.segments.some(piece => piece.kind === "number" && piece.text === "₨  ۱۲٬۳۴۵"), false);
});

test("agrupa signos terminales consecutivos en una sola frontera para escrituras sin espacios", () => {
  const cases = [
    { languageTag: "zh-Hans", text: "门开了？！下一句。", expected: ["门开了？！", "下一句。"] },
    { languageTag: "ja-JP", text: "本当？！次の文。", expected: ["本当？！", "次の文。"] },
    { languageTag: "zh", text: "等一下……然后继续。", expected: ["等一下……", "然后继续。"] },
    { languageTag: "th-TH", text: "จริง?!ต่อไป", expected: ["จริง?!", "ต่อไป"] }
  ];

  for (const sample of cases) {
    const prefix = "🦊 ";
    const text = prefix + sample.text;
    const startUtf16 = 41;
    const result = segmentLanguageText(base({
      text,
      startUtf16,
      granularity: "sentence",
      languageTag: sample.languageTag
    }));

    assert.equal(result.status, "complete", sample.languageTag);
    assert.equal(result.segmenter, "project-owned", sample.languageTag);
    assert.deepEqual(
      result.segments.map((piece) => piece.text),
      [prefix + sample.expected[0], sample.expected[1]],
      sample.languageTag + ": adjacent terminal marks stay together"
    );
    assert.equal(result.segments.map((piece) => piece.text).join(""), text, sample.languageTag);
    for (const piece of result.segments) {
      assert.equal(
        piece.text,
        text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16),
        sample.languageTag + ": absolute UTF-16 span"
      );
    }
  }
});


test("la segmentación de oración incluye comillas ASCII simples y dobles después del terminal", () => {
  const cases = [
    {
      languageTag: "en",
      text: ["He said, ", '"Stop now."', " Then left. ", "'Really?'", " Yes!"].join(""),
      expected: [
        ["He said, ", '"Stop now."', " "].join(""),
        "Then left. ",
        ["'Really?'", " "].join(""),
        "Yes!"
      ]
    },
    {
      languageTag: "fr",
      text: ['Elle a écrit : ', '"À demain !"', " Puis elle est partie."].join(""),
      expected: ['Elle a écrit : "À demain !" ', "Puis elle est partie."]
    },
    {
      languageTag: "zh-Hans",
      text: ['他说：', '"走！"', "然后离开。"].join(""),
      expected: ['他说："走！"', "然后离开。"]
    }
  ];

  for (const sample of cases) {
    const startUtf16 = 57;
    const result = segmentLanguageText(base({
      text: sample.text,
      startUtf16,
      granularity: "sentence",
      languageTag: sample.languageTag
    }));
    assert.equal(result.status, "complete", sample.languageTag);
    assert.deepEqual(
      result.segments.map(piece => piece.text),
      sample.expected,
      sample.languageTag + ": closing quotes stay inside the preceding sentence"
    );
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text, sample.languageTag);
    let expectedStart = startUtf16;
    for (const piece of result.segments) {
      assert.equal(piece.startUtf16, expectedStart, sample.languageTag + ": contiguous absolute offset");
      assert.equal(piece.endUtf16, expectedStart + piece.text.length, sample.languageTag + ": UTF-16 width");
      assert.equal(piece.text, sample.text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16),
        sample.languageTag + ": exact source slice");
      expectedStart = piece.endUtf16;
    }
    assert.equal(expectedStart, startUtf16 + sample.text.length, sample.languageTag + ": complete coverage");
  }
});


test("las comillas rectas adyacentes a terminadores se conservan en las 30 políticas base", () => {
  assert.equal(LANGUAGE_PUNCTUATION_POLICIES.length, 30);
  for (const policy of LANGUAGE_PUNCTUATION_POLICIES) {
    const terminal = policy.sentenceTerminators[0];
    assert.ok(terminal, policy.baseLanguage + ": sentence terminal");
    for (const quote of ['"', "'"]) {
      const text = ["Alpha", terminal, quote, " Beta", terminal].join("");
      const startUtf16 = 71;
      const result = segmentLanguageText(base({
        text,
        startUtf16,
        granularity: "sentence",
        languageTag: policy.baseLanguage
      }));
      assert.equal(result.status, "complete", policy.baseLanguage + "/" + quote);
      assert.deepEqual(
        result.segments.map(piece => piece.text),
        ["Alpha" + terminal + quote + " ", "Beta" + terminal],
        policy.baseLanguage + "/" + quote + ": exact sentence partition"
      );
      assert.equal(result.segments.map(piece => piece.text).join(""), text, policy.baseLanguage + ": reconstruction");
      let expectedStart = startUtf16;
      for (const piece of result.segments) {
        assert.equal(piece.startUtf16, expectedStart, policy.baseLanguage + ": contiguous absolute offset");
        assert.equal(piece.endUtf16, expectedStart + piece.text.length, policy.baseLanguage + ": UTF-16 width");
        assert.equal(piece.text, text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16),
          policy.baseLanguage + ": exact source slice");
        expectedStart = piece.endUtf16;
      }
      assert.equal(expectedStart, startUtf16 + text.length, policy.baseLanguage + ": full coverage");
    }
  }
});


test("el tokenizador hebreo conserva geresh y gershayim dentro de abreviaturas", () => {
  const text = "ד״ר כהן פגש את גב׳ לוי.";
  const startUtf16 = 41;
  const result = segmentLanguageText(base({ text, languageTag: "he", startUtf16 }));

  assert.equal(result.status, "complete");
  assert.equal(result.segmenter, "project-owned");
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  const words = result.segments.filter(piece => piece.kind === "word").map(piece => piece.text);
  assert.deepEqual(words, ["ד״ר", "כהן", "פגש", "את", "גב׳", "לוי"]);

  let expectedStart = startUtf16;
  for (const piece of result.segments) {
    assert.equal(piece.startUtf16, expectedStart);
    assert.equal(piece.endUtf16, piece.startUtf16 + piece.text.length);
    assert.equal(piece.text, text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16));
    expectedStart = piece.endUtf16;
  }
  assert.equal(expectedStart, startUtf16 + text.length);
});



test("el tokenizador no absorbe geresh/gershayim finales fuera del inventario hebreo", () => {
  const text = "שלום׳ עולם";
  const startUtf16 = 67;
  const result = segmentLanguageText(base({ text, languageTag: "he", startUtf16 }));

  assert.equal(result.status, "complete");
  assert.equal(result.segmenter, "project-owned");
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  const words = result.segments.filter(piece => piece.kind === "word").map(piece => piece.text);
  assert.deepEqual(words, ["שלום", "עולם"]);
  assert.ok(result.segments.some(piece => piece.kind === "punctuation" && piece.text === "׳"));

  let expectedStart = startUtf16;
  for (const piece of result.segments) {
    assert.equal(piece.startUtf16, expectedStart);
    assert.equal(piece.endUtf16, piece.startUtf16 + piece.text.length);
    assert.equal(piece.text, text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16));
    expectedStart = piece.endUtf16;
  }
  assert.equal(expectedStart, startUtf16 + text.length);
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

test("léxico aprobado sustituye ICU para chino con coincidencia máxima y offsets originales", () => {
  const text = "🙂我喜欢人工智能。";
  const startUtf16 = 200;
  const entries = [
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-wo" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "喜欢", id: "zh-xihuan" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工", id: "zh-rengong" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工智能", id: "zh-ai" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "智能", id: "zh-zhineng" })
  ];
  const result = segmentLanguageText(base({
    text, startUtf16, languageTag: "zh-Hans", approvedLexiconEntries: entries
  }));
  assert.equal(result.status, "complete");
  assert.equal(result.segmenter, "project-owned");
  assert.deepEqual(
    result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
    ["我", "喜欢", "人工智能"]
  );
  assert.ok(result.segments.some(piece => piece.kind === "symbol" && piece.text === "🙂"));
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  let expectedStart = startUtf16;
  for (const piece of result.segments) {
    assert.equal(piece.startUtf16, expectedStart);
    assert.equal(piece.endUtf16, expectedStart + piece.text.length);
    assert.equal(piece.text, text.slice(piece.startUtf16 - startUtf16, piece.endUtf16 - startUtf16));
    expectedStart = piece.endUtf16;
  }
  assert.equal(expectedStart, startUtf16 + text.length);
  assert.ok(result.warnings.some(warning => warning.includes("coincidencia máxima")));
  assert.ok(result.limitations.some(limitation => limitation.includes("secuencias no cubiertas")));
});

test("léxico aprobado admite japonés y tailandés con variantes explícitas", () => {
  const cases = [
    {
      languageTag: "ja-JP",
      entries: [
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "私", id: "ja-watashi" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "は", id: "ja-wa" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "本", id: "ja-hon" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "を", id: "ja-wo" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "読む", id: "ja-yomu" })
      ],
      text: "私は本を読む。",
      expected: ["私", "は", "本", "を", "読む"]
    },
    {
      languageTag: "th-TH",
      entries: [
        approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ภาษาไทย", id: "th-phasa" }),
        approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ไม่มี", id: "th-mai" }),
        approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ช่องว่าง", id: "th-chong" })
      ],
      text: "ภาษาไทยไม่มีช่องว่าง",
      expected: ["ภาษาไทย", "ไม่มี", "ช่องว่าง"]
    }
  ];
  for (const sample of cases) {
    const result = segmentLanguageText(base({
      text: sample.text, languageTag: sample.languageTag, approvedLexiconEntries: sample.entries
    }));
    assert.equal(result.status, "complete", sample.languageTag);
    assert.equal(result.segmenter, "project-owned", sample.languageTag);
    assert.deepEqual(
      result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
      sample.expected,
      sample.languageTag
    );
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text);
  }
});

test("léxico aprobado no adivina fronteras de unidades desconocidas", () => {
  const entries = [
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-known" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "你", id: "zh-you" })
  ];
  const text = "我不认识你";
  const result = segmentLanguageText(base({
    text, languageTag: "zh-Hans", approvedLexiconEntries: entries
  }));
  assert.equal(result.status, "complete");
  assert.deepEqual(
    result.segments.map(piece => [piece.text, piece.kind, piece.isWordLike]),
    [["我", "word", true], ["不认识", "other", false], ["你", "word", true]]
  );
  assert.ok(result.warnings.some(warning => warning.includes("no cubiertas")));
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
});

test("rechaza léxicos pendientes, sin evidencia, duplicados o de otra variante", () => {
  const valid = approvedLexiconEntry({
    languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-approval"
  });
  const pending = { ...valid, reviewStatus: "pending-native-speaker-review",
    reviewerReferences: undefined, reviewEvidenceReference: undefined, reviewedAt: undefined };
  const missingEvidence = { ...valid, reviewerReferences: ["only-one-reviewer"] };
  const wrongVariant = { ...valid, variantTag: "zh-Hant" };
  const duplicateLemma = [
    valid,
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-duplicate" })
  ];
  for (const entries of [[pending], [missingEvidence], [wrongVariant], duplicateLemma]) {
    const result = segmentLanguageText(base({
      text: "我", languageTag: "zh-Hans", approvedLexiconEntries: entries
    }));
    assert.equal(result.status, "rejected");
    assert.ok(result.error.code.startsWith("invalid-approved-lexicon") ||
      result.error.code.startsWith("approved-lexicon"));
  }
});

test("el léxico aprobado solo se admite en la granularidad word", () => {
  const entry = approvedLexiconEntry({
    languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-grapheme"
  });
  const result = segmentLanguageText(base({
    text: "我。", languageTag: "zh-Hans", granularity: "sentence", approvedLexiconEntries: [entry]
  }));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "approved-lexicon-requires-word-granularity");
});

test("sin léxico aprobado, vietnamita conserva sílabas como other y devuelve partial", () => {
  withIntlSegmenterOverride(undefined, () => {
    const text = "Tôi là sinh viên.";
    const result = segmentLanguageText(base({ text, languageTag: "vi-VN" }));
    assert.equal(result.status, "partial");
    assert.equal(result.engineVersion, "0.4.12");
    assert.equal(result.segmenter, "project-owned");
    assert.equal(result.segments.some(piece => piece.kind === "word"), false);
    assert.ok(result.segments.some(piece => piece.kind === "other"));
    assert.equal(result.segments.map(piece => piece.text).join(""), text);
    for (const piece of result.segments) {
      assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16));
    }
    assert.ok(result.warnings.some(warning => warning.includes("no hay léxico propio aprobado")));
  });
});

test("léxico vietnamita aprobado une términos multisilábicos a través de espacios", () => {
  const text = "Tôi là sinh viên.";
  const entries = [
    approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "Tôi", id: "vi-toi" }),
    approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "là", id: "vi-la" }),
    approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "sinh viên", id: "vi-sinh-vien" })
  ];
  const result = segmentLanguageText(base({
    text, languageTag: "vi-VN", approvedLexiconEntries: entries, startUtf16: 31
  }));
  assert.equal(result.status, "complete");
  assert.equal(result.segmenter, "project-owned");
  assert.deepEqual(result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
    ["Tôi", "là", "sinh viên"]);
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  for (const piece of result.segments) {
    assert.equal(piece.text, text.slice(piece.startUtf16 - 31, piece.endUtf16 - 31));
  }
  assert.ok(!result.warnings.some(warning => warning.includes("no cubiertas")));
});

test("léxico aprobado funciona en idiomas con espacios y no acepta subcadenas", () => {
  const text = "Theater has a moon.";
  const entries = [
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "The", id: "en-the" }),
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "moon", id: "en-moon" })
  ];
  const result = segmentLanguageText(base({ text, languageTag: "en-US", approvedLexiconEntries: entries }));
  assert.equal(result.status, "complete");
  assert.equal(result.segmenter, "project-owned");
  assert.deepEqual(result.segments.filter(piece => piece.kind === "word").map(piece => piece.text), ["moon"]);
  assert.ok(result.segments.some(piece => piece.kind === "other" && piece.text === "Theater"));
  assert.ok(result.warnings.some(warning => warning.includes("fuera del inventario")));
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
});


test("léxico propio aprobado se aplica en los 30 idiomas base con locale exacto", () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const language of LANGUAGE_CATALOG) {
    const text = "alpha beta";
    const entry = approvedLexiconEntry({
      languageTag: language.tag,
      variantTag: language.tag,
      lemma: "alpha",
      id: language.tag + "-all30"
    });
    const result = segmentLanguageText(base({
      text,
      languageTag: language.tag,
      approvedLexiconEntries: [entry]
    }));
    assert.equal(result.status, "complete", language.tag);
    assert.equal(result.segmenter, "project-owned", language.tag);
    assert.deepEqual(
      result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
      ["alpha"],
      language.tag
    );
    assert.ok(result.segments.some(piece => piece.kind === "other" && piece.text === "beta"),
      language.tag + ": unknown word is not guessed");
    assert.equal(result.lexicalCoverage.strategy, "approved-first-party-lexicon", language.tag);
    assert.equal(result.lexicalCoverage.status, "partial", language.tag);
    assert.equal(result.lexicalCoverage.wordCandidateCount, 1, language.tag);
    assert.equal(result.lexicalCoverage.unclassifiedLexicalRunCount, 1, language.tag);
    assert.equal(result.lexicalCoverage.approvedLexiconEntryCount, 1, language.tag);
    assert.equal(result.lexicalCoverage.byLocale[0]?.languageTag, language.tag);
    assert.equal(result.segments.map(piece => piece.text).join(""), text, language.tag);
  }
});


test("léxico aprobado cubre exactamente las 97 etiquetas permitidas", () => {
  const supportedTags = LANGUAGE_CATALOG.flatMap(entry => [entry.tag, ...entry.variants]);
  assert.equal(LANGUAGE_CATALOG.length, 30);
  assert.equal(supportedTags.length, 97);
  assert.equal(new Set(supportedTags.map(tag => tag.toLowerCase())).size, 97);

  for (const tag of supportedTags) {
    const resolved = resolveLanguageTag(tag);
    assert.equal(resolved.status, "catalogued", tag);
    const text = "alpha beta";
    const entry = approvedLexiconEntry({
      languageTag: resolved.baseLanguage,
      variantTag: resolved.canonicalTag,
      lemma: "alpha",
      id: resolved.canonicalTag + "-approved-lexicon"
    });
    const result = segmentLanguageText(base({
      text,
      languageTag: resolved.canonicalTag,
      approvedLexiconEntries: [entry]
    }));
    assert.equal(result.status, "complete", tag);
    assert.equal(result.segmenter, "project-owned", tag);
    assert.deepEqual(
      result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
      ["alpha"],
      tag
    );
    assert.ok(
      result.segments.some(piece => piece.kind === "other" && piece.text === "beta"),
      tag + ": unknown token stays unclassified"
    );
    assert.equal(result.segments.map(piece => piece.text).join(""), text, tag);
  }
});

test("CJK, tailandés y vietnamita usan léxicos aprobados sin ICU y preservan desconocidos", () => {
  const cases = [
    {
      languageTag: "zh-Hans",
      text: "🌙我不认识你。",
      entries: [
        approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-no-icu-wo" }),
        approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "你", id: "zh-no-icu-ni" })
      ],
      words: ["我", "你"],
      unknown: ["不认识"]
    },
    {
      languageTag: "ja-JP",
      text: "🌙私は本を読む。",
      entries: [
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "私", id: "ja-no-icu-watashi" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "は", id: "ja-no-icu-wa" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "本", id: "ja-no-icu-hon" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "を", id: "ja-no-icu-wo" }),
        approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "読む", id: "ja-no-icu-yomu" })
      ],
      words: ["私", "は", "本", "を", "読む"],
      unknown: []
    },
    {
      languageTag: "th-TH",
      text: "🌙ภาษาไทยไม่มีช่องว่าง",
      entries: [
        approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ภาษาไทย", id: "th-no-icu-phasa" }),
        approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ไม่มี", id: "th-no-icu-mai" }),
        approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ช่องว่าง", id: "th-no-icu-chong" })
      ],
      words: ["ภาษาไทย", "ไม่มี", "ช่องว่าง"],
      unknown: []
    },
    {
      languageTag: "vi-VN",
      text: "🌙Tôi là sinh viên.",
      entries: [
        approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "Tôi", id: "vi-no-icu-toi" }),
        approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "là", id: "vi-no-icu-la" }),
        approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "sinh viên", id: "vi-no-icu-sinh-vien" })
      ],
      words: ["Tôi", "là", "sinh viên"],
      unknown: []
    }
  ];

  withIntlSegmenterOverride(undefined, () => {
    for (const sample of cases) {
      const startUtf16 = 240;
      const result = segmentLanguageText(base({
        blockId: "no-icu-" + sample.languageTag,
        text: sample.text,
        startUtf16,
        languageTag: sample.languageTag,
        approvedLexiconEntries: sample.entries
      }));
      assert.equal(result.status, "complete", sample.languageTag);
      assert.equal(result.segmenter, "project-owned", sample.languageTag);
      assert.equal(result.lexicalCoverage.strategy, "approved-first-party-lexicon", sample.languageTag);
      assert.equal(result.lexicalCoverage.status, sample.unknown.length === 0 ? "covered" : "partial", sample.languageTag);
      assert.equal(result.lexicalCoverage.wordCandidateCount, sample.words.length, sample.languageTag);
      assert.equal(result.lexicalCoverage.unclassifiedLexicalRunCount, sample.unknown.length === 0 ? 0 : 1, sample.languageTag);
      assert.equal(result.lexicalCoverage.approvedLexiconEntryCount, sample.entries.length, sample.languageTag);
      assert.deepEqual(
        result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
        sample.words,
        sample.languageTag + ": only approved lemmas are emitted"
      );
      assert.deepEqual(
        result.segments.filter(piece => piece.kind === "other").map(piece => piece.text),
        sample.unknown,
        sample.languageTag + ": unknown lexical material remains unclassified"
      );
      assert.equal(result.segments.map(piece => piece.text).join(""), sample.text, sample.languageTag);
      for (const piece of result.segments) {
        assert.equal(piece.text, sample.text.slice(
          piece.startUtf16 - startUtf16,
          piece.endUtf16 - startUtf16
        ), sample.languageTag + ": exact UTF-16 source span");
      }
    }
  });
});

test("el léxico compara sin distinguir mayúsculas con reglas de cada idioma y mantiene grafemas originales", () => {
  const cases = [
    {
      languageTag: "en-US",
      text: "🌙MOON",
      lemma: "moon",
      expected: "MOON"
    },
    {
      languageTag: "vi-VN",
      text: "🌙TÔI",
      lemma: "Tôi",
      expected: "TÔI"
    },
    {
      languageTag: "tr-TR",
      text: "🌙IŞIK",
      lemma: "ışık",
      expected: "IŞIK"
    },
    {
      languageTag: "el-GR",
      text: "🌙ΛΌΓΟΣ",
      lemma: "λόγος",
      expected: "ΛΌΓΟΣ"
    },
    {
      languageTag: "de-DE",
      text: "🌙STRASSE",
      lemma: "Straße",
      expected: "STRASSE"
    }
  ];
  for (const sample of cases) {
    const entry = approvedLexiconEntry({
      languageTag: resolveLanguageTag(sample.languageTag).baseLanguage,
      variantTag: sample.languageTag,
      lemma: sample.lemma,
      id: "case-fold-" + sample.languageTag
    });
    const startUtf16 = 80;
    const result = segmentLanguageText(base({
      text: sample.text,
      startUtf16,
      languageTag: sample.languageTag,
      approvedLexiconEntries: [entry]
    }));
    assert.equal(result.status, "complete", sample.languageTag);
    assert.deepEqual(
      result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
      [sample.expected],
      sample.languageTag + ": matching is case-insensitive"
    );
    assert.equal(result.segments.map(piece => piece.text).join(""), sample.text, sample.languageTag);
    for (const piece of result.segments) {
      assert.equal(piece.text, sample.text.slice(
        piece.startUtf16 - startUtf16,
        piece.endUtf16 - startUtf16
      ), sample.languageTag + ": source spelling and UTF-16 range remain exact");
    }
  }
});

test("el léxico rechaza duplicados que solo difieren por mayúsculas/minúsculas", () => {
  const entries = [
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "Moon", id: "duplicate-case-a" }),
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "moon", id: "duplicate-case-b" })
  ];
  const result = segmentLanguageText(base({
    text: "Moon",
    languageTag: "en-US",
    approvedLexiconEntries: entries
  }));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "approved-lexicon-duplicate-entry");
});


test("el segmentador contiene getters y proxies que lanzan al leer el locale", () => {
  const valid = base({ text: "Safe word", languageTag: "en" });
  Object.defineProperty(valid, "languageTag", {
    enumerable: true,
    get() { throw new Error("hidden locale getter"); }
  });
  const getterResult = segmentLanguageText(valid);
  assert.equal(getterResult.status, "rejected");
  assert.equal(getterResult.error.code, "invalid-input");

  const proxy = new Proxy({}, {
    get(_target, property) {
      if (property === "projectId") throw new Error("project getter trap");
      return undefined;
    }
  });
  const proxyResult = segmentLanguageText(proxy);
  assert.equal(proxyResult.status, "rejected");
  assert.equal(proxyResult.error.code, "invalid-input");
});


test("RUNTIME-30: los selectores de variación emoji no convierten símbolos en palabras",()=>{
  const text="love ❤️ e\u0301lan";
  const result=segmentLanguageText(base({text,granularity:"word",languageTag:"en"}));
  assert.equal(result.status,"complete");
  assert.equal(result.segments.map(piece=>piece.text).join(""),text);
  assert.ok(result.segments.some(piece=>piece.text==="love"&&piece.kind==="word"&&piece.isWordLike===true));
  assert.ok(result.segments.some(piece=>piece.text==="❤️"&&piece.kind==="other"&&piece.isWordLike===false));
  assert.ok(result.segments.some(piece=>piece.text==="e\u0301lan"&&piece.kind==="word"&&piece.isWordLike===true));
  for(const piece of result.segments) {
    assert.equal(piece.text,text.slice(piece.startUtf16,piece.endUtf16));
  }
});

test("RUNTIME-30 mantiene dígitos numéricos suplementarios en un único token y offsets UTF-16 absolutos",()=>{
  const text="𝟙,𝟚.𝟛";
  const startUtf16=7;
  const result=segmentLanguageText(base({text,startUtf16,languageTag:"en"}));
  assert.equal(result.status,"complete");
  const numbers=result.segments.filter(piece=>piece.kind==="number");
  assert.equal(numbers.length,1);
  assert.equal(numbers[0].text,text);
  assert.equal(numbers[0].startUtf16,startUtf16);
  assert.equal(numbers[0].endUtf16,startUtf16+text.length);
  for(const piece of result.segments) {
    assert.equal(piece.text,text.slice(piece.startUtf16-startUtf16,piece.endUtf16-startUtf16));
  }
});


test("RUNTIME-30 conserva Nl y No fuera de los tokens decimales",()=>{
 const text="Ⅳ.Ⅴ ²,³ ١٢٣ 1,234.56";const result=segmentLanguageText(base({text,languageTag:"en"}));
 assert.equal(result.status,"complete");assert.equal(result.segments.map(s=>s.text).join(""),text);
 assert.deepEqual(result.segments.filter(s=>s.kind==="number").map(s=>s.text),["١٢٣","1,234.56"]);
 assert.ok(result.segments.some(s=>s.text.includes("Ⅳ")));assert.ok(result.segments.some(s=>s.text.includes("²")));
});
