import test from "node:test";
import assert from "node:assert/strict";
import {
  LANGUAGE_CATALOG,
  reconcileLanguageInterpretationEvidence
} from "../dist/index.js";

const TEXT = "x y";
const START = 40;
const END = START + TEXT.length;

function sourceRange() {
  return { startUtf16: START, endUtf16: END, textLengthUtf16: TEXT.length };
}

function provenance(id) {
  return {
    resourceId: "synthetic-" + id,
    resourceSha256: "a".repeat(64),
    sourceReference: "project-synthetic:" + id,
    reviewEvidenceReference: "synthetic-review:" + id,
    reviewerReferences: ["synthetic-reviewer-a", "synthetic-reviewer-b"],
    reviewedAt: "2026-12-05T00:00:00.000Z"
  };
}

function buildCase(languageTag) {
  const [tag, baseLanguage] = [languageTag, languageTag.split("-")[0]];
  const syntaxCandidate = {
    entryId: tag + ":syntax",
    annotationKind: "dependency-tree",
    tokens: [
      { id: 1, startUtf16: START, endUtf16: START + 1, text: "x", lemma: "x", upos: "NOUN" },
      { id: 2, startUtf16: START + 2, endUtf16: END, text: "y", lemma: "y", upos: "VERB" }
    ],
    dependencies: [
      { dependentId: 1, headId: 2, relation: "nsubj" },
      { dependentId: 2, headId: 0, relation: "root" }
    ],
    constituents: [],
    clauses: [],
    resourceId: "synthetic-syntax-" + tag,
    provenance: provenance("syntax-" + tag)
  };
  const sentence = {
    index: 0,
    startUtf16: START,
    endUtf16: END,
    text: TEXT,
    status: "analyzed",
    candidates: [syntaxCandidate]
  };

  const morphologyToken = (index, surfaceForm, upos, startUtf16, endUtf16) => ({
    index,
    startUtf16,
    endUtf16,
    surfaceForm,
    status: "analyzed",
    candidates: [{
      lemma: surfaceForm,
      upos,
      featureBundle: "_",
      features: {},
      entryIds: ["morph-" + tag + "-" + index],
      resourceIds: ["synthetic-morphology-" + tag],
      provenance: [{
        sourceType: "project-original",
        sourceReference: "project-synthetic:morphology-" + tag,
        license: "project-original",
        licenseUrl: "https://example.invalid/project-original",
        rightsEvidenceReference: "project-rights:" + tag,
        underlyingTextRightsReference: "project-text-rights:" + tag,
        resourceSha256: "b".repeat(64)
      }]
    }]
  });
  const morphology = {
    schemaVersion: "1.0.0",
    engineVersion: "0.7.0",
    operation: "analyze-language-morphology",
    status: "complete",
    language: { tag, baseLanguage, resolution: "exact-variant" },
    source: sourceRange(),
    method: "reviewed-exact-form-lookup-with-unicode-full-case-fold",
    coverage: {
      lexicalUnitCount: 2,
      analyzedTokenCount: 2,
      ambiguousTokenCount: 0,
      unmatchedTokenCount: 0,
      complete: true
    },
    tokens: [
      morphologyToken(0, "x", "NOUN", START, START + 1),
      morphologyToken(1, "y", "VERB", START + 2, END)
    ],
    warnings: [],
    limitations: []
  };

  const tokenEvidence = (tokenId, surfaceForm, upos, startUtf16, endUtf16) => ({
    tokenId,
    startUtf16,
    endUtf16,
    surfaceForm,
    syntaxUpos: upos,
    morphologyTokenStatus: "analyzed",
    morphologyCandidateUpos: [upos],
    morphologyAnalyses: [{ upos, features: {} }],
    evidenceStatus: "consistent"
  });
  const grammaticalRelations = {
    schemaVersion: "1.6.0",
    engineVersion: "0.7.0",
    operation: "reconcile-language-morphosyntax",
    status: "complete",
    language: { tag, baseLanguage, resolution: "exact-variant" },
    source: sourceRange(),
    candidates: [{
      syntaxEntryId: syntaxCandidate.entryId,
      annotationKind: "dependency-tree",
      status: "complete",
      clauseEvidence: null,
      relations: [{
        dependency: { dependentId: 1, headId: 2, relation: "nsubj" },
        dependent: tokenEvidence(1, "x", "NOUN", START, START + 1),
        head: tokenEvidence(2, "y", "VERB", START + 2, END),
        status: "consistent",
        featureCompatibilityChecks: [],
        headPredicateFeatures: null
      }],
      coverage: {
        dependencyCount: 1,
        consistentCount: 1,
        ambiguousCount: 0,
        conflictCount: 0,
        unverifiedCount: 0,
        complete: true
      }
    }],
    coverage: {
      syntaxCandidateCount: 1,
      dependencyCount: 1,
      consistentCount: 1,
      ambiguousCount: 0,
      conflictCount: 0,
      unverifiedCount: 0,
      complete: true
    },
    warnings: [],
    limitations: []
  };

  const contextualMeaning = {
    schemaVersion: "1.0.0",
    engineVersion: "0.2.1",
    operation: "analyze-language-semantic-context",
    status: "complete",
    language: { tag, baseLanguage, resolution: "exact-variant" },
    source: sourceRange(),
    method: "reviewed-context-cue-score-with-explicit-abstention",
    coverage: {
      occurrenceCount: 1, resolvedCount: 1, ambiguousCount: 0, abstainedCount: 0, complete: true
    },
    occurrences: [{
      surfaceForm: "x",
      startUtf16: START,
      endUtf16: START + 1,
      decision: "resolved",
      selectedSenseId: "sense-x",
      candidates: [{
        entryId: "sense-entry-" + tag,
        senseId: "sense-x",
        senseLabel: "synthetic test sense",
        semanticDomain: "test",
        score: 1,
        positiveCueHits: 1,
        counterCueHits: 0,
        positiveEvidence: [{ cue: "y", startUtf16: START + 2, endUtf16: END }],
        counterEvidence: [],
        minimumEvidenceHits: 1,
        minimumScoreMargin: 1,
        provenance: provenance("sense-" + tag)
      }],
      reason: "context-evidence-selects-one-sense"
    }],
    warnings: [],
    limitations: []
  };

  const semanticRoles = {
    schemaVersion: "1.0.0",
    engineVersion: "0.1.0",
    operation: "analyze-language-semantic-relations",
    status: "complete",
    language: { tag, baseLanguage, resolution: "exact-variant" },
    source: sourceRange(),
    method: "reviewed-semantic-frame-to-explicit-dependency-mapping",
    coverage: {
      syntaxCandidateCount: 1,
      matchedFrameCount: 1,
      relationCount: 1,
      supportedRelationCount: 1,
      conflictCount: 0,
      complete: true
    },
    candidates: [{
      entryId: "frame-entry-" + tag,
      frameId: "SYNTHETIC_FRAME",
      frameLabel: "synthetic test frame",
      predicateLemma: "y",
      syntaxEntryId: syntaxCandidate.entryId,
      annotationKind: "dependency-tree",
      relations: [{
        dependencyRelation: "nsubj",
        semanticRole: "agent",
        predicate: {
          tokenId: 2, text: "y", lemma: "y", upos: "VERB",
          startUtf16: START + 2, endUtf16: END
        },
        argument: {
          tokenId: 1, text: "x", lemma: "x", upos: "NOUN",
          startUtf16: START, endUtf16: START + 1,
          morphologyStatus: "confirmed",
          morphologyAnalyses: [{
            lemma: "x", upos: "NOUN", featureBundle: "_", features: {},
            entryIds: ["morph-" + tag + "-0"], resourceIds: ["synthetic-morphology-" + tag]
          }]
        },
        expectedArgumentUpos: ["NOUN"],
        status: "morphology-confirmed",
        supported: true
      }],
      provenance: provenance("frame-" + tag)
    }],
    warnings: [],
    limitations: []
  };

  const pragmatics = {
    schemaVersion: "1.0.0",
    engineVersion: "0.2.0",
    operation: "analyze-language-pragmatics",
    status: "complete",
    language: { tag, baseLanguage, resolution: "exact-variant" },
    source: sourceRange(),
    method: "reviewed-expression-match-with-context-evidence-and-abstention",
    coverage: {
      occurrenceCount: 1, recognizedCount: 1, ambiguousCount: 0, candidateCount: 0, complete: true
    },
    occurrences: [{
      expression: "x",
      startUtf16: START,
      endUtf16: START + 1,
      decision: "recognized",
      interpretationStatus: "pragmatic",
      selectedEntryId: "pragmatic-entry-" + tag,
      candidates: [{
        entryId: "pragmatic-entry-" + tag,
        expression: "x",
        patternType: "speech-act",
        interpretation: "synthetic test interpretation",
        literalInterpretation: "literal test reading",
        culturalNote: "synthetic note; not a real cultural claim",
        register: "neutral",
        score: 1,
        positiveCueHits: 1,
        counterCueHits: 0,
        positiveEvidence: [{ cue: "y", startUtf16: START + 2, endUtf16: END }],
        counterEvidence: [],
        minimumEvidenceHits: 1,
        minimumScoreMargin: 1,
        provenance: provenance("pragmatic-" + tag)
      }],
      reason: "context-evidence-supports-one-reviewed-pattern"
    }],
    warnings: [],
    limitations: []
  };

  return {
    input: { languageTag: tag, sentence, morphology, grammaticalRelations, contextualMeaning, semanticRoles, pragmatics },
    sentence,
    morphology,
    grammaticalRelations,
    contextualMeaning,
    semanticRoles,
    pragmatics
  };
}

