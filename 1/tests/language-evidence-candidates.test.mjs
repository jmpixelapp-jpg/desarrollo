import test from "node:test";
import assert from "node:assert/strict";
import {
  collectLanguageEvidenceCandidates,
  DEFAULT_LANGUAGE_EVIDENCE_TOKENS,
  LANGUAGE_EVIDENCE_SCHEMA_VERSION,
  MAX_LANGUAGE_EVIDENCE_TOKENS,
  MAX_LANGUAGE_EVIDENCE_TEXT_UNITS
} from "../dist/language-evidence-candidates.js";
import { LANGUAGE_CATALOG } from "../dist/language-catalog.js";
import { profileUnicodeScriptAndDirection } from "../dist/unicode-script-profile.js";
import {
  collectLanguageEvidenceCandidatesWithScriptProfile
} from "../dist/language-evidence-candidates.js";

const makeInput = (text, overrides = {}) => ({
  projectId: "language-evidence-project",
  documentId: "chapter-1",
  revision: 4,
  blockId: "paragraph-1",
  startUtf16: 100,
  text,
  ...overrides
});

test("recoge candidatos para las 30 lenguas sin asignar idioma", () => {
  const samples = {
    Latn: "sample text", Cyrl: "пример текста", Grek: "κείμενο", Arab: "العربية",
    Hebr: "עברית", Hani: "漢字", Hira: "ひらがな", Kana: "カタカナ",
    Hang: "한국어", Deva: "हिन्दी", Beng: "বাংলা", Thai: "ภาษาไทย", Taml: "தமிழ்"
  };
  for (const entry of LANGUAGE_CATALOG) {
    const sampleText = entry.scripts.map((script) => samples[script]).join(" ");
    const result = collectLanguageEvidenceCandidates(makeInput(sampleText));
    assert.notEqual(result.status, "rejected", entry.tag);
    assert.equal(result.language.tag, "und", entry.tag);
    assert.ok(result.candidates.some((candidate) => candidate.baseLanguage === entry.tag), entry.tag);
  }
});

test("rankea marcadores léxicos sin convertir el conteo en confianza", () => {
  const text = "La casa está en el bosque, y la noche es tranquila.";
  const result = collectLanguageEvidenceCandidates(makeInput(text));
  const spanish = result.candidates.find((candidate) => candidate.baseLanguage === "es");
  assert.ok(spanish);
  assert.equal(spanish.distinctMarkerCount, 4);
  assert.equal(result.language.status, "undetermined");
  assert.equal(result.language.tag, "und");
  assert.ok(!("confidence" in spanish));
});

test("busca marcadores internos en chino, japonés, tailandés y tamil sin asignar idioma", () => {
  const cases = [
    { language: "zh", text: "我想知道这个问题，因为没有时间，所以没有去。", markers: ["这个", "因为", "没有", "所以"] },
    { language: "ja", text: "これは小さな物語です。彼は静かに話していました。しかし、誰も気づきませんでした。", markers: ["これ", "です", "して", "しかし"] },
    { language: "th", text: "วันนี้ฉันจะไปที่ตลาด เพราะมีของที่ต้องซื้อ", markers: ["จะ", "ที่", "เพราะ", "มี", "ของ"] },
    { language: "ta", text: "நான் இன்று வீட்டிற்கு சென்றேன், ஆனால் அவர் அங்கு இல்லை.", markers: ["நான்", "ஆனால்", "அவர்", "இல்"] }
  ];

  for (const sample of cases) {
    const startUtf16 = 320;
    const result = collectLanguageEvidenceCandidates(makeInput(sample.text, { startUtf16 }));
    const candidate = result.candidates.find(item => item.baseLanguage === sample.language);
    assert.ok(candidate, sample.language + ": candidato por escritura");
    assert.equal(result.language.tag, "und", sample.language + ": conserva abstención");
    assert.ok(result.metrics.substringMarkerOccurrences >= sample.markers.length, sample.language);
    for (const marker of sample.markers) {
      const evidence = candidate.evidence.find(span =>
        span.matchKind === "substring" && span.normalizedToken === marker
      );
      assert.ok(evidence, sample.language + ": evidencia " + marker);
      assert.equal(sample.text.slice(evidence.startUtf16 - startUtf16, evidence.endUtf16 - startUtf16), evidence.text);
      assert.equal(evidence.text.normalize("NFC").toLowerCase(), marker);
    }
    assert.ok(candidate.evidenceKinds.includes("substring-marker"), sample.language);
  }
});


