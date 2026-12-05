import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  loadApprovedLanguageMorphologyFromPackage,
  loadApprovedLanguageSyntaxFromPackage,
  loadApprovedLanguageSemanticContextFromPackage,
  loadApprovedLanguageSemanticRelationsFromPackage,
  loadApprovedLanguagePragmaticsFromPackage,
  processLanguageDocument
} from "../dist/index.js";

/**
 * These are deliberately synthetic, project-owned contract fixtures.
 * They prove that the public document runtime carries each verified layer
 * through its full pipeline for every base locale. They do not prove that
 * the fixture is idiomatic, gold-standard, or independently language-reviewed.
 */
const TEXT = "x y";
const TOKENS = [
  { id: 1, startUtf16: 0, endUtf16: 1, text: "x", lemma: "x", upos: "NOUN" },
  { id: 2, startUtf16: 2, endUtf16: 3, text: "y", lemma: "y", upos: "VERB" }
];
const DEPENDENCIES = [
  { dependentId: 1, headId: 2, relation: "nsubj" },
  { dependentId: 2, headId: 0, relation: "root" }
];

function makePackage(baseLanguage, resourceId, family, rows) {
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === baseLanguage);
  assert.ok(language, "catalogued base language: " + baseLanguage);

  return {
    bytes,
    resourceId,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "runtime-30-multilayer-" + baseLanguage + "-" + family,
      packageVersion: "0.1.0",
      baseLanguage,
      displayName: "Synthetic RUNTIME-30 multilayer contract " + baseLanguage,
      targetVariantTags: [baseLanguage],
      createdAt: "2026-12-05T00:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family,
        relativePath: family + "/" + baseLanguage + ".jsonl",
        format: "jsonl",
        byteLength: bytes.byteLength,
        sha256,
        languageTag: baseLanguage,
        variantTags: [baseLanguage],
        observedScripts: language.scripts,
        direction: language.defaultDirection,
        origin: "project-authored",
        rightsHolderReference: "project",
        rightsGrantReference: "synthetic-test-grant:" + resourceId,
        creatorReference: "project-test-author",
        sourceReference: "project-synthetic-contract:" + resourceId,
        createdAt: "2026-12-05T00:00:00.000Z",
        privacyStatus: "non-personal",
        review: {
          status: "approved",
          reviewerReferences: ["synthetic-test-reviewer-a", "synthetic-test-reviewer-b"],
          evidenceReference: "synthetic-test-evidence:" + resourceId,
          reviewedAt: "2026-12-05T00:00:00.000Z"
        }
      }]
    }
  };
}

async function load(baseLanguage, family, rows, loader) {
  const resourceId = "runtime-30-" + family + "-" + baseLanguage;
  const resource = makePackage(
    baseLanguage,
    resourceId,
    family,
    rows
  );
  const result = await loader({
    languageTag: baseLanguage,
    manifest: resource.manifest,
    assets: [{ resourceId, bytes: resource.bytes }]
  });
  assert.equal(result.status, "loaded", baseLanguage + "/" + family + ": " + result.error?.message);
  assert.ok(result.entries.length > 0, baseLanguage + "/" + family + ": entries loaded");
  return result.entries;
}

