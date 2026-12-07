#!/usr/bin/env node
import { createHash } from "node:crypto";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA2 = resolve(HERE, "..");
const ROOT = resolve(AREA2, "..");
export const ALLOWLIST_PATH = resolve(ROOT, "1/data/external-corpus/authorized-literature-sources-v1.json");
export const TARGETS_PATH = resolve(AREA2, "data/source-corpus-intake/target-registry.json");
export const MANIFEST_PATH = resolve(AREA2, "data/external-training-sources/runtime30-approved-common-voice-sentence-collectors-v1.manifest.json");
export const DEFAULT_OUTPUT = resolve(AREA2, ".private-training-corpus/runtime30-approved-common-voice/v1");

export const COMMON_VOICE_REPOSITORY = "common-voice/common-voice";
export const COMMON_VOICE_COMMIT = "f7f266927a264bdaa0b4c9e495f8ab0bb4aba4b8";
export const EXPECTED_SOURCE_COUNT = 31;

const REGISTRY_ID = "RUNTIME-30-LITERATURE-TRAINING-2026-12-05";
const POLICY_ID = "OWNER-CC0-PD-TRAINING-2026-12-05";
const NEURAL_POLICY_ID = "OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06";
const MAX_FILE_BYTES = 65 * 1024 * 1024;
const MAX_TOTAL_BYTES = 125 * 1024 * 1024;
const MAX_LINE_CODE_POINTS = 5000;
const MIN_LINE_CODE_POINTS = 3;
const MAX_CONCURRENCY = 4;
const USER_AGENT = "DATA-244-RUNTIME30-Approved-Common-Voice-Intake/1.0";

function fail(message, code = "DATA244_VALIDATION_FAILED") {
  throw Object.assign(new Error(message), { code });
}
function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
export function gitBlobSha1(input) {
  const bytes = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}
