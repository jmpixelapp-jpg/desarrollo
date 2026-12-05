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
    clauses: overrides.clauses ?? [],
    ...(overrides.connector === undefined ? {} : { connector: overrides.connector }),
    ...(overrides.relation === undefined ? {} : { relation: overrides.relation }),
    ...(overrides.construction === undefined ? {} : { construction: overrides.construction }),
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
      features: token.featuresByCandidate?.[candidateIndex] ?? token.features ?? {},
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
  assert.equal(result.candidates[0].relations[0].featureCompatibilityChecks[0].status, "not-applicable");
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
  assert.equal(result.candidates[0].relations[0].featureCompatibilityChecks[0].status, "unverified");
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

test("explicit subject-verb number features are compared when both endpoints annotate them", () => {
  const morphology = morphologyResult({
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN"], features: { Number: ["Sing"] } },
      { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"], features: { Number: ["Sing"], Person: ["3"] } },
      { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"], features: { Number: ["Sing"] } }
    ]
  });
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence(),
    morphology
  });
  const subjectRelation = result.candidates[0].relations[0];
  assert.equal(subjectRelation.status, "consistent");
  assert.deepEqual(subjectRelation.featureCompatibilityChecks, [
    { featureName: "Number", dependentValues: ["Sing"], headValues: ["Sing"], status: "consistent" }
  ]);
});

test("explicit conflicting agreement values are exposed without rewriting the syntax edge", () => {
  const morphology = morphologyResult({
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN"], features: { Number: ["Sing"] } },
      { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"], features: { Number: ["Plur"] } },
      { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"], features: { Number: ["Sing"] } }
    ]
  });
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence(),
    morphology
  });
  const subjectRelation = result.candidates[0].relations[0];
  assert.equal(result.status, "partial");
  assert.equal(subjectRelation.status, "consistent",
    "the source dependency remains unchanged; feature compatibility is a separate diagnostic");
  assert.equal(subjectRelation.dependency.relation, "nsubj");
  assert.equal(subjectRelation.featureCompatibilityChecks[0].status, "conflict");
  assert.ok(result.warnings.includes("explicit-morphology-feature-values-conflict-across-dependency-endpoints"));
});

test("alternative morphology feature readings remain ambiguous rather than majority-selected", () => {
  const morphology = morphologyResult({
    tokens: [
      {
        startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN", "PROPN"],
        featuresByCandidate: [{ Number: ["Sing"] }, { Number: ["Plur"] }]
      },
      { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"], features: { Number: ["Sing"] } },
      { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"], features: { Number: ["Sing"] } }
    ]
  });
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence(),
    morphology
  });
  const subjectCheck = result.candidates[0].relations[0].featureCompatibilityChecks[0];
  assert.equal(result.status, "partial");
  assert.equal(subjectCheck.status, "ambiguous");
  assert.deepEqual(subjectCheck.dependentValues, ["Plur", "Sing"]);
  assert.deepEqual(subjectCheck.headValues, ["Sing"]);
});

test("modifier-head comparison checks only explicitly annotated Number, Gender and Case", () => {
  const text = "red lamp glows";
  const sentence = syntaxSentence({
    text,
    candidates: [syntaxCandidate("modifier-head", {
      tokens: [
        { id: 1, startUtf16: 0, endUtf16: 3, text: "red", lemma: "red", upos: "ADJ" },
        { id: 2, startUtf16: 4, endUtf16: 8, text: "lamp", lemma: "lamp", upos: "NOUN" },
        { id: 3, startUtf16: 9, endUtf16: 14, text: "glows", lemma: "glow", upos: "VERB" }
      ],
      dependencies: [
        { dependentId: 1, headId: 2, relation: "amod" },
        { dependentId: 2, headId: 3, relation: "nsubj" },
        { dependentId: 3, headId: 0, relation: "root" }
      ]
    })]
  });
  const baseMorphology = morphologyResult();
  const morphology = {
    ...baseMorphology,
    source: { startUtf16: 0, endUtf16: text.length, textLengthUtf16: text.length },
    tokens: [
      {
        startUtf16: 0, endUtf16: 3, surfaceForm: "red", status: "analyzed",
        candidates: [{ upos: "ADJ", features: { Number: ["Sing"], Gender: ["Masc"], Case: ["Nom"] } }]
      },
      {
        startUtf16: 4, endUtf16: 8, surfaceForm: "lamp", status: "analyzed",
        candidates: [{ upos: "NOUN", features: { Number: ["Sing"], Gender: ["Masc"], Case: ["Nom"] } }]
      },
      {
        startUtf16: 9, endUtf16: 14, surfaceForm: "glows", status: "analyzed",
        candidates: [{ upos: "VERB", features: { Number: ["Sing"] } }]
      }
    ]
  };
  const result = reconcileLanguageMorphosyntax({ languageTag: "en", sentence, morphology });
  const checks = result.candidates[0].relations[0].featureCompatibilityChecks;
  assert.deepEqual(checks.map(check => check.featureName), ["Number", "Gender", "Case"]);
  assert.ok(checks.every(check => check.status === "consistent"));
});

