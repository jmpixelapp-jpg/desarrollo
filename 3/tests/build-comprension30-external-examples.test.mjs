import test from "node:test";
import assert from "node:assert/strict";
import { buildLitBankExternalExamples } from "../scripts/build-comprension30-external-examples.mjs";

test("builds pinned, rights-verified LitBank training examples with exact span alignment", async () => {
  const built = await buildLitBankExternalExamples({ now: () => new Date("2026-12-06T12:00:00.000Z") });
  assert.ok(built.examples.length > 200);
  assert.equal(built.report.sourceId, "litbank-alice-chapter1-en");
  assert.equal(built.report.workId, "alice-adventures-in-wonderland-chapter-1");
  assert.equal(built.report.release, "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8");
  assert.equal(built.report.sourceCounts.coreferenceMentions, 452);
  assert.equal(built.report.sourceCounts.entityMentions, 75);
  assert.equal(built.report.sourceCounts.eventMentions, 93);
  assert.equal(built.report.sourceCounts.quotationTurns, 19);
  assert.equal(built.report.taskCounts.character, 75);
  assert.equal(built.report.taskCounts.dialogue, 38);
  assert.ok(built.report.taskCounts.reference > 0);
  assert.ok(built.report.taskCounts.memory > 0);
  assert.ok(built.examples.every(item => ["signal-present", "signal-absent"].includes(item.label)));
  assert.deepEqual(new Set(built.examples.filter(item => item.task === "reference").map(item => item.label)), new Set(["signal-present", "signal-absent"]));
  assert.deepEqual(new Set(built.examples.filter(item => item.task === "dialogue").map(item => item.label)), new Set(["signal-present", "signal-absent"]));
  assert.ok(built.report.taskCounts.event > 93);
  assert.ok(built.report.annotationStatusCounts["source-annotation"] > 0);
  assert.ok(built.report.annotationStatusCounts.weak > 0);
  assert.deepEqual(
    built.examples.every(item => item.provenance.origin === "external-corpus" &&
      item.provenance.split === "train" && item.provenance.purpose === "training" &&
      item.provenance.licenseId === "public-domain" &&
      item.rightsManifest.annotationLicenseId === "CC-BY-4.0" &&
      ["source-annotation", "weak"].includes(item.annotationProvenance.status) &&
      item.rightsManifest.permissions.commercialUse === true &&
      item.rightsManifest.permissions.redistribution === true),
    true
  );
  assert.ok(!["temporal", "causal", "coherence"].some(task => task in built.report.taskCounts));
  assert.match(built.report.privacyScreen, /automated-fictional-source-screen/u);
  assert.ok(built.report.excludedSources.some(source => source.includes("StorySparkQA")));
  assert.equal(built.examples.some(item => item.text.includes("chapter-1.txt")), false);
});

test("LitBank conversion never labels the single work as calibration or test", async () => {
  const built = await buildLitBankExternalExamples();
  assert.ok(built.examples.every(item => item.provenance.split === "train"));
  assert.equal(built.report.split, "train-only; one work; no external calibration or test examples");
  assert.ok(built.report.limitations.some(item => item.includes("not independently adjudicated")));
});
