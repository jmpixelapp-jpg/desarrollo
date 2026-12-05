import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  analyzeLanguageMorphology,
  processLanguageDocument
} from "../dist/index.js";

const samples = [
  ["en", "word", "word"], ["zh", "小灯", "小灯"], ["es", "palabra", "palabra"],
  ["fr", "mot", "mot"], ["de", "Wort", "Wort"], ["ru", "слово", "слово"],
  ["ja", "言葉", "言葉"], ["pt", "palavra", "palavra"], ["it", "parola", "parola"],
  ["ar", "كلمة", "كلمة"], ["ko", "말", "말"], ["nl", "woord", "woord"],
  ["hi", "शब्द", "शब्द"], ["bn", "শব্দ", "শব্দ"], ["ur", "لفظ", "لفظ"],
  ["tr", "sözcük", "sözcük"], ["pl", "słowo", "słowo"], ["sv", "ord", "ord"],
  ["fa", "واژه", "واژه"], ["id", "kata", "kata"], ["vi", "từ", "từ"],
  ["el", "λέξη", "λέξη"], ["he", "מילה", "מילה"], ["uk", "слово", "слово"],
  ["ro", "cuvânt", "cuvânt"], ["cs", "slovo", "slovo"], ["th", "คำ", "คำ"],
  ["da", "ord", "ord"], ["no", "ord", "ord"], ["ta", "சொல்", "சொல்"]
];

function makeEntry(languageTag, surfaceForm, overrides = {}) {
  const sourceText = "morphology-fixture:" + languageTag + ":" + surfaceForm;
  return {
    schemaVersion: "1.0.0",
    entryId: languageTag + ":" + surfaceForm + ":entry",
    languageTag,
    variantTag: languageTag,
    surfaceForm,
    lemma: overrides.lemma ?? surfaceForm.toLowerCase(),
    upos: overrides.upos ?? "NOUN",
    featureBundle: overrides.featureBundle ?? "Number=Sing",
    resourceId: "own-morphology-" + languageTag,
    resourceSha256: createHash("sha256").update(sourceText, "utf8").digest("hex"),
    sourceType: "project-original",
    sourceReference: "synthetic-runtime-contract-fixture:" + languageTag,
    license: "project-owned",
    licenseUrl: "urn:motor-literario:project-owned",
    allowedOperations: ["runtime-analysis"],
    rightsStatus: "approved",
    rightsEvidenceReference: "project-fixture-rights:" + languageTag,
    underlyingTextRightsStatus: "approved",
    underlyingTextRightsReference: "project-original-fixture",
    reviewStatus: "approved",
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    reviewEvidenceReference: "synthetic-contract-review:" + languageTag,
    reviewedAt: "2026-12-04T12:00:00.000Z",
    ...overrides
  };
}

function runDocument(tag, text, entries, more = {}) {
  return processLanguageDocument({
    projectId: "runtime-morphology-tests",
    documentId: "morphology-" + tag,
    revision: 1,
    fileName: "sample.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: tag,
    approvedMorphologyEntries: entries,
    ...more
  });
}

test("runtime morphology lookup executes for all 30 base languages with exact locale and source spans", () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const [tag, surface, lemma] of samples) {
    const entry = makeEntry(tag, surface, { lemma, upos: "NOUN", featureBundle: "Number=Sing" });
    const result = runDocument(tag, surface, [entry]);
    assert.notEqual(result.status, "rejected", tag + ": " + (result.error?.message ?? "rejected"));
    assert.equal(result.morphologyProfiles.length, 1, tag);
    const analysis = result.morphologyProfiles[0].analysis;
    assert.equal(analysis.status, "complete", tag);
    assert.equal(analysis.language.tag, tag);
    assert.equal(analysis.coverage.lexicalUnitCount, 1);
    assert.equal(analysis.coverage.analyzedTokenCount, 1);
    assert.equal(analysis.coverage.ambiguousTokenCount, 0);
    assert.equal(analysis.coverage.unmatchedTokenCount, 0);
    assert.equal(analysis.tokens[0].surfaceForm, surface);
    assert.equal(analysis.tokens[0].startUtf16, 0);
    assert.equal(analysis.tokens[0].endUtf16, surface.length);
    assert.equal(analysis.tokens[0].candidates[0].lemma, lemma);
    assert.equal(analysis.tokens[0].candidates[0].upos, "NOUN");
    assert.deepEqual(analysis.tokens[0].candidates[0].features, { Number: ["Sing"] });
    assert.equal(result.capabilities.morphology, "optional-reviewed-exact-inflected-form-lookup");
  }
});

