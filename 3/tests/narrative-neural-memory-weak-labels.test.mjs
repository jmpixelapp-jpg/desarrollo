import test from "node:test";
import assert from "node:assert/strict";
import { hasPriorContextLexicalAnchor } from "../dist/narrative-neural-memory-weak-labels.js";

test("detects a repeated distinctive person-like token across English chapters", () => {
  assert.equal(
    hasPriorContextLexicalAnchor(
      ["The", "expedition", "reached", "valley", "Elizabeth"],
      ["Elizabeth", "returned", "before", "sunrise"],
      "en"
    ),
    true
  );
});

test("detects repeated segmented anchors in Chinese and Thai", () => {
  assert.equal(
    hasPriorContextLexicalAnchor(
      ["诸葛亮", "安排", "军队"],
      ["后来", "诸葛亮", "部署", "军队"],
      "zh"
    ),
    true
  );
  assert.equal(
    hasPriorContextLexicalAnchor(
      ["เจ้าพระยาพระคลัง", "กล่าว", "ไว้"],
      ["เจ้าพระยาพระคลัง", "กลับมา", "อีกครั้ง"],
      "th"
    ),
    true
  );
});

test("requires two moderate lexical anchors or one long anchor in space-delimited languages",()=>{
  assert.equal(hasPriorContextLexicalAnchor(
    ["The","silver","lantern","hangs","beside","the","river"],
    ["silver","lantern","returned","before","sunrise"],
    "en"
  ),true);
  assert.equal(hasPriorContextLexicalAnchor(
    ["The","lantern","hangs","beside","the","river"],
    ["lantern","returned","before","sunrise"],
    "en"
  ),false);
  assert.equal(hasPriorContextLexicalAnchor(
    ["Mara","waits","beside","the","gate"],
    ["Mara","returned","before","sunrise"],
    "en"
  ),false);
});
test("does not label unrelated chapters as lexical continuity", () => {
  assert.equal(
    hasPriorContextLexicalAnchor(
      ["ship", "crossed", "northern", "sea", "harbor"],
      ["farmers", "planted", "rice", "beside", "mountain"],
      "en"
    ),
    false
  );
});

test("does not treat repeated high-frequency function words as a distinctive anchor", () => {
  assert.equal(
    hasPriorContextLexicalAnchor(
      ["the", "and", "the", "and"],
      ["the", "and", "the", "and"],
      "en"
    ),
    false
  );
});

test("returns false when there is no explicitly ordered prior chapter", () => {
  assert.equal(hasPriorContextLexicalAnchor([], ["Elizabeth", "returned"], "en"), false);
  assert.equal(hasPriorContextLexicalAnchor(["Elizabeth"], [], "en"), false);
});

test("normalizes Turkish anchors with locale-specific casing", () => {
  assert.equal(hasPriorContextLexicalAnchor(["IĞDIRLAR"], ["ığdırlar"], "tr-TR"), true);
  assert.equal(hasPriorContextLexicalAnchor(["İSTANBUL"], ["istanbul"], "tr-TR"), true);
});

test("normalizes Lithuanian dotted-i anchors and falls back for invalid locale tags", () => {
  assert.equal(
    hasPriorContextLexicalAnchor(["I\u0301LGASLIS"], ["i\u0307\u0301lgaslis"], "lt-LT"),
    true
  );
  assert.equal(
    hasPriorContextLexicalAnchor(["Elizabeth"], ["elizabeth"], "not_a_valid_locale"),
    true
  );
});

test("counts supplementary-plane Han characters as code points, not UTF-16 units", () => {
  assert.equal(
    hasPriorContextLexicalAnchor(["𠀀𠀁"], ["𠀀𠀁"], "zh"),
    false
  );
});
