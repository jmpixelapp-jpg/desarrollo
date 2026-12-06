import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  analyzeLanguagePragmatics,
  combineApprovedLanguagePragmaticsEntries,
  loadApprovedLanguagePragmaticsFromPackage,
  processLanguageDocument
} from "../dist/index.js";

function makePackage(baseLanguage, rows, reviewStatus = "approved") {
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === baseLanguage);
  assert.ok(language, "language catalog entry exists: " + baseLanguage);
  const resourceId = "idiom-pragmatics-" + baseLanguage;
  return {
    bytes,
    resourceId,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "idiom-pragmatics-test-" + baseLanguage,
      packageVersion: "0.1.0",
      baseLanguage,
      displayName: "Project-owned idiom/pragmatics test " + baseLanguage,
      targetVariantTags: [baseLanguage],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family: "lexicon",
        relativePath: "pragmatics/" + baseLanguage + ".jsonl",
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

const PATTERNS = [
  {
    schemaVersion: "1.1.0",
    entryId: "en:spill-beans:idiom",
    variantTag: "en",
    expression: "spill the beans",
    patternType: "idiom",
    interpretation: "reveal a secret",
    literalInterpretation: "drop beans from a container",
    culturalNote: "Informal idiom; verify register in regional usage.",
    register: "informal",
    contextCues: ["secret", "confession", "truth"],
    counterCues: ["kitchen", "recipe"],
    minimumEvidenceHits: 1
  },
  {
    schemaVersion: "1.1.0",
    entryId: "en:could-you:request",
    variantTag: "en",
    expression: "could you",
    patternType: "speech-act",
    interpretation: "indirect request",
    register: "formal",
    contextCues: ["close", "please", "help"],
    counterCues: ["wonder"],
    minimumEvidenceHits: 1
  }
];

async function loadEntries(rows = PATTERNS, reviewStatus = "approved") {
  const resource = makePackage("en", rows, reviewStatus);
  const loaded = await loadApprovedLanguagePragmaticsFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  return { resource, loaded };
}

test("idiom requires contextual evidence and preserves literal and figurative readings", async () => {
  const { loaded } = await loadEntries();
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara finally decided to spill the beans about the secret.";
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 100, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.coverage.recognizedCount, 1);
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "recognized");
  assert.equal(occurrence.interpretationStatus, "figurative");
  assert.equal(occurrence.candidates[0].interpretation, "reveal a secret");
  assert.equal(occurrence.candidates[0].literalInterpretation, "drop beans from a container");
  assert.equal(text.slice(occurrence.startUtf16 - 100, occurrence.endUtf16 - 100), "spill the beans");
  assert.ok(occurrence.candidates[0].positiveEvidence.some(item => item.cue === "secret"));
});

test("pragmatic pattern identifies an indirect request but not a private intention", async () => {
  const { loaded } = await loadEntries();
  const text = "Could you please close the window?";
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  const request = result.occurrences.find(item => item.expression === "could you");
  assert.ok(request);
  assert.equal(request.decision, "recognized");
  assert.equal(request.interpretationStatus, "pragmatic");
  assert.equal(request.candidates[0].interpretation, "indirect request");
});

test("expression without supporting context remains a candidate", async () => {
  const { loaded } = await loadEntries();
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 0,
    text: "Mara decided to spill the beans after lunch.", entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.candidateCount, 1);
  assert.equal(result.occurrences[0].decision, "candidate");
  assert.equal(result.occurrences[0].interpretationStatus, "undetermined");
});

