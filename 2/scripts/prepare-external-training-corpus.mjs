#!/usr/bin/env node
/** Project-owned, training-only import and character n-gram baseline. */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { basename, dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { assertArea2ExternalDatasetAllowed, assertArea2CommonVoiceLocaleAttestation, assertArea2CommonVoicePreparedRecords, assertArea2AyaPreparedRecords, assertArea2Oasst1PreparedRecords, assertArea2HeqPreparedRecords } from "./external-training-source-policy.mjs";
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
  "tatoeba-cc0": "https://downloads.tatoeba.org/exports/sentences_CC0.csv",
  "aya-dataset": "https://huggingface.co/datasets/CohereLabs/aya_dataset",
  "oasst1-dataset": "https://huggingface.co/datasets/OpenAssistant/oasst1",
  "heq-dataset": "https://github.com/NNLP-IL/Hebrew-Question-Answering-Dataset"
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
  ta:"ta",tam:"ta",tamil:"ta",
  arb:"ar",ary:"ar",ars:"ar",acq:"ar",arz:"ar",apc:"ar",pes:"fa"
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
  if (/apache[\s-]*2(?:\.0)?|apache\.org\/licenses\/license-2\.0/.test(text)) {
    return { status: allowAttribution ? "approved" : "blocked", licenseId: "apache-2.0", attributionRequired: true,
      reason: allowAttribution ? "apache-notice-preservation-required" : "explicit-attribution-approval-required" };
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

/**
 * Common Voice v27.0: consume exclusivamente validated_sentences.tsv.
 * Los campos de control se leen para filtrar; solo sentence pasa al registro.
 */
export function parseCommonVoiceValidatedSentencesTsv(tsv, { language, datasetVersion, sourceNamespace = "", sourceUrl = DATASET_URLS["mozilla-common-voice"] }) {
  if (typeof tsv !== "string" || !tsv.length) throw new TypeError("Common Voice validated_sentences.tsv vacío.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) throw new Error("datasetVersion no válida.");
  if (typeof language !== "string" || !language.trim()) throw new Error("Common Voice requiere un tag explícito.");
  if (!isHttps(sourceUrl)) throw new Error("Common Voice requiere la URL HTTPS del dataset verificado.");
  const lines = tsv.replace(/^\uFEFF/u, "").split(/\r?\n/u);
  const header = parseTsvRow(lines.shift() ?? "");
  const required = ["sentence_id", "sentence", "variant", "sentence_domain", "source", "is_used", "clips_count"];
  if (new Set(header).size !== header.length) throw new Error("Common Voice contiene columnas duplicadas.");
  const indexes = Object.fromEntries(required.map(name => [name, header.indexOf(name)]));
  const missing = required.filter(name => indexes[name] < 0);
  if (missing.length) throw new Error("validated_sentences.tsv requiere las columnas: " + required.join(", ") + "; faltan: " + missing.join(", ") + ".");
  const rows = [];
  const seenSentenceIds = new Set();
  const locale = language.replaceAll("_", "-");
  const namespace = sourceNamespace ? "-" + sha256(sourceNamespace).slice(0, 10) : "";
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i]) continue;
    const cells = parseTsvRow(lines[i]);
    if (cells.length !== header.length) throw new Error("Common Voice tiene un número de columnas inválido en línea " + (i + 2) + ".");
    const sentenceId = (cells[indexes.sentence_id] ?? "").trim();
    if (!sentenceId) throw new Error("Common Voice tiene sentence_id vacío en línea " + (i + 2) + ".");
    if (seenSentenceIds.has(sentenceId)) throw new Error("Common Voice contiene sentence_id duplicado en línea " + (i + 2) + ".");
    seenSentenceIds.add(sentenceId);
    const isUsed = (cells[indexes.is_used] ?? "").trim().toLowerCase();
    if (isUsed !== "true" && isUsed !== "false") throw new Error("Common Voice tiene is_used inválido en línea " + (i + 2) + ".");
    if (isUsed !== "true") continue;
    const clipsValue = (cells[indexes.clips_count] ?? "").trim();
    if (!/^\d+$/u.test(clipsValue) || !Number.isSafeInteger(Number(clipsValue))) {
      throw new Error("Common Voice tiene clips_count inválido en línea " + (i + 2) + ".");
    }
    if (Number(clipsValue) < 1) continue;
    const sentence = (cells[indexes.sentence] ?? "").trim();
    if (!sentence) throw new Error("Common Voice marca is_used=true y clips_count>=1 sin sentence en línea " + (i + 2) + ".");
    rows.push({
      sourceRecordId: "cv-" + datasetVersion + "-" + locale + namespace + "-row-" + String(i + 2).padStart(8, "0"),
      sourceUrl,
      language,
      license: "CC0-1.0",
      creator: "Mozilla Common Voice contributors",
      title: "Common Voice scripted-speech sentence",
      text: sentence,
      collection: "scripted-speech"
    });
  }
  return rows;
}

