import test from "node:test";
import assert from "node:assert/strict";
import {
  allocateNarrativeContextDocumentBudgets,
  sampleNarrativeContextWindows,
  extractNarrativeTextGeneratorFeatures,
  generateNarrativeAnswer,
  verifyNarrativeAnswerEvidence,
  getNarrativeSampleGradientClipNorm,
  trainNarrativeAnswerGenerator
} from "../scripts/train-narrative-answer-generator.mjs";

function trainSyntheticFixtureGenerator(records, options = {}) {
  return trainNarrativeAnswerGenerator(records, { ...options, allowSyntheticFixtures: true });
}

function makeRecord(index, split, language, variantTag, location, expectedAnswer) {
  let firstText;
  let secondText;
  let question;
  let firstEvidence;
  let secondEvidence;
  if (language === "zh") {
    firstText = "故事" + index + "：玛拉把钥匙藏在" + location + "，然后离开了村庄。";
    secondText = "第二天，李明找到了玛拉藏的钥匙。故事编号" + index + "。";
    question = "玛拉把钥匙藏在哪里？";
    firstEvidence = location;
    secondEvidence = "玛拉藏的钥匙";
  } else if (language === "ar") {
    firstText = "القصة " + index + ": أخفت مريم المفتاح " + location + " قبل الفجر.";
    secondText = "في اليوم التالي وجد سامر المفتاح في المكان الذي أخفته فيه مريم. رقم " + index + ".";
    question = "أين أخفت مريم المفتاح؟";
    firstEvidence = location;
    secondEvidence = "المكان الذي أخفته فيه مريم";
  } else {
    firstText = "Relato " + index + ": Mara escondió la llave " + location + " antes del amanecer.";
    secondText = "Al día siguiente, Leo encontró la llave donde Mara la había dejado. Relato " + index + ".";
    question = "¿Dónde escondió Mara la llave?";
    firstEvidence = location;
    secondEvidence = "donde Mara la había dejado";
  }
  const documents = [
    { documentId: "story-" + index + "-chapter-1", revision: 1, text: firstText },
    { documentId: "story-" + index + "-chapter-2", revision: 2, text: secondText }
  ];
  const questionRecord = {
    id: "question-" + index,
    task: "cross-document",
    question,
    answerability: "answerable",
    expectedAnswer,
    evidence: [
      {
        documentId: documents[0].documentId, revision: 1,
        start: firstText.indexOf(firstEvidence),
        end: firstText.indexOf(firstEvidence) + firstEvidence.length,
        excerpt: firstEvidence, interpretation: "explicit"
      },
      {
        documentId: documents[1].documentId, revision: 2,
        start: secondText.indexOf(secondEvidence),
        end: secondText.indexOf(secondEvidence) + secondEvidence.length,
        excerpt: secondEvidence, interpretation: "explicit"
      }
    ],
    rationale: "La respuesta enlaza la ubicación del primer documento con la referencia del segundo."
  };
  return {
    contractVersion: "1.0.0",
    storyId: "story-" + index,
    language,
    variantTag,
    split,
    source: { kind: "original", sourceId: "fixture-source-" + index, licenseId: "PROJECT-ORIGINAL" },
    documents,
    questions: [questionRecord],
    review: {
      status: "synthetic-test",
      fixtureId: "narrative-answer-generator-fixtures-v1"
    }
  };
}

function makeInsufficient(index, split) {
  const first = "Relato incompleto " + index + ": Nora salió del puerto al mediodía.";
  const second = "Nadie registró qué ocurrió después del viaje número " + index + ".";
  return {
    contractVersion: "1.0.0",
    storyId: "insufficient-story-" + index,
    language: "es",
    variantTag: "es-ES",
    split,
    source: { kind: "original", sourceId: "insufficient-source-" + index, licenseId: "PROJECT-ORIGINAL" },
    documents: [
      { documentId: "insufficient-" + index + "-a", revision: 1, text: first },
      { documentId: "insufficient-" + index + "-b", revision: 1, text: second }
    ],
    questions: [{
      id: "insufficient-question-" + index,
      task: "insufficient-information",
      question: "¿Qué ocurrió cincuenta años después?",
      answerability: "insufficient",
      expectedAnswer: null,
      evidence: [],
      rationale: "La historia no contiene ese dato."
    }],
    review: {
      status: "synthetic-test",
      fixtureId: "narrative-answer-generator-fixtures-v1"
    }
  };
}