test("case folding cannot match only part of an expanded source grapheme", async () => {
  const partialExpressionResource = makePackage("de", [{
    schemaVersion: "1.1.0",
    entryId: "de:s:idiom",
    variantTag: "de",
    expression: "s",
    patternType: "idiom",
    interpretation: "synthetic meaning",
    literalInterpretation: "letter s",
    register: "unknown",
    contextCues: ["geld"],
    counterCues: [],
    minimumEvidenceHits: 1
  }]);
  const partialExpression = await loadApprovedLanguagePragmaticsFromPackage({
    languageTag: "de",
    manifest: partialExpressionResource.manifest,
    assets: [{ resourceId: partialExpressionResource.resourceId, bytes: partialExpressionResource.bytes }]
  });
  assert.equal(partialExpression.status, "loaded", partialExpression.error?.message);
  const expressionResult = analyzeLanguagePragmatics({
    languageTag: "de", startUtf16: 0, text: "ß und geld.", entries: partialExpression.entries
  });
  assert.equal(expressionResult.status, "complete");
  assert.equal(expressionResult.coverage.occurrenceCount, 0);

  const partialCueResource = makePackage("de", [{
    schemaVersion: "1.1.0",
    entryId: "de:bank:idiom",
    variantTag: "de",
    expression: "Bank",
    patternType: "idiom",
    interpretation: "synthetic meaning",
    literalInterpretation: "financial institution",
    register: "unknown",
    contextCues: ["s"],
    counterCues: [],
    minimumEvidenceHits: 1
  }]);
  const partialCue = await loadApprovedLanguagePragmaticsFromPackage({
    languageTag: "de",
    manifest: partialCueResource.manifest,
    assets: [{ resourceId: partialCueResource.resourceId, bytes: partialCueResource.bytes }]
  });
  assert.equal(partialCue.status, "loaded", partialCue.error?.message);
  const cueResult = analyzeLanguagePragmatics({
    languageTag: "de", startUtf16: 0, text: "Die Bank liegt bei ß.", entries: partialCue.entries
  });
  assert.equal(cueResult.status, "partial");
  assert.equal(cueResult.occurrences[0].decision, "candidate");
  assert.equal(cueResult.occurrences[0].candidates[0].positiveCueHits, 0);
});

test("Turkic case folding matches dotted/dotless I and keeps original offsets", async () => {
  const resource = makePackage("tr", [{
    schemaVersion: "1.1.0",
    entryId: "tr:isik:idiom",
    variantTag: "tr",
    expression: "ışık",
    patternType: "figurative-expression",
    interpretation: "figurative light",
    literalInterpretation: "light",
    register: "neutral",
    contextCues: ["para"],
    counterCues: [],
    minimumEvidenceHits: 1
  }]);
  const loaded = await loadApprovedLanguagePragmaticsFromPackage({
    languageTag: "tr",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "IŞIK PARA.";
  const result = analyzeLanguagePragmatics({
    languageTag: "tr", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.occurrences[0].decision, "recognized");
  assert.equal(text.slice(result.occurrences[0].startUtf16, result.occurrences[0].endUtf16), "IŞIK");
  assert.equal(text.slice(
    result.occurrences[0].candidates[0].positiveEvidence[0].startUtf16,
    result.occurrences[0].candidates[0].positiveEvidence[0].endUtf16
  ), "PARA");
});

test("an ineligible pragmatic pattern cannot veto a supported interpretation", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:could-you:supported-request",
      variantTag: "en",
      expression: "could you",
      patternType: "speech-act",
      interpretation: "indirect request",
      register: "formal",
      contextCues: ["please", "close"],
      counterCues: [],
      minimumEvidenceHits: 2,
      minimumScoreMargin: 3
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:could-you:unsupported-hypothetical",
      variantTag: "en",
      expression: "could you",
      patternType: "speech-act",
      interpretation: "hypothetical question",
      register: "neutral",
      contextCues: ["wonder"],
      counterCues: [],
      minimumEvidenceHits: 2,
      minimumScoreMargin: 8
    }
  ];
  const { loaded } = await loadEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Could you please close the window?";
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "recognized");
  assert.equal(occurrence.candidates.find(item => item.entryId === "en:could-you:supported-request").interpretation, "indirect request");
  const rejectedCompetitor = occurrence.candidates.find(item =>
    item.interpretation === "hypothetical question"
  );
  assert.equal(rejectedCompetitor.positiveCueHits, 0);
  assert.equal(rejectedCompetitor.minimumEvidenceHits, 2);
});

test("equal-evidence pragmatic candidates use locale-independent ordinal ordering", async () => {
  const rows = ["ä", "Z", "a"].map(entryId => ({
    schemaVersion: "1.1.0",
    entryId,
    variantTag: "en",
    expression: "you know",
    patternType: "discourse-marker",
    interpretation: "shared-knowledge appeal",
    register: "informal",
    contextCues: ["explain"],
    counterCues: [],
    minimumEvidenceHits: 1
  }));
  const { loaded } = await loadEntries(rows);
  const result = analyzeLanguagePragmatics({
    languageTag: "en",
    startUtf16: 0,
    text: "You know, I should explain this.",
    entries: loaded.entries
  });
  assert.equal(result.status, "partial", JSON.stringify(result));
  assert.deepEqual(result.occurrences[0].candidates.map(item => item.entryId), ["Z", "a", "ä"]);
  assert.equal(result.occurrences[0].decision, "ambiguous");
});

