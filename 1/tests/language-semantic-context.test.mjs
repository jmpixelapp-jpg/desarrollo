import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  LANGUAGE_CATALOG,
  analyzeLanguageSemanticContext,
  combineApprovedLanguageSemanticContextEntries,
  loadApprovedLanguageSemanticContextFromPackage,
  processLanguageDocument
} from "../dist/index.js";

function makePackage(baseLanguage, rows, reviewStatus = "approved") {
  const bytes = new TextEncoder().encode(rows.map(row => JSON.stringify(row)).join("\n") + "\n");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const language = LANGUAGE_CATALOG.find(item => item.tag === baseLanguage);
  assert.ok(language, "language catalog entry exists: " + baseLanguage);
  const resourceId = "semantic-context-" + baseLanguage;
  return {
    bytes,
    resourceId,
    manifest: {
      schemaVersion: "1.0.0",
      packageId: "semantic-context-test-" + baseLanguage,
      packageVersion: "0.1.0",
      baseLanguage,
      displayName: "Project-owned semantic-context test " + baseLanguage,
      targetVariantTags: [baseLanguage],
      createdAt: "2026-12-04T12:00:00.000Z",
      ownerReference: "project",
      resources: [{
        resourceId,
        family: "lexicon",
        relativePath: "semantic-context/" + baseLanguage + ".jsonl",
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

const BANK_ROWS = [
  {
    schemaVersion: "1.1.0",
    entryId: "en:bank:financial",
    variantTag: "en",
    surfaceForm: "bank",
    senseId: "financial-institution",
    senseLabel: "financial institution",
    semanticDomain: "finance",
    contextCues: ["deposit", "cash", "account", "north"],
    counterCues: ["river", "shore", "water"],
    minimumEvidenceHits: 1
  },
  {
    schemaVersion: "1.1.0",
    entryId: "en:bank:river-edge",
    variantTag: "en",
    surfaceForm: "bank",
    senseId: "river-edge",
    senseLabel: "land beside a river",
    semanticDomain: "geography",
    contextCues: ["river", "shore", "water", "north"],
    counterCues: ["deposit", "cash", "account"],
    minimumEvidenceHits: 1
  }
];

async function loadEnglishBankEntries(rows = BANK_ROWS, reviewStatus = "approved") {
  const resource = makePackage("en", rows, reviewStatus);
  const loaded = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  return { resource, loaded };
}

test("context scoring selects the financial sense and retains source evidence", async () => {
  const { loaded } = await loadEnglishBankEntries();
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara deposited cash at the bank.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en",
    startUtf16: 50,
    text,
    entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.coverage.occurrenceCount, 1);
  assert.equal(result.coverage.resolvedCount, 1);
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "resolved");
  assert.equal(occurrence.selectedSenseId, "financial-institution");
  assert.equal(text.slice(occurrence.startUtf16 - 50, occurrence.endUtf16 - 50), "bank");
  const winner = occurrence.candidates.find(item => item.senseId === "financial-institution");
  assert.ok(winner.positiveEvidence.some(item => item.cue === "cash"));
  for (const evidence of winner.positiveEvidence) {
    assert.equal(text.slice(evidence.startUtf16 - 50, evidence.endUtf16 - 50), evidence.cue);
  }
});

test("context scoring selects the river sense rather than the financial sense", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const text = "Mara sat on the bank beside the river.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.occurrences[0].decision, "resolved");
  assert.equal(result.occurrences[0].selectedSenseId, "river-edge");
});

test("surface forms and context cues match case-insensitively while retaining original spans", async () => {
  const { loaded } = await loadEnglishBankEntries();
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara deposited CASH at the BANK.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "resolved");
  assert.equal(occurrence.selectedSenseId, "financial-institution");
  assert.equal(text.slice(occurrence.startUtf16, occurrence.endUtf16), "BANK");
  const candidate = occurrence.candidates.find(item => item.senseId === "financial-institution");
  const cash = candidate.positiveEvidence.find(item => item.cue === "cash");
  assert.ok(cash);
  assert.equal(text.slice(cash.startUtf16, cash.endUtf16), "CASH");
});

test("full Unicode case folding maps expansions back to original grapheme offsets", async () => {
  const rows = [{
    schemaVersion: "1.1.0",
    entryId: "de:strasse:road",
    variantTag: "de",
    surfaceForm: "strasse",
    senseId: "roadway",
    senseLabel: "roadway",
    semanticDomain: "transport",
    contextCues: ["GROSS"],
    counterCues: [],
    minimumEvidenceHits: 1
  }];
  const resource = makePackage("de", rows);
  const loaded = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "de",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Die Straße ist groß.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "de", startUtf16: 400, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "resolved");
  assert.equal(occurrence.selectedSenseId, "roadway");
  assert.equal(text.slice(occurrence.startUtf16 - 400, occurrence.endUtf16 - 400), "Straße");
  const evidence = occurrence.candidates[0].positiveEvidence[0];
  assert.ok(evidence);
  assert.equal(text.slice(evidence.startUtf16 - 400, evidence.endUtf16 - 400), "groß");
});

