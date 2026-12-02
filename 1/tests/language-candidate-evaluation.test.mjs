import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateLanguageCandidateDataset,
  MAX_LANGUAGE_CANDIDATE_EVALUATION_FIXTURES,
  MAX_LANGUAGE_CANDIDATE_EVALUATION_TEXT_UNITS
} from "../dist/language-candidate-evaluation.js";

const source = (text, blockId) => ({
  projectId: "evaluation-project",
  documentId: "chapter-1",
  revision: 2,
  blockId,
  startUtf16: 0,
  text
});
const dataset = (fixtures, overrides = {}) => ({
  datasetId: "internal-synthetic-v1",
  datasetVersion: "1.0.0",
  provenance: "Fixtures sintéticos redactados para pruebas del proyecto",
  rightsReviewed: true,
  fixtures,
  ...overrides
});

test("mide recall de candidatos por lengua, mezcla y corpus sin asignar idioma", () => {
  const result = evaluateLanguageCandidateDataset(dataset([
    { id: "en-1", kind: "single-language", source: source("The moon and the stars are bright.", "en-1"), expectedBaseLanguages: ["en"] },
    { id: "es-1", kind: "single-language", source: source("La casa está en el bosque y la noche.", "es-1"), expectedBaseLanguages: ["es"] },
    { id: "mixed-1", kind: "mixed-language", source: source("The house está en el bosque.", "mixed-1"), expectedBaseLanguages: ["en", "es"] },
    { id: "unknown-1", kind: "unknown", source: source("12345 — !!!", "unknown-1"), expectedBaseLanguages: [] }
  ]));

  assert.equal(result.status, "complete");
  assert.equal(result.metrics.fixtureCount, 4);
  assert.equal(result.metrics.singleLanguageFixtureCount, 2);
  assert.equal(result.metrics.mixedLanguageFixtureCount, 1);
  assert.equal(result.metrics.unknownFixtureCount, 1);
  assert.equal(result.metrics.labeledLanguageOccurrences, 4);
  assert.equal(result.metrics.retrievedLabeledLanguageOccurrences, 4);
  assert.equal(result.metrics.candidateRecall, 1);
  assert.ok(result.metrics.labeledCandidateOccurrences >= result.metrics.retrievedLabeledLanguageOccurrences);
  assert.equal(
    result.metrics.candidatePrecision,
    result.metrics.retrievedLabeledLanguageOccurrences / result.metrics.labeledCandidateOccurrences
  );
  assert.equal(result.metrics.mixedCompleteRetrievalRate, 1);
  assert.equal(result.metrics.unknownFixtureCandidateRate, 0);
  assert.equal(result.metrics.languageAssignmentCount, 0);
  assert.equal(result.perLanguage.find((x) => x.baseLanguage === "en")?.candidateRecall, 1);
  assert.equal(result.perLanguage.find((x) => x.baseLanguage === "es")?.candidateRecall, 1);
});