test("one interpretation ledger reconciles all six evidence dimensions for each of the 30 base locales", () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const locale of LANGUAGE_CATALOG) {
    const fixture = buildCase(locale.tag);
    const result = reconcileLanguageInterpretationEvidence(fixture.input);
    assert.equal(result.status, "complete", locale.tag + ": " + JSON.stringify(result.error));
    assert.equal(result.language.tag, locale.tag);
    assert.equal(result.schemaVersion, "1.3.0");
    assert.equal(result.engineVersion, "0.7.0");
    assert.equal(result.coverage.allDimensionsComplete, true);
    assert.equal(result.coverage.morphology.alignedTokenCount, 2);
    assert.equal(result.coverage.grammaticalRelations.consistentCount, 1);
    assert.equal(result.senseDecisions[0].decision, "resolved");
    assert.equal(result.semanticRoleDecisions[0].semanticRole, "agent");
    assert.equal(result.semanticRoleDecisions[0].morphologyStatus, "confirmed");
    assert.equal(result.coverage.semanticRoles.morphologyConfirmedCount, 1);
    assert.equal(result.coverage.semanticRoles.morphologyAmbiguousCount, 0);
    assert.equal(result.coverage.semanticRoles.morphologyConflictCount, 0);
    assert.equal(result.coverage.semanticRoles.morphologyUnmatchedCount, 0);
    assert.equal(result.coverage.semanticRoles.morphologyNotSuppliedCount, 0);
    assert.equal(result.pragmaticDecisions[0].interpretation, "synthetic test interpretation");
    assert.ok(result.evidence.length >= 5);
    assert.deepEqual(result.findings, []);
  }
});

