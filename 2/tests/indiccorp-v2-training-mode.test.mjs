import test from "node:test";
import assert from "node:assert/strict";
import { isIndicCorpV2TrainingRequested } from "../scripts/indiccorp-v2-training-mode.mjs";

test("IndicCorpV2 can be requested independently of Tatoeba and Wikisource", () => {
  assert.equal(isIndicCorpV2TrainingRequested({
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "1"
  }), true);
});

test("IndicCorpV2 remains disabled by default when no source is explicitly selected", () => {
  assert.equal(isIndicCorpV2TrainingRequested({}), false);
  assert.equal(isIndicCorpV2TrainingRequested({
    DATA30_ENABLE_INDICCORP_V2_TRAINING: "true"
  }), false);
});

test("combined historical training inputs continue to enable IndicCorpV2", () => {
  assert.equal(isIndicCorpV2TrainingRequested({
    COMPRENSION30_TATOEBA_PREPARED: "/private/tatoeba.jsonl"
  }), true);
  assert.equal(isIndicCorpV2TrainingRequested({
    COMPRENSION30_TATOEBA_REPORT: "/private/tatoeba-report.json"
  }), true);
  assert.equal(isIndicCorpV2TrainingRequested({
    COMPRENSION30_EXTERNAL_PACKAGE: "/private/external.jsonl"
  }), true);
});
