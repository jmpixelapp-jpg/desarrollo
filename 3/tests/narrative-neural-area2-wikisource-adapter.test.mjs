import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  buildNarrativeExternalExamplesFromArea2Wikisource,
  runArea2WikisourceNarrativePackagePreparation
} from "../scripts/prepare-narrative-neural-external-package.mjs";
import { validateNarrativeNeuralRightsReviewedExternalPackage } from "../dist/index.js";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";

const rightsUrl = "https://en.wikisource.org/wiki/Help:Public_domain";
function makeRecord(sourceRecordId, pageId, revisionId, text) {
  return {
    schemaVersion: "1.0.0", documentId: "wikimedia-wikisource-test-" + sourceRecordId,
    datasetId: "wikimedia-wikisource", datasetVersion: "test-release-1",
    baseLanguage: "en", languageTag: "en", languageTagWasExplicit: true,
    sourceLanguageCode: "en", sourceDateModified: "2026-12-06T00:00:00Z",
    textType: "document", collection: "wikisource-page-html-extract",
    title: "The Old Bridge", creator: "Example Author",
    sourceRecordId, sourceUrl: "https://en.wikisource.org/wiki/The_Old_Bridge",
    license: "cc0-1.0", attributionRequired: false, attribution: null,
    textSha256: createHash("sha256").update(text,"utf8").digest("hex"),
    speakerMetadataIncluded: false, audioIncluded: false, text,
    wikisource: {
      pageId, revisionId, revisionTimestamp: "2026-12-06T00:00:00Z",
      canonicalTitle: "The Old Bridge", contentModel: "wikitext",
      platformLicenseTitle: "CC0 1.0", platformLicenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      workLicense: "public-domain",
      workLicenseEvidenceUrl: rightsUrl, transcriptionLicense: "cc0-1.0",
      transcriptionLicenseEvidence: "mediawiki-rest-page-license-metadata",
      rightsReview: {
        status: "approved", reviewMethod: "assistant-ai-evidence-review",
        assurance: "assistant-ai-reviewed-not-human-or-legal-certification",
        jurisdiction: "Brazil", reviewerReference: "assistant-ai",
        reviewedAt: "2026-12-06", evidenceUrl: rightsUrl, evidenceReference: "fixture-work-review",
        reviewBasis: "AI-reviewed the exact historical work, its author, publication evidence, and the Brazilian public-domain term; the source page and work evidence are recorded separately.",
        confidence: "high"
      },
      reviewedSourcePin: {
        expectedPageId: pageId, expectedRevisionId: revisionId,
        expectedTranscriptionLicenseId: "cc0-1.0", status: "exact-match"
      },
      sourceEdition: "en", variantReview: null,
      variantReviewAssurance: "not-applicable-base-tag",
      extractionMethod: "mediawiki-rest-html-to-plain-text",
      extractorVersion: "0.3.0", codePointCount: Array.from(text).length
    }
  };
}
const narrative = [
  "Mara remembered the promise and told the captain that the bridge was closed because the river had risen.",
  "At dawn, the travellers crossed the empty square. The old gate stood open, and the rain had stopped."
].join("\n\n");
function manifestFor(records) {
  return {
    schemaVersion: "1.0.0", datasetId: "wikimedia-wikisource",
    datasetVersion: "test-release-1", retrievedAt: "2026-12-07T00:00:00.000Z",
    records: records.map((record,index)=>({
      sourceRecordId: record.sourceRecordId, workId: "the-old-bridge",
      sequenceIndex: index + 1, sequenceBaseOffset: (index + 1) * 100000,
      split: "train"
    })),
    privacyReviews: [{
      workId: "the-old-bridge", status: "approved",
      reviewerReference: "assistant-ai", reviewedAt: "2026-12-06",
      evidenceUrl: rightsUrl, method: "assistant-ai-privacy-evidence-review",
      assurance: "assistant-ai-reviewed-not-human-or-legal-certification",
      reviewBasis: "AI reviewed the complete source work for personal contact information and sensitive private details; the automated email and telephone screen is an additional control.",
      confidence: "high"
    }]
  };
}
test("reads private Area2 JSONL records separated by bare CR", async () => {
  const privateRoot = await mkdtemp(path.join(tmpdir(), "comprension30-area2-cr-jsonl-"));
  try {
    const records = [
      makeRecord("cr-page-1", 120, 220, narrative),
      makeRecord("cr-page-2", 121, 221, narrative)
    ];
    const inputPath = path.join(privateRoot, "prepared-training.jsonl");
    const sequenceManifestPath = path.join(privateRoot, "sequence-manifest.json");
    const outputPath = path.join(privateRoot, "narrative-package.jsonl");
    const reportPath = path.join(privateRoot, "narrative-report.json");
    await writeFile(inputPath, records.map(item => JSON.stringify(item)).join("\r") + "\r", "utf8");
    await writeFile(sequenceManifestPath, JSON.stringify(manifestFor(records)), "utf8");
    const result = await runArea2WikisourceNarrativePackagePreparation({
      inputPath, sequenceManifestPath, outputPath, reportPath
    });
    assert.equal(result.status, "area2-wikisource-narrative-package-prepared");
    assert.equal(result.sourceRecords, 2);
    assert.equal(result.examples, 2 * 2 * 8);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});

test("rejects corpus inputs from ordinary repository paths while keeping private outputs outside",async()=>{
  const repositoryFile=fileURLToPath(import.meta.url);
  const outputRoot=path.join(tmpdir(),"comprension30-path-guard-"+process.pid);
  await assert.rejects(
    runArea2WikisourceNarrativePackagePreparation({
      inputPath:repositoryFile, sequenceManifestPath:repositoryFile,
      outputPath:path.join(outputRoot,"package.jsonl"),
      reportPath:path.join(outputRoot,"report.json")
    }),
    /solo puede estar dentro de 2\x2f\.private-training-corpus o fuera del repositorio/u
  );
});
test("accepts pinned work split sequence manifest schema 1.1",()=>{
  const records=[makeRecord("page-pinned-1",100,200,narrative),makeRecord("page-pinned-2",101,201,narrative)];
  const manifest=manifestFor(records);
  manifest.schemaVersion="1.1.0";
  manifest.records.forEach(entry=>{entry.split="calibration";});
  manifest.calibrationWorkId="the-old-bridge";
  manifest.splitPolicy={
    strategy:"pinned-work-splits-v1",
    preferredCalibrationWorkId:"the-old-bridge",
    pinnedWorkCount:1,
    calibrationWorkId:"the-old-bridge",
    calibrationLanguage:"es",
    heldOutLanguages:[],
    testWorkIds:[]
  };
  const prepared=buildNarrativeExternalExamplesFromArea2Wikisource(records,manifest);
  assert.equal(prepared.examples.length,records.length*2*8);
  assert.ok(prepared.examples.every(item=>item.provenance.split==="calibration"));
});

test("converts private Area2 Wikisource pages into eight weakly labelled narrative tasks",()=>{
  const records=[makeRecord("page-1",100,200,narrative),makeRecord("page-2",101,201,narrative)];
  const prepared=buildNarrativeExternalExamplesFromArea2Wikisource(records,manifestFor(records));
  assert.equal(prepared.examples.length,records.length*2*8);
  assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage(prepared.examples).length,prepared.examples.length);
  assert.equal(new Set(prepared.examples.map(item=>item.task)).size,8);
  assert.ok(prepared.examples.every(item=>item.provenance.origin==="external-corpus"));
  assert.ok(prepared.examples.every(item=>item.provenance.sourceId==="wikimedia-wikisource"));
  assert.ok(prepared.examples.every(item=>item.annotationProvenance.status==="weak"));
  assert.ok(prepared.examples.every(item=>item.annotationProvenance.licenseId==="project-owned-internal"));
  assert.ok(prepared.examples.every(item=>item.rightsManifest.privacyReview.status==="approved"));
  const layers=prepared.examples[0].rightsManifest.rightsLayers;
  assert.ok(layers.some(layer=>layer.layer==="text"&&layer.platformVerification?.status==="exact-match"));
  assert.ok(layers.some(layer=>layer.layer==="transcription"&&layer.platformVerification?.revisionId===200));
  assert.ok(layers.some(layer=>layer.layer==="annotation"&&layer.ownershipAttestation?.project==="COMPRENSION-30"));
  assert.ok(layers.some(layer=>layer.layer==="underlying-work"&&layer.rightsReview?.status==="approved"));
  assert.ok(prepared.examples.every(item=>item.continuity.continuityId==="the-old-bridge"));
  assert.equal(prepared.report.status,"area2-wikisource-narrative-package-prepared");
  assert.equal(prepared.report.works,1);
  assert.equal(prepared.report.memoryContinuityEvaluation.status,
    "not-evaluable-missing-structural-continuity-evidence");
  assert.equal(prepared.report.continuityEvidence, null);
  assert.equal(prepared.report.annotationQuality,"project-generated-weak-cue-and-prior-context-lexical-anchor-labels-not-human-gold");
  assert.equal(prepared.report.privacy.humanReview,"not-required");
  assert.equal(prepared.examples[0].rightsManifest.rightsLayers.find(layer=>layer.layer==="underlying-work").rightsReview.method,
    "DATA-148-assistant-ai-evidence-review");
  assert.equal(prepared.examples[0].rightsManifest.privacyReview.reviewerReference,"assistant-ai");
  assert.equal(prepared.report.sourceRecords,records.length);
  assert.doesNotMatch(JSON.stringify(prepared.report),/Mara remembered/u);
});
test("does not create narrative continuity for pages whose chapter order is unknown", () => {
  const first = makeRecord("unordered-page-1", 110, 210, narrative);
  const second = makeRecord("unordered-page-2", 111, 211, narrative);
  const manifest = manifestFor([first, second]);
  for (const assignment of manifest.records) {
    assignment.sequenceIndex = 0;
    assignment.sequenceBaseOffset = 0;
  }
  const prepared = buildNarrativeExternalExamplesFromArea2Wikisource([first, second], manifest);
  assert.equal(prepared.examples.length, 2 * 2 * 8);
  assert.ok(prepared.examples.every(item => item.continuity === undefined));
  assert.ok(prepared.examples.every(item => item.provenance.sequenceOrderKnown === false));
  assert.equal(validateNarrativeNeuralRightsReviewedExternalPackage(prepared.examples).length,
    prepared.examples.length);
  assert.equal(prepared.report.continuityEvidence, null);
  assert.equal(prepared.report.memoryContinuityEvaluation.status,
    "not-evaluable-missing-structural-continuity-evidence");
});

