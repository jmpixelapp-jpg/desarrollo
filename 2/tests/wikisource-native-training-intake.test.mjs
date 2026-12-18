import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { admitNativeWikisourceTrainingRecords, screenWikisourceTrainingText } from "../scripts/wikisource-native-training-intake.mjs";
import { validateRightsReview } from "../scripts/prepare-wikisource-training-corpus.mjs";

const hash = value => createHash("sha256").update(value, "utf8").digest("hex");
const text = "A sufficiently long public-domain transcription for deterministic native intake testing. ".repeat(3);
const spec = {
  baseLanguage: "en", languageTag: "en", sourceEdition: "en", pageTitle: "Example_Work",
  title: "Example", creator: "Author", workLicense: "public-domain",
  workLicenseEvidenceUrl: "https://example.org/rights",
  expectedPageId: 17, expectedRevisionId: 29, expectedTranscriptionLicenseId: "cc-by-sa-4.0",
  rightsReview: {
    status: "approved", reviewMethod: "assistant-ai-evidence-review", jurisdiction: "Brazil",
    reviewerReference: "assistant-ai", reviewedAt: "2026-12-08",
    evidenceUrl: "https://example.org/evidence",
    evidenceReference: "Evidence reviewed for this exact work and transcription. ".repeat(3),
    confidence: "high", reviewBasis: "Evidence basis. ".repeat(10)
  }
};
const manifest = {
  schemaVersion: "1.0.0", datasetId: "wikimedia-wikisource", datasetVersion: "test-snapshot-2026",
  reviewPolicy: "assistant-ai-evidence-review",
  reviewAssurance: "assistant-ai-reviewed-not-human-or-legal-certification",
  pages: [spec]
};
const row = () => ({
  schemaVersion: "1.0.0", documentId: "ws-en-17-29",
  datasetId: "wikimedia-wikisource", datasetVersion: manifest.datasetVersion,
  baseLanguage: "en", languageTag: "en", languageTagWasExplicit: true,
  textType: "document", sourceUrl: "https://en.wikisource.org/wiki/Example_Work",
  license: "cc-by-sa-4.0", text, textSha256: hash(text),
  speakerMetadataIncluded: false, audioIncluded: false,
  wikisource: {
    pageId: 17, revisionId: 29, canonicalTitle: "Example Work", sourceEdition: "en",
    workLicense: "public-domain", workLicenseEvidenceUrl: spec.workLicenseEvidenceUrl,
    transcriptionLicense: "cc-by-sa-4.0",
    transcriptionLicenseEvidenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    rightsReview: validateRightsReview(spec.rightsReview, 1),
    reviewedSourcePin: {
      expectedPageId: 17, expectedRevisionId: 29,
      expectedTranscriptionLicenseId: "cc-by-sa-4.0", status: "exact-match"
    }
  }
});

test("admits exact pinned Wikisource rows as native train-only DATA-30 documents", () => {
  const result = admitNativeWikisourceTrainingRecords([row()], manifest);
  assert.equal(result.documents.length, 1);
  assert.equal(result.documents[0].sourceId, "wikimedia-wikisource");
  assert.equal(result.documents[0].split, "train");
  assert.equal(result.documents[0].sourceVersion, manifest.datasetVersion);
  assert.equal(result.documents[0].sourceLicense, "cc-by-sa-4.0");
  assert.equal(result.documents[0].sourceRecordId, "en:17:29");
  assert.equal(result.documents[0].sourceSha256, hash(text));
  assert.equal(result.metadata.admittedDocuments, 1);
  assert.deepEqual(result.metadata.textQualityStatusByAdmittedDocument, { "not-recorded": 1 });
  assert.deepEqual(result.metadata.automatedTextScreening.byLanguage.en, { screened: 1, passedScreen: 1, admitted: 1, rejected: 0 });
  assert.equal(result.metadata.automatedTextScreening.assurance,
    "automated-script-and-text-integrity-screen-not-human-proofreading");
  assert.equal(result.metadata.rightsReviewAssurance,
    "assistant-ai-reviewed-not-human-or-legal-certification");
});

