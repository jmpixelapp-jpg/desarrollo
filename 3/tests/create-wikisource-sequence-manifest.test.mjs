import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createWikisourceSequenceManifest, runCreateWikisourceSequenceManifest } from "../scripts/create-wikisource-sequence-manifest.mjs";

function record(index, text = "A historical narrative passage with characters, dialogue, and a sequence of events.") {
  return {
    datasetId: "wikimedia-wikisource",
    datasetVersion: "2026-12-08-es-cs-uk-wikisource-5-pages",
    sourceRecordId: "ws-en-page-" + index + "-revision-" + index,
    documentId: "wikimedia-wikisource-seed-page-" + index,
    title: "Work title " + index,
    creator: "Author " + index,
    baseLanguage: "en",
    sourceUrl: "https://en.wikisource.org/wiki/Example_" + index,
    license: "cc-by-sa-4.0",
    text,
    textSha256: createHash("sha256").update(text, "utf8").digest("hex"),
    wikisource: {
      pageId: 100 + index,
      revisionId: 200 + index,
      workLicense: "public-domain",
      workLicenseEvidenceUrl: "https://en.wikisource.org/wiki/Help:Public_domain",
      transcriptionLicense: "cc-by-sa-4.0",
      platformLicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      reviewedSourcePin: {
        status: "exact-match",
        expectedPageId: 100 + index,
        expectedRevisionId: 200 + index,
        expectedTranscriptionLicenseId: "cc-by-sa-4.0"
      },
      rightsReview: {
        status: "approved",
        reviewMethod: "assistant-ai-evidence-review",
        jurisdiction: "United States; Brazil",
        evidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
        confidence: "high",
        reviewBasis: "The exact historical work, edition, author, jurisdiction, and source evidence were reviewed separately under the Brazilian 70-year term.",
        reviewedAt: "2026-12-08"
      }
    }
  };
}

test("creates a train-only sequence manifest with per-work privacy reviews and no raw text", () => {
  const records = [record(1), record(2)];
  const manifest = createWikisourceSequenceManifest(records, "2026-12-08T12:00:00.000Z");
  assert.equal(manifest.datasetId, "wikimedia-wikisource");
  assert.equal(manifest.datasetVersion, records[0].datasetVersion);
  assert.equal(manifest.records.length, 2);
  assert.ok(manifest.records.every(item => item.split === "train" && item.sequenceIndex === 0));
  assert.equal(manifest.privacyReviews.length, 2);
  assert.ok(manifest.privacyReviews.every(item =>
    item.status === "approved" &&
    item.method === "assistant-ai-privacy-evidence-review" &&
    item.assurance === "assistant-ai-reviewed-not-human-or-legal-certification"
  ));
  assert.equal(manifest.annotationStatus, "project-generated-weak-labels-not-human-gold");
  const serialized = JSON.stringify(manifest);
  assert.equal(serialized.includes(records[0].text), false);
  assert.equal(serialized.includes(records[1].text), false);
});

test("accepts page-declared CC BY-SA 3.0 beside CC BY-SA 4.0 and records contact redactions", () => {
  const first = record(1);
  first.contactRedactions = { emailMatches: 0, phoneLikeMatches: 0, totalMatches: 0 };
  const second = record(2);
  second.license = "cc-by-sa-3.0";
  second.wikisource.transcriptionLicense = "cc-by-sa-3.0";
  second.wikisource.reviewedSourcePin.expectedTranscriptionLicenseId = "cc-by-sa-3.0";
  second.contactRedactions = { emailMatches: 1, phoneLikeMatches: 2, totalMatches: 3 };
  const manifest = createWikisourceSequenceManifest([first, second], "2026-12-08T12:00:00.000Z");
  assert.equal(manifest.records.length, 2);
  assert.equal(manifest.privacyReviews[1].redactedEmailMatches, 1);
  assert.equal(manifest.privacyReviews[1].redactedPhoneLikeMatches, 2);
  assert.equal(manifest.privacyReviews[1].redactedContactMatches, 3);
  assert.match(manifest.privacyReviews[1].reviewBasis, /3 patrones numéricos\/de contacto/u);
});

test("rejects a source record containing a direct email address or phone number", () => {
  assert.throws(() => createWikisourceSequenceManifest([
    record(1, "Historical text with contact person at reader@example.org and additional narrative context."),
    record(2)
  ]), /correo o teléfono directo/u);
  assert.throws(() => createWikisourceSequenceManifest([
    record(1, "Historical text lists telephone +1 212 555 0199 in the source passage."),
    record(2)
  ]), /correo o teléfono directo/u);
});

