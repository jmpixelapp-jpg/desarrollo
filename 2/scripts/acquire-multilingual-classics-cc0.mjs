#!/usr/bin/env node
/**
 * DATA-30: acquire pinned CC0-corpus works only after a conservative
 * per-author Brazil public-domain screen and exact source/locale validation.
 * Raw text and prepared train rows stay in private staging.
 */
import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, mkdtemp, readFile, realpath, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../..");
const REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
export const SOURCE_ID = "multilingual-classics-markdown";
export const SOURCE_COMMIT = "9b46e42725b2a7409d057eed93498682a3801099";
export const SOURCE_COLLECTION_LICENSE = "CC0-1.0";
export const SOURCE_WORK_LICENSE = "Public domain in the United States";
export const MANIFEST_BLOB_SHA1 = "0b9990527dbcce9a55ca2a84542506c7fc6aece5";
export const STATIC_BLOB_PINS = Object.freeze({
  "LICENSE-CONTENT.md": "cefc7453da8b50fa89b0cd82074373aa694f5f64",
  "CITATION.cff": "aa05c1b8e65c9e4238bc1e7eca924c3cc848206d",
  "FRONTMATTER.md": "5794dd9d718bf05fbbb8530424e1c5d25f60d7cd",
  "QUALITY.md": "1d24f134107cfd3c9ac00fcd85b61e584ba549c5"
});
export const RIGHTS_MANIFEST_PATH = join(ROOT, "2/data/external-training-sources/multilingual-classics-brazil-rights-v1.json");
export const TARGET_REGISTRY_PATH = join(ROOT, "2/data/source-corpus-intake/target-registry.json");
export const ATTRIBUTION = "Powell, Simon. multilingual-classics-markdown, version 1.0.1, release 2026-10-06. Collection contribution CC0 1.0; each underlying work admitted only after separate Brazil public-domain screening.";

function invariant(condition, message) {
  if (!condition) throw new Error("Multilingual classics intake: " + message);
}

export function gitBlobSha1(value) {
  const bytes = value instanceof Uint8Array ? value : new TextEncoder().encode(String(value));
  const header = new TextEncoder().encode("blob " + bytes.byteLength + "\0");
  const payload = new Uint8Array(header.byteLength + bytes.byteLength);
  payload.set(header);
  payload.set(bytes, header.byteLength);
  return createHash("sha1").update(payload).digest("hex");
}

function decodeUtf8(bytes, label) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
}

export function parseBookFrontmatter(source) {
  invariant(typeof source === "string" && source.startsWith("---\n"), "frontmatter YAML ausente.");
  const separator = source.indexOf("\n---", 4);
  invariant(separator >= 0, "frontmatter YAML incompleto.");
  const header = source.slice(4, separator);
  const values = {};
  for (const line of header.split(/\r?\n/u)) {
    if (!line.trim() || /^\s/u.test(line) || line.trimStart().startsWith("#")) continue;
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/u);
    if (!match) continue;
    let value = match[2].trim();
    if (value.startsWith('"')) {
      try { value = JSON.parse(value); }
      catch { throw new Error("valor YAML entre comillas dobles inválido: " + match[1]); }
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1).replace(/''/gu, "'");
    } else {
      value = value.replace(/\s+#.*$/u, "").trim();
    }
    values[match[1]] = value;
  }
  const bodyStart = separator + 4;
  const body = source.slice(bodyStart).replace(/^\s*\n/u, "");
  return { frontmatter: values, body };
}

const SCRIPT_PATTERNS = Object.freeze({
  bn: /\p{Script=Bengali}/gu,
  el: /\p{Script=Greek}/gu,
  en: /\p{Script=Latin}/gu,
  he: /\p{Script=Hebrew}/gu,
  hi: /\p{Script=Devanagari}/gu,
  ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu,
  no: /\p{Script=Latin}/gu,
  pt: /\p{Script=Latin}/gu
});

