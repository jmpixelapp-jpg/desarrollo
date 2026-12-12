import test from "node:test";
import assert from "node:assert/strict";
import {
  trainNarrativeSequenceFromExternalPackage,
  parseNarrativeExternalPackageJsonl
} from "../scripts/train-narrative-neural-sequence-from-external-package.mjs";
import { NARRATIVE_NEURAL_SEQUENCE_TASKS } from "../dist/index.js";

function externalExample(id, task, label, split, sequenceIndex = 0, workSuffix = "") {
  const purpose = split === "train" ? "training" : split === "calibration" ? "calibration" : "evaluation";
  const chapterIndex = NARRATIVE_NEURAL_SEQUENCE_TASKS.indexOf(task);
  const workId = split + "-story-" + task + "-" + label.slice(-1) + (workSuffix ? "-" + workSuffix : "");
  return {
    id, task, text: "Fixture externo no publicable: " + task + " " + label,
    label, language: "es", variant: "es-ES",
    provenance: {
      origin: "external-corpus", sourceId: "wikimedia-wikisource",
      workId, release: "fixture-release-1",
      licenseId: "CC0-1.0", rightsVerified: true,
      rightsEvidenceUrl: "https://example.org/rights",
      jurisdiction: "test-jurisdiction",
      purpose,
      split
    },
    continuity: {
      continuityId: workId, sequenceIndex, sequenceOffset: chapterIndex + sequenceIndex * 100,
      sequenceScope: {
        sequenceIndexes: [0, 1], evidenceUrl: "https://example.org/source-table-of-contents",
        reviewerReference: "fixture-sequence-reviewer", reviewedAt: "2026-12-07",
        method: "fixture-only complete table-of-contents review"
      }
    },
    rightsManifest: {
      provider: "Wikisource", title: "fixture-title", authorOrRightsholder: "fixture-rightsholder",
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
  externalExample("train-" + task + "-a-0", task, "class-a", "train", 0),
  externalExample("train-" + task + "-a-1", task, "class-a", "train", 1),
  externalExample("train-" + task + "-b-0", task, "class-b", "train", 0),
  externalExample("train-" + task + "-b-1", task, "class-b", "train", 1),
  externalExample("train-" + task + "-a-2", task, "class-a", "train", 0, "second"),
  externalExample("train-" + task + "-a-3", task, "class-a", "train", 1, "second"),
  externalExample("train-" + task + "-b-2", task, "class-b", "train", 0, "second"),
  externalExample("train-" + task + "-b-3", task, "class-b", "train", 1, "second"),
  externalExample("cal-" + task + "-a-0", task, "class-a", "calibration", 0),
  externalExample("cal-" + task + "-a-1", task, "class-a", "calibration", 1),
  externalExample("cal-" + task + "-b-0", task, "class-b", "calibration", 0),
  externalExample("cal-" + task + "-b-1", task, "class-b", "calibration", 1),
  externalExample("cal-" + task + "-a-2", task, "class-a", "calibration", 0, "second"),
  externalExample("cal-" + task + "-a-3", task, "class-a", "calibration", 1, "second"),
  externalExample("cal-" + task + "-b-2", task, "class-b", "calibration", 0, "second"),
  externalExample("cal-" + task + "-b-3", task, "class-b", "calibration", 1, "second"),
  externalExample("test-" + task + "-a-0", task, "class-a", "test", 0),
  externalExample("test-" + task + "-a-1", task, "class-a", "test", 1),
  externalExample("test-" + task + "-b-0", task, "class-b", "test", 0),
  externalExample("test-" + task + "-b-1", task, "class-b", "test", 1),
  externalExample("test-" + task + "-a-2", task, "class-a", "test", 0, "second"),
  externalExample("test-" + task + "-a-3", task, "class-a", "test", 1, "second"),
  externalExample("test-" + task + "-b-2", task, "class-b", "test", 0, "second"),
  externalExample("test-" + task + "-b-3", task, "class-b", "test", 1, "second")
]);

test("trains and evaluates the recurrent model from a rights-verified external package", () => {
  const result = trainNarrativeSequenceFromExternalPackage(packageRows, {
    tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 2, seed: 301207
  });
  assert.equal(result.report.examples.train, 64);
  assert.equal(result.report.examples.calibration, 64);
  assert.equal(result.report.examples.test, 64);
  assert.equal(result.report.sourceCount, 1);
  assert.equal(result.report.productionEligible, false);
  assert.equal(result.report.labelQuality, "external-weak-or-source-annotation-not-project-gold");
  assert.equal(result.model.exportArtifact().training.provenanceCounts["external-corpus"], 64);
  assert.equal(result.report.calibration.examples, 64);
  assert.equal(result.report.evaluation.examples, 64);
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
  const trainingStory = contaminated.find(row => row.id === "train-character-a-0");
  const testStoryA = contaminated.find(row => row.id === "test-character-a-0");
  const testStoryB = contaminated.find(row => row.id === "test-character-b-0");
  testStoryA.provenance.workId = trainingStory.provenance.workId;
  testStoryA.continuity.continuityId = trainingStory.continuity.continuityId;
  testStoryA.continuity.sequenceIndex = 0;
  testStoryA.continuity.sequenceOffset = 900000;
  testStoryB.provenance.workId = trainingStory.provenance.workId;
  testStoryB.continuity.continuityId = trainingStory.continuity.continuityId;
  testStoryB.continuity.sequenceIndex = 1;
  testStoryB.continuity.sequenceOffset = 900001;
  assert.throws(() => trainNarrativeSequenceFromExternalPackage(contaminated, {
    tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 1, seed: 301208
  }), /Fuga train\/test por obra/u);
});

test("accepts a complete source-reviewed sequence with non-zero and non-contiguous chapter indexes", () => {
  const sourceIndexed = packageRows.map(row => ({
    ...row, provenance: { ...row.provenance }, continuity: {
      ...row.continuity,
      sequenceIndex: row.continuity.sequenceIndex === 0 ? 1 : 3,
      sequenceScope: { ...row.continuity.sequenceScope, sequenceIndexes: [1, 3] }
    }
  }));
  const result = trainNarrativeSequenceFromExternalPackage(sourceIndexed, {
    tokenSize: 24, hiddenSize: 12, maxTokens: 32, epochs: 1, seed: 301210
  });
  assert.equal(result.report.examples.train, 64);
});
test("rejects missing chapters against the source-reviewed inventory in train, calibration and test", () => {
  for (const split of ["train", "calibration", "test"]) {
    const workId = packageRows.find(row =>
      row.provenance.split === split && row.task === "event" && row.label === "class-a").provenance.workId;
    const missingOpening = packageRows.filter(row =>
      !(row.provenance.workId === workId && row.continuity.sequenceIndex === 0));
    assert.throws(
      () => trainNarrativeSequenceFromExternalPackage(missingOpening),
      /no coinciden con el inventario de secuencia verificado/u
    );
    const missingEnding = packageRows.filter(row =>
      !(row.provenance.workId === workId && row.continuity.sequenceIndex === 1));
    assert.throws(
      () => trainNarrativeSequenceFromExternalPackage(missingEnding),
      /no coinciden con el inventario de secuencia verificado/u
    );
  }
});

test("requires each calibration and test class to span at least two independent works", () => {
  for (const split of ["calibration", "test"]) {
    const oneWorkForClass = packageRows.map(row => ({
      ...row, provenance: { ...row.provenance }, continuity: { ...row.continuity }
    }));
    const selected = oneWorkForClass.filter(row =>
      row.provenance.split === split && row.task === "event" && row.label === "class-a");
    const firstWork = selected[0].provenance.workId;
    for (const row of selected.slice(2)) {
      row.provenance.workId = firstWork;
      row.continuity.continuityId = firstWork;
      row.continuity.sequenceOffset += 1000;
    }
    assert.throws(() => trainNarrativeSequenceFromExternalPackage(oneWorkForClass), 
      new RegExp("clase .* requiere ejemplos de al menos dos obras distintas en " + split));
  }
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
  const calibrationStory=contaminated.find(row=>row.id==="cal-character-a-0");
  const testStory=contaminated.find(row=>row.id==="test-character-a-0");
  calibrationStory.provenance.workId=testStory.provenance.workId;
  calibrationStory.continuity.continuityId=testStory.continuity.continuityId;
  calibrationStory.continuity.sequenceIndex=0;
  calibrationStory.continuity.sequenceOffset=900000;
  assert.throws(()=>trainNarrativeSequenceFromExternalPackage(contaminated,{
    tokenSize:24,hiddenSize:12,maxTokens:32,epochs:1,seed:301209
  }),/Fuga calibration\/test por obra/u);
});

test("requires eight distinct training works and two works per narrative task", () => {
  const tooFewWorks = packageRows.map(row => ({
    ...row,
    provenance: { ...row.provenance },
    continuity: { ...row.continuity }
  }));
  const trainRows = tooFewWorks.filter(row => row.provenance.split === "train");
  const retainedWorks = new Set(trainRows.map(row => row.provenance.workId).slice(0, 4));
  for (const [index, row] of trainRows.entries()) {
    if (!retainedWorks.has(row.provenance.workId)) {
      row.provenance.workId = "train-shared-work";
      row.continuity.continuityId = "train-shared-work";
      row.continuity.sequenceOffset = index * 10 + row.continuity.sequenceIndex;
    }
  }
  assert.throws(() => trainNarrativeSequenceFromExternalPackage(tooFewWorks), /al menos ocho obras/u);

  const oneWorkForTask = packageRows.map(row => ({
    ...row,
    provenance: { ...row.provenance },
    continuity: { ...row.continuity }
  }));
  const eventTrain = oneWorkForTask.filter(row => row.provenance.split === "train" && row.task === "event");
  const eventWork = eventTrain[0].provenance.workId;
  for (const [index, row] of eventTrain.entries()) {
    row.provenance.workId = eventWork;
    row.continuity.continuityId = eventWork;
    row.continuity.sequenceOffset = index * 10 + row.continuity.sequenceIndex;
  }
  assert.throws(() => trainNarrativeSequenceFromExternalPackage(oneWorkForTask), /al menos dos obras distintas/u);
});

test("requires each training class to span multiple works and every evaluation split to cover all classes",()=>{
  const oneWorkPerClass=packageRows.map(row=>({
    ...row,provenance:{...row.provenance},continuity:{...row.continuity}
  }));
  for(const row of oneWorkPerClass.filter(item=>item.provenance.split==="train")){
    if(row.provenance.workId.endsWith("-second")){
      row.provenance.workId=row.provenance.workId.replace(/-second$/u,"");
      row.continuity.continuityId=row.provenance.workId;
    }
  }
  assert.throws(()=>trainNarrativeSequenceFromExternalPackage(oneWorkPerClass),/clase .* requiere ejemplos de al menos dos obras/u);

  const missingHoldoutClass=packageRows.filter(row=>!(
    row.provenance.split==="test"&&row.task==="causal"&&row.label==="class-b"
  ));
  assert.throws(()=>trainNarrativeSequenceFromExternalPackage(missingHoldoutClass),/no cubre exactamente las clases de causal/u);
});
