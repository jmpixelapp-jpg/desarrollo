#!/usr/bin/env node
/**
 * DATA-30 — authenticated Mozilla Data Collective v27.0 private intake.
 * Downloads only explicitly selected registered CC0 datasets, extracts only
 * validated_sentences.tsv, discards the archive, and never publishes raw text.
 */
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdir, readFile, mkdtemp, realpath, rm, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import {
  prepareExternalTrainingRecords, trainCharacterNgramProfiles,
  validateCommonVoiceLicenseManifest
} from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed, assertArea2CommonVoicePreparedRecords } from "./external-training-source-policy.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
export const MDC_API_BASE = "https://mozilladatacollective.com/api";
export const MAX_ARCHIVE_BYTES = 2 * 1024 * 1024 * 1024;
export const MAX_SENTENCE_TSV_BYTES = 512 * 1024 * 1024;
export const DEFAULT_TAGS = Object.freeze(["nn-NO","nb-NO","he","ko","da","vi","hi"]);

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Common Voice: " + message);
}
function within(root, candidate) {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}
function sha256(bytes) { return createHash("sha256").update(bytes).digest("hex"); }
function validId(value) { return typeof value === "string" && /^[a-z0-9][a-z0-9._-]{0,100}$/iu.test(value); }

export function parseCommonVoiceTagSelection(value, approvedLocales) {
  const raw = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  const tags = raw.map(item => String(item).trim()).filter(Boolean);
  invariant(tags.length > 0, "indica al menos un tag regional exacto.");
  invariant(tags.length <= 7, "el lote supera la cuota diaria máxima de siete datasets.");
  invariant(new Set(tags).size === tags.length, "hay tags duplicados en la selección.");
  const allowed = new Set(approvedLocales.map(item => item.languageTag));
  for (const tag of tags) invariant(allowed.has(tag), "el tag no tiene un dataset v27.0 CC0 registrado: " + tag);
  return tags;
}

export function buildCommonVoiceV27LicenseManifest(approvedLocales, selectedTags) {
  const byTag = new Map(approvedLocales.map(item => [item.languageTag, item]));
  return {
    schemaVersion: "1.0.0",
    provider: "Mozilla Data Collective",
    release: "v27.0",
    datasets: selectedTags.map(languageTag => {
      const item = byTag.get(languageTag);
      invariant(item && item.license === "CC0-1.0" && item.release === "v27.0",
        "falta la evidencia CC0 exacta del locale " + languageTag + ".");
      return {
        languageTag, datasetUrl: item.datasetUrl, license: item.license, verifiedAt: item.verifiedAt
      };
    })
  };
}


