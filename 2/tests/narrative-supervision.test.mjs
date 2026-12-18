import test from "node:test";
import assert from "node:assert/strict";
import { NARRATIVE_SUPERVISION_CONTRACT_VERSION, validateNarrativeSupervisionRecord, validateNarrativeSupervisionDataset, createNarrativeSupervisionTrainingFeed, evaluateNarrativeSupervisionPredictions } from "../dist/index.js";

const firstText = "Mara escondió la llave bajo el puente antes del amanecer.";
const secondText = "Cuando volvió la tormenta, Leo encontró la llave donde Mara la había dejado.";
const base = {
  contractVersion: NARRATIVE_SUPERVISION_CONTRACT_VERSION,
  storyId: "story-long-distance-001", language: "es", variantTag: "es-ES", split: "test",
  source: { kind: "original", sourceId: "owned-story-001", licenseId: "PROJECT-ORIGINAL" },
  documents: [
    { documentId: "chapter-1", revision: 1, text: firstText },
    { documentId: "chapter-2", revision: 3, text: secondText }
  ],
  questions: [{
    id: "q-cause-1", task: "cross-document", question: "¿Dónde estaba la llave que Leo encontró?",
    answerability: "answerable", expectedAnswer: "Bajo el puente.",
    evidence: [
      { documentId: "chapter-1", revision: 1, start: firstText.indexOf("bajo el puente"), end: firstText.indexOf("bajo el puente") + "bajo el puente".length, excerpt: "bajo el puente", interpretation: "explicit" },
      { documentId: "chapter-2", revision: 3, start: secondText.indexOf("donde Mara la había dejado"), end: secondText.indexOf("donde Mara la había dejado") + "donde Mara la había dejado".length, excerpt: "donde Mara la había dejado", interpretation: "explicit" }
    ],
    rationale: "La ubicación se establece en el primer capítulo y la referencia posterior conecta el hallazgo con ese antecedente."
  }],
  review: { status: "human-verified", reviewerId: "reviewer-01", reviewedAt: "2026-12-17T12:00:00Z" }
};

test("accepts explicitly synthetic fixtures without representing them as human-reviewed", () => {
  const fixture = structuredClone(base);
  fixture.review = { status: "synthetic-test", fixtureId: "narrative-supervision-unit-fixture-v1" };
  const validated = validateNarrativeSupervisionRecord(fixture);
  assert.equal(validated.review.status, "synthetic-test");
  assert.equal(validateNarrativeSupervisionDataset([fixture]).recordsByReviewStatus["synthetic-test"], 1);
});

test("accepts multi-document questions with exact, revision-bound evidence", () => {
  const record = validateNarrativeSupervisionRecord(base);
  assert.equal(record.questions[0].evidence.length, 2);
  assert.equal(record.split, "test");
  assert.equal(Object.isFrozen(record), true);
  assert.equal(Object.isFrozen(record.questions[0].evidence), true);
});
test("rejects evidence excerpts that do not match source offsets", () => {
  const invalid = structuredClone(base);
  invalid.questions[0].evidence[0].excerpt = "junto al puente";
  assert.throws(() => validateNarrativeSupervisionRecord(invalid), /no coincide exactamente/u);
});
test("rejects cross-revision evidence and duplicate question IDs", () => {
  const stale = structuredClone(base);
  stale.questions[0].evidence[0].revision = 2;
  assert.throws(() => validateNarrativeSupervisionRecord(stale), /otra revisión/u);
  const duplicate = structuredClone(base);
  duplicate.questions.push({ ...duplicate.questions[0] });
  assert.throws(() => validateNarrativeSupervisionRecord(duplicate), /IDs duplicados/u);
});
test("requires at least two evidence spans for inferred answers", () => {
  const inferred = structuredClone(base);
  inferred.questions[0].evidence = [{ ...inferred.questions[0].evidence[0], interpretation: "inferred" }];
  assert.throws(() => validateNarrativeSupervisionRecord(inferred), /inferida necesita/u);
});
test("represents insufficient information without inventing a gold answer", () => {
  const insufficient = structuredClone(base);
  insufficient.split = "train";
  insufficient.questions[0] = { ...insufficient.questions[0], id: "q-insufficient",
    task: "insufficient-information", answerability: "insufficient", expectedAnswer: null, evidence: [] };
  const record = validateNarrativeSupervisionRecord(insufficient);
  assert.equal(record.questions[0].expectedAnswer, null);
  assert.equal(record.questions[0].evidence.length, 0);
});
test("requires two source spans for a contradiction label", () => {
  const contradictory = structuredClone(base);
  contradictory.split = "train";
  contradictory.questions[0] = { ...contradictory.questions[0], answerability: "contradictory",
    expectedAnswer: "La narración contiene versiones incompatibles." };
  contradictory.questions[0].evidence = contradictory.questions[0].evidence.slice(0, 1);
  assert.throws(() => validateNarrativeSupervisionRecord(contradictory), /al menos dos evidencias/u);
});
test("rejects unknown language codes and unreviewed labels", () => {
  const unknownLanguage = structuredClone(base);
  unknownLanguage.language = "xx";
  assert.throws(() => validateNarrativeSupervisionRecord(unknownLanguage), /30 idiomas/u);
  const unreviewed = structuredClone(base);
  unreviewed.review.status = "machine-generated";
  assert.throws(() => validateNarrativeSupervisionRecord(unreviewed), /revisión humana/u);
});

