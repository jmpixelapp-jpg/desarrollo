import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir, realpath, chmod, lstat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { hasNarrativeWeakSignal } from "../dist/narrative-neural-corpus-supervision.js";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const RIGHTS_EVIDENCE_CODE_URL = "https://github.com/jmpixelapp-jpg/desarrollo/blob/main/3/scripts/prepare-narrative-neural-external-package.mjs";
const TASKS = ["character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"];
const MAX_NEGATIVE_EXAMPLES_PER_POSITIVE = 3;
const TEXT_LICENSES = new Set(["CC0-1.0", "CC-BY-3.0", "CC-BY-4.0", "CC-BY-SA-3.0", "CC-BY-SA-4.0"]);
const ATTRIBUTION_LICENSES = new Set(["CC-BY-3.0", "CC-BY-4.0", "CC-BY-SA-3.0", "CC-BY-SA-4.0"]);
const SHARE_ALIKE_LICENSES = new Set(["CC-BY-SA-3.0", "CC-BY-SA-4.0"]);
const WORK_LICENSES = new Set(["PUBLIC-DOMAIN", "CC0-1.0"]);
const TRANSCRIPTION_LICENSE_EVIDENCE_KINDS = new Set([
  "mediawiki-rest-page-license-metadata",
  "page-specific-dc-rights-manually-reviewed"
]);
const PERMISSIONS = Object.freeze({
  download: true, storage: true, processing: true, training: true,
  evaluation: true, commercialUse: true, redistribution: false
});

function fail(message) { throw new TypeError("COMPRENSIÓN-30 Area2 adapter: " + message); }
function sha256(value) { return createHash("sha256").update(value, "utf8").digest("hex"); }
function normalizeLicenseId(value) { return String(value ?? "").trim().toUpperCase().replace(/[\s_]+/gu, "-"); }
function isHttps(value) {
  try { const url = new URL(value); return url.protocol === "https:"; } catch { return false; }
}
function isSafeId(value) { return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/u.test(value); }
function dateOnly(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : "";
}
export function resolveTranscriptionLicenseEvidence(source) {
  const method = source?.transcriptionLicenseEvidence;
  const evidenceUrl = source?.transcriptionLicenseEvidenceUrl ?? source?.platformLicenseUrl;
  const siteDefaultTranscriptionLicenseId = source?.siteDefaultTranscriptionLicenseId ?? source?.transcriptionLicense;
  if (!TRANSCRIPTION_LICENSE_EVIDENCE_KINDS.has(method) ||
      !isHttps(evidenceUrl) || !isHttps(source?.platformLicenseUrl)) {
    fail("la evidencia de licencia de transcripción no es compatible o no tiene URL HTTPS.");
  }
  if (method === "page-specific-dc-rights-manually-reviewed" &&
      (!source.reviewedSourcePin?.declaredTranscriptionLicenseId ||
       source.reviewedSourcePin.declaredTranscriptionLicenseId !== source.transcriptionLicense)) {
    fail("la licencia declarada por página no coincide con el pin revisado.");
  }
  return {
    method,
    evidenceUrl,
    siteDefaultTranscriptionLicenseId,
    siteDefaultLicenseUrl: source.platformLicenseUrl
  };
}

function hasDirectContactDetails(text) {
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/iu.test(text)) return true;
  const candidates = text.match(/\+?[0-9][0-9 ().-]{8,}[0-9]/gu) ?? [];
  return candidates.some(value => (value.match(/[0-9]/gu) ?? []).length >= 10);
}
function splitLongBlock(block, maxCodePoints = 1800) {
  const sentences = [...block.matchAll(/[^.!?。！？]+[.!?。！？]*/gu)];
  const units = sentences.length ? sentences : [{ 0: block, index: 0 }];
  const result = [];
  let current = "", currentStart = 0;
  const flush = () => {
    const leading = current.match(/^\s*/u)?.[0].length ?? 0;
    const value = current.trim();
    if (Array.from(value).length >= 40) result.push({ text: value, offset: currentStart + leading });
    current = "";
  };
  for (const unit of units) {
    const sentence = String(unit[0] ?? "");
    const sentenceStart = Number(unit.index ?? 0);
    if (!sentence.trim()) continue;
    if (Array.from(sentence).length > maxCodePoints) {
      if (current) flush();
      const chars = Array.from(sentence);
      for (let offset = 0; offset < chars.length; offset += maxCodePoints) {
        const piece = chars.slice(offset, offset + maxCodePoints).join("");
        const leading = piece.match(/^\s*/u)?.[0].length ?? 0;
        const value = piece.trim();
        if (Array.from(value).length >= 40) {
          result.push({ text: value, offset: sentenceStart + chars.slice(0, offset).join("").length + leading });
        }
      }
      continue;
    }
    if (current && Array.from(current + sentence).length > maxCodePoints) flush();
    if (!current) currentStart = sentenceStart;
    current += sentence;
  }
  if (current) flush();
  return result;
}
export function extractNarrativeSpans(text) {
  if (typeof text !== "string") throw new TypeError("El texto narrativo debe ser una cadena.");
  const spans = [];
  const blocks = [...text.matchAll(/\S[\s\S]*?(?=(?:\r?\n){2,}|$)/gu)];
  // Reconcile each derived span inside the exact source block. The block
  // itself is a verbatim slice of the original text, while splitLongBlock may
  // trim sentence boundaries; locating within the block avoids trusting
  // derived offsets after Unicode/code-point chunking and whitespace trimming.
  let sourceCursor = 0;
  for (const match of blocks) {
    const block = match[0];
    let blockCursor = 0;
    for (const span of splitLongBlock(block)) {
      const localOffset = block.indexOf(span.text, blockCursor);
      const offset = match.index + localOffset;
      if (localOffset < 0 || offset < sourceCursor ||
          text.slice(offset, offset + span.text.length) !== span.text) {
        fail("no se pudo resolver un fragmento contra su texto de origen.");
      }
      spans.push({ text: span.text, offset });
      blockCursor = localOffset + span.text.length;
      sourceCursor = offset + span.text.length;
    }
  }
  return spans;
}

