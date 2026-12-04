import test from "node:test";
import assert from "node:assert/strict";
import {
  discoverProjectOwnedTests,
  isProjectOwnedTestFile,
} from "../scripts/run-project-owned-tests.mjs";

test("project-owned test discovery keeps runtime and policy regression suites", () => {
  for (const fileName of [
    "runtime-30-integration.test.mjs",
    "language-document-runtime.test.mjs",
    "language-segmenter.test.mjs",
    "external-corpus-policy-hard-stop.test.mjs",
    "project-external-corpus-authorization.test.mjs",
  ]) {
    assert.equal(isProjectOwnedTestFile(fileName), true, fileName);
  }
});

test("project-owned test discovery excludes retired external corpus operations", () => {
  for (const fileName of [
    "cc0-test-corpus.test.mjs",
    "common-voice-transcript-import.test.mjs",
    "download-and-import-common-voice.test.mjs",
    "external-corpus-language-source-signals.test.mjs",
    "external-corpus-quality-audit.test.mjs",
    "external-training-reader.test.mjs",
    "language-corpus-jsonl.test.mjs",
    "prepare-and-train-external-corpus-profiles.test.mjs",
    "prepare-ud-word-segmentation-profiles.test.mjs",
    "private-external-training-preparation.test.mjs",
    "read-conllu-word-segmentation-corpus.test.mjs",
    "runtime-on-external-corpus-audit.test.mjs",
    "tatoeba-corpus-acquisition.test.mjs",
    "tatoeba-corpus-regression.test.mjs",
    "ud-word-segmentation-catalog.test.mjs",
  ]) {
    assert.equal(isProjectOwnedTestFile(fileName), false, fileName);
  }
});

test("project-owned discovery returns a stable sorted file set and an explicit exclusion count", async () => {
  const { included, excluded } = await discoverProjectOwnedTests();
  assert.ok(included.includes("project-owned-test-runner.test.mjs"));
  assert.ok(included.includes("runtime-30-integration.test.mjs"));
  assert.ok(included.includes("external-corpus-policy-hard-stop.test.mjs"));
  assert.ok(excluded.includes("tatoeba-corpus-acquisition.test.mjs"));
  assert.deepEqual(included, [...included].sort());
  assert.deepEqual(excluded, [...excluded].sort());
  assert.ok(included.length > 100);
  assert.ok(excluded.length > 0);
});
