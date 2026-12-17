#!/usr/bin/env node
/**
 * Converts approved train-partition narrative QA into autoregressive examples.
 * Calibration and test stories are never emitted by this adapter.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { buildNarrativeMemory } from "./narrative-evidence-memory.mjs";

const SOURCE_ID = "AREA2-DATA30-NARRATIVE-SUPERVISION";
const SOURCE_VERSION = "controlled-pilot-1.0.0";
const LICENSE = "CC0-1.0";
const fail = message => { throw new TypeError("Narrative supervision adapter: " + message); };
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const sha256 = value => createHash("sha256").update(value, "utf8").digest("hex");

function uniqueIds(rows, label, { requireText = false } = {}) {
 if (!Array.isArray(rows) || rows.length === 0) fail(label + " must be a non-empty array.");
 const ids = new Set();
 for (const [index, row] of rows.entries()) {
  if (!object(row) || typeof row.id !== "string" || !row.id.trim() || ids.has(row.id)) {
   fail(label + " contains a missing or duplicate ID at row " + (index + 1) + ".");
  }
  if (requireText && (typeof row.text !== "string" || !row.text.trim())) {
   fail(label + " row " + row.id + " has no text.");
  }
  ids.add(row.id);
 }
 return ids;
}

export function adaptNarrativeSupervisionRecords(records) {
 if (!Array.isArray(records) || records.length === 0) fail("records must be a non-empty array.");
 const storyIds = new Set(), documentIds = new Set(), outputs = [];
 for (const [index, story] of records.entries()) {
  if (!object(story) || typeof story.storyId !== "string" || !story.storyId.trim() || storyIds.has(story.storyId)) {
   fail("story " + (index + 1) + " has a missing or duplicate identity.");
  }
  storyIds.add(story.storyId);
  if (story.split !== "train") continue;
  if (story.provenance?.origin !== "project-authored-controlled-fixture" ||
      story.provenance?.license !== LICENSE || story.provenance?.humanGold !== false ||
      story.provenance?.contentClass !== "controlled-synthetic" ||
      story.annotationStatus !== "controlled-fixture-not-human-gold") {
   fail("train story " + story.storyId + " has unapproved or overstated provenance.");
  }
  if (typeof story.language !== "string" || !/^[a-z]{2,3}$/u.test(story.language) ||
      typeof story.variant !== "string" || !story.variant.startsWith(story.language + "-") ||
      typeof story.narrative !== "string" || story.narrative.trim().length < 80 ||
      !Array.isArray(story.paragraphs) || !Array.isArray(story.questions) ||
      !Array.isArray(story.events) || story.questions.length === 0) {
   fail("train story " + story.storyId + " is incomplete.");
  }
  const paragraphIds = uniqueIds(story.paragraphs, "paragraphs for " + story.storyId, { requireText: true });
  const eventIds = uniqueIds(story.events, "events for " + story.storyId);
  const questionIds = uniqueIds(story.questions, "questions for " + story.storyId);
  const memory = buildNarrativeMemory(story);
  const paragraphs = new Map(story.paragraphs.map(row => [row.id, row.text]));
  const eventOrders = new Set();
  for (const event of story.events) {
   if (!Number.isSafeInteger(event.order) || event.order < 1 || eventOrders.has(event.order) ||
       typeof event.actor !== "string" || !event.actor.trim() ||
       typeof event.action !== "string" || !event.action.trim() ||
       !Array.isArray(event.evidenceParagraphIds) || event.evidenceParagraphIds.length === 0 ||
       event.evidenceParagraphIds.some(id => !paragraphIds.has(id))) {
    fail("event " + event.id + " in " + story.storyId + " has invalid chronology or paragraph evidence.");
   }
   eventOrders.add(event.order);
  }
  const sortedOrders = [...eventOrders].sort((a, b) => a - b);
  if (sortedOrders.some((order, i) => order !== i + 1)) {
   fail("events in " + story.storyId + " must use contiguous chronological order.");
  }
  for (const [qIndex, q] of story.questions.entries()) {
   if (!object(q) || !questionIds.has(q.id) || typeof q.task !== "string" || !q.task.trim() ||
       !["supported", "insufficient", "contradicted"].includes(q.answerability) ||
       !["explicit", "inferred", "insufficient"].includes(q.epistemicStatus) ||
       typeof q.question !== "string" || !q.question.trim() ||
       !Array.isArray(q.evidenceParagraphIds) || !Array.isArray(q.requiredEventIds) ||
       new Set(q.evidenceParagraphIds).size !== q.evidenceParagraphIds.length ||
       new Set(q.requiredEventIds).size !== q.requiredEventIds.length) {
    fail("question " + qIndex + " in " + story.storyId + " has an invalid supervision contract.");
   }
   if (q.answerability === "supported" &&
       (typeof q.answer !== "string" || !q.answer.trim() || q.evidenceParagraphIds.length === 0 ||
        q.requiredEventIds.length === 0 || q.epistemicStatus === "insufficient")) {
    fail("supported question " + q.id + " lacks a supported answer.");
   }
   if (q.answerability === "insufficient" &&
       (q.answer !== null || q.epistemicStatus !== "insufficient" || q.evidenceParagraphIds.length === 0)) {
    fail("insufficient question " + q.id + " must remain unanswered with uncertainty evidence.");
   }
   if (q.answerability === "contradicted" &&
       (q.answer !== null || q.epistemicStatus !== "inferred" || q.evidenceParagraphIds.length < 2)) {
    fail("contradicted question " + q.id + " must remain unresolved and cite at least two evidence paragraphs.");
   }
   if (q.evidenceParagraphIds.some(id => !paragraphs.has(id)) ||
       q.requiredEventIds.some(id => !eventIds.has(id))) {
    fail("question " + q.id + " refers to evidence outside its story.");
   }
   const evidence = q.evidenceParagraphIds.map(id => paragraphs.get(id)).join("\n");
   const answer = q.answerability === "insufficient"
    ? "I do not know from the story."
    : q.answerability === "contradicted"
     ? "The story contains conflicting evidence; I cannot resolve it."
     : q.answer;
   const text = [
    "Narrative:", story.narrative, "Question:", q.question,
    "Evidence status:", q.epistemicStatus, "Evidence:", evidence, "Answer:", answer
   ].join("\n");
   const documentId = story.storyId + "::" + q.id;
   if (documentIds.has(documentId)) fail("duplicate training example identity " + documentId + ".");
   documentIds.add(documentId);
   outputs.push({
    text, language: story.language, variant: story.variant, split: "train",
    documentId, sourceId: SOURCE_ID, sourceVersion: SOURCE_VERSION,
    sourceLicense: LICENSE, provenanceId: documentId,
    narrativeSupervision: {
     storyId: story.storyId, questionId: q.id, task: q.task,
     answerability: q.answerability, epistemicStatus: q.epistemicStatus,
     evidenceParagraphIds: [...q.evidenceParagraphIds], requiredEventIds: [...q.requiredEventIds],
     humanGold: false, contentClass: "controlled-synthetic",
     storySha256: sha256(story.narrative),
     memoryFormat: memory.format,
     memoryEventIds: [...memory.indexes.eventIds],
     memoryActorIndex: structuredClone(memory.indexes.actors)
    }
   });
  }
 }
 if (outputs.length === 0) fail("no approved train-partition questions were available.");
 return outputs;
}

export async function loadNarrativeSupervisionTrainingDocuments({ path } = {}) {
 if (typeof path !== "string" || !path) fail("an explicit JSONL path is required.");
 const content = await readFile(resolve(path), "utf8");
 const records = content.split(/\r?\n/u).filter(line => line.trim()).map((line, index) => {
  try { return JSON.parse(line); }
  catch { fail("invalid JSON on line " + (index + 1) + "."); }
 });
 return adaptNarrativeSupervisionRecords(records);
}