function dataset() {
  const records = [];
  for (const split of ["train", "calibration", "test"]) {
    const splitBase = split === "train" ? 0 : split === "calibration" ? 100 : 200;
    let splitOffset = 0;
    for (const [language, tag, variants] of [
      ["es", "es-ES", [["bajo el puente", "Bajo el puente."], ["junto al faro", "Junto al faro."], ["detrás del molino", "Detrás del molino."]]],
      ["zh", "zh-CN", [["桥下", "桥下。"], ["灯塔旁边", "灯塔旁边。"], ["旧城门后面", "旧城门后面。"]]],
      ["ar", "ar-EG", [["تحت الجسر", "تحت الجسر."], ["بجوار المنارة", "بجوار المنارة."], ["خلف الطاحونة", "خلف الطاحونة."]]]
    ]) {
      for (const [location, answer] of variants) {
        const current = splitBase + splitOffset++;
        records.push(makeRecord(current, split, language, tag, location, answer));
      }
    }
    records.push(makeInsufficient(splitBase + 99, split));
  }
  return records;
}

test("verifies only exact answer occurrences and reports Unicode evidence offsets", () => {
  const documents = [
    { documentId: "chapter-one", revision: 3, text: "Mara dejó la llave bajo el puente." },
    { documentId: "chapter-two", revision: 4, text: "第二天，李明找到了钥匙。" }
  ];
  const spanish = verifyNarrativeAnswerEvidence("bajo el puente", documents);
  assert.equal(spanish.status, "exact-match-found");
  assert.equal(spanish.exactMatch, true);
  assert.equal(spanish.evidence[0].documentIndex, 0);
  assert.equal(spanish.evidence[0].documentId, "chapter-one");
  assert.equal(spanish.evidence[0].revision, 3);
  assert.equal(spanish.evidence[0].startCodepoint, Array.from("Mara dejó la llave ").length);
  assert.equal(spanish.evidence[0].endCodepoint,
    spanish.evidence[0].startCodepoint + Array.from("bajo el puente").length);
  assert.equal(spanish.evidence[0].offsetUnit,
    "unicode-codepoints-in-NFC-normalized-document");

  const cjk = verifyNarrativeAnswerEvidence("李明", documents);
  assert.equal(cjk.evidence[0].documentId, "chapter-two");
  assert.equal(cjk.evidence[0].startCodepoint, 4);

  const unsupported = verifyNarrativeAnswerEvidence("Mara viajó a la capital", documents);
  assert.equal(unsupported.status, "no-exact-match");
  assert.equal(unsupported.exactMatch, false);
  assert.deepEqual(unsupported.evidence, []);
  assert.ok(unsupported.limitation.includes("not proof"));
  assert.throws(() => verifyNarrativeAnswerEvidence("", documents), /texto no vacío/u);
});

