import test from "node:test";
import assert from "node:assert/strict";
import { encodeReviewedObjectEventMemoryQuery } from "../dist/narrative-neural-reviewed-event-memory-bridge.js";

const text = "Ana perdió la llave. Ana encontró la llave. Ana guardó la llave. ¿Quién la guardó?";
const snapshot = { projectId: "work-1", documentId: "chapter-1", revision: 3, language: "es", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  return { projectId: snapshot.projectId, documentId: snapshot.documentId,
    revision: snapshot.revision, start, end: start + excerpt.length, excerpt };
}
const events = [
  { eventId: "event-lost", objectId: "key", timelineId: "main", chronologyOrder: 1,
    status: "supported", eventKind: "lost", evidence: evidence("perdió la llave") },
  { eventId: "event-found", objectId: "key", timelineId: "main", chronologyOrder: 2,
    status: "supported", eventKind: "found", evidence: evidence("encontró la llave") },
  { eventId: "event-kept", objectId: "key", timelineId: "main", chronologyOrder: 3,
    status: "supported", eventKind: "used", evidence: evidence("guardó la llave") }
];
function review(reviewerId, reviewId, reviewedEvents = events) {
  return { reviewerId, reviewId, reviewedAt: "2026-12-12T12:00:00Z",
    review: { batch: { contractVersion: "0.1.0", projectId: snapshot.projectId,
      documentId: snapshot.documentId, revision: snapshot.revision, events: reviewedEvents,
      supportedCount: reviewedEvents.length, ambiguousCount: 0 },
      confirmedCount: reviewedEvents.length, rejectedCount: 0, pendingCount: 0,
      discoveryStatus: "complete", discoveryWarnings: [], discoveryOmissions: [] } };
}
function request(overrides = {}) {
  const consumedFragments = [];
  const engine = {
    supportsLanguageVariant: () => true,
    createInitialMemoryState: () => ({ hiddenState: Array(8).fill(0), modelVersion: "fixture-encoder-v1" }),
    advanceMemory: (fragment, _language, _variant, state) => {
      consumedFragments.push(fragment);
      return ({
      hiddenState: state.hiddenState.map((value, index) =>
        Math.max(-1, Math.min(1, value * 0.5 + ((fragment.charCodeAt(index % fragment.length) % 31) - 15) / 100))),
      modelVersion: "fixture-encoder-v1"
    });
    }
  };
  return {
    engine, consumedFragments, snapshot, firstReview: review("reviewer-a", "review-a"),
    secondReview: review("reviewer-b", "review-b"),
    adjudication: { adjudicationId: "adjudication-1",
      reviewerReferences: ["reviewer-a", "reviewer-b"], objectId: "key", timelineId: "main",
      goldEventId: "event-kept", queryText: "¿Quién la guardó?",
      queryEvidenceId: "query-evidence-1", queryEvidence: evidence("¿Quién la guardó?"),
      querySequenceIndex: 20 },
    queryId: "query-1", workId: "work-1", sourceId: "source-1",
    variant: "es", continuityId: "continuity-1", split: "train",
    ...overrides
  };
}

test("convierte dos revisiones concordantes y gold adjudicado en estados recurrentes", () => {
  const input = request({ canonicalWorkId: "canonical-work-reviewed-1" });
  const group = encodeReviewedObjectEventMemoryQuery(input);
  assert.equal(group.origin, "project-original");
  assert.equal(group.canonicalWorkId, "canonical-work-reviewed-1");
  assert.equal(group.annotation.status, "human-adjudicated");
  assert.equal(group.annotation.adjudicationId, "adjudication-1");
  assert.deepEqual(group.candidates.map(item => item.factId),
    ["event-lost", "event-found", "event-kept"]);
  assert.deepEqual(group.candidates.map(item => item.answer), [false, false, true]);
  assert.equal(group.querySequenceIndex, 20);
  assert.ok(group.candidates.every(item => item.factState.length === 8));
  assert.ok(input.consumedFragments.some(fragment => fragment.includes("Ana ")));
  assert.ok(input.consumedFragments.some(fragment => fragment.includes(". Ana ")));
  assert.ok(input.consumedFragments.includes("perdió la llave"));
  assert.ok(input.consumedFragments.includes("encontró la llave"));
  assert.ok(input.consumedFragments.includes("guardó la llave"));
});

test("rechaza revisiones que discrepan sobre evidencia o cronología", () => {
  const changed = events.map(item => ({ ...item }));
  changed[1] = { ...changed[1], chronologyOrder: 8 };
  assert.throws(() => encodeReviewedObjectEventMemoryQuery(request({
    secondReview: review("reviewer-b", "review-b", changed)
  })), /discrepan/u);
});

test("rechaza eventos ambiguos aunque aparezcan en una revisión", () => {
  const ambiguous = events.map(item => ({ ...item }));
  ambiguous[0] = { ...ambiguous[0], status: "ambiguous" };
  assert.throws(() => encodeReviewedObjectEventMemoryQuery(request({
    firstReview: review("reviewer-a", "review-a", ambiguous)
  })), /ambiguo/u);
});

test("rechaza adjudicación que no referencia ambos revisores", () => {
  assert.throws(() => encodeReviewedObjectEventMemoryQuery(request({
    adjudication: { ...request().adjudication, reviewerReferences: ["reviewer-a"] }
  })), /ambos revisores/u);
});

test("rechaza evidencia cuyo fragmento no coincide exactamente con el snapshot", () => {
  const changed = events.map(item => ({ ...item }));
  changed[2] = { ...changed[2], evidence: { ...changed[2].evidence, excerpt: "texto alterado" } };
  assert.throws(() => encodeReviewedObjectEventMemoryQuery(request({
    firstReview: review("reviewer-a", "review-a", changed),
    secondReview: review("reviewer-b", "review-b", changed)
  })), /evidencia revisada/u);
});

test("rechaza cronología empatada en vez de imponer orden", () => {
  const tied = events.map(item => ({ ...item }));
  tied[1] = { ...tied[1], chronologyOrder: 1 };
  const second = tied.map(item => ({ ...item }));
  assert.throws(() => encodeReviewedObjectEventMemoryQuery(request({
    firstReview: review("reviewer-a", "review-a", tied),
    secondReview: review("reviewer-b", "review-b", second)
  })), /empates/u);
});

test("preserva el orden textual sin confundirlo con la cronología de la historia", () => {
  const flashback = events.map(item => ({ ...item }));
  flashback[0] = { ...flashback[0], chronologyOrder: 2 };
  flashback[1] = { ...flashback[1], chronologyOrder: 1 };
  const group = encodeReviewedObjectEventMemoryQuery(request({
    firstReview: review("reviewer-a", "review-a", flashback),
    secondReview: review("reviewer-b", "review-b", flashback)
  }));
  assert.deepEqual(group.candidates.map(item => item.factId),
    ["event-lost", "event-found", "event-kept"]);
});

test("rechaza preguntas ubicadas antes de los eventos en el documento", () => {
  const early = { ...evidence("¿Quién la guardó?"), start: 0, end: 17 };
  assert.throws(() => encodeReviewedObjectEventMemoryQuery(request({
    adjudication: { ...request().adjudication, queryEvidence: early }
  })), /snapshot/u);
});


test("rejects malformed canonical work identities at the reviewed-event boundary",()=>{
  assert.throws(()=>encodeReviewedObjectEventMemoryQuery(request({canonicalWorkId:"  "})),
    /canonicalWorkId debe ser una identidad canónica/u);
});
