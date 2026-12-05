import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { processLanguageDocument } from "../../../1/dist/index.js";
import { analyzeMultilingualContextualLexicalSenses } from "../../dist/multilingual-contextual-lexical-sense-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const CONTEXT_PATH = resolve(root, "1/data/own-language-packs/drafts/own-contextual-lexicon-6x30-v0.1.0.jsonl");
const POLYSEMY_PATH = resolve(root, "1/data/own-language-packs/drafts/own-original-lexical-polysemy-open-60-v0.1.0.jsonl");
const LANGUAGES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];
const UNSEGMENTED_LANGUAGES = new Set(["ja", "th", "zh"]);
const ATTACHED_MORPHEME_LANGUAGES = new Set(["ar", "bn", "fa", "hi", "id", "ko", "ta", "tr", "ur"]);
const WORD = /[\p{L}\p{M}\p{N}]/u;

async function loadRows(path) {
  const source = await readFile(path, "utf8");
  return source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

function hasSurface(text, form, language) {
  const normalizedText = text.normalize("NFC").toLocaleLowerCase("und");
  const normalizedForm = form.normalize("NFC").toLocaleLowerCase("und");
  let cursor = 0;
  while (cursor <= normalizedText.length - normalizedForm.length) {
    const at = normalizedText.indexOf(normalizedForm, cursor);
    if (at < 0) return false;
    const end = at + normalizedForm.length;
    const before = Array.from(normalizedText.slice(0, at)).at(-1);
    const after = Array.from(normalizedText.slice(end))[0];
    const leftBoundary = !(before && WORD.test(before));
    const rightBoundary = !(after && WORD.test(after));
    if ((leftBoundary && rightBoundary) ||
        UNSEGMENTED_LANGUAGES.has(language) ||
        (ATTACHED_MORPHEME_LANGUAGES.has(language) &&
          Array.from(normalizedForm).length >= 3 && (leftBoundary || rightBoundary))) return true;
    cursor = end;
  }
  return false;
}

function throughRuntime(language, documentId, text) {
  const runtime = processLanguageDocument({
    projectId: "runtime-30-contextual-sense-e2e",
    documentId,
    revision: 3,
    fileName: documentId + ".txt",
    bytes: new TextEncoder().encode(text),
    languageTag: language
  });
  assert.ok(runtime && (runtime.status === "complete" || runtime.status === "partial"), documentId);
  assert.equal(runtime.source.reconstructionExact, true, documentId);
  assert.equal(runtime.document.integrity.reconstructionExact, true, documentId);
  assert.equal(runtime.language.canonicalTag, language, documentId);
  assert.equal(runtime.language.detection, "not-performed", documentId);
  return {
    runtimeStatus: runtime.status,
    snapshot: {
      projectId: runtime.source.projectId,
      documentId: runtime.source.documentId,
      revision: runtime.source.revision,
      language,
      text: runtime.document.text,
      sourceFormat: "txt"
    }
  };
}

test("RUNTIME-30 canonical text feeds contextual lexical sense analysis for all 30 languages", async () => {
  const rows = await loadRows(CONTEXT_PATH);
  assert.equal(rows.length, 180);
  for (const language of LANGUAGES) {
    const row = rows.find(item =>
      item.languageCode === language &&
      hasSurface(item.exampleText, item.lemma, language)
    );
    assert.ok(row, language + ": exact or explicitly substring-scoped lemma exists in its project-authored example");
    const handoff = throughRuntime(language, "contextual-" + language, row.exampleText);
    const report = analyzeMultilingualContextualLexicalSenses({
      snapshot: handoff.snapshot,
      contextualLexiconDrafts: [row]
    });
    assert.equal(report.language, language);
    assert.equal(report.productionEligible, false);
    assert.equal(report.counts.lexicalSenseOccurrences, 1, language);
    const candidate = report.lexicalSenseCandidates[0];
    assert.equal(candidate.sourceEntryId, row.entryId);
    assert.equal(candidate.lemma, row.lemma);
    assert.equal(handoff.snapshot.text.slice(candidate.evidence.start, candidate.evidence.end), candidate.evidence.excerpt);
    const before = Array.from(handoff.snapshot.text.slice(0, candidate.evidence.start)).at(-1);
    const after = Array.from(handoff.snapshot.text.slice(candidate.evidence.end))[0];
    const wholeToken = !(before && WORD.test(before)) && !(after && WORD.test(after));
    assert.equal(candidate.boundaryStatus,
      wholeToken ? "whole-token-boundary-observed" : "unsegmented-substring-context-required",
      language);
    assert.equal(candidate.reviewStatus, "pending-independent-native-review");
    assert.ok(report.humanReviewQueue.length >= 1);
  }
});

test("RUNTIME-30 feeds both contextual polysemy senses for all 30 languages with review-only preference", async () => {
  const rows = await loadRows(POLYSEMY_PATH);
  assert.equal(rows.length, 60);
  for (const language of LANGUAGES) {
    const pair = rows.filter(item => item.languageCode === language);
    assert.equal(pair.length, 2, language);
    for (const row of pair) {
      const handoff = throughRuntime(language, "polysemy-" + row.entryId, row.sentence);
      const report = analyzeMultilingualContextualLexicalSenses({
        snapshot: handoff.snapshot,
        polysemyDrafts: pair
      });
      assert.equal(report.language, language);
      assert.equal(report.productionEligible, false);
      assert.equal(report.polysemyGroups.length, 1, row.entryId);
      const group = report.polysemyGroups[0];
      assert.equal(group.candidates.length, 2, row.entryId);
      assert.equal(group.preferredSenseId, row.senseId, row.entryId);
      assert.equal(group.selectionStatus, "unique-contextual-preference-candidate");
      assert.equal(group.status, "candidate-only-not-confirmed");
      assert.ok(group.candidates.every(candidate =>
        handoff.snapshot.text.slice(candidate.evidence.start, candidate.evidence.end) === candidate.evidence.excerpt
      ), row.entryId);
      assert.equal(report.humanReviewQueue[0].requiredReviewers, 2);
      assert.equal(report.humanReviewQueue[0].admittedToProduct, false);
    }
  }
});
