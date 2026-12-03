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
  "mozilla-common-voice": "https://common-voice.github.io/common-voice-docs/en/datasets/",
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

export function classifyExternalLicense(value, { allowAttribution = false } = {}) {
  if (typeof value !== "string" || !value.trim()) {
    return { status: "blocked", licenseId: "unknown", attributionRequired: false, reason: "missing-license" };
  }
  const text = value.toLowerCase().replaceAll("_", "-").replace(/\s+/g, " ").trim();
  if (/public domain|public-domain|u\.s\. federal.*public domain|us federal.*public domain/.test(text)) {
    return { status: "approved", licenseId: "public-domain", attributionRequired: false, reason: "public-domain" };
  }
  if (/cc0(?:-1\.0| 1\.0)?|creative commons zero|creativecommons\.org\/publicdomain\/zero\/1\.0/.test(text)) {
    return { status: "approved", licenseId: "cc0-1.0", attributionRequired: false, reason: "cc0" };
  }
  if (/cc[\s-]*by[\s-]*4\.0|creative commons attribution 4\.0|creativecommons\.org\/licenses\/by\/4\.0/.test(text)) {
    return { status: allowAttribution ? "approved" : "blocked", licenseId: "cc-by-4.0", attributionRequired: true,
      reason: allowAttribution ? "attribution-required" : "explicit-attribution-approval-required" };
  }
  if (/odc[\s-]*by[\s-]*1\.0|open data commons attribution license 1\.0|opendatacommons\.org\/licenses\/by\/1-0/.test(text)) {
    return { status: allowAttribution ? "approved" : "blocked", licenseId: "odc-by-1.0", attributionRequired: true,
      reason: allowAttribution ? "attribution-required" : "explicit-attribution-approval-required" };
  }
  return { status: "blocked", licenseId: "unapproved", attributionRequired: false, reason: "license-outside-initial-allowlist" };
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

export function parseCommonVoiceTsv(tsv, { language, datasetVersion, sourceNamespace = "" }) {
  if (typeof tsv !== "string" || !tsv.length) throw new TypeError("Common Voice TSV vacío.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) throw new Error("datasetVersion no válida.");
  if (typeof language !== "string" || !language.trim()) throw new Error("Common Voice requiere un tag explícito.");
  const lines = tsv.replace(/^\uFEFF/u, "").split(/\r?\n/u);
  const header = parseTsvRow(lines.shift() ?? "");
  const sentenceIndex = header.indexOf("sentence");
  if (sentenceIndex < 0) throw new Error("Common Voice TSV debe incluir la columna sentence.");
  const rows = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i]) continue;
    const sentence = parseTsvRow(lines[i])[sentenceIndex] ?? "";
    if (!sentence.trim()) continue;
    rows.push({
      sourceRecordId: "cv-" + datasetVersion + "-" + language.replaceAll("_", "-") + (sourceNamespace ? "-" + sha256(sourceNamespace).slice(0, 10) : "") + "-row-" + String(i + 2).padStart(8, "0"),
      sourceUrl: DATASET_URLS["mozilla-common-voice"],
      language,
      license: "CC0-1.0",
      creator: "Mozilla Common Voice contributors",
      title: "Common Voice scripted-speech sentence",
      text: sentence.trim(),
      collection: "scripted-speech"
    });
  }
  return rows;
}

/**
 * Imports the dedicated Common Voice validated text corpus. Unlike validated.tsv,
 * this file has one row per validated sentence and may carry an explicit locale
 * variant. Only exact tags in the project catalog are accepted as regional proof.
 */