test("evalúa recall y sobreinclusión en un fixture original por cada uno de los 30 idiomas", () => {
  const samples = [
    ["en", "although the story continued"],
    ["zh", "因为我们知道这个问题，所以继续前进。"],
    ["es", "aunque la noche parecía tranquila"],
    ["fr", "toujours ensemble pendant la nuit"],
    ["de", "während der langen Nacht"],
    ["ru", "потому что история продолжается"],
    ["ja", "しかし物語はまだ続いています。"],
    ["pt", "sempre juntos durante a noite"],
    ["it", "perché la storia continua"],
    ["ar", "لأن الكتاب جديد"],
    ["ko", "왜냐하면 이야기는 계속된다"],
    ["nl", "terwijl het verhaal doorgaat"],
    ["hi", "क्योंकि कहानी अभी जारी है"],
    ["bn", "কারণ গল্পটি এখনও চলছে"],
    ["ur", "کیونکہ کہانی ابھی جاری ہے"],
    ["tr", "çünkü hikâye devam ediyor"],
    ["pl", "ponieważ opowieść nadal trwa"],
    ["sv", "eftersom berättelsen fortsätter"],
    ["fa", "زیرا داستان ادامه دارد"],
    ["id", "karena cerita masih berlanjut"],
    ["vi", "vì câu chuyện vẫn tiếp tục"],
    ["el", "επειδή η ιστορία συνεχίζεται"],
    ["he", "מפני שהסיפור עדיין נמשך"],
    ["uk", "тому що історія триває"],
    ["ro", "deoarece povestea continuă"],
    ["cs", "protože příběh pokračuje"],
    ["th", "เพราะเรื่องราวยังคงดำเนินต่อไป"],
    ["da", "fordi historien fortsætter"],
    ["no", "fordi historien fortsetter"],
    ["ta", "ஆனால் கதை இன்னும் தொடர்கிறது"]
  ];
  const fixtures = samples.map(([language, text]) => ({
    id: "base-" + language,
    kind: "single-language",
    source: source(text, "base-" + language),
    expectedBaseLanguages: [language]
  }));
  const result = evaluateLanguageCandidateDataset(dataset(fixtures));

  assert.equal(result.status, "complete");
  assert.equal(result.metrics.fixtureCount, 30);
  assert.equal(result.metrics.singleLanguageFixtureCount, 30);
  assert.equal(result.metrics.labeledLanguageOccurrences, 30);
  assert.equal(result.metrics.retrievedLabeledLanguageOccurrences, 30);
  assert.equal(result.metrics.candidateRecall, 1);
  assert.equal(result.metrics.languageAssignmentCount, 0);
  assert.ok(result.metrics.candidatePrecision > 0);
  assert.ok(result.metrics.candidatePrecision < 1,
    "la evaluación debe revelar que la compatibilidad de escritura aún genera candidatos adicionales");
  assert.equal(
    result.metrics.nonExpectedCandidateOccurrences,
    result.metrics.labeledCandidateOccurrences - result.metrics.retrievedLabeledLanguageOccurrences
  );
  assert.equal(result.perLanguage.length, 30);
  for (const [language] of samples) {
    const metric = result.perLanguage.find(item => item.baseLanguage === language);
    assert.ok(metric, language + ": métrica individual");
    assert.equal(metric.examples, 1, language);
    assert.equal(metric.candidateRetrievedExamples, 1, language);
    assert.equal(metric.candidateRecall, 1, language);
  }
});

test("mantiene null y soporte cero para idiomas sin ejemplos", () => {
  const result = evaluateLanguageCandidateDataset(dataset([
    { id: "es-1", kind: "single-language", source: source("La casa está en el bosque.", "es-1"), expectedBaseLanguages: ["es"] }
  ]));
  const chinese = result.perLanguage.find((x) => x.baseLanguage === "zh");
  assert.ok(chinese);
  assert.equal(chinese.examples, 0);
  assert.equal(chinese.candidateRecall, null);
});

test("informa candidatos en textos unknown sin llamarlos errores definitivos", () => {
  const result = evaluateLanguageCandidateDataset(dataset([
    { id: "unknown-marker", kind: "unknown", source: source("the", "unknown-marker"), expectedBaseLanguages: [] }
  ]));
  assert.equal(result.metrics.unknownFixtureCandidateRate, 1);
  assert.equal(result.metrics.languageAssignmentCount, 0);
  assert.ok(result.warnings.some((x) => x.includes("unknown")));
  assert.ok(result.limitations.some((x) => x.includes("falsos positivos definitivos")));
});

test("rechaza corpus sin revisión de derechos o sin procedencia", () => {
  const fixtures = [
    { id: "en-1", kind: "single-language", source: source("The story.", "en-1"), expectedBaseLanguages: ["en"] }
  ];
  assert.equal(evaluateLanguageCandidateDataset(dataset(fixtures, { rightsReviewed: false })).status, "rejected");
  assert.equal(evaluateLanguageCandidateDataset(dataset(fixtures, { provenance: "" })).status, "rejected");
});

test("rechaza IDs duplicados, etiquetas desconocidas y tipos incoherentes", () => {
  const base = { id: "same", kind: "single-language", source: source("The story.", "same"), expectedBaseLanguages: ["en"] };
  const duplicate = evaluateLanguageCandidateDataset(dataset([base, base]));
  const unknownLanguage = evaluateLanguageCandidateDataset(dataset([
    { id: "bad-code", kind: "single-language", source: source("The story.", "bad-code"), expectedBaseLanguages: ["xx"] }
  ]));
  const mismatch = evaluateLanguageCandidateDataset(dataset([
    { id: "mismatch", kind: "mixed-language", source: source("The story.", "mismatch"), expectedBaseLanguages: ["en"] }
  ]));
  assert.equal(duplicate.status, "rejected");
  assert.equal(unknownLanguage.status, "rejected");
  assert.equal(mismatch.status, "rejected");
});