test("context cues do not match inside longer words", async () => {
  const rows = [{
    schemaVersion: "1.1.0",
    entryId: "en:bank:financial",
    variantTag: "en",
    surfaceForm: "bank",
    senseId: "financial-institution",
    senseLabel: "financial institution",
    semanticDomain: "finance",
    contextCues: ["cash"],
    counterCues: [],
    minimumEvidenceHits: 1
  }];
  const { loaded } = await loadEnglishBankEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "The cashier passed the bank.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.occurrences[0].decision, "abstained");
  assert.equal(result.occurrences[0].candidates[0].positiveCueHits, 0);
});

test("case folding cannot match only part of an expanded source grapheme", async () => {
  const partialSurfaceResource = makePackage("de", [{
    schemaVersion: "1.1.0",
    entryId: "de:s:surface",
    variantTag: "de",
    surfaceForm: "s",
    senseId: "letter-s",
    senseLabel: "letter s",
    semanticDomain: "orthography",
    contextCues: ["geld"],
    counterCues: [],
    minimumEvidenceHits: 1
  }]);
  const partialSurface = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "de",
    manifest: partialSurfaceResource.manifest,
    assets: [{ resourceId: partialSurfaceResource.resourceId, bytes: partialSurfaceResource.bytes }]
  });
  assert.equal(partialSurface.status, "loaded", partialSurface.error?.message);
  const surfaceResult = analyzeLanguageSemanticContext({
    languageTag: "de", startUtf16: 0, text: "ß und geld.", entries: partialSurface.entries
  });
  assert.equal(surfaceResult.status, "complete");
  assert.equal(surfaceResult.coverage.occurrenceCount, 0);

  const partialCueResource = makePackage("de", [{
    schemaVersion: "1.1.0",
    entryId: "de:bank:financial",
    variantTag: "de",
    surfaceForm: "Bank",
    senseId: "financial-institution",
    senseLabel: "financial institution",
    semanticDomain: "finance",
    contextCues: ["s"],
    counterCues: [],
    minimumEvidenceHits: 1
  }]);
  const partialCue = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "de",
    manifest: partialCueResource.manifest,
    assets: [{ resourceId: partialCueResource.resourceId, bytes: partialCueResource.bytes }]
  });
  assert.equal(partialCue.status, "loaded", partialCue.error?.message);
  const cueResult = analyzeLanguageSemanticContext({
    languageTag: "de", startUtf16: 0, text: "Die Bank liegt bei ß.", entries: partialCue.entries
  });
  assert.equal(cueResult.status, "partial");
  assert.equal(cueResult.occurrences[0].decision, "abstained");
  assert.equal(cueResult.occurrences[0].candidates[0].positiveCueHits, 0);
});

