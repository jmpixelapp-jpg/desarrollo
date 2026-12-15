import { createHash } from "node:crypto";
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
  const lines = source.split(/\r\n|[\n\r]/u);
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
  const normalized = String(value).replace(/[٠-٩]/gu, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/gu, digit => String(digit.charCodeAt(0) - 0x06f0));
  const upper = normalized.toUpperCase();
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
  const chapterPattern = /[,،]\s*(?:cap[ií]tulo|chapter|chapitre|capitolo|kapitola|kapitel|hoofdstuk|luku|κεφάλαιο|अध्याय|bab|bölüm|розділ|глава|rozdział|capitol|الفصل|فصل|باب)\s+([IVXLCDM]+|[0-9٠-٩۰-۹]+)/iu;
  const cjkChapterPattern = /(?:第|제)\s*([0-9]+)\s*(?:章|장)/u;
  const volumePattern = /[,،]\s*(?:tomo|volume|volumen|band|том)\s+([IVXLCDM]+|[0-9٠-٩۰-۹]+)/iu;
  const marker = title.match(chapterPattern) ?? title.match(cjkChapterPattern) ?? title.match(volumePattern);
  const explicitWorkTitle = record.workTitle === undefined || record.workTitle === null
    ? null : String(record.workTitle).normalize("NFC").trim();
  const workTitle = (explicitWorkTitle ?? (marker ? title.replace(marker[0], "") : title))
    .replace(/\s+/gu, " ").replace(/[,:;،]\s*$/u, "").trim();
  const explicitChapterOrder = record.chapterOrder === undefined || record.chapterOrder === null
    ? null : record.chapterOrder;
  if (explicitWorkTitle !== null && !explicitWorkTitle) fail("workTitle explícito no puede estar vacío.");
  if (explicitChapterOrder !== null &&
      (!Number.isSafeInteger(explicitChapterOrder) || explicitChapterOrder < 1)) {
    fail("chapterOrder explícito debe ser un entero positivo.");
  }
  const sequenceIndex = explicitChapterOrder ?? (marker ? romanToInteger(marker[1]) : 0);
  if (!workTitle || !Number.isSafeInteger(sequenceIndex) || sequenceIndex < 0) {
    fail("título sin identidad de obra o secuencia reconocible.");
  }
  const key = [record.baseLanguage, record.creator.normalize("NFC").toLowerCase(), workTitle.toLowerCase()].join("|");
  const workId = "wikisource-work-" + createHash("sha256").update(key, "utf8").digest("hex").slice(0, 24);
  return { workId, workTitle, sequenceIndex, sequenceBaseOffset: sequenceIndex * 1_000_000_000 };
}

