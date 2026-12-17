/**
 * Builds a provenance-preserving narrative event memory from an audited story.
 * This is a deterministic evidence index, not a learned semantic reasoner.
 */
import { createHash } from "node:crypto";

const fail = message => { throw new TypeError("DATA-30 narrative memory: " + message); };
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const normalize = value => value.normalize("NFKC").toLocaleLowerCase("und").replace(/\s+/gu, " ").trim();
const hash = value => createHash("sha256").update(value, "utf8").digest("hex");

export function buildNarrativeMemory(story) {
 if (!object(story) || typeof story.storyId !== "string" || !story.storyId.trim() ||
     typeof story.narrative !== "string" || !story.narrative.trim() ||
     !Array.isArray(story.paragraphs) || !Array.isArray(story.events) ||
     !Array.isArray(story.questions)) fail("story must contain an identity, narrative, paragraphs, events and questions.");
 const paragraphs = new Map();
 for (const row of story.paragraphs) {
  if (!object(row) || typeof row.id !== "string" || !row.id.trim() ||
      typeof row.text !== "string" || !row.text.trim() || paragraphs.has(row.id)) {
   fail("paragraphs must have unique IDs and non-empty text.");
  }
  paragraphs.set(row.id, { id: row.id, text: row.text, sha256: hash(row.text) });
 }
 const eventIds = new Set(), orders = new Set();
 const events = story.events.map(row => {
  if (!object(row) || typeof row.id !== "string" || !row.id.trim() || eventIds.has(row.id) ||
      !Number.isSafeInteger(row.order) || row.order < 1 || orders.has(row.order) ||
      typeof row.actor !== "string" || !row.actor.trim() ||
      typeof row.action !== "string" || !row.action.trim() ||
      !Array.isArray(row.evidenceParagraphIds) || row.evidenceParagraphIds.length === 0 ||
      row.evidenceParagraphIds.some(id => !paragraphs.has(id))) {
   fail("events must have unique IDs, unique positive order, actor/action and local paragraph evidence.");
  }
  eventIds.add(row.id); orders.add(row.order);
  return {
   id: row.id, order: row.order, actor: row.actor, actorKey: normalize(row.actor),
   action: row.action, evidenceParagraphIds: [...row.evidenceParagraphIds],
   evidence: row.evidenceParagraphIds.map(id => paragraphs.get(id)),
   sourceStoryId: story.storyId, evidenceStatus: "explicit-annotation"
  };
 }).sort((a, b) => a.order - b.order);
 if (events.some((row, index) => row.order !== index + 1)) fail("event order must be contiguous from 1.");
 const byActor = new Map();
 for (const event of events) {
  if (!byActor.has(event.actorKey)) byActor.set(event.actorKey, []);
  byActor.get(event.actorKey).push(event.id);
 }
 const questionIds = new Set();
 const questions = story.questions.map(q => {
  if (!object(q) || typeof q.id !== "string" || !q.id.trim() || questionIds.has(q.id) ||
      !Array.isArray(q.evidenceParagraphIds) || !Array.isArray(q.requiredEventIds) ||
      q.evidenceParagraphIds.some(id => !paragraphs.has(id)) ||
      q.requiredEventIds.some(id => !eventIds.has(id))) fail("questions must have unique IDs and resolvable evidence.");
  questionIds.add(q.id);
  return {
   id: q.id, task: q.task, question: q.question, answerability: q.answerability,
   epistemicStatus: q.epistemicStatus, evidenceParagraphIds: [...q.evidenceParagraphIds],
   requiredEventIds: [...q.requiredEventIds],
   answer: q.answerability === "insufficient" ? null : q.answer,
   humanGold: story.provenance?.humanGold === true
  };
 });
 return Object.freeze({
  format: "data30-narrative-evidence-memory-v1",
  storyId: story.storyId, language: story.language ?? null, variant: story.variant ?? null,
  storySha256: hash(story.narrative), provenance: structuredClone(story.provenance ?? null),
  paragraphs: [...paragraphs.values()], events, questions,
  indexes: {
   eventIds: events.map(row => row.id),
   actors: Object.fromEntries([...byActor].sort((a,b) => a[0].localeCompare(b[0]))),
   paragraphIds: [...paragraphs.keys()]
  },
  inferencePolicy: {
   temporalOrder: "explicit-event-order-only",
   causality: "not-inferred-from-adjacency",
   identity: "exact-annotated-actor-label-only",
   unsupportedAnswer: "abstain",
   contradictoryEvidence: "preserve-conflict-and-abstain"
  }
 });
}

export function retrieveNarrativeEvidence(memory, query = {}) {
 if (!object(memory) || memory.format !== "data30-narrative-evidence-memory-v1" ||
     !Array.isArray(memory.events) || !Array.isArray(memory.paragraphs)) fail("a versioned narrative memory is required.");
 const byId = new Map(memory.events.map(event => [event.id, event]));
 let selected = [];
 if (query.eventId !== undefined) {
  const event = byId.get(query.eventId);
  if (!event) return { status: "not-found", events: [], evidence: [], inference: "none" };
  selected = [event];
 } else if (query.actor !== undefined) {
  const ids = memory.indexes.actors[normalize(query.actor)] ?? [];
  selected = ids.map(id => byId.get(id));
 } else if (query.beforeEventId !== undefined || query.afterEventId !== undefined) {
  const before = query.beforeEventId === undefined ? null : byId.get(query.beforeEventId);
  const after = query.afterEventId === undefined ? null : byId.get(query.afterEventId);
  if ((query.beforeEventId !== undefined && !before) || (query.afterEventId !== undefined && !after)) {
   return { status: "not-found", events: [], evidence: [], inference: "none" };
  }
  selected = memory.events.filter(event =>
   (before === null || event.order < before.order) &&
   (after === null || event.order > after.order));
 } else {
  fail("query must specify eventId, actor, beforeEventId or afterEventId.");
 }
 const evidenceIds = [...new Set(selected.flatMap(event => event.evidenceParagraphIds))];
 const paragraphMap = new Map(memory.paragraphs.map(row => [row.id, row]));
 return {
  status: selected.length ? "found" : "not-found",
  events: selected.map(({ evidence, ...event }) => event),
  evidence: evidenceIds.map(id => paragraphMap.get(id)),
  inference: "none",
  epistemicStatus: "explicit-annotation-only",
  storyId: memory.storyId, storySha256: memory.storySha256
 };
}