test("runtime preserves morphological ambiguity instead of selecting one homograph", () => {
  const entries = [
    makeEntry("en", "saw", { entryId: "saw-noun", lemma: "saw", upos: "NOUN", featureBundle: "Number=Sing" }),
    makeEntry("en", "saw", { entryId: "saw-verb", lemma: "see", upos: "VERB", featureBundle: "Tense=Past|VerbForm=Fin" })
  ];
  const result = runDocument("en", "saw", entries);
  assert.notEqual(result.status, "rejected");
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.coverage.ambiguousTokenCount, 1);
  assert.deepEqual(analysis.tokens[0].candidates.map(item => item.lemma).sort(), ["saw", "see"]);
});

test("runtime marks unknown inflected forms as unmatched and does not guess a lemma", () => {
  const result = runDocument("en", "unlisted", [makeEntry("en", "listed", { lemma: "list" })]);
  assert.notEqual(result.status, "rejected");
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.coverage.unmatchedTokenCount, 1);
  assert.equal(analysis.tokens[0].status, "unmatched");
  assert.equal(analysis.tokens[0].candidates.length, 0);
});

test("runtime rejects a morphology entry without two independent reviewers", () => {
  const entry = makeEntry("en", "word");
  entry.reviewerReferences = ["reviewer-a"];
  const result = runDocument("en", "word", [entry]);
  assert.equal(result.status, "rejected");
  assert.match(result.error.code, /morphology/);
});

test("runtime refuses a morphology resource without explicit rights for runtime analysis", () => {
  const entry = makeEntry("en", "word", { allowedOperations: ["training"] });
  const result = runDocument("en", "word", [entry]);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "runtime-morphology-morphology-rights-not-approved");
});

test("morphology analysis requires the exact BCP 47 variant without silent inheritance", () => {
  const entry = makeEntry("en", "word", { variantTag: "en-GB" });
  const result = analyzeLanguageMorphology({
    languageTag: "en-US", startUtf16: 0, text: "word", entries: [entry]
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.warning, "no-approved-resource-for-exact-variant");
});

test("runtime morphology preserves UTF-16 offsets after an astral symbol and NFC matches", () => {
  const decomposed = "cafe\u0301";
  const entry = makeEntry("en", "café", { lemma: "café" });
  const result = runDocument("en", "🌙 " + decomposed, [entry]);
  assert.notEqual(result.status, "rejected");
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  const token = analysis.tokens[0];
  assert.equal(token.surfaceForm, decomposed);
  assert.equal(token.startUtf16, 3);
  assert.equal(token.endUtf16, 3 + decomposed.length);
  assert.equal(result.document.text.slice(token.startUtf16, token.endUtf16), decomposed);
});

test("external licensed morphology requires an HTTPS license URI and underlying-text rights evidence", () => {
  const entry = makeEntry("en", "word", {
    sourceType: "licensed-external",
    sourceReference: "https://example.org/dataset",
    license: "CC BY-SA 4.0",
    licenseUrl: "not-a-url",
    underlyingTextRightsReference: ""
  });
  const result = runDocument("en", "word", [entry]);
  assert.equal(result.status, "rejected");
});
