#!/usr/bin/env node
/**
 * Runs the DATA-30 trained Transformer on independently adjudicated narrative
 * questions. The model is a causal text generator, not a dedicated QA model:
 * context overflow is rejected rather than silently truncating story evidence.
 */
import { createHash } from "node:crypto";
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

/**
 * The trainer persists checkpoints through createNeuralTrainingCheckpointStore,
 * whose on-disk format is a SHA-256 checked envelope around the model payload.
 * Accept that exact format (and legacy raw serialized models) at the inference
 * boundary; never deserialize an unchecked envelope as if it were a model.
 */
export function unwrapData30TransformerCheckpoint(serialized) {
  let parsed;
  try { parsed = JSON.parse(serialized); }
  catch { fail("model checkpoint is not valid JSON."); }
  if (parsed?.schemaVersion !== "data30-neural-checkpoint-store/1.0.0") return serialized;
  if (!parsed.payload || typeof parsed.payload !== "object" || Array.isArray(parsed.payload)) {
    fail("checkpoint envelope payload is invalid.");
  }
  const payloadBytes = JSON.stringify(parsed.payload);
  const expected = createHash("sha256").update(payloadBytes, "utf8").digest("hex");
  if (parsed.payloadSha256 !== expected) fail("checkpoint envelope SHA-256 verification failed.");
  return payloadBytes;
}