test("labels repeated lexical anchors as weak memory evidence only with explicit prior chapter order", () => {
  const first = makeRecord("memory-anchor-chapter-1", 130, 230, narrative);
  const second = makeRecord("memory-anchor-chapter-2", 131, 231, narrative);
  const third = makeRecord("memory-anchor-chapter-3", 132, 232, narrative);
  first.text = "The explorer met Elizabeth beside the river. Elizabeth carried a weathered map and described the northern passage.";
  second.text = "Elizabeth returned before sunrise with the map. The expedition continued toward the northern passage.";
  third.text = "Volcanoes erupted beyond the desert. Farmers gathered baskets of olives beside a distant mountain.";
  for (const item of [first, second, third]) item.textSha256 = createHash("sha256").update(item.text).digest("hex");
  const prepared = buildNarrativeExternalExamplesFromArea2Wikisource([first, second, third], manifestFor([first, second, third]));
  const memory = prepared.examples.find(item => item.id.startsWith(second.sourceRecordId + ":") && item.task === "memory");
  assert.ok(memory);
  assert.equal(memory.label, "signal-present");
  assert.equal(memory.annotationProvenance.ruleId, "memory-prior-context-lexical-anchor-v5");
  assert.equal(memory.provenance.sequenceOrderKnown, true);
  assert.equal(prepared.report.memoryWeakLabeling.humanGold, false);
  assert.equal(prepared.report.memoryWeakLabeling.sourceTextSynthesized, false);
  assert.equal(prepared.report.memoryWeakLabeling.ruleVersion, "memory-cue-plus-two-distinctive-sampled-prior-context-anchors-v5");
  assert.equal(prepared.report.memoryWeakLabeling.contextSampler.maxTokens, 94);
  assert.equal(prepared.report.memoryWeakLabeling.contextSampler.modelMaxTokens, 96);
  assert.equal(prepared.report.memoryWeakLabeling.contextSampler.languageConditionTokens, 2);
  assert.equal(prepared.report.memoryWeakLabeling.contextSampler.strategy, "recent-tail-v1");
  assert.equal(prepared.report.memoryWeakLabeling.contextSampler.mirrorsEngineContinuityContext, true);
  assert.deepEqual(prepared.report.memoryWeakLabeling.contextSampler.ordering, ["sequenceIndex", "sequenceBaseOffset"]);
  const priorContextLabels = prepared.report.memoryWeakLabeling.sourcesBySplit.train["memory-prior-context-lexical-anchor-v5"];
  assert.ok(priorContextLabels.positive >= 1);
  const negative = prepared.examples.find(item => item.id.startsWith(third.sourceRecordId + ":") && item.task === "memory");
  assert.ok(negative);
  assert.equal(negative.label, "signal-absent");
  assert.equal(negative.annotationProvenance.ruleId, "memory-prior-context-lexical-anchor-v5");
  assert.ok(priorContextLabels.negative >= 1);
  assert.equal(JSON.stringify(prepared.report).includes("Elizabeth"), false);
});

