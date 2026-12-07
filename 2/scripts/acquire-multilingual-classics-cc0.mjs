#!/usr/bin/env node
/**
 * Download a pinned, CC0-dedicated corpus contribution containing per-book
 * public-domain works. Only exact project BCP-47 tags are admitted.
 * Output is an acquisition artifact, not a training dataset.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const SOURCE_REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
export const SOURCE_COMMIT = "9b46e42725b2a7409d057eed93498682a3801099";
export const SOURCE_CONTENT_LICENSE = "CC0-1.0";
export const REQUIRED_BOOK_LICENSE = "Public domain in the United States";
export const SOURCE_ROOT = "https://raw.githubusercontent.com/" + SOURCE_REPOSITORY + "/" + SOURCE_COMMIT;
const CONCURRENCY = 4;
const MAX_ATTEMPTS = 4;
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const normalize = value => String(value ?? "").normalize("NFC");

function decodeYamlScalar(value) {
  const scalar = value.trim();
  if (scalar.startsWith('"') && scalar.endsWith('"')) {
    try { return JSON.parse(scalar); } catch { return scalar.slice(1, -1).replace(/\\"/gu, '"').replace(/\\\\/gu, "\\"); }
  }
  if (scalar.startsWith("'") && scalar.endsWith("'")) return scalar.slice(1, -1).replace(/''/gu, "'");
  if (scalar === "" || scalar === "null" || scalar === "~") return "";
  return scalar;
}
export function parseBookFrontmatter(markdown) {
  if (typeof markdown !== "string") throw new TypeError("El documento debe ser texto UTF-8.");
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(markdown);
  if (!match) throw new Error("Falta frontmatter YAML delimitado por ---.");
  const fields = {};
  for (const line of match[1].split(/\r?\n/u)) {
    const field = /^([A-Za-z][A-Za-z0-9_-]*):(?:[ \t]*(.*))?$/u.exec(line);
    if (!field) continue;
    fields[field[1]] = decodeYamlScalar(field[2] ?? "");
  }
  return { fields, body: markdown.slice(match[0].length) };
}
function getActiveQualityEntries(qualityText) {
  const marker = "## Open flags";
  const endMarker = "### Minor known issues";
  const start = qualityText.indexOf(marker);
  if (start < 0) throw new Error("QUALITY.md no contiene la sección Open flags.");
  const end = qualityText.indexOf(endMarker, start);
  if (end < 0) throw new Error("QUALITY.md no delimita Minor known issues.");
  return qualityText.slice(start + marker.length, end)
    .split(/(?=^### )/gmu)
    .filter(section => section.startsWith("### "));
}
function hasActiveQualityFlag(book, qualityEntries) {
  const titleCore = normalize(book.title).split(":")[0].trim();
  return qualityEntries.some(entry => {
    const header = entry.split(/\r?\n/u, 1)[0];
    const localePrefix = "### " + book.locale;
    if (!(header.startsWith(localePrefix + ":") || header.startsWith(localePrefix + " ") || header.startsWith(localePrefix + " /"))) return false;
    if (/^\s*-\s*Resolved\b/mu.test(entry)) return false;
    return entry.includes(normalize(book.title)) || (titleCore.length >= 4 && header.includes(titleCore));
  });
}
function isSafeSourcePath(path) {
  return typeof path === "string" && path.startsWith("books/") &&
    !path.startsWith("/") && !path.split("/").some(part => part === ".." || part === "." || part === "");
}
export function selectEligibleBooks(books, exactProjectTags, qualityText) {
  if (!Array.isArray(books) || !(exactProjectTags instanceof Set)) throw new TypeError("Manifest o tags del proyecto inválidos.");
  const qualityEntries = getActiveQualityEntries(qualityText);
  return books.filter(book =>
    isSafeSourcePath(book.path) &&
    exactProjectTags.has(book.locale) &&
    book.license === REQUIRED_BOOK_LICENSE &&
    !book.text_quality &&
    !book.sacred_text &&
    !hasActiveQualityFlag(book, qualityEntries) &&
    Number.isInteger(book.sizeBytes) && book.sizeBytes > 0 &&
    Number.isInteger(book.wordCount) && book.wordCount > 0 &&
    typeof book.title === "string" && typeof book.author === "string" &&
    typeof book.source === "string" &&
    typeof book.source_url === "string" && book.source_url.startsWith("https://")
  ).sort((a, b) => a.locale.localeCompare(b.locale, "und") || a.path.localeCompare(b.path, "und"));
}
export function validateBookContent(book, markdown) {
  const { fields, body } = parseBookFrontmatter(markdown);
  const required = ["title", "author", "language", "year", "source", "source_url", "license"];
  for (const key of required) {
    if (!(key in fields) || fields[key] === "") throw new Error("Frontmatter sin campo obligatorio " + key + ": " + book.path);
  }
  const checks = [
    ["title", book.title], ["author", book.author], ["language", book.locale],
    ["year", book.year], ["source", book.source], ["source_url", book.source_url],
    ["license", book.license]
  ];
  for (const [field, expected] of checks) {
    if (normalize(fields[field]) !== normalize(expected)) {
      throw new Error("Frontmatter/manifiesto no coincide en " + field + ": " + book.path);
    }
  }
  if (fields.text_quality || fields.sacred_text) throw new Error("No se admiten textos con flags de calidad o sacred-text: " + book.path);
  if (!body.trim()) throw new Error("El cuerpo del libro está vacío: " + book.path);
  return { fields, body };
}
async function fetchBytes(url, label) {
  let lastError;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let response;
    try {
      response = await fetch(url, { headers: { "user-agent": "DATA-30-public-domain-corpus-intake/1.0" } });
    } catch (error) {
      lastError = error;
      if (attempt === MAX_ATTEMPTS - 1) break;
      await new Promise(resolveDelay => setTimeout(resolveDelay, 750 * (attempt + 1)));
      continue;
    }
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    const error = new Error(label + " devolvió HTTP " + response.status);
    if (![429, 500, 502, 503, 504].includes(response.status) || attempt === MAX_ATTEMPTS - 1) throw error;
    lastError = error;
    await new Promise(resolveDelay => setTimeout(resolveDelay, 750 * (attempt + 1)));
  }
  throw lastError ?? new Error("No se pudo descargar " + label);
}
function safeStorageName(book) {
  const suffix = sha256(Buffer.from(book.path, "utf8")).slice(0, 16);
  return "books/" + book.locale + "/" + suffix + ".md";
}
async function fetchBook(book) {
  const encodedPath = book.path.split("/").map(encodeURIComponent).join("/");
  const bytes = await fetchBytes(SOURCE_ROOT + "/" + encodedPath, book.path);
  if (bytes.length !== book.sizeBytes) throw new Error("Tamaño fuente/manifiesto no coincide: " + book.path + " (" + bytes.length + " != " + book.sizeBytes + ")");
  const content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  validateBookContent(book, content);
  return {
    book, content, sourceBytes: bytes.length,
    contentSha256: sha256(bytes), storagePath: safeStorageName(book)
  };
}
async function runPool(items, worker, concurrency = CONCURRENCY) {
  const results = new Array(items.length);
  let cursor = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const index = cursor++;
      if (index >= items.length) return;
      results[index] = await worker(items[index]);
    }
  }));
  return results;
}
export async function acquireMultilingualClassics(outputDirectory, options = {}) {
  const root = resolve(outputDirectory);
  const workingDirectory = resolve(options.workingDirectory ?? process.cwd());
  if (root === resolve("/") || root === workingDirectory || root.startsWith(workingDirectory + "/")) {
    throw new Error("El destino debe estar fuera del checkout, en staging temporal/privado.");
  }
  const registryPath = resolve(options.targetRegistryPath ?? "data/source-corpus-intake/target-registry.json");
  const [manifestBytes, qualityBytes, contentLicenseBytes, registryBytes] = await Promise.all([
    fetchBytes(SOURCE_ROOT + "/manifest.json", "manifest.json"),
    fetchBytes(SOURCE_ROOT + "/QUALITY.md", "QUALITY.md"),
    fetchBytes(SOURCE_ROOT + "/LICENSE-CONTENT.md", "LICENSE-CONTENT.md"),
    readFile(registryPath)
  ]);
  const manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes));
  const qualityText = new TextDecoder("utf-8", { fatal: true }).decode(qualityBytes);
  const contentLicense = new TextDecoder("utf-8", { fatal: true }).decode(contentLicenseBytes);
  const registry = JSON.parse(registryBytes.toString("utf8"));
  if (manifest.bookCount !== 144 || manifest.localeCount !== 66 || manifest.books.length !== 144) {
    throw new Error("La revisión fijada del corpus no coincide con el inventario esperado 144/66.");
  }
  if (!/CC0 1\.0 Universal Public Domain Dedication/u.test(contentLicense)) {
    throw new Error("No se pudo verificar la dedicación CC0 del contenido del corpus.");
  }
  if (registry.requiredLanguageCount !== 30 || registry.requiredVariantCount !== 97 || !Array.isArray(registry.languages)) {
    throw new Error("El contrato DATA-30 no declara 30 idiomas y 97 variantes.");
  }
  const exactProjectTags = new Set(registry.languages.flatMap(language => language.targetVariantTags));
  if (exactProjectTags.size !== registry.requiredVariantCount) throw new Error("El catálogo de tags DATA-30 debe contener 97 tags exactos únicos.");
  const eligible = selectEligibleBooks(manifest.books, exactProjectTags, qualityText);
  if (!eligible.length) throw new Error("Ningún libro supera las puertas de derechos, locale exacto y calidad.");
  const downloaded = await runPool(eligible, fetchBook);
  const duplicateHashes = new Set();
  for (const item of downloaded) {
    if (duplicateHashes.has(item.contentSha256)) throw new Error("El corpus contiene documentos binariamente duplicados: " + item.book.path);
    duplicateHashes.add(item.contentSha256);
  }
  const byLocale = {};
  for (const item of downloaded) {
    const locale = item.book.locale;
    byLocale[locale] ??= { books: 0, sourceWords: 0, sourceBytes: 0 };
    byLocale[locale].books++;
    byLocale[locale].sourceWords += item.book.wordCount;
    byLocale[locale].sourceBytes += item.sourceBytes;
  }
  const locales = Object.keys(byLocale).sort();
  const baseLanguages = [...new Set(locales.map(locale => locale.split("-")[0]))].sort();
  const totalWords = downloaded.reduce((sum, item) => sum + item.book.wordCount, 0);
  const totalBytes = downloaded.reduce((sum, item) => sum + item.sourceBytes, 0);
  await mkdir(root, { recursive: true, mode: 0o700 });
  await mkdir(resolve(root, "books"), { recursive: true, mode: 0o700 });
  const documentRows = [];
  for (const item of downloaded) {
    const destination = resolve(root, item.storagePath);
    const relativePath = destination.slice(root.length + 1);
    if (!relativePath.startsWith("books/") || relativePath.includes("..")) throw new Error("Ruta de salida no segura.");
    await mkdir(dirname(destination), { recursive: true, mode: 0o700 });
    await writeFile(destination, item.content, { encoding: "utf8", flag: "wx", mode: 0o600 });
    documentRows.push({
      documentId: item.contentSha256,
      exactLanguageTag: item.book.locale,
      baseLanguage: item.book.locale.split("-")[0],
      title: item.book.title,
      author: item.book.author,
      publicationYear: item.book.year,
      sourceName: item.book.source,
      sourceUrl: item.book.source_url,
      sourceRepositoryPath: item.book.path,
      sourceRepository: SOURCE_REPOSITORY,
      sourceCommit: SOURCE_COMMIT,
      sourceLicense: item.book.license,
      corpusContentLicense: SOURCE_CONTENT_LICENSE,
      sourceWordCount: item.book.wordCount,
      sourceBytes: item.sourceBytes,
      contentSha256: item.contentSha256,
      storedMarkdownPath: item.storagePath,
      selectionNote: item.book.selection_note ?? null,
      sourceNote: item.book.source_note ?? null,
      trainingEligibility: item.book.wordCount >= 2000 ? "candidate-after-task-splitting-and-independent-review" : "metadata-only-too-short-for-current-training"
    });
  }
  await writeFile(resolve(root, "documents.jsonl"), documentRows.map(row => JSON.stringify(row)).join("\n") + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  const acquisitionManifest = {
    schemaVersion: 1,
    acquisitionId: "DATA30-MULTILINGUAL-CLASSICS-CC0",
    status: "ACQUIRED_PRIVATE_STAGING_NOT_YET_TRAINING_ELIGIBLE",
    acquiredAt: new Date().toISOString(),
    source: {
      repository: SOURCE_REPOSITORY,
      commit: SOURCE_COMMIT,
      repositoryLicense: "CC0-1.0",
      contentLicense: SOURCE_CONTENT_LICENSE,
      contentLicenseFile: "LICENSE-CONTENT.md",
      bookLicenseRequired: REQUIRED_BOOK_LICENSE,
      manifestSha256: sha256(manifestBytes),
      qualityLedgerSha256: sha256(qualityBytes),
      contentLicenseSha256: sha256(contentLicenseBytes)
    },
    projectContract: {
      targetRegistryPath: "2/data/source-corpus-intake/target-registry.json",
      requiredBaseLanguages: 30,
      requiredExactVariantTags: 97,
      acquiredExactTags: locales,
      acquiredExactTagCount: locales.length,
      acquiredBaseLanguages: baseLanguages,
      acquiredBaseLanguageCount: baseLanguages.length
    },
    selection: {
      manifestBooks: manifest.books.length,
      candidateRequiresExactProjectTag: true,
      candidateRequiresPerBookPublicDomainInUS: true,
      excludesTextQualityFlags: true,
      excludesSacredTextFlags: true,
      excludesActiveQualityLedgerFlags: true,
      excludesKnownNonPublicDomainEditorialExceptions: ["sw/bo (not present in exact DATA-30 tag allowlist)"],
      includesResolvedQualityNotes: true,
      noDialectInference: true,
      noSyntheticText: true,
      trainingStarted: false,
      taskLabelsAssigned: false,
      trainDevTestSplitsCreated: false,
      reason: "Raw acquisition only; task-specific labels, document-level holdout and independent review are separate gates."
    },
    totals: {
      acquiredBooks: downloaded.length,
      acquiredSourceWords: totalWords,
      acquiredSourceBytes: totalBytes,
      duplicateContentHashes: 0,
      localeCount: locales.length
    },
    byLocale,
    documents: documentRows
  };
  await writeFile(resolve(root, "ACQUISITION-MANIFEST.json"), JSON.stringify(acquisitionManifest, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
  return acquisitionManifest;
}
async function main(argv = process.argv.slice(2)) {
  if (argv.includes("--help")) {
    process.stdout.write("DATA-30 multilingual classics CC0 acquisition\nUsage: node scripts/acquire-multilingual-classics-cc0.mjs --output-dir=/tmp/data30/multilingual-classics\nDownloads exact-tag, per-book Public Domain works from a pinned CC0 corpus release. Does not create training splits or start training.\n");
    return;
  }
  const output = argv.find(value => value.startsWith("--output-dir="))?.slice("--output-dir=".length);
  if (!output) throw new Error("Se requiere --output-dir fuera del checkout.");
  const result = await acquireMultilingualClassics(output);
  process.stdout.write(JSON.stringify({
    status: result.status,
    acquiredBooks: result.totals.acquiredBooks,
    acquiredSourceWords: result.totals.acquiredSourceWords,
    exactTagCount: result.projectContract.acquiredExactTagCount,
    baseLanguageCount: result.projectContract.acquiredBaseLanguageCount,
    byLocale: result.byLocale
  }, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write("DATA-30 MULTILINGUAL CLASSICS ACQUISITION FAILED: " + (error?.stack ?? String(error)) + "\n");
    process.exitCode = 1;
  });
}