test("automated Wikisource text screen checks Unicode integrity and language script without claiming proofreading", () => {
  const english = screenWikisourceTrainingText(text, "en");
  assert.equal(english.accepted, true);
  assert.equal(english.status, "automated-screened-unproofread");
  assert.equal(english.version, "data30-wikisource-text-screen-v1");
  const arabicTaggedLatin = screenWikisourceTrainingText(
    "This is Latin script text repeated many times for the automated language script screening. ".repeat(4),
    "ar"
  );
  assert.equal(arabicTaggedLatin.accepted, false);
  assert.ok(arabicTaggedLatin.reasons.includes("expected-script-ratio-below-threshold"));
  const replacement = screenWikisourceTrainingText(
    ("Valid transcription letters ".repeat(8)) + "\uFFFD",
    "en"
  );
  assert.ok(replacement.reasons.includes("unicode-replacement-character"));
  const scriptSamples = {
    zh: "汉字中文文章内容", ja: "日本語の文章とかな", ko: "한국어 문장과 내용",
    ru: "Русский текст и предложения", uk: "Український текст і речення",
    ar: "النص العربي والجمل", ur: "اردو متن اور جملے", fa: "متن فارسی و جمله‌ها",
    hi: "हिन्दी भाषा और वाक्य", bn: "বাংলা ভাষা ও বাক্য", el: "Ελληνικό κείμενο και προτάσεις",
    he: "טקסט עברי ומשפטים", th: "ข้อความภาษาไทยและประโยค", ta: "தமிழ் உரையும் வாக்கியங்களும்"
  };
  for (const [language, sample] of Object.entries(scriptSamples)) {
    const screened = screenWikisourceTrainingText((sample + " ").repeat(20), language);
    assert.equal(screened.accepted, true, language);
    assert.ok(screened.expectedScriptRatio >= 0.30, language);
  }
  // Ensure all Latin-script DATA-30 languages reject text in an unrelated script.
  const latinLanguages = ["en", "es", "fr", "de", "pt", "it", "nl", "tr", "pl", "sv", "id", "vi", "ro", "cs", "da", "no"];
  const validLatin = ("A sufficiently long Latin-script passage for language screening. ").repeat(5);
  const wrongCyrillic = ("Русский текст для проверки ошибочной языковой метки. ").repeat(5);
  for (const language of latinLanguages) {
    const accepted = screenWikisourceTrainingText(validLatin, language);
    assert.equal(accepted.accepted, true, language);
    assert.ok(accepted.expectedScriptRatio >= 0.30, language);
    const rejected = screenWikisourceTrainingText(wrongCyrillic, language);
    assert.equal(rejected.accepted, false, language);
    assert.ok(rejected.reasons.includes("expected-script-ratio-below-threshold"), language);
  }
});

test("rejects page/revision mismatches and tampered text hashes", () => {
  const badPin = row(); badPin.wikisource.revisionId = 30;
  assert.throws(() => admitNativeWikisourceTrainingRecords([badPin], manifest), /no está pinneada/u);
  const badHash = row(); badHash.textSha256 = "0".repeat(64);
  assert.throws(() => admitNativeWikisourceTrainingRecords([badHash], manifest), /SHA-256/u);
});

test("rejects unreviewed rights, wrong transcription licenses, and missing pages", () => {
  const badRights = row(); badRights.wikisource.rightsReview = { status: "approved" };
  assert.throws(() => admitNativeWikisourceTrainingRecords([badRights], manifest), /difiere del manifiesto/u);
  const badLicense = row(); badLicense.license = "unknown";
  assert.throws(() => admitNativeWikisourceTrainingRecords([badLicense], manifest), /licencia/u);
  assert.throws(() => admitNativeWikisourceTrainingRecords([], manifest), /no coincide con el manifiesto/u);
});

test("rejects a reviewed regional tag that is not in the DATA-30 target registry", () => {
  const variantReview = {
    languageTag: "en-US", status: "approved",
    reviewMethod: "assistant-ai-evidence-review", reviewerReference: "assistant-ai",
    reviewedAt: "2026-12-15", evidenceUrl: "https://example.org/en-us-evidence"
  };
  const regionalSpec = { ...spec, languageTag: "en-US", variantReview };
  const regionalManifest = { ...manifest, pages: [regionalSpec] };
  const regionalRow = row();
  regionalRow.languageTag = "en-US";
  regionalRow.wikisource.variantReview = variantReview;
  assert.throws(
    () => admitNativeWikisourceTrainingRecords([regionalRow], regionalManifest, {
      targetTagsByLanguage: { en: ["en-GB"] }
    }),
    /tag fuera del catálogo DATA-30/u
  );
});

