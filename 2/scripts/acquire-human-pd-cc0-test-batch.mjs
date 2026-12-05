#!/usr/bin/env node
/**
 * DATA-30 practical batch acquisition.
 *
 * Runs the already-reviewed human PD/CC0 adapters against their exact allowlists,
 * one source at a time, and keeps every text in a separate private workspace.
 * This command performs real network retrieval and preparation; it is not an
 * audit-only or fixture-only command.
 */
import { spawnSync } from "node:child_process";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, resolve, sep, relative, isAbsolute } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const AREA2_DIR = resolve(SCRIPT_DIR, "..");
const DEFAULT_PRIVATE_ROOT = resolve(AREA2_DIR, ".private-human-test-corpus");
const WIKISOURCE_CATALOG = resolve(AREA2_DIR, "data/human-test-corpus/verified-source-catalog.json");
const GITHUB_CATALOG = resolve(AREA2_DIR, "data/human-test-corpus/verified-github-source-catalog.json");
const EXTERNAL_CATALOG = resolve(AREA2_DIR, "data/human-test-corpus/verified-external-source-catalog.json");
const TEI_CATALOG = resolve(AREA2_DIR, "data/human-test-corpus/verified-tei-source-catalog.json");
const MAX_CHILD_OUTPUT_BYTES = 8 * 1024 * 1024;
const CHILD_TIMEOUT_MS = 180_000;

const ADAPTERS = Object.freeze({
  wikisource: resolve(SCRIPT_DIR, "acquire-human-pd-cc0-test-corpus.mjs"),
  github: resolve(SCRIPT_DIR, "acquire-human-pd-cc0-github-test-corpus.mjs"),
  litteraturbanken: resolve(SCRIPT_DIR, "acquire-litteraturbanken-jerusalem-i-private-corpus.mjs"),
  rodracor: resolve(SCRIPT_DIR, "acquire-rodracor-tei-test-corpus.mjs")
});
const PREPARATION_SCRIPT = resolve(SCRIPT_DIR, "prepare-human-test-corpus.mjs");

function fail(message) {
  throw new Error("DATA-30 adquisición práctica por lote: " + message);
}

function requireCatalog(value, expectedId, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) ||
      value.catalogId !== expectedId || !Array.isArray(value.sources)) {
    fail(label + " no cumple el contrato de catálogo allowlist.");
  }
  const seen = new Set();
  for (const [index, record] of value.sources.entries()) {
    if (!record || typeof record !== "object" || Array.isArray(record) ||
        typeof record.sampleId !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(record.sampleId) ||
        typeof record.baseLanguage !== "string" || typeof record.languageTag !== "string" ||
        record.baseLanguage.length < 2 || record.baseLanguage.length > 8 ||
        !record.languageTag.startsWith(record.baseLanguage)) {
      fail(label + " contiene una entrada incompleta en la posición " + index + ".");
    }
    if (seen.has(record.sampleId)) fail("sampleId duplicado en " + label + ": " + record.sampleId);
    seen.add(record.sampleId);
  }
  return value.sources;
}

