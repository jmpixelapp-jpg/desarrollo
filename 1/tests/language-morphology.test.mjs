import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  analyzeLanguageMorphology,
  combineApprovedLanguageMorphologyEntryCollections,
  combineApprovedLanguageMorphologyParadigmRuleCollections,
  loadApprovedLanguageMorphologyFromPackage,
  loadApprovedLanguageMorphologyParadigmsFromPackage,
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

function makeRow(tag, surfaceForm, overrides = {}) {
  return {
    schemaVersion: "1.1.0",
    entryId: overrides.entryId ?? tag + ":" + surfaceForm + ":entry",
    variantTag: overrides.variantTag ?? tag,
    surfaceForm,
    lemma: overrides.lemma ?? surfaceForm.toLowerCase(),
    upos: overrides.upos ?? "NOUN",
    featureBundle: overrides.featureBundle ?? "Number=Sing"
  };
}

function makePackage(tag, rows, options = {}) {
  const variantTag = options.variantTag ?? tag;
  const resourceId = options.resourceId ?? "morphology-" + tag;
  const jsonl = rows.map(row => JSON.stringify(row)).join("\n") + "\n";
  const bytes = new TextEncoder().encode(jsonl);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === tag);
  assert.ok(language);
  const review = options.review ?? {
    status: "approved",
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    evidenceReference: "independent-review:" + resourceId,
    reviewedAt: "2026-12-04T12:00:00.000Z"
  };
  return {
    resourceId,
    bytes,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "morphology-package-" + tag + "-" + variantTag,
      packageVersion: "0.1.0",
      baseLanguage: tag,
      displayName: "Project morphology resource " + tag,
      targetVariantTags: [...new Set([tag, variantTag])],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family: "morphology",
        relativePath: "morphology/" + variantTag + ".jsonl",
        format: "jsonl",
        byteLength: bytes.byteLength,
        sha256,
        languageTag: tag,
        variantTags: [...new Set([tag, variantTag])],
        observedScripts: language.scripts,
        direction: language.defaultDirection,
        origin: options.origin ?? "project-authored",
        rightsHolderReference: "project",
        rightsGrantReference: "project-morphology-rights:" + resourceId,
        creatorReference: "project-author",
        sourceReference: "project-authored-morphology:" + resourceId,
        createdAt: "2026-12-04T12:00:00.000Z",
        privacyStatus: "non-personal",
        review
      }]
    }
  };
}

async function loadRows(tag, rows, options = {}) {
  const pkg = makePackage(tag, rows, options);
  return loadApprovedLanguageMorphologyFromPackage({
    languageTag: options.variantTag ?? tag,
    manifest: pkg.manifest,
    assets: [{ resourceId: pkg.resourceId, bytes: options.actualBytes ?? pkg.bytes }]
  });
}

function makeParadigmPackage(tag, rows, options = {}) {
  const variantTag = options.variantTag ?? tag;
  const resourceId = options.resourceId ?? "paradigms-" + tag;
  const jsonl = rows.map(row => JSON.stringify(row)).join("\n") + "\n";
  const bytes = new TextEncoder().encode(jsonl);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === tag);
  assert.ok(language);
  const review = options.review ?? {
    status: "approved",
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    evidenceReference: "independent-paradigm-review:" + resourceId,
    reviewedAt: "2026-12-04T12:00:00.000Z"
  };
  return {
    resourceId,
    bytes,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "paradigm-package-" + tag + "-" + variantTag,
      packageVersion: "0.1.0",
      baseLanguage: tag,
      displayName: "Project morphology paradigms " + tag,
      targetVariantTags: [...new Set([tag, variantTag])],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family: "morphology-paradigms",
        relativePath: "morphology-paradigms/" + variantTag + ".jsonl",
        format: "jsonl",
        byteLength: bytes.byteLength,
        sha256,
        languageTag: tag,
        variantTags: [...new Set([tag, variantTag])],
        observedScripts: language.scripts,
        direction: language.defaultDirection,
        origin: options.origin ?? "project-authored",
        rightsHolderReference: "project",
        rightsGrantReference: "project-paradigm-rights:" + resourceId,
        creatorReference: "project-paradigm-author",
        sourceReference: "project-authored-paradigm:" + resourceId,
        createdAt: "2026-12-04T12:00:00.000Z",
        privacyStatus: "non-personal",
        review
      }]
    }
  };
}

async function loadParadigms(tag, rows, options = {}) {
  const pkg = makeParadigmPackage(tag, rows, options);
  return loadApprovedLanguageMorphologyParadigmsFromPackage({
    languageTag: options.variantTag ?? tag,
    manifest: pkg.manifest,
    assets: [{ resourceId: pkg.resourceId, bytes: options.actualBytes ?? pkg.bytes }]
  });
}

function runDocument(tag, text, entries, paradigmRules) {
  return processLanguageDocument({
    projectId: "runtime-morphology-tests",
    documentId: "morphology-" + tag,
    revision: 1,
    fileName: "sample.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: tag,
    approvedMorphologyEntries: entries,
    ...(paradigmRules === undefined ? {} : { approvedMorphologyParadigmRules: paradigmRules })
  });
}

test("verified morphology package enables exact-form lookup for all 30 base languages", async () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const [tag, surface, lemma] of samples) {
    const loaded = await loadRows(tag, [makeRow(tag, surface, { lemma })]);
    assert.equal(loaded.status, "loaded", tag);
    const result = runDocument(tag, surface, loaded.entries);
    assert.notEqual(result.status, "rejected", tag + ": " + (result.error?.message ?? "rejected"));
    assert.equal(result.morphologyProfiles.length, 1, tag);
    const analysis = result.morphologyProfiles[0].analysis;
    assert.equal(analysis.status, "complete", tag);
    assert.equal(analysis.language.tag, tag);
    assert.equal(analysis.coverage.lexicalUnitCount, 1);
    assert.equal(analysis.coverage.analyzedTokenCount, 1);
    assert.equal(analysis.tokens[0].surfaceForm, surface);
    assert.equal(analysis.tokens[0].startUtf16, 0);
    assert.equal(analysis.tokens[0].endUtf16, surface.length);
    assert.equal(analysis.tokens[0].candidates[0].lemma, lemma);
    assert.equal(analysis.tokens[0].candidates[0].upos, "NOUN");
    assert.deepEqual(analysis.tokens[0].candidates[0].features, { Number: ["Sing"] });
  }
});

