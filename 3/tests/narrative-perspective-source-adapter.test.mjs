import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativePerspectiveSources,
  adaptInformationExposureCandidate,
  adaptInformationConcealmentCandidate,
  auditNarrativePerspectives
} from "../dist/index.js";

const text = "El secreto permanecía oculto para Mara. La verdad se reveló al lector. Una sombra dejó una pista.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt };
}
function candidate(candidateId, excerpt, extra = {}) {
  const e = evidence(excerpt);
  return { candidateId, producer: "information-exposure",
    projectId: "p", documentId: "d", revision: 2, status: "candidate",
    evidence: { documentId: "d", revision: 2,
      start: e.start, end: e.end, excerpt: e.excerpt }, ...extra };
}
function annotation(sourceCandidateId, eventId, excerpt, extra = {}) {
  return { sourceCandidateId, eventId, perspectiveId: "reader",
    perspectiveKind: "reader", informationId: "secret-1",
    timelineId: "main", chronologyOrder: 10, status: "supported",
    eventKind: "revealed", evidence: evidence(excerpt), ...extra };
}
function adapt(sourceCandidates, annotations) {
  return adaptNarrativePerspectiveSources({ snapshot, sourceCandidates, annotations });
}

test("projects Area 2 exposure candidates without treating text exposure as reader knowledge", () => {
  const projected = adaptInformationExposureCandidate({
    id: "exposure-raw", projectId: "p", documentId: "d", revision: 2,
    reviewStatus: "candidate", signal: "truth-is-that",
    readerKnowledge: "not-established", focalization: "unresolved",
    evidence: candidate("raw", "La verdad se reveló al lector.").evidence
  });
  assert.equal(projected.producer, "information-exposure");
  assert.equal(projected.candidateId, "exposure-raw");
  assert.equal(projected.status, "candidate");
  assert.equal(projected.evidence.excerpt, "La verdad se reveló al lector.");
  assert.equal("readerKnowledge" in projected, false);
});

test("projects Area 2 concealment candidates without confirming deception or intent", () => {
  const projected = adaptInformationConcealmentCandidate({
    id: "concealment-raw", projectId: "p", documentId: "d", revision: 2,
    reviewStatus: "candidate", signal: "concealed-proposition",
    deceptionEstablished: false, intentEstablished: false,
    evidence: candidate("raw", "El secreto permanecía oculto para Mara.").evidence
  });
  assert.equal(projected.producer, "information-concealment");
  assert.equal(projected.candidateId, "concealment-raw");
  assert.equal(projected.status, "candidate");
  assert.equal("deceptionEstablished" in projected, false);
});

test("rejects upstream candidates outside the public candidate contract", () => {
  assert.throws(() => adaptInformationExposureCandidate({
    id: "invalid", projectId: "p", documentId: "d", revision: 2,
    reviewStatus: "confirmed",
    evidence: candidate("raw", "La verdad se reveló al lector.").evidence
  }), /DTO público/u);
});

test("bridges explicit source candidates to annotated perspective events", () => {
  const result = adapt(
    [candidate("exposure-1", "La verdad se reveló al lector.")],
    [annotation("exposure-1", "reveal-1", "La verdad se reveló al lector.")]
  );
  assert.equal(result.status, "complete");
  assert.equal(result.processedAnnotationCount, 1);
  assert.equal(result.events[0].eventKind, "revealed");
  assert.equal(result.events[0].chronologyOrder, 10);
  assert.equal(result.events[0].perspectiveKind, "reader");
  assert.equal(result.events[0].evidence.projectId, "p");
});

test("does not infer chronology from textual offsets", () => {
  const result = adapt(
    [candidate("exposure-1", "La verdad se reveló al lector.")],
    [annotation("exposure-1", "reveal-1", "La verdad se reveló al lector.",
      { chronologyOrder: 900 })]
  );
  assert.equal(result.events[0].chronologyOrder, 900);
  assert.notEqual(result.events[0].chronologyOrder, result.events[0].evidence.start);
});