/** Build a credential-free metadata plan; this never downloads or counts data as acquired. */
export function buildCommonVoiceV27AcquisitionPlan(approvedLocales, targetTags, {
  maxDatasetsPerBatch = 7, maxArchiveBytes = MAX_ARCHIVE_BYTES
} = {}) {
  invariant(Array.isArray(approvedLocales) && Array.isArray(targetTags),
    "el plan requiere locales registrados y tags objetivo exactos.");
  invariant(Number.isSafeInteger(maxDatasetsPerBatch) && maxDatasetsPerBatch >= 1 && maxDatasetsPerBatch <= 7,
    "el tamaño máximo de lote debe estar entre 1 y 7.");
  invariant(Number.isSafeInteger(maxArchiveBytes) && maxArchiveBytes > 0,
    "el límite de bytes por archivo no es válido.");
  invariant(targetTags.every(tag => typeof tag === "string" && tag.trim() === tag && tag.length > 0),
    "los tags objetivo deben ser strings exactos no vacíos.");
  invariant(new Set(targetTags).size === targetTags.length,
    "la lista de tags objetivo contiene duplicados.");
  const exactTargets = [...targetTags].sort();
  const byTag = new Map();
  for (const item of approvedLocales) {
    if (!item || typeof item.languageTag !== "string" || byTag.has(item.languageTag)) {
      throw new Error("El catálogo Common Voice contiene tags ausentes o duplicados.");
    }
    byTag.set(item.languageTag, item);
  }
  const eligible = [], oversized = [], missing = [];
  for (const languageTag of exactTargets) {
    const item = byTag.get(languageTag);
    if (!item || item.release !== "v27.0" || item.license !== "CC0-1.0" ||
        typeof item.datasetId !== "string" || !/^[A-Za-z0-9_-]+$/u.test(item.datasetId) ||
        item.datasetUrl !== "https://mozilladatacollective.com/datasets/" + item.datasetId ||
        !/^[a-z]{2,3}(?:-[A-Z]{2})?$/u.test(item.languageTag ?? "") ||
        !Number.isSafeInteger(item.packageSizeBytes) || item.packageSizeBytes <= 0 ||
        typeof item.baseLanguage !== "string" ||
        item.baseLanguage !== (item.languageTag === "nb-NO" || item.languageTag === "nn-NO" ? "no" : item.languageTag.split("-")[0])) {
      missing.push(languageTag);
      continue;
    }
    const candidate = {
      languageTag, baseLanguage: item.baseLanguage, datasetId: item.datasetId,
      datasetUrl: item.datasetUrl, license: item.license, release: item.release,
      packageSizeBytes: item.packageSizeBytes
    };
    if (item.packageSizeBytes > maxArchiveBytes) oversized.push(candidate);
    else eligible.push(candidate);
  }
  const bySize = (a,b) => a.packageSizeBytes-b.packageSizeBytes || a.languageTag.localeCompare(b.languageTag);
  eligible.sort(bySize);
  oversized.sort(bySize);
  const batches = [];
  for (let i=0;i<eligible.length;i+=maxDatasetsPerBatch) {
    const datasets=eligible.slice(i,i+maxDatasetsPerBatch);
    batches.push({batch:batches.length+1,datasets,datasetCount:datasets.length,
      estimatedArchiveBytes:datasets.reduce((sum,item)=>sum+item.packageSizeBytes,0)});
  }
  return {
    schemaVersion:"data30-common-voice-v27-acquisition-plan/1.0.0",
    status:"metadata-plan-only-no-download", provider:"Mozilla Data Collective", release:"v27.0",
    licenseRequired:"CC0-1.0", targetTagCount:exactTargets.length,
    cataloguedEligibleTagCount:eligible.length, oversizedTagCount:oversized.length,
    missingOrUnverifiedTagCount:missing.length, maxArchiveBytesPerDataset:maxArchiveBytes,
    maxDatasetsPerBatch, estimatedEligibleArchiveBytes:eligible.reduce((sum,item)=>sum+item.packageSizeBytes,0),
    batches, oversized, missingTargetTags:missing,
    acquiredDatasets:0, importedDatasets:0, trainingSamples:0, apiKeyRequiredForActualDownload:true,
    privacy:{sourceTextIncluded:false,audioIncluded:false,speakerMetadataIncluded:false}
  };
}

async function safeRegistry() {
  const path = resolve(HERE, "../data/external-training-sources/registry.json");
  const info = await lstat(path);
  invariant(!info.isSymbolicLink() && info.isFile() && info.size <= 8 * 1024 * 1024,
    "el registro de fuentes no es un archivo regular válido.");
  const registry = JSON.parse(await readFile(path, "utf8"));
  invariant(registry.schemaVersion === "1.0.0" && registry.registryId === "AREA2-EXTERNAL-TRAINING-SOURCES",
    "el registro externo no coincide con el esquema esperado.");
  const source = registry.sources.find(item => item.datasetId === "mozilla-common-voice");
  invariant(source?.status === "approved-text-only-bulk-directory-import" && source.verifiedRelease === "v27.0" &&
    source.license === "CC0-1.0" && source.importFields?.length === 1 && source.importFields[0] === "sentence",
    "la política específica Common Voice v27.0 ya no coincide con el registro.");
  return source;
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error("MDC API HTTP " + response.status + " para " + new URL(url).pathname + ".");
  return response.json();
}

async function verifyDatasetDetail(item) {
  const detail = await requestJson(MDC_API_BASE + "/datasets/" + encodeURIComponent(item.datasetId), {
    headers: { Accept: "application/json", "User-Agent": "DATA-30-Common-Voice-v27-Private-Intake/1.0" }
  });
  invariant(detail && detail.id === item.datasetId && detail.name === item.title &&
    detail.locale === item.languageTag && detail.licenseAbbreviation === "CC0-1.0" &&
    detail.task === "ASR" && detail.format === "MP3" && detail.datasetUrl === item.datasetUrl,
    "los metadatos actuales del dataset no coinciden con el catálogo fijado para " + item.languageTag + ".");
  invariant(typeof detail.filename === "string" && detail.filename.endsWith(".tar.gz") &&
    Number.isSafeInteger(detail.sizeBytes) && detail.sizeBytes > 0 && detail.sizeBytes <= MAX_ARCHIVE_BYTES,
    "el archivo del locale " + item.languageTag + " supera el límite de descarga o no es válido.");
  return detail;
}

