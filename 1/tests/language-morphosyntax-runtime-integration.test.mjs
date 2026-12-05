import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  loadApprovedLanguageMorphologyFromPackage,
  loadApprovedLanguageSyntaxFromPackage,
  processLanguageDocument
} from "../dist/index.js";

// The punctuation mark is deliberately omitted from the syntax dependency
// sample below only if it is also omitted from the sentence source. This
// sentence has no trailing punctuation so every syntax token has a word form.
const SENTENCE = "A lamp shines";
const TOKENS = [
  { id: 1, startUtf16: 0, endUtf16: 1, text: "A", lemma: "a", upos: "DET" },
  { id: 2, startUtf16: 2, endUtf16: 6, text: "lamp", lemma: "lamp", upos: "NOUN" },
  { id: 3, startUtf16: 7, endUtf16: 13, text: "shines", lemma: "shine", upos: "VERB" }
];
const DEPENDENCIES = [
  { dependentId: 1, headId: 2, relation: "det" },
  { dependentId: 2, headId: 3, relation: "nsubj" },
  { dependentId: 3, headId: 0, relation: "root" }
];

function makeManifest(family, resourceId, rows) {
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === "en");
  assert.ok(language);
  const review = {
    status: "approved",
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    evidenceReference: "review:" + resourceId,
    reviewedAt: "2026-12-04T12:00:00.000Z"
  };
  return {
    bytes,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "runtime-cross-layer-" + family,
      packageVersion: "0.1.0",
      baseLanguage: "en",
      displayName: "Runtime cross-layer " + family,
      targetVariantTags: ["en"],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family,
        relativePath: family + "/en.jsonl",
        format: "jsonl",
        byteLength: bytes.byteLength,
        sha256,
        languageTag: "en",
        variantTags: ["en"],
        observedScripts: language.scripts,
        direction: language.defaultDirection,
        origin: "project-authored",
        rightsHolderReference: "project",
        rightsGrantReference: "grant:" + resourceId,
        creatorReference: "project-test-author",
        sourceReference: "project-authored-test:" + resourceId,
        createdAt: "2026-12-04T12:00:00.000Z",
        privacyStatus: "non-personal",
        review
      }]
    }
  };
}

test("processLanguageDocument joins verified morphology and syntax into grammatical relations", async () => {
  const morphologyRows = [
    { schemaVersion: "1.0.0", entryId: "en:a:det", variantTag: "en", surfaceForm: "A", lemma: "a", upos: "DET", featureBundle: "_" },
    { schemaVersion: "1.0.0", entryId: "en:lamp:noun", variantTag: "en", surfaceForm: "lamp", lemma: "lamp", upos: "NOUN", featureBundle: "Number=Sing" },
    { schemaVersion: "1.0.0", entryId: "en:shines:verb", variantTag: "en", surfaceForm: "shines", lemma: "shine", upos: "VERB", featureBundle: "Mood=Ind|Number=Sing|Person=3|Tense=Pres|VerbForm=Fin" }
  ];
  const syntaxRows = [{
    schemaVersion: "1.0.0",
    entryId: "en:basic-clause:a-lamp-shines",
    variantTag: "en",
    sentence: SENTENCE,
    tokens: TOKENS,
    dependencies: DEPENDENCIES
  }];

  const morphologyPackage = makeManifest("morphology", "runtime-morphology-en", morphologyRows);
  const syntaxPackage = makeManifest("syntax", "runtime-syntax-en", syntaxRows);
  const morphology = await loadApprovedLanguageMorphologyFromPackage({
    languageTag: "en",
    manifest: morphologyPackage.manifest,
    assets: [{ resourceId: "runtime-morphology-en", bytes: morphologyPackage.bytes }]
  });
  const syntax = await loadApprovedLanguageSyntaxFromPackage({
    languageTag: "en",
    manifest: syntaxPackage.manifest,
    assets: [{ resourceId: "runtime-syntax-en", bytes: syntaxPackage.bytes }]
  });

  assert.equal(morphology.status, "loaded", morphology.error?.message);
  assert.equal(syntax.status, "loaded", syntax.error?.message);

  const result = processLanguageDocument({
    projectId: "runtime-morphosyntax-integration",
    documentId: "en-a-lamp-shines",
    revision: 1,
    fileName: "sample.txt",
    bytes: new TextEncoder().encode(SENTENCE),
    languageTag: "en",
    approvedMorphologyEntries: morphology.entries,
    approvedSyntaxEntries: syntax.entries
  });

  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.morphologyProfiles.length, 1);
  assert.equal(result.syntaxProfiles.length, 1);
  assert.equal(result.grammaticalRelationProfiles.length, 1);
  const profile = result.grammaticalRelationProfiles[0].analysis;
  assert.equal(profile.status, "complete");
  assert.equal(profile.coverage.dependencyCount, 3);
  assert.equal(profile.coverage.consistentCount, 3);
  assert.equal(profile.coverage.ambiguousCount, 0);
  assert.equal(profile.coverage.conflictCount, 0);
  assert.equal(profile.coverage.unverifiedCount, 0);
  assert.deepEqual(profile.candidates[0].relations.map(relation => relation.dependency.relation),
    ["det", "nsubj", "root"]);
  assert.equal(profile.candidates[0].relations[1].dependent.surfaceForm, "lamp");
  assert.equal(profile.candidates[0].relations[1].dependent.syntaxUpos, "NOUN");
  assert.equal(profile.candidates[0].relations[1].head.surfaceForm, "shines");
});