function countCodePoints(value) {
  return Array.from(value).length;
}
function hasEmailLikeValue(value) {
  return /[\p{L}\p{N}.!#$%&'*+/=?^_\x60{|}~-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/u.test(value);
}
function hasPhoneLikeValue(value) {
  const matches = value.match(/(?:\+|00)?\d[\d\s()./-]{7,}\d/gu) ?? [];
  return matches.some(match => match.replace(/\D/gu, "").length >= 10);
}
function normalizeSentence(value) {
  return value.normalize("NFC").replace(/\u0000/gu, "").replace(/[\t ]+/gu, " ").trim();
}
function makeRawUrl(path) {
  return "https://raw.githubusercontent.com/" + COMMON_VOICE_REPOSITORY + "/" + COMMON_VOICE_COMMIT + "/" +
    path.split("/").map(encodeURIComponent).join("/");
}
function validateRawUrl(value) {
  let url;
  try { url = new URL(value); } catch { fail("URL Common Voice inválida.", "DATA244_SOURCE_URL_INVALID"); }
  if (url.protocol !== "https:" || url.hostname !== "raw.githubusercontent.com" ||
      url.search || url.hash ||
      !url.pathname.startsWith("/" + COMMON_VOICE_REPOSITORY + "/" + COMMON_VOICE_COMMIT + "/")) {
    fail("URL fuera del host/commit Common Voice aprobado.", "DATA244_SOURCE_URL_INVALID");
  }
}
function validateTargets(targetRegistry) {
  if (!isObject(targetRegistry) || targetRegistry.schemaVersion !== "1.0.0" ||
      targetRegistry.registryId !== "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97" ||
      targetRegistry.requiredLanguageCount !== 30 || targetRegistry.requiredVariantCount !== 97 ||
      !Array.isArray(targetRegistry.languages) || targetRegistry.languages.length !== 30) {
    fail("El registro objetivo no coincide con el catálogo 30/97.", "DATA244_TARGET_REGISTRY_INVALID");
  }
  const bases = new Map();
  const tagToBase = new Map();
  for (const row of targetRegistry.languages) {
    if (!isObject(row) || typeof row.baseLanguage !== "string" ||
        bases.has(row.baseLanguage) || !Array.isArray(row.targetVariantTags) ||
        row.targetVariantTags.length === 0) {
      fail("Fila base/tag duplicada o inválida en el catálogo 30/97.", "DATA244_TARGET_REGISTRY_INVALID");
    }
    const tags = Object.freeze([...row.targetVariantTags]);
    bases.set(row.baseLanguage, tags);
    for (const tag of tags) {
      if (typeof tag !== "string" || !tag.trim() || tagToBase.has(tag)) {
        fail("Tag objetivo vacío o duplicado.", "DATA244_TARGET_REGISTRY_INVALID");
      }
      tagToBase.set(tag, row.baseLanguage);
    }
  }
  if (tagToBase.size !== 97) fail("El catálogo debe contener 97 tags únicos.", "DATA244_TARGET_REGISTRY_INVALID");
  return Object.freeze({ bases, tagToBase, baseLanguageCount: bases.size, targetVariantCount: tagToBase.size });
}

export function selectArea1CommonVoiceSentenceCollectors(allowlist, targetRegistry, manifest, options = {}) {
  if (!isObject(allowlist) || allowlist.schemaVersion !== "1.0.0" ||
      allowlist.registryId !== REGISTRY_ID || allowlist.policyId !== POLICY_ID ||
      allowlist.neuralTrainingPolicyId !== NEURAL_POLICY_ID ||
      allowlist.neuralTrainingAllowed !== true ||
      allowlist.neuralCheckpointCreationAllowed !== true ||
      allowlist.neuralCheckpointPublicArtifactsAllowed !== false ||
      allowlist.neuralCheckpointRepositoryCommitAllowed !== false ||
      allowlist.requiredLanguageCount !== 30 ||
      !Array.isArray(allowlist.sources) || !Array.isArray(allowlist.deniedLicenses)) {
    fail("La allowlist neuronal de Área 1 no coincide con la política vigente.", "DATA244_AREA1_ALLOWLIST_INVALID");
  }
  const target = validateTargets(targetRegistry);
  if (!isObject(manifest) || manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== "runtime30-approved-common-voice-sentence-collectors" ||
      manifest.repository !== COMMON_VOICE_REPOSITORY ||
      manifest.commitSha !== COMMON_VOICE_COMMIT ||
      manifest.area1RegistryId !== allowlist.registryId ||
      manifest.area1PolicyId !== allowlist.policyId ||
      manifest.neuralTrainingPolicyId !== allowlist.neuralTrainingPolicyId ||
      manifest.approvedSourceCount !== EXPECTED_SOURCE_COUNT ||
      !Array.isArray(manifest.files) || manifest.files.length !== EXPECTED_SOURCE_COUNT ||
      !isObject(manifest.privacy) ||
      manifest.privacy.allowedField !== "sentence text only" ||
      manifest.privacy.excluded?.includes("audio") !== true ||
      !isObject(manifest.rights) || manifest.rights.license !== "CC0-1.0") {
    fail("El manifiesto Common Voice no coincide con su pin/perímetro aprobado.", "DATA244_SOURCE_MANIFEST_INVALID");
  }
  const candidates = allowlist.sources.filter(source =>
    source?.sourceType === "common-voice-sentence-collector" &&
    source?.sourceRepo === COMMON_VOICE_REPOSITORY
  );
  if (options.strictCounts !== false && candidates.length !== EXPECTED_SOURCE_COUNT) {
    fail("Cambió el número de recolectores Common Voice aprobados: " + candidates.length, "DATA244_ALLOWLIST_COUNT_CHANGED");
  }
  const allowById = new Map();
  const allowPaths = new Set();
  const languageBases = new Set();
  for (const source of candidates) {
    if (!isObject(source) || typeof source.sourceId !== "string" || !source.sourceId ||
        allowById.has(source.sourceId) || typeof source.path !== "string" ||
        !/^server\/data\/[^/]+\/sentence-collector\.txt$/u.test(source.path) ||
        source.sourceCommit !== COMMON_VOICE_COMMIT ||
        source.workLicense !== "CC0-1.0" || source.collectionLicense !== "CC0-1.0" ||
        source.cc0Verified !== true ||
        typeof source.locale !== "string" ||
        !target.bases.has(source.languageBase) ||
        (target.tagToBase.get(source.locale) !== undefined && target.tagToBase.get(source.locale) !== source.languageBase) ||
        allowPaths.has(source.path) ||
        !/^[0-9a-f]{40}$/u.test(source.blobSha ?? "") ||
        !Number.isInteger(source.blobSize) || source.blobSize < 1 || source.blobSize > MAX_FILE_BYTES) {
      fail("Recolector Common Voice fuera de la allowlist/licencia/hash/pin aprobado.", "DATA244_SOURCE_NOT_ALLOWLISTED");
    }
    allowById.set(source.sourceId, source);
    allowPaths.add(source.path);
    languageBases.add(source.languageBase);
  }
  if (languageBases.size !== 30) {
    fail("Los recolectores Common Voice aprobados no cubren las 30 bases.", "DATA244_ALLOWLIST_COVERAGE_INVALID");
  }
  const seenManifestIds = new Set();
  const manifestById = new Map();
  let totalBytes = 0;
  for (const entry of manifest.files) {
    if (!isObject(entry) || typeof entry.sourceId !== "string" ||
        typeof entry.languageBase !== "string" || typeof entry.locale !== "string" ||
        typeof entry.path !== "string" ||
        !/^[0-9a-f]{40}$/u.test(entry.gitBlobSha1 ?? "") ||
        !Number.isInteger(entry.sizeBytes) || entry.sizeBytes < 1 || entry.sizeBytes > MAX_FILE_BYTES ||
        seenManifestIds.has(entry.sourceId)) {
      fail("Entrada de archivo inválida/duplicada en el manifiesto Common Voice.", "DATA244_SOURCE_MANIFEST_INVALID");
    }
    const source = allowById.get(entry.sourceId);
    if (!source || source.path !== entry.path || source.languageBase !== entry.languageBase ||
        source.locale !== entry.locale || source.blobSha !== entry.gitBlobSha1 ||
        source.blobSize !== entry.sizeBytes) {
      fail("El manifiesto no reproduce el registro exacto aprobado por Área 1 para " + entry.sourceId, "DATA244_MANIFEST_ALLOWLIST_MISMATCH");
    }
    seenManifestIds.add(entry.sourceId);
    manifestById.set(entry.sourceId, Object.freeze({ ...entry }));
    totalBytes += entry.sizeBytes;
  }
  if (manifestById.size !== candidates.length || manifestById.size !== EXPECTED_SOURCE_COUNT ||
      totalBytes !== manifest.totalBytes || totalBytes > MAX_TOTAL_BYTES) {
    fail("El manifiesto Common Voice no cubre exactamente los 31 archivos o el total de bytes.", "DATA244_SOURCE_MANIFEST_INVALID");
  }
  const proofFiles = [
    { path:manifest.rights.licensePath, sha:manifest.rights.licenseBlobSha1, size:manifest.rights.licenseSizeBytes },
    { path:manifest.rights.repositoryReadmePath, sha:manifest.rights.repositoryReadmeBlobSha1, size:manifest.rights.repositoryReadmeSizeBytes }
  ];
  for (const proof of proofFiles) {
    if (typeof proof.path !== "string" || !/^[0-9a-f]{40}$/u.test(proof.sha ?? "") ||
        !Number.isInteger(proof.size) || proof.size < 1) {
      fail("Hash/tamaño de evidencia Common Voice inválido.", "DATA244_RIGHTS_MANIFEST_INVALID");
    }
  }
  if (manifest.rights.licensePath !== "server/data/LICENSE" ||
      manifest.rights.license !== "CC0-1.0" ||
      !/^https:\/\/commonvoice\.mozilla\.org\/terms\//u.test(manifest.rights.termsUrl ?? "") ||
      !/^https:\/\/common-voice\.github\.io\/common-voice-docs\//u.test(manifest.rights.sentenceGuidelinesUrl ?? "")) {
    fail("Las referencias de derechos Common Voice no coinciden con el perímetro aprobado.", "DATA244_RIGHTS_MANIFEST_INVALID");
  }
  return Object.freeze({
    allowlist,
    target,
    candidates: Object.freeze(candidates.map(source => Object.freeze({ ...source }))),
    filesBySourceId: manifestById,
    totalBytes,
    proofFiles: Object.freeze(proofFiles)
  });
}

async function fetchBytes(url, options = {}) {
  validateRawUrl(url);
  const fetchImpl = options.fetchImpl ?? fetch;
  const retries = options.retries ?? 2;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, {
        method: "GET",
        redirect: "error",
        headers: { accept: "*/*", "user-agent": USER_AGENT },
        signal: AbortSignal.timeout(options.timeoutMs ?? 60000)
      });
    } catch (error) {
      if (attempt < retries) {
        await (options.sleep ?? (ms => new Promise(resolvePromise => setTimeout(resolvePromise, ms))))(250 * (attempt + 1));
        continue;
      }
      fail("Fallo de red al adquirir Common Voice (" + String(error?.name ?? "network") + ").", "DATA244_NETWORK_FAILED");
    }
    if (!response.ok) {
      const status = response.status ?? 0;
      if ((status === 429 || status >= 500) && attempt < retries) {
        await (options.sleep ?? (ms => new Promise(resolvePromise => setTimeout(resolvePromise, ms))))(250 * (attempt + 1));
        continue;
      }
      fail("Common Voice respondió HTTP " + status + ".", "DATA244_HTTP_FAILED");
    }
    const responseUrl = response.url || url;
    validateRawUrl(responseUrl);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0) fail("Archivo Common Voice vacío.", "DATA244_EMPTY_SOURCE");
    return bytes;
  }
  fail("Se agotaron los reintentos Common Voice.", "DATA244_NETWORK_FAILED");
}

