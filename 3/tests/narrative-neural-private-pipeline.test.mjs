import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, stat, chmod, rm, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runPrivateExternalNarrativeTraining } from "../scripts/run-private-external-narrative-training.mjs";
import { preparePrivateWeakPackage } from "../scripts/prepare-narrative-neural-weak-external-package.mjs";

const permissions = {
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false
};

function rightsLayer(layer, licenseId) {
  const evidenceUrl = "https://example.org/rights/" + layer;
  return {
    layer, licenseId, evidenceUrl,
    rightsReview: {
      status: "approved", reviewerReference: "fixture-rights-review-" + layer,
      reviewedAt: "2026-12-07", method: "fixture-only independent layer review",
      jurisdiction: "Brazil", evidenceUrl
    },
    permissions: { ...permissions },
    attributionRequired: false
  };
}

function fragment(id, split, sequenceIndex, text, workIndex = 0) {
  const workId = split + "-story-" + workIndex;
  return {
    id, text, genre: "fiction", language: "es", variant: "es",
    provenance: {
      origin: "external-corpus", sourceId: "fixture-public-domain-source",
      workId, release: "fixture-release-1", licenseId: "public-domain",
      rightsVerified: true, rightsEvidenceUrl: "https://example.org/rights/work",
      jurisdiction: "Brazil",
      purpose: split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation",
      split
    },
    continuity: { continuityId: workId, sequenceIndex },
    rightsManifest: {
      provider: "Fixture Public Domain Source", title: "Fixture Narrative",
      authorOrRightsholder: "Public-domain author",
      sourceUrl: "https://example.org/narrative", release: "fixture-release-1",
      retrievedAt: "2026-12-07T00:00:00.000Z", checksumSha256: "a".repeat(64),
      textLicenseId: "public-domain", jurisdiction: "Brazil",
      permissions: { ...permissions },
      privacyReview: {
        status: "approved", reviewerReference: "fixture-privacy-review",
        reviewedAt: "2026-12-07", evidenceUrl: "https://example.org/privacy",
        method: "fixture-only privacy review"
      },
      retention: "private-test-only", accessControl: "restricted-test-mount",
      attributionRequired: false,
      rightsLayers: [
        rightsLayer("text", "public-domain"),
        rightsLayer("underlying-work", "public-domain"),
        rightsLayer("transcription", "CC0-1.0")
      ]
    }
  };
}

function fragments() {
  const positive = "Mr. Vega said yesterday that he remembered the key because the door opened; however, she returned.";
  const negative = "The blue vessel rests beside a silent mountain.";
  return [
    ...Array.from({ length: 8 }, (_, work) => [
      fragment("train-" + work + "-opening", "train", 0, positive, work),
      fragment("train-" + work + "-quiet", "train", 1, negative, work)
    ]).flat(),
    ...Array.from({ length: 2 }, (_, work) => [
      fragment("calibration-" + work + "-opening", "calibration", 0, positive, work),
      fragment("calibration-" + work + "-quiet", "calibration", 1, negative, work)
    ]).flat(),
    ...Array.from({ length: 2 }, (_, work) => [
      fragment("test-" + work + "-opening", "test", 0, positive, work),
      fragment("test-" + work + "-quiet", "test", 1, negative, work)
    ]).flat()
  ];
}