test("rejects repeated evidence spans and inconsistent abstention task labels", () => {
  const repeated = structuredClone(base);
  repeated.questions[0].evidence[1] = { ...repeated.questions[0].evidence[0] };
  assert.throws(() => validateNarrativeSupervisionRecord(repeated), /spans de evidencia duplicados/u);

  const mislabeled = structuredClone(base);
  mislabeled.questions[0] = { ...mislabeled.questions[0], task: "insufficient-information" };
  assert.throws(() => validateNarrativeSupervisionRecord(mislabeled), /debe usar answerability insufficient/u);
});

test("audits story, document and normalized text isolation across dataset splits", () => {
  const training = structuredClone(base);
  training.storyId = "training-story";
  training.split = "train";
  training.documents[0].documentId = "train-chapter-1";
  training.documents[1].documentId = "train-chapter-2";
  training.questions[0].evidence = training.questions[0].evidence.map((item, index) => ({
    ...item, documentId: "train-chapter-" + (index + 1)
  }));
  const evaluation = structuredClone(base);
  evaluation.storyId = "heldout-story";
  evaluation.documents[0].documentId = "heldout-chapter-1";
  evaluation.documents[1].documentId = "heldout-chapter-2";
  evaluation.documents[0].text = "Nora escondió la llave bajo el puente al anochecer.";
  evaluation.documents[1].text = "Después, Ivo halló la llave donde Nora la había dejado.";
  const heldoutFirst = evaluation.documents[0].text;
  const heldoutSecond = evaluation.documents[1].text;
  evaluation.questions[0].evidence = [
    { documentId: "heldout-chapter-1", revision: 1, start: heldoutFirst.indexOf("bajo el puente"), end: heldoutFirst.indexOf("bajo el puente") + "bajo el puente".length, excerpt: "bajo el puente", interpretation: "explicit" },
    { documentId: "heldout-chapter-2", revision: 3, start: heldoutSecond.indexOf("donde Nora la había dejado"), end: heldoutSecond.indexOf("donde Nora la había dejado") + "donde Nora la había dejado".length, excerpt: "donde Nora la había dejado", interpretation: "explicit" }
  ];
  const audit = validateNarrativeSupervisionDataset([training, evaluation]);
  assert.equal(audit.recordCount, 2);
  assert.equal(audit.recordsBySplit.train, 1);
  assert.equal(audit.recordsBySplit.test, 1);
  assert.equal(audit.documentCount, 4);

  const leakedStory = structuredClone(evaluation);
  leakedStory.storyId = "training-story";
  assert.throws(() => validateNarrativeSupervisionDataset([training, leakedStory]), /reutiliza una historia/u);

  const leakedText = structuredClone(evaluation);
  leakedText.documents[0].text = training.documents[0].text;
  const leakedSpan = leakedText.documents[0].text.indexOf("bajo el puente");
  leakedText.questions[0].evidence[0] = {
    documentId: "heldout-chapter-1", revision: 1, start: leakedSpan,
    end: leakedSpan + "bajo el puente".length, excerpt: "bajo el puente", interpretation: "explicit"
  };
  assert.throws(() => validateNarrativeSupervisionDataset([training, leakedText]), /texto documental duplicado/u);
});


