import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralEngine, NARRATIVE_NEURAL_ARCHITECTURE } from "../dist/index.js";

function example(id, task, text, label, split = "train", origin = "synthetic-test") {
  return {
    id, task, text, label, language: "es", variant: "es-ES",
    provenance: {
      origin, sourceId: origin === "synthetic-test" ? "fixture-narrative-neural-v1" : "licensed-source-v1", workId: id,
      release: "1.0.0", licenseId: origin === "synthetic-test" ? "project-fixture" : "CC0-1.0",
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
  example("m1", "memory", "Mara recuerda la promesa que hizo a su hermana.", "retained-memory"),
  example("m2", "memory", "Elena conserva el recuerdo de aquella conversación.", "retained-memory"),
  example("m3", "memory", "Mara olvidó por completo el mensaje recibido.", "memory-loss"),
  example("m4", "memory", "Elena ya no recuerda quién dejó la carta.", "memory-loss"),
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
  assert.equal(NARRATIVE_NEURAL_ARCHITECTURE, "unicode-ngram-mlp-multitask-v1");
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
  assert.ok(artifact.training.languageVariantCounts["es|es-ES"] > 0);
  assert.ok(artifact.training.variantTaskCounts["memory|es-ES"] > 0);
  assert.equal(NarrativeNeuralEngine.fromArtifact(JSON.parse(JSON.stringify(artifact))).exportArtifact().format, "comprension30-neural-model");
  const malformed = { ...artifact, encoderWeights: [[Number.NaN]] };
  assert.throws(() => NarrativeNeuralEngine.fromArtifact(malformed), /dimensiones o pesos inválidos/u);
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
  assert.equal(result.byTaskAndVariant["character|es-ES"].examples, 2);
  assert.equal(result.byLanguage.es.examples, 2);
  assert.equal(result.byVariant["es-ES"].examples, 2);
  assert.equal(result.byLanguageVariant["es/es-ES"].examples, 2);
  assert.throws(() => engine.evaluate([training[0]]), /no admite ejemplos de entrenamiento/u);
});

test("blocks external examples without verifiable rights and license", () => {
  const invalid = example("bad-rights", "character", "Una persona cambia.", "character-centered");
  const external = {
    ...invalid,
    provenance: { ...invalid.provenance, origin: "external-corpus", rightsVerified: false, licenseId: "unknown" }
  };
  assert.throws(() => NarrativeNeuralEngine.train([external, training[1]]), /Corpus externo bloqueado/u);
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


test("rejects variants outside the audited 97-tag target catalogue", () => {
  const invalidVariant = training.map((row, index) => ({ ...row, id: "bad-variant-" + index, variant: "en-NZ" }));
  assert.throws(() => NarrativeNeuralEngine.train(invalidVariant), /Variante fuera del catálogo objetivo de 97/u);
  const invalidLanguage = training.map((row, index) => ({ ...row, id: "bad-language-" + index, language: "xx", variant: "xx" }));
  assert.throws(() => NarrativeNeuralEngine.train(invalidLanguage), /Idioma base fuera del catálogo/u);
});

test("accepts externally licensed training examples only with complete provenance", () => {
  const provenance = {
    origin: "external-corpus", sourceId: "licensed-source", release: "1.0.0",
    licenseId: "CC0-1.0", rightsVerified: true, workId: "licensed-work", sourceUrl: "https://example.org/corpus", rightsEvidenceUrl: "https://example.org/rights",
    checksumSha256: "b".repeat(64), privacyReviewed: true, trainingAllowed: true,
    evaluationAllowed: true, purpose: "training", split: "train"
  };
  const licensed = [
    { ...training[0], id: "licensed-a", provenance, documentId: "doc-a", sourceDocumentId: "doc-a" },
    { ...training[2], id: "licensed-b", provenance, documentId: "doc-b", sourceDocumentId: "doc-b" }
  ];
  const model = NarrativeNeuralEngine.train(licensed, { inputSize: 128, hiddenSize: 16, epochs: 2 });
  assert.equal(model.exportArtifact().training.provenanceCounts["external-corpus"], 2);
  assert.equal(model.exportArtifact().training.provenanceSummary[0].licenseId, "CC0-1.0");
});


test("serializes and reloads a validated private neural checkpoint", () => {
  const engine = NarrativeNeuralEngine.train(training, { inputSize: 128, hiddenSize: 24, epochs: 3, seed: 31 });
  const artifact = JSON.parse(JSON.stringify(engine.exportArtifact()));
  const reloaded = NarrativeNeuralEngine.fromArtifact(artifact);
  assert.equal(reloaded.exportArtifact().format, "comprension30-neural-model");
  const malformed = { ...artifact, encoderWeights: [[Number.NaN]] };
  assert.throws(() => NarrativeNeuralEngine.fromArtifact(malformed), /dimensiones o pesos inválidos/u);
  assert.equal(JSON.stringify(artifact).includes(training[0].text), false);
});