test("runs the private Area-2-fragments to eight-task RNN pipeline without exposing source text", async () => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-pipeline-"));
  const corpusDir = join(root, "corpus");
  const outputDir = join(root, "private-output");
  await mkdir(corpusDir, { recursive: true, mode: 0o700 });
  const rows = fragments();
  const sourceText = rows[0].text;
  await writeFile(join(corpusDir, "fragments.jsonl"),
    rows.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
  try {
    const result = await runPrivateExternalNarrativeTraining({
      corpusDir, outputDir, runId: "fixture-run-01", generatedAt: "2026-12-07",
      config: { tokenSize: 16, hiddenSize: 8, maxTokens: 16, epochs: 1, seed: 7401 }
    });
    assert.equal(result.status, "private-external-narrative-training-completed");
    assert.equal(result.sourceFragments, 24);
    assert.equal(result.examples, 192);
    assert.equal(result.sourceCount, 1);
    assert.equal(result.workCount, 12);
    assert.deepEqual(result.languages, ["es"]);
    assert.deepEqual(result.variants, ["es"]);
    assert.equal(result.productionEligible, false);

    const reportPath = join(outputDir, result.files.trainingReport);
    const checkpointPath = join(outputDir, result.files.checkpoint);
    const report = await readFile(reportPath, "utf8");
    const checkpoint = await readFile(checkpointPath, "utf8");
    const weakReport = await readFile(join(outputDir, result.files.weakReport), "utf8");
    const outputFiles = await readdir(outputDir);
    assert.deepEqual(JSON.parse(report).examples, { total: 192, train: 128, calibration: 32, test: 32 });
    assert.equal(report.includes(sourceText), false);
    assert.equal(checkpoint.includes("Mr. Vega said yesterday"), false);
    assert.equal(weakReport.includes("Mr. Vega said yesterday"), false);
    assert.equal(result.weakPackagePersisted, false);
    assert.equal(result.files.weakPackage, "deleted-after-training");
    assert.equal(outputFiles.some(name => name.endsWith("-weak-examples.jsonl")), false);
    assert.equal((await stat(reportPath)).mode & 0o777, 0o600);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("uses human-reviewed annotations for calibration and test without persisting examples", async t => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-human-reviewed-"));
  const corpusDir = join(root, "corpus");
  const outputDir = join(root, "output");
  const fixtureWeakDir = join(root, "fixture-weak");
  await mkdir(corpusDir, { recursive: true, mode: 0o700 });
  await mkdir(outputDir, { recursive: true, mode: 0o700 });
  await mkdir(fixtureWeakDir, { recursive: true, mode: 0o700 });
  t.after(() => rm(root, { recursive: true, force: true }));

  const rows = fragments();
  const sourceText = rows[0].text;
  const fragmentsPath = join(corpusDir, "fragments.jsonl");
  await writeFile(fragmentsPath, rows.map(row => JSON.stringify(row)).join("\n") + "\n", {
    encoding: "utf8", mode: 0o600, flag: "wx"
  });
  const weakFixturePath = join(fixtureWeakDir, "weak-examples.jsonl");
  const weakFixtureReport = join(fixtureWeakDir, "weak-report.json");
  await preparePrivateWeakPackage(fragmentsPath, weakFixturePath, weakFixtureReport, "2026-12-07");
  const examples = (await readFile(weakFixturePath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
  for (const example of examples) {
    if (example.provenance.split !== "train") {
      example.annotationProvenance = {
        ...example.annotationProvenance,
        status: "source-annotation",
        method: "human-native-speaker-annotation-review",
        reviewerReference: "human-reviewer-" + example.provenance.split,
        reviewedAt: "2026-12-07"
      };
    }
  }
  await writeFile(join(corpusDir, "examples.jsonl"), examples.map(example => JSON.stringify(example)).join("\n") + "\n", {
    encoding: "utf8", mode: 0o600, flag: "wx"
  });

  const result = await runPrivateExternalNarrativeTraining({
    corpusDir, outputDir, runId: "human-source-annotation-001", generatedAt: "2026-12-07",
    inputKind: "reviewed-examples",
    config: { epochs: 1, hiddenSize: 12, tokenSize: 24, maxTokens: 64 }
  });
  assert.equal(result.labelQuality, "human-source-annotations-in-calibration-and-test");
  assert.equal(result.goldCalibrationExamples, 32);
  assert.equal(result.goldTestExamples, 32);
  assert.equal(result.weakTrainExamples, 128);
  assert.equal(result.productionEligible, false);
  assert.equal(result.weakPackagePersisted, false);
  assert.equal(result.files.weakPackage, "not-generated");
  const reviewReport = await readFile(join(outputDir, result.files.labelReport), "utf8");
  assert.equal(reviewReport.includes(sourceText), false);
  assert.equal((await readdir(outputDir)).some(name => name.endsWith("examples.jsonl")), false);
});

test("rejects weak-only calibration and test labels in the human-reviewed path", async t => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-gold-reject-"));
  const corpusDir = join(root, "corpus");
  const outputDir = join(root, "output");
  const fixtureWeakDir = join(root, "fixture-weak");
  await mkdir(corpusDir, { recursive: true, mode: 0o700 });
  await mkdir(outputDir, { recursive: true, mode: 0o700 });
  await mkdir(fixtureWeakDir, { recursive: true, mode: 0o700 });
  t.after(() => rm(root, { recursive: true, force: true }));
  const fragmentsPath = join(corpusDir, "fragments.jsonl");
  await writeFile(fragmentsPath, fragments().map(row => JSON.stringify(row)).join("\n") + "\n", {
    encoding: "utf8", mode: 0o600, flag: "wx"
  });
  const weakPath = join(fixtureWeakDir, "weak-examples.jsonl");
  await preparePrivateWeakPackage(fragmentsPath, weakPath, join(fixtureWeakDir, "weak-report.json"), "2026-12-07");
  await writeFile(join(corpusDir, "examples.jsonl"), await readFile(weakPath), {
    mode: 0o600, flag: "wx"
  });
  await assert.rejects(
    runPrivateExternalNarrativeTraining({
      corpusDir, outputDir, runId: "reject-weak-reviewed", inputKind: "reviewed-examples"
    }),
    /calibration debe contener exclusivamente anotaciones humanas\/source-annotation/u
  );
});

test("rejects private corpus files readable by group or other users", async () => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-mode-"));
  const corpusDir = join(root, "corpus");
  const outputDir = join(root, "private-output");
  await mkdir(corpusDir, { recursive: true, mode: 0o700 });
  const input = join(corpusDir, "fragments.jsonl");
  await writeFile(input, JSON.stringify(fragment("private-mode", "train", 0, "A short source fragment.")) + "\n", { mode: 0o600 });
  await chmod(input, 0o644);
  try {
    await assert.rejects(
      runPrivateExternalNarrativeTraining({ corpusDir, outputDir, runId: "public-mode" }),
      /permisos privados/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects overlapping corpus and private-output mounts before reading source data", async () => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-overlap-"));
  try {
    await assert.rejects(
      runPrivateExternalNarrativeTraining({
        corpusDir: root, outputDir: join(root, "nested-output"), runId: "invalid-overlap"
      }),
      /no pueden coincidir ni contenerse/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
