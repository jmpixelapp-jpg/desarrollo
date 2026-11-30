import test from "node:test";
import assert from "node:assert/strict";
import {
  createEditorialFinding, EDITORIAL_FINDING_TAXONOMY_VERSION,
  FINDING_DOMAINS, FINDING_CATEGORIES, FINDING_SEVERITIES, FINDING_SCOPES, FINDING_REVIEW_STATES
} from "../dist/index.js";

const text = "La casa casa estaba vacía.";
const snapshot = Object.freeze({ projectId: "project-a", documentId: "document-a", revision: 4, language: "es", sourceFormat: "txt", text });
const evidence = Object.freeze([{ projectId: "project-a", documentId: "document-a", revision: 4, start: 8, end: 12, excerpt: "casa" }]);
function finding(overrides = {}) {
  return createEditorialFinding(snapshot, {
    id: "finding-1", status: "candidate", domain: "linguistic", category: "repetition",
    severity: "minor", scope: "sentence", impact: "Puede ser una repetición involuntaria.",
    evidence, explanation: "La misma palabra aparece dos veces.",
    limitations: ["El contexto puede justificar la repetición."],
    extractor: { name: "test", version: "1.0.0" }, ...overrides
  });
}

test("exports versioned finite vocabularies", () => {
  assert.equal(EDITORIAL_FINDING_TAXONOMY_VERSION, "1.0.0");
  assert.ok(FINDING_DOMAINS.includes("continuity"));
  assert.ok(FINDING_CATEGORIES.includes("open-thread"));
  assert.ok(FINDING_SEVERITIES.includes("critical"));
  assert.ok(FINDING_SCOPES.includes("chapter"));
  assert.ok(FINDING_REVIEW_STATES.includes("intentionally-open"));
});
test("creates a normalized finding compatible with the common envelope", () => {
  const result = finding({ confidence: 0.7, recommendation: "Revisar la repetición." });
  assert.equal(result.kind, "literary-quality.editorial-finding");
  assert.equal(result.status, "candidate");
  assert.equal(result.value.domain, "linguistic");
  assert.equal(result.value.severity, "minor");
  assert.equal(result.value.reviewState, "unreviewed");
  assert.equal(result.value.taxonomyVersion, "1.0.0");
  assert.equal(result.evidence[0].excerpt, "casa");
  assert.equal(result.confidence, 0.7);
  assert.equal(result.value.recommendation, "Revisar la repetición.");
});
test("keeps human review state separate from evidence status", () => {
  const result = finding({ status: "ambiguous", reviewState: "intentionally-open" });
  assert.equal(result.status, "ambiguous");
  assert.equal(result.value.reviewState, "intentionally-open");
});
test("preserves the snapshot and freezes returned structures", () => {
  const before = snapshot.text;
  const result = finding();
  assert.equal(snapshot.text, before);
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.value));
  assert.ok(Object.isFrozen(result.evidence));
  assert.ok(Object.isFrozen(result.evidence[0]));
  assert.ok(Object.isFrozen(result.limitations));
  assert.throws(() => result.evidence.push(evidence[0]), TypeError);
});
test("rejects evidence from another project, document or revision", () => {
  assert.throws(() => finding({ evidence: [{ ...evidence[0], projectId: "other" }] }), /otro proyecto/);
  assert.throws(() => finding({ evidence: [{ ...evidence[0], documentId: "other" }] }), /otro proyecto/);
  assert.throws(() => finding({ evidence: [{ ...evidence[0], revision: 3 }] }), /otro proyecto/);
});
test("rejects negative, reversed and out-of-range UTF-16 offsets", () => {
  assert.throws(() => finding({ evidence: [{ ...evidence[0], start: -1 }] }), /offsets UTF-16/);
  assert.throws(() => finding({ evidence: [{ ...evidence[0], end: 7 }] }), /offsets UTF-16/);
  assert.throws(() => finding({ evidence: [{ ...evidence[0], end: text.length + 1 }] }), /offsets UTF-16/);
});
test("rejects excerpts that do not match the exact source slice", () => {
  assert.throws(() => finding({ evidence: [{ ...evidence[0], excerpt: "casa " }] }), /no coincide/);
});
test("validates confidence and controlled taxonomy values", () => {
  assert.throws(() => finding({ confidence: -0.1 }), /confidence/);
  assert.throws(() => finding({ confidence: 1.1 }), /confidence/);
  assert.throws(() => finding({ severity: "urgent" }), /severity/);
  assert.throws(() => finding({ domain: "narrative" }), /domain/);
  assert.throws(() => finding({ category: "invented" }), /category/);
  assert.throws(() => finding({ scope: "book" }), /scope/);
  assert.throws(() => finding({ reviewState: "auto-fixed" }), /reviewState/);
});
test("requires evidence and meaningful explanation metadata", () => {
  assert.throws(() => finding({ evidence: [] }), /evidence/);
  assert.throws(() => finding({ explanation: " " }), /explanation/);
  assert.throws(() => finding({ impact: "" }), /impact/);
  assert.throws(() => finding({ extractor: { name: "", version: "1" } }), /extractor.name/);
  assert.throws(() => finding({ limitations: [1] }), /limitations/);
});
test("supports multiple exact evidence fragments from the same revision", () => {
  const multi = [evidence[0], { projectId: "project-a", documentId: "document-a", revision: 4, start: 0, end: 2, excerpt: "La" }];
  const result = finding({ evidence: multi, status: "supported", severity: "moderate", scope: "paragraph" });
  assert.equal(result.evidence.length, 2);
  assert.equal(result.status, "supported");
});
test("does not apply recommendations or rewrite source text", () => {
  const result = finding({ recommendation: "Sugerir una alternativa." });
  assert.equal(snapshot.text, text);
  assert.equal(result.value.recommendation, "Sugerir una alternativa.");
});
