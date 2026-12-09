#!/usr/bin/env node
/**
 * DATA-30: pinned, private intake of CC0 multilingual literary text.
 * Source text is generation-only training material; this module does not create
 * narrative labels, gold evaluation, regional inferences, or product corpus rows.
 */
import { createHash } from "node:crypto";
import { execFile as execFileCallback } from "node:child_process";
import { appendFile, lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const execFile = promisify(execFileCallback);
const HERE = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(HERE, "../..");
export const DATASET_ID = "multilingual-classics-markdown";
export const DATASET_RELEASE = "v1.0.1";
export const SOURCE_REPOSITORY = "https://github.com/tideswellgroup/multilingual-classics-markdown";
export const SOURCE_COMMIT = "ec33e9cea2480add1627ad1e79435edb92402184";
export const SOURCE_ARCHIVE_URL = "https://codeload.github.com/tideswellgroup/multilingual-classics-markdown/tar.gz/" + SOURCE_COMMIT;
export const EXPECTED_MANIFEST_GIT_BLOB_SHA = "8698dee3058ed68222f46d0b63fc6e089a5a7992";
export const EXPECTED_MANIFEST_BOOK_COUNT = 145;
export const EXPECTED_MANIFEST_LOCALE_COUNT = 66;
export const WITHDRAWN_BOOK_PATHS = Object.freeze([
  "books/ko/Anonymous/춘향가.md"
]);
export const PRIVATE_ROOT = resolve(process.env.DATA30_MULTILINGUAL_CLASSICS_PRIVATE_ROOT || resolve(REPOSITORY_ROOT, "../.data30-multilingual-classics-private"));
export const MAX_ARCHIVE_BYTES = 80 * 1024 * 1024;
export const MAX_SELECTED_TEXT_BYTES = 80 * 1024 * 1024;
export const MIN_TEXT_CODEPOINTS = 64;
const EXPECTED_WORK_LICENSE = "Public domain in the United States";
const EXPECTED_CONTENT_LICENSE = "CC0-1.0";
const SOURCE_QUALITY_FLAG_VALUES = new Set(["noisy", "alpha"]);
const HEX_256 = /^[a-f0-9]{64}$/u;

function invariant(value, message) {
  if (!value) throw new TypeError("DATA-30 multilingual classics: " + message);
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function gitBlobSha1(bytes) {
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}
function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function within(root, candidate) {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}
function safeBookPath(value) {
  if (typeof value !== "string" || !value.startsWith("books/") || !value.endsWith(".md") || value.includes("\\") || value.includes("\0")) return false;
  const parts = value.split("/");
  return parts.length >= 3 && parts.every(part => part && part !== "." && part !== "..");
}
function targetPairs(catalog) {
  invariant(catalog && Array.isArray(catalog.targets), "falta el catálogo exacto de idiomas y variantes.");
  const targets = new Map();
  for (const target of catalog.targets) {
    invariant(target && typeof target.baseLanguage === "string" && typeof target.languageTag === "string",
      "el catálogo contiene un par idioma/variante inválido.");
    const key = target.languageTag.toLowerCase();
    invariant(!targets.has(key), "el catálogo contiene tags exactos duplicados.");
    targets.set(key, { baseLanguage: target.baseLanguage, languageTag: target.languageTag });
  }
  invariant(targets.size === 97, "el catálogo debe declarar exactamente 97 tags objetivo.");
  return targets;
}
function parseYamlScalar(value) {
  const raw = value.trim();
  if (raw.startsWith('"')) {
    try { return JSON.parse(raw); } catch { throw new TypeError("frontmatter contiene un escalar YAML entre comillas dobles inválido."); }
  }
  if (raw.startsWith("'")) {
    if (!raw.endsWith("'") || raw.length < 2) throw new TypeError("frontmatter contiene un escalar YAML entre comillas simples inválido.");
    return raw.slice(1, -1).replace(/''/gu, "'");
  }
  return raw.replace(/\s+#.*$/u, "").trim();
}
function parseFrontmatter(raw, book) {
  invariant(typeof raw === "string" && !raw.startsWith("\uFEFF"), "el Markdown debe ser UTF-8 sin BOM.");
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(raw);
  invariant(match, "falta el bloque YAML de frontmatter en " + book.path + ".");
  const values = Object.create(null);
  for (const line of match[1].split(/\r?\n/u)) {
    const field = /^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/u.exec(line);
    if (!field) continue;
    values[field[1]] = parseYamlScalar(field[2]);
  }
  for (const key of ["title", "author", "language", "source", "source_url", "license"]) {
    invariant(typeof values[key] === "string" && values[key].length > 0, "frontmatter sin " + key + " en " + book.path + ".");
  }
  for (const key of ["title", "author", "language", "source", "source_url", "license"]) {
    invariant(values[key] === String(book[key === "source_url" ? "source_url" : key]),
      "el frontmatter no coincide con manifest.json en " + book.path + " (" + key + ").");
  }
  const body = raw.slice(match[0].length).replace(/^\s*\r?\n/u, "").trim();
  invariant(body.length > 0, "obra sin cuerpo de texto en " + book.path + ".");
  return body;
}
const likelyDirectPersonalData = text =>
  /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/u.test(text) ||
  /(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u.test(text);

export function selectMultilingualClassicsBooks(manifest, catalog) {
  invariant(manifest && manifest.corpus === DATASET_ID && Array.isArray(manifest.books) &&
    Array.isArray(manifest.locales), "manifest.json no identifica el corpus esperado.");
  invariant(manifest.bookCount === EXPECTED_MANIFEST_BOOK_COUNT &&
    manifest.books.length === EXPECTED_MANIFEST_BOOK_COUNT &&
    manifest.localeCount === EXPECTED_MANIFEST_LOCALE_COUNT &&
    manifest.locales.length === EXPECTED_MANIFEST_LOCALE_COUNT,
  "el manifest no coincide con el snapshot v1.0.1 fijado.");
  invariant(new Set(manifest.locales).size === manifest.locales.length, "manifest contiene locales duplicados.");
  const manifestLocales = new Set(manifest.locales);
  const manifestPaths = new Set();
  for (const book of manifest.books) {
    invariant(book && typeof book.locale === "string" && manifestLocales.has(book.locale) &&
      safeBookPath(book.path) && book.path.split("/")[1] === book.locale,
    "manifest contiene un locale o una ruta de obra inconsistente.");
    invariant(!manifestPaths.has(book.path), "manifest contiene rutas de obra duplicadas: " + book.path + ".");
    manifestPaths.add(book.path);
  }
  const targets = targetPairs(catalog);
  const selected = [];
  const excluded = [];
  let targetCandidates = 0;
  for (const book of manifest.books) {
    const locale = typeof book?.locale === "string" ? book.locale : "";
    const target = targets.get(locale.toLowerCase());
    if (!target) continue;
    targetCandidates += 1;
    invariant(book.language === book.locale, "language y locale no coinciden en " + String(book.path) + ".");
    invariant(typeof book.title === "string" && book.title.trim() &&
      typeof book.author === "string" && book.author.trim() &&
      typeof book.source === "string" && book.source.trim() &&
      isHttps(book.source_url), "faltan metadatos de procedencia en " + book.path + ".");
    invariant(Number.isSafeInteger(book.sizeBytes) && book.sizeBytes > 0 &&
      Number.isSafeInteger(book.wordCount) && book.wordCount >= 0 &&
      Number.isSafeInteger(book.yearNumeric), "metadatos numéricos inválidos en " + book.path + ".");
    invariant(typeof book.license === "string", "falta la declaración de licencia por obra en " + book.path + ".");
    if (WITHDRAWN_BOOK_PATHS.includes(book.path)) {
      excluded.push({ path: book.path, reason: "withdrawn-by-upstream-after-v1.0.1" });
      continue;
    }
    if (book.license !== EXPECTED_WORK_LICENSE || book.yearNumeric > 1928) {
      excluded.push({ path: book.path, reason: "work-rights-statement-outside-allowlist" });
      continue;
    }
    if (book.translator) {
      excluded.push({ path: book.path, reason: "translation-layer-needs-separate-rights-verification" });
      continue;
    }
    if (book.text_quality) {
      invariant(SOURCE_QUALITY_FLAG_VALUES.has(book.text_quality),
        "text_quality desconocido en " + book.path + ".");
      excluded.push({ path: book.path, reason: "upstream-quality-flag-" + book.text_quality });
      continue;
    }
    selected.push({ book, target });
  }
  invariant(targetCandidates === 97, "el snapshot debe contener 97 registros de obra que coincidan con tags DATA-30 antes de exclusiones.");
  invariant(selected.length > 0, "no quedan obras admitidas después de aplicar los filtros.");
  return {
    selected,
    excluded,
    targetCandidates,
    withdrawnExcluded: excluded.filter(item => item.reason === "withdrawn-by-upstream-after-v1.0.1").length,
    targetTagCount: new Set(selected.map(item => item.target.languageTag)).size,
    targetBaseLanguageCount: new Set(selected.map(item => item.target.baseLanguage)).size
  };
}

export function prepareMultilingualClassicsRecords(manifest, markdownByPath, catalog, sourceArchiveSha256) {
  invariant(HEX_256.test(sourceArchiveSha256 ?? ""), "falta el SHA-256 del archivo upstream fijado.");
  const selection = selectMultilingualClassicsBooks(manifest, catalog);
  const records = [];
  const excluded = [...selection.excluded];
  const seenTexts = new Set();
  let totalCodePoints = 0;
  let totalTextBytes = 0;
  for (const item of selection.selected) {
    const book = item.book;
    const raw = markdownByPath instanceof Map ? markdownByPath.get(book.path) : markdownByPath?.[book.path];
    invariant(typeof raw === "string", "falta el archivo de texto para " + book.path + ".");
    const rawBytes = Buffer.from(raw, "utf8");
    invariant(rawBytes.length === book.sizeBytes, "sizeBytes no coincide con manifest.json en " + book.path + ".");
    const body = parseFrontmatter(raw, book);
    const bodyCodePoints = Array.from(body.normalize("NFC")).length;
    if (bodyCodePoints < MIN_TEXT_CODEPOINTS) {
      excluded.push({ path: book.path, reason: "body-below-minimum-codepoints" });
      continue;
    }
    if (likelyDirectPersonalData(body)) {
      excluded.push({ path: book.path, reason: "possible-direct-contact-data" });
      continue;
    }
    const textSha256 = sha256(Buffer.from(body, "utf8"));
    const dedupKey = item.target.baseLanguage + "|" + textSha256;
    if (seenTexts.has(dedupKey)) {
      excluded.push({ path: book.path, reason: "duplicate-text-within-source-and-language" });
      continue;
    }
    seenTexts.add(dedupKey);
    const documentId = "mcm-" + sha256(SOURCE_COMMIT + "\n" + book.path).slice(0, 28);
    const row = {
      schemaVersion: "data30-multilingual-classics-training-example/1.0.0",
      datasetId: DATASET_ID,
      datasetVersion: DATASET_RELEASE,
      sourceRepository: SOURCE_REPOSITORY,
      sourceCommit: SOURCE_COMMIT,
      sourceArchiveSha256,
      documentId,
      sourcePath: book.path,
      baseLanguage: item.target.baseLanguage,
      languageTag: item.target.languageTag,
      languageTagWasExplicit: true,
      title: book.title,
      author: book.author,
      sourceEditionYear: book.year,
      sourceName: book.source,
      sourceUrl: book.source_url,
      sourceNote: book.source_note ?? null,
      languageNote: book.language_note ?? null,
      selectionNote: book.selection_note ?? null,
      repositoryContentLicense: EXPECTED_CONTENT_LICENSE,
      sourceWorkLicenseStatement: book.license,
      rightsStatus: "upstream-declared-public-domain-in-us; not-independent-jurisdictional-certification",
      sourceQualityStatus: "upstream-unflagged; not-human-gold",
      sourceFileSha256: sha256(rawBytes),
      textSha256,
      textCodePoints: bodyCodePoints,
      manifestWordCount: book.wordCount,
      origin: "external-corpus",
      textOrigin: "derived-digital-transcription-of-human-authored-public-domain-literature",
      syntheticText: false,
      split: "train",
      purpose: "generative-character-model-training-only",
      trainingOnly: true,
      text: body
    };
    records.push(row);
    totalCodePoints += bodyCodePoints;
    totalTextBytes += Buffer.byteLength(body, "utf8");
  }
  invariant(records.length > 0, "ningún documento superó los filtros de texto, calidad y privacidad.");
  const byBase = Object.create(null);
  const byVariant = Object.create(null);
  for (const row of records) {
    byBase[row.baseLanguage] = (byBase[row.baseLanguage] ?? 0) + 1;
    byVariant[row.languageTag] = (byVariant[row.languageTag] ?? 0) + 1;
  }
  const allTargetTags = [...targetPairs(catalog).values()].map(item => item.languageTag).sort();
  const includedTags = Object.keys(byVariant).sort();
  const report = {
    schemaVersion: "data30-multilingual-classics-preparation-report/1.0.0",
    status: "prepared-train-only-external-text",
    datasetId: DATASET_ID,
    datasetVersion: DATASET_RELEASE,
    sourceRepository: SOURCE_REPOSITORY,
    sourceCommit: SOURCE_COMMIT,
    sourceArchiveSha256,
    sourceManifestBookCount: manifest.bookCount,
    sourceManifestLocaleCount: manifest.localeCount,
    target: { baseLanguageCount: 30, exactVariantCount: 97 },
    matchingWorkRecordsBeforeExclusions: selection.targetCandidates,
    withdrawnWorkRecordsExcluded: selection.withdrawnExcluded,
    sourceQualityFlagsExcluded: excluded.filter(item => item.reason.startsWith("upstream-quality-flag-")).length,
    candidateDocumentsAfterRightsAndQualityGates: selection.selected.length,
    acceptedDocuments: records.length,
    excludedDocuments: excluded.length,
    excludedByReason: Object.fromEntries([...new Set(excluded.map(item => item.reason))].sort().map(reason =>
      [reason, excluded.filter(item => item.reason === reason).length])),
    representedBaseLanguageCount: Object.keys(byBase).length,
    representedBaseLanguages: Object.keys(byBase).sort(),
    representedExactTagCount: includedTags.length,
    representedExactTags: includedTags,
    exactTagsMissingFromThisSource: allTargetTags.filter(tag => !includedTags.includes(tag)),
    documentsByBaseLanguage: byBase,
    documentsByExactTag: byVariant,
    totalTextCodePoints: totalCodePoints,
    totalPreparedTextBytes: totalTextBytes,
    licensing: {
      repositoryContentLicense: EXPECTED_CONTENT_LICENSE,
      sourceWorkLicenseStatement: EXPECTED_WORK_LICENSE,
      rightsStatus: "upstream-declared-public-domain-in-us; not-independent-jurisdictional-certification",
      independentLegalReview: false
    },
    editorialQuality: {
      upstreamQualityFlagsExcluded: true,
      nativeSpeakerGoldReview: false,
      upstreamCaveat: "The source README states that most texts have not been checked by someone who reads the language; these records are not language-quality gold data."
    },
    usage: {
      trainOnly: true,
      generativeCharacterModelOnly: true,
      narrativeLabelsCreated: false,
      evaluationOrCalibrationUse: false,
      productCorpusOrInventoryEffect: false,
      targetVariantInference: false
    },
    privacy: {
      sourceTextIncludedInReport: false,
      individualDocumentIdsIncluded: false,
      sourcePathsIncluded: false,
      perDocumentHashesIncluded: false,
      possibleDirectContactDataScreened: true
    },
    metricCaveat: "The upstream manifest wordCount is whitespace-based and is not meaningful for scriptio continua languages such as Japanese, Chinese and Thai; model coverage is counted from Unicode code points."
  };
  return { records, report };
}

export function validateMultilingualClassicsTrainingRecords(records, report, catalog) {
  invariant(Array.isArray(records) && records.length > 0, "se requieren registros de entrenamiento clásicos.");
  invariant(report && report.schemaVersion === "data30-multilingual-classics-preparation-report/1.0.0" &&
    report.status === "prepared-train-only-external-text" &&
    report.datasetId === DATASET_ID && report.datasetVersion === DATASET_RELEASE &&
    report.sourceCommit === SOURCE_COMMIT && report.acceptedDocuments === records.length &&
    report.licensing?.repositoryContentLicense === EXPECTED_CONTENT_LICENSE &&
    report.licensing?.sourceWorkLicenseStatement === EXPECTED_WORK_LICENSE &&
    report.licensing?.independentLegalReview === false &&
    report.usage?.trainOnly === true && report.usage?.generativeCharacterModelOnly === true &&
    report.usage?.narrativeLabelsCreated === false && report.usage?.evaluationOrCalibrationUse === false &&
    report.privacy?.sourceTextIncludedInReport === false,
  "el recibo no acredita el alcance train-only y de procedencia esperado.");
  invariant(HEX_256.test(report.sourceArchiveSha256 ?? ""), "el recibo no tiene SHA-256 de archivo válido.");
  const targets = targetPairs(catalog);
  const seenIds = new Set();
  for (const row of records) {
    invariant(row && row.schemaVersion === "data30-multilingual-classics-training-example/1.0.0" &&
      row.datasetId === DATASET_ID && row.datasetVersion === DATASET_RELEASE &&
      row.sourceCommit === SOURCE_COMMIT && row.sourceArchiveSha256 === report.sourceArchiveSha256 &&
      row.repositoryContentLicense === EXPECTED_CONTENT_LICENSE &&
      row.sourceWorkLicenseStatement === EXPECTED_WORK_LICENSE &&
      row.rightsStatus === "upstream-declared-public-domain-in-us; not-independent-jurisdictional-certification" &&
      row.origin === "external-corpus" && row.textOrigin === "derived-digital-transcription-of-human-authored-public-domain-literature" &&
      row.syntheticText === false && row.split === "train" &&
      row.purpose === "generative-character-model-training-only" && row.trainingOnly === true &&
      row.languageTagWasExplicit === true && isHttps(row.sourceUrl) &&
      typeof row.documentId === "string" && /^mcm-[a-f0-9]{28}$/u.test(row.documentId) &&
      !seenIds.has(row.documentId) && safeBookPath(row.sourcePath) &&
      typeof row.text === "string" && Array.from(row.text.normalize("NFC")).length >= MIN_TEXT_CODEPOINTS &&
      row.textSha256 === sha256(Buffer.from(row.text, "utf8")) &&
      HEX_256.test(row.sourceFileSha256 ?? "") && !likelyDirectPersonalData(row.text),
    "registro clásico externo inválido, no autorizado o con fuga de partición.");
    seenIds.add(row.documentId);
    const target = targets.get(String(row.languageTag).toLowerCase());
    invariant(target && target.baseLanguage === row.baseLanguage && target.languageTag === row.languageTag,
      "variante no exacta o idioma base incorrecto en el registro clásico.");
  }
  const languages = new Set(records.map(row => row.baseLanguage));
  const tags = new Set(records.map(row => row.languageTag));
  invariant(report.representedBaseLanguageCount === languages.size &&
    report.representedExactTagCount === tags.size &&
    report.representedExactTags.length === tags.size,
  "el recibo no concuerda con la cobertura derivada de registros.");
  return records;
}

async function tarStdout(archivePath, args, { buffer = false, maxBuffer = 128 * 1024 * 1024 } = {}) {
  const options = { encoding: buffer ? "buffer" : "utf8", maxBuffer, windowsHide: true };
  const result = await execFile("tar", args, options);
  return result.stdout;
}
function decodeUtf8(bytes, label) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
}
async function readArchiveMember(archivePath, rootDirectory, relativePath) {
  const member = rootDirectory + "/" + relativePath;
  const bytes = await tarStdout(archivePath, ["-xOzf", archivePath, member], { buffer: true, maxBuffer: MAX_SELECTED_TEXT_BYTES });
  invariant(Buffer.isBuffer(bytes) && bytes.length > 0, "miembro vacío o no legible en el snapshot: " + relativePath + ".");
  return bytes;
}
function parseArchiveRoot(members) {
  invariant(Array.isArray(members) && members.length > 0, "archivo tar vacío.");
  const roots = new Set();
  for (const member of members) {
    const cleaned = member.replace(/\/$/u, "");
    invariant(cleaned && !cleaned.startsWith("/") && !cleaned.includes("\\") &&
      !cleaned.split("/").includes("..") && !cleaned.split("/").includes("."),
    "el archivo tar contiene una ruta insegura.");
    roots.add(cleaned.split("/")[0]);
  }
  invariant(roots.size === 1, "el snapshot debe tener un único directorio raíz.");
  const root = [...roots][0];
  invariant(root === "multilingual-classics-markdown-" + SOURCE_COMMIT,
    "el directorio raíz del archivo no corresponde al commit fijado.");
  return root;
}

export async function acquireMultilingualClassicsTrainingCorpus(options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const catalog = options.catalog ?? await loadArea2SourceCorpusTargetCatalog();
  const privateRoot = resolve(options.privateRoot ?? PRIVATE_ROOT);
  const repositoryRoot = resolve(options.repositoryRoot ?? REPOSITORY_ROOT);
  invariant(!within(repositoryRoot, privateRoot), "el staging privado debe estar fuera del repositorio.");
  await mkdir(privateRoot, { recursive: true, mode: 0o700 });
  const actualPrivateRoot = await realpath(privateRoot);
  invariant(!within(repositoryRoot, actualPrivateRoot), "la ruta privada resuelve dentro del repositorio.");
  const outputDirectory = resolve(actualPrivateRoot, DATASET_ID, SOURCE_COMMIT);
  const scratchDirectory = resolve(actualPrivateRoot, ".multilingual-classics-scratch-" + process.pid);
  invariant(within(actualPrivateRoot, outputDirectory) && within(actualPrivateRoot, scratchDirectory),
    "la ruta de staging sale de su raíz.");
  await mkdir(outputDirectory, { recursive: true, mode: 0o700 });
  await rm(scratchDirectory, { recursive: true, force: true });
  await mkdir(scratchDirectory, { recursive: true, mode: 0o700 });
  const archivePath = resolve(scratchDirectory, "source.tar.gz");
  try {
    const response = await fetchImpl(SOURCE_ARCHIVE_URL, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "DATA-30-multilingual-classics-private-training-intake/1.0",
        "Accept": "application/vnd.github+json,application/octet-stream;q=0.9,*/*;q=0.1"
      },
      signal: AbortSignal.timeout(180000)
    });
    invariant(response && response.ok, "no se pudo descargar el snapshot público fijado (HTTP " + String(response?.status) + ").");
    const archiveBytes = Buffer.from(await response.arrayBuffer());
    invariant(archiveBytes.length > 0 && archiveBytes.length <= MAX_ARCHIVE_BYTES,
      "el archivo fuente está vacío o supera el límite permitido.");
    const sourceArchiveSha256 = sha256(archiveBytes);
    await writeFile(archivePath, archiveBytes, { mode: 0o600, flag: "wx" });
    const listing = await tarStdout(archivePath, ["-tzf", archivePath], { maxBuffer: 16 * 1024 * 1024 });
    const members = String(listing).split(/\r?\n/u).filter(Boolean);
    const rootDirectory = parseArchiveRoot(members);
    const memberSet = new Set(members.map(value => value.replace(/\/$/u, "")));
    for (const member of ["manifest.json", "LICENSE", "LICENSE-CONTENT.md", "README.md"]) {
      invariant(memberSet.has(rootDirectory + "/" + member),
        "el snapshot no contiene " + member + ".");
    }
    const manifestBytes = await readArchiveMember(archivePath, rootDirectory, "manifest.json");
    invariant(gitBlobSha1(manifestBytes) === EXPECTED_MANIFEST_GIT_BLOB_SHA,
      "manifest.json no coincide con el blob SHA fijado de v1.0.1.");
    const manifest = JSON.parse(decodeUtf8(manifestBytes, "manifest.json"));
    const selection = selectMultilingualClassicsBooks(manifest, catalog);
    const licenseBytes = await readArchiveMember(archivePath, rootDirectory, "LICENSE");
    const contentLicenseBytes = await readArchiveMember(archivePath, rootDirectory, "LICENSE-CONTENT.md");
    const readmeBytes = await readArchiveMember(archivePath, rootDirectory, "README.md");
    const licenseText = decodeUtf8(licenseBytes, "LICENSE");
    const contentLicenseText = decodeUtf8(contentLicenseBytes, "LICENSE-CONTENT.md");
    const readmeText = decodeUtf8(readmeBytes, "README.md");
    invariant(licenseText.includes("CC0 1.0 Universal") && contentLicenseText.includes("CC0 1.0 Universal Public Domain Dedication") &&
      contentLicenseText.includes("The dedication cannot reach rights this repository does not hold"),
    "el snapshot no acredita la dedicación CC0 del contenido.");
    invariant(readmeText.includes("Most texts haven't been checked in this corpus by someone who reads the language."),
      "el aviso de revisión lingüística del proveedor cambió; se requiere nueva revisión de admisión.");
    const selectedByPath = new Map(selection.selected.map(item => [item.book.path, item]));
    const selectedPaths = new Set(selectedByPath.keys());
    const archiveSelectedPaths = members
      .map(value => value.replace(/\/$/u, ""))
      .filter(member => member.startsWith(rootDirectory + "/"))
      .map(member => member.slice(rootDirectory.length + 1))
      .filter(path => selectedPaths.has(path));
    invariant(archiveSelectedPaths.length === selectedPaths.size &&
      new Set(archiveSelectedPaths).size === selectedPaths.size,
    "el archivo no contiene exactamente una entrada para cada obra admitida.");
    const expectedBytes = selection.selected.reduce((total, item) => total + item.book.sizeBytes, 0);
    invariant(expectedBytes > 0 && expectedBytes <= MAX_SELECTED_TEXT_BYTES,
      "el contenido seleccionado supera el límite de staging.");
    const booksBytes = await tarStdout(
      archivePath,
      ["-xOzf", archivePath, ...archiveSelectedPaths.map(path => rootDirectory + "/" + path)],
      { buffer: true, maxBuffer: MAX_SELECTED_TEXT_BYTES }
    );
    invariant(Buffer.isBuffer(booksBytes) && booksBytes.length === expectedBytes,
      "el contenido extraído no coincide con los tamaños de manifest.json.");
    const markdownByPath = new Map();
    let offset = 0;
    for (const path of archiveSelectedPaths) {
      const item = selectedByPath.get(path);
      const size = item.book.sizeBytes;
      const fileBytes = booksBytes.subarray(offset, offset + size);
      invariant(fileBytes.length === size, "tamaño truncado en " + path + ".");
      markdownByPath.set(path, decodeUtf8(fileBytes, path));
      offset += size;
    }
    invariant(offset === booksBytes.length, "quedaron bytes sin asignar tras extraer las obras.");
    const prepared = prepareMultilingualClassicsRecords(manifest, markdownByPath, catalog, sourceArchiveSha256);
    const preparedPath = resolve(outputDirectory, "prepared-training.jsonl");
    const reportPath = resolve(outputDirectory, "preparation-report.json");
    const jsonl = prepared.records.map(record => JSON.stringify(record)).join("\n") + "\n";
    await writeFile(preparedPath, jsonl, { encoding: "utf8", mode: 0o600 });
    await writeFile(reportPath, JSON.stringify(prepared.report, null, 2) + "\n", { encoding: "utf8", mode: 0o600 });
    const output = {
      prepared_path: preparedPath,
      report_path: reportPath
    };
    if (process.env.GITHUB_OUTPUT) {
      await appendFile(process.env.GITHUB_OUTPUT,
        "prepared_path=" + preparedPath + "\nreport_path=" + reportPath + "\n",
        { encoding: "utf8", mode: 0o600 });
    }
    return {
      ...output,
      status: prepared.report.status,
      acceptedDocuments: prepared.records.length,
      representedBaseLanguageCount: prepared.report.representedBaseLanguageCount,
      representedExactTagCount: prepared.report.representedExactTagCount,
      excludedByReason: prepared.report.excludedByReason,
      sourceArchiveSha256
    };
  } finally {
    await rm(scratchDirectory, { recursive: true, force: true });
  }
}

async function main() {
  const result = await acquireMultilingualClassicsTrainingCorpus();
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
