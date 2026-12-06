import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  analyzeLanguageSyntax,
  loadApprovedLanguageSyntaxFromPackage,
  loadApprovedLanguageMorphologyFromPackage,
  processLanguageDocument
} from "../dist/index.js";

const SENTENCE = "A lamp shines.";
const TOKENS = [
  { id: 1, startUtf16: 0, endUtf16: 1, text: "A", lemma: "a", upos: "DET" },
  { id: 2, startUtf16: 2, endUtf16: 6, text: "lamp", lemma: "lamp", upos: "NOUN" },
  { id: 3, startUtf16: 7, endUtf16: 13, text: "shines", lemma: "shine", upos: "VERB" },
  { id: 4, startUtf16: 13, endUtf16: 14, text: ".", lemma: ".", upos: "PUNCT" }
];
const DEPENDENCIES = [
  { dependentId: 1, headId: 2, relation: "det" },
  { dependentId: 2, headId: 3, relation: "nsubj" },
  { dependentId: 3, headId: 0, relation: "root" },
  { dependentId: 4, headId: 3, relation: "punct" }
];

function makeRow(tag, options = {}) {
  return {
    schemaVersion: "1.1.0",
    entryId: options.entryId ?? "syntax:" + tag + ":basic-clause",
    variantTag: tag,
    sentence: options.sentence ?? SENTENCE,
    tokens: options.tokens ?? TOKENS,
    dependencies: options.dependencies ?? DEPENDENCIES,
    ...(options.generalizationMode === undefined ? {} : {
      generalizationMode: options.generalizationMode
    })
  };
}

function buildPackage(tag, rows, options = {}) {
  const variantTag = options.variantTag ?? tag;
  const resourceId = options.resourceId ?? "syntax-" + tag;
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === tag);
  assert.ok(language);
  const review = options.review ?? {
    status: "approved",
    reviewerReferences: ["reviewer-a", "reviewer-b"],
    evidenceReference: "review:" + resourceId,
    reviewedAt: "2026-12-04T12:00:00.000Z"
  };
  return {
    resourceId,
    bytes,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "syntax-package-" + tag + "-" + variantTag,
      packageVersion: "0.1.0",
      baseLanguage: tag,
      displayName: "Project syntax resource " + tag,
      targetVariantTags: [...new Set([tag, variantTag])],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family: "syntax",
        relativePath: "syntax/" + variantTag + ".jsonl",
        format: "jsonl",
        byteLength: bytes.byteLength,
        sha256,
        languageTag: tag,
        variantTags: [...new Set([tag, variantTag])],
        observedScripts: language.scripts,
        direction: language.defaultDirection,
        origin: options.origin ?? "project-authored",
        rightsHolderReference: "project",
        rightsGrantReference: "grant:syntax:" + tag,
        creatorReference: "project-syntax-author",
        sourceReference: "project-authored-syntax:" + resourceId,
        createdAt: "2026-12-04T12:00:00.000Z",
        privacyStatus: "non-personal",
        review
      }]
    }
  };
}

async function loadRows(tag, rows, options = {}) {
  const pkg = buildPackage(tag, rows, options);
  return loadApprovedLanguageSyntaxFromPackage({
    languageTag: options.variantTag ?? tag,
    manifest: pkg.manifest,
    assets: [{ resourceId: pkg.resourceId, bytes: options.actualBytes ?? pkg.bytes }]
  });
}

function makeMorphologyRow(entryId, surfaceForm, lemma, upos, featureBundle = "_") {
  return {
    schemaVersion: "1.1.0",
    entryId,
    variantTag: "en",
    surfaceForm,
    lemma,
    upos,
    featureBundle
  };
}