test("builds full-context training examples and excludes calibration and test records", () => {
  const training = structuredClone(base);
  training.storyId = "training-story-feed";
  training.split = "train";
  const calibration = structuredClone(base);
  calibration.storyId = "calibration-story";
  calibration.split = "calibration";
  calibration.documents[0] = { documentId: "cal-chapter-1", revision: 1,
    text: "Mara ocultó el mapa detrás de la estación durante la noche." };
  calibration.documents[1] = { documentId: "cal-chapter-2", revision: 3,
    text: "Al amanecer, Eva encontró el mapa donde Mara lo había guardado." };
  const calFirst = calibration.documents[0].text;
  const calSecond = calibration.documents[1].text;
  calibration.questions[0] = { ...calibration.questions[0], question: "¿Dónde estaba el mapa?",
    expectedAnswer: "Detrás de la estación.",
    evidence: [
      { documentId: "cal-chapter-1", revision: 1, start: calFirst.indexOf("detrás de la estación"),
        end: calFirst.indexOf("detrás de la estación") + "detrás de la estación".length,
        excerpt: "detrás de la estación", interpretation: "explicit" },
      { documentId: "cal-chapter-2", revision: 3, start: calSecond.indexOf("donde Mara lo había guardado"),
        end: calSecond.indexOf("donde Mara lo había guardado") + "donde Mara lo había guardado".length,
        excerpt: "donde Mara lo había guardado", interpretation: "explicit" }
    ] };

  const evaluation = structuredClone(base);
  evaluation.storyId = "heldout-story";
  evaluation.documents[0] = { documentId: "test-chapter-1", revision: 1,
    text: "Ravi dejó el cuaderno junto al faro antes del amanecer." };
  evaluation.documents[1] = { documentId: "test-chapter-2", revision: 3,
    text: "Después, Sara recuperó el cuaderno donde Ravi lo había dejado." };
  const testFirst = evaluation.documents[0].text;
  const testSecond = evaluation.documents[1].text;
  evaluation.questions[0] = { ...evaluation.questions[0], question: "¿Dónde estaba el cuaderno?",
    expectedAnswer: "Junto al faro.",
    evidence: [
      { documentId: "test-chapter-1", revision: 1, start: testFirst.indexOf("junto al faro"),
        end: testFirst.indexOf("junto al faro") + "junto al faro".length,
        excerpt: "junto al faro", interpretation: "explicit" },
      { documentId: "test-chapter-2", revision: 3, start: testSecond.indexOf("donde Ravi lo había dejado"),
        end: testSecond.indexOf("donde Ravi lo había dejado") + "donde Ravi lo había dejado".length,
        excerpt: "donde Ravi lo había dejado", interpretation: "explicit" }
    ] };

  const synthetic = structuredClone(training);
  synthetic.storyId = "synthetic-training-fixture";
  synthetic.documents = synthetic.documents.map(document => ({
    ...document, documentId: "synthetic-" + document.documentId,
    text: document.text + " Fixture sintetizado."
  }));
  synthetic.questions = synthetic.questions.map(question => ({
    ...question,
    evidence: question.evidence.map(item => ({ ...item, documentId: "synthetic-" + item.documentId }))
  }));
  synthetic.review = { status: "synthetic-test", fixtureId: "feed-fixture-v1" };
  const feed = createNarrativeSupervisionTrainingFeed([training, calibration, evaluation, synthetic]);
  assert.equal(feed.trainRecordCount, 1);
  assert.equal(feed.excludedSyntheticRecordCount, 1);
  assert.equal(feed.excludedCalibrationRecordCount, 1);
  assert.equal(feed.excludedTestRecordCount, 1);
  assert.equal(feed.exampleCount, 1);
  assert.equal(feed.examples[0].storyId, training.storyId);
  assert.equal(feed.examples[0].contextDocuments.length, 2);
  assert.equal(feed.examples[0].evidence.length, 2);
  assert.equal(feed.examples[0].target.kind, "answer");
  assert.equal(feed.examples[0].provenance.reviewerId, "reviewer-01");
  assert.equal(feed.targetLanguageCount, 30);
  assert.equal(feed.observedLanguageCount, 1);
  assert.equal(feed.languageCoverage, 1 / 30);
  assert.equal(feed.missingLanguages.length, 29);
  assert.equal(feed.targetVariantCount, 1);
  assert.equal(feed.observedVariantCount, 1);
  assert.equal(feed.variantCoverage, 1);
  assert.equal(feed.missingVariants.length, 0);
  assert.equal(Object.keys(feed.examplesByLanguage).length, 30);
  assert.equal(feed.examplesByLanguage.es, 1);
  assert.equal(feed.examplesByLanguage.en, 0);
  assert.deepEqual(feed.examplesByVariant, { "es-ES": 1 });
  assert.equal(feed.examplesByTask["cross-document"], 1);
  assert.equal(JSON.stringify(feed).includes("calibration-story"), false);
  assert.equal(JSON.stringify(feed).includes("heldout-story"), false);
});

