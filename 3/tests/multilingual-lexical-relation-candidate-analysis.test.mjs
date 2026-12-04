import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeMultilingualLexicalRelationCandidates } from "../dist/multilingual-lexical-relation-candidate-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const NEAR_PATH = "1/data/own-language-packs/drafts/own-original-lexical-near-synonymy-60-v0.1.0.jsonl";
const ANTONYM_PATH = "1/data/own-language-packs/drafts/own-original-lexical-antonymy-converse-60-v0.1.0.jsonl";
const LANGUAGES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

async function loadRows(path) {
  const source = await readFile(resolve(root, path), "utf8");
  return source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

function snapshot(language, text, documentId) {
  return {
    projectId: "area-3-lexical-relation-tests",
    documentId,
    revision: 2,
    language,
    text,
    sourceFormat: "txt"
  };
}

function assertEvidence(text, evidence, label) {
  assert.equal(text.slice(evidence.start, evidence.end), evidence.excerpt, label);
}

test("contains 60 near-synonym and 60 antonym/converse drafts across all 30 languages", async () => {
  const near = await loadRows(NEAR_PATH);
  const antonyms = await loadRows(ANTONYM_PATH);
  assert.equal(near.length, 60);
  assert.equal(antonyms.length, 60);
  for (const source of [near, antonyms]) {
    assert.deepEqual([...new Set(source.map(row => row.languageCode))].sort(), [...LANGUAGES].sort());
    for (const language of LANGUAGES) {
      const local = source.filter(row => row.languageCode === language);
      assert.equal(local.length, 2, language);
      assert.ok(local.every(row => row.review.nativeSpeakerStatus === "pending"), language);
      assert.ok(local.every(row => row.review.goldStatus === "not-gold"), language);
      assert.ok(local.every(row => row.packageIntegration === false), language);
    }
  }
});

test("detects context-dependent near-synonym pairs in each target language without claiming interchangeability", async () => {
  const rows = await loadRows(NEAR_PATH);
  for (const language of LANGUAGES) {
    const local = rows.filter(row => row.languageCode === language);
    assert.equal(local.length, 2, language);
    for (const row of local) {
      const target = row.exampleVariants.map(variant => variant.sentence).join(" ");
      const report = analyzeMultilingualLexicalRelationCandidates({
        snapshot: snapshot(language, target, row.entryId),
        drafts: [row]
      });
      assert.equal(report.language, language);
      assert.equal(report.productionEligible, false);
      assert.equal(report.counts.nearSynonymDrafts, 1);
      assert.equal(report.candidates.length, 1, row.entryId);
      const candidate = report.candidates[0];
      assert.equal(candidate.relation, "contextual-near-synonymy");
      assert.equal(candidate.status, "relation-candidate-needs-contextual-review");
      assert.equal(candidate.expressions.length, 2);
      assert.ok(candidate.expressions.every(expression => expression.evidence.length > 0), row.entryId);
      for (const expression of candidate.expressions) {
        for (const evidence of expression.evidence) assertEvidence(target, evidence, row.entryId);
        for (const evidence of expression.sentenceContexts) assertEvidence(target, evidence, row.entryId);
      }
      assert.ok(candidate.nuanceNote);
      assert.ok(candidate.interpretationNote.includes("no como identidad absoluta"));
      assert.equal(report.humanReviewQueue[0].requiredReviewers, 2);
      assert.equal(report.humanReviewQueue[0].requiresDistinctReviewers, true);
      assert.equal(report.humanReviewQueue[0].requiresAdjudicatorOnDisagreement, true);
      assert.equal(report.humanReviewQueue[0].goldStatus, "not-gold");
      assert.equal(report.humanReviewQueue[0].admittedToProduct, false);
    }
  }
});

test("detects gradable and converse relations in each target language with both expression spans", async () => {
  const rows = await loadRows(ANTONYM_PATH);
  for (const language of LANGUAGES) {
    const local = rows.filter(row => row.languageCode === language);
    assert.equal(local.length, 2, language);
    for (const row of local) {
      const report = analyzeMultilingualLexicalRelationCandidates({
        snapshot: snapshot(language, row.sentence, row.entryId),
        drafts: [row]
      });
      assert.equal(report.language, language);
      assert.equal(report.productionEligible, false);
      assert.equal(report.counts.antonymyDrafts, 1);
      assert.equal(report.candidates.length, 1, row.entryId);
      const candidate = report.candidates[0];
      assert.equal(candidate.relation,
        row.sampleKind === "gradable-antonym-pair" ? "gradable-antonymy" : "converse-relation");
      assert.equal(candidate.expressions.length, 2);
      assert.ok(candidate.expressions.every(item => item.evidence.length > 0), row.entryId);
      for (const expression of candidate.expressions) {
        for (const evidence of expression.evidence) assertEvidence(row.sentence, evidence, row.entryId);
        for (const evidence of expression.sentenceContexts) assertEvidence(row.sentence, evidence, row.entryId);
      }
      assert.equal(report.humanReviewQueue.length, 1);
      assert.equal(report.humanReviewQueue[0].phenomenon, candidate.relation);
    }
  }
});

test("does not emit a semantic relation when only one member appears in the target document", async () => {
  const rows = await loadRows(NEAR_PATH);
  const row = rows.find(item => item.languageCode === "en");
  const target = row.exampleVariants[0].sentence;
  const report = analyzeMultilingualLexicalRelationCandidates({
    snapshot: snapshot("en", target, "missing-relation-member"),
    drafts: [row]
  });
  assert.equal(report.candidates.length, 0);
  assert.equal(report.counts.missingPairExpressions, 1);
  assert.equal(report.humanReviewQueue.length, 0);
});

test("rejects external, reviewed or gold-promoted lexical relation drafts", async () => {
  const rows = await loadRows(NEAR_PATH);
  const row = rows.find(item => item.languageCode === "es");
  const target = row.exampleVariants.map(variant => variant.sentence).join(" ");
  const invalid = [
    { ...row, sourcePolicy: "third-party-corpus" },
    { ...row, review: { ...row.review, nativeSpeakerStatus: "accepted" } },
    { ...row, review: { ...row.review, goldStatus: "gold" } }
  ];
  for (const draft of invalid) {
    assert.throws(() => analyzeMultilingualLexicalRelationCandidates({
      snapshot: snapshot("es", target, "rejected-draft"),
      drafts: [draft]
    }), /inválido|elegible/u);
  }
});
