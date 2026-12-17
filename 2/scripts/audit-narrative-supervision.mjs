#!/usr/bin/env node
/**
 * Audits controlled narrative-supervision records before training.
 * This pilot is synthetic/project-authored and is NOT human gold.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const DEFAULT_DATA = resolve(HERE, "../data/narrative-supervision/pilot.jsonl");
const fail = message => { throw new TypeError("Narrative supervision audit: " + message); };
const isObject = value => value !== null && typeof value === "object" && !Array.isArray(value);
const REQUIRED_TASKS = new Set(["character","relationship","event","temporal","reference","causal","intention","inference","contradiction","multi_hop","abstention"]);
const SPLITS = new Set(["train","calibration","test"]);
const EPISTEMIC = new Set(["explicit","inferred","insufficient"]);

function fingerprint(text) {
  return createHash("sha256").update(text.normalize("NFC").replace(/\s+/gu, " ").trim()).digest("hex");
}
function parseJsonl(content, label = "dataset") {
  const lines = content.split(/\r?\n/u).filter(line => line.trim().length > 0);
  if (lines.length === 0) fail(label + " is empty.");
  return lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { fail(label + " has invalid JSON at line " + (index + 1) + "."); }
  });
}

export function auditNarrativeSupervision(records) {
  if (!Array.isArray(records) || records.length === 0) fail("records must be a non-empty array.");
  const storyIds = new Set(), storyFingerprints = new Map(), splitStories = {train:0,calibration:0,test:0};
  const taskCounts = {}, localeCounts = {}, questionsBySplit = {train:0,calibration:0,test:0};
  let supported = 0, insufficient = 0, contradicted = 0, inferred = 0, explicit = 0, multiHop = 0;
  for (const [index, story] of records.entries()) {
    const where = "story " + (index + 1);
    if (!isObject(story) || typeof story.storyId !== "string" || !story.storyId.trim() || storyIds.has(story.storyId)) fail(where + " has a missing or duplicate storyId.");
    storyIds.add(story.storyId);
    if (!SPLITS.has(story.split)) fail(where + " has an invalid split.");
    splitStories[story.split]++;
    if (typeof story.language !== "string" || !/^[a-z]{2,3}$/u.test(story.language) || typeof story.variant !== "string" || !story.variant.startsWith(story.language + "-")) fail(where + " must declare a base language and explicit regional variant.");
    if (story.provenance?.origin !== "project-authored-controlled-fixture" || story.provenance?.license !== "CC0-1.0" || story.provenance?.contentClass !== "controlled-synthetic" || story.provenance?.humanGold !== false || story.annotationStatus !== "controlled-fixture-not-human-gold") fail(where + " must retain controlled-fixture provenance and must not claim human gold.");
    if (typeof story.narrative !== "string" || story.narrative.trim().length < 80 || !Array.isArray(story.paragraphs) || story.paragraphs.length < 2 || !Array.isArray(story.events) || story.events.length < 2 || !Array.isArray(story.questions) || story.questions.length < 4) fail(where + " lacks a complete multi-paragraph narrative, events or questions.");
    const hash = fingerprint(story.narrative);
    if (storyFingerprints.has(hash)) fail(where + " duplicates narrative text from " + storyFingerprints.get(hash) + ".");
    storyFingerprints.set(hash, story.storyId);
    const paragraphIds = new Set();
    for (const paragraph of story.paragraphs) {
      if (!isObject(paragraph) || typeof paragraph.id !== "string" || !paragraph.id || paragraphIds.has(paragraph.id) || typeof paragraph.text !== "string" || !paragraph.text.trim()) fail(where + " has an invalid or duplicate paragraph.");
      paragraphIds.add(paragraph.id);
    }
    const joined = story.paragraphs.map(p => p.text).join("\n\n");
    if (fingerprint(joined) !== hash) fail(where + " narrative does not reconcile with ordered paragraph text.");
    const eventIds = new Set();
    for (const [eventIndex,event] of story.events.entries()) {
      if (!isObject(event) || typeof event.id !== "string" || !event.id || eventIds.has(event.id) || !Number.isSafeInteger(event.order) || event.order !== eventIndex + 1 || typeof event.actor !== "string" || !event.actor.trim() || typeof event.action !== "string" || !event.action.trim() || !Array.isArray(event.evidenceParagraphIds) || event.evidenceParagraphIds.length === 0 || event.evidenceParagraphIds.some(id => !paragraphIds.has(id))) fail(where + " has an invalid event, order or evidence reference.");
      eventIds.add(event.id);
    }
    const questionIds = new Set();
    for (const [qIndex,q] of story.questions.entries()) {
      const qWhere = where + " question " + (qIndex + 1);
      if (!isObject(q) || typeof q.id !== "string" || !q.id || questionIds.has(q.id) || !REQUIRED_TASKS.has(q.task) || typeof q.question !== "string" || !q.question.trim() || !EPISTEMIC.has(q.epistemicStatus) || !["supported","insufficient","contradicted"].includes(q.answerability) || !Array.isArray(q.evidenceParagraphIds) || !Array.isArray(q.requiredEventIds)) fail(qWhere + " has an invalid schema or task label.");
      questionIds.add(q.id);
      if (q.evidenceParagraphIds.some(id => !paragraphIds.has(id)) || q.requiredEventIds.some(id => !eventIds.has(id))) fail(qWhere + " points to evidence or events outside its story.");
      if (q.answerability === "supported") {
        if (typeof q.answer !== "string" || !q.answer.trim() || q.evidenceParagraphIds.length === 0 || q.epistemicStatus === "insufficient") fail(qWhere + " has an unsupported or empty answer.");
        supported++;
      } else if (q.answerability === "insufficient") {
        if (q.answer !== null || q.epistemicStatus !== "insufficient") fail(qWhere + " must abstain with answer=null and epistemicStatus=insufficient.");
        insufficient++;
      } else {
        if (q.answer !== null || q.evidenceParagraphIds.length < 2 || q.epistemicStatus !== "inferred") fail(qWhere + " contradiction must remain unresolved and cite at least two evidence paragraphs.");
        contradicted++;
      }
      if (q.epistemicStatus === "inferred") inferred++;
      if (q.epistemicStatus === "explicit") explicit++;
      if (q.requiredEventIds.length >= 2) multiHop++;
      taskCounts[q.task] = (taskCounts[q.task] ?? 0) + 1;
      localeCounts[story.language + "/" + story.variant] = (localeCounts[story.language + "/" + story.variant] ?? 0) + 1;
      questionsBySplit[story.split]++;
    }
  }
  for (const split of SPLITS) if (splitStories[split] === 0) fail("split " + split + " is missing.");
  if (Object.keys(localeCounts).length < 2) fail("pilot must include at least two explicit locales.");
  return {
    schemaVersion:"1.0.0", status:"controlled-narrative-supervision-fixture-audited",
    stories:records.length, questions:supported+insufficient+contradicted,
    splitStories, questionsBySplit,
    questionsByTask:Object.fromEntries(Object.entries(taskCounts).sort()),
    questionsByLocale:Object.fromEntries(Object.entries(localeCounts).sort()),
    answerability:{supported,insufficient,contradicted},
    epistemicStatus:{explicit,inferred,insufficient}, multiHopQuestions:multiHop,
    safeguards:{narrativeDuplicates:0,evidenceReferencesValidated:true,trainCalibrationTestStoryIsolation:true,humanGold:false,modelTrainingExecuted:false,modelComprehensionDemonstrated:false}
  };
}
export function parseArgs(args) {
  let input = DEFAULT_DATA, seen = false;
  for (let i=0;i<args.length;i++) {
    if (args[i] !== "--input" || !args[i+1] || args[i+1].startsWith("--") || seen) fail("usage: --input <jsonl> (once).");
    input = resolve(args[++i]); seen = true;
  }
  return {input};
}
async function main() {
  const {input}=parseArgs(process.argv.slice(2));
  const report=auditNarrativeSupervision(parseJsonl(await readFile(input,"utf8"),input));
  process.stdout.write(JSON.stringify(report,null,2)+"\n");
}
if (process.argv[1] && resolve(process.argv[1])===resolve(HERE,"audit-narrative-supervision.mjs")) main().catch(error=>{process.stderr.write(String(error.stack??error)+"\n");process.exitCode=1;});
