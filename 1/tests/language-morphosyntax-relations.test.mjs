import test from "node:test";
import assert from "node:assert/strict";
import { reconcileLanguageMorphosyntax } from "../dist/index.js";

const TEXT = "Mara sees moon.";

function syntaxCandidate(entryId = "syntax-1", overrides = {}) {
  const tokens = [
    { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
    { id: 2, startUtf16: 5, endUtf16: 9, text: "sees", lemma: "see", upos: "VERB" },
    { id: 3, startUtf16: 10, endUtf16: 14, text: "moon", lemma: "moon", upos: "NOUN" }
  ];
  const dependencies = [
    { dependentId: 1, headId: 2, relation: "nsubj" },
    { dependentId: 2, headId: 0, relation: "root" },
    { dependentId: 3, headId: 2, relation: "obj" }
  ];
  return {
    entryId,
    annotationKind: "dependency-tree",
    tokens: overrides.tokens ?? tokens,
    dependencies: overrides.dependencies ?? dependencies,
    constituents: [],
    clauses: [],
    resourceId: "syntax-resource-en",
    provenance: {
      sourceReference: "project-original:test-fixture",
      reviewEvidenceReference: "test-fixture-only",
      reviewerReferences: ["reviewer-a", "reviewer-b"],
      reviewedAt: "2026-12-04T00:00:00.000Z",
      resourceSha256: "a".repeat(64)
    }
  };
}

function syntaxSentence({
  status = "analyzed",
  candidates = [syntaxCandidate()],
  text = TEXT
} = {}) {
  return {
    index: 0,
    startUtf16: 0,
    endUtf16: text.length,
    text,
    status,
    candidates
  };
}

function morphologyResult(overrides = {}) {
  const defaults = [
    { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN"] },
    { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"] },
    { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"] }
  ];
  const tokenSpecs = overrides.tokens ?? defaults;
  const tokens = tokenSpecs.map((token, index) => ({
    index,
    startUtf16: token.startUtf16,
    endUtf16: token.endUtf16,
    surfaceForm: token.surfaceForm,
    status: token.status ?? (token.upos.length > 1 ? "ambiguous" : "analyzed"),
    candidates: token.upos.map((upos, candidateIndex) => ({
      lemma: token.surfaceForm.toLowerCase(),
      upos,
      featureBundle: "_",
      features: {},
      entryIds: ["entry-" + index + "-" + candidateIndex],
      resourceIds: ["morphology-resource-en"],
      provenance: []
    }))
  }));
  const hasUnmatched = tokens.some(token => token.status === "unmatched");
  const hasAmbiguous = tokens.some(token => token.status === "ambiguous");
  return {
    schemaVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "analyze-language-morphology",
    status: overrides.status ?? (hasUnmatched || hasAmbiguous ? "partial" : "complete"),
    language: { tag: "en", baseLanguage: "en", resolution: "exact-variant" },
    source: { startUtf16: 0, endUtf16: TEXT.length, textLengthUtf16: TEXT.length },
    method: "reviewed-exact-form-lookup",
    coverage: {
      lexicalUnitCount: tokens.length,
      analyzedTokenCount: tokens.filter(token => token.status === "analyzed").length,
      ambiguousTokenCount: tokens.filter(token => token.status === "ambiguous").length,
      unmatchedTokenCount: tokens.filter(token => token.status === "unmatched").length,
      complete: !hasUnmatched && !hasAmbiguous
    },
    tokens,
    warnings: [],
    limitations: []
  };
}

test("cross-layer relation profile confirms exact UPOS agreement and preserves dependency labels", () => {
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence(),
    morphology: morphologyResult()
  });

  assert.equal(result.status, "complete");
  assert.equal(result.coverage.dependencyCount, 3);
  assert.equal(result.coverage.consistentCount, 3);
  assert.equal(result.coverage.ambiguousCount, 0);
  assert.equal(result.coverage.conflictCount, 0);
  assert.equal(result.coverage.unverifiedCount, 0);
  assert.deepEqual(result.candidates[0].relations.map(item => item.dependency.relation),
    ["nsubj", "root", "obj"]);
  assert.equal(result.candidates[0].relations[1].head.kind, "root");
});

test("UPOS disagreement is exposed as a conflict and never silently corrected", () => {
  const morphology = morphologyResult({
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["NOUN"] },
      { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"] },
      { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"] }
    ]
  });
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence(),
    morphology
  });

  assert.equal(result.status, "partial");
  assert.equal(result.coverage.conflictCount, 1);
  assert.equal(result.candidates[0].relations[0].dependency.relation, "nsubj");
  assert.equal(result.candidates[0].relations[0].dependent.evidenceStatus, "conflict");
});

test("homographic morphology preserves all UPOS readings as ambiguous evidence", () => {
  const morphology = morphologyResult({
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN", "NOUN"] },
      { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"] },
      { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"] }
    ]
  });
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence(),
    morphology
  });

  assert.equal(result.status, "partial");
  assert.equal(result.coverage.ambiguousCount, 1);
  assert.deepEqual(result.candidates[0].relations[0].dependent.morphologyCandidateUpos,
    ["NOUN", "PROPN"]);
});

test("missing morphology yields unverified relationships, not guessed grammatical facts", () => {
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence()
  });

  assert.equal(result.status, "partial");
  assert.equal(result.coverage.unverifiedCount, 3);
  assert.ok(result.warnings.includes("morphology-resource-not-available-for-cross-check"));
});

test("multiple syntax analyses remain separate and keep the overall result partial", () => {
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence({
      status: "ambiguous",
      candidates: [syntaxCandidate("syntax-a"), syntaxCandidate("syntax-b")]
    }),
    morphology: morphologyResult()
  });

  assert.equal(result.status, "partial");
  assert.equal(result.candidates.length, 2);
  assert.deepEqual(result.candidates.map(candidate => candidate.syntaxEntryId),
    ["syntax-a", "syntax-b"]);
  assert.ok(result.warnings.includes("multiple-reviewed-syntax-analyses-preserved"));
});

test("an unmatched syntax sentence is reported as unavailable", () => {
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence({ status: "unmatched", candidates: [] }),
    morphology: morphologyResult()
  });

  assert.equal(result.status, "unavailable");
  assert.equal(result.warning, "no-matching-reviewed-syntax-annotation");
});

test("invalid dependency references and source offsets are rejected", () => {
  const badDependency = syntaxCandidate("bad-dependency", {
    dependencies: [{ dependentId: 1, headId: 99, relation: "nsubj" }]
  });
  const dependencyResult = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence({ candidates: [badDependency] }),
    morphology: morphologyResult()
  });
  assert.equal(dependencyResult.status, "rejected");
  assert.equal(dependencyResult.error.code, "invalid-syntax-dependency");

  const badSpan = syntaxCandidate("bad-span", {
    tokens: [
      { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
      { id: 2, startUtf16: 5, endUtf16: 9, text: "seat", lemma: "seat", upos: "VERB" },
      { id: 3, startUtf16: 10, endUtf16: 14, text: "moon", lemma: "moon", upos: "NOUN" }
    ]
  });
  const spanResult = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence({ candidates: [badSpan] }),
    morphology: morphologyResult()
  });
  assert.equal(spanResult.status, "rejected");
  assert.equal(spanResult.error.code, "syntax-source-span-mismatch");
});