async function loadRuntimeEntries(morphologyRows) {
  const syntaxRows = [{
    schemaVersion: "1.0.0",
    entryId: "en:basic-clause:a-lamp-shines",
    variantTag: "en",
    sentence: SENTENCE,
    tokens: TOKENS,
    dependencies: DEPENDENCIES
  }];
  const morphologyPackage = makeManifest("morphology", "runtime-morphology-en", morphologyRows);
  const syntaxPackage = makeManifest("syntax", "runtime-syntax-en", syntaxRows);
  const [morphology, syntax] = await Promise.all([
    loadApprovedLanguageMorphologyFromPackage({
      languageTag: "en",
      manifest: morphologyPackage.manifest,
      assets: [{ resourceId: "runtime-morphology-en", bytes: morphologyPackage.bytes }]
    }),
    loadApprovedLanguageSyntaxFromPackage({
      languageTag: "en",
      manifest: syntaxPackage.manifest,
      assets: [{ resourceId: "runtime-syntax-en", bytes: syntaxPackage.bytes }]
    })
  ]);
  assert.equal(morphology.status, "loaded", morphology.error?.message);
  assert.equal(syntax.status, "loaded", syntax.error?.message);
  return { morphology, syntax };
}

function runWithEntries(entries) {
  return processLanguageDocument({
    projectId: "runtime-morphosyntax-integration",
    documentId: "en-a-lamp-shines",
    revision: 1,
    fileName: "sample.txt",
    bytes: new TextEncoder().encode(SENTENCE),
    languageTag: "en",
    approvedMorphologyEntries: entries.morphology.entries,
    approvedSyntaxEntries: entries.syntax.entries
  });
}

test("public runtime reports an UPOS mismatch as a conflict without rewriting syntax", async () => {
  const entries = await loadRuntimeEntries([
    { schemaVersion: "1.0.0", entryId: "a-det", variantTag: "en", surfaceForm: "A", lemma: "a", upos: "DET", featureBundle: "_" },
    { schemaVersion: "1.0.0", entryId: "lamp-verb", variantTag: "en", surfaceForm: "lamp", lemma: "lamp", upos: "VERB", featureBundle: "Number=Sing" },
    { schemaVersion: "1.0.0", entryId: "shines-verb", variantTag: "en", surfaceForm: "shines", lemma: "shine", upos: "VERB", featureBundle: "Tense=Pres|VerbForm=Fin" }
  ]);
  const result = runWithEntries(entries);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const profile = result.grammaticalRelationProfiles[0].analysis;
  assert.equal(profile.status, "partial");
  assert.ok(profile.coverage.conflictCount > 0);
  const subject = profile.candidates[0].relations.find(item => item.dependency.relation === "nsubj");
  assert.equal(subject.status, "conflict");
  assert.equal(subject.dependent.syntaxUpos, "NOUN");
  assert.deepEqual(subject.dependent.morphologyCandidateUpos, ["VERB"]);
});

