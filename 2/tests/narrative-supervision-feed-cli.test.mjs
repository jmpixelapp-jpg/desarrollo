import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const scriptPath = fileURLToPath(new URL("../scripts/prepare-narrative-supervision-feed.mjs", import.meta.url));

function record() {
  const first = "Mara guardó el plano bajo la escalera antes del anochecer.";
  const second = "Al día siguiente, Iván recuperó el plano donde Mara lo había dejado.";
  return {
    contractVersion: "1.0.0",
    storyId: "story-cli-001",
    language: "es",
    variantTag: "es-ES",
    split: "train",
    source: { kind: "original", sourceId: "owned-story-cli-001", licenseId: "PROJECT-ORIGINAL" },
    documents: [
      { documentId: "cli-chapter-1", revision: 1, text: first },
      { documentId: "cli-chapter-2", revision: 2, text: second }
    ],
    questions: [{
      id: "q-cli-where",
      task: "cross-document",
      question: "¿Dónde estaba el plano que Iván recuperó?",
      answerability: "answerable",
      expectedAnswer: "Bajo la escalera.",
      evidence: [
        { documentId: "cli-chapter-1", revision: 1, start: first.indexOf("bajo la escalera"),
          end: first.indexOf("bajo la escalera") + "bajo la escalera".length,
          excerpt: "bajo la escalera", interpretation: "explicit" },
        { documentId: "cli-chapter-2", revision: 2, start: second.indexOf("donde Mara lo había dejado"),
          end: second.indexOf("donde Mara lo había dejado") + "donde Mara lo había dejado".length,
          excerpt: "donde Mara lo había dejado", interpretation: "explicit" }
      ],
      rationale: "El primer capítulo fija la ubicación y el segundo conecta el hallazgo con ese antecedente."
    }],
    review: { status: "human-verified", reviewerId: "reviewer-cli", reviewedAt: "2026-12-17T12:00:00Z" }
  };
}

test("CLI writes only the validated, evidence-carrying train feed and a privacy-safe report", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-narrative-feed-"));
  const inputPath = join(root, "reviewed.jsonl");
  const outputPath = join(root, "train.jsonl");
  const reportPath = join(root, "report.json");
  try {
    await writeFile(inputPath, JSON.stringify(record()) + "\n", { mode: 0o600 });
    const run = spawnSync(process.execPath, [
      scriptPath, "--input", inputPath, "--output", outputPath, "--report", reportPath
    ], { cwd: dirname(dirname(scriptPath)), encoding: "utf8" });
    assert.equal(run.status, 0, run.stderr);
    const lines = (await readFile(outputPath, "utf8")).trimEnd().split("\n");
    assert.equal(lines.length, 1);
    const example = JSON.parse(lines[0]);
    assert.equal(example.storyId, "story-cli-001");
    assert.equal(example.contextDocuments.length, 2);
    assert.equal(example.evidence.length, 2);
    assert.equal(example.target.text, "Bajo la escalera.");
    const report = JSON.parse(await readFile(reportPath, "utf8"));
    assert.equal(report.trainingExamples, 1);
    assert.equal(report.recordsBySplit.train, 1);
    assert.equal(report.targetLanguageCount, 30);
    assert.equal(report.observedLanguageCount, 1);
    assert.equal(report.languageCoverage, 1 / 30);
    assert.equal(report.missingLanguages.length, 29);
    assert.equal(report.targetVariantCount, 97);
    assert.equal(report.observedVariantCount, 1);
    assert.equal(report.variantCoverage, 1 / 97);
    assert.equal(report.missingVariants.length, 96);
    assert.equal(Object.keys(report.examplesByLanguage).length, 30);
    assert.equal(report.examplesByLanguage.es, 1);
    assert.equal(report.examplesByLanguage.en, 0);
    assert.equal(Object.keys(report.examplesByVariant).length, 97);
    assert.equal(report.examplesByVariant["es-ES"], 1);
    assert.equal(report.examplesByVariant["es-MX"], 0);
    assert.deepEqual(report.examplesByTask, { "character-identity": 0, "character-relation": 0,
      "event-participant": 0, "event-order": 0, "temporal-change": 0, "pronoun-reference": 0,
      "causality": 0, "consequence": 0, "intention": 0, "fact-vs-inference": 0,
      "contradiction": 0, "cross-document": 1, "insufficient-information": 0,
      "story-continuation": 0 });
    assert.equal((await stat(outputPath)).mode & 0o777, 0o600);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("CLI refuses unreviewed records and does not write a training output", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-narrative-feed-invalid-"));
  const inputPath = join(root, "unreviewed.jsonl");
  const outputPath = join(root, "must-not-exist.jsonl");
  try {
    const invalid = record();
    invalid.review.status = "machine-generated";
    await writeFile(inputPath, JSON.stringify(invalid) + "\n", { mode: 0o600 });
    const run = spawnSync(process.execPath, [
      scriptPath, "--input", inputPath, "--output", outputPath
    ], { cwd: dirname(dirname(scriptPath)), encoding: "utf8" });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /revisión humana verificada/u);
    await assert.rejects(stat(outputPath), { code: "ENOENT" });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("CLI rejects a well-formed but non-catalogued regional tag before writing the feed", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-narrative-feed-unlisted-"));
  const inputPath = join(root, "records.jsonl");
  const outputPath = join(root, "train.jsonl");
  const reportPath = join(root, "report.json");
  try {
    const invalid = record();
    invalid.variantTag = "es-XX";
    await writeFile(inputPath, JSON.stringify(invalid) + "\\n", { mode: 0o600 });
    const run = spawnSync(process.execPath, [
      scriptPath, "--input", inputPath, "--output", outputPath, "--report", reportPath
    ], { cwd: dirname(dirname(scriptPath)), encoding: "utf8" });
    assert.notEqual(run.status, 0);
    assert.match(run.stderr, /catálogo esperado/u);
    await assert.rejects(stat(outputPath), { code: "ENOENT" });
    await assert.rejects(stat(reportPath), { code: "ENOENT" });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
