import test from "node:test";
import assert from "node:assert/strict";
import {
  TASKS, ENGINE_ID, ENGINE_VERSION, validateTrainingExamples, createTrainingPlan,
  trainData30MultiTask, generateData30Text, evaluateData30MultiTask, tokenize
} from "../scripts/data30-multitask-neural-engine.mjs";
import { createExamplesForDocument } from "../scripts/prepare-owned-multitask-proxies.mjs";

const catalog = {
  baseLanguageCount: 30,
  targetVariantCount: 97,
  targets: [{ baseLanguage: "es", languageTag: "es" }]
};
const examples = TASKS.map((task, index) => ({
  task,
  languageTag: "es",
  inputText: "la casa azul " + index,
  targetText: task === "language-recognition" || task === "regional-variant" ? "es" : "casa azul"
}));

test("tokenizes source and target using their explicit locale tags", () => {
  assert.deepEqual(tokenize("I", "tr"), ["ı"]);
  assert.deepEqual(tokenize("I", "en"), ["i"]);
});

test("requires all nine objectives and exact DATA-30 language tags", () => {
  assert.equal(validateTrainingExamples(examples, catalog).taskCount, 9);
  assert.throws(() => validateTrainingExamples(examples.slice(1), catalog), /faltan tareas/);
  assert.throws(() => validateTrainingExamples(examples.map(x => ({ ...x, languageTag: "es-XX" })), catalog), /tags de origen y destino exactos/);
});

test("requires every base language in source and target for each objective, with exact regional evidence", () => {
  const baseCatalog = {
    packages: new Map([["es", {}], ["en", {}]]),
    targets: [
      { baseLanguage: "es", languageTag: "es" },
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "es", languageTag: "es-MX" }
    ]
  };
  const complete = [];
  for (const task of TASKS) {
    if (task === "regional-variant") {
      complete.push({ task, sourceLanguageTag: "es-MX", targetLanguageTag: "es-MX", inputText: "nombre regional", targetText: "es-MX" });
    } else {
      for (const tag of ["es", "en"]) complete.push({ task, sourceLanguageTag: tag, targetLanguageTag: tag, inputText: "source " + tag, targetText: task === "language-recognition" ? tag : "target " + tag });
    }
  }
  const valid = validateTrainingExamples(complete, baseCatalog, { requireAllBaseLanguages: true });
  assert.equal(valid.baseLanguageCount, 2);
  assert.equal(valid.regionalTagCount, 1);
  const missingTarget = complete.filter(row => !(row.task === "translation" && row.sourceLanguageTag === "en"));
  assert.throws(
    () => validateTrainingExamples(missingTarget, baseCatalog, { requireAllBaseLanguages: true }),
    /Cobertura de idiomas base incompleta/
  );
});

test("creates one shared-parameter round-robin plan for all tasks", () => {
  const plan = createTrainingPlan(examples, { epochs: 3 });
  assert.equal(plan.mode, "shared-parameter-multitask");
  assert.deepEqual(plan.taskOrder, TASKS);
  assert.equal(plan.schedule.length, 9);
  assert.deepEqual(plan.examplesByTask, Object.fromEntries(TASKS.map(task => [task, 1])));
});