function deterministicSample(items, limit) {
  if (items.length <= limit) return [...items];
  if (limit <= 0) return [];
  if (limit === 1) return [items[Math.floor((items.length - 1) / 2)]];
  return Array.from({ length: limit }, (_, index) =>
    items[Math.floor(index * (items.length - 1) / (limit - 1))]
  );
}

export function selectChapterAwareExternalExamples(examples, sequenceRecords, multiChapterOnlyTasks = ["memory", "temporal", "causal", "coherence"]) {
  if (!Array.isArray(examples) || !Array.isArray(sequenceRecords) ||
      !Array.isArray(multiChapterOnlyTasks) ||
      multiChapterOnlyTasks.some(task => !TASKS.includes(task))) {
    throw new TypeError("Se requieren ejemplos, registros de secuencia y tareas multicapítulo válidas.");
  }
  const sequenceIndicesByWork = new Map();
  for (const record of sequenceRecords) {
    if (typeof record?.workId !== "string" || !Number.isSafeInteger(record.sequenceIndex) ||
        record.sequenceIndex < 0) throw new TypeError("Registro de secuencia inválido.");
    const indices = sequenceIndicesByWork.get(record.workId) ?? new Set();
    indices.add(record.sequenceIndex);
    sequenceIndicesByWork.set(record.workId, indices);
  }
  const multiChapterWorkIds = [...sequenceIndicesByWork.entries()]
    .filter(([, sequenceIndices]) => sequenceIndices.size >= 3)
    .map(([workId]) => workId).sort();
  const multiChapterSet = new Set(multiChapterWorkIds);
  const selected = examples.filter(example =>
    !multiChapterOnlyTasks.includes(example.task) ||
    multiChapterSet.has(example?.continuity?.continuityId));
  return Object.freeze({
    examples: Object.freeze(selected),
    multiChapterWorkIds: Object.freeze(multiChapterWorkIds),
    excludedExamples: examples.length - selected.length,
    multiChapterOnlyTasks: Object.freeze([...multiChapterOnlyTasks])
  });
}

export function selectExternalNarrativeTasks(examples, allowedTasks = TASKS) {
  if (!Array.isArray(examples) || !Array.isArray(allowedTasks) || allowedTasks.length === 0 ||
      allowedTasks.some(task => !TASKS.includes(task)) ||
      new Set(allowedTasks).size !== allowedTasks.length) {
    throw new TypeError("Se requieren ejemplos y una allowlist no vacía de tareas narrativas únicas y válidas.");
  }
  const allowed = new Set(allowedTasks);
  const selected = examples.filter(example => allowed.has(example?.task));
  const excludedExamplesByTask = Object.fromEntries(TASKS.filter(task => !allowed.has(task)).map(task => [
    task, examples.filter(example => example?.task === task).length
  ]));
  return Object.freeze({
    examples: Object.freeze(selected),
    includedTasks: Object.freeze(TASKS.filter(task => allowed.has(task))),
    excludedExamples: examples.length - selected.length,
    excludedExamplesByTask: Object.freeze(excludedExamplesByTask)
  });
}