async function downloadArchive(detail, apiKey, targetPath) {
  const session = await requestJson(MDC_API_BASE + "/datasets/" + encodeURIComponent(detail.id) + "/download", {
    method: "POST",
    headers: { Authorization: "Bearer " + apiKey, Accept: "application/json", "Content-Type": "application/json",
      "User-Agent": "DATA-30-Common-Voice-v27-Private-Intake/1.0" },
    body: "{}"
  });
  invariant(typeof session.downloadUrl === "string" && typeof session.filename === "string" &&
    session.filename === detail.filename && Number(session.sizeBytes) === detail.sizeBytes &&
    typeof session.checksum === "string" && /^[a-f0-9]{64}$/iu.test(session.checksum),
    "MDC no devolvió URL, tamaño, nombre y checksum SHA-256 completos.");
  const signed = new URL(session.downloadUrl);
  invariant(signed.protocol === "https:" && !signed.username && !signed.password,
    "MDC devolvió una URL de descarga no HTTPS o con credenciales embebidas.");
  const response = await fetch(signed, { redirect: "follow", headers: { "User-Agent": "DATA-30-Common-Voice-v27-Private-Intake/1.0" } });
  invariant(response.ok && response.body, "falló la descarga del archivo de Common Voice.");
  const finalUrl = new URL(response.url || signed.href);
  invariant(finalUrl.protocol === "https:" && !finalUrl.username && !finalUrl.password,
    "la descarga redirigió a una URL no HTTPS.");
  await pipeline(Readable.fromWeb(response.body), createWriteStream(targetPath, { flags: "wx", mode: 0o600 }));
  const info = await stat(targetPath);
  invariant(info.size === detail.sizeBytes, "el tamaño descargado no coincide con MDC.");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(targetPath)) hash.update(chunk);
  const actualHash = hash.digest("hex");
  invariant(actualHash === session.checksum.toLowerCase(), "el SHA-256 del archivo descargado no coincide con MDC.");
  return { bytes: info.size, sha256: actualHash, finalHost: finalUrl.hostname, filename: session.filename };
}

async function listValidatedSentenceMembers(archivePath) {
  const child = spawn("tar", ["-tzf", archivePath], { stdio: ["ignore", "pipe", "pipe"] });
  const closed = once(child, "close");
  let buffer = "";
  const matches = [];
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => { stderr += chunk; if (stderr.length > 8192) stderr = stderr.slice(-8192); });
  child.stdout.setEncoding("utf8");
  for await (const chunk of child.stdout) {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/u);
    buffer = lines.pop() ?? "";
    for (const line of lines) if (line && line.split("/").at(-1) === "validated_sentences.tsv") matches.push(line);
  }
  if (buffer && buffer.split("/").at(-1) === "validated_sentences.tsv") matches.push(buffer);
  const [code] = await closed;
  invariant(code === 0, "tar no pudo listar el archivo: " + stderr.slice(0, 1000));
  invariant(matches.length === 1, "se esperaba exactamente un validated_sentences.tsv; encontrados: " + matches.length + ".");
  const member = matches[0];
  invariant(!member.startsWith("/") && !member.split("/").includes("..") && !member.includes("\\"),
    "la ruta del miembro tar no es segura.");
  return member;
}

async function extractMemberToFile(archivePath, member, outputPath) {
  const child = spawn("tar", ["-xOzf", archivePath, "--", member], { stdio: ["ignore", "pipe", "pipe"] });
  const closed = once(child, "close");
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => { stderr += chunk; if (stderr.length > 8192) stderr = stderr.slice(-8192); });
  await pipeline(child.stdout, createWriteStream(outputPath, { flags: "wx", mode: 0o600 }));
  const [code] = await closed;
  invariant(code === 0, "tar no pudo leer validated_sentences.tsv: " + stderr.slice(0, 1000));
  const info = await stat(outputPath);
  invariant(info.size > 0 && info.size <= MAX_SENTENCE_TSV_BYTES, "validated_sentences.tsv vacío o mayor de 512 MiB.");
  return info.size;
}

