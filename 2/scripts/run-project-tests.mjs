import { spawnSync } from "node:child_process";
import { readdir } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// DATA-181 re-enables the source-specific Wikisource importer. DATA-188 also
// re-enables the read-only cross-source overlap audit under Area 2 validation.
// The aggregate external-coverage fixture remains retired until its Tatoeba
// receipt is upgraded from the 2026-12-03 detailed snapshot to the 2026-12-08 import.
export const RETIRED_EXTERNAL_CORPUS_TEST_FILES = Object.freeze([
  "audit-wikisource-records.test.mjs",
  "external-training-coverage-audit.test.mjs",
  "data136-common-voice-locale-intake.test.mjs",
  "external-training-corpus.test.mjs",
  "external-training-release-discovery.test.mjs",
]);

const retiredFiles = new Set(RETIRED_EXTERNAL_CORPUS_TEST_FILES);

async function collectTestFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectTestFiles(absolute));
    } else if (entry.isFile() && entry.name.endsWith(".test.mjs") &&
        !retiredFiles.has(basename(entry.name))) {
      files.push(absolute);
    }
  }
  return files.sort();
}

export async function collectProjectTestFiles() {
  return collectTestFiles(join(projectRoot, "tests"));
}

async function main() {
  const files = await collectProjectTestFiles();
  if (files.length === 0) {
    throw new Error("No se encontraron pruebas de proyecto ejecutables.");
  }

  const result = spawnSync(process.execPath, ["--test", ...files], {
    cwd: projectRoot,
    stdio: "inherit"
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