test("a feature unmarked on one existing morphology entry is not-applicable, not a conflict", () => {
  const morphology = morphologyResult({
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN"], features: { Number: ["Sing"] } },
      { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"], features: {} },
      { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"], features: {} }
    ]
  });
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence(),
    morphology
  });
  assert.equal(result.status, "complete");
  assert.equal(result.candidates[0].relations[0].featureCompatibilityChecks[0].status, "not-applicable");
  assert.equal(result.warnings.includes("some-dependency-feature-comparisons-lack-bilateral-annotations"), false);
});

test("explicit clause relation, connector and source provenance survive morphosyntax reconciliation", () => {
  const text = "Mara leaves when tides fall";
  const syntaxSentenceWithClauses = {
    index: 0,
    startUtf16: 0,
    endUtf16: text.length,
    text,
    status: "analyzed",
    candidates: [{
      entryId: "syntax-temporal-clause",
      annotationKind: "hybrid",
      tokens: [
        { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
        { id: 2, startUtf16: 5, endUtf16: 11, text: "leaves", lemma: "leave", upos: "VERB" },
        { id: 3, startUtf16: 12, endUtf16: 16, text: "when", lemma: "when", upos: "SCONJ" },
        { id: 4, startUtf16: 17, endUtf16: 22, text: "tides", lemma: "tide", upos: "NOUN" },
        { id: 5, startUtf16: 23, endUtf16: 27, text: "fall", lemma: "fall", upos: "VERB" }
      ],
      dependencies: [
        { dependentId: 1, headId: 2, relation: "nsubj" },
        { dependentId: 2, headId: 0, relation: "root" },
        { dependentId: 3, headId: 5, relation: "mark" },
        { dependentId: 4, headId: 5, relation: "nsubj" },
        { dependentId: 5, headId: 2, relation: "advcl" }
      ],
      clauses: [
        { text: "Mara leaves", role: "principal", startUtf16: 0, endUtf16: 11 },
        { text: "when tides fall", role: "subordinada", startUtf16: 12, endUtf16: 27 }
      ],
      connector: { text: "when", role: "nexo", startUtf16: 12, endUtf16: 16 },
      relation: "temporal",
      construction: "subordinate-temporal",
      provenance: {
        sourceReference: "project-original:temporal-clause-test",
        reviewEvidenceReference: "review:temporal-clause-test",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-05T00:00:00.000Z",
        resourceSha256: "c".repeat(64)
      }
    }]
  };

  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentenceWithClauses
  });
  assert.equal(result.status, "partial",
    "clause evidence is retained, but absent morphology still prevents dependency validation");
  const candidate = result.candidates[0];
  assert.equal(candidate.clauseEvidence.relation, "temporal");
  assert.equal(candidate.clauseEvidence.construction, "subordinate-temporal");
  assert.deepEqual(candidate.clauseEvidence.clauses.map(clause => clause.role),
    ["principal", "subordinada"]);
  assert.deepEqual(candidate.clauseEvidence.clauses.map(clause => clause.text),
    ["Mara leaves", "when tides fall"]);
  assert.deepEqual(candidate.clauseEvidence.connector, {
    text: "when",
    role: "nexo",
    startUtf16: 12,
    endUtf16: 16
  });
  assert.equal(candidate.clauseEvidence.provenance.sourceReference,
    "project-original:temporal-clause-test");
  assert.equal(candidate.clauseEvidence.provenance.resourceSha256, "c".repeat(64));
  assert.deepEqual(
    candidate.clauseEvidence.dependencyAlignment.map(item => item.status),
    ["within-same-clause", "root-attachment", "within-same-clause", "within-same-clause", "crosses-clause-boundary"]
  );
  assert.deepEqual(candidate.clauseEvidence.dependencyAlignment[4].dependentClauseIndexes, [1]);
  assert.deepEqual(candidate.clauseEvidence.dependencyAlignment[4].headClauseIndexes, [0]);
  assert.equal(candidate.clauseEvidence.dependencyAlignment[4].dependency.relation, "advcl");
  assert.equal(candidate.clauseEvidence.connectorAlignmentStatus, "within-clause");
  assert.deepEqual(candidate.clauseEvidence.connectorClauseIndexes, [1]);
});

