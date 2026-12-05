#!/usr/bin/env node
/**
 * DATA-191 — metadata-only discovery of upstream source candidates for DATA-30.
 * This tool never downloads manuscript bodies and never approves acquisition.
 */
import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { readResponseBodyBounded } from "./acquire-authorized-development-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const UPSTREAM_SOURCE_REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
export const UPSTREAM_SOURCE_COMMIT = "9b46e42725b2a7409d057eed93498682a3801099";
export const EXPECTED_UPSTREAM_BOOK_COUNT = 144;
export const EXPECTED_UPSTREAM_LOCALE_COUNT = 66;
export const TARGET_LANGUAGE_CODES = Object.freeze([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);
const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_INVENTORY_PATH = resolve(
  SCRIPT_DIRECTORY, "../data/development-corpus/upstream-source-candidate-inventory.json"
);
const MAX_MANIFEST_BYTES = 12 * 1024 * 1024;
const USER_AGENT = "MotorLiterario-DATA191-metadata-discovery/1.0 (https://github.com/jmpixelapp-jpg/desarrollo)";

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requiredText(value, label, max = 2048) {
  if (typeof value !== "string" || value.trim() !== value || value.length === 0 ||
      value.length > max || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es metadato textual válido.");
  }
  return value;
}
function optionalText(value, label, max = 4096) {
  if (value == null || value === "") return null;
  return requiredText(value, label, max);
}
function safeSourcePath(value) {
  const path = requiredText(value, "book.path", 2048);
  if (path.startsWith("/") || path.includes("\\") || path.includes(":") ||
      path.split("/").some(part => !part || part === "." || part === "..")) {
    throw new TypeError("book.path debe ser una ruta relativa segura.");
  }
  return path;
}
function httpsUrl(value, label) {
  const text = requiredText(value, label, 8192);
  let url;
  try { url = new URL(text); } catch { throw new TypeError(label + " no es URL válida."); }
  if (url.protocol !== "https:" || !url.hostname) throw new TypeError(label + " debe usar HTTPS.");
  return text;
}
function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}
function baseLanguage(locale) {
  return locale.split("-")[0].toLowerCase();
}
function hashText(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
function validateTargetCatalog(targetCatalog) {
  if (!isRecord(targetCatalog) || targetCatalog.baseLanguageCount !== 30 ||
      targetCatalog.targetVariantCount !== 97 || !(targetCatalog.packages instanceof Map) ||
      targetCatalog.packages.size !== 30 || !Array.isArray(targetCatalog.targets) ||
      targetCatalog.targets.length !== 97) {
    throw new TypeError("DATA-191 requiere el catálogo oficial de 30 idiomas y 97 tags.");
  }
  for (let index = 0; index < TARGET_LANGUAGE_CODES.length; index += 1) {
    if (targetCatalog.packages.get(TARGET_LANGUAGE_CODES[index])?.baseLanguage !== TARGET_LANGUAGE_CODES[index]) {
      throw new TypeError("El catálogo de destino no coincide con el orden oficial de idiomas.");
    }
  }
}

/**
 * Transform the pinned upstream manifest into an explicitly unapproved
 * metadata-only candidate inventory. No source body is accepted or retained.
 */
export function buildDevelopmentSourceCandidateInventory(manifest, targetCatalog, {
  repository = UPSTREAM_SOURCE_REPOSITORY,
  pinnedCommit = UPSTREAM_SOURCE_COMMIT,
  manifestSha256,
  generatedAt = new Date().toISOString()
} = {}) {
  validateTargetCatalog(targetCatalog);
  if (!isRecord(manifest) || manifest.corpus !== "multilingual-classics-markdown" ||
      !Array.isArray(manifest.books) || !Array.isArray(manifest.locales) ||
      manifest.bookCount !== manifest.books.length || manifest.localeCount !== manifest.locales.length ||
      new Set(manifest.locales).size !== manifest.locales.length) {
    throw new TypeError("El manifiesto upstream no cumple su esquema de colección y conteos.");
  }
  requiredText(repository, "repository", 256);
  if (!/^[a-f0-9]{40}$/iu.test(pinnedCommit)) {
    throw new TypeError("pinnedCommit debe ser SHA-1 hexadecimal.");
  }
  if (!/^[a-f0-9]{64}$/iu.test(String(manifestSha256 ?? ""))) {
    throw new TypeError("manifestSha256 debe ser SHA-256 hexadecimal.");
  }
  const timestamp = requiredText(generatedAt, "generatedAt", 64);
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError("generatedAt no es ISO 8601 válido.");

  const localeSet = new Set(manifest.locales.map(locale =>
    requiredText(locale, "manifest.locale", 64)
  ));
  const knownTargetLanguages = new Set(TARGET_LANGUAGE_CODES);
  const grouped = new Map(TARGET_LANGUAGE_CODES.map(code => [code, []]));
  const seenPaths = new Set();

  for (const book of manifest.books) {
    if (!isRecord(book)) throw new TypeError("El manifiesto contiene una entrada book no válida.");
    const sourcePath = safeSourcePath(book.path);
    if (seenPaths.has(sourcePath)) throw new Error("El manifiesto repite una ruta fuente.");
    seenPaths.add(sourcePath);
    const locale = requiredText(book.locale, "book.locale", 64);
    if (!localeSet.has(locale) || !/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/iu.test(locale)) {
      throw new TypeError("book.locale no aparece en los locales declarados o no es un tag válido.");
    }
    const base = baseLanguage(locale);
    if (!knownTargetLanguages.has(base)) continue;

    const title = requiredText(book.title, "book.title", 1024);
    const author = requiredText(book.author, "book.author", 512);
    const publicationYear = requiredText(book.year, "book.year", 128);
    const sourceProvider = requiredText(book.source, "book.source", 512);
    const sourceUrl = httpsUrl(book.source_url, "book.source_url");
    const declaredLicense = requiredText(book.license, "book.license", 512);
    const sizeBytes = book.sizeBytes == null ? null : book.sizeBytes;
    const wordCount = book.wordCount == null ? null : book.wordCount;
    if (sizeBytes !== null && (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0)) {
      throw new TypeError("book.sizeBytes debe ser entero no negativo.");
    }
    if (wordCount !== null && (!Number.isSafeInteger(wordCount) || wordCount < 0)) {
      throw new TypeError("book.wordCount debe ser entero no negativo.");
    }
    const candidateId = "SC-" + base.toUpperCase() + "-" + hashText(sourcePath).slice(0, 16);
    grouped.get(base).push(Object.freeze({
      candidateId,
      title,
      author,
      sourcePath,
      sourceLocale: locale,
      baseLanguage: base,
      publicationYear,
      sourceProvider,
      sourceUrl,
      upstreamDeclaredLicense: declaredLicense,
      sourceEditionNote: optionalText(book.year_note, "book.year_note"),
      transcriptionNote: optionalText(book.source_note, "book.source_note"),
      declaredTextQuality: optionalText(book.text_quality, "book.text_quality", 512),
      upstreamSizeBytes: sizeBytes,
      upstreamWordCount: wordCount,
      reviewStatus: "metadata-only-not-rights-reviewed",
      rightsReviewRequired: true,
      editionReviewRequired: true,
      transcriptionReviewRequired: true,
      developmentUseApproved: false,
      acquisitionAllowed: false,
      trainingAllowed: false,
      runtimeAllowed: false,
      productAllowed: false,
      goldAllowed: false,
      regionalVariantAttested: false
    }));
  }

  const languages = TARGET_LANGUAGE_CODES.map(code => {
    const candidates = grouped.get(code).sort((left, right) =>
      compareText(left.sourceLocale, right.sourceLocale) ||
      compareText(left.sourcePath, right.sourcePath)
    );
    const target = targetCatalog.packages.get(code);
    return Object.freeze({
      baseLanguage: code,
      targetVariantCount: target.targetVariantTags.length,
      candidateCount: candidates.length,
      sourceLocales: Object.freeze([...new Set(candidates.map(item => item.sourceLocale))].sort()),
      status: candidates.length ? "candidate-metadata-found-review-required" : "no-candidate-in-pinned-upstream-manifest",
      candidateMetadataOnly: true,
      regionalVariantAttested: false,
      candidates: Object.freeze(candidates)
    });
  });
  const availableBaseLanguages = languages.filter(item => item.candidateCount > 0).length;
  const missingBaseLanguages = languages.filter(item => item.candidateCount === 0).map(item => item.baseLanguage);
  const candidateCount = languages.reduce((sum, item) => sum + item.candidateCount, 0);

  return Object.freeze({
    schemaVersion: "1.0.0",
    inventoryId: "AREA2-DATA191-UPSTREAM-SOURCE-CANDIDATES",
    purpose: "metadata-only-discovery-not-source-approval",
    generatedAt: timestamp,
    upstream: Object.freeze({
      repository,
      pinnedCommit,
      manifestSha256,
      declaredBookCount: manifest.bookCount,
      declaredLocaleCount: manifest.localeCount,
      scannedBookCount: manifest.books.length,
      scannedLocaleCount: manifest.locales.length
    }),
    projectTargets: Object.freeze({
      baseLanguageCount: 30,
      targetVariantCount: 97,
      availableBaseLanguageCount: availableBaseLanguages,
      missingBaseLanguages: Object.freeze(missingBaseLanguages),
      candidateRecordCount: candidateCount,
      approvedSourceCount: 0,
      regionalVariantAttestations: 0
    }),
    acquisitionPolicy: Object.freeze({
      sourceTextDownloaded: false,
      sourceTextStored: false,
      rightsReviewedByThisInventory: false,
      developmentUseApproved: false,
      acquisitionAllowed: false,
      trainingAllowed: false,
      runtimeAllowed: false,
      productAllowed: false,
      goldAllowed: false,
      sourceLicenseNote: "The upstream manifest declares US public-domain status; that label is not a legal clearance for Brazil or other project jurisdictions.",
      reviewRequired: Object.freeze([
        "Verify original author identity, lifespan and all co-authors/contributors.",
        "Identify the exact underlying work and source edition, including editor and translator rights.",
        "Review the transcription source, editorial layer and its specific license.",
        "Check the relevant jurisdictional term and retain legal evidence URLs.",
        "Acquire the exact source only after individual development-use approval.",
        "Run UTF-8, Unicode-script, completeness, provenance and quality audits after acquisition."
      ])
    }),
    languages: Object.freeze(languages)
  });
}

async function fetchPinnedManifest(fetchImpl = fetch) {
  const url = new URL(
    "https://raw.githubusercontent.com/" + UPSTREAM_SOURCE_REPOSITORY + "/" +
    UPSTREAM_SOURCE_COMMIT + "/manifest.json"
  );
  const response = await fetchImpl(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    redirect: "error"
  });
  if (!response.ok) {
    if (response.body && !response.body.locked) await response.body.cancel().catch(() => {});
    throw new Error("El manifiesto upstream respondió HTTP " + response.status + ".");
  }
  const bytes = await readResponseBodyBounded(response, MAX_MANIFEST_BYTES, "Manifiesto DATA-191");
  const manifestSha256 = createHash("sha256").update(bytes).digest("hex");
  let manifest;
  try { manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { throw new Error("El manifiesto upstream no contiene JSON UTF-8 válido."); }
  if (manifest.bookCount !== EXPECTED_UPSTREAM_BOOK_COUNT ||
      manifest.localeCount !== EXPECTED_UPSTREAM_LOCALE_COUNT ||
      manifest.books?.length !== EXPECTED_UPSTREAM_BOOK_COUNT ||
      manifest.locales?.length !== EXPECTED_UPSTREAM_LOCALE_COUNT) {
    throw new Error("El manifiesto upstream no coincide con el release fijado de 144 obras y 66 locales.");
  }
  return { manifest, manifestSha256 };
}

async function persistInventory(outputPath, inventory) {
  const target = resolve(outputPath);
  const directory = dirname(target);
  await mkdir(directory, { recursive: true });
  const directoryInfo = await lstat(directory, { bigint: true });
  if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) {
    throw new Error("El directorio del inventario debe ser un directorio real.");
  }
  const root = await realpath(directory);
  const realTarget = resolve(root, target.slice(directory.length + 1));
  let existing;
  try { existing = await lstat(realTarget, { bigint: true }); }
  catch (error) { if (error?.code !== "ENOENT") throw error; }
  if (existing && (existing.isSymbolicLink() || !existing.isFile())) {
    throw new Error("El inventario existente debe ser un archivo regular, no simbólico.");
  }
  const temporary = resolve(root, ".upstream-source-candidates." + randomUUID() + ".tmp");
  try {
    await writeFile(temporary, JSON.stringify(inventory, null, 2) + "\n", {
      flag: "wx",
      mode: 0o644
    });
    await rename(temporary, realTarget);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (!isRecord(value)) return value;
  const result = {};
  for (const key of Object.keys(value).sort()) result[key] = canonicalize(value[key]);
  return result;
}

export async function main({
  outputPath = DEFAULT_INVENTORY_PATH,
  fetchImpl = fetch,
  checkOnly = false
} = {}) {
  const { manifest, manifestSha256 } = await fetchPinnedManifest(fetchImpl);
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  let generatedAt;
  if (checkOnly) {
    const existingBytes = await readFile(resolve(outputPath));
    let existing;
    try {
      existing = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(existingBytes));
    } catch {
      throw new Error("El inventario existente no contiene JSON UTF-8 válido para verificar.");
    }
    generatedAt = requiredText(existing.generatedAt, "existing.generatedAt", 64);
  }
  const inventory = buildDevelopmentSourceCandidateInventory(manifest, targetCatalog, {
    manifestSha256,
    ...(generatedAt === undefined ? {} : { generatedAt })
  });
  if (checkOnly) {
    const existingBytes = await readFile(resolve(outputPath));
    const existing = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(existingBytes));
    if (JSON.stringify(canonicalize(existing)) !== JSON.stringify(canonicalize(inventory))) {
      throw new Error("El inventario versionado no coincide con el manifiesto upstream fijado y el catálogo 30/97. Regenera y revisa el diff.");
    }
  } else {
    await persistInventory(outputPath, inventory);
  }
  process.stdout.write(JSON.stringify({
    inventoryId: inventory.inventoryId,
    outputFile: outputPath,
    verification: checkOnly ? "pinned-manifest-match" : "regenerated",
    scannedBookCount: inventory.upstream.scannedBookCount,
    availableBaseLanguageCount: inventory.projectTargets.availableBaseLanguageCount,
    candidateRecordCount: inventory.projectTargets.candidateRecordCount,
    missingBaseLanguages: inventory.projectTargets.missingBaseLanguages,
    approvedSourceCount: inventory.projectTargets.approvedSourceCount
  }, null, 2) + "\n");
  return inventory;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const checkOnly = args.length === 1 && args[0] === "--check";
  if (args.length > 0 && !checkOnly) {
    process.stderr.write("Uso: node scripts/discover-development-source-candidates.mjs [--check]\n");
    process.exitCode = 2;
  } else main({ checkOnly }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error DATA-191 desconocido.") + "\n");
    process.exitCode = 1;
  });
}
