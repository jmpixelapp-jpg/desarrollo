import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const ledger = JSON.parse(await readFile(
  new URL("../data/development-corpus/uncovered-language-source-evidence-ledger.json", import.meta.url),
  "utf8"
));

test("DATA-192 records source leads for the three uncovered base languages without changing coverage", () => {
  assert.equal(ledger.ledgerId, "AREA2-DATA192-UNCOVERED-LANGUAGE-SOURCE-EVIDENCE");
  assert.deepEqual(ledger.upstreamGap.missingBaseLanguages, ["id", "ro", "da"]);
  assert.equal(ledger.ledgerSummary.targetLanguagesReviewed, 3);
  assert.equal(ledger.ledgerSummary.datasetAndWorkRecords, 5);
  assert.equal(ledger.ledgerSummary.languagesWithCandidateLeads, 3);
  assert.equal(ledger.ledgerSummary.approvedSources, 0);
  assert.equal(ledger.ledgerSummary.acquiredTexts, 0);
  assert.deepEqual(ledger.ledgerSummary.coverageChange, { baseLanguages: 0, targetTags: 0 });
  assert.deepEqual(ledger.ledgerSummary.currentApprovedCoverage, {
    baseLanguages: 5,
    targetBaseLanguages: 30,
    tags: 5,
    targetTags: 97
  });
  assert.equal(ledger.safety.sourceTextIncluded, false);
  assert.equal(ledger.upstreamGap.sourceTextDownloaded, true);
  assert.equal(ledger.upstreamGap.sourceDocumentsRetrievedDuringResearch, 1);
  assert.equal(ledger.upstreamGap.sourceTextStored, false);
  assert.equal(ledger.safety.workBodyDownloaded, true);
  assert.equal(ledger.safety.retrievedSourceDocumentCount, 1);
  assert.deepEqual(ledger.safety.retrievedSourceDocumentIds, ["DATA192-RO-ELTEC-ROM-ROM045"]);
  assert.equal(ledger.safety.sourceTextPersistedToProject, false);
  assert.equal(ledger.safety.sourceTextStored, false);
  assert.equal(ledger.ledgerSummary.ingestedTexts, 0);
});

test("DATA-192 every source remains unapproved until per-work rights and edition review", () => {
  assert.equal(ledger.sources.length, 5);
  assert.deepEqual([...new Set(ledger.sources.map(source => source.language.baseLanguage))].sort(), ["da", "id", "ro"]);
  for (const source of ledger.sources) {
    assert.equal(source.developmentUseApproved, false, source.sourceId);
    assert.equal(source.acquisitionAllowed, false, source.sourceId);
    assert.equal(source.trainingAllowed, false, source.sourceId);
    assert.equal(source.runtimeAllowed, false, source.sourceId);
    assert.equal(source.productAllowed, false, source.sourceId);
    assert.equal(source.goldAllowed, false, source.sourceId);
    assert.equal(source.language.regionalVariantAttested, false, source.sourceId);
    assert.equal(typeof source.reviewStatus, "string", source.sourceId);
    assert.equal(typeof source.nextAction, "string", source.sourceId);
  }
});

test("DATA-192 Danish ADL lead preserves institutional PD evidence and jurisdiction caveat", () => {
  const source = ledger.sources.find(item => item.sourceId === "DATA192-DA-ADL-156");
  assert.ok(source);
  assert.equal(source.language.baseLanguage, "da");
  assert.equal(source.asset.declaredWorkCount, 156);
  assert.equal(source.asset.declaredAuthorCount, 78);
  assert.equal(source.asset.textProcessing, "OCR followed by semantic TEI P5 markup");
  assert.equal(source.rightsEvidence.repositoryRightsMetadata, "Public Domain Mark 1.0");
  assert.equal(source.asset.downloadAttemptedDuringResearch, true);
  assert.equal(source.asset.downloadSucceeded, false);
  assert.equal(ledger.upstreamGap.danishAssetDownloaded, false);
  assert.match(source.rightsEvidence.caution, /jurisdiction/u);
  assert.equal(source.acquisitionAllowed, false);
});

test("DATA-192 Romanian ELTeC exemplar is traceable to an XML blob and both print records", () => {
  const source = ledger.sources.find(item => item.sourceId === "DATA192-RO-ELTEC-ROM-095");
  assert.ok(source);
  assert.equal(source.declaredWorkCount, 95);
  assert.equal(source.pinnedCommit, "418e9a9e92ade7656e191e71ccd99abf44e4763d");
  assert.match(source.rightsEvidence.textualMarkupLicense, /CC BY 4\.0/u);
  assert.equal(source.exemplarWork.xmlId, "ROM045");
  assert.equal(source.exemplarWork.author, "Nicolae Filimon");
  assert.equal(source.exemplarWork.authorDeathYear, 1865);
  assert.equal(source.exemplarWork.firstEditionYear, 1863);
  assert.equal(source.exemplarWork.printSourceYear, 1942);
  assert.match(source.exemplarWork.upstreamGitBlobSha1, /^[a-f0-9]{40}$/u);
  assert.equal(source.exemplarWork.xmlRetrievedDuringResearch, true);
  assert.equal(source.exemplarWork.textPersistedToProject, false);
  assert.equal(source.exemplarWork.admittedToAuthorizedCorpus, false);
  assert.equal(source.exemplarWork.reviewStatus, "strong-individual-candidate-facsimile-and-editorial-layer-review-pending");
  assert.equal(source.acquisitionAllowed, false);
});

