import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

import {
  readTextDocument,
  segmentTextDocument,
  buildCanonicalTextDocumentModel
} from "../../../1/dist/index.js";
import {adaptCanonicalTextDocument} from "../../../2/dist/index.js";
import {resolveLiteraryDocumentSnapshots} from "../../dist/literary-document-resolver.js";

const area2Root = new URL("../../../2/", import.meta.url);
const registryUrl = new URL("data/original-written-corpus-30/registry.json", area2Root);
const baseLanguages = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

function loadBaseLanguageSamples() {
  const registry = JSON.parse(readFileSync(registryUrl, "utf8"));
  assert.equal(registry.datasetId, "AREA2-DATA30-ORIGINAL-WRITTEN-CORPUS");
  assert.equal(registry.variantCount, 97);
  assert.equal(registry.documentsPerTag, 20);
  assert.equal(registry.gateEffect, "none");
  assert.ok(Array.isArray(registry.corpusFiles) && registry.corpusFiles.length > 0);

  const selected = new Map();
  for (const relativePath of registry.corpusFiles) {
    const fileUrl = new URL(relativePath, area2Root);
    const lines = readFileSync(fileUrl, "utf8").split(/\r?\n/u);
    for (const line of lines) {
      if (!line.trim()) continue;
      const record = JSON.parse(line);
      if (record.variantTag !== record.baseLanguage || !baseLanguages.includes(record.baseLanguage)) continue;
      if (!selected.has(record.baseLanguage)) selected.set(record.baseLanguage, record);
    }
  }
  assert.equal(selected.size, 30, "the source corpus must provide one base-tag document per target language");
  return selected;
}

test("preserves one actual DATA-30 source document per base language through Area 1 → 2 → 3", async () => {
  const samples = loadBaseLanguageSamples();
  for (const language of baseLanguages) {
    const record = samples.get(language);
    assert.ok(record, language + " must have a source record");
    assert.equal(record.authorshipClass, "assistant-generated-original-project-writing");
    assert.equal(record.humanAuthored, false);
    assert.equal(record.goldStatus, "not-gold");
    assert.equal(record.baseLanguage, language);
    assert.equal(record.variantTag, language);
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

    const adapted = adaptCanonicalTextDocument({model: canonical.model, language});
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
