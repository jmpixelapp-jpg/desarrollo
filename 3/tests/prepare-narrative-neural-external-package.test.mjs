import test from "node:test";
import assert from "node:assert/strict";
import { resolveTranscriptionLicenseEvidence } from "../scripts/prepare-narrative-neural-external-package.mjs";

test("preserves page-specific CC BY-SA 3.0 evidence separately from wiki-wide CC BY-SA 4.0 default", () => {
  const result = resolveTranscriptionLicenseEvidence({
    transcriptionLicenseEvidence: "page-specific-dc-rights-manually-reviewed",
    transcriptionLicenseEvidenceUrl: "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)",
    platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
    transcriptionLicense: "cc-by-sa-3.0",
    reviewedSourcePin: { declaredTranscriptionLicenseId: "cc-by-sa-3.0" }
  });
  assert.equal(result.method, "page-specific-dc-rights-manually-reviewed");
  assert.equal(result.evidenceUrl, "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)");
  assert.equal(result.siteDefaultTranscriptionLicenseId, "cc-by-sa-4.0");
  assert.equal(result.siteDefaultLicenseUrl, "https://creativecommons.org/licenses/by-sa/4.0/");
});

test("keeps the MediaWiki license metadata path for pages without a page-specific override", () => {
  const result = resolveTranscriptionLicenseEvidence({
    transcriptionLicenseEvidence: "mediawiki-rest-page-license-metadata",
    transcriptionLicenseEvidenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
    transcriptionLicense: "cc-by-sa-4.0",
    reviewedSourcePin: { declaredTranscriptionLicenseId: null }
  });
  assert.equal(result.method, "mediawiki-rest-page-license-metadata");
  assert.equal(result.evidenceUrl, "https://creativecommons.org/licenses/by-sa/4.0/");
});

test("rejects a page-specific license declaration without matching pin evidence", () => {
  assert.throws(() => resolveTranscriptionLicenseEvidence({
    transcriptionLicenseEvidence: "page-specific-dc-rights-manually-reviewed",
    transcriptionLicenseEvidenceUrl: "https://it.wikisource.org/wiki/I_promessi_sposi_(1840)",
    platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
    transcriptionLicense: "cc-by-sa-3.0",
    reviewedSourcePin: { declaredTranscriptionLicenseId: "cc-by-sa-4.0" }
  }), /licencia declarada por página no coincide con el pin revisado/u);
});
