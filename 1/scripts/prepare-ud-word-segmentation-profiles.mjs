#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
/**
 * Acquire only pinned Universal Dependencies TRAIN splits and build private,
 * hash-only word-frequency profiles for zh/ja/vi/th.
 *
 * Dev/test files are catalogued for future evaluation but are never fetched or
 * consumed here. Raw CoNLL-U and generated profiles stay in private temporary
 * directories and are never uploaded by this script.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  assertPrivateOutputDirectoryPhysical,
  ensurePrivateOutputDirectory
} from "./acquire-tatoeba-corpus.mjs";
import {
  iterateConlluSentences
} from "./read-conllu-word-segmentation-corpus.mjs";
import {
  foldUnicodeCase,
  UNICODE_CASE_FOLD_DATA_VERSION
} from "../dist/unicode-case-fold.js";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const DEFAULT_CATALOG_PATH = path.join(
  PROJECT_DIRECTORY, "data", "external-corpus", "word-segmentation-candidates.json"
);
const MAX_TRAIN_FILE_BYTES = 128 * 1024 * 1024;
const SOURCE_LOCK_SCHEMA = "ud-word-segmentation-source-lock/1.0.0";
const PROFILE_SCHEMA = "hashed-ud-word-segmentation-frequency-profile/1.1.0";
const HASH_DOMAIN_SEPARATOR = "ud-word-token-v2-unicode-18.0.0";
const DOMAIN_SEPARATOR = HASH_DOMAIN_SEPARATOR + "\u0000";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const fail = (code, message) => {
  const error = new Error(message);
  error.code = code;
  return error;
};

export function parseUdWordProfileOptions(args) {
  const values = new Map();
  for (const arg of args) {
    const match = /^--(input-dir|output-dir|catalog)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1]) || match[2].trim().length === 0) {
      throw fail("invalid-arguments",
        "Use --input-dir=RUTA --output-dir=RUTA y, opcionalmente, --catalog=RUTA.");
    }
    values.set(match[1], match[2]);
  }
  if (!values.has("input-dir") || !values.has("output-dir")) {
    throw fail("missing-directories", "Se requieren --input-dir y --output-dir.");
  }
  return Object.freeze({
    inputDirectory: path.resolve(values.get("input-dir")),
    outputDirectory: path.resolve(values.get("output-dir")),
    catalogPath: path.resolve(values.get("catalog") ?? DEFAULT_CATALOG_PATH)
  });
}

async function loadCatalog(catalogPath) {
  const raw = JSON.parse(await readFile(catalogPath, "utf8"));
  if (raw?.schemaVersion !== "ud-word-segmentation-source-catalog/1.0.0" ||
      raw?.catalogId !== "UD-WORD-SEGMENTATION-CANDIDATES-5" ||
      raw?.purpose !== "external-training-only" ||
      raw?.policy?.trainingPartition !== "train" ||
      raw?.policy?.developmentPartition !== "dev" ||
      raw?.policy?.testPartition !== "test" ||
      raw?.policy?.devAndTestMayEnterTraining !== false ||
      raw?.policy?.rawCorpusTextMayBeStoredInRepository !== false ||
      raw?.policy?.externalRowsMayBeMergedIntoOwnLanguagePackages !== false ||
      raw?.policy?.attributionRequired !== true ||
      raw?.policy?.shareAlikeRequired !== true ||
      !Array.isArray(raw.sources) || raw.sources.length !== 5) {
    throw fail("invalid-source-catalog", "El catálogo de word segmentation no cumple la política de entrenamiento.");
  }
  const variants = new Set();
  const ids = new Set();
  const allowedVariants = ["zh-Hant", "zh-Hans", "ja-JP", "vi-VN", "th-TH"];
  const expectedBaseByVariant = { "zh-Hant": "zh", "zh-Hans": "zh", "ja-JP": "ja", "vi-VN": "vi", "th-TH": "th" };
  for (const source of raw.sources) {
    if (!source || typeof source.sourceId !== "string" || ids.has(source.sourceId) ||
        !allowedVariants.includes(source.variantTag) ||
        source.languageBase !== expectedBaseByVariant[source.variantTag] ||
        variants.has(source.variantTag) ||
        source.license !== "CC BY-SA 4.0" ||
        source.licenseUrl !== "https://creativecommons.org/licenses/by-sa/4.0/" ||
        typeof source.repository !== "string" ||
        !/^[a-f0-9]{40}$/u.test(source.repositoryCommit ?? "") ||
        typeof source.trainFile !== "string" ||
        path.basename(source.trainFile) !== source.trainFile ||
        !source.trainFile.endsWith("-train.conllu") ||
        !source.devFile.endsWith("-dev.conllu") ||
        !source.testFile.endsWith("-test.conllu")) {
      throw fail("invalid-source-entry", "Una fuente UD tiene metadatos, licencia, commit o partición inválidos.");
    }
    ids.add(source.sourceId);
    variants.add(source.variantTag);
  }
  return raw;
}

async function writePrivateNewFile(filePath, bytes) {
  try {
    await writeFile(filePath, bytes, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (error?.code === "EEXIST") throw fail("existing-private-file", "El destino ya existe; no se sobrescriben datos privados.");
    throw error;
  }
}

export async function acquireUdWordSegmentationTrainSources(options, dependencies = {}) {
  if (!options || typeof options.inputDirectory !== "string" || typeof options.catalogPath !== "string") {
    throw fail("invalid-acquisition-options", "Se requieren inputDirectory y catalogPath.");
  }
  const fetchImpl = dependencies.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== "function") throw fail("fetch-unavailable", "No existe fetch para descargar los corpus UD.");
  const catalog = await loadCatalog(options.catalogPath);
  await assertPrivateOutputDirectoryPhysical(options.inputDirectory);
  await ensurePrivateOutputDirectory(options.inputDirectory);
  await assertPrivateOutputDirectoryPhysical(options.inputDirectory);

  const files = [];
  for (const source of catalog.sources) {
    const url = "https://raw.githubusercontent.com/" + source.repository + "/" +
      source.repositoryCommit + "/" + source.trainFile;
    const response = await fetchImpl(url, {
      method: "GET",
      headers: { accept: "text/plain" },
      signal: AbortSignal.timeout(dependencies.requestTimeoutMs ?? 45000)
    });
    if (!response || response.status !== 200 || response.ok !== true) {
      throw fail("ud-train-download-failed", "No se pudo descargar la partición train fijada para " + source.languageBase + ".");
    }
    const contentLength = Number(response.headers?.get?.("content-length") ?? 0);
    if (contentLength > MAX_TRAIN_FILE_BYTES) {
      throw fail("ud-train-file-too-large", "El corpus train excede el límite de bytes.");
    }
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_TRAIN_FILE_BYTES) {
      throw fail("ud-train-file-invalid-size", "La partición train está vacía o supera el límite de bytes.");
    }
    // Decode strictly before writing so malformed UTF-8 cannot enter the private corpus.
    new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const filePath = path.join(options.inputDirectory, source.trainFile);
    await writePrivateNewFile(filePath, bytes);
    files.push(Object.freeze({
      sourceId: source.sourceId,
      languageBase: source.languageBase,
      variantTag: source.variantTag,
      repository: source.repository,
      repositoryCommit: source.repositoryCommit,
      file: source.trainFile,
      fileSha256: sha256(bytes),
      byteLength: bytes.byteLength,
      license: source.license,
      licenseUrl: source.licenseUrl,
      split: "train"
    }));
  }
  const lock = Object.freeze({
    schemaVersion: SOURCE_LOCK_SCHEMA,
    status: "acquired",
    catalogId: catalog.catalogId,
    acquiredAt: dependencies.acquiredAt ?? new Date().toISOString(),
    purpose: "training-only",
    files: Object.freeze(files),
    policy: Object.freeze({
      onlyTrainSplitDownloaded: true,
      devFilesDownloaded: false,
      testFilesDownloaded: false,
      rawTextStoredInRepository: false,
      rawTextPrinted: false,
      rawRowsMergedIntoOwnLanguagePackages: false,
      outputMustRemainPrivate: true
    })
  });
  const lockPath = path.join(options.inputDirectory, "ud-word-segmentation-source-lock.json");
  await writePrivateNewFile(lockPath, Buffer.from(JSON.stringify(lock, null, 2) + "\n", "utf8"));
  return Object.freeze({
    status: "acquired",
    sourceCount: files.length,
    languages: Object.freeze(files.map(file => file.languageBase)),
    files: Object.freeze(files.map(file => ({
      languageBase: file.languageBase,
      variantTag: file.variantTag,
      byteLength: file.byteLength,
      fileSha256: file.fileSha256
    }))),
    lockPath
  });
}

export function normalizeWordToken(value, languageBase) {
  const normalized = foldUnicodeCase(
    value,
    languageBase === "tr" || languageBase === "az" ? "turkic" : "default"
  );
  if (normalized.length === 0 || normalized.trim() !== normalized) return null;
  if (!/[\p{Letter}\p{Mark}]/u.test(normalized)) return null;
  if (languageBase === "vi") return normalized.replace(/\s+/gu, " ");
  if (/\s/u.test(normalized)) return null;
  return normalized;
}

function wordTokenHash(value, languageBase, variantTag) {
  return sha256(DOMAIN_SEPARATOR + languageBase + "\u0000" + variantTag + "\u0000" + value);
}

async function hashFile(filePath) {
  const hash = createHash("sha256");
  let byteLength = 0;
  for await (const chunk of createReadStream(filePath)) {
    byteLength += chunk.byteLength;
    hash.update(chunk);
  }
  return { sha256: hash.digest("hex"), byteLength };
}

async function* sentenceStream(filePath) {
  const input = createReadStream(filePath, { encoding: "utf8" });
  const lines = createInterface({ input, crlfDelay: Infinity });
  yield* iterateConlluSentences(lines);
}

function sourceTrainingError(source, error) {
  const code = typeof error?.code === "string" ? error.code : "invalid-conllu";
  const line = Number.isSafeInteger(error?.lineNumber) ? " línea " + error.lineNumber : "";
  const detail = typeof error?.formProblem === "string" ? " forma=" + error.formProblem : "";
  return fail(
    "ud-train-source-invalid",
    "La fuente " + source.sourceId + " (" + source.trainFile + ") no superó el preflight:" +
      line + " [" + code + detail + "]. No se escribieron perfiles."
  );
}

async function validateTrainSourceBeforeAnyProfileWrite(source, inputDirectory, lockEntry) {
  const filePath = path.join(inputDirectory, source.trainFile);
  const resolved = await realpath(filePath);
  const root = await realpath(inputDirectory);
  const relative = path.relative(root, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw fail("ud-file-outside-private-root", "El archivo train está fuera de la carpeta privada.");
  }
  const stat = await lstat(filePath);
  if (!stat.isFile() || stat.isSymbolicLink()) {
    throw fail("ud-train-not-regular-file", "La partición train debe ser un archivo regular sin symlink.");
  }
  const digest = await hashFile(filePath);
  if (digest.sha256 !== lockEntry.fileSha256 || digest.byteLength !== lockEntry.byteLength) {
    throw fail("ud-train-integrity-mismatch", "La partición train no coincide con su manifiesto privado.");
  }

  let sentenceCount = 0;
  let lexicalTokenCount = 0;
  let reconstructionMismatchCount = 0;
  let unavailableFormTokenCount = 0;
  let unavailableSurfaceFormTokenCount = 0;
  let literalUnderscoreTokenCount = 0;
  let ambiguousReconstructionCount = 0;
  let firstMismatchSentenceIdHash = null;
  try {
    for await (const sentence of sentenceStream(filePath)) {
      sentenceCount++;
      unavailableFormTokenCount += sentence.unavailableFormTokenCount ?? 0;
      unavailableSurfaceFormTokenCount += sentence.unavailableSurfaceFormTokenCount ?? 0;
      literalUnderscoreTokenCount += sentence.literalUnderscoreTokenCount ?? 0;
      if (sentence.reconstructionAmbiguous) ambiguousReconstructionCount++;
      if (!sentence.reconstructionExact) {
        reconstructionMismatchCount++;
        if (firstMismatchSentenceIdHash === null) {
          firstMismatchSentenceIdHash = sha256(sentence.sentenceId).slice(0, 16);
        }
      }
      for (const token of sentence.tokens) {
        if (normalizeWordToken(token.form, source.languageBase) !== null) lexicalTokenCount++;
      }
    }
  } catch (error) {
    throw sourceTrainingError(source, error);
  }
  if (reconstructionMismatchCount > 0) {
    throw fail(
      "ud-train-reconstruction-mismatch",
      "La fuente " + source.sourceId +
        " contiene mismatchCount=" + reconstructionMismatchCount +
        " de reconstrucción; unavailableFormTokenCount=" + unavailableFormTokenCount +
        "; unavailableSurfaceFormTokenCount=" + unavailableSurfaceFormTokenCount +
        "; literalUnderscoreTokenCount=" + literalUnderscoreTokenCount +
        "; ambiguousReconstructionCount=" + ambiguousReconstructionCount +
        "; firstSentenceIdSha256=" + firstMismatchSentenceIdHash +
        ". No se escribieron perfiles y no se imprimió texto fuente."
    );
  }
  if (sentenceCount === 0 || lexicalTokenCount === 0) {
    throw fail("ud-train-no-lexical-data", "La partición train no produjo tokens léxicos para " + source.languageBase + ".");
  }
}
async function trainOneSource(source, inputDirectory, outputDirectory, lockEntry) {
  const filePath = path.join(inputDirectory, source.trainFile);
  const resolved = await realpath(filePath);
  const root = await realpath(inputDirectory);
  const relative = path.relative(root, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw fail("ud-file-outside-private-root", "El archivo train está fuera de la carpeta privada.");
  }
  const stat = await lstat(filePath);
  if (!stat.isFile() || stat.isSymbolicLink()) {
    throw fail("ud-train-not-regular-file", "La partición train debe ser un archivo regular sin symlink.");
  }
  const digest = await hashFile(filePath);
  if (digest.sha256 !== lockEntry.fileSha256 || digest.byteLength !== lockEntry.byteLength) {
    throw fail("ud-train-integrity-mismatch", "La partición train no coincide con su manifiesto privado.");
  }

  const counts = new Map();
  let sentenceCount = 0;
  let syntacticTokenCount = 0;
  let lexicalTokenCount = 0;
  let skippedTokenCount = 0;
  let unavailableFormTokenCount = 0;
  let unavailableSurfaceFormTokenCount = 0;
  let literalUnderscoreTokenCount = 0;
  let maxTokenCodePoints = 0;
  let reconstructionMismatchCount = 0;

  try {
    for await (const sentence of sentenceStream(filePath)) {
      sentenceCount++;
      syntacticTokenCount += sentence.tokenCount;
      unavailableFormTokenCount += sentence.unavailableFormTokenCount ?? 0;
      unavailableSurfaceFormTokenCount += sentence.unavailableSurfaceFormTokenCount ?? 0;
      literalUnderscoreTokenCount += sentence.literalUnderscoreTokenCount ?? 0;
      if (!sentence.reconstructionExact) reconstructionMismatchCount++;
      for (const token of sentence.tokens) {
        const normalized = normalizeWordToken(token.form, source.languageBase);
        if (normalized === null) {
          skippedTokenCount++;
          continue;
        }
        const codePointLength = [...normalized].length;
        maxTokenCodePoints = Math.max(maxTokenCodePoints, codePointLength);
        const hash = wordTokenHash(normalized, source.languageBase, source.variantTag);
        counts.set(hash, (counts.get(hash) ?? 0) + 1);
        lexicalTokenCount++;
      }
    }
  } catch (error) {
    throw sourceTrainingError(source, error);
  }
  if (reconstructionMismatchCount > 0) {
    throw fail(
      "ud-train-reconstruction-mismatch",
      "La partición train contiene sentencias cuya reconstrucción no coincide exactamente con # text; se bloquea la generación del perfil."
    );
  }
  if (sentenceCount === 0 || lexicalTokenCount === 0 || counts.size === 0) {
    throw fail("ud-train-no-lexical-data", "La partición train no produjo tokens léxicos para " + source.languageBase + ".");
  }

  const countsBySha256 = Object.create(null);
  for (const [hash, count] of [...counts].sort(([a], [b]) => a.localeCompare(b))) {
    countsBySha256[hash] = count;
  }
  const profile = {
    schemaVersion: PROFILE_SCHEMA,
    modelType: "hashed-lexical-token-frequency-profile",
    status: "private-training-profile",
    languageBase: source.languageBase,
    variantTag: source.variantTag,
    normalization: "Unicode " + UNICODE_CASE_FOLD_DATA_VERSION +
      " NFC followed by Full Case Folding C/F; Turkic T overrides for tr/az",
    normalizationMode: source.languageBase === "tr" || source.languageBase === "az" ? "turkic" : "default",
    unicodeVersion: UNICODE_CASE_FOLD_DATA_VERSION,
    hashAlgorithm: "SHA-256",
    hashDomainSeparator: HASH_DOMAIN_SEPARATOR,
    tokenizationSource: "Universal Dependencies CoNLL-U integer-ID FORM fields",
    source: {
      sourceId: source.sourceId,
      repository: source.repository,
      repositoryCommit: source.repositoryCommit,
      trainFile: source.trainFile,
      trainFileSha256: digest.sha256,
      license: source.license,
      licenseUrl: source.licenseUrl,
      splitUsed: "train",
      developmentSplitUsed: false,
      testSplitUsed: false
    },
    statistics: {
      sentenceCount,
      syntacticTokenCount,
      lexicalTokenCount,
      skippedTokenCount,
      unavailableFormTokenCount,
      unavailableSurfaceFormTokenCount,
      literalUnderscoreTokenCount,
      uniqueTokenCount: counts.size,
      maxTokenCodePoints,
      reconstructionMismatchCount
    },
    countsBySha256,
    privacy: {
      rawSentenceTextStored: false,
      literalTokenFormsStored: false,
      sourceTextPrinted: false,
      hashedTokenFormsStored: true,
      outputMustRemainPrivate: true
    },
    distribution: {
      attributionRequired: true,
      license: source.license,
      shareAlikeRequired: true,
      publicDistributionApproved: false,
      runtimeIntegrationComplete: false
    }
  };
  const canonicalProfile = JSON.stringify(profile);
  const profileSha256 = sha256(canonicalProfile);
  const variantSlug = source.variantTag.toLowerCase().replace(/[^a-z0-9]+/gu, "-");
  const outputFile = "ud-word-segmentation-profile-" + variantSlug + ".json";
  const outputPath = path.join(outputDirectory, outputFile);
  await writePrivateNewFile(outputPath, Buffer.from(JSON.stringify({
    ...profile,
    profileSha256
  }, null, 2) + "\n", "utf8"));
  return Object.freeze({
    languageBase: source.languageBase,
    variantTag: source.variantTag,
    sentenceCount,
    syntacticTokenCount,
    lexicalTokenCount,
    skippedTokenCount,
    unavailableFormTokenCount,
    unavailableSurfaceFormTokenCount,
    literalUnderscoreTokenCount,
    uniqueTokenCount: counts.size,
    reconstructionMismatchCount,
    trainFileSha256: digest.sha256,
    profileSha256,
    outputFile
  });
}

export async function trainUdWordSegmentationProfiles(options) {
  if (!options || typeof options.inputDirectory !== "string" ||
      typeof options.outputDirectory !== "string" || typeof options.catalogPath !== "string") {
    throw fail("invalid-training-options", "Se requieren inputDirectory, outputDirectory y catalogPath.");
  }
  const catalog = await loadCatalog(options.catalogPath);
  await assertPrivateOutputDirectoryPhysical(options.inputDirectory);
  await assertPrivateOutputDirectoryPhysical(options.outputDirectory);
  await ensurePrivateOutputDirectory(options.outputDirectory);
  const lockPath = path.join(options.inputDirectory, "ud-word-segmentation-source-lock.json");
  const lock = JSON.parse(await readFile(lockPath, "utf8"));
  if (lock?.schemaVersion !== SOURCE_LOCK_SCHEMA || lock?.status !== "acquired" ||
      lock?.catalogId !== catalog.catalogId ||
      lock?.policy?.onlyTrainSplitDownloaded !== true ||
      lock?.policy?.devFilesDownloaded !== false ||
      lock?.policy?.testFilesDownloaded !== false ||
      lock?.policy?.rawTextStoredInRepository !== false ||
      lock?.policy?.rawRowsMergedIntoOwnLanguagePackages !== false ||
      !Array.isArray(lock.files) || lock.files.length !== catalog.sources.length) {
    throw fail("ud-source-lock-invalid", "El lock privado no coincide con la política de train-only.");
  }
  const lockedSources = catalog.sources.map(source => {
    const lockEntry = lock.files.find(item =>
      item.sourceId === source.sourceId &&
      item.languageBase === source.languageBase &&
      item.variantTag === source.variantTag &&
      item.repositoryCommit === source.repositoryCommit &&
      item.file === source.trainFile &&
      item.split === "train" &&
      item.license === source.license
    );
    if (!lockEntry) throw fail("ud-source-lock-entry-missing", "Falta el lock train para " + source.languageBase + ".");
    return Object.freeze({ source, lockEntry });
  });

  // Validate every source before the first profile is written. A late malformed source
  // must never leave earlier variants looking like a successful partial training run.
  for (const { source, lockEntry } of lockedSources) {
    await validateTrainSourceBeforeAnyProfileWrite(source, options.inputDirectory, lockEntry);
  }

  const summaries = [];
  for (const { source, lockEntry } of lockedSources) {
    summaries.push(await trainOneSource(source, options.inputDirectory, options.outputDirectory, lockEntry));
  }
  return Object.freeze({
    schemaVersion: "ud-word-segmentation-profile-training-summary/1.0.0",
    status: "prepared-private-profiles",
    sourceCount: summaries.length,
    languagesTrained: new Set(summaries.map(item => item.languageBase)).size,
    totalSentences: summaries.reduce((sum, item) => sum + item.sentenceCount, 0),
    totalLexicalTokens: summaries.reduce((sum, item) => sum + item.lexicalTokenCount, 0),
    totalUniqueTokenHashes: summaries.reduce((sum, item) => sum + item.uniqueTokenCount, 0),
    totalUnavailableFormTokenCount: summaries.reduce(
      (sum, item) => sum + item.unavailableFormTokenCount, 0
    ),
    totalUnavailableSurfaceFormTokenCount: summaries.reduce(
      (sum, item) => sum + item.unavailableSurfaceFormTokenCount, 0
    ),
    totalLiteralUnderscoreTokenCount: summaries.reduce(
      (sum, item) => sum + item.literalUnderscoreTokenCount, 0
    ),
    rawTokenFormsStored: false,
    rawSentenceTextStored: false,
    publicDistributionApproved: false,
    runtimeIntegrationComplete: false,
    profiles: Object.freeze(summaries)
  });
}

export async function prepareUdWordSegmentationProfiles(options, dependencies = {}) {
  const acquisition = await acquireUdWordSegmentationTrainSources(options, dependencies);
  const training = await trainUdWordSegmentationProfiles(options);
  return Object.freeze({
    status: training.sourceCount === 5 && training.languagesTrained === 4 ? "prepared-and-trained" : "partial",
    acquisition,
    training
  });
}

export function usageText() {
  return [
    "Prepara perfiles privados de frecuencia de tokens desde las particiones train UD.",
    "  node scripts/prepare-ud-word-segmentation-profiles.mjs --input-dir=RUTA_PRIVADA --output-dir=RUTA_PRIVADA",
    "Solo descarga train; conserva dev/test sin tocar; almacena hashes, nunca formas literales."
  ].join("\n");
}

async function main() {
  try {
    const options = parseUdWordProfileOptions(process.argv.slice(2));
    assertExternalCorpusOperationDisabled("prepare-ud-word-segmentation-profiles");
    const result = await prepareUdWordSegmentationProfiles(options);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
    if (result.status !== "prepared-and-trained") process.exitCode = 1;
  } catch (error) {
    process.stderr.write(JSON.stringify({
      status: "failed",
      errorCode: typeof error?.code === "string" ? error.code : "ud-word-segmentation-preparation-failed"
    }) + "\n");
    process.exitCode = 1;
  }
}

const isMain = process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) await main();
