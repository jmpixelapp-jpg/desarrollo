import { createHash } from "node:crypto";
import { validateRightsReview } from "./prepare-wikisource-training-corpus.mjs";

export const WIKISOURCE_NATIVE_SOURCE_ID = "wikimedia-wikisource";
const ALLOWED_TRANSCRIPTION_LICENSES = new Set([
  "cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"
]);

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Wikisource native intake: " + message);
}
function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function normalizeTitle(value) {
  return String(value ?? "").replaceAll("_", " ").replace(/\s+/gu, " ").trim();
}
function parseRows(input) {
  if (Array.isArray(input)) return input;
  invariant(typeof input === "string" && input.length > 0, "prepared JSONL vacío.");
  return input.trimEnd().split(/\r?\n/u).map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new Error("DATA-30 Wikisource native intake: JSONL inválido en línea " + (index + 1) + "."); }
  });
}
function pageKey(edition, pageId, revisionId) {
  return [edition, pageId, revisionId].join(":");
}

const EXPECTED_SCRIPT_PATTERNS = Object.freeze({
  en: /\p{Script=Latin}/u,
  es: /\p{Script=Latin}/u,
  fr: /\p{Script=Latin}/u,
  de: /\p{Script=Latin}/u,
  pt: /\p{Script=Latin}/u,
  it: /\p{Script=Latin}/u,
  nl: /\p{Script=Latin}/u,
  tr: /\p{Script=Latin}/u,
  pl: /\p{Script=Latin}/u,
  sv: /\p{Script=Latin}/u,
  id: /\p{Script=Latin}/u,
  vi: /\p{Script=Latin}/u,
  ro: /\p{Script=Latin}/u,
  cs: /\p{Script=Latin}/u,
  da: /\p{Script=Latin}/u,
  no: /\p{Script=Latin}/u,
  zh: /\p{Script=Han}/u,
  ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u,
  ko: /\p{Script=Hangul}/u,
  ru: /\p{Script=Cyrillic}/u,
  uk: /\p{Script=Cyrillic}/u,
  ar: /\p{Script=Arabic}/u,
  ur: /\p{Script=Arabic}/u,
  fa: /\p{Script=Arabic}/u,
  hi: /\p{Script=Devanagari}/u,
  bn: /\p{Script=Bengali}/u,
  el: /\p{Script=Greek}/u,
  he: /\p{Script=Hebrew}/u,
  th: /\p{Script=Thai}/u,
  ta: /\p{Script=Tamil}/u
});

export function screenWikisourceTrainingText(text, baseLanguage, {
  minimumLetters = 60,
  minimumExpectedScriptRatio = 0.30
} = {}) {
  invariant(typeof text === "string" && text.length > 0, "texto ausente para screening.");
  invariant(typeof baseLanguage === "string" && /^[a-z]{2,3}$/u.test(baseLanguage),
    "idioma base inválido para screening.");
  invariant(Number.isSafeInteger(minimumLetters) && minimumLetters >= 1 &&
    Number.isFinite(minimumExpectedScriptRatio) && minimumExpectedScriptRatio > 0 &&
    minimumExpectedScriptRatio <= 1, "límites de screening inválidos.");
  const letterValues = [...text.matchAll(/\p{L}/gu)].map(([letter]) => letter);
  const letters = letterValues.length;
  const replacementCharacters = [...text.matchAll(/\uFFFD/gu)].length;
  const forbiddenControls = [...text.matchAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu)].length;
  const scriptPattern = EXPECTED_SCRIPT_PATTERNS[baseLanguage];
  const expectedScriptLetters = scriptPattern ? letterValues.filter(letter => scriptPattern.test(letter)).length : null;
  const expectedScriptRatio = expectedScriptLetters === null || letters === 0 ? null : expectedScriptLetters / letters;
  const reasons = [];
  if (letters < minimumLetters) reasons.push("too-few-letters");
  if (replacementCharacters > 0) reasons.push("unicode-replacement-character");
  if (forbiddenControls > 0) reasons.push("forbidden-control-character");
  if (expectedScriptRatio !== null && expectedScriptRatio < minimumExpectedScriptRatio) reasons.push("expected-script-ratio-below-threshold");
  return Object.freeze({
    accepted: reasons.length === 0, status: "automated-screened-unproofread",
    version: "data30-wikisource-text-screen-v1", baseLanguage, letterCount: letters,
    expectedScriptLetters, expectedScriptRatio, replacementCharacters, forbiddenControls,
    reasons: Object.freeze(reasons)
  });
}

