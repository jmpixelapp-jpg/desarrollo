import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cliPath = join(projectRoot, "scripts", "evaluate-narrative-evidence-retrieval.mjs");

// Minimal, software-only fixture. It is not admitted to the project corpus or
// counted as a verified human narrative annotation.
const sourceText = "Mara encontró la llave junto al faro antes del amanecer.";
const evidenceText = "encontró la llave";
const evidenceStart = sourceText.indexOf(evidenceText);
const record = {
  contractVersion: "1.0.0",
  storyId: "cli-smoke-story-es",
  language: "es",
  variantTag: "es-ES",
  split: "test",
  source: { kind: "original", sourceId: "cli-software-fixture", licenseId: "PROJECT-ORIGINAL" },
  documents: [{ documentId: "chapter-1", revision: 1, text: sourceText }],
  questions: [{
    id: "q-event",
    task: "event-participant",
    question: "¿Qué hizo Mara?",
    answerability: "answerable",
    expectedAnswer: "Encontró la llave.",
    evidence: [{
      documentId: "chapter-1",
      revision: 1,
      start: evidenceStart,
      end: evidenceStart + evidenceText.length,
      excerpt: evidenceText,
      interpretation: "explicit"
    }],
    rationale: "La oración atribuye explícitamente la acción a Mara."
  }],
  review: {
    status: "human-verified",
    reviewerId: "cli-software-fixture-review",
    reviewedAt: "2026-12-18T00:00:00Z"
  }
};

test("CLI loads the canonical 30/97 catalogue, reports absent cells and writes a private report", async () => {
  const temporaryDirectory = await mkdtemp(join(tmpdir(), "data30-narrative-evidence-"));
  const recordsPath = join(temporaryDirectory, "records.jsonl");
  const reportPath = join(temporaryDirectory, "metrics.json");

  try {
    await writeFile(recordsPath, JSON.stringify(record) + "\n", { encoding: "utf8", mode: 0o600 });
    const result = spawnSync(process.execPath, [
      cliPath,
      "--records", recordsPath,
      "--report", reportPath
    ], { cwd: projectRoot, encoding: "utf8" });

    assert.equal(result.error, undefined, result.error?.message);
    assert.equal(result.status, 0, result.stderr);
    const summary = JSON.parse(result.stdout);
    assert.equal(summary.split, "test");
    assert.equal(summary.questions, 1);
    assert.equal(summary.evidenceSpans, 1);
    assert.equal(summary.targetLanguages, 30);
    assert.equal(summary.observedLanguages, 1);
    assert.equal(summary.missingLanguages.length, 29);
    assert.equal(summary.targetVariants, 97);
    assert.equal(summary.observedVariants, 1);
    assert.equal(summary.missingVariants.length, 96);

    const report = JSON.parse(await readFile(reportPath, "utf8"));
    assert.equal(report.questionCount, 1);
    assert.equal(report.byLanguage.es.questionCount, 1);
    assert.equal(report.byLanguage.zh.questionCount, 0);
    assert.equal(report.byVariant["es-ES"].questionCount, 1);
    assert.equal(report.byTask["event-participant"].questionCount, 1);
    assert.equal(report.byTask["story-continuation"].questionCount, 0);
    assert.equal(summary.completeEvidenceQuestionRecallAt5, 1);
    assert.equal(summary.crossDocumentCompleteEvidenceQuestionRecallAt5, 0);
    assert.equal(report.byDocumentDistance["long-range-within-document"].questionCount, 0);

    if (process.platform !== "win32") {
      const mode = (await stat(reportPath)).mode & 0o777;
      assert.equal(mode, 0o600);
    }
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});