test("Turkic case folding matches dotted/dotless I without changing source spans", async () => {
  const resource = makePackage("tr", [{
    schemaVersion: "1.1.0",
    entryId: "tr:isik:light",
    variantTag: "tr",
    surfaceForm: "ışık",
    senseId: "light",
    senseLabel: "light",
    semanticDomain: "perception",
    contextCues: ["para"],
    counterCues: [],
    minimumEvidenceHits: 1
  }]);
  const loaded = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "tr",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "IŞIK PARA.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "tr", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.occurrences[0].selectedSenseId, "light");
  assert.equal(text.slice(result.occurrences[0].startUtf16, result.occurrences[0].endUtf16), "IŞIK");
  assert.equal(text.slice(
    result.occurrences[0].candidates[0].positiveEvidence[0].startUtf16,
    result.occurrences[0].candidates[0].positiveEvidence[0].endUtf16
  ), "PARA");
});

test("an ineligible alternative sense cannot veto a sufficiently evidenced reading", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:financial-supported",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "financial-institution",
      senseLabel: "financial institution",
      semanticDomain: "finance",
      contextCues: ["cash", "deposit"],
      counterCues: [],
      minimumEvidenceHits: 2,
      minimumScoreMargin: 3
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:river-unsupported",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "river-edge",
      senseLabel: "land beside a river",
      semanticDomain: "geography",
      contextCues: ["north"],
      counterCues: [],
      minimumEvidenceHits: 2,
      minimumScoreMargin: 8
    }
  ];
  const { loaded } = await loadEnglishBankEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara made a deposit with cash north of the bank.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "resolved");
  assert.equal(occurrence.selectedSenseId, "financial-institution");
  const rejectedCompetitor = occurrence.candidates.find(item => item.senseId === "river-edge");
  assert.equal(rejectedCompetitor.positiveCueHits, 1);
  assert.equal(rejectedCompetitor.minimumEvidenceHits, 2);
});

test("equal contextual evidence stays ambiguous instead of being guessed", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const text = "Mara looked north at the bank.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.ambiguousCount, 1, JSON.stringify(result));
  assert.equal(result.occurrences[0].decision, "ambiguous", JSON.stringify(result));
  assert.equal(result.occurrences[0].selectedSenseId, null);
  const candidateIds = result.occurrences[0].candidates.map(candidate => candidate.entryId);
  assert.deepEqual(candidateIds, [...candidateIds].sort());
});

test("insufficient context produces an explicit abstention", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const text = "Mara walked past the bank.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.abstainedCount, 1);
  assert.equal(result.occurrences[0].decision, "abstained");
  assert.equal(result.occurrences[0].reason, "insufficient-context-evidence");
});

test("surface matching does not match a lexical substring inside a longer word", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text: "Mara is a banker.", entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.coverage.occurrenceCount, 0);
});

test("the exact locale is enforced and a missing locale resource is unavailable", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const result = analyzeLanguageSemanticContext({
    languageTag: "es", startUtf16: 0, text: "Mara vio el banco.", entries: loaded.entries
  });
  assert.equal(result.status, "unavailable");
  assert.equal(result.warning, "no-approved-semantic-context-resource-for-exact-variant");
});

test("loader blocks a pending semantic resource", async () => {
  const { loaded } = await loadEnglishBankEntries(BANK_ROWS, "pending");
  assert.equal(loaded.status, "pending");
  assert.equal(loaded.entries.length, 0);
});

test("loader detects modified resource bytes", async () => {
  const resource = makePackage("en", BANK_ROWS);
  const changed = new Uint8Array(resource.bytes);
  changed[changed.length - 3] ^= 1;
  const loaded = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "en",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: changed }]
  });
  assert.equal(loaded.status, "rejected");
  assert.match(loaded.error.code, /integrity|mismatch/u);
});