test("maps insufficient and contradictory narrative decisions to distinct supervised targets", () => {
  const insufficient = structuredClone(base);
  insufficient.split = "train";
  insufficient.questions[0] = { ...insufficient.questions[0], id: "q-abstain",
    task: "insufficient-information", answerability: "insufficient", expectedAnswer: null, evidence: [] };
  const abstainFeed = createNarrativeSupervisionTrainingFeed([insufficient]);
  assert.deepEqual(abstainFeed.examples[0].target, {
    kind: "abstain", text: "[INSUFFICIENT_INFORMATION]"
  });

  const contradictory = structuredClone(base);
  contradictory.split = "train";
  contradictory.questions[0] = { ...contradictory.questions[0], id: "q-contradiction",
    answerability: "contradictory",
    expectedAnswer: "La narración ofrece dos ubicaciones incompatibles." };
  const contradictionFeed = createNarrativeSupervisionTrainingFeed([contradictory]);
  assert.equal(contradictionFeed.examples[0].target.kind, "contradiction");
  assert.equal(contradictionFeed.examples[0].evidence.length, 2);
});


test("keeps coherent story continuation as a generation target, not a factual answer", () => {
  const story = structuredClone(base);
  story.storyId = "continuation-story";
  story.split = "train";
  story.questions[0] = {
    ...story.questions[0],
    id: "q-continuation",
    task: "story-continuation",
    question: "Continúa la historia manteniendo la ubicación de la llave y la relación entre Mara y Leo.",
    expectedAnswer: "Leo guardó la llave en el bolsillo y prometió devolverla a Mara cuando terminara la búsqueda.",
    rationale: "La continuación conserva la posesión de la llave y la relación establecida entre los personajes.",
    evidence: [
      { ...story.questions[0].evidence[0], interpretation: "explicit" },
      { ...story.questions[0].evidence[1], interpretation: "explicit" }
    ]
  };
  const feed = createNarrativeSupervisionTrainingFeed([story]);
  assert.equal(feed.examples[0].target.kind, "continuation");
  assert.equal(feed.examples[0].target.text, story.questions[0].expectedAnswer);
  assert.equal(feed.examples[0].contextDocuments.length, 2);
  assert.equal(feed.examplesByTask["story-continuation"], 1);
});


