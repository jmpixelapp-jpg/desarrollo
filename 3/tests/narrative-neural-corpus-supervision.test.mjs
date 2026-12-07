import test from "node:test";
import assert from "node:assert/strict";
import { annotateArea2OriginalWriting, hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
const valid = {
  documentId: "A2-DATA77-en-NOTICE-001", sourceId: "A2-DATA77-en-SOURCE-NOTICE-001",
  baseLanguage: "en", variantTag: "en", partition: "development", genre: "original-public-notice",
  text: "Yesterday, Mara remembered the promise, opened the archive because the report had arrived. She explained the delay.",
  authorshipClass: "assistant-generated-original-project-writing", origin: "project-created",
  humanAuthored: false, thirdPartyContentUsed: false, goldStatus: "not-gold"
};
test("creates all eight weakly supervised tasks from verified project-original writing", () => {
  const examples = annotateArea2OriginalWriting(valid);
  assert.equal(examples.length, 8);
  assert.deepEqual(examples.map(x => x.task), ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"]);
  assert.ok(examples.every(x => x.provenance.origin === "project-original" && x.provenance.split === "train"));
  assert.equal(examples.find(x => x.task === "memory").label, "signal-present");
  assert.equal(examples.find(x => x.task === "temporal").label, "signal-present");
  assert.equal(examples.find(x => x.task === "causal").label, "signal-present");
  assert.equal(examples.find(x => x.task === "reference").label, "signal-present");
});
test("keeps source test partition out of training", () => {
  const examples = annotateArea2OriginalWriting({ ...valid, partition: "test" });
  assert.ok(examples.every(x => x.provenance.split === "test" && x.provenance.purpose === "evaluation"));
});
test("routes validation to calibration and rejects unknown partitions",()=>{
  const examples=annotateArea2OriginalWriting({...valid,partition:"validation"});
  assert.ok(examples.every(x=>x.provenance.split==="calibration"&&x.provenance.purpose==="calibration"));
  assert.throws(()=>annotateArea2OriginalWriting({...valid,partition:"unknown"}),/Solo se admite/u);
});
test("rejects non-project, human-mislabeled, or third-party source material", () => {
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, thirdPartyContentUsed: true }), /Solo se admite/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, humanAuthored: true }), /Solo se admite/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, origin: "external-corpus" }), /Solo se admite/u);
});

test("does not leak genre metadata into character or dialogue weak labels", () => {
  const plain = "The lantern stood beside the empty road. No one entered the garden.";
  assert.equal(hasNarrativeWeakSignal("character", plain, "original-dialogue"), false);
  assert.equal(hasNarrativeWeakSignal("dialogue", plain, "original-dialogue"), false);
  const exchange = "—Did you leave the lantern on? asked Mara.\\n—No. I put it out before sunset.";
  assert.equal(hasNarrativeWeakSignal("dialogue", exchange, "original-short-prose"), true);
  assert.equal(hasNarrativeWeakSignal("character", exchange, "original-short-prose"), true);
  const cjkExchange = "「你听见楼上有脚步声了吗？」林问。\\n「听见了。」阿青回答。";
  assert.equal(hasNarrativeWeakSignal("dialogue", cjkExchange), true);
  assert.equal(hasNarrativeWeakSignal("character", cjkExchange), true);
});

test("recognizes non-Latin narrative cues without ASCII word-boundary failures", () => {
  assert.equal(hasNarrativeWeakSignal("reference", "她把钥匙交给他。"), true);
  assert.equal(hasNarrativeWeakSignal("memory", "他记得那封信。"), true);
  assert.equal(hasNarrativeWeakSignal("event", "她打开门，发现一封信。"), true);
  assert.equal(hasNarrativeWeakSignal("temporal", "昨天她回来了。"), true);
  assert.equal(hasNarrativeWeakSignal("causal", "因为下雨，所以他们留下。"), true);
  assert.equal(hasNarrativeWeakSignal("coherence", "然而，他没有离开。"), true);
  assert.equal(hasNarrativeWeakSignal("reference", "هو عاد إلى البيت."), true);
  assert.equal(hasNarrativeWeakSignal("memory", "هو تذكر الرسالة."), true);
});