test("runtime preserves ambiguous analyses instead of selecting one homograph", async () => {
  const loaded = await loadRows("en", [
    makeRow("en", "saw", { entryId: "saw-noun", lemma: "saw", upos: "NOUN", featureBundle: "Number=Sing" }),
    makeRow("en", "saw", { entryId: "saw-verb", lemma: "see", upos: "VERB", featureBundle: "Tense=Past|VerbForm=Fin" })
  ]);
  assert.equal(loaded.status, "loaded");
  const analysis = runDocument("en", "saw", loaded.entries).morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.coverage.ambiguousTokenCount, 1);
  assert.deepEqual(analysis.tokens[0].candidates.map(item => item.lemma).sort(), ["saw", "see"]);
});

test("unknown surface forms remain unmatched and do not get guessed lemmas", async () => {
  const loaded = await loadRows("en", [makeRow("en", "listed", { lemma: "list" })]);
  assert.equal(loaded.status, "loaded");
  const analysis = runDocument("en", "unlisted", loaded.entries).morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.coverage.unmatchedTokenCount, 1);
  assert.equal(analysis.tokens[0].status, "unmatched");
  assert.equal(analysis.tokens[0].candidates.length, 0);
});

test("manually constructed or copied morphology arrays are rejected", async () => {
  const loaded = await loadRows("en", [makeRow("en", "word")]);
  assert.equal(loaded.status, "loaded");
  assert.equal(runDocument("en", "word", [loaded.entries[0]]).status, "rejected");
  assert.equal(runDocument("en", "word", [...loaded.entries]).status, "rejected");
});

test("pending review never exposes morphology entries", async () => {
  const loaded = await loadRows("en", [makeRow("en", "word")], {
    review: { status: "pending", reviewerReferences: [], evidenceReference: "pending" }
  });
  assert.equal(loaded.status, "pending");
  assert.equal(loaded.entries.length, 0);
});

test("an exact locale is required; en-GB is not inherited into en-US", async () => {
  const loaded = await loadRows("en", [makeRow("en", "word")]);
  assert.equal(loaded.status, "loaded");
  const analysis = analyzeLanguageMorphology({
    languageTag: "en-US", startUtf16: 0, text: "word", entries: loaded.entries
  });
  assert.equal(analysis.status, "unavailable");
});

test("actual resource bytes must match the manifest SHA-256 and length", async () => {
  const loaded = await loadRows("en", [makeRow("en", "word")], {
    actualBytes: new TextEncoder().encode('{"different":"bytes"}\n')
  });
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.error.code, "morphology-resource-integrity-mismatch");
});

test("morphology lookup preserves absolute UTF-16 spans and NFC matching", async () => {
  const loaded = await loadRows("en", [makeRow("en", "café", { lemma: "café" })]);
  assert.equal(loaded.status, "loaded");
  const decomposed = "cafe\u0301";
  const result = runDocument("en", "🌙 " + decomposed, loaded.entries);
  const token = result.morphologyProfiles[0].analysis.tokens[0];
  assert.equal(token.surfaceForm, decomposed);
  assert.equal(token.startUtf16, 3);
  assert.equal(token.endUtf16, 3 + decomposed.length);
  assert.equal(result.document.text.slice(token.startUtf16, token.endUtf16), decomposed);
});

test("project-owned morphology loader refuses external-origin resources", async () => {
  const pkg = makePackage("en", [makeRow("en", "word")], { origin: "licensed-external" });
  const loaded = await loadApprovedLanguageMorphologyFromPackage({
    languageTag: "en", manifest: pkg.manifest,
    assets: [{ resourceId: pkg.resourceId, bytes: pkg.bytes }]
  });
  assert.equal(loaded.status, "rejected");
});

test("Unicode full case folding matches expanded forms and preserves original source offsets", async () => {
  const loaded = await loadRows("de", [
    makeRow("de", "Straße", { lemma: "Straße", entryId: "de-strasse-noun" })
  ]);
  assert.equal(loaded.status, "loaded");
  const text = "🌙 STRASSE";
  const result = runDocument("de", text, loaded.entries);
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  assert.equal(analysis.method, "reviewed-exact-form-lookup-with-unicode-full-case-fold");
  const token = analysis.tokens[0];
  assert.equal(token.surfaceForm, "STRASSE");
  assert.equal(token.startUtf16, 3);
  assert.equal(token.endUtf16, 10);
  assert.equal(text.slice(token.startUtf16, token.endUtf16), "STRASSE");
  assert.equal(token.candidates[0].lemma, "Straße");
});

test("Turkic case folding distinguishes dotted and dotless I", async () => {
  const loaded = await loadRows("tr", [
    makeRow("tr", "ışık", { lemma: "ışık", entryId: "tr-dotless-i" }),
    makeRow("tr", "isik", { lemma: "isik", entryId: "tr-dotted-i" })
  ]);
  assert.equal(loaded.status, "loaded");
  const analysis = runDocument("tr", "IŞIK ISIK", loaded.entries).morphologyProfiles[0].analysis;
  assert.equal(analysis.tokens.length, 2);
  assert.equal(analysis.tokens[0].status, "analyzed");
  assert.equal(analysis.tokens[0].candidates[0].lemma, "ışık");
  assert.equal(analysis.tokens[1].status, "unmatched");
});

