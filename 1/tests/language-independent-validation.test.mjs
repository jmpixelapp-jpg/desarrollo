import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  evaluateLanguageGoldCases,
  loadApprovedLanguageGoldEvaluationPackage
} from "../dist/index.js";

function makeGoldPackage(baseLanguage, rows, reviewStatus = "approved") {
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === baseLanguage);
  assert.ok(language, "language catalog entry exists: " + baseLanguage);
  const resourceId = "gold-evaluation-" + baseLanguage;
  return {
    bytes,
    resourceId,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "gold-evaluation-test-" + baseLanguage,
      packageVersion: "0.1.0",
      baseLanguage,
      displayName: "Project-owned gold evaluation test " + baseLanguage,
      targetVariantTags: [baseLanguage],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family: "gold-evaluation",
        relativePath: "gold/" + baseLanguage + ".jsonl",
        format: "jsonl",
        byteLength: bytes.byteLength,
        sha256,
        languageTag: baseLanguage,
        variantTags: [baseLanguage],
        observedScripts: language.scripts,
        direction: language.defaultDirection,
        origin: "project-authored",
        rightsHolderReference: "project",
        rightsGrantReference: "grant:" + resourceId,
        creatorReference: "project-test-author",
        sourceReference: "project-authored-test:" + resourceId,
        createdAt: "2026-12-04T12:00:00.000Z",
        privacyStatus: "non-personal",
        corpusStats: {
          documentCount: 3,
          independentSourceCount: 2,
          genreCount: 2,
          testDocumentCount: 1
        },
        review: {
          status: reviewStatus,
          reviewerReferences: ["reviewer-manifest-a", "reviewer-manifest-b"],
          evidenceReference: "manifest-review-evidence:" + resourceId,
          adjudicationReference: "manifest-adjudication:" + resourceId,
          reviewedAt: "2026-12-04T12:00:00.000Z"
        }
      }]
    }
  };
}

function makeCase(baseLanguage, id, expectedValue, dimension = "contextual-sense") {
  return {
    schemaVersion: "1.0.0",
    caseId: id,
    variantTag: baseLanguage,
    dimension,
    inputText: "synthetic source text for " + id,
    expectedValue,
    goldClass: "independent-human-adjudicated",
    reviewerReferences: ["native-review-ref-a", "native-review-ref-b"],
    adjudicationReference: "adjudication:" + id,
    reviewEvidenceReference: "gold-review:" + id,
    reviewedAt: "2026-12-04T12:00:00.000Z"
  };
}

