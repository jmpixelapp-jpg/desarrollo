import test from "node:test";
import assert from "node:assert/strict";
import {
  trainNarrativeSequenceFromExternalPackage,
  parseNarrativeExternalPackageJsonl
} from "../scripts/train-narrative-neural-sequence-from-external-package.mjs";
import { NARRATIVE_NEURAL_SEQUENCE_TASKS } from "../dist/index.js";

function externalExample(id, task, label, split) {
  const purpose = split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
  const chapterIndex = NARRATIVE_NEURAL_SEQUENCE_TASKS.indexOf(task);
  const workId = split + "-story-" + label.slice(-1);
  return {
    id, task, text: "Fixture externo no publicable: " + task + " " + label,
    label, language: "es", variant: "es-ES",
    provenance: {
      origin: "external-corpus", sourceId: "test-source-cc0",
      workId, release: "fixture-release-1",
      licenseId: "CC0-1.0", rightsVerified: true,
      rightsEvidenceUrl: "https://example.org/rights",
      jurisdiction: "test-jurisdiction",
      purpose,
      split
    },
    continuity: { continuityId: workId, sequenceIndex: chapterIndex, sequenceOffset: chapterIndex },
    rightsManifest: {
      provider: "fixture-provider", title: "fixture-title", authorOrRightsholder: "fixture-rightsholder",
      sourceUrl: "https://example.org/source", release: "fixture-release-1",
      retrievedAt: "2026-12-07T00:00:00.000Z", checksumSha256: "a".repeat(64),
      textLicenseId: "CC0-1.0", annotationLicenseId: "CC0-1.0",
      rightsLayers: [{
        layer: "text", licenseId: "CC0-1.0", evidenceUrl: "https://example.org/rights/text",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-text",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "test-jurisdiction", evidenceUrl: "https://example.org/rights/text"
        },
        permissions: {
          download: true, storage: true, processing: true, training: true,
          evaluation: true, commercialUse: true, redistribution: false
        },
        attributionRequired: false
      },
      {
        layer: "underlying-work", licenseId: "CC0-1.0", evidenceUrl: "https://example.org/rights/work",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-underlying-work",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "test-jurisdiction", evidenceUrl: "https://example.org/rights/work"
        },
        permissions: {
          download: true, storage: true, processing: true, training: true,
          evaluation: true, commercialUse: true, redistribution: false
        },
        attributionRequired: false
      },
      {
        layer: "transcription", licenseId: "CC0-1.0", evidenceUrl: "https://example.org/rights/transcription",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-transcription",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "test-jurisdiction", evidenceUrl: "https://example.org/rights/transcription"
        },
        permissions: {
          download: true, storage: true, processing: true, training: true,
          evaluation: true, commercialUse: true, redistribution: false
        },
        attributionRequired: false
      },
      {
        layer: "annotation", licenseId: "CC0-1.0", evidenceUrl: "https://example.org/rights/annotations",
        rightsReview: {
          status: "approved", reviewerReference: "fixture-rights-reviewer-annotation",
          reviewedAt: "2026-12-06", method: "fixture-only independent layer review",
          jurisdiction: "test-jurisdiction", evidenceUrl: "https://example.org/rights/annotations"
        },
        permissions: {
          download: true, storage: true, processing: true, training: true,
          evaluation: true, commercialUse: true, redistribution: false
        },
        attributionRequired: false
      }],
      jurisdiction: "test-jurisdiction",
      permissions: {
        download: true, storage: true, processing: true, training: true,
        evaluation: true, commercialUse: true, redistribution: false
      },
      privacyReview: {
        status: "approved", reviewerReference: "fixture-reviewer", reviewedAt: "2026-12-07",
        evidenceUrl: "https://example.org/privacy", method: "fixture privacy review"
      },
      retention: "temporary-test-fixture", accessControl: "private-test",
      attributionRequired: false
    },
    variantReview: {
      status: "approved", reviewerReference: "fixture-locale-reviewer", reviewedAt: "2026-12-07",
      method: "fixture-only validation", evidenceUrl: "https://example.org/variant"
    },
    annotationProvenance: {
      status: "weak", method: "fixture-only weak labels", licenseId: "CC0-1.0",
      rightsVerified: true, rightsEvidenceUrl: "https://example.org/annotation-rights",
      reviewerReference: "fixture-annotation-reviewer", reviewedAt: "2026-12-07"
    }
  };
}
const packageRows = NARRATIVE_NEURAL_SEQUENCE_TASKS.flatMap(task => [
  externalExample("train-" + task + "-a", task, "class-a", "train"),
  externalExample("train-" + task + "-b", task, "class-b", "train"),
  externalExample("cal-" + task + "-a", task, "class-a", "calibration"),
  externalExample("cal-" + task + "-b", task, "class-b", "calibration"),
  externalExample("test-" + task + "-a", task, "class-a", "test"),
  externalExample("test-" + task + "-b", task, "class-b", "test")
]);