async function loadMorphologyRows(tag, rows) {
  const resourceId = "morphology-" + tag + "-syntax-generalization";
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === tag);
  assert.ok(language);
  const manifest = {
    schemaVersion: "1.0.0",
    packageId: "morphology-syntax-generalization-" + tag,
    packageVersion: "0.1.0",
    baseLanguage: tag,
    displayName: "Reviewed morphology for syntax generalization " + tag,
    targetVariantTags: [tag],
    createdAt: "2026-12-05T12:00:00.000Z",
    ownerReference: "project",
    resources: [{
      resourceId,
      family: "morphology",
      relativePath: "morphology/" + tag + ".jsonl",
      format: "jsonl",
      byteLength: bytes.byteLength,
      sha256,
      languageTag: tag,
      variantTags: [tag],
      observedScripts: language.scripts,
      direction: language.defaultDirection,
      origin: "project-authored",
      rightsHolderReference: "project",
      rightsGrantReference: "grant:morphology:" + tag,
      creatorReference: "project-morphology-author",
      sourceReference: "project-authored-morphology:" + resourceId,
      createdAt: "2026-12-05T12:00:00.000Z",
      privacyStatus: "non-personal",
      review: {
        status: "approved",
        reviewerReferences: ["reviewer-a", "reviewer-b"],
        evidenceReference: "review:morphology:" + resourceId,
        reviewedAt: "2026-12-05T12:00:00.000Z"
      }
    }]
  };
  return loadApprovedLanguageMorphologyFromPackage({
    languageTag: tag,
    manifest,
    assets: [{ resourceId, bytes }]
  });
}

function runDocument(tag, text, entries, morphologyEntries) {
  return processLanguageDocument({
    projectId: "runtime-syntax-tests",
    documentId: "syntax-" + tag,
    revision: 1,
    fileName: "sample.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: tag,
    approvedSyntaxEntries: entries,
    ...(morphologyEntries === undefined ? {} : { approvedMorphologyEntries: morphologyEntries })
  });
}

test("verified exact-sentence syntax template traverses runtime for all 30 base locales", async () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const language of LANGUAGE_CATALOG) {
    const loaded = await loadRows(language.tag, [makeRow(language.tag)]);
    assert.equal(loaded.status, "loaded", language.tag);
    const result = runDocument(language.tag, SENTENCE, loaded.entries);
    assert.notEqual(result.status, "rejected", language.tag + ": " + (result.error?.message ?? "rejected"));
    assert.equal(result.syntaxProfiles.length, 1, language.tag);
    const syntax = result.syntaxProfiles[0].analysis;
    assert.equal(syntax.status, "complete", language.tag);
    assert.equal(syntax.language.tag, language.tag);
    assert.equal(syntax.coverage.analyzedSentenceCount, 1);
    const candidate = syntax.sentences[0].candidates[0];
    assert.equal(candidate.dependencies.length, 4);
    assert.deepEqual(candidate.dependencies.find(x => x.relation === "root"), {
      dependentId: 3, headId: 0, relation: "root"
    });
    assert.equal(candidate.tokens[0].startUtf16, 0);
    assert.equal(result.capabilities.syntax, "optional-reviewed-exact-sentence-and-reviewed-morphology-anchored-lemma-upos-sequence");
  }
});

test("distinct dependency parses for an identical sentence remain ambiguous", async () => {
  const loaded = await loadRows("en", [
    makeRow("en", { entryId: "parse-a" }),
    makeRow("en", {
      entryId: "parse-b",
      dependencies: [
        { dependentId: 1, headId: 3, relation: "det" },
        { dependentId: 2, headId: 3, relation: "nsubj" },
        { dependentId: 3, headId: 0, relation: "root" },
        { dependentId: 4, headId: 3, relation: "punct" }
      ]
    })
  ]);
  assert.equal(loaded.status, "loaded");
  const syntax = runDocument("en", SENTENCE, loaded.entries).syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "partial");
  assert.equal(syntax.coverage.ambiguousSentenceCount, 1);
  assert.equal(syntax.sentences[0].candidates.length, 2);
});

test("sentences outside the package remain explicitly unmatched", async () => {
  const loaded = await loadRows("en", [makeRow("en")]);
  const result = runDocument("en", "The moon is bright.", loaded.entries);
  const syntax = result.syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "partial");
  assert.equal(syntax.coverage.unmatchedSentenceCount, 1);
  assert.equal(syntax.sentences[0].status, "unmatched");
  assert.equal(syntax.method, "unmatched-no-reviewed-template");
});

