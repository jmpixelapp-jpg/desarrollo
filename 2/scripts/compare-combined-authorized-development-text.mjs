#!/usr/bin/env node
/**
 * DATA-198 — compare a transient incoming document with the combined DATA-197
 * private profile after fully re-auditing the combined source workspaces/profile.
 * Results are reference scores only: no language assignment, variant inference,
 * probability, text persistence, or text logging.
 */
import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { scoreAuthorizedDevelopmentText } from "./score-authorized-development-profile.mjs";
import {
  auditCombinedAuthorizedDevelopmentProfile,
  DATA197_CORPUS_ID,
  DATA197_POLICY_ID,
  DATA197_PROFILE_PATH,
  DEFAULT_DATA197_WORKSPACE
} from "./train-combined-authorized-development-profile.mjs";

const MAX_INPUT_BYTES = 2 * 1024 * 1024;
const MAX_PROFILE_BYTES = 64 * 1024 * 1024;
function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function isWithin(root, candidate) {
  const p = relative(resolve(root), resolve(candidate));
  return p === "" || (p !== ".." && !p.startsWith(".." + sep) && !isAbsolute(p));
}
function strictUtf8(bytes, label) {
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
  if (text.startsWith("\uFEFF") || text.trim().length === 0) {
    throw new Error(label + " está vacío o contiene BOM UTF-8.");
  }
  return text;
}
export function parseCombinedComparisonArguments(argv) {
  const values = new Map();
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") return { help: true };
    const match = /^--(workspace|text-file|alpha)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1]) || !match[2].trim()) {
      throw new TypeError("Argumento DATA-198 inválido o repetido: " + arg);
    }
    values.set(match[1], match[2]);
  }
  if (!values.has("text-file")) throw new TypeError("Debe indicar --text-file=RUTA.");
  const alpha = values.has("alpha") ? Number(values.get("alpha")) : 0.1;
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha > 10) {
    throw new TypeError("alpha debe ser mayor que 0 y hasta 10.");
  }
  return Object.freeze({
    help: false,
    workspace: resolve(values.get("workspace") ?? DEFAULT_DATA197_WORKSPACE),
    textFile: resolve(values.get("text-file")),
    alpha
  });
}
async function loadTransientInput(path) {
  const info = await lstat(path, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() ||
      info.size <= 0n || info.size > BigInt(MAX_INPUT_BYTES)) {
    throw new Error("El archivo entrante debe ser regular, no vacío y no superar 2 MiB.");
  }
  const actual = await realpath(path);
  const bytes = await readFile(actual);
  return strictUtf8(bytes, "El archivo entrante");
}
async function loadCombinedProfile(workspace, expectedSha256) {
  const root = await realpath(resolve(workspace));
  const indexPath = resolve(root, "index.json");
  if (!isWithin(root, indexPath)) throw new Error("El índice combinado sale del workspace.");
  const indexInfo = await lstat(indexPath, { bigint: true });
  if (indexInfo.isSymbolicLink() || !indexInfo.isFile() ||
      indexInfo.size <= 0n || indexInfo.size > 4n * 1024n * 1024n) {
    throw new Error("index.json combinado no es un archivo regular válido.");
  }
  const indexBytes = await readFile(indexPath);
  const index = JSON.parse(strictUtf8(indexBytes, "index.json combinado"));
  if (index.corpusId !== DATA197_CORPUS_ID ||
      index.policyId !== DATA197_POLICY_ID ||
      index.usage?.privateDevelopment !== true ||
      index.usage?.statisticalProfileTraining !== true ||
      index.usage?.runtime !== false ||
      index.usage?.product !== false ||
      index.usage?.gold !== false ||
      index.usage?.redistribution !== false ||
      index.usage?.neuralModelWeightUpdate !== false ||
      index.training?.profileRelativePath !== DATA197_PROFILE_PATH ||
      index.training?.profileSha256 !== expectedSha256) {
    throw new Error("El índice no autoriza comparación con el perfil DATA-197 o el hash no coincide.");
  }
  const profilePath = resolve(root, DATA197_PROFILE_PATH);
  if (!isWithin(root, profilePath)) throw new Error("El perfil DATA-197 sale del workspace.");
  const info = await lstat(profilePath, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() ||
      info.size <= 0n || info.size > BigInt(MAX_PROFILE_BYTES)) {
    throw new Error("El perfil combinado debe ser un archivo regular dentro del límite.");
  }
  const bytes = await readFile(profilePath);
  if (sha256(bytes) !== expectedSha256) {
    throw new Error("SHA-256 del perfil combinado no coincide con el índice.");
  }
  const profile = JSON.parse(strictUtf8(bytes, "Perfil combinado DATA-197"));
  return { index, profile };
}
export async function compareCombinedAuthorizedDevelopmentFile({
  workspace = DEFAULT_DATA197_WORKSPACE,
  textFile,
  alpha = 0.1
} = {}) {
  if (typeof textFile !== "string" || !textFile.trim()) {
    throw new TypeError("Debe indicar una ruta de archivo de entrada.");
  }
  const text = await loadTransientInput(resolve(textFile));
  const audit = await auditCombinedAuthorizedDevelopmentProfile({ workspace });
  if (audit.status !== "combined-profile-audit-passed") {
    throw new Error("La auditoría DATA-197 no autorizó la comparación.");
  }
  const { profile, index } = await loadCombinedProfile(workspace, audit.profileSha256);
  const comparison = scoreAuthorizedDevelopmentText(profile, text, { alpha });
  return Object.freeze({
    status: "combined-reference-profile-comparison-only",
    profileAuditStatus: audit.status,
    candidateSourceCount: index.sourceCount,
    trainedSourceCount: audit.trainedSourceCount,
    trainedLanguageCount: audit.trainedLanguageCount,
    trainedLanguages: Object.freeze([...index.uniqueTrainingLanguages]),
    comparison
  });
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseCombinedComparisonArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-198 — comparación de referencia contra el perfil DATA-197 combinado y privado.\n" +
      "npm --prefix 2 run compare:combined-authorized-development-text -- --text-file=RUTA [--workspace=RUTA] [--alpha=0.1]\n" +
      "La salida no asigna idioma/variante, no calcula probabilidad y no guarda el texto entrante.\n"
    );
    return 0;
  }
  const result = await compareCombinedAuthorizedDevelopmentFile(args);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write("DATA-198 ERROR: " + String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
