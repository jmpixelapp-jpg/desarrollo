#!/usr/bin/env node
/** Project-owned, training-only import and character n-gram baseline. */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
export const MAX_INPUT_BYTES = 512 * 1024 * 1024;
export const MAX_RECORDS = 1000000;
// Official-source allowlist: auxiliary training only; never merged into DATA-30 or product runtime.
// The isolated CI artifact persists only the aggregate report and derived n-gram profile; raw sentence files stay in the private runner workspace.
// CI installs dependencies from package.json with npm install (no package-lock is tracked).
const DATASET_URLS = Object.freeze({
  "pleias-common-corpus": "https://huggingface.co/datasets/PleIAs/common_corpus",
  "tatoeba-cc0": "https://downloads.tatoeba.org/exports/sentences_CC0.csv"
});
const ALIASES = Object.freeze({
  en:"en",eng:"en",english:"en",zh:"zh",zho:"zh",chi:"zh",chinese:"zh",
  es:"es",spa:"es",spanish:"es",fr:"fr",fra:"fr",fre:"fr",french:"fr",
  de:"de",deu:"de",ger:"de",german:"de",ru:"ru",rus:"ru",russian:"ru",
  ja:"ja",jpn:"ja",japanese:"ja",pt:"pt",por:"pt",portuguese:"pt",
  it:"it",ita:"it",italian:"it",ar:"ar",ara:"ar",arabic:"ar",
  ko:"ko",kor:"ko",korean:"ko",nl:"nl",nld:"nl",dut:"nl",dutch:"nl",
  hi:"hi",hin:"hi",hindi:"hi",bn:"bn",ben:"bn",bengali:"bn",
  ur:"ur",urd:"ur",urdu:"ur",tr:"tr",tur:"tr",turkish:"tr",
  pl:"pl",pol:"pl",polish:"pl",sv:"sv",swe:"sv",swedish:"sv",
  fa:"fa",fas:"fa",per:"fa",persian:"fa",id:"id",ind:"id",indonesian:"id",
  vi:"vi",vie:"vi",vietnamese:"vi",el:"el",ell:"el",gre:"el",greek:"el",
  he:"he",heb:"he",hebrew:"he",uk:"uk",ukr:"uk",ukrainian:"uk",
  ro:"ro",ron:"ro",rum:"ro",romanian:"ro",cs:"cs",ces:"cs",cze:"cs",czech:"cs",
  th:"th",tha:"th",thai:"th",da:"da",dan:"da",danish:"da",
  no:"no",nor:"no",nb:"no",nob:"no",nn:"no",nno:"no",cmn:"zh",
  ta:"ta",tam:"ta",tamil:"ta"
});
const sha256 = text => createHash("sha256").update(text).digest("hex");
const safeId = value => /^[a-z0-9][a-z0-9._-]{0,100}$/i.test(value);
const within = (root, candidate) => {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};

export function mapExternalLanguage(value, catalog) {
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = value.trim().replaceAll("_", "-");
  const exact = catalog.targets.find(target => target.languageTag.toLowerCase() === raw.toLowerCase());
  if (exact) return { baseLanguage: exact.baseLanguage, languageTag: exact.languageTag, exactTag: true };
  const alias = ALIASES[raw.toLowerCase().split("-")[0]];
  if (!alias || !catalog.packages.has(alias)) return null;
  return { baseLanguage: alias, languageTag: alias, exactTag: false };
}

export function classifyExternalLicense(value) {
  if (typeof value !== "string" || !value.trim()) {
    return { status: "blocked", licenseId: "unknown", attributionRequired: false, reason: "missing-license" };
  }
  const text = value.toLowerCase().replaceAll("_", "-").replace(/\s+/g, " ").trim();
  if (["public domain", "public-domain", "public domain work"].includes(text)) {
    return { status: "approved", licenseId: "public-domain", attributionRequired: false, reason: "public-domain" };
  }
  if (/cc0(?:-1\.0| 1\.0)?|creative commons zero|creativecommons\.org\/publicdomain\/zero\/1\.0/.test(text)) {
    return { status: "approved", licenseId: "cc0-1.0", attributionRequired: false, reason: "cc0" };
  }
  return { status: "blocked", licenseId: "unapproved", attributionRequired: false, reason: "license-outside-owner-pd-cc0-allowlist" };
}