test("recupera evidencia léxica propia en los 30 idiomas base", () => {
  const samples = [
    ["en", "although the story continued", "although", "whole-token"],
    ["zh", "因为我们知道这个问题，所以继续前进。", "因为", "substring"],
    ["es", "aunque la noche parecía tranquila", "aunque", "whole-token"],
    ["fr", "toujours ensemble pendant la nuit", "toujours", "whole-token"],
    ["de", "während der langen Nacht", "während", "whole-token"],
    ["ru", "потому что история продолжается", "потому", "whole-token"],
    ["ja", "しかし物語はまだ続いています。", "しかし", "substring"],
    ["pt", "sempre juntos durante a noite", "sempre", "whole-token"],
    ["it", "perché la storia continua", "perché", "whole-token"],
    ["ar", "لأن الكتاب جديد", "لأن", "whole-token"],
    ["ko", "왜냐하면 이야기는 계속된다", "왜냐하면", "whole-token"],
    ["nl", "terwijl het verhaal doorgaat", "terwijl", "whole-token"],
    ["hi", "क्योंकि कहानी अभी जारी है", "क्योंकि", "whole-token"],
    ["bn", "কারণ গল্পটি এখনও চলছে", "কারণ", "whole-token"],
    ["ur", "کیونکہ کہانی ابھی جاری ہے", "کیونکہ", "whole-token"],
    ["tr", "çünkü hikâye devam ediyor", "çünkü", "whole-token"],
    ["pl", "ponieważ opowieść nadal trwa", "ponieważ", "whole-token"],
    ["sv", "eftersom berättelsen fortsätter", "eftersom", "whole-token"],
    ["fa", "زیرا داستان ادامه دارد", "زیرا", "whole-token"],
    ["id", "karena cerita masih berlanjut", "karena", "whole-token"],
    ["vi", "vì câu chuyện vẫn tiếp tục", "vì", "whole-token"],
    ["el", "επειδή η ιστορία συνεχίζεται", "επειδή", "whole-token"],
    ["he", "מפני שהסיפור עדיין נמשך", "מפני", "whole-token"],
    ["uk", "тому що історія триває", "тому", "whole-token"],
    ["ro", "deoarece povestea continuă", "deoarece", "whole-token"],
    ["cs", "protože příběh pokračuje", "protože", "whole-token"],
    ["th", "เพราะเรื่องราวยังคงดำเนินต่อไป", "เพราะ", "substring"],
    ["da", "fordi historien fortsætter", "fordi", "whole-token"],
    ["no", "fordi historien fortsetter", "fordi", "whole-token"],
    ["ta", "ஆனால் கதை இன்னும் தொடர்கிறது", "ஆனால்", "substring"]
  ];

  assert.equal(samples.length, 30);
  for (const [language, text, marker, kind] of samples) {
    const startUtf16 = 900;
    const result = collectLanguageEvidenceCandidates(makeInput(text, { startUtf16 }));
    assert.equal(result.language.tag, "und", language + ": conserva abstención");
    const candidate = result.candidates.find(item => item.baseLanguage === language);
    assert.ok(candidate, language + ": candidato");
    const span = candidate.evidence.find(item => item.normalizedToken === marker && item.matchKind === kind);
    assert.ok(span, language + ": marcador recuperado");
    assert.equal(text.slice(span.startUtf16 - startUtf16, span.endUtf16 - startUtf16), span.text,
      language + ": rango UTF-16 literal");
  }
});

test("reconoce marcadores con diacríticos opcionales sin alterar el fragmento fuente", () => {
  const samples = [
    ["ar", "إِنَّ الْكِتَابَ جَدِيدٌ", "الكتاب"],
    ["ur", "نَہِیں یہ ایک کتاب ہے", "نہیں"],
    ["fa", "خَوب است و این کتاب است", "خوب"],
    ["he", "שָׁלוֹם לכולם", "שלום"]
  ];

  for (const [language, text, marker] of samples) {
    const result = collectLanguageEvidenceCandidates(makeInput(text, { startUtf16: 1400 }));
    const candidate = result.candidates.find(item => item.baseLanguage === language);
    assert.ok(candidate, language + ": candidato con marcas opcionales");
    const span = candidate.evidence.find(item => item.normalizedToken === marker);
    assert.ok(span, language + ": marcador sin marcas");
    assert.notEqual(span.text, span.normalizedToken, language + ": conserva el literal marcado");
    assert.equal(text.slice(span.startUtf16 - 1400, span.endUtf16 - 1400), span.text,
      language + ": offsets UTF-16");
    assert.equal(result.language.tag, "und", language + ": no asigna idioma");
  }
});