test("public runtime preserves UPOS homography as ambiguous evidence", async () => {
  const entries = await loadRuntimeEntries([
    { schemaVersion: "1.0.0", entryId: "a-det", variantTag: "en", surfaceForm: "A", lemma: "a", upos: "DET", featureBundle: "_" },
    { schemaVersion: "1.0.0", entryId: "lamp-noun", variantTag: "en", surfaceForm: "lamp", lemma: "lamp", upos: "NOUN", featureBundle: "Number=Sing" },
    { schemaVersion: "1.0.0", entryId: "lamp-verb", variantTag: "en", surfaceForm: "lamp", lemma: "lamp", upos: "VERB", featureBundle: "VerbForm=Fin" },
    { schemaVersion: "1.0.0", entryId: "shines-verb", variantTag: "en", surfaceForm: "shines", lemma: "shine", upos: "VERB", featureBundle: "Tense=Pres|VerbForm=Fin" }
  ]);
  const result = runWithEntries(entries);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const profile = result.grammaticalRelationProfiles[0].analysis;
  assert.equal(profile.status, "partial");
  assert.ok(profile.coverage.ambiguousCount > 0);
  const subject = profile.candidates[0].relations.find(item => item.dependency.relation === "nsubj");
  assert.equal(subject.dependent.evidenceStatus, "ambiguous");
  assert.deepEqual(subject.dependent.morphologyCandidateUpos, ["NOUN", "VERB"]);
});

test("public runtime reports unverified edges when exact morphology evidence is missing", async () => {
  const entries = await loadRuntimeEntries([
    { schemaVersion: "1.0.0", entryId: "a-det", variantTag: "en", surfaceForm: "A", lemma: "a", upos: "DET", featureBundle: "_" },
    { schemaVersion: "1.0.0", entryId: "shines-verb", variantTag: "en", surfaceForm: "shines", lemma: "shine", upos: "VERB", featureBundle: "Tense=Pres|VerbForm=Fin" }
  ]);
  const result = runWithEntries(entries);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const profile = result.grammaticalRelationProfiles[0].analysis;
  assert.equal(profile.status, "partial");
  assert.ok(profile.coverage.unverifiedCount > 0);
  const subject = profile.candidates[0].relations.find(item => item.dependency.relation === "nsubj");
  assert.equal(subject.dependent.evidenceStatus, "unverified");
  assert.equal(subject.dependent.morphologyTokenStatus, "unmatched");
});


async function runWithMorphologyRows(rows) {
  const morphologyPackage = makeManifest("morphology", "runtime-morphology-en", rows);
  const syntaxPackage = makeManifest("syntax", "runtime-syntax-en", [{
    schemaVersion: "1.0.0",
    entryId: "en:basic-clause:a-lamp-shines",
    variantTag: "en",
    sentence: SENTENCE,
    tokens: TOKENS,
    dependencies: DEPENDENCIES
  }]);
  const [morphology, syntax] = await Promise.all([
    loadApprovedLanguageMorphologyFromPackage({
      languageTag: "en",
      manifest: morphologyPackage.manifest,
      assets: [{ resourceId: "runtime-morphology-en", bytes: morphologyPackage.bytes }]
    }),
    loadApprovedLanguageSyntaxFromPackage({
      languageTag: "en",
      manifest: syntaxPackage.manifest,
      assets: [{ resourceId: "runtime-syntax-en", bytes: syntaxPackage.bytes }]
    })
  ]);
  assert.equal(morphology.status, "loaded", morphology.error?.message);
  assert.equal(syntax.status, "loaded", syntax.error?.message);
  return processLanguageDocument({
    projectId: "runtime-morphosyntax-integration",
    documentId: "en-a-lamp-shines",
    revision: 1,
    fileName: "sample.txt",
    bytes: new TextEncoder().encode(SENTENCE),
    languageTag: "en",
    approvedMorphologyEntries: morphology.entries,
    approvedSyntaxEntries: syntax.entries
  });
}

