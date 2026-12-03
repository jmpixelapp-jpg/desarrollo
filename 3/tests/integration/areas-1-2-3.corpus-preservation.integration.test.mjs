import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

import {
  readTextDocument,
  segmentTextDocument,
  buildCanonicalTextDocumentModel
} from "../../../1/dist/index.js";
import {adaptCanonicalSourceDocument} from "../../../2/dist/index.js";
import {resolveLiteraryDocumentSnapshots} from "../../dist/literary-document-resolver.js";

const area2Root = new URL("../../../2/", import.meta.url);
const registryUrl = new URL("data/original-written-corpus-30/registry.json", area2Root);
const targetRegistryUrl = new URL("data/source-corpus-intake/target-registry.json", area2Root);
const baseLanguages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

function loadCorpusInventory() {
  const registry = JSON.parse(readFileSync(registryUrl, "utf8"));
  assert.equal(registry.datasetId, "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS");
  assert.equal(registry.schemaVersion, "1.0.0");
  assert.equal(registry.languageCount, 30);
  assert.equal(registry.variantCount, 97);
  assert.equal(registry.documentCount, 1940);
  assert.equal(registry.documentsPerTag, 20);
  assert.equal(registry.baseLanguageDocumentCount, 600);
  assert.equal(registry.regionalVariantDocumentCount, 1340);
  assert.equal(registry.gateEffect, "none");
  assert.equal(registry.provenance.humanAuthored, false);
  assert.equal(registry.provenance.goldStatus, "not-gold");
  assert.ok(Array.isArray(registry.corpusFiles) && registry.corpusFiles.length > 0);

  const targetRegistry = JSON.parse(readFileSync(targetRegistryUrl, "utf8"));
  assert.equal(targetRegistry.registryId, "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97");
  assert.equal(targetRegistry.requiredLanguageCount, 30);
  assert.equal(targetRegistry.requiredVariantCount, 97);
  const targetBaseByTag = new Map();
  for (const language of targetRegistry.languages) {
    for (const tag of language.targetVariantTags) {
      assert.equal(targetBaseByTag.has(tag), false, "target tags must be unique: " + tag);
      targetBaseByTag.set(tag, language.baseLanguage);
    }
  }
  assert.equal(targetBaseByTag.size, 97);

  const records = [];
  for (const relativePath of registry.corpusFiles) {
    const fileUrl = new URL(relativePath, area2Root);
    const lines = readFileSync(fileUrl, "utf8").split(/\r?\n/u);
    for (const line of lines) {
      if (line.trim()) records.push(JSON.parse(line));
    }
  }
  return {registry, targetBaseByTag, records};
}

function loadBaseLanguageSamples(records) {
  const selected = new Map();
  for (const record of records) {
    if (record.variantTag !== record.baseLanguage || !baseLanguages.includes(record.baseLanguage)) continue;
    if (!selected.has(record.baseLanguage)) selected.set(record.baseLanguage, record);
  }
  assert.equal(selected.size, 30, "the source corpus must provide one base-tag document per target language");
  return selected;
}