test("clause relation spans that do not match exact source offsets are rejected", () => {
  const sentence = syntaxSentence({
    text: "Mara leaves when tides fall",
    candidates: [syntaxCandidate("invalid-clause", {
      dependencies: [],
      tokens: []
    })]
  });
  const badCandidate = {
    ...sentence.candidates[0],
    clauses: [
      { text: "altered clause", role: "subordinada", startUtf16: 0, endUtf16: 11 }
    ],
    relation: "temporal",
    provenance: {
      sourceReference: "project-original:bad-clause",
      reviewEvidenceReference: "review:bad-clause",
      reviewerReferences: ["reviewer-a", "reviewer-b"],
      reviewedAt: "2026-12-05T00:00:00.000Z",
      resourceSha256: "d".repeat(64)
    }
  };
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: { ...sentence, candidates: [badCandidate] }
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "syntax-clause-source-span-mismatch");
});

test("dependency arcs that only partially overlap an annotated clause are never reported as aligned", () => {
  const text = "Mara leaves";
  const sentence = {
    index: 0,
    startUtf16: 0,
    endUtf16: text.length,
    text,
    status: "analyzed",
    candidates: [{
      entryId: "syntax-partial-clause-boundary",
      annotationKind: "dependency-tree",
      tokens: [
        { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
        { id: 2, startUtf16: 5, endUtf16: 11, text: "leaves", lemma: "leave", upos: "VERB" }
      ],
      dependencies: [
        { dependentId: 1, headId: 2, relation: "nsubj" },
        { dependentId: 2, headId: 0, relation: "root" }
      ],
      clauses: [
        { text: "Mara lea", role: "partial", startUtf16: 0, endUtf16: 8 }
      ],
      relation: "fragment",
      provenance: {
        sourceReference: "project-original:partial-clause-boundary",
        reviewEvidenceReference: "review:partial-clause-boundary",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-05T00:00:00.000Z",
        resourceSha256: "e".repeat(64)
      }
    }]
  };
  const morphology = {
    schemaVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "analyze-language-morphology",
    status: "complete",
    language: { tag: "en", baseLanguage: "en", resolution: "exact-variant" },
    source: { startUtf16: 0, endUtf16: text.length, textLengthUtf16: text.length },
    method: "reviewed-exact-form-lookup",
    coverage: {
      lexicalUnitCount: 2, analyzedTokenCount: 2, ambiguousTokenCount: 0,
      unmatchedTokenCount: 0, complete: true
    },
    tokens: [
      {
        index: 0, startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", status: "analyzed",
        candidates: [{
          lemma: "Mara", upos: "PROPN", featureBundle: "_", features: {},
          entryIds: ["mara"], resourceIds: ["morph-en"], provenance: []
        }]
      },
      {
        index: 1, startUtf16: 5, endUtf16: 11, surfaceForm: "leaves", status: "analyzed",
        candidates: [{
          lemma: "leave", upos: "VERB", featureBundle: "_", features: {},
          entryIds: ["leaves"], resourceIds: ["morph-en"], provenance: []
        }]
      }
    ],
    warnings: [],
    limitations: []
  };
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence,
    morphology
  });
  assert.equal(result.status, "partial");
  const profile = result.candidates[0];
  assert.equal(profile.status, "partial");
  assert.deepEqual(profile.clauseEvidence.dependencyAlignment.map(item => item.status),
    ["partial-token-overlap", "partial-token-overlap"]);
  assert.ok(result.warnings.includes("some-dependency-tokens-partially-overlap-clause-boundaries"));
});