export function parseCommonVoiceValidatedSentencesTsv(tsv, {
  language, datasetVersion, catalog, sourceNamespace = ""
}) {
  if (typeof tsv !== "string" || !tsv.length) throw new TypeError("Common Voice validated_sentences.tsv vacío.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) throw new Error("datasetVersion no válida.");
  if (typeof language !== "string" || !language.trim()) throw new Error("Common Voice requiere un locale explícito.");
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    throw new TypeError("Catálogo de idiomas obligatorio.");
  }
  const base = mapExternalLanguage(language, catalog);
  if (!base) throw new Error("Locale Common Voice fuera del catálogo de 30 idiomas.");
  const lines = tsv.replace(/^\uFEFF/u, "").split(/\r?\n/u);
  const header = parseTsvRow(lines.shift() ?? "");
  const idIndex = header.indexOf("sentence_id");
  const sentenceIndex = header.indexOf("sentence");
  const variantIndex = header.indexOf("variant");
  if (idIndex < 0 || sentenceIndex < 0) {
    throw new Error("validated_sentences.tsv requiere sentence_id y sentence.");
  }
  const seen = new Set();
  const rows = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!lines[index]) continue;
    const cells = parseTsvRow(lines[index]);
    const rawId = (cells[idIndex] ?? "").trim();
    const sentence = (cells[sentenceIndex] ?? "").trim();
    if (!rawId && !sentence) continue;
    if (!rawId) throw new Error("Common Voice validated_sentences.tsv contiene sentence_id vacío en línea " + (index + 2) + ".");
    if (seen.has(rawId)) throw new Error("Common Voice validated_sentences.tsv contiene sentence_id duplicado en línea " + (index + 2) + ".");
    seen.add(rawId);
    if (!sentence) continue;

    const rawVariant = variantIndex >= 0 ? (cells[variantIndex] ?? "").trim() : "";
    const mappedVariant = rawVariant ? mapExternalLanguage(rawVariant, catalog) : null;
    const exactVariantTag = mappedVariant?.exactTag && mappedVariant.baseLanguage === base.baseLanguage
      ? mappedVariant.languageTag : null;
    const safeSourceId = safeId(rawId) ? rawId : "id-" + sha256(rawId).slice(0, 32);
    rows.push({
      sourceRecordId: "cv-" + datasetVersion + "-" + base.languageTag.replaceAll("_", "-") +
        (sourceNamespace ? "-" + sha256(sourceNamespace).slice(0, 10) : "") + "-sentence-" + safeSourceId,
      sourceUrl: DATASET_URLS["mozilla-common-voice"],
      language: base.languageTag,
      sourceLanguageCode: language,
      sourceVariantTag: exactVariantTag,
      license: "CC0-1.0",
      creator: "Mozilla Common Voice contributors",
      title: "Common Voice validated sentence " + safeSourceId,
      text: sentence,
      collection: "validated-sentences"
    });
  }
  return rows;
}

export async function findCommonVoiceValidatedTsvFiles(inputDirectory, catalog, { maxDepth = 6 } = {}) {
  if (!catalog || !Array.isArray(catalog.targets)) throw new TypeError("El catálogo de idiomas es obligatorio.");
  const rootCandidate = resolve(inputDirectory);
  const rootInfo = await lstat(rootCandidate);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new Error("El directorio Common Voice debe ser una carpeta real.");
  const root = await realpath(rootCandidate);
  const found = [];
  async function visit(directory, depth) {
    if (depth > maxDepth) return;
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      const candidate = resolve(directory, entry.name);
      if (entry.isDirectory()) { await visit(candidate, depth + 1); continue; }
      if (!entry.isFile() || !["validated.tsv", "validated_sentences.tsv"].includes(entry.name)) continue;
      const language = mapExternalLanguage(basename(directory), catalog);
      if (!language) continue;
      const canonical = await realpath(candidate);
      if (!within(root, canonical)) throw new Error("validated.tsv resuelve fuera del directorio indicado.");
      found.push({ path: canonical, languageTag: language.languageTag, baseLanguage: language.baseLanguage,
        fileType: entry.name === "validated_sentences.tsv" ? "validated-sentences" : "validated-clips",
        relativePath: relative(root, canonical).split(sep).join("/") });
    }
  }
  await visit(root, 0);
  const localesWithDedicatedText = new Set(found.filter(item => item.fileType === "validated-sentences").map(item => item.languageTag));
  const selected = found.filter(item => item.fileType === "validated-sentences" || !localesWithDedicatedText.has(item.languageTag));
  selected.sort((a,b) => a.languageTag.localeCompare(b.languageTag) ||
    (a.fileType === b.fileType ? 0 : a.fileType === "validated-sentences" ? -1 : 1) ||
    a.relativePath.localeCompare(b.relativePath));
  return selected;
}

const TATOEBA_EXPORT_INDEX_URL = "https://downloads.tatoeba.org/exports/";
const TATOEBA_CC0_FILENAME = "sentences_CC0.csv";
const MONTH_NUMBER = Object.freeze({
  Jan:"01", Feb:"02", Mar:"03", Apr:"04", May:"05", Jun:"06",
  Jul:"07", Aug:"08", Sep:"09", Oct:"10", Nov:"11", Dec:"12"
});

/**
 * Reads the official Apache directory-index row for the CC0 export.
 * The date and byte count are source metadata, not caller-supplied labels.
 */