test("conserva offsets UTF-16 absolutos y extractos literales", () => {
  const text = "La casa está en el bosque.";
  const result = collectLanguageEvidenceCandidates(makeInput(text, { startUtf16: 250 }));
  const spanish = result.candidates.find((candidate) => candidate.baseLanguage === "es");
  assert.ok(spanish);
  const accent = spanish.evidence.find((span) => span.text === "está");
  assert.ok(accent);
  assert.equal(accent.startUtf16, 250 + text.indexOf("está"));
  assert.equal(accent.endUtf16, accent.startUtf16 + "está".length);
  assert.equal(text.slice(accent.startUtf16 - 250, accent.endUtf16 - 250), accent.text);
});

test("mantiene candidatos compartidos para escritura árabe y se abstiene", () => {
  const result = collectLanguageEvidenceCandidates(makeInput("هذا النص واضح في المنزل."));
  const codes = new Set(result.candidates.map((candidate) => candidate.baseLanguage));
  assert.ok(codes.has("ar"));
  assert.ok(codes.has("fa"));
  assert.ok(codes.has("ur"));
  assert.equal(result.language.tag, "und");
});

test("usa kana/hangul para estrechar compatibilidad sin inferir idioma", () => {
  const japanese = collectLanguageEvidenceCandidates(makeInput("漢字 ひらがな カタカナ"));
  const korean = collectLanguageEvidenceCandidates(makeInput("한국어 漢字"));
  const japaneseCompatible = japanese.candidates.filter((c) => c.scriptCompatible).map((c) => c.baseLanguage);
  const koreanCompatible = korean.candidates.filter((c) => c.scriptCompatible).map((c) => c.baseLanguage);
  assert.deepEqual(japaneseCompatible, ["ja"]);
  assert.deepEqual(koreanCompatible, ["ko"]);
  assert.equal(japanese.language.tag, "und");
  assert.equal(korean.language.tag, "und");
});

test("no deduce idioma a partir de una palabra breve o de solo signos", () => {
  const short = collectLanguageEvidenceCandidates(makeInput("the"));
  const punctuation = collectLanguageEvidenceCandidates(makeInput("12345 — !!!"));
  assert.equal(short.language.tag, "und");
  assert.equal(punctuation.language.tag, "und");
  assert.equal(punctuation.candidates.length, 0);
});

test("aplica el presupuesto de tokens y señala parcialidad", () => {
  const result = collectLanguageEvidenceCandidates(makeInput(
    "The and with from have this text.",
    { limits: { maxTokens: 3 } }
  ));
  assert.equal(result.status, "partial");
  assert.equal(result.metrics.tokensExamined, 3);
  assert.equal(result.metrics.tokenBudgetReached, true);
  assert.ok(result.warnings.some((warning) => warning.includes("presupuesto de tokens")));
});

test("rechaza límites, origen y UTF-16 malformado", () => {
  const invalidLimit = collectLanguageEvidenceCandidates(makeInput("texto", {
    limits: { maxTokens: MAX_LANGUAGE_EVIDENCE_TOKENS + 1 }
  }));
  const oversized = collectLanguageEvidenceCandidates(makeInput("a".repeat(MAX_LANGUAGE_EVIDENCE_TEXT_UNITS + 1)));
  const malformed = collectLanguageEvidenceCandidates(makeInput("\uD800"));
  const invalidSource = collectLanguageEvidenceCandidates({ text: "texto" });
  assert.equal(invalidLimit.status, "rejected");
  assert.equal(oversized.status, "rejected");
  assert.equal(malformed.status, "rejected");
  assert.equal(invalidSource.status, "rejected");
  assert.ok(DEFAULT_LANGUAGE_EVIDENCE_TOKENS > 0);
});