test("syntax loader rejects dependency cycles", async () => {
  const cycle = [
    { dependentId: 1, headId: 2, relation: "dep" },
    { dependentId: 2, headId: 1, relation: "dep" },
    { dependentId: 3, headId: 2, relation: "punct" },
    { dependentId: 4, headId: 3, relation: "punct" }
  ];
  const loaded = await loadRows("en", [makeRow("en", { dependencies: cycle })]);
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.error.code, "syntax-entry-invalid");
});

test("syntax package verifies actual bytes against manifest SHA-256", async () => {
  const loaded = await loadRows("en", [makeRow("en")], {
    actualBytes: new TextEncoder().encode('{"different":"bytes"}\n')
  });
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.error.code, "syntax-resource-integrity-mismatch");
});

test("pending syntax review does not release entries", async () => {
  const loaded = await loadRows("en", [makeRow("en")], {
    review: { status: "pending", reviewerReferences: [], evidenceReference: "pending-review" }
  });
  assert.equal(loaded.status, "pending");
  assert.equal(loaded.entries.length, 0);
});

test("copied syntax arrays are not trusted", async () => {
  const loaded = await loadRows("en", [makeRow("en")]);
  const syntax = analyzeLanguageSyntax({
    languageTag: "en", startUtf16: 0, text: SENTENCE, entries: [...loaded.entries]
  });
  assert.equal(syntax.status, "rejected");
});

test("project-owned syntax loader refuses external-origin resources", async () => {
  const pkg = buildPackage("en", [makeRow("en")], { origin: "licensed-external" });
  const loaded = await loadApprovedLanguageSyntaxFromPackage({
    languageTag: "en", manifest: pkg.manifest,
    assets: [{ resourceId: pkg.resourceId, bytes: pkg.bytes }]
  });
  assert.equal(loaded.status, "rejected");
});


test("exact regional syntax variant is not inherited into another region", async () => {
  const loaded = await loadRows("en", [makeRow("en")]);
  assert.equal(loaded.status, "loaded");
  const result = analyzeLanguageSyntax({
    languageTag: "en-US", startUtf16: 0, text: SENTENCE, entries: loaded.entries
  });
  assert.equal(result.status, "unavailable");
});


test("project-authored constituent spans return grammatical roles without inventing token dependencies", async () => {
  const sentence = "A lantern illuminated the narrow stone passage.";
  const row = {
    schemaVersion: "1.0.0",
    entryId: "constituent-spans-en-001",
    variantTag: "en",
    sentence,
    construction: "independent-declarative",
    constituents: [
      { text: "A lantern", role: "sujeto", startUtf16: 0, endUtf16: 9 },
      { text: "illuminated", role: "núcleo verbal", startUtf16: 10, endUtf16: 21 },
      { text: "the narrow stone passage", role: "objeto directo", startUtf16: 22, endUtf16: 46 }
    ]
  };
  const loaded = await loadRows("en", [row]);
  assert.equal(loaded.status, "loaded");
  const syntax = runDocument("en", sentence, loaded.entries).syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "complete");
  const candidate = syntax.sentences[0].candidates[0];
  assert.equal(candidate.annotationKind, "constituent-spans");
  assert.equal(candidate.tokens.length, 0);
  assert.equal(candidate.dependencies.length, 0);
  assert.deepEqual(candidate.constituents.map(x => x.role), ["sujeto", "núcleo verbal", "objeto directo"]);
  assert.equal(candidate.constituents[2].text, "the narrow stone passage");
  assert.equal(candidate.constituents[2].endUtf16, 46);
  assert.equal(candidate.construction, "independent-declarative");
});

