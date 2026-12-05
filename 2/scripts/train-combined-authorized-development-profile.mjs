#!/usr/bin/env node
/**
 * DATA-197 — combine individually audited DATA-185 and DATA-196 workspaces
 * into one private statistical training run. Source files are copied only
 * after both upstream auditors succeed. The derived profile stores hashed
 * Unicode n-gram frequencies only; source text never enters logs or Git.
 */
import { createHash } from "node:crypto";
import {
  cp, lstat, mkdir, readFile, readdir, realpath, rm, writeFile
} from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditAuthorizedDevelopmentCorpus } from "./acquire-authorized-development-corpus.mjs";
import { auditProjectGutenbergDanish } from "./acquire-project-gutenberg-danish-development.mjs";
import { auditRodracorRomanian } from "./acquire-rodracor-romanian-development.mjs";
import {
  auditAuthorizedDevelopmentProfile,
  trainAuthorizedDevelopmentProfile
} from "./train-authorized-development-profile.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DATA197_CORPUS_ID = "AREA2-DATA197-COMBINED-AUTHORIZED-PRIVATE-TRAINING";
export const DATA197_POLICY_ID = "OWNER-AUTHORIZED-DATA185-DATA196-COMBINED-TRAINING-2026-12-05";
export const DATA197_PROFILE_PATH = "derived/combined-authorized-character-ngram-profile.json";
export const DATA197_DATA185_POLICY = "OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04";
export const DATA197_DATA196_POLICY = "OWNER-AUTHORIZED-PG-13175-DATA30-2026-12-05";
export const DATA197_DATA199_POLICY = "OWNER-AUTHORIZED-RODRACOR-RO000021-DATA30-2026-12-05";
export const DEFAULT_DATA197_DATA185_WORKSPACE = resolve(HERE, "../.private-development-corpus");
export const DEFAULT_DATA197_DATA196_WORKSPACE = resolve(HERE, "../.private-pg-danish-corpus");
export const DEFAULT_DATA197_DATA199_WORKSPACE = resolve(HERE, "../.private-rodracor-ro-corpus");
export const DEFAULT_DATA197_WORKSPACE = resolve(HERE, "../.private-combined-development-corpus");
const MAX_INDEX_BYTES = 4 * 1024 * 1024;
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_SOURCE_TREE_BYTES = 32 * 1024 * 1024;
const MAX_SOURCE_FILES = 64;

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function isWithin(root, candidate) {
  const p = relative(resolve(root), resolve(candidate));
  return p === "" || (p !== ".." && !p.startsWith(".." + sep) && !isAbsolute(p));
}
function safeSourceId(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{2,127}$/u.test(value) ||
      value === "." || value === "..") {
    throw new Error("sourceId no es un identificador seguro DATA-197.");
  }
  return value;
}
function strictUtf8(bytes, label) {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (text.startsWith("\uFEFF")) throw new Error("BOM UTF-8.");
    return text;
  } catch {
    throw new Error(label + " no contiene UTF-8 válido sin BOM.");
  }
}
async function readIndex(workspace, label) {
  const path = resolve(workspace, "index.json");
  const info = await lstat(path, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0n ||
      info.size > BigInt(MAX_INDEX_BYTES)) {
    throw new Error(label + " index.json no es un archivo regular válido.");
  }
  const bytes = await readFile(path);
  let index;
  try { index = JSON.parse(strictUtf8(bytes, label + " index.json")); }
  catch (error) { throw new Error(label + " index.json no contiene JSON válido: " + error.message); }
  return index;
}
async function createEmptyWorkspace(path) {
  const absolute = resolve(path);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) {
    throw new Error("El workspace DATA-197 debe ser un directorio real, no un enlace.");
  }
  const root = await realpath(absolute);
  if ((await readdir(root)).length !== 0) {
    throw new Error("El workspace DATA-197 ya contiene datos; no se sobrescribió nada.");
  }
  return root;
}
async function inspectSourceTree(root, sourceId) {
  const sourcePath = resolve(root, safeSourceId(sourceId));
  if (!isWithin(root, sourcePath)) throw new Error("La fuente sale del workspace de entrada.");
  const sourceInfo = await lstat(sourcePath, { bigint: true });
  if (sourceInfo.isSymbolicLink() || !sourceInfo.isDirectory()) {
    throw new Error("La carpeta de fuente no es un directorio regular: " + sourceId);
  }
  const sourceReal = await realpath(sourcePath);
  if (!isWithin(root, sourceReal)) throw new Error("La carpeta de fuente resuelve fuera del workspace.");
  let totalBytes = 0;
  let fileCount = 0;
  async function walk(directory) {
    const names = await readdir(directory);
    for (const name of names) {
      const itemPath = resolve(directory, name);
      const item = await lstat(itemPath, { bigint: true });
      if (item.isSymbolicLink()) throw new Error("No se permiten enlaces simbólicos en la fuente: " + sourceId);
      if (item.isDirectory()) {
        const itemReal = await realpath(itemPath);
        if (!isWithin(sourceReal, itemReal)) throw new Error("Subdirectorio fuera de la fuente.");
        await walk(itemReal);
      } else if (item.isFile()) {
        if (item.size <= 0n || item.size > BigInt(MAX_FILE_BYTES)) {
          throw new Error("Archivo fuente vacío o demasiado grande: " + sourceId);
        }
        totalBytes += Number(item.size);
        fileCount += 1;
        if (fileCount > MAX_SOURCE_FILES || totalBytes > MAX_SOURCE_TREE_BYTES) {
          throw new Error("El árbol de fuente excede límites DATA-197.");
        }
      } else {
        throw new Error("Tipo de archivo no admitido en la fuente: " + sourceId);
      }
    }
  }
  await walk(sourceReal);
  return Object.freeze({ sourceReal, totalBytes, fileCount });
}
function assertSummary(summary) {
  if (!summary || typeof summary !== "object" ||
      typeof summary.sourceId !== "string" ||
      typeof summary.baseLanguage !== "string" ||
      typeof summary.languageTag !== "string" ||
      typeof summary.complete !== "boolean" ||
      !Number.isSafeInteger(summary.omissionCount) || summary.omissionCount < 0 ||
      !["consistent", "mixed", "partial", "mismatch", "unverifiable"].includes(summary.languageFit) ||
      !["consistent", "mixed", "partial", "mismatch", "unverifiable"].includes(summary.scriptFit) ||
      !["consistent", "mixed", "partial", "mismatch", "unverifiable"].includes(summary.directionFit)) {
    throw new Error("Una auditoría de entrada contiene un resumen de fuente incompleto.");
  }
  safeSourceId(summary.sourceId);
  return summary;
}
function summarizeEligibility(summary) {
  const reasons = [];
  if (summary.complete !== true) reasons.push("incomplete-observation");
  if (summary.omissionCount !== 0) reasons.push("observation-omissions");
  if (summary.languageFit !== "consistent") reasons.push("language-fit-not-consistent");
  if (summary.scriptFit !== "consistent") reasons.push("script-fit-not-consistent");
  if (summary.directionFit !== "consistent") reasons.push("direction-fit-not-consistent");
  return Object.freeze({
    sourceId: summary.sourceId,
    baseLanguage: summary.baseLanguage,
    languageTag: summary.languageTag,
    eligibleForTraining: reasons.length === 0,
    reasonCodes: Object.freeze(reasons)
  });
}
async function copyAuditedInputs({
  workspace,
  sourceInputs
}) {
  const root = await createEmptyWorkspace(workspace);
  const summaries = [];
  const copiedIds = new Set();
  const copiedSourceProvenance = [];
  try {
    for (const input of sourceInputs) {
      if (!Array.isArray(input.summaries) || input.summaries.length === 0) {
        throw new Error("Una fuente externa auditada no contiene resúmenes.");
      }
      const sourceRoot = await realpath(resolve(input.workspace));
      for (const untrustedSummary of input.summaries) {
        const summary = assertSummary(untrustedSummary);
        if (copiedIds.has(summary.sourceId)) {
          throw new Error("sourceId duplicado entre corpus externos: " + summary.sourceId);
        }
        copiedIds.add(summary.sourceId);
        const inspected = await inspectSourceTree(sourceRoot, summary.sourceId);
        const destination = resolve(root, summary.sourceId);
        if (!isWithin(root, destination)) throw new Error("Destino de fuente fuera del workspace DATA-197.");
        await cp(inspected.sourceReal, destination, {
          recursive: true, dereference: false, errorOnExist: true, force: false
        });
        summaries.push(summary);
        copiedSourceProvenance.push({
          sourceId: summary.sourceId,
          baseLanguage: summary.baseLanguage,
          languageTag: summary.languageTag,
          inputCorpusId: input.corpusId,
          inputPolicyId: input.policyId,
          copiedBytes: inspected.totalBytes,
          copiedFiles: inspected.fileCount,
          eligibility: summarizeEligibility(summary)
        });
      }
    }
    return { root, summaries, copiedSourceProvenance };
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}
function validateInputAudit(audit, expected) {
  if (!audit || audit.status !== "audit-passed" ||
      !Array.isArray(audit.audit) ||
      audit.audit.length === 0) {
    throw new Error(expected.label + " no superó la auditoría independiente.");
  }
  for (const summary of audit.audit) assertSummary(summary);
  return audit.audit;
}
async function trainCombinedFromAuditedInputs({
  workspace,
  sourceInputs
}) {
  const copied = await copyAuditedInputs({ workspace, sourceInputs });
  try {
    const trained = await trainAuthorizedDevelopmentProfile({
      workspace: copied.root,
      summaries: copied.summaries,
      outputRelativePath: DATA197_PROFILE_PATH
    });
    const verified = await auditAuthorizedDevelopmentProfile({
      workspace: copied.root,
      summaries: copied.summaries,
      expectedSha256: trained.profileSha256,
      profileRelativePath: DATA197_PROFILE_PATH
    });
    const profilePath = resolve(copied.root, DATA197_PROFILE_PATH);
    const profileBytes = await readFile(profilePath);
    const profile = JSON.parse(strictUtf8(profileBytes, "Perfil DATA-197"));
    const eligibleSummaries = copied.summaries.map(summarizeEligibility);
    const candidateBaseLanguages = new Set(copied.summaries.map(item => item.baseLanguage));
    const representedTrainingLanguages = new Set(profile.trainingSources.map(item => item.languageBase));
    const index = {
      schemaVersion: "1.0.0",
      corpusId: DATA197_CORPUS_ID,
      purpose: "internal-component-development",
      policyId: DATA197_POLICY_ID,
      sourcePolicies: sourceInputs.map(item => ({
        corpusId: item.corpusId,
        policyId: item.policyId,
        auditedStatus: item.auditStatus,
        sourceCount: item.summaries.length
      })),
      createdAt: new Date().toISOString(),
      usage: {
        privateDevelopment: true,
        statisticalProfileTraining: true,
        runtime: false,
        product: false,
        gold: false,
        redistribution: false,
        originalProjectCorpusCredit: false,
        neuralModelWeightUpdate: false
      },
      sourceCount: copied.summaries.length,
      uniqueCandidateBaseLanguageCount: candidateBaseLanguages.size,
      uniqueCandidateBaseLanguages: [...candidateBaseLanguages].sort(),
      uniqueTrainingLanguageCount: representedTrainingLanguages.size,
      uniqueTrainingLanguages: [...representedTrainingLanguages].sort(),
      targetBaseLanguageCount: 30,
      targetVariantCount: 97,
      coverageLevel: "external-development-only-base-language-evidence-no-regional-variant-inference",
      sourceProvenance: copied.copiedSourceProvenance,
      training: {
        status: trained.status,
        profileRelativePath: trained.relativePath,
        profileSha256: trained.profileSha256,
        trainedSourceCount: trained.trainedSourceCount,
        trainedLanguageCount: trained.trainedLanguageCount,
        excludedSourceCount: trained.excludedSourceCount,
        totalCodePoints: trained.totalCodePoints,
        ngramOrders: [...trained.ngramOrders],
        auditStatus: verified.status
      },
      exclusions: profile.excludedSources.map(item => ({
        sourceId: item.sourceId,
        languageBase: item.languageBase,
        languageTag: item.languageTag,
        reasonCodes: item.reasonCodes
      })),
      eligibility: eligibleSummaries
    };
    await writeFile(resolve(copied.root, "index.json"), JSON.stringify(index, null, 2) + "\n", {
      flag: "wx", mode: 0o600
    });
    return Object.freeze({
      status: "combined-profile-trained-and-audited",
      workspace: copied.root,
      candidateSourceCount: copied.summaries.length,
      candidateBaseLanguageCount: candidateBaseLanguages.size,
      candidateBaseLanguages: Object.freeze([...candidateBaseLanguages].sort()),
      trainedSourceCount: trained.trainedSourceCount,
      trainedLanguageCount: trained.trainedLanguageCount,
      trainedLanguages: Object.freeze([...representedTrainingLanguages].sort()),
      excludedSourceCount: trained.excludedSourceCount,
      exclusions: Object.freeze(index.exclusions),
      totalCodePoints: trained.totalCodePoints,
      profileRelativePath: trained.relativePath,
      profileSha256: trained.profileSha256,
      profileAuditStatus: verified.status
    });
  } catch (error) {
    try { await rm(copied.root, { recursive: true, force: true }); }
    catch (cleanupError) {
      throw new AggregateError([error, cleanupError],
        "DATA-197 falló y no pudo limpiar completamente el workspace privado.");
    }
    throw error;
  }
}
export async function combineAuthorizedDevelopmentProfiles({
  data185Workspace = DEFAULT_DATA197_DATA185_WORKSPACE,
  data196Workspace = DEFAULT_DATA197_DATA196_WORKSPACE,
  data199Workspace = DEFAULT_DATA197_DATA199_WORKSPACE,
  workspace = DEFAULT_DATA197_WORKSPACE,
  audit185 = auditAuthorizedDevelopmentCorpus,
  audit196 = auditProjectGutenbergDanish,
  audit199 = auditRodracorRomanian
} = {}) {
  const [data185, data196, data199] = await Promise.all([
    audit185({ workspace: data185Workspace }),
    audit196({ workspace: data196Workspace }),
    audit199({ workspace: data199Workspace })
  ]);
  const summaries185 = validateInputAudit(data185, { label: "DATA-185" });
  const summary196 = validateInputAudit({ status: data196.status, audit: [data196.audit] }, {
    label: "DATA-196"
  });
  const summary199 = validateInputAudit({ status: data199.status, audit: [data199.audit] }, {
    label: "DATA-199"
  });
  const sourceInputs = [
    {
      corpusId: "AREA2-DATA185-LICENSED-DEVELOPMENT-CORPUS",
      policyId: DATA197_DATA185_POLICY,
      auditStatus: data185.status,
      workspace: data185Workspace,
      summaries: summaries185
    },
    {
      corpusId: "AREA2-DATA196-PG-DANISH-DEVELOPMENT-CORPUS",
      policyId: DATA197_DATA196_POLICY,
      auditStatus: data196.status,
      workspace: data196Workspace,
      summaries: summary196
    },
    {
      corpusId: "AREA2-DATA199-RODRACOR-ROMANIAN-DEV-CORPUS",
      policyId: DATA197_DATA199_POLICY,
      auditStatus: data199.status,
      workspace: data199Workspace,
      summaries: summary199
    }
  ];
  return trainCombinedFromAuditedInputs({ workspace, sourceInputs });
}
export async function auditCombinedAuthorizedDevelopmentProfile({ workspace = DEFAULT_DATA197_WORKSPACE } = {}) {
  const absolute = resolve(workspace);
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) {
    throw new Error("Workspace combinado DATA-197 inexistente o inseguro.");
  }
  const root = await realpath(absolute);
  const indexPath = resolve(root, "index.json");
  const indexInfo = await lstat(indexPath, { bigint: true });
  if (indexInfo.isSymbolicLink() || !indexInfo.isFile() ||
      indexInfo.size <= 0n || indexInfo.size > BigInt(MAX_INDEX_BYTES)) {
    throw new Error("index.json DATA-197 no es un archivo regular válido.");
  }
  const indexBytes = await readFile(indexPath);
  const index = JSON.parse(strictUtf8(indexBytes, "index.json DATA-197"));
  if (index?.schemaVersion !== "1.0.0" ||
      index?.corpusId !== DATA197_CORPUS_ID ||
      index?.purpose !== "internal-component-development" ||
      index?.policyId !== DATA197_POLICY_ID ||
      index?.usage?.privateDevelopment !== true ||
      index?.usage?.statisticalProfileTraining !== true ||
      index?.usage?.runtime !== false ||
      index?.usage?.product !== false ||
      index?.usage?.gold !== false ||
      index?.usage?.redistribution !== false ||
      index?.usage?.neuralModelWeightUpdate !== false ||
      !Array.isArray(index.eligibility) || index.eligibility.length !== index.sourceCount ||
      !Array.isArray(index.sourceProvenance) ||
      index.sourceProvenance.length !== index.sourceCount ||
      index.training?.profileRelativePath !== DATA197_PROFILE_PATH ||
      !/^[a-f0-9]{64}$/u.test(String(index.training?.profileSha256 ?? ""))) {
    throw new Error("index.json no cumple el contrato combinado DATA-197.");
  }
  const summaries = index.eligibility.map(item => ({
    ...item,
    complete: item.eligibleForTraining === true,
    omissionCount: item.reasonCodes.includes("observation-omissions") ? 1 : 0,
    languageFit: item.reasonCodes.includes("language-fit-not-consistent") ? "mixed" : "consistent",
    scriptFit: item.reasonCodes.includes("script-fit-not-consistent") ? "mixed" : "consistent",
    directionFit: item.reasonCodes.includes("direction-fit-not-consistent") ? "mixed" : "consistent"
  }));
  // Read the source manifests to reconstruct the exact audited summary fields.
  const auditSummaries = [];
  for (const item of index.sourceProvenance) {
    const sourceId = safeSourceId(item.sourceId);
    const itemRoot = resolve(root, sourceId);
    if (!isWithin(root, itemRoot)) throw new Error("sourceId fuera del workspace combinado.");
    const mf = resolve(itemRoot, "manifest.json");
    const mfInfo = await lstat(mf, { bigint: true });
    if (mfInfo.isSymbolicLink() || !mfInfo.isFile() || mfInfo.size <= 0n ||
        mfInfo.size > BigInt(MAX_INDEX_BYTES)) {
      throw new Error("Manifiesto fuente DATA-197 no válido.");
    }
    const manifest = JSON.parse(strictUtf8(await readFile(mf), "Manifiesto fuente"));
    const retrieval = manifest.resource?.retrieval;
    const sourceIdMatches = manifest.sourceId === sourceId;
    if (!sourceIdMatches || !retrieval || !Number.isSafeInteger(retrieval.byteLength) ||
        !/^[a-f0-9]{64}$/u.test(String(retrieval.sha256 ?? ""))) {
      throw new Error("El manifiesto fuente no contiene la identidad/integridad necesaria.");
    }
    auditSummaries.push({
      sourceId,
      baseLanguage: manifest.resource.baseLanguage,
      languageTag: manifest.resource.languageTag,
      complete: !index.exclusions.some(x => x.sourceId === sourceId &&
        x.reasonCodes.includes("incomplete-observation")),
      omissionCount: index.exclusions.some(x => x.sourceId === sourceId &&
        x.reasonCodes.includes("observation-omissions")) ? 1 : 0,
      languageFit: index.exclusions.some(x => x.sourceId === sourceId &&
        x.reasonCodes.includes("language-fit-not-consistent")) ? "mixed" : "consistent",
      scriptFit: index.exclusions.some(x => x.sourceId === sourceId &&
        x.reasonCodes.includes("script-fit-not-consistent")) ? "mixed" : "consistent",
      directionFit: index.exclusions.some(x => x.sourceId === sourceId &&
        x.reasonCodes.includes("direction-fit-not-consistent")) ? "mixed" : "consistent"
    });
  }
  if (new Set(auditSummaries.map(item => item.sourceId)).size !== index.sourceCount) {
    throw new Error("El inventario DATA-197 contiene sourceId duplicado.");
  }
  const checked = await auditAuthorizedDevelopmentProfile({
    workspace: root,
    summaries: auditSummaries,
    expectedSha256: index.training.profileSha256,
    profileRelativePath: index.training.profileRelativePath
  });
  if (checked.status !== "profile-audit-passed" ||
      checked.trainedSourceCount !== index.training.trainedSourceCount ||
      checked.excludedSourceCount !== index.training.excludedSourceCount) {
    throw new Error("El perfil unido no reconcilia con el índice DATA-197.");
  }
  return Object.freeze({
    status: "combined-profile-audit-passed",
    candidateSourceCount: index.sourceCount,
    candidateBaseLanguageCount: index.uniqueCandidateBaseLanguageCount,
    trainedSourceCount: checked.trainedSourceCount,
    trainedLanguageCount: checked.trainedLanguageCount,
    excludedSourceCount: checked.excludedSourceCount,
    profileSha256: checked.profileSha256
  });
}
function parseArgs(argv) {
  const args = {
    data185Workspace: DEFAULT_DATA197_DATA185_WORKSPACE,
    data196Workspace: DEFAULT_DATA197_DATA196_WORKSPACE,
    data199Workspace: DEFAULT_DATA197_DATA199_WORKSPACE,
    workspace: DEFAULT_DATA197_WORKSPACE,
    auditOnly: false
  };
  for (const arg of argv) {
    if (arg === "--audit-only") { args.auditOnly = true; continue; }
    const split = arg.indexOf("=");
    if (split < 0) throw new Error("Argumento DATA-197 no reconocido: " + arg);
    const key = arg.slice(0, split), value = arg.slice(split + 1);
    if (!value.trim()) throw new Error("Argumento vacío: " + key);
    if (key === "--data185-workspace") args.data185Workspace = resolve(value);
    else if (key === "--data196-workspace") args.data196Workspace = resolve(value);
    else if (key === "--data199-workspace") args.data199Workspace = resolve(value);
    else if (key === "--workspace") args.workspace = resolve(value);
    else throw new Error("Argumento DATA-197 no reconocido: " + key);
  }
  return args;
}
function publicSummary(result) {
  return {
    status: result.status,
    candidateSourceCount: result.candidateSourceCount,
    candidateBaseLanguageCount: result.candidateBaseLanguageCount,
    candidateBaseLanguages: result.candidateBaseLanguages,
    trainedSourceCount: result.trainedSourceCount,
    trainedLanguageCount: result.trainedLanguageCount,
    trainedLanguages: result.trainedLanguages,
    excludedSourceCount: result.excludedSourceCount,
    exclusions: result.exclusions,
    totalCodePoints: result.totalCodePoints,
    profileRelativePath: result.profileRelativePath,
    profileSha256: result.profileSha256,
    profileAuditStatus: result.profileAuditStatus
  };
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const result = args.auditOnly
    ? await auditCombinedAuthorizedDevelopmentProfile({ workspace: args.workspace })
    : await combineAuthorizedDevelopmentProfiles(args);
  process.stdout.write(JSON.stringify(args.auditOnly ? result : publicSummary(result), null, 2) + "\n");
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write("DATA-197 ERROR: " + String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