test("scores held-out answerability, strict text, citation support and generation separately", () => {
  const heldOut = structuredClone(base);
  heldOut.split = "test";
  heldOut.questions.push({
    id: "q-no-answer",
    task: "insufficient-information",
    question: "¿Qué hizo Mara después de medianoche?",
    answerability: "insufficient",
    expectedAnswer: null,
    evidence: [],
    rationale: "La historia no contiene información posterior a medianoche."
  });
  heldOut.questions.push({
    id: "q-generate",
    task: "story-continuation",
    question: "Continúa la historia manteniendo la ubicación de la llave.",
    answerability: "answerable",
    expectedAnswer: "Leo guardó la llave y prometió devolverla a Mara al terminar la búsqueda.",
    evidence: [
      { ...heldOut.questions[0].evidence[0], interpretation: "explicit" },
      { ...heldOut.questions[0].evidence[1], interpretation: "explicit" }
    ],
    rationale: "La continuación debe conservar la ubicación y las relaciones establecidas."
  });
  const firstEvidence = heldOut.questions[0].evidence[0];
  const continuationEvidence = heldOut.questions[2].evidence[1];
  const report = evaluateNarrativeSupervisionPredictions([heldOut], [
    { storyId: heldOut.storyId, questionId: "q-cause-1", targetKind: "answer",
      text: "bajo el puente.", citations: [firstEvidence] },
    { storyId: heldOut.storyId, questionId: "q-no-answer", targetKind: "abstain",
      text: null, citations: [] },
    { storyId: heldOut.storyId, questionId: "q-generate", targetKind: "continuation",
      text: "Leo tomó la llave y decidió devolvérsela a Mara cuando concluyera la búsqueda.",
      citations: [continuationEvidence] }
  ]);
  assert.equal(report.evaluationSplit, "test");
  assert.equal(report.storyCount, 1);
  assert.equal(report.documentCount, 2);
  assert.equal(report.questionCount, 3);
  assert.equal(report.metrics.targetKindAccuracy, 1);
  assert.equal(report.metrics.strictTextMatchAccuracy, 0.5);
  assert.equal(report.metrics.predictionsWithCitations, 2);
  assert.equal(report.metrics.citationCoverage, 2 / 3);
  assert.equal(report.metrics.citations, 2);
  assert.equal(report.metrics.supportedCitations, 2);
  assert.equal(report.metrics.citationSupportRate, 1);
  assert.equal(report.metrics.evidenceSpanCount, 4);
  assert.equal(report.metrics.evidenceSpansCited, 2);
  assert.equal(report.metrics.evidenceSpanRecall, 0.5);
  assert.equal(report.metrics.evidenceBearingQuestions, 2);
  assert.equal(report.metrics.completeEvidenceQuestions, 0);
  assert.equal(report.metrics.completeEvidenceRate, 0);
  assert.equal(report.metrics.crossDocumentEvidenceQuestions, 2);
  assert.equal(report.metrics.completeCrossDocumentEvidenceQuestions, 0);
  assert.equal(report.metrics.crossDocumentEvidenceCompleteness, 0);
  assert.equal(report.byLanguage.es.evidenceSpanRecall, 0.5);
  assert.equal(report.byVariant["es-ES"].completeEvidenceRate, 0);
  assert.equal(report.byTask["cross-document"].crossDocumentEvidenceCompleteness, 0);
  assert.equal(report.byLanguage.es.examples, 3);
  assert.equal(report.byVariant["es-ES"].examples, 3);
  assert.equal(report.byTask["story-continuation"].strictTextMatchAccuracy, 0);
  assert.ok(report.limitations.some(item => item.includes("semantic equivalence")));
});