test("uses dedicated softmax classification heads for base language and exact locale recognition", () => {
  const multiCatalog = {
    baseLanguageCount: 2,
    targetVariantCount: 3,
    packages: new Map([["es", {}], ["en", {}]]),
    targets: [
      { baseLanguage: "es", languageTag: "es" },
      { baseLanguage: "es", languageTag: "es-MX" },
      { baseLanguage: "en", languageTag: "en" }
    ]
  };
  const rows = [
    { task: "language-recognition", languageTag: "es-MX", inputText: "buenos días mundo", targetText: "es" },
    { task: "language-recognition", languageTag: "es", inputText: "la casa es grande", targetText: "es" },
    { task: "language-recognition", languageTag: "es", inputText: "el libro está aquí", targetText: "es" },
    { task: "language-recognition", languageTag: "en", inputText: "good morning world", targetText: "en" },
    { task: "regional-variant", languageTag: "es-MX", inputText: "buenos días mundo", targetText: "es-MX" },
    { task: "regional-variant", languageTag: "en", inputText: "good morning world", targetText: "en" },
    ...TASKS.filter(task => !["language-recognition", "regional-variant"].includes(task)).map(task => ({
      task, languageTag: "es", inputText: "la casa azul", targetText: "casa azul"
    }))
  ];
  const checkpoint = trainData30MultiTask(rows, multiCatalog, {
    epochs: 2, embeddingSize: 8, learningRate: 0.02, seed: "DATA30-classifier-heads-test"
  });
  assert.deepEqual(checkpoint.model.classifierLabels["language-recognition"], ["en", "es"]);
  assert.deepEqual(checkpoint.model.classifierLabels["regional-variant"], ["en", "es-MX"]);
  assert.equal(checkpoint.model.classifierWeights["language-recognition"].length, 2);
  assert.equal(checkpoint.model.classifierWeights["regional-variant"].length, 2);
  assert.deepEqual(checkpoint.model.classifierLabelCounts["language-recognition"], { en: 1, es: 3 });
  assert.ok(checkpoint.model.classifierClassWeights["language-recognition"].es < checkpoint.model.classifierClassWeights["language-recognition"].en);
  assert.ok(Math.abs(checkpoint.model.classifierClassWeights["language-recognition"].es - (4 / 6)) < 1e-12);
  assert.ok(Math.abs(checkpoint.model.classifierClassWeights["language-recognition"].en - 2) < 1e-12);
  assert.equal(generateData30Text(checkpoint, {
    task: "language-recognition", languageTag: "es", inputText: "good morning world"
  }).length > 0, true);
  assert.equal(generateData30Text(checkpoint, {
    task: "regional-variant", languageTag: "es-MX", inputText: "buenos días mundo"
  }).length > 0, true);
  assert.throws(() => trainData30MultiTask(rows.map(x => x.task === "language-recognition" ? {...x,targetText:"zz"} : x), multiCatalog, {
    epochs: 1, embeddingSize: 8
  }), /language-recognition debe coincidir/);
});


test("evaluates all active objectives on held-out data without updating model parameters", () => {
  const evalCatalog = {
    packages: new Map([["es", {}], ["en", {}]]),
    targets: [
      { baseLanguage: "es", languageTag: "es" },
      { baseLanguage: "es", languageTag: "es-MX" },
      { baseLanguage: "en", languageTag: "en" },
      { baseLanguage: "en", languageTag: "en-GB" }
    ]
  };
  const trainRows = [], heldOutRows = [];
  for (const task of TASKS) {
    const tags = task === "regional-variant" ? ["es-MX", "en-GB"] : ["es", "en"];
    for (const tag of tags) {
      const target = task === "language-recognition" ? (tag.startsWith("es") ? "es" : "en")
        : task === "regional-variant" ? tag : "target phrase";
      trainRows.push({ task, languageTag: tag, inputText: "training sample " + tag, targetText: target });
      heldOutRows.push({ task, languageTag: tag, inputText: "held out sample " + tag, targetText: target });
    }
  }
  const checkpoint = trainData30MultiTask(trainRows, evalCatalog, { epochs: 2, embeddingSize: 8, seed: "DATA30-held-out-eval" });
  const before = JSON.stringify(checkpoint.model);
  const report = evaluateData30MultiTask(checkpoint, heldOutRows, evalCatalog, { split: "test" });
  assert.equal(report.status, "HELD_OUT_TEACHER_FORCED_AND_FREE_RUNNING_EVALUATION_NOT_PROOF_OF_COMPETENCE");
  assert.deepEqual(report.evaluationModes, ["teacher-forced", "free-running"]);
  assert.equal(report.split, "test");
  assert.deepEqual(report.activeTasks, TASKS);
  assert.equal(report.metricsBySourceLanguageTag.es.tasks.syntax.examples, 1);
  assert.equal(report.metricsBySourceLanguageTag.en.tasks.generation.examples, 1);
  assert.equal(report.metricsBySourceLanguageTag["es-MX"].tasks["regional-variant"].examples, 1);
  assert.equal(report.metricsBySourceLanguageTag["en-GB"].tasks["regional-variant"].examples, 1);
  assert.equal(report.metricsBySourceLanguageTag["es-MX"].tasks["regional-variant"].freeGenerationExactMatchRate, undefined);
  for (const task of TASKS) {
    assert.equal(report.perTask[task].examples, 2);
    assert.equal(Number.isFinite(report.perTask[task].meanLoss), true);
    assert.equal(Number.isFinite(report.perTask[task].accuracy), true);
    if (task !== "language-recognition" && task !== "regional-variant") {
      assert.equal(report.perTask[task].freeGenerationEvaluatedExamples, 2);
      assert.equal(Number.isFinite(report.perTask[task].freeGenerationExactMatchRate), true);
      assert.ok(report.perTask[task].freeGenerationExactMatches >= 0);
      assert.ok(report.perTask[task].freeGenerationExactMatches <= 2);
    } else {
      assert.equal(Object.hasOwn(report.perTask[task], "freeGenerationExactMatchRate"), false);
    }
  }
  for (const task of ["language-recognition", "regional-variant"]) {
    const diagnostics = report.perTask[task];
    assert.equal(Number.isFinite(diagnostics.macroF1), true);
    assert.deepEqual(diagnostics.confusionMatrix.labels, checkpoint.model.classifierLabels[task]);
    assert.equal(diagnostics.confusionMatrix.counts.length, diagnostics.confusionMatrix.labels.length);
    assert.ok(diagnostics.confusionMatrix.counts.every(row => row.length === diagnostics.confusionMatrix.labels.length));
    assert.equal(diagnostics.confusionMatrix.counts.flat().reduce((sum, count) => sum + count, 0), diagnostics.scoredUnits);
  }
  assert.equal(JSON.stringify(checkpoint.model), before, "evaluation must not update parameters");
});