/** Alias de compatibilidad: ahora exige el esquema validado de Common Voice v27.0. */
export const parseCommonVoiceTsv = parseCommonVoiceValidatedSentencesTsv;

export function validateCommonVoiceLicenseManifest(manifest, { catalog, datasetVersion, requiredTags = [] } = {}) {
  if (!catalog || !Array.isArray(catalog.targets)) throw new TypeError("El catálogo de idiomas es obligatorio.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) throw new Error("datasetVersion no válida.");
  if (!manifest || manifest.schemaVersion !== "1.0.0" ||
      manifest.provider !== "Mozilla Data Collective" || manifest.release !== datasetVersion ||
      !Array.isArray(manifest.datasets)) {
    throw new Error("El manifiesto debe identificar Mozilla Data Collective, su versión y la lista de datasets.");
  }
  const allowedTags = new Set(catalog.targets.map(item => item.languageTag));
  const attestations = new Map();
  for (const item of manifest.datasets) {
    if (!item || typeof item !== "object" || Array.isArray(item) ||
        typeof item.languageTag !== "string" || !allowedTags.has(item.languageTag)) {
      throw new Error("El manifiesto contiene un tag ausente o no catalogado.");
    }
    if (attestations.has(item.languageTag)) throw new Error("El manifiesto duplica el tag " + item.languageTag + ".");
    if (item.license !== "CC0-1.0") throw new Error("El dataset " + item.languageTag + " no tiene una attestation CC0-1.0 exacta.");
    let url;
    try { url = new URL(item.datasetUrl); } catch { throw new Error("URL de dataset Common Voice inválida para " + item.languageTag + "."); }
    if (url.protocol !== "https:" || url.hostname !== "mozilladatacollective.com" ||
        !/^\/datasets\/[A-Za-z0-9_-]+\/?$/u.test(url.pathname) || url.search || url.hash) {
      throw new Error("La URL de " + item.languageTag + " debe ser una página HTTPS oficial de Mozilla Data Collective.");
    }
    if (typeof item.verifiedAt !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(item.verifiedAt) ||
        Number.isNaN(Date.parse(item.verifiedAt + "T00:00:00Z")) ||
        new Date(item.verifiedAt + "T00:00:00Z").toISOString().slice(0, 10) !== item.verifiedAt) {
      throw new Error("verifiedAt debe ser una fecha ISO YYYY-MM-DD para " + item.languageTag + ".");
    }
    assertArea2CommonVoiceLocaleAttestation({languageTag:item.languageTag,datasetUrl:url.href,license:item.license,release:datasetVersion});
    attestations.set(item.languageTag, Object.freeze({
      languageTag: item.languageTag, datasetUrl: url.href, license: item.license, verifiedAt: item.verifiedAt
    }));
  }
  for (const tag of requiredTags) {
    if (!attestations.has(tag)) throw new Error("Falta la confirmación CC0-1.0 del locale " + tag + " en el manifiesto.");
  }
  return attestations;
}

export async function findCommonVoiceValidatedSentencesTsvFiles(inputDirectory, catalog, { maxDepth = 6 } = {}) {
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
      if (!entry.isFile() || entry.name !== "validated_sentences.tsv") continue;
      const language = mapExternalLanguage(basename(directory), catalog);
      if (!language) continue;
      const canonical = await realpath(candidate);
      if (!within(root, canonical)) throw new Error("validated_sentences.tsv resuelve fuera del directorio indicado.");
      found.push({ path: canonical, languageTag: language.languageTag, baseLanguage: language.baseLanguage,
        relativePath: relative(root, canonical).split(sep).join("/") });
    }
  }
  await visit(root, 0);
  found.sort((a,b) => a.languageTag.localeCompare(b.languageTag) || a.relativePath.localeCompare(b.relativePath));
  return found;
}