test("rechaza presupuesto global de fixtures y de texto", () => {
  const one = { id: "en-1", kind: "single-language", source: source("The story.", "en-1"), expectedBaseLanguages: ["en"] };
  const tooMany = evaluateLanguageCandidateDataset(dataset([one, { ...one, id: "en-2", source: source("The story.", "en-2") }], {
    limits: { maxFixtures: 1 }
  }));
  const tooMuchText = evaluateLanguageCandidateDataset(dataset([one], {
    limits: { maxAggregateTextUnits: 2 }
  }));
  assert.equal(tooMany.status, "rejected");
  assert.equal(tooMuchText.status, "rejected");
  assert.ok(MAX_LANGUAGE_CANDIDATE_EVALUATION_FIXTURES > 0);
  assert.ok(MAX_LANGUAGE_CANDIDATE_EVALUATION_TEXT_UNITS > 0);
});

test("propaga estado parcial cuando un fixture agota su presupuesto interno", () => {
  const result = evaluateLanguageCandidateDataset(dataset([
    {
      id: "partial",
      kind: "single-language",
      source: source("The and with from have the text.", "partial"),
      expectedBaseLanguages: ["en"],
      limits: { maxTokens: 2 }
    }
  ]));
  assert.equal(result.status, "partial");
  assert.equal(result.fixtures[0].evidenceStatus, "partial");
});

test("rechaza fuentes con offsets o identidad inválidos", () => {
  const result = evaluateLanguageCandidateDataset(dataset([
    {
      id: "bad-source",
      kind: "single-language",
      source: { text: "The story." },
      expectedBaseLanguages: ["en"]
    }
  ]));
  assert.equal(result.status, "rejected");
  assert.ok("error" in result);
  assert.ok(result.error.message.length > 0);
});

test("los fixtures unknown no contaminan precision ni sobreinclusion gold", () => {
  const labeled = {
    id: "en-gold",
    kind: "single-language",
    source: source("The house and the stars are bright.", "en-gold"),
    expectedBaseLanguages: ["en"]
  };
  const unknown = {
    id: "unknown-candidate",
    kind: "unknown",
    source: source("the", "unknown-candidate"),
    expectedBaseLanguages: []
  };
  const onlyLabeled = evaluateLanguageCandidateDataset(dataset([labeled]));
  const withUnknown = evaluateLanguageCandidateDataset(dataset([labeled, unknown]));

  assert.equal(onlyLabeled.status, "complete");
  assert.equal(withUnknown.status, "complete");
  assert.equal(
    withUnknown.metrics.labeledCandidateOccurrences,
    onlyLabeled.metrics.labeledCandidateOccurrences
  );
  assert.equal(withUnknown.metrics.candidatePrecision, onlyLabeled.metrics.candidatePrecision);
  assert.equal(
    withUnknown.metrics.nonExpectedCandidateOccurrences,
    onlyLabeled.metrics.nonExpectedCandidateOccurrences
  );
  assert.equal(
    withUnknown.metrics.meanNonExpectedCandidatesPerLabeledFixture,
    onlyLabeled.metrics.meanNonExpectedCandidatesPerLabeledFixture
  );
  assert.equal(withUnknown.metrics.unknownFixtureCandidateRate, 1);
});

test("es determinista, serializable e inmutable", () => {
  const input = dataset([
    { id: "en-1", kind: "single-language", source: source("The moon and stars.", "en-1"), expectedBaseLanguages: ["en"] }
  ]);
  const first = evaluateLanguageCandidateDataset(input);
  const second = evaluateLanguageCandidateDataset(input);
  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.metrics));
  assert.ok(Object.isFrozen(first.perLanguage));
  assert.ok(Object.isFrozen(first.fixtures));
  assert.ok(Object.isFrozen(first.strata));
});


