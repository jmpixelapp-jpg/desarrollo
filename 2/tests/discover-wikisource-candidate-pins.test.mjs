import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  buildWikisourceBareMetadataUrl,
  discoverWikisourceCandidatePins,
  normalizeCreativeCommonsLicenseId,
  parseWikisourceCandidateMetadata,
  validateCandidateCatalog
} from "../scripts/discover-wikisource-candidate-pins.mjs";

const candidate = {
  candidateId: "cs-babicka-chapter-one",
  workId: "cs-babicka-1924",
  baseLanguage: "cs",
  languageTag: "cs",
  sourceEdition: "cs",
  pageTitle: "Babička/I",
  workTitle: "Babička",
  creator: "Božena Němcová",
  publicationYear: 1924,
  authorDeathYear: 1862,
  sourceWorkEvidenceUrl: "https://cs.wikisource.org/wiki/Babi%C4%8Dka",
  authorEvidenceUrl: "https://example.org/author",
  rightsEvidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
  chapterOrder: 1,
  reviewStatus: "candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review"
};

const catalog = {
  schemaVersion: "1.0.0",
  registryId: "DATA-148-WIKISOURCE-MULTILINGUAL-CANDIDATE-DISCOVERY",
  purpose: "Discover exact public MediaWiki page and revision pins only; this catalog does not authorize acquisition or training.",
  jurisdictionForRightsReview: "Brazil",
  expectedTranscriptionLicenseId: "CC-BY-SA-4.0",
  candidates: [candidate]
};

function bare(overrides = {}) {
  return {
    id: 123,
    title: "Babička/I",
    latest: { id: 456, timestamp: "2024-04-14T12:37:00Z" },
    content_model: "wikitext",
    license: {
      url: "https://creativecommons.org/licenses/by-sa/4.0/",
      title: "Creative Commons Attribution-ShareAlike 4.0"
    },
    ...overrides
  };
}

test("the committed discovery queue contains only pending candidates, never approved intake works", async () => {
  const source = await readFile(new URL("../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json", import.meta.url), "utf8");
  const committed = JSON.parse(source);
  assert.ok(Array.isArray(committed.candidates));
  assert.ok(committed.candidates.length > 0);
  assert.equal(committed.candidates.some(item => String(item.reviewStatus ?? "").startsWith("approved")), false);
  assert.equal(committed.candidates.some(item => ["tr-ask-i-memnu-1900", "id-azab-sengsara-1920", "ar-hayy-ibn-yaqzan-medieval"].includes(item.candidateId)), false);
});