/** Alias de compatibilidad para consumidores anteriores del nombre del scanner. */
export const findCommonVoiceValidatedTsvFiles = findCommonVoiceValidatedSentencesTsvFiles;

async function loadCommonVoiceLicenseManifest(manifestPath, { catalog, datasetVersion, requiredTags = [] }) {
  let manifest;
  try { manifest = JSON.parse(await readSafeFile(resolve(manifestPath))); }
  catch (error) { throw new Error("No se pudo leer el manifiesto CC0 de Common Voice: " + error.message); }
  return validateCommonVoiceLicenseManifest(manifest, { catalog, datasetVersion, requiredTags });
}

/** Aya human-annotation pairs; only the default annotations split is accepted. */
export function parseAyaDatasetRows(rows, { datasetVersion, sourceRevision, sourceUrl = null } = {}) {
  if (!Array.isArray(rows)) throw new TypeError("Aya requiere una lista de anotaciones.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) throw new Error("Aya datasetVersion no válida.");
  if (typeof sourceRevision !== "string" || !/^[a-f0-9]{40}$/u.test(sourceRevision) ||
      datasetVersion !== sourceRevision) {
    throw new Error("Aya requiere que datasetVersion coincida con el SHA completo e inmutable de la revisión.");
  }
  const expectedSourceUrl = "https://huggingface.co/datasets/CohereLabs/aya_dataset/tree/" + sourceRevision + "/data";
  const pinnedSourceUrl = sourceUrl ?? expectedSourceUrl;
  if (!isHttps(pinnedSourceUrl) || pinnedSourceUrl !== expectedSourceUrl) {
    throw new Error("Aya requiere la URL HTTPS exacta de la revisión fijada de CohereLabs/aya_dataset.");
  }
  return rows.map((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row)) return row;
    const prompt = typeof row.inputs === "string" ? row.inputs.trim() : "";
    const completion = typeof row.targets === "string" ? row.targets.trim() : "";
    const languageCode = typeof row.language_code === "string" ? row.language_code.trim() : "";
    const language = typeof row.language === "string" ? row.language.trim() : "";
    const annotationType = typeof row.annotation_type === "string" ? row.annotation_type.trim() : "";
    return {
      sourceRecordId: "aya-train-" + String(index).padStart(8, "0"),
      sourceUrl: pinnedSourceUrl, sourceRevision, language: languageCode,
      sourceLanguageName: language, license: "Apache-2.0",
      creator: "Cohere Labs and Aya Dataset contributors",
      title: "Aya human-annotated instruction pair " + String(index + 1),
      text: prompt && completion ? prompt + "\n\n" + completion : "",
      prompt, completion, annotationType,
      collection: "human-annotated-instruction-pairs", datasetVersion
    };
  });
}

function hasOasst1PositivePiiLabel(row) {
  const names = Array.isArray(row?.labels?.name) ? row.labels.name : [];
  const values = Array.isArray(row?.labels?.value) ? row.labels.value : [];
  const index = names.indexOf("pii");
  return index >= 0 && Number(values[index]) > 0;
}

