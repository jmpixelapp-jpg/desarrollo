import test from "node:test";
import assert from "node:assert/strict";
import {
  collectLanguageVariantEvidenceCandidates,
  EVALUATED_LANGUAGE_VARIANT_TAGS,
  LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION,
  DEFAULT_LANGUAGE_VARIANT_EVIDENCE_TOKENS
} from "../dist/language-variant-evidence.js";

const base = (text, overrides = {}) => ({
  projectId: "variant-project",
  documentId: "chapter-variant-01",
  revision: 2,
  blockId: "paragraph-variant-01",
  startUtf16: 100,
  text,
  ...overrides
});

test("recoge marcadores ortográficos ingleses con offsets absolutos y texto literal", () => {
  const text = "The colour and centre are grey.";
  const result = collectLanguageVariantEvidenceCandidates(base(text));
  assert.equal(result.status, "complete");
  assert.equal(result.language.tag, "und");
  assert.equal(result.variantAnalysis.status, "candidate-evidence");
  const british = result.variantAnalysis.candidates.find((item) => item.variantTag === "en-GB");
  assert.ok(british);
  assert.equal(british.baseLanguage, "en");
  assert.ok(british.distinctMarkerCount >= 3);
  assert.ok(british.evidence.some((span) =>
    span.text === "colour" && span.startUtf16 === 104 && span.endUtf16 === 110
  ));
  assert.ok(british.markerKinds.includes("orthographic-marker"));
  assert.equal(result.schemaVersion, LANGUAGE_VARIANT_EVIDENCE_SCHEMA_VERSION);
});

test("recoge ortografía estadounidense sin asignar en-US", () => {
  const result = collectLanguageVariantEvidenceCandidates(base("The color center is gray."));
  assert.deepEqual(result.variantAnalysis.candidates.map((item) => item.variantTag), ["en-US"]);
  assert.equal(result.language.tag, "und");
});

test("recoge marcadores léxicos portugueses sin asignar pt-BR o pt-PT", () => {
  const brazilian = collectLanguageVariantEvidenceCandidates(base("O ônibus e o celular estão no banheiro."));
  const european = collectLanguageVariantEvidenceCandidates(base("O autocarro e o telemóvel estão no frigorífico."));
  assert.deepEqual(brazilian.variantAnalysis.candidates.map((item) => item.variantTag), ["pt-BR"]);
  assert.deepEqual(european.variantAnalysis.candidates.map((item) => item.variantTag), ["pt-PT"]);
  assert.equal(brazilian.language.tag, "und");
  assert.equal(european.language.tag, "und");
  assert.ok(brazilian.variantAnalysis.candidates[0].markerKinds.includes("regional-lexeme"));
});

test("recoge marcadores españoles curados sin asignar variante", () => {
  const spain = collectLanguageVariantEvidenceCandidates(base("El ordenador y el móvil están junto al zumo."));
  const mexico = collectLanguageVariantEvidenceCandidates(base("La alberca y la chamarra están aquí."));
  assert.deepEqual(spain.variantAnalysis.candidates.map((item) => item.variantTag), ["es-ES"]);
  assert.deepEqual(mexico.variantAnalysis.candidates.map((item) => item.variantTag), ["es-MX"]);
  assert.equal(spain.language.tag, "und");
  assert.equal(mexico.language.tag, "und");
});

test("preserva ambigüedad cuando aparecen marcadores opuestos de la misma lengua", () => {
  const result = collectLanguageVariantEvidenceCandidates(base(
    "The color centre and the colour center are here."
  ));
  assert.equal(result.variantAnalysis.status, "ambiguous");
  const ambiguity = result.variantAnalysis.ambiguities.find((item) => item.baseLanguage === "en");
  assert.ok(ambiguity);
  assert.deepEqual(ambiguity.competingVariantTags, ["en-GB", "en-US"]);
  assert.equal(result.language.tag, "und");
});

