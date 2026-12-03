import test from "node:test";
import assert from "node:assert/strict";
import { processLanguageDocument } from "../dist/index.js";

test("RUNTIME status is partial when language evidence reaches its token budget", () => {
  // The evidence collector examines at most 16,384 tokens by default.
  // Keep the source below its 256 Ki UTF-16 limit so only the token budget is hit.
  const text = "the ".repeat(16_400);
  assert.ok(text.length < 256 * 1024);

  const result = processLanguageDocument({
    projectId: "runtime-evidence-budget",
    documentId: "document-token-budget",
    revision: 1,
    fileName: "token-budget.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en"
  });

  assert.equal(result.operation, "process-language-document");
  assert.equal(result.source.reconstructionExact, true);
  assert.equal(result.document.text, text);
  assert.equal(result.status, "partial");

  assert.equal(result.segmentation.grapheme.status, "complete");
  assert.equal(result.segmentation.word.status, "complete");
  assert.equal(result.segmentation.sentence.status, "complete");
  assert.equal(result.punctuationProfiles[0].analysis.status, "complete");

  assert.equal(result.languageEvidenceProfiles.length, 1);
  const profile = result.languageEvidenceProfiles[0];
  assert.equal(profile.evidence.status, "partial");
  assert.equal(profile.evidence.metrics.tokenBudgetReached, true);
  assert.equal(profile.selection.status, "abstained");
  assert.equal(profile.selection.abstentionReason, "partial-evidence");
  assert.ok(result.warnings.includes(
    "language-evidence-not-complete:" + profile.nodeId + ":evidence-budget-partial"
  ));
});