test("dictionary segmentation applies case folding without breaking Vietnamese diacritics", async () => {
  const loaded = await loadRows("vi", [
    makeRow("vi", "đường", { lemma: "đường", entryId: "vi-duong" })
  ]);
  assert.equal(loaded.status, "loaded");
  const text = "ĐƯỜNG";
  const analysis = runDocument("vi", text, loaded.entries).morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  assert.equal(analysis.tokens.length, 1);
  assert.equal(analysis.tokens[0].surfaceForm, text);
  assert.equal(analysis.tokens[0].candidates[0].lemma, "đường");
});

test("dictionary full case folding never accepts half of an expanded source grapheme", async () => {
  const loaded = await loadRows("zh", [
    makeRow("zh", "s", { lemma: "s", entryId: "zh-single-s" })
  ]);
  assert.equal(loaded.status, "loaded");
  const analysis = runDocument("zh", "ß", loaded.entries).morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.coverage.unmatchedTokenCount, 1);
  assert.equal(analysis.tokens[0].surfaceForm, "ß");
  assert.equal(analysis.tokens[0].status, "unmatched");
});

function makeParadigmRule(tag, overrides = {}) {
  return {
    schemaVersion: "1.0.0",
    ruleId: overrides.ruleId ?? tag + ":noun-plural-s",
    variantTag: overrides.variantTag ?? tag,
    upos: overrides.upos ?? "NOUN",
    sourceFeatureBundle: overrides.sourceFeatureBundle ?? "Number=Sing",
    targetFeatureBundle: overrides.targetFeatureBundle ?? "Number=Plur",
    removePrefix: overrides.removePrefix ?? "",
    appendPrefix: overrides.appendPrefix ?? "",
    removeSuffix: overrides.removeSuffix ?? "",
    appendSuffix: overrides.appendSuffix ?? "s",
    ...(overrides.sourceLemma === undefined ? {} : { sourceLemma: overrides.sourceLemma }),
    ...(overrides.replaceStem === undefined ? {} : { replaceStem: overrides.replaceStem }),
    ...(overrides.radicalTemplate === undefined ? {} : { radicalTemplate: overrides.radicalTemplate })
  };
}

test("optional morphology-paradigms family loads without becoming a required package family", async () => {
  const loaded = await loadParadigms("en", [
    makeParadigmRule("en")
  ]);
  assert.equal(loaded.status, "loaded");
  assert.equal(loaded.ruleCount, 1);
  assert.equal(loaded.rules[0].variantTag, "en");
  assert.equal(loaded.rules[0].resourceSha256.length, 64);
});

test("approved paradigm generates a plural form and preserves both base and rule provenance", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "cat", {
      entryId: "en-cat-singular",
      lemma: "cat",
      upos: "NOUN",
      featureBundle: "Number=Sing"
    })
  ]);
  const paradigms = await loadParadigms("en", [makeParadigmRule("en")]);
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded");

  const text = "cats";
  const result = runDocument("en", text, morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  assert.equal(
    analysis.method,
    "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-approved-paradigm-rules"
  );
  const token = analysis.tokens[0];
  assert.equal(token.surfaceForm, "cats");
  assert.equal(token.status, "analyzed");
  const candidate = token.candidates[0];
  assert.equal(candidate.lemma, "cat");
  assert.equal(candidate.upos, "NOUN");
  assert.deepEqual(candidate.features, { Number: ["Plur"] });
  assert.equal(candidate.derivations.length, 1);
  assert.equal(candidate.derivations[0].ruleId, "en:noun-plural-s");
  assert.equal(candidate.derivations[0].baseEntryId, "en-cat-singular");
  assert.equal(candidate.derivations[0].ruleResourceSha256.length, 64);
  assert.equal(candidate.derivations[0].reviewerReferences.length, 2);
  assert.equal(candidate.derivations[0].reviewedAt, "2026-12-04T12:00:00.000Z");
  assert.equal(candidate.derivations[0].sourceFeatureBundle, "Number=Sing");
  assert.equal(candidate.derivations[0].targetFeatureBundle, "Number=Plur");
  assert.equal(candidate.derivations[0].removeSuffix, "");
  assert.equal(candidate.derivations[0].appendSuffix, "s");
  assert.equal(candidate.provenance[0].sourceReference.includes("morphology:"), true);
});

test("approved prefix rules generate prefixed forms and preserve derivation provenance", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "happy", {
      entryId: "en-happy-adjective",
      lemma: "happy",
      upos: "ADJ",
      featureBundle: "Degree=Pos"
    })
  ]);
  const paradigms = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "unhappy-prefix",
      upos: "ADJ",
      sourceFeatureBundle: "Degree=Pos",
      targetFeatureBundle: "Degree=Pos|Polarity=Neg",
      appendPrefix: "un",
      appendSuffix: ""
    })
  ]);
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded", paradigms.error?.message);
  assert.equal(morphology.entries[0].lemma, "happy");
  assert.equal(paradigms.rules[0].appendPrefix, "un");
  const direct = analyzeLanguageMorphology({
    languageTag: "en",
    startUtf16: 0,
    text: "unhappy",
    tokens: [{ startUtf16: 0, endUtf16: 7, text: "unhappy" }],
    entries: morphology.entries,
    paradigmRules: paradigms.rules
  });
  assert.equal(paradigms.rules[0].upos, "ADJ");
  assert.equal(paradigms.rules[0].sourceFeatureBundle, "Degree=Pos");
  assert.equal(morphology.entries[0].upos, "ADJ");
  assert.equal(morphology.entries[0].featureBundle, "Degree=Pos");
  assert.equal(direct.status, "complete",
    JSON.stringify({
      status: direct.status,
      coverage: direct.coverage,
      warnings: direct.warnings,
      rules: paradigms.rules.map(rule => ({
        upos: rule.upos,
        sourceFeatureBundle: rule.sourceFeatureBundle,
        targetFeatureBundle: rule.targetFeatureBundle,
        appendPrefix: rule.appendPrefix,
        removePrefix: rule.removePrefix,
        appendSuffix: rule.appendSuffix,
        removeSuffix: rule.removeSuffix
      })),
      entries: morphology.entries.map(entry => ({
        lemma: entry.lemma, upos: entry.upos, featureBundle: entry.featureBundle
      })),
      tokens: direct.tokens.map(token => ({
        surfaceForm: token.surfaceForm,
        status: token.status,
        candidates: token.candidates.map(candidate => ({
          lemma: candidate.lemma,
          upos: candidate.upos,
          features: candidate.features,
          derivations: candidate.derivations
        }))
      }))
    })
  );
  assert.equal(direct.tokens[0].candidates[0].lemma, "happy");
  const result = runDocument("en", "unhappy", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const candidate = result.morphologyProfiles[0].analysis.tokens[0].candidates[0];
  assert.equal(candidate.lemma, "happy");
  assert.deepEqual(candidate.features, { Degree: ["Pos"], Polarity: ["Neg"] });
  assert.equal(candidate.derivations[0].appendPrefix, "un");
  assert.equal(candidate.derivations[0].removePrefix, "");
});

