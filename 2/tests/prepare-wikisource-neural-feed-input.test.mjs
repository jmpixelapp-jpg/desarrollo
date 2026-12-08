import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWikisourceNeuralFeedRowsFromPreparedRecords } from "../scripts/prepare-wikisource-neural-feed-input.mjs";
import { parseVariantCatalog, validateFeedRecords } from "../scripts/export-neural-training-feed.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA_ROOT = resolve(HERE, "..");
const REPO_ROOT = resolve(AREA_ROOT, "..");

test("builds eight evidence-backed weak tasks from an exact pinned Spanish Wikisource page", async () => {
  const [catalogSource] = await Promise.all([
    readFile(resolve(REPO_ROOT, "3/src/multilingual-corpus-target-variants.ts"), "utf8")
  ]);
  const text = "Don dijo que ella recordaba el camino. Ayer llegó a la casa porque llovía; sin embargo, «Sancho respondió con alegría».";
  const rightsReview = {
    status: "approved", reviewMethod: "assistant-ai-evidence-review", jurisdiction: "Brazil",
    reviewerReference: "assistant-ai", reviewedAt: "2026-12-08",
    evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
    reviewBasis: "Reviewed the public-domain source work and the exact pinned edition for this test fixture. This is an AI-assisted review, not human or legal certification.",
    confidence: "high"
  };
  const manifest = {
    datasetVersion: "2026-12-08-es-cs-uk-wikisource-5-pages",
    pages: [{
      baseLanguage: "es", languageTag: "es", sourceEdition: "es",
      pageTitle: "Prueba/I", title: "Prueba, capítulo I", creator: "Autora",
      workLicense: "public-domain", workLicenseEvidenceUrl: "https://es.wikisource.org/wiki/Prueba",
      rightsReview, expectedPageId: 123, expectedRevisionId: 456,
      expectedTranscriptionLicenseId: "cc-by-sa-4.0"
    }]
  };
  const record = {
    documentId: "wikimedia-wikisource-test", datasetId: "wikimedia-wikisource",
    datasetVersion: manifest.datasetVersion, baseLanguage: "es", languageTag: "es",
    title: "Prueba, capítulo I", creator: "Autora",
    sourceUrl: "https://es.wikisource.org/wiki/Prueba/I",
    license: "cc-by-sa-4.0", attributionRequired: true,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex"), text,
    wikisource: {
      pageId: 123, revisionId: 456, canonicalTitle: "Prueba/I",
      platformLicenseTitle: "CC BY-SA 4.0", platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      workLicense: "public-domain", workLicenseEvidenceUrl: "https://es.wikisource.org/wiki/Prueba",
      rightsReview, reviewedSourcePin: { status: "exact-match" },
      sourceEdition: "es", variantReview: null
    }
  };
  const built = buildWikisourceNeuralFeedRowsFromPreparedRecords({ records: [record], manifest });
  const validated = validateFeedRecords(built.rows, { variantCatalog: parseVariantCatalog(catalogSource) });
  assert.equal(validated.counts.total, built.report.examples);
  assert.deepEqual(Object.keys(built.report.byTask).sort(),
    ["causal", "character", "coherence", "dialogue", "event", "memory", "reference", "temporal"]);
  assert.equal(built.report.humanReviewed, false);
  assert.equal(built.report.gold, false);
  assert.equal(built.report.negativeLabelsInferred, false);
  assert.ok(validated.examples.every(row =>
    row.provenance.sourceId === "wikisource" &&
    row.provenance.split === "train" &&
    row.annotationProvenance.status === "weak" &&
    row.annotationProvenance.reviewerReference === "DATA-30-rule-engine" &&
    row.rightsManifest.provider === "Wikisource" &&
    row.rightsManifest.annotationLicenseId === "project-owned-internal" &&
    row.rightsManifest.rightsLayers.some(layer => layer.shareAlikeRequired === true)
  ));
  assert.ok(validated.examples.every(row =>
    row.annotationProvenance.status === "weak" &&
    row.continuity.continuityId === row.provenance.workId
  ));
});