test("reports sentence-level literal evidence coverage without upgrading partial matches to full support", () => {
  const documents = [
    { documentId: "chapter-one", revision: 8, text: "Mara dejó la llave bajo el puente." },
    { documentId: "chapter-two", revision: 9, text: "第二天，李明找到了钥匙。" }
  ];
  const partial = verifyNarrativeAnswerEvidence(
    "Mara dejó la llave bajo el puente. Mara viajó a la capital.",
    documents
  );
  assert.equal(partial.status, "no-exact-match");
  assert.equal(partial.exactMatch, false);
  assert.equal(partial.segmentCount, 2);
  assert.equal(partial.matchedSegmentCount, 1);
  assert.equal(partial.segmentCoverage, 0.5);
  assert.equal(partial.segmentEvidence[0].status, "exact-segment-match");
  assert.equal(partial.segmentEvidence[0].evidence[0].documentId, "chapter-one");
  assert.deepEqual(partial.unmatchedSegments, ["Mara viajó a la capital."]);

  const completeCjk = verifyNarrativeAnswerEvidence("李明找到了钥匙。", documents);
  assert.equal(completeCjk.segmentCoverage, 1);
  assert.equal(completeCjk.segmentEvidence[0].evidence[0].documentId, "chapter-two");

  const distributed = verifyNarrativeAnswerEvidence(
    "La llave estaba bajo el puente.",
    [
      { documentId: "chapter-a", revision: 1, text: "La llave estaba bajo el puente. Mara se marchó." },
      { documentId: "chapter-b", revision: 2, text: "La llave estaba bajo el puente. La encontraron al alba." },
      { documentId: "chapter-c", revision: 1, text: "Un puente cruzaba el río." }
    ]
  );
  assert.equal(distributed.segmentCoverage, 1);
  assert.equal(distributed.evidenceDocumentCount, 2);
  assert.equal(distributed.contextDocumentCount, 3);
  assert.equal(distributed.evidenceDocumentCoverage, 2 / 3);
  assert.equal(distributed.segmentEvidence[0].evidence.length, 2);
  assert.deepEqual(
    distributed.segmentEvidence[0].evidence.map(item => item.occurrenceCount),
    [1, 1]
  );

  const repeated = verifyNarrativeAnswerEvidence("llave", [
    { documentId: "repeated", revision: 1, text: "llave, otra llave y una tercera llave" }
  ]);
  assert.equal(repeated.evidence[0].occurrenceCount, 3);

  const overlapping = verifyNarrativeAnswerEvidence("ana", [
    { documentId: "overlap", revision: 1, text: "banana" }
  ]);
  assert.equal(overlapping.evidence[0].occurrenceCount, 2);

  const normalized = verifyNarrativeAnswerEvidence("café", [
    { documentId: "unicode", revision: 2, text: "😀 cafe\u0301 junto al río" }
  ]);
  assert.equal(normalized.status, "exact-match-found");
  assert.equal(normalized.evidence[0].startCodepoint, 2);
  assert.equal(normalized.evidence[0].endCodepoint, 6);
  assert.equal(normalized.evidence[0].excerpt, "café");
  assert.match(normalized.answerSha256, /^[a-f0-9]{64}$/u);
  assert.match(normalized.evidence[0].excerptSha256, /^[a-f0-9]{64}$/u);
  assert.match(normalized.evidence[0].documentSha256, /^[a-f0-9]{64}$/u);
  const sameSnapshot = verifyNarrativeAnswerEvidence("café", [
    { documentId: "unicode", revision: 99, text: "😀 cafe\u0301 junto al río" }
  ]);
  assert.equal(normalized.answerSha256, sameSnapshot.answerSha256);
  assert.equal(normalized.evidence[0].documentSha256, sameSnapshot.evidence[0].documentSha256);
  const changedSnapshot = verifyNarrativeAnswerEvidence("café", [
    { documentId: "unicode", revision: 3, text: "😀 cafe\u0301 junto al río y otra frase" }
  ]);
  assert.notEqual(normalized.evidence[0].documentSha256, changedSnapshot.evidence[0].documentSha256);
});

test("extracts deterministic context and question feature bags from multilingual Unicode", () => {
  const documents = [
    { documentId: "chapter-one", revision: 1, text: "Mara dejó la llave bajo el puente." },
    { documentId: "chapter-two", revision: 2, text: "第二天，李明找到了钥匙。" }
  ];
  const first = extractNarrativeTextGeneratorFeatures("¿Dónde dejó Mara la llave?", documents);
  const second = extractNarrativeTextGeneratorFeatures("¿Dónde dejó Mara la llave?", documents);
  const changedQuestion = extractNarrativeTextGeneratorFeatures("¿Quién encontró la llave?", documents);
  const changedContext = extractNarrativeTextGeneratorFeatures("¿Dónde dejó Mara la llave?", [
    { ...documents[0], text: "Mara dejó la llave junto a la estación." },
    documents[1]
  ]);
  assert.deepEqual(first, second);
  assert.ok(first.context.length > 0);
  assert.ok(first.question.length > 0);
  assert.notDeepEqual(first.question, changedQuestion.question);
  assert.notDeepEqual(first.context, changedContext.context);
});

