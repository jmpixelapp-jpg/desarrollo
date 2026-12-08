import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, realpath, chmod, lstat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");


const TASKS = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
const PROJECT_EVIDENCE = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/3/scripts/prepare-narrative-neural-textgrid-package.mjs";
const PERMISSIONS = Object.freeze({
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false
});
const ATTRIBUTION = "CC-BY-4.0";

function fail(message) { throw new TypeError("COMPRENSIÓN-30 TextGrid adapter: " + message); }
function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function safeId(value) { return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(value); }
function https(value) { try { return new URL(value).protocol === "https:"; } catch { return false; } }
function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
function spansFromText(text) {
  const result = [];
  const blocks = [...text.matchAll(/\S[\s\S]*?(?=(?:\r?\n){2,}|$)/gu)];
  for (const block of blocks) {
    const source = block[0];
    const sentences = [...source.matchAll(/[^.!?¿¡。！？]+[.!?¿¡。！？]?/gu)];
    let current = "", start = 0;
    const flush = () => {
      const leading = current.match(/^\s*/u)?.[0].length ?? 0;
      const value = current.trim();
      if (Array.from(value).length >= 40) result.push({ text: value, offset: block.index + start + leading });
      current = "";
    };
    for (const sentence of sentences.length ? sentences : [{ 0: source, index: 0 }]) {
      const part = String(sentence[0] ?? "");
      if (!part.trim()) continue;
      if (current && Array.from(current + part).length > 1800) flush();
      if (!current) start = Number(sentence.index ?? 0);
      current += part;
    }
    if (current) flush();
  }
  return result;
}
function validateRightsReview(review, jurisdiction, label) {
  const permissions = review?.permissions;
  const permissionsValid = permissions?.download === true && permissions?.storage === true &&
    permissions?.processing === true && permissions?.training === true &&
    permissions?.evaluation === true && permissions?.commercialUse === true &&
    typeof permissions?.redistribution === "boolean";
  if (!review || review.status !== "approved" || !safeId(review.reviewerReference) ||
      !validDate(review.reviewedAt) || typeof review.method !== "string" || !review.method.trim() ||
      review.jurisdiction !== jurisdiction || !https(review.evidenceUrl) || !permissionsValid) {
    fail("falta revisión humana independiente y permisos por capa (" + label + ").");
  }
}
function containsDirectContactDetails(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text)) return true;
  const candidates = text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  return candidates.some(value => (value.match(/[0-9]/gu) ?? []).length >= 10);
}
function normalizeExtractedText(value) { return value.replace(/\s+/gu, " ").trim(); }
function extractTextFromTei(xml) {
  if (/<!DOCTYPE|<!ENTITY/iu.test(xml)) fail("TEI con DTD o entidades externas no admitido.");
  const withoutHeader = xml.replace(/<(?:[A-Za-z0-9_.-]+:)?teiHeader\b[^>]*>[\s\S]*?<\/(?:[A-Za-z0-9_.-]+:)?teiHeader\s*>/iu, "");
  const textMatch = withoutHeader.match(/<(?:[A-Za-z0-9_.-]+:)?text\b[^>]*>([\s\S]*?)<\/(?:[A-Za-z0-9_.-]+:)?text\s*>/iu);
  if (!textMatch) fail("el objeto TEI no contiene un elemento text verificable.");
  const withBoundaries = textMatch[1]
    .replace(/<(?:[A-Za-z0-9_.-]+:)?(?:lb|pb)\b[^>]*\/?\s*>/giu, " ")
    .replace(/<\/(?:[A-Za-z0-9_.-]+:)?(?:p|div|head|l|lg|sp|ab|quote)\s*>/giu, " ");
  const decoded = withBoundaries.replace(/<[^>]+>/gu, " ")
    .replace(/&amp;/gu, "&").replace(/&lt;/gu, "<").replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"').replace(/&apos;/gu, "'")
    .replace(/&#(\d+);/gu, (_, digits) => String.fromCodePoint(Number(digits)))
    .replace(/&#x([0-9a-f]+);/giu, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)));
  return normalizeExtractedText(decoded);
}
function validateRecord(record, manifest) {
  if (!record || record.datasetId !== "textgrid-conssa" ||
      record.datasetVersion !== manifest.datasetVersion || record.textType !== "document" ||
      record.languageTagWasExplicit !== true || record.speakerMetadataIncluded !== false ||
      record.audioIncluded !== false || typeof record.baseLanguage !== "string" ||
      typeof record.languageTag !== "string" || !record.baseLanguage.trim() || !record.languageTag.trim() ||
      !safeId(record.sourceRecordId) || !safeId(record.documentId) ||
      typeof record.text !== "string" || !record.text.trim() ||
      typeof record.teiXml !== "string" || !record.teiXml.trim() ||
      normalizeExtractedText(record.text) !== extractTextFromTei(record.teiXml) ||
      !/^[0-9a-f]{64}$/u.test(record.textSha256) || sha256(record.text) !== record.textSha256 ||
      !https(record.sourceUrl) || !record.title?.trim() || !record.creator?.trim()) {
    fail("registro privado Area2 incompleto, sin hash o no correspondiente a CoNSSA.");
  }
  const tg = record.textgrid;
  if (!tg || !/^hdl:21\.11113\//u.test(tg.pid ?? "") ||
      !/^textgrid:[a-z0-9]+\.\d+$/u.test(tg.textgridUri ?? "") ||
      !Number.isSafeInteger(tg.revision) || tg.revision < 0 ||
      !/^[0-9a-f]{64}$/u.test(tg.teiSha256 ?? "") || sha256(record.teiXml) !== tg.teiSha256 ||
      !tg.textgridUri.endsWith("." + tg.revision) ||
      !https(tg.metadataEvidenceUrl) || !https(tg.objectUrl) ||
      tg.textLicenseId !== "PDM-1.0" || tg.teiLicenseId !== ATTRIBUTION ||
      tg.metadataLicenseId !== ATTRIBUTION || tg.workLicenseId !== "PUBLIC-DOMAIN") {
    fail("PID/revisión/huellas o licencias TextGrid/CoNSSA no coinciden con el manifiesto revisado.");
  }
  if (!https(tg.workRightsEvidenceUrl)) fail("falta evidencia de derechos de la obra subyacente.");
  validateRightsReview(tg.workRightsReview, manifest.jurisdiction, "obra subyacente");
  validateRightsReview(tg.textRightsReview, manifest.jurisdiction, "texto/transcripción PDM");
  validateRightsReview(tg.teiRightsReview, manifest.jurisdiction, "marcado TEI");
  validateRightsReview(tg.metadataRightsReview, manifest.jurisdiction, "metadatos");
  if (!/\bBrazil\b|\bBR\b/iu.test(manifest.jurisdiction)) fail("el dominio público de la obra debe estar verificado en Brasil.");
  if (record.languageTag !== record.baseLanguage) {
    const v = tg.variantReview;
    if (!v || v.status !== "approved" || v.languageTag !== record.languageTag ||
        !safeId(v.reviewerReference) || !validDate(v.reviewedAt) ||
        typeof v.method !== "string" || !v.method.trim() || !https(v.evidenceUrl)) {
      fail("la variante lingüística necesita revisión humana exacta.");
    }
  }
  if (containsDirectContactDetails(record.text)) {
    fail("texto retenido por posible correo o teléfono identificable.");
  }
}
function assignmentsFor(records, manifest) {
  if (!manifest || manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== "textgrid-conssa" ||
      typeof manifest.datasetVersion !== "string" || !manifest.datasetVersion.trim() ||
      !Array.isArray(manifest.records) || manifest.records.length !== records.length ||
      !Array.isArray(manifest.privacyReviews)) fail("manifiesto DATA-148 TextGrid incompleto.");
  const byId = new Map(records.map(record => [record.sourceRecordId, record]));
  if (byId.size !== records.length) fail("sourceRecordId duplicado.");
  const assignments = new Map(), workSplits = new Map();
  for (const entry of manifest.records) {
    if (!entry || !safeId(entry.sourceRecordId) || !safeId(entry.canonicalWorkId) ||
        !Number.isSafeInteger(entry.sequenceIndex) || entry.sequenceIndex < 0 ||
        !Number.isSafeInteger(entry.sequenceBaseOffset) || entry.sequenceBaseOffset < 0 ||
        !["train", "calibration", "test"].includes(entry.split) ||
        !byId.has(entry.sourceRecordId) || assignments.has(entry.sourceRecordId)) {
      fail("asignación de obra canónica, secuencia u objetivo inválida.");
    }
    const prior = workSplits.get(entry.canonicalWorkId);
    if (prior && prior !== entry.split) fail("fuga de obra canónica entre train/calibration/test.");
    workSplits.set(entry.canonicalWorkId, entry.split);
    assignments.set(entry.sourceRecordId, entry);
  }
  if (assignments.size !== records.length) fail("el manifiesto no cubre todos los registros.");
  const privacy = new Map();
  for (const review of manifest.privacyReviews) {
    if (!review || !safeId(review.canonicalWorkId) || review.status !== "approved" ||
        !safeId(review.reviewerReference) || !validDate(review.reviewedAt) ||
        !https(review.evidenceUrl) || typeof review.method !== "string" || !review.method.trim() ||
        !workSplits.has(review.canonicalWorkId) || privacy.has(review.canonicalWorkId)) {
      fail("revisión de privacidad por obra canónica ausente o inválida.");
    }
    privacy.set(review.canonicalWorkId, review);
  }
  if (privacy.size !== workSplits.size) fail("cada obra canónica requiere revisión de privacidad propia.");
  return { assignments, privacy };
}

/**
 * Converts a private, already acquired and human-reviewed CoNSSA/TextGrid
 * manifest into COMPRENSIÓN-30 weak-label examples. It never fetches or stores
 * corpus data. Synthetic tests for this adapter are not training data.
 */
export function buildNarrativeExternalExamplesFromArea2TextGrid(records, manifest) {
  if (!Array.isArray(records) || records.length === 0 || records.length > 10000) {
    throw new RangeError("Se requieren entre 1 y 10.000 registros TextGrid privados.");
  }
  if (manifest?.provider !== "CoNSSA / TextGrid Repository" ||
      typeof manifest.retrievedAt !== "string" || !Number.isFinite(Date.parse(manifest.retrievedAt)) ||
      !https(manifest.projectEvidenceUrl) || !manifest.jurisdiction) {
    fail("fuente, fecha de adquisición o jurisdicción no verificadas.");
  }
  const { assignments, privacy } = assignmentsFor(records, manifest);
  const examples = [], counts = Object.fromEntries(TASKS.map(task => [task, 0]));
  const works = new Set();
  for (const record of records) {
    validateRecord(record, manifest);
    const assignment = assignments.get(record.sourceRecordId);
    const privacyReview = privacy.get(assignment.canonicalWorkId);
    works.add(assignment.canonicalWorkId);
    const spans = spansFromText(record.text);
    if (!spans.length) fail("el registro no contiene fragmentos narrativos útiles.");
    const tg = record.textgrid;
    const attributionText = [record.creator, record.title, record.sourceUrl, "TextGrid TEI markup and metadata: CC BY 4.0"].join(" — ");
    const workReview = {
      status: "approved", reviewerReference: tg.workRightsReview.reviewerReference,
      reviewedAt: tg.workRightsReview.reviewedAt, method: tg.workRightsReview.method,
      jurisdiction: manifest.jurisdiction, evidenceUrl: tg.workRightsReview.evidenceUrl,
      permissions: tg.workRightsReview.permissions
    };
    const textReview = {
      status: "approved", reviewerReference: tg.textRightsReview.reviewerReference,
      reviewedAt: tg.textRightsReview.reviewedAt, method: tg.textRightsReview.method,
      jurisdiction: manifest.jurisdiction, evidenceUrl: tg.textRightsReview.evidenceUrl,
      permissions: tg.textRightsReview.permissions
    };
    const teiReview = {
      status: "approved", reviewerReference: tg.teiRightsReview.reviewerReference,
      reviewedAt: tg.teiRightsReview.reviewedAt, method: tg.teiRightsReview.method,
      jurisdiction: manifest.jurisdiction, evidenceUrl: tg.teiRightsReview.evidenceUrl,
      permissions: tg.teiRightsReview.permissions
    };
    const metadataReview = {
      status: "approved", reviewerReference: tg.metadataRightsReview.reviewerReference,
      reviewedAt: tg.metadataRightsReview.reviewedAt, method: tg.metadataRightsReview.method,
      jurisdiction: manifest.jurisdiction, evidenceUrl: tg.metadataRightsReview.evidenceUrl,
      permissions: tg.metadataRightsReview.permissions
    };
    const textGridPin = {
      status: "exact-match", method: "textgrid-repository-object-metadata",
      pid: tg.pid, textgridUri: tg.textgridUri, revision: tg.revision,
      licenseId: "PDM-1.0", checksumSha256: tg.teiSha256, evidenceUrl: tg.metadataEvidenceUrl
    };
    const rightsLayers = [
      { layer: "text", licenseId: "PDM-1.0", evidenceUrl: tg.objectUrl,
        platformVerification: textGridPin, rightsReview: textReview,
        permissions: tg.textRightsReview.permissions, attributionRequired: false },
      { layer: "underlying-work", licenseId: "PUBLIC-DOMAIN", evidenceUrl: tg.workRightsEvidenceUrl,
        rightsReview: workReview, permissions: tg.workRightsReview.permissions, attributionRequired: false },
      { layer: "transcription", licenseId: "PDM-1.0", evidenceUrl: tg.objectUrl,
        platformVerification: textGridPin, rightsReview: textReview,
        permissions: tg.textRightsReview.permissions, attributionRequired: false },
      { layer: "edition", licenseId: ATTRIBUTION, evidenceUrl: tg.metadataEvidenceUrl,
        platformVerification: { ...textGridPin, licenseId: ATTRIBUTION },
        rightsReview: teiReview, permissions: tg.teiRightsReview.permissions, attributionRequired: true,
        attributionText, },
      { layer: "metadata", licenseId: ATTRIBUTION, evidenceUrl: tg.metadataEvidenceUrl,
        rightsReview: metadataReview, permissions: tg.metadataRightsReview.permissions, attributionRequired: true,
        attributionText },
      { layer: "annotation", licenseId: "project-owned-internal", evidenceUrl: PROJECT_EVIDENCE,
        ownershipAttestation: { status: "project-owned", project: "COMPRENSION-30",
          method: "deterministic-project-weak-label-generation", version: "narrative-cue-supervision-v1",
          evidenceUrl: PROJECT_EVIDENCE }, permissions: PERMISSIONS, attributionRequired: false }
    ];
    for (const span of spans) for (const task of TASKS) {
      const present = hasNarrativeWeakSignal(task, span.text);
      examples.push({
        id: record.sourceRecordId + ":" + span.offset + ":" + task,
        task, text: span.text, label: present ? "signal-present" : "signal-absent",
        language: record.baseLanguage, variant: record.languageTag,
        continuity: { continuityId: assignment.canonicalWorkId,
          sequenceIndex: assignment.sequenceIndex,
          sequenceOffset: assignment.sequenceBaseOffset + span.offset },
        provenance: { origin: "external-corpus", sourceId: "textgrid-conssa",
          workId: assignment.canonicalWorkId, release: record.datasetVersion,
          licenseId: "PDM-1.0", rightsVerified: true,
          rightsEvidenceUrl: tg.workRightsEvidenceUrl, jurisdiction: manifest.jurisdiction,
          purpose: assignment.split === "train" ? "training" :
            assignment.split === "calibration" ? "calibration" : "evaluation",
          split: assignment.split },
        rightsManifest: { provider: "CoNSSA / TextGrid Repository",
          title: record.title, authorOrRightsholder: record.creator,
          sourceUrl: record.sourceUrl, release: record.datasetVersion,
          retrievedAt: manifest.retrievedAt, checksumSha256: record.textSha256,
          textLicenseId: "PDM-1.0", annotationLicenseId: "project-owned-internal",
          jurisdiction: manifest.jurisdiction, permissions: PERMISSIONS, rightsLayers,
          privacyReview: { status: "approved", reviewerReference: privacyReview.reviewerReference,
            reviewedAt: privacyReview.reviewedAt, evidenceUrl: privacyReview.evidenceUrl,
            method: privacyReview.method,
            screening: { status: "passed", directIdentifiersDetected: 0,
              method: "email-and-direct-phone-pattern-screen-v1", version: "1.0.0" } },
          retention: "private-temporary-training-package; delete-after-training",
          accessControl: "outside-repository-restricted-file-mode-0600",
          attributionRequired: true, attributionText },
        annotationProvenance: { status: "weak",
          method: "COMPRENSION-30 multilingual narrative cue weak labels v1",
          licenseId: "project-owned-internal", rightsVerified: true,
          rightsEvidenceUrl: PROJECT_EVIDENCE,
          reviewerReference: "COMPRENSION30-project-owned-weak-label-generator-v1",
          reviewedAt: manifest.retrievedAt.slice(0, 10) },
        ...(record.languageTag !== record.baseLanguage ? { variantReview: tg.variantReview } : {})
      });
      counts[task] += 1;
    }
  }
  return Object.freeze({
    examples: Object.freeze(examples),
    report: Object.freeze({
      schemaVersion: "comprension30-area2-textgrid-conssa-adapter-report-1.0.0",
      datasetId: "textgrid-conssa", datasetVersion: manifest.datasetVersion,
      sourceRecords: records.length, canonicalWorks: works.size, examples: examples.length,
      tasks: counts, annotationQuality: "project-generated-weak-cue-labels-not-human-gold",
      rawTextInReport: false, sourceTextsCopiedToPublicRepository: false
    })
  });
}

function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}
async function assertPrivateInput(filename, label) {
  const absolute = path.resolve(filename);
  const privateRoot = path.resolve(REPO_ROOT, "2/.private-training-corpus");
  const rootInfo = await lstat(privateRoot);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) fail("el workspace privado DATA-148 no es un directorio regular.");
  const [rootReal, targetReal] = await Promise.all([realpath(privateRoot), realpath(absolute)]);
  if (!within(rootReal, targetReal)) fail(label + " debe permanecer dentro de 2/.private-training-corpus.");
  const info = await lstat(absolute);
  if (!info.isFile() || info.isSymbolicLink()) fail(label + " debe ser un archivo regular no simbólico.");
  return absolute;
}
async function assertPrivateOutput(filename, label) {
  const absolute = path.resolve(filename);
  const repositoryReal = await realpath(REPO_ROOT);
  const parentReal = await realpath(path.dirname(absolute));
  if (within(repositoryReal, absolute) || within(repositoryReal, parentReal)) {
    fail(label + " debe permanecer fuera del repositorio.");
  }
  try { await lstat(absolute); fail(label + " ya existe; no se sobrescriben salidas privadas."); }
  catch (error) { if (error?.code !== "ENOENT") throw error; }
  return absolute;
}
function parseJsonl(source, label) {
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length) fail(label + " está vacío.");
  return lines.map((line, index) => {
    if (!line.trim()) fail("línea vacía en " + label + ": " + (index + 1));
    try { return JSON.parse(line); } catch { fail("JSON inválido en " + label + ": " + (index + 1)); }
  });
}
export async function runArea2TextGridNarrativePackagePreparation({
  inputPath, sequenceManifestPath, outputPath, reportPath
}) {
  if (![inputPath, sequenceManifestPath, outputPath, reportPath].every(value =>
      typeof value === "string" && value.trim())) {
    throw new TypeError("Se requieren rutas privadas para registros TextGrid, manifiesto, paquete e informe.");
  }
  const [input, manifestFile, output, reportFile] = await Promise.all([
    assertPrivateInput(inputPath, "Los registros CoNSSA/TextGrid"),
    assertPrivateInput(sequenceManifestPath, "El manifiesto DATA-148"),
    assertPrivateOutput(outputPath, "El paquete COMPRENSIÓN-30"),
    assertPrivateOutput(reportPath, "El informe agregado")
  ]);
  if (new Set([input, manifestFile, output, reportFile]).size !== 4) {
    fail("cada entrada y salida debe usar una ruta distinta.");
  }
  const [inputBytes, manifestBytes] = await Promise.all([readFile(input), readFile(manifestFile)]);
  const records = parseJsonl(new TextDecoder("utf-8", { fatal: true }).decode(inputBytes), "JSONL TextGrid");
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  const prepared = buildNarrativeExternalExamplesFromArea2TextGrid(records, manifest);
  const outputJsonl = prepared.examples.map(example => JSON.stringify(example)).join("\n") + "\n";
  const reportJson = JSON.stringify(prepared.report, null, 2) + "\n";
  await mkdir(path.dirname(output), { recursive: true, mode: 0o700 });
  await mkdir(path.dirname(reportFile), { recursive: true, mode: 0o700 });
  await chmod(path.dirname(output), 0o700);
  await chmod(path.dirname(reportFile), 0o700);
  await writeFile(output, outputJsonl, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(reportFile, reportJson, { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({ status: "area2-textgrid-conssa-narrative-package-prepared",
    sourceRecords: records.length, examples: prepared.examples.length,
    tasks: prepared.report.tasks, outputPath: output, reportPath: reportFile,
    rawTextWrittenToReport: false, rawTeiWrittenToOutput: false });
}
const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invoked && import.meta.url === invoked) {
  const [inputPath, sequenceManifestPath, outputPath, reportPath] = process.argv.slice(2);
  try {
    const result = await runArea2TextGridNarrativePackagePreparation({
      inputPath, sequenceManifestPath, outputPath, reportPath
    });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
