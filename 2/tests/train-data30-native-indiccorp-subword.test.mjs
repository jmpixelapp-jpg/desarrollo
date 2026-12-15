import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../scripts/train-data30-native-indiccorp-subword.mjs", import.meta.url), "utf8");

test("native IndicCorp DATA-30 trainer stays inside Area 2 and pins the approved CC0 source", () => {
  assert.equal(source.includes("../../3/"), false);
  assert.equal(source.includes("COMPRENSION30_"), false);
  assert.match(source, /ai4bharat-indiccorp-v2-5k/u);
  assert.match(source, /cc702752758fc4ee2c62ce0bdd1e7a0acbb8b0eb/u);
  assert.match(source, /ba983aa616ed26c2e59691043ad01b3cdb429e2f/u);
  assert.match(source, /balanceSourceFamilies:\s*true/u);
  assert.match(source, /training\.samplesBySource\?\.\[SOURCE_ID\]/u);
  assert.match(source, /source:\s*"project-owned-test-split-only"/u);
  assert.match(source, /productionEligible:\s*false/u);
});

test("native IndicCorp trainer keeps external text train-only and private", () => {
  assert.match(source, /const externalTrain = external\.documents\.map/u);
  assert.match(source, /split:\s*"train"/u);
  assert.match(source, /externalExamplesUsed:\s*0/u);
  assert.match(source, /sourceSha256: row\.textSha256/u);
  assert.match(source, /rawTextPublished:\s*false/u);
  assert.match(source, /documentIdsPublished:\s*false/u);
});