test("audits all 97 DATA-30 tags without collapsing regional variants into base languages", () => {
  const {registry, targetBaseByTag, records} = loadCorpusInventory();
  assert.equal(records.length, registry.documentCount);

  const documentIds = new Set();
  const perTag = new Map();
  const baseCounts = new Map();
  let baseDocuments = 0;
  let regionalDocuments = 0;

  for (const record of records) {
    assert.equal(record.datasetId, registry.datasetId);
    assert.equal(record.authorshipClass, "assistant-generated-original-project-writing");
    assert.equal(record.humanAuthored, false);
    assert.equal(record.goldStatus, "not-gold");
    assert.equal(record.thirdPartyContentUsed, false);
    assert.equal(typeof record.documentId, "string");
    assert.ok(record.documentId.length > 0);
    assert.equal(documentIds.has(record.documentId), false, "document IDs must be unique");
    documentIds.add(record.documentId);

    assert.ok(baseLanguages.includes(record.baseLanguage), "unknown base language: " + record.baseLanguage);
    assert.equal(typeof record.variantTag, "string");
    assert.ok(record.variantTag.length > 0);
    assert.equal(targetBaseByTag.get(record.variantTag), record.baseLanguage,
      "corpus tag must map to its declared base language: " + record.variantTag);
    assert.equal(typeof record.scriptTag, "string");
    assert.ok(record.scriptTag.length > 0);
    assert.ok(record.direction === "ltr" || record.direction === "rtl");

    perTag.set(record.variantTag, (perTag.get(record.variantTag) ?? 0) + 1);
    baseCounts.set(record.baseLanguage, (baseCounts.get(record.baseLanguage) ?? 0) + 1);

    if (record.variantTag === record.baseLanguage) {
      baseDocuments++;
    } else {
      regionalDocuments++;
      assert.ok(!baseLanguages.includes(record.variantTag),
        "regional tag must not be relabelled as a base-language code: " + record.variantTag);
    }
  }

  assert.equal(documentIds.size, 1940);
  assert.equal(perTag.size, 97);
  assert.deepEqual([...perTag.keys()].sort(), [...targetBaseByTag.keys()].sort(),
    "the corpus tag set must exactly match the authoritative target registry");
  assert.equal(baseDocuments, 600);
  assert.equal(regionalDocuments, 1340);
  assert.ok([...perTag.entries()].every(([, count]) => count === 20),
    "every base and regional tag must retain exactly seventeen original writings");
  assert.equal(baseCounts.size, 30);
  assert.ok([...baseCounts.entries()].every(([, count]) => count >= 17));
  assert.equal([...perTag.keys()].filter(tag => baseLanguages.includes(tag)).length, 30);
  assert.equal([...perTag.keys()].filter(tag => !baseLanguages.includes(tag)).length, 67);
});

test("preserves one actual DATA-30 source document per base language through Area 1 → 2 → 3", async () => {
  const {records} = loadCorpusInventory();
  const samples = loadBaseLanguageSamples(records);
  for (const language of baseLanguages) {
    const record = samples.get(language);
    assert.ok(record, language + " must have a source record");
    assert.equal(record.variantTag, language);
    assert.equal(record.baseLanguage, language);
    assert.equal(typeof record.text, "string");
    assert.ok(record.text.length > 0);

    const projectId = "project-data30-preservation";
    const document = readTextDocument({
      fileName: record.documentId + ".txt",
      bytes: new TextEncoder().encode(record.text)
    });
    assert.equal(document.status, "complete", language);
    const segmentation = segmentTextDocument({
      projectId,
      documentId: record.documentId,
      revision: record.revision,
      document: document.document
    });
    assert.equal(segmentation.status, "complete", language);
    const canonical = buildCanonicalTextDocumentModel({
      projectId,
      documentId: record.documentId,
      revision: record.revision,
      document: document.document,
      segmentation
    });
    assert.equal(canonical.status, "complete", language);
    assert.equal(canonical.model.integrity.reconstructionExact, true, language);
    assert.equal(canonical.model.integrity.uncoveredUnitsUtf16, 0, language);
    assert.equal(canonical.model.text, record.text, language);

    const adapted = adaptCanonicalSourceDocument({model: canonical.model, language});
    assert.notEqual(adapted.status, "rejected", language);
    const [snapshot] = await resolveLiteraryDocumentSnapshots({
      requestId: "data30-preservation-" + language,
      projectId,
      documentIds: [record.documentId],
      operation: "text-quality"
    }, () => [adapted.snapshot]);

    assert.equal(snapshot.projectId, projectId, language);
    assert.equal(snapshot.documentId, record.documentId, language);
    assert.equal(snapshot.revision, record.revision, language);
    assert.equal(snapshot.language, language, language);
    assert.equal(snapshot.text, record.text, language);
    assert.equal(snapshot.text.length, record.text.length, language);
  }
});