test("deduplicates identical text while retaining a truthful admitted count", () => {
  const duplicate = row(); duplicate.documentId = "ws-en-17-29-copy";
  const secondSpec = { ...spec, pageTitle: "Example_Work_Copy", expectedPageId: 18, expectedRevisionId: 30 };
  const secondManifest = { ...manifest, pages: [spec, secondSpec] };
  const second = row();
  second.documentId = "ws-en-18-30";
  second.wikisource.pageId = 18; second.wikisource.revisionId = 30;
  second.wikisource.canonicalTitle = "Example Work Copy";
  second.wikisource.reviewedSourcePin.expectedPageId = 18;
  second.wikisource.reviewedSourcePin.expectedRevisionId = 30;
  second.sourceUrl = "https://en.wikisource.org/wiki/Example_Work_Copy";
  const result = admitNativeWikisourceTrainingRecords([duplicate, second], secondManifest);
  assert.equal(result.metadata.preparedDocuments, 2);
  assert.equal(result.metadata.admittedDocuments, 1);
  assert.equal(result.metadata.duplicateTextRejected, 1);
  assert.deepEqual(result.metadata.automatedTextScreening.byLanguage.en,
    { screened: 2, passedScreen: 2, admitted: 1, rejected: 0 });
});

test("excludes explicitly unproofread transcriptions by default and records the exclusion", () => {
  const reviewedSpec = { ...spec, sourceTextQualityStatus: "unproofread-transcription" };
  const reviewedManifest = { ...manifest, pages: [reviewedSpec] };
  const result = admitNativeWikisourceTrainingRecords([row()], reviewedManifest);
  assert.equal(result.documents.length, 0);
  assert.equal(result.metadata.admittedDocuments, 0);
  assert.deepEqual(result.metadata.textQualityStatusByAdmittedDocument, {});
  assert.deepEqual(result.metadata.excludedByTextQualityStatus, { "unproofread-transcription": 1 });
  assert.deepEqual(result.metadata.excludedTextQualityStatuses, ["unproofread-transcription"]);
});

test("allows an explicitly opted-in unproofread status while preserving its quality label", () => {
  const reviewedSpec = { ...spec, sourceTextQualityStatus: "unproofread-transcription" };
  const reviewedManifest = { ...manifest, pages: [reviewedSpec] };
  const result = admitNativeWikisourceTrainingRecords([row()], reviewedManifest, {
    excludedTextQualityStatuses: []
  });
  assert.equal(result.documents.length, 1);
  assert.deepEqual(result.metadata.textQualityStatusByAdmittedDocument, {
    "unproofread-transcription": 1
  });
  assert.deepEqual(result.metadata.excludedByTextQualityStatus, {});
});

test("fails closed on an unknown text-quality status until explicitly classified", () => {
  const reviewedSpec = { ...spec, sourceTextQualityStatus: "unreviewed-but-unrecognized" };
  const reviewedManifest = { ...manifest, pages: [reviewedSpec] };
  assert.throws(
    () => admitNativeWikisourceTrainingRecords([row()], reviewedManifest),
    /estado de calidad de texto desconocido o no autorizado/u
  );
  const explicitlyClassified = admitNativeWikisourceTrainingRecords([row()], reviewedManifest, {
    allowedTextQualityStatuses: ["not-recorded", "unproofread-transcription", "unreviewed-but-unrecognized"],
    excludedTextQualityStatuses: []
  });
  assert.equal(explicitlyClassified.documents.length, 1);
  assert.deepEqual(explicitlyClassified.metadata.textQualityStatusByAdmittedDocument, {
    "unreviewed-but-unrecognized": 1
  });
});

test("rejects decomposed Unicode text before train-only admission", () => {
  const decomposed = "Cafe\u0301 transcription with decomposed accents. ".repeat(5);
  const invalid = row();
  invalid.text = decomposed;
  invalid.textSha256 = hash(decomposed);
  assert.throws(
    () => admitNativeWikisourceTrainingRecords([invalid], manifest),
    /NFC/u
  );
});

test("rejects malformed or contradictory text-quality policy configuration", () => {
  assert.throws(
    () => admitNativeWikisourceTrainingRecords([row()], manifest, {
      allowedTextQualityStatuses: ["not-recorded", ""]
    }),
    /lista única de estados no vacíos/u
  );
  assert.throws(
    () => admitNativeWikisourceTrainingRecords([row()], manifest, {
      allowedTextQualityStatuses: ["not-recorded", "not-recorded"]
    }),
    /lista única de estados no vacíos/u
  );
  assert.throws(
    () => admitNativeWikisourceTrainingRecords([row()], manifest, {
      excludedTextQualityStatuses: ["unclassified"]
    }),
    /debe ser un subconjunto/u
  );
  assert.throws(
    () => admitNativeWikisourceTrainingRecords([row()], manifest, {
      excludedTextQualityStatuses: ["not-recorded", "not-recorded"]
    }),
    /debe ser un subconjunto/u
  );
});
