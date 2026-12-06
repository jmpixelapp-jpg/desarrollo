import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { NarrativeNeuralEngine, NARRATIVE_NEURAL_ARCHITECTURE, classifyNarrativeEvidenceWithNeuralEngine } from "../dist/index.js";

function example(id, task, text, label, split = "train", origin = "synthetic-test") {
  return {
    id, task, text, label, language: "es", variant: "es-ES",
    provenance: {
      origin, sourceId: origin === "synthetic-test" ? "fixture-narrative-neural-v1" : "licensed-source-v1",
      workId: id, release: "1.0.0", licenseId: origin === "synthetic-test" ? "project-fixture" : "CC0-1.0",
      rightsVerified: origin !== "external-corpus" || true,
      purpose: split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation",
      split
    }
  };
}

const training = [
  example("c1", "character", "Mara recuerda su infancia y cambia su identidad.", "character-centered"),
  example("c2", "character", "Elena reconoce sus temores y decide quién quiere ser.", "character-centered"),
  example("c3", "character", "La tormenta derribó el puente durante la noche.", "event-centered"),
  example("c4", "character", "Una explosión destruyó la antigua torre.", "event-centered"),
  example("e1", "event", "El mensajero abrió la puerta y huyó.", "physical-action"),
  example("e2", "event", "La reina entregó la carta al guardia.", "physical-action"),
  example("e3", "event", "Aunque lo deseaba, nunca llegó a perdonarla.", "mental-state"),
  example("e4", "event", "Temía que la verdad destruyera su amistad.", "mental-state"),
  example("d1", "dialogue", "—Volveré mañana —dijo Ana.", "direct-speech"),
  example("d2", "dialogue", "—No confío en él —respondió Luis.", "direct-speech"),
  example("d3", "dialogue", "Ana explicó que regresaría al día siguiente.", "reported-speech"),
  example("d4", "dialogue", "Luis afirmó que no confiaba en aquel hombre.", "reported-speech"),
  example("t1", "temporal", "Antes del amanecer, la ciudad estaba vacía.", "past-time"),
  example("t2", "temporal", "Años atrás, habían vivido junto al río.", "past-time"),
  example("t3", "temporal", "Mañana cruzaremos el valle.", "future-time"),
  example("t4", "temporal", "La próxima semana comenzará el viaje.", "future-time")
];

test("defines an original trainable multi-task neural architecture", () => {
  assert.equal(NARRATIVE_NEURAL_ARCHITECTURE, "unicode-sequence-context-mlp-multitask-v2");
  const engine = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 30, learningRate: 0.06, seed: 42
  });
  const artifact = engine.exportArtifact();
  assert.equal(artifact.format, "comprension30-neural-model");
  assert.equal(artifact.architecture, NARRATIVE_NEURAL_ARCHITECTURE);
  assert.ok(artifact.training.examplesSeen === training.length);
  assert.ok(artifact.training.finalTrainingLoss >= 0);
  assert.equal(artifact.training.provenanceCounts["synthetic-test"], training.length);
  assert.equal(artifact.training.provenanceCounts["external-corpus"], 0);
  assert.ok(engine.predict("dialogue", "—Volveré mañana —dijo Ana.").confidence > 0);
  assert.ok(Object.isFrozen(artifact));
});

test("keeps holdout evaluation separate from training", () => {
  const engine = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 20, seed: 7
  });
  const holdout = [
    example("holdout-1", "character", "Mara cambió su manera de entenderse.", "character-centered", "test"),
    example("holdout-2", "character", "El puente cayó durante la tormenta.", "event-centered", "test")
  ];
  const result = engine.evaluate(holdout);
  assert.equal(result.examples, 2);
  assert.ok(result.accuracy >= 0 && result.accuracy <= 1);
  assert.equal(result.byTask.character.examples, 2);
  assert.equal(result.byLanguage.es.examples, 2);
  assert.equal(result.byVariant["es-ES"].examples, 2);
  assert.equal(result.byLanguageVariant["es/es-ES"].accuracy, result.accuracy);
  assert.throws(() => engine.evaluate([training[0]]), /no admite ejemplos de entrenamiento/u);
});

