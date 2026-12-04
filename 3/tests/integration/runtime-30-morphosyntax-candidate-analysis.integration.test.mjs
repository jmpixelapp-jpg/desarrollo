import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { processLanguageDocument } from "../../../1/dist/index.js";
import { analyzeMultilingualMorphosyntaxCandidates } from "../../dist/multilingual-morphosyntax-candidate-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const sourcePath = resolve(root, "1/data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl");
const LANGUAGES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

async function loadRows() {
  const source = await readFile(sourcePath, "utf8");
  return source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

function runRuntime(language, documentId, text) {
  return processLanguageDocument({
    projectId: "runtime-30-comprehension-e2e",
    documentId,
    revision: 4,
    fileName: documentId + ".txt",
    bytes: new TextEncoder().encode(text),
    languageTag: language
  });
}

function toSnapshot(runtime, language) {
  assert.ok(runtime && (runtime.status === "complete" || runtime.status === "partial"));
  assert.equal(runtime.source.reconstructionExact, true);
  assert.equal(runtime.document.integrity.reconstructionExact, true);
  return {
    projectId: runtime.source.projectId,
    documentId: runtime.source.documentId,
    revision: runtime.source.revision,
    language,
    text: runtime.document.text,
    sourceFormat: "txt"
  };
}

test("RUNTIME-30 canonical text feeds morphology analysis for all 30 original language drafts", async () => {
  const rows = await loadRows();
  assert.equal(rows.length, 120);
  for (const language of LANGUAGES) {
    const drafts = rows.filter(row => row.languageCode === language && row.family === "morphology");
    assert.equal(drafts.length, 2, language);
    const text = drafts.flatMap(row => [
      ...(Array.isArray(row.forms) ? row.forms.map(form => form.exampleText) : []),
      ...(row.exampleText ? [row.exampleText] : [])
    ]).filter(value => typeof value === "string" && value.length > 0).join("\n");

    const runtime = runRuntime(language, "morphology-" + language, text);
    const report = analyzeMultilingualMorphosyntaxCandidates({
      snapshot: toSnapshot(runtime, language),
      drafts
    });
    assert.equal(report.language, language);
    assert.equal(report.productionEligible, false);
    assert.ok(report.counts.morphologyCandidates > 0, language + ": morphology candidates found from canonical RUNTIME-30 text");
    assert.ok(report.humanReviewQueue.some(task => task.phenomenon === "morphology"), language);
    assert.ok(report.morphologyCandidates.every(candidate =>
      candidate.evidence.excerpt === runtime.document.text.slice(candidate.evidence.start, candidate.evidence.end)
    ), language + ": evidence offsets preserved across runtime handoff");
  }
});

test("RUNTIME-30 canonical text feeds every one of the 60 syntax drafts with exact evidence", async () => {
  const rows = await loadRows();
  const drafts = rows.filter(row => row.family === "syntax");
  assert.equal(drafts.length, 60);
  for (const row of drafts) {
    const runtime = runRuntime(row.languageCode, "syntax-" + row.entryId, row.sentence);
    const report = analyzeMultilingualMorphosyntaxCandidates({
      snapshot: toSnapshot(runtime, row.languageCode),
      drafts: [row]
    });
    assert.equal(report.language, row.languageCode, row.entryId);
    assert.equal(report.counts.syntacticDraftAnnotations, 1, row.entryId);
    assert.equal(report.syntacticDraftAnnotations[0].sourceEntryId, row.entryId);
    assert.ok(report.humanReviewQueue.some(task => task.phenomenon === "syntax"), row.entryId);
    for (const item of report.syntacticDraftAnnotations[0].constituentCandidates) {
      assert.equal(runtime.document.text.slice(item.evidence.start, item.evidence.end), item.text, row.entryId);
    }
    for (const item of report.syntacticDraftAnnotations[0].clauseCandidates) {
      assert.equal(runtime.document.text.slice(item.evidence.start, item.evidence.end), item.text, row.entryId);
    }
  }
});