test("excludes ambiguous source candidates and annotations linked to them", () => {
  const result = adapt(
    [candidate("ambiguous-source", "La verdad se reveló al lector.",
      { status: "ambiguous" })],
    [annotation("ambiguous-source", "reveal-1", "La verdad se reveló al lector.")]
  );
  assert.equal(result.events.length, 0);
  assert.equal(result.excludedAmbiguousSourceCandidateCount, 1);
  assert.equal(result.skippedAnnotationCount, 1);
});

test("skips annotations without a source candidate or with evidence outside it", () => {
  const result = adapt(
    [candidate("exposure-1", "La verdad se reveló al lector.")],
    [
      annotation("missing", "orphan", "La verdad se reveló al lector."),
      annotation("exposure-1", "outside", "Una sombra dejó una pista.")
    ]
  );
  assert.equal(result.status, "partial");
  assert.equal(result.events.length, 0);
  assert.equal(result.skippedAnnotationCount, 2);
});

test("rejects candidates from another project, revision or evidence snapshot", () => {
  assert.throws(() => adapt(
    [candidate("bad-project", "La verdad se reveló al lector.",
      { projectId: "other" })], []
  ), /snapshot|contrato/u);
  assert.throws(() => adapt(
    [candidate("bad-revision", "La verdad se reveló al lector.",
      { revision: 1 })], []
  ), /snapshot|contrato/u);
  assert.throws(() => adapt(
    [candidate("bad-evidence", "La verdad se reveló al lector.", {
      evidence: { ...candidate("tmp", "La verdad se reveló al lector.").evidence, revision: 1 }
    })], []
  ), /snapshot|contrato/u);
});

test("rejects duplicate source candidate and event identities", () => {
  const c = candidate("same", "La verdad se reveló al lector.");
  assert.throws(() => adapt([c, c], []), /candidateId duplicado/u);
  assert.throws(() => adapt([c], [
    annotation("same", "same-event", "La verdad se reveló al lector."),
    annotation("same", "same-event", "La verdad se reveló al lector.")
  ]), /eventId duplicado/u);
});

test("preserves ambiguous annotation status for audit-level exclusion", () => {
  const result = adapt(
    [candidate("exposure-1", "La verdad se reveló al lector.")],
    [annotation("exposure-1", "ambiguous-reveal", "La verdad se reveló al lector.",
      { status: "ambiguous" })]
  );
  assert.equal(result.events.length, 1);
  assert.equal(result.events[0].status, "ambiguous");
  const report = auditNarrativePerspectives({
    requestId: "perspective", snapshot, events: result.events
  });
  assert.equal(report.indexedEvents, 0);
  assert.equal(report.excludedAmbiguousEvents, 1);
});

test("keeps supported and ambiguous annotations tied to distinct explicit perspectives", () => {
  const result = adapt(
    [candidate("concealment-1", "El secreto permanecía oculto para Mara.",
      { producer: "information-concealment" }),
     candidate("exposure-1", "La verdad se reveló al lector.")],
    [
      annotation("concealment-1", "mara-conceal", "El secreto permanecía oculto para Mara.",
        { perspectiveId: "mara", perspectiveKind: "character",
          eventKind: "concealed", informationId: "secret-1", chronologyOrder: 1 }),
      annotation("exposure-1", "reader-reveal", "La verdad se reveló al lector.",
        { perspectiveId: "reader", perspectiveKind: "reader",
          eventKind: "revealed", informationId: "secret-1", chronologyOrder: 2 })
    ]
  );
  assert.deepEqual(result.events.map(x => [x.perspectiveKind, x.perspectiveId, x.eventKind]), [
    ["character", "mara", "concealed"], ["reader", "reader", "revealed"]
  ]);
});

test("returns deterministic immutable output and explicit limitations", () => {
  const input = [candidate("exposure-1", "La verdad se reveló al lector.")];
  const annotations = [annotation("exposure-1", "reveal-1", "La verdad se reveló al lector.")];
  const first = adapt(input, annotations);
  assert.deepEqual(first, adapt(input, annotations));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.events));
  assert.ok(Object.isFrozen(first.events[0]));
  assert.ok(first.limitations.some(x => x.includes("no se convierte en cronología diegética")));
});
