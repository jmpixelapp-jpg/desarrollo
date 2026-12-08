#!/usr/bin/env node
/** DATA-189: pinned HeQ answerable Hebrew QA pairs; context and QA UUIDs are never persisted. */
import { createHash } from "node:crypto";
import { lstat, mkdir, realpath, writeFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { PRIVATE_ROOT, parseHeqDatasetRows, prepareExternalTrainingRecords } from "./prepare-external-training-corpus.mjs";
import { assertArea2ExternalDatasetAllowed } from "./external-training-source-policy.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

export const HEQ_REVISION = "f46d2ff1b796a95e897530f167ae0d5bed123fe1";
export const HEQ_TRAIN_FILE = "data/data v1.1/train v1.1.json";
export const HEQ_TRAIN_FILE_BYTES = 14245767;
export const HEQ_TRAIN_FILE_SHA256 = "b0e38250e7428ae44e4738473ef6ad7862d6151c2c7cdea49419ade8664404e4";
export const HEQ_TRAIN_ARTICLES = 3798;
export const HEQ_TRAIN_QUESTIONS = 27142;
export const HEQ_ANSWERABLE_QUESTIONS = 19654;
export const HEQ_UNANSWERABLE_QUESTIONS = 7488;
export const HEQ_GEEKTIME_ARTICLES = 2317;
export const HEQ_GEEKTIME_QUESTIONS = 13622;
export const HEQ_GEEKTIME_ANSWERABLE = 9667;
export const HEQ_GEEKTIME_UNANSWERABLE = 3955;
export const HEQ_DOWNLOAD_URL = "https://raw.githubusercontent.com/NNLP-IL/Hebrew-Question-Answering-Dataset/" +
  HEQ_REVISION + "/data/data%20v1.1/train%20v1.1.json";
export const HEQ_SOURCE_PAGE = "https://github.com/NNLP-IL/Hebrew-Question-Answering-Dataset/blob/" +
  HEQ_REVISION + "/data/data%20v1.1/train%20v1.1.json";

const USER_AGENT = "MotorLiterario-DATA-189-HeQ-Intake/1.0";
const MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;
const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const within = (root, candidate) => {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
};
const fail = message => { throw new Error("DATA-189 HeQ intake: " + message); };

async function ensurePrivateDirectory(path) {
  await mkdir(path, { recursive: true, mode: 0o700 });
  const info = await lstat(path);
  if (info.isSymbolicLink() || !info.isDirectory()) fail("el destino privado no es un directorio real.");
  const canonical = await realpath(path);
  const root = await realpath(PRIVATE_ROOT);
  if (!within(root, canonical)) fail("el destino resuelve fuera del almacenamiento privado.");
  return canonical;
}

async function writePrivate(path, content) {
  try {
    const info = await lstat(path);
    if (info.isSymbolicLink() || !info.isFile()) fail("el archivo privado existente no es regular.");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  await writeFile(path, content, { encoding: "utf8", mode: 0o600 });
}

export async function downloadPinnedHeqJson({ fetchImpl = globalThis.fetch } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl debe ser una función.");
  const response = await fetchImpl(HEQ_DOWNLOAD_URL, {
    redirect: "follow",
    headers: { accept: "application/json, application/octet-stream", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(120000)
  });
  if (!response.ok) fail("la descarga fijada devolvió HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || HEQ_DOWNLOAD_URL);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "raw.githubusercontent.com" ||
      finalUrl.pathname !== new URL(HEQ_DOWNLOAD_URL).pathname) {
    fail("la descarga redirigió fuera del archivo raw fijado.");
  }
  const declaredHeader = response.headers?.get?.("content-length");
  const declared = declaredHeader === null || declaredHeader === undefined ? null : Number(declaredHeader);
  // Content-Length may describe the compressed transfer representation; the
  // decoded body is pinned by exact byte count and SHA-256 below.
  if (declared !== null && (!Number.isSafeInteger(declared) || declared <= 0 || declared > MAX_DOWNLOAD_BYTES)) {
    fail("Content-Length está fuera del límite seguro de descarga.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > MAX_DOWNLOAD_BYTES || bytes.length !== HEQ_TRAIN_FILE_BYTES) {
    fail("el JSON train está vacío o su tamaño no coincide con el pin.");
  }
  const actualHash = sha256(bytes);
  if (actualHash !== HEQ_TRAIN_FILE_SHA256) fail("SHA-256 del JSON train no coincide con la revisión fijada.");
  return { bytes, finalHost: finalUrl.hostname, sha256: actualHash };
}

function countHeqQuestions(payload) {
  const result = { articles: 0, questions: 0, answerable: 0, unanswerable: 0, bySource: {} };
  for (const article of payload.data ?? []) {
    result.articles += 1;
    const source = article?.source ?? "unknown";
    result.bySource[source] ??= { articles: 0, questions: 0, answerable: 0, unanswerable: 0 };
    result.bySource[source].articles += 1;
    for (const paragraph of article?.paragraphs ?? []) for (const qa of paragraph?.qas ?? []) {
      result.questions += 1;
      result.bySource[source].questions += 1;
      if (qa?.is_impossible === true) {
        result.unanswerable += 1;
        result.bySource[source].unanswerable += 1;
      } else if (qa?.is_impossible === false && Array.isArray(qa.answers) && qa.answers.some(a => typeof a?.text === "string" && a.text.trim())) {
        result.answerable += 1;
        result.bySource[source].answerable += 1;
      }
    }
  }
  return result;
}

export async function acquireHeqDatasetTraining({ fetchImpl = globalThis.fetch } = {}) {
  const policy = assertArea2ExternalDatasetAllowed("heq-dataset", "text-import");
  if (policy.revision !== HEQ_REVISION || policy.license !== "CC-BY-4.0") fail("la política de origen no coincide con el pin.");
  const { bytes, finalHost, sha256: sourceSha256 } = await downloadPinnedHeqJson({ fetchImpl });
  let payload;
  try { payload = JSON.parse(bytes.toString("utf8")); } catch { fail("el archivo fijado no contiene JSON UTF-8 válido."); }
  if (payload?.version !== "v1.1" || !Array.isArray(payload.data)) fail("el esquema del dataset no coincide con v1.1.");
  const sourceCounts = countHeqQuestions(payload);
  const geektime = sourceCounts.bySource.Geektime;
  if (sourceCounts.articles !== HEQ_TRAIN_ARTICLES || sourceCounts.questions !== HEQ_TRAIN_QUESTIONS ||
      sourceCounts.answerable !== HEQ_ANSWERABLE_QUESTIONS || sourceCounts.unanswerable !== HEQ_UNANSWERABLE_QUESTIONS ||
      !geektime || geektime.articles !== HEQ_GEEKTIME_ARTICLES ||
      geektime.questions !== HEQ_GEEKTIME_QUESTIONS ||
      geektime.answerable !== HEQ_GEEKTIME_ANSWERABLE ||
      geektime.unanswerable !== HEQ_GEEKTIME_UNANSWERABLE) {
    fail("los recuentos globales y del subconjunto Geektime no coinciden con el manifiesto fijado.");
  }
  const sourceRows = parseHeqDatasetRows(payload, {
    datasetVersion: HEQ_REVISION, sourceRevision: HEQ_REVISION,
    sourceUrl: "https://raw.githubusercontent.com/NNLP-IL/Hebrew-Question-Answering-Dataset/" + HEQ_REVISION + "/data/data%20v1.1/train%20v1.1.json"
  });
  if (sourceRows.length !== HEQ_GEEKTIME_ANSWERABLE || sourceRows.some(row => row.collection !== "Geektime")) fail("el parser no produjo exactamente las preguntas answerable del subconjunto Geektime.");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const prepared = prepareExternalTrainingRecords(sourceRows, {
    datasetId: "heq-dataset", datasetVersion: HEQ_REVISION, allowAttribution: true, catalog
  });
  if (prepared.accepted.length === 0 || prepared.accepted.some(item => item.baseLanguage !== "he" || item.languageTag !== "he")) {
    fail("ningún par HeQ superó filtros o el resultado salió del idioma base he.");
  }
  await ensurePrivateDirectory(PRIVATE_ROOT);
  const target = resolve(PRIVATE_ROOT, "heq-dataset", HEQ_REVISION);
  if (!within(resolve(PRIVATE_ROOT), target)) fail("ruta de salida fuera del almacenamiento privado.");
  await ensurePrivateDirectory(target);
  const preparedPath = resolve(target, "prepared-instruction-pairs.jsonl");
  const attributionPath = resolve(target, "attributions.json");
  const reportPath = resolve(target, "acquisition-report.json");
  await writePrivate(preparedPath, prepared.accepted.map(record => JSON.stringify(record)).join("\n") + "\n");
  await writePrivate(attributionPath, JSON.stringify({
    dataset: "HeQ — Hebrew Question Answering Dataset", revision: HEQ_REVISION, license: "CC-BY-4.0",
    licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
    contributors: ["Hilla Merhav Fine", "Roei Shlezinger", "Amir David Nissan Cohen", "Webiks", "MAFAT", "Geektime (source articles shared with permission)"],
    sourceUrl: HEQ_SOURCE_PAGE, originalCollections: ["Geektime"], excludedCollections: ["Wikipedia"],
    changes: "Only answerable question and first answer span from Geektime are retained; Wikipedia source collection is excluded due distinct share-alike terms; context, QA UUIDs, wrong answers, validation and test splits are excluded."
  }, null, 2) + "\n");
  const report = {
    reportId: "AREA2-DATA189-HEQ-PINNED-HEBREW-QA-INTAKE", datasetId: "heq-dataset",
    datasetVersion: HEQ_REVISION, sourceRevision: HEQ_REVISION, sourceFile: HEQ_TRAIN_FILE,
    sourceFileBytes: bytes.length, sourceFileSha256: sourceSha256, finalDownloadHost: finalHost,
    sourceArticles: sourceCounts.articles, sourceQuestions: sourceCounts.questions,
    sourceAnswerableQuestions: sourceCounts.answerable, sourceUnanswerableQuestions: sourceCounts.unanswerable,
    importedCollection: "Geektime", importedArticles: geektime.articles,
    importedQuestions: geektime.questions, answerableQuestions: geektime.answerable,
    unanswerableQuestionsExcluded: geektime.unanswerable,
    excludedWikipedia: sourceCounts.bySource.Wikipedia,
    acceptedQuestionAnswerPairs: prepared.accepted.length,
    rejectedRows: prepared.rejected.length, duplicatePairs: prepared.duplicates.length,
    languageCount: prepared.report.languageCount, languages: prepared.report.languages,
    languageTags: prepared.report.languageTags, explicitRegionalVariantDocuments: prepared.report.explicitRegionalVariantDocuments,
    license: "CC-BY-4.0", attributionRequired: true,
    privacy: { contextPersisted: false, questionIdsPersisted: false, wrongAnswersPersisted: false,
      validationOrTestImported: false, likelyDirectEmailsOrPhonesFiltered: true },
    preparedPath, attributionPath, reportPath, trainingPayload: "answerable-hebrew-question-answer-pairs",
    sourceTextIncludedInReport: false, data30InventoryEffect: "none", productRuntimeIntake: false,
    rejectedReasons: Object.fromEntries([...new Set(prepared.rejected.map(item => item.reason))].sort().map(reason =>
      [reason, prepared.rejected.filter(item => item.reason === reason).length]))
  };
  await writePrivate(reportPath, JSON.stringify(report, null, 2) + "\n");
  return report;
}

async function main() {
  const report = await acquireHeqDatasetTraining();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error de adquisición DATA-189.") + "\n");
    process.exitCode = 1;
  });
}