test("the public document runtime executes all five reviewed analysis layers for all 30 base locales", async () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  const processed = [];

  for (const language of LANGUAGE_CATALOG) {
    const tag = language.tag;
    const morphologyRows = [
      {
        schemaVersion: "1.1.0", entryId: tag + ":x:noun", variantTag: tag,
        surfaceForm: "x", lemma: "x", upos: "NOUN", featureBundle: "Number=Sing"
      },
      {
        schemaVersion: "1.1.0", entryId: tag + ":y:verb", variantTag: tag,
        surfaceForm: "y", lemma: "y", upos: "VERB", featureBundle: "Tense=Pres|VerbForm=Fin"
      }
    ];
    const syntaxRows = [{
      schemaVersion: "1.0.0",
      entryId: tag + ":synthetic-x-y-clause",
      variantTag: tag,
      sentence: TEXT,
      tokens: TOKENS,
      dependencies: DEPENDENCIES
    }];
    const semanticContextRows = [{
      schemaVersion: "1.1.0",
      entryId: tag + ":x:contextual-sense",
      variantTag: tag,
      surfaceForm: "x",
      senseId: "synthetic-x-reading",
      senseLabel: "synthetic test reading",
      semanticDomain: "test",
      contextCues: ["y"],
      counterCues: [],
      minimumEvidenceHits: 1
    }];
    const semanticRelationRows = [{
      schemaVersion: "1.0.0",
      entryId: tag + ":y:synthetic-frame",
      variantTag: tag,
      predicateLemma: "y",
      frameId: "SYNTHETIC_TEST_FRAME",
      frameLabel: "synthetic two-token test frame",
      mappings: [{
        dependencyRelation: "nsubj",
        semanticRole: "agent",
        expectedArgumentUpos: ["NOUN"]
      }]
    }];
    const pragmaticsRows = [{
      schemaVersion: "1.1.0",
      entryId: tag + ":x:synthetic-pragmatic-pattern",
      variantTag: tag,
      expression: "x",
      patternType: "figurative-expression",
      interpretation: "synthetic figurative candidate",
      literalInterpretation: "literal test token",
      register: "unknown",
      contextCues: ["y"],
      counterCues: [],
      minimumEvidenceHits: 1
    }];

    const [
      morphologyEntries,
      syntaxEntries,
      semanticContextEntries,
      semanticRelationEntries,
      pragmaticsEntries
    ] = await Promise.all([
      load(tag, "morphology", morphologyRows, loadApprovedLanguageMorphologyFromPackage),
      load(tag, "syntax", syntaxRows, loadApprovedLanguageSyntaxFromPackage),
      load(tag, "lexicon", semanticContextRows, loadApprovedLanguageSemanticContextFromPackage),
      load(tag, "lexicon", semanticRelationRows, loadApprovedLanguageSemanticRelationsFromPackage),
      load(tag, "lexicon", pragmaticsRows, loadApprovedLanguagePragmaticsFromPackage)
    ]);

    const result = processLanguageDocument({
      projectId: "runtime-30-five-layer-contract",
      documentId: "synthetic-" + tag,
      revision: 1,
      fileName: "synthetic.txt",
      bytes: new TextEncoder().encode(TEXT),
      languageTag: tag,
      approvedMorphologyEntries: morphologyEntries,
      approvedSyntaxEntries: syntaxEntries,
      approvedSemanticContextEntries: semanticContextEntries,
      approvedSemanticRelationEntries: semanticRelationEntries,
      approvedPragmaticsEntries: pragmaticsEntries
    });

    assert.notEqual(result.status, "rejected", tag + ": public runtime: " + result.error?.message);
    assert.equal(result.operation, "process-language-document", tag);
    assert.equal(result.source.reconstructionExact, true, tag + ": exact source reconstruction");

    assert.equal(result.morphologyProfiles.length, 1, tag + ": morphology block profile");
    assert.equal(result.morphologyProfiles[0].analysis.status, "complete", tag + ": morphology executes");
    assert.equal(result.morphologyProfiles[0].analysis.tokens.length, 2, tag + ": both source tokens analyzed");

    assert.equal(result.syntaxProfiles.length, 1, tag + ": syntax sentence profile");
    assert.equal(result.syntaxProfiles[0].analysis.status, "complete", tag + ": syntax executes");
    assert.equal(result.syntaxProfiles[0].analysis.sentences.length, 1, tag + ": sentence matched");

    assert.equal(result.grammaticalRelationProfiles.length, 1, tag + ": grammatical relation profile");
    assert.equal(result.grammaticalRelationProfiles[0].analysis.status, "complete", tag + ": morphology-syntax reconciliation");

    assert.equal(result.semanticContextProfiles.length, 1, tag + ": contextual meaning profile");
    assert.equal(result.semanticContextProfiles[0].analysis.status, "complete", tag + ": contextual meaning executes");
    const sense = result.semanticContextProfiles[0].analysis.occurrences[0];
    assert.ok(sense, tag + ": contextual sense occurrence");
    assert.equal(sense.decision, "resolved", tag + ": contextual sense resolved from test cue");
    assert.equal(TEXT.slice(sense.startUtf16, sense.endUtf16), "x", tag + ": contextual UTF-16 source span");

    assert.equal(result.semanticRelationProfiles.length, 1, tag + ": semantic role profile");
    assert.equal(result.semanticRelationProfiles[0].analysis.status, "complete", tag + ": semantic relations execute");
    assert.equal(
      result.semanticRelationProfiles[0].analysis.candidates[0].frameId,
      "SYNTHETIC_TEST_FRAME",
      tag + ": explicit reviewed frame is preserved"
    );
    assert.equal(
      result.semanticRelationProfiles[0].analysis.candidates[0].relations[0].semanticRole,
      "agent",
      tag + ": explicit role mapping is preserved"
    );

    assert.equal(result.interpretationProfiles.length, 1, tag + ": unified interpretation profile");
    const interpretation = result.interpretationProfiles[0].analysis;
    assert.notEqual(interpretation.status, "rejected", tag + ": interpretation reconciliation");
    assert.equal(interpretation.language.tag, tag, tag + ": exact locale retained");
    assert.equal(interpretation.sentence.text, TEXT, tag + ": source sentence retained");
    assert.equal(interpretation.coverage.morphology.alignedTokenCount, 2, tag + ": morphology aligns to syntax tokens");
    assert.equal(interpretation.coverage.syntax.tokenCount, 2, tag + ": syntax token coverage");
    assert.equal(interpretation.coverage.contextualMeaning.resolvedCount, 1, tag + ": contextual sense flows into ledger");
    assert.equal(interpretation.coverage.semanticRoles.supportedRoleCount, 1, tag + ": semantic role flows into ledger");
    assert.equal(interpretation.coverage.pragmatics.recognizedCount, 1, tag + ": pragmatics flows into ledger");
    assert.ok(interpretation.evidence.length >= 5, tag + ": cross-layer provenance retained");

    assert.equal(result.pragmaticsProfiles.length, 1, tag + ": pragmatics sentence profile");
    assert.equal(result.pragmaticsProfiles[0].analysis.status, "complete", tag + ": pragmatics executes");
    const pragmaticOccurrence = result.pragmaticsProfiles[0].analysis.occurrences[0];
    assert.ok(pragmaticOccurrence, tag + ": pragmatic occurrence");
    assert.equal(pragmaticOccurrence.decision, "recognized", tag + ": contextual cue supports test pattern");
    assert.equal(TEXT.slice(pragmaticOccurrence.startUtf16, pragmaticOccurrence.endUtf16), "x",
      tag + ": pragmatic UTF-16 source span");

    processed.push(tag);
  }

  assert.deepEqual(processed, LANGUAGE_CATALOG.map(item => item.tag));
  assert.equal(new Set(processed).size, 30);
});

