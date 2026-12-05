import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  combineApprovedLanguageSemanticRelationEntries,
  loadApprovedLanguageSemanticRelationsFromPackage,
  loadApprovedLanguageSyntaxFromPackage,
  processLanguageDocument
} from "../dist/index.js";

const SENTENCE = "Mara opened the gate";
const TOKENS = [
  { id: 1, startUtf16: 0, endUtf16: 4, text: "Mara", lemma: "Mara", upos: "PROPN" },
  { id: 2, startUtf16: 5, endUtf16: 11, text: "opened", lemma: "open", upos: "VERB" },
  { id: 3, startUtf16: 12, endUtf16: 15, text: "the", lemma: "the", upos: "DET" },
  { id: 4, startUtf16: 16, endUtf16: 20, text: "gate", lemma: "gate", upos: "NOUN" }
];
const DEPENDENCIES = [
  { dependentId: 1, headId: 2, relation: "nsubj" },
  { dependentId: 2, headId: 0, relation: "root" },
  { dependentId: 3, headId: 4, relation: "det" },
  { dependentId: 4, headId: 2, relation: "obj" }
];

function makePackage(baseLanguage, family, rows, reviewStatus = "approved") {
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === baseLanguage);
  assert.ok(language, "language catalog entry exists: " + baseLanguage);
  const resourceId = "semantic-relations-" + baseLanguage;
  return {
    bytes,
    resourceId,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "semantic-relations-test-" + baseLanguage,
      packageVersion: "0.1.0",
      baseLanguage,
      displayName: "Project-owned semantic-relations test " + baseLanguage,
      targetVariantTags: [baseLanguage],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family,
        relativePath: "semantic-relations/" + baseLanguage + ".jsonl",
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
        review: {
          status: reviewStatus,
          reviewerReferences: ["synthetic-reviewer-a", "synthetic-reviewer-b"],
          evidenceReference: "synthetic-review-evidence:" + resourceId,
          reviewedAt: "2026-12-04T12:00:00.000Z"
        }
      }]
    }
  };
}

const FRAME_ROWS = [{
  schemaVersion: "1.0.0",
  entryId: "en:open:transitive",
  variantTag: "en",
  predicateLemma: "open",
  frameId: "OPEN_TRANSITIVE",
  frameLabel: "someone causes an object to become accessible",
  mappings: [
    { dependencyRelation: "nsubj", semanticRole: "agent", expectedArgumentUpos: ["PROPN", "NOUN"] },
    { dependencyRelation: "obj", semanticRole: "patient", expectedArgumentUpos: ["NOUN", "PROPN"] }
  ]
}];

async function loadSyntax() {
  const resource = makePackage("en", "syntax", [{
    schemaVersion: "1.0.0",
    entryId: "en:mara-opened-gate",
    variantTag: "en",
    sentence: SENTENCE,
    tokens: TOKENS,
    dependencies: DEPENDENCIES
  }]);
  const loaded = await loadApprovedLanguageSyntaxFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  return loaded;
}

async function loadFrames(rows = FRAME_ROWS, reviewStatus = "approved") {
  const resource = makePackage("en", "lexicon", rows, reviewStatus);
  const loaded = await loadApprovedLanguageSemanticRelationsFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  return { resource, loaded };
}

test("reviewed semantic frame maps explicit nsubj/obj dependencies to agent/patient roles", async () => {
  const syntax = await loadSyntax();
  const { loaded } = await loadFrames();
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const syntaxSentence = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: [{
      entryId: "en:mara-opened-gate", annotationKind: "dependency-tree",
      tokens: TOKENS, dependencies: DEPENDENCIES, constituents: [], clauses: [],
      resourceId: syntax.entries[0].resourceId,
      provenance: {
        sourceReference: "test-syntax",
        reviewEvidenceReference: "test-review",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-04T12:00:00.000Z",
        resourceSha256: "a".repeat(64)
      }
    }]
  };
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const result = analyzeLanguageSemanticRelations({
    languageTag: "en", sentence: syntaxSentence, entries: loaded.entries
  });
  assert.equal(result.status, "complete");
  assert.equal(result.coverage.relationCount, 2);
  assert.deepEqual(result.candidates[0].relations.map(item => item.semanticRole), ["agent", "patient"]);
  assert.deepEqual(result.candidates[0].relations.map(item => item.argument.text), ["Mara", "gate"]);
  assert.ok(result.candidates[0].relations.every(item => item.status === "syntax-supported"));
  for (const relation of result.candidates[0].relations) {
    assert.equal(SENTENCE.slice(relation.predicate.startUtf16, relation.predicate.endUtf16), "opened");
    assert.equal(SENTENCE.slice(relation.argument.startUtf16, relation.argument.endUtf16), relation.argument.text);
  }
});