test("ambiguity, abstention and cross-layer conflicts remain explicit instead of being collapsed", () => {
  const fixture = buildCase("en");
  fixture.contextualMeaning.occurrences[0].decision = "ambiguous";
  fixture.contextualMeaning.occurrences[0].selectedSenseId = null;
  fixture.contextualMeaning.occurrences[0].candidates.push({
    ...fixture.contextualMeaning.occurrences[0].candidates[0],
    entryId: "sense-entry-competing-" + "en",
    senseId: "competing-sense-x",
    senseLabel: "synthetic competing sense"
  });
  fixture.pragmatics.occurrences[0].decision = "candidate";
  fixture.pragmatics.occurrences[0].interpretationStatus = "undetermined";
  fixture.pragmatics.occurrences[0].selectedEntryId = null;
  fixture.pragmatics.occurrences[0].candidates[0].minimumEvidenceHits = 2;
  fixture.grammaticalRelations.candidates[0].relations[0].status = "conflict";
  fixture.grammaticalRelations.candidates[0].relations.push({
    ...fixture.grammaticalRelations.candidates[0].relations[0],
    status: "ambiguous",
    featureCompatibilityChecks: [{ featureName: "Number", dependentValues: ["Sing"], headValues: [], status: "ambiguous" }]
  });
  fixture.grammaticalRelations.candidates[0].relations.push({
    ...fixture.grammaticalRelations.candidates[0].relations[0],
    status: "unverified",
    featureCompatibilityChecks: [{ featureName: "Person", dependentValues: [], headValues: [], status: "unverified" }]
  });
  fixture.semanticRoles.candidates[0].relations[0].expectedArgumentUpos = ["VERB"];
  fixture.semanticRoles.candidates[0].relations[0].argument.morphologyStatus = "conflict";
  fixture.semanticRoles.candidates[0].relations[0].status = "syntax-conflict";
  fixture.semanticRoles.candidates[0].relations[0].supported = false;
  fixture.semanticRoles.status = "partial";

  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.ok(result.findings.some(item => item.code === "contextual-sense-ambiguous"));
  assert.ok(result.findings.some(item => item.code === "pragmatic-pattern-candidate-only"));
  assert.ok(result.findings.some(item => item.code === "grammatical-relations-conflict"));
  assert.ok(result.findings.some(item => item.code === "grammatical-relations-ambiguous"));
  assert.ok(result.findings.some(item => item.code === "grammatical-relations-unverified"));
  assert.ok(result.findings.some(item => item.code === "grammatical-feature-ambiguous"));
  assert.ok(result.findings.some(item => item.code === "grammatical-feature-unverified"));
  assert.ok(result.findings.some(item => item.code === "semantic-role-conflict"));
  assert.equal(result.coverage.contextualMeaning.ambiguousCount, 1);
  assert.equal(result.coverage.pragmatics.candidateOnlyCount, 1);
  assert.equal(result.coverage.grammaticalRelations.conflictCount, 1);
  assert.equal(result.coverage.grammaticalRelations.ambiguousCount, 1);
  assert.equal(result.coverage.grammaticalRelations.unverifiedCount, 1);
  assert.equal(result.coverage.grammaticalRelations.featureAmbiguousCount, 1);
  assert.equal(result.coverage.grammaticalRelations.featureUnverifiedCount, 1);
  assert.equal(result.coverage.semanticRoles.conflictCount, 1);
  assert.equal(result.coverage.semanticRoles.ambiguousCount, 0);
  assert.equal(result.coverage.semanticRoles.unverifiedCount, 0);
  assert.equal(result.coverage.semanticRoles.morphologyConflictCount, 1);
});