test("calcula métricas por formato, género, longitud, escritura y dirección", () => {
  const result = evaluateLanguageCandidateDataset(dataset([
    {
      id: "en-short",
      kind: "single-language",
      source: source("The moon and stars.", "en-short"),
      expectedBaseLanguages: ["en"],
      strata: { format: "txt", genre: "Fantasy   Adventure" }
    },
    {
      id: "en-medium",
      kind: "single-language",
      source: source("The moon and stars. ".repeat(60), "en-medium"),
      expectedBaseLanguages: ["en"],
      strata: { format: "epub", genre: " fantasy adventure " }
    },
    {
      id: "unknown-short",
      kind: "unknown",
      source: source("the", "unknown-short"),
      expectedBaseLanguages: [],
      strata: { format: "txt", genre: "FANTASY ADVENTURE" }
    }
  ]));

  assert.equal(result.status, "complete");
  const find = (dimension, value) =>
    result.strata.find((x) => x.dimension === dimension && x.value === value);
  const txt = find("format", "txt");
  assert.ok(txt);
  assert.equal(txt.fixtureCount, 2);
  assert.equal(txt.labeledFixtureCount, 1);
  assert.equal(txt.unknownFixtureCount, 1);
  assert.equal(txt.unknownFixtureCandidateRate, 1);
  const fantasy = find("genre", "fantasy adventure");
  assert.ok(fantasy);
  assert.equal(fantasy.fixtureCount, 3);
  assert.equal(fantasy.unknownFixtureCount, 1);
  assert.ok(fantasy.candidatePrecision !== null);
  assert.equal(find("length-band", "short")?.fixtureCount, 2);
  assert.equal(find("length-band", "medium")?.fixtureCount, 1);
  assert.equal(find("writing-system", "Latn")?.fixtureCount, 3);
  assert.equal(find("direction", "ltr")?.fixtureCount, 3);
  assert.equal(result.metrics.languageAssignmentCount, 0);
});

test("clasifica bandas de longitud usando unidades UTF-16 reales", () => {
  const result = evaluateLanguageCandidateDataset(dataset([
    { id: "short", kind: "single-language", source: source("the", "short"), expectedBaseLanguages: ["en"] },
    { id: "medium", kind: "single-language", source: source("the ".repeat(257), "medium"), expectedBaseLanguages: ["en"] },
    { id: "long", kind: "single-language", source: source("the ".repeat(2561), "long"), expectedBaseLanguages: ["en"] }
  ]));
  const bands = result.strata.filter((x) => x.dimension === "length-band");
  assert.deepEqual(bands.map((x) => x.value), ["long", "medium", "short"]);
  assert.equal(bands.find((x) => x.value === "short")?.fixtureCount, 1);
  assert.equal(bands.find((x) => x.value === "medium")?.fixtureCount, 1);
  assert.equal(bands.find((x) => x.value === "long")?.fixtureCount, 1);
});

test("rechaza metadatos de estratificación desconocidos o malformados", () => {
  const base = {
    id: "bad-strata",
    kind: "single-language",
    source: source("The story.", "bad-strata"),
    expectedBaseLanguages: ["en"]
  };
  assert.equal(evaluateLanguageCandidateDataset(dataset([{ ...base, strata: [] }])).status, "rejected");
  assert.equal(evaluateLanguageCandidateDataset(dataset([{ ...base, strata: { format: "rtf" } }])).status, "rejected");
  assert.equal(evaluateLanguageCandidateDataset(dataset([{ ...base, strata: { genre: "x".repeat(65) } }])).status, "rejected");
  assert.equal(evaluateLanguageCandidateDataset(dataset([{ ...base, strata: { script: "Latn" } }])).status, "rejected");
});

test("rechaza un conjunto vacío y límites malformados", () => {
  assert.equal(evaluateLanguageCandidateDataset(dataset([])).status, "rejected");
  const nonempty = [{ id: "en-1", kind: "single-language", source: source("The story.", "en-1"), expectedBaseLanguages: ["en"] }];
  assert.equal(evaluateLanguageCandidateDataset(dataset(nonempty, { limits: null })).status, "rejected");
  const invalidFixtureLimits = evaluateLanguageCandidateDataset(dataset([
    {
      id: "invalid-limits",
      kind: "single-language",
      source: source("The story.", "invalid-limits"),
      expectedBaseLanguages: ["en"],
      limits: { maxTokens: 99999 }
    }
  ]));
  assert.equal(invalidFixtureLimits.status, "rejected");
  assert.ok("error" in invalidFixtureLimits);
});