test("semantic frame is exact-locale scoped and does not leak across languages", async () => {
  const { loaded } = await loadFrames();
  const syntax = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: []
  };
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const result = analyzeLanguageSemanticRelations({
    languageTag: "es", sentence: syntax, entries: loaded.entries
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.warning, "no-approved-semantic-frame-for-exact-variant");
});

test("loader rejects semantic frame packages that have not passed review", async () => {
  const { loaded } = await loadFrames(FRAME_ROWS, "pending");
  assert.equal(loaded.status, "pending");
  assert.equal(loaded.entries.length, 0);
});

test("loader rejects tampered semantic frame asset bytes", async () => {
  const resource = makePackage("en", "lexicon", FRAME_ROWS);
  const changed = new Uint8Array(resource.bytes);
  changed[changed.length - 3] ^= 1;
  const loaded = await loadApprovedLanguageSemanticRelationsFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: changed }]
  });
  assert.equal(loaded.status, "rejected");
  assert.match(loaded.error.code, /integrity|mismatch/u);
});

test("combiner accepts only verified semantic relation collections", async () => {
  const { loaded } = await loadFrames();
  assert.ok(combineApprovedLanguageSemanticRelationEntries([loaded.entries]));
  assert.equal(combineApprovedLanguageSemanticRelationEntries([FRAME_ROWS]), null);
});

test("semantic roles require dependency evidence and never invent absent arguments", async () => {
  const { loaded } = await loadFrames();
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const noObject = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: [{
      entryId: "synthetic-no-object", annotationKind: "dependency-tree",
      tokens: TOKENS, dependencies: [
        { dependentId: 1, headId: 2, relation: "nsubj" },
        { dependentId: 2, headId: 0, relation: "root" },
        { dependentId: 3, headId: 4, relation: "det" },
        { dependentId: 4, headId: 0, relation: "root" }
      ]
    }]
  };
  const result = analyzeLanguageSemanticRelations({
    languageTag: "en", sentence: noObject, entries: loaded.entries
  });
  assert.equal(result.coverage.relationCount, 1);
  assert.deepEqual(result.candidates[0].relations.map(item => item.semanticRole), ["agent"]);
});

test("public document pipeline exposes semantic relation profiles", async () => {
  const syntaxPackage = makePackage("en", "syntax", [{
    schemaVersion: "1.0.0",
    entryId: "en:mara-opened-gate",
    variantTag: "en",
    sentence: SENTENCE,
    tokens: TOKENS,
    dependencies: DEPENDENCIES
  }]);
  const framePackage = makePackage("en", "lexicon", FRAME_ROWS);
  const [syntax, frames] = await Promise.all([
    loadApprovedLanguageSyntaxFromPackage({
      languageTag: "en", manifest: syntaxPackage.manifest,
      assets: [{ resourceId: syntaxPackage.resourceId, bytes: syntaxPackage.bytes }]
    }),
    loadApprovedLanguageSemanticRelationsFromPackage({
      languageTag: "en", manifest: framePackage.manifest,
      assets: [{ resourceId: framePackage.resourceId, bytes: framePackage.bytes }]
    })
  ]);
  assert.equal(syntax.status, "loaded");
  assert.equal(frames.status, "loaded");
  const result = processLanguageDocument({
    projectId: "semantic-relations-runtime",
    documentId: "mara-opened-gate",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(SENTENCE),
    languageTag: "en",
    approvedSyntaxEntries: syntax.entries,
    approvedSemanticRelationEntries: frames.entries
  });
  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.semanticRelationProfiles.length, 1);
  const analysis = result.semanticRelationProfiles[0].analysis;
  assert.equal(analysis.coverage.relationCount, 2);
  assert.deepEqual(analysis.candidates[0].relations.map(item => item.semanticRole), ["agent", "patient"]);
});