test("rejects checksum mismatches, duplicate source identities, and mixed releases", () => {
  const checksumMismatch = record(1);
  checksumMismatch.textSha256 = "0".repeat(64);
  assert.throws(() => createWikisourceSequenceManifest([checksumMismatch, record(2)]), /checksum/u);
  const first = record(1);
  const duplicate = record(2);
  duplicate.sourceRecordId = first.sourceRecordId;
  assert.throws(() => createWikisourceSequenceManifest([first, duplicate]), /duplicado/u);
  const mixed = record(3);
  mixed.datasetVersion = "another-release";
  assert.throws(() => createWikisourceSequenceManifest([record(1), mixed]), /más de una versión/u);
});

test("requires multiple works and a high-confidence per-work rights review", () => {
  assert.throws(() => createWikisourceSequenceManifest([record(1)]), /entre 2 y 10.000/u);
  const unreviewed = record(2);
  unreviewed.wikisource.rightsReview.confidence = "medium";
  assert.throws(() => createWikisourceSequenceManifest([record(1), unreviewed]), /revisión de derechos/u);
});

test("groups chapter fragments into one work with ordered continuity and one privacy review", () => {
  const first = record(1);
  const second = record(2);
  first.baseLanguage = "cs";
  second.baseLanguage = "cs";
  first.creator = "Božena Němcová";
  second.creator = "Božena Němcová";
  first.title = "Babička, capítulo I (edición de Praga de 1924)";
  second.title = "Babička, capítulo II (edición de Praga de 1924)";
  const manifest = createWikisourceSequenceManifest([first, second], "2026-12-08");
  assert.equal(manifest.records[0].workId, manifest.records[1].workId);
  assert.equal(manifest.privacyReviews.length, 1);
  assert.equal(manifest.records[0].sequenceIndex, 1);
  assert.equal(manifest.records[1].sequenceIndex, 2);
  assert.equal(manifest.records[0].sequenceBaseOffset, 1_000_000_000);
  assert.equal(manifest.records[1].sequenceBaseOffset, 2_000_000_000);
});


test("writes sequence manifests inside an explicitly configured private runner workspace", async () => {
  const privateRoot = await mkdtemp(join(tmpdir(), "comprension30-wikisource-private-"));
  try {
    const first = record(31);
    const second = record(32);
    const inputPath = join(privateRoot, "prepared-training.jsonl");
    const outputPath = join(privateRoot, "sequence-manifest.json");
    const reportPath = join(privateRoot, "sequence-report.json");
    await writeFile(inputPath, [JSON.stringify(first), JSON.stringify(second)].join("\n") + "\n", "utf8");
    const report = await runCreateWikisourceSequenceManifest({
      inputPath, outputPath, reportPath, privateRoot, retrievedAt: "2026-12-08"
    });
    assert.equal(report.status, "sequence-manifest-ready-for-rights-reviewed-adapter");
    assert.equal(report.sourceRecords, 2);
    assert.equal(report.works, 2);
    const manifest = JSON.parse(await readFile(outputPath, "utf8"));
    assert.equal(manifest.records.length, 2);
    assert.equal(JSON.stringify(manifest).includes(first.text), false);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});


test("assigns whole Wikisource works to disjoint calibration when every task has positive and negative support",()=>{
  const positive="Yesterday, Mara remembered the promise because the letter arrived at dawn. — Where are you going? she asked. Their dialogue continued. The old house, also known as the manor, remained silent; however, the door opened.";
  const negative="A plain wooden table stood beside a blue window in the quiet room.";
  const records=Array.from({length:30},(_,index)=>record(index+100,index<15?positive+"\n\n"+negative:negative+"\n\n"+negative));
  const manifest=createWikisourceSequenceManifest(records,"2026-12-08T12:00:00.000Z");
  const splitsByWork=new Map();
  for(const assignment of manifest.records){
    const prior=splitsByWork.get(assignment.workId)??new Set();
    prior.add(assignment.split);splitsByWork.set(assignment.workId,prior);
  }
  assert.ok([...splitsByWork.values()].every(splits=>splits.size===1));
  assert.ok(manifest.calibrationSupport.calibrationWorkCount>=10,JSON.stringify(manifest.calibrationSupport));
  assert.ok(manifest.calibrationSupport.trainWorkCount>=15);
  for(const task of ["character","memory","event","dialogue","reference","temporal","causal","coherence"]){
    assert.ok(manifest.calibrationSupport.examplesByTaskAndClass[task].present>=10,task+" positive calibration support");
    assert.ok(manifest.calibrationSupport.examplesByTaskAndClass[task].absent>=10,task+" negative calibration support");
  }
  assert.ok(manifest.records.some(assignment=>assignment.split==="calibration"));
  assert.ok(manifest.records.some(assignment=>assignment.split==="train"));
});