test("requires all reviewed evidence spans to claim complete cross-document support", () => {
  const heldOut = structuredClone(base);
  heldOut.split = "test";
  const completePrediction = {
    storyId: heldOut.storyId,
    questionId: heldOut.questions[0].id,
    targetKind: "answer",
    text: heldOut.questions[0].expectedAnswer,
    citations: heldOut.questions[0].evidence.map(item => ({ ...item }))
  };
  const complete = evaluateNarrativeSupervisionPredictions([heldOut], [completePrediction]);
  assert.equal(complete.metrics.evidenceSpanCount, 2);
  assert.equal(complete.metrics.evidenceSpansCited, 2);
  assert.equal(complete.metrics.evidenceSpanRecall, 1);
  assert.equal(complete.metrics.evidenceBearingQuestions, 1);
  assert.equal(complete.metrics.completeEvidenceQuestions, 1);
  assert.equal(complete.metrics.completeEvidenceRate, 1);
  assert.equal(complete.metrics.crossDocumentEvidenceQuestions, 1);
  assert.equal(complete.metrics.completeCrossDocumentEvidenceQuestions, 1);
  assert.equal(complete.metrics.crossDocumentEvidenceCompleteness, 1);
  assert.equal(complete.byLanguage.es.completeEvidenceRate, 1);
  assert.equal(complete.byVariant["es-ES"].crossDocumentEvidenceCompleteness, 1);

  const partialPrediction = { ...completePrediction, citations: [completePrediction.citations[0]] };
  const partial = evaluateNarrativeSupervisionPredictions([heldOut], [partialPrediction]);
  assert.equal(partial.metrics.evidenceSpanRecall, 0.5);
  assert.equal(partial.metrics.completeEvidenceRate, 0);
  assert.equal(partial.metrics.crossDocumentEvidenceCompleteness, 0);
});

test("held-out evaluator rejects non-test records, missing predictions and duplicate predictions", () => {
  const notTest = structuredClone(base);
  notTest.split = "train";
  assert.throws(() => evaluateNarrativeSupervisionPredictions([notTest], []), /partición test/u);
  const heldOut = structuredClone(base);
  heldOut.split = "test";
  assert.throws(() => evaluateNarrativeSupervisionPredictions([heldOut], []), /una predicción por pregunta/u);
  const prediction = { storyId: heldOut.storyId, questionId: heldOut.questions[0].id,
    targetKind: "answer", text: heldOut.questions[0].expectedAnswer, citations: [] };
  assert.throws(() => evaluateNarrativeSupervisionPredictions([heldOut], [prediction, prediction]), /exactamente una predicción/u);
});

test("held-out evaluator rejects citations that are not source-exact or revision-bound", () => {
  const heldOut = structuredClone(base);
  heldOut.split = "test";
  const validPrediction = { storyId: heldOut.storyId, questionId: heldOut.questions[0].id,
    targetKind: "answer", text: heldOut.questions[0].expectedAnswer,
    citations: [{ ...heldOut.questions[0].evidence[0] }] };
  const altered = structuredClone(validPrediction);
  altered.citations[0].excerpt = "texto ajeno";
  assert.throws(() => evaluateNarrativeSupervisionPredictions([heldOut], [altered]), /no coincide exactamente/u);
  const stale = structuredClone(validPrediction);
  stale.citations[0].revision += 1;
  assert.throws(() => evaluateNarrativeSupervisionPredictions([heldOut], [stale]), /revisión distinta/u);
});


test("penalizes abstention on an answerable question in exact-text evaluation", () => {
  const heldOut = structuredClone(base);
  heldOut.split = "test";
  const report = evaluateNarrativeSupervisionPredictions([heldOut], [{
    storyId: heldOut.storyId,
    questionId: heldOut.questions[0].id,
    targetKind: "abstain",
    text: null,
    citations: []
  }]);
  assert.equal(report.metrics.targetKindCorrect, 0);
  assert.equal(report.metrics.targetKindAccuracy, 0);
  assert.equal(report.metrics.exactTextCompared, 1);
  assert.equal(report.metrics.exactTextMatches, 0);
  assert.equal(report.metrics.strictTextMatchAccuracy, 0);
});


test("rejects variant tags that do not match the base language and accepts Norwegian aliases", () => {
  const mismatched = structuredClone(base);
  mismatched.language = "es";
  mismatched.variantTag = "pt-BR";
  assert.throws(() => validateNarrativeSupervisionRecord(mismatched), /no corresponde al idioma base/u);

  const malformed = structuredClone(base);
  malformed.variantTag = "es-";
  assert.throws(() => validateNarrativeSupervisionRecord(malformed), /BCP-47 válida/u);

  const norwegian = structuredClone(base);
  norwegian.language = "no";
  norwegian.variantTag = "nb-NO";
  const validated = validateNarrativeSupervisionRecord(norwegian);
  assert.equal(validated.language, "no");
  assert.equal(validated.variantTag, "nb-NO");
});


