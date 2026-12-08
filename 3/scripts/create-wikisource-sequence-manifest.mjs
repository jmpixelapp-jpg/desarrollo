import { createHash } from "node:crypto";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";
import { extractNarrativeSpans } from "./prepare-narrative-neural-external-package.mjs";
import { readFile, writeFile, mkdir, realpath, lstat, chmod } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DEFAULT_PRIVATE_ROOT = path.resolve(REPO_ROOT, "2/.private-training-corpus");
function resolvePrivateRoot(value) {
  if (value === undefined || value === null || value === "") return DEFAULT_PRIVATE_ROOT;
  if (typeof value !== "string") fail("DATA148_PRIVATE_ROOT debe ser una ruta absoluta.");
  const candidate = path.resolve(value);
  if (within(REPO_ROOT, candidate)) fail("DATA148_PRIVATE_ROOT explícito debe quedar fuera del repositorio.");
  return candidate;
}
const PRIVACY_METHOD = "assistant-ai-privacy-evidence-review";
const PRIVACY_ASSURANCE = "assistant-ai-reviewed-not-human-or-legal-certification";
const ALLOWED_TRANSCRIPTION_LICENSES = new Set(["cc-by-sa-3.0", "cc-by-sa-4.0"]);
const TASKS = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
const EXTERNAL_CALIBRATION_MIN_CLASS_SUPPORT = 10;
const EXTERNAL_CALIBRATION_MAX_WORKS = 15;
const EXTERNAL_TRAIN_MIN_WORKS = 15;
const EXTERNAL_CAP_PER_WORK_TASK = 24;

function fail(message) { throw new TypeError("COMPRENSIÓN-30 Wikisource sequence manifest: " + message); }
function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function normalizeLicenseId(value) { return String(value ?? "").trim().toLowerCase().replace(/[\s_]+/gu, "-"); }
function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}
function dateOnly(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : "";
}
function hasDirectContactDetails(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text)) return true;
  const candidates = text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  return candidates.some(value => (value.match(/[0-9]/gu) ?? []).length >= 10);
}
function parseJsonl(source) {
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length) fail("JSONL de Area2 vacío.");
  return lines.map((line, index) => {
    if (!line.trim()) fail("línea vacía en JSONL Area2: " + (index + 1));
    try { return JSON.parse(line); } catch { fail("JSON inválido en JSONL Area2: " + (index + 1)); }
  });
}
async function assertPrivateRegularFile(filename, label, privateRoot = DEFAULT_PRIVATE_ROOT) {
  const absolute = path.resolve(filename);
  const root = resolvePrivateRoot(privateRoot);
  const rootInfo = await lstat(root).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (!rootInfo || !rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    fail("DATA148_PRIVATE_ROOT debe existir como directorio regular.");
  }
  const repositoryRealPath = await realpath(REPO_ROOT);
  const privateRealPath = await realpath(root);
  const rootIsDefault = root === DEFAULT_PRIVATE_ROOT;
  if ((rootIsDefault && !within(repositoryRealPath, privateRealPath)) ||
      (!rootIsDefault && within(repositoryRealPath, privateRealPath)) || !within(root, absolute)) {
    fail(label + " debe estar dentro del workspace privado configurado.");
  }
  const info = await lstat(absolute);
  if (!info.isFile() || info.isSymbolicLink()) fail(label + " debe ser un archivo regular sin enlaces simbólicos.");
  const canonical = await realpath(absolute);
  if (!within(privateRealPath, canonical)) fail(label + " resuelve fuera del workspace privado.");
  return absolute;
}
async function assertPrivateDestination(filename, label, privateRoot = DEFAULT_PRIVATE_ROOT) {
  const absolute = path.resolve(filename);
  const root = resolvePrivateRoot(privateRoot);
  const rootInfo = await lstat(root).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (!rootInfo || !rootInfo.isDirectory() || rootInfo.isSymbolicLink()) fail("DATA148_PRIVATE_ROOT debe existir como directorio regular.");
  const repositoryRealPath = await realpath(REPO_ROOT);
  const privateRealPath = await realpath(root);
  const rootIsDefault = root === DEFAULT_PRIVATE_ROOT;
  if ((rootIsDefault && !within(repositoryRealPath, privateRealPath)) ||
      (!rootIsDefault && within(repositoryRealPath, privateRealPath)) || !within(root, absolute)) {
    fail(label + " debe estar dentro del workspace privado configurado.");
  }
  await mkdir(path.dirname(absolute), { recursive: true, mode: 0o700 });
  const parentRealPath = await realpath(path.dirname(absolute));
  if (!within(privateRealPath, parentRealPath)) fail(label + " resuelve fuera del workspace privado.");
  const existing = await lstat(absolute).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (existing) fail(label + " ya existe; no se sobrescribe.");
  return absolute;
}
async function assertOutsideRepository(filename, label) {
  const absolute = path.resolve(filename);
  const repositoryRealPath = await realpath(REPO_ROOT);
  let canonical;
  try { canonical = await realpath(absolute); }
  catch (error) {
    if (error?.code !== "ENOENT") throw error;
    let ancestor = path.dirname(absolute);
    while (true) {
      try {
        const realAncestor = await realpath(ancestor);
        canonical = path.resolve(realAncestor, path.relative(ancestor, absolute));
        break;
      } catch (ancestorError) {
        if (ancestorError?.code !== "ENOENT") throw ancestorError;
        const parent = path.dirname(ancestor);
        if (parent === ancestor) throw ancestorError;
        ancestor = parent;
      }
    }
  }
  if (within(repositoryRealPath, canonical)) fail(label + " debe quedar fuera del repositorio.");
  return absolute;
}