export function capExternalExamplesByWorkTask(examples, capPerWorkTask = 24) {
  if (!Array.isArray(examples) || !Number.isSafeInteger(capPerWorkTask) ||
      capPerWorkTask < 1 || capPerWorkTask > 256) {
    throw new RangeError("Se requiere una lista de ejemplos y un límite entero entre 1 y 256 por obra/tarea.");
  }
  const groups = new Map();
  for (const example of examples) {
    const workId = example?.provenance?.workId;
    const task = example?.task;
    if (typeof workId !== "string" || !workId || !TASKS.includes(task) ||
        !["signal-present", "signal-absent"].includes(example?.label)) {
      throw new TypeError("Cada ejemplo debe conservar obra, tarea y etiqueta weak-label válidas.");
    }
    const key = workId + "/" + task;
    if (!groups.has(key)) groups.set(key, { workId, task, present: [], absent: [] });
    groups.get(key)[example.label === "signal-present" ? "present" : "absent"].push(example);
  }
  const selected = [];
  for (const group of groups.values()) {
    let presentQuota = Math.min(group.present.length, Math.ceil(capPerWorkTask / 2));
    // Negative-only work/task groups are weak evidence of absence, not proof
    // that the narrative phenomenon is absent. Limit their contribution so
    // they cannot swamp rare positive examples from other works.
    const negativeOnlyCap = Math.min(4, capPerWorkTask);
    let absentQuota = Math.min(group.absent.length,
      group.present.length === 0 ? negativeOnlyCap : capPerWorkTask - presentQuota);
    let remaining = capPerWorkTask - presentQuota - absentQuota;
    if (remaining > 0 && group.present.length > 0) {
      const addPresent = Math.min(group.present.length - presentQuota, remaining);
      presentQuota += addPresent;
      remaining -= addPresent;
    }
    if (remaining > 0 && group.present.length > 0) {
      const addAbsent = Math.min(group.absent.length - absentQuota, remaining);
      absentQuota += addAbsent;
    }
    selected.push(
      ...deterministicSample(group.present, presentQuota),
      ...deterministicSample(group.absent, absentQuota)
    );
  }
  // Apply a second, task-wide cap after the per-work quotas. Negative-only
  // works are weak absence signals, not evidence that a phenomenon never occurs.
  // Keep every sampled positive and deterministically downsample only negatives.
  const byTask = new Map();
  for (const example of selected) {
    const group = byTask.get(example.task) ?? { present: [], absent: [] };
    group[example.label === "signal-present" ? "present" : "absent"].push(example);
    byTask.set(example.task, group);
  }
  const balanced = [];
  for (const group of byTask.values()) {
    if (group.present.length === 0 || group.absent.length === 0) {
      balanced.push(...group.present, ...group.absent);
      continue;
    }
    const negativeLimit = Math.min(
      group.absent.length,
      group.present.length * MAX_NEGATIVE_EXAMPLES_PER_POSITIVE
    );
    balanced.push(
      ...group.present,
      ...deterministicSample(group.absent, negativeLimit)
    );
  }
  balanced.sort((a, b) =>
    a.provenance.workId.localeCompare(b.provenance.workId) ||
    a.task.localeCompare(b.task) ||
    (a.continuity?.sequenceIndex ?? 0) - (b.continuity?.sequenceIndex ?? 0) ||
    (a.continuity?.sequenceOffset ?? 0) - (b.continuity?.sequenceOffset ?? 0) ||
    a.id.localeCompare(b.id)
  );
  return balanced;
}
function validateSourceRecord(record, sequenceManifest, retrievedAt) {
  if (!record || record.datasetId !== "wikimedia-wikisource" ||
      record.datasetVersion !== sequenceManifest.datasetVersion ||
      record.textType !== "document" || record.languageTagWasExplicit !== true ||
      record.speakerMetadataIncluded !== false || record.audioIncluded !== false ||
      typeof record.baseLanguage !== "string" || !record.baseLanguage.trim() ||
      typeof record.languageTag !== "string" || !record.languageTag.trim() ||
      typeof record.title !== "string" || !record.title.trim() ||
      typeof record.creator !== "string" || !record.creator.trim() ||
      typeof record.text !== "string" || !record.text.trim() ||
      !isSafeId(record.sourceRecordId) || !isSafeId(record.documentId) ||
      !isHttps(record.sourceUrl) ||
      !/^[a-f0-9]{64}$/u.test(record.textSha256) || sha256(record.text) !== record.textSha256) {
    fail("registro Area2 no íntegro, no Wikisource o sin SHA-256 verificable.");
  }
  const source = record.wikisource;
  const sourceHost = typeof source?.sourceEdition === "string"
    ? source.sourceEdition + ".wikisource.org" : "";
  let sourceHostMatches = false;
  try { sourceHostMatches = new URL(record.sourceUrl).hostname.toLowerCase() === sourceHost.toLowerCase(); }
  catch { sourceHostMatches = false; }
  let transcriptionLicenseEvidence;
  try { transcriptionLicenseEvidence = resolveTranscriptionLicenseEvidence(source); }
  catch (error) { fail(error instanceof Error ? error.message : "evidencia de licencia no válida."); }
  if (!source || !sourceHostMatches ||
      !Number.isSafeInteger(source.pageId) || source.pageId < 1 ||
      !Number.isSafeInteger(source.revisionId) || source.revisionId < 1 ||
      source.reviewedSourcePin?.status !== "exact-match" ||
      source.pageId !== source.reviewedSourcePin.expectedPageId ||
      source.revisionId !== source.reviewedSourcePin.expectedRevisionId ||
      source.transcriptionLicense !== record.license ||
      source.reviewedSourcePin.expectedTranscriptionLicenseId !== record.license ||
      !isHttps(source.workLicenseEvidenceUrl) ||
      !WORK_LICENSES.has(normalizeLicenseId(source.workLicense)) || !TEXT_LICENSES.has(normalizeLicenseId(record.license))) {
    fail("pin de página/revisión, licencia de transcripción o licencia de obra no coincide con DATA-148.");
  }
  const review = source.rightsReview;
  if (!review || review.status !== "approved" || review.reviewMethod !== "assistant-ai-evidence-review" ||
      review.assurance !== "assistant-ai-reviewed-not-human-or-legal-certification" ||
      review.reviewerReference !== "assistant-ai" || review.confidence !== "high" ||
      typeof review.reviewBasis !== "string" || review.reviewBasis.trim().length < 80 ||
      !dateOnly(review.reviewedAt) || !isHttps(review.evidenceUrl) ||
      typeof review.evidenceReference !== "string" || !review.evidenceReference.trim() ||
      typeof review.jurisdiction !== "string" || !review.jurisdiction.trim()) {
    fail("falta la revisión asistida por IA, con evidencia y confianza alta, de derechos por obra y jurisdicción.");
  }
  if (normalizeLicenseId(source.workLicense) === "PUBLIC-DOMAIN" && !/\bBrazil\b|\bBR\b/iu.test(review.jurisdiction)) {
    fail("la declaración de dominio público no tiene jurisdicción brasileña comprobada para este pipeline.");
  }
  const attributionRequired = ATTRIBUTION_LICENSES.has(normalizeLicenseId(record.license));
  if (record.attributionRequired !== attributionRequired ||
      (attributionRequired && (!record.attribution || record.attribution.creator !== record.creator ||
        record.attribution.title !== record.title || record.attribution.sourceUrl !== record.sourceUrl ||
        record.attribution.license !== record.license || !isHttps(record.attribution.sourceUrl)))) {
    fail("la atribución de la licencia de transcripción está incompleta.");
  }
  if (record.languageTag !== record.baseLanguage) {
    const variant = source.variantReview;
    if (!variant || variant.status !== "approved" || variant.languageTag !== record.languageTag ||
        variant.method !== "assistant-ai-locale-evidence-review" ||
        variant.assurance !== "assistant-ai-locale-reviewed-not-human-native-speaker-certification" ||
        variant.reviewerReference !== "assistant-ai" || variant.confidence !== "high" ||
        typeof variant.reviewBasis !== "string" || variant.reviewBasis.trim().length < 80 ||
        !dateOnly(variant.reviewedAt) || !isHttps(variant.evidenceUrl)) {
      fail("la variante regional no tiene una revisión asistida por IA exacta por obra.");
    }
  }
  if (hasDirectContactDetails(record.text)) fail("texto bloqueado por posible correo o teléfono identificable.");
  if (!dateOnly(retrievedAt)) fail("retrievedAt del manifiesto no es una fecha ISO válida.");
}
function mapPrivacyReviews(manifest, assignments) {
  if (!Array.isArray(manifest.privacyReviews)) fail("el manifiesto de secuencia debe incluir revisión asistida por IA de privacidad por obra.");
  const requiredWorks = new Set([...assignments.values()].map(entry => entry.workId));
  const reviews = new Map();
  for (const review of manifest.privacyReviews) {
    if (!review || !isSafeId(review.workId) || review.status !== "approved" ||
        review.method !== "assistant-ai-privacy-evidence-review" ||
        review.assurance !== "assistant-ai-reviewed-not-human-or-legal-certification" ||
        review.reviewerReference !== "assistant-ai" || review.confidence !== "high" ||
        typeof review.reviewBasis !== "string" || review.reviewBasis.trim().length < 80 ||
        !dateOnly(review.reviewedAt) || !isHttps(review.evidenceUrl) ||
        !requiredWorks.has(review.workId) || reviews.has(review.workId)) {
      fail("revisión asistida por IA de privacidad por obra ausente, duplicada o incompleta.");
    }
    reviews.set(review.workId, review);
  }
  if (reviews.size !== requiredWorks.size) fail("cada obra necesita su propia revisión humana de privacidad.");
  return reviews;
}