const isHttps = value => {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
};
const hasLikelyDirectPersonalData = text =>
  /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(text) || /(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(text);

export function normalizeCommonCorpusRows(rows, datasetVersion) {
  if (!Array.isArray(rows)) throw new TypeError("Common Corpus requiere una lista de registros.");
  return rows.map((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return row;
    const identifier = String(row.identifier ?? "");
    return {
      sourceRecordId: String(row.id ?? ("record-" + sha256(identifier || String(index)).slice(0, 32))),
      sourceUrl: String(row.url ?? row.source_url ?? identifier),
      language: String(row.language ?? ""),
      license: String(row.license ?? ""),
      creator: String(row.creator ?? ""),
      title: String(row.title ?? ("Common Corpus document " + (index + 1))),
      text: String(row.text ?? ""),
      collection: String(row.collection ?? ""),
      datasetVersion
    };
  });
}

function parseTsvRow(line) {
  if (typeof line !== "string") throw new TypeError("TSV row must be a string.");
  const cells = [];
  let cell = "";
  let quoted = false;
  let closedQuote = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
        closedQuote = true;
      } else {
        cell += ch;
      }
      continue;
    }
    if (closedQuote) {
      if (ch !== "\t") {
        // Some exports use quotation marks as literal sentence punctuation rather than CSV delimiters.
        // Fall back to tab splitting; the caller still validates the exact number of columns.
        return line.split("\t");
      }
      cells.push(cell);
      cell = "";
      closedQuote = false;
      continue;
    }
    if (ch === "\t") {
      cells.push(cell);
      cell = "";
      continue;
    }
    // A quote starts a quoted field only at the start of a field.
    // A quote inside an unquoted field is literal punctuation, not CSV syntax.
    if (ch === '"' && cell.length === 0) {
      quoted = true;
      continue;
    }
    cell += ch;
  }
  if (quoted) {
    // Preserve literal speech quotes in non-RFC-quoted sentence fields.
    return line.split("\t");
  }
  cells.push(cell);
  return cells;
}

/** Explicit owner exclusion: Common Voice/Mozilla is not an Area 2 source. */
const excludedCommonVoice = () => {
  throw Object.assign(new Error("Common Voice/Mozilla is explicitly excluded by owner policy."), {code:"SOURCE_NOT_ALLOWLISTED"});
};
export function parseCommonVoiceValidatedSentencesTsv() { return excludedCommonVoice(); }
export const parseCommonVoiceTsv = parseCommonVoiceValidatedSentencesTsv;
export function validateCommonVoiceLicenseManifest() { return excludedCommonVoice(); }
export async function findCommonVoiceValidatedSentencesTsvFiles() { return excludedCommonVoice(); }
export const findCommonVoiceValidatedTsvFiles = findCommonVoiceValidatedSentencesTsvFiles;
async function loadCommonVoiceLicenseManifest() { return excludedCommonVoice(); }