/**
 * Converts the private DATA-148 prepared records directly into Area-2-owned
 * train-only documents. No Area 3 bridge/package/schema is used here.
 * The public manifest is an AI evidence review, not human/legal certification.
 */
export function admitNativeWikisourceTrainingRecords(input, manifest, {
  minimumCodePoints = 120,
  targetTagsByLanguage = null,
  allowedTextQualityStatuses = ["not-recorded", "unproofread-transcription"],
  excludedTextQualityStatuses = ["unproofread-transcription"]
} = {}) {
  invariant(manifest?.schemaVersion === "1.0.0" &&
    manifest.datasetId === WIKISOURCE_NATIVE_SOURCE_ID &&
    typeof manifest.datasetVersion === "string" &&
    Array.isArray(manifest.pages) && manifest.pages.length > 0,
  "manifiesto Wikisource inválido.");
  invariant(manifest.reviewPolicy === "assistant-ai-evidence-review" &&
    manifest.reviewAssurance === "assistant-ai-reviewed-not-human-or-legal-certification",
  "el manifiesto debe conservar la declaración de revisión asistida por IA.");
  invariant(Number.isSafeInteger(minimumCodePoints) && minimumCodePoints >= 1,
    "minimumCodePoints inválido.");
  invariant(Array.isArray(allowedTextQualityStatuses) &&
    allowedTextQualityStatuses.every(status => typeof status === "string" && status.length > 0) &&
    new Set(allowedTextQualityStatuses).size === allowedTextQualityStatuses.length,
    "allowedTextQualityStatuses debe ser una lista única de estados no vacíos.");
  invariant(Array.isArray(excludedTextQualityStatuses) &&
    excludedTextQualityStatuses.every(status => typeof status === "string" && status.length > 0) &&
    new Set(excludedTextQualityStatuses).size === excludedTextQualityStatuses.length &&
    excludedTextQualityStatuses.every(status => allowedTextQualityStatuses.includes(status)),
    "excludedTextQualityStatuses debe ser un subconjunto de los estados permitidos.");

  const specs = new Map();
  for (const [index, spec] of manifest.pages.entries()) {
    invariant(spec && spec.sourceEdition === spec.baseLanguage &&
      typeof spec.pageTitle === "string" && spec.pageTitle.length > 0 &&
      Number.isSafeInteger(spec.expectedPageId) && spec.expectedPageId > 0 &&
      Number.isSafeInteger(spec.expectedRevisionId) && spec.expectedRevisionId > 0,
    "pin de página inválido en manifiesto, entrada " + (index + 1) + ".");
    invariant(spec.workLicense === "public-domain" && isHttps(spec.workLicenseEvidenceUrl),
      "obra sin declaración de dominio público y evidencia HTTPS.");
    const review = spec.rightsReview;
    invariant(review?.status === "approved" &&
      review.reviewMethod === "assistant-ai-evidence-review" &&
      review.reviewerReference === "assistant-ai" &&
      typeof review.reviewedAt === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(review.reviewedAt) &&
      isHttps(review.evidenceUrl) && typeof review.evidenceReference === "string" &&
      review.evidenceReference.length >= 80,
    "revisión asistida por IA incompleta.");
    const key = pageKey(spec.sourceEdition, spec.expectedPageId, spec.expectedRevisionId);
    invariant(!specs.has(key), "pin duplicado en el manifiesto.");
    specs.set(key, spec);
  }

  const rows = parseRows(input);
  invariant(rows.length === manifest.pages.length,
    "el número de registros preparados no coincide con el manifiesto.");
  const seenPages = new Set();
  const seenText = new Set();
  const documents = [];
  const rejected = { duplicateText: 0, textQualityStatus: {}, automatedTextScreening: {} };
  const byLanguage = {};
  const byVariant = {};
  const textQualityStatusByAdmittedDocument = {};
  const automatedTextScreeningByLanguage = {};

  for (const [index, row] of rows.entries()) {
    const meta = row?.wikisource;
    invariant(row?.datasetId === WIKISOURCE_NATIVE_SOURCE_ID &&
      row.datasetVersion === manifest.datasetVersion &&
      row.schemaVersion === "1.0.0" &&
      row.textType === "document" &&
      row.speakerMetadataIncluded === false && row.audioIncluded === false,
    "contrato de registro inválido en fila " + (index + 1) + ".");
    invariant(meta && Number.isSafeInteger(meta.pageId) && Number.isSafeInteger(meta.revisionId),
      "faltan IDs exactos de página/revisión.");
    const key = pageKey(meta.sourceEdition, meta.pageId, meta.revisionId);
    const spec = specs.get(key);
    invariant(spec && !seenPages.has(key), "la página/revisión no está pinneada o aparece duplicada.");
    seenPages.add(key);
    invariant(row.baseLanguage === spec.baseLanguage &&
      row.languageTag === spec.languageTag &&
      row.languageTagWasExplicit === true &&
      meta.sourceEdition === spec.sourceEdition &&
      normalizeTitle(meta.canonicalTitle) === normalizeTitle(spec.pageTitle),
    "idioma/tag/edición/título no coincide exactamente con el manifiesto.");
    invariant(row.sourceUrl === "https://" + spec.sourceEdition + ".wikisource.org/wiki/" +
      encodeURIComponent(spec.pageTitle.replace(/ /gu, "_")) &&
      isHttps(row.sourceUrl),
    "URL de procedencia no coincide con la página fijada.");
    invariant(spec.expectedPageId === meta.pageId &&
      spec.expectedRevisionId === meta.revisionId &&
      meta.reviewedSourcePin?.status === "exact-match" &&
      meta.reviewedSourcePin.expectedPageId === spec.expectedPageId &&
      meta.reviewedSourcePin.expectedRevisionId === spec.expectedRevisionId &&
      meta.reviewedSourcePin.expectedTranscriptionLicenseId === spec.expectedTranscriptionLicenseId,
    "IDs observados no coinciden con el pin revisado.");
    invariant(meta.workLicense === "public-domain" &&
      meta.workLicenseEvidenceUrl === spec.workLicenseEvidenceUrl &&
      row.license === spec.expectedTranscriptionLicenseId &&
      meta.transcriptionLicense === spec.expectedTranscriptionLicenseId &&
      ALLOWED_TRANSCRIPTION_LICENSES.has(row.license) &&
      meta.transcriptionLicenseEvidenceUrl && isHttps(meta.transcriptionLicenseEvidenceUrl),
    "licencia de obra/transcripción o evidencia no autorizada.");
    const expectedRightsReview = validateRightsReview(spec.rightsReview, index + 1);
    invariant(JSON.stringify(meta.rightsReview) === JSON.stringify(expectedRightsReview),
      "la revisión de derechos preparada difiere del manifiesto.");
    invariant(typeof row.text === "string" &&
      row.text.normalize("NFC") === row.text &&
      Array.from(row.text).length >= minimumCodePoints &&
      /^[a-f0-9]{64}$/u.test(row.textSha256) &&
      sha256(row.text) === row.textSha256,
    "texto vacío/corto/no NFC o hash SHA-256 incorrecto.");
    if (row.languageTag !== row.baseLanguage) {
      const vr = meta.variantReview;
      invariant(vr && vr.languageTag === row.languageTag &&
        vr.status === "approved" && vr.reviewMethod === "assistant-ai-evidence-review" &&
        vr.reviewerReference === "assistant-ai" &&
        typeof vr.reviewedAt === "string" && isHttps(vr.evidenceUrl),
      "la variante regional carece de revisión específica del tag.");
    }
    const allowedTags = targetTagsByLanguage?.[row.baseLanguage];
    invariant(!allowedTags || allowedTags.includes(row.languageTag),
      "tag fuera del catálogo DATA-30.");
    const qualityStatus = spec.sourceTextQualityStatus ?? "not-recorded";
    invariant(allowedTextQualityStatuses.includes(qualityStatus),
      "estado de calidad de texto desconocido o no autorizado: " + qualityStatus);
    if (excludedTextQualityStatuses.includes(qualityStatus)) {
      rejected.textQualityStatus[qualityStatus] =
        (rejected.textQualityStatus[qualityStatus] ?? 0) + 1;
      continue;
    }
    const screening = screenWikisourceTrainingText(row.text, row.baseLanguage);
    const languageScreening = automatedTextScreeningByLanguage[row.baseLanguage] ?? { screened: 0, passedScreen: 0, admitted: 0, rejected: 0 };
    languageScreening.screened += 1;
    automatedTextScreeningByLanguage[row.baseLanguage] = languageScreening;
    if (!screening.accepted) {
      for (const reason of screening.reasons) rejected.automatedTextScreening[reason] = (rejected.automatedTextScreening[reason] ?? 0) + 1;
      languageScreening.rejected += 1;
      continue;
    }
    languageScreening.passedScreen += 1;
    const textHash = sha256(row.text.normalize("NFC"));
    if (seenText.has(row.languageTag + ":" + textHash)) {
      rejected.duplicateText += 1;
      continue;
    }
    seenText.add(row.languageTag + ":" + textHash);
    languageScreening.admitted += 1;
    documents.push({
      text: row.text,
      language: row.baseLanguage,
      variant: row.languageTag,
      split: "train",
      documentId: row.documentId,
      sourceId: WIKISOURCE_NATIVE_SOURCE_ID,
      sourceVersion: row.datasetVersion,
      sourceLicense: row.license,
      sourceRecordId: pageKey(meta.sourceEdition, meta.pageId, meta.revisionId),
      sourceSha256: row.textSha256,
      sampleLimit: 96
    });
    byLanguage[row.baseLanguage] = (byLanguage[row.baseLanguage] ?? 0) + 1;
    byVariant[row.languageTag] = (byVariant[row.languageTag] ?? 0) + 1;
    textQualityStatusByAdmittedDocument[qualityStatus] =
      (textQualityStatusByAdmittedDocument[qualityStatus] ?? 0) + 1;
  }
  invariant(seenPages.size === specs.size,
    "faltan páginas del manifiesto en el corpus preparado.");
  return Object.freeze({
    documents,
    metadata: Object.freeze({
      datasetId: WIKISOURCE_NATIVE_SOURCE_ID,
      datasetVersion: manifest.datasetVersion,
      licensePolicy: "per-work-public-domain-plus-exact-transcription-license",
      rightsReviewAssurance: manifest.reviewAssurance,
      preparedDocuments: rows.length,
      admittedDocuments: documents.length,
      languageCount: Object.keys(byLanguage).length,
      variantCount: Object.keys(byVariant).length,
      byLanguage: Object.freeze(byLanguage),
      byVariant: Object.freeze(byVariant),
      textQualityStatusByAdmittedDocument: Object.freeze(textQualityStatusByAdmittedDocument),
      automatedTextScreening: Object.freeze({ version: "data30-wikisource-text-screen-v1", byLanguage: Object.freeze(automatedTextScreeningByLanguage), rejectedByReason: Object.freeze(rejected.automatedTextScreening), assurance: "automated-script-and-text-integrity-screen-not-human-proofreading" }),
      excludedByTextQualityStatus: Object.freeze(rejected.textQualityStatus),
      allowedTextQualityStatuses: Object.freeze([...allowedTextQualityStatuses]),
      excludedTextQualityStatuses: Object.freeze([...excludedTextQualityStatuses]),
      duplicateTextRejected: rejected.duplicateText,
      split: "train-only",
      rawTextPublished: false
    })
  });
}