test("uses the complete ordered prior narrative context, not only the immediately previous page", () => {
  const first = makeRecord("memory-long-history-chapter-1", 140, 240, narrative);
  const second = makeRecord("memory-long-history-chapter-2", 141, 241, narrative);
  const third = makeRecord("memory-long-history-chapter-3", 142, 242, narrative);
  first.text = "Elizabeth discovered the hidden observatory beneath the northern mountains.";
  second.text = "The harvest failed after the long winter. Villagers repaired the bridge near the river.";
  third.text = "Elizabeth returned to the observatory before dawn.";
  for (const item of [first, second, third]) item.textSha256 = createHash("sha256").update(item.text).digest("hex");
  assert.equal(hasNarrativeWeakSignal("memory", third.text), false);
  const prepared = buildNarrativeExternalExamplesFromArea2Wikisource(
    [first, second, third],
    manifestFor([first, second, third])
  );
  const memory = prepared.examples.find(item => item.id.startsWith(third.sourceRecordId + ":") && item.task === "memory");
  assert.ok(memory);
  assert.equal(memory.label, "signal-present");
  assert.equal(memory.annotationProvenance.ruleId, "memory-prior-context-lexical-anchor-v5");
});

test("uses earlier ordered spans within the first page as prior narrative context", () => {
  const page = makeRecord(
    "memory-first-page-prior-span",
    150,
    250,
    "Elizabeth discovered the hidden observatory beneath the northern mountains.\n\nElizabeth returned to the observatory before dawn."
  );
  page.textSha256 = createHash("sha256").update(page.text).digest("hex");
  const prepared = buildNarrativeExternalExamplesFromArea2Wikisource([page], manifestFor([page]));
  const memoryRows = prepared.examples.filter(item => item.id.startsWith(page.sourceRecordId + ":") && item.task === "memory");
  assert.equal(memoryRows.length, 2);
  assert.equal(memoryRows[0].annotationProvenance.ruleId, "memory-cue-v2");
  assert.equal(memoryRows[0].label, "signal-absent");
  assert.equal(hasNarrativeWeakSignal("memory", memoryRows[1].text), false);
  assert.equal(memoryRows[1].annotationProvenance.ruleId, "memory-prior-context-lexical-anchor-v5");
  assert.equal(memoryRows[1].label, "signal-present");
});