test("reserves a fair minimum context budget for short chapters before redistributing unused capacity", () => {
  const documents = [
    { documentId: "long-chapter", revision: 1, text: "L".repeat(1000) },
    { documentId: "short-chapter", revision: 1, text: "S".repeat(100) }
  ];
  const budgets = allocateNarrativeContextDocumentBudgets(documents, 500);
  assert.deepEqual(budgets, [400, 100]);
  assert.equal(budgets.reduce((sum, value) => sum + value, 0), 500);

  const threeDocuments = [
    { documentId: "long", revision: 1, text: "L".repeat(1000) },
    { documentId: "short-a", revision: 1, text: "A".repeat(100) },
    { documentId: "short-b", revision: 1, text: "B".repeat(100) }
  ];
  const threeBudgets = allocateNarrativeContextDocumentBudgets(threeDocuments, 600);
  assert.deepEqual(threeBudgets, [400, 100, 100]);
  assert.equal(threeBudgets.reduce((sum, value) => sum + value, 0), 600);

  const extracted = extractNarrativeTextGeneratorFeatures(
    "¿Qué dato aparece en el segundo capítulo?",
    documents,
    { maxContextCodepoints: 500 }
  );
  assert.deepEqual(extracted.contextDocumentBudgeting.budgets, [400, 100]);
  assert.equal(extracted.contextDocumentBudgeting.allocatedCodepoints, 500);
  assert.equal(extracted.contextDocumentBudgeting.documentsTruncated, 1);
  assert.equal(extracted.contextDocumentBudgeting.policy,
    "equal-document-floor-then-proportional-unused-capacity");

  assert.throws(() => allocateNarrativeContextDocumentBudgets(
    Array.from({ length: 3 }, () => ({ text: "x" })), 2
  ), /al menos un punto de código a cada documento/u);
});

test("keeps document positions distinct beyond sixteen chapters and encodes their order", () => {
  const documents = Array.from({ length: 18 }, (_, index) => ({
    documentId: "chapter-" + index,
    revision: 1,
    text: "Capítulo " + index + " contiene el marcador narrativo único " + String.fromCharCode(0x4e00 + index) + "."
  }));
  const original = extractNarrativeTextGeneratorFeatures("¿Qué sucede en la historia?", documents);
  const swappedDocuments = [...documents];
  [swappedDocuments[0], swappedDocuments[16]] = [swappedDocuments[16], swappedDocuments[0]];
  const swapped = extractNarrativeTextGeneratorFeatures("¿Qué sucede en la historia?", swappedDocuments);
  assert.notDeepEqual(original.context, swapped.context);
});

test("trains a conditional text decoder, selects on calibration and evaluates held-out generations", () => {
  const records = dataset();
  assert.throws(() => trainNarrativeAnswerGenerator(records, { epochs: 1 }), /rechaza registros synthetic-test/u);
  const result = trainSyntheticFixtureGenerator(records, {
    epochs: 4, patience: 2, seed: 30121817, maxTargetCodepoints: 64
  });
  assert.equal(result.report.status, "experimental-neural-text-generator-trained-calibrated-and-heldout-evaluated");
  assert.equal(result.report.trainingDataTrustLevel, "synthetic-test-only");
  assert.equal(result.report.dataset.audit.recordsByReviewStatus["synthetic-test"], records.length);
  assert.equal(result.report.dataset.examplesBySplit.train, 9);
  assert.equal(result.report.dataset.examplesBySplit.calibration, 9);
  assert.equal(result.report.dataset.examplesBySplit.test, 9);
  const trainCoverage = result.report.dataset.coverageBySplit.train;
  assert.equal(trainCoverage.targetLanguageCount, 30);
  assert.equal(trainCoverage.observedLanguages, 3);
  assert.equal(trainCoverage.languageCoverage, 0.1);
  assert.equal(trainCoverage.targetVariantCount, 3);
  assert.equal(trainCoverage.observedVariants, 3);
  assert.equal(trainCoverage.variantCoverage, 1);
  assert.equal(trainCoverage.examplesByTask["cross-document"], 9);
  assert.equal(result.report.dataset.coverageBySplit.calibration.examples, 9);
  assert.equal(result.report.dataset.coverageBySplit.test.observedLanguages, 3);
  assert.equal(result.report.dataset.skippedInsufficientBySplit.train, 1);
  assert.equal(result.report.dataset.skippedInsufficientBySplit.calibration, 1);
  assert.equal(result.report.dataset.skippedInsufficientBySplit.test, 1);
  assert.ok(result.report.configuration.bestEpoch >= 1);
  assert.ok(result.report.test.examples === 9);
  assert.equal(result.report.testByLanguage.es.examples, 3);
  assert.equal(result.report.testByLanguage.zh.examples, 3);
  assert.equal(result.report.testByLanguage.ar.examples, 3);
  assert.equal(result.report.testByVariant["es-ES"].examples, 3);
  assert.equal(result.report.testByVariant["zh-CN"].examples, 3);
  assert.equal(result.report.testByVariant["ar-EG"].examples, 3);
  assert.equal(result.report.testByTask["cross-document"].examples, 9);
  assert.equal(result.report.testMajorityTargetBaseline.baseline, "most-frequent-train-target");
  assert.equal(result.report.testUntrainedInitializationBaseline.examples, 9);
  assert.equal(result.report.testImprovementOverInitialization.interpretation,
    "paired-heldout-diagnostic-only; never used for calibration or selection");
  assert.equal(typeof result.report.testImprovementOverInitialization.normalizedEditSimilarityDelta, "number");
  assert.equal(result.report.testByLanguage.en.examples, 0);
  assert.ok(result.report.test.exactMatchAccuracy >= 0 && result.report.test.exactMatchAccuracy <= 1);
  assert.ok(result.report.test.normalizedEditSimilarity >= 0 && result.report.test.normalizedEditSimilarity <= 1);

  const prediction = generateNarrativeAnswer(result.model, {
    question: "¿Dónde escondió Mara la llave?",
    contextDocuments: [
      { documentId: "inference-a", revision: 1, text: "Mara escondió la llave bajo el puente." },
      { documentId: "inference-b", revision: 2, text: "Después, Leo encontró la llave donde Mara la había dejado." }
    ]
  }, { maxTokens: 48 });
  assert.equal(typeof prediction.text, "string");
  assert.ok(prediction.generatedCodepoints > 0);
  assert.equal(typeof prediction.stoppedByEos, "boolean");
  assert.ok(["exact-match-found", "no-exact-match"].includes(prediction.evidenceVerification.status));
  assert.equal(typeof prediction.evidenceVerification.exactMatch, "boolean");
  assert.ok(Array.isArray(prediction.evidenceVerification.evidence));
});

