import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeMultilingualComprehensionCandidates } from "../dist/multilingual-comprehension-candidate-pipeline.js";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";
import { NarrativeNeuralEngine } from "../dist/narrative-neural-engine.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const SOURCES = {
  morphosyntax: "1/data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl",
  pragmatics: "1/data/own-language-packs/drafts/own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl",
  figurative: "1/data/own-language-packs/drafts/own-original-simile-metaphor-60-v0.1.0.jsonl",
  contextual: "1/data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl",
  polysemy: "1/data/own-language-packs/drafts/own-original-lexical-polysemy-open-60-v0.1.0.jsonl",
  relations: "1/data/own-language-packs/drafts/own-original-lexical-near-synonymy-60-v0.1.0.jsonl"
};

async function load(path) {
  const source = await readFile(resolve(root, path), "utf8");
  return source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

function snapshot(text, id = "unified-document") {
  return {
    projectId: "area-3-unified-comprehension-tests",
    documentId: id,
    revision: 9,
    language: "en",
    text,
    sourceFormat: "txt"
  };
}

test("one document runs through all four candidate modules and aggregates review tasks", async () => {
  const [morphRows, speechRows, figureRows, contextualRows, polysemyRows, relationRows] =
    await Promise.all(Object.values(SOURCES).map(load));

  const morph = morphRows.find(row => row.entryId === "own-ms-en-001");
  const speech = speechRows.find(row => row.entryId === "own-20261202-pragmatics-acceptance-commitment-en-001");
  const figure = figureRows.find(row => row.entryId === "own-20261202-simile-en-001");
  const contextual = contextualRows.find(row => row.entryId === "en-compass-004");
  const polysemy = polysemyRows.filter(row => row.languageCode === "en");
  const relation = relationRows.find(row => row.entryId === "own-20261202-near-synonym-journey_commencement-en");

  for (const draft of [morph, speech, figure, contextual, ...polysemy, relation]) {
    assert.ok(draft, "all chosen original English drafts exist");
    assert.equal(draft.review.nativeSpeakerStatus, "pending");
    assert.equal(draft.review.goldStatus, "not-gold");
    assert.equal(draft.packageIntegration, false);
  }

  const text = [
    "The books are on the table.",
    "She replied: Yes, I can unlock the archive room now.",
    "The silence lingered like fresh snow.",
    contextual.exampleText,
    "Mira opened the side door before dawn and opened the meeting with a brief welcome.",
    ...relation.exampleVariants.map(item => item.sentence)
  ].join("\n");

  const report = analyzeMultilingualComprehensionCandidates({
    snapshot: snapshot(text),
    morphosyntaxDrafts: [morph],
    pragmaticFigurativeDrafts: [speech, figure],
    contextualLexiconDrafts: [contextual],
    polysemyDrafts: polysemy,
    lexicalRelationDrafts: [relation]
  });

  assert.equal(report.productionEligible, false);
  assert.equal(report.pipelineStatus, "all-candidate-modules-executed");
  assert.equal(report.moduleCoverage.executedModuleCount, 4);
  assert.equal(report.moduleCoverage.availableModuleCount, 4);
  assert.equal(report.semanticResolutionStatus, "candidate-evidence-only-not-confirmed");
  assert.equal(report.humanValidationStatus, "not-performed");
  assert.equal(report.idiomaticExpressionCoverage, "no-reviewed-idiom-inventory");

  assert.ok(report.morphosyntax.counts.morphologyCandidates > 0);
  assert.ok(report.pragmaticFigurative.pragmaticCandidates.length > 0);
  assert.ok(report.pragmaticFigurative.figurativeCandidates.length > 0);
  assert.ok(report.contextualLexicalSenses.lexicalSenseCandidates.length > 0);
  assert.ok(report.contextualLexicalSenses.polysemyGroups.length > 0);
  assert.ok(report.lexicalRelations.candidates.length > 0);

  assert.ok(report.humanReviewQueue.totalTaskCount > 0);
  assert.ok(report.humanReviewQueue.morphosyntax.length > 0);
  assert.ok(report.humanReviewQueue.pragmaticFigurative.length > 0);
  assert.ok(report.humanReviewQueue.contextualLexicalSenses.length > 0);
  assert.ok(report.humanReviewQueue.lexicalRelations.length > 0);

  const allTasks = [
    ...report.humanReviewQueue.morphosyntax,
    ...report.humanReviewQueue.pragmaticFigurative,
    ...report.humanReviewQueue.contextualLexicalSenses,
    ...report.humanReviewQueue.lexicalRelations
  ];
  assert.ok(allTasks.every(task =>
    task.requiredReviewers === 2 &&
    task.requiresDistinctReviewers === true &&
    task.requiresAdjudicatorOnDisagreement === true &&
    task.goldStatus === "not-gold" &&
    task.admittedToProduct === false
  ));
});

test("partial input explicitly reports skipped analyzers without inferring that phenomena are absent", async () => {
  const morphRows = await load(SOURCES.morphosyntax);
  const morph = morphRows.find(row => row.entryId === "own-ms-en-001");
  const report = analyzeMultilingualComprehensionCandidates({
    snapshot: snapshot("The books are on the table.", "partial-document"),
    morphosyntaxDrafts: [morph]
  });
  assert.equal(report.pipelineStatus, "partial-candidate-modules-executed");
  assert.equal(report.moduleCoverage.executedModuleCount, 1);
  assert.equal(report.moduleCoverage.morphosyntax, "executed");
  assert.equal(report.moduleCoverage.pragmaticFigurative, "skipped-no-source-drafts");
  assert.equal(report.moduleCoverage.contextualLexicalSenses, "skipped-no-source-drafts");
  assert.equal(report.moduleCoverage.lexicalRelations, "skipped-no-source-drafts");
  assert.equal(report.pragmaticFigurative, null);
  assert.equal(report.contextualLexicalSenses, null);
  assert.equal(report.lexicalRelations, null);
});

test("rejects missing source families and snapshots outside the 30-language catalog", () => {
  assert.throws(() => analyzeMultilingualComprehensionCandidates({
    snapshot: snapshot("Text.")
  }), /al menos una familia/u);
  assert.throws(() => analyzeMultilingualComprehensionCandidates({
    snapshot: { ...snapshot("Text."), language: "und" },
    morphosyntaxDrafts: [{}]
  }), /30 idiomas/u);
});

test("reuses only a base understanding report bound to the exact snapshot",async()=>{
 const rows=await load(SOURCES.morphosyntax);
 const morph=rows.find(row=>row.entryId==="own-ms-en-001");
 const s=snapshot("The books are on the table.","base-reuse");
 const base=understandMultilingualDocument(s);
 const report=analyzeMultilingualComprehensionCandidates({snapshot:s,baseUnderstanding:base,morphosyntaxDrafts:[morph]});
 assert.equal(report.baseUnderstanding,base);
 const stale=understandMultilingualDocument({...s,revision:s.revision+1});
 assert.throws(()=>analyzeMultilingualComprehensionCandidates({snapshot:s,baseUnderstanding:stale,morphosyntaxDrafts:[morph]}),/no corresponde/u);
});

test("rejects reused base analysis when source format or UTF-16 text length differs",async()=>{
 const rows=await load(SOURCES.morphosyntax);
 const morph=rows.find(row=>row.entryId==="own-ms-en-001");
 const s=snapshot("The books are on the table.","base-format");
 const base=understandMultilingualDocument(s);
 assert.throws(()=>analyzeMultilingualComprehensionCandidates({snapshot:{...s,sourceFormat:"md"},baseUnderstanding:base,morphosyntaxDrafts:[morph]}),/no corresponde/u);
 assert.throws(()=>analyzeMultilingualComprehensionCandidates({snapshot:{...s,text:s.text+"!"},baseUnderstanding:base,morphosyntaxDrafts:[morph]}),/no corresponde/u);
});

test("preserves a validated regional locale without claiming variant-specific linguistic rules", async () => {
  const morphRows = await load(SOURCES.morphosyntax);
  const morph = morphRows.find(row => row.entryId === "own-ms-en-001");
  const report = analyzeMultilingualComprehensionCandidates({
    snapshot: snapshot("The books are on the table.", "regional-locale"),
    localeTag: "en-GB",
    morphosyntaxDrafts: [morph]
  });
  assert.equal(report.variantTag, "en-GB");
  assert.equal(report.localeContext.status, "valid");
  assert.equal(report.localeContext.locale.canonicalTag, "en-GB");
  assert.equal(report.variantSpecificRulesApplied, false);
  assert.equal(report.productionEligible, false);
});

test("rejects malformed, unsupported and base-language-mismatched locale tags", async () => {
  const morphRows = await load(SOURCES.morphosyntax);
  const morph = morphRows.find(row => row.entryId === "own-ms-en-001");
  for (const localeTag of ["en-XX", "fr-CA", "en-u-ca-gregory", "en-"]) {
    assert.throws(() => analyzeMultilingualComprehensionCandidates({
      snapshot: snapshot("The books are on the table.", "invalid-locale-" + localeTag),
      localeTag,
      morphosyntaxDrafts: [morph]
    }), /localeTag/u);
  }
});


test("rejects reused base analysis when different text has the same UTF-16 length", async () => {
  const rows = await load(SOURCES.morphosyntax);
  const morph = rows.find(row => row.entryId === "own-ms-en-001");
  const original = snapshot("The books are on the table.", "base-same-length");
  const base = understandMultilingualDocument(original);
  const altered = { ...original, text: "The books are in the table." };
  assert.equal(altered.text.length, original.text.length);
  assert.throws(() => analyzeMultilingualComprehensionCandidates({
    snapshot: altered,
    baseUnderstanding: base,
    morphosyntaxDrafts: [morph]
  }), /no corresponde/u);
});


test("neural model scores narrative sentence units inside COMPRENSIÓN-30 without confirming facts", async () => {
  const morphRows = await load(SOURCES.morphosyntax);
  const morph = morphRows.find(row => row.entryId === "own-ms-en-001");
  const provenance = {
    origin: "synthetic-test", sourceId: "pipeline-neural-fixture", workId: "pipeline-neural-work", release: "1",
    licenseId: "project-fixture", rightsVerified: true, purpose: "training", split: "train"
  };
  const tasks = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
  const training = tasks.flatMap(task => [
    { id: task + "-a", task, text: "Mira remembers the promise and explains why the event happened.", label: "positive", language: "en", variant: "en-US", provenance },
    { id: task + "-b", task, text: "A stranger arrives without any previous context or connection.", label: "negative", language: "en", variant: "en-US", provenance }
  ]);
  const model = NarrativeNeuralEngine.train(training, {
    inputSize: 128, hiddenSize: 16, epochs: 2, seed: 30, requireAllTasks: true
  });
  const report = analyzeMultilingualComprehensionCandidates({
    snapshot: snapshot("Mira remembers the promise. The stranger arrives.", "neural-integration"),
    morphosyntaxDrafts: [morph],
    neuralModel: model,
    neuralTasks: ["character", "memory", "causal"]
  });
  assert.ok(report.neuralEvidenceScores);
  assert.equal(report.neuralEvidenceScores.status, "advisory-hypotheses-not-confirmed");
  assert.equal(report.neuralEvidenceScores.scoredUnitCount, report.baseUnderstanding.sentenceUnits.units.length);
  assert.equal(report.neuralEvidenceScores.predictions.length, report.neuralEvidenceScores.scoredUnitCount * 3);
  assert.ok(report.neuralEvidenceScores.predictions.every(item => item.prediction.modelVersion === "0.1.0"));
  assert.equal(report.productionEligible, false);
  assert.equal(report.semanticResolutionStatus, "candidate-evidence-only-not-confirmed");
});
