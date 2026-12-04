import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { processLanguageDocument } from "../../../1/dist/index.js";
import { analyzeMultilingualLexicalRelationCandidates } from "../../dist/multilingual-lexical-relation-candidate-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const NEAR_PATH = resolve(root, "1/data/own-language-packs/drafts/own-original-lexical-near-synonymy-60-v0.1.0.jsonl");
const ANTONYM_PATH = resolve(root, "1/data/own-language-packs/drafts/own-original-lexical-antonymy-converse-60-v0.1.0.jsonl");
const LANGUAGES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

async function loadRows(path) {
  const source = await readFile(path, "utf8");
  return source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

function runtimeSnapshot(language, documentId, text) {
  const runtime = processLanguageDocument({
    projectId: "runtime-30-lexical-relations-e2e",
    documentId,
    revision: 6,
    fileName: documentId + ".txt",
    bytes: new TextEncoder().encode(text),
    languageTag: language
  });
  assert.ok(runtime && (runtime.status === "complete" || runtime.status === "partial"), documentId);
  assert.equal(runtime.source.reconstructionExact, true, documentId);
  assert.equal(runtime.document.integrity.reconstructionExact, true, documentId);
  assert.equal(runtime.document.text, text, documentId);
  assert.equal(runtime.language.canonicalTag, language, documentId);
  return {
    status: runtime.status,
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

test("RUNTIME-30 feeds both near-synonym expressions into Area 3 for every language", async () => {
  const rows = await loadRows(NEAR_PATH);
  assert.equal(rows.length, 60);
  for (const language of LANGUAGES) {
    const local = rows.filter(row => row.languageCode === language);
    assert.equal(local.length, 2, language);
    for (const row of local) {
      const target = row.exampleVariants.map(variant => variant.sentence).join(" ");
      const handoff = runtimeSnapshot(language, "near-" + row.entryId, target);
      const report = analyzeMultilingualLexicalRelationCandidates({
        snapshot: handoff.snapshot,
        drafts: [row]
      });
      assert.equal(report.language, language);
      assert.equal(report.productionEligible, false);
      assert.equal(report.candidates.length, 1, row.entryId);
      const candidate = report.candidates[0];
      assert.equal(candidate.relation, "contextual-near-synonymy");
      assert.equal(candidate.expressions.length, 2);
      assert.ok(candidate.expressions.every(item => item.evidence.length > 0), row.entryId);
      for (const item of candidate.expressions) {
        for (const evidence of item.evidence) {
          assert.equal(handoff.snapshot.text.slice(evidence.start, evidence.end), evidence.excerpt, row.entryId);
        }
      }
      assert.equal(report.humanReviewQueue[0].requiredReviewers, 2);
      assert.equal(report.humanReviewQueue[0].admittedToProduct, false);
    }
  }
});

test("RUNTIME-30 feeds both antonym/converse expressions into Area 3 for every language", async () => {
  const rows = await loadRows(ANTONYM_PATH);
  assert.equal(rows.length, 60);
  for (const language of LANGUAGES) {
    const local = rows.filter(row => row.languageCode === language);
    assert.equal(local.length, 2, language);
    for (const row of local) {
      const handoff = runtimeSnapshot(language, "antonym-" + row.entryId, row.sentence);
      const report = analyzeMultilingualLexicalRelationCandidates({
        snapshot: handoff.snapshot,
        drafts: [row]
      });
      assert.equal(report.language, language);
      assert.equal(report.productionEligible, false);
      assert.equal(report.candidates.length, 1, row.entryId);
      const candidate = report.candidates[0];
      assert.equal(candidate.relation,
        row.sampleKind === "gradable-antonym-pair" ? "gradable-antonymy" : "converse-relation");
      assert.equal(candidate.expressions.length, 2);
      assert.ok(candidate.expressions.every(item => item.evidence.length > 0), row.entryId);
      for (const item of candidate.expressions) {
        for (const evidence of item.evidence) {
          assert.equal(handoff.snapshot.text.slice(evidence.start, evidence.end), evidence.excerpt, row.entryId);
        }
      }
      assert.equal(report.humanReviewQueue[0].requiresAdjudicatorOnDisagreement, true);
      assert.equal(report.humanReviewQueue[0].goldStatus, "not-gold");
    }
  }
});