test("semantic role package and mapping contracts run technically for all 30 base locales", async () => {
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const language of LANGUAGE_CATALOG) {
    const rows = [{
      schemaVersion: "1.0.0",
      entryId: language.tag + ":act-frame",
      variantTag: language.tag,
      predicateLemma: "act",
      frameId: "SYNTHETIC_ACT",
      frameLabel: "synthetic test frame",
      mappings: [{ dependencyRelation: "nsubj", semanticRole: "agent", expectedArgumentUpos: ["NOUN"] }]
    }];
    const resource = makePackage(language.tag, "lexicon", rows);
    const loaded = await loadApprovedLanguageSemanticRelationsFromPackage({
      languageTag: language.tag,
      manifest: resource.manifest,
      assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
    });
    assert.equal(loaded.status, "loaded", language.tag);
    const sentence = {
      index: 0, startUtf16: 0, endUtf16: 11, text: "entity acts",
      status: "analyzed",
      candidates: [{
        entryId: "synthetic-syntax",
        annotationKind: "dependency-tree",
        tokens: [
          { id: 1, startUtf16: 0, endUtf16: 6, text: "entity", lemma: "entity", upos: "NOUN" },
          { id: 2, startUtf16: 7, endUtf16: 11, text: "acts", lemma: "act", upos: "VERB" }
        ],
        dependencies: [{ dependentId: 1, headId: 2, relation: "nsubj" }]
      }]
    };
    const result = analyzeLanguageSemanticRelations({
      languageTag: language.tag, sentence, entries: loaded.entries
    });
    assert.equal(result.status, "complete", language.tag);
    assert.equal(result.coverage.supportedRelationCount, 1, language.tag);
  }
});


test("semantic-role arguments retain all morphological readings and exact FEATS evidence", async () => {
  const { loaded } = await loadFrames();
  const syntaxSentence = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: [{
      entryId: "en:mara-opened-gate", annotationKind: "dependency-tree",
      tokens: TOKENS, dependencies: DEPENDENCIES, constituents: [], clauses: [],
      resourceId: "syntax-resource",
      provenance: {
        sourceReference: "test-syntax", reviewEvidenceReference: "test-review",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-04T12:00:00.000Z", resourceSha256: "a".repeat(64)
      }
    }]
  };
  const morphology = {
    status: "complete",
    language: { tag: "en", baseLanguage: "en", resolution: "exact-variant" },
    source: { startUtf16: 0, endUtf16: SENTENCE.length, textLengthUtf16: SENTENCE.length },
    tokens: [
      { startUtf16: 0, endUtf16: 4, surfaceForm: "Mara", status: "analyzed", candidates: [
        { lemma: "Mara", upos: "PROPN", featureBundle: "Number=Sing", features: { Number: ["Sing"] },
          entryIds: ["mara-1"], resourceIds: ["morph-en"] }
      ] },
      { startUtf16: 5, endUtf16: 11, surfaceForm: "opened", status: "analyzed", candidates: [
        { lemma: "open", upos: "VERB", featureBundle: "Tense=Past|VerbForm=Fin|Voice=Act",
          features: { Tense: ["Past"], VerbForm: ["Fin"], Voice: ["Act"] },
          entryIds: ["open-past"], resourceIds: ["morph-en"] }
      ] },
      { startUtf16: 12, endUtf16: 15, surfaceForm: "the", status: "analyzed", candidates: [
        { lemma: "the", upos: "DET", featureBundle: "_", features: {},
          entryIds: ["the-det"], resourceIds: ["morph-en"] }
      ] },
      { startUtf16: 16, endUtf16: 20, surfaceForm: "gate", status: "analyzed", candidates: [
        { lemma: "gate", upos: "NOUN", featureBundle: "Number=Sing", features: { Number: ["Sing"] },
          entryIds: ["gate-n"], resourceIds: ["morph-en"] }
      ] }
    ]
  };
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const result = analyzeLanguageSemanticRelations({
    languageTag: "en", sentence: syntaxSentence, entries: loaded.entries, morphology
  });
  assert.equal(result.status, "complete");
  const agent = result.candidates[0].relations.find(item => item.semanticRole === "agent");
  const patient = result.candidates[0].relations.find(item => item.semanticRole === "patient");
  assert.equal(agent.argument.morphologyStatus, "confirmed");
  assert.deepEqual(agent.argument.morphologyAnalyses[0].features, { Number: ["Sing"] });
  assert.deepEqual(patient.argument.morphologyAnalyses[0].features, { Number: ["Sing"] });
});