test("same expression with equal evidence remains ambiguous", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0", entryId: "en:you-know:discourse",
      variantTag: "en", expression: "you know", patternType: "discourse-marker",
      interpretation: "shared-knowledge appeal", register: "informal",
      contextCues: ["explain", "obvious"], counterCues: [], minimumEvidenceHits: 1
    },
    {
      schemaVersion: "1.1.0", entryId: "en:you-know:hedge",
      variantTag: "en", expression: "you know", patternType: "politeness",
      interpretation: "conversational hedge", register: "informal",
      contextCues: ["explain", "obvious"], counterCues: [], minimumEvidenceHits: 1
    }
  ];
  const { loaded } = await loadEntries(rows);
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 0,
    text: "You know, I should explain the obvious.", entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.ambiguousCount, 1, JSON.stringify(result));
  assert.equal(result.occurrences[0].decision, "ambiguous", JSON.stringify(result));
  assert.equal(result.occurrences[0].selectedEntryId, null);
});

test("a longer word does not match a shorter idiom substring", async () => {
  const { loaded } = await loadEntries();
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 0, text: "The beansprout grew quickly.", entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.coverage.occurrenceCount, 0);
});

test("package loader blocks pending review and tampered bytes", async () => {
  const pending = await loadEntries(PATTERNS, "pending");
  assert.equal(pending.loaded.status, "pending");
  assert.equal(pending.loaded.entries.length, 0);

  const { resource } = await loadEntries();
  const changed = new Uint8Array(resource.bytes);
  changed[changed.length - 3] ^= 1;
  const tampered = await loadApprovedLanguagePragmaticsFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: changed }]
  });
  assert.equal(tampered.status, "rejected");
  assert.match(tampered.error.code, /integrity|mismatch/u);
});

test("unverified collections cannot be passed to the pragmatic analyzer", () => {
  const result = analyzeLanguagePragmatics({
    languageTag: "en",
    startUtf16: 0,
    text: "spill the beans about the secret",
    entries: PATTERNS
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-pragmatics-input");
});

test("combiner only accepts verified package collections", async () => {
  const { loaded } = await loadEntries();
  assert.ok(combineApprovedLanguagePragmaticsEntries([loaded.entries]));
  assert.equal(combineApprovedLanguagePragmaticsEntries([PATTERNS]), null);
});

test("public document runtime returns idiom and pragmatics profiles", async () => {
  const { loaded } = await loadEntries();
  const text = "Mara decided to spill the beans about the secret.";
  const result = processLanguageDocument({
    projectId: "pragmatics-runtime",
    documentId: "idiom-example",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    approvedPragmaticsEntries: loaded.entries
  });
  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.pragmaticsProfiles.length, 1);
  const analysis = result.pragmaticsProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  const idiom = analysis.occurrences.find(item => item.expression === "spill the beans");
  assert.ok(idiom);
  assert.equal(text.slice(idiom.startUtf16, idiom.endUtf16), "spill the beans");
});

test("pragmatics resources never inherit into another locale", async () => {
  const { loaded } = await loadEntries();
  const result = analyzeLanguagePragmatics({
    languageTag: "es", startUtf16: 0,
    text: "Mara reveló el secreto.", entries: loaded.entries
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.warning, "no-approved-idiom-or-pragmatics-resource-for-exact-variant");
});

test("package and runtime contract is callable for all 30 catalogued base languages", async () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const language of LANGUAGE_CATALOG) {
    const rows = [{
      schemaVersion: "1.1.0",
      entryId: language.tag + ":synthetic-idiom",
      variantTag: language.tag,
      expression: "x y",
      patternType: "idiom",
      interpretation: "synthetic figurative meaning",
      literalInterpretation: "synthetic literal meaning",
      register: "unknown",
      contextCues: ["z"],
      counterCues: [],
      minimumEvidenceHits: 1
    }];
    const resource = makePackage(language.tag, rows);
    const loaded = await loadApprovedLanguagePragmaticsFromPackage({
      languageTag: language.tag,
      manifest: resource.manifest,
      assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
    });
    assert.equal(loaded.status, "loaded", language.tag);
    const result = analyzeLanguagePragmatics({
      languageTag: language.tag, startUtf16: 0,
      text: "z x y", entries: loaded.entries
    });
    assert.equal(result.status, "complete", language.tag);
    assert.equal(result.coverage.recognizedCount, 1, language.tag);
    assert.equal(result.occurrences[0].interpretationStatus, "figurative", language.tag);
  }
});