export function parseOasst1DatasetRows(rows, { datasetVersion, sourceRevision, sourceUrl = null } = {}) {
  if (!Array.isArray(rows)) throw new TypeError("OASST1 requiere filas de entrenamiento.");
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion) ||
      typeof sourceRevision !== "string" || !/^[a-f0-9]{40}$/u.test(sourceRevision) ||
      datasetVersion !== sourceRevision) {
    throw new Error("OASST1 requiere datasetVersion igual al SHA completo e inmutable de la revisión.");
  }
  const expectedSourceUrl = "https://huggingface.co/datasets/OpenAssistant/oasst1/blob/" +
    sourceRevision + "/data/train-00000-of-00001-b42a775f407cee45.parquet";
  const pinnedSourceUrl = sourceUrl ?? expectedSourceUrl;
  if (!isHttps(pinnedSourceUrl) || pinnedSourceUrl !== expectedSourceUrl) {
    throw new Error("OASST1 requiere la URL HTTPS exacta del Parquet train fijado.");
  }
  const byMessageId = new Map();
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row) ||
        typeof row.message_id !== "string" || !row.message_id ||
        byMessageId.has(row.message_id)) continue;
    byMessageId.set(row.message_id, row);
  }
  const pairs = [];
  for (const [index, assistant] of rows.entries()) {
    if (!assistant || typeof assistant !== "object" || Array.isArray(assistant) ||
        assistant.role !== "assistant" || typeof assistant.parent_id !== "string" ||
        assistant.deleted !== false || assistant.synthetic !== false ||
        assistant.review_result !== true || hasOasst1PositivePiiLabel(assistant) ||
        typeof assistant.lang !== "string" || !assistant.lang.trim() ||
        typeof assistant.text !== "string" || !assistant.text.trim()) continue;
    const prompt = byMessageId.get(assistant.parent_id);
    if (!prompt || prompt.role !== "prompter" || prompt.deleted !== false ||
        prompt.synthetic !== false || prompt.review_result !== true || hasOasst1PositivePiiLabel(prompt) ||
        prompt.lang !== assistant.lang ||
        typeof prompt.text !== "string" || !prompt.text.trim()) continue;
    const promptText = prompt.text.trim();
    const completion = assistant.text.trim();
    pairs.push({
      sourceRecordId: "oasst1-train-pair-" + String(index).padStart(8, "0"),
      sourceUrl: pinnedSourceUrl, sourceRevision, language: assistant.lang,
      license: "Apache-2.0", creator: "OpenAssistant contributors",
      title: "OpenAssistant reviewed conversation pair " + String(pairs.length + 1),
      text: promptText + "\n\n" + completion,
      prompt: promptText, completion,
      annotationType: "human-reviewed-conversation-pair",
      reviewStatus: "positive", rolePair: "prompter-to-assistant",
      reviewCount: Number.isInteger(assistant.review_count) ? assistant.review_count : 0,
      preferenceRank: Number.isInteger(assistant.rank) ? assistant.rank : null,
      collection: "human-feedback-conversation-pairs", datasetVersion
    });
  }
  return pairs;
}

