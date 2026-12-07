import test from "node:test";
import assert from "node:assert/strict";
import { annotateArea2OriginalWriting } from "../dist/narrative-neural-corpus-supervision.js";
const valid = {
  documentId: "A2-DATA77-en-NOTICE-001", sourceId: "A2-DATA77-en-SOURCE-NOTICE-001",
  baseLanguage: "en", variantTag: "en", partition: "train", genre: "original-public-notice",
  text: "Yesterday, Mara remembered the promise, opened the archive because the report had arrived. She explained the delay.",
  authorshipClass: "assistant-generated-original-project-writing", origin: "project-created",
  humanAuthored: false, thirdPartyContentUsed: false, goldStatus: "not-gold"
};
test("creates all eight weakly supervised tasks from verified project-original writing", () => {
  const examples = annotateArea2OriginalWriting(valid);
  assert.equal(examples.length, 8);
  assert.deepEqual(examples.map(x => x.task), ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"]);
  assert.ok(examples.every(x => x.provenance.origin === "project-original" && x.provenance.split === "train" && x.provenance.purpose === "training"));
  assert.ok(examples.every(x => x.provenance.sourceId === valid.sourceId));
  assert.equal(examples.find(x => x.task === "memory").label, "weak-signal-present");
  assert.equal(examples.find(x => x.task === "temporal").label, "weak-signal-present");
  assert.equal(examples.find(x => x.task === "causal").label, "weak-signal-present");
  assert.equal(examples.find(x => x.task === "reference").label, "weak-signal-present");
});
test("keeps source test partition out of training", () => {
  const examples = annotateArea2OriginalWriting({ ...valid, partition: "test" });
  assert.ok(examples.every(x => x.provenance.split === "test" && x.provenance.purpose === "evaluation"));
});
test("preserves calibration as a separate non-training partition", () => {
  const examples = annotateArea2OriginalWriting({ ...valid, partition: "calibration" });
  assert.ok(examples.every(x => x.provenance.split === "calibration" && x.provenance.purpose === "calibration"));
});
test("rejects unknown partitions and mismatched language/variant tags", () => {
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, partition: "development" }), /partición debe ser exactamente/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, variantTag: "pt-BR" }), /idioma y la variante/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, baseLanguage: "xx", variantTag: "xx" }), /idioma y la variante/u);
});
test("rejects non-project, human-mislabeled, or third-party source material", () => {
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, thirdPartyContentUsed: true }), /Solo se admite/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, humanAuthored: true }), /Solo se admite/u);
  assert.throws(() => annotateArea2OriginalWriting({ ...valid, origin: "external-corpus" }), /Solo se admite/u);
});

test("does not convert missing keyword evidence into a false negative label", () => {
  const examples = annotateArea2OriginalWriting({
    ...valid,
    text: "The room was quiet and the window was open.",
    genre: "plain-description"
  });
  assert.ok(examples.every(x => x.label === "unresolved"));
});
test("uses weak labels rather than asserting confirmed narrative facts", () => {
  const examples = annotateArea2OriginalWriting(valid);
  assert.ok(examples.every(x => x.label === "weak-signal-present" || x.label === "unresolved"));
  assert.ok(examples.every(x => !["true", "false", "signal-absent", "signal-present"].includes(x.label)));
});

test("does not treat genre metadata alone as evidence of a character or dialogue", () => {
  const examples = annotateArea2OriginalWriting({
    ...valid,
    text: "The empty room contained a table and two chairs.",
    genre: "dialogue"
  });
  assert.equal(examples.find(x => x.task === "dialogue").label, "unresolved");
  assert.equal(examples.find(x => x.task === "character").label, "unresolved");
});