test("unverified arrays cannot enter the semantic-context analyzer", () => {
  const result = analyzeLanguageSemanticContext({
    languageTag: "en",
    startUtf16: 0,
    text: "cash at the bank",
    entries: BANK_ROWS
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-semantic-context-input");
});

test("combination accepts only collections returned by the package loader", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const secondResource = makePackage("es", [{
    schemaVersion: "1.1.0",
    entryId: "es:banco:financial",
    variantTag: "es",
    surfaceForm: "banco",
    senseId: "financial-institution",
    senseLabel: "institución financiera",
    semanticDomain: "finanzas",
    contextCues: ["depósito", "dinero"],
    counterCues: ["río", "orilla"],
    minimumEvidenceHits: 1
  }]);
  const second = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "es",
    manifest: secondResource.manifest,
    assets: [{ resourceId: secondResource.resourceId, bytes: secondResource.bytes }]
  });
  assert.equal(second.status, "loaded");
  const combined = combineApprovedLanguageSemanticContextEntries([loaded.entries, second.entries]);
  assert.ok(combined);
  assert.equal(combined.length, 3);
  assert.equal(combineApprovedLanguageSemanticContextEntries([BANK_ROWS]), null);
});

test("public document pipeline exposes contextual profiles with absolute source offsets", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const text = "Mara deposited cash at the bank.";
  const result = processLanguageDocument({
    projectId: "semantic-runtime-integration",
    documentId: "english-bank-sense",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    approvedSemanticContextEntries: loaded.entries
  });
  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.semanticContextProfiles.length, 1);
  const analysis = result.semanticContextProfiles[0].analysis;
  assert.equal(analysis.status, "complete");
  assert.equal(analysis.occurrences[0].selectedSenseId, "financial-institution");
  const occurrence = analysis.occurrences[0];
  assert.equal(text.slice(occurrence.startUtf16, occurrence.endUtf16), "bank");
});

test("the runtime rejects semantic entries whose locale is not declared by the document", async () => {
  const spanishRows = [{
    schemaVersion: "1.1.0",
    entryId: "es:banco:financial",
    variantTag: "es",
    surfaceForm: "banco",
    senseId: "financial-institution",
    senseLabel: "institución financiera",
    semanticDomain: "finanzas",
    contextCues: ["depósito"],
    counterCues: ["río"],
    minimumEvidenceHits: 1
  }];
  const resource = makePackage("es", spanishRows);
  const loaded = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "es",
    manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "loaded");
  const result = processLanguageDocument({
    projectId: "semantic-runtime-locale-guard",
    documentId: "english-only",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode("The bank is closed."),
    languageTag: "en",
    approvedSemanticContextEntries: loaded.entries
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "approved-semantic-context-language-mismatch");
});

test("technical package/runtime path is callable for each of the 30 catalogued base locales", async () => {
  assert.equal(LANGUAGE_CATALOG.length, 30);
  for (const language of LANGUAGE_CATALOG) {
    const rows = [{
      schemaVersion: "1.1.0",
      entryId: language.tag + ":sample-sense",
      variantTag: language.tag,
      surfaceForm: "x",
      senseId: "sample-sense",
      senseLabel: "synthetic test sense",
      semanticDomain: "synthetic-test",
      contextCues: ["q"],
      counterCues: [],
      minimumEvidenceHits: 1
    }];
    const resource = makePackage(language.tag, rows);
    const loaded = await loadApprovedLanguageSemanticContextFromPackage({
      languageTag: language.tag,
      manifest: resource.manifest,
      assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
    });
    assert.equal(loaded.status, "loaded", language.tag + ": verified package");
    const result = analyzeLanguageSemanticContext({
      languageTag: language.tag,
      startUtf16: 0,
      text: "q x q",
      entries: loaded.entries
    });
    assert.equal(result.status, "complete", language.tag + ": runtime result");
    assert.equal(result.coverage.resolvedCount, 1, language.tag + ": resolved synthetic contract case");
    assert.equal(result.occurrences[0].selectedSenseId, "sample-sense", language.tag + ": selected synthetic sense");
  }
});

