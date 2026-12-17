#!/usr/bin/env node
/**
 * Scores actual narrative-model predictions against independently adjudicated
 * story QA records. This is an evaluation scorer, not a model or gold-label
 * generator. Weak labels are deliberately rejected.
 */
import { readFile, writeFile } from "node:fs/promises";

const fail = message => { throw new TypeError("DATA-30 narrative prediction evaluation: " + message); };
const normalizeAnswer = value => value.normalize("NFKC").toLocaleLowerCase("und")
  .replace(/[\p{P}\p{S}]+/gu, " ")
  .replace(/\s+/gu, " ").trim();

function requireText(value, label, maximum = 512) {
  if (typeof value !== "string" || value.trim() !== value || value.length < 1 || value.length > maximum) {
    fail(label + " must be a non-empty trimmed string within " + maximum + " characters.");
  }
  return value;
}
function requireIds(value, label, maximum = 100) {
  if (!Array.isArray(value) || value.length < 1 || value.length > maximum) fail(label + " must be a non-empty array.");
  const ids = value.map((id, index) => requireText(id, label + "[" + index + "]", 256));
  if (new Set(ids).size !== ids.length) fail(label + " must not contain duplicate IDs.");
  return ids;
}
function optionalIds(value, label, maximum = 100) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > maximum) {
    fail(label + " must be an array with at most " + maximum + " identifiers.");
  }
  if (value.length === 0) return [];
  const ids = value.map((id, index) => requireText(id, label + "[" + index + "]", 256));
  if (new Set(ids).size !== ids.length) fail(label + " must not contain duplicate IDs.");
  return ids;
}
function validateRecord(row, index) {
  const at = "records[" + index + "]";
  if (!row || typeof row !== "object" || Array.isArray(row)) fail(at + " must be an object.");
  if (row.goldStatus !== "adjudicated") fail(at + " is not independently adjudicated; weak labels cannot be scored as gold.");
  const id = requireText(row.id, at + ".id");
  const language = requireText(row.language, at + ".language", 32);
  const variant = requireText(row.variant, at + ".variant", 32);
  const task = requireText(row.task, at + ".task", 64);
  const goldAnswers = requireIds(row.goldAnswers, at + ".goldAnswers", 20);
  if (typeof row.abstained !== "boolean") fail(at + ".abstained must be boolean.");
  if (row.abstained && row.predictedAnswer !== null) fail(at + " abstention must use predictedAnswer=null.");
  if (!row.abstained) requireText(row.predictedAnswer, at + ".predictedAnswer", 8_000);
  const goldEvidenceIds = optionalIds(row.goldEvidenceIds, at + ".goldEvidenceIds");
  const predictedEvidenceIds = optionalIds(row.predictedEvidenceIds, at + ".predictedEvidenceIds");
  return { id, language, variant, task, goldAnswers, predictedAnswer: row.predictedAnswer,
    abstained: row.abstained, goldEvidenceIds, predictedEvidenceIds };
}
function ratio(numerator, denominator) { return denominator === 0 ? null : numerator / denominator; }
function scoreGroup(rows) {
  const answered = rows.filter(row => !row.abstained);
  const correct = answered.filter(row => row.goldAnswers.some(answer =>
    normalizeAnswer(answer) === normalizeAnswer(row.predictedAnswer)));
  const expectedEvidence = rows.filter(row => row.goldEvidenceIds.length > 0);
  let evidenceTP = 0, evidenceFP = 0, evidenceFN = 0;
  for (const row of expectedEvidence) {
    const gold = new Set(row.goldEvidenceIds), predicted = new Set(row.predictedEvidenceIds);
    for (const id of predicted) gold.has(id) ? evidenceTP++ : evidenceFP++;
    for (const id of gold) if (!predicted.has(id)) evidenceFN++;
  }
  return {
    examples: rows.length,
    answered: answered.length,
    abstained: rows.length - answered.length,
    exactMatchAmongAll: ratio(correct.length, rows.length),
    exactMatchAmongAnswered: ratio(correct.length, answered.length),
    abstentionRate: ratio(rows.length - answered.length, rows.length),
    evidenceEvaluatedExamples: expectedEvidence.length,
    evidencePrecision: ratio(evidenceTP, evidenceTP + evidenceFP),
    evidenceRecall: ratio(evidenceTP, evidenceTP + evidenceFN),
    evidenceF1: ratio(2 * evidenceTP, 2 * evidenceTP + evidenceFP + evidenceFN)
  };
}
function grouped(rows, keyFn) {
  const groups = new Map();
  for (const row of rows) {
    const key = keyFn(row);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return Object.fromEntries([...groups].sort(([a], [b]) => a.localeCompare(b)).map(([key, values]) => [key, scoreGroup(values)]));
}
export function evaluateNarrativePredictions(inputRows) {
  if (!Array.isArray(inputRows) || inputRows.length === 0 || inputRows.length > 100_000) {
    fail("input must contain 1..100000 prediction records.");
  }
  const rows = inputRows.map(validateRecord);
  if (new Set(rows.map(row => row.id)).size !== rows.length) fail("record IDs must be unique.");
  return Object.freeze({
    schemaVersion: "1.0.0",
    status: "scored-adjudicated-predictions",
    goldPolicy: "independently-adjudicated-only",
    overall: scoreGroup(rows),
    byLanguage: grouped(rows, row => row.language),
    byVariant: grouped(rows, row => row.variant),
    byTask: grouped(rows, row => row.task),
    limitations: [
      "Exact-match answer scoring is conservative and does not measure semantic equivalence.",
      "Evidence IDs are scored as set overlap; this does not establish that cited spans entail the answer.",
      "A benchmark score is not proof of general comprehension unless stories and source works are isolated from training.",
      "This evaluator does not create labels, run inference, train a model, or establish language/variant coverage beyond supplied records."
    ]
  });
}
async function main() {
  const [inputPath, outputPath] = process.argv.slice(2);
  if (!inputPath || !outputPath) fail("usage: node scripts/evaluate-narrative-predictions.mjs predictions.jsonl report.json");
  const source = await readFile(inputPath, "utf8");
  const rows = source.split(/\r?\n/u).filter(line => line.trim()).map((line, index) => {
    try { return JSON.parse(line); } catch { fail("invalid JSON on input line " + (index + 1) + "."); }
  });
  const report = evaluateNarrativePredictions(rows);
  await writeFile(outputPath, JSON.stringify(report, null, 2) + "\n", "utf8");
  process.stdout.write(JSON.stringify({ status: report.status, examples: report.overall.examples, outputPath }) + "\n");
}
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  main().catch(error => { process.stderr.write(String(error?.message ?? error) + "\n"); process.exitCode = 1; });
}