test("DATA-218 promotes Bengali; DATA-30 holds the short Tamil text, replaces it with a longer pinned poem, adds Hebrew and retains Arabic/Spanish decisions", async () => {
  const catalog = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  const chapterNames = ["প্রথম","দ্বিতীয়","তৃতীয়","চতুর্থ","পঞ্চম","ষষ্ঠ","সপ্তম","অষ্টম","নবম","দশম"];
  const chapterIds = ["one","two","three","four","five","six","seven","eight","nine","ten"];
  const pageIds = [14822,14915,14916,14825,14917,14918,14919,14920,14921,14823];
  const revisionIds = [1924207,1924204,1924202,1924201,1924206,1924208,1924209,1924200,1924205,1924203];
  for (let index = 0; index < chapterNames.length; index += 1) {
    const candidateId = "bn-borodidi-1922-chapter-" + chapterIds[index];
    assert.equal(catalog.candidates.some(candidate => candidate.candidateId === candidateId), false);
    const pageTitle = "বড়দিদি (শরৎচন্দ্র চট্টোপাধ্যায়)/" + chapterNames[index] + " পরিচ্ছেদ";
    const matches = manifest.pages.filter(page => page.baseLanguage === "bn" && page.pageTitle === pageTitle);
    assert.equal(matches.length, 1);
    assert.equal(matches[0].expectedPageId, pageIds[index]);
    assert.equal(matches[0].expectedRevisionId, revisionIds[index]);
    assert.equal(matches[0].expectedTranscriptionLicenseId, "cc-by-sa-4.0");
    assert.equal(matches[0].rightsReview.status, "approved");
  }
  const oldTamilHold = catalog.qualityHolds.find(candidate => candidate.candidateId === "ta-puthiya-aathichudi-1946");
  assert.ok(oldTamilHold);
  assert.equal(oldTamilHold.holdDecision, "hold-insufficient-useful-text");
  assert.equal(oldTamilHold.evidenceRunId, 49234708249);
  assert.equal(oldTamilHold.trainingAuthorized, false);
  const tamilPages = manifest.pages.filter(page => page.baseLanguage === "ta" && page.pageTitle === "மகாகவி பாரதியார்/பட்டினி உபதேசம்");
  assert.equal(tamilPages.length, 1);
  assert.equal(tamilPages[0].expectedPageId, 538361);
  assert.equal(tamilPages[0].expectedRevisionId, 1641350);
  assert.equal(tamilPages[0].expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(tamilPages[0].rightsReview.status, "approved");
  assert.equal(tamilPages[0].rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.match(tamilPages[0].rightsReview.reviewBasis, /462 codepoints/u);
  assert.match(tamilPages[0].rightsReview.reviewBasis, /1 January 1992/u);
  assert.match(tamilPages[0].rightsReview.reviewBasis, /excluding separately authored anthology introductions/u);

  const hebrew = manifest.pages.filter(page => page.baseLanguage === "he" && page.pageTitle === "אל הציפור (ביאליק)");
  assert.equal(hebrew.length, 1);
  assert.equal(hebrew[0].expectedPageId, 3736);
  assert.equal(hebrew[0].expectedRevisionId, 2708764);
  assert.equal(hebrew[0].expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(hebrew[0].sourceTextQualityStatus, "unproofread-transcription");
  assert.equal(hebrew[0].sourceTextValidationStatus, "pending-acquisition-validation");
  assert.equal(hebrew[0].rightsReview.status, "approved");
  assert.equal(catalog.candidates.length, 4);
  const expectedPendingCandidates = [
    "ar-bukhala-1905",
    "id-allah-jang-palsoe-1919-p7",
    "ro-o-faclie-de-paste-caragiale",
    "da-billedbog-uden-billeder-1840-p1"
  ];
  for (const candidateId of expectedPendingCandidates) {
    const candidate = catalog.candidates.find(item => item.candidateId === candidateId);
    assert.ok(candidate, candidateId);
    assert.equal(candidate.reviewStatus, "candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review");
  }
  assert.equal(catalog.candidates.find(item => item.candidateId === "id-allah-jang-palsoe-1919-p7").trainingDecision,
    "hold-historical-language-and-page-license-review");
  assert.equal(catalog.candidates.find(item => item.candidateId === "ro-o-faclie-de-paste-caragiale").trainingDecision,
    "hold-bibliographic-date-and-page-license-review");
  assert.equal(catalog.candidates.find(item => item.candidateId === "da-billedbog-uden-billeder-1840-p1").trainingDecision,
    "hold-page-license-and-exact-revision-review");
  assert.ok(catalog.excludedCandidates.some(candidate =>
    candidate.candidateId === "es-don-quixote-1608" &&
    candidate.exclusionReason === "exclude-duplicate-underlying-work"
  ));
});

test("builds a constrained bare metadata URL without downloading source text", () => {
  assert.equal(
    buildWikisourceBareMetadataUrl(candidate),
    "https://cs.wikisource.org/w/rest.php/v1/page/Babi%C4%8Dka%2FI/bare"
  );
});

test("normalizes the Wikisource CC BY-SA 4.0 transcription license", () => {
  assert.equal(normalizeCreativeCommonsLicenseId("https://creativecommons.org/licenses/by-sa/4.0/"), "CC-BY-SA-4.0");
});

test("extracts exact page/revision pins and keeps the candidate pending AI rights review", () => {
  const result = parseWikisourceCandidateMetadata(candidate, bare());
  assert.equal(result.pageId, 123);
  assert.equal(result.revisionId, 456);
  assert.equal(result.actualTranscriptionLicenseId, "CC-BY-SA-4.0");
  assert.equal(result.status, "metadata-discovered-awaiting-ai-rights-review");
  assert.equal(result.reviewStatus, "candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review");
  assert.equal("text" in result, false);
});

test("flags an unexpected transcription license instead of approving it", () => {
  const result = parseWikisourceCandidateMetadata(candidate, bare({
    license: { url: "https://creativecommons.org/licenses/by/4.0/", title: "CC BY 4.0" }
  }));
  assert.equal(result.licenseMatches, false);
  assert.equal(result.status, "license-mismatch-review-required");
});

test("uses manually reviewed page-specific DC rights instead of mistaking the wiki-wide default for the page license", () => {
  const italian = {
    ...candidate,
    candidateId: "it-promessi-sposi",
    workId: "it-promessi-sposi",
    baseLanguage: "it",
    languageTag: "it",
    sourceEdition: "it",
    pageTitle: "I promessi sposi (1840)",
    expectedTranscriptionLicenseId: "CC-BY-SA-3.0",
    declaredTranscriptionLicenseId: "CC-BY-SA-3.0",
    licenseEvidenceUrl: "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)"
  };
  const result = parseWikisourceCandidateMetadata(italian, bare({ title: "I promessi sposi (1840)" }));
  assert.equal(result.actualTranscriptionLicenseId, "CC-BY-SA-3.0");
  assert.equal(result.siteDefaultTranscriptionLicenseId, "CC-BY-SA-4.0");
  assert.equal(result.licenseEvidenceKind, "page-specific-dc-rights-manually-reviewed");
  assert.equal(result.licenseMatches, true);
  assert.equal(result.status, "metadata-discovered-awaiting-ai-rights-review");
});

test("pending discovery queue does not repeat pages already admitted to the approved manifest", async () => {
  const catalog = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  for (const candidate of catalog.candidates) {
    assert.equal(
      manifest.pages.some(page => page.sourceEdition === candidate.sourceEdition && page.pageTitle === candidate.pageTitle),
      false,
      candidate.candidateId
    );
  }
  assert.ok(catalog.candidates.length > 0);
  assert.equal(catalog.candidates.every(candidate => !String(candidate.reviewStatus ?? "").startsWith("approved")), true);
});

test("rejects metadata without an exact revision pin", () => {
  assert.throws(
    () => parseWikisourceCandidateMetadata(candidate, bare({ latest: { timestamp: "2024-04-14T12:37:00Z" } })),
    /revisionId ausente/u
  );
});

test("rejects a candidate whose edition could escape the Wikisource host allowlist", () => {
  assert.throws(
    () => validateCandidateCatalog({ ...catalog, candidates: [{ ...candidate, sourceEdition: "evil.com" }] }),
    /código corto de edición Wikisource/u
  );
});

test("discovers multiple candidates with an injected metadata fetcher and never returns source text", () => {
  const second = { ...candidate, candidateId: "uk-mykola-dzherya-chapter-one", workId: "uk-mykola-dzherya-1926", baseLanguage: "uk", languageTag: "uk", sourceEdition: "uk", pageTitle: "Микола Джеря (1926)/I" };
  const report = discoverWikisourceCandidatePins({
    catalog: { ...catalog, candidates: [candidate, second] },
    curlImpl: url => url.includes("cs.wikisource.org")
      ? JSON.stringify(bare())
      : JSON.stringify(bare({ id: 789, title: "Микола Джеря (1926)/I", latest: { id: 987, timestamp: "2024-10-29T17:21:00Z" } }))
  });
  assert.equal(report.candidateCount, 2);
  assert.equal(report.languageCount, 2);
  assert.equal(report.sourceTextDownloaded, false);
  assert.equal(report.trainingAuthorized, false);
  assert.equal(report.candidates[1].pageId, 789);
  assert.equal(JSON.stringify(report).includes('"text"'), false);
});

test("rejects duplicate candidate ids and duplicate resolved pages", () => {
  assert.throws(
    () => validateCandidateCatalog({ ...catalog, candidates: [candidate, candidate] }),
    /candidateId inválido o duplicado/u
  );
  assert.throws(
    () => discoverWikisourceCandidatePins({
      catalog: { ...catalog, candidates: [candidate, { ...candidate, candidateId: "cs-babicka-chapter-two", pageTitle: "Babička/II" }] },
      curlImpl: url => JSON.stringify(bare({ title: url.endsWith("/Babi%C4%8Dka%2FII/bare") ? "Babička/II" : "Babička/I" }))
    }),
    /misma página/u
  );
});

test("keeps the promoted Hebrew Bialik page in reviewed intake and out of the pending discovery queue", async () => {
  const catalog = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json", import.meta.url), "utf8"));
  const manifest = JSON.parse(await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8"));
  assert.equal(catalog.candidates.some(candidate => candidate.candidateId === "he-bialik-al-hatzipor-1892"), false);
  const matches = manifest.pages.filter(page => page.baseLanguage === "he" && page.pageTitle === "אל הציפור (ביאליק)");
  assert.equal(matches.length, 1);
  const page = matches[0];
  assert.equal(page.expectedPageId, 3736);
  assert.equal(page.expectedRevisionId, 2708764);
  assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(page.sourceTextQualityStatus, "unproofread-transcription");
  assert.equal(page.sourceTextValidationStatus, "pending-acquisition-validation");
  assert.equal(page.rightsReview.status, "approved");
  assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
  assert.equal(catalog.candidates.length, 1);
  assert.equal(catalog.candidates[0].candidateId, "ar-bukhala-1905");
  assert.ok(catalog.excludedCandidates.some(candidate =>
    candidate.candidateId === "es-don-quixote-1608" &&
    candidate.exclusionReason === "exclude-duplicate-underlying-work"
  ));
});