function mapWorkEntries(records, manifest) {
  if (!manifest || manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== "wikimedia-wikisource" ||
      typeof manifest.datasetVersion !== "string" || !manifest.datasetVersion.trim() ||
      !Array.isArray(manifest.records) || manifest.records.length !== records.length) {
    fail("el manifiesto de secuencia debe cubrir exactamente todos los registros Wikisource.");
  }
  const bySource = new Map(records.map(record => [record.sourceRecordId, record]));
  if (bySource.size !== records.length) fail("sourceRecordId duplicado en los registros Area2.");
  const assignments = new Map();
  const workSplits = new Map();
  for (const entry of manifest.records) {
    if (!entry || !isSafeId(entry.sourceRecordId) || !isSafeId(entry.workId) ||
        !Number.isSafeInteger(entry.sequenceIndex) || entry.sequenceIndex < 0 ||
        !Number.isSafeInteger(entry.sequenceBaseOffset) || entry.sequenceBaseOffset < 0 ||
        !["train", "calibration", "test"].includes(entry.split) ||
        !bySource.has(entry.sourceRecordId) || assignments.has(entry.sourceRecordId)) {
      fail("asignación de obra, capítulo, offset o partición inválida/duplicada.");
    }
    const priorSplit = workSplits.get(entry.workId);
    if (priorSplit && priorSplit !== entry.split) fail("una misma obra aparece en más de una partición.");
    workSplits.set(entry.workId, entry.split);
    assignments.set(entry.sourceRecordId, entry);
  }
  if (assignments.size !== records.length) fail("faltan asignaciones para algunos registros Area2.");
  return assignments;
}

