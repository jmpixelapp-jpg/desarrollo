import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { auditCommonVoiceLocaleIntake } from "../scripts/audit-common-voice-locale-intake.mjs";

test("DATA-136 Common Voice/Mozilla intake remains explicitly disabled", async () => {
  await assert.rejects(auditCommonVoiceLocaleIntake({
    inputDirectory:"/must/not/be/read",
    manifestPath:"/must/not/be/read.json"
  }), {code:"SOURCE_NOT_ALLOWLISTED"});
  const registry = JSON.parse(await readFile(new URL("../data/external-training-sources/registry.json", import.meta.url), "utf8"));
  assert.equal(registry.sources.some(source => source.datasetId === "mozilla-common-voice"), false);
  assert.deepEqual(registry.excludedDatasets, ["mozilla-common-voice"]);
});
