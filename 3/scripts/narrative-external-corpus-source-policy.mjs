const SHA1 = /^[a-f0-9]{40}$/u;
const SHA256 = /^[a-f0-9]{64}$/u;

const APPROVED = Object.freeze({
  litbank: Object.freeze({
    datasetId: "litbank-alice-chapter1-en",
    dataset: "LitBank",
    sourceRepository: "https://github.com/dbamman/litbank",
    sourceRevision: "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8",
    licenseId: "CC-BY-4.0",
    sourceWorkTitle: "Alice's Adventures in Wonderland",
    sourceWorkAuthor: "Lewis Carroll",
    sourceWorkDeathYear: 1898,
    sourceUrl: "https://github.com/dbamman/litbank/tree/3e50db0ffc033d7ccbb94f4d88f6b99210328ed8",
    rightsEvidenceUrl: "https://creativecommons.org/licenses/by/4.0/"
  }),
  storysparkqa: Object.freeze({
    datasetId: "storysparkqa-peter-rabbit-en",
    dataset: "StorySparkQA",
    sourceRepository: "https://github.com/neuhai/StorySparkQA",
    sourceRevision: "ad161e9cd2ecc1a926adc144ce39a5416996aea9",
    licenseId: "MIT",
    sourceWorkTitle: "The Tale of Peter Rabbit",
    sourceWorkAuthor: "Beatrix Potter",
    sourceWorkDeathYear: 1943,
    sourceUrl: "https://github.com/neuhai/StorySparkQA/tree/ad161e9cd2ecc1a926adc144ce39a5416996aea9",
    rightsEvidenceUrl: "https://github.com/neuhai/StorySparkQA/blob/ad161e9cd2ecc1a926adc144ce39a5416996aea9/LICENSE"
  })
});

/** Source-specific COMPRENSIÓN-30 admission; deliberately not shared with RUNTIME-30's closed allowlist. */
export function assertApprovedNarrativeCorpusSource(manifest, sourceKey) {
  const expected = APPROVED[sourceKey];
  if (!expected || !manifest || typeof manifest !== "object") {
    throw new Error("COMPRENSIÓN-30 external source is not in its approved source registry.");
  }
  const work = manifest.sourceWork ?? {};
  const license = manifest.datasetLicense ?? {};
  if (manifest.datasetId !== expected.datasetId ||
      manifest.dataset !== expected.dataset ||
      manifest.sourceRepository !== expected.sourceRepository ||
      manifest.sourceRevision !== expected.sourceRevision ||
      !SHA1.test(manifest.sourceRevision ?? "") ||
      license.id !== expected.licenseId ||
      work.title !== expected.sourceWorkTitle ||
      work.author !== expected.sourceWorkAuthor ||
      work.authorDeathYear !== expected.sourceWorkDeathYear ||
      manifest.language !== "en" ||
      !manifest.permittedUses?.training?.includes("permitted") ||
      !manifest.permittedUses?.evaluation?.includes("permitted")) {
    throw new Error("COMPRENSIÓN-30 external source manifest does not match its reviewed license/revision contract.");
  }
  if (sourceKey === "litbank" &&
      (manifest.scope !== "single annotated excerpt; not multilingual validation" ||
       !work.territoryReview?.includes("BR") || !work.territoryReview?.includes("US") ||
       work.status !== "public-domain-reviewed-for-Brazil-and-US" ||
       license.attributionRequired !== true)) {
    throw new Error("LitBank rights, territory, attribution or scope review is incomplete.");
  }
  if (sourceKey === "storysparkqa" &&
      (license.noticeRequired !== true ||
       license.copyright !== "Copyright (c) 2024 Jiaju Chen" ||
       !work.territoryReview?.includes("BR") ||
       work.publicDomainInBrazilFrom !== "2014-01-01" ||
       work.illustrationsIncluded !== false || work.translationIncluded !== false)) {
    throw new Error("StorySparkQA MIT notice or underlying-work rights review is incomplete.");
  }
  return Object.freeze({
    origin: "external-corpus",
    sourceId: expected.datasetId,
    release: expected.sourceRevision,
    licenseId: expected.licenseId,
    sourceUrl: expected.sourceUrl,
    rightsEvidenceUrl: expected.rightsEvidenceUrl,
    jurisdiction: sourceKey === "litbank" ? "BR,US" : "BR",
    rightsVerified: true,
    trainingAllowed: true,
    evaluationAllowed: true,
    privacyReviewed: true,
    workId: sourceKey === "litbank" ? "alice-adventures-in-wonderland" : "the-tale-of-peter-rabbit"
  });
}

export function assertSha1(value) {
  if (typeof value !== "string" || !SHA1.test(value)) throw new TypeError("Expected a 40-character Git blob SHA-1.");
}
export function assertSha256(value) {
  if (typeof value !== "string" || !SHA256.test(value)) throw new TypeError("Expected a 64-character SHA-256.");
}