test("shuffles examples deterministically per epoch and task for reproducible training", () => {
  const rows = [
    ...examples,
    ...examples.map((row, index) => ({ ...row, inputText: row.inputText + " extra-" + index }))
  ];
  const options = { epochs: 3, embeddingSize: 8, seed: "DATA30-shuffle-reproducibility" };
  const first = trainData30MultiTask(rows, catalog, options);
  const second = trainData30MultiTask(rows, catalog, options);
  assert.equal(first.metadata.samplingStrategy, "deterministic-per-epoch-per-task-shuffle-with-cyclic-balancing");
  assert.deepEqual(first.model, second.model);
  assert.deepEqual(first.metrics, second.metrics);
});

test("updates shared neural parameters and emits a checkpoint with per-task losses", () => {
  const checkpoint = trainData30MultiTask(examples, catalog, {
    epochs: 12, embeddingSize: 12, learningRate: 0.04,
    seed: "DATA30-test-deterministic"
  });
  assert.equal(checkpoint.metadata.engineId, ENGINE_ID);
  assert.equal(checkpoint.metadata.engineVersion, ENGINE_VERSION);
  assert.equal(ENGINE_VERSION, "0.3.0-dual-classification-heads-experimental");
  assert.equal(checkpoint.metadata.pretrainedWeights, false);
  assert.equal(checkpoint.metadata.observedTrainingTags, 1);
  assert.equal(checkpoint.metadata.classifierDiscriminability["regional-variant"], "single-class-not-discriminative");
  assert.equal(checkpoint.metrics.length, 12);
  assert.deepEqual(Object.keys(checkpoint.metrics.at(-1).taskLosses), TASKS);
  for (const metric of checkpoint.metrics) {
    assert.deepEqual(metric.activeTasks, TASKS);
    for (const task of TASKS) assert.ok(Number.isFinite(metric.taskLosses[task]), "loss finita para " + task);
  }
  for (const matrix of [checkpoint.model.embeddings, checkpoint.model.taskEmbeddings, checkpoint.model.encoderWeights]) {
    for (const row of matrix) for (const value of row) assert.ok(Number.isFinite(value), "parámetro compartido finito");
  }
  assert.equal(checkpoint.model.taskDecoderWeights.length, TASKS.length);
  assert.equal(checkpoint.model.taskDecoderBias.length, TASKS.length);
  assert.equal(new Set(checkpoint.model.taskDecoderWeights).size, TASKS.length, "cada tarea debe poseer su propia matriz de salida");
  for (const taskIndex of TASKS.keys()) {
    assert.equal(checkpoint.model.taskDecoderWeights[taskIndex].length, checkpoint.model.vocabularySize);
    for (const row of checkpoint.model.taskDecoderWeights[taskIndex]) {
      for (const value of row) assert.ok(Number.isFinite(value), "parámetro de cabeza específica finito");
    }
    for (const value of checkpoint.model.taskDecoderBias[taskIndex]) assert.ok(Number.isFinite(value), "sesgo de cabeza específica finito");
  }
  assert.ok(checkpoint.model.embeddings.some(row => row.some(value => value !== 0)));
  const output = generateData30Text(checkpoint, {
    task: "generation", languageTag: "es", inputText: "la casa azul", maxTokens: 5
  });
  assert.equal(typeof output, "string");
  assert.throws(() => generateData30Text(checkpoint, { task:"regional-variant", languageTag:"es", inputText:"la casa azul" }), /al menos dos clases observadas/);
});