function romanToInteger(value) {
  const values = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const upper = value.toUpperCase();
  if (/^\d+$/u.test(upper)) return Number(upper);
  let total = 0;
  for (let index = 0; index < upper.length; index += 1) {
    const current = values[upper[index]];
    const next = values[upper[index + 1]] ?? 0;
    if (!current) return 0;
    total += current < next ? -current : current;
  }
  return total;
}
function deriveWorkSequence(record) {
  const title = record.title.normalize("NFC");
  const chapterPattern = /,\s*(?:cap[ií]tulo|chapter|chapitre|capitolo|kapitola|розділ)\s+([IVXLCDM]+|\d+)/iu;
  const volumePattern = /,\s*(?:tomo|volume|volumen|band|том)\s+([IVXLCDM]+|\d+)/iu;
  const marker = title.match(chapterPattern) ?? title.match(volumePattern);
  const workTitle = (marker ? title.replace(marker[0], "") : title)
    .replace(/\s+/gu, " ").replace(/[,:;]\s*$/u, "").trim();
  const sequenceIndex = marker ? romanToInteger(marker[1]) : 0;
  if (!workTitle || !Number.isSafeInteger(sequenceIndex) || sequenceIndex < 0) {
    fail("título sin identidad de obra o secuencia reconocible.");
  }
  const key = [record.baseLanguage, record.creator.normalize("NFC").toLowerCase(), workTitle.toLowerCase()].join("|");
  const workId = "wikisource-work-" + createHash("sha256").update(key, "utf8").digest("hex").slice(0, 24);
  return { workId, workTitle, sequenceIndex, sequenceBaseOffset: sequenceIndex * 1_000_000_000 };
}

