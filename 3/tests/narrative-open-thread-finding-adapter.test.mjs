import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptNarrativeOpenThreadReportToEditorialFindings,
  adaptEditorialFindingsForGlobalCoherence
} from "../dist/index.js";

const text = "Bruno prometió devolver el anillo. La deuda quedó saldada. El acreedor exigió el pago otra vez. Ana encontró una parte del mapa.";
const snapshot = { projectId: "p", documentId: "d", revision: 7,
  language: "es", sourceFormat: "txt", text };
function ev(excerpt) {
  const start = text.indexOf(excerpt);
  assert.notEqual(start, -1);
  return { documentId: "d", revision: 7, start, end: start + excerpt.length, excerpt };
}
function assessment(status = "unresolved-candidate", overrides = {}) {
  return {
    threadId: "promise-return-ring", kind: "promise", label: "Devolver el anillo",
    status, openingEvidence: [ev("Bruno prometió devolver el anillo.")],
    developmentEvidence: [], partialResolutionEvidence: [],
    resolutionEvidence: [], contradictionEvidence: [],
    firstChapterOrder: 1, lastChapterOrder: 1, interveningChapterOrders: [],
    conclusion: "No se aportó resolución verificable.",
    limitations: ["La asociación de evidencias procede de la fuente."],
    reviewStatus: "candidate", ...overrides
  };
}
function convert(assessments, reportOverrides = {}) {
  return adaptNarrativeOpenThreadReportToEditorialFindings({
    auditId: "open-thread-audit", snapshot,
    report: { assessments, status: "complete", inspectedThreads: assessments.length,
      ...reportOverrides }
  });
}

test("adapts unresolved promise as an informational editorial candidate", () => {
  const result = convert([assessment()]);
  assert.equal(result.status, "complete");
  assert.equal(result.convertedAssessmentCount, 1);
  assert.equal(result.findings[0].value.category, "unresolved-arc");
  assert.equal(result.findings[0].value.severity, "info");
  assert.equal(result.findings[0].status, "candidate");
  assert.equal(result.findings[0].value.reviewState, "unreviewed");
  assert.equal(result.findings[0].evidence[0].projectId, "p");
});

test("maps possible, partial and contradictory resolutions without declaring certainty", () => {
  const possible = convert([assessment("possible-resolution")]).findings[0];
  const partial = convert([assessment("partial-resolution")]).findings[0];
  const contradictory = convert([assessment("contradictory-evidence")]).findings[0];
  assert.equal(possible.value.severity, "info");
  assert.equal(possible.value.category, "plot-coherence");
  assert.equal(partial.value.category, "unresolved-arc");
  assert.equal(contradictory.value.category, "plot-coherence");
  assert.equal(contradictory.value.severity, "moderate");
  assert.ok([possible, partial, contradictory].every(x => x.status === "candidate"));
});

test("preserves every evidence role and chapter-order provenance", () => {
  const result = convert([assessment("contradictory-evidence", {
    developmentEvidence: [ev("La deuda quedó saldada.")],
    resolutionEvidence: [ev("La deuda quedó saldada.")],
    contradictionEvidence: [ev("El acreedor exigió el pago otra vez.")],
    firstChapterOrder: 1, lastChapterOrder: 5, interveningChapterOrders: [2, 3, 4]
  })]);
  const finding = result.findings[0];
  assert.equal(finding.evidence.length, 3);
  assert.match(finding.value.impact, /1–5/u);
  assert.match(finding.value.impact, /contradicción: 1/u);
  assert.match(finding.value.impact, /promise-return-ring/u);
});

test("skips evidence from another document, revision, or altered excerpt", () => {
  for (const bad of [
    { ...ev("Bruno prometió devolver el anillo."), documentId: "other" },
    { ...ev("Bruno prometió devolver el anillo."), revision: 6 },
    { ...ev("Bruno prometió devolver el anillo."), excerpt: "texto manipulado" }
  ]) {
    const result = convert([assessment("unresolved-candidate", {
      openingEvidence: [bad]
    })]);
    assert.equal(result.status, "partial");
    assert.equal(result.findings.length, 0);
    assert.equal(result.skippedAssessmentCount, 1);
  }
});

test("skips stale evidence and assessments with no usable evidence", () => {
  const stale = { ...ev("Bruno prometió devolver el anillo."), status: "stale" };
  const result = convert([
    assessment("unresolved-candidate", { openingEvidence: [stale] }),
    assessment("unresolved-candidate", {
      threadId: "empty-thread", openingEvidence: [], developmentEvidence: [],
      partialResolutionEvidence: [], resolutionEvidence: [], contradictionEvidence: []
    })
  ]);
  assert.equal(result.findings.length, 0);
  assert.equal(result.skippedAssessmentCount, 2);
});

test("reports partial coverage when upstream reaches its thread limit", () => {
  const result = convert([assessment()], { status: "limit-reached" });
  assert.equal(result.status, "partial");
  assert.ok(result.omissions.some(x => x.includes("alcanzó su límite")));
});

test("preserves source limitations and validates malformed report metadata", () => {
  const result = convert([assessment()]);
  assert.ok(result.limitations.includes("La asociación de evidencias procede de la fuente."));
  const malformed = convert([assessment("unresolved-candidate", {
    limitations: ["", 42]
  })]);
  assert.equal(malformed.status, "partial");
  assert.equal(malformed.skippedAssessmentCount, 1);
  assert.throws(() => convert([], { status: "unknown" }), /report de hilos/u);
});

test("does not duplicate thread identity and skips repeated thread assessments", () => {
  const result = convert([
    assessment(),
    assessment("possible-resolution")
  ]);
  assert.equal(result.findings.length, 1);
  assert.equal(result.skippedAssessmentCount, 1);
  assert.equal(result.status, "partial");
});

test("maps insufficient evidence to informational open-thread, not abandonment", () => {
  const result = convert([assessment("insufficient-evidence")]);
  assert.equal(result.findings[0].value.category, "open-thread");
  assert.equal(result.findings[0].value.severity, "info");
  assert.match(result.findings[0].value.impact, /no se infiere/u);
});

test("does not promote unreviewed source assessments to global coherence", () => {
  const findings = convert([assessment()]).findings;
  const result = adaptEditorialFindingsForGlobalCoherence(snapshot,
    findings.map(finding => ({ auditId: "open-thread-audit", finding,
      subjectIds: ["promise-return-ring"] })));
  assert.equal(result.observations.length, 0);
  assert.equal(result.skippedFindings[0].reason, "not-supported");
});

test("returns deterministic immutable output and keeps candidate review state", () => {
  const first = convert([assessment()]);
  const second = convert([assessment()]);
  assert.deepEqual(first, second);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.findings));
  assert.ok(Object.isFrozen(first.findings[0]));
  assert.equal(first.findings[0].value.reviewState, "unreviewed");
});

test("rejects invalid IDs, snapshot and assessment counts", () => {
  assert.throws(() => adaptNarrativeOpenThreadReportToEditorialFindings({
    auditId: "", snapshot, report: { assessments: [], status: "complete", inspectedThreads: 0 }
  }), /auditId/u);
  assert.throws(() => adaptNarrativeOpenThreadReportToEditorialFindings({
    auditId: "x", snapshot: { ...snapshot, revision: -1 },
    report: { assessments: [], status: "complete", inspectedThreads: 0 }
  }), /snapshot/u);
  assert.throws(() => convert(Array(10_001).fill(assessment())), /10.000/u);
});