test("reports per-class recall, macro-F1 and balanced accuracy when majority-class accuracy is misleading", () => {
  const heldOut = structuredClone(base);
  heldOut.questions = [
    ...heldOut.questions,
    ...Array.from({ length: 9 }, (_, index) => ({
      id: "q-insufficient-" + index,
      task: "insufficient-information",
      question: "¿Qué hizo el personaje después de abandonar la región?",
      answerability: "insufficient",
      expectedAnswer: null,
      evidence: [],
      rationale: "La historia no proporciona información sobre ese acontecimiento."
    }))
  ];
  const predictions = heldOut.questions.map(question => ({
    storyId: heldOut.storyId,
    questionId: question.id,
    targetKind: "abstain",
    text: null,
    citations: []
  }));
  const report = evaluateNarrativeSupervisionPredictions([heldOut], predictions);
  assert.equal(report.metrics.targetKindAccuracy, 0.9);
  assert.equal(report.metrics.targetKindByClass.answer.support, 1);
  assert.equal(report.metrics.targetKindByClass.answer.recall, 0);
  assert.equal(report.metrics.targetKindByClass.abstain.support, 9);
  assert.equal(report.metrics.targetKindByClass.abstain.recall, 1);
  assert.equal(report.metrics.targetKindBalancedAccuracy, 0.5);
  assert.ok(report.metrics.targetKindMacroF1 < 0.5);
  assert.equal(report.metrics.targetKindConfusion.answer.abstain, 1);
  assert.equal(report.metrics.targetKindConfusion.abstain.abstain, 9);
});

test("uses collision-safe tuple identities for story/question pairs", () => {
  const first = structuredClone(base);
  first.storyId = "alpha::beta";
  first.questions[0].id = "gamma";
  first.split = "train";
  const second = structuredClone(base);
  second.storyId = "alpha";
  second.split = "train";
  second.documents[0] = { documentId: "second-chapter-1", revision: 1,
    text: "Nora dejó el cuaderno junto al río antes del amanecer." };
  second.documents[1] = { documentId: "second-chapter-2", revision: 3,
    text: "Más tarde, Ivo encontró el cuaderno donde Nora lo había dejado." };
  second.questions[0].id = "beta::gamma";
  second.questions[0].evidence = [
    { documentId: "second-chapter-1", revision: 1,
      start: second.documents[0].text.indexOf("junto al río"),
      end: second.documents[0].text.indexOf("junto al río") + "junto al río".length,
      excerpt: "junto al río", interpretation: "explicit" },
    { documentId: "second-chapter-2", revision: 3,
      start: second.documents[1].text.indexOf("donde Nora lo había dejado"),
      end: second.documents[1].text.indexOf("donde Nora lo había dejado") + "donde Nora lo había dejado".length,
      excerpt: "donde Nora lo había dejado", interpretation: "explicit" }
  ];
  const feed = createNarrativeSupervisionTrainingFeed([first, second]);
  assert.equal(feed.exampleCount, 2);
  assert.notEqual(feed.examples[0].exampleId, feed.examples[1].exampleId);

  first.split = "test";
  second.split = "test";
  const predictions = [
    { storyId: first.storyId, questionId: first.questions[0].id,
      targetKind: "answer", text: first.questions[0].expectedAnswer, citations: [] },
    { storyId: second.storyId, questionId: second.questions[0].id,
      targetKind: "answer", text: second.questions[0].expectedAnswer, citations: [] }
  ];
  const report = evaluateNarrativeSupervisionPredictions([first, second], predictions);
  assert.equal(report.questionCount, 2);
  assert.equal(report.metrics.targetKindAccuracy, 1);
});