test("approved circumfix rules generate German participles with both affix spans declared", async () => {
  const morphology = await loadRows("de", [
    makeRow("de", "spielen", {
      entryId: "de-spielen-infinitive",
      lemma: "spielen",
      upos: "VERB",
      featureBundle: "VerbForm=Inf"
    })
  ]);
  const paradigms = await loadParadigms("de", [
    makeParadigmRule("de", {
      ruleId: "spielen-to-gespielt",
      upos: "VERB",
      sourceFeatureBundle: "VerbForm=Inf",
      targetFeatureBundle: "Tense=Past|VerbForm=Part",
      appendPrefix: "ge",
      removeSuffix: "en",
      appendSuffix: "t"
    })
  ]);
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded", paradigms.error?.message);
  const result = runDocument("de", "gespielt", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const candidate = result.morphologyProfiles[0].analysis.tokens[0].candidates[0];
  assert.equal(candidate.lemma, "spielen");
  assert.deepEqual(candidate.features, { Tense: ["Past"], VerbForm: ["Part"] });
  assert.equal(candidate.derivations[0].appendPrefix, "ge");
  assert.equal(candidate.derivations[0].removeSuffix, "en");
  assert.equal(candidate.derivations[0].appendSuffix, "t");
});

test("irregular stem replacement is restricted to its exact source lemma and preserves provenance", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "go", {
      entryId: "en-go-infinitive",
      lemma: "go",
      upos: "VERB",
      featureBundle: "VerbForm=Inf"
    }),
    makeRow("en", "be", {
      entryId: "en-be-infinitive",
      lemma: "be",
      upos: "VERB",
      featureBundle: "VerbForm=Inf"
    })
  ]);
  const paradigms = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "go-to-went-irregular",
      upos: "VERB",
      sourceFeatureBundle: "VerbForm=Inf",
      targetFeatureBundle: "Tense=Past|VerbForm=Fin",
      sourceLemma: "go",
      replaceStem: "went",
      appendSuffix: ""
    })
  ]);
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded", paradigms.error?.message);
  assert.equal(paradigms.rules[0].sourceLemma, "go");
  assert.equal(paradigms.rules[0].replaceStem, "went");

  const result = runDocument("en", "went", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  assert.equal(analysis.tokens[0].candidates.length, 1);
  const candidate = analysis.tokens[0].candidates[0];
  assert.equal(candidate.lemma, "go");
  assert.deepEqual(candidate.features, { Tense: ["Past"], VerbForm: ["Fin"] });
  assert.equal(candidate.derivations[0].sourceLemma, "go");
  assert.equal(candidate.derivations[0].replaceStem, "went");
  assert.equal(candidate.derivations[0].baseEntryId, "en-go-infinitive");
});

test("irregular stem replacement rejects missing lemma scope or missing replacement", async () => {
  const unscoped = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "unscoped-irregular",
      upos: "VERB",
      sourceFeatureBundle: "VerbForm=Inf",
      targetFeatureBundle: "Tense=Past|VerbForm=Fin",
      replaceStem: "went",
      appendSuffix: ""
    })
  ]);
  assert.equal(unscoped.status, "rejected");
  assert.equal(unscoped.error.code, "paradigm-row-invalid");

  const missingReplacement = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "missing-irregular-replacement",
      upos: "VERB",
      sourceFeatureBundle: "VerbForm=Inf",
      targetFeatureBundle: "Tense=Past|VerbForm=Fin",
      sourceLemma: "go",
      appendSuffix: ""
    })
  ]);
  assert.equal(missingReplacement.status, "rejected");
  assert.equal(missingReplacement.error.code, "paradigm-row-invalid");
});

test("irregular replacement rejects empty lemma and empty replacement strings", async () => {
  const emptySourceLemma = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "empty-source-lemma",
      upos: "VERB",
      sourceFeatureBundle: "VerbForm=Inf",
      targetFeatureBundle: "Tense=Past|VerbForm=Fin",
      sourceLemma: "",
      replaceStem: "went",
      appendSuffix: ""
    })
  ]);
  assert.equal(emptySourceLemma.status, "rejected");
  assert.equal(emptySourceLemma.error.code, "paradigm-row-invalid");

  const emptyReplacement = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "empty-replacement-stem",
      upos: "VERB",
      sourceFeatureBundle: "VerbForm=Inf",
      targetFeatureBundle: "Tense=Past|VerbForm=Fin",
      sourceLemma: "go",
      replaceStem: "",
      appendSuffix: ""
    })
  ]);
  assert.equal(emptyReplacement.status, "rejected");
  assert.equal(emptyReplacement.error.code, "paradigm-row-invalid");
});