export async function loadApprovedBatchPlan() {
  const [wikiBytes, githubBytes, externalBytes, teiBytes] = await Promise.all([
    readFile(WIKISOURCE_CATALOG),
    readFile(GITHUB_CATALOG),
    readFile(EXTERNAL_CATALOG),
    readFile(TEI_CATALOG)
  ]);
  let wikiCatalog;
  let githubCatalog;
  let externalCatalog;
  let teiCatalog;
  try {
    wikiCatalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(wikiBytes));
    githubCatalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(githubBytes));
    externalCatalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(externalBytes));
    teiCatalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(teiBytes));
  } catch {
    fail("un catálogo no contiene JSON UTF-8 válido.");
  }

  const wikiSources = requireCatalog(
    wikiCatalog, "AREA2-DATA163-VERIFIED-HUMAN-LICENSED-TEST-SOURCES", "Wikisource"
  );
  const githubSources = requireCatalog(
    githubCatalog, "AREA2-DATA163-VERIFIED-PD-CC0-GITHUB-TEST-SOURCES", "GitHub CC0"
  );
  const externalSources = requireCatalog(
    externalCatalog, "AREA2-DATA163-VERIFIED-EXTERNAL-PD-CC0-TEST-SOURCES", "External PD/CC0"
  );
  const teiSources = requireCatalog(
    teiCatalog, "AREA2-DATA163-VERIFIED-TEI-CC0-TEST-SOURCES", "Romanian TEI CC0"
  );
  if (teiSources.length !== 1 ||
      teiSources[0].sampleId !== "ro-iorgu-de-la-sadagura-1844-cc0" ||
      teiSources[0].baseLanguage !== "ro" ||
      teiSources[0].languageTag !== "ro" ||
      teiSources[0].repository !== "dracor-org/rodracor" ||
      teiSources[0].pinnedCommit !== "ec0853024c90e51f0e2f7e0d56770e1440a4a2fc" ||
      teiSources[0].rightsBases?.work !== "public-domain" ||
      teiSources[0].rightsBases?.edition !== "public-domain" ||
      teiSources[0].rightsBases?.transcription !== "CC0-1.0" ||
      teiSources[0].usage?.testOnly !== true ||
      teiSources[0].usage?.product !== false ||
      teiSources[0].usage?.training !== false ||
      teiSources[0].usage?.gold !== false ||
      teiSources[0].usage?.redistribution !== false) {
    fail("la obra rumana TEI no tiene el pin, derechos y uso privado revisados.");
  }
  const litteraturbankenSources = externalSources.filter(record =>
    record.sampleId === "sv-jerusalem-i-lagerlof-1901-cc0"
  );
  if (litteraturbankenSources.length !== 1) fail("la fuente sueca no tiene un registro único en el catálogo externo.");
  const swedish = litteraturbankenSources[0];
  if (swedish.provider !== "Litteraturbanken" ||
      swedish.sourceArtifactFormat !== "EPUB" ||
      swedish.rightsStatus !== "approved-for-private-technical-tests-only" ||
      swedish.rightsBases?.work !== "public-domain" ||
      swedish.rightsBases?.edition !== "public-domain" ||
      swedish.rightsBases?.transcription !== "CC0-1.0" ||
      swedish.usage?.testOnly !== true ||
      swedish.usage?.product !== false ||
      swedish.usage?.training !== false ||
      swedish.usage?.gold !== false ||
      swedish.usage?.redistribution !== false) {
    fail("la entrada sueca no tiene aprobación específica de obra, edición, transcripción y uso privado.");
  }
  const ids = new Set();
  const plan = [
    ...wikiSources.map(record => ({ ...record, adapter: "wikisource" })),
    ...githubSources.map(record => ({ ...record, adapter: "github" })),
    ...litteraturbankenSources.map(record => ({ ...record, adapter: "litteraturbanken" })),
    ...teiSources.map(record => ({ ...record, adapter: "rodracor" }))
  ];
  for (const item of plan) {
    if (ids.has(item.sampleId)) fail("sampleId repetido entre catálogos: " + item.sampleId);
    ids.add(item.sampleId);
  }
  if (plan.length === 0) fail("los catálogos no contienen muestras aprobadas.");
  return Object.freeze(plan.map(item => Object.freeze(item)));
}

export function selectApprovedBatchSamples(plan, requestedSample = "all") {
  if (!Array.isArray(plan) || plan.length === 0) throw new TypeError("plan no puede estar vacío.");
  if (requestedSample === "all") return Object.freeze([...plan]);
  const selected = plan.filter(item => item.sampleId === requestedSample);
  if (selected.length !== 1) {
    throw new Error("La muestra no está en los catálogos verificados: " + requestedSample);
  }
  return Object.freeze(selected);
}

function parseArguments(argv) {
  const args = { sample: "all", workspace: DEFAULT_PRIVATE_ROOT, help: false };
  const seen = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--help" || flag === "-h") {
      if (seen.has(flag)) throw new Error("Opción repetida: " + flag);
      seen.add(flag);
      args.help = true;
      continue;
    }
    if (flag !== "--sample" && flag !== "--workspace") {
      throw new Error("Opción no reconocida: " + flag + ".");
    }
    if (seen.has(flag)) throw new Error("Opción repetida: " + flag);
    seen.add(flag);
    const value = argv[index + 1];
    if (typeof value !== "string" || !value.trim() || value.startsWith("--")) {
      throw new Error("Falta el valor de " + flag + ".");
    }
    if (flag === "--sample") args.sample = value;
    else args.workspace = resolve(value);
    index += 1;
  }
  if (args.sample !== "all" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(args.sample)) {
    throw new TypeError("--sample debe ser all o un sampleId del catálogo.");
  }
  return args;
}

