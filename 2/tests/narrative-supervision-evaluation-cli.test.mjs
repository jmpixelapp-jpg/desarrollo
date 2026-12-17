import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const scriptPath = fileURLToPath(new URL("../scripts/evaluate-narrative-supervision.mjs", import.meta.url));

function testRecord() {
  const first = "Mara escondió la llave bajo el puente antes del amanecer.";
  const second = "Cuando volvió la tormenta, Leo encontró la llave donde Mara la había dejado.";
  return {
    contractVersion: "1.0.0",
    storyId: "held-out-story-cli-001",
    language: "es",
    variantTag: "es-ES",
    split: "test",
    source: { kind: "original", sourceId: "owned-heldout-story-001", licenseId: "PROJECT-ORIGINAL" },
    documents: [
      { documentId: "heldout-chapter-1", revision: 1, text: first },
      { documentId: "heldout-chapter-2", revision: 3, text: second }
    ],
    questions: [{
      id: "q-heldout-where",
      task: "cross-document",
      question: "¿Dónde estaba la llave que Leo encontró?",
      answerability: "answerable",
      expectedAnswer: "Bajo el puente.",
      evidence: [
        { documentId: "heldout-chapter-1", revision: 1,
          start: first.indexOf("bajo el puente"), end: first.indexOf("bajo el puente") + "bajo el puente".length,
          excerpt: "bajo el puente", interpretation: "explicit" },
        { documentId: "heldout-chapter-2", revision: 3,
          start: second.indexOf("donde Mara la había dejado"),
          end: second.indexOf("donde Mara la había dejado") + "donde Mara la había dejado".length,
          excerpt: "donde Mara la había dejado", interpretation: "explicit" }
      ],
      rationale: "La ubicación se establece en el primer capítulo y la referencia posterior conecta el hallazgo con ella."
    }],
    review: { status: "human-verified", reviewerId: "reviewer-heldout-cli",
      reviewedAt: "2026-12-17T12:00:00Z" }
  };
}

test("CLI scores held-out narrative predictions and writes only an aggregate private report", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-narrative-eval-"));
  const recordsPath = join(root, "records.jsonl");
  const predictionsPath = join(root, "predictions.jsonl");
  const reportPath = join(root, "report.json");
  try {
    const record = testRecord();
    await writeFile(recordsPath, JSON.stringify(record) + "\n", { mode: 0o600 });
    const prediction = {
      storyId: record.storyId,
      questionId: record.questions[0].id,
      targetKind: "answer",
      text: "bajo el puente.",
      citations: [{ ...record.questions[0].evidence[0] }]
    };
    await writeFile(predictionsPath, JSON.stringify(prediction) + "\n", { mode: 0o600 });
    const run = spawnSync(process.execPath, [
      scriptPath, "--records", recordsPath, "--predictions", predictionsPath, "--report", reportPath
    ], { cwd: dirname(dirname(scriptPath)), encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    const report = JSON.parse(await readFile(reportPath, "utf8"));
    assert.equal(report.evaluationSplit, "test");
    assert.equal(report.questionCount, 1);
    assert.equal(report.targetLanguageCount, 30);
    assert.equal(report.observedLanguageCount, 1);
    assert.equal(report.missingLanguages.length, 29);
    assert.equal(report.targetVariantCount, 97);
    assert.equal(report.observedVariantCount, 1);
    assert.equal(report.missingVariants.length, 96);
    assert.equal(Object.keys(report.byLanguage).length, 30);
    assert.equal(Object.keys(report.byVariant).length, 97);
    assert.equal(report.metrics.targetKindAccuracy, 1);
    assert.equal(report.metrics.strictTextMatchAccuracy, 1);
    assert.equal(report.metrics.citationSupportRate, 1);
    assert.equal(report.byLanguage.es.examples, 1);
    assert.equal(report.byVariant["es-ES"].examples, 1);
    assert.equal((await stat(reportPath)).mode & 0o777, 0o600);
    assert.equal(JSON.stringify(report).includes("Mara escondió"), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("CLI refuses non-test input and leaves no report artifact", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-narrative-eval-invalid-"));
  const recordsPath = join(root, "records.jsonl");
  const predictionsPath = join(root, "predictions.jsonl");
  const reportPath = join(root, "report.json");
  try {
    const record = testRecord();
    record.split = "train";
    await writeFile(recordsPath, JSON.stringify(record) + "\n", { mode: 0o600 });
    await writeFile(predictionsPath, JSON.stringify({
      storyId: record.storyId, questionId: record.questions[0].id,
      targetKind: "answer", text: record.questions[0].expectedAnswer, citations: []
    }) + "\n", { mode: 0o600 });
    const run = spawnSync(process.execPath, [
      scriptPath, "--records", recordsPath, "--predictions", predictionsPath, "--report", reportPath
    ], { cwd: dirname(dirname(scriptPath)), encoding: "utf8" });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /partición test/u);
    await assert.rejects(stat(reportPath), { code: "ENOENT" });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