test("orders prior pages by sequenceBaseOffset rather than input record order", () => {
  const first = makeRecord("memory-offset-first", 160, 260, "Elizabeth discovered the hidden observatory beneath the northern mountains.");
  const second = makeRecord("memory-offset-second", 161, 261, "Elizabeth returned to the observatory before dawn.");
  for (const item of [first, second]) item.textSha256 = createHash("sha256").update(item.text).digest("hex");
  const manifest = manifestFor([second, first]);
  const assignments = new Map(manifest.records.map(item => [item.sourceRecordId, item]));
  Object.assign(assignments.get(first.sourceRecordId), { sequenceIndex: 1, sequenceBaseOffset: 100000 });
  Object.assign(assignments.get(second.sourceRecordId), { sequenceIndex: 1, sequenceBaseOffset: 200000 });
  assert.equal(hasNarrativeWeakSignal("memory", second.text), false);
  const prepared = buildNarrativeExternalExamplesFromArea2Wikisource([second, first], manifest);
  const memory = prepared.examples.find(item => item.id.startsWith(second.sourceRecordId + ":") && item.task === "memory");
  assert.ok(memory);
  assert.equal(memory.label, "signal-present");
  assert.equal(memory.annotationProvenance.ruleId, "memory-prior-context-lexical-anchor-v5");
});