export function parseHeqDatasetRows(payload, { datasetVersion, sourceRevision, sourceUrl = null } = {}) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload) ||
      payload.version !== "v1.1" || !Array.isArray(payload.data)) {
    throw new TypeError("HeQ requiere el JSON train v1.1 con arreglo data.");
  }
  if (typeof sourceRevision !== "string" ||
      sourceRevision !== "f46d2ff1b796a95e897530f167ae0d5bed123fe1" ||
      datasetVersion !== sourceRevision) {
    throw new Error("HeQ requiere su revisión completa e inmutable fijada.");
  }
  const expectedUrl = "https://raw.githubusercontent.com/NNLP-IL/Hebrew-Question-Answering-Dataset/" +
    sourceRevision + "/data/data%20v1.1/train%20v1.1.json";
  const pinnedSourceUrl = sourceUrl ?? expectedUrl;
  if (!isHttps(pinnedSourceUrl) || pinnedSourceUrl !== expectedUrl) {
    throw new Error("HeQ requiere la URL raw HTTPS exacta del train v1.1 fijado.");
  }
  const rows = [];
  for (const [articleIndex, article] of payload.data.entries()) {
    if (!article || typeof article !== "object" || article.source !== "Geektime" ||
        typeof article.title !== "string" || !article.title.trim() || !Array.isArray(article.paragraphs)) continue;
    for (const [paragraphIndex, paragraph] of article.paragraphs.entries()) {
      if (!paragraph || typeof paragraph !== "object" || !Array.isArray(paragraph.qas)) continue;
      for (const [questionIndex, qa] of paragraph.qas.entries()) {
        if (!qa || typeof qa !== "object" || qa.is_impossible !== false ||
            typeof qa.question !== "string" || !qa.question.trim() ||
            !Array.isArray(qa.answers) || !qa.answers.length) continue;
        const answer = qa.answers.find(item => item && typeof item.text === "string" && item.text.trim());
        if (!answer) continue;
        const prompt = qa.question.trim();
        const completion = answer.text.trim();
        const quality = typeof qa["question quality"] === "string" ? qa["question quality"].trim() : "unchecked";
        rows.push({
          sourceRecordId: "heq-" + articleIndex + "-" + paragraphIndex + "-" + questionIndex,
          sourceUrl: pinnedSourceUrl,
          sourceRevision,
          language: "he",
          license: "CC-BY-4.0",
          creator: "Hilla Merhav Fine; Roei Shlezinger; Amir David Nissan Cohen; Webiks; MAFAT; Geektime (source articles shared with permission)",
          title: article.title.trim(),
          text: prompt + "\n\n" + completion,
          prompt,
          completion,
          annotationType: "heq-answerable-reading-comprehension",
          reviewStatus: quality || "unchecked",
          collection: article.source,
          datasetVersion
        });
      }
    }
  }
  return rows;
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
    if (datasetId === "aya-dataset" &&
        (typeof row.prompt !== "string" || !row.prompt.trim() ||
         typeof row.completion !== "string" || !row.completion.trim() ||
         !["original-annotations", "re-annotations"].includes(row.annotationType))) {
      rejected.push({ index, reason: "invalid-aya-instruction-pair" }); continue;
    }
    if (datasetId === "oasst1-dataset" &&
        (typeof row.prompt !== "string" || !row.prompt.trim() ||
         typeof row.completion !== "string" || !row.completion.trim() ||
         row.annotationType !== "human-reviewed-conversation-pair" ||
         row.reviewStatus !== "positive" || row.rolePair !== "prompter-to-assistant")) {
      rejected.push({ index, reason: "invalid-oasst1-reviewed-pair" }); continue;
    }
    if (datasetId === "heq-dataset" &&
        (typeof row.prompt !== "string" || !row.prompt.trim() ||
         typeof row.completion !== "string" || !row.completion.trim() ||
         row.annotationType !== "heq-answerable-reading-comprehension" ||
         !["unchecked", "good", "checked", "verified", "gold", "deixis", "second"].includes(row.reviewStatus) ||
         !["Wikipedia", "Geektime"].includes(row.collection))) {
      rejected.push({ index, reason: "invalid-heq-answerable-qa-pair" }); continue;
    }
    if (Array.from(text).length < 4) { rejected.push({ index, reason: "text-empty-or-too-short" }); continue; }
    if (Buffer.byteLength(text, "utf8") > 1000000) { rejected.push({ index, reason: "document-over-1mb" }); continue; }
    if (hasLikelyDirectPersonalData(text)) { rejected.push({ index, reason: "possible-email-or-phone-in-text" }); continue; }
    const lang = mapExternalLanguage(row.language, catalog);
    if (!lang) { rejected.push({ index, reason: "language-outside-30-language-catalog" }); continue; }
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
      sourceLanguageCode: row.language,
      sourceDateModified: typeof row.sourceDateModified === "string" ? row.sourceDateModified : null,
      textType: ["mozilla-common-voice", "tatoeba-cc0"].includes(datasetId) ? "sentence" :
        (["aya-dataset", "oasst1-dataset", "heq-dataset"].includes(datasetId) ? "instruction-pair" : "document"),
      collection: typeof row.collection === "string" ? row.collection : "",
      title, creator, sourceRecordId, sourceUrl, license: license.licenseId,
      prompt: typeof row.prompt === "string" ? row.prompt : null,
      completion: typeof row.completion === "string" ? row.completion : null,
      annotationType: typeof row.annotationType === "string" ? row.annotationType : null,
      reviewStatus: typeof row.reviewStatus === "string" ? row.reviewStatus : null,
      rolePair: typeof row.rolePair === "string" ? row.rolePair : null,
      reviewCount: Number.isInteger(row.reviewCount) ? row.reviewCount : null,
      preferenceRank: Number.isInteger(row.preferenceRank) ? row.preferenceRank : null,
      sourceRevision: typeof row.sourceRevision === "string" ? row.sourceRevision : null,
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
  "cc0-1.0": 1,
  "cc-by-4.0": 2,
  "odc-by-1.0": 3,
  "apache-2.0": 4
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