test("competing semantic roles for one dependency are preserved as ambiguous", async () => {
  const rows = [{
    ...FRAME_ROWS[0],
    mappings: [
      { dependencyRelation: "nsubj", semanticRole: "agent", expectedArgumentUpos: ["PROPN", "NOUN"] },
      { dependencyRelation: "nsubj", semanticRole: "experiencer", expectedArgumentUpos: ["PROPN", "NOUN"] },
      { dependencyRelation: "obj", semanticRole: "patient", expectedArgumentUpos: ["NOUN", "PROPN"] }
    ]
  }];
  const syntax = await loadSyntax();
  const { loaded } = await loadFrames(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const syntaxSentence = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: [{
      entryId: "en:mara-opened-gate", annotationKind: "dependency-tree",
      tokens: TOKENS, dependencies: DEPENDENCIES, constituents: [], clauses: [],
      resourceId: syntax.entries[0].resourceId,
      provenance: {
        sourceReference: "test-syntax",
        reviewEvidenceReference: "test-review",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-04T12:00:00.000Z",
        resourceSha256: "a".repeat(64)
      }
    }]
  };
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const result = analyzeLanguageSemanticRelations({
    languageTag: "en", sentence: syntaxSentence, entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.relationCount, 3);
  assert.equal(result.coverage.supportedRelationCount, 1);
  assert.equal(result.coverage.ambiguousRelationCount, 2);
  assert.equal(result.coverage.conflictCount, 0);
  assert.deepEqual(
    result.candidates[0].relations.map(item => item.semanticRole),
    ["agent", "experiencer", "patient"]
  );
  assert.deepEqual(
    result.candidates[0].relations.map(item => item.status),
    ["mapping-ambiguous", "mapping-ambiguous", "syntax-supported"]
  );
  assert.deepEqual(
    result.candidates[0].relations.map(item => item.supported),
    [false, false, true]
  );
});


test("semantic frame predicate matching uses locale-aware Unicode case folding", async () => {
  const rows = [{
    ...FRAME_ROWS[0],
    predicateLemma: "OPEN"
  }];
  const syntax = await loadSyntax();
  const { loaded } = await loadFrames(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const syntaxSentence = {
    index: 0, startUtf16: 0, endUtf16: SENTENCE.length, text: SENTENCE,
    status: "analyzed", candidates: [{
      entryId: "en:mara-opened-gate", annotationKind: "dependency-tree",
      tokens: TOKENS, dependencies: DEPENDENCIES, constituents: [], clauses: [],
      resourceId: syntax.entries[0].resourceId,
      provenance: {
        sourceReference: "test-syntax",
        reviewEvidenceReference: "test-review",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        reviewedAt: "2026-12-04T12:00:00.000Z",
        resourceSha256: "a".repeat(64)
      }
    }]
  };
  const { analyzeLanguageSemanticRelations } = await import("../dist/index.js");
  const result = analyzeLanguageSemanticRelations({
    languageTag: "en", sentence: syntaxSentence, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.coverage.relationCount, 2);
  assert.deepEqual(result.candidates[0].relations.map(item => item.semanticRole), ["agent", "patient"]);
});