test("blocks external examples without verifiable rights and license", () => {
  const invalid = example("bad-rights", "character", "Una persona cambia.", "character-centered");
  const external = {
    ...invalid,
    provenance: { ...invalid.provenance, origin: "external-corpus", rightsVerified: false, licenseId: "unknown" }
  };
  assert.throws(() => NarrativeNeuralEngine.train([external, training[1]]), /derechos, licencia/u);
});

test("requires two classes per task and rejects duplicate IDs", () => {
  assert.throws(() => NarrativeNeuralEngine.train([
    example("only-a", "character", "Mara habla.", "same"),
    example("only-b", "character", "Elena habla.", "same")
  ]), /al menos dos clases/u);
  assert.throws(() => NarrativeNeuralEngine.train([
    training[0], { ...training[1], id: training[0].id }
  ]), /duplicado/u);
});

test("abstains when prediction confidence is below the configured threshold", () => {
  const engine = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 5, seed: 11
  });
  const prediction = engine.predict("character", "Una escena sin relación con las clases.", 1);
  assert.equal(prediction.abstained, true);
});

test("integrates neural predictions with exact narrative evidence spans without confirming them", () => {
  const engine = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 10, seed: 19
  });
  const text = "—Volveré mañana —dijo Ana.";
  const snapshot = { projectId: "p", documentId: "d", revision: 1,
    language: "es", sourceFormat: "txt", text };
  const start = text.indexOf("Volveré mañana");
  const report = classifyNarrativeEvidenceWithNeuralEngine({
    snapshot, engine, threshold: 0,
    units: [{
      unitId: "quote-1", task: "dialogue",
      evidence: { projectId: "p", documentId: "d", revision: 1,
        start, end: start + "Volveré mañana".length, excerpt: "Volveré mañana" }
    }]
  });
  assert.equal(report.productionEligible, false);
  assert.equal(report.candidateCount, 1);
  assert.equal(report.results[0].status, "candidate");
  assert.equal(report.results[0].evidence.excerpt, "Volveré mañana");
  assert.throws(() => classifyNarrativeEvidenceWithNeuralEngine({
    snapshot, engine, units: [{
      unitId: "bad-span", task: "dialogue",
      evidence: { projectId: "p", documentId: "d", revision: 1,
        start: 0, end: 2, excerpt: "XX" }
    }]
  }), /snapshot exacto/u);
});

test("serializes and reloads a validated private neural checkpoint", () => {
  const trained = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 12, seed: 23
  });
  const artifact = JSON.parse(JSON.stringify(trained.exportArtifact()));
  const restored = NarrativeNeuralEngine.fromArtifact(artifact);
  assert.deepEqual(
    restored.predict("dialogue", "—Volveré mañana —dijo Ana.", 0),
    trained.predict("dialogue", "—Volveré mañana —dijo Ana.", 0)
  );
  const malformed = { ...artifact, encoderWeights: [[NaN]] };
  assert.throws(() => NarrativeNeuralEngine.fromArtifact(malformed), /Pesos del codificador inválidos/u);
});

test("rejects language variants outside the canonical 30-language 97-tag target catalog", () => {
  const invalidVariant = { ...training[0], variant: "es-XX" };
  assert.throws(() => NarrativeNeuralEngine.train([
    invalidVariant, training[1]
  ]), /catálogo objetivo de 97 etiquetas/u);
  const invalidLanguage = { ...training[0], language: "xx", variant: "xx" };
  assert.throws(() => NarrativeNeuralEngine.train([
    invalidLanguage, training[1]
  ]), /Idioma fuera de los 30 idiomas/u);
});