export function buildNarrativeExternalExamplesFromArea2Wikisource(records, sequenceManifest) {
  if (!Array.isArray(records) || records.length === 0 || records.length > 10000) {
    throw new RangeError("Se requieren entre 1 y 10.000 registros Wikisource privados.");
  }
  const retrievedAt = sequenceManifest?.retrievedAt;
  const assignments = mapWorkEntries(records, sequenceManifest);
  const privacyReviews = mapPrivacyReviews(sequenceManifest, assignments);
  const examples = [];
  const taskCounts = Object.fromEntries(TASKS.map(task => [task, 0]));
  const languageCounts = Object.create(null);
  const variantCounts = Object.create(null);
  const labelCounts = Object.fromEntries(TASKS.map(task => [task, { present: 0, absent: 0 }]));
  const workIds = new Set();
  for (const record of records) {
    validateSourceRecord(record, sequenceManifest, retrievedAt);
    const assignment = assignments.get(record.sourceRecordId);
    workIds.add(assignment.workId);
    languageCounts[record.baseLanguage] = (languageCounts[record.baseLanguage] ?? 0) + 1;
    variantCounts[record.languageTag] = (variantCounts[record.languageTag] ?? 0) + 1;
    const spans = extractNarrativeSpans(record.text);
    if (spans.length === 0) fail("un documento no contiene fragmentos narrativos de longitud útil.");
    const reviewDate = dateOnly(retrievedAt);
    const source = record.wikisource;
    const transcriptionLicenseEvidence = resolveTranscriptionLicenseEvidence(source);
    const privacyReview = privacyReviews.get(assignment.workId);
    const licenseId = record.license;
    const attributionRequired = ATTRIBUTION_LICENSES.has(normalizeLicenseId(licenseId));
    const attributionText = attributionRequired
      ? [record.creator, record.title, record.sourceUrl, licenseId].join(" — ") : undefined;
    const platformVerification = {
      status: "exact-match",
      method: transcriptionLicenseEvidence.method,
      pageId: source.pageId,
      revisionId: source.revisionId,
      licenseId,
      evidenceUrl: transcriptionLicenseEvidence.evidenceUrl,
      siteDefaultTranscriptionLicenseId: transcriptionLicenseEvidence.siteDefaultTranscriptionLicenseId,
      siteDefaultLicenseUrl: transcriptionLicenseEvidence.siteDefaultLicenseUrl
    };
    const workReview = {
      status: "approved",
      reviewerReference: source.rightsReview.reviewerReference,
      reviewedAt: dateOnly(source.rightsReview.reviewedAt),
      method: "DATA-148-assistant-ai-evidence-review",
      assurance: "assistant-ai-reviewed-not-human-or-legal-certification",
      confidence: source.rightsReview.confidence,
      jurisdiction: source.rightsReview.jurisdiction,
      evidenceUrl: source.rightsReview.evidenceUrl
    };
    const rightsLayers = [
      {
        layer: "text", licenseId, evidenceUrl: transcriptionLicenseEvidence.evidenceUrl,
        platformVerification, permissions: PERMISSIONS,
        attributionRequired, ...(attributionRequired ? { attributionText } : {}),
        ...(SHARE_ALIKE_LICENSES.has(normalizeLicenseId(licenseId)) ? { shareAlikeRequired: true } : {})
      },
      {
        layer: "underlying-work", licenseId: source.workLicense,
        evidenceUrl: source.workLicenseEvidenceUrl, rightsReview: workReview,
        permissions: PERMISSIONS, attributionRequired: false
      },
      {
        layer: "transcription", licenseId, evidenceUrl: transcriptionLicenseEvidence.evidenceUrl,
        platformVerification, permissions: PERMISSIONS,
        attributionRequired, ...(attributionRequired ? { attributionText } : {}),
        ...(SHARE_ALIKE_LICENSES.has(normalizeLicenseId(licenseId)) ? { shareAlikeRequired: true } : {})
      },
      {
        layer: "annotation", licenseId: "project-owned-internal", evidenceUrl: RIGHTS_EVIDENCE_CODE_URL,
        ownershipAttestation: {
          status: "project-owned", project: "COMPRENSION-30",
          method: "deterministic-project-weak-label-generation",
          version: "narrative-cue-supervision-v2", evidenceUrl: RIGHTS_EVIDENCE_CODE_URL
        },
        permissions: PERMISSIONS, attributionRequired: false
      }
    ];
    for (const span of spans) {
      for (const task of TASKS) {
        const present = hasNarrativeWeakSignal(task, span.text);
        const example = {
          id: record.sourceRecordId + ":" + span.offset + ":" + task,
          task, text: span.text, label: present ? "signal-present" : "signal-absent",
          language: record.baseLanguage, variant: record.languageTag,
          continuity: {
            continuityId: assignment.workId,
            sequenceIndex: assignment.sequenceIndex,
            sequenceOffset: assignment.sequenceBaseOffset + span.offset
          },
          provenance: {
            origin: "external-corpus", sourceId: "wikimedia-wikisource",
            workId: assignment.workId, release: record.datasetVersion,
            licenseId, rightsVerified: true,
            rightsEvidenceUrl: source.workLicenseEvidenceUrl,
            jurisdiction: source.rightsReview.jurisdiction,
            purpose: assignment.split === "train" ? "training" :
              assignment.split === "calibration" ? "calibration" : "evaluation",
            split: assignment.split
          },
          rightsManifest: {
            provider: "Wikisource", title: record.title, authorOrRightsholder: record.creator,
            sourceUrl: record.sourceUrl, release: record.datasetVersion, retrievedAt,
            checksumSha256: record.textSha256, textLicenseId: licenseId,
            annotationLicenseId: "project-owned-internal",
            jurisdiction: source.rightsReview.jurisdiction,
            permissions: PERMISSIONS, rightsLayers,
            privacyReview: {
              status: "approved", reviewerReference: privacyReview.reviewerReference,
              reviewedAt: dateOnly(privacyReview.reviewedAt),
              evidenceUrl: privacyReview.evidenceUrl,
              method: privacyReview.method,
              assurance: privacyReview.assurance,
              confidence: privacyReview.confidence,
              reviewBasis: privacyReview.reviewBasis,
              screening: {
                status: "passed", directIdentifiersDetected: 0,
                method: "email-and-direct-phone-pattern-screen-v1", version: "1.0.0"
              }
            },
            retention: "private-temporary-training-package; delete-after-training",
            accessControl: "outside-repository-restricted-file-mode-0600",
            attributionRequired, ...(attributionRequired ? { attributionText } : {})
          },
          annotationProvenance: {
            status: "weak", method: "COMPRENSION-30 multilingual narrative cue weak labels v1",
            licenseId: "project-owned-internal", rightsVerified: true,
            rightsEvidenceUrl: RIGHTS_EVIDENCE_CODE_URL,
            reviewerReference: "COMPRENSION30-project-owned-weak-label-generator-v1",
            reviewedAt: reviewDate
          },
          ...(record.languageTag !== record.baseLanguage ? { variantReview: source.variantReview } : {})
        };
        examples.push(example);
        taskCounts[task] += 1;
        labelCounts[task][present ? "present" : "absent"] += 1;
      }
    }
  }
  const configuredTasks = process.env.COMPRENSION30_EXTERNAL_TASKS;
  const externalTasks = configuredTasks === undefined ? [...TASKS] :
    [...new Set(configuredTasks.split(",").map(value => value.trim()).filter(Boolean))];
  if (externalTasks.length === 0 || externalTasks.some(task => !TASKS.includes(task))) {
    fail("COMPRENSION30_EXTERNAL_TASKS debe contener una allowlist no vacía de tareas conocidas.");
  }
  const taskSelection = selectExternalNarrativeTasks(examples, externalTasks);
  const configuredCap = process.env.COMPRENSION30_EXTERNAL_CAP_PER_WORK_TASK;
  const capPerWorkTask = configuredCap === undefined ? 24 : Number(configuredCap);
  if (!Number.isSafeInteger(capPerWorkTask) || capPerWorkTask < 1 || capPerWorkTask > 256) {
    fail("COMPRENSION30_EXTERNAL_CAP_PER_WORK_TASK debe ser un entero entre 1 y 256.");
  }
  const configuredMultiChapterTasks = process.env.COMPRENSION30_MULTICHAPTER_ONLY_TASKS;
  const multiChapterOnlyTasks = configuredMultiChapterTasks === undefined ? [] :
    [...new Set(configuredMultiChapterTasks.split(",").map(value => value.trim()).filter(Boolean))];
  if (multiChapterOnlyTasks.some(task => !TASKS.includes(task))) {
    fail("COMPRENSION30_MULTICHAPTER_ONLY_TASKS contiene una tarea desconocida.");
  }
  const chapterSelection = selectChapterAwareExternalExamples(
    taskSelection.examples, sequenceManifest.records, multiChapterOnlyTasks);
  const multiChapterWorkIds = new Set(chapterSelection.multiChapterWorkIds);
  const eligibleExamples = chapterSelection.examples;
  const cappedExamples = capExternalExamplesByWorkTask(eligibleExamples, capPerWorkTask);
  const cappedTaskCounts = Object.fromEntries(TASKS.map(task => [task, 0]));
  const cappedLabelCounts = Object.fromEntries(TASKS.map(task => [task, { present: 0, absent: 0 }]));
  const taskWorkIds = Object.fromEntries(TASKS.map(task => [task, new Set()]));
  for (const example of cappedExamples) {
    cappedTaskCounts[example.task] += 1;
    cappedLabelCounts[example.task][example.label === "signal-present" ? "present" : "absent"] += 1;
    taskWorkIds[example.task].add(example.provenance.workId);
  }
  const contactRedactions = records.reduce((summary, record) => {
    const item = record.contactRedactions ?? {};
    summary.emailMatches += Number.isSafeInteger(item.emailMatches) ? item.emailMatches : 0;
    summary.phoneLikeMatches += Number.isSafeInteger(item.phoneLikeMatches) ? item.phoneLikeMatches : 0;
    summary.totalMatches += Number.isSafeInteger(item.totalMatches) ? item.totalMatches : 0;
    if ((Number.isSafeInteger(item.totalMatches) ? item.totalMatches : 0) > 0) summary.recordsWithRedactions += 1;
    return summary;
  }, { recordsWithRedactions: 0, emailMatches: 0, phoneLikeMatches: 0, totalMatches: 0 });
  const report = Object.freeze({
    status: "area2-wikisource-narrative-package-prepared",
    schemaVersion: "comprension30-area2-wikisource-adapter-report-1.0.0",
    datasetId: "wikimedia-wikisource",
    datasetVersion: sequenceManifest.datasetVersion,
    sourceRecords: records.length,
    works: workIds.size,
    multichapterWorkCount: multiChapterWorkIds.size,
    includedTasks: taskSelection.includedTasks,
    excludedExamplesByTaskPolicy: taskSelection.excludedExamples,
    excludedExamplesByTask: taskSelection.excludedExamplesByTask,
    multiChapterOnlyTasks,
    sourceExamplesBeforeTaskPolicy: examples.length,
    sourceExamplesBeforeChapterPolicy: taskSelection.examples.length,
    examplesExcludedByChapterPolicy: chapterSelection.excludedExamples,
    examplesBeforeCap: eligibleExamples.length,
    examples: cappedExamples.length,
    sampling: {
      method: "deterministic-per-work-task-global-negative-ratio-v3",
      capPerWorkTask,
      maxAbsentPerPresent: MAX_NEGATIVE_EXAMPLES_PER_POSITIVE,
      includedTasks: taskSelection.includedTasks,
      multiChapterOnlyTasks,
      taskCountsBeforeCap: Object.fromEntries(TASKS.map(task => [task, eligibleExamples.filter(example => example.task === task).length])),
      labelCountsBeforeCap: Object.fromEntries(TASKS.map(task => [task, {
        present: eligibleExamples.filter(example => example.task === task && example.label === "signal-present").length,
        absent: eligibleExamples.filter(example => example.task === task && example.label === "signal-absent").length
      }]))
    },
    taskWorkCounts: Object.fromEntries(TASKS.map(task => [task, taskWorkIds[task].size])),
    tasks: cappedTaskCounts,
    labels: cappedLabelCounts,
    negativeToPositiveRatioByTask: Object.fromEntries(TASKS.map(task => [
      task,
      cappedLabelCounts[task].present > 0
        ? cappedLabelCounts[task].absent / cappedLabelCounts[task].present
        : null
    ])),
    languages: languageCounts,
    variants: variantCounts,
    annotationQuality: "project-generated-weak-cue-labels-not-human-gold",
    privacy: {
      rawTextInReport: false,
      humanReview: "not-required",
      assistantAiReview: "per-work-evidence-reviewed-not-human-or-legal-certification",
      automatedScreen: "email-and-direct-phone-pattern-screen-v1",
      directIdentifiersDetected: 0,
      contactRedactions
    },
    limitations: [
      "La señal de entrenamiento es débil y determinista; no equivale a anotación semántica gold.",
      "El paquete aplica muestreo estratificado determinista por obra/tarea para respetar el presupuesto de cómputo; no sustituye el corpus fuente privado.",
      "El manifiesto de secuencia debe mantener cada obra en una sola partición y declarar capítulos/offsets reales.",
      "La revisión asistida por IA de derechos por obra procede del manifiesto DATA-148; no es revisión humana independiente ni certificación jurídica.",
      "La revisión de privacidad por obra es asistida por IA y se complementa con una pantalla automática de datos de contacto; no se presenta como revisión humana."
    ]
  });
  return Object.freeze({ examples: Object.freeze(cappedExamples), report });
}