test("limita spans de evidencia manteniendo contadores y marcando parcial", () => {
  const result = collectLanguageEvidenceCandidates(makeInput(
    "La casa está en el bosque y la noche es tranquila.",
    { limits: { maxEvidenceSpansPerCandidate: 2 } }
  ));
  const spanish = result.candidates.find((candidate) => candidate.baseLanguage === "es");
  assert.ok(spanish);
  assert.equal(result.status, "partial");
  assert.equal(spanish.evidence.length, 2);
  assert.ok(spanish.omittedDistinctMarkers > 0);
  assert.ok(spanish.matchedMarkerOccurrences >= spanish.distinctMarkerCount);
});

test("es determinista, serializable e inmutable", () => {
  const first = collectLanguageEvidenceCandidates(makeInput("La casa está en el bosque."));
  const second = collectLanguageEvidenceCandidates(makeInput("La casa está en el bosque."));
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.candidates));
  assert.ok(Object.isFrozen(first.candidates[0]));
  assert.ok(Object.isFrozen(first.candidates[0].evidence));
  assert.equal(LANGUAGE_EVIDENCE_SCHEMA_VERSION, "1.1.0");
});

test("no evalúa variantes regionales en esta fase", () => {
  const result = collectLanguageEvidenceCandidates(makeInput("The story and the characters."));
  assert.equal(result.variantAnalysis.status, "not-evaluated");
  assert.equal(result.language.tag, "und");
});

test("índice trie conserva marcadores internos superpuestos y rangos UTF-16", () => {
  const text = "彼は学生でした。しかし、物語は続きました。";
  const startUtf16 = 2_400;
  const result = collectLanguageEvidenceCandidates(makeInput(text, { startUtf16 }));
  const japanese = result.candidates.find(candidate => candidate.baseLanguage === "ja");
  assert.ok(japanese);
  for (const marker of ["でした", "した", "しかし"]) {
    const spans = japanese.evidence.filter(span =>
      span.matchKind === "substring" && span.normalizedToken === marker
    );
    assert.ok(spans.length > 0, marker + ": marker retained");
    for (const span of spans) {
      assert.equal(text.slice(span.startUtf16 - startUtf16, span.endUtf16 - startUtf16), span.text);
      assert.equal(span.text.normalize("NFC").toLowerCase(), marker);
    }
  }
  assert.equal(result.language.tag, "und");
  assert.ok(result.metrics.substringMarkerOccurrences >= 4);
});


test("reutiliza un perfil Unicode precomputado para el mismo bloque sin alterar la evidencia", () => {
  const input = makeInput("La casa está en el bosque.", {
    documentTextLengthUtf16: 500,
    startUtf16: 100
  });
  const profile = profileUnicodeScriptAndDirection(input);
  assert.equal(profile.status, "complete");
  const ordinary = collectLanguageEvidenceCandidates(input);
  const reused = collectLanguageEvidenceCandidatesWithScriptProfile(input, profile);
  assert.deepEqual(reused, ordinary);
});

test("rechaza reutilizar un perfil Unicode con offsets de otro bloque", () => {
  const profile = profileUnicodeScriptAndDirection(makeInput("La casa está en el bosque.", {
    documentTextLengthUtf16: 500,
    startUtf16: 100
  }));
  assert.equal(profile.status, "complete");
  const mismatched = collectLanguageEvidenceCandidatesWithScriptProfile(
    makeInput("La casa está en el bosque.", {
      documentTextLengthUtf16: 500,
      startUtf16: 101
    }),
    profile
  );
  assert.equal(mismatched.status, "rejected");
  assert.equal(mismatched.error.code, "precomputed-script-profile-source-mismatch");
});


test("no busca marcadores internos CJK/Tamil cuando el bloque solo contiene scripts no relacionados", () => {
  const input = makeInput("The evening wind carries a quiet story from the old house.");
  const result = collectLanguageEvidenceCandidates(input);
  assert.equal(result.status, "complete");
  assert.equal(result.language.tag, "und");
  assert.equal(result.metrics.substringMarkerOccurrences, 0);
  assert.ok(result.candidates.some(candidate => candidate.baseLanguage === "en"));
  for (const candidate of result.candidates) {
    assert.ok(!candidate.evidence.some(span => span.matchKind === "substring"));
  }
});


test("propaga source-offset-overflow antes de recolectar evidencia léxica", () => {
  const result = collectLanguageEvidenceCandidates(makeInput("abc", {
    startUtf16: Number.MAX_SAFE_INTEGER
  }));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "source-offset-overflow");
  assert.deepEqual(result.candidates, []);
});
