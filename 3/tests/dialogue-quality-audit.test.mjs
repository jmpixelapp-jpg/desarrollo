import test from "node:test";
import assert from "node:assert/strict";
import { auditDialogueQuality } from "../dist/index.js";

const text = "¿Vienes mañana? Sí, estaré allí. La misma frase. La misma frase. " +
  "Esta intervención contiene bastantes palabras para superar el umbral de longitud que hemos configurado para este ejemplo de diálogo extenso y deliberadamente prolongado.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt };
}
function utterance(id, excerpt, overrides = {}, from = 0) {
  return { utteranceId: id, speakerId: "ana", sceneId: "s1",
    turnOrder: 1, status: "supported", kind: "statement",
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(utterances, overrides = {}) {
  return auditDialogueQuality({ requestId: "quality", snapshot, utterances, ...overrides });
}

test("flags identical normalized utterances without claiming semantic redundancy", () => {
  const result = audit([
    utterance("a", "La misma frase.", {}, 33),
    utterance("b", "La misma frase.", { speakerId: "luis", turnOrder: 2 }, 49)
  ]);
  assert.ok(result.signals.some(item => item.reason === "repeated-identical-utterance"));
});

test("normalizes case and punctuation for exact repetition", () => {
  const customText = "¡Vete ahora! vete ahora.";
  const customSnapshot = { ...snapshot, text: customText };
  const ev = (excerpt, start) => ({ projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt });
  const result = auditDialogueQuality({ requestId: "q", snapshot: customSnapshot,
    utterances: [
      { utteranceId: "a", speakerId: "ana", sceneId: "s", turnOrder: 1, status: "supported", kind: "statement", evidence: ev("¡Vete ahora!", 0) },
      { utteranceId: "b", speakerId: "luis", sceneId: "s", turnOrder: 2, status: "supported", kind: "statement", evidence: ev("vete ahora.", 13) }
    ] });
  assert.ok(result.signals.some(item => item.reason === "repeated-identical-utterance"));
});

test("flags long monologues using configurable threshold", () => {
  const result = audit([utterance("long", "Esta intervención contiene bastantes palabras para superar el umbral de longitud que hemos configurado para este ejemplo de diálogo extenso y deliberadamente prolongado.", {}, 65)], { monologueWordThreshold: 10 });
  assert.ok(result.signals.some(item => item.reason === "long-monologue"));
});

test("does not flag a short turn as a monologue", () => {
  const result = audit([utterance("short", "¿Vienes mañana?")], { monologueWordThreshold: 10 });
  assert.ok(!result.signals.some(item => item.reason === "long-monologue"));
});

test("flags questions without an explicitly linked later answer in the same scene", () => {
  const result = audit([utterance("q", "¿Vienes mañana?", { kind: "question" })]);
  assert.equal(result.signals[0].reason, "question-without-linked-answer-in-scene");
});

test("accepts an explicitly linked answer after the question", () => {
  const result = audit([
    utterance("q", "¿Vienes mañana?", { kind: "question", turnOrder: 1 }),
    utterance("a", "Sí, estaré allí.", { kind: "answer", replyToUtteranceId: "q", turnOrder: 2 }, 16)
  ]);
  assert.ok(!result.signals.some(item => item.reason === "question-without-linked-answer-in-scene"));
});

test("does not treat an answer in another scene as closing the question", () => {
  const result = audit([
    utterance("q", "¿Vienes mañana?", { kind: "question" }),
    utterance("a", "Sí, estaré allí.", { kind: "answer", replyToUtteranceId: "q", sceneId: "s2", turnOrder: 2 }, 16)
  ]);
  assert.ok(result.signals.some(item => item.reason === "question-without-linked-answer-in-scene"));
});

test("does not infer answers from adjacent turns", () => {
  const result = audit([
    utterance("q", "¿Vienes mañana?", { kind: "question", turnOrder: 1 }),
    utterance("a", "Sí, estaré allí.", { kind: "statement", turnOrder: 2 }, 16)
  ]);
  assert.ok(result.signals.some(item => item.reason === "question-without-linked-answer-in-scene"));
});

test("builds speaker profiles without judging a short sample", () => {
  const result = audit([
    utterance("a", "¿Vienes mañana?", { speakerId: "ana" }),
    utterance("b", "Sí, estaré allí.", { speakerId: "luis", turnOrder: 2 }, 16)
  ]);
  assert.equal(result.speakerProfiles.length, 2);
  assert.ok(!result.signals.some(item => item.reason === "possible-voice-similarity"));
});

test("voice similarity requires sufficient samples and can be thresholded", () => {
  const words = Array.from({ length: 45 }, (_, i) => "palabra" + i).join(" ");
  const sourceText = words + " " + words;
  const customSnapshot = { ...snapshot, text: sourceText };
  const make = (id, speakerId, start) => ({ utteranceId: id, speakerId, sceneId: "s",
    turnOrder: start, status: "supported", kind: "statement",
    evidence: { projectId: "p", documentId: "d", revision: 2, start,
      end: start + words.length, excerpt: words } });
  const result = auditDialogueQuality({ requestId: "q", snapshot: customSnapshot,
    utterances: [make("a", "ana", 0), make("b", "luis", words.length + 1)],
    voiceSimilarityThreshold: 0.8 });
  assert.ok(result.signals.some(item => item.reason === "possible-voice-similarity"));
});

test("isolates scenes and reports aggregate counts", () => {
  const result = audit([
    utterance("a", "La misma frase.", { sceneId: "s1" }, 34),
    utterance("b", "La misma frase.", { sceneId: "s2", turnOrder: 2 }, 49)
  ]);
  assert.equal(result.indexedScenes, 2);
  assert.ok(!result.signals.some(item => item.reason === "repeated-identical-utterance"));
});

test("excludes ambiguous turns", () => {
  const result = audit([utterance("a", "¿Vienes mañana?", { status: "ambiguous", kind: "question" })]);
  assert.equal(result.excludedAmbiguousUtterances, 1);
  assert.equal(result.indexedUtterances, 0);
});

test("rejects invalid evidence, duplicate IDs, and invalid thresholds", () => {
  assert.throws(() => audit([utterance("a", "¿Vienes mañana?", {
    evidence: { ...evidence("¿Vienes mañana?"), revision: 9 }
  })]), /snapshot/u);
  assert.throws(() => audit([
    utterance("same", "¿Vienes mañana?"),
    utterance("same", "Sí, estaré allí.", {}, 16)
  ]), /utteranceId duplicado/u);
  assert.throws(() => audit([], { monologueWordThreshold: 0 }), /monologueWordThreshold/u);
  assert.throws(() => audit([], { voiceSimilarityThreshold: 2 }), /voiceSimilarityThreshold/u);
});

test("rejects oversized snapshots before processing utterances", () => {
  const oversized = { ...snapshot, text: "x".repeat(2_000_001) };
  assert.throws(() => auditDialogueQuality({ requestId: "q", snapshot: oversized, utterances: [] }), /2.000.000/u);
});

test("returns frozen deterministic results and never mutates manuscript", () => {
  const before = snapshot.text;
  const events = [utterance("q", "¿Vienes mañana?", { kind: "question" })];
  const result = audit(events);
  assert.deepEqual(result, audit(events));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.signals));
  assert.equal(snapshot.text, before);
});