test("balances nominal training sample weight across observed base languages", () => {
  const records = dataset();
  for (let index = 0; index < 3; index += 1) {
    records.push(makeRecord(400 + index, "train", "es", "es-ES",
      ["al norte del río", "bajo la escalera", "detrás de la torre"][index],
      ["Al norte del río.", "Bajo la escalera.", "Detrás de la torre."][index]));
  }
  const result = trainSyntheticFixtureGenerator(records, {
    epochs: 1, patience: 1, seed: 30121820, maxTargetCodepoints: 64
  });
  const balance = result.report.trainingBalance;
  assert.equal(balance.observedLanguageCount, 3);
  assert.equal(balance.byLanguage.es.examples, 6);
  assert.equal(balance.byLanguage.zh.examples, 3);
  assert.equal(balance.byLanguage.ar.examples, 3);
  assert.equal(balance.policy, "equal-nominal-sample-weight-per-observed-base-language-then-variant");
  assert.ok(Math.abs(balance.byLanguage.es.totalNominalWeight - 4) < 1e-10);
  assert.ok(Math.abs(balance.byLanguage.zh.totalNominalWeight - 4) < 1e-10);
  assert.ok(Math.abs(balance.byLanguage.ar.totalNominalWeight - 4) < 1e-10);
  assert.ok(balance.byLanguage.es.byVariant["es-ES"].perExampleWeight <
    balance.byLanguage.zh.byVariant["zh-CN"].perExampleWeight);
  assert.ok(balance.limitation.includes("does not imply 30-language"));
});

