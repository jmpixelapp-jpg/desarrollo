import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeMultilingualContextualLexicalSenses } from "../dist/multilingual-contextual-lexical-sense-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CONTEXT_PATH = "1/data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl";
const POLYSEMY_PATH = "1/data/own-language-packs/drafts/own-original-lexical-polysemy-open-60-v0.1.0.jsonl";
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
    projectId: "area-3-contextual-sense-tests",
    documentId,
    revision: 5,
    language,
    text,
    sourceFormat: "txt"
  };
}

function assertEvidence(text, evidence, name) {
  assert.equal(text.slice(evidence.start, evidence.end), evidence.excerpt, name);
}

function hasExactSurface(text, surface, language) {
  const normalizedText = text.normalize("NFC").toLocaleLowerCase("und");
  const normalizedSurface = surface.normalize("NFC").toLocaleLowerCase("und");
  if (["ar", "bn", "fa", "hi", "id", "ja", "ko", "ta", "th", "tr", "ur", "zh"].includes(language)) return normalizedText.includes(normalizedSurface);
  let cursor = 0;
  while (cursor <= normalizedText.length - normalizedSurface.length) {
    const at = normalizedText.indexOf(normalizedSurface, cursor);
    if (at < 0) return false;
    const before = Array.from(normalizedText.slice(0, at)).at(-1);
    const after = Array.from(normalizedText.slice(at + normalizedSurface.length))[0];
    const isWord = value => value !== undefined && /[\p{L}\p{M}\p{N}]/u.test(value);
    if (!isWord(before) && !isWord(after)) return true;
    cursor = at + normalizedSurface.length;
  }
  return false;
}

test("the contextual lexicon contains 180 project-authored drafts, six in each of the 30 languages", async () => {
  const rows = await loadRows(CONTEXT_PATH);
  assert.equal(rows.length, 180);
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...LANGUAGES].sort());
  for (const language of LANGUAGES) {
    const local = rows.filter(row => row.languageCode === language);
    assert.equal(local.length, 6, language);
    assert.ok(local.every(row => row.review.nativeSpeakerStatus === "pending"), language);
    assert.ok(local.every(row => row.review.goldStatus === "not-gold"), language);
    assert.ok(local.every(row => row.packageIntegration === false), language);
  }
});

test("finds exact lemma occurrences and compares contextual examples for every language", async () => {
  const rows = await loadRows(CONTEXT_PATH);
  for (const language of LANGUAGES) {
    const row = rows.find(item =>
      item.languageCode === language &&
      hasExactSurface(item.exampleText, item.lemma, language)
    );
    assert.ok(row, language + ": at least one explicit lemma surface appears in its own example");
    const report = analyzeMultilingualContextualLexicalSenses({
      snapshot: snapshot(language, row.exampleText, "contextual-lexicon-" + language),
      contextualLexiconDrafts: [row]
    });
    assert.equal(report.language, language);
    assert.equal(report.productionEligible, false);
    assert.equal(report.counts.contextualLexiconDrafts, 1);
    assert.equal(report.lexicalSenseCandidates.length, 1, language);
    const candidate = report.lexicalSenseCandidates[0];
    assert.equal(candidate.lemma, row.lemma);
    assert.equal(candidate.status, "candidate", language + ": exact source example supplies contextual overlap");
    assert.ok(candidate.exampleContextMatchCount > 0, language);
    assert.ok(candidate.boundaryStatus === "whole-token-boundary-observed" ||
      candidate.boundaryStatus === "unsegmented-substring-context-required", language);
    if (language === "ko") {
      assert.equal(candidate.boundaryStatus, "unsegmented-substring-context-required",
        "Korean particles remain attached and must not be labelled whole-token boundaries");
    }
    assertEvidence(row.exampleText, candidate.evidence, language + ": lemma");
    assertEvidence(row.exampleText, candidate.contextEvidence, language + ": sentence context");
    assert.equal(report.humanReviewQueue[0].requiredReviewers, 2);
    assert.equal(report.humanReviewQueue[0].requiresDistinctReviewers, true);
    assert.equal(report.humanReviewQueue[0].requiresAdjudicatorOnDisagreement, true);
    assert.equal(report.humanReviewQueue[0].goldStatus, "not-gold");
    assert.equal(report.humanReviewQueue[0].admittedToProduct, false);
  }
});

