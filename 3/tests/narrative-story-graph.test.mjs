import test from "node:test";
import assert from "node:assert/strict";
import { validateNarrativeStoryGraph } from "../dist/narrative-story-graph.js";

const s1 = "Ana llegó al puerto.";
const s2 = "Luis dijo: Pasa, ella te esperaba.";
const span = (segmentId, text, quote) => {
  const start = text.indexOf(quote);
  if (start < 0) throw new Error("Fixture quote not found");
  return { segmentId, start, end: start + quote.length, quote };
};
function graph() {
  return {
    workId: "work-1", storyId: "story-1",
    segments: [
      { id: "s1", text: s1, sequenceIndex: 0 },
      { id: "s2", text: s2, sequenceIndex: 1 }
    ],
    characters: [
      { id: "ana", canonicalName: "Ana", aliases: ["ella"] },
      { id: "luis", canonicalName: "Luis", aliases: [] }
    ],
    events: [
      { id: "e1", segmentId: "s1", description: "Ana llega al puerto", participantIds: ["ana"], evidence: [span("s1", s1, s1)], storyTimeOrder: 1 },
      { id: "e2", segmentId: "s2", description: "Luis recibe a Ana", participantIds: ["ana", "luis"], evidence: [span("s2", s2, s2)], storyTimeOrder: 2 }
    ],
    references: [
      { id: "r1", segmentId: "s2", surface: "ella", targetKind: "character", targetId: "ana", evidence: span("s2", s2, "ella") }
    ],
    dialogueTurns: [
      { id: "d1", segmentId: "s2", speakerId: "luis", quote: "Pasa", evidence: span("s2", s2, "Pasa") }
    ],
    memories: [
      { id: "m1", characterId: "ana", rememberedEventId: "e1", recallEventId: "e2", evidence: span("s2", s2, "ella") }
    ],
    temporalBefore: [
      { id: "t1", fromEventId: "e1", toEventId: "e2", evidence: span("s2", s2, "ella") }
    ],
    causal: [
      { id: "c1", fromEventId: "e1", toEventId: "e2", evidence: span("s2", s2, "ella") }
    ],
    coherenceClaims: [
      { id: "h1", segmentId: "s2", relatedEventIds: ["e1", "e2"], statement: "El recibimiento enlaza con la llegada.", evidence: span("s2", s2, "ella") }
    ]
  };
}

test("accepts a cross-task story graph with grounded links and evidence", () => {
  const report = validateNarrativeStoryGraph(graph());
  assert.equal(report.valid, true, JSON.stringify(report.issues));
  assert.equal(report.counts.characters, 2);
  assert.equal(report.counts.events, 2);
});

test("rejects unresolved references and fabricated evidence", () => {
  const value = graph();
  value.references[0].targetId = "unknown-character";
  value.dialogueTurns[0].evidence = { segmentId: "s2", start: 0, end: 5, quote: "Pasa" };
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "REFERENCE_UNRESOLVED"));
  assert.ok(report.issues.some(issue => issue.code === "EVIDENCE_INVALID"));
});

test("rejects temporal and causal cycles", () => {
  const value = graph();
  value.temporalBefore.push({ id: "t2", fromEventId: "e2", toEventId: "e1", evidence: span("s2", s2, "ella") });
  value.causal.push({ id: "c2", fromEventId: "e2", toEventId: "e1", evidence: span("s2", s2, "ella") });
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "TEMPORAL_CYCLE"));
  assert.ok(report.issues.some(issue => issue.code === "CAUSAL_CYCLE"));
});

test("rejects memory claims that reverse in-world chronology", () => {
  const value = graph();
  value.events[0].storyTimeOrder = 3;
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "MEMORY_TIME_CONTRADICTION"));
});

test("rejects a dialogue turn attributed to an unknown speaker", () => {
  const value = graph();
  value.dialogueTurns[0].speakerId = "unknown";
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "DIALOGUE_INVALID"));
});

test("rejects temporal edges that contradict explicit in-world timestamps without using narration order", () => {
  const value = graph();
  value.segments[0].sequenceIndex = 9;
  value.segments[1].sequenceIndex = 1;
  value.events[0].storyTimeOrder = 4;
  value.events[1].storyTimeOrder = 2;
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "TEMPORAL_TIME_CONTRADICTION"));
});

test("rejects causal edges whose cause is explicitly later than their effect", () => {
  const value = graph();
  value.events[0].storyTimeOrder = 5;
  value.events[1].storyTimeOrder = 2;
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "CAUSAL_TIME_CONTRADICTION"));
});

test("rejects event evidence cited from a different segment", () => {
  const value = graph();
  value.events[0].evidence = [span("s2", s2, "ella")];
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "EVIDENCE_CONTEXT_MISMATCH"));
});

test("rejects reference evidence detached from the reference's segment", () => {
  const value = graph();
  value.references[0].evidence = span("s1", s1, "Ana");
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "EVIDENCE_CONTEXT_MISMATCH"));
});

test("rejects relation evidence detached from both linked event segments", () => {
  const value = graph();
  value.segments.push({ id: "s3", text: "El cielo estaba gris.", sequenceIndex: 2 });
  value.temporalBefore[0].evidence = span("s3", "El cielo estaba gris.", "gris");
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "EVIDENCE_CONTEXT_MISMATCH"));
});

test("rejects memory evidence outside the recall event segment", () => {
  const value = graph();
  value.memories[0].evidence = span("s1", s1, "Ana");
  const report = validateNarrativeStoryGraph(value);
  assert.ok(report.issues.some(issue => issue.code === "EVIDENCE_CONTEXT_MISMATCH"));
});


test("reports malformed null graph entries without throwing", () => {
  const value = graph();
  value.segments.push(null);
  value.characters.push(null);
  value.events.push(null);
  value.references.push(null);
  value.dialogueTurns.push(null);
  value.memories.push(null);
  value.temporalBefore.push(null);
  value.causal.push(null);
  value.coherenceClaims.push(null);
  assert.doesNotThrow(() => validateNarrativeStoryGraph(value));
  const report = validateNarrativeStoryGraph(value);
  assert.equal(report.valid, false);
  assert.ok(report.issues.some(issue => issue.code === "ID_INVALID"));
});


test("validates long chronological chains without recursive call-stack growth", () => {
  const count = 12000;
  const segments = Array.from({ length: count }, (_, index) => ({
    id: "long-s" + index,
    text: "Event " + index + " happened.",
    sequenceIndex: index
  }));
  const events = segments.map((segment, index) => ({
    id: "long-e" + index,
    segmentId: segment.id,
    description: "Event " + index,
    participantIds: [],
    evidence: [span(segment.id, segment.text, segment.text)]
  }));
  const temporalBefore = Array.from({ length: count - 1 }, (_, index) => ({
    id: "long-t" + index,
    fromEventId: "long-e" + index,
    toEventId: "long-e" + (index + 1),
    evidence: span(segments[index + 1].id, segments[index + 1].text, segments[index + 1].text)
  }));
  const value = {
    workId: "long-work", storyId: "long-story", segments, events,
    characters: [], references: [], dialogueTurns: [], memories: [],
    temporalBefore, causal: [], coherenceClaims: []
  };
  assert.equal(validateNarrativeStoryGraph(value).valid, true);
});