export function validateClassicsBook(book, rightsByAuthor, targetTags, options = {}) {
  const currentYear = options.currentYear ?? 2026;
  const reasons = [];
  if (!book || typeof book !== "object") return { eligible: false, reason: "invalid-manifest-row" };
  if (typeof book.path !== "string" || !/^books\/[A-Za-z0-9-]+\//u.test(book.path) ||
      !book.path.endsWith(".md") || book.path.includes("..") || book.path.includes("\\")) {
    reasons.push("unsafe-book-path");
  }
  if (!targetTags?.has(book.locale)) reasons.push("locale-not-an-exact-target-tag");
  if (book.license !== SOURCE_WORK_LICENSE) reasons.push("underlying-work-not-declared-us-public-domain");
  if (Object.hasOwn(book, "text_quality")) reasons.push("source-text-quality-flagged");
  if (book.translator) reasons.push("translator-rights-not-screened");
  if (book.sacred_text) reasons.push("sacred-text-exception-not-admitted");
  if (!Number.isSafeInteger(book.yearNumeric) || book.yearNumeric < 1800 || book.yearNumeric > 1928) {
    reasons.push("cited-edition-year-outside-1800-1928");
  }
  if (typeof book.author !== "string" || !book.author.trim()) reasons.push("author-not-identified");
  const rights = rightsByAuthor?.get(book.author);
  if (!rights) reasons.push("author-not-in-per-work-rights-manifest");
  else {
    if (!Number.isInteger(rights.deathYear)) reasons.push("author-death-year-unverified");
    else if (rights.deathYear + 71 > currentYear) reasons.push("brazilian-copyright-term-not-expired");
    if (typeof rights.evidenceUrl !== "string" || !rights.evidenceUrl.startsWith("https://")) {
      reasons.push("author-death-evidence-not-https");
    }
  }
  // Exclude transcriptions that disclose a potentially separate modern editorial
  // or spelling-normalization layer rather than the cited pre-1929 edition.
  const notes = String(book.source_note ?? "") + " " + String(book.year_note ?? "");
  if (/modern[- ]spelling|twentieth[- ]century scholarly edition|editorial layer may subsist|post[- ]1928 revised edition/iu.test(notes)) {
    reasons.push("possible-modern-editorial-layer");
  }
  return reasons.length ? { eligible: false, reason: reasons[0], reasons, rights } :
    { eligible: true, rights, publicDomainStartYear: rights.deathYear + 71 };
}

function validateCollectionLicense(manifest, licenseContent, citation) {
  invariant(manifest && Array.isArray(manifest.books) && manifest.books.length > 0,
    "manifest de obras vacío o inválido.");
  invariant(citation.includes("license: CC0-1.0") && citation.includes("version: 1.0.1"),
    "CITATION.cff no coincide con la licencia/version fijadas.");
  invariant(/CC0 1\.0 Universal Public Domain Dedication/u.test(licenseContent) &&
    /The dedication cannot reach rights this repository does not hold/u.test(licenseContent) &&
    /Public domain in the United States/u.test(licenseContent),
    "LICENSE-CONTENT.md no confirma CC0 de colección y separación de derechos subyacentes.");
  return true;
}

async function fetchBytes(url, allowedHost) {
  const response = await fetch(url, {
    redirect: "follow",
    headers: { "User-Agent": "DATA-30-multilingual-classics-train-intake/1.0" },
    signal: AbortSignal.timeout(120_000)
  });
  invariant(response.ok, "descarga HTTPS falló: HTTP " + response.status + " para " + url);
  const finalUrl = new URL(response.url || url);
  invariant(finalUrl.protocol === "https:" && finalUrl.hostname === allowedHost &&
    !finalUrl.username && !finalUrl.password,
    "redirección a host no admitido: " + finalUrl.hostname);
  return new Uint8Array(await response.arrayBuffer());
}

function rawGitHubUrl(path) {
  return "https://raw.githubusercontent.com/" + REPOSITORY + "/" +
    SOURCE_COMMIT + "/" + path.split("/").map(encodeURIComponent).join("/");
}