test("retains both competing senses and proposes the contextually matching candidate in all 30 languages", async () => {
  const rows = await loadRows(POLYSEMY_PATH);
  assert.equal(rows.length, 60);
  for (const language of LANGUAGES) {
    const pair = rows.filter(item => item.languageCode === language);
    assert.equal(pair.length, 2, language);
    for (const row of pair) {
      const report = analyzeMultilingualContextualLexicalSenses({
        snapshot: snapshot(language, row.sentence, "polysemy-" + row.entryId),
        polysemyDrafts: pair
      });
      assert.equal(report.language, language);
      assert.equal(report.productionEligible, false);
      assert.equal(report.polysemyGroups.length, 1, row.entryId);
      const group = report.polysemyGroups[0];
      assert.equal(group.candidates.length, 2, row.entryId + ": both senses stay visible");
      assert.equal(group.preferredSenseId, row.senseId, row.entryId + ": exact own example gives a candidate preference");
      assert.equal(group.selectionStatus, "unique-contextual-preference-candidate", row.entryId);
      assert.equal(group.status, "candidate-only-not-confirmed");
      assert.ok(group.candidates.some(candidate => candidate.senseId !== row.senseId &&
        candidate.status === "ambiguous"), row.entryId + ": competing sense is retained, not discarded");
      for (const candidate of group.candidates) {
        assertEvidence(row.sentence, candidate.evidence, row.entryId + ": form evidence");
        assertEvidence(row.sentence, candidate.contextEvidence, row.entryId + ": context evidence");
      }
      assert.equal(report.humanReviewQueue.length, 1);
      assert.equal(report.humanReviewQueue[0].phenomenon, "contextual-polysemy");
    }
  }
});

test("retains ambiguity when one sentence contains discriminative context for two competing senses", async () => {
  const rows = await loadRows(POLYSEMY_PATH);
  const pair = rows.filter(item => item.languageCode === "en");
  const target = "Mira opened the side door before dawn and opened the meeting with a brief welcome.";
  const report = analyzeMultilingualContextualLexicalSenses({
    snapshot: snapshot("en", target, "polysemy-competing-context"),
    polysemyDrafts: pair
  });
  assert.equal(report.polysemyGroups.length, 2);
  for (const group of report.polysemyGroups) {
    assert.equal(group.selectionStatus, "ambiguous-contextual-sense");
    assert.equal(group.preferredSenseId, null);
    assert.deepEqual(group.candidates.map(item => item.senseId).sort(),
      ["institutional-commencement", "physical-opening"]);
    assert.ok(group.candidates.every(item => item.status === "ambiguous"));
    assert.ok(group.candidates.every(item => item.normalizedContextScore === 1));
  }
});

test("abstains instead of guessing when the context lacks discriminative evidence", async () => {
  const rows = await loadRows(POLYSEMY_PATH);
  const pair = rows.filter(item => item.languageCode === "en");
  const report = analyzeMultilingualContextualLexicalSenses({
    snapshot: snapshot("en", "Mira opened it.", "polysemy-insufficient-context"),
    polysemyDrafts: pair
  });
  assert.equal(report.polysemyGroups.length, 1);
  assert.equal(report.polysemyGroups[0].selectionStatus, "insufficient-context-evidence");
  assert.equal(report.polysemyGroups[0].preferredSenseId, null);
  assert.ok(report.polysemyGroups[0].candidates.every(item => item.status === "insufficient-evidence"));
});

test("rejects an external, reviewed or gold-promoted resource", async () => {
  const rows = await loadRows(CONTEXT_PATH);
  const row = rows.find(item => item.languageCode === "es");
  const text = row.exampleText;
  const wrongProvenance = { ...row, sourcePolicy: "third-party-corpus" };
  assert.throws(() => analyzeMultilingualContextualLexicalSenses({
    snapshot: snapshot("es", text, "wrong-provenance"),
    contextualLexiconDrafts: [wrongProvenance]
  }), /inválido|idioma|producto/u);
  const reviewed = { ...row, review: { ...row.review, nativeSpeakerStatus: "accepted" } };
  assert.throws(() => analyzeMultilingualContextualLexicalSenses({
    snapshot: snapshot("es", text, "reviewed-resource"),
    contextualLexiconDrafts: [reviewed]
  }), /inválido|idioma|producto/u);
  const gold = { ...row, review: { ...row.review, goldStatus: "gold" } };
  assert.throws(() => analyzeMultilingualContextualLexicalSenses({
    snapshot: snapshot("es", text, "gold-resource"),
    contextualLexiconDrafts: [gold]
  }), /inválido|idioma|producto/u);
});

test("does not declare reviewed idiom coverage from contextual meanings alone", async () => {
  const rows = await loadRows(CONTEXT_PATH);
  const row = rows.find(item => item.languageCode === "en" &&
    item.exampleText.normalize("NFC").includes(item.lemma.normalize("NFC")));
  const report = analyzeMultilingualContextualLexicalSenses({
    snapshot: snapshot("en", row.exampleText, "idiom-coverage"),
    contextualLexiconDrafts: [row]
  });
  assert.equal(report.idiomaticExpressionCoverage, "no-reviewed-idiom-inventory");
});
