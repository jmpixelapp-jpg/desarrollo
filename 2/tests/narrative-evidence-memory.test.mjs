import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { buildNarrativeMemory, retrieveNarrativeEvidence } from "../scripts/narrative-evidence-memory.mjs";

const path = fileURLToPath(new URL("../data/narrative-supervision/pilot.jsonl", import.meta.url));
const stories = (await readFile(path, "utf8")).trim().split(/\r?\n/u).map(line => JSON.parse(line));

test("builds ordered event memory with source paragraph hashes for the train story", () => {
 const memory = buildNarrativeMemory(stories[0]);
 assert.equal(memory.format, "data30-narrative-evidence-memory-v1");
 assert.equal(memory.storyId, "narrative-pilot-es-001");
 assert.match(memory.storySha256, /^[a-f0-9]{64}$/u);
 assert.deepEqual(memory.events.map(event => event.order), [1, 2, 3, 4, 5, 6, 7, 8]);
 assert.ok(memory.paragraphs.every(row => /^[a-f0-9]{64}$/u.test(row.sha256)));
 assert.equal(memory.provenance.humanGold, false);
 assert.equal(memory.inferencePolicy.causality, "not-inferred-from-adjacency");
 assert.equal(memory.inferencePolicy.contradictoryEvidence, "preserve-conflict-and-abstain");
});

test("retrieves character events and exact paragraph evidence without generating new claims", () => {
 const memory = buildNarrativeMemory(stories[0]);
 const result = retrieveNarrativeEvidence(memory, { actor: "Elena" });
 assert.equal(result.status, "found");
 assert.deepEqual(result.events.map(event => event.id), ["e1", "e2", "e6"]);
 assert.deepEqual(result.evidence.map(row => row.id), ["p1", "p3"]);
 assert.equal(result.inference, "none");
 assert.equal(result.epistemicStatus, "explicit-annotation-only");
});

test("retrieves the event interval between two explicitly ordered events", () => {
 const memory = buildNarrativeMemory(stories[0]);
 const result = retrieveNarrativeEvidence(memory, { afterEventId: "e2", beforeEventId: "e5" });
 assert.deepEqual(result.events.map(event => event.id), ["e3", "e4"]);
 assert.deepEqual(result.evidence.map(row => row.id), ["p2"]);
});

test("returns not-found rather than inventing evidence for unknown event or actor", () => {
 const memory = buildNarrativeMemory(stories[0]);
 assert.equal(retrieveNarrativeEvidence(memory, { eventId: "unknown" }).status, "not-found");
 assert.equal(retrieveNarrativeEvidence(memory, { actor: "Unknown person" }).status, "not-found");
});

test("keeps insufficient-answer questions unanswered in narrative memory", () => {
 const memory = buildNarrativeMemory(stories[0]);
 const question = memory.questions.find(row => row.answerability === "insufficient");
 assert.ok(question);
 assert.equal(question.answer, null);
 assert.equal(question.epistemicStatus, "insufficient");
});

test("rejects duplicate events, invalid chronology and evidence outside the story", () => {
 const duplicate = structuredClone(stories[0]);
 duplicate.events[1].id = duplicate.events[0].id;
 assert.throws(() => buildNarrativeMemory(duplicate), /unique IDs/u);
 const chronology = structuredClone(stories[0]);
 chronology.events[1].order = 9;
 assert.throws(() => buildNarrativeMemory(chronology), /contiguous/u);
 const evidence = structuredClone(stories[0]);
 evidence.events[0].evidenceParagraphIds = ["external-paragraph"];
 assert.throws(() => buildNarrativeMemory(evidence), /local paragraph evidence/u);
});

test("rejects unresolved question references and does not infer causal relations", () => {
 const invalid = structuredClone(stories[0]);
 invalid.questions[0].requiredEventIds = ["not-in-this-story"];
 assert.throws(() => buildNarrativeMemory(invalid), /resolvable evidence/u);
 const memory = buildNarrativeMemory(stories[0]);
 assert.equal(memory.inferencePolicy.temporalOrder, "explicit-event-order-only");
 assert.equal(memory.inferencePolicy.identity, "exact-annotated-actor-label-only");
});