test("reporta variantes no evaluadas en lugar de extrapolar cobertura", () => {
  const result = collectLanguageVariantEvidenceCandidates(base("texto sin marcador regional"));
  assert.equal(result.variantAnalysis.status, "insufficient-evidence");
  assert.ok(result.variantAnalysis.evaluatedVariantTags.includes("en-GB"));
  assert.ok(result.variantAnalysis.evaluatedVariantTags.includes("pt-BR"));
  assert.ok(result.variantAnalysis.notEvaluatedVariantTags.includes("en-CA"));
  assert.ok(result.variantAnalysis.notEvaluatedVariantTags.includes("es-AR"));
  assert.deepEqual(result.variantAnalysis.evaluatedVariantTags, EVALUATED_LANGUAGE_VARIANT_TAGS);
  assert.equal(result.variantAnalysis.candidates.length, 0);
});

test("separa marcadores distintos de ocurrencias repetidas sin duplicar evidencia", () => {
  const result = collectLanguageVariantEvidenceCandidates(base("colour colour centre colour"));
  const british = result.variantAnalysis.candidates.find((item) => item.variantTag === "en-GB");
  assert.ok(british);
  assert.equal(british.distinctMarkerCount, 2);
  assert.equal(british.matchedMarkerOccurrences, 4);
  assert.equal(british.evidence.length, 2);
});

test("normaliza casing y acentos para buscar pero conserva el span literal", () => {
  const result = collectLanguageVariantEvidenceCandidates(base("ÔNIBUS e TELEMÓVEL"));
  const brazil = result.variantAnalysis.candidates.find((item) => item.variantTag === "pt-BR");
  const portugal = result.variantAnalysis.candidates.find((item) => item.variantTag === "pt-PT");
  assert.ok(brazil);
  assert.ok(portugal);
  assert.equal(brazil.evidence[0].text, "ÔNIBUS");
  assert.equal(portugal.evidence[0].text, "TELEMÓVEL");
  assert.equal(result.language.tag, "und");
});

test("el presupuesto de tokens produce parcialidad explícita", () => {
  const result = collectLanguageVariantEvidenceCandidates(base(
    "one two three colour four",
    { limits: { maxTokens: 3 } }
  ));
  assert.equal(result.status, "partial");
  assert.equal(result.metrics.tokensExamined, 3);
  assert.equal(result.metrics.tokenBudgetReached, true);
  assert.ok(result.warnings.some((warning) => warning.includes("presupuesto de tokens")));
});

test("los límites de spans y candidatos informan omisiones", () => {
  const spanLimited = collectLanguageVariantEvidenceCandidates(base(
    "colour centre colour organised traveller",
    { limits: { maxEvidenceSpansPerCandidate: 1 } }
  ));
  const british = spanLimited.variantAnalysis.candidates.find((item) => item.variantTag === "en-GB");
  assert.ok(british);
  assert.equal(british.evidence.length, 1);
  assert.ok(british.omittedDistinctMarkers >= 2);
  assert.equal(spanLimited.status, "partial");

  const candidateLimited = collectLanguageVariantEvidenceCandidates(base(
    "colour ônibus",
    { limits: { maxCandidates: 1 } }
  ));
  assert.equal(candidateLimited.status, "partial");
  assert.equal(candidateLimited.metrics.omittedCandidates, 1);
});

test("rechaza identidad, límites, offsets y UTF-16 malformado", () => {
  assert.equal(collectLanguageVariantEvidenceCandidates(base("colour", { limits: { maxTokens: 0 } })).status, "rejected");
  assert.equal(collectLanguageVariantEvidenceCandidates(base("colour", { startUtf16: -1 })).status, "rejected");
  assert.equal(collectLanguageVariantEvidenceCandidates({ text: "colour" }).status, "rejected");
  assert.equal(collectLanguageVariantEvidenceCandidates(base("\ud800")).status, "rejected");
  assert.ok(DEFAULT_LANGUAGE_VARIANT_EVIDENCE_TOKENS > 0);
});