test("trains and evaluates the recurrent model from a rights-verified external package", () => {
  const result = trainNarrativeSequenceFromExternalPackage(packageRows, {
    tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 2, seed: 301207
  });
  assert.equal(result.report.examples.train, 16);
  assert.equal(result.report.examples.calibration, 16);
  assert.equal(result.report.examples.test, 16);
  assert.equal(result.report.sourceCount, 1);
  assert.equal(result.report.productionEligible, false);
  assert.equal(result.report.labelQuality, "external-weak-or-source-annotation-not-project-gold");
  assert.equal(result.model.exportArtifact().training.provenanceCounts["external-corpus"], 16);
  assert.equal(result.report.calibration.examples, 16);
  assert.equal(result.report.evaluation.examples, 16);
  assert.equal(result.report.privacy.rawTextWritten, false);
  assert.doesNotMatch(JSON.stringify(result.report), /Fixture externo no publicable/u);
});

test("rejects an external package with missing annotation rights", () => {
  const invalid = packageRows.map(row => ({ ...row, annotationProvenance: { ...row.annotationProvenance, rightsVerified: false } }));
  assert.throws(() => trainNarrativeSequenceFromExternalPackage(invalid), /Procedencia\/licencia de las etiquetas externas/u);
});

test("rejects train/test contamination by narrative work", () => {
  const contaminated = packageRows.map(row => ({
    ...row, provenance: { ...row.provenance }, continuity: { ...row.continuity }
  }));
  const trainingStory = contaminated.find(row => row.id === "train-character-a");
  const testStoryA = contaminated.find(row => row.id === "test-character-a");
  const testStoryB = contaminated.find(row => row.id === "test-character-b");
  testStoryA.provenance.workId = trainingStory.provenance.workId;
  testStoryA.continuity.continuityId = trainingStory.continuity.continuityId;
  testStoryA.continuity.sequenceIndex = 8;
  testStoryB.provenance.workId = trainingStory.provenance.workId;
  testStoryB.continuity.continuityId = trainingStory.continuity.continuityId;
  testStoryB.continuity.sequenceIndex = 9;
  assert.throws(() => trainNarrativeSequenceFromExternalPackage(contaminated, {
    tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 1, seed: 301208
  }), /Fuga train\/test por obra/u);
});

test("parses strict JSONL and rejects malformed or blank rows", () => {
  assert.deepEqual(parseNarrativeExternalPackageJsonl('{"id":"one"}\n{"id":"two"}\n'), [{ id: "one" }, { id: "two" }]);
  assert.throws(() => parseNarrativeExternalPackageJsonl('{"id":"one"}\n\n'), /Línea vacía/u);
  assert.throws(() => parseNarrativeExternalPackageJsonl('{"id":\n'), /JSON inválido/u);
});


test("rejects calibration/test work overlap before fitting or scoring",()=>{
  const contaminated=packageRows.map(row=>({
    ...row,provenance:{...row.provenance},continuity:{...row.continuity}
  }));
  const calibrationStory=contaminated.find(row=>row.id==="cal-character-a");
  const testStory=contaminated.find(row=>row.id==="test-character-a");
  calibrationStory.provenance.workId=testStory.provenance.workId;
  calibrationStory.continuity.continuityId=testStory.continuity.continuityId;
  calibrationStory.continuity.sequenceIndex=8;
  assert.throws(()=>trainNarrativeSequenceFromExternalPackage(contaminated,{
    tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301209
  }),/Fuga calibration\/test por obra/u);
});
