#!/usr/bin/env node
/**
 * Runs the DATA-30 trained Transformer on independently adjudicated narrative
 * questions. The model is a causal text generator, not a dedicated QA model:
 * context overflow is rejected rather than silently truncating story evidence.
 */
import { readFile, writeFile } from "node:fs/promises";
import {
  decodeMultilingualSubwordTokens,
  encodeMultilingualSubwordText
} from "./multilingual-subword-tokenizer.mjs";
import {
  deserializeNeuralSubwordTransformer,
  generateNeuralSubwordTransformerText
} from "./neural-subword-language-model.mjs";
import { evaluateNarrativePredictions } from "./evaluate-narrative-predictions.mjs";

function fail(message) {
  throw new TypeError("DATA-30 narrative inference: " + message);
}
function text(value, label, maximum = 100000) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maximum) {
    fail(label + " must be a non-empty string within " + maximum + " characters.");
  }
  return value;
}
function ids(value, label) {
  if (!Array.isArray(value) || value.length === 0) fail(label + " must be a non-empty array.");
  const result = value.map((item, index) => text(item, label + "[" + index + "]", 256));
  if (new Set(result).size !== result.length) fail(label + " must not contain duplicates.");
  return result;
}
function validateBenchmark(benchmark, model) {
  if (!benchmark || typeof benchmark !== "object" || Array.isArray(benchmark) ||
      benchmark.schemaVersion !== "data30-narrative-benchmark/1.0.0" ||
      benchmark.splitPolicy !== "source-work-held-out") {
    fail("benchmark must declare schemaVersion 1.0.0 and source-work-held-out splitPolicy.");
  }
  if (benchmark.modelTrainingFingerprint !== model.training.checkpointFingerprint) {
    fail("benchmark modelTrainingFingerprint does not match the loaded model checkpoint.");
  }
  const trainingWorks = ids(benchmark.trainingSourceWorkIds, "trainingSourceWorkIds");
  if (!Array.isArray(benchmark.records) || benchmark.records.length === 0 ||
      benchmark.records.length > 10000) fail("benchmark.records must contain 1..10000 rows.");
  const recordIds = new Set();
  const normalized = benchmark.records.map((row, index) => {
    const at = "benchmark.records[" + index + "]";
    if (!row || typeof row !== "object" || Array.isArray(row)) fail(at + " must be an object.");
    if (row.goldStatus !== "adjudicated") fail(at + " must use independently adjudicated gold.");
    if (row.partition !== "held-out") fail(at + " must be in the held-out partition.");
    const id = text(row.id, at + ".id", 512);
    if (recordIds.has(id)) fail(at + ".id must be unique.");
    recordIds.add(id);
    const storyId = text(row.storyId, at + ".storyId", 512);
    const sourceWorkId = text(row.sourceWorkId, at + ".sourceWorkId", 512);
    if (trainingWorks.includes(sourceWorkId)) {
      fail(at + ".sourceWorkId overlaps a declared training source work.");
    }
    const language = text(row.language, at + ".language", 32);
    const variant = text(row.variant, at + ".variant", 32);
    const task = text(row.task, at + ".task", 64);
    const storyText = text(row.storyText, at + ".storyText");
    const question = text(row.question, at + ".question", 8000);
    const goldAnswers = ids(row.goldAnswers, at + ".goldAnswers");
    const goldEvidenceIds = row.goldEvidenceIds === undefined ? [] :
      (Array.isArray(row.goldEvidenceIds) ? row.goldEvidenceIds.map((item, i) =>
        text(item, at + ".goldEvidenceIds[" + i + "]", 256)) : fail(at + ".goldEvidenceIds must be an array."));
    if (new Set(goldEvidenceIds).size !== goldEvidenceIds.length) fail(at + ".goldEvidenceIds must be unique.");
    return { id, storyId, sourceWorkId, language, variant, task, storyText, question,
      goldAnswers, goldEvidenceIds, goldStatus: "adjudicated", partition: "held-out" };
  });
  return { trainingWorks, records: normalized };
}
export function runData30NarrativeInference({ tokenizer, model, benchmark, maxTokens = 64,
  temperature = 0.35, seed = 30121701 } = {}) {
  if (!Number.isSafeInteger(maxTokens) || maxTokens < 1 || maxTokens > 512) {
    fail("maxTokens must be an integer from 1 to 512.");
  }
  if (!Number.isFinite(temperature) || temperature <= 0 || temperature > 2) {
    fail("temperature must be greater than 0 and at most 2.");
  }
  const checked = validateBenchmark(benchmark, model);
  const predictions = checked.records.map((row, index) => {
    const prompt = "Historia:\n" + row.storyText + "\nPregunta: " + row.question + "\nRespuesta:";
    const inputTokens = encodeMultilingualSubwordText(tokenizer, prompt, { addSpecialTokens: false });
    if (inputTokens.length > model.contextLength) {
      fail("record " + row.id + " exceeds model context (" + inputTokens.length +
        " tokens > " + model.contextLength + "); story text will not be silently truncated.");
    }
    const generated = generateNeuralSubwordTransformerText(tokenizer, model, prompt, {
      maxTokens, temperature, seed: (seed + index) >>> 0
    });
    if (!generated.startsWith(prompt)) fail("model output did not preserve the narrative prompt for " + row.id + ".");
    const answer = generated.slice(prompt.length).trim();
    const abstained = answer.length === 0;
    return {
      id: row.id, storyId: row.storyId, sourceWorkId: row.sourceWorkId,
      language: row.language, variant: row.variant, task: row.task,
      goldStatus: row.goldStatus, goldAnswers: row.goldAnswers,
      predictedAnswer: abstained ? null : answer, abstained,
      goldEvidenceIds: row.goldEvidenceIds, predictedEvidenceIds: [],
      inference: { modelFormat: model.format, tokenizerVersion: tokenizer.version,
        promptTokenCount: inputTokens.length, contextLength: model.contextLength,
        contextTruncated: false, generationMaxTokens: maxTokens, temperature }
    };
  });
  const report = evaluateNarrativePredictions(predictions);
  return { predictions, report };
}
async function main() {
  const [modelPath, tokenizerPath, benchmarkPath, predictionsPath, reportPath] = process.argv.slice(2);
  if (!modelPath || !tokenizerPath || !benchmarkPath || !predictionsPath || !reportPath) {
    fail("usage: node scripts/run-data30-narrative-inference.mjs model.json tokenizer.json benchmark.json predictions.jsonl report.json");
  }
  const [modelText, tokenizerText, benchmarkText] = await Promise.all([
    readFile(modelPath, "utf8"), readFile(tokenizerPath, "utf8"), readFile(benchmarkPath, "utf8")
  ]);
  const tokenizer = JSON.parse(tokenizerText);
  const model = deserializeNeuralSubwordTransformer(modelText, tokenizer);
  const benchmark = JSON.parse(benchmarkText);
  const { predictions, report } = runData30NarrativeInference({ tokenizer, model, benchmark,
    maxTokens: Number(process.env.DATA30_NARRATIVE_MAX_TOKENS ?? 64),
    temperature: Number(process.env.DATA30_NARRATIVE_TEMPERATURE ?? 0.35) });
  await Promise.all([
    writeFile(predictionsPath, predictions.map(row => JSON.stringify(row)).join("\n") + "\n", "utf8"),
    writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8")
  ]);
  process.stdout.write(JSON.stringify({ status: report.status, examples: report.overall.examples,
    exactMatchAmongAll: report.overall.exactMatchAmongAll, abstained: report.overall.abstained,
    predictionsPath, reportPath }) + "\n");
}
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  main().catch(error => { process.stderr.write(String(error?.message ?? error) + "\n"); process.exitCode = 1; });
}
