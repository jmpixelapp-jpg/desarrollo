import test from "node:test";
import assert from "node:assert/strict";
import { hasCrossChapterLexicalAnchor } from "../dist/narrative-neural-memory-weak-labels.js";

test("detects a repeated distinctive person-like anchor across English chapters", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(
      "The expedition reached the valley. Elizabeth carried the old map.",
      "Elizabeth returned before sunrise with the map."
    ),
    true
  );
});

test("detects repeated short names in scripts without whitespace segmentation", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor("诸葛亮安排了军队。", "后来诸葛亮再次出现。"),
    true
  );
  assert.equal(
    hasCrossChapterLexicalAnchor("เจ้าพระยาพระคลังกล่าวไว้", "เจ้าพระยาพระคลังกลับมาอีกครั้ง"),
    true
  );
});

test("does not label unrelated chapters as lexical continuity", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(
      "The ship crossed the northern sea and reached the harbor.",
      "A farmer planted rice beside the mountain."
    ),
    false
  );
});

test("does not treat repeated high-frequency function words as a distinctive anchor", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(
      "the and the and the and the and",
      "the and the and the and the and"
    ),
    false
  );
});

test("returns false when there is no explicitly ordered prior chapter", () => {
  assert.equal(hasCrossChapterLexicalAnchor("", "Elizabeth returned with the map."), false);
  assert.equal(hasCrossChapterLexicalAnchor(undefined, "Elizabeth returned with the map."), false);
});