export function createWikisourceSequenceManifest(records, retrievedAt = new Date().toISOString()) {
  if (!Array.isArray(records) || records.length < 2 || records.length > 10000) {
    throw new RangeError("Se requieren entre 2 y 10.000 fragmentos Wikisource.");
  }
  const retrievedDate = dateOnly(retrievedAt);
  if (!retrievedDate) fail("retrievedAt debe ser una fecha válida.");
  const sourceIds = new Set();
  const documentIds = new Set();
  const datasetVersions = new Set();
  const languages = new Set();
  const assignments = [];
  const workGroups = new Map();
  for (const record of records) {
    const rights = record?.wikisource?.rightsReview;
    const pin = record?.wikisource?.reviewedSourcePin;
    if (!record || record.datasetId !== "wikimedia-wikisource" ||
        typeof record.datasetVersion !== "string" || !record.datasetVersion.trim() ||
        typeof record.sourceRecordId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(record.sourceRecordId) ||
        typeof record.documentId !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(record.documentId) ||
        typeof record.title !== "string" || !record.title.trim() ||
        typeof record.creator !== "string" || !record.creator.trim() ||
        typeof record.baseLanguage !== "string" || !record.baseLanguage.trim() ||
        typeof record.text !== "string" || Array.from(record.text).length < 40 ||
        typeof record.sourceUrl !== "string" || !record.sourceUrl.startsWith("https://") ||
        typeof record.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(record.textSha256) ||
        sha256(record.text) !== record.textSha256 ||
        !ALLOWED_TRANSCRIPTION_LICENSES.has(normalizeLicenseId(record.license)) ||
        record.wikisource?.workLicense !== "public-domain" ||
        normalizeLicenseId(record.wikisource?.transcriptionLicense) !== normalizeLicenseId(record.license) ||
        rights?.status !== "approved" || rights?.reviewMethod !== "assistant-ai-evidence-review" ||
        rights?.jurisdiction?.toLowerCase().includes("brazil") !== true ||
        rights?.confidence !== "high" || typeof rights?.reviewBasis !== "string" || rights.reviewBasis.length < 80 ||
        !rights?.evidenceUrl?.startsWith("https://") || !dateOnly(rights?.reviewedAt) ||
        pin?.status !== "exact-match" || pin.expectedPageId !== record.wikisource.pageId ||
        pin.expectedRevisionId !== record.wikisource.revisionId || normalizeLicenseId(pin.expectedTranscriptionLicenseId) !== normalizeLicenseId(record.license) ||
        !Number.isSafeInteger(record.wikisource?.pageId) || !Number.isSafeInteger(record.wikisource?.revisionId)) {
      fail("registro sin identidad, checksum SHA-256, licencia CC BY-SA, pin de revisión o revisión de derechos en Brasil verificable.");
    }
    if (sourceIds.has(record.sourceRecordId) || documentIds.has(record.documentId)) {
      fail("sourceRecordId o documentId duplicado.");
    }
    if (hasDirectContactDetails(record.text)) {
      fail("se detectó correo o teléfono directo; el texto queda bloqueado para revisión.");
    }
    const sequence = deriveWorkSequence(record);
    const group = workGroups.get(sequence.workId) ?? {
      workId: sequence.workId, workTitle: sequence.workTitle, creator: record.creator,
      baseLanguage: record.baseLanguage, records: [], sequenceIndexes: new Set()
    };
    if (group.creator !== record.creator || group.baseLanguage !== record.baseLanguage ||
        group.sequenceIndexes.has(sequence.sequenceIndex)) {
      fail("identidad de obra o índice de capítulo duplicado/inconsistente.");
    }
    group.sequenceIndexes.add(sequence.sequenceIndex);
    group.records.push(record);
    workGroups.set(sequence.workId, group);
    sourceIds.add(record.sourceRecordId);
    documentIds.add(record.documentId);
    datasetVersions.add(record.datasetVersion);
    languages.add(record.baseLanguage);
    assignments.push({
      sourceRecordId: record.sourceRecordId,
      workId: sequence.workId,
      sequenceIndex: sequence.sequenceIndex,
      sequenceBaseOffset: sequence.sequenceBaseOffset,
      split: "train"
    });
  }
  if (datasetVersions.size !== 1) fail("los registros pertenecen a más de una versión de DATA-148.");

  // Reserve whole works for calibration, never chapters/spans from a training work.
  // Counts mirror the adapter's 24-example per-work/task cap.
  const workSignalSummaries = [...workGroups.values()].map(group => {
    const spans = group.records.flatMap(record => extractNarrativeSpans(record.text));
    const byTask = Object.fromEntries(TASKS.map(task => {
      const present = spans.filter(span => hasNarrativeWeakSignal(task, span.text)).length;
      const absent = spans.length - present;
      let presentQuota = Math.min(present, Math.ceil(EXTERNAL_CAP_PER_WORK_TASK / 2));
      let absentQuota = Math.min(absent, EXTERNAL_CAP_PER_WORK_TASK - presentQuota);
      let remaining = EXTERNAL_CAP_PER_WORK_TASK - presentQuota - absentQuota;
      if (remaining > 0) {
        const addPresent = Math.min(present - presentQuota, remaining);
        presentQuota += addPresent;
        remaining -= addPresent;
      }
      if (remaining > 0) absentQuota += Math.min(absent - absentQuota, remaining);
      return [task, { present: presentQuota, absent: absentQuota }];
    }));
    return { workId: group.workId, baseLanguage: group.baseLanguage, byTask };
  });
  const totalAvailableByTask = Object.fromEntries(TASKS.map(task => [task, {
    present: workSignalSummaries.reduce((sum, work) => sum + work.byTask[task].present, 0),
    absent: workSignalSummaries.reduce((sum, work) => sum + work.byTask[task].absent, 0)
  }]));
  const canCalibrateExternally = TASKS.every(task =>
    totalAvailableByTask[task].present >= EXTERNAL_CALIBRATION_MIN_CLASS_SUPPORT &&
    totalAvailableByTask[task].absent >= EXTERNAL_CALIBRATION_MIN_CLASS_SUPPORT
  );
  const calibrationTargets = Object.fromEntries(TASKS.map(task => [task, {
    present: canCalibrateExternally ? EXTERNAL_CALIBRATION_MIN_CLASS_SUPPORT : 0,
    absent: canCalibrateExternally ? EXTERNAL_CALIBRATION_MIN_CLASS_SUPPORT : 0
  }]));
  const selectedCalibrationWorks = new Set();
  const selectedCalibrationSupport = Object.fromEntries(TASKS.map(task => [task, { present: 0, absent: 0 }]));
  const maximumCalibrationWorks = Math.min(EXTERNAL_CALIBRATION_MAX_WORKS, workSignalSummaries.length - EXTERNAL_TRAIN_MIN_WORKS);
  while (canCalibrateExternally && TASKS.some(task =>
    selectedCalibrationSupport[task].present < calibrationTargets[task].present ||
    selectedCalibrationSupport[task].absent < calibrationTargets[task].absent
  )) {
    if (selectedCalibrationWorks.size >= maximumCalibrationWorks) {
      fail("no se pueden reservar obras completas con soporte positivo/negativo suficiente para calibración externa sin reducir demasiado el entrenamiento.");
    }
    let best;
    let bestScore = -1;
    for (const work of workSignalSummaries) {
      if (selectedCalibrationWorks.has(work.workId)) continue;
      let score = 0;
      for (const task of TASKS) {
        for (const label of ["present", "absent"]) {
          const deficit = calibrationTargets[task][label] - selectedCalibrationSupport[task][label];
          if (deficit > 0) {
            score += Math.min(deficit, work.byTask[task][label]) /
              calibrationTargets[task][label] / Math.sqrt(Math.max(1, totalAvailableByTask[task][label]));
          }
        }
      }
      const tie = Number.parseInt(sha256(work.workId).slice(0, 12), 16);
      if (!best || score > bestScore + 1e-12 || (Math.abs(score - bestScore) <= 1e-12 && tie < best.tie)) {
        best = { workId: work.workId, byTask: work.byTask, tie };
        bestScore = score;
      }
    }
    if (!best || bestScore <= 0) fail("no hay obras adicionales con señales débiles para completar la calibración externa.");
    selectedCalibrationWorks.add(best.workId);
    for (const task of TASKS) for (const label of ["present", "absent"]) {
      selectedCalibrationSupport[task][label] += best.byTask[task][label];
    }
  }
  for (const assignment of assignments) {
    if (selectedCalibrationWorks.has(assignment.workId)) assignment.split = "calibration";
  }
  const calibrationSupport = Object.freeze({
    status: canCalibrateExternally ? "work-disjoint-calibration-support-ready" : "insufficient-external-label-support; keep-all-works-train",
    minimumPerTaskAndClass: EXTERNAL_CALIBRATION_MIN_CLASS_SUPPORT,
    calibrationWorkCount: selectedCalibrationWorks.size,
    trainWorkCount: workGroups.size - selectedCalibrationWorks.size,
    examplesByTaskAndClass: selectedCalibrationSupport,
    availableExamplesByTaskAndClass: totalAvailableByTask
  });
  const privacyReviews = [...workGroups.values()].map(group => {
    const redactions = group.records.reduce((summary, record) => {
      const item = record.contactRedactions ?? {};
      summary.emailMatches += Number.isSafeInteger(item.emailMatches) ? item.emailMatches : 0;
      summary.phoneLikeMatches += Number.isSafeInteger(item.phoneLikeMatches) ? item.phoneLikeMatches : 0;
      summary.totalMatches += Number.isSafeInteger(item.totalMatches) ? item.totalMatches : 0;
      return summary;
    }, { emailMatches: 0, phoneLikeMatches: 0, totalMatches: 0 });
    return {
      workId: group.workId,
      status: "approved",
      method: PRIVACY_METHOD,
      assurance: PRIVACY_ASSURANCE,
      reviewerReference: "assistant-ai",
      confidence: "high",
      reviewBasis: "Se aplicó el filtro automatizado email-and-direct-phone-pattern-screen-v1 a los " +
        group.records.length + " fragmentos de la obra " + group.workTitle + " de " + group.creator +
        ". Se retiraron previamente " + redactions.totalMatches + " patrones numéricos/de contacto; el escaneo posterior no detectó identificadores directos residuales. La revisión se limita a correo y teléfono; no certifica ausencia de otros datos personales ni constituye revisión humana.",
      redactedEmailMatches: redactions.emailMatches,
      redactedPhoneLikeMatches: redactions.phoneLikeMatches,
      redactedContactMatches: redactions.totalMatches,
      reviewedAt: retrievedDate,
      evidenceUrl: group.records[0].sourceUrl
    };
  });
  return Object.freeze({
    schemaVersion: "1.0.0",
    datasetId: "wikimedia-wikisource",
    datasetVersion: [...datasetVersions][0],
    retrievedAt: retrievedDate,
    records: Object.freeze(assignments),
    privacyReviews: Object.freeze(privacyReviews),
    policy: "whole works are assigned to disjoint train or calibration partitions; no external test is used; DATA-77 remains the separate project evaluation split",
    calibrationSupport,
    annotationStatus: "project-generated-weak-labels-not-human-gold"
  });
}

