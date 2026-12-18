import test from "node:test";
import assert from "node:assert/strict";
import { createNarrativeHumanGoldAnnotationQueue, createNarrativeHumanGoldReviewerPacket, NARRATIVE_GOLD_TASKS } from "../scripts/narrative-neural-human-annotation-queue.mjs";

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
  assert.equal(queue.reviewerAssignmentPlan.length, 16);
  assert.deepEqual(queue.reviewerAssignmentPlan[0].reviewerSlots, ["reviewer-1", "reviewer-2"]);
  assert.equal(queue.reviewerAssignmentPlan[0].independentSubmissionsRequired, true);
  assert.equal(queue.sampling.representedLanguageVariantPairs, 2);
  assert.equal(queue.blinding.weakLabelsIncluded, false);
  assert.equal(queue.blinding.modelPredictionsIncluded, false);
  for (const record of queue.records) {
    assert.ok(NARRATIVE_GOLD_TASKS.includes(record.example.task));
    assert.equal("label" in record.example, false);
    assert.equal(record.annotations.length, 0);
    assert.ok(queue.reviewerAssignmentPlan.some(item => item.key === record.reviewerAssignmentKey));
    assert.deepEqual(record.requiredReviewerSlots, ["reviewer-1", "reviewer-2"]);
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
  assert.equal(first.reviewerAssignmentPlan.length, 16);
  assert.deepEqual(first.reviewerAssignmentPlan, second.reviewerAssignmentPlan);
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


import {
  evaluateNarrativeNeuralAgainstIndependentHumanGold,
  NarrativeNeuralSequenceEngine
} from "../dist/index.js";

test("the blinded queue is directly consumable by the independent gold evaluator with complete source manifests", () => {
  const source = {...doc("gold-integration"), text:"Mara said, “I remember yesterday.” Then she opened the door because the alarm rang. However, she returned."};
  const queue = createNarrativeHumanGoldAnnotationQueue([source]);
  const training = NARRATIVE_GOLD_TASKS.flatMap((task, index) => [
    {
      id: "train-" + task + "-positive", task, text: "Mara remembered the promise.",
      label: "signal-present", language: "en", variant: "en",
      provenance: {origin:"project-original",sourceId:"fixture",workId:"train-"+task+"-positive",
        release:"fixture",licenseId:"fixture",rightsVerified:true,purpose:"training",split:"train"}
    },
    {
      id: "train-" + task + "-negative", task, text: "The road was empty.",
      label: "signal-absent", language: "en", variant: "en",
      provenance: {origin:"project-original",sourceId:"fixture",workId:"train-"+task+"-negative",
        release:"fixture",licenseId:"fixture",rightsVerified:true,purpose:"training",split:"train"}
    }
  ]);
  const engine = NarrativeNeuralSequenceEngine.train(training, {
    tokenSize:16, hiddenSize:8, maxTokens:8, epochs:1, seed:907
  });
  const quote = source.text;
  const records = queue.records.map(record => ({
    ...record,
    annotations: [
      {annotatorId:"human-a",annotatorType:"human",independent:true,label:"signal-present",
        evidence:{start:0,end:quote.length,quote}},
      {annotatorId:"human-b",annotatorType:"human",independent:true,label:"signal-present",
        evidence:{start:0,end:quote.length,quote}}
    ]
  }));
  const report = evaluateNarrativeNeuralAgainstIndependentHumanGold(engine, records, queue.manifests);
  assert.equal(report.goldEvaluation, true);
  assert.equal(report.productionEligible, false);
  assert.equal(report.submittedRecords, 8);
  assert.equal(report.acceptedRecords, 8);
  assert.equal(report.narrativeCoverage.fullTextCoverageVerified, true);
  assert.equal(report.narrativeCoverage.expectedSpans, 1);
  assert.equal(report.narrativeCoverage.coveredSpans, 1);
  assert.equal(report.narrativeCoverage.completeDocuments, 1);
});

test("creates isolated, blinded reviewer packets with no cross-review annotations", () => {
  const queue = createNarrativeHumanGoldAnnotationQueue([doc("packet-a"), doc("packet-b")]);
  const first = createNarrativeHumanGoldReviewerPacket(queue, "reviewer-1");
  const second = createNarrativeHumanGoldReviewerPacket(queue, "reviewer-2");
  assert.equal(first.purpose, "independent-human-gold-annotation");
  assert.equal(first.records.length, queue.records.length);
  assert.equal(second.records.length, queue.records.length);
  assert.equal(first.reviewerSlot, "reviewer-1");
  assert.equal(second.reviewerSlot, "reviewer-2");
  assert.equal(first.blinding.otherReviewerAnnotationsIncluded, false);
  assert.equal(second.blinding.otherReviewerAnnotationsIncluded, false);
  for (const packet of [first, second]) {
    for (const record of packet.records) {
      assert.equal(record.reviewerSlot, packet.reviewerSlot);
      assert.deepEqual(record.annotations, []);
      assert.equal("label" in record.example, false);
    }
  }
  assert.notEqual(first.records, second.records);
  assert.notEqual(first.records[0], second.records[0]);
  assert.throws(() => createNarrativeHumanGoldReviewerPacket(queue, "reviewer-3"), /slot de revisor/u);
});