export function parseTatoebaExportIndex(html) {
  if (typeof html !== "string" || !html.trim()) {
    throw new TypeError("El índice oficial de Tatoeba debe ser HTML no vacío.");
  }
  const pattern = /<a\b[^>]*href=["']sentences_CC0\.csv["'][^>]*>sentences_CC0\.csv<\/a>\s*(\d{2})-([A-Za-z]{3})-(\d{4})\s+(\d{2}):(\d{2})\s+(\d+)/giu;
  const entries = [...html.matchAll(pattern)];
  if (entries.length !== 1) {
    throw new Error("El índice oficial debe contener exactamente una entrada válida para sentences_CC0.csv.");
  }
  const [, day, monthName, year, hour, minute, byteText] = entries[0];
  const month = MONTH_NUMBER[monthName.slice(0, 1).toUpperCase() + monthName.slice(1, 3).toLowerCase()];
  const bytes = Number(byteText);
  const dayNumber = Number(day);
  const hourNumber = Number(hour);
  const minuteNumber = Number(minute);
  const calendarDate = month ? new Date(Date.UTC(Number(year), Number(month) - 1, dayNumber)) : null;
  if (!month || !Number.isSafeInteger(bytes) || bytes < 1 || bytes > MAX_INPUT_BYTES ||
      !calendarDate || calendarDate.getUTCFullYear() !== Number(year) ||
      calendarDate.getUTCMonth() !== Number(month) - 1 || calendarDate.getUTCDate() !== dayNumber ||
      hourNumber > 23 || minuteNumber > 59) {
    throw new Error("La fecha o el tamaño de sentences_CC0.csv en el índice no son válidos.");
  }
  return Object.freeze({
    filename: TATOEBA_CC0_FILENAME,
    datasetVersion: year + "-" + month + "-" + day,
    publishedAtText: day + "-" + monthName + "-" + year + " " + hour + ":" + minute,
    expectedBytes: bytes,
    indexUrl: TATOEBA_EXPORT_INDEX_URL
  });
}

export function resolveTatoebaDatasetVersion(requestedVersion, release) {
  if (!release || typeof release.datasetVersion !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/u.test(release.datasetVersion) ||
      !Number.isSafeInteger(release.expectedBytes) || release.expectedBytes < 1) {
    throw new TypeError("Se requiere metadato verificado del índice Tatoeba.");
  }
  if (requestedVersion === "latest") return release.datasetVersion;
  if (typeof requestedVersion !== "string" || !safeId(requestedVersion)) {
    throw new Error("datasetVersion solicitada no válida.");
  }
  if (requestedVersion !== release.datasetVersion) {
    throw new Error("La versión solicitada (" + requestedVersion +
      ") no coincide con el export oficial disponible (" + release.datasetVersion +
      "). Usa --dataset-version latest para fijar automáticamente la versión observada.");
  }
  return release.datasetVersion;
}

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
    const baseLang = mapExternalLanguage(row.language, catalog);
    if (!baseLang) { rejected.push({ index, reason: "language-outside-30-language-catalog" }); continue; }
    const variantLang = typeof row.sourceVariantTag === "string"
      ? mapExternalLanguage(row.sourceVariantTag, catalog) : null;
    const lang = variantLang?.exactTag && variantLang.baseLanguage === baseLang.baseLanguage
      ? variantLang : baseLang;
    const license = classifyExternalLicense(row.license, { allowAttribution });
    if (["mozilla-common-voice", "tatoeba-cc0"].includes(datasetId) && license.licenseId !== "cc0-1.0") {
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
      sourceLanguageCode: typeof row.sourceLanguageCode === "string" ? row.sourceLanguageCode : row.language,
      sourceVariantTag: typeof row.sourceVariantTag === "string" ? row.sourceVariantTag : null,
      sourceDateModified: typeof row.sourceDateModified === "string" ? row.sourceDateModified : null,
      textType: ["mozilla-common-voice", "tatoeba-cc0"].includes(datasetId) ? "sentence" : "document",
      collection: typeof row.collection === "string" ? row.collection : "",
      title, creator, sourceRecordId, sourceUrl, license: license.licenseId,
      attributionRequired: license.attributionRequired,
      attribution: license.attributionRequired ? { creator, title, sourceUrl, license: license.licenseId } : null,
      textSha256, speakerMetadataIncluded: false, audioIncluded: false, text
    });
  }
  const byLanguage = {}, byLicense = {};
  for (const item of accepted) {
    byLanguage[item.baseLanguage] = (byLanguage[item.baseLanguage] ?? 0) + 1;
    byLicense[item.license] = (byLicense[item.license] ?? 0) + 1;
  }
  return {
    accepted, rejected, duplicates,
    report: {
      datasetId, datasetVersion, datasetUrl: DATASET_URLS[datasetId],
      acceptedDocuments: accepted.length, rejectedDocuments: rejected.length, duplicateTexts: duplicates.length,
      languageCount: Object.keys(byLanguage).length, languages: byLanguage, licenses: byLicense,
      attributionRequiredDocuments: accepted.filter(item => item.attributionRequired).length,
      audioIncluded: false, speakerIdentifiersIncluded: false, demographicMetadataIncluded: false,
      sourceTextIncludedInReport: false, trainingOnly: true
    }
  };
}

/**
 * Reports source-backed coverage against the configured 30-language / 97-tag
 * catalog. A base-language alias can establish the base language, but regional
 * tags require exact tag evidence from the source record.
 */
