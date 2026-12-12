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
// DATA-413 cycle restriction applies to the transcription layer as well as the underlying work.
const ALLOWED_TRANSCRIPTION_LICENSES = new Set(["cc0-1.0", "public-domain", "public-domain-mark-1.0", "pdm-1.0"]);
const ALLOWED_WORK_LICENSES = new Set(["cc0-1.0", "public-domain", "public-domain-mark-1.0", "pdm-1.0"]);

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
  const workTitle = (marker ? title.replace(marker[0], "") : title)
    .replace(/\s+/gu, " ").replace(/[,:;،]\s*$/u, "").trim();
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
    const scopeReview = record?.wikisource?.sequenceScopeReview;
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
        !ALLOWED_WORK_LICENSES.has(normalizeLicenseId(record.wikisource?.workLicense)) ||
        normalizeLicenseId(record.wikisource?.transcriptionLicense) !== normalizeLicenseId(record.license) ||
        rights?.status !== "approved" || rights?.reviewMethod !== "assistant-ai-evidence-review" ||
        rights?.jurisdiction?.toLowerCase().includes("brazil") !== true ||
        rights?.confidence !== "high" || typeof rights?.reviewBasis !== "string" || rights.reviewBasis.length < 80 ||
        !rights?.evidenceUrl?.startsWith("https://") || !dateOnly(rights?.reviewedAt) ||
        pin?.status !== "exact-match" || pin.expectedPageId !== record.wikisource.pageId ||
        pin.expectedRevisionId !== record.wikisource.revisionId || normalizeLicenseId(pin.expectedTranscriptionLicenseId) !== normalizeLicenseId(record.license) ||
        !Number.isSafeInteger(record.wikisource?.pageId) || !Number.isSafeInteger(record.wikisource?.revisionId) ||
        scopeReview?.status !== "approved" ||
        scopeReview?.method !== "assistant-ai-sequence-inventory-evidence-review" ||
        scopeReview?.assurance !== "assistant-ai-reviewed-not-human-or-legal-certification" ||
        scopeReview?.reviewerReference !== "assistant-ai" ||
        !Array.isArray(scopeReview?.sequenceIndexes) || scopeReview.sequenceIndexes.length < 1 ||
        !scopeReview.sequenceIndexes.every((value, index, values) => Number.isSafeInteger(value) && value >= 0 &&
          (index === 0 || value > values[index - 1])) ||
        !scopeReview?.evidenceUrl?.startsWith("https://") ||
        !dateOnly(scopeReview?.reviewedAt) ||
        typeof scopeReview?.reviewBasis !== "string" || scopeReview.reviewBasis.trim().length < 80) {
      fail("registro sin identidad, checksum SHA-256, licencia CC0/dominio público por capa, pin de revisión o revisión de derechos en Brasil verificable.");
    }
    if (sourceIds.has(record.sourceRecordId) || documentIds.has(record.documentId)) {
      fail("sourceRecordId o documentId duplicado.");
    }
    if (hasDirectContactDetails(record.text)) {
      fail("se detectó correo o teléfono directo; el texto queda bloqueado para revisión.");
    }
    const sequence = deriveWorkSequence(record);
    if (!scopeReview.sequenceIndexes.includes(sequence.sequenceIndex)) {
      fail("el índice de capítulo no figura en el inventario completo revisado de su obra.");
    }
    const scopeIdentity = JSON.stringify([
      scopeReview.sequenceIndexes, scopeReview.evidenceUrl, scopeReview.reviewerReference,
      dateOnly(scopeReview.reviewedAt), scopeReview.method, scopeReview.assurance
    ]);
    const group = workGroups.get(sequence.workId) ?? {
      workId: sequence.workId, workTitle: sequence.workTitle, creator: record.creator,
      baseLanguage: record.baseLanguage, records: [], sequenceIndexes: new Set(),
      sequenceScopeReview: {
        sequenceIndexes: [...scopeReview.sequenceIndexes], evidenceUrl: scopeReview.evidenceUrl,
        reviewerReference: scopeReview.reviewerReference, reviewedAt: dateOnly(scopeReview.reviewedAt),
        method: scopeReview.method, assurance: scopeReview.assurance
      },
      sequenceScopeIdentity: scopeIdentity
    };
    if (group.creator !== record.creator || group.baseLanguage !== record.baseLanguage ||
        group.sequenceIndexes.has(sequence.sequenceIndex) || group.sequenceScopeIdentity !== scopeIdentity) {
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
  const workScopes = [...workGroups.values()].map(group => {
    const observed = [...group.sequenceIndexes].sort((a, b) => a - b);
    const expected = group.sequenceScopeReview.sequenceIndexes;
    if (observed.length !== expected.length || observed.some((value, index) => value !== expected[index])) {
      fail("los capítulos adquiridos no cubren exactamente el inventario completo revisado de " + group.workTitle + ".");
    }
    return {
      workId: group.workId, sequenceIndexes: expected, evidenceUrl: group.sequenceScopeReview.evidenceUrl,
      reviewerReference: group.sequenceScopeReview.reviewerReference, reviewedAt: group.sequenceScopeReview.reviewedAt,
      method: group.sequenceScopeReview.method, assurance: group.sequenceScopeReview.assurance
    };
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
    workScopes: Object.freeze(workScopes),
    privacyReviews: Object.freeze(privacyReviews),
    policy: "train-only auxiliary examples; chapters from the same work share continuity; DATA-77 remains a separate weak-label project evaluation split",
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
    assignmentsBySplit: { train: manifest.records.length, calibration: 0, test: 0 },
    worksBySplit: { train: manifest.privacyReviews.length, calibration: 0, test: 0 },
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