test("permite una etapa declarada de objetivo único sin fingir pérdidas de tareas ausentes", () => {
  const subset = trainData30MultiTask([{
    task: "generation", languageTag: "es",
    inputText: "la casa azul", targetText: "está junto al río"
  }], catalog, { requireAllTasks: false, epochs: 2, embeddingSize: 8, seed: "DATA30-subset-test" });
  assert.equal(subset.metadata.trainingMode, "shared-parameter-task-subset");
  assert.deepEqual(subset.metadata.activeTasks, ["generation"]);
  assert.equal(subset.metrics[0].taskLosses.generation > 0, true);
  assert.equal(subset.metrics[0].taskLosses.comprehension, null);
  assert.equal(subset.metrics[0].activeTasks.length, 1);
  assert.equal(Number.isFinite(subset.metrics[0].meanLoss), true);
  assert.throws(() => generateData30Text(subset, { task:"semantics", languageTag:"es", inputText:"hola" }), /no fue entrenada/);
});

test("deriva objetivos proxy identificados sin inventar semántica ni traducción", () => {
  const derived = createExamplesForDocument({
    documentId: "fixture-doc-1",
    baseLanguage: "es",
    variantTag: "es",
    text: "La niña encontró una pequeña llave junto al viejo puente. Después regresó a casa y escribió una carta para su familia."
  });
  const tasks = new Set(derived.map(x => x.task));
  for (const task of ["language-recognition","regional-variant","generation","morphology","syntax","comprehension","context"]) {
    assert.ok(tasks.has(task), "debe derivar " + task);
  }
  assert.equal(tasks.has("semantics"), false);
  assert.equal(tasks.has("translation"), false);
  assert.ok(derived.every(x => typeof x.objective === "string" && x.objective.length > 0));
});

test("equilibra actualizaciones por tarea sin descartar ejemplos minoritarios", () => {
  const uneven = [
    {task:"generation",languageTag:"es",inputText:"la casa azul",targetText:"está junto al río"},
    {task:"generation",languageTag:"es",inputText:"el perro pequeño",targetText:"corre por el parque"},
    {task:"context",languageTag:"es",inputText:"la tarde está tranquila",targetText:"comienza a llover"}
  ];
  const plan = createTrainingPlan(uneven, {epochs:1});
  assert.equal(plan.updatesPerTaskPerEpoch, 2);
  assert.deepEqual(plan.schedule, ["context","generation","context","generation"]);
  const trained = trainData30MultiTask(uneven, catalog, {requireAllTasks:false,epochs:1,embeddingSize:8,seed:"DATA213-balanced"});
  assert.deepEqual(trained.metrics[0].updatesByTask,{context:2,generation:2});
});


test("allocates independent task-specific output heads and uses the selected head for inference", () => {
  const multiCatalog = {
    packages: new Map([["es", {}], ["en", {}]]),
    targets: [{ baseLanguage:"es", languageTag:"es" }, { baseLanguage:"en", languageTag:"en" }]
  };
  const multiExamples = [];
  for (const task of TASKS) {
    if (task === "language-recognition" || task === "regional-variant") {
      for (const tag of ["es", "en"]) multiExamples.push({
        task, languageTag:tag, inputText:"la casa azul " + tag, targetText:tag
      });
    } else {
      multiExamples.push({ task, languageTag:"es", inputText:"la casa azul", targetText:"casa azul" });
    }
  }
  const checkpoint = trainData30MultiTask(multiExamples, multiCatalog, {
    epochs: 2, embeddingSize: 8, maxVocabulary: 64,
    seed: "DATA30-task-head-isolation"
  });
  const heads = checkpoint.model.taskDecoderWeights;
  assert.equal(heads.length, 9);
  for (let i = 0; i < heads.length; i++) {
    for (let j = i + 1; j < heads.length; j++) assert.notEqual(heads[i], heads[j]);
  }
  for (const task of TASKS) {
    const output = generateData30Text(checkpoint, {
      task, languageTag: "es", inputText: "la casa azul", maxTokens: 3
    });
    assert.equal(typeof output, "string");
  }
});