const baseMorphologyRows = [
  { schemaVersion: "1.0.0", entryId: "en:a:det", variantTag: "en", surfaceForm: "A", lemma: "a", upos: "DET", featureBundle: "_" },
  { schemaVersion: "1.0.0", entryId: "en:lamp:noun", variantTag: "en", surfaceForm: "lamp", lemma: "lamp", upos: "NOUN", featureBundle: "Number=Sing" },
  { schemaVersion: "1.0.0", entryId: "en:shines:verb", variantTag: "en", surfaceForm: "shines", lemma: "shine", upos: "VERB", featureBundle: "Tense=Pres|VerbForm=Fin" }
];

test("public runtime exposes a cross-layer UPOS conflict and preserves the original dependency", async () => {
  const rows = baseMorphologyRows.map(row => row.surfaceForm === "lamp" ? { ...row, upos: "VERB" } : row);
  const result = await runWithMorphologyRows(rows);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const profile = result.grammaticalRelationProfiles[0].analysis;
  assert.equal(profile.status, "partial");
  assert.ok(profile.coverage.conflictCount > 0);
  const subject = profile.candidates[0].relations.find(relation => relation.dependency.relation === "nsubj");
  assert.equal(subject.dependency.headId, 3);
  assert.equal(subject.dependent.syntaxUpos, "NOUN");
  assert.deepEqual(subject.dependent.morphologyCandidateUpos, ["VERB"]);
  assert.equal(subject.status, "conflict");
});

test("public runtime preserves homograph UPOS ambiguity across syntax and morphology", async () => {
  const rows = [
    ...baseMorphologyRows.filter(row => row.surfaceForm !== "lamp"),
    { schemaVersion: "1.0.0", entryId: "en:lamp:noun", variantTag: "en", surfaceForm: "lamp", lemma: "lamp", upos: "NOUN", featureBundle: "Number=Sing" },
    { schemaVersion: "1.0.0", entryId: "en:lamp:verb", variantTag: "en", surfaceForm: "lamp", lemma: "lamp", upos: "VERB", featureBundle: "VerbForm=Fin" }
  ];
  const result = await runWithMorphologyRows(rows);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const profile = result.grammaticalRelationProfiles[0].analysis;
  assert.equal(profile.status, "partial");
  assert.ok(profile.coverage.ambiguousCount > 0);
  const subject = profile.candidates[0].relations.find(relation => relation.dependency.relation === "nsubj");
  assert.equal(subject.dependent.evidenceStatus, "ambiguous");
  assert.deepEqual(subject.dependent.morphologyCandidateUpos, ["NOUN", "VERB"]);
});

test("public runtime marks syntax relations unverified when morphology has no exact form", async () => {
  const rows = baseMorphologyRows.filter(row => row.surfaceForm !== "lamp");
  const result = await runWithMorphologyRows(rows);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const profile = result.grammaticalRelationProfiles[0].analysis;
  assert.equal(profile.status, "partial");
  assert.ok(profile.coverage.unverifiedCount > 0);
  const subject = profile.candidates[0].relations.find(relation => relation.dependency.relation === "nsubj");
  assert.equal(subject.dependent.evidenceStatus, "unverified");
  assert.equal(subject.dependent.morphologyTokenStatus, "unmatched");
});