test("German umlaut stem replacement composes with a suffix without leaking to another lemma", async () => {
  const morphology = await loadRows("de", [
    makeRow("de", "Maus", {
      entryId: "de-maus-singular",
      lemma: "Maus",
      upos: "NOUN",
      featureBundle: "Number=Sing"
    }),
    makeRow("de", "Haus", {
      entryId: "de-haus-singular",
      lemma: "Haus",
      upos: "NOUN",
      featureBundle: "Number=Sing"
    })
  ]);
  const paradigms = await loadParadigms("de", [
    makeParadigmRule("de", {
      ruleId: "maus-to-maeuse-umlaut",
      upos: "NOUN",
      sourceFeatureBundle: "Number=Sing",
      targetFeatureBundle: "Number=Plur",
      sourceLemma: "Maus",
      replaceStem: "Mäus",
      appendSuffix: "e"
    })
  ]);
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded", paradigms.error?.message);

  const result = runDocument("de", "Mäuse", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  assert.equal(analysis.tokens[0].candidates.length, 1);
  const candidate = analysis.tokens[0].candidates[0];
  assert.equal(candidate.lemma, "Maus");
  assert.deepEqual(candidate.features, { Number: ["Plur"] });
  assert.equal(candidate.derivations[0].sourceLemma, "Maus");
  assert.equal(candidate.derivations[0].replaceStem, "Mäus");
  assert.equal(candidate.derivations[0].appendSuffix, "e");
});

test("Arabic root templates render vocalized forms by grapheme-indexed radicals and skip mismatched root sizes", async () => {
  const morphology = await loadRows("ar", [
    makeRow("ar", "كتب", {
      entryId: "ar-k-t-b-root",
      lemma: "كتب",
      upos: "VERB",
      featureBundle: "_"
    }),
    makeRow("ar", "درس", {
      entryId: "ar-d-r-s-root",
      lemma: "درس",
      upos: "VERB",
      featureBundle: "_"
    }),
    makeRow("ar", "دحرج", {
      entryId: "ar-d-h-r-j-root",
      lemma: "دحرج",
      upos: "VERB",
      featureBundle: "_"
    })
  ]);
  const firstPattern = "{1}َ{2}َ{3}َ";
  const doubledSecondRadicalPattern = "{1}َ{2}َّ{3}َ";
  const targetFeatures = "Aspect=Perf|Mood=Ind|VerbForm=Fin|Voice=Act";
  const paradigms = await loadParadigms("ar", [
    makeParadigmRule("ar", {
      ruleId: "ar-triliteral-perfective-pattern",
      upos: "VERB",
      sourceFeatureBundle: "_",
      targetFeatureBundle: targetFeatures,
      appendSuffix: "",
      radicalTemplate: firstPattern
    }),
    makeParadigmRule("ar", {
      ruleId: "ar-form-ii-perfective-pattern",
      upos: "VERB",
      sourceFeatureBundle: "_",
      targetFeatureBundle: targetFeatures,
      appendSuffix: "",
      radicalTemplate: doubledSecondRadicalPattern
    })
  ]);
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded", paradigms.error?.message);

  const result = runDocument("ar", "كَتَبَ دَرَّسَ دَحْرَجَ", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.tokens.length, 3);

  const kataba = analysis.tokens[0];
  assert.equal(kataba.surfaceForm, "كَتَبَ");
  assert.equal(kataba.status, "analyzed");
  assert.equal(kataba.candidates[0].lemma, "كتب");
  assert.equal(kataba.candidates[0].featureBundle, targetFeatures);
  assert.equal(kataba.candidates[0].derivations[0].radicalTemplate, firstPattern);

  const darrasa = analysis.tokens[1];
  assert.equal(darrasa.surfaceForm, "دَرَّسَ");
  assert.equal(darrasa.status, "analyzed");
  assert.equal(darrasa.candidates[0].lemma, "درس");
  assert.equal(darrasa.candidates[0].derivations[0].radicalTemplate, doubledSecondRadicalPattern);

  // A triliteral template is not applied to the four-grapheme root دحرج.
  assert.equal(analysis.tokens[2].surfaceForm, "دَحْرَجَ");
  assert.equal(analysis.tokens[2].status, "unmatched");
});

test("Arabic quadriliteral root templates render exactly four source graphemes and preserve UTF-16 spans", async () => {
  const morphology = await loadRows("ar", [
    makeRow("ar", "دحرج", {
      entryId: "ar-d-h-r-j-quadriliteral-root",
      lemma: "دحرج",
      upos: "VERB",
      featureBundle: "_"
    })
  ]);
  const pattern = "{1}َ{2}ْ{3}َ{4}َ";
  const targetFeatures = "Aspect=Perf|Mood=Ind|VerbForm=Fin|Voice=Act";
  const paradigms = await loadParadigms("ar", [
    makeParadigmRule("ar", {
      ruleId: "ar-quadriliteral-perfective-pattern",
      upos: "VERB",
      sourceFeatureBundle: "_",
      targetFeatureBundle: targetFeatures,
      appendSuffix: "",
      radicalTemplate: pattern
    })
  ]);
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded", paradigms.error?.message);

  const surface = "دَحْرَجَ";
  const result = runDocument("ar", surface, morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  assert.equal(analysis.tokens.length, 1);
  assert.equal(analysis.tokens[0].startUtf16, 0);
  assert.equal(analysis.tokens[0].endUtf16, surface.length);
  assert.equal(analysis.tokens[0].surfaceForm, surface);
  assert.equal(analysis.tokens[0].status, "analyzed");
  const candidate = analysis.tokens[0].candidates[0];
  assert.equal(candidate.lemma, "دحرج");
  assert.equal(candidate.featureBundle, targetFeatures);
  assert.equal(candidate.derivations[0].radicalTemplate, pattern);
});

test("Arabic root templates reject missing, out-of-order, identity and mixed stem operations", async () => {
  for (const [index, radicalTemplate] of [
    "{1}َ{3}َ",
    "{1}{2}{3}",
    "{1}َ{2}َ{6}َ"
  ].entries()) {
    const loaded = await loadParadigms("ar", [
      makeParadigmRule("ar", {
        ruleId: "invalid-root-template-" + index,
        upos: "VERB",
        sourceFeatureBundle: "_",
        targetFeatureBundle: "Aspect=Perf|VerbForm=Fin",
        appendSuffix: "",
        radicalTemplate
      })
    ]);
    assert.equal(loaded.status, "rejected", radicalTemplate);
    assert.equal(loaded.error.code, "paradigm-row-invalid");
  }

  const mixedWithIrregularStem = await loadParadigms("ar", [
    makeParadigmRule("ar", {
      ruleId: "mixed-root-template-and-stem-override",
      upos: "VERB",
      sourceFeatureBundle: "_",
      targetFeatureBundle: "Aspect=Perf|VerbForm=Fin",
      appendSuffix: "",
      sourceLemma: "كتب",
      replaceStem: "كتب",
      radicalTemplate: "{1}َ{2}َ{3}َ"
    })
  ]);
  assert.equal(mixedWithIrregularStem.status, "rejected");
  assert.equal(mixedWithIrregularStem.error.code, "paradigm-row-invalid");
});

test("legacy suffix-only paradigm rows load with empty prefix operations", async () => {
  const { removePrefix, appendPrefix, ...legacyRule } = makeParadigmRule("en");
  void removePrefix;
  void appendPrefix;
  const loaded = await loadParadigms("en", [legacyRule]);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  assert.equal(loaded.rules[0].removePrefix, "");
  assert.equal(loaded.rules[0].appendPrefix, "");
});

test("a paradigm must change at least one declared prefix or suffix operation", async () => {
  const loaded = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "no-op",
      removePrefix: "",
      appendPrefix: "",
      removeSuffix: "",
      appendSuffix: ""
    })
  ]);
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.error.code, "paradigm-row-invalid");
});