export function buildExternalTargetCoverage(records, catalog) {
  if (!Array.isArray(records)) throw new TypeError("La cobertura requiere una lista de registros.");
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    throw new TypeError("Catálogo de targets obligatorio para calcular cobertura.");
  }
  const expectedLanguages = [...catalog.packages.keys()].sort();
  const targetByTag = new Map();
  for (const target of catalog.targets) {
    if (!target || typeof target.languageTag !== "string" ||
        typeof target.baseLanguage !== "string" || !catalog.packages.has(target.baseLanguage) ||
        targetByTag.has(target.languageTag)) {
      throw new Error("El catálogo contiene un tag ausente, duplicado o sin idioma base válido.");
    }
    targetByTag.set(target.languageTag, target);
  }

  const presentLanguages = new Set();
  const exactRegionalTags = new Set();
  for (const record of records) {
    if (!record || typeof record.baseLanguage !== "string" ||
        !catalog.packages.has(record.baseLanguage)) continue;
    presentLanguages.add(record.baseLanguage);
    const target = typeof record.languageTag === "string"
      ? targetByTag.get(record.languageTag) : undefined;
    if (target && target.baseLanguage === record.baseLanguage &&
        target.languageTag !== target.baseLanguage &&
        record.languageTagWasExplicit === true) {
      exactRegionalTags.add(target.languageTag);
    }
  }

  const presentTargetTags = catalog.targets
    .filter(target => target.languageTag === target.baseLanguage
      ? presentLanguages.has(target.baseLanguage)
      : exactRegionalTags.has(target.languageTag))
    .map(target => target.languageTag).sort();
  const expectedTags = catalog.targets.map(target => target.languageTag).sort();
  const expectedRegionalTags = catalog.targets
    .filter(target => target.languageTag !== target.baseLanguage)
    .map(target => target.languageTag).sort();
  const presentRegionalTags = expectedRegionalTags.filter(tag => exactRegionalTags.has(tag));
  const missingLanguages = expectedLanguages.filter(language => !presentLanguages.has(language));
  const missingTags = expectedTags.filter(tag => !presentTargetTags.includes(tag));
  const missingRegionalTags = expectedRegionalTags.filter(tag => !exactRegionalTags.has(tag));
  const percent = (count, total) => total ? Number((count * 100 / total).toFixed(2)) : 0;

  return {
    status: missingLanguages.length || missingTags.length ? "partial" : "complete",
    requiredLanguageCount: expectedLanguages.length,
    presentLanguageCount: presentLanguages.size,
    presentLanguages: [...presentLanguages].sort(),
    missingLanguages,
    requiredTargetTagCount: expectedTags.length,
    presentTargetTagCount: presentTargetTags.length,
    presentTargetTags,
    missingTargetTags: missingTags,
    requiredRegionalVariantCount: expectedRegionalTags.length,
    presentRegionalVariantCount: presentRegionalTags.length,
    presentRegionalTargetTags: presentRegionalTags,
    missingRegionalTargetTags: missingRegionalTags,
    baseLanguageCoveragePercent: percent(presentLanguages.size, expectedLanguages.length),
    targetTagCoveragePercent: percent(presentTargetTags.length, expectedTags.length),
    regionalVariantCoveragePercent: percent(presentRegionalTags.length, expectedRegionalTags.length),
    regionalTagsInferred: false,
    evidencePolicy: "Base-language aliases establish only the base language; a regional target tag requires an exact registered tag in the source record."
  };
}