function scoreTextAgainstNgramProfileWithCounts(text, profile, counts) {
  if (typeof text !== "string" || !profile || !counts || !(counts instanceof Map) || !profile.totalNgramOccurrences) {
    return { status: "unavailable", score: null, matchedNgramRatio: null };
  }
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

export function scoreTextAgainstNgramProfile(text, profile) {
  if (typeof text !== "string" || !profile || !Array.isArray(profile.ngrams) || !profile.totalNgramOccurrences) {
    return { status: "unavailable", score: null, matchedNgramRatio: null };
  }
  return scoreTextAgainstNgramProfileWithCounts(text, profile, new Map(profile.ngrams));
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
  // Build each language count map once. Rebuilding a 25k-entry Map for every
  // holdout-document/profile comparison caused quadratic allocation pressure.
  const comparisonCounts = new Map(comparisonProfiles.map(([language, profile]) =>
    [language, new Map(profile.ngrams)]));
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
        !["public-domain", "cc0-1.0", "cc-by-4.0", "odc-by-1.0", "apache-2.0"].includes(record.license) ||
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
      ...scoreTextAgainstNgramProfileWithCounts(record.text, profile, comparisonCounts.get(language))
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
    else if (arg === "--license-manifest") args.licenseManifest = value;
    else if (arg === "--language") args.language = value;
    else if (arg === "--dataset-version") args.datasetVersion = value;
    else if (arg === "--run-id") args.runId = value;
    else throw new Error("Opción no reconocida: " + arg);
    i += 1;
  }
  if (args.help) return args;
  if (!["prepare", "train", "download-tatoeba-cc0", "prepare-common-voice-directory"].includes(args.mode) || !safeId(args.runId)) throw new Error("Modo o run-id inválido.");
  if (args.mode === "download-tatoeba-cc0") {
    if (args.inputs.length || !args.datasetVersion || !safeId(args.datasetVersion)) throw new Error("La descarga Tatoeba exige --dataset-version y no acepta --input.");
    return args;
  }
  if (args.mode === "prepare-common-voice-directory") {
    if (args.inputs.length || !args.inputDirectory || !args.datasetVersion || !safeId(args.datasetVersion) || !args.licenseManifest) throw new Error("Common Voice multiidioma exige --input-dir, --license-manifest y --dataset-version; no acepta --input.");
    return args;
  }
  if (args.inputDirectory) throw new Error("--input-dir solo se permite con prepare-common-voice-directory.");
  if (args.licenseManifest && !(args.mode === "prepare-common-voice-directory" || (args.mode === "prepare" && args.format === "common-voice-tsv"))) throw new Error("--license-manifest solo se permite con tareas Common Voice.");
  if (!args.inputs.length) throw new Error("Indica al menos un --input.");
  if (args.mode === "prepare") {
    if (!args.datasetVersion || !safeId(args.datasetVersion)) throw new Error("--dataset-version obligatorio y seguro.");
    if (!["common-corpus-jsonl", "common-voice-tsv"].includes(args.format)) throw new Error("--format no reconocido.");
    if (args.format === "common-voice-tsv" && (!args.language || !args.licenseManifest)) throw new Error("Common Voice requiere --language y --license-manifest con confirmación CC0-1.0 del locale.");
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write([
      "External training-only corpus — Área 2",
      "Common Corpus: --format common-corpus-jsonl --dataset-version SNAPSHOT --input ./subset.jsonl",
      "Common Voice: --format common-voice-tsv --dataset-version v27.0 --language en --license-manifest ./cv-v27-licenses.json --input ./validated_sentences.tsv",
      "Tatoeba CC0: npm --prefix 2 run download:tatoeba-cc0-training -- --dataset-version 2026-11-28",
      "Common Voice multiidioma: npm --prefix 2 run prepare:common-voice-30 -- --dataset-version v27.0 --input-dir ./cv-corpus-root --license-manifest ./cv-v27-licenses.json",
      "CC-BY/ODC-By: añade --allow-attribution.",
      "Entrenar perfiles: --mode train --input 2/.private-training-corpus/DATASET/VERSION/prepared-training.jsonl",
      "Common Voice importa solo sentence de validated_sentences.tsv cuando is_used=true y clips_count>=1; nunca audio, IDs de hablante ni demografía.",
      "Tatoeba descarga solo el export oficial CC0 y valida HTTPS, host, tamaño, UTF-8 y SHA-256.",
      "Common Voice escanea validated_sentences.tsv bajo carpetas de locale; exige attestation CC0-1.0 por locale y mide tags faltantes."
    ].join("\n") + "\n");
    return 0;
  }
  if (args.mode === "prepare-common-voice-directory" ||
      (args.mode === "prepare" && args.format === "common-voice-tsv")) {
    assertArea2ExternalDatasetAllowed("mozilla-common-voice", "text-import");
  } else if (args.mode === "prepare") {
    const datasetId = args.format === "common-voice-tsv" ? "mozilla-common-voice" : "pleias-common-corpus";
    assertArea2ExternalDatasetAllowed(datasetId, "text-import");
  } else if (args.mode === "download-tatoeba-cc0") {
    assertArea2ExternalDatasetAllowed("tatoeba-cc0", "text-import");
  }
  await ensurePrivateRoot();
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  if (args.mode === "prepare-common-voice-directory") {
    const files = await findCommonVoiceValidatedSentencesTsvFiles(args.inputDirectory, catalog);
    if (!files.length) throw new Error("No se encontraron validated_sentences.tsv en carpetas con tags del catálogo de 30 idiomas.");
    const licenseAttestations = await loadCommonVoiceLicenseManifest(args.licenseManifest, { catalog, datasetVersion: args.datasetVersion, requiredTags: [...new Set(files.map(file => file.languageTag))] });
    const rows = [], sourceFiles = [];
    let sourceCandidateRows = 0, filteredOutRows = 0;
    for (const file of files) {
      const content = await readSafeFile(file.path);
      const attestation = licenseAttestations.get(file.languageTag);
      const parsed = parseCommonVoiceValidatedSentencesTsv(content, { language: file.languageTag, datasetVersion: args.datasetVersion, sourceNamespace: file.relativePath, sourceUrl: attestation.datasetUrl });
      rows.push(...parsed);
      const candidateRows = Math.max(0, content.replace(/^\uFEFF/u, "").split(/\r?\n/u).filter(Boolean).length - 1);
      const filteredRows = Math.max(0, candidateRows - parsed.length);
      sourceCandidateRows += candidateRows;
      filteredOutRows += filteredRows;
      sourceFiles.push({ relativePath: file.relativePath, languageTag: file.languageTag, baseLanguage: file.baseLanguage,
        datasetUrl: attestation.datasetUrl, license: attestation.license, licenseVerifiedAt: attestation.verifiedAt,
        bytes: Buffer.byteLength(content, "utf8"), sha256: sha256(content), candidateRows, eligibleSentenceRows: parsed.length, filteredOutRows: filteredRows });
      if (rows.length > MAX_RECORDS) throw new RangeError("Common Voice supera el límite de " + MAX_RECORDS + " frases; divide el lote.");
    }
    if (!rows.length) throw new Error("No hay frases Common Voice elegibles tras filtrar is_used=true y clips_count>=1.");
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
      sourceCandidateRows, filteredOutRows, rowFilter: { is_used: true, clips_count: ">=1", importedColumn: "sentence" },
      licenseManifestValidated: true, attestedLocaleCount: licenseAttestations.size,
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
    const sourceUrl = DATASET_URLS["tatoeba-cc0"];
    const response = await fetch(sourceUrl, { redirect: "follow", headers: { "User-Agent": "MotorLiterario-Area2-CC0-intake/1.0" } });
    if (!response.ok) throw new Error("Tatoeba export devolvió HTTP " + response.status + ".");
    const finalUrl = new URL(response.url || sourceUrl);
    if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "downloads.tatoeba.org") {
      throw new Error("La descarga terminó fuera del host oficial de Tatoeba.");
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!bytes.byteLength || bytes.byteLength > MAX_INPUT_BYTES) throw new RangeError("Tatoeba CC0 vacío o superior a 512 MiB.");
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const rows = parseTatoebaCc0Tsv(text, { datasetVersion: args.datasetVersion });
    if (rows.length > MAX_RECORDS) throw new RangeError("Tatoeba CC0 supera el límite de " + MAX_RECORDS + " filas.");
    const result = prepareExternalTrainingRecords(rows, {
      datasetId: "tatoeba-cc0", datasetVersion: args.datasetVersion, allowAttribution: false, catalog
    });
    const target = resolve(PRIVATE_ROOT, "tatoeba-cc0", args.datasetVersion);
    if (!within(PRIVATE_ROOT, target)) throw new Error("Ruta privada Tatoeba inválida.");
    await mkdir(target, { recursive: true, mode: 0o700 });
    const rawPath = resolve(target, "sentences_CC0.tsv");
    const preparedPath = resolve(target, "prepared-training.jsonl");
    const reportPath = resolve(target, "preparation-report.json");
    const model = trainCharacterNgramProfiles(result.accepted);
    model.datasets = ["tatoeba-cc0@" + args.datasetVersion];
    model.licenses = ["cc0-1.0"];
    model.trainingOnly = true;
    const modelPath = resolve(target, "character-ngram-profiles.json");
    await writePrivate(rawPath, text);
    await writePrivate(preparedPath, result.accepted.map(item => JSON.stringify(item)).join("\n") + (result.accepted.length ? "\n" : ""));
    await writePrivate(modelPath, JSON.stringify(model, null, 2) + "\n");
    const report = {
      ...result.report,
      downloadUrl: sourceUrl,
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
      if (args.format === "common-voice-tsv") {
        const licenseAttestations = await loadCommonVoiceLicenseManifest(args.licenseManifest, { catalog, datasetVersion: args.datasetVersion, requiredTags: [args.language] });
        rows.push(...parseCommonVoiceValidatedSentencesTsv(content, { language: args.language, datasetVersion: args.datasetVersion, sourceUrl: licenseAttestations.get(args.language).datasetUrl }));
      }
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
  const datasets = [...new Set(prepared.map(item => item.datasetId))];
  if (datasets.length !== 1) throw new Error("Each private profile-training run must contain exactly one approved dataset.");
  const datasetId = datasets[0];
  if (datasetId === "mozilla-common-voice") {
    if (prepared.some(item => item.license !== "cc0-1.0")) throw new Error("Common Voice training requires CC0-1.0 only.");
    assertArea2CommonVoicePreparedRecords(prepared);
  } else if (datasetId === "aya-dataset") {
    assertArea2AyaPreparedRecords(prepared);
  } else if (datasetId === "oasst1-dataset") {
    assertArea2Oasst1PreparedRecords(prepared);
  } else if (datasetId === "heq-dataset") {
    assertArea2HeqPreparedRecords(prepared);
  } else {
    throw new Error("This Area 2 trainer only accepts separately pinned Common Voice, Aya or OASST1 datasets.");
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
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error de adquisición externa.") + "\n");
    process.exitCode = 1;
  });
}