test("full Unicode case folding maps expansions back to exact source grapheme offsets", async () => {
  const rows = [{
    schemaVersion: "1.1.0",
    entryId: "de:strasse:figurative",
    variantTag: "de",
    expression: "STRASSE",
    patternType: "figurative-expression",
    interpretation: "synthetic figurative reading of Straße",
    literalInterpretation: "street",
    register: "neutral",
    contextCues: ["Haus"],
    counterCues: [],
    minimumEvidenceHits: 1
  }];
  const resource = makePackage("de", rows);
  const loaded = await loadApprovedLanguagePragmaticsFromPackage({
    languageTag: "de",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Die Straße führte zum Haus.";
  const result = analyzeLanguagePragmatics({
    languageTag: "de", startUtf16: 37, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.occurrences.length, 1);
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "recognized");
  assert.equal(text.slice(occurrence.startUtf16 - 37, occurrence.endUtf16 - 37), "Straße");
  assert.equal(occurrence.endUtf16 - occurrence.startUtf16, "Straße".length);
});



test("distant pragmatic cues are ignored when a local evidence window is configured", async () => {
  const rows = [{
    schemaVersion: "1.1.0", entryId: "en:spill-beans-local-window", variantTag: "en",
    expression: "spill the beans", patternType: "idiom",
    interpretation: "reveal a secret", literalInterpretation: "drop beans from a container",
    register: "informal", contextCues: ["secret"], counterCues: [],
    minimumEvidenceHits: 1, maxCueDistanceUtf16: 8
  }];
  const resource = makePackage("en", rows);
  const loaded = await loadApprovedLanguagePragmaticsFromPackage({
    languageTag: "en", manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara decided to spill the beans. Across town, another person discussed a secret.";
  const result = analyzeLanguagePragmatics({ languageTag: "en", startUtf16: 0, text, entries: loaded.entries });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.candidateCount, 1);
  assert.equal(result.occurrences[0].decision, "candidate");
  assert.equal(result.occurrences[0].candidates[0].positiveCueHits, 0);
});


test("case-fold-equivalent expressions remain grouped so competing readings stay ambiguous", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:open-door:literal-command",
      variantTag: "en",
      expression: "Open the door",
      patternType: "speech-act",
      interpretation: "direct instruction to open a physical door",
      register: "neutral",
      contextCues: ["please", "now"],
      counterCues: [],
      minimumEvidenceHits: 1
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:open-door:figurative-opportunity",
      variantTag: "en",
      expression: "open the door",
      patternType: "figurative-expression",
      interpretation: "create an opportunity",
      literalInterpretation: "cause a physical door to become open",
      register: "neutral",
      contextCues: ["please", "now"],
      counterCues: [],
      minimumEvidenceHits: 1
    }
  ];
  const { loaded } = await loadEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Please OPEN THE DOOR now.";
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.occurrenceCount, 1);
  assert.equal(result.coverage.ambiguousCount, 1);
  assert.equal(result.occurrences[0].decision, "ambiguous");
  assert.equal(result.occurrences[0].selectedEntryId, null);
  assert.deepEqual(
    result.occurrences[0].candidates.map(candidate => candidate.entryId).sort(),
    ["en:open-door:figurative-opportunity", "en:open-door:literal-command"]
  );
  assert.equal(text.slice(result.occurrences[0].startUtf16, result.occurrences[0].endUtf16), "OPEN THE DOOR");
});


test("package loader rejects duplicate contextual cues after locale-aware case folding", async () => {
  const rows = [{
    schemaVersion: "1.1.0",
    entryId: "en:duplicate-cue:idiom",
    variantTag: "en",
    expression: "spill the beans",
    patternType: "idiom",
    interpretation: "reveal a secret",
    literalInterpretation: "drop beans",
    register: "informal",
    contextCues: ["secret", "SECRET"],
    counterCues: [],
    minimumEvidenceHits: 2
  }];
  const { loaded } = await loadEntries(rows);
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.entries.length, 0);
  assert.equal(loaded.error.code, "pragmatics-entry-invalid");
});


