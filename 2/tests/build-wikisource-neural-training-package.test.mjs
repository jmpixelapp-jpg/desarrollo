import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildWikisourceNeuralTrainingPackage, resolveWikisourcePreparedInput } from "../scripts/build-wikisource-neural-training-package.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../../3/dist/narrative-neural-external-package.js";

const sourceText = "El viajero recordó el camino porque había llegado tarde. Después abrió la puerta y dijo: «Volveré mañana».";

function fixture(overrides = {}) {
  return {
    schemaVersion: "1.0.0", documentId: "wikimedia-wikisource-2026-12-09-ws-es-101-202",
    datasetId: "wikimedia-wikisource", datasetVersion: "2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works",
    baseLanguage: "es", languageTag: "es", languageTagWasExplicit: true,
    title: "Obra de prueba", creator: "Autor de prueba",
    sourceUrl: "https://es.wikisource.org/wiki/Obra", license: "cc-by-sa-4.0",
    attributionRequired: true, text: sourceText,
    textSha256: "7a8b1e6d",
    wikisource: {
      pageId: 101, revisionId: 202, contentModel: "wikitext",
      transcriptionLicense: "cc-by-sa-4.0",
      workLicense: "public-domain", workLicenseEvidenceUrl: "https://es.wikisource.org/wiki/Obra",
      rightsReview: {
        status: "approved", reviewMethod: "assistant-ai-evidence-review",
        jurisdiction: "Brazil", reviewerReference: "assistant-ai", reviewedAt: "2026-12-08",
        evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm", confidence: "high"
      },
      platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      siteDefaultTranscriptionLicenseId: "cc-by-sa-4.0",
      transcriptionLicenseEvidenceUrl: "https://es.wikisource.org/wiki/Obra"
    },
    ...overrides
  };
}

test("converts exact pinned Wikisource text into validated train-only weak-label examples", () => {
  const record = fixture();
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
  record.textSha256 = createHash("sha256").update(record.text, "utf8").digest("hex");
  record.languageTag = "es-MX";
  assert.throws(() => buildWikisourceNeuralTrainingPackage([record], {
    datasetVersion: record.datasetVersion
  }), /idioma base exacto/u);
});

test("accepts the stale workflow label but preserves the exact prepared Wikisource release", () => {
  const record = fixture();
  record.textSha256 = createHash("sha256").update(record.text, "utf8").digest("hex");
  const examples = buildWikisourceNeuralTrainingPackage([record], {
    datasetVersion: "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works",
    retrievedAt: "2026-12-14T00:00:00.000Z"
  });
  assert.ok(examples.every(item => item.provenance.release === record.datasetVersion));
  assert.ok(examples.every(item => item.rightsManifest.release === record.datasetVersion));
});

test("rejects arbitrary or mixed prepared dataset versions even with the legacy workflow label", () => {
  const first = fixture();
  first.textSha256 = createHash("sha256").update(first.text, "utf8").digest("hex");
  assert.throws(() => buildWikisourceNeuralTrainingPackage([first], {
    datasetVersion: "2026-12-01-unapproved-release"
  }), /no coincide/u);
  const second = fixture({ documentId: "wikimedia-wikisource-second", datasetVersion: "2026-12-15-other-release" });
  second.textSha256 = createHash("sha256").update(second.text, "utf8").digest("hex");
  assert.throws(() => buildWikisourceNeuralTrainingPackage([first, second], {
    datasetVersion: "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works"
  }), /mezclan versiones/u);
});

test("resolves the legacy 35-page input path only when one current acquisition exists", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-wikisource-path-"));
  try {
    const releases = join(root, "wikimedia-wikisource");
    const current = join(releases, "2026-12-14-multilingual-wikisource-47-pages-30-languages-36-works");
    await mkdir(current, { recursive: true });
    const prepared = join(current, "prepared-training.jsonl");
    await writeFile(prepared, "{}\\n", "utf8");
    const legacy = join(releases,
      "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works", "prepared-training.jsonl");
    assert.equal(await resolveWikisourcePreparedInput(legacy, { privateReleasesRoot: releases }), prepared);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("refuses the legacy input fallback when multiple prepared releases exist", async () => {
  const root = await mkdtemp(join(tmpdir(), "data30-wikisource-ambiguous-"));
  try {
    const releases = join(root, "wikimedia-wikisource");
    for (const version of ["2026-12-14-release-a", "2026-12-15-release-b"]) {
      const directory = join(releases, version);
      await mkdir(directory, { recursive: true });
      await writeFile(join(directory, "prepared-training.jsonl"), "{}\\n", "utf8");
    }
    const legacy = join(releases,
      "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works", "prepared-training.jsonl");
    await assert.rejects(resolveWikisourcePreparedInput(legacy, { privateReleasesRoot: releases }), /exactamente una adquisición preparada/u);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