test("semantic and pragmatic cue matching excludes remote sentences outside the adjacent context window", async () => {
  const semanticContextRows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:finance",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "financial-institution",
      senseLabel: "financial institution",
      semanticDomain: "finance",
      contextCues: ["cash"],
      counterCues: ["river"],
      minimumEvidenceHits: 1
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:river",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "river-edge",
      senseLabel: "land beside a river",
      semanticDomain: "geography",
      contextCues: ["river"],
      counterCues: ["cash"],
      minimumEvidenceHits: 1
    }
  ];
  const semanticContextEntries = await load(
    "en", "lexicon", semanticContextRows, loadApprovedLanguageSemanticContextFromPackage
  );
  const semanticText = "Cash appears here. Mara chose the bank. Trees sway. River water rises.";
  const semanticResult = processLanguageDocument({
    projectId: "runtime-30-context-window",
    documentId: "semantic-local-window",
    revision: 1,
    fileName: "semantic-window.txt",
    bytes: new TextEncoder().encode(semanticText),
    languageTag: "en",
    approvedSemanticContextEntries: semanticContextEntries
  });
  assert.notEqual(semanticResult.status, "rejected", semanticResult.error?.message);
  const bankProfile = semanticResult.semanticContextProfiles.find(profile =>
    profile.analysis.occurrences.some(occurrence => occurrence.surfaceForm === "bank")
  );
  assert.ok(bankProfile);
  const bank = bankProfile.analysis.occurrences.find(occurrence => occurrence.surfaceForm === "bank");
  assert.equal(bank.decision, "resolved");
  assert.equal(bank.selectedSenseId, "financial-institution");
  const finance = bank.candidates.find(candidate => candidate.senseId === "financial-institution");
  const river = bank.candidates.find(candidate => candidate.senseId === "river-edge");
  assert.ok(finance.positiveEvidence.some(item => item.cue === "cash"));
  assert.equal(river.positiveCueHits, 0);
  assert.equal(river.counterCueHits, 1);
  assert.ok(river.counterEvidence.some(item => item.cue === "cash"));

  const pragmaticsRows = [{
    schemaVersion: "1.1.0",
    entryId: "en:could-you:request",
    variantTag: "en",
    expression: "could you",
    patternType: "speech-act",
    interpretation: "indirect request",
    register: "formal",
    contextCues: ["please"],
    counterCues: ["wonder"],
    minimumEvidenceHits: 1
  }];
  const pragmaticsEntries = await load(
    "en", "lexicon", pragmaticsRows, loadApprovedLanguagePragmaticsFromPackage
  );
  const pragmaticsText = "Please wait here. Could you close it? The meeting starts now. Wonder what happened.";
  const pragmaticsResult = processLanguageDocument({
    projectId: "runtime-30-context-window",
    documentId: "pragmatics-local-window",
    revision: 1,
    fileName: "pragmatics-window.txt",
    bytes: new TextEncoder().encode(pragmaticsText),
    languageTag: "en",
    approvedPragmaticsEntries: pragmaticsEntries
  });
  assert.notEqual(pragmaticsResult.status, "rejected", pragmaticsResult.error?.message);
  const requestProfile = pragmaticsResult.pragmaticsProfiles.find(profile =>
    profile.analysis.occurrences.some(occurrence => occurrence.expression === "could you")
  );
  assert.ok(requestProfile);
  const request = requestProfile.analysis.occurrences.find(occurrence => occurrence.expression === "could you");
  assert.equal(request.decision, "recognized");
  assert.equal(request.candidates[0].interpretation, "indirect request");
  assert.ok(request.candidates[0].positiveEvidence.some(item => item.cue === "please"));
  assert.equal(request.candidates[0].counterCueHits, 0);
});
