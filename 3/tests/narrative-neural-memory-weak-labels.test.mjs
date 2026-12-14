import test from "node:test";
import assert from "node:assert/strict";
import { hasCrossChapterLexicalAnchor } from "../dist/narrative-neural-memory-weak-labels.js";

test("detects a repeated distinctive person-like token across English chapters", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(
      ["The", "expedition", "reached", "valley", "Elizabeth"],
      ["Elizabeth", "returned", "before", "sunrise"],
      "en"
    ),
    true
  );
});

test("detects repeated segmented anchors in Chinese and Thai", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(
      ["诸葛亮", "安排", "军队"],
      ["后来", "诸葛亮", "部署", "军队"],
      "zh"
    ),
    true
  );
  assert.equal(
    hasCrossChapterLexicalAnchor(
      ["เจ้าพระยาพระคลัง", "กล่าว", "ไว้"],
      ["เจ้าพระยาพระคลัง", "กลับมา", "อีกครั้ง"],
      "th"
    ),
    true
  );
});

test("does not label unrelated chapters as lexical continuity", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(
      ["ship", "crossed", "northern", "sea", "harbor"],
      ["farmers", "planted", "rice", "beside", "mountain"],
      "en"
    ),
    false
  );
});

test("does not treat repeated high-frequency function words as a distinctive anchor", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(
      ["the", "and", "the", "and"],
      ["the", "and", "the", "and"],
      "en"
    ),
    false
  );
});

test("returns false when there is no explicitly ordered prior chapter", () => {
  assert.equal(hasCrossChapterLexicalAnchor([], ["Elizabeth", "returned"], "en"), false);
  assert.equal(hasCrossChapterLexicalAnchor(["Elizabeth"], [], "en"), false);
});


test("normalizes cross-chapter anchors with Turkish locale casing", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(["IĞDIRLAR"], ["ığdırlar"], "tr-TR"),
    true
  );
  assert.equal(
    hasCrossChapterLexicalAnchor(["İSTANBUL"], ["istanbul"], "tr-TR"),
    true
  );
});

test("normalizes Lithuanian dotted-i anchors and falls back for invalid locale tags", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(["I\u0301LGASLIS"], ["i\u0307\u0301lgaslis"], "lt-LT"),
    true
  );
  assert.equal(
    hasCrossChapterLexicalAnchor(["Elizabeth"], ["elizabeth"], "not_a_valid_locale"),
    true
  );
});


test("counts supplementary-plane Han characters as code points, not UTF-16 units", () => {
  assert.equal(
    hasCrossChapterLexicalAnchor(["𠀀𠀁"], ["𠀀𠀁"], "zh"),
    false
  );
});
