import { readdir } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const RETIRED_QUARANTINED_CORPUS_TEST_FILES = Object.freeze([
  "public-domain-human-corpus.test.mjs",
  "public-domain-human-corpus-full-analysis.test.mjs",
  // Cross-area integration tests are executed by the dedicated integration workflow after building all areas.
  "integration/areas-1-2-3.entity-mentions.integration.test.mjs",
  "integration/areas-2-3.entity-mentions.integration.test.mjs"
]);
const retired = new Set(RETIRED_QUARANTINED_CORPUS_TEST_FILES);

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "integration") continue;
      files.push(...await collect(absolute));
    } else if (entry.isFile() && entry.name.endsWith(".test.mjs") &&
               !retired.has(basename(entry.name))) {
      files.push(absolute);
    }
  }
  return files.sort();
}

export async function collectProjectTestFiles() {
  return collect(join(projectRoot, "tests"));
}

const files = [...await collectProjectTestFiles(), join(projectRoot, "tests/integration/areas-2-3.textgrid-conssa.integration.test.mjs")];
if (files.length === 0) throw new Error("No se encontraron pruebas activas del proyecto.");
const result = spawnSync(process.execPath, ["--test", ...files], { cwd: projectRoot, stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