test("longer semantic surface wins overlapping occurrences without duplicate spans", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:short",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "short-bank",
      senseLabel: "bank",
      semanticDomain: "finance",
      contextCues: ["cash"],
      counterCues: [],
      minimumEvidenceHits: 1
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank-account:long",
      variantTag: "en",
      surfaceForm: "bank account",
      senseId: "bank-account",
      senseLabel: "bank account",
      semanticDomain: "finance",
      contextCues: ["cash"],
      counterCues: [],
      minimumEvidenceHits: 1
    }
  ];
  const { loaded } = await loadEnglishBankEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara checked the bank account after depositing cash.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.coverage.occurrenceCount, 1);
  assert.equal(result.occurrences[0].surfaceForm, "bank account");
  assert.equal(text.slice(result.occurrences[0].startUtf16, result.occurrences[0].endUtf16), "bank account");
});


test("distant contextual evidence cannot resolve a sense outside the configured cue window", async () => {
  const rows = BANK_ROWS.map(row => ({ ...row, maxCueDistanceUtf16: 8 }));
  const { loaded } = await loadEnglishBankEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara stood by the bank. Much later, a cash register rang in another room.";
  const result = analyzeLanguageSemanticContext({ languageTag: "en", startUtf16: 0, text, entries: loaded.entries });
  assert.equal(result.status, "partial");
  assert.equal(result.occurrences[0].decision, "abstained");
  assert.equal(result.occurrences[0].selectedSenseId, null);
  assert.equal(result.occurrences[0].candidates.find(item => item.senseId === "financial-institution").positiveCueHits, 0);
});

test("context package rejects an invalid cue-distance window", async () => {
  const resource = makePackage("en", [{ ...BANK_ROWS[0], maxCueDistanceUtf16: 0 }]);
  const loaded = await loadApprovedLanguageSemanticContextFromPackage({
    languageTag: "en", manifest: resource.manifest,
    assets: [{ resourceId: resource.resourceId, bytes: resource.bytes }]
  });
  assert.equal(loaded.status, "rejected");
  assert.equal(loaded.error.code, "semantic-context-entry-invalid");
});


test("contextual sense resolution abstains when the configured score margin is not met", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:financial-margin",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "financial-institution",
      senseLabel: "financial institution",
      semanticDomain: "finance",
      contextCues: ["cash", "deposit"],
      counterCues: ["river"],
      minimumEvidenceHits: 1,
      minimumScoreMargin: 3
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:river-margin",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "river-edge",
      senseLabel: "land beside a river",
      semanticDomain: "geography",
      contextCues: ["river"],
      counterCues: ["cash", "deposit"],
      minimumEvidenceHits: 1,
      minimumScoreMargin: 1
    }
  ];
  const { loaded } = await loadEnglishBankEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara made a deposit of cash beside the river bank.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.ambiguousCount, 1);
  assert.equal(result.occurrences[0].decision, "ambiguous");
  assert.equal(result.occurrences[0].selectedSenseId, null);
  assert.equal(
    result.occurrences[0].reason,
    "competing-senses-do-not-meet-required-score-margin"
  );
  assert.equal(result.occurrences[0].candidates[0].minimumScoreMargin, 3);
});

test("contextual sense resolves when its evidence lead clears the configured score margin", async () => {
  const rows = [
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:financial-margin-clear",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "financial-institution",
      senseLabel: "financial institution",
      semanticDomain: "finance",
      contextCues: ["cash", "deposit", "account"],
      counterCues: ["river"],
      minimumEvidenceHits: 2,
      minimumScoreMargin: 3
    },
    {
      schemaVersion: "1.1.0",
      entryId: "en:bank:river-margin-clear",
      variantTag: "en",
      surfaceForm: "bank",
      senseId: "river-edge",
      senseLabel: "land beside a river",
      semanticDomain: "geography",
      contextCues: ["river"],
      counterCues: ["cash", "deposit", "account"],
      minimumEvidenceHits: 1,
      minimumScoreMargin: 1
    }
  ];
  const { loaded } = await loadEnglishBankEntries(rows);
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const text = "Mara deposited cash into the account at a bank.";
  const result = analyzeLanguageSemanticContext({
    languageTag: "en", startUtf16: 0, text, entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.occurrences[0].decision, "resolved");
  assert.equal(result.occurrences[0].selectedSenseId, "financial-institution");
});