test("semantic role ledger preserves morphology status separately from syntax-supported roles", () => {
  const cases = [
    { name: "confirmed", expectedRelation: "morphology-confirmed", expectedSupported: true },
    { name: "ambiguous", expectedRelation: "morphology-ambiguous", expectedSupported: true },
    { name: "conflict", expectedRelation: "morphology-conflict", expectedSupported: false },
    { name: "unmatched", expectedRelation: "morphology-unmatched", expectedSupported: true },
    { name: "not-supplied", expectedRelation: "syntax-supported", expectedSupported: true }
  ];
  const countField = {
    confirmed: "morphologyConfirmedCount",
    ambiguous: "morphologyAmbiguousCount",
    conflict: "morphologyConflictCount",
    unmatched: "morphologyUnmatchedCount",
    "not-supplied": "morphologyNotSuppliedCount"
  };
  for (const item of cases) {
    const fixture = buildCase("en");
    delete fixture.input.grammaticalRelations;
    const relation = fixture.semanticRoles.candidates[0].relations[0];
    const token = fixture.morphology.tokens[0];
    if (item.name === "ambiguous") {
      token.status = "ambiguous";
      token.candidates.push({
        ...token.candidates[0],
        lemma: "x-alt",
        entryIds: ["morph-en-alt"],
        features: { Number: ["Sing"] }
      });
      relation.argument.morphologyStatus = "ambiguous";
      relation.argument.morphologyAnalyses = token.candidates.map(candidate => ({
        lemma: candidate.lemma, upos: candidate.upos, featureBundle: candidate.featureBundle,
        features: candidate.features, entryIds: candidate.entryIds, resourceIds: candidate.resourceIds
      }));
      relation.status = "morphology-ambiguous";
      fixture.semanticRoles.status = "partial";
    } else if (item.name === "conflict") {
      token.candidates[0].upos = "PROPN";
      relation.argument.morphologyStatus = "conflict";
      relation.argument.morphologyAnalyses = token.candidates.map(candidate => ({
        lemma: candidate.lemma, upos: candidate.upos, featureBundle: candidate.featureBundle,
        features: candidate.features, entryIds: candidate.entryIds, resourceIds: candidate.resourceIds
      }));
      relation.status = "morphology-conflict";
      relation.supported = false;
      fixture.semanticRoles.status = "partial";
    } else if (item.name === "unmatched") {
      token.status = "unmatched";
      token.candidates = [];
      relation.argument.morphologyStatus = "unmatched";
      relation.argument.morphologyAnalyses = [];
      relation.status = "morphology-unmatched";
    } else if (item.name === "not-supplied") {
      delete fixture.input.morphology;
      relation.argument.morphologyStatus = "not-supplied";
      relation.argument.morphologyAnalyses = [];
      relation.status = "syntax-supported";
    }

    const result = reconcileLanguageInterpretationEvidence(fixture.input);
    assert.equal(result.semanticRoleDecisions[0].morphologyStatus, item.name, item.name);
    assert.equal(result.semanticRoleDecisions[0].evidenceStatus, item.expectedRelation, item.name);
    assert.equal(result.semanticRoleDecisions[0].supported, item.expectedSupported, item.name);
    assert.equal(result.coverage.semanticRoles[countField[item.name]], 1, item.name);
    assert.equal(result.coverage.semanticRoles.morphologyConfirmedCount, item.name === "confirmed" ? 1 : 0, item.name);
    assert.equal(result.coverage.semanticRoles.morphologyAmbiguousCount, item.name === "ambiguous" ? 1 : 0, item.name);
    assert.equal(result.coverage.semanticRoles.morphologyConflictCount, item.name === "conflict" ? 1 : 0, item.name);
    assert.equal(result.coverage.semanticRoles.morphologyUnmatchedCount, item.name === "unmatched" ? 1 : 0, item.name);
    assert.equal(result.coverage.semanticRoles.morphologyNotSuppliedCount, item.name === "not-supplied" ? 1 : 0, item.name);
  }
});

