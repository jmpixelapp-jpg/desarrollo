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

test("keeps admitted Bengali chapters out of the pending queue while retaining the Tamil candidate", async () => {
  const catalogSource = await readFile(new URL("../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json", import.meta.url), "utf8");
  const manifestSource = await readFile(new URL("../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json", import.meta.url), "utf8");
  const committed = JSON.parse(catalogSource);
  const manifest = JSON.parse(manifestSource);
  assert.equal(committed.candidates.some(candidate => candidate.workId === "bn-borodidi-1922"), false);

  const chapterNames = ["প্রথম","দ্বিতীয়","তৃতীয়","চতুর্থ","পঞ্চম","ষষ্ঠ","সপ্তম","অষ্টম","নবম","দশম"];
  const chapters = manifest.pages.filter(page =>
    page.sourceEdition === "bn" &&
    page.creator === "শরৎচন্দ্র চট্টোপাধ্যায়" &&
    page.pageTitle.startsWith("বড়দিদি (শরৎচন্দ্র চট্টোপাধ্যায়)/"))
    .sort((left, right) =>
      chapterNames.findIndex(ordinal => left.pageTitle.endsWith("/" + ordinal + " পরিচ্ছেদ")) -
      chapterNames.findIndex(ordinal => right.pageTitle.endsWith("/" + ordinal + " পরিচ্ছেদ")));
  assert.equal(chapters.length, 10);
  for (let index = 0; index < chapterNames.length; index += 1) {
    const page = chapters[index];
    assert.equal(page.pageTitle, "বড়দিদি (শরৎচন্দ্র চট্টোপাধ্যায়)/" + chapterNames[index] + " পরিচ্ছেদ");
    assert.ok(Number.isSafeInteger(page.expectedPageId) && page.expectedPageId > 0);
    assert.ok(Number.isSafeInteger(page.expectedRevisionId) && page.expectedRevisionId > 0);
    assert.equal(page.workLicense, "public-domain");
    assert.equal(page.expectedTranscriptionLicenseId, "cc-by-sa-4.0");
    assert.equal(page.rightsReview.status, "approved");
    assert.equal(page.rightsReview.reviewMethod, "assistant-ai-evidence-review");
    assert.equal(page.rightsReview.jurisdiction, "Brazil");
  }

  const tamil = committed.candidates.filter(candidate => candidate.candidateId === "ta-puthiya-aathichudi-1946");
  assert.equal(tamil.length, 1);
  assert.equal(tamil[0].baseLanguage, "ta");
  assert.equal(tamil[0].languageTag, "ta");
  assert.equal(tamil[0].pageTitle, "புதிய ஆத்திச்சூடி");
  assert.equal(tamil[0].reviewStatus, "candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review");
  assert.equal(tamil[0].trainingDecision, "hold-until-exact-page-metadata-and-transcription-license-confirmed");
  assert.match(tamil[0].sourceWorkEvidenceUrl, /^https:\/\//u);
  assert.match(tamil[0].rightsEvidenceUrl, /^https:\/\//u);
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

test("queues the corrected Hebrew Bialik title for fresh exact pins without approving acquisition", async () => {
  const source = await readFile(new URL("../data/source-corpus-intake/wikisource-multilingual-candidate-catalog-2026-12-08.json", import.meta.url), "utf8");
  const committed = JSON.parse(source);
  const matches = committed.candidates.filter(candidate => candidate.candidateId === "he-bialik-al-hatzipor-1892");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].baseLanguage, "he");
  assert.equal(matches[0].pageTitle, "אל הציפור (ביאליק)");
  assert.equal(matches[0].reviewStatus, "candidate-awaiting-pinned-page-metadata-and-final-ai-rights-review");
  assert.equal(matches[0].trainingDecision, "hold-until-exact-page-metadata-and-transcription-license-confirmed");
  assert.match(matches[0].sourceWorkEvidenceUrl, /^https:\/\//u);
});
