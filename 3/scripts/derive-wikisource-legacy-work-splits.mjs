import { readFile, writeFile } from "node:fs/promises";
import { createWikisourceSequenceManifest } from "./create-wikisource-sequence-manifest.mjs";

function fail(message) {
  throw new Error("Legacy Wikisource split lock: " + message);
}

export function parsePreparedWikisourceJsonl(text) {
  if (typeof text !== "string") fail("el staging preparado debe ser texto JSONL.");
  // JSONL records may be separated by LF, CRLF, or a bare CR. Treat all three
  // as record boundaries so a second valid object is never parsed as trailing
  // content after the first one.
  return text.split(/\r\n|[\n\r]/u).filter(line => line.trim().length > 0).map((line, index) => {
    try { return JSON.parse(line); }
    catch { fail("línea JSONL inválida en posición " + (index + 1) + "."); }
  });
}

export function deriveLegacyWikisourceWorkSplitLock(preparedRecords, legacyManifest, currentManifest, retrievedAt = "2026-12-14") {
  if (!Array.isArray(preparedRecords) || !legacyManifest || !Array.isArray(legacyManifest.pages) ||
      legacyManifest.schemaVersion !== "1.0.0" ||
      legacyManifest.datasetVersion !== "2026-12-09-multilingual-wikisource-35-pages-30-languages-33-works" ||
      currentManifest?.schemaVersion !== "1.1.0" ||
      currentManifest.datasetVersion !== "2026-12-14-bn-borodidi-devdas-61-pages-30-languages-35-works" ||
      currentManifest.splitPolicy?.strategy !== "pinned-work-splits-v1" ||
      !currentManifest?.splitPolicy?.preferredCalibrationWorkId) {
    fail("faltan registros preparados o los manifiestos legacy/current no corresponden a las versiones fijadas.");
  }
  const legacyPageIds = new Set(legacyManifest.pages.map(page => page.expectedPageId));
  if (legacyPageIds.size !== legacyManifest.pages.length) fail("el manifiesto legacy contiene pageId duplicados.");
  const oldRecords = preparedRecords.filter(record => legacyPageIds.has(record?.wikisource?.pageId));
  if (oldRecords.length !== legacyManifest.pages.length) {
    fail("no todos los pageId del release legacy están presentes en el staging preparado.");
  }
  for (const record of oldRecords) {
    record.datasetVersion = legacyManifest.datasetVersion;
    record.preferredCalibrationWorkId = null;
    record.additionalCalibrationWorkIds = [];
    record.preassignedSplit = null;
    record.workTitle = null;
    record.chapterOrder = null;
  }
  const sequenceManifest = createWikisourceSequenceManifest(oldRecords, retrievedAt);
  const expectedCalibrationWorkId = currentManifest.splitPolicy.preferredCalibrationWorkId;
  if (sequenceManifest.calibrationWorkId !== expectedCalibrationWorkId) {
    fail("la calibración derivada del release legacy no coincide con el workId fijado en el release actual.");
  }
  const workAssignments = sequenceManifest.privacyReviews.map(work => ({
    workId: work.workId,
    baseLanguage: work.baseLanguage,
    workTitle: work.workTitle,
    creator: work.creator,
    split: work.split,
    pageCount: work.pageCount
  }));
  const sourceRecordById = new Map(oldRecords.map(record => [record.sourceRecordId, record]));
  const pageAssignments = sequenceManifest.records.map(record => {
    const sourceRecord = sourceRecordById.get(record.sourceRecordId);
    if (!sourceRecord || !Number.isSafeInteger(sourceRecord.wikisource?.pageId)) {
      fail("no se pudo resolver el pageId fijado desde sourceRecordId.");
    }
    return {
      pageId: sourceRecord.wikisource.pageId,
      sourceRecordId: record.sourceRecordId,
      workId: record.workId,
      split: record.split
    };
  });
  const worksBySplit = Object.fromEntries(["train","calibration","test"].map(split => [
    split, workAssignments.filter(work => work.split === split).length
  ]));
  if (sequenceManifest.records.length !== 35 || workAssignments.length !== 33 ||
      worksBySplit.train !== 30 || worksBySplit.calibration !== 1 || worksBySplit.test !== 2 ||
      JSON.stringify(sequenceManifest.splitPolicy.heldOutLanguages) !== JSON.stringify(["th","zh"])) {
    fail("el algoritmo actual no reproduce el split legacy de 35 páginas, 33 obras, 30/1/2 y holdouts th/zh.");
  }
  const pinnedWorkSplits = Object.fromEntries(workAssignments.map(work => [work.workId, work.split]));
  return Object.freeze({
    schemaVersion: "1.0.0",
    status: "legacy-work-split-lock-derived",
    legacyDatasetVersion: legacyManifest.datasetVersion,
    currentDatasetVersion: currentManifest.datasetVersion,
    sourceRecords: pageAssignments.length,
    works: workAssignments.length,
    calibrationWorkId: sequenceManifest.calibrationWorkId,
    heldOutLanguages: sequenceManifest.splitPolicy.heldOutLanguages,
    worksBySplit,
    pinnedWorkCount: workAssignments.length,
    pinnedWorkSplits,
    pageAssignments,
    workAssignments,
    rawTextIncluded: false
  });
}

async function main() {
  const args = new Map();
  for (let index = 2; index < process.argv.length; index += 2) {
    const key = process.argv[index];
    const value = process.argv[index + 1];
    if (!key?.startsWith("--") || !value) fail("argumentos esperados: --prepared --legacy-manifest --current-manifest --output.");
    args.set(key, value);
  }
  const required = ["--prepared","--legacy-manifest","--current-manifest","--output"];
  if (required.some(key => !args.has(key)) || args.size !== required.length) fail("faltan argumentos requeridos.");
  const [preparedText, legacyText, currentText] = await Promise.all([
    readFile(args.get("--prepared"), "utf8"),
    readFile(args.get("--legacy-manifest"), "utf8"),
    readFile(args.get("--current-manifest"), "utf8")
  ]);
  const preparedRecords = parsePreparedWikisourceJsonl(preparedText);
  const report = deriveLegacyWikisourceWorkSplitLock(
    preparedRecords, JSON.parse(legacyText), JSON.parse(currentText)
  );
  await writeFile(args.get("--output"), JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
  console.log(JSON.stringify({
    status: report.status,
    sourceRecords: report.sourceRecords,
    works: report.works,
    worksBySplit: report.worksBySplit,
    calibrationWorkId: report.calibrationWorkId,
    heldOutLanguages: report.heldOutLanguages,
    rawTextIncluded: report.rawTextIncluded
  }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
