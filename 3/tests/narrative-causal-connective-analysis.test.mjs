import test from "node:test";
import assert from "node:assert/strict";
import { analyzeNarrativeSignals } from "../dist/narrative-signal-analysis.js";
import { analyzeNarrativeCausalConnectives, NARRATIVE_CAUSAL_CONNECTIVES } from "../dist/narrative-causal-connective-analysis.js";

const make = (language, text) => ({ projectId:"p", documentId:"d", revision:1, language, text, sourceFormat:"txt" });
const analyze = (language, text) => {
  const snapshot = make(language, text);
  const signalReport = analyzeNarrativeSignals({ requestId:"causal-"+language, snapshot });
  return { snapshot, report: analyzeNarrativeCausalConnectives({ snapshot, signalReport }) };
};

test("declares causal connective inventories for all 30 target language codes", () => {
  assert.equal(Object.keys(NARRATIVE_CAUSAL_CONNECTIVES).length, 30);
  for (const [language, markers] of Object.entries(NARRATIVE_CAUSAL_CONNECTIVES)) {
    assert.ok(markers.length > 0, language);
    assert.equal(analyze(language, "").report.candidateCount, 0);
  }
});

test("preserves both clauses and unresolved direction for a Spanish causal connective", () => {
  const text = "La puerta se abrió porque Ana encontró la llave.";
  const { snapshot, report } = analyze("es", text);
  assert.equal(report.candidateCount, 1);
  const item = report.candidates[0];
  assert.equal(item.status, "candidate");
  assert.equal(item.direction, "unresolved");
  assert.equal(item.markerEvidence.excerpt, "porque");
  assert.equal(item.leftClauseEvidence.excerpt, "La puerta se abrió");
  assert.equal(item.rightClauseEvidence.excerpt, "Ana encontró la llave");
  for (const evidence of [item.markerEvidence, item.leftClauseEvidence, item.rightClauseEvidence]) {
    assert.equal(snapshot.text.slice(evidence.start, evidence.end), evidence.excerpt);
  }
});

test("detects Portuguese and Japanese causal markers without translating text", () => {
  const pt = analyze("pt", "Ela saiu porque estava tarde.").report;
  assert.equal(pt.candidates[0].markerEvidence.excerpt, "porque");
  const ja = analyze("ja", "雨が降ったので、試合は中止になった。").report;
  assert.ok(ja.candidates.some(x => x.markerEvidence.excerpt === "ので"));
});

test("does not create a relation candidate when one side of the connective is empty", () => {
  const report = analyze("en", "Because the storm.").report;
  assert.equal(report.candidateCount, 0);
  assert.equal(report.insufficientEvidenceCount, 1);
});

test("rejects signal reports from another document revision", () => {
  const snapshot = make("es", "No vino porque llovía.");
  const signalReport = analyzeNarrativeSignals({ requestId:"mismatch", snapshot });
  assert.throws(() => analyzeNarrativeCausalConnectives({
    snapshot: { ...snapshot, revision: 2 }, signalReport
  }), /exactamente al snapshot/u);
});

test("keeps the source unchanged and reports candidate rather than confirmed causality", () => {
  const text = "The bridge collapsed; consequently, the road closed.";
  const { report } = analyze("en", text);
  assert.equal(report.candidates[0].status, "candidate");
  assert.equal(report.candidates[0].direction, "unresolved");
  assert.ok(report.limitations.some(x => x.includes("no es análisis sintáctico")));
});
