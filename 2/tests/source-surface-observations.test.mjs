import test from "node:test";
import assert from "node:assert/strict";
import { observeNarrativeSourceSurface } from "../dist/index.js";

function snapshot(language, text, overrides = {}) {
  return {
    projectId: "project-1",
    documentId: "document-1",
    revision: 7,
    language,
    text,
    sourceFormat: "txt",
    ...overrides
  };
}

const LANGUAGE_SAMPLES = [
  ["en", "The cat.", "latin"],
  ["zh", "中文。", "han"],
  ["es", "El niño.", "latin"],
  ["fr", "Élève.", "latin"],
  ["de", "Straße.", "latin"],
  ["ru", "Привет.", "cyrillic"],
  ["ja", "日本語かなカナ。", "han"],
  ["pt", "Coração.", "latin"],
  ["it", "L'azione.", "latin"],
  ["ar", "مرحبا!", "arabic"],
  ["ko", "한국어.", "hangul"],
  ["nl", "De jongen.", "latin"],
  ["hi", "नमस्ते।", "devanagari"],
  ["bn", "বাংলা।", "bengali"],
  ["ur", "اردو۔", "arabic"],
  ["tr", "Türkçe.", "latin"],
  ["pl", "Żółć.", "latin"],
  ["sv", "Åäö.", "latin"],
  ["fa", "فارسی.", "arabic"],
  ["id", "Bahasa.", "latin"],
  ["vi", "Tiếng Việt.", "latin"],
  ["el", "Ελληνικά.", "greek"],
  ["he", "שלום!", "hebrew"],
  ["uk", "Україна.", "cyrillic"],
  ["ro", "Știință.", "latin"],
  ["cs", "Příliš.", "latin"],
  ["th", "ภาษาไทย.", "thai"],
  ["da", "Rødgrød.", "latin"],
  ["no", "Bokmål.", "latin"],
  ["ta", "தமிழ்.", "tamil"]
];

