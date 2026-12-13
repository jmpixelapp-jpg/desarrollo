import test from "node:test";
import assert from "node:assert/strict";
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
  example("m1", "memory", "Mara recuerda la promesa que hizo ayer.", "memory-recalled"),
  example("m2", "memory", "Elena recordó cada detalle de aquella noche.", "memory-recalled"),
  example("m3", "memory", "La puerta se abrió y el mensajero huyó.", "no-memory-signal"),
  example("m4", "memory", "La lluvia cubrió el camino vacío.", "no-memory-signal"),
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
  assert.equal(NARRATIVE_NEURAL_ARCHITECTURE, "unicode-ordered-ngram-mlp-multitask-sha256-source-scoped-canonical-work-isolation-v4");
  const engine = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 30, learningRate: 0.06, seed: 42
  });
  const artifact = engine.exportArtifact();
  assert.equal(artifact.format, "comprension30-neural-model");
  assert.equal(artifact.architecture, NARRATIVE_NEURAL_ARCHITECTURE);
  assert.equal(artifact.version,"0.4.0");
  assert.ok(artifact.trainingWorkHashes.every(value=>/^[0-9a-f]{64}$/u.test(value)));
  assert.ok(artifact.training.examplesSeen === training.length);
  assert.ok(artifact.training.finalTrainingLoss >= 0);
  assert.equal(artifact.training.provenanceCounts["synthetic-test"], training.length);
  assert.equal(artifact.training.provenanceCounts["external-corpus"], 0);
  assert.ok(engine.predict("dialogue", "—Volveré mañana —dijo Ana.").confidence > 0);
  assert.ok(engine.predict("memory", "Mara recuerda la promesa.", 0).confidence > 0);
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

test("reports abstention, selective accuracy and per-task exact-variant evaluation", () => {
  const engine = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 24, epochs: 18, seed: 20261207
  });
  const holdout = [
    example("metric-hold-es-1", "character", "Mara cambió su identidad tras la promesa.", "character-centered", "test"),
    example("metric-hold-es-2", "character", "La tormenta derribó el puente.", "event-centered", "test"),
    { ...example("metric-hold-esmx-1", "character", "Mara reconoce su miedo.", "character-centered", "test"), variant: "es-MX" }
  ];
  const raw = engine.evaluate(holdout);
  assert.equal(raw.examples, 3);
  assert.equal(raw.accepted, 3);
  assert.equal(raw.abstained, 0);
  assert.equal(raw.coverage, 1);
  assert.equal(raw.abstentionRate, 0);
  assert.equal(raw.byTask.character.examples, 3);
  assert.equal(raw.byLanguageVariant["es/es-ES"].examples, 2);
  assert.equal(raw.byLanguageVariant["es/es-MX"].examples, 1);
  const esEsKey = JSON.stringify(["character", "es", "es-ES"]);
  const esMxKey = JSON.stringify(["character", "es", "es-MX"]);
  assert.equal(raw.byTaskLanguageVariant[esEsKey].examples, 2);
  assert.equal(raw.byTaskLanguageVariant[esMxKey].examples, 1);
  const selective = engine.evaluate(holdout, { abstentionThreshold: 1 });
  assert.equal(selective.abstentionThreshold, 1);
  assert.equal(selective.accepted + selective.abstained, 3);
  assert.equal(selective.coverage + selective.abstentionRate, 1);
  assert.equal(selective.byTask.character.abstained + selective.byTask.character.accepted, 3);
  assert.throws(() => engine.evaluate(holdout, { abstentionThreshold: 1.1 }), /abstentionThreshold/u);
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

test("rejects work-level leakage between training and holdout evaluation", () => {
  const engine = NarrativeNeuralEngine.train(training, { inputSize: 128, hiddenSize: 24, epochs: 4, seed: 31 });
  const leaked = example("leaked-holdout", "character", "Mara cambió después de aquella noche.", "character-centered", "test");
  leaked.provenance.workId = training[0].provenance.workId;
  assert.throws(() => engine.evaluate([leaked]), /Fuga entre entrenamiento y evaluación/u);
  assert.ok(engine.exportArtifact().trainingWorkHashes.length > 0);
});

test("blocks MLP work leakage across canonical IDs and incomplete canonical metadata aliases",()=>{
  const canonicalTraining=training.map((row,index)=>index===0?{
    ...row,provenance:{...row.provenance,canonicalWorkId:"mlp-canonical-aurora"}
  }:row);
  const engine=NarrativeNeuralEngine.train(canonicalTraining,{
    inputSize:128,hiddenSize:24,epochs:3,seed:3203
  });
  const canonicalLeak={
    ...example("mlp-canonical-leak","character","Mara cambió tras recordar la promesa.",
      "character-centered","test"),
    provenance:{
      ...example("mlp-canonical-leak-meta","character","Mara cambió tras recordar la promesa.",
        "character-centered","test").provenance,
      sourceId:"different-catalog",workId:"different-edition",
      canonicalWorkId:"mlp-canonical-aurora"
    }
  };
  assert.throws(()=>engine.evaluate([canonicalLeak]),
    /Fuga entre entrenamiento y evaluación/u);
  const mixedMetadataLeak={
    ...example("mlp-mixed-alias-leak","character","Mara reconoció su pasado.",
      "character-centered","test"),
    provenance:{
      ...example("mlp-mixed-alias-meta","character","Mara reconoció su pasado.",
        "character-centered","test").provenance,
      sourceId:canonicalTraining[0].provenance.sourceId,
      workId:canonicalTraining[0].provenance.workId
    }
  };
  assert.throws(()=>engine.evaluate([mixedMetadataLeak]),
    /Fuga entre entrenamiento y evaluación/u);
  const sameLocalIds=[
    {...training[0],provenance:{...training[0].provenance,sourceId:"catalog-A",workId:"shared-local-id"}},
    {...training[1],provenance:{...training[1].provenance,sourceId:"catalog-B",workId:"shared-local-id"}},
    ...training.slice(2)
  ];
  const sourceScoped=NarrativeNeuralEngine.train(sameLocalIds,{
    inputSize:128,hiddenSize:24,epochs:2,seed:3204
  });
  const unrelatedCatalogTest=example("mlp-unrelated-catalog","character",
    "Mara reflexionó sobre su futuro.", "character-centered","test");
  unrelatedCatalogTest.provenance.sourceId="catalog-C";
  unrelatedCatalogTest.provenance.workId="shared-local-id";
  assert.doesNotThrow(()=>sourceScoped.evaluate([unrelatedCatalogTest]),
    "local work IDs must remain scoped by sourceId when no reviewed canonicalWorkId exists");
  const malformedCanonical={
    ...training[0],provenance:{...training[0].provenance,canonicalWorkId:" "}
  };
  assert.throws(()=>NarrativeNeuralEngine.train([
    malformedCanonical,training[1]
  ],{inputSize:128,hiddenSize:8,epochs:1}),/canonicalWorkId debe ser/u);
  const legacy={...engine.exportArtifact(),version:"0.3.0",
    architecture:"unicode-ordered-ngram-mlp-multitask-sha256-canonical-work-alias-isolation-v3"};
  assert.throws(()=>NarrativeNeuralEngine.fromArtifact(legacy),
    /checkpoint no pertenece a esta arquitectura\/version/u);
});