test("paradigm rules only apply to their declared UPOS and source feature bundle", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "run", {
      entryId: "en-run-verb",
      lemma: "run",
      upos: "VERB",
      featureBundle: "VerbForm=Inf"
    })
  ]);
  const paradigms = await loadParadigms("en", [makeParadigmRule("en")]);
  const result = runDocument("en", "runs", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected");
  const analysis = result.morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.tokens[0].status, "unmatched");
  assert.equal(analysis.tokens[0].candidates.length, 0);
});

test("paradigm rules are applied once and never chained from generated forms", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "cat", { lemma: "cat", featureBundle: "Number=Sing" })
  ]);
  const paradigms = await loadParadigms("en", [
    makeParadigmRule("en", { ruleId: "plural", appendSuffix: "s" }),
    makeParadigmRule("en", {
      ruleId: "plural-possessive",
      sourceFeatureBundle: "Number=Plur",
      targetFeatureBundle: "Number=Plur|Case=Gen",
      removeSuffix: "s",
      appendSuffix: "ses"
    })
  ]);
  assert.equal(paradigms.status, "loaded");
  const result = runDocument("en", "catses", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected");
  assert.equal(result.morphologyProfiles[0].analysis.tokens[0].status, "unmatched");
});

test("paradigm loader rejects byte tampering and external-origin resources", async () => {
  const tampered = await loadParadigms("en", [makeParadigmRule("en")], {
    actualBytes: new TextEncoder().encode('{"tampered":true}\n')
  });
  assert.equal(tampered.status, "rejected");
  assert.equal(tampered.error.code, "paradigm-resource-integrity-mismatch");

  const external = await loadParadigms("en", [makeParadigmRule("en")], {
    origin: "licensed-external"
  });
  assert.equal(external.status, "rejected");
  assert.equal(external.error.code, "invalid-language-data-package-resource-rights-or-privacy-incomplete");
});

test("pending paradigm review does not expose productive rules", async () => {
  const loaded = await loadParadigms("en", [makeParadigmRule("en")], {
    review: {
      status: "pending",
      reviewerReferences: ["reviewer-a"],
      evidenceReference: "pending-paradigm-review"
    }
  });
  assert.equal(loaded.status, "pending");
  assert.equal(loaded.rules.length, 0);
});

test("paradigms from another exact regional variant cannot generate forms", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "cat", {
      entryId: "en-us-cat",
      lemma: "cat",
      featureBundle: "Number=Sing",
      variantTag: "en-US"
    })
  ], { variantTag: "en-US" });
  const paradigms = await loadParadigms("en", [
    makeParadigmRule("en", { variantTag: "en-GB" })
  ], { variantTag: "en-GB" });
  assert.equal(morphology.status, "loaded");
  assert.equal(paradigms.status, "loaded");
  const result = runDocument("en-US", "cats", morphology.entries, paradigms.rules);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "approved-morphology-paradigm-language-mismatch");
});

test("copied paradigm arrays cannot bypass package verification", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "cat", { lemma: "cat", featureBundle: "Number=Sing" })
  ]);
  const paradigms = await loadParadigms("en", [makeParadigmRule("en")]);
  const result = runDocument("en", "cats", morphology.entries, [...paradigms.rules]);
  assert.equal(result.status, "rejected");
  assert.match(result.error.code, /invalid-approved-morphology-paradigms/);
});

test("paradigm rules support reviewed suffix replacement rather than only appending", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "city", {
      entryId: "en-city-singular",
      lemma: "city",
      featureBundle: "Number=Sing"
    })
  ]);
  const paradigms = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "city-to-cities",
      removeSuffix: "y",
      appendSuffix: "ies"
    })
  ]);
  const result = runDocument("en", "cities", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const token = result.morphologyProfiles[0].analysis.tokens[0];
  assert.equal(token.status, "analyzed");
  assert.equal(token.candidates[0].lemma, "city");
  assert.deepEqual(token.candidates[0].features, { Number: ["Plur"] });
  assert.equal(token.candidates[0].derivations[0].ruleId, "city-to-cities");
});

