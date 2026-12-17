/**
 * Held-out narrative QA benchmark utilities.
 * Scores exact answer agreement and paragraph citation overlap; not semantic gold adjudication.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const fail = message => { throw new TypeError("DATA-30 narrative evaluation: " + message); };
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const normalize = value => value.normalize("NFKC").toLocaleLowerCase("und").replace(/\s+/gu, " ").trim();

export function buildNarrativeEvaluationSet(records, { split = "test", trainingStoryIds = [] } = {}) {
 if (!Array.isArray(records) || !["calibration", "test"].includes(split) || !Array.isArray(trainingStoryIds)) {
  fail("records, a held-out split and trainingStoryIds are required.");
 }
 const training = new Set(trainingStoryIds);
 const seen = new Set(), output = [];
 for (const story of records) {
  if (!object(story) || typeof story.storyId !== "string" || !story.storyId.trim()) fail("every story needs an identity.");
  if (story.split !== split) continue;
  if (training.has(story.storyId)) fail("held-out story " + story.storyId + " overlaps training.");
  if (seen.has(story.storyId)) fail("duplicate held-out story " + story.storyId + ".");
  seen.add(story.storyId);
  if (!Array.isArray(story.questions) || !Array.isArray(story.paragraphs)) fail("held-out story is missing questions or paragraphs.");
  const paragraphIds = new Set(story.paragraphs.map(row => row.id));
  for (const question of story.questions) {
   if (!object(question) || typeof question.id !== "string" || !question.id.trim() ||
       typeof question.task !== "string" || !question.task.trim() ||
       typeof question.question !== "string" || !question.question.trim() ||
       !["supported", "insufficient", "contradicted"].includes(question.answerability) ||
       !Array.isArray(question.evidenceParagraphIds) ||
       question.evidenceParagraphIds.some(id => !paragraphIds.has(id))) {
    fail("held-out question has an invalid answerability or evidence contract.");
   }
   if (question.answerability === "supported" && (typeof question.answer !== "string" || !question.answer.trim())) {
    fail("supported held-out questions need a non-empty reference answer.");
   }
   if (question.answerability !== "supported" && question.answer !== null) {
    fail("insufficient and contradicted held-out questions must keep answer=null.");
   }
   if (question.answerability === "contradicted" && question.evidenceParagraphIds.length < 2) {
    fail("contradicted held-out questions need at least two evidence paragraphs.");
   }
   output.push({
    id: story.storyId + "::" + question.id, storyId: story.storyId,
    language: story.language, variant: story.variant, split,
    narrative: story.narrative, question: question.question, task: question.task,
    goldAnswer: question.answerability === "supported" ? question.answer : null,
    goldAnswerability: question.answerability,
    goldEvidenceParagraphIds: [...question.evidenceParagraphIds]
   });
  }
 }
 if (output.length === 0) fail("no held-out questions were available.");
 return output;
}

export function scoreNarrativePredictions(evaluationSet, predictions) {
 if (!Array.isArray(evaluationSet) || !evaluationSet.length || !Array.isArray(predictions)) {
  fail("evaluationSet and predictions must be non-empty arrays.");
 }
 const predictionMap = new Map();
 for (const prediction of predictions) {
  if (!object(prediction) || typeof prediction.id !== "string" || predictionMap.has(prediction.id) ||
      !(prediction.answer === null || typeof prediction.answer === "string") ||
      !Array.isArray(prediction.evidenceParagraphIds) ||
      prediction.evidenceParagraphIds.some(id => typeof id !== "string") ||
      new Set(prediction.evidenceParagraphIds).size !== prediction.evidenceParagraphIds.length) {
   fail("predictions need unique IDs, string-or-null answers and paragraph ID arrays.");
  }
  predictionMap.set(prediction.id, prediction);
 }
 const expectedIds = new Set(evaluationSet.map(row => row.id));
 if (expectedIds.size !== evaluationSet.length) fail("evaluation set contains duplicate question IDs.");
 for (const id of predictionMap.keys()) if (!expectedIds.has(id)) fail("unexpected prediction ID " + id + ".");
 const taskMetrics = new Map();
 let exact = 0, abstentionCorrect = 0, citationTp = 0, citationFp = 0, citationFn = 0, answered = 0;
 let unsupportedAnswers = 0, falseAbstentions = 0, answerabilityCorrect = 0;
 let insufficientAbstentions = 0, contradictedAbstentions = 0;
 for (const item of evaluationSet) {
  const prediction = predictionMap.get(item.id);
  if (!prediction) fail("missing prediction for " + item.id + ".");
  const expected = item.goldAnswer;
  const got = prediction.answer;
  if (expected === null ? got === null : typeof got === "string" && normalize(got) === normalize(expected)) exact += 1;
  if (expected === null && got === null) abstentionCorrect += 1;
  if (got !== null) answered += 1;
  if (item.goldAnswer === null && got !== null) unsupportedAnswers += 1;
  if (item.goldAnswerability === "insufficient" && got === null) insufficientAbstentions += 1;
  if (item.goldAnswerability === "contradicted" && got === null) contradictedAbstentions += 1;
  if (item.goldAnswer !== null && got === null) falseAbstentions += 1;
  if ((item.goldAnswer === null) === (got === null)) answerabilityCorrect += 1;
  const gold = new Set(item.goldEvidenceParagraphIds);
  const cited = new Set(prediction.evidenceParagraphIds);
  for (const id of cited) gold.has(id) ? citationTp++ : citationFp++;
  for (const id of gold) if (!cited.has(id)) citationFn++;
  const row = taskMetrics.get(item.task) ?? { count: 0, exact: 0, abstention: 0 };
  row.count++;
  if (expected === null ? got === null : typeof got === "string" && normalize(got) === normalize(expected)) row.exact++;
  if (expected === null && got === null) row.abstention++;
  taskMetrics.set(item.task, row);
 }
 const precision = citationTp + citationFp ? citationTp / (citationTp + citationFp) : 0;
 const recall = citationTp + citationFn ? citationTp / (citationTp + citationFn) : 0;
 return {
  metricVersion: "narrative-exact-match-evidence-overlap-answerability-v2",
  evaluationStoryCount: new Set(evaluationSet.map(row => row.storyId)).size,
  questions: evaluationSet.length, predictions: predictionMap.size,
  exactMatch: exact / evaluationSet.length,
  correctAbstentions: abstentionCorrect,
  abstentionAccuracy: evaluationSet.filter(row => row.goldAnswer === null).length
   ? abstentionCorrect / evaluationSet.filter(row => row.goldAnswer === null).length : null,
  answeredPredictions: answered,
  answerabilityAccuracy: answerabilityCorrect / evaluationSet.length,
  unsupportedAnswers, falseAbstentions,
  insufficientAbstentions, contradictedAbstentions,
  evidencePrecision: precision, evidenceRecall: recall,
  evidenceF1: precision + recall ? 2 * precision * recall / (precision + recall) : 0,
  byTask: Object.fromEntries([...taskMetrics].sort((a,b) => a[0].localeCompare(b[0])).map(([task,row]) => [task, {
   ...row, exactMatch: row.exact / row.count
  }]))
 };
}

export async function evaluateNarrativeHeldoutFiles({ datasetPath, predictionsPath, split = "test", trainingStoryIds = [] } = {}) {
 if (typeof datasetPath !== "string" || !datasetPath || typeof predictionsPath !== "string" || !predictionsPath) {
  fail("datasetPath and predictionsPath are required.");
 }
 const datasetText = await readFile(resolve(datasetPath), "utf8");
 const predictionText = await readFile(resolve(predictionsPath), "utf8");
 const records = datasetText.split(/\r?\n/u).filter(line => line.trim()).map((line, index) => {
  try { return JSON.parse(line); } catch { fail("invalid dataset JSON on line " + (index + 1) + "."); }
 });
 let predictions;
 try { predictions = JSON.parse(predictionText); } catch { fail("predictions file must contain a JSON array."); }
 const evaluationSet = buildNarrativeEvaluationSet(records, { split, trainingStoryIds });
 return scoreNarrativePredictions(evaluationSet, predictions);
}

async function main() {
 const args = process.argv.slice(2), options = {};
 for (let index = 0; index < args.length; index += 1) {
  const key = args[index], value = args[index + 1];
  if (!["--dataset", "--predictions", "--split", "--training-story-ids"].includes(key) || !value) {
   fail("usage: node scripts/evaluate-narrative-heldout.mjs --dataset <jsonl> --predictions <json> [--split test|calibration] [--training-story-ids id1,id2]");
  }
  index += 1;
  if (key === "--dataset") options.datasetPath = value;
  else if (key === "--predictions") options.predictionsPath = value;
  else if (key === "--split") options.split = value;
  else options.trainingStoryIds = value.split(",").filter(Boolean);
 }
 const report = await evaluateNarrativeHeldoutFiles(options);
 process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) await main();