async function createPrivateRunDirectory(privateRoot) {
  const root = resolve(privateRoot);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const rootInfo = await lstat(root, { bigint: true });
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    fail("el directorio raíz debe ser privado, real y no simbólico.");
  }
  const rootReal = await realpath(root);
  const runDirectory = resolve(rootReal, "batch-" + new Date().toISOString().replace(/[:.]/gu, "-") + "-" + randomUUID());
  if (!isWithin(rootReal, runDirectory)) fail("la carpeta de lote escaparía del staging privado.");
  await mkdir(runDirectory, { recursive: false, mode: 0o700 });
  return runDirectory;
}

function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}


function runPreparationStage(workspace) {
  const result = spawnSync(process.execPath, [
    PREPARATION_SCRIPT,
    "--workspace", workspace
  ], {
    cwd: AREA2_DIR,
    encoding: "utf8",
    timeout: CHILD_TIMEOUT_MS,
    maxBuffer: MAX_CHILD_OUTPUT_BYTES,
    windowsHide: true
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = typeof result.stderr === "string" ? result.stderr.trim().slice(0, 1_000) : "";
    throw new Error(detail || ("la preparación terminó con código " + String(result.status)));
  }
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error("la preparación no devolvió un informe JSON válido.");
  }
}

function summarizeAcquisition(item, payload, preparation) {
  const report = payload?.report && typeof payload.report === "object" ? payload.report : {};
  return Object.freeze({
    sampleId: item.sampleId,
    baseLanguage: item.baseLanguage,
    languageTag: item.languageTag,
    adapter: item.adapter,
    status: "acquired-and-prepared",
    sourceBytes: Number.isSafeInteger(payload?.sourceBytes) ? payload.sourceBytes :
      Number.isSafeInteger(payload?.sourceArtifactBytes) ? payload.sourceArtifactBytes : null,
    preparedBytes: Number.isSafeInteger(payload?.preparedBytes) ? payload.preparedBytes : null,
    observedCodePoints: Number.isSafeInteger(payload?.observedCodePoints) ? payload.observedCodePoints : null,
    sha256Verified: payload?.sha256Verified === true,
    rightsEvidenceMatched: payload?.rightsEvidenceMatched === true || payload?.cc0EvidenceMatched === true ||
      item.adapter === "litteraturbanken" || item.adapter === "rodracor" || payload?.licenseEvidenceMatched === true,
    auditStatus: typeof report.auditStatus === "string" ? report.auditStatus : "completed-by-adapter",
    preparationStatus: typeof preparation?.status === "string" ? preparation.status : "not-prepared",
    preparedDocumentCount: Number.isSafeInteger(preparation?.preparedDocumentCount) ? preparation.preparedDocumentCount : 0,
    preparedCompleteDocumentCount: Number.isSafeInteger(preparation?.completeDocumentCount) ? preparation.completeDocumentCount : 0,
    preparedPartialDocumentCount: Number.isSafeInteger(preparation?.partialDocumentCount) ? preparation.partialDocumentCount : 0,
    qualityWarningDocumentCount: Number.isSafeInteger(preparation?.qualityWarningDocumentCount) ? preparation.qualityWarningDocumentCount : 0,
    variantReviewStatus: typeof payload?.variantReviewStatus === "string" ? payload.variantReviewStatus : "not-reported",
    duplicateParagraphGroupCount: Number.isSafeInteger(preparation?.duplicateParagraphGroupCount) ? preparation.duplicateParagraphGroupCount : 0,
    openQuoteCandidateCount: Number.isSafeInteger(preparation?.openQuoteCandidateCount) ? preparation.openQuoteCandidateCount : 0,
    unmatchedQuoteClosingCount: Number.isSafeInteger(preparation?.unmatchedQuoteClosingCount) ? preparation.unmatchedQuoteClosingCount : 0,
    unterminatedSentenceCandidateCount: Number.isSafeInteger(preparation?.unterminatedSentenceCandidateCount) ? preparation.unterminatedSentenceCandidateCount : 0,
    dialogueCandidateCount: Number.isSafeInteger(preparation?.dialogueCandidateCount) ? preparation.dialogueCandidateCount : 0,
    preparedOutputSha256: typeof preparation?.outputSha256 === "string" ? preparation.outputSha256 : null,
    resourceCount: Number.isSafeInteger(report.resourceCount) ? report.resourceCount : null,
    completeDocumentCount: Number.isSafeInteger(report.completeDocumentCount) ? report.completeDocumentCount : null,
    partialDocumentCount: Number.isSafeInteger(report.partialDocumentCount) ? report.partialDocumentCount : null
  });
}