test("semantic-role FEATS must match the original morphology evidence", () => {
  const fixture = buildCase("es");
  fixture.semanticRoles.candidates[0].relations[0].argument.morphologyAnalyses[0].features.Case = ["Acc"];
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.ok(result.findings.some(item => item.code === "semantic-role-morphology-evidence-mismatch"));
  assert.equal(result.coverage.semanticRoles.conflictCount, 1);
  assert.equal(result.semanticRoleDecisions[0].supported, false);
  assert.equal(result.semanticRoleDecisions[0].morphologyStatus, "confirmed");
});

test("semantic-role status and supported flag must agree with explicit syntax and morphology", () => {
  const fixture = buildCase("de");
  fixture.semanticRoles.candidates[0].relations[0].status = "syntax-supported";
  fixture.semanticRoles.candidates[0].relations[0].supported = false;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.ok(result.findings.some(item => item.code === "semantic-role-decision-inconsistent"));
  assert.equal(result.coverage.semanticRoles.conflictCount, 1);
  assert.equal(result.semanticRoleDecisions[0].supported, false);
});

test("multiple semantic mappings for one explicit dependency remain ambiguous", () => {
  const fixture = buildCase("it");
  fixture.semanticRoles.candidates[0].relations.push({
    ...fixture.semanticRoles.candidates[0].relations[0],
    semanticRole: "experiencer",
    status: "mapping-ambiguous",
    supported: false
  });
  fixture.semanticRoles.candidates[0].relations[0].status = "mapping-ambiguous";
  fixture.semanticRoles.candidates[0].relations[0].supported = false;
  fixture.semanticRoles.status = "partial";
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.coverage.semanticRoles.ambiguousCount, 2);
  assert.equal(result.coverage.semanticRoles.conflictCount, 0);
  assert.ok(result.semanticRoleDecisions.every(item =>
    item.evidenceStatus === "mapping-ambiguous" && item.supported === false
  ));
});

test("syntax candidate lemma and UPOS alternatives are not collapsed by the interpretation ledger", () => {
  const fixture = buildCase("en");
  const original = fixture.sentence.candidates[0];
  fixture.sentence.candidates.push({
    ...original,
    entryId: "en:syntax:alternative-reading",
    tokens: original.tokens.map((token, index) => index === 0
      ? { ...token, lemma: "proper-name-x", upos: "PROPN" }
      : { ...token })
  });
  // A caller may provide a stale status; more than one candidate is still ambiguous evidence.
  fixture.sentence.status = "analyzed";

  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.syntax.status, "partial");
  assert.equal(result.coverage.syntax.candidateCount, 2);
  assert.equal(result.coverage.syntax.ambiguousTokenAnalysisCount, 1);
  assert.ok(result.findings.some(item =>
    item.code === "syntax-annotation-ambiguous" && item.layer === "syntax"
  ));
  assert.ok(result.findings.some(item =>
    item.code === "syntax-token-analysis-ambiguous" &&
    item.sourceSpan?.startUtf16 === START &&
    item.sourceSpan?.endUtf16 === START + 1
  ));
  assert.equal(result.coverage.morphology.alignedTokenCount, 2);
});