test("connector is assigned to its exact subordinate clause span", () => {
  const text = "Mara leaves when tides fall";
  const sentence = {
    index: 0, startUtf16: 0, endUtf16: text.length, text, status: "analyzed",
    candidates: [{
      entryId: "syntax-connector-clause-location",
      annotationKind: "hybrid",
      tokens: [
        { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
        { id: 2, startUtf16: 5, endUtf16: 11, text: "leaves", lemma: "leave", upos: "VERB" },
        { id: 3, startUtf16: 12, endUtf16: 16, text: "when", lemma: "when", upos: "SCONJ" },
        { id: 4, startUtf16: 17, endUtf16: 22, text: "tides", lemma: "tide", upos: "NOUN" },
        { id: 5, startUtf16: 23, endUtf16: 27, text: "fall", lemma: "fall", upos: "VERB" }
      ],
      dependencies: [
        { dependentId: 1, headId: 2, relation: "nsubj" },
        { dependentId: 2, headId: 0, relation: "root" },
        { dependentId: 3, headId: 5, relation: "mark" },
        { dependentId: 4, headId: 5, relation: "nsubj" },
        { dependentId: 5, headId: 2, relation: "advcl" }
      ],
      clauses: [
        { text: "Mara leaves", role: "main", startUtf16: 0, endUtf16: 11 },
        { text: "when tides fall", role: "subordinate", startUtf16: 12, endUtf16: 27 }
      ],
      connector: { text: "when", role: "subordinating-conjunction", startUtf16: 12, endUtf16: 16 },
      relation: "temporal",
      provenance: {
        sourceReference: "project-original:connector-clause-location",
        reviewEvidenceReference: "review:connector-clause-location",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-05T00:00:00.000Z",
        resourceSha256: "f".repeat(64)
      }
    }]
  };
  const result = reconcileLanguageMorphosyntax({ languageTag: "en", sentence });
  const evidence = result.candidates[0].clauseEvidence;
  assert.equal(evidence.connectorAlignmentStatus, "within-clause");
  assert.deepEqual(evidence.connectorClauseIndexes, [1]);
});


test("coordinating connector in the gap is aligned to both adjacent clause spans", () => {
  const text = "Mara sings and Elias dances";
  const clauses = [
    { text: "Mara sings", role: "main-left", startUtf16: 0, endUtf16: 10 },
    { text: "Elias dances", role: "main-right", startUtf16: 15, endUtf16: 27 }
  ];
  const candidate = syntaxCandidate("syntax-coordinating-connector-between-clauses", {
    tokens: [
      { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
      { id: 2, startUtf16: 5, endUtf16: 10, text: "sings", lemma: "sing", upos: "VERB" },
      { id: 3, startUtf16: 11, endUtf16: 14, text: "and", lemma: "and", upos: "CCONJ" },
      { id: 4, startUtf16: 15, endUtf16: 20, text: "Elias", lemma: "Elias", upos: "PROPN" },
      { id: 5, startUtf16: 21, endUtf16: 27, text: "dances", lemma: "dance", upos: "VERB" }
    ],
    dependencies: [
      { dependentId: 1, headId: 2, relation: "nsubj" },
      { dependentId: 2, headId: 0, relation: "root" },
      { dependentId: 3, headId: 5, relation: "cc" },
      { dependentId: 4, headId: 5, relation: "nsubj" },
      { dependentId: 5, headId: 2, relation: "conj" }
    ],
    clauses,
    connector: {
      text: "and",
      role: "coordinating-conjunction",
      startUtf16: 11,
      endUtf16: 14
    },
    relation: "coordination",
    construction: "coordinated-main-clauses"
  });
  const result = reconcileLanguageMorphosyntax({
    languageTag: "en",
    sentence: syntaxSentence({ text, candidates: [candidate] })
  });
  const evidence = result.candidates[0].clauseEvidence;
  assert.equal(evidence.connectorAlignmentStatus, "between-clauses");
  assert.deepEqual(evidence.connectorClauseIndexes, [0, 1]);
  assert.deepEqual(evidence.clauses.map(clause => clause.text), ["Mara sings", "Elias dances"]);
});

test("connector that partially overlaps a clause is reported and forces partial status", () => {
  const text = "Mara leaves when tides fall";
  const sentence = {
    index: 0, startUtf16: 0, endUtf16: text.length, text, status: "analyzed",
    candidates: [{
      entryId: "syntax-partial-connector-span",
      annotationKind: "hybrid",
      tokens: [
        { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
        { id: 2, startUtf16: 5, endUtf16: 11, text: "leaves", lemma: "leave", upos: "VERB" },
        { id: 3, startUtf16: 12, endUtf16: 16, text: "when", lemma: "when", upos: "SCONJ" },
        { id: 4, startUtf16: 17, endUtf16: 22, text: "tides", lemma: "tide", upos: "NOUN" },
        { id: 5, startUtf16: 23, endUtf16: 27, text: "fall", lemma: "fall", upos: "VERB" }
      ],
      dependencies: [
        { dependentId: 1, headId: 2, relation: "nsubj" },
        { dependentId: 2, headId: 0, relation: "root" },
        { dependentId: 3, headId: 5, relation: "mark" },
        { dependentId: 4, headId: 5, relation: "nsubj" },
        { dependentId: 5, headId: 2, relation: "advcl" }
      ],
      clauses: [
        { text: "Mara leaves", role: "main", startUtf16: 0, endUtf16: 11 },
        { text: "hen tides fall", role: "subordinate", startUtf16: 13, endUtf16: 27 }
      ],
      connector: { text: "when", role: "subordinating-conjunction", startUtf16: 12, endUtf16: 16 },
      relation: "temporal",
      provenance: {
        sourceReference: "project-original:partial-connector",
        reviewEvidenceReference: "review:partial-connector",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-05T00:00:00.000Z",
        resourceSha256: "a".repeat(64)
      }
    }]
  };
  const morphology = morphologyResult({
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN"], features: {} },
      { startUtf16: 5, endUtf16: 11, surfaceForm: "leaves", upos: ["VERB"], features: {} },
      { startUtf16: 12, endUtf16: 16, surfaceForm: "when", upos: ["SCONJ"], features: {} },
      { startUtf16: 17, endUtf16: 22, surfaceForm: "tides", upos: ["NOUN"], features: {} },
      { startUtf16: 23, endUtf16: 27, surfaceForm: "fall", upos: ["VERB"], features: {} }
    ]
  });
  const result = reconcileLanguageMorphosyntax({ languageTag: "en", sentence, morphology });
  const evidence = result.candidates[0].clauseEvidence;
  assert.equal(evidence.connectorAlignmentStatus, "partial-clause-overlap");
  assert.deepEqual(evidence.connectorClauseIndexes, [1]);
  assert.equal(result.candidates[0].status, "partial");
  assert.ok(result.warnings.includes("some-clause-connectors-partially-overlap-clause-boundaries"));
});



test("dependency edges preserve every reviewed FEATS category on both endpoints", () => {
  const morphology = morphologyResult({
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", upos: ["PROPN"],
        features: { Animacy: ["Anim"], Case: ["Nom"], Number: ["Sing"] } },
      { startUtf16: 5, endUtf16: 9, surfaceForm: "sees", upos: ["VERB"],
        features: { Tense: ["Pres"], Aspect: ["Prog"], Mood: ["Ind"], VerbForm: ["Fin"], Voice: ["Act"] } },
      { startUtf16: 10, endUtf16: 14, surfaceForm: "moon", upos: ["NOUN"],
        features: { Case: ["Acc"], Number: ["Sing"], Definite: ["Ind"] } }
    ]
  });
  const result = reconcileLanguageMorphosyntax({ languageTag: "en", sentence: syntaxSentence(), morphology });
  assert.equal(result.status, "complete");
  const subject = result.candidates[0].relations.find(item => item.dependency.relation === "nsubj");
  assert.ok(subject?.headPredicateFeatures);
  assert.equal(subject.headPredicateFeatures.status, "analyzed");
  assert.deepEqual(subject.headPredicateFeatures.analyses[0].features, {
    Aspect: ["Prog"], Mood: ["Ind"], Tense: ["Pres"], VerbForm: ["Fin"], Voice: ["Act"]
  });
  assert.deepEqual(subject.dependent.morphologyAnalyses[0].features, {
    Animacy: ["Anim"], Case: ["Nom"], Number: ["Sing"]
  });
  assert.deepEqual(subject.head.morphologyAnalyses[0].features, {
    Aspect: ["Prog"], Mood: ["Ind"], Tense: ["Pres"], VerbForm: ["Fin"], Voice: ["Act"]
  });
  const object = result.candidates[0].relations.find(item => item.dependency.relation === "obj");
  assert.deepEqual(object.dependent.morphologyAnalyses[0].features, {
    Case: ["Acc"], Definite: ["Ind"], Number: ["Sing"]
  });
});