test("v2 encoder preserves token order and contextual direction", () => {
  const ordered = [
    example("order-1", "causal", "La lluvia causó el derrumbe.", "cause-effect"),
    example("order-2", "causal", "El derrumbe causó la lluvia.", "counterfactual"),
    example("order-3", "causal", "La tormenta provocó el apagón.", "cause-effect"),
    example("order-4", "causal", "El apagón provocó la tormenta.", "counterfactual")
  ];
  const engine = NarrativeNeuralEngine.train(ordered, { epochs: 30, seed: 712 });
  assert.equal(engine.exportArtifact().architecture, "unicode-sequence-context-mlp-multitask-v2");
  const forward = engine.predict("causal", "La lluvia causó el derrumbe.");
  const reversed = engine.predict("causal", "El derrumbe causó la lluvia.");
  assert.notEqual(forward.label, reversed.label);
});

test("private training CLI trains all eight narrative skills in one multitask run", async () => {
  const directory = await mkdtemp(join(tmpdir(), "comprension30-neural-"));
  const tasks = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
  const labels = [
    ["character-centered", "event-centered"],
    ["retained-fact", "updated-or-forgotten-fact"],
    ["physical-action", "mental-state"],
    ["direct-speech", "reported-speech"],
    ["entity-reference", "anaphoric-reference"],
    ["past-time", "future-time"],
    ["cause-effect", "counterfactual"],
    ["locally-coherent", "globally-incoherent"]
  ];
  const trainingExamples = tasks.flatMap((task, index) => labels[index].map((label, n) =>
    example("train-" + task + "-" + n, task,
      "Texto sintético de prueba para " + task + " clase " + label + ".",
      label, "train", "synthetic-test")));
  const holdout = tasks.flatMap((task, index) => labels[index].map((label, n) =>
    example("test-" + task + "-" + n, task,
      "Texto sintético independiente de evaluación para " + task + " clase " + label + ".",
      label, "test", "synthetic-test")));
  try {
    const trainPath = join(directory, "train.jsonl");
    const testPath = join(directory, "test.jsonl");
    const checkpointPath = join(directory, "model.json");
    await writeFile(trainPath, trainingExamples.map(item => JSON.stringify(item)).join("\n") + "\n");
    await writeFile(testPath, holdout.map(item => JSON.stringify(item)).join("\n") + "\n");
    const successful = spawnSync(process.execPath, [
      "scripts/train-narrative-neural-engine.mjs", trainPath, testPath, checkpointPath, "5"
    ], { cwd: process.cwd(), encoding: "utf8" });
    assert.equal(successful.status, 0, successful.stderr);
    const metrics = JSON.parse(successful.stdout);
    assert.equal(metrics.testExamples, 16);
    assert.deepEqual(Object.keys(metrics.byTask).sort(), [...tasks].sort());
    for (const task of tasks) assert.equal(metrics.byTask[task].examples, 2);
    assert.equal(metrics.trainingProvenanceCounts["synthetic-test"], 16);
    assert.equal(metrics.trainingProvenanceCounts["external-corpus"], 0);
    const artifactText = await readFile(checkpointPath, "utf8");
    assert.equal(artifactText.includes(trainingExamples[0].text), false);
    assert.equal((await stat(checkpointPath)).mode & 0o777, 0o600);

    const leaking = holdout.map((item, index) => index === 0 ? {
      ...item, provenance: { ...item.provenance, workId: trainingExamples[0].provenance.workId }
    } : item);
    await writeFile(testPath, leaking.map(item => JSON.stringify(item)).join("\n") + "\n");
    const rejectedLeak = spawnSync(process.execPath, [
      "scripts/train-narrative-neural-engine.mjs", trainPath, testPath,
      join(directory, "leak.json"), "2"
    ], { cwd: process.cwd(), encoding: "utf8" });
    assert.notEqual(rejectedLeak.status, 0);
    assert.match(rejectedLeak.stderr, /misma obra aparece en train y test/u);

    await writeFile(testPath, holdout.filter(item => item.task !== "causal")
      .map(item => JSON.stringify(item)).join("\n") + "\n");
    const rejectedCoverage = spawnSync(process.execPath, [
      "scripts/train-narrative-neural-engine.mjs", trainPath, testPath,
      join(directory, "incomplete.json"), "2"
    ], { cwd: process.cwd(), encoding: "utf8" });
    assert.notEqual(rejectedCoverage.status, 0);
    assert.match(rejectedCoverage.stderr, /falta evaluación para causal/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