test("semantic sense may use cues in the same explicit block while keeping the target sentence span", async () => {
  const { loaded } = await loadEnglishBankEntries();
  assert.equal(loaded.status, "loaded", loaded.error?.message);
  const contextText = "Earlier, Mara deposited cash before leaving. Mara returned to the bank.";
  const contextStartUtf16 = 700;
  const text = "Mara returned to the bank.";
  const localTarget = contextText.lastIndexOf(text);
  const startUtf16 = contextStartUtf16 + localTarget;
  const result = analyzeLanguageSemanticContext({
    languageTag: "en",
    startUtf16,
    text,
    contextText,
    contextStartUtf16,
    entries: loaded.entries
  });
  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.contextWindow.scope, "provided-context-window");
  assert.equal(result.contextWindow.startUtf16, contextStartUtf16);
  assert.equal(result.contextWindow.endUtf16, contextStartUtf16 + contextText.length);
  assert.equal(result.source.startUtf16, startUtf16);
  assert.equal(result.source.endUtf16, startUtf16 + text.length);
  assert.equal(result.occurrences.length, 1);
  const occurrence = result.occurrences[0];
  assert.equal(occurrence.decision, "resolved");
  assert.equal(occurrence.selectedSenseId, "financial-institution");
  assert.equal(text.slice(occurrence.startUtf16 - startUtf16, occurrence.endUtf16 - startUtf16), "bank");
  const cash = occurrence.candidates.find(candidate => candidate.senseId === "financial-institution")
    .positiveEvidence.find(evidence => evidence.cue === "cash");
  assert.ok(cash);
  assert.equal(contextText.slice(cash.startUtf16 - contextStartUtf16, cash.endUtf16 - contextStartUtf16), "cash");
});

test("semantic context window must contain the exact target sentence at its declared offset", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const result = analyzeLanguageSemanticContext({
    languageTag: "en",
    startUtf16: 10,
    text: "Mara went to the bank.",
    contextText: "This paragraph does not contain that sentence.",
    contextStartUtf16: 0,
    entries: loaded.entries
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "semantic-context-window-does-not-contain-target");
});

test("document runtime supplies same-paragraph context to each target sentence without widening its source span", async () => {
  const { loaded } = await loadEnglishBankEntries();
  const text = "Earlier, Mara deposited cash. Mara returned to the bank.";
  const result = processLanguageDocument({
    projectId: "semantic-paragraph-context",
    documentId: "english-bank-paragraph",
    revision: 1,
    fileName: "chapter.txt",
    bytes: new TextEncoder().encode(text),
    languageTag: "en",
    approvedSemanticContextEntries: loaded.entries
  });
  assert.notEqual(result.status, "rejected", result.error?.message);
  assert.equal(result.semanticContextProfiles.length, 2);
  const targetProfile = result.semanticContextProfiles.find(item => item.analysis.occurrences.length === 1);
  assert.ok(targetProfile);
  const analysis = targetProfile.analysis;
  assert.equal(analysis.contextWindow.scope, "provided-context-window");
  assert.equal(analysis.contextWindow.startUtf16, 0);
  assert.equal(analysis.contextWindow.endUtf16, text.length);
  assert.equal(analysis.status, "complete");
  const occurrence = analysis.occurrences[0];
  assert.equal(occurrence.selectedSenseId, "financial-institution");
  assert.equal(occurrence.surfaceForm, "bank");
  assert.ok(occurrence.candidates[0].positiveEvidence.some(item =>
    item.cue === "cash" && item.startUtf16 < occurrence.startUtf16
  ));
  assert.equal(text.slice(occurrence.startUtf16, occurrence.endUtf16), "bank");
});