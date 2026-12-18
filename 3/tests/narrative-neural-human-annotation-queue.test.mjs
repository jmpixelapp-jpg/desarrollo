import test from "node:test";
import assert from "node:assert/strict";
import { createNarrativeHumanGoldAnnotationQueue, NARRATIVE_GOLD_TASKS } from "../scripts/narrative-neural-human-annotation-queue.mjs";

function doc(id, language="en", variant="en", partition="test") {
  return {
    documentId: "doc-"+id, sourceId: "source-"+id, baseLanguage: language, variantTag: variant,
    partition, genre: "original-short-prose",
    text: "Mara remembered the promise. However, the door remained closed.",
    authorshipClass: "assistant-generated-original-project-writing", origin: "project-created",
    humanAuthored: false, thirdPartyContentUsed: false, goldStatus: "not-gold"
  };
}

test("builds a blinded full-text queue with all eight tasks and exact source manifests", () => {
  const queue = createNarrativeHumanGoldAnnotationQueue([
    doc("1"), doc("2"), doc("3"), doc("4", "es", "es-MX")
  ]);
  assert.equal(queue.purpose, "independent-human-gold-evaluation");
  assert.equal(queue.sourcePartition, "test");
  assert.equal(queue.records.length, 24);
  assert.equal(queue.manifests.length, 3);
  assert.equal(queue.sampling.representedLanguageVariantPairs, 2);
  assert.equal(queue.blinding.weakLabelsIncluded, false);
  assert.equal(queue.blinding.modelPredictionsIncluded, false);
  for (const record of queue.records) {
    assert.ok(NARRATIVE_GOLD_TASKS.includes(record.example.task));
    assert.equal("label" in record.example, false);
    assert.equal(record.annotations.length, 0);
    assert.equal(record.example.text, queue.manifests.find(x => x.documentId === record.documentId).sourceText);
    assert.equal(record.example.provenance.split, "test");
    assert.equal(record.example.continuity.sequenceSpanId, record.documentId + ":full-document");
  }
  for (const manifest of queue.manifests) {
    assert.equal(manifest.spans[0].start, 0);
    assert.equal(manifest.spans[0].end, manifest.sourceText.length);
    assert.deepEqual(manifest.spans[0].requiredTasks, NARRATIVE_GOLD_TASKS);
  }
});

test("samples deterministically and caps each exact locale independently", () => {
  const docs = Array.from({length:7}, (_, i) => doc(String(i))).concat(
    Array.from({length:4}, (_, i) => doc("regional-"+i, "es", "es-MX"))
  );
  const first = createNarrativeHumanGoldAnnotationQueue(docs, {maxDocumentsPerLocale:2});
  const second = createNarrativeHumanGoldAnnotationQueue([...docs].reverse(), {maxDocumentsPerLocale:2});
  assert.deepEqual(first.records.map(x => x.documentId), second.records.map(x => x.documentId));
  assert.equal(first.manifests.length, 4);
  assert.deepEqual(first.sampling.documentsByLanguageVariant, {"en/en":2,"es/es-MX":2});
});

test("rejects train, calibration, malformed and duplicate source records", () => {
  assert.throws(() => createNarrativeHumanGoldAnnotationQueue([doc("train","en","en","development")]), /solo puede contener documentos test/u);
  assert.throws(() => createNarrativeHumanGoldAnnotationQueue([doc("bad","en","en","test")].map(x=>({...x,text:"  "}))), /DATA-77/u);
  assert.throws(() => createNarrativeHumanGoldAnnotationQueue([doc("dup"),doc("dup")]), /únicos/u);
  assert.throws(() => createNarrativeHumanGoldAnnotationQueue([doc("1")], {maxDocumentsPerLocale:0}), /máximo/u);
});

test("does not oversample or fabricate missing language-variant pairs", () => {
  const queue = createNarrativeHumanGoldAnnotationQueue([doc("only-one")], {maxDocumentsPerLocale:4});
  assert.equal(queue.manifests.length, 1);
  assert.equal(queue.records.length, 8);
  assert.deepEqual(queue.sampling.documentsByLanguageVariant, {"en/en":1});
});
