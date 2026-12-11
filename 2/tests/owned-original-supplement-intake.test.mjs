import test from "node:test";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { admitOwnedOriginalSupplement } from "../scripts/owned-original-supplement-intake.mjs";

const tags = { en: ["en", "en-US"], zh: ["zh", "zh-Hans"] };
function row(overrides = {}) {
  return {
    schemaVersion: "1.0.0",
    datasetId: "AREA2-DATA-TEST",
    documentId: "doc-1",
    sourceId: "source-1",
    baseLanguage: "en",
    variantTag: "en",
    partition: "development",
    text: "A verified original project text with enough content to be consumed by the training system.",
    authorshipClass: "assistant-generated-original-project-writing",
    creatorReference: "assistant:openai-gpt-6",
    origin: "project-created",
    humanAuthored: false,
    thirdPartyContentUsed: false,
    translationSource: null,
    sharedSeedReference: null,
    goldStatus: "not-gold",
    productIntakeEligible: false,
    ...overrides
  };
}
const spec = {
  datasetId: "AREA2-DATA-TEST",
  expectedDocuments: 3,
  expectedTagCount: 3,
  partitionCounts: { development: 1, validation: 1, test: 1 },
  targetVariantTagsByLanguage: tags
};

test("admits only development rows to training and preserves validation/test partitions", () => {
  const result = admitOwnedOriginalSupplement([
    row({text:"The first unique original sentence for the training partition."}),
    row({documentId:"doc-2",sourceId:"source-2",baseLanguage:"zh",variantTag:"zh-Hans",partition:"validation",
      text:"The second unique original sentence for calibration."}),
    row({documentId:"doc-3",sourceId:"source-3",baseLanguage:"zh",variantTag:"zh",partition:"test",
      text:"The third unique original sentence for held-out testing."})
  ], spec);
  assert.equal(result.trainingDocuments.length, 1);
  assert.equal(result.calibrationDocuments.length, 1);
  assert.equal(result.heldOutDocuments.length, 1);
  assert.equal(result.trainingDocuments[0].sourceId, "AREA2-DATA-TEST");
  assert.equal(result.inventory.documents, 3);
});

test("rejects false provenance, third-party content and inferred regional tags", () => {
  assert.throws(() => admitOwnedOriginalSupplement([
    row({thirdPartyContentUsed:true}),
    row({documentId:"doc-2",sourceId:"source-2",partition:"validation",baseLanguage:"zh",variantTag:"zh-Hans"}),
    row({documentId:"doc-3",sourceId:"source-3",partition:"test",baseLanguage:"zh",variantTag:"zh"})
  ], spec), /procedencia original/u);
  assert.throws(() => admitOwnedOriginalSupplement([
    row({variantTag:"en-GB"}),
    row({documentId:"doc-2",sourceId:"source-2",partition:"validation",baseLanguage:"zh",variantTag:"zh-Hans"}),
    row({documentId:"doc-3",sourceId:"source-3",partition:"test",baseLanguage:"zh",variantTag:"zh"})
  ], spec), /idioma, variante o partición/u);
});

test("deduplicates NFC-equivalent text against existing project records", () => {
  const existingText = "Original text with a diacritic café and enough characters to pass the training intake gate.";
  const seenTextHashes = new Set([
    createHash("sha256").update(existingText.normalize("NFC"),"utf8").digest("hex")
  ]);
  const result=admitOwnedOriginalSupplement([
    row({text:existingText}),
    row({documentId:"doc-2",sourceId:"source-2",partition:"validation",baseLanguage:"zh",variantTag:"zh-Hans",
      text:"A distinct validation text that must not be deduplicated."}),
    row({documentId:"doc-3",sourceId:"source-3",partition:"test",baseLanguage:"zh",variantTag:"zh",
      text:"A distinct held-out text that must remain independent."})
  ], {...spec,seenTextHashes});
  assert.equal(result.trainingDocuments.length,0);
  assert.equal(result.inventory.duplicateTextRecordsExcluded,1);
});

test("rejects changed source partitions, row counts and duplicate ids", () => {
  assert.throws(() => admitOwnedOriginalSupplement([
    row(),row({documentId:"doc-2",sourceId:"source-2",partition:"development",baseLanguage:"zh",variantTag:"zh-Hans"}),
    row({documentId:"doc-3",sourceId:"source-3",partition:"test",baseLanguage:"zh",variantTag:"zh"})
  ], spec), /reparto development/u);
  assert.throws(() => admitOwnedOriginalSupplement([row()], spec), /filas no coincide/u);
  assert.throws(() => admitOwnedOriginalSupplement([
    row(),row({sourceId:"source-2",partition:"validation",baseLanguage:"zh",variantTag:"zh-Hans"}),
    row({documentId:"doc-3",sourceId:"source-3",partition:"test",baseLanguage:"zh",variantTag:"zh"})
  ], spec), /ID de documento o fuente duplicado/u);
});