test("balances observed regional variants within each base language", () => {
  const records = dataset();
  for (let index = 0; index < 6; index += 1) {
    records.push(makeRecord(500 + index, "train", "es", "es-MX",
      ["al borde del camino", "cerca del mercado", "tras la colina",
        "junto a la estación", "detrás del teatro", "frente al ayuntamiento"][index],
      ["Al borde del camino.", "Cerca del mercado.", "Tras la colina.",
        "Junto a la estación.", "Detrás del teatro.", "Frente al ayuntamiento."][index]));
  }
  records.push(makeRecord(700, "test", "es", "es-AR",
    "junto al observatorio", "Junto al observatorio."));
  const result = trainSyntheticFixtureGenerator(records, {
    epochs: 1, patience: 1, seed: 30121821, maxTargetCodepoints: 64,
    expectedVariantTags: ["es-ES", "es-MX", "zh-CN", "ar-EG", "es-AR", "fr-FR"]
  });
  const balance = result.report.trainingBalance;
  assert.equal(balance.policy, "equal-nominal-sample-weight-per-observed-base-language-then-variant");
  assert.equal(balance.byLanguage.es.observedVariantCount, 2);
  assert.equal(balance.coverage.targetLanguageCount, 30);
  assert.equal(balance.coverage.observedLanguageCount, 3);
  assert.equal(balance.coverage.languageCoverage, 0.1);
  assert.equal(balance.coverage.missingLanguages.length, 27);
  assert.equal(balance.coverage.examplesByLanguage.es, 9);
  assert.equal(balance.coverage.targetVariantCount, 6);
  assert.equal(balance.coverage.observedVariantCount, 4);
  assert.equal(balance.coverage.variantCoverage, 4 / 6);
  assert.deepEqual(balance.coverage.missingVariants, ["es-AR", "fr-FR"]);
  assert.equal(balance.coverage.examplesByVariant["es-AR"], 0);
  assert.equal(balance.coverage.examplesByVariant["es-MX"], 6);
  assert.deepEqual(result.report.dataset.coverageBySplit.train.missingVariants, ["es-AR", "fr-FR"]);
  assert.equal(result.report.dataset.coverageBySplit.test.examplesByVariant["es-AR"], 1);
  assert.equal(result.report.dataset.coverageBySplit.train.examplesByVariant["es-AR"], 0);
  assert.equal(result.report.dataset.coverageBySplit.test.observedVariants, 4);
  assert.equal(balance.byLanguage.es.byVariant["es-ES"].examples, 3);
  assert.equal(balance.byLanguage.es.byVariant["es-MX"].examples, 6);
  assert.ok(Math.abs(balance.byLanguage.es.byVariant["es-ES"].totalNominalWeight - 2.5) < 1e-10);
  assert.ok(Math.abs(balance.byLanguage.es.byVariant["es-MX"].totalNominalWeight - 2.5) < 1e-10);
  assert.ok(balance.byLanguage.es.byVariant["es-MX"].perExampleWeight <
    balance.byLanguage.es.byVariant["es-ES"].perExampleWeight);
  assert.ok(Math.abs(balance.byLanguage.es.totalNominalWeight - 5) < 1e-10);
  assert.ok(Math.abs(balance.byLanguage.zh.totalNominalWeight - 5) < 1e-10);
  assert.ok(Math.abs(balance.byLanguage.ar.totalNominalWeight - 5) < 1e-10);
});

test("scales per-example gradient clipping with the nominal sample weight", () => {
  const base = getNarrativeSampleGradientClipNorm(1.25, 1);
  const weighted = getNarrativeSampleGradientClipNorm(1.25, 7.5);
  assert.equal(base, 1.25);
  assert.equal(weighted, 9.375);
  assert.equal(weighted / 7.5, base);
  assert.throws(() => getNarrativeSampleGradientClipNorm(1, 0), /sampleWeight/u);
  assert.throws(() => getNarrativeSampleGradientClipNorm(101, 1), /gradientClipNorm/u);
});

test("test answers do not enter training, vocabulary construction or calibration selection", () => {
  const first = trainSyntheticFixtureGenerator(dataset(), {
    epochs: 3, patience: 2, seed: 30121818, maxTargetCodepoints: 64
  });
  const altered = dataset();
  for (const record of altered.filter(item => item.split === "test")) {
    for (const question of record.questions) {
      if (question.answerability !== "insufficient") {
        question.expectedAnswer = "respuesta test modificada que no se debe aprender";
      }
    }
  }
  const second = trainSyntheticFixtureGenerator(altered, {
    epochs: 3, patience: 2, seed: 30121818, maxTargetCodepoints: 64
  });
  assert.deepEqual(first.model.vocabulary, second.model.vocabulary);
  assert.deepEqual(Array.from(first.model.outputBias), Array.from(second.model.outputBias));
  assert.deepEqual(Array.from(first.model.outputProjection), Array.from(second.model.outputProjection));
  assert.equal(first.report.configuration.bestEpoch, second.report.configuration.bestEpoch);
});