function runAdapter(item, workspace) {
  const entrypoint = ADAPTERS[item.adapter];
  if (!entrypoint) throw new Error("No existe adaptador autorizado para " + item.sampleId + ".");
  const adapterArgs = item.adapter === "litteraturbanken" || item.adapter === "rodracor"
    ? [entrypoint, "--workspace", workspace]
    : [entrypoint, "--sample", item.sampleId, "--workspace", workspace];
  const result = spawnSync(process.execPath, adapterArgs, {
    cwd: AREA2_DIR,
    encoding: "utf8",
    timeout: CHILD_TIMEOUT_MS,
    maxBuffer: MAX_CHILD_OUTPUT_BYTES,
    windowsHide: true
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const detail = typeof result.stderr === "string" ? result.stderr.trim().slice(0, 1_000) : "";
    throw new Error(detail || ("el adaptador terminó con código " + String(result.status)));
  }
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new Error("el adaptador terminó sin devolver un informe JSON agregado válido.");
  }
}

export async function acquireApprovedHumanCorpusBatch({
  sample = "all",
  workspace = DEFAULT_PRIVATE_ROOT
} = {}) {
  const plan = selectApprovedBatchSamples(await loadApprovedBatchPlan(), sample);
  const runDirectory = await createPrivateRunDirectory(workspace);
  const acquired = [];
  const failures = [];

  for (const item of plan) {
    const sampleWorkspace = resolve(runDirectory, item.sampleId);
    try {
      const payload = runAdapter(item, sampleWorkspace);
      const preparation = runPreparationStage(sampleWorkspace);
      if (preparation.status !== "prepared") throw new Error("El documento se adquirió, pero la preparación quedó parcial.");
      acquired.push(summarizeAcquisition(item, payload, preparation));
    } catch (error) {
      failures.push(Object.freeze({
        sampleId: item.sampleId,
        baseLanguage: item.baseLanguage,
        languageTag: item.languageTag,
        adapter: item.adapter,
        status: "failed",
        reason: error instanceof Error ? error.message.slice(0, 1_000) : "Error desconocido."
      }));
    }
  }

  const successfulLanguages = [...new Set(acquired.map(item => item.baseLanguage))].sort();
  const result = Object.freeze({
    schemaVersion: "1.0.0",
    operation: "DATA30-HUMAN-CORPUS-PRACTICAL-BATCH",
    status: failures.length === 0 ? "completed" : acquired.length > 0 ? "partial" : "failed",
    requestedSample: sample,
    configuredSampleCount: plan.length,
    attemptedSampleCount: plan.length,
    acquiredSampleCount: acquired.length,
    failedSampleCount: failures.length,
    acquiredBaseLanguageCount: successfulLanguages.length,
    acquiredBaseLanguages: Object.freeze(successfulLanguages),
    coverageClaim: "Only acquired allowlisted samples; this batch does not claim 30-language or 97-variant coverage.",
    privateStagingRetained: true,
    acquired: Object.freeze(acquired),
    failures: Object.freeze(failures)
  });
  await writeFile(resolve(runDirectory, "batch-report.json"), JSON.stringify(result, null, 2) + "\n", {
    encoding: "utf8",
    flag: "wx",
    mode: 0o600
  });
  return result;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write([
      "DATA-30 — adquisición práctica por lote de las obras humanas PD/CC0 aprobadas.",
      "",
      "Adquiere y prepara realmente cada muestra del catálogo; los textos quedan",
      "separados en staging privado y los informes contienen métricas, no contenido fuente.",
      "",
      "npm --prefix 2 run acquire:human-test-batch -- --sample all",
      "npm --prefix 2 run acquire:human-test-batch -- --sample ta-arignan-cc0",
      "npm --prefix 2 run acquire:human-test-batch -- --workspace <directorio-privado>",
      "",
      "El catálogo actual contiene treinta muestras para treinta idiomas base; las 67 variantes regionales siguen pendientes de evidencia independiente."
    ].join("\n") + "\n");
    return 0;
  }
  const result = await acquireApprovedHumanCorpusBatch(args);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return result.status === "completed" ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