async function mapLimit(items, concurrency, callback) {
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_CONCURRENCY) {
    throw new RangeError("La concurrencia debe estar entre 1 y " + MAX_CONCURRENCY + ".");
  }
  const result = new Array(items.length);
  let next = 0;
  async function worker() {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      result[index] = await callback(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return result;
}

function decodeUtf8(bytes, label) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { fail(label + " no es UTF-8 válido.", "DATA244_INVALID_UTF8"); }
}

export function prepareCommonVoiceSentenceText(input, options = {}) {
  if (typeof input !== "string") throw new TypeError("El contenido Common Voice debe ser texto.");
  const maxLineCodePoints = options.maxLineCodePoints ?? MAX_LINE_CODE_POINTS;
  const minLineCodePoints = options.minLineCodePoints ?? MIN_LINE_CODE_POINTS;
  if (!Number.isInteger(maxLineCodePoints) || maxLineCodePoints < 10 || maxLineCodePoints > 50000 ||
      !Number.isInteger(minLineCodePoints) || minLineCodePoints < 1 || minLineCodePoints > 100) {
    throw new RangeError("Límites de línea Common Voice inválidos.");
  }
  const sourceText = input.replace(/^\uFEFF/u, "");
  const lines = sourceText.split(/\r\n|\n|\r/u);
  const records = [];
  const seenHashes = new Set();
  let blankLines = 0;
  let tooShortLines = 0;
  let tooLongLines = 0;
  let potentialPersonalDataLines = 0;
  let duplicateLines = 0;
  let controlCharacterLines = 0;
  let codePointCount = 0;

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const raw = lines[lineIndex] ?? "";
    if (!raw.trim()) {
      blankLines += 1;
      continue;
    }
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u.test(raw)) {
      controlCharacterLines += 1;
      continue;
    }
    const text = normalizeSentence(raw);
    const length = countCodePoints(text);
    if (length < minLineCodePoints) {
      tooShortLines += 1;
      continue;
    }
    if (length > maxLineCodePoints) {
      tooLongLines += 1;
      continue;
    }
    if (hasEmailLikeValue(text) || hasPhoneLikeValue(text)) {
      potentialPersonalDataLines += 1;
      continue;
    }
    const textSha256 = sha256(Buffer.from(text, "utf8"));
    if (seenHashes.has(textSha256)) {
      duplicateLines += 1;
      continue;
    }
    seenHashes.add(textSha256);
    records.push(Object.freeze({
      sourceLine: lineIndex + 1,
      text,
      codePointCount: length,
      textSha256
    }));
    codePointCount += length;
  }
  return Object.freeze({
    records: Object.freeze(records),
    audit: Object.freeze({
      lineCount: lines.length,
      blankLines,
      tooShortLines,
      tooLongLines,
      potentialPersonalDataLines,
      duplicateLines,
      controlCharacterLines,
      recordsAccepted: records.length,
      codePointCount,
      normalization: "NFC",
      segmentation: "one non-empty source line equals one sentence candidate; line boundaries retained"
    })
  });
}