test("malformed caller-supplied syntax token data is rejected instead of throwing", () => {
  const fixture = buildCase("es");
  fixture.sentence.candidates[0].tokens[0].text = null;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "syntax-token-source-span-invalid");
});


test("duplicate morphology token spans are rejected instead of overwriting prior evidence", () => {
  const fixture = buildCase("pt");
  fixture.morphology.tokens.push({ ...fixture.morphology.tokens[0] });
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "duplicate-morphology-token-source-span");
});

test("morphology tokens with missing candidate lists are rejected safely", () => {
  const fixture = buildCase("ar");
  delete fixture.morphology.tokens[0].candidates;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "morphology-token-source-span-invalid");
});



test("interpretation ledger verifies preserved FEATS against original morphology evidence", () => {
  const fixture = buildCase("en");
  fixture.morphology.tokens[0].candidates[0].features = { Case: ["Nom"], Number: ["Sing"] };
  fixture.grammaticalRelations.candidates[0].relations[0].dependent.morphologyAnalyses = [{
    upos: "NOUN", features: { Case: ["Nom"], Number: ["Sing"] }
  }];
  fixture.semanticRoles.candidates[0].relations[0].argument.morphologyAnalyses[0].features = {
    Case: ["Nom"], Number: ["Sing"]
  };
  fixture.grammaticalRelations.candidates[0].relations[0].head.morphologyAnalyses = [{
    upos: "VERB", features: {}
  }];
  let result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "complete");

  fixture.grammaticalRelations.candidates[0].relations[0].dependent.morphologyAnalyses[0].features.Case = ["Acc"];
  result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.ok(result.findings.some(item => item.code === "grammatical-morphology-evidence-mismatch"));
  assert.equal(result.coverage.grammaticalRelations.conflictCount, 1);
});

test("interpretation ledger rejects missing FEATS preservation on a relation endpoint", () => {
  const fixture = buildCase("es");
  delete fixture.grammaticalRelations.candidates[0].relations[0].head.morphologyAnalyses;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.ok(result.findings.some(item => item.code === "grammatical-morphology-evidence-mismatch"));
  assert.equal(result.coverage.grammaticalRelations.conflictCount, 1);
});

test("contextual ledger rejects a resolved sense when competing candidates tie", () => {
  const fixture = buildCase("en");
  fixture.contextualMeaning.occurrences[0].candidates.push({
    ...fixture.contextualMeaning.occurrences[0].candidates[0],
    entryId: "competing-sense-entry",
    senseId: "competing-sense",
    senseLabel: "synthetic competing reading"
  });
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-sense-decision-inconsistent");
});

test("contextual evidence must obey Unicode word boundaries in the exact source window", () => {
  const fixture = buildCase("en");
  fixture.input.contextText = "z x yy";
  fixture.input.contextStartUtf16 = START - 2;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-cue-evidence-invalid");
});

test("pragmatic ledger rejects recognition when competing patterns tie", () => {
  const fixture = buildCase("es");
  fixture.pragmatics.occurrences[0].candidates.push({
    ...fixture.pragmatics.occurrences[0].candidates[0],
    entryId: "competing-pragmatic-entry",
    interpretation: "synthetic competing pragmatic reading"
  });
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "pragmatic-decision-inconsistent");
});

test("pragmatic cue evidence must obey Unicode word boundaries in the exact source window", () => {
  const fixture = buildCase("de");
  fixture.input.contextText = "z x yy";
  fixture.input.contextStartUtf16 = START - 2;
  fixture.contextualMeaning.occurrences[0].candidates[0].positiveEvidence = [{
    cue: "z", startUtf16: START - 2, endUtf16: START - 1
  }];
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "pragmatic-cue-evidence-invalid");
});

test("contextual score must be recomputable from its positive and counter evidence", () => {
  const fixture = buildCase("it");
  fixture.contextualMeaning.occurrences[0].candidates[0].score += 1;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-cue-evidence-invalid");
});

