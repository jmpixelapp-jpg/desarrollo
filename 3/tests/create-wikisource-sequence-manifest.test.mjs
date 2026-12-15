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

test("creates deterministic work-separated train/test assignments with per-work privacy reviews and no raw text", () => {
  const records = [record(1), record(2)];
  const manifest = createWikisourceSequenceManifest(records, "2026-12-08T12:00:00.000Z");
  assert.equal(manifest.datasetId, "wikimedia-wikisource");
  assert.equal(manifest.datasetVersion, records[0].datasetVersion);
  assert.equal(manifest.records.length, 2);
  assert.deepEqual(manifest.records.map(item => item.split).sort(), ["test", "train"]);
  assert.ok(manifest.records.every(item => item.sequenceIndex === 0));
  assert.equal(manifest.privacyReviews.length, 2);
  assert.deepEqual(manifest.privacyReviews.map(item => item.split).sort(), ["test", "train"]);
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


test("uses explicit workTitle and chapterOrder for non-Latin chapter names", () => {
  const first = record(501);
  const second = record(502);
  for (const item of [first, second]) {
    item.baseLanguage = "bn";
    item.languageTag = "bn";
    item.creator = "শরৎচন্দ্র চট্টোপাধ্যায়";
    item.title = "বড়দিদি (1922)";
    item.workTitle = "বড়দিদি";
    item.sourceUrl = "https://bn.wikisource.org/wiki/বড়দিদি";
    item.wikisource.sourceEdition = "bn";
  }
  first.chapterOrder = 1;
  second.chapterOrder = 2;
  const manifest = createWikisourceSequenceManifest([first, second], "2026-12-14");
  assert.equal(manifest.records[0].workId, manifest.records[1].workId);
  assert.equal(manifest.records[0].workTitle, "বড়দিদি");
  assert.equal(manifest.records[0].sequenceIndex, 1);
  assert.equal(manifest.records[1].sequenceIndex, 2);
  assert.equal(manifest.records[0].sequenceBaseOffset, 1_000_000_000);
  assert.equal(manifest.records[1].sequenceBaseOffset, 2_000_000_000);
});

test("preserves prior work splits and assigns only new Bengali works to the new holdout", () => {
  const languageRecord = (index, language, title, length, split = null, creator = "Author " + index) => {
    const item = record(index, "Narrative passage with prior events. ".repeat(Math.ceil(length / 36)).slice(0, length));
    item.baseLanguage = language;
    item.languageTag = language;
    item.creator = creator;
    item.title = title;
    item.sourceUrl = "https://" + language + ".wikisource.org/wiki/" + encodeURIComponent(title);
    item.wikisource.sourceEdition = language;
    item.preassignedSplit = split;
    return item;
  };
  const records = [
    languageRecord(601, "ja", "Japanese long work", 1000, "train"),
    languageRecord(602, "ja", "Japanese preferred work", 100, "calibration"),
    languageRecord(603, "th", "Thai held-out work", 700, "test"),
    languageRecord(604, "th", "Thai train work", 200, "train"),
    languageRecord(605, "zh", "Chinese held-out work", 900, "test"),
    languageRecord(606, "zh", "Chinese train work", 300, "train"),
    languageRecord(607, "bn", "Durgeshnandini", 400, "train", "Bankim Chandra Chattopadhyay"),
    languageRecord(608, "bn", "Borodidi", 500, null, "Sharat Chandra Chattopadhyay"),
    languageRecord(609, "bn", "Devdas", 200, null, "Sharat Chandra Chattopadhyay")
  ];
  const preferred = "wikisource-work-" + createHash("sha256")
    .update("ja|author 602|japanese preferred work", "utf8").digest("hex").slice(0, 24);
  const additionalCalibration = "wikisource-work-" + createHash("sha256")
    .update("bn|sharat chandra chattopadhyay|borodidi", "utf8").digest("hex").slice(0, 24);
  for (const item of records) {
    item.preferredCalibrationWorkId = preferred;
    item.additionalCalibrationWorkIds = [additionalCalibration];
  }
  const manifest = createWikisourceSequenceManifest(records, "2026-12-14");
  assert.equal(manifest.calibrationWorkId, preferred);
  assert.deepEqual(manifest.calibrationWorkIds, [additionalCalibration, preferred].sort());
  assert.equal(manifest.splitPolicy.strategy, "pinned-work-splits-v1");
  assert.equal(manifest.splitPolicy.preferredCalibrationWorkId, preferred);
  assert.deepEqual(manifest.splitPolicy.additionalCalibrationWorkIds, [additionalCalibration]);
  assert.deepEqual(manifest.splitPolicy.calibrationLanguages, ["bn","ja"]);
  assert.equal(manifest.splitPolicy.pinnedWorkCount, 7);
  assert.equal(manifest.splitPolicy.calibrationLanguage, "ja");
  assert.deepEqual(manifest.splitPolicy.heldOutLanguages, ["bn","th","zh"]);
  const byTitle = new Map(manifest.records.map(item => [item.title, item.split]));
  assert.equal(byTitle.get("Japanese preferred work"), "calibration");
  assert.equal(byTitle.get("Thai held-out work"), "test");
  assert.equal(byTitle.get("Chinese held-out work"), "test");
  assert.equal(byTitle.get("Durgeshnandini"), "train");
  assert.equal(byTitle.get("Borodidi"), "calibration");
  assert.equal(byTitle.get("Devdas"), "test");
  assert.deepEqual(manifest.privacyReviews.find(item => item.workId === preferred).split, "calibration");
  assert.equal(manifest.privacyReviews.find(item => item.workId === additionalCalibration).split, "calibration");
  assert.equal(manifest.privacyReviews.filter(item => item.split === "calibration").length, 2);
  assert.equal(manifest.privacyReviews.filter(item => item.split === "test").length, 3);
});
test("reports actual prior-chapter coverage separately for train and test", () => {
  const records = [];
  const addChapter = (index, creator, title, length) => {
    const text = "Narrative passage with characters and events. ".repeat(Math.ceil(length / 46)).slice(0, length);
    const item = record(index, text);
    item.creator = creator;
    item.title = title;
    records.push(item);
  };
  addChapter(301, "Author Train", "Train Work, capítulo I", 120);
  addChapter(302, "Author Train", "Train Work, capítulo II", 120);
  addChapter(303, "Author Test", "Test Work, capítulo I", 500);
  addChapter(304, "Author Test", "Test Work, capítulo II", 500);
  const manifest = createWikisourceSequenceManifest(records, "2026-12-08");
  assert.equal(manifest.memoryContinuityEvaluation.status,
    "structural-interchapter-coverage-present-train-and-test");
  assert.equal(manifest.continuityEvidence.train.multiChapterWorks, 1);
  assert.equal(manifest.continuityEvidence.train.recordsWithPriorChapter, 1);
  assert.equal(manifest.continuityEvidence.test.multiChapterWorks, 1);
  assert.equal(manifest.continuityEvidence.test.recordsWithPriorChapter, 1);
  assert.equal(manifest.memoryContinuityEvaluation.evidenceType,
    "structural-sequence-availability-not-semantic-memory-or-human-gold");

  const insufficient = [];
  const add = (index, creator, title, length) => {
    const text = "Narrative passage with characters and events. ".repeat(Math.ceil(length / 46)).slice(0, length);
    const item = record(index, text);
    item.creator = creator;
    item.title = title;
    insufficient.push(item);
  };
  add(311, "Author Chapters", "Chapter Work, capítulo I", 80);
  add(312, "Author Chapters", "Chapter Work, capítulo II", 80);
  add(313, "Author Single", "Single Work", 700);
  const noTestContinuity = createWikisourceSequenceManifest(insufficient, "2026-12-08");
  assert.equal(noTestContinuity.memoryContinuityEvaluation.status,
    "not-evaluable-insufficient-interchapter-coverage");
  assert.equal(noTestContinuity.memoryContinuityEvaluation.trainingRecordsWithPriorChapter, 1);
  assert.equal(noTestContinuity.memoryContinuityEvaluation.testRecordsWithPriorChapter, 0);
});

test("holds out one whole work per language only when a same-language training work remains", () => {
  const records = [];
  const add = (index, language, creator, title, textLength = 80) => {
    const text = ("narrative passage ".repeat(Math.ceil(textLength / 18))).slice(0, textLength);
    const item = record(index, text);
    item.baseLanguage = language;
    item.creator = creator;
    item.title = title;
    records.push(item);
  };
  add(201, "ja", "Natsume Soseki", "吾輩は猫である", 1000);
  add(202, "ja", "Ryunosuke Akutagawa", "羅生門", 2000);
  add(203, "th", "Sunthorn Phu", "นิราศภูเขาทอง", 3000);
  add(204, "th", "Sunthorn Phu", "นิราศเมืองแกลง", 4000);
  add(205, "zh", "Cao Xueqin", "紅樓夢（程甲本）", 5000);
  add(206, "zh", "Wu Cheng'en", "西遊記", 6000);
  add(207, "cs", "Božena Němcová", "Babička, capítulo I");
  add(208, "cs", "Božena Němcová", "Babička, capítulo II");
  const manifest = createWikisourceSequenceManifest(records, "2026-12-08");
  const workSplits = new Map(manifest.privacyReviews.map(item => [item.workId, item.split]));
  assert.equal(manifest.privacyReviews.length, 7);
  assert.equal(manifest.privacyReviews.filter(item => item.split === "calibration").length, 1);
  assert.equal(manifest.privacyReviews.filter(item => item.split === "test").length, 2);
  assert.equal(manifest.privacyReviews.filter(item => item.split === "train").length, 4);
  assert.equal(manifest.privacyReviews.find(item => item.split === "calibration")?.baseLanguage, "zh");
  assert.deepEqual(manifest.privacyReviews.filter(item => item.split === "test").map(item => item.baseLanguage).sort(), ["ja", "th"]);
  for (const language of ["ja", "th", "zh"]) {
    const works = manifest.privacyReviews.filter(item => item.baseLanguage === language);
    assert.equal(works.length, 2);
    assert.equal(works.filter(item => item.split === "train").length, 1);
    assert.equal(works.filter(item => item.split === "calibration" || item.split === "test").length, 1);
  }
  const czechWorkId = manifest.records.find(item => item.sourceRecordId === "ws-en-page-207-revision-207").workId;
  const czech = manifest.records.filter(item => item.workId === czechWorkId);
  assert.equal(czech.length, 2);
  assert.ok(czech.every(item => item.split === "train"));
  for (const item of manifest.records) assert.equal(item.split, workSplits.get(item.workId));
  const shuffled = createWikisourceSequenceManifest([...records].reverse(), "2026-12-08");
  const originalAssignments = Object.fromEntries(manifest.records.map(item => [item.sourceRecordId, item.split]));
  const shuffledAssignments = Object.fromEntries(shuffled.records.map(item => [item.sourceRecordId, item.split]));
  assert.deepEqual(shuffledAssignments, originalAssignments);
});

test("groups Turkish, Indonesian, Arabic and CJK chapter titles into stable work sequences", () => {
  const cases = [
    { language: "tr", creator: "Halid Ziya Uşaklıgil", titles: ["Aşk-ı Memnu, Bölüm 1", "Aşk-ı Memnu, Bölüm 2"] },
    { language: "id", creator: "Merari Siregar", titles: ["Azab dan Sengsara, Bab 1", "Azab dan Sengsara, Bab 2"] },
    { language: "ar", creator: "Ibn Tufayl", titles: ["حي بن يقظان، الفصل ١", "حي بن يقظان، الفصل ٢"] },
    { language: "ja", creator: "Example Japanese Author", titles: ["作品、第1章", "作品、第2章"] },
    { language: "ko", creator: "Example Korean Author", titles: ["작품, 제1장", "작품, 제2장"] }
  ];
  const records = [];
  for (const [caseIndex, item] of cases.entries()) {
    for (const [chapterIndex, title] of item.titles.entries()) {
      const value = record(100 + caseIndex * 2 + chapterIndex);
      value.baseLanguage = item.language;
      value.creator = item.creator;
      value.title = title;
      records.push(value);
    }
  }
  const manifest = createWikisourceSequenceManifest(records, "2026-12-08");
  assert.equal(manifest.records.length, 10);
  assert.equal(manifest.privacyReviews.length, cases.length);
  for (let index = 0; index < cases.length; index += 1) {
    const first = manifest.records[index * 2];
    const second = manifest.records[index * 2 + 1];
    assert.equal(first.workId, second.workId, cases[index].language);
    assert.equal(first.sequenceIndex, 1, cases[index].language);
    assert.equal(second.sequenceIndex, 2, cases[index].language);
    assert.equal(first.sequenceBaseOffset, 1_000_000_000, cases[index].language);
    assert.equal(second.sequenceBaseOffset, 2_000_000_000, cases[index].language);
  }
});

test("keeps multiple unnumbered pages in one work without claiming interchapter continuity", () => {
  const first = record(701);
  const second = record(702);
  for (const item of [first, second]) {
    item.baseLanguage = "ar";
    item.creator = "Historical Author";
    item.title = "Unnumbered historical work";
    item.sourceUrl = "https://ar.wikisource.org/wiki/Unnumbered_historical_work";
  }
  const manifest = createWikisourceSequenceManifest([first, second], "2026-12-14");
  assert.equal(manifest.privacyReviews.length, 1);
  assert.equal(manifest.records[0].workId, manifest.records[1].workId);
  assert.deepEqual(manifest.records.map(item => item.sequenceIndex), [0, 0]);
  assert.equal(manifest.continuityEvidence.train.multiChapterWorks, 0);
  assert.equal(manifest.continuityEvidence.train.recordsWithPriorChapter, 0);
  assert.equal(manifest.memoryContinuityEvaluation.status,
    "not-evaluable-insufficient-interchapter-coverage");
});

test("does not count an unnumbered page as prior context for a numbered chapter", () => {
  const unknown = record(721);
  const chapterOne = record(722);
  for (const item of [unknown, chapterOne]) {
    item.baseLanguage = "ar";
    item.creator = "Historical Author";
    item.sourceUrl = "https://ar.wikisource.org/wiki/Mixed_historical_work";
  }
  unknown.title = "Mixed historical work";
  chapterOne.title = "Mixed historical work, chapter 1";
  const manifest = createWikisourceSequenceManifest([unknown, chapterOne], "2026-12-14");
  assert.equal(manifest.records[0].workId, manifest.records[1].workId);
  assert.deepEqual(manifest.records.map(item => item.sequenceIndex), [0, 1]);
  assert.equal(manifest.continuityEvidence.train.multiChapterWorks, 0);
  assert.equal(manifest.continuityEvidence.train.recordsWithPriorChapter, 0);
  assert.equal(manifest.memoryContinuityEvaluation.status,
    "not-evaluable-insufficient-interchapter-coverage");
});

test("still rejects duplicate explicit positive chapter indexes within one work", () => {
  const first = record(711);
  const second = record(712);
  for (const item of [first, second]) {
    item.baseLanguage = "bn";
    item.creator = "Historical Author";
    item.title = "Ordered historical work, chapter 2";
    item.sourceUrl = "https://bn.wikisource.org/wiki/Ordered_historical_work";
  }
  assert.throws(() => createWikisourceSequenceManifest([first, second], "2026-12-14"),
    /índice de capítulo duplicado/u);
});

test("writes sequence manifests inside an explicitly configured private runner workspace", async () => {
  const privateRoot = await mkdtemp(join(tmpdir(), "comprension30-wikisource-private-"));
  try {
    const first = record(31);
    const second = record(32);
    const inputPath = join(privateRoot, "prepared-training.jsonl");
    const outputPath = join(privateRoot, "sequence-manifest.json");
    const reportPath = join(privateRoot, "sequence-report.json");
    await writeFile(inputPath, [JSON.stringify(first), JSON.stringify(second)].join("\r") + "\r", "utf8");
    const report = await runCreateWikisourceSequenceManifest({
      inputPath, outputPath, reportPath, privateRoot, retrievedAt: "2026-12-08"
    });
    assert.equal(report.status, "sequence-manifest-ready-for-rights-reviewed-adapter");
    assert.equal(report.sourceRecords, 2);
    assert.equal(report.works, 2);
    assert.equal(report.worksBySplit.train, 1);
    assert.equal(report.worksBySplit.test + report.worksBySplit.calibration, 1);
    assert.equal(report.assignmentsBySplit.train, 1);
    assert.equal(report.assignmentsBySplit.test + report.assignmentsBySplit.calibration, 1);
    const manifest = JSON.parse(await readFile(outputPath, "utf8"));
    assert.equal(manifest.records.length, 2);
    assert.equal(JSON.stringify(manifest).includes(first.text), false);
  } finally {
    await rm(privateRoot, { recursive: true, force: true });
  }
});