test("DATA-192 Indonesian Azab and Sengsara retains bibliographic conflicts and edition blockers", () => {
  const source = ledger.sources.find(item => item.sourceId === "DATA192-ID-AZAB-DAN-SENGSARA");
  assert.ok(source);
  assert.equal(source.authorDateEvidence[0].deathYear, 1940);
  assert.equal(source.authorDateEvidence[1].deathYear, 1941);
  assert.equal(source.publicationYearEvidence[0].firstPublicationYear, 1921);
  assert.equal(source.publicationYearEvidence[2].firstEditionYear, 1920);
  assert.equal(source.transcription.displayedContentLicense, "CC BY-SA (Wikisource contributions)");
  assert.equal(source.transcription.sourceEdition, "Not identified clearly on the work page");
  assert.ok(source.reviewBlockers.length >= 4);
  assert.match(source.reviewStatus, /blocked/u);
  assert.equal(source.acquisitionAllowed, false);
});

test("DATA-192 broad Indonesian metadata dataset is not treated as a full-text license", () => {
  const source = ledger.sources.find(item => item.sourceId === "DATA192-ID-MODERN-INDONESIAN-LITERATURE-58");
  assert.ok(source);
  assert.equal(source.declaredWorkCount, 58);
  assert.equal(source.rightsEvidence.datasetLicense, "Creative Commons Attribution 4.0 International applies to the dataset metadata");
  assert.match(source.rightsEvidence.fullTextDistribution, /full texts are not all openly distributable/u);
  assert.equal(source.acquisitionAllowed, false);
});

test("DATA-192 ledger contains evidence metadata only and no work bodies or text excerpts", () => {
  const serialized = JSON.stringify(ledger);
  assert.equal(/"text"\s*:/u.test(serialized), false);
  assert.equal(/"body"\s*:/u.test(serialized), false);
  assert.equal(/"excerpt"\s*:/u.test(serialized), false);
  assert.equal(ledger.safety.automaticRightsApproval, false);
  assert.equal(ledger.safety.externalWorksMayEnterAuthorOwnedIntake, false);
  assert.equal(ledger.safety.externalWorksMayBeMarkedGold, false);
});


test("DATA-192 Danish 1886 first-edition facsimile has explicit institutional public-domain terms", () => {
  const source = ledger.sources.find(item =>
    item.sourceId === "DATA192-DA-STILLE-EKSISTENSER-1886"
  );
  assert.ok(source);
  assert.equal(source.sourceEdition.title, "Stille Eksistenser : fire Livsbilleder");
  assert.equal(source.sourceEdition.firstPublicationYear, 1886);
  assert.equal(source.sourceEdition.publisher, "Andr. Schous Forlag");
  assert.equal(source.sourceEdition.physicalExtentPages, 403);
  assert.deepEqual(source.containedWorks.map(item => item.title), [
    "Min gamle Kammerat", "Enkens Søn", "Hendes Højhed", "Ved Vejen"
  ]);
  assert.deepEqual(source.containedWorks[3].firstEditionPageRange, { from: 167, to: 403 });
  assert.equal(source.containedWorks[3].exactPageRangeVerified, false);
  assert.equal(source.acquisitionEvidence.visualPageScreenshotReviewSucceeded, false);
  assert.match(source.acquisitionEvidence.visualReviewBlocker, /screenshot endpoint/u);
  assert.match(source.rightsEvidence.workRightsStatement, /free of copyright/u);
  assert.equal(source.acquisitionEvidence.firstEditionScanIdentified, true);
  assert.equal(source.acquisitionEvidence.sourcePdfRetrievedDuringResearch, false);
  assert.equal(source.acquisitionEvidence.directDownloadAttempted, true);
  assert.equal(source.acquisitionEvidence.directDownloadSucceeded, false);
  assert.equal(source.acquisitionEvidence.sourcePdfDownloaded, false);
  assert.match(source.acquisitionEvidence.directDownloadBlocker, /DNS resolution failure/u);
  assert.equal(source.acquisitionEvidence.sourceTextStored, false);
  assert.equal(source.acquisitionEvidence.sourceIngested, false);
  assert.equal(source.developmentUseApproved, false);
  assert.equal(source.acquisitionAllowed, false);
  assert.equal(source.trainingAllowed, false);
  assert.equal(source.runtimeAllowed, false);
  assert.equal(source.productAllowed, false);
  assert.equal(source.goldAllowed, false);
});
