import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, writeFile, readFile, stat, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runPrivateExternalNarrativeTraining } from "../scripts/run-private-external-narrative-training.mjs";
import { prepareNarrativeNeuralWeakExternalPackage } from "../dist/index.js";

const permissions = {"download":true,"storage":true,"processing":true,"training":true,"evaluation":true,"commercialUse":true,"redistribution":false};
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
function fragment(id, split, workId, sequenceIndex, text) {
  return {
    id, text, genre: "fiction", language: "es", variant: "es-ES",
    provenance: {
      origin: "external-corpus", sourceId: "fixture-public-domain-source",
      workId, canonicalWorkId: workId, release: "fixture-release-1", licenseId: "public-domain",
      rightsVerified: true, rightsEvidenceUrl: "https://example.org/rights/work",
      jurisdiction: "Brazil",
      purpose: split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation",
      split
    },
    continuity: { continuityId: workId, sequenceIndex },
    variantReview: {
      status: "approved", reviewerReference: "fixture-locale-review",
      reviewedAt: "2026-12-07", method: "fixture exact-variant review",
      evidenceUrl: "https://example.org/variant/es-ES"
    },
    rightsManifest: {
      provider: "Fixture Public Domain Source", title: "Fixture Narrative Collection",
      authorOrRightsholder: "Public-domain authors",
      sourceUrl: "https://example.org/narratives", release: "fixture-release-1",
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
  const positive = "Captain Vega said yesterday, 'I remember the key,' because she opened the door; however, he returned.";
  const negative = "The blue vessel rests beside a silent mountain.";
  const rows = [];
  for (const split of ["train", "calibration", "test"]) {
    const workCount = split === "train" ? 8 : 1;
    for (let work = 0; work < workCount; work += 1) {
      const workId = split + "-story-" + work;
      rows.push(fragment(workId + "-chapter-0", split, workId, 0, positive));
      rows.push(fragment(workId + "-chapter-1", split, workId, 1, negative));
    }
  }
  return rows;
}
test("runs the private external narrative pipeline through weak labels, eight-head RNN and isolated evaluation", async () => {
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
    assert.equal(result.sourceFragments, 20);
    assert.equal(result.examples, 160);
    assert.equal(result.sourceCount, 1);
    assert.deepEqual(result.languages, ["es"]);
    assert.deepEqual(result.variants, ["es-ES"]);
    assert.equal(result.productionEligible, false);
    assert.equal(result.targetLocaleCoverage.targetLanguageCount, 30);
    assert.equal(result.targetLocaleCoverage.targetVariantCount, 97);
    assert.equal(result.targetLocaleCoverage.observedLanguageVariantCount, 1);
    assert.deepEqual(result.targetLocaleCoverage.missingLanguageVariants.length, 96);
    assert.deepEqual(Object.keys(result.localeTrainingReadiness), ["es/es-ES"]);
    assert.equal(typeof result.localeTrainingReadiness["es/es-ES"].trainReadyForAllTasks, "boolean");
    assert.ok(Array.isArray(result.localeTrainingReadiness["es/es-ES"].trainTasksMissingClassCoverage));
    const reportPath = join(outputDir, result.files.trainingReport);
    const checkpointPath = join(outputDir, result.files.checkpoint);
    const weakPackagePath = join(outputDir, result.files.weakPackage);
    const weakReportPath = join(outputDir, result.files.weakReport);
    const report = await readFile(reportPath, "utf8");
    const checkpoint = await readFile(checkpointPath, "utf8");
    const weakPackage = await readFile(weakPackagePath, "utf8");
    const weakReport = JSON.parse(await readFile(weakReportPath, "utf8"));
    const localeCoverage = weakReport.coverageByLanguageVariant["es/es-ES"];
    assert.equal(weakReport.targetLocaleCoverage.targetLanguageCount, 30);
    assert.equal(weakReport.targetLocaleCoverage.targetVariantCount, 97);
    assert.equal(weakReport.targetLocaleCoverage.observedLanguageVariantCount, 1);
    assert.deepEqual(weakReport.targetLocaleCoverage.observedLanguageVariants, ["es/es-ES"]);
    assert.equal(weakReport.targetLocaleCoverage.missingLanguageVariants.length, 96);
    assert.ok(weakReport.targetLocaleCoverage.missingLanguageVariants.includes("pt/pt-BR"));
    assert.ok(!weakReport.targetLocaleCoverage.missingLanguageVariants.includes("es/es-ES"));
    assert.equal(localeCoverage.sourceFragments, 20);
    assert.equal(localeCoverage.bySplit.train.sourceFragments, 16);
    assert.equal(localeCoverage.bySplit.calibration.sourceFragments, 2);
    assert.equal(localeCoverage.bySplit.test.sourceFragments, 2);
    for (const task of ["character","memory","event","dialogue","reference","temporal","causal","coherence"]) {
      const counts = localeCoverage.byTask[task];
      assert.equal(counts.signalPresent + counts.signalAbsent, 20);
      for (const split of ["train","calibration","test"]) {
        const splitCounts = localeCoverage.bySplit[split].byTask[task];
        assert.equal(splitCounts.signalPresent + splitCounts.signalAbsent, localeCoverage.bySplit[split].sourceFragments);
      }
    }
    assert.equal(typeof localeCoverage.trainReadyForAllTasks, "boolean");
    assert.ok(Array.isArray(localeCoverage.trainTasksMissingClassCoverage));
    assert.deepEqual(JSON.parse(report).examples, { total: 160, train: 128, calibration: 16, test: 16 });
    assert.deepEqual(JSON.parse(report).canonicalWorks, { total: 10, train: 8, calibration: 1, test: 1 });
    assert.doesNotMatch(report, /Captain Vega said yesterday/u);
    assert.doesNotMatch(checkpoint, /Captain Vega said yesterday/u);
    assert.match(weakPackage, /Captain Vega said yesterday/u);
    assert.equal((await stat(weakPackagePath)).mode & 0o777, 0o600);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("rejects impossible calendar dates instead of accepting Date.parse normalization", () => {
  for (const invalidDate of ["2026-02-29", "2026-02-31", "2026-04-31", "2026-13-01"]) {
    assert.throws(
      () => prepareNarrativeNeuralWeakExternalPackage(fragments(), invalidDate),
      /fecha ISO calendárica real/u
    );
  }
  assert.doesNotThrow(() => prepareNarrativeNeuralWeakExternalPackage(fragments(), "2026-12-07"));
});

test("rejects impossible calendar dates in independent rights, privacy and locale reviews", () => {
  const mutations = [
    ["rights-layer review", rows => { rows[0].rightsManifest.rightsLayers[0].rightsReview.reviewedAt = "2026-02-31"; }],
    ["privacy review", rows => { rows[0].rightsManifest.privacyReview.reviewedAt = "2026-02-29"; }],
    ["regional-variant review", rows => { rows[0].variantReview.reviewedAt = "2026-04-31"; }]
  ];
  for (const [label, mutate] of mutations) {
    const rows = structuredClone(fragments());
    mutate(rows);
    assert.throws(
      () => prepareNarrativeNeuralWeakExternalPackage(rows, "2026-12-07"),
      /manifiesto|variante|derechos|reviewedAt/iu,
      label
    );
  }
});

test("weak package preparation rejects canonical work aliases across splits", () => {
  const rows = fragments();
  const calibrationAlias = rows.find(row => row.provenance.split === "calibration");
  assert.ok(calibrationAlias);
  calibrationAlias.provenance.workId = "calibration-edition-alias";
  calibrationAlias.continuity.continuityId = "calibration-edition-alias";
  calibrationAlias.provenance.canonicalWorkId = "train-story-0";
  assert.throws(
    () => prepareNarrativeNeuralWeakExternalPackage(rows, "2026-12-07"),
    /obra canónica .*no puede cruzar particiones/u
  );
});

test("rejects edition or translation aliases of one canonical work across splits", async () => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-canonical-work-leakage-"));
  const corpusDir = join(root, "corpus");
  const outputDir = join(root, "private-output");
  await mkdir(corpusDir, { recursive: true, mode: 0o700 });
  const rows = fragments();
  const calibrationAlias = rows.find(row => row.provenance.split === "calibration");
  assert.ok(calibrationAlias);
  calibrationAlias.provenance.workId = "calibration-edition-alias";
  calibrationAlias.continuity.continuityId = "calibration-edition-alias";
  calibrationAlias.provenance.canonicalWorkId = "train-story-0";
  await writeFile(join(corpusDir, "fragments.jsonl"),
    rows.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
  try {
    await assert.rejects(
      runPrivateExternalNarrativeTraining({
        corpusDir, outputDir, runId: "canonical-work-leakage", generatedAt: "2026-12-07",
        config: { tokenSize: 16, hiddenSize: 8, maxTokens: 16, epochs: 1, seed: 7401 }
      }),
      /Fuga train\/calibration por obra canónica/u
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


test("rejects language and regional variant tags outside the authoritative 30/97 catalog", async () => {
  const root = await mkdtemp(join(tmpdir(), "comprension30-private-locale-rejection-"));
  const corpusDir = join(root, "corpus");
  const outputDir = join(root, "private-output");
  await mkdir(corpusDir, { recursive: true, mode: 0o700 });
  const rows = fragments();
  rows[0].variant = "es-MX-UNREVIEWED";
  await writeFile(join(corpusDir, "fragments.jsonl"),
    rows.map(row => JSON.stringify(row)).join("\n") + "\n", { mode: 0o600 });
  try {
    await assert.rejects(
      runPrivateExternalNarrativeTraining({
        corpusDir, outputDir, runId: "invalid-locale", generatedAt: "2026-12-07",
        config: { tokenSize: 16, hiddenSize: 8, maxTokens: 16, epochs: 1, seed: 7401 }
      }),
      /fuera del catálogo objetivo 30\/97/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