async function readUtf8(path, maxBytes) {
  const info = await lstat(path);
  invariant(!info.isSymbolicLink() && info.isFile() && info.size > 0 && info.size <= maxBytes,
    "el TSV no es un archivo regular o supera el límite.");
  return new TextDecoder("utf-8", { fatal: true }).decode(await readFile(path));
}
async function writePrivate(path, content) {
  invariant(within(PRIVATE_ROOT, resolve(path)), "la salida se escapó del workspace privado.");
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
}

export async function acquireCommonVoiceV27Batch({ tags = DEFAULT_TAGS, apiKey = process.env.MDC_API_KEY, runId = "cv-v27-pilot" } = {}) {
  invariant(typeof apiKey === "string" && apiKey.trim().length > 20, "falta MDC_API_KEY; configura la credencial como secreto de Actions, nunca en el repositorio.");
  invariant(validId(runId), "runId inválido.");
  assertArea2ExternalDatasetAllowed("mozilla-common-voice", "text-import");
  assertArea2ExternalDatasetAllowed("mozilla-common-voice", "training");
  const source = await safeRegistry();
  const approvedLocales = source.releaseDiscovery?.verifiedPublishedLocales ?? [];
  const selectedTags = parseCommonVoiceTagSelection(tags, approvedLocales);
  const manifest = buildCommonVoiceV27LicenseManifest(approvedLocales, selectedTags);
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  validateCommonVoiceLicenseManifest(manifest, { catalog, datasetVersion: "v27.0", requiredTags: selectedTags });

  const rootInfo = await lstat(PRIVATE_ROOT).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
  if (rootInfo) invariant(!rootInfo.isSymbolicLink() && rootInfo.isDirectory(), "workspace privado inseguro.");
  else await mkdir(PRIVATE_ROOT, { recursive: true, mode: 0o700 });
  const tempRoot = await mkdtemp(join(PRIVATE_ROOT, ".cv-v27-"));
  const outputRoot = resolve(PRIVATE_ROOT, "mozilla-common-voice", "v27.0-" + runId);
  await mkdir(outputRoot, { recursive: true, mode: 0o700 });
  const allRows = [];
  const fileReceipts = [];
  let totalSourceTsvBytes = 0;
  try {
    for (const tag of selectedTags) {
      const item = approvedLocales.find(value => value.languageTag === tag);
      const detail = await verifyDatasetDetail(item);
      const attestation = manifest.datasets.find(value => value.languageTag === tag);
      const archivePath = resolve(tempRoot, tag.replace(/[^a-z0-9-]/giu, "_") + ".tar.gz");
      const tsvPath = resolve(tempRoot, tag.replace(/[^a-z0-9-]/giu, "_") + "-validated_sentences.tsv");
      const downloaded = await downloadArchive(detail, apiKey.trim(), archivePath);
      const member = await listValidatedSentenceMembers(archivePath);
      const tsvBytes = await extractMemberToFile(archivePath, member, tsvPath);
      const tsv = await readUtf8(tsvPath, MAX_SENTENCE_TSV_BYTES);
      const { parseCommonVoiceValidatedSentencesTsv } = await import("./prepare-external-training-corpus.mjs");
      const rows = parseCommonVoiceValidatedSentencesTsv(tsv, {
        language: tag, datasetVersion: "v27.0", sourceNamespace: member, sourceUrl: attestation.datasetUrl
      });
      allRows.push(...rows);
      totalSourceTsvBytes += tsvBytes;
      fileReceipts.push({
        languageTag: tag, baseLanguage: item.baseLanguage, datasetId: item.datasetId,
        datasetUrl: item.datasetUrl, license: "CC0-1.0", release: "v27.0",
        archiveBytes: downloaded.bytes, archiveSha256: downloaded.sha256,
        sourceArchiveHost: downloaded.finalHost, validatedSentencesMember: member,
        validatedSentencesBytes: tsvBytes, eligibleSentences: rows.length,
        audioImported: false, speakerMetadataImported: false
      });
      await rm(archivePath, { force: true });
      await rm(tsvPath, { force: true });
    }
    invariant(allRows.length > 0, "no se encontraron frases elegibles en el lote.");
    const prepared = prepareExternalTrainingRecords(allRows, {
      datasetId: "mozilla-common-voice", datasetVersion: "v27.0", catalog
    });
    assertArea2CommonVoicePreparedRecords(prepared.accepted);
    const model = trainCharacterNgramProfiles(prepared.accepted);
    model.datasets = ["mozilla-common-voice@v27.0"];
    model.licenses = ["cc0-1.0"];
    model.trainingOnly = true;
    const presentTags = [...new Set(prepared.accepted.map(item => item.languageTag))].sort();
    const expectedTags = catalog.targets.map(item => item.languageTag).sort();
    const presentLanguages = Object.keys(prepared.report.languages).sort();
    const expectedLanguages = [...catalog.packages.keys()].sort();
    const report = {
      schemaVersion: "1.0.0", datasetId: "mozilla-common-voice", datasetVersion: "v27.0",
      runId, selectedTags, importedTags: presentTags, importedLanguages: presentLanguages,
      missingLanguages: expectedLanguages.filter(value => !presentLanguages.includes(value)),
      missingTargetTags: expectedTags.filter(value => !presentTags.includes(value)),
      datasetCount: fileReceipts.length, sourceFiles: fileReceipts,
      sourceTsvBytes: totalSourceTsvBytes, acceptedDocuments: prepared.accepted.length,
      rejectedDocuments: prepared.rejected.length, duplicateTexts: prepared.duplicates.length,
      languageCounts: prepared.report.languages, languageTagCounts: prepared.report.languageTags,
      trainedLanguages: Object.entries(model.languages).filter(([,value]) => value.status === "trained-provisional").map(([language]) => language),
      lowVolumeLanguages: Object.entries(model.languages).filter(([,value]) => value.status !== "trained-provisional").map(([language]) => language),
      modelType: model.modelType, holdoutEvaluation: model.holdoutEvaluation,
      audioIncluded: false, speakerIdentifiersIncluded: false, demographicMetadataIncluded: false,
      sourceTextIncludedInReport: false, trainingOnly: true, data30InventoryEffect: "none",
      productRuntimeEffect: "none", gateEffect: "none"
    };
    const reportPath = resolve(outputRoot, "preparation-report.json");
    const modelPath = resolve(outputRoot, "character-ngram-profiles.json");
    const preparedPath = resolve(outputRoot, "prepared-training.jsonl");
    await writePrivate(reportPath, JSON.stringify(report, null, 2) + "\n");
    await writePrivate(modelPath, JSON.stringify(model, null, 2) + "\n");
    await writePrivate(preparedPath, prepared.accepted.map(item => JSON.stringify(item)).join("\n") + "\n");
    return { ...report, reportPath, modelPath, preparedPath };
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
}

function parseArgs(argv) {
  const result = { tags: DEFAULT_TAGS, runId: "cv-v27-pilot" };
  for (let i=0;i<argv.length;i+=1) {
    const arg=argv[i], value=argv[i+1];
    if (arg === "--help") { result.help=true; break; }
    if (arg === "--plan") { result.plan=true; continue; }
    if (!value || value.startsWith("--")) throw new Error("Falta valor para " + arg + ".");
    if (arg === "--tags") result.tags=value;
    else if (arg === "--run-id") result.runId=value;
    else throw new Error("Opción no reconocida: " + arg);
    i+=1;
  }
  return result;
}
async function main() {
  const args=parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("node acquire-common-voice-v27-private-batch.mjs --plan\nMDC_API_KEY=<secret> node acquire-common-voice-v27-private-batch.mjs --tags nn-NO,nb-NO,he,ko,da,vi,hi --run-id pilot-01\n");
    return;
  }
  if (args.plan) {
    const source=await safeRegistry();
    const catalog=await loadArea2SourceCorpusTargetCatalog();
    const plan=buildCommonVoiceV27AcquisitionPlan(
      source.releaseDiscovery?.verifiedPublishedLocales ?? [],
      catalog.targets.map(item=>item.languageTag)
    );
    process.stdout.write(JSON.stringify(plan,null,2)+"\n");
    return;
  }
  const report=await acquireCommonVoiceV27Batch(args);
  const { reportPath, modelPath, preparedPath, ...safeReport }=report;
  process.stdout.write(JSON.stringify({ ...safeReport, reportPath, modelPath, preparedPath },null,2)+"\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
