import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildLitBankNeuralFeedRows } from "../scripts/prepare-litbank-neural-feed-input.mjs";
import { parseVariantCatalog, validateFeedRecords } from "../scripts/export-neural-training-feed.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA_ROOT = resolve(HERE, "..");
const REPO_ROOT = resolve(AREA_ROOT, "..");

test("converts pinned LitBank source annotations into rights-reviewed train-only neural feed rows", async () => {
  const [built, catalogSource] = await Promise.all([
    buildLitBankNeuralFeedRows(),
    readFile(resolve(REPO_ROOT, "3/src/multilingual-corpus-target-variants.ts"), "utf8")
  ]);
  const catalog = parseVariantCatalog(catalogSource);
  const validated = validateFeedRecords(built.rows, { variantCatalog: catalog });
  assert.equal(validated.counts.total, built.report.exampleCount);
  assert.equal(validated.counts.byOrigin["external-corpus"], built.report.exampleCount);
  assert.equal(validated.counts.bySplit.train, built.report.exampleCount);
  assert.equal(validated.counts.externalRightsReviewed, built.report.exampleCount);
  assert.equal(built.report.sourceAnnotationOnly, true);
  assert.deepEqual(Object.keys(built.report.taskCounts).sort(), ["character", "dialogue", "event", "reference"]);
  for (const task of ["character", "reference", "event", "dialogue"]) {
    assert.ok(built.report.taskCounts[task] > 0, "missing source annotation task: " + task);
  }
  assert.ok(validated.examples.every(row =>
    row.provenance.sourceId === "litbank" &&
    row.provenance.workId === "litbank-alice-adventures-in-wonderland" &&
    row.provenance.split === "train" &&
    row.annotationProvenance.status === "source-annotation" &&
    row.rightsManifest.provider === "LitBank" &&
    row.continuity.sequenceOffset >= 0
  ));
  assert.ok(validated.examples.every(row => row.annotationProvenance.reviewerReference ===
    "LitBank-source-annotation-authors-2019-2020"));
});