test("explicit full-lemma replacement can represent reviewed irregular forms", async () => {
  const morphology = await loadRows("en", [
    makeRow("en", "go", {
      entryId: "en-go-infinitive",
      lemma: "go",
      upos: "VERB",
      featureBundle: "VerbForm=Inf"
    })
  ]);
  const paradigms = await loadParadigms("en", [
    makeParadigmRule("en", {
      ruleId: "go-to-went",
      upos: "VERB",
      sourceFeatureBundle: "VerbForm=Inf",
      targetFeatureBundle: "Tense=Past|VerbForm=Fin",
      removeSuffix: "go",
      appendSuffix: "went"
    })
  ]);
  const result = runDocument("en", "went", morphology.entries, paradigms.rules);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const candidate = result.morphologyProfiles[0].analysis.tokens[0].candidates[0];
  assert.equal(candidate.lemma, "go");
  assert.deepEqual(candidate.features, { Tense: ["Past"], VerbForm: ["Fin"] });
  assert.equal(candidate.derivations[0].ruleId, "go-to-went");
});

test("paradigm loader preserves supplementary-plane Unicode suffixes", async () => {
  const suffix = "𐐨";
  const loaded = await loadParadigms("en", [
    makeParadigmRule("en", { ruleId: "supplementary-suffix", appendSuffix: suffix })
  ]);
  assert.equal(loaded.status, "loaded");
  assert.equal(loaded.rules[0].appendSuffix, suffix);
});

test("verified morphology and paradigm collections combine for mixed-language blocks", async () => {
  const englishMorphology = await loadRows("en", [
    makeRow("en", "cat", {
      entryId: "en-mixed-cat",
      lemma: "cat",
      upos: "NOUN",
      featureBundle: "Number=Sing"
    })
  ]);
  const spanishMorphology = await loadRows("es", [
    makeRow("es", "perro", {
      entryId: "es-mixed-perro",
      lemma: "perro",
      upos: "NOUN",
      featureBundle: "Number=Sing"
    })
  ]);
  const englishParadigms = await loadParadigms("en", [
    makeParadigmRule("en", { ruleId: "en-mixed-plural-s", appendSuffix: "s" })
  ]);
  const spanishParadigms = await loadParadigms("es", [
    makeParadigmRule("es", { ruleId: "es-mixed-plural-s", appendSuffix: "s" })
  ]);
  assert.equal(englishMorphology.status, "loaded");
  assert.equal(spanishMorphology.status, "loaded");
  assert.equal(englishParadigms.status, "loaded");
  assert.equal(spanishParadigms.status, "loaded");

  const combinedMorphology = combineApprovedLanguageMorphologyEntryCollections([
    englishMorphology.entries,
    spanishMorphology.entries
  ]);
  const combinedParadigms = combineApprovedLanguageMorphologyParadigmRuleCollections([
    englishParadigms.rules,
    spanishParadigms.rules
  ]);
  assert.equal(combinedMorphology.status, "combined");
  assert.equal(combinedMorphology.localeCount, 2);
  assert.equal(combinedMorphology.entryCount, 2);
  assert.equal(combinedParadigms.status, "combined");
  assert.equal(combinedParadigms.localeCount, 2);
  assert.equal(combinedParadigms.ruleCount, 2);

  const text = "cats\n\nperros";
  const result = processLanguageDocument({
    projectId: "runtime-mixed-morphology",
    documentId: "en-es-plurals",
    revision: 1,
    fileName: "mixed-morphology.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    blockLanguageOverrides: [{ blockIndex: 1, languageTag: "es" }],
    approvedMorphologyEntries: combinedMorphology.entries,
    approvedMorphologyParadigmRules: combinedParadigms.rules
  });
  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.document.text, text);
  assert.equal(result.language.scope, "multiple-locales");
  assert.deepEqual(result.language.blockLanguages.map(item => item.canonicalTag), ["en", "es"]);
  assert.equal(result.morphologyProfiles.length, 2);

  const english = result.morphologyProfiles.find(item => item.analysis.language.tag === "en");
  const spanish = result.morphologyProfiles.find(item => item.analysis.language.tag === "es");
  assert.ok(english);
  assert.ok(spanish);
  assert.equal(english.analysis.status, "complete");
  assert.equal(spanish.analysis.status, "complete");
  assert.equal(english.analysis.tokens[0].surfaceForm, "cats");
  assert.equal(spanish.analysis.tokens[0].surfaceForm, "perros");
  assert.equal(english.analysis.tokens[0].candidates[0].lemma, "cat");
  assert.equal(spanish.analysis.tokens[0].candidates[0].lemma, "perro");
  assert.deepEqual(english.analysis.tokens[0].candidates[0].features, { Number: ["Plur"] });
  assert.deepEqual(spanish.analysis.tokens[0].candidates[0].features, { Number: ["Plur"] });
  assert.equal(english.analysis.tokens[0].candidates[0].derivations[0].ruleId, "en-mixed-plural-s");
  assert.equal(spanish.analysis.tokens[0].candidates[0].derivations[0].ruleId, "es-mixed-plural-s");
});

test("mixed-locale morphology combiners reject copied and duplicate collections", async () => {
  const enEntries = await loadRows("en", [makeRow("en", "cat")]);
  const esEntries = await loadRows("es", [makeRow("es", "perro")]);
  const enRules = await loadParadigms("en", [makeParadigmRule("en")]);
  const esRules = await loadParadigms("es", [makeParadigmRule("es")]);

  assert.equal(
    combineApprovedLanguageMorphologyEntryCollections([[...enEntries.entries], esEntries.entries]).status,
    "rejected"
  );
  assert.equal(
    combineApprovedLanguageMorphologyParadigmRuleCollections([enRules.rules, [...esRules.rules]]).status,
    "rejected"
  );
  assert.equal(
    combineApprovedLanguageMorphologyEntryCollections([enEntries.entries, enEntries.entries]).error.code,
    "morphology-combined-entry-duplicate"
  );
  assert.equal(
    combineApprovedLanguageMorphologyParadigmRuleCollections([enRules.rules, enRules.rules]).error.code,
    "paradigm-combined-rule-duplicate"
  );
});