function hashText(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function isOutsideRepositoryRoot(repositoryRoot, outputRoot) {
  const relativePath = relative(resolve(repositoryRoot), resolve(outputRoot));
  return relativePath === ".." || relativePath.startsWith(".." + sep) || isAbsolute(relativePath);
}

function languageScriptCoverage(text, baseLanguage) {
  const pattern = SCRIPT_PATTERNS[baseLanguage];
  if (!pattern) return { valid: false, ratio: 0, matchingCodePoints: 0 };
  const points = Array.from(text);
  const matchingCodePoints = (text.match(pattern) ?? []).length;
  return {
    valid: matchingCodePoints >= 100 && matchingCodePoints / Math.max(1, points.length) >= 0.15,
    ratio: matchingCodePoints / Math.max(1, points.length),
    matchingCodePoints
  };
}

export function prepareClassicsDocument(book, rawText, rights, baseLanguage) {
  const { frontmatter, body } = parseBookFrontmatter(rawText);
  for (const key of ["title", "author", "language", "year", "source_url", "license"]) {
    const expected = key === "language" ? book.locale : book[key];
    invariant(String(frontmatter[key] ?? "") === String(expected ?? ""),
      "frontmatter y manifest difieren en " + key + " para " + book.path);
  }
  invariant(typeof body === "string" && body.length > 0, "el texto del libro está vacío: " + book.path);
  const text = body.replace(/\r\n?/gu, "\n").normalize("NFC");
  invariant(!text.includes("\u0000") && !text.includes("\uFFFD"),
    "texto con NUL o replacement character: " + book.path);
  const codePoints = Array.from(text).length;
  invariant(codePoints >= 500, "texto inferior a 500 code points: " + book.path);
  const script = languageScriptCoverage(text, baseLanguage);
  invariant(script.valid, "el texto no supera la cobertura mínima de escritura del locale: " + book.locale);
  const sourceUrl = new URL(String(book.source_url));
  invariant(sourceUrl.protocol === "https:" && sourceUrl.hostname && !sourceUrl.username && !sourceUrl.password,
    "source_url no es HTTPS verificable: " + book.path);
  const documentId = hashText(SOURCE_ID + "|" + book.path);
  const textSha256 = hashText(text);
  return {
    schemaVersion: "1.0.0",
    datasetId: SOURCE_ID,
    sourceId: SOURCE_ID,
    datasetVersion: SOURCE_COMMIT,
    sourceManifestGitBlobSha1: MANIFEST_BLOB_SHA1,
    collectionLicense: SOURCE_COLLECTION_LICENSE,
    license: "PUBLIC-DOMAIN-BR",
    underlyingWorkLicense: "Public domain in Brazil by per-author term screen",
    attribution: ATTRIBUTION,
    author: book.author,
    authorDeathYear: rights.deathYear,
    authorRightsEvidenceUrl: rights.evidenceUrl,
    publicationYear: book.yearNumeric,
    title: book.title,
    sourceUrl: book.source_url,
    sourcePath: book.path,
    sourceNote: book.source_note ?? "",
    editionNote: book.year_note ?? "",
    sourceGitBlobSha1: null,
    textSha256,
    documentId,
    language: baseLanguage,
    variant: book.locale,
    split: "train",
    sampleLimit: 24,
    codePoints,
    sourceWordCount: book.wordCount ?? null,
    scriptCoverage: script.ratio,
    humanReviewed: false,
    nativeSpeakerVerified: false,
    text
  };
}

export async function acquireMultilingualClassicsCorpus(options = {}) {
  const targetRegistryPath = options.targetRegistryPath ?? TARGET_REGISTRY_PATH;
  const rightsPath = options.rightsPath ?? RIGHTS_MANIFEST_PATH;
  const outputRoot = resolve(options.outputRoot ??
    process.env.DATA30_CLASSICS_PRIVATE_ROOT ??
    join(tmpdir(), "data30-multilingual-classics-private"));
  invariant(isOutsideRepositoryRoot(ROOT, outputRoot),
    "el staging privado no puede quedar dentro del árbol del repositorio.");
  const existingOutput = await lstat(outputRoot).catch(error =>
    error?.code === "ENOENT" ? null : Promise.reject(error));
  invariant(!existingOutput || (!existingOutput.isSymbolicLink() && existingOutput.isDirectory()),
    "la raíz de staging existe pero no es un directorio privado regular.");
  if (!existingOutput) await mkdir(outputRoot, { recursive: true, mode: 0o700 });
  const resolvedOutputRoot = await realpath(outputRoot);
  invariant(isOutsideRepositoryRoot(ROOT, resolvedOutputRoot),
    "el staging resuelve mediante una ruta dentro del repositorio.");
  await chmod(resolvedOutputRoot, 0o700);
  const targetRegistry = JSON.parse(await readFile(targetRegistryPath, "utf8"));
  const rightsManifest = JSON.parse(await readFile(rightsPath, "utf8"));
  invariant(targetRegistry.requiredLanguageCount === 30 && targetRegistry.requiredVariantCount === 97,
    "target registry no mantiene catálogo 30/97.");
  invariant(rightsManifest.datasetId === SOURCE_ID &&
    rightsManifest.sourceCommit === SOURCE_COMMIT &&
    rightsManifest.collectionLicense === SOURCE_COLLECTION_LICENSE &&
    rightsManifest.underlyingWorkRule?.jurisdiction === "BR" &&
    rightsManifest.underlyingWorkRule?.statute === "Lei 9.610/1998" &&
    rightsManifest.underlyingWorkRule?.article === 41,
    "manifiesto de derechos por autor no coincide con la fuente/política fijadas.");
  const rightsByAuthor = new Map(rightsManifest.authors.map(item => [item.author, item]));
  const targetTags = new Set(targetRegistry.languages.flatMap(item => item.targetVariantTags));
  const baseLanguageByTag = new Map(targetRegistry.languages.flatMap(item =>
    item.targetVariantTags.map(tag => [tag, item.baseLanguage])));
  const apiHeaders = { Accept: "application/vnd.github+json", "User-Agent": "DATA-30-multilingual-classics-train-intake/1.0" };
  const commitResponse = await fetch("https://api.github.com/repos/" + REPOSITORY + "/git/commits/" + SOURCE_COMMIT, {
    headers: apiHeaders, signal: AbortSignal.timeout(60_000)
  });
  invariant(commitResponse.ok, "no se pudo verificar el commit upstream fijado.");
  const commit = await commitResponse.json();
  invariant(commit.sha === SOURCE_COMMIT, "el SHA del commit upstream cambió.");
  const treeResponse = await fetch("https://api.github.com/repos/" + REPOSITORY +
    "/git/trees/" + commit.tree.sha + "?recursive=1", {
    headers: apiHeaders, signal: AbortSignal.timeout(60_000)
  });
  invariant(treeResponse.ok, "no se pudo verificar el Git tree upstream.");
  const tree = await treeResponse.json();
  invariant(tree.truncated === false && tree.sha === commit.tree.sha,
    "el inventario del Git tree upstream está truncado o no coincide.");
  const treeEntries = new Map((tree.tree ?? []).filter(item => item.type === "blob")
    .map(item => [item.path, item]));
  const staticFiles = new Map();
  for (const [path, expectedSha] of Object.entries({
    "manifest.json": MANIFEST_BLOB_SHA1, ...STATIC_BLOB_PINS
  })) {
    const entry = treeEntries.get(path);
    invariant(entry && entry.sha === expectedSha, "pin Git blob no coincide para " + path);
    const bytes = await fetchBytes(rawGitHubUrl(path), "raw.githubusercontent.com");
    invariant(gitBlobSha1(bytes) === expectedSha, "SHA-1 Git del archivo documental no coincide: " + path);
    staticFiles.set(path, decodeUtf8(bytes, path));
  }
  const manifest = JSON.parse(staticFiles.get("manifest.json"));
  validateCollectionLicense(manifest, staticFiles.get("LICENSE-CONTENT.md"), staticFiles.get("CITATION.cff"));
  invariant(manifest.books.length === 144, "el conteo del manifest ya no coincide con la versión fijada.");

  const counters = {
    manifestBooks: manifest.books.length,
    eligibleByLocale: {},
    rejectedByReason: {},
    acceptedDocuments: 0,
    acceptedCodePoints: 0,
    acceptedWords: 0,
    sourceBlobBytes: 0,
    exactLocales: [],
    baseLanguages: []
  };
  const prepared = [];
  const seenTextHashes = new Set();
  for (const book of manifest.books) {
    const admission = validateClassicsBook(book, rightsByAuthor, targetTags, { currentYear: rightsManifest.underlyingWorkRule.cutoffYear });
    if (!admission.eligible) {
      counters.rejectedByReason[admission.reason] = (counters.rejectedByReason[admission.reason] ?? 0) + 1;
      continue;
    }
    const treeEntry = treeEntries.get(book.path);
    invariant(treeEntry && treeEntry.type === "blob" && treeEntry.sha &&
      Number.isSafeInteger(treeEntry.size) && treeEntry.size > 0,
      "el libro no coincide con el Git tree fijado: " + book.path);
    const bytes = await fetchBytes(rawGitHubUrl(book.path), "raw.githubusercontent.com");
    counters.sourceBlobBytes += bytes.byteLength;
    invariant(gitBlobSha1(bytes) === treeEntry.sha,
      "SHA-1 Git del texto fuente no coincide: " + book.path);
    const rawText = decodeUtf8(bytes, book.path);
    const baseLanguage = baseLanguageByTag.get(book.locale);
    invariant(baseLanguage, "el tag exacto dejó de tener idioma base: " + book.locale);
    let document;
    try { document = prepareClassicsDocument(book, rawText, admission.rights, baseLanguage); }
    catch (error) {
      counters.rejectedByReason["document-validation-failed"] =
        (counters.rejectedByReason["document-validation-failed"] ?? 0) + 1;
      continue;
    }
    document.sourceGitBlobSha1 = treeEntry.sha;
    if (seenTextHashes.has(document.textSha256)) {
      counters.rejectedByReason["duplicate-text-hash"] =
        (counters.rejectedByReason["duplicate-text-hash"] ?? 0) + 1;
      continue;
    }
    seenTextHashes.add(document.textSha256);
    prepared.push(document);
    counters.acceptedDocuments += 1;
    counters.acceptedCodePoints += document.codePoints;
    counters.acceptedWords += Number.isSafeInteger(book.wordCount) ? book.wordCount : 0;
    counters.eligibleByLocale[book.locale] = (counters.eligibleByLocale[book.locale] ?? 0) + 1;
  }
  invariant(prepared.length >= 12, "menos de 12 obras superaron todos los controles; no se admite una fuente de volumen insuficiente.");
  counters.exactLocales = Object.keys(counters.eligibleByLocale).sort();
  counters.baseLanguages = [...new Set(prepared.map(item => item.language))].sort();
  const staging = join(resolvedOutputRoot, "multilingual-classics-cc0");
  await mkdir(staging, { recursive: true, mode: 0o700 });
  const preparedTrainingPath = join(staging, "prepared-training.jsonl");
  const reportPath = join(staging, "acquisition-report.json");
  await writeFile(preparedTrainingPath,
    prepared.map(item => JSON.stringify(item)).join("\n") + "\n",
    { encoding: "utf8", mode: 0o600 });
  const report = {
    status: "pinned-cc0-collection-acquired-private-train-only-documents",
    datasetId: SOURCE_ID,
    datasetVersion: SOURCE_COMMIT,
    collectionLicense: SOURCE_COLLECTION_LICENSE,
    underlyingWorkLicense: "Public domain in Brazil by per-author/edition screening",
    rightsJurisdiction: "BR",
    rightsPolicy: "Lei 9.610/1998 Art. 41; 70 years from January 1 after author death; named single author and source edition 1800-1928",
    attribution: ATTRIBUTION,
    manifestGitBlobSha1: MANIFEST_BLOB_SHA1,
    documentationGitBlobSha1: STATIC_BLOB_PINS,
    trainingOnly: true,
    data30InventoryEffect: "none",
    productRuntimeIntake: false,
    sourceTextIncludedInReport: false,
    sourceUrlsIncludedInReport: false,
    perDocumentHashesIncludedInReport: false,
    authorRightsEvidenceCount: prepared.length,
    coverage: {
      exactLocaleCount: counters.exactLocales.length,
      exactLocales: counters.exactLocales,
      baseLanguageCount: counters.baseLanguages.length,
      baseLanguages: counters.baseLanguages,
      documentsByLocale: counters.eligibleByLocale
    },
    totals: {
      manifestBooks: counters.manifestBooks,
      acceptedDocuments: counters.acceptedDocuments,
      acceptedCodePoints: counters.acceptedCodePoints,
      acceptedWordsBySourceManifest: counters.acceptedWords,
      sourceBlobBytesVerified: counters.sourceBlobBytes
    },
    rejectedByReason: counters.rejectedByReason,
    trainingPerformed: false
  };
  await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", {
    encoding: "utf8", mode: 0o600
  });
  return { report, preparedTrainingPath, reportPath };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  acquireMultilingualClassicsCorpus().then(result => {
    process.stdout.write(JSON.stringify({ report: result.report, preparedTrainingPath: result.preparedTrainingPath }, null, 2) + "\n");
  }).catch(error => {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  });
}
