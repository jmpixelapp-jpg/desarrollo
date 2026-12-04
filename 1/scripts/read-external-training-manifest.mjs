#!/usr/bin/env node
import { assertExternalCorpusOperationDisabled } from "./external-corpus-policy.mjs";
/**
 * Verified streaming reader for metadata-only external training manifests.
 *
 * Every file hash is checked in a complete first pass before any record is
 * yielded to a trainer. The second pass revalidates record-level provenance,
 * license, language, train split and text hash while streaming.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, readFile, realpath } from "node:fs/promises";
import { createInterface } from "node:readline";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadSourceRegistry } from "./acquire-tatoeba-corpus.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const DEFAULT_MANIFEST_PATH = path.join(
  PROJECT_DIRECTORY, "data", "external-corpus", "acquired", "training-manifests"
);
const DEFAULT_COMMON_VOICE_CATALOG_PATH = path.join(
  PROJECT_DIRECTORY, "data", "external-corpus", "common-voice-v27-availability.json"
);
const SHA256 = /^[a-f0-9]{64}$/u;
const MAX_MANIFEST_BYTES = 16 * 1024 * 1024;
const MAX_RECORD_LINE_BYTES = 256 * 1024;
const MAX_RECORD_TEXT_UNITS = 100_000;
const MAX_RECORDS_PER_FILE = 10_000_000;
const TATOEBA_LICENSES = new Map([
  ["CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"],
  ["CC BY 2.0 FR", "https://creativecommons.org/licenses/by/2.0/fr/"]
]);
const COMMON_VOICE_LICENSE = "CC0-1.0";
const COMMON_VOICE_LICENSE_URL = "https://creativecommons.org/publicdomain/zero/1.0/";
const FORBIDDEN_COMMON_VOICE_KEYS = new Set([
  "client_id", "speakerId", "speaker_id", "path", "clipPath", "age",
  "gender", "accents", "accent", "demographics", "audio"
]);

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const fail = (code, message, details = {}) => {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, details);
  return error;
};

async function hashFile(filePath) {
  const hash = createHash("sha256");
  let byteLength = 0;
  for await (const chunk of createReadStream(filePath)) {
    byteLength += chunk.byteLength;
    hash.update(chunk);
  }
  return { sha256: hash.digest("hex"), byteLength };
}

function validateManifestShape(manifest, registeredLanguages) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest) ||
      manifest.schemaVersion !== "external-training-input-manifest/1.0.0" ||
      !["ready", "ready-with-coverage-gaps"].includes(manifest.status) ||
      manifest.purpose !== "external-corpora-model-training-only" ||
      manifest.split !== "train-only" ||
      manifest.targetLanguageCount !== registeredLanguages.size ||
      !Array.isArray(manifest.files) || manifest.files.length < 1 ||
      !Number.isSafeInteger(manifest.totalRecords) || manifest.totalRecords < 1 ||
      !Number.isSafeInteger(manifest.fileCount) || manifest.fileCount !== manifest.files.length ||
      !manifest.dataPolicy || manifest.dataPolicy.transcriptTextCopiedIntoManifest !== false ||
      manifest.dataPolicy.externalDataMergedIntoOwnCorpus !== false ||
      manifest.dataPolicy.validationOrTestRowsIncluded !== false ||
      manifest.dataPolicy.commonVoiceAudioIncluded !== false ||
      manifest.dataPolicy.commonVoiceSpeakerIdentifiersIncluded !== false ||
      manifest.dataPolicy.commonVoiceDatasetMayBeRehostedOrReshared !== false) {
    throw fail("manifest-contract", "El manifiesto no cumple el contrato de entrenamiento externo.");
  }
  for (const file of manifest.files) {
    if (!file || typeof file !== "object" || Array.isArray(file) ||
        !["tatoeba", "mozilla-common-voice"].includes(file.source) ||
        file.sourceRecordSchema !== "external-training-record/1.0.0" ||
        file.purpose !== "model-training-only" || file.split !== "train" ||
        typeof file.languageBase !== "string" || !registeredLanguages.has(file.languageBase) ||
        !Array.isArray(file.licenses) || file.licenses.length < 1 ||
        typeof file.relativePath !== "string" ||
        path.isAbsolute(file.relativePath) ||
        typeof file.fileSha256 !== "string" || !SHA256.test(file.fileSha256) ||
        !Number.isSafeInteger(file.recordCount) || file.recordCount < 1 ||
        typeof file.sourceManifest !== "string" || path.basename(file.sourceManifest) !== file.sourceManifest) {
      throw fail("file-entry-contract", "Una entrada de archivo del manifiesto es inválida.");
    }
    if (file.source === "tatoeba") {
      if (typeof file.sourceLanguageCode !== "string" ||
          !/^[a-z]{3}$/u.test(file.sourceLanguageCode) ||
          file.licenses.some((license) => !TATOEBA_LICENSES.has(license))) {
        throw fail("tatoeba-entry-contract", "La entrada Tatoeba no contiene código de idioma o licencia admitidos.");
      }
    } else if (file.licenses.length !== 1 || file.licenses[0] !== COMMON_VOICE_LICENSE ||
        file.release !== "27.0" || file.locale !== file.languageBase ||
        typeof file.sourceLanguageCode !== "string" || !/^[a-z]{3}$/u.test(file.sourceLanguageCode) ||
        typeof file.sourceArtifactSha256 !== "string" || !SHA256.test(file.sourceArtifactSha256) ||
        typeof file.sourceDatasetId !== "string" || !/^[a-z0-9]{25}$/u.test(file.sourceDatasetId) ||
        file.sourceDatasetUrl !== "https://mozilladatacollective.com/datasets/" + file.sourceDatasetId) {
      throw fail("common-voice-entry-contract", "La entrada Common Voice no cumple CC0/release/locale/procedencia.");
    }
  }
  const total = manifest.files.reduce((sum, file) => sum + file.recordCount, 0);
  if (total !== manifest.totalRecords) {
    throw fail("manifest-count-mismatch", "El total declarado no coincide con los conteos por archivo.");
  }
}

async function resolvePrivateFile(manifestDirectory, acquiredRoot, relativePath) {
  const candidate = path.resolve(manifestDirectory, relativePath);
  const root = await realpath(acquiredRoot);
  const resolved = await realpath(candidate);
  const relative = path.relative(root, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw fail("path-outside-acquired-root", "Un archivo de entrenamiento está fuera del directorio privado de adquisición.");
  }
  const stat = await lstat(candidate);
  if (!stat.isFile()) throw fail("not-regular-file", "El archivo de entrenamiento no es un archivo regular.");
  return resolved;
}

function validateTrainingRecord(record, fileEntry, lineNumber) {
  const invalidFields = [];
  if (!record || typeof record !== "object" || Array.isArray(record)) invalidFields.push("record-shape");
  if (record?.schemaVersion !== "external-training-record/1.0.0") invalidFields.push("schema-version");
  if (record?.source !== fileEntry.source) invalidFields.push("source");
  if (record?.trainingPurpose !== "model-training-only") invalidFields.push("training-purpose");
  if (record?.split !== "train") invalidFields.push("split");
  if (record?.languageBase !== fileEntry.languageBase) invalidFields.push("language-base");
  if (record?.sourceLanguageCode !== fileEntry.sourceLanguageCode) invalidFields.push("source-language-code");
  if (typeof record?.text !== "string" || record.text.trim() !== record.text ||
      record.text.length < 1 || record.text.length > MAX_RECORD_TEXT_UNITS) invalidFields.push("text");
  if (typeof record?.textSha256 !== "string" || !SHA256.test(record.textSha256) ||
      (typeof record?.text === "string" && sha256(record.text) !== record.textSha256)) invalidFields.push("text-sha256");
  if (invalidFields.length > 0) {
    throw fail("record-contract", "Registro externo inválido en línea " + lineNumber + ".", {
      source: fileEntry.source,
      languageBase: fileEntry.languageBase,
      lineNumber,
      invalidFields
    });
  }

  if (fileEntry.source === "tatoeba") {
    if (typeof record.sourceSentenceId !== "number" ||
        !Number.isSafeInteger(record.sourceSentenceId) || record.sourceSentenceId < 1 ||
        record.recordId !== "tatoeba:" + record.sourceSentenceId ||
        record.sourceSentenceUrl !== "https://tatoeba.org/en/sentences/show/" + record.sourceSentenceId ||
        !fileEntry.licenses.includes(record.license) ||
        record.licenseUrl !== TATOEBA_LICENSES.get(record.license) ||
        typeof record.contributor !== "string" || record.contributor.trim().length < 2 ||
        typeof record.attributionText !== "string" ||
        !record.attributionText.includes(String(record.sourceSentenceId)) ||
        !record.attributionText.includes(record.contributor) ||
        record.attributionRequired !== (record.license === "CC BY 2.0 FR") ||
        record.reviewStatus !== "external-source-not-human-adjudicated" ||
        /(?:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https?:\/\/\S+|www\.\S+)/iu.test(record.text)) {
      throw fail("tatoeba-record-contract", "Registro Tatoeba sin trazabilidad/licencia completa en línea " + lineNumber + ".");
    }
    return;
  }

  const forbiddenKeys = Object.keys(record).filter((key) => FORBIDDEN_COMMON_VOICE_KEYS.has(key));
  if (record.sourceDataset !== "Common Voice Scripted Speech" ||
      record.sourceRelease !== fileEntry.release ||
      record.sourceLocale !== fileEntry.locale ||
      record.license !== COMMON_VOICE_LICENSE ||
      record.licenseUrl !== COMMON_VOICE_LICENSE_URL ||
      record.sourceFileSha256 !== fileEntry.sourceArtifactSha256 ||
      record.sourceDatasetId !== fileEntry.sourceDatasetId ||
      record.sourceDatasetUrl !== fileEntry.sourceDatasetUrl ||
      record.reviewStatus !== "externally-validated-training-partition; not-human-adjudicated-for-project" ||
      forbiddenKeys.length > 0) {
    throw fail("common-voice-record-contract", "Registro Common Voice contiene campos o procedencia no admitidos en línea " + lineNumber + ".");
  }
}

export function parseOptions(args) {
  const options = { manifestPath: null, help: false };
  for (const arg of args) {
    if (arg === "--help") {
      options.help = true;
      continue;
    }
    const match = /^--manifest=(.*)$/u.exec(arg);
    if (!match || options.manifestPath !== null) throw new TypeError("Use una única opción --manifest=RUTA.");
    options.manifestPath = path.resolve(match[1]);
  }
  if (!options.help && !options.manifestPath) {
    throw new TypeError("Debe indicar --manifest=RUTA.");
  }
  return Object.freeze(options);
}

async function loadCommonVoicePackageAllowlist(dependencies = {}) {
  const catalogPath = path.resolve(dependencies.commonVoiceCatalogPath ?? DEFAULT_COMMON_VOICE_CATALOG_PATH);
  let catalog;
  try {
    catalog = JSON.parse(await readFile(catalogPath, "utf8"));
  } catch {
    throw fail("common-voice-catalog-unavailable", "No se pudo verificar el catálogo oficial Common Voice local.");
  }
  if (!catalog || catalog.schemaVersion !== "common-voice-package-availability/1.0.0" ||
      catalog.release !== "27.0" || catalog.license !== "CC0-1.0" ||
      !Array.isArray(catalog.packages) ||
      catalog.verifiedPackageMatchCount !== catalog.packages.length) {
    throw fail("common-voice-catalog-invalid", "El catálogo oficial Common Voice local no cumple el contrato de release/licencia.");
  }
  const packages = new Map();
  for (const item of catalog.packages) {
    if (!item || typeof item.languageBase !== "string" || !/^[a-z]{2,3}$/u.test(item.languageBase) ||
        item.locale !== item.languageBase ||
        !/^[a-z0-9]{25}$/u.test(item.datasetId ?? "") ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId ||
        packages.has(item.languageBase)) {
      throw fail("common-voice-catalog-invalid", "El catálogo oficial contiene un paquete no verificable o duplicado.");
    }
    packages.set(item.languageBase, item);
  }
  return packages;
}

export async function inspectExternalTrainingManifest(options = {}, dependencies = {}) {
  const manifestPath = path.resolve(options.manifestPath ?? "");
  if (!options.manifestPath) throw new TypeError("Debe indicar --manifest=RUTA.");
  const manifestStat = await lstat(manifestPath);
  if (!manifestStat.isFile() || manifestStat.size > MAX_MANIFEST_BYTES) {
    throw fail("manifest-file-invalid", "El manifiesto debe ser un archivo regular de tamaño limitado.");
  }
  const manifestRealPath = await realpath(manifestPath);
  const manifestDirectory = path.dirname(manifestRealPath);
  const acquiredRoot = path.dirname(manifestDirectory);
  const registry = await loadSourceRegistry(dependencies.registryPath);
  const registeredLanguages = new Set(registry.tatoeba.languageCodes.map((item) => item.base));
  const manifest = JSON.parse(await readFile(manifestRealPath, "utf8"));
  validateManifestShape(manifest, registeredLanguages);

  const commonVoiceEntries = manifest.files.filter((file) =>
    file.source === "mozilla-common-voice"
  );
  if (commonVoiceEntries.length > 0) {
    const officialPackages = await loadCommonVoicePackageAllowlist(dependencies);
    for (const file of commonVoiceEntries) {
      const approved = officialPackages.get(file.languageBase);
      if (!approved || approved.locale !== file.languageBase || file.locale !== file.languageBase ||
          approved.datasetId !== file.sourceDatasetId ||
          approved.datasetUrl !== file.sourceDatasetUrl) {
        throw fail("common-voice-package-id-mismatch",
          "El ID/locale Common Voice del manifiesto no coincide con el catálogo oficial para " + file.languageBase + ".");
      }
    }
  }

  const preparedFiles = [];
  let totalVerifiedBytes = 0;
  for (const fileEntry of manifest.files) {
    const filePath = await resolvePrivateFile(manifestDirectory, acquiredRoot, fileEntry.relativePath);
    const digest = await hashFile(filePath);
    if (digest.sha256 !== fileEntry.fileSha256) {
      throw fail("file-hash-mismatch", "SHA-256 del archivo no coincide con el manifiesto.", {
        source: fileEntry.source,
        languageBase: fileEntry.languageBase
      });
    }
    preparedFiles.push({ fileEntry, filePath, byteLength: digest.byteLength });
    totalVerifiedBytes += digest.byteLength;
  }

  return Object.freeze({
    schemaVersion: "external-training-input-manifest/1.0.0",
    status: "verified",
    manifestSha256: sha256(JSON.stringify(manifest, null, 2) + "\n"),
    fileCount: preparedFiles.length,
    totalRecords: manifest.totalRecords,
    totalVerifiedBytes,
    languagesWithDataCount: manifest.languagesWithDataCount,
    languagesWithoutData: Object.freeze([...manifest.languagesWithoutData]),
    files: Object.freeze(preparedFiles.map(({ fileEntry, byteLength }) => Object.freeze({
      source: fileEntry.source,
      languageBase: fileEntry.languageBase,
      sourceLanguageCode: fileEntry.sourceLanguageCode,
      licenses: Object.freeze([...fileEntry.licenses]),
      recordCount: fileEntry.recordCount,
      fileSha256: fileEntry.fileSha256,
      ...(fileEntry.source === "mozilla-common-voice" ? {
        sourceDatasetId: fileEntry.sourceDatasetId,
        sourceDatasetUrl: fileEntry.sourceDatasetUrl
      } : {}),
      byteLength
    }))),
    preparedFiles: Object.freeze(preparedFiles)
  });
}

async function* yieldVerifiedTrainingRecords(inspection) {
  let yielded = 0;
  for (const { fileEntry, filePath } of inspection.preparedFiles) {
    const input = createReadStream(filePath);
    const lines = createInterface({ input, crlfDelay: Infinity });
    let count = 0;
    try {
      for await (const line of lines) {
        count++;
        if (count > MAX_RECORDS_PER_FILE || Buffer.byteLength(line, "utf8") > MAX_RECORD_LINE_BYTES) {
          throw fail("record-size-limit", "El archivo excede los límites del lector de entrenamiento.");
        }
        if (line.length === 0) throw fail("blank-training-line", "Se encontró una línea vacía en un archivo de entrenamiento.");
        let record;
        try {
          record = JSON.parse(line);
        } catch {
          throw fail("invalid-training-json", "JSONL inválido en una línea de entrenamiento.");
        }
        validateTrainingRecord(record, fileEntry, count);
        yielded++;
        yield Object.freeze(record);
      }
    } catch (error) {
      lines.close();
      input.destroy();
      throw error;
    }
    if (count !== fileEntry.recordCount) {
      throw fail("record-count-mismatch", "El número real de registros difiere del manifiesto.", {
        source: fileEntry.source,
        languageBase: fileEntry.languageBase,
        expected: fileEntry.recordCount,
        actual: count
      });
    }
  }
  if (yielded !== inspection.totalRecords) {
    throw fail("total-record-count-mismatch", "El número total leído difiere del manifiesto.");
  }
}

export async function* iterateExternalTrainingRecords(options = {}, dependencies = {}) {
  const inspection = await inspectExternalTrainingManifest(options, dependencies);
  yield* yieldVerifiedTrainingRecords(inspection);
}

export async function consumeExternalTrainingRecords(options, onRecord, dependencies = {}) {
  if (typeof onRecord !== "function") throw new TypeError("onRecord debe ser una función.");
  const inspection = await inspectExternalTrainingManifest(options, dependencies);
  let recordCount = 0;
  for await (const record of yieldVerifiedTrainingRecords(inspection)) {
    await onRecord(record);
    recordCount++;
  }
  return Object.freeze({
    status: "consumed",
    fileCount: inspection.fileCount,
    recordCount,
    totalVerifiedBytes: inspection.totalVerifiedBytes,
    manifestSha256: inspection.manifestSha256
  });
}

export function usageText() {
  return [
    "Lector verificado de archivos train externos (no inicia entrenamiento):",
    "  node scripts/read-external-training-manifest.mjs --manifest=RUTA/external-training-input-AAAA-MM-DD.manifest.json",
    "Verifica todos los hashes antes de exponer registros; transmite uno por uno sin cargar el corpus completo."
  ].join("\n");
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(usageText() + "\n");
    return;
  }
  assertExternalCorpusOperationDisabled("read-external-training-manifest.mjs");
  const inspection = await inspectExternalTrainingManifest(options);
  process.stdout.write(JSON.stringify({
    status: inspection.status,
    manifestSha256: inspection.manifestSha256,
    fileCount: inspection.fileCount,
    totalRecords: inspection.totalRecords,
    totalVerifiedBytes: inspection.totalVerifiedBytes,
    languagesWithDataCount: inspection.languagesWithDataCount,
    languagesWithoutData: inspection.languagesWithoutData,
    files: inspection.files
  }, null, 2) + "\n");
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
  main().catch((error) => {
    process.stderr.write(JSON.stringify({
      code: error?.code ?? "external-training-reader-error",
      message: String(error?.message ?? error)
    }) + "\n");
    process.exitCode = 1;
  });
}