function assignWorkLevelSplits(workGroups, preferredCalibrationWorkId = null, additionalCalibrationWorkIds = []) {
  const byLanguage = new Map();
  const pinnedSplitByWork = new Map();
  for (const group of workGroups.values()) {
    const groups = byLanguage.get(group.baseLanguage) ?? [];
    groups.push(group);
    byLanguage.set(group.baseLanguage, groups);
    const declaredSplits = new Set(group.records.map(record => record.preassignedSplit ?? null));
    if (declaredSplits.size > 1) fail("todas las páginas de una obra deben compartir el mismo split fijado.");
    const declaredSplit = [...declaredSplits][0] ?? null;
    if (declaredSplit !== null) {
      if (!["train","calibration","test"].includes(declaredSplit)) fail("preassignedSplit no permitido.");
      pinnedSplitByWork.set(group.workId, declaredSplit);
    }
  }
  const largest = groups => [...groups].sort((left, right) => {
    const leftLength = left.records.reduce((sum, item) => sum + [...item.text].length, 0);
    const rightLength = right.records.reduce((sum, item) => sum + [...item.text].length, 0);
    return rightLength - leftLength ||
      sha256(left.workId).localeCompare(sha256(right.workId)) ||
      left.workId.localeCompare(right.workId);
  })[0] ?? null;

  const splitByWork = new Map();
  let calibrationWorkId = null;
  let calibrationLanguage = null;
  if (pinnedSplitByWork.size === 0) {
    if (preferredCalibrationWorkId || additionalCalibrationWorkIds.length) fail("las calibraciones adicionales requieren splits de obra históricos fijados.");
    const eligible = [...byLanguage.entries()]
      .filter(([, groups]) => groups.length > 1)
      .map(([language, groups]) => ({ language, heldOut: largest(groups) }))
      .sort((left, right) => {
        const leftLength = left.heldOut.records.reduce((sum, item) => sum + [...item.text].length, 0);
        const rightLength = right.heldOut.records.reduce((sum, item) => sum + [...item.text].length, 0);
        return rightLength - leftLength ||
          sha256(left.language).localeCompare(sha256(right.language)) ||
          left.language.localeCompare(right.language);
      });
    const calibrationWork = eligible.length > 1 ? eligible[0].heldOut : null;
    calibrationWorkId = calibrationWork?.workId ?? null;
    calibrationLanguage = calibrationWork?.baseLanguage ?? null;
    const heldOutByLanguage = new Map(eligible.map(item => [item.language, item.heldOut]));
    for (const [language, groups] of byLanguage) {
      const heldOut = heldOutByLanguage.get(language);
      for (const group of groups) {
        splitByWork.set(group.workId, group.workId === heldOut?.workId
          ? (group.workId === calibrationWorkId ? "calibration" : "test")
          : "train");
      }
    }
    return {
      splitByWork,
      calibrationWorkId,
      calibrationLanguage,
      heldOutLanguages: eligible.map(item => item.language).filter(language => language !== calibrationLanguage).sort(),
      heldOutWorkIds: eligible.map(item => item.heldOut.workId).filter(workId => workId !== calibrationWorkId).sort(),
      pinnedWorkCount: 0,
      calibrationWorkIds: calibrationWorkId ? [calibrationWorkId] : [],
      calibrationLanguages: calibrationLanguage ? [calibrationLanguage] : []
    };
  }

  const calibrationEntries = [...pinnedSplitByWork.entries()].filter(([, split]) => split === "calibration");
  if (calibrationEntries.length !== 1) fail("los splits históricos fijados deben contener exactamente una obra calibration.");
  calibrationWorkId = calibrationEntries[0][0];
  const additionalCalibrationSet = new Set(additionalCalibrationWorkIds);
  if (additionalCalibrationSet.size !== additionalCalibrationWorkIds.length ||
      additionalCalibrationWorkIds.some(id => typeof id !== "string" ||
        !/^wikisource-work-[a-f0-9]{24}$/u.test(id) || id === calibrationWorkId ||
        pinnedSplitByWork.has(id) || !workGroups.has(id))) {
    fail("cada calibración adicional debe identificar una obra nueva, única, existente y no fijada previamente.");
  }
  for (const id of additionalCalibrationSet) splitByWork.set(id, "calibration");
  if (preferredCalibrationWorkId && preferredCalibrationWorkId !== calibrationWorkId) {
    fail("la obra calibration fijada no coincide con preferredCalibrationWorkId.");
  }
  const calibrationWork = workGroups.get(calibrationWorkId);
  if (!calibrationWork) fail("la obra calibration fijada no existe en el release adquirido.");
  calibrationLanguage = calibrationWork.baseLanguage;

  for (const [language, groups] of byLanguage) {
    const pinned = groups.filter(group => pinnedSplitByWork.has(group.workId));
    const additionalCalibration = groups.filter(group => additionalCalibrationSet.has(group.workId));
    const unpinned = groups.filter(group => !pinnedSplitByWork.has(group.workId) &&
      !additionalCalibrationSet.has(group.workId));
    for (const group of pinned) splitByWork.set(group.workId, pinnedSplitByWork.get(group.workId));
    if (additionalCalibration.length > 0) {
      const hasPinnedTest = pinned.some(group => pinnedSplitByWork.get(group.workId) === "test");
      if (hasPinnedTest) fail("una lengua no puede añadir calibración si ya tiene una obra test fijada.");
      if (unpinned.length === 0) fail("una calibración adicional requiere otra obra independiente para test.");
      const heldOut = largest(unpinned);
      for (const group of unpinned) splitByWork.set(group.workId, group.workId === heldOut.workId ? "test" : "train");
      continue;
    }
    const languageAlreadyHeldOut = pinned.some(group => {
      const split = pinnedSplitByWork.get(group.workId);
      return split === "test" || split === "calibration";
    });
    if (languageAlreadyHeldOut) {
      for (const group of unpinned) splitByWork.set(group.workId, "train");
    } else if (unpinned.length > 0) {
      const hasPinnedTrain = pinned.some(group => pinnedSplitByWork.get(group.workId) === "train");
      if (hasPinnedTrain || unpinned.length > 1) {
        const heldOut = largest(unpinned);
        for (const group of unpinned) splitByWork.set(group.workId, group.workId === heldOut.workId ? "test" : "train");
      } else {
        for (const group of unpinned) splitByWork.set(group.workId, "train");
      }
    }
  }

  const testGroups = [...workGroups.values()].filter(group => splitByWork.get(group.workId) === "test");
  const testsByLanguage = new Map();
  for (const group of testGroups) testsByLanguage.set(group.baseLanguage, (testsByLanguage.get(group.baseLanguage) ?? 0) + 1);
  if ([...testsByLanguage.values()].some(count => count > 1)) fail("solo se admite una obra test por idioma base en este protocolo.");
  for (const [language, groups] of byLanguage) {
    if (groups.some(group => ["calibration","test"].includes(splitByWork.get(group.workId))) &&
        !groups.some(group => splitByWork.get(group.workId) === "train")) {
      fail("cada idioma con calibration/test debe conservar al menos una obra train independiente.");
    }
  }
  if (testGroups.length < 2) fail("los splits fijados y las nuevas obras deben conservar al menos dos obras test independientes.");
  const calibrationWorkIds = [...calibrationEntries.map(([id]) => id), ...additionalCalibrationWorkIds].sort();
  const calibrationLanguages = [...new Set(calibrationWorkIds.map(id => workGroups.get(id).baseLanguage))].sort();
  return {
    splitByWork,
    calibrationWorkId,
    calibrationLanguage,
    calibrationWorkIds,
    calibrationLanguages,
    heldOutLanguages: [...new Set(testGroups.map(group => group.baseLanguage))].sort(),
    heldOutWorkIds: testGroups.map(group => group.workId).sort(),
    pinnedWorkCount: pinnedSplitByWork.size
  };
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
  const preferredCalibrationIds = new Set(records.map(record => record?.preferredCalibrationWorkId ?? null));
  if (preferredCalibrationIds.size > 1) fail("preferredCalibrationWorkId debe ser idéntico en todos los registros del release.");
  const preferredCalibrationWorkId = [...preferredCalibrationIds][0] ?? null;
  if (preferredCalibrationWorkId !== null &&
      (typeof preferredCalibrationWorkId !== "string" || !/^wikisource-work-[a-f0-9]{24}$/u.test(preferredCalibrationWorkId))) {
    fail("preferredCalibrationWorkId no tiene el formato de workId.");
  }
  const additionalCalibrationSets = new Set(records.map(record =>
    JSON.stringify(record?.additionalCalibrationWorkIds ?? [])));
  if (additionalCalibrationSets.size > 1) fail("additionalCalibrationWorkIds debe ser idéntico en todos los registros del release.");
  const additionalCalibrationWorkIds = JSON.parse([...additionalCalibrationSets][0] ?? "[]");
  if (!Array.isArray(additionalCalibrationWorkIds) ||
      new Set(additionalCalibrationWorkIds).size !== additionalCalibrationWorkIds.length ||
      additionalCalibrationWorkIds.some(id => typeof id !== "string" ||
        !/^wikisource-work-[a-f0-9]{24}$/u.test(id) || id === preferredCalibrationWorkId)) {
    fail("additionalCalibrationWorkIds contiene identidades inválidas o duplicadas.");
  }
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
    // Index 0 is the neutral marker for a page with unknown chapter order.
    // Such pages may share a work, but must never be interpreted as duplicate
    // explicit chapters or as evidence of temporal continuity.
    if (group.creator !== record.creator || group.baseLanguage !== record.baseLanguage ||
        (sequence.sequenceIndex > 0 && group.sequenceIndexes.has(sequence.sequenceIndex))) {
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
      title: record.title,
      workId: sequence.workId,
      workTitle: sequence.workTitle,
      sequenceIndex: sequence.sequenceIndex,
      sequenceBaseOffset: sequence.sequenceBaseOffset,
      split: "train"
    });
  }
  if (datasetVersions.size !== 1) fail("los registros pertenecen a más de una versión de DATA-148.");
  const splitAssignment = assignWorkLevelSplits(workGroups, preferredCalibrationWorkId, additionalCalibrationWorkIds);
  const splitByWork = splitAssignment.splitByWork;
  for (const assignment of assignments) {
    assignment.split = splitByWork.get(assignment.workId);
    if (!assignment.split) fail("una obra quedó sin partición de entrenamiento/evaluación.");
  }
  // Structural continuity coverage is reported separately from task labels:
  // a chapter has prior context only when an earlier chapter of the same work
  // is present in the same work-isolated split.
  const continuityEvidence = Object.fromEntries(["train", "calibration", "test"].map(split => {
    const groups = [...workGroups.values()].filter(group => splitByWork.get(group.workId) === split);
    let multiChapterWorks = 0;
    let recordsWithPriorChapter = 0;
    let worksWithPriorChapter = 0;
    for (const group of groups) {
      // Unknown-order pages use index 0 and cannot count as prior chapters.
      const indexes = [...group.sequenceIndexes].filter(index => index > 0).sort((left, right) => left - right);
      if (indexes.length > 1) multiChapterWorks += 1;
      const priorRecords = Math.max(0, indexes.length - 1);
      recordsWithPriorChapter += priorRecords;
      if (priorRecords > 0) worksWithPriorChapter += 1;
    }
    return [split, {
      works: groups.length,
      multiChapterWorks,
      recordsWithPriorChapter,
      worksWithPriorChapter
    }];
  }));
  const memoryContinuityEvaluation = {
    status: continuityEvidence.train.recordsWithPriorChapter > 0 &&
      continuityEvidence.test.recordsWithPriorChapter > 0
      ? "structural-interchapter-coverage-present-train-and-test"
      : "not-evaluable-insufficient-interchapter-coverage",
    trainingRecordsWithPriorChapter: continuityEvidence.train.recordsWithPriorChapter,
    calibrationRecordsWithPriorChapter: continuityEvidence.calibration.recordsWithPriorChapter,
    testRecordsWithPriorChapter: continuityEvidence.test.recordsWithPriorChapter,
    trainingWorksWithPriorChapter: continuityEvidence.train.worksWithPriorChapter,
    testWorksWithPriorChapter: continuityEvidence.test.worksWithPriorChapter,
    evidenceType: "structural-sequence-availability-not-semantic-memory-or-human-gold"
  };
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
      workTitle: group.workTitle,
      creator: group.creator,
      baseLanguage: group.baseLanguage,
      pageCount: group.records.length,
      split: splitByWork.get(group.workId),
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
  const splitPolicy = Object.freeze({
    strategy: splitAssignment.pinnedWorkCount > 0
      ? "pinned-work-splits-v1"
      : "globally-largest-held-out-work-for-calibration; remaining-largest-held-out-works-for-test; complete-work-isolation",
    preferredCalibrationWorkId,
    additionalCalibrationWorkIds: Object.freeze([...additionalCalibrationWorkIds]),
    calibrationWorkIds: Object.freeze(splitAssignment.calibrationWorkIds),
    calibrationLanguages: Object.freeze(splitAssignment.calibrationLanguages),
    pinnedWorkCount: splitAssignment.pinnedWorkCount,
    calibrationWorkId: splitAssignment.calibrationWorkId,
    calibrationLanguage: splitAssignment.calibrationLanguage,
    heldOutLanguages: Object.freeze(splitAssignment.heldOutLanguages),
    testWorkIds: Object.freeze(splitAssignment.heldOutWorkIds)
  });
  return Object.freeze({
    schemaVersion: "1.1.0",
    datasetId: "wikimedia-wikisource",
    datasetVersion: [...datasetVersions][0],
    retrievedAt: retrievedDate,
    calibrationWorkId: splitAssignment.calibrationWorkId,
    calibrationWorkIds: Object.freeze(splitAssignment.calibrationWorkIds),
    splitPolicy,
    records: Object.freeze(assignments),
    privacyReviews: Object.freeze(privacyReviews),
    continuityEvidence: Object.freeze(continuityEvidence),
    memoryContinuityEvaluation: Object.freeze(memoryContinuityEvaluation),
    policy: "external train/calibration/test split by complete work; preferred calibration work remains fixed across dataset extensions; structural prior-chapter coverage is reported independently per split and is not semantic-memory evidence",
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
  const splitCounts = (items, key) => items.reduce((counts, item) => {
    counts[item[key]] = (counts[item[key]] ?? 0) + 1;
    return counts;
  }, { train: 0, calibration: 0, test: 0 });
  const reportData = {
    status: "sequence-manifest-ready-for-rights-reviewed-adapter",
    schemaVersion: manifest.schemaVersion,
    datasetId: manifest.datasetId,
    datasetVersion: manifest.datasetVersion,
    sourceRecords: records.length,
    works: manifest.privacyReviews.length,
    languages: [...new Set(records.map(record => record.baseLanguage))].sort(),
    assignmentsBySplit: splitCounts(manifest.records, "split"),
    worksBySplit: splitCounts(manifest.privacyReviews, "split"),
    continuityEvidence: manifest.continuityEvidence,
    memoryContinuityEvaluation: manifest.memoryContinuityEvaluation,
    splitPolicy: manifest.splitPolicy.strategy,
    preferredCalibrationWorkId: manifest.splitPolicy.preferredCalibrationWorkId,
    additionalCalibrationWorkIds: manifest.splitPolicy.additionalCalibrationWorkIds,
    calibrationWorkId: manifest.calibrationWorkId,
    calibrationWorkIds: manifest.calibrationWorkIds,
    calibrationLanguages: manifest.splitPolicy.calibrationLanguages,
    pinnedWorkCount: manifest.splitPolicy.pinnedWorkCount,
    calibrationLanguage: manifest.splitPolicy.calibrationLanguage,
    heldOutLanguages: manifest.splitPolicy.heldOutLanguages,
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
