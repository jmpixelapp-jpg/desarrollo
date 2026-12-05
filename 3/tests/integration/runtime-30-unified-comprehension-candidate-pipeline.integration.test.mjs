import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { processLanguageDocument } from "../../../1/dist/index.js";
import { analyzeMultilingualComprehensionCandidates } from "../../dist/multilingual-comprehension-candidate-pipeline.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const FILES = {
  morphosyntax: "1/data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl",
  speech: "1/data/own-language-packs/drafts/own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl",
  figures: "1/data/own-language-packs/drafts/own-original-simile-metaphor-60-v0.1.0.jsonl",
  contextual: "1/data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl",
  polysemy: "1/data/own-language-packs/drafts/own-original-lexical-polysemy-open-60-v0.1.0.jsonl",
  relations: "1/data/own-language-packs/drafts/own-original-lexical-near-synonymy-60-v0.1.0.jsonl"
};

async function load(path) {
  const source = await readFile(resolve(root, path), "utf8");
  return source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

test("RUNTIME-30 sends one canonical English document through the unified four-module comprehension pipeline", async () => {
  const [
    morphRows, speechRows, figureRows, contextualRows, polysemyRows, relationRows
  ] = await Promise.all(Object.values(FILES).map(load));

  const morph = morphRows.find(row => row.entryId === "own-ms-en-001");
  const speech = speechRows.find(row => row.entryId === "own-20261202-pragmatics-acceptance-commitment-en-001");
  const figure = figureRows.find(row => row.entryId === "own-20261202-simile-en-001");
  const contextual = contextualRows.find(row => row.entryId === "en-compass-004");
  const polysemy = polysemyRows.filter(row => row.languageCode === "en");
  const relation = relationRows.find(row => row.entryId === "own-20261202-near-synonym-journey_commencement-en");
  assert.ok([morph, speech, figure, contextual, relation].every(Boolean));
  assert.equal(polysemy.length, 2);

  for (const draft of [morph, speech, figure, contextual, ...polysemy, relation]) {
    assert.equal(draft.review.nativeSpeakerStatus, "pending", draft.entryId);
    assert.equal(draft.review.goldStatus, "not-gold", draft.entryId);
    assert.equal(draft.packageIntegration, false, draft.entryId);
  }

  const text = [
    "The books are on the table.",
    "She replied: Yes, I can unlock the archive room now.",
    "The silence lingered like fresh snow.",
    contextual.exampleText,
    "Mira opened the side door before dawn and opened the meeting with a brief welcome.",
    ...relation.exampleVariants.map(item => item.sentence)
  ].join("\n");

  const runtime = processLanguageDocument({
    projectId: "runtime-30-unified-comprehension-integration",
    documentId: "english-four-module-document",
    revision: 12,
    fileName: "unified-comprehension.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en"
  });
  assert.ok(runtime && (runtime.status === "complete" || runtime.status === "partial"));
  assert.equal(runtime.source.reconstructionExact, true);
  assert.equal(runtime.document.integrity.reconstructionExact, true);
  assert.equal(runtime.document.text, text);
  assert.equal(runtime.language.canonicalTag, "en");

  const report = analyzeMultilingualComprehensionCandidates({
    snapshot: {
      projectId: runtime.source.projectId,
      documentId: runtime.source.documentId,
      revision: runtime.source.revision,
      language: "en",
      text: runtime.document.text,
      sourceFormat: "txt"
    },
    morphosyntaxDrafts: [morph],
    pragmaticFigurativeDrafts: [speech, figure],
    contextualLexiconDrafts: [contextual],
    polysemyDrafts: polysemy,
    lexicalRelationDrafts: [relation]
  });

  assert.equal(report.pipelineStatus, "all-candidate-modules-executed");
  assert.equal(report.moduleCoverage.executedModuleCount, 4);
  assert.equal(report.productionEligible, false);
  assert.equal(report.semanticResolutionStatus, "candidate-evidence-only-not-confirmed");
  assert.equal(report.humanValidationStatus, "not-performed");
  assert.equal(report.idiomaticExpressionCoverage, "no-reviewed-idiom-inventory");
  assert.ok(report.candidateCounts.morphologyForms > 0);
  assert.ok(report.candidateCounts.pragmaticReadings > 0);
  assert.ok(report.candidateCounts.figurativeReadings > 0);
  assert.ok(report.candidateCounts.contextualLexicalSenses > 0);
  assert.ok(report.candidateCounts.polysemyGroups > 0);
  assert.ok(report.candidateCounts.lexicalSemanticRelations > 0);
  assert.ok(report.humanReviewQueue.totalTaskCount > 0);

  const tasks = [
    ...report.humanReviewQueue.morphosyntax,
    ...report.humanReviewQueue.pragmaticFigurative,
    ...report.humanReviewQueue.contextualLexicalSenses,
    ...report.humanReviewQueue.lexicalRelations
  ];
  assert.ok(tasks.every(task =>
    task.requiredReviewers === 2 &&
    task.requiresDistinctReviewers === true &&
    task.requiresAdjudicatorOnDisagreement === true &&
    task.goldStatus === "not-gold" &&
    task.admittedToProduct === false
  ));
});
