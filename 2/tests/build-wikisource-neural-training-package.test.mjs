import test from "node:test";
import assert from "node:assert/strict";
import { buildWikisourceNeuralTrainingPackage } from "../scripts/build-wikisource-neural-training-package.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../../3/dist/narrative-neural-external-package.js";

const sourceText = "El viajero recordó el camino porque había llegado tarde. Después abrió la puerta y dijo: «Volveré mañana».";

function fixture(overrides = {}) {
  return {
    schemaVersion: "1.0.0", documentId: "wikimedia-wikisource-2026-12-09-ws-es-101-202",
    datasetId: "wikimedia-wikisource", datasetVersion: "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works",
    baseLanguage: "es", languageTag: "es", languageTagWasExplicit: true,
    workLicense: "public-domain", workLicenseEvidenceUrl: "https://es.wikisource.org/wiki/Obra",
    title: "Obra de prueba", creator: "Autor de prueba",
    sourceUrl: "https://es.wikisource.org/wiki/Obra", license: "cc-by-sa-4.0",
    attributionRequired: true, text: sourceText,
    textSha256: "7a8b1e6d",
    rightsReview: {
      status: "approved", reviewMethod: "assistant-ai-evidence-review",
      jurisdiction: "Brazil", reviewerReference: "assistant-ai", reviewedAt: "2026-12-08",
      evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
      confidence: "high"
    },
    wikisource: {
      pageId: 101, revisionId: 202, contentModel: "wikitext",
      licenseId: "cc-by-sa-4.0", platformLicenseId: "cc-by-sa-4.0",
      platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
      transcriptionLicenseEvidenceUrl: "https://es.wikisource.org/wiki/Obra"
    },
    ...overrides
  };
}

test("converts exact pinned Wikisource text into validated train-only weak-label examples", () => {
  const record = fixture();
  const { createHash } = await import("node:crypto");
  record.textSha256 = createHash("sha256").update(record.text, "utf8").digest("hex");
  const examples = buildWikisourceNeuralTrainingPackage([record], {
    datasetVersion: record.datasetVersion,
    retrievedAt: "2026-12-13T00:00:00.000Z"
  });
  assert.equal(examples.length, 8);
  assert.ok(examples.every(item => item.provenance.sourceId === "wikimedia-wikisource"));
  assert.ok(examples.every(item => item.provenance.split === "train" && item.provenance.purpose === "training"));
  assert.ok(examples.every(item => item.annotationProvenance.status === "weak"));
  assert.ok(examples.every(item => item.rightsManifest.rightsLayers.length === 4));
  assert.ok(examples.some(item => item.task === "causal" && item.label === "signal-present"));
  assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage(examples).length, 8);
});

test("rejects text hash drift and regional tags without exact variant review", () => {
  const record = fixture();
  assert.throws(() => buildWikisourceNeuralTrainingPackage([record], {
    datasetVersion: record.datasetVersion
  }), /hash válido/u);
  const { createHash } = await import("node:crypto");
  record.textSha256 = createHash("sha256").update(record.text, "utf8").digest("hex");
  record.languageTag = "es-MX";
  assert.throws(() => buildWikisourceNeuralTrainingPackage([record], {
    datasetVersion: record.datasetVersion
  }), /idioma base exacto/u);
});