test("subordinate-clause relation and connector are returned as explicit spans", async () => {
  const sentence = "When the tide receded, the children discovered a path between the rocks.";
  const row = {
    schemaVersion: "1.0.0",
    entryId: "clause-relations-en-001",
    variantTag: "en",
    sentence,
    relation: "temporal",
    connector: { text: "When", role: "nexo", startUtf16: 0, endUtf16: 4 },
    clauses: [
      { text: "When the tide receded", role: "subordinada", startUtf16: 0, endUtf16: 21 },
      { text: "the children discovered a path between the rocks", role: "principal", startUtf16: 23, endUtf16: 71 }
    ]
  };
  const loaded = await loadRows("en", [row]);
  assert.equal(loaded.status, "loaded");
  const syntax = runDocument("en", sentence, loaded.entries).syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "complete");
  const candidate = syntax.sentences[0].candidates[0];
  assert.equal(candidate.annotationKind, "clause-relations");
  assert.equal(candidate.relation, "temporal");
  assert.equal(candidate.connector.text, "When");
  assert.deepEqual(candidate.clauses.map(x => x.role), ["subordinada", "principal"]);
  assert.equal(candidate.clauses[1].startUtf16, 23);
  assert.equal(candidate.clauses[1].endUtf16, 71);
});

test("syntax loader rejects constituent or clause spans that do not match the source sentence", async () => {
  const constituentSentence = "A lantern illuminated the narrow stone passage.";
  const badConstituent = {
    schemaVersion: "1.0.0",
    entryId: "invalid-constituent-span",
    variantTag: "en",
    sentence: constituentSentence,
    constituents: [
      { text: "altered text", role: "sujeto", startUtf16: 0, endUtf16: 9 }
    ]
  };
  const first = await loadRows("en", [badConstituent]);
  assert.equal(first.status, "rejected");
  assert.equal(first.error.code, "syntax-entry-invalid");

  const clauseSentence = "When the tide receded, the children discovered a path between the rocks.";
  const badClause = {
    schemaVersion: "1.0.0",
    entryId: "invalid-clause-span",
    variantTag: "en",
    sentence: clauseSentence,
    relation: "temporal",
    clauses: [
      { text: "altered clause", role: "subordinada", startUtf16: 0, endUtf16: 21 }
    ]
  };
  const second = await loadRows("en", [badClause]);
  assert.equal(second.status, "rejected");
  assert.equal(second.error.code, "syntax-entry-invalid");
});


test("syntax loader normalizes valid out-of-order constituent spans by UTF-16 position", async () => {
  const sentence = "La gardienne referma doucement la porte du musée.";
  const row = {
    schemaVersion: "1.0.0",
    entryId: "own-ms-fr-003",
    variantTag: "fr",
    sentence,
    constituents: [
      { text: "La gardienne", role: "sujet", startUtf16: 0, endUtf16: 12 },
      { text: "referma", role: "noyau verbal", startUtf16: 13, endUtf16: 20 },
      { text: "la porte du musée", role: "objet direct", startUtf16: 31, endUtf16: 48 },
      { text: "doucement", role: "modificateur de manière", startUtf16: 21, endUtf16: 30 }
    ]
  };
  const loaded = await loadRows("fr", [row]);
  assert.equal(loaded.status, "loaded");
  const analysis = analyzeLanguageSyntax({
    languageTag: "fr", startUtf16: 0, text: sentence, entries: loaded.entries
  });
  assert.equal(analysis.status, "complete");
  assert.deepEqual(
    analysis.sentences[0].candidates[0].constituents.map(x => x.role),
    ["sujet", "noyau verbal", "modificateur de manière", "objet direct"]
  );
});


test("syntax loader preserves legitimate nested constituent spans", async () => {
  const sentence = "The very old house fell.";
  const row = {
    schemaVersion: "1.0.0",
    entryId: "nested-constituents-en-001",
    variantTag: "en",
    sentence,
    constituents: [
      { text: "old", role: "adjective-head", startUtf16: 9, endUtf16: 12 },
      { text: "The very old house", role: "noun-phrase", startUtf16: 0, endUtf16: 18 },
      { text: "very old", role: "adjective-phrase", startUtf16: 4, endUtf16: 12 }
    ]
  };
  const loaded = await loadRows("en", [row]);
  assert.equal(loaded.status, "loaded");
  const syntax = analyzeLanguageSyntax({
    languageTag: "en", startUtf16: 0, text: sentence, entries: loaded.entries
  });
  assert.equal(syntax.status, "complete");
  assert.deepEqual(
    syntax.sentences[0].candidates[0].constituents.map(x => x.role),
    ["noun-phrase", "adjective-phrase", "adjective-head"]
  );
});