function fail(message) {
  throw new TypeError("DATA-30 narrative inference: " + message);
}
function text(value, label, maximum = 100000) {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > maximum) {
    fail(label + " must be a non-empty string within " + maximum + " characters.");
  }
  return value;
}
function canonicalId(value, label, maximum = 512) {
  const result = text(value, label, maximum);
  if (result !== result.trim()) fail(label + " must not contain leading or trailing whitespace.");
  return result;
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
  const trainingWorks = ids(benchmark.trainingSourceWorkIds, "trainingSourceWorkIds")
    .map((id, index) => canonicalId(id, "trainingSourceWorkIds[" + index + "]"));
  const checkpointTrainingWorks = model.training.trainingSourceWorkIds;
  if (model.training.trainingSourceWorkProvenanceComplete !== true ||
      !Array.isArray(checkpointTrainingWorks) || checkpointTrainingWorks.length === 0 ||
      checkpointTrainingWorks.some((id, index) => canonicalId(id,
        "model.training.trainingSourceWorkIds[" + index + "]") !== id) ||
      new Set(checkpointTrainingWorks).size !== checkpointTrainingWorks.length) {
    fail("loaded checkpoint must contain canonical trainingSourceWorkIds from its actual training documents.");
  }
  const sortedTrainingWorks = [...trainingWorks].sort();
  if (JSON.stringify(sortedTrainingWorks) !== JSON.stringify(checkpointTrainingWorks)) {
    fail("benchmark trainingSourceWorkIds do not match the source works embedded in the loaded checkpoint.");
  }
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
    const sourceWorkId = canonicalId(row.sourceWorkId, at + ".sourceWorkId");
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
function summarizeContextFit(predictions) {
  const summarize = rows => ({ total: rows.length,
    admitted: rows.filter(row => !row.inference.contextOverflow).length,
    overflowed: rows.filter(row => row.inference.contextOverflow).length,
    admissionRate: rows.length === 0 ? null :
      rows.filter(row => !row.inference.contextOverflow).length / rows.length });
  const grouped = key => Object.fromEntries([...predictions.reduce((map, row) => {
    const value = row[key];
    if (!map.has(value)) map.set(value, []);
    map.get(value).push(row);
    return map;
  }, new Map())].sort(([a], [b]) => a.localeCompare(b)).map(([key, rows]) => [key, summarize(rows)]));
  return { overall: summarize(predictions), byLanguage: grouped("language"),
    byVariant: grouped("variant"), byTask: grouped("task"),
    policy: "overflow is scored as abstention; no story truncation" };
}
export function runData30NarrativeInference({ tokenizer, model, benchmark, maxTokens = 64,
  temperature = 0.35, seed = 30121701, overflowPolicy = "reject" } = {}) {
  if (!Number.isSafeInteger(maxTokens) || maxTokens < 1 || maxTokens > 512) {
    fail("maxTokens must be an integer from 1 to 512.");
  }
  if (!Number.isFinite(temperature) || temperature <= 0 || temperature > 2) {
    fail("temperature must be greater than 0 and at most 2.");
  }
  if (!["reject", "abstain"].includes(overflowPolicy)) fail("overflowPolicy must be reject or abstain.");
  const checked = validateBenchmark(benchmark, model);
  const predictions = checked.records.map((row, index) => {
    const prompt = "Historia:\n" + row.storyText + "\nPregunta: " + row.question + "\nRespuesta:";
    const inputTokens = encodeMultilingualSubwordText(tokenizer, prompt, { addSpecialTokens: false });
    const contextOverflow = inputTokens.length > model.contextLength;
    if (contextOverflow && overflowPolicy === "reject") {
      fail("record " + row.id + " exceeds model context (" + inputTokens.length +
        " tokens > " + model.contextLength + "); choose overflowPolicy=abstain to score it as an explicit failure without truncation.");
    }
    const generated = contextOverflow ? null : generateNeuralSubwordTransformerText(tokenizer, model, prompt, {
      maxTokens, temperature, seed: (seed + index) >>> 0
    });
    if (generated !== null && !generated.startsWith(prompt)) fail("model output did not preserve the narrative prompt for " + row.id + ".");
    const answer = generated === null ? "" : generated.slice(prompt.length).trim();
    const abstained = contextOverflow || answer.length === 0;
    return {
      id: row.id, storyId: row.storyId, sourceWorkId: row.sourceWorkId,
      language: row.language, variant: row.variant, task: row.task,
      goldStatus: row.goldStatus, goldAnswers: row.goldAnswers,
      predictedAnswer: abstained ? null : answer, abstained,
      goldEvidenceIds: row.goldEvidenceIds, predictedEvidenceIds: [],
      inference: { modelFormat: model.format, tokenizerVersion: tokenizer.version,
        promptTokenCount: inputTokens.length, contextLength: model.contextLength,
        contextTruncated: false, contextOverflow, status: contextOverflow ? "rejected-context-overflow" : "generated",
        generationMaxTokens: maxTokens, temperature }
    };
  });
  const contextFit = summarizeContextFit(predictions);
  const report = evaluateNarrativePredictions(predictions);
  return { predictions, report, contextFit };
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
  const model = deserializeNeuralSubwordTransformer(unwrapData30TransformerCheckpoint(modelText), tokenizer);
  const benchmark = JSON.parse(benchmarkText);
  const { predictions, report, contextFit } = runData30NarrativeInference({ tokenizer, model, benchmark,
    maxTokens: Number(process.env.DATA30_NARRATIVE_MAX_TOKENS ?? 64),
    temperature: Number(process.env.DATA30_NARRATIVE_TEMPERATURE ?? 0.35),
    overflowPolicy: process.env.DATA30_NARRATIVE_OVERFLOW_POLICY ?? "abstain" });
  await Promise.all([
    writeFile(predictionsPath, predictions.map(row => JSON.stringify(row)).join("\n") + "\n", "utf8"),
    writeFile(reportPath, JSON.stringify({ schemaVersion: "data30-narrative-inference-report/1.0.0", evaluation: report, contextFit }, null, 2) + "\n", "utf8")
  ]);
  process.stdout.write(JSON.stringify({ status: report.status, examples: report.overall.examples,
    exactMatchAmongAll: report.overall.exactMatchAmongAll, abstained: report.overall.abstained,
    contextFit,
    predictionsPath, reportPath }) + "\n");
}
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  main().catch(error => { process.stderr.write(String(error?.message ?? error) + "\n"); process.exitCode = 1; });
}
