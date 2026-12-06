import test from "node:test";
import assert from "node:assert/strict";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

const tasks = {
  character: ["PER", "LOC"],
  memory: ["first-mention", "recurring-mention"],
  event: ["annotated-realis-event", "entity-span-not-annotated-as-event"],
  dialogue: ["speaker-a", "speaker-b"],
  reference: ["entity-a", "entity-b"],
  temporal: ["earlier-textual-mention", "later-textual-mention"],
  causal: ["explicit-causal-cue", "no-explicit-causal-cue"],
  coherence: ["relation-a", "relation-b"]
};
function trainedEngine() {
  const examples = [];
  for (const [task, labels] of Object.entries(tasks)) {
    for (let i = 0; i < labels.length; i += 1) examples.push({
      id: task + ":" + i, task, text: "Narrative evidence sample " + task + " " + i,
      label: labels[i], language: "en", variant: "en",
      provenance: {
        origin: "synthetic-test", sourceId: "fixture-neural-v1", workId: "fixture-story",
        release: "1.0.0", licenseId: "test-only", rightsVerified: false,
        purpose: "training", split: "train"
      }
    });
  }
  return NarrativeNeuralEngine.train(examples, {
    inputSize: 128, hiddenSize: 16, epochs: 2, learningRate: 0.03, seed: 42
  });
}
function snapshot(language, text) {
  return { projectId: "neural-integration", documentId: "story-1", revision: 1, language, variantTag: language === "en" ? "en" : "es-ES", text, sourceFormat: "txt" };
}

test("routes all eight neural heads into document comprehension as unconfirmed candidate evidence", () => {
  const text = 'Mara said: “I will return because it is safe.” Later, she left.';
  const start = text.indexOf("Mara");
  const report = understandMultilingualDocument(snapshot("en", text), {
    neuralEngine: trainedEngine(),
    entityMentions: [{
      entityId: "character-mara", entityKind: "PER", status: "supported",
      annotationOrigin: "synthetic-test",
      evidence: {
        projectId: "neural-integration", documentId: "story-1", revision: 1,
        start, end: start + 4, excerpt: "Mara"
      }
    }]
  });
  assert.equal(report.neuralEvidence?.modelVersion, "0.2.0");
  assert.equal(report.neuralEvidence?.languageSupported, true);
  assert.equal(report.neuralEvidence?.variantSupported, true);
  assert.equal(report.neuralEvidence?.productionEligible, false);
  assert.ok(report.neuralEvidence && report.neuralEvidence.candidateCount >= 8);
  const seen = new Set(report.neuralEvidence.results.map(x => x.task));
  for (const task of Object.keys(tasks)) assert.ok(seen.has(task), task);
  assert.ok(report.neuralEvidence.results.every(x =>
    x.status === "candidate" || x.status === "insufficient-evidence"));
  assert.equal(report.counts.neuralEvidenceCandidates, report.neuralEvidence.candidateCount);
  assert.ok(report.limitations.some(x => x.includes("no confirman")));
});

test("does not apply an English-only checkpoint to non-English document text", () => {
  const report = understandMultilingualDocument(snapshot("es", "Ana dijo: “Volveré mañana”. Después salió."), {
    neuralEngine: trainedEngine()
  });
  assert.equal(report.neuralEvidence?.candidateCount, 0);
  assert.equal(report.neuralEvidence?.languageSupported, false);
  assert.equal(report.neuralEvidence?.variantSupported, false);
  assert.equal(report.neuralEvidence?.modelVersion, "0.2.0");
  assert.ok(report.limitations.some(x => x.includes("idioma base y el tag exacto de variante")));
});