test("rejects missing splits, answerless train data and silent target truncation", () => {
  const records = dataset();
  assert.throws(() => trainSyntheticFixtureGenerator(records.filter(item => item.split !== "test")),
    /train, calibration y test/u);

  const onlyInsufficient = records.map(record => structuredClone(record)).filter(record => record.split !== "test");
  onlyInsufficient.push(makeInsufficient(999, "test"));
  for (const record of onlyInsufficient.filter(item => item.split === "train")) {
    record.questions = record.questions.map(question => ({
      ...question, task: "insufficient-information",
      answerability: "insufficient", expectedAnswer: null, evidence: []
    }));
  }
  assert.throws(() => trainSyntheticFixtureGenerator(onlyInsufficient),
    /train, calibration y test deben contener respuestas textuales revisadas/u);

  assert.throws(() => trainSyntheticFixtureGenerator(dataset(), {
    epochs: 1, maxTargetCodepoints: 8
  }), /no se truncará silenciosamente/u);
});

test("keeps model scope and limitations explicit", () => {
  const result = trainSyntheticFixtureGenerator(dataset(), {
    epochs: 1, patience: 1, seed: 30121819, maxTargetCodepoints: 64
  });
  assert.equal(result.model.architecture, "hashed-unicode-context-query-encoder-character-rnn-v2");
  assert.ok(result.report.limitations.some(item => item.includes("not a foundation language model")));
  assert.ok(result.report.limitations.some(item => item.includes("does not emit verified evidence citations")));
  assert.ok(result.report.limitations.some(item => item.includes("Insufficient-information examples are excluded")));
});


test("distributes small per-document context budgets across opening, middle and ending", () => {
  const text = Array.from({ length: 2000 }, (_, index) => String.fromCharCode(0x4e00 + (index % 2000))).join("");
  for (const budget of [4, 64, 255, 256, 511]) {
    const windows = sampleNarrativeContextWindows(text, budget);
    const used = windows.reduce((sum, window) => sum + Array.from(window.text).length, 0);
    assert.ok(used <= budget, "no debe exceder el presupuesto " + budget);
    assert.ok(windows.length <= 4);
    assert.ok(windows[0].startCodepoint <= Math.floor(text.length * 0.01),
      "debe conservar contexto cercano al inicio para presupuesto " + budget);
    assert.ok(windows.at(-1).endCodepoint >= Math.floor(text.length * 0.99),
      "debe conservar contexto cercano al final para presupuesto " + budget);
    for (let index = 1; index < windows.length; index += 1) {
      assert.ok(windows[index - 1].endCodepoint <= windows[index].startCodepoint,
        "las ventanas no deben solaparse");
    }
  }
});

test("uses all available context capacity when sampling a long document", () => {
  const text = "x".repeat(5000);
  for (const budget of [4, 64, 255, 256, 511]) {
    const windows = sampleNarrativeContextWindows(text, budget);
    const used = windows.reduce((sum, window) => sum + Array.from(window.text).length, 0);
    assert.equal(used, budget);
  }
});


test("reserves context features from all four narrative regions before frequency fill", () => {
  const body = Array.from({ length: 2000 }, (_, index) =>
    ["a", "b", "c", "d"][Math.floor(index / 500)]).join("");
  const extracted = extractNarrativeTextGeneratorFeatures(
    "¿Qué cambió en la historia?",
    [{ text: body }],
    { maxContextCodepoints: 256, maxContextFeatures: 8 }
  );
  const covered = new Set(extracted.context.flatMap(feature => feature.positionBuckets));
  assert.deepEqual([...covered].sort(), [0, 1, 2, 3]);
  assert.equal(extracted.context.length, 8);
  assert.ok(extracted.context.every(feature =>
    Array.isArray(feature.positionBuckets) && feature.positionBuckets.length > 0));
});


test("reserves narrative feature capacity for every context document", () => {
  const first = "a".repeat(1800) + "inicio del primer capítulo";
  const second = "z".repeat(1800) + "la carta secreta aparece al final";
  const extracted = extractNarrativeTextGeneratorFeatures(
    "¿Dónde aparece la carta?",
    [{ text: first }, { text: second }],
    { maxContextCodepoints: 512, maxContextFeatures: 8 }
  );
  const representedDocuments = new Set(
    extracted.context.flatMap(feature => feature.documentIndexes)
  );
  assert.deepEqual([...representedDocuments].sort(), [0, 1]);
  assert.ok(extracted.context.every(feature =>
    Array.isArray(feature.documentIndexes) && feature.documentIndexes.length > 0));
});