function within(root, candidate) {
  const relative = path.relative(root, candidate);
  return relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}
async function assertArea2PrivateInputOrExternalPath(filename, label) {
  const absolute = path.resolve(filename);
  const repositoryRealPath = await realpath(REPO_ROOT);
  let canonicalTarget;
  try { canonicalTarget = await realpath(absolute); }
  catch (error) {
    if (error?.code !== "ENOENT") throw error;
    let ancestor = path.dirname(absolute);
    while (true) {
      try {
        const realAncestor = await realpath(ancestor);
        canonicalTarget = path.resolve(realAncestor, path.relative(ancestor, absolute));
        break;
      } catch (ancestorError) {
        if (ancestorError?.code !== "ENOENT") throw ancestorError;
        const parent = path.dirname(ancestor);
        if (parent === ancestor) throw ancestorError;
        ancestor = parent;
      }
    }
  }
  const privateRoot = path.resolve(REPO_ROOT, "2/.private-training-corpus");
  const absoluteInsideRepository = within(repositoryRealPath, absolute);
  const canonicalInsideRepository = within(repositoryRealPath, canonicalTarget);
  const absoluteInsideArea2PrivateRoot = within(privateRoot, absolute);
  if (absoluteInsideRepository && !absoluteInsideArea2PrivateRoot) {
    throw new TypeError(label + " solo puede estar dentro de 2/.private-training-corpus o fuera del repositorio.");
  }
  let canonicalInsideArea2PrivateRoot = false;
  if (absoluteInsideArea2PrivateRoot || canonicalInsideRepository) {
    let rootInfo;
    try { rootInfo = await lstat(privateRoot); } catch { rootInfo = null; }
    if (!rootInfo || !rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
      throw new TypeError("El workspace DATA-148 privado no existe como directorio regular.");
    }
    const privateRootRealPath = await realpath(privateRoot);
    if (!within(repositoryRealPath, privateRootRealPath)) {
      throw new TypeError("El workspace DATA-148 privado resuelve fuera del repositorio.");
    }
    canonicalInsideArea2PrivateRoot = within(privateRootRealPath, canonicalTarget);
  }
  if (absoluteInsideRepository) {
    if (!absoluteInsideArea2PrivateRoot || !canonicalInsideArea2PrivateRoot) {
      throw new TypeError(label + " solo puede estar dentro de 2/.private-training-corpus o fuera del repositorio.");
    }
  } else if (canonicalInsideRepository && !canonicalInsideArea2PrivateRoot) {
    throw new TypeError(label + " resuelve dentro de una ruta no privada del repositorio.");
  }
  const info = await lstat(absolute);
  if (!info.isFile() || info.isSymbolicLink()) {
    throw new TypeError(label + " debe ser un archivo regular no simbólico.");
  }
  return absolute;
}
async function assertOutsideRepository(filename, label) {
  const absolute = path.resolve(filename);
  const repositoryRealPath = await realpath(REPO_ROOT);
  let canonicalTarget;
  try { canonicalTarget = await realpath(absolute); }
  catch (error) {
    if (error?.code !== "ENOENT") throw error;
    let ancestor = path.dirname(absolute);
    while (true) {
      try {
        const realAncestor = await realpath(ancestor);
        canonicalTarget = path.resolve(realAncestor, path.relative(ancestor, absolute));
        break;
      } catch (ancestorError) {
        if (ancestorError?.code !== "ENOENT") throw ancestorError;
        const parent = path.dirname(ancestor);
        if (parent === ancestor) throw ancestorError;
        ancestor = parent;
      }
    }
  }
  const relative = path.relative(repositoryRealPath, canonicalTarget);
  if (relative === "" || (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative))) {
    throw new TypeError(label + " debe permanecer fuera del repositorio.");
  }
  return absolute;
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
export async function runArea2WikisourceNarrativePackagePreparation({
  inputPath, sequenceManifestPath, outputPath, reportPath
}) {
  if (![inputPath, sequenceManifestPath, outputPath, reportPath].every(value => typeof value === "string" && value.trim())) {
    throw new TypeError("Se requieren rutas privadas de JSONL Area2, manifiesto de secuencia, paquete de salida e informe.");
  }
  const [input, manifestFile, output, reportFile] = await Promise.all([
    assertArea2PrivateInputOrExternalPath(inputPath, "El corpus Area2"),
    assertArea2PrivateInputOrExternalPath(sequenceManifestPath, "El manifiesto de secuencia"),
    assertOutsideRepository(outputPath, "El paquete COMPRENSIÓN-30"),
    assertOutsideRepository(reportPath, "El informe")
  ]);
  if (new Set([input, manifestFile, output, reportFile]).size !== 4) {
    throw new TypeError("Cada entrada/salida privada debe usar una ruta distinta.");
  }
  const [inputBytes, manifestBytes] = await Promise.all([readFile(input), readFile(manifestFile)]);
  const records = parseJsonl(new TextDecoder("utf-8", { fatal: true }).decode(inputBytes));
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  const prepared = buildNarrativeExternalExamplesFromArea2Wikisource(records, manifest);
  const outputJsonl = prepared.examples.map(example => JSON.stringify(example)).join("\n") + "\n";
  const reportJson = JSON.stringify(prepared.report, null, 2) + "\n";
  await mkdir(path.dirname(output), { recursive: true, mode: 0o700 });
  await mkdir(path.dirname(reportFile), { recursive: true, mode: 0o700 });
  await chmod(path.dirname(output), 0o700);
  await chmod(path.dirname(reportFile), 0o700);
  await writeFile(output, outputJsonl, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await writeFile(reportFile, reportJson, { encoding: "utf8", flag: "wx", mode: 0o600 });
  return Object.freeze({
    status: "area2-wikisource-narrative-package-prepared",
    sourceRecords: records.length,
    examples: prepared.examples.length,
    tasks: prepared.report.tasks,
    outputPath: output,
    reportPath: reportFile,
    rawTextWrittenToReport: false
  });
}
const invoked = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : "";
if (invoked && import.meta.url === invoked) {
  const [inputPath, sequenceManifestPath, outputPath, reportPath] = process.argv.slice(2);
  try {
    const result = await runArea2WikisourceNarrativePackagePreparation({ inputPath, sequenceManifestPath, outputPath, reportPath });
    process.stdout.write(JSON.stringify(result) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