export function trainCharacterNgramProfiles(records, { maxDocumentsPerLanguage = 100000, maxUniqueNgramsPerLanguage = 25000 } = {}) {
  if (!Array.isArray(records)) throw new TypeError("El entrenador requiere una lista de registros.");
  if (!Number.isSafeInteger(maxDocumentsPerLanguage) || maxDocumentsPerLanguage < 1 ||
      !Number.isSafeInteger(maxUniqueNgramsPerLanguage) || maxUniqueNgramsPerLanguage < 1) {
    throw new RangeError("Los límites de documentos y n-gramas deben ser enteros positivos.");
  }
  const states = new Map(), used = new Set(), holdoutRecords = [];
  for (const record of records) {
    if (!record || record.schemaVersion !== "1.0.0" ||
        !["public-domain", "cc0-1.0", "cc-by-4.0", "odc-by-1.0"].includes(record.license) ||
        typeof record.documentId !== "string" || !record.documentId.trim() ||
        typeof record.text !== "string" || !record.text.trim() ||
        typeof record.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(record.textSha256) ||
        sha256(record.text) !== record.textSha256) continue;
    const language = record.baseLanguage;
    if (typeof language !== "string" || !Object.hasOwn(ALIASES, language)) continue;
    const uniqueKey = record.documentId + ":" + record.textSha256;
    if (used.has(uniqueKey)) continue;
    used.add(uniqueKey);
    if (!states.has(language)) states.set(language, {
      trainDocuments: 0, holdoutDocuments: 0, trainCodePoints: 0, holdoutCodePoints: 0,
      totalNgramOccurrences: 0, counts: new Map()
    });
    const state = states.get(language);
    if (state.trainDocuments + state.holdoutDocuments >= maxDocumentsPerLanguage) continue;
    const chars = Array.from(record.text.normalize("NFC").toLowerCase());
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
    languages, trainingDocuments: Object.values(languages).reduce((sum, item) => sum + item.trainDocuments, 0),
    holdoutDocuments: Object.values(languages).reduce((sum, item) => sum + item.holdoutDocuments, 0),
    textIncluded: false, attributionRequired: records.some(item => item?.attributionRequired === true)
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
        !["public-domain", "cc0-1.0", "cc-by-4.0", "odc-by-1.0"].includes(record.license) ||
        typeof record.documentId !== "string" || !record.documentId.trim() ||
        typeof record.baseLanguage !== "string" || !Object.hasOwn(ALIASES, record.baseLanguage) ||
        typeof record.text !== "string" || !record.text.trim() ||
        typeof record.textSha256 !== "string" || !/^[a-f0-9]{64}$/u.test(record.textSha256) ||
        sha256(record.text) !== record.textSha256) {
      invalidRecords += 1;
      continue;
    }
    const uniqueKey = record.documentId + ":" + record.textSha256;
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
function parseArguments(argv) {
  const args = { mode: "prepare", format: "common-corpus-jsonl", inputs: [], allowAttribution: false, runId: "pilot-01" };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help") { args.help = true; continue; }
    if (arg === "--allow-attribution") { args.allowAttribution = true; continue; }
    const value = argv[i + 1];
    if (!value || value.startsWith("--")) throw new Error("Falta valor para " + arg + ".");
    if (arg === "--mode") args.mode = value;
    else if (arg === "--format") args.format = value;
    else if (arg === "--input") args.inputs.push(value);
    else if (arg === "--input-dir") args.inputDirectory = value;
    else if (arg === "--language") args.language = value;
    else if (arg === "--dataset-version") args.datasetVersion = value;
    else if (arg === "--run-id") args.runId = value;
    else throw new Error("Opción no reconocida: " + arg);
    i += 1;
  }
  if (args.help) return args;
  if (!["prepare", "train", "download-tatoeba-cc0", "prepare-common-voice-directory"].includes(args.mode) || !safeId(args.runId)) throw new Error("Modo o run-id inválido.");
  if (args.mode === "download-tatoeba-cc0") {
    if (args.inputs.length || !args.datasetVersion ||
        (args.datasetVersion !== "latest" && !safeId(args.datasetVersion))) {
      throw new Error("La descarga Tatoeba exige --dataset-version latest o una fecha segura y no acepta --input.");
    }
    return args;
  }
  if (args.mode === "prepare-common-voice-directory") {
    if (args.inputs.length || !args.inputDirectory || !args.datasetVersion || !safeId(args.datasetVersion)) throw new Error("Common Voice multiidioma exige --input-dir y --dataset-version; no acepta --input.");
    return args;
  }
  if (args.inputDirectory) throw new Error("--input-dir solo se permite con prepare-common-voice-directory.");
  if (!args.inputs.length) throw new Error("Indica al menos un --input.");
  if (args.mode === "prepare") {
    if (!args.datasetVersion || !safeId(args.datasetVersion)) throw new Error("--dataset-version obligatorio y seguro.");
    if (!["common-corpus-jsonl", "common-voice-tsv"].includes(args.format)) throw new Error("--format no reconocido.");
    if (args.format === "common-voice-tsv" && !args.language) throw new Error("Common Voice requiere --language explícito.");
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write([
      "External training-only corpus — Área 2",
      "Common Corpus: --format common-corpus-jsonl --dataset-version SNAPSHOT --input ./subset.jsonl",
      "Common Voice: --format common-voice-tsv --dataset-version v27.0 --language en --input ./validated.tsv",
      "Tatoeba CC0: npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version latest",
      "Tatoeba compara la fecha y el tamaño del CSV con el índice oficial antes de aceptar la descarga.",
      "Common Voice multiidioma: npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root",
      "CC-BY/ODC-By: añade --allow-attribution.",
      "Entrenar perfiles: --mode train --input 2/.private-training-corpus/DATASET/VERSION/prepared-training.jsonl",
      "Common Voice importa solo sentence; nunca audio, IDs de hablante ni demografía.",
      "Tatoeba descarga solo el export oficial CC0 y valida HTTPS, host, tamaño, UTF-8 y SHA-256.",
      "Common Voice prefiere validated_sentences.tsv (sentence_id, sentence, variant exacta); usa validated.tsv solo como fallback por locale."
    ].join("\n") + "\n");
    return 0;
  }
  await ensurePrivateRoot();
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  if (args.mode === "prepare-common-voice-directory") {
    const files = await findCommonVoiceValidatedTsvFiles(args.inputDirectory, catalog);
    if (!files.length) throw new Error("No se encontraron validated.tsv en carpetas con tags del catálogo de 30 idiomas.");
    const rows = [], sourceFiles = [];
    for (const file of files) {
      const content = await readSafeFile(file.path);
      const parsed = file.fileType === "validated-sentences"
        ? parseCommonVoiceValidatedSentencesTsv(content, {
          language: file.languageTag, datasetVersion: args.datasetVersion, catalog, sourceNamespace: file.relativePath
        })
        : parseCommonVoiceTsv(content, {
          language: file.languageTag, datasetVersion: args.datasetVersion, sourceNamespace: file.relativePath
        });
      rows.push(...parsed);
      sourceFiles.push({ relativePath: file.relativePath, fileType: file.fileType,
        languageTag: file.languageTag, baseLanguage: file.baseLanguage,
        bytes: Buffer.byteLength(content, "utf8"), sha256: sha256(content), sentenceRows: parsed.length });
      if (rows.length > MAX_RECORDS) throw new RangeError("Common Voice supera el límite de " + MAX_RECORDS + " frases; divide el lote.");
    }
    const result = prepareExternalTrainingRecords(rows, { datasetId: "mozilla-common-voice", datasetVersion: args.datasetVersion, allowAttribution: false, catalog });
    const target = resolve(PRIVATE_ROOT, "mozilla-common-voice", args.datasetVersion + "-multi");
    if (!within(PRIVATE_ROOT, target)) throw new Error("Ruta privada Common Voice inválida.");
    await mkdir(target, { recursive: true, mode: 0o700 });
    const preparedPath = resolve(target, "prepared-training.jsonl");
    const modelPath = resolve(target, "character-ngram-profiles.json");
    const reportPath = resolve(target, "preparation-report.json");
    const model = trainCharacterNgramProfiles(result.accepted);
    model.datasets = ["mozilla-common-voice@" + args.datasetVersion];
    model.licenses = ["cc0-1.0"];
    model.trainingOnly = true;
    await writePrivate(preparedPath, result.accepted.map(item => JSON.stringify(item)).join("\n") + (result.accepted.length ? "\n" : ""));
    await writePrivate(modelPath, JSON.stringify(model, null, 2) + "\n");
    const presentLanguages = Object.keys(result.report.languages).sort();
    const presentTags = [...new Set(result.accepted.map(item => item.languageTag))].sort();
    const expectedLanguages = [...catalog.packages.keys()].sort();
    const expectedTags = catalog.targets.map(item => item.languageTag).sort();
    const report = { ...result.report, inputFiles: sourceFiles, inputFileCount: sourceFiles.length, inputRecords: rows.length,
      targetCoverage: buildExternalTargetCoverage(result.accepted, catalog),
      presentLanguages, missingLanguages: expectedLanguages.filter(x => !presentLanguages.includes(x)),
      presentTargetTags: presentTags, missingTargetTags: expectedTags.filter(x => !presentTags.includes(x)),
      requiredLanguageCount: expectedLanguages.length, requiredVariantCount: expectedTags.length, modelType: model.modelType,
      trainedLanguages: Object.entries(model.languages).filter(([,v]) => v.status === "trained-provisional").map(([k]) => k),
      lowVolumeLanguages: Object.entries(model.languages).filter(([,v]) => v.status !== "trained-provisional").map(([k]) => k),
      holdoutEvaluation: model.holdoutEvaluation, evaluationAccuracy: model.holdoutEvaluation.overall.top1Accuracy,
      preparedPath, modelPath, reportPath, sourceTextIncludedInReport: false, audioIncluded: false,
      speakerIdentifiersIncluded: false, demographicMetadataIncluded: false, gateEffect: "none",
      data30InventoryEffect: "none", productCorpusEffect: "none" };
    await writePrivate(reportPath, JSON.stringify(report, null, 2) + "\n");
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    return 0;
  }
  if (args.mode === "download-tatoeba-cc0") {
    const indexResponse = await fetch(TATOEBA_EXPORT_INDEX_URL, {
      redirect: "follow",
      headers: { "User-Agent": "MotorLiterario-Area2-CC0-intake/1.0" }
    });
    if (!indexResponse.ok) throw new Error("El índice Tatoeba devolvió HTTP " + indexResponse.status + ".");
    const indexUrl = new URL(indexResponse.url || TATOEBA_EXPORT_INDEX_URL);
    if (indexUrl.protocol !== "https:" || indexUrl.hostname !== "downloads.tatoeba.org") {
      throw new Error("El índice de versiones terminó fuera del host oficial de Tatoeba.");
    }
    const release = parseTatoebaExportIndex(await indexResponse.text());
    const effectiveDatasetVersion = resolveTatoebaDatasetVersion(args.datasetVersion, release);
    const sourceUrl = new URL(TATOEBA_CC0_FILENAME, TATOEBA_EXPORT_INDEX_URL).toString();
    const response = await fetch(sourceUrl, {
      redirect: "follow",
      headers: { "User-Agent": "MotorLiterario-Area2-CC0-intake/1.0" }
    });
    if (!response.ok) throw new Error("Tatoeba export devolvió HTTP " + response.status + ".");
    const finalUrl = new URL(response.url || sourceUrl);
    if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "downloads.tatoeba.org") {
      throw new Error("La descarga terminó fuera del host oficial de Tatoeba.");
    }
    const advertisedLength = response.headers.get("content-length");
    const contentEncoding = response.headers.get("content-encoding");
    if (advertisedLength && (!contentEncoding || contentEncoding.toLowerCase() === "identity") &&
        Number(advertisedLength) !== release.expectedBytes) {
      throw new Error("Content-Length no coincide con el tamaño del índice oficial; el export pudo actualizarse durante la descarga.");
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.byteLength || bytes.byteLength > MAX_INPUT_BYTES) throw new RangeError("Tatoeba CC0 vacío o superior a 512 MiB.");
    if (bytes.byteLength !== release.expectedBytes) {
      throw new Error("El tamaño descargado no coincide con el índice oficial (" +
        bytes.byteLength + " frente a " + release.expectedBytes + " bytes). Reintenta con el índice actualizado.");
    }
    const verificationResponse = await fetch(TATOEBA_EXPORT_INDEX_URL, {
      redirect: "follow",
      headers: { "User-Agent": "MotorLiterario-Area2-CC0-intake/1.0" }
    });
    if (!verificationResponse.ok) throw new Error("No se pudo verificar el índice Tatoeba tras la descarga.");
    const verificationUrl = new URL(verificationResponse.url || TATOEBA_EXPORT_INDEX_URL);
    if (verificationUrl.protocol !== "https:" || verificationUrl.hostname !== "downloads.tatoeba.org") {
      throw new Error("La verificación del índice terminó fuera del host oficial de Tatoeba.");
    }
    const verifiedRelease = parseTatoebaExportIndex(await verificationResponse.text());
    if (verifiedRelease.datasetVersion !== release.datasetVersion ||
        verifiedRelease.expectedBytes !== release.expectedBytes) {
      throw new Error("El export Tatoeba cambió mientras se descargaba; descarta este lote y reintenta.");
    }
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const rows = parseTatoebaCc0Tsv(text, { datasetVersion: effectiveDatasetVersion });
    if (rows.length > MAX_RECORDS) throw new RangeError("Tatoeba CC0 supera el límite de " + MAX_RECORDS + " filas.");
    const result = prepareExternalTrainingRecords(rows, {
      datasetId: "tatoeba-cc0", datasetVersion: effectiveDatasetVersion, allowAttribution: false, catalog
    });
    const target = resolve(PRIVATE_ROOT, "tatoeba-cc0", effectiveDatasetVersion);
    if (!within(PRIVATE_ROOT, target)) throw new Error("Ruta privada Tatoeba inválida.");
    await mkdir(target, { recursive: true, mode: 0o700 });
    const rawPath = resolve(target, "sentences_CC0.tsv");
    const preparedPath = resolve(target, "prepared-training.jsonl");
    const reportPath = resolve(target, "preparation-report.json");
    const model = trainCharacterNgramProfiles(result.accepted);
    model.datasets = ["tatoeba-cc0@" + effectiveDatasetVersion];
    model.licenses = ["cc0-1.0"];
    model.trainingOnly = true;
    const modelPath = resolve(target, "character-ngram-profiles.json");
    await writePrivate(rawPath, text);
    await writePrivate(preparedPath, result.accepted.map(item => JSON.stringify(item)).join("\n") + (result.accepted.length ? "\n" : ""));
    await writePrivate(modelPath, JSON.stringify(model, null, 2) + "\n");
    const report = {
      ...result.report,
      targetCoverage: buildExternalTargetCoverage(result.accepted, catalog),
      downloadUrl: sourceUrl,
      releaseIndexUrl: release.indexUrl,
      requestedDatasetVersion: args.datasetVersion,
      datasetVersion: effectiveDatasetVersion,
      sourcePublishedAt: release.publishedAtText,
      sourceExpectedBytes: release.expectedBytes,
      sourceLastModifiedHeader: response.headers.get("last-modified"),
      sourceETag: response.headers.get("etag"),
      finalDownloadHost: finalUrl.hostname,
      sourceBytes: bytes.byteLength,
      sourceSha256: sha256(text),
      rawExportPath: rawPath,
      preparedPath,
      modelPath,
      modelType: model.modelType,
      trainedLanguages: Object.entries(model.languages).filter(([, value]) => value.status === "trained-provisional").map(([language]) => language),
      lowVolumeLanguages: Object.entries(model.languages).filter(([, value]) => value.status !== "trained-provisional").map(([language]) => language),
      holdoutEvaluation: model.holdoutEvaluation,
      evaluationAccuracy: model.holdoutEvaluation.overall.top1Accuracy,
      rejectedReasons: Object.fromEntries([...new Set(result.rejected.map(item => item.reason))].sort().map(reason =>
        [reason, result.rejected.filter(item => item.reason === reason).length])),
      gateEffect: "none",
      data30InventoryEffect: "none",
      productCorpusEffect: "none",
      sourceTextIncludedInReport: false
    };
    await writePrivate(reportPath, JSON.stringify(report, null, 2) + "\n");
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    return 0;
  }
  if (args.mode === "prepare") {
    const datasetId = args.format === "common-voice-tsv" ? "mozilla-common-voice" : "pleias-common-corpus";
    const rows = [];
    for (const input of args.inputs) {
      const content = await readSafeFile(resolve(input));
      if (args.format === "common-voice-tsv") rows.push(...parseCommonVoiceTsv(content, { language: args.language, datasetVersion: args.datasetVersion }));
      else for (const [index, line] of content.split(/\r?\n/u).entries()) {
        if (!line.trim()) continue;
        try { rows.push(JSON.parse(line)); } catch { throw new Error("JSONL inválido en " + input + " línea " + (index + 1)); }
      }
    }
    if (rows.length > MAX_RECORDS) throw new RangeError("Lote superior a 100.000 registros; dividir en shards.");
    const normalized = args.format === "common-corpus-jsonl" ? normalizeCommonCorpusRows(rows, args.datasetVersion) : rows;
    const result = prepareExternalTrainingRecords(normalized, {
      datasetId, datasetVersion: args.datasetVersion, allowAttribution: args.allowAttribution, catalog
    });
    const target = resolve(PRIVATE_ROOT, datasetId, args.datasetVersion);
    if (!within(PRIVATE_ROOT, target)) throw new Error("Ruta de dataset inválida.");
    await mkdir(target, { recursive: true, mode: 0o700 });
    const preparedPath = resolve(target, "prepared-training.jsonl");
    const attributionPath = resolve(target, "attributions.json");
    const reportPath = resolve(target, "preparation-report.json");
    const jsonl = result.accepted.map(item => JSON.stringify(item)).join("\n") + (result.accepted.length ? "\n" : "");
    await writePrivate(preparedPath, jsonl);
    const attributions = result.accepted.filter(item => item.attributionRequired).map(item => item.attribution);
    await writePrivate(attributionPath, JSON.stringify(attributions, null, 2) + "\n");
    const report = {
      ...result.report, inputRecords: rows.length, preparedPath, attributionPath,
      rejectedReasons: Object.fromEntries([...new Set(result.rejected.map(item => item.reason))].sort().map(reason =>
        [reason, result.rejected.filter(item => item.reason === reason).length])),
      gateEffect: "none", data30InventoryEffect: "none", productCorpusEffect: "none"
    };
    await writePrivate(reportPath, JSON.stringify(report, null, 2) + "\n");
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
    return 0;
  }
  const prepared = [];
  for (const input of args.inputs) {
    const canonical = resolve(input);
    if (!within(PRIVATE_ROOT, canonical)) throw new Error("Entrenamiento solo lee 2/.private-training-corpus.");
    const content = await readSafeFile(canonical);
    for (const [index, line] of content.split(/\r?\n/u).entries()) if (line.trim()) {
      try { prepared.push(JSON.parse(line)); } catch { throw new Error("JSONL preparado inválido en línea " + (index + 1)); }
    }
  }
  const model = trainCharacterNgramProfiles(prepared);
  model.datasets = [...new Set(prepared.map(item => item.datasetId + "@" + item.datasetVersion))].sort();
  model.licenses = [...new Set(prepared.map(item => item.license))].sort();
  model.trainingOnly = true;
  const target = resolve(PRIVATE_ROOT, "models", args.runId);
  await mkdir(target, { recursive: true, mode: 0o700 });
  const modelPath = resolve(target, "character-ngram-profiles.json");
  await writePrivate(modelPath, JSON.stringify(model, null, 2) + "\n");
  const summary = {
    modelId: model.modelId, modelType: model.modelType, purpose: model.purpose,
    datasets: model.datasets, licenses: model.licenses, languages: Object.keys(model.languages),
    trainedLanguages: Object.entries(model.languages).filter(([, item]) => item.status === "trained-provisional").map(([lang]) => lang),
    lowVolumeLanguages: Object.entries(model.languages).filter(([, item]) => item.status !== "trained-provisional").map(([lang]) => lang),
    trainingDocuments: model.trainingDocuments, holdoutDocuments: model.holdoutDocuments, modelPath,
    holdoutEvaluation: model.holdoutEvaluation,
    textIncludedInReport: false, evaluationAccuracy: model.holdoutEvaluation.overall.top1Accuracy,
    note: "Perfil n-grama provisional; no es LLM ni comprende semántica. Requiere evaluación independiente antes de integrarlo al runtime."
  };
  await writePrivate(resolve(target, "training-report.json"), JSON.stringify(summary, null, 2) + "\n");
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
    process.exitCode = 1;
  });
}