test("es determinista, serializable e inmutable", () => {
  const input = base("The colour centre and the grey pavement.");
  const first = collectLanguageVariantEvidenceCandidates(input);
  const second = collectLanguageVariantEvidenceCandidates(input);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.variantAnalysis));
  assert.ok(Object.isFrozen(first.variantAnalysis.candidates));
  assert.ok(first.variantAnalysis.candidates.every((item) =>
    Object.isFrozen(item) && Object.isFrozen(item.evidence)
  ));
});


test("recoge indicios de chino simplificado sin inferir región y conserva offsets UTF-16", () => {
  const text = "😀 国门书车学东体电话网时见长风万。";
  const startUtf16 = 700;
  const result = collectLanguageVariantEvidenceCandidates(base(text, { startUtf16 }));
  const candidate = result.variantAnalysis.candidates.find(item => item.variantTag === "zh-Hans");

  assert.ok(candidate);
  assert.equal(candidate.baseLanguage, "zh");
  assert.ok(candidate.markerKinds.includes("orthographic-marker"));
  assert.equal(candidate.distinctMarkerCount, 15);
  assert.equal(candidate.evidence.length, 15);
  for (const span of candidate.evidence) {
    assert.equal(text.slice(span.startUtf16 - startUtf16, span.endUtf16 - startUtf16), span.text);
    assert.equal(span.endUtf16 - span.startUtf16, 1);
  }
  assert.equal(result.language.tag, "und");
  assert.ok(result.variantAnalysis.notEvaluatedVariantTags.includes("zh-Hans-CN"));
  assert.ok(result.variantAnalysis.notEvaluatedVariantTags.includes("zh-Hant-TW"));
  assert.ok(result.variantAnalysis.notEvaluatedVariantTags.includes("zh-Hant-HK"));
  assert.ok(!result.variantAnalysis.candidates.some(item => item.variantTag === "zh-Hans-CN"));
});

test("recoge indicios de chino tradicional sin extrapolar etiquetas territoriales", () => {
  const text = "國門書車學東體電話網時見長風萬。";
  const result = collectLanguageVariantEvidenceCandidates(base(text, { startUtf16: 1200 }));
  const candidate = result.variantAnalysis.candidates.find(item => item.variantTag === "zh-Hant");

  assert.ok(candidate);
  assert.equal(candidate.distinctMarkerCount, 15);
  assert.ok(candidate.evidence.every(span =>
    text.slice(span.startUtf16 - 1200, span.endUtf16 - 1200) === span.text
  ));
  assert.equal(result.language.tag, "und");
  assert.equal(result.variantAnalysis.status, "candidate-evidence");
});

test("preserva ambigüedad cuando conviven caracteres simplificados y tradicionales", () => {
  const text = "国门书。國門書。";
  const result = collectLanguageVariantEvidenceCandidates(base(text, { startUtf16: 1600 }));
  const ambiguity = result.variantAnalysis.ambiguities.find(item => item.baseLanguage === "zh");

  assert.ok(ambiguity);
  assert.deepEqual(ambiguity.competingVariantTags, ["zh-Hans", "zh-Hant"]);
  assert.equal(result.variantAnalysis.status, "ambiguous");
  assert.equal(result.language.tag, "und");
});

test("no crea candidatos Han si el texto no contiene marcadores ortográficos evaluados", () => {
  const result = collectLanguageVariantEvidenceCandidates(base("春天的故事正在发生。"));

  assert.equal(result.variantAnalysis.status, "insufficient-evidence");
  assert.equal(result.variantAnalysis.candidates.length, 0);
  assert.equal(result.language.tag, "und");
});


test("no confunde caracteres Han compartidos con japonés o coreano mixtos", () => {
  const japanese = collectLanguageVariantEvidenceCandidates(base("国語の物語です。"));
  const korean = collectLanguageVariantEvidenceCandidates(base("한국어와 國語の話。"));

  assert.equal(japanese.variantAnalysis.status, "insufficient-evidence");
  assert.equal(korean.variantAnalysis.status, "insufficient-evidence");
  assert.equal(japanese.variantAnalysis.candidates.length, 0);
  assert.equal(korean.variantAnalysis.candidates.length, 0);
  assert.equal(japanese.language.tag, "und");
  assert.equal(korean.language.tag, "und");
});
