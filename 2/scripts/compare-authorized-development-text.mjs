#!/usr/bin/env node
/**
 * DATA-195 — compare an input document against an audited private DATA-194 profile.
 * The input is read transiently; only scores/metadata are printed.
 */
import { lstat, readFile, realpath } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  auditAuthorizedDevelopmentCorpus,
  DEFAULT_DATA185_WORKSPACE
} from "./acquire-authorized-development-corpus.mjs";
import { scoreAuthorizedDevelopmentText } from "./score-authorized-development-profile.mjs";

const MAX_INPUT_BYTES = 2 * 1024 * 1024;
function isWithin(root, candidate) {
  const value = relative(resolve(root), resolve(candidate));
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}
export function parseArguments(argv) {
  const values = new Map();
  for (const arg of argv) {
    if (arg === "--help" || arg === "-h") return { help: true };
    const match = /^--(workspace|text-file|alpha)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1]) || !match[2].trim()) {
      throw new TypeError("Argumento inválido o repetido: " + arg);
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
    workspace: resolve(values.get("workspace") ?? DEFAULT_DATA185_WORKSPACE),
    textFile: resolve(values.get("text-file")),
    alpha
  });
}
async function loadInputText(path) {
  const info = await lstat(path, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() ||
      info.size <= 0n || info.size > BigInt(MAX_INPUT_BYTES)) {
    throw new Error("El archivo de entrada debe ser regular, no vacío y no superar 2 MiB.");
  }
  const actual = await realpath(path);
  const bytes = await readFile(actual);
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error("El archivo de entrada no contiene UTF-8 válido."); }
  if (text.startsWith("\uFEFF") || text.trim().length === 0) {
    throw new Error("El archivo de entrada está vacío o contiene BOM UTF-8.");
  }
  return text;
}
export async function compareAuthorizedDevelopmentFile({ workspace, textFile, alpha = 0.1 }) {
  const audit = await auditAuthorizedDevelopmentCorpus({ workspace });
  const workspaceRoot = await realpath(resolve(workspace));
  const profilePath = resolve(workspaceRoot, "derived/character-ngram-profile.json");
  if (!isWithin(workspaceRoot, profilePath)) throw new Error("La ruta del perfil sale del workspace.");
  const profileInfo = await lstat(profilePath, { bigint: true });
  if (profileInfo.isSymbolicLink() || !profileInfo.isFile() ||
      profileInfo.size <= 0n || profileInfo.size > 64n * 1024n * 1024n) {
    throw new Error("El perfil privado no es un archivo regular válido.");
  }
  const profileBytes = await readFile(profilePath);
  let profile;
  try { profile = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(profileBytes)); }
  catch { throw new Error("El perfil privado DATA-194 no contiene JSON UTF-8 válido."); }
  const text = await loadInputText(textFile);
  const comparison = scoreAuthorizedDevelopmentText(profile, text, { alpha });
  return Object.freeze({
    auditStatus: audit.status,
    trainedSourceCount: audit.training.trainedSourceCount,
    trainedLanguageCount: audit.training.trainedLanguageCount,
    comparison
  });
}
export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-195 — comparación estadística contra un perfil DATA-194 privado y auditado.\n" +
      "npm --prefix 2 run compare:authorized-development-text -- --text-file=RUTA [--workspace=RUTA] [--alpha=0.1]\n" +
      "La salida son puntuaciones de referencia, nunca una asignación automática de idioma/variante.\n"
    );
    return 0;
  }
  const result = await compareAuthorizedDevelopmentFile(args);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