test("syntax loader rejects crossing constituent spans that cannot form a nested hierarchy", async () => {
  const sentence = "The very old house fell.";
  const row = {
    schemaVersion: "1.0.0",
    entryId: "crossing-constituents-en-001",
    variantTag: "en",
    sentence,
    constituents: [
      { text: "The very old", role: "constituent-a", startUtf16: 0, endUtf16: 12 },
      { text: "old house", role: "constituent-b", startUtf16: 9, endUtf16: 18 }
    ]
  };
  const loaded = await loadRows("en", [row]);
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.error.code, "syntax-entry-invalid");
});

test("syntax template matches capitalization variants and returns original source token text", async () => {
  const loaded = await loadRows("en", [makeRow("en")]);
  assert.equal(loaded.status, "loaded");
  const text = "a LAMP SHINES.";
  const syntax = runDocument("en", text, loaded.entries).syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "complete");
  assert.equal(
    syntax.method,
    "reviewed-exact-sentence-dependency-template-with-unicode-full-case-fold-and-whitespace-normalization"
  );
  const candidate = syntax.sentences[0].candidates[0];
  assert.deepEqual(candidate.tokens.map(token => token.text), ["a", "LAMP", "SHINES", "."]);
  assert.equal(text.slice(candidate.tokens[1].startUtf16, candidate.tokens[1].endUtf16), "LAMP");
});

test("syntax remaps token offsets when Unicode full case folding expands German sharp s", async () => {
  const sentence = "Die Straße ist breit.";
  const tokens = [
    { id: 1, startUtf16: 0, endUtf16: 3, text: "Die", lemma: "die", upos: "DET" },
    { id: 2, startUtf16: 4, endUtf16: 10, text: "Straße", lemma: "Straße", upos: "NOUN" },
    { id: 3, startUtf16: 11, endUtf16: 14, text: "ist", lemma: "sein", upos: "AUX" },
    { id: 4, startUtf16: 15, endUtf16: 20, text: "breit", lemma: "breit", upos: "ADJ" },
    { id: 5, startUtf16: 20, endUtf16: 21, text: ".", lemma: ".", upos: "PUNCT" }
  ];
  const dependencies = [
    { dependentId: 1, headId: 2, relation: "det" },
    { dependentId: 2, headId: 3, relation: "nsubj" },
    { dependentId: 3, headId: 0, relation: "root" },
    { dependentId: 4, headId: 3, relation: "xcomp" },
    { dependentId: 5, headId: 3, relation: "punct" }
  ];
  const loaded = await loadRows("de", [
    makeRow("de", { entryId: "de-sharp-s", sentence, tokens, dependencies })
  ]);
  assert.equal(loaded.status, "loaded");
  const text = "DIE STRASSE IST BREIT.";
  const syntax = runDocument("de", text, loaded.entries).syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "complete");
  const candidate = syntax.sentences[0].candidates[0];
  assert.deepEqual(candidate.tokens.map(token => token.text),
    ["DIE", "STRASSE", "IST", "BREIT", "."]);
  assert.equal(candidate.tokens[1].startUtf16, 4);
  assert.equal(candidate.tokens[1].endUtf16, 11);
  assert.equal(text.slice(candidate.tokens[1].startUtf16, candidate.tokens[1].endUtf16), "STRASSE");
  assert.equal(candidate.tokens[2].startUtf16, 12);
  assert.equal(candidate.tokens[2].endUtf16, 15);
});