export async function prepareRuntime30ApprovedCommonVoiceCollectors(options = {}, dependencies = {}) {
  const selected = selectArea1CommonVoiceSentenceCollectors(
    options.allowlist, options.targetRegistry, options.manifest,
    { strictCounts: dependencies.strictCounts !== false }
  );
  const limit = options.limit;
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > selected.candidates.length)) {
    throw new RangeError("limit debe estar entre 1 y el número de recolectores aprobados.");
  }
  const sources = limit ? selected.candidates.slice(0, limit) : selected.candidates;
  const fetchImpl = dependencies.fetchImpl ?? fetch;

  const proofReceipts = {};
  for (const proof of selected.proofFiles) {
    const bytes = await fetchBytes(makeRawUrl(proof.path), {
      fetchImpl, retries: options.retries ?? 2, timeoutMs:options.timeoutMs
    });
    if (bytes.length !== proof.size || gitBlobSha1(bytes) !== proof.sha) {
      fail("Hash/tamaño de evidencia CC0 Common Voice no coincide: " + proof.path, "DATA244_RIGHTS_PROOF_HASH_MISMATCH");
    }
    proofReceipts[proof.path] = {
      gitBlobSha1: proof.sha,
      sizeBytes: bytes.length
    };
    if (proof.path === "server/data/LICENSE") {
      const license = decodeUtf8(bytes, proof.path);
      if (!license.startsWith("CC0 1.0 Universal") ||
          !license.includes("4. Limitations and Disclaimers.") ||
          !license.includes("https://creativecommons.org/publicdomain/zero/1.0/")) {
        fail("El archivo LICENSE ya no contiene la evidencia CC0 esperada.", "DATA244_LICENSE_PROOF_INVALID");
      }
    }
  }

  const outputLanguageCoverage = new Map();
  const byLocale = {};
  const allRecords = [];
  let bytesAcquired = 0;
  const sourceAudits = await mapLimit(sources, options.concurrency ?? MAX_CONCURRENCY, async source => {
    const entry = selected.filesBySourceId.get(source.sourceId);
    const bytes = await fetchBytes(makeRawUrl(source.path), {
      fetchImpl, retries: options.retries ?? 2, timeoutMs:options.timeoutMs
    });
    if (bytes.length !== entry.sizeBytes || gitBlobSha1(bytes) !== entry.gitBlobSha1) {
      fail("Git blob SHA-1/tamaño no coincide para Common Voice " + source.sourceId + ".", "DATA244_BLOB_HASH_MISMATCH");
    }
    bytesAcquired += bytes.length;
    if (bytesAcquired > MAX_TOTAL_BYTES) fail("El lote Common Voice supera el límite total.", "DATA244_BYTE_BUDGET_EXCEEDED");
    const raw = decodeUtf8(bytes, source.sourceId);
    const prepared = prepareCommonVoiceSentenceText(raw, options);
    if (prepared.records.length === 0) {
      fail("La fuente Common Voice no contiene líneas elegibles después de la curación.", "DATA244_NO_ELIGIBLE_SENTENCES");
    }
    const exactTargetTag = selected.target.tagToBase.get(source.locale) === source.languageBase;
    const baseCount = (outputLanguageCoverage.get(source.languageBase) ?? 0) + prepared.records.length;
    outputLanguageCoverage.set(source.languageBase, baseCount);
    byLocale[source.locale] = (byLocale[source.locale] ?? 0) + prepared.records.length;

    const fileSha256 = sha256(bytes);
    const sourceReceipts = prepared.records.map(record => Object.freeze({
      schemaVersion: "1.0.0",
      datasetId: "runtime30-approved-common-voice-sentence-collectors",
      recordId: sha256(Buffer.from(source.sourceId + ":" + record.sourceLine + ":" + record.textSha256, "utf8")),
      sourceId: source.sourceId,
      languageBase: source.languageBase,
      sourceLocale: source.locale,
      targetVariantTag: exactTargetTag ? source.locale : null,
      exactTargetTagMatch: exactTargetTag,
      source: Object.freeze({
        repository: COMMON_VOICE_REPOSITORY,
        commit: COMMON_VOICE_COMMIT,
        path: source.path,
        fileGitBlobSha1: entry.gitBlobSha1,
        fileSha256,
        fileSizeBytes: bytes.length,
        sourceLine: record.sourceLine
      }),
      rights: Object.freeze({
        license: "CC0-1.0",
        area1RegistryId: selected.allowlist.registryId,
        area1PolicyId: selected.allowlist.policyId,
        runtime30PrivateTrainingApproved: true,
        licenseProofUrl: source.licenseProofUrl,
        termsProofUrl: source.termsProofUrl,
        sentenceGuidelinesUrl: source.sentencePolicyUrl,
        privacyScope: "sentence-text-only-no-speaker-or-demographic-metadata"
      }),
      content: Object.freeze({
        sha256: record.textSha256,
        codePointCount: record.codePointCount,
        normalization: "NFC",
        sentenceSegmentation: "source-line"
      }),
      text: record.text
    }));
    for (const receipt of sourceReceipts) allRecords.push(receipt);

    return Object.freeze({
      sourceId: source.sourceId,
      languageBase: source.languageBase,
      sourceLocale: source.locale,
      exactTargetTagMatch: exactTargetTag,
      fileBytes: bytes.length,
      fileSha256,
      lineCount: prepared.audit.lineCount,
      acceptedSentences: prepared.audit.recordsAccepted,
      acceptedCodePoints: prepared.audit.codePointCount,
      ...prepared.audit
    });
  });

  const duplicateRecordIds = new Set();
  const aggregate = {
    schemaVersion: "1.0.0",
    datasetId: "runtime30-approved-common-voice-sentence-collectors",
    status: sources.length === selected.candidates.length
      ? "prepared-external-sentence-data-candidate"
      : "partial-external-sentence-data-candidate",
    sourceRepository: COMMON_VOICE_REPOSITORY,
    sourceCommit: COMMON_VOICE_COMMIT,
    area1RegistryId: selected.allowlist.registryId,
    area1PolicyId: selected.allowlist.policyId,
    approvedSourceFiles: selected.candidates.length,
    sourceFilesPrepared: sourceAudits.length,
    bytesAcquired,
    acceptedSentences: allRecords.length,
    acceptedCodePoints: allRecords.reduce((sum, record) => sum + record.content.codePointCount, 0),
    sourceLineCount: sourceAudits.reduce((sum, source) => sum + source.lineCount, 0),
    blankLines: sourceAudits.reduce((sum, source) => sum + source.blankLines, 0),
    duplicateLines: sourceAudits.reduce((sum, source) => sum + source.duplicateLines, 0),
    tooShortLines: sourceAudits.reduce((sum, source) => sum + source.tooShortLines, 0),
    tooLongLines: sourceAudits.reduce((sum, source) => sum + source.tooLongLines, 0),
    potentialPersonalDataLines: sourceAudits.reduce((sum, source) => sum + source.potentialPersonalDataLines, 0),
    controlCharacterLines: sourceAudits.reduce((sum, source) => sum + source.controlCharacterLines, 0),
    baseLanguagesRepresented: outputLanguageCoverage.size,
    targetBaseLanguageCount: selected.target.baseLanguageCount,
    exactTargetLocalesRepresented: Object.keys(byLocale).length,
    exactTargetTagsRepresented: Object.keys(byLocale).filter(tag => selected.target.tagToBase.has(tag)).length,
    targetVariantCount: selected.target.targetVariantCount,
    byBaseLanguage: Object.fromEntries([...outputLanguageCoverage].sort(([a],[b]) => a.localeCompare(b))),
    byExactLocale: Object.freeze(byLocale),
    perSource: Object.freeze(sourceAudits),
    rightsProofReceipts: Object.freeze(proofReceipts),
    regionalVariantCoverage: "exact-source-locale-only-no-inference",
    runtime30TrainingEligibility: "approved-by-area1-owner-allowlist-for-private-training",
    data30OwnedCorpusEffect: "none-external-source-only",
    productRuntimeIntake: false,
    rawTextIncludedInAggregateReport: false,
    neuralTrainingPerformedByAdapter: false,
    independentGoldValidation: false,
    limitations: Object.freeze([
      "Only the 31 exact Common Voice sentence-collector files already in the Area 1 allowlist are acquired.",
      "Each non-empty source line is treated as a sentence candidate; no speaker/audio or demographic fields are downloaded.",
      "The CC0 source licence and Area 1 allowlist are verified; the dataset terms and sentence guidelines remain source references.",
      "Potential email/phone-like lines, malformed control characters, outlier lengths and exact duplicates are excluded; this automated screen is not a complete privacy/legal audit.",
      "The records are external and do not increase the project-owned DATA-30 writing inventory.",
      "The adapter prepares data only; the canonical Area 1 workflow owns actual model training."
    ])
  };

  const outputRoot = options.outputRoot ? resolve(options.outputRoot) : null;
  if (outputRoot) {
    await mkdir(dirname(outputRoot), { recursive: true, mode: 0o700 });
    await chmod(dirname(outputRoot), 0o700);
    try {
      await mkdir(outputRoot, { recursive: false, mode: 0o700 });
    } catch (error) {
      if (error?.code === "EEXIST") fail("El staging Common Voice ya existe; no se sobrescriben datos.", "DATA244_OUTPUT_ALREADY_EXISTS");
      throw error;
    }
    try {
      const jsonl = allRecords.map(record => JSON.stringify(record)).join("\n") + "\n";
      await writeFile(resolve(outputRoot, "prepared-training.jsonl"), jsonl, { encoding: "utf8", flag: "wx", mode: 0o600 });
      await writeFile(resolve(outputRoot, "aggregate-report.json"), JSON.stringify(aggregate, null, 2) + "\n", {
        encoding: "utf8", flag: "wx", mode: 0o600
      });
    } catch (error) {
      await rm(outputRoot, { recursive: true, force: true });
      throw error;
    }
  }
  return Object.freeze({ ...aggregate, outputPrepared: Boolean(outputRoot) });
}