async function loadCases(baseLanguage = "en", rows) {
  const resource = makeGoldPackage(baseLanguage, rows);
  const loaded = await loadApprovedLanguageGoldEvaluationPackage({
    languageTag: baseLanguage,
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  return { resource, loaded };
}

test("gold evaluator scores exact JSON agreement and never certifies human acceptance", async () => {
  const rows = [
    makeCase("en", "sense-1", "financial-institution"),
    makeCase("en", "sense-2", { selected: "river-edge", confidenceBand: "reviewed" })
  ];
  const { loaded } = await loadCases("en", rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const result = evaluateLanguageGoldCases({
    languageTag: "en",
    dimension: "contextual-sense",
    cases: loaded.cases,
    observations: [
      { caseId: "sense-1", observedValue: "financial-institution" },
      { caseId: "sense-2", observedValue: { confidenceBand: "reviewed", selected: "river-edge" } }
    ],
    minimumCases: 2,
    minimumAccuracy: 1
  });
  assert.equal(result.status, "scored");
  assert.equal(result.counts.goldCases, 2);
  assert.equal(result.counts.correctCases, 2);
  assert.equal(result.metrics.accuracy, 1);
  assert.equal(result.metrics.coverage, 1);
  assert.equal(result.qualityGate.status, "pass");
  assert.equal(result.humanValidation.status, "not-certified");
  assert.equal(result.humanValidation.reason,
    "reviewer-competence-and-authenticity-require-independent-audit");
});

test("missing and incorrect observations reduce quality gate and retain case IDs", async () => {
  const rows = [
    makeCase("en", "morph-1", { lemma: "run", upos: "VERB" }, "morphology"),
    makeCase("en", "morph-2", { lemma: "go", upos: "VERB" }, "morphology"),
    makeCase("en", "morph-3", { lemma: "walk", upos: "VERB" }, "morphology")
  ];
  const { loaded } = await loadCases("en", rows);
  const result = evaluateLanguageGoldCases({
    languageTag: "en",
    dimension: "morphology",
    cases: loaded.cases,
    observations: [
      { caseId: "morph-1", observedValue: { lemma: "run", upos: "VERB" } },
      { caseId: "morph-2", observedValue: { lemma: "go", upos: "NOUN" } },
      { caseId: "extra-case", observedValue: "noise" }
    ],
    minimumCases: 3,
    minimumAccuracy: 0.95
  });
  assert.equal(result.qualityGate.status, "fail");
  assert.equal(result.counts.correctCases, 1);
  assert.equal(result.counts.incorrectCases, 2);
  assert.equal(result.counts.missingCases, 1);
  assert.equal(result.counts.extraCases, 1);
  assert.deepEqual(result.mismatches.map(item => item.caseId).sort(),
    ["morph-2", "morph-3"]);
  assert.equal(result.metrics.coverage, 2 / 3);
});

test("gold loader rejects insufficient reviewer references and missing adjudication", async () => {
  const invalid = makeCase("en", "bad-gold", "a");
  invalid.reviewerReferences = ["only-one"];
  const invalidResource = makeGoldPackage("en", [invalid]);
  const loaded = await loadApprovedLanguageGoldEvaluationPackage({
    languageTag: "en",
    manifest: invalidResource.manifest,
    assets: [{ resourceId: invalidResource.resourceId, bytes: invalidResource.bytes }]
  });
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.error.code, "language-gold-case-invalid");
});

test("gold loader blocks pending review and detects modified bytes", async () => {
  const rows = [makeCase("en", "gold-pending", "a")];
  const pendingResource = makeGoldPackage("en", rows, "pending");
  const pending = await loadApprovedLanguageGoldEvaluationPackage({
    languageTag: "en",
    manifest: pendingResource.manifest,
    assets: [{ resourceId: pendingResource.resourceId, bytes: pendingResource.bytes }]
  });
  assert.equal(pending.status, "rejected");
  assert.equal(pending.error.code, "invalid-language-data-package-gold-review-incomplete");

  const resource = makeGoldPackage("en", rows);
  const changed = new Uint8Array(resource.bytes);
  changed[changed.length - 3] ^= 1;
  const tampered = await loadApprovedLanguageGoldEvaluationPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: changed }]
  });
  assert.equal(tampered.status, "rejected");
  assert.match(tampered.error.code, /integrity|mismatch/u);
});

test("evaluator rejects unverified arrays and wrong exact locale", async () => {
  const rows = [makeCase("en", "gold-1", "sense")];
  const { loaded } = await loadCases("en", rows);
  const unverified = evaluateLanguageGoldCases({
    languageTag: "en", dimension: "contextual-sense", cases: rows,
    observations: [{ caseId: "gold-1", observedValue: "sense" }],
    minimumCases: 1
  });
  assert.equal(unverified.status, "rejected");
  const wrongLocale = evaluateLanguageGoldCases({
    languageTag: "es", dimension: "contextual-sense", cases: loaded.cases,
    observations: [{ caseId: "gold-1", observedValue: "sense" }],
    minimumCases: 1
  });
  assert.equal(wrongLocale.status, "rejected");
});

test("gold package contract can be loaded and scored for all 30 base locales with synthetic cases", async () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const language of LANGUAGE_CATALOG) {
    const rows = [makeCase(language.tag, language.tag + ":gold-case", "synthetic-expected")];
    const resource = makeGoldPackage(language.tag, rows);
    const loaded = await loadApprovedLanguageGoldEvaluationPackage({
      languageTag: language.tag,
      manifest: resource.manifest,
      assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
    });
    assert.equal(loaded.status, "loaded", language.tag);
    const result = evaluateLanguageGoldCases({
      languageTag: language.tag,
      dimension: "contextual-sense",
      cases: loaded.cases,
      observations: [{ caseId: language.tag + ":gold-case", observedValue: "synthetic-expected" }],
      minimumCases: 1,
      minimumAccuracy: 1
    });
    assert.equal(result.status, "scored", language.tag);
    assert.equal(result.qualityGate.status, "pass", language.tag);
    assert.equal(result.humanValidation.status, "not-certified", language.tag);
  }
});
