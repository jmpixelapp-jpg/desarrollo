import test from "node:test";
import assert from "node:assert/strict";
import {classifyData30Rights} from "../scripts/data30-rights-policy.mjs";

test("admits an explicit CC0-1.0 declaration",()=>{
  assert.equal(classifyData30Rights("Language: English\nLicense: CC0-1.0","https://creativecommons.org/publicdomain/zero/1.0/").classification,"AUTO_ADMISSIBLE_PD_CC0");
});
test("admits an explicit public-domain declaration",()=>{
  assert.equal(classifyData30Rights("Language: English\nLicense: Public Domain","Public domain").classification,"AUTO_ADMISSIBLE_PD_CC0");
});
test("does not admit CC BY 4.0",()=>{
  assert.notEqual(classifyData30Rights("Language: English\nLicense: CC BY 4.0","CC BY 4.0").classification,"AUTO_ADMISSIBLE_PD_CC0");
});
test("does not admit CC BY-SA 4.0",()=>{
  assert.notEqual(classifyData30Rights("Language: English\nLicense: CC0-1.0","CC BY-SA 4.0").classification,"AUTO_ADMISSIBLE_PD_CC0");
});
test("does not admit NC or ND even if README claims CC0",()=>{
  assert.equal(classifyData30Rights("License: CC0-1.0","CC BY-NC-SA 4.0").classification,"EXCLUDED_NON_PD_CC0_OR_RESTRICTIVE");
  assert.equal(classifyData30Rights("License: CC0-1.0","CC BY-ND 4.0").classification,"EXCLUDED_NON_PD_CC0_OR_RESTRICTIVE");
});
test("keeps missing and ambiguous licenses out",()=>{
  assert.equal(classifyData30Rights("Language: English","").classification,"REVIEW_REQUIRED");
  assert.equal(classifyData30Rights("License: Custom research license","").classification,"REVIEW_REQUIRED");
});