export async function runCreateWikisourceSequenceManifest({ inputPath, outputPath, reportPath, retrievedAt, privateRoot = process.env.DATA148_PRIVATE_ROOT ?? DEFAULT_PRIVATE_ROOT } = {}) {
  if (![inputPath, outputPath, reportPath].every(value => typeof value === "string" && value.trim())) {
    throw new TypeError("Se requieren inputPath, outputPath y reportPath.");
  }
  const input = await assertPrivateRegularFile(inputPath, "JSONL Area2", privateRoot);
  const output = await assertPrivateDestination(outputPath, "Manifiesto de secuencia", privateRoot);
  const report = await assertOutsideRepository(reportPath, "Informe agregado");
  if (new Set([input, output, report]).size !== 3) fail("cada ruta debe ser distinta.");
  const records = parseJsonl(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(input)));
  const manifest = createWikisourceSequenceManifest(records, retrievedAt);
  const contactRedactions = records.reduce((summary, record) => {
    const item = record.contactRedactions ?? {};
    summary.emailMatches += Number.isSafeInteger(item.emailMatches) ? item.emailMatches : 0;
    summary.phoneLikeMatches += Number.isSafeInteger(item.phoneLikeMatches) ? item.phoneLikeMatches : 0;
    summary.totalMatches += Number.isSafeInteger(item.totalMatches) ? item.totalMatches : 0;
    if ((Number.isSafeInteger(item.totalMatches) ? item.totalMatches : 0) > 0) summary.recordsWithRedactions += 1;
    return summary;
  }, { recordsWithRedactions: 0, emailMatches: 0, phoneLikeMatches: 0, totalMatches: 0 });
  const reportData = {
    status: "sequence-manifest-ready-for-rights-reviewed-adapter",
    datasetId: manifest.datasetId,
    datasetVersion: manifest.datasetVersion,
    sourceRecords: records.length,
    works: manifest.privacyReviews.length,
    languages: [...new Set(records.map(record => record.baseLanguage))].sort(),
    assignmentsBySplit: manifest.records.reduce((counts, assignment) => { counts[assignment.split] += 1; return counts; }, { train: 0, calibration: 0, test: 0 }),
    worksBySplit: [...new Set(manifest.records.map(assignment => assignment.workId + "/" + assignment.split))].reduce((counts, value) => { counts[value.slice(value.lastIndexOf("/") + 1)] += 1; return counts; }, { train: 0, calibration: 0, test: 0 }),
    calibrationSupport: manifest.calibrationSupport,
    calibrationPositiveExamplesByTask: Object.fromEntries(TASKS.map(task => [task, manifest.calibrationSupport.examplesByTaskAndClass[task].present])),
    calibrationNegativeExamplesByTask: Object.fromEntries(TASKS.map(task => [task, manifest.calibrationSupport.examplesByTaskAndClass[task].absent])),
    privacyScreen: { method: "email-and-direct-phone-pattern-screen-v1", recordsScreened: records.length, directIdentifiersDetected: 0, redactions: contactRedactions },
    annotationStatus: manifest.annotationStatus,
    rawTextIncluded: false
  };
  await mkdir(path.dirname(output), { recursive: true, mode: 0o700 });
  await mkdir(path.dirname(report), { recursive: true, mode: 0o700 });
  await chmod(path.dirname(output), 0o700);
  await chmod(path.dirname(report), 0o700);
  await writeFile(output, JSON.stringify(manifest, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(report, JSON.stringify(reportData, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze(reportData);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [inputPath, outputPath, reportPath] = process.argv.slice(2);
  try {
    const result = await runCreateWikisourceSequenceManifest({ inputPath, outputPath, reportPath });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
