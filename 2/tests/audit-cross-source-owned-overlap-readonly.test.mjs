import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import {
  auditCrossSourceOwnedOverlap,
  DEFAULT_EXTERNAL_REGISTRY
} from "../scripts/audit-cross-source-owned-overlap.mjs";

const catalog = Object.freeze({
  baseLanguageCount: 2,
  targetVariantCount: 3,
  packages: new Map([
    ["en", Object.freeze({ baseLanguage: "en", targetVariantTags: ["en", "en-US"] })],
    ["es", Object.freeze({ baseLanguage: "es", targetVariantTags: ["es"] })]
  ]),
  targets: Object.freeze([
    Object.freeze({ baseLanguage: "en", languageTag: "en" }),
    Object.freeze({ baseLanguage: "en", languageTag: "en-US" }),
    Object.freeze({ baseLanguage: "es", languageTag: "es" })
  ])
});

test("DATA-134 read-only audit runs without the RUNTIME-30 acquisition guard", async () => {
  const folder = await mkdtemp(join(tmpdir(), "data134-readonly-no-runtime-guard-"));
  try {
    const dataRoot = join(folder, "data");
    const ownedDirectory = join(dataRoot, "original-written-fixture");
    const privateTrainingRoot = join(folder, "private-training-missing");
    await mkdir(ownedDirectory, { recursive: true });

    const ownedRecord = {
      schemaVersion: "1.0.0",
      documentId: "owned-en",
      datasetId: "DATA-TEST",
      baseLanguage: "en",
      variantTag: "en",
      text: "An original project document with sufficient words for a safe audit."
    };
    await writeFile(
      join(ownedDirectory, "fixture.jsonl"),
      JSON.stringify(ownedRecord) + "\n",
      "utf8"
    );

    const report = await auditCrossSourceOwnedOverlap({
      dataRoot,
      privateTrainingRoot,
      registryPath: DEFAULT_EXTERNAL_REGISTRY,
      catalog,
      requireCompleteCatalog: false,
      writeReport: false
    });

    assert.equal(report.status, "not-run-no-private-training-corpus");
    assert.equal(report.inventory.ownedDocumentCount, 1);
    assert.equal(report.inventory.externalRecordCount, 0);
    assert.equal(report.overlap.totalCandidatePairs, 0);
    assert.equal(report.policy.noPrivateCorpusMeansNotEvaluated, true);
    assert.equal(report.policy.externalCorpusMergedIntoOwnedCorpus, false);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});