test("does not infer lexical memory from repeated text when chapter order is unknown", () => {
  const first = makeRecord("unknown-memory-page-1", 132, 232, narrative);
  const second = makeRecord("unknown-memory-page-2", 133, 233, narrative);
  first.text = "The explorer met Elizabeth beside the river and carried a weathered map.";
  second.text = "Elizabeth returned before sunrise with the map.";
  for (const item of [first, second]) item.textSha256 = createHash("sha256").update(item.text).digest("hex");
  const manifest = manifestFor([first, second]);
  for (const assignment of manifest.records) {
    assignment.sequenceIndex = 0;
    assignment.sequenceBaseOffset = 0;
  }
  const prepared = buildNarrativeExternalExamplesFromArea2Wikisource([first, second], manifest);
  const memory = prepared.examples.find(item => item.id.startsWith(second.sourceRecordId + ":") && item.task === "memory");
  assert.ok(memory);
  assert.equal(memory.label, "signal-absent");
  assert.equal(memory.annotationProvenance.ruleId, "memory-cue-v2");
  assert.equal(memory.provenance.sequenceOrderKnown, false);
  assert.equal(memory.continuity, undefined);
});

test("preserves split-level continuity evidence without upgrading it to semantic memory evidence",()=>{
  const records=[makeRecord("page-1",100,200,narrative),makeRecord("page-2",101,201,narrative)];
  const manifest=manifestFor(records);
  manifest.continuityEvidence={
    train:{works:1,multiChapterWorks:1,recordsWithPriorChapter:1,worksWithPriorChapter:1},
    calibration:{works:0,multiChapterWorks:0,recordsWithPriorChapter:0,worksWithPriorChapter:0},
    test:{works:0,multiChapterWorks:0,recordsWithPriorChapter:0,worksWithPriorChapter:0}
  };
  manifest.memoryContinuityEvaluation={
    status:"not-evaluable-insufficient-interchapter-coverage",
    trainingRecordsWithPriorChapter:1,
    calibrationRecordsWithPriorChapter:0,
    testRecordsWithPriorChapter:0,
    trainingWorksWithPriorChapter:1,
    testWorksWithPriorChapter:0,
    evidenceType:"structural-sequence-availability-not-semantic-memory-or-human-gold"
  };
  const prepared=buildNarrativeExternalExamplesFromArea2Wikisource(records,manifest);
  assert.deepEqual(prepared.report.continuityEvidence,manifest.continuityEvidence);
  assert.deepEqual(prepared.report.memoryContinuityEvaluation,manifest.memoryContinuityEvaluation);
  assert.match(prepared.report.memoryContinuityEvaluation.evidenceType,/not-semantic-memory/u);
});

test("rejects unreviewed work rights, a changed revision pin and a bad content hash",()=>{
  const valid=makeRecord("page-1",100,200,narrative);
  const noRights=makeRecord("page-2",101,201,narrative);
  noRights.wikisource.rightsReview.status="pending";
  assert.throws(()=>buildNarrativeExternalExamplesFromArea2Wikisource([valid,noRights],manifestFor([valid,noRights])),/revisión asistida por IA/u);
  const wrongPin=makeRecord("page-3",102,202,narrative);
  wrongPin.wikisource.reviewedSourcePin.expectedRevisionId=999;
  assert.throws(()=>buildNarrativeExternalExamplesFromArea2Wikisource([wrongPin],manifestFor([wrongPin])),/pin de página/u);
  const badHash=makeRecord("page-4",103,203,narrative);
  badHash.textSha256="0".repeat(64);
  assert.throws(()=>buildNarrativeExternalExamplesFromArea2Wikisource([badHash],manifestFor([badHash])),/SHA-256/u);
});
test("rejects cross-partition work leakage and direct contact details",()=>{
  const first=makeRecord("page-1",100,200,narrative);
  const second=makeRecord("page-2",101,201,narrative);
  const manifest=manifestFor([first,second]);
  manifest.records[1].split="test";
  assert.throws(()=>buildNarrativeExternalExamplesFromArea2Wikisource([first,second],manifest),/más de una partición/u);
  const privateText=makeRecord("page-3",102,202,narrative+" Contact author@example.com");
  assert.throws(()=>buildNarrativeExternalExamplesFromArea2Wikisource([privateText],manifestFor([privateText])),/posible correo o teléfono/u);
});