export function parseTatoebaCc0Tsv(tsv, { datasetVersion }) {
  if (typeof tsv !== "string" || !tsv.length) throw new TypeError("Tatoeba CC0 TSV vacío.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) throw new Error("datasetVersion no válida.");
  const rows = [];
  const seen = new Set();
  for (const [index, line] of tsv.replace(/^\uFEFF/u, "").split(/\r?\n/u).entries()) {
    if (!line) continue;
    const cells = parseTsvRow(line);
    if (cells.length !== 4) throw new Error("Tatoeba CC0 requiere cuatro campos TSV (id, lang, text, modified) en línea " + (index + 1) + ".");
    const [id, language, text, modified] = cells;
    if (!/^\d+$/u.test(id) || !language.trim() || !text.trim() || seen.has(id)) {
      throw new Error("Tatoeba CC0 contiene ID duplicado o campos obligatorios inválidos en línea " + (index + 1) + ".");
    }
    seen.add(id);
    rows.push({
      sourceRecordId: id,
      sourceUrl: "https://tatoeba.org/en/sentences/show/" + id,
      language,
      license: "CC0-1.0",
      creator: "Tatoeba CC0 contributors",
      title: "Tatoeba CC0 sentence " + id,
      text: text.trim(),
      collection: "cc0-original-sentence",
      sourceDateModified: modified
    });
  }
  return rows;
}

export function prepareExternalTrainingRecords(rows, { datasetId, datasetVersion, allowAttribution = false, catalog } = {}) {
  if (!Object.hasOwn(DATASET_URLS, datasetId)) throw new Error("Dataset externo no admitido.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) throw new Error("datasetVersion no válida.");
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) throw new TypeError("Catálogo de targets obligatorio.");
  if (!Array.isArray(rows)) throw new TypeError("rows debe ser una lista.");
  const accepted = [], rejected = [], duplicates = [];
  const ids = new Set(), texts = new Set();
  for (let index = 0; index < Math.min(rows.length, MAX_RECORDS); index += 1) {
    const row = rows[index];
    if (!row || typeof row !== "object" || Array.isArray(row)) { rejected.push({ index, reason: "invalid-record" }); continue; }
    const text = typeof row.text === "string" ? row.text.trim() : "";
    if (Array.from(text).length < 4) { rejected.push({ index, reason: "text-empty-or-too-short" }); continue; }
    if (Buffer.byteLength(text, "utf8") > 1000000) { rejected.push({ index, reason: "document-over-1mb" }); continue; }
    if (hasLikelyDirectPersonalData(text)) { rejected.push({ index, reason: "possible-email-or-phone-in-text" }); continue; }
    const lang = mapExternalLanguage(row.language, catalog);
    if (!lang) { rejected.push({ index, reason: "language-outside-30-language-catalog" }); continue; }
    const license = classifyExternalLicense(row.license, { allowAttribution });
    if (datasetId === "tatoeba-cc0" && license.licenseId !== "cc0-1.0") {
      rejected.push({ index, reason: "common-voice-text-must-be-cc0" }); continue;
    }
    if (license.status !== "approved") { rejected.push({ index, reason: license.reason }); continue; }
    const sourceUrl = typeof row.sourceUrl === "string" ? row.sourceUrl : "";
    if (!isHttps(sourceUrl)) { rejected.push({ index, reason: "missing-or-invalid-source-url" }); continue; }
    const creator = typeof row.creator === "string" ? row.creator.trim() : "";
    const title = typeof row.title === "string" ? row.title.trim() : "";
    if (license.attributionRequired && (!creator || !title)) { rejected.push({ index, reason: "attribution-fields-missing" }); continue; }
    const sourceRecordId = typeof row.sourceRecordId === "string" && safeId(row.sourceRecordId)
      ? row.sourceRecordId : ("record-" + sha256(String(row.sourceRecordId ?? index)).slice(0, 32));
    const documentId = datasetId + "-" + datasetVersion + "-" + sourceRecordId;
    if (ids.has(documentId)) { rejected.push({ index, reason: "duplicate-source-record-id" }); continue; }
    ids.add(documentId);
    const textSha256 = sha256(text);
    const languageTextKey = lang.languageTag + ":" + textSha256;
    if (texts.has(languageTextKey)) { duplicates.push({ index, sourceRecordId, textSha256, languageTag: lang.languageTag }); continue; }
    texts.add(languageTextKey);
    accepted.push({
      schemaVersion: "1.0.0", documentId, datasetId, datasetVersion,
      baseLanguage: lang.baseLanguage, languageTag: lang.languageTag, languageTagWasExplicit: lang.exactTag,
      sourceLanguageCode: row.language,
      sourceDateModified: typeof row.sourceDateModified === "string" ? row.sourceDateModified : null,
      textType: datasetId === "tatoeba-cc0" ? "sentence" : "document",
      collection: typeof row.collection === "string" ? row.collection : "",
      title, creator, sourceRecordId, sourceUrl, license: license.licenseId,
      attributionRequired: license.attributionRequired,
      attribution: license.attributionRequired ? { creator, title, sourceUrl, license: license.licenseId } : null,
      textSha256, speakerMetadataIncluded: false, audioIncluded: false, text
    });
  }
  const byLanguage = {}, byLanguageTag = {}, byLicense = {};
  let explicitLanguageTagDocuments = 0;
  let explicitRegionalVariantDocuments = 0;
  let baseLanguageFallbackDocuments = 0;
  for (const item of accepted) {
    byLanguage[item.baseLanguage] = (byLanguage[item.baseLanguage] ?? 0) + 1;
    byLanguageTag[item.languageTag] = (byLanguageTag[item.languageTag] ?? 0) + 1;
    byLicense[item.license] = (byLicense[item.license] ?? 0) + 1;
    if (item.languageTagWasExplicit) {
      explicitLanguageTagDocuments += 1;
      if (item.languageTag !== item.baseLanguage) explicitRegionalVariantDocuments += 1;
    } else {
      baseLanguageFallbackDocuments += 1;
    }
  }
  const expectedTargetTags = catalog.targets.map(item => item.languageTag).sort();
  const presentTargetTags = Object.keys(byLanguageTag).sort();
  const presentTagSet = new Set(presentTargetTags);
  return {
    accepted, rejected, duplicates,
    report: {
      datasetId, datasetVersion, datasetUrl: DATASET_URLS[datasetId],
      acceptedDocuments: accepted.length, rejectedDocuments: rejected.length, duplicateTexts: duplicates.length,
      languageCount: Object.keys(byLanguage).length, languages: byLanguage, languageTags: byLanguageTag,
      targetLanguageTagCount: expectedTargetTags.length,
      representedTargetLanguageTagCount: presentTargetTags.length,
      missingTargetLanguageTags: expectedTargetTags.filter(tag => !presentTagSet.has(tag)),
      explicitLanguageTagDocuments, explicitRegionalVariantDocuments, baseLanguageFallbackDocuments,
      licenses: byLicense,
      attributionRequiredDocuments: accepted.filter(item => item.attributionRequired).length,
      audioIncluded: false, speakerIdentifiersIncluded: false, demographicMetadataIncluded: false,
      sourceTextIncludedInReport: false, trainingOnly: true
    }
  };
}

const TRAINING_LICENSE_PRIORITY = Object.freeze({
  "public-domain": 0,
  "cc0-1.0": 1
});

function compareTrainingSourcePreference(left, right) {
  const licenseDifference = TRAINING_LICENSE_PRIORITY[left.license] - TRAINING_LICENSE_PRIORITY[right.license];
  if (licenseDifference) return licenseDifference;
  const datasetDifference = String(left.datasetId ?? "").localeCompare(String(right.datasetId ?? ""));
  if (datasetDifference) return datasetDifference;
  const versionDifference = String(left.datasetVersion ?? "").localeCompare(String(right.datasetVersion ?? ""));
  if (versionDifference) return versionDifference;
  return left.documentId.localeCompare(right.documentId);
}

export function trainCharacterNgramProfiles(records, { maxDocumentsPerLanguage = 100000, maxUniqueNgramsPerLanguage = 25000 } = {}) {
  if (!Array.isArray(records)) throw new TypeError("El entrenador requiere una lista de registros.");
  if (!Number.isSafeInteger(maxDocumentsPerLanguage) || maxDocumentsPerLanguage < 1 ||
      !Number.isSafeInteger(maxUniqueNgramsPerLanguage) || maxUniqueNgramsPerLanguage < 1) {
    throw new RangeError("Los límites de documentos y n-gramas deben ser enteros positivos.");
  }

  // Split and deduplicate on the normalized training surface, not on source document IDs.
  // This prevents the same sentence from entering train through one source and holdout through another.
  const uniqueByLanguageText = new Map();
  let duplicateLanguageTextRecordsExcluded = 0;
  for (const record of records) {
    if (!record || record.schemaVersion !== "1.0.0" ||
        !Object.hasOwn(TRAINING_LICENSE_PRIORITY, record.license) ||
        typeof record.documentId !== "string" || !record.documentId.trim() ||
        typeof record.text !== "string" || !record.text.trim() ||
        typeof record.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(record.textSha256) ||
        sha256(record.text) !== record.textSha256) continue;
    const language = record.baseLanguage;
    if (typeof language !== "string" || !Object.hasOwn(ALIASES, language)) continue;
    const normalizedText = record.text.normalize("NFC").toLowerCase();
    const normalizedTextSha256 = sha256(normalizedText);
    const languageTextKey = language + ":" + normalizedTextSha256;
    const previous = uniqueByLanguageText.get(languageTextKey);
    if (!previous) {
      uniqueByLanguageText.set(languageTextKey, { record, normalizedText, normalizedTextSha256 });
      continue;
    }
    duplicateLanguageTextRecordsExcluded += 1;
    if (compareTrainingSourcePreference(record, previous.record) < 0) {
      uniqueByLanguageText.set(languageTextKey, { record, normalizedText, normalizedTextSha256 });
    }
  }

  const candidates = [...uniqueByLanguageText.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, item]) => item);
  const states = new Map();
  const holdoutRecords = [];
  for (const { record, normalizedText, normalizedTextSha256 } of candidates) {
    const language = record.baseLanguage;
    if (!states.has(language)) states.set(language, {
      trainDocuments: 0, holdoutDocuments: 0, trainCodePoints: 0, holdoutCodePoints: 0,
      totalNgramOccurrences: 0, counts: new Map()
    });
    const state = states.get(language);
    if (state.trainDocuments + state.holdoutDocuments >= maxDocumentsPerLanguage) continue;
    const uniqueKey = language + ":" + normalizedTextSha256;
    const chars = Array.from(normalizedText);
    if (parseInt(sha256(uniqueKey).slice(0, 2), 16) % 10 === 0) {
      state.holdoutDocuments += 1;
      state.holdoutCodePoints += chars.length;
      holdoutRecords.push(record);
      continue;
    }
    state.trainDocuments += 1;
    state.trainCodePoints += chars.length;
    const sequence = ["^", ...chars, "$"];
    for (let n = 2; n <= 4; n += 1) {
      for (let i = 0; i <= sequence.length - n; i += 1) {
        const gram = sequence.slice(i, i + n).join("");
        if (!state.counts.has(gram) && state.counts.size >= maxUniqueNgramsPerLanguage) continue;
        state.counts.set(gram, (state.counts.get(gram) ?? 0) + 1);
        state.totalNgramOccurrences += 1;
      }
    }
  }

  const languages = {};
  for (const [language, state] of [...states.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    const ngrams = [...state.counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    languages[language] = {
      status: state.trainDocuments >= 10 && state.trainCodePoints >= 10000 ? "trained-provisional" : "pilot-insufficient-volume",
      trainDocuments: state.trainDocuments, holdoutDocuments: state.holdoutDocuments,
      trainCodePoints: state.trainCodePoints, holdoutCodePoints: state.holdoutCodePoints,
      uniqueNgrams: ngrams.length, totalNgramOccurrences: state.totalNgramOccurrences, ngrams
    };
  }
  const model = {
    schemaVersion: "1.0.0", modelId: "AREA2-EXTERNAL-CHARACTER-NGRAM-PROFILES",
    modelType: "character-ngram-frequency-profile", purpose: "language-surface-scoring-prototype",
    ngramLengths: [2, 3, 4], normalization: "NFC+lowercase; no tokenization; no regional inference",
    deduplicationKey: "baseLanguage+SHA-256(NFC+lowercase(text))",
    inputRecords: records.length,
    uniqueLanguageTextRecords: candidates.length,
    duplicateLanguageTextRecordsExcluded,
    languages, trainingDocuments: Object.values(languages).reduce((sum, item) => sum + item.trainDocuments, 0),
    holdoutDocuments: Object.values(languages).reduce((sum, item) => sum + item.holdoutDocuments, 0),
    textIncluded: false, attributionRequired: candidates.some(item => item.record.attributionRequired === true)
  };
  model.holdoutEvaluation = evaluateCharacterNgramHoldout(holdoutRecords, model);
  return model;
}

export function scoreTextAgainstNgramProfile(text, profile) {
  if (typeof text !== "string" || !profile || !Array.isArray(profile.ngrams) || !profile.totalNgramOccurrences) {
    return { status: "unavailable", score: null, matchedNgramRatio: null };
  }
  const counts = new Map(profile.ngrams);
  const sequence = ["^", ...Array.from(text.normalize("NFC").toLowerCase()), "$"];
  let logProbability = 0, total = 0, matched = 0;
  for (let n = 2; n <= 4; n += 1) for (let i = 0; i <= sequence.length - n; i += 1) {
    const count = counts.get(sequence.slice(i, i + n).join("")) ?? 0;
    logProbability += Math.log((count + 0.1) / (profile.totalNgramOccurrences + 0.1 * Math.max(1, counts.size)));
    total += 1; if (count) matched += 1;
  }
  return { status: total ? "scored-provisional" : "unavailable",
    score: total ? logProbability / total : null, matchedNgramRatio: total ? matched / total : null };
}

/**
 * Evalúa únicamente el 10 % reservado por la partición determinista del entrenador.
 * Produce métricas agregadas; nunca devuelve textos, IDs ni hashes de documentos.
 */
export function evaluateCharacterNgramHoldout(holdoutRecords, model) {
  if (!Array.isArray(holdoutRecords)) throw new TypeError("La evaluación requiere una lista holdout.");
  if (!model || model.modelType !== "character-ngram-frequency-profile" ||
      !model.languages || typeof model.languages !== "object" || Array.isArray(model.languages)) {
    throw new TypeError("Se requiere un modelo de perfiles n-grama compatible.");
  }
  const roundMetric = value => Number(value.toFixed(6));
  const comparisonProfiles = Object.entries(model.languages)
    .filter(([, profile]) => profile?.status === "trained-provisional" &&
      Array.isArray(profile.ngrams) && Number.isFinite(profile.totalNgramOccurrences) &&
      profile.totalNgramOccurrences > 0)
    .sort(([left], [right]) => left.localeCompare(right));
  const seen = new Set();
  const languageStats = new Map();
  const confusionMatrix = {};
  let invalidRecords = 0;
  let nonHoldoutRecords = 0;
  let duplicateRecords = 0;
  let scoredDocuments = 0;
  let correctTop1 = 0;
  let scoreTotal = 0;
  let competingScoreTotal = 0;
  let marginTotal = 0;
  let matchedRatioTotal = 0;

  for (const record of holdoutRecords) {
    if (!record || record.schemaVersion !== "1.0.0" ||
        !["public-domain", "cc0-1.0"].includes(record.license) ||
        typeof record.documentId !== "string" || !record.documentId.trim() ||
        typeof record.baseLanguage !== "string" || !Object.hasOwn(ALIASES, record.baseLanguage) ||
        typeof record.text !== "string" || !record.text.trim() ||
        typeof record.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(record.textSha256) ||
        sha256(record.text) !== record.textSha256) {
      invalidRecords += 1;
      continue;
    }
    const normalizedText = record.text.normalize("NFC").toLowerCase();
    const uniqueKey = record.baseLanguage + ":" + sha256(normalizedText);
    if (seen.has(uniqueKey)) {
      duplicateRecords += 1;
      continue;
    }
    seen.add(uniqueKey);
    if (parseInt(sha256(uniqueKey).slice(0, 2), 16) % 10 !== 0) {
      nonHoldoutRecords += 1;
      continue;
    }
    const actualLanguage = record.baseLanguage;
    if (!languageStats.has(actualLanguage)) {
      languageStats.set(actualLanguage, {
        holdoutDocuments: 0, scoredDocuments: 0, correctTop1: 0,
        expectedScoreTotal: 0, competingScoreTotal: 0, marginTotal: 0, matchedRatioTotal: 0
      });
    }
    const stats = languageStats.get(actualLanguage);
    stats.holdoutDocuments += 1;
    const expectedProfile = model.languages[actualLanguage];
    if (comparisonProfiles.length < 2 || expectedProfile?.status !== "trained-provisional") continue;

    const ranked = comparisonProfiles.map(([language, profile]) => ({
      language,
      ...scoreTextAgainstNgramProfile(record.text, profile)
    })).filter(item => item.status === "scored-provisional" && Number.isFinite(item.score))
      .sort((left, right) => right.score - left.score || left.language.localeCompare(right.language));
    const expected = ranked.find(item => item.language === actualLanguage);
    if (!expected || ranked.length < 2) continue;
    const bestCompetitor = ranked.find(item => item.language !== actualLanguage);
    if (!bestCompetitor) continue;
    const predictedLanguage = ranked[0].language;
    const margin = expected.score - bestCompetitor.score;
    const correct = predictedLanguage === actualLanguage;
    stats.scoredDocuments += 1;
    if (correct) stats.correctTop1 += 1;
    stats.expectedScoreTotal += expected.score;
    stats.competingScoreTotal += bestCompetitor.score;
    stats.marginTotal += margin;
    stats.matchedRatioTotal += expected.matchedNgramRatio;
    scoredDocuments += 1;
    if (correct) correctTop1 += 1;
    scoreTotal += expected.score;
    competingScoreTotal += bestCompetitor.score;
    marginTotal += margin;
    matchedRatioTotal += expected.matchedNgramRatio;
    confusionMatrix[actualLanguage] ??= {};
    confusionMatrix[actualLanguage][predictedLanguage] = (confusionMatrix[actualLanguage][predictedLanguage] ?? 0) + 1;
  }

  const byLanguage = {};
  for (const [language, stats] of [...languageStats.entries()].sort(([left], [right]) => left.localeCompare(right))) {
    const profile = model.languages[language];
    byLanguage[language] = {
      status: stats.scoredDocuments > 0 ? "evaluated-provisional"
        : comparisonProfiles.length < 2 ? "insufficient-comparison-profiles"
          : profile?.status !== "trained-provisional" ? "insufficient-training-profile"
            : "no-scored-holdout-samples",
      holdoutDocuments: stats.holdoutDocuments,
      scoredDocuments: stats.scoredDocuments,
      correctTop1: stats.correctTop1,
      top1Accuracy: stats.scoredDocuments ? roundMetric(stats.correctTop1 / stats.scoredDocuments) : null,
      meanExpectedScore: stats.scoredDocuments ? roundMetric(stats.expectedScoreTotal / stats.scoredDocuments) : null,
      meanBestCompetitorScore: stats.scoredDocuments ? roundMetric(stats.competingScoreTotal / stats.scoredDocuments) : null,
      meanScoreMargin: stats.scoredDocuments ? roundMetric(stats.marginTotal / stats.scoredDocuments) : null,
      meanMatchedNgramRatio: stats.scoredDocuments ? roundMetric(stats.matchedRatioTotal / stats.scoredDocuments) : null
    };
  }
  const evaluatedLanguages = Object.values(byLanguage).filter(item => item.scoredDocuments > 0);
  const macroAverageTop1Accuracy = evaluatedLanguages.length
    ? roundMetric(evaluatedLanguages.reduce((sum, item) => sum + item.top1Accuracy, 0) / evaluatedLanguages.length)
    : null;
  const status = scoredDocuments > 0 ? "evaluated-provisional"
    : comparisonProfiles.length < 2 ? "insufficient-trained-language-profiles"
      : "no-evaluable-holdout-samples";
  return {
    schemaVersion: "1.0.0",
    status,
    partition: "deterministic-10-percent-holdout",
    comparisonLanguageCount: comparisonProfiles.length,
    eligibleHoldoutDocuments: Object.values(byLanguage).reduce((sum, item) => sum + item.holdoutDocuments, 0),
    excluded: { invalidRecords, nonHoldoutRecords, duplicateRecords },
    overall: {
      evaluatedDocuments: scoredDocuments,
      correctTop1,
      top1Accuracy: scoredDocuments ? roundMetric(correctTop1 / scoredDocuments) : null,
      macroAverageTop1Accuracy,
      meanExpectedScore: scoredDocuments ? roundMetric(scoreTotal / scoredDocuments) : null,
      meanBestCompetitorScore: scoredDocuments ? roundMetric(competingScoreTotal / scoredDocuments) : null,
      meanScoreMargin: scoredDocuments ? roundMetric(marginTotal / scoredDocuments) : null,
      meanMatchedNgramRatio: scoredDocuments ? roundMetric(matchedRatioTotal / scoredDocuments) : null
    },
    byLanguage,
    confusionMatrix,
    privacy: { sourceTextIncluded: false, documentIdsIncluded: false, sourceHashesIncluded: false }
  };
}

async function readSafeFile(path) {
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > MAX_INPUT_BYTES) {
    throw new Error("Entrada debe ser archivo regular, no simbólico y menor de 512 MiB.");
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(await readFile(path));
}
async function ensurePrivateRoot() {
  try {
    const info = await lstat(PRIVATE_ROOT);
    if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Workspace privado inseguro.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });
  }
}
async function writePrivate(path, content) {
  const target = resolve(path);
  if (!within(PRIVATE_ROOT, target)) throw new Error("La salida debe permanecer en 2/.private-training-corpus.");
  await mkdir(dirname(target), { recursive: true, mode: 0o700 });
  const parent = await lstat(dirname(target));
  if (parent.isSymbolicLink() || !parent.isDirectory()) throw new Error("Directorio de salida inseguro.");
  await writeFile(target, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
}
/** Legacy generic CLI is disabled; use the source-specific PD/CC0 DATA-30 workflows. */
export async function main() {
  throw Object.assign(new Error("Legacy generic external-corpus CLI disabled. Use only source-specific Public Domain/CC0 DATA-30 workflows; Common Voice/Mozilla and attribution licenses are excluded."), {code:"SOURCE_NOT_ALLOWLISTED"});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error de adquisición externa.") + "\n");
    process.exitCode = 1;
  });
}