test("syntax template uses Turkic case folding for dotless I", async () => {
  const sentence = "ışık parlar.";
  const tokens = [
    { id: 1, startUtf16: 0, endUtf16: 4, text: "ışık", lemma: "ışık", upos: "NOUN" },
    { id: 2, startUtf16: 5, endUtf16: 11, text: "parlar", lemma: "parlamak", upos: "VERB" },
    { id: 3, startUtf16: 11, endUtf16: 12, text: ".", lemma: ".", upos: "PUNCT" }
  ];
  const dependencies = [
    { dependentId: 1, headId: 2, relation: "nsubj" },
    { dependentId: 2, headId: 0, relation: "root" },
    { dependentId: 3, headId: 2, relation: "punct" }
  ];
  const loaded = await loadRows("tr", [
    makeRow("tr", { entryId: "tr-dotless-i", sentence, tokens, dependencies })
  ]);
  assert.equal(loaded.status, "loaded");
  const text = "IŞIK PARLAR.";
  const syntax = runDocument("tr", text, loaded.entries).syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "complete");
  assert.equal(syntax.sentences[0].candidates[0].tokens[0].text, "IŞIK");
});

test("syntax does not force a token span through the middle of an expanded grapheme", async () => {
  const sentence = "ss.";
  const tokens = [
    { id: 1, startUtf16: 0, endUtf16: 1, text: "s", lemma: "s", upos: "NOUN" },
    { id: 2, startUtf16: 1, endUtf16: 2, text: "s", lemma: "s", upos: "NOUN" },
    { id: 3, startUtf16: 2, endUtf16: 3, text: ".", lemma: ".", upos: "PUNCT" }
  ];
  const dependencies = [
    { dependentId: 1, headId: 2, relation: "compound" },
    { dependentId: 2, headId: 0, relation: "root" },
    { dependentId: 3, headId: 2, relation: "punct" }
  ];
  const loaded = await loadRows("de", [
    makeRow("de", { entryId: "split-ss", sentence, tokens, dependencies })
  ]);
  assert.equal(loaded.status, "loaded");
  const syntax = runDocument("de", "ß.", loaded.entries).syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "partial");
  assert.equal(syntax.coverage.unmatchedSentenceCount, 1);
  assert.equal(syntax.sentences[0].status, "unmatched");
});



test("syntax matches tab and non-breaking-space separators while remapping source spans", async () => {
  const loaded = await loadRows("en", [makeRow("en")]);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  for (const text of ["A" + String.fromCharCode(9) + "lamp shines.", "A" + String.fromCharCode(160) + "lamp shines."]) {
    const syntax = runDocument("en", text, loaded.entries).syntaxProfiles[0].analysis;
    assert.equal(syntax.status, "complete", JSON.stringify(syntax));
    assert.equal(
      syntax.method,
      "reviewed-exact-sentence-dependency-template-with-unicode-full-case-fold-and-whitespace-normalization"
    );
    const candidate = syntax.sentences[0].candidates[0];
    assert.deepEqual(candidate.tokens.map(token => token.text), ["A", "lamp", "shines", "."]);
    for (const token of candidate.tokens) {
      assert.equal(text.slice(token.startUtf16, token.endUtf16), token.text);
    }
  }
});

