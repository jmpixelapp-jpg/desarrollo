import test from "node:test";
import assert from "node:assert/strict";
import {
  createEditorialFinding, createEditorialFindingAcrossSnapshots, EDITORIAL_FINDING_TAXONOMY_VERSION,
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
  assert.equal(EDITORIAL_FINDING_TAXONOMY_VERSION, "1.1.0");
  assert.ok(FINDING_DOMAINS.includes("continuity"));
  assert.ok(FINDING_CATEGORIES.includes("open-thread"));
  assert.ok(FINDING_SEVERITIES.includes("critical"));
  assert.ok(FINDING_SCOPES.includes("chapter"));
  assert.ok(FINDING_REVIEW_STATES.includes("intentionally-open"));
});
test("creates a normalized finding compatible with the common envelope", () => {
  const result = finding({ recommendation: "Revisar la repetición." });
  assert.equal(result.kind, "literary-quality.editorial-finding");
  assert.equal(result.status, "candidate");
  assert.equal(result.value.domain, "linguistic");
  assert.equal(result.value.severity, "minor");
  assert.equal(result.value.reviewState, "unreviewed");
  assert.equal(result.value.taxonomyVersion, "1.1.0");
  assert.equal(result.evidence[0].excerpt, "casa");
  assert.equal(Object.hasOwn(result, "confidence"), false);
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
test("rejects primary evidence ranges that split UTF-16 surrogate pairs", () => {
  const unicodeSnapshot = Object.freeze({
    projectId: "project-a", documentId: "unicode-document", revision: 1,
    language: "und", sourceFormat: "txt", text: "A🙂B"
  });
  const base = {
    id: "unicode-finding", status: "candidate", domain: "style", category: "clarity",
    severity: "minor", scope: "token", impact: "Comprobar rango Unicode.",
    explanation: "La evidencia debe abarcar caracteres completos.", limitations: [],
    extractor: { name: "test", version: "1.0.0" }
  };
  for (const [start, end] of [[1, 2], [2, 3]]) {
    assert.throws(() => createEditorialFinding(unicodeSnapshot, {
      ...base, evidence: [{
        projectId: "project-a", documentId: "unicode-document", revision: 1,
        start, end, excerpt: unicodeSnapshot.text.slice(start, end)
      }]
    }), /offsets UTF-16/u);
  }
  const valid = createEditorialFinding(unicodeSnapshot, {
    ...base, evidence: [{
      projectId: "project-a", documentId: "unicode-document", revision: 1,
      start: 1, end: 3, excerpt: "🙂"
    }]
  });
  assert.equal(valid.evidence[0].excerpt, "🙂");
});
test("rejects excerpts that do not match the exact source slice", () => {
  assert.throws(() => finding({ evidence: [{ ...evidence[0], excerpt: "casa " }] }), /no coincide/);
});
test("validates confidence and controlled taxonomy values", () => {
  assert.throws(() => finding({ confidence: 0.7 }), /calibración documentada/);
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

const profileSnapshot = Object.freeze({
  projectId: "project-a", documentId: "profile-document", revision: 2,
  language: "es", sourceFormat: "txt", text: "Mara is brave."
});
const relatedEvidence = Object.freeze([{
  projectId: "project-a", documentId: "profile-document", revision: 2,
  start: 8, end: 13, excerpt: "brave",
  relationKind: "approved-profile-source", sourceId: "profile-review-1"
}]);
function crossFinding(overrides = {}) {
  return createEditorialFindingAcrossSnapshots(snapshot, [profileSnapshot], {
    id: "finding-cross-1", status: "candidate", domain: "continuity",
    category: "ambiguity", severity: "moderate", scope: "document",
    impact: "La descripción coincide con más de un perfil.",
    evidence, relatedEvidence,
    explanation: "La identidad descriptiva sigue sin resolverse.",
    limitations: ["La coincidencia no confirma identidad."],
    extractor: { name: "cross-document-test", version: "1.0.0" },
    ...overrides
  });
}

test("creates findings with separately validated cross-document related evidence", () => {
  const result = crossFinding();
  assert.equal(result.evidence[0].documentId, "document-a");
  assert.equal(result.value.relatedEvidence.length, 1);
  assert.equal(result.value.relatedEvidence[0].documentId, "profile-document");
  assert.equal(result.value.relatedEvidence[0].excerpt, "brave");
  assert.equal(result.value.relatedEvidence[0].relationKind, "approved-profile-source");
  assert.equal(result.value.relatedEvidence[0].sourceId, "profile-review-1");
  assert.ok(Object.isFrozen(result.value.relatedEvidence));
  assert.ok(Object.isFrozen(result.value.relatedEvidence[0]));
});
test("rejects related evidence from another project or without an exact snapshot", () => {
  assert.throws(() => crossFinding({
    relatedEvidence: [{ ...relatedEvidence[0], projectId: "other" }]
  }), /metadatos u offsets inválidos/u);
  assert.throws(() => createEditorialFindingAcrossSnapshots(snapshot, [], {
    id: "x", status: "candidate", domain: "continuity", category: "ambiguity",
    severity: "minor", scope: "document", impact: "x", evidence,
    relatedEvidence, explanation: "x", limitations: [],
    extractor: { name: "test", version: "1" }
  }), /instantánea exacta/u);
  assert.throws(() => crossFinding({
    relatedEvidence: [{ ...relatedEvidence[0], revision: 99 }]
  }), /instantánea exacta/u);
});
test("rejects related evidence with out-of-range offsets and altered excerpts", () => {
  assert.throws(() => crossFinding({
    relatedEvidence: [{ ...relatedEvidence[0], end: 999 }]
  }), /offsets UTF-16/u);
  assert.throws(() => crossFinding({
    relatedEvidence: [{ ...relatedEvidence[0], excerpt: "other" }]
  }), /no coincide/u);
});
test("rejects duplicate related snapshots and duplicate related evidence", () => {
  assert.throws(() => createEditorialFindingAcrossSnapshots(snapshot,
    [profileSnapshot, profileSnapshot], {
      id: "x", status: "candidate", domain: "continuity", category: "ambiguity",
      severity: "minor", scope: "document", impact: "x", evidence,
      relatedEvidence, explanation: "x", limitations: [],
      extractor: { name: "test", version: "1" }
    }), /duplicada/u);
  assert.throws(() => crossFinding({
    relatedEvidence: [relatedEvidence[0], relatedEvidence[0]]
  }), /duplicada/u);
});
test("rejects unknown relation kinds, invalid source timestamps and missing related evidence", () => {
  assert.throws(() => crossFinding({
    relatedEvidence: [{ ...relatedEvidence[0], relationKind: "invented" }]
  }), /metadatos u offsets inválidos/u);
  assert.throws(() => crossFinding({
    relatedEvidence: [{ ...relatedEvidence[0], sourceTimestamp: -1 }]
  }), /metadatos u offsets inválidos/u);
  assert.throws(() => crossFinding({ relatedEvidence: [] }), /relatedEvidence/u);
});
test("keeps the original single-snapshot factory strict and backwards-compatible", () => {
  assert.throws(() => finding({
    evidence: [evidence[0], {
      projectId: "project-a", documentId: "profile-document",
      revision: 2, start: 8, end: 13, excerpt: "brave"
    }]
  }), /otro proyecto|otra revisión/u);
  assert.equal(finding().value.relatedEvidence, undefined);
});