test("morphology automatically tokenizes Unicode words when callers omit token spans", async () => {
  const loaded = await loadRows("en", [
    makeRow("en", "Mara", {
      entryId: "en-mara-propn", lemma: "Mara", upos: "PROPN", featureBundle: "_"
    }),
    makeRow("en", "can't", {
      entryId: "en-cant-aux", lemma: "can", upos: "AUX", featureBundle: "VerbForm=Fin"
    }),
    makeRow("en", "gate", {
      entryId: "en-gate-noun", lemma: "gate", upos: "NOUN", featureBundle: "Number=Sing"
    })
  ]);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "🌙 Mara can't gate!";
  const result = analyzeLanguageMorphology({
    languageTag: "en",
    startUtf16: 80,
    text,
    entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.engineVersion, "0.9.0");
  assert.equal(
    result.method,
    "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-automatic-tokenization"
  );
  assert.deepEqual(result.tokens.map(token => token.surfaceForm), ["Mara", "can't", "gate"]);
  assert.deepEqual(result.tokens.map(token => token.status), ["analyzed", "analyzed", "analyzed"]);
  assert.deepEqual(result.tokens.map(token => token.candidates[0].lemma), ["Mara", "can", "gate"]);
  for (const token of result.tokens) {
    assert.equal(
      text.slice(token.startUtf16 - 80, token.endUtf16 - 80),
      token.surfaceForm
    );
  }
  assert.equal(result.tokens[0].startUtf16, 83);
  assert.equal(result.tokens[1].startUtf16, 88);
  assert.equal(result.tokens[2].startUtf16, 94);
});

test("morphology automatic tokenization retains decimal and alphanumeric lexical units", async () => {
  const loaded = await loadRows("en", [
    makeRow("en", "R2D2", {
      entryId: "en-r2d2-propn", lemma: "R2D2", upos: "PROPN", featureBundle: "_"
    }),
    makeRow("en", "3", {
      entryId: "en-three-num", lemma: "3", upos: "NUM", featureBundle: "NumType=Card"
    }),
    makeRow("en", "14", {
      entryId: "en-fourteen-num", lemma: "14", upos: "NUM", featureBundle: "NumType=Card"
    })
  ]);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "R2D2 3.14";
  const result = analyzeLanguageMorphology({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.deepEqual(result.tokens.map(token => token.surfaceForm), ["R2D2", "3", "14"]);
  assert.equal(result.tokens[0].status, "analyzed");
});


test("morphology token lookup covers all 30 base languages with automatic or dictionary segmentation", async () => {
  assert.equal(samples.length, 30);
  const dictionaryLanguages = new Set(["zh", "ja", "th", "vi"]);
  let automaticCount = 0;
  let dictionaryCount = 0;
  for (const [tag, surface, lemma] of samples) {
    const loaded = await loadRows(tag, [
      makeRow(tag, surface, {
        entryId: tag + "-automatic-tokenization-contract",
        lemma,
        upos: "NOUN",
        featureBundle: "Number=Sing"
      })
    ]);
    assert.equal(loaded.status, "loaded", tag + ": " + loaded.error?.message);
    const text = "🌙 " + surface + "!";
    const result = analyzeLanguageMorphology({
      languageTag: tag,
      startUtf16: 0,
      text,
      entries: loaded.entries
    });
    assert.equal(result.status, "complete", tag + ": " + JSON.stringify(result));
    assert.equal(result.language.tag, tag);
    assert.equal(result.tokens.length, 1, tag);
    assert.equal(result.tokens[0].surfaceForm, surface, tag);
    assert.equal(result.tokens[0].status, "analyzed", tag);
    assert.equal(result.tokens[0].candidates[0].lemma, lemma, tag);
    assert.equal(text.slice(
      result.tokens[0].startUtf16,
      result.tokens[0].endUtf16
    ), surface, tag);
    if (dictionaryLanguages.has(tag)) {
      dictionaryCount++;
      assert.equal(result.method, "reviewed-exact-form-lookup-with-unicode-full-case-fold", tag);
    } else {
      automaticCount++;
      assert.equal(
        result.method,
        "reviewed-exact-form-lookup-with-unicode-full-case-fold-and-automatic-tokenization",
        tag
      );
    }
  }
  assert.equal(automaticCount, 26);
  assert.equal(dictionaryCount, 4);
});

test("dictionary segmentation chooses a globally complete path instead of a locally longer dead end", async () => {
  const loaded = await loadRows("zh", [
    makeRow("zh", "研究", { lemma: "研究", entryId: "zh-research" }),
    makeRow("zh", "生命", { lemma: "生命", entryId: "zh-life" }),
    makeRow("zh", "研究生", { lemma: "研究生", entryId: "zh-graduate-student" })
  ]);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const analysis = runDocument("zh", "研究生命", loaded.entries).morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "complete", JSON.stringify(analysis));
  assert.deepEqual(analysis.tokens.map(token => token.surfaceForm), ["研究", "生命"]);
  assert.equal(analysis.coverage.unmatchedTokenCount, 0);
  assert.equal(analysis.coverage.ambiguousSegmentationCount, 0);
});

test("equally optimal dictionary boundary paths remain explicitly ambiguous", async () => {
  const loaded = await loadRows("zh", [
    makeRow("zh", "研究", { lemma: "研究", entryId: "zh-research" }),
    makeRow("zh", "生命", { lemma: "生命", entryId: "zh-life" }),
    makeRow("zh", "研究生", { lemma: "研究生", entryId: "zh-graduate-student" }),
    makeRow("zh", "命", { lemma: "命", entryId: "zh-fate" })
  ]);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const analysis = runDocument("zh", "研究生命", loaded.entries).morphologyProfiles[0].analysis;
  assert.equal(analysis.status, "partial");
  assert.equal(analysis.coverage.ambiguousSegmentationCount, 1);
  assert.ok(analysis.warnings.includes("dictionary-segmentation-has-equally-optimal-boundary-paths"));
  assert.deepEqual(analysis.tokens.map(token => token.surfaceForm), ["研究生", "命"]);
});