test("acepta los 30 códigos declarados y observa la escritura correspondiente", () => {
  assert.equal(LANGUAGE_SAMPLES.length, 30);
  for (const [language, text, expectedScript] of LANGUAGE_SAMPLES) {
    const result = observeNarrativeSourceSurface(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.equal(result.declaredLanguage, language, language);
    assert.equal(result.languageFit.status, "consistent", language);
    assert.deepEqual(result.languageFit.unexpectedScripts, [], language);
    assert.equal(result.languageProfileVersion, "0.1.0", language);
    assert.ok(result.counts.scripts[expectedScript] > 0, language);
    assert.equal(result.observations.map(item => item.surface).join(""), text, language);
    assert.equal(result.graphemeSegmentation.clusters.map(item => item.surface).join(""), text, language);
    assert.equal(result.graphemeSegmentation.status, "complete", language);
    assert.equal(result.sourceStructure.status, "complete", language);
    assert.equal(result.sourceStructure.sentenceCandidates.map(item => item.surface).join(""), text, language);
    assert.equal(result.textUnits.status, "complete", language);
    assert.equal(result.textUnits.units.map(item => item.surface).join(""), text, language);
    assert.equal(result.textUnits.processedTextUnits, text.length, language);
    assert.ok(result.observations.every(item => item.end > item.start), language);
    assert.equal(result.punctuation.declaredLanguage, language, language);
    assert.equal(result.punctuation.status, "complete", language);
    assert.ok(result.punctuation.markCount > 0, language);
  }
});

test("integra evidencia ortográfica de los 30 perfiles en el observador de adquisición", () => {
  const scriptOnly = new Set(["en", "zh", "ja", "it", "ar", "ko", "nl", "hi", "bn", "id", "el", "he", "th", "ta"]);
  for (const [language, text] of LANGUAGE_SAMPLES) {
    const result = observeNarrativeSourceSurface(snapshot(language, text));
    const integrated = result.orthographicEvidence;
    assert.equal(integrated.processingStatus, "complete", language);
    assert.equal(integrated.processedTextUnits, text.length, language);
    assert.equal(integrated.assessment.language, language, language);
    assert.ok(integrated.assessment.profileId.startsWith(language + "-"), language);
    assert.ok(integrated.assessment.caution.length > 0, language);
    if (scriptOnly.has(language)) {
      assert.equal(integrated.assessment.evidenceMode, "script-profile-only", language);
      assert.equal(integrated.assessment.status, "script-profile-only", language);
    } else {
      assert.equal(integrated.assessment.evidenceMode, "project-authored-grapheme-candidate-set", language);
    }
  }
});

test("el observador integrado expone marcadores positivos de las 16 lenguas con perfil candidato", () => {
  const samples = [
    ["es", "El niño llegó. ¡Qué alegría!"],
    ["fr", "Le cœur est lié à l’œuvre."],
    ["de", "Die Straße ist groß."],
    ["ru", "Ёж живёт здесь."],
    ["pt", "A maçã não está só."],
    ["ur", "یہ ٹرین تیزی سے چلی۔"],
    ["tr", "Işık büyük, güzel ve açık."],
    ["pl", "Łódź, żółć, śnieg i łąka."],
    ["sv", "Åsa såg älgen över sjön."],
    ["fa", "چرا ژاله گفت گلاب؟"],
    ["vi", "Đường phố có tiếng nói."],
    ["uk", "Її ґанок біля Києва."],
    ["ro", "Ștefan ține o pâine."],
    ["cs", "Příliš žluťoučký kůň."],
    ["da", "Ærlig øvelse på åben ø."],
    ["no", "Øyvind går på blå ås."]
  ];
  assert.equal(samples.length, 16);
  for (const [language, text] of samples) {
    const result = observeNarrativeSourceSurface(snapshot(language, text));
    const evidence = result.orthographicEvidence.assessment;
    assert.equal(result.orthographicEvidence.processingStatus, "complete", language);
    assert.equal(evidence.status, "markers-observed", language);
    assert.ok(evidence.observedMarkerCount > 0, language);
    assert.ok(evidence.distinctObservedMarkerCount > 0, language);
    assert.ok(evidence.matchedMarkerCodePoints.length > 0, language);
  }
});

test("la evidencia ortográfica respeta el prefijo realmente procesado y no examina la cola", () => {
  const text = "Casa niño.";
  const result = observeNarrativeSourceSurface(snapshot("es", text), { maxCodePoints: 4 });
  const integrated = result.orthographicEvidence;
  assert.equal(result.status, "partial");
  assert.equal(integrated.processingStatus, "partial");
  assert.ok(integrated.processedTextUnits > 0);
  assert.ok(integrated.processedTextUnits < text.length);
  assert.ok(integrated.processedTextUnits <= 4);
  const processedPrefix = text.slice(0, integrated.processedTextUnits);
  const unprocessedSuffix = text.slice(integrated.processedTextUnits);
  assert.equal(processedPrefix.includes("ñ"), false);
  assert.ok(unprocessedSuffix.includes("ñ"));
  assert.equal(integrated.assessment.status, "no-marker-observed");
  assert.ok(result.warnings.some(warning => warning.includes("solo cubre el prefijo procesado")));
});

test("el observador integrado reconoce formas canónicas sin modificar el texto descompuesto", () => {
  const text = "nin\u0303o";
  const result = observeNarrativeSourceSurface(snapshot("es", text));
  const evidence = result.orthographicEvidence.assessment;
  assert.equal(result.orthographicEvidence.processingStatus, "complete");
  assert.equal(evidence.status, "markers-observed");
  assert.deepEqual(evidence.matchedMarkerCodePoints, [0x00f1]);
  assert.equal(text, "nin\u0303o");
  assert.equal(result.observations.map(item => item.surface).join(""), text);
});

test("la ausencia de marcadores queda como señal limitada y nunca como mismatch", () => {
  const result = observeNarrativeSourceSurface(snapshot("es", "El libro está aquí."));
  assert.equal(result.languageFit.status, "consistent");
  assert.equal(result.orthographicEvidence.assessment.status, "no-marker-observed");
  assert.ok(result.warnings.some(warning => warning.includes("no demuestra incompatibilidad")));
});

test("clasifica los signos calendáricos y contables tamiles como símbolos, no como puntuación", () => {
  const text = "௳௴௵௶௷௸௹௺";
  const result = observeNarrativeSourceSurface(snapshot("ta", text));
  const tamilMarks = result.observations.filter(item => item.script === "tamil");
  assert.equal(result.status, "complete");
  assert.equal(tamilMarks.length, Array.from(text).length);
  assert.ok(tamilMarks.every(item => item.category === "symbol"));
  assert.equal(result.counts.categories.symbol, Array.from(text).length);
  assert.equal(result.counts.categories.punctuation, 0);
});

test("preserva offsets UTF-16 y fragmentos literales con pares sustitutos y marcas combinantes", () => {
  const text = "a😀e\u0301猫";
  const result = observeNarrativeSourceSurface(snapshot("en", text));
  assert.equal(result.status, "complete");
  assert.deepEqual(result.observations.map(item => [item.start, item.end, item.surface]), [
    [0, 1, "a"], [1, 3, "😀"], [3, 4, "e"], [4, 5, "\u0301"], [5, 6, "猫"]
  ]);
  for (const item of result.observations) {
    assert.equal(text.slice(item.start, item.end), item.surface);
  }
  assert.equal(result.counts.codePoints, 5);
  assert.equal(result.counts.utf16Units, text.length);
  assert.equal(result.observations[3].category, "combining-mark");
});

test("distingue números, puntuación, espacios, controles y dirección fuerte", () => {
  const result = observeNarrativeSourceSurface(snapshot("ar", "١٢، مرحبا"));
  assert.equal(result.counts.categories.number, 2);
  assert.equal(result.counts.categories.punctuation, 1);
  assert.equal(result.counts.categories.whitespace, 1);
  assert.equal(result.counts.strongDirections.rtl, 5);
  assert.equal(result.declaredDirection, "rtl");
});

test("declara parcialidad y rango exacto al agotar el presupuesto", () => {
  const result = observeNarrativeSourceSurface(snapshot("es", "abc😀def"), { maxCodePoints: 3 });
  assert.equal(result.status, "partial");
  // El tercer punto de código inicia un grafema cuyo límite aún no se confirma.
  // La salida conjunta no lo declara procesado hasta disponer de la siguiente frontera.
  assert.equal(result.processedTextUnits, 2);
  assert.deepEqual(result.unprocessedRange, { start: 2, end: 8 });
  assert.equal(result.graphemeSegmentation.status, "partial");
  assert.equal(result.omissions.length, 1);
  assert.equal(result.observations.map(item => item.surface).join(""), "abc");
});

test("preserva y marca sustitutos UTF-16 aislados sin inventar un carácter", () => {
  const text = "x\ud800y";
  const result = observeNarrativeSourceSurface(snapshot("en", text));
  assert.equal(result.status, "complete");
  assert.equal(result.counts.malformedSurrogates, 1);
  assert.equal(result.observations[1].surface, "\ud800");
  assert.equal(result.observations[1].wellFormedUnicodeScalar, false);
  assert.equal(text.slice(result.observations[1].start, result.observations[1].end), "\ud800");
});

test("rechaza objetos con getters, idiomas desconocidos y presupuestos inválidos", () => {
  const hostile = snapshot("en", "abc");
  Object.defineProperty(hostile, "text", { enumerable: true, get() { throw new Error("no ejecutar"); } });
  assert.throws(() => observeNarrativeSourceSurface(hostile), /propiedad ausente o ejecutable/);
  assert.throws(() => observeNarrativeSourceSurface(snapshot("xx", "abc")), /catálogo de 30 idiomas/);
  assert.throws(() => observeNarrativeSourceSurface(snapshot("en", "abc"), { maxCodePoints: 0 }), /maxCodePoints/);
  assert.throws(() => observeNarrativeSourceSurface(snapshot("en", "abc"), { maxCodePoints: 250001 }), /maxCodePoints/);
});

test("un texto vacío produce adquisición completa sin fabricar observaciones", () => {
  const result = observeNarrativeSourceSurface(snapshot("ta", ""));
  assert.equal(result.status, "complete");
  assert.equal(result.counts.codePoints, 0);
  assert.equal(result.processedTextUnits, 0);
  assert.deepEqual(result.observations, []);
  assert.deepEqual(result.scriptRuns, []);
  assert.equal(result.unprocessedRange, null);
});

test("no confunde vocales tailandesas con marcas ni signos matemáticos con letras latinas", () => {
  const thai = observeNarrativeSourceSurface(snapshot("th", "า ำ เ ไ ั ิ ่"));
  for (const surface of ["า", "ำ", "เ", "ไ"]) {
    const item = thai.observations.find(value => value.surface === surface);
    assert.ok(item, surface);
    assert.equal(item.script, "thai", surface);
    assert.equal(item.category, "letter", surface);
  }
  for (const surface of ["ั", "ิ", "่"]) {
    const item = thai.observations.find(value => value.surface === surface);
    assert.ok(item, surface);
    assert.equal(item.script, "inherited", surface);
    assert.equal(item.category, "combining-mark", surface);
  }

  const latin = observeNarrativeSourceSurface(snapshot("en", "× ÷"));
  assert.ok(latin.observations.every(item => item.script === "common"));
  assert.ok(latin.observations.filter(item => item.category !== "whitespace").every(item => item.category === "symbol"));
});


test("integra las citas literales en el observador principal sin atribuir hablantes", () => {
  const text = "«Dijo: “hola”.»";
  const result = observeNarrativeSourceSurface(snapshot("es", text));
  assert.equal(result.version, "0.10.0");
  assert.equal(result.quoteBoundaries.status, "complete");
  assert.equal(result.quoteBoundaries.quotedSpans.length, 2);
  assert.equal(result.quoteBoundaries.quotedSpans[0].surface, text);
  assert.equal(result.quoteBoundaries.quotedSpans[1].content, "hola");
  assert.ok(result.warnings.some(warning => warning.includes("no prueban que el tramo sea diálogo")));
});

test("propaga al resultado conjunto la parcialidad de límites de cita", () => {
  const text = "“uno” y “dos”";
  const result = observeNarrativeSourceSurface(snapshot("en", text), { maxCodePoints: 4 });
  assert.equal(result.status, "partial");
  assert.equal(result.quoteBoundaries.status, "partial");
  assert.ok(result.unprocessedRange);
  assert.ok(result.quoteBoundaries.unprocessedRange);
  assert.equal(result.unprocessedRange.start,
    Math.min(result.graphemeSegmentation.unprocessedRange?.start ?? Infinity,
      result.sourceStructure.unprocessedRange?.start ?? Infinity,
      result.textUnits.unprocessedRange?.start ?? Infinity,
      result.quoteBoundaries.unprocessedRange.start));
});


test("integra candidatos numéricos literales en el observador principal", () => {
  const text = "En ٢٠٢٦/١٢/٠١ hubo una nota.";
  const result = observeNarrativeSourceSurface(snapshot("ar", text));
  assert.equal(result.version, "0.10.0");
  assert.equal(result.numericSequences.status, "complete");
  assert.deepEqual(result.numericSequences.candidates.map(item => item.surface), ["٢٠٢٦/١٢/٠١"]);
  const candidate = result.numericSequences.candidates[0];
  assert.equal(text.slice(candidate.start, candidate.end), candidate.surface);
});

test("propaga el límite de candidatos numéricos al estado y rango globales", () => {
  const text = "1 y 2";
  const result = observeNarrativeSourceSurface(snapshot("es", text), { maxNumericCandidates: 1 });
  assert.equal(result.numericSequences.status, "partial");
  assert.equal(result.status, "partial");
  assert.deepEqual(result.numericSequences.unprocessedRange, { start: 4, end: text.length });
  assert.deepEqual(result.unprocessedRange, { start: 4, end: text.length });
});


test("integra puntuación literal para cada uno de los 30 códigos declarados", () => {
  const samples = [
    ["en", "Wait!"], ["zh", "你好，世界。"], ["es", "¿Qué?"], ["fr", "Bonjour !"],
    ["de", "Hallo?"], ["ru", "Что?"], ["ja", "「本当？」"], ["pt", "Olá!"],
    ["it", "Ciao!"], ["ar", "مرحبا؟"], ["ko", "안녕。"], ["nl", "Hallo?"],
    ["hi", "नमस्ते।"], ["bn", "বাংলা।"], ["ur", "اردو؟"], ["tr", "Merhaba!"],
    ["pl", "Cześć!"], ["sv", "Hej!"], ["fa", "فارسی؟"], ["id", "Halo!"],
    ["vi", "Xin chào!"], ["el", "Τι;"], ["he", "שלום؟"], ["uk", "Що?"],
    ["ro", "Ce?"], ["cs", "Co?"], ["th", "อะไร؟"], ["da", "Hej!"],
    ["no", "Hei!"], ["ta", "என்ன?"]
  ];
  assert.equal(samples.length, 30);
  for (const [language, text] of samples) {
    const result = observeNarrativeSourceSurface(snapshot(language, text));
    assert.equal(result.status, "complete", language);
    assert.equal(result.punctuation.declaredLanguage, language, language);
    assert.ok(result.punctuation.markCount > 0, language);
    for (const mark of result.punctuation.marks) {
      assert.equal(text.slice(mark.start, mark.end), mark.surface, language);
    }
  }
});

test("clasifica U+037E como interrogación griega y mantiene U+003B como separador", () => {
  const greek = observeNarrativeSourceSurface(snapshot("el", "Τι;"));
  assert.deepEqual(greek.punctuation.marks.map(mark => [mark.surface, mark.role]), [
    [";", "interrogative"]
  ]);
  const ascii = observeNarrativeSourceSurface(snapshot("el", "uno; dos"));
  assert.deepEqual(ascii.punctuation.marks.map(mark => [mark.surface, mark.role]), [
    [";", "separator"]
  ]);
});

test("propaga el límite maxPunctuationMarks al resultado conjunto", () => {
  const text = "uno, dos? tres.";
  const result = observeNarrativeSourceSurface(snapshot("es", text), { maxPunctuationMarks: 1 });
  assert.equal(result.punctuation.status, "partial");
  assert.equal(result.punctuation.markCount, 1);
  assert.equal(result.punctuation.marks[0].surface, ",");
  assert.equal(result.status, "partial");
  assert.deepEqual(result.punctuation.unprocessedRange, {
    start: text.indexOf("?"),
    end: text.length
  });
  assert.deepEqual(result.unprocessedRange, {
    start: text.indexOf("?"),
    end: text.length
  });
});

test("rechaza un presupuesto inválido de signos", () => {
  assert.throws(() => observeNarrativeSourceSurface(
    snapshot("es", "Hola."), { maxPunctuationMarks: 0 }
  ), /maxPunctuationMarks/);
});


test("advierte una etiqueta incompatible sin alterar el texto original", () => {
  const text = "مرحبا";
  const result = observeNarrativeSourceSurface(snapshot("hi", text));
  assert.equal(result.status, "complete");
  assert.equal(result.languageFit.status, "mismatch");
  assert.equal(result.languageFit.scriptStatus, "mismatch");
  assert.equal(result.languageFit.directionStatus, "mismatch");
  assert.deepEqual(result.languageFit.observedScripts, ["arabic"]);
  assert.equal(result.observations.map(item => item.surface).join(""), text);
  assert.ok(result.warnings.some(warning => warning.includes("no coincide con el perfil")));
});

test("identifica mezcla de escrituras sin marcar la extracción como fallida", () => {
  const result = observeNarrativeSourceSurface(snapshot("ar", "مرحبا English"));
  assert.equal(result.status, "complete");
  assert.equal(result.languageFit.status, "mixed");
  assert.equal(result.languageFit.scriptStatus, "mixed");
  assert.equal(result.languageFit.directionStatus, "mixed");
  assert.deepEqual(result.languageFit.observedScripts, ["arabic", "latin"]);
});

test("localiza mezcla de escrituras dentro de una misma unidad con offsets UTF-16 exactos", () => {
  const text = "😀,á漢";
  const result = observeNarrativeSourceSurface(snapshot("es", text));
  assert.equal(result.status, "complete");
  assert.equal(result.mixedScriptUnits.length, 1);
  const [unit] = result.mixedScriptUnits;
  assert.deepEqual(
    [unit.start, unit.end, unit.excerpt],
    [3, 6, "á漢"]
  );
  assert.deepEqual(unit.scripts, ["latin", "han"]);
  assert.deepEqual(unit.scriptCodePointCounts, { latin: 1, han: 1 });
  assert.equal(unit.letterCodePointCount, 2);
  assert.equal(unit.scriptTransitionCount, 1);
  assert.equal(unit.unitKind, "orthographic-token-candidate");
  assert.ok(result.warnings.some(warning => warning.includes("unidades ortográficas")));
});

test("no confunde escrituras distintas en unidades separadas con mezcla dentro de una unidad", () => {
  const result = observeNarrativeSourceSurface(snapshot("ar", "مرحبا English"));
  assert.equal(result.languageFit.status, "mixed");
  assert.deepEqual(result.mixedScriptUnits, []);
});

test("no declara compatibilidad cuando no hay letras que contrastar", () => {
  const result = observeNarrativeSourceSurface(snapshot("ja", "1234！？"));
  assert.equal(result.languageFit.status, "unverifiable");
  assert.equal(result.languageFit.scriptStatus, "no-letter-evidence");
});