export function parseArguments(argv) {
  const values = new Map();
  for (const arg of argv) {
    if (arg === "--help") {
      if (values.has("help")) throw new Error("Opción --help repetida.");
      values.set("help", true);
      continue;
    }
    const match = /^(--output|--limit|--concurrency|--retries)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1])) throw new Error("Opción desconocida o duplicada: " + arg);
    values.set(match[1], match[2]);
  }
  if (values.has("help")) return Object.freeze({ help: true });
  const result = {
    outputRoot: resolve(values.get("--output") ?? DEFAULT_OUTPUT),
    limit: values.has("--limit") ? Number(values.get("--limit")) : undefined,
    concurrency: values.has("--concurrency") ? Number(values.get("--concurrency")) : MAX_CONCURRENCY,
    retries: values.has("--retries") ? Number(values.get("--retries")) : 2
  };
  if (result.limit !== undefined && (!Number.isInteger(result.limit) || result.limit < 1 || result.limit > EXPECTED_SOURCE_COUNT)) {
    throw new RangeError("--limit debe estar entre 1 y 31.");
  }
  if (!Number.isInteger(result.concurrency) || result.concurrency < 1 || result.concurrency > MAX_CONCURRENCY) {
    throw new RangeError("--concurrency debe estar entre 1 y 4.");
  }
  if (!Number.isInteger(result.retries) || result.retries < 0 || result.retries > 5) {
    throw new RangeError("--retries debe estar entre 0 y 5.");
  }
  return Object.freeze(result);
}

async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write([
      "DATA-244 — adquirir recolectores de frases CC0 de Common Voice ya aprobados por Área 1",
      "Uso: node scripts/prepare-runtime30-approved-common-voice.mjs [--output=PATH] [--limit=N] [--concurrency=1..4]",
      "Solo frase escrita; sin audio ni metadatos de hablantes. Los textos se guardan únicamente en staging privado."
    ].join("\n") + "\n");
    return;
  }
  const [allowlistText, targetText, manifestText] = await Promise.all([
    readFile(ALLOWLIST_PATH, "utf8"),
    readFile(TARGETS_PATH, "utf8"),
    readFile(MANIFEST_PATH, "utf8")
  ]);
  const result = await prepareRuntime30ApprovedCommonVoiceCollectors({
    ...args,
    allowlist: JSON.parse(allowlistText),
    targetRegistry: JSON.parse(targetText),
    manifest: JSON.parse(manifestText)
  });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write("DATA-244: " + String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
