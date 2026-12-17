/**
 * DATA-30 native Wikisource preparation.
 *
 * The legacy DATA-30 -> COMPRENSIÓN-30 bridge remains disabled. This CLI only
 * validates and stages the already-prepared Wikisource JSONL as an Area-2-owned
 * train-only input. It does not create an Area-3 package or change source text.
 */
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import { DEFAULT_PRIVATE_ROOT } from "./prepare-wikisource-training-corpus.mjs";
import { admitNativeWikisourceTrainingRecords } from "./wikisource-native-training-intake.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const DEFAULT_MANIFEST = resolve(HERE, "../data/source-corpus-intake/wikisource-ai-review-manifest-2026-12-08.json");
export const COMPREHENSION30_WIKISOURCE_AREA3_BRIDGE_ENABLED = false;
const bridgeMessage = "La transferencia de texto externo de DATA-30 a COMPRENSIÓN-30 está deshabilitada por la política operativa vigente.";
function blocked(){throw new Error(bridgeMessage);}

/** Legacy bridge exports deliberately remain blocked. */
export function buildWikisourceNeuralTrainingPackage(){return blocked();}
export async function resolveWikisourcePreparedInput(){return blocked();}

function parseJsonl(source) {
  const lines = source.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (!lines.length || lines.some(line => !line.trim())) throw new Error("Wikisource JSONL vacío o con líneas vacías.");
  return lines.map((line, index) => {
    try { return JSON.parse(line); }
    catch { throw new Error("Wikisource JSONL inválido en línea " + (index + 1) + "."); }
  });
}
function within(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}

/**
 * Validate the native DATA-30 records without transforming them into an Area 3
 * contract. The original records are retained for the trainer's own admission.
 */
export function validateNativeWikisourceTrainingInput(rows, manifest) {
  const admitted = admitNativeWikisourceTrainingRecords(rows, manifest);
  return Object.freeze({
    records: rows,
    metadata: admitted.metadata,
    admittedDocuments: admitted.documents.length
  });
}

async function resolvePreparedInput(requestedInput, manifest) {
  const requested = requestedInput ? resolve(requestedInput) : null;
  if (requested) {
    try {
      const info = await lstat(requested);
      if (info.isFile() && !info.isSymbolicLink()) return requested;
    } catch (error) {
      if (error?.code !== "ENOENT") throw error;
    }
  }
  // Older workflow revisions passed a hard-coded 2026-12-09 folder under the
  // repository. Resolve the actual current manifest version from the private
  // acquisition root instead of fabricating a version alias or mislabelling data.
  const current = resolve(DEFAULT_PRIVATE_ROOT, "wikimedia-wikisource", manifest.datasetVersion, "prepared-training.jsonl");
  const info = await lstat(current);
  if (!info.isFile() || info.isSymbolicLink()) throw new Error("No se encontró el corpus Wikisource privado para la versión del manifiesto vigente.");
  return current;
}

async function main() {
  const arg = name => {
    const index = process.argv.indexOf(name);
    return index >= 0 ? process.argv[index + 1] : null;
  };
  const manifestPath = resolve(arg("--manifest") || DEFAULT_MANIFEST);
  const manifestRelative = relative(resolve(HERE, "../.."), manifestPath);
  if (manifestRelative === ".." || manifestRelative.startsWith(".." + sep) || isAbsolute(manifestRelative)) {
    throw new Error("El manifiesto Wikisource debe permanecer dentro de DATA-30.");
  }
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  const inputPath = await resolvePreparedInput(arg("--input"), manifest);
  const rows = parseJsonl(await readFile(inputPath, "utf8"));
  const validation = validateNativeWikisourceTrainingInput(rows, manifest);
  const outputPath = resolve(arg("--output") || "");
  const privateTempRoot = resolve(process.env.RUNNER_TEMP || tmpdir());
  if (!arg("--output") || !within(privateTempRoot, outputPath)) {
    throw new Error("La salida nativa de Wikisource debe quedar dentro del directorio temporal privado del runner.");
  }
  await mkdir(dirname(outputPath), { recursive: true, mode: 0o700 });
  await writeFile(outputPath, rows.map(row => JSON.stringify(row)).join("\n") + "\n", {
    encoding: "utf8", flag: "wx", mode: 0o600
  });
  console.log(JSON.stringify({
    status: "validated-native-data30-input",
    datasetVersion: manifest.datasetVersion,
    preparedDocuments: rows.length,
    admittedDocuments: validation.admittedDocuments,
    languageCount: validation.metadata.languageCount,
    variantCount: validation.metadata.variantCount,
    split: "train-only",
    area3BridgeEnabled: false,
    rawTextPublished: false
  }, null, 2));
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(HERE, "build-wikisource-neural-training-package.mjs")) {
  try { await main(); }
  catch (error) { process.stderr.write(String(error?.message ?? error) + "\n"); process.exitCode = 1; }
}