test("reviewed syntax pattern reuses a verified lemma/UPOS sequence across inflection", async () => {
  const syntaxPackage = await loadRows("en", [
    makeRow("en", { generalizationMode: "same-lemma-upos-sequence" })
  ]);
  const morphologyPackage = await loadMorphologyRows("en", [
    makeMorphologyRow("en:det:a", "A", "a", "DET", "Definite=Ind|PronType=Art"),
    makeMorphologyRow("en:noun:lamp", "lamp", "lamp", "NOUN", "Number=Sing"),
    makeMorphologyRow("en:verb:shone", "shone", "shine", "VERB", "Tense=Past|VerbForm=Fin")
  ]);
  assert.equal(syntaxPackage.status, "loaded");
  assert.equal(morphologyPackage.status, "loaded");

  const result = runDocument("en", "A lamp shone.", syntaxPackage.entries, morphologyPackage.entries);
  assert.notEqual(result.status, "rejected", result.error?.message);
  const syntax = result.syntaxProfiles[0].analysis;
  assert.equal(syntax.status, "complete");
  assert.equal(syntax.method, "reviewed-morphology-anchored-same-lemma-upos-sequence");
  const candidate = syntax.sentences[0].candidates[0];
  assert.equal(candidate.matchMode, "morphology-lemma-upos-sequence");
  assert.equal(candidate.tokens.length, 3);
  assert.deepEqual(candidate.tokens.map(token => token.text), ["A", "lamp", "shone"]);
  assert.equal(candidate.tokens[2].lemma, "shine");
  assert.equal(candidate.tokens[2].startUtf16, 7);
  assert.equal(candidate.tokens[2].endUtf16, 12);
  assert.equal(candidate.tokens[2].morphologyEvidence.featureBundle, "Tense=Past|VerbForm=Fin");
  assert.deepEqual(candidate.dependencies, [
    { dependentId: 1, headId: 2, relation: "det" },
    { dependentId: 2, headId: 3, relation: "nsubj" },
    { dependentId: 3, headId: 0, relation: "root" }
  ]);
});

test("morphology-anchored syntax preserves compatible and incompatible ambiguous readings", async () => {
  const syntaxPackage = await loadRows("en", [
    makeRow("en", { generalizationMode: "same-lemma-upos-sequence" })
  ]);
  const ambiguousMorphology = await loadMorphologyRows("en", [
    makeMorphologyRow("en:det:a", "A", "a", "DET"),
    makeMorphologyRow("en:noun:lamp", "lamp", "lamp", "NOUN"),
    makeMorphologyRow("en:verb:shone-finite", "shone", "shine", "VERB", "Tense=Past|VerbForm=Fin"),
    makeMorphologyRow("en:verb:shone-participle", "shone", "shine", "VERB", "Tense=Past|VerbForm=Part"),
    makeMorphologyRow("en:noun:shone", "shone", "shone", "NOUN", "Number=Sing")
  ]);
  assert.equal(ambiguousMorphology.status, "loaded");

  const ambiguousResult = runDocument(
    "en", "A lamp shone.", syntaxPackage.entries, ambiguousMorphology.entries
  );
  const ambiguousSyntax = ambiguousResult.syntaxProfiles[0].analysis;
  assert.equal(ambiguousSyntax.status, "partial");
  assert.equal(ambiguousSyntax.sentences[0].status, "ambiguous");
  assert.equal(ambiguousSyntax.sentences[0].candidates.length, 1);
  const candidate = ambiguousSyntax.sentences[0].candidates[0];
  const verb = candidate.tokens[2];
  assert.equal(candidate.matchMode, "morphology-lemma-upos-sequence");
  assert.equal(verb.lemma, "shine");
  assert.equal(verb.upos, "VERB");
  assert.equal(verb.morphologyEvidence, undefined);
  assert.equal(verb.morphologyAlternatives.length, 3);
  assert.equal(verb.morphologyAlternatives.filter(item => item.syntaxCompatibility === "compatible").length, 2);
  assert.equal(verb.morphologyAlternatives.filter(item => item.syntaxCompatibility === "incompatible").length, 1);
  assert.ok(ambiguousSyntax.warnings.includes("syntax-preserves-multiple-morphology-readings"));

  const clearMorphology = await loadMorphologyRows("en", [
    makeMorphologyRow("en:det:a", "A", "a", "DET"),
    makeMorphologyRow("en:noun:lamp", "lamp", "lamp", "NOUN"),
    makeMorphologyRow("en:verb:shone", "shone", "shine", "VERB")
  ]);
  const punctuationResult = runDocument(
    "en", "A lamp shone?", syntaxPackage.entries, clearMorphology.entries
  );
  const punctuationSyntax = punctuationResult.syntaxProfiles[0].analysis;
  assert.equal(punctuationSyntax.status, "partial");
  assert.equal(punctuationSyntax.sentences[0].status, "unmatched");
});