test("contextual distance threshold must be a valid bounded source-unit value", () => {
  const fixture = buildCase("pt");
  fixture.contextualMeaning.occurrences[0].candidates[0].maxCueDistanceUtf16 = 0;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-cue-evidence-invalid");
});

test("a resolved contextual sense is rejected when its published minimum evidence exceeds its hits", () => {
  const fixture = buildCase("nl");
  fixture.contextualMeaning.occurrences[0].candidates[0].minimumEvidenceHits = 2;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-sense-decision-inconsistent");
});

test("a recognized pragmatic pattern is rejected when its published minimum evidence exceeds its hits", () => {
  const fixture = buildCase("sv");
  fixture.pragmatics.occurrences[0].candidates[0].minimumEvidenceHits = 2;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "pragmatic-decision-inconsistent");
});

test("contextual cue distance is measured from the target occurrence to the exact source span", () => {
  const fixture = buildCase("fr");
  fixture.input.contextText = "x y z";
  fixture.input.contextStartUtf16 = START;
  fixture.contextualMeaning.occurrences[0].candidates[0].maxCueDistanceUtf16 = 1;
  fixture.contextualMeaning.occurrences[0].candidates[0].positiveEvidence = [{
    cue: "z", startUtf16: START + 4, endUtf16: START + 5
  }];
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-cue-evidence-invalid");
});

test("pragmatic cue distance is measured from the expression to the exact source span", () => {
  const fixture = buildCase("it");
  fixture.input.contextText = "x y z";
  fixture.input.contextStartUtf16 = START;
  fixture.pragmatics.occurrences[0].candidates[0].maxCueDistanceUtf16 = 1;
  fixture.pragmatics.occurrences[0].candidates[0].positiveEvidence = [{
    cue: "z", startUtf16: START + 4, endUtf16: START + 5
  }];
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "pragmatic-cue-evidence-invalid");
});

test("contextual selection respects a larger configured score margin over a weaker candidate", () => {
  const fixture = buildCase("de");
  fixture.contextualMeaning.occurrences[0].candidates[0].minimumScoreMargin = 2;
  fixture.contextualMeaning.occurrences[0].candidates.push({
    ...fixture.contextualMeaning.occurrences[0].candidates[0],
    entryId: "weaker-contextual-candidate",
    senseId: "weaker-sense",
    score: 0,
    positiveCueHits: 0,
    counterCueHits: 0,
    positiveEvidence: [],
    counterEvidence: [],
    minimumEvidenceHits: 1
  });
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-sense-decision-inconsistent");
});

test("pragmatic recognition respects a larger configured score margin over a weaker pattern", () => {
  const fixture = buildCase("pt");
  fixture.pragmatics.occurrences[0].candidates[0].minimumScoreMargin = 2;
  fixture.pragmatics.occurrences[0].candidates.push({
    ...fixture.pragmatics.occurrences[0].candidates[0],
    entryId: "weaker-pragmatic-candidate",
    interpretation: "synthetic weaker reading",
    score: 0,
    positiveCueHits: 0,
    counterCueHits: 0,
    positiveEvidence: [],
    counterEvidence: [],
    minimumEvidenceHits: 1
  });
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "pragmatic-decision-inconsistent");
});

test("contextual meaning cannot report a resolved sense missing from its candidates", () => {
  const fixture = buildCase("fr");
  fixture.contextualMeaning.occurrences[0].selectedSenseId = "unlisted-sense";
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-sense-decision-inconsistent");
});

test("pragmatics cannot report recognition without a matching selected pattern", () => {
  const fixture = buildCase("de");
  fixture.pragmatics.occurrences[0].selectedEntryId = "unlisted-pattern";
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "pragmatic-decision-inconsistent");
});

test("malformed result arrays from each evidence layer are rejected without leaking exceptions", () => {
  const mutations = [
    fixture => { delete fixture.input.grammaticalRelations.candidates[0].relations; },
    fixture => { delete fixture.contextualMeaning.occurrences; },
    fixture => { delete fixture.semanticRoles.candidates; },
    fixture => { delete fixture.pragmatics.occurrences; }
  ];
  for (const [index, mutate] of mutations.entries()) {
    const fixture = buildCase("en");
    mutate(fixture);
    const result = reconcileLanguageInterpretationEvidence(fixture.input);
    assert.equal(result.status, "rejected", "malformed layer " + index);
    assert.equal(result.error.code, "invalid-layer-result-structure", "malformed layer " + index);
  }
});

