import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TARGET_CORPUS_LANGUAGES } from "../dist/multilingual-corpus-readiness.js";

const path = new URL("../data/human-elicitation-prompts-30/prompts.jsonl", import.meta.url);
const prompts = readFileSync(path, "utf8").trimEnd().split(String.fromCharCode(10)).map(line => JSON.parse(line));

test("provides one independently authored elicitation prompt for each of the 30 base languages", () => {
  assert.equal(prompts.length, 30);
  assert.deepEqual(prompts.map(item => item.language), [...TARGET_CORPUS_LANGUAGES]);
  assert.equal(new Set(prompts.map(item => item.promptId)).size, 30);
});

test("keeps prompts distinct from human responses and empirical corpus records", () => {
  for (const item of prompts) {
    assert.equal(item.materialClass, "project-authored-unreviewed");
    assert.equal(item.authorship, "assistant-authored-original-elicitation-prompt");
    assert.equal(item.status, "awaiting-human-response");
    assert.equal(item.countsAsHumanCorpus, false);
    assert.equal(item.thirdPartyMaterial, false);
    assert.equal(item.translatedFromSharedSeed, false);
    assert.equal(item.independentLanguageReview, "pending");
  }
});

test("each prompt has a distinct task and privacy, consent and originality guidance", () => {
  assert.equal(new Set(prompts.map(item => item.task)).size, 30);
  for (const item of prompts) {
    assert.ok(item.prompt.length >= 30, item.language);
    assert.match(item.responseGuidance.originality, /own words/u);
    assert.match(item.responseGuidance.privacy, /Do not include/u);
    assert.match(item.responseGuidance.consent, /voluntary/u);
    assert.equal(item.responseGuidance.length, "120–250 words, or an equivalent natural length for the writing system and task.");
  }
});