test("pragmatic recognition stays ambiguous when the configured evidence margin is not met", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:you-know:appeal-margin",
      variantTag: "en",
      expression: "you know",
      patternType: "discourse-marker",
      interpretation: "appeal to shared knowledge",
      register: "informal",
      contextCues: ["explain", "obvious"],
      counterCues: [],
      minimumEvidenceHits: 1,
      minimumScoreMargin: 3
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:you-know:hedge-margin",
      variantTag: "en",
      expression: "YOU KNOW",
      patternType: "politeness",
      interpretation: "conversational hedge",
      register: "informal",
      contextCues: ["explain"],
      counterCues: ["obvious"],
      minimumEvidenceHits: 1,
      minimumScoreMargin: 1
    }
  ];
  const { loaded } = await loadEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "You know, I should explain the obvious.";
  const result = analyzeLanguagePragmatics({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.ambiguousCount, 1);
  assert.equal(result.occurrences[0].decision, "ambiguous");
  assert.equal(result.occurrences[0].selectedEntryId, null);
  assert.equal(
    result.occurrences[0].reason,
    "competing-patterns-do-not-meet-required-score-margin"
  );
  assert.equal(result.occurrences[0].candidates[0].minimumScoreMargin, 3);
});

test("pragmatic idiom may use a cue in an adjacent sentence of the supplied block", async () => {
  const { loaded } = await loadEntries();
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const contextText = "The secret had troubled Mara all morning. Mara finally decided to spill the beans.";
  const contextStartUtf16 = 250;
  const text = "Mara finally decided to spill the beans.";
  const localTarget = contextText.lastIndexOf(text);
  const startUtf16 = contextStartUtf16 + localTarget;
  const result = analyzeLanguagePragmatics({
    languageTag: "en",
    startUtf16,
    text,
    contextText,
    contextStartUtf16,
    entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.contextWindow.scope, "provided-context-window");
  assert.equal(result.source.startUtf16, startUtf16);
  assert.equal(result.source.endUtf16, startUtf16 + text.length);
  const occurrence = result.occurrences.find(item => item.expression === "spill the beans");
  assert.ok(occurrence);
  assert.equal(occurrence.decision, "recognized");
  const secret = occurrence.candidates[0].positiveEvidence.find(item => item.cue === "secret");
  assert.ok(secret);
  assert.equal(contextText.slice(secret.startUtf16 - contextStartUtf16, secret.endUtf16 - contextStartUtf16), "secret");
});

test("pragmatics rejects context windows that do not contain the exact target sentence", async () => {
  const { loaded } = await loadEntries();
  const result = analyzeLanguagePragmatics({
    languageTag: "en",
    startUtf16: 10,
    text: "Mara spilled the beans.",
    contextText: "A different paragraph without the target phrase.",
    contextStartUtf16: 0,
    entries: loaded.entries
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "pragmatics-context-window-does-not-contain-target");
});

test("document runtime uses cues from the same paragraph for sentence-level idiom recognition", async () => {
  const { loaded } = await loadEntries();
  const text = "The secret was difficult to keep. Mara finally decided to spill the beans.";
  const result = processLanguageDocument({
    projectId: "pragmatics-paragraph-context",
    documentId: "english-idiom-paragraph",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    approvedPragmaticsEntries: loaded.entries
  });
  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.pragmaticsProfiles.length, 2);
  const targetProfile = result.pragmaticsProfiles.find(item =>
    item.analysis.occurrences.some(occurrence => occurrence.expression === "spill the beans")
  );
  assert.ok(targetProfile);
  const analysis = targetProfile.analysis;
  assert.equal(analysis.contextWindow.scope, "provided-context-window");
  assert.equal(analysis.contextWindow.startUtf16, 0);
  assert.equal(analysis.contextWindow.endUtf16, text.length);
  assert.equal(analysis.status, "complete");
  const idiom = analysis.occurrences.find(item => item.expression === "spill the beans");
  assert.ok(idiom);
  assert.equal(idiom.decision, "recognized");
  assert.ok(idiom.candidates[0].positiveEvidence.some(item =>
    item.cue === "secret" && item.startUtf16 < idiom.startUtf16
  ));
  assert.equal(text.slice(idiom.startUtf16, idiom.endUtf16), "spill the beans");
});