test("an evidence layer with a shifted source span is rejected", () => {
  const fixture = buildCase("es");
  fixture.contextualMeaning.source.endUtf16 += 1;
  fixture.contextualMeaning.source.textLengthUtf16 += 1;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-meaning-layer-sentence-span-mismatch");
});

test("missing evidence is reported as unavailable and cannot produce a complete interpretation", () => {
  const fixture = buildCase("ja");
  delete fixture.input.pragmatics;
  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.pragmatics.status, "unavailable");
  assert.ok(result.findings.some(item => item.code === "pragmatics-not-supplied"));
});


test("grammatical and semantic relations must match the exact syntax dependency arc", () => {
  const fixture = buildCase("en");
  fixture.grammaticalRelations.candidates[0].relations[0].dependency.relation = "obj";
  fixture.semanticRoles.candidates[0].relations[0].dependencyRelation = "obj";

  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.ok(result.findings.some(item => item.code === "grammatical-syntax-annotation-mismatch"));
  assert.ok(result.findings.some(item => item.code === "semantic-role-syntax-annotation-mismatch"));
  assert.equal(result.coverage.grammaticalRelations.conflictCount, 1);
  assert.equal(result.coverage.semanticRoles.conflictCount, 1);
  assert.equal(result.semanticRoleDecisions[0].evidenceStatus, "syntax-conflict");
  assert.equal(result.semanticRoleDecisions[0].supported, false);
});

test("grammatical and semantic profiles cannot point to a different syntax candidate", () => {
  const fixture = buildCase("de");
  fixture.grammaticalRelations.candidates[0].syntaxEntryId = "foreign-syntax-entry";
  fixture.semanticRoles.candidates[0].syntaxEntryId = "foreign-syntax-entry";

  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "partial");
  assert.ok(result.findings.some(item => item.code === "grammatical-syntax-annotation-mismatch"));
  assert.ok(result.findings.some(item => item.code === "semantic-role-syntax-annotation-mismatch"));
  assert.equal(result.coverage.grammaticalRelations.conflictCount, 1);
  assert.equal(result.coverage.semanticRoles.conflictCount, 1);
  assert.equal(result.semanticRoleDecisions[0].evidenceStatus, "syntax-conflict");
  assert.equal(result.semanticRoleDecisions[0].supported, false);
});


test("contextual and pragmatic cue spans are verified against the exact original block window", () => {
  const fixture = buildCase("en");
  const contextText = "left x y right";
  const contextStartUtf16 = START - 5;
  const contextWindow = {
    startUtf16: contextStartUtf16,
    endUtf16: contextStartUtf16 + contextText.length,
    textLengthUtf16: contextText.length,
    scope: "provided-context-window"
  };
  fixture.input.contextText = contextText;
  fixture.input.contextStartUtf16 = contextStartUtf16;
  fixture.contextualMeaning.contextWindow = contextWindow;
  fixture.contextualMeaning.occurrences[0].candidates[0].positiveEvidence = [{
    cue: "left",
    startUtf16: contextStartUtf16,
    endUtf16: contextStartUtf16 + 4
  }];
  fixture.pragmatics.contextWindow = contextWindow;
  fixture.pragmatics.occurrences[0].candidates[0].positiveEvidence = [{
    cue: "right",
    startUtf16: END + 1,
    endUtf16: END + 6
  }];

  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "complete");
  assert.equal(result.coverage.contextualMeaning.resolvedCount, 1);
  assert.equal(result.coverage.pragmatics.recognizedCount, 1);
});

test("contextual and pragmatic evidence is rejected when its cue text does not match the cited span", () => {
  const fixture = buildCase("en");
  fixture.contextualMeaning.occurrences[0].candidates[0].positiveEvidence[0].cue = "not-the-source-cue";

  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "contextual-cue-evidence-invalid");
});

test("a provided context window must contain the exact sentence at its declared UTF-16 offset", () => {
  const fixture = buildCase("pt");
  fixture.input.contextText = "different sentence";
  fixture.input.contextStartUtf16 = START - 1;

  const result = reconcileLanguageInterpretationEvidence(fixture.input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "interpretation-context-sentence-mismatch");
});
