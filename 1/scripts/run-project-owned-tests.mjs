import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const testsDirectory = join(projectRoot, "tests");

// Legacy corpus suites below are excluded from the deterministic offline test
// runner because they depend on retired source adapters, old manifests or
// external downloads. This is not a blanket prohibition on licensed corpus use:
// the current allowlisted RUNTIME-30 acquisition, parser and trainer suites
// remain included and are validated separately by their current source policy.
const retiredExternalCorpusTestPattern =
  /^(?:cc0-test-corpus|common-voice-.*|download-and-import-common-voice|external-corpus-(?:language-source-signals|quality-audit)|external-training-.*|language-corpus-.*|prepare-and-train-external-corpus-profiles|prepare-ud-word-segmentation-profiles|private-external-training-preparation|read-conllu-word-segmentation-corpus|runtime-on-external-corpus-audit|tatoeba-corpus-.*|ud-five-variant-profile-output|ud-word-segmentation-(?:catalog|private-acquisition-doc))\.test\.mjs$/u;

export function isProjectOwnedTestFile(fileName) {
  return (
    typeof fileName === "string" &&
    fileName.endsWith(".test.mjs") &&
    !retiredExternalCorpusTestPattern.test(fileName)
  );
}

export async function discoverProjectOwnedTests() {
  const entries = await readdir(testsDirectory, { withFileTypes: true });
  const testFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".test.mjs"))
    .map((entry) => entry.name)
    .sort();

  return {
    included: testFiles.filter(isProjectOwnedTestFile),
    excluded: testFiles.filter((fileName) => !isProjectOwnedTestFile(fileName)),
  };
}

export function runProjectOwnedTests() {
  return discoverProjectOwnedTests().then(({ included, excluded }) => {
    if (included.length === 0) {
      throw new Error("No project-owned test suites were discovered.");
    }

    console.log(
      `Project-owned test suites: ${included.length}; retired external-corpus suites excluded: ${excluded.length}.`
    );

    const args = [
      "--test",
      ...included.map((fileName) => join("tests", fileName)),
    ];
    const result = spawnSync(process.execPath, args, {
      cwd: projectRoot,
      env: process.env,
      stdio: "inherit",
    });

    if (result.error) {
      throw result.error;
    }
    if (result.status === null) {
      throw new Error(
        `Node test runner terminated by signal ${result.signal ?? "unknown"}.`
      );
    }

    return result.status;
  });
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath && pathToFileURL(invokedPath).href === import.meta.url) {
  runProjectOwnedTests()
    .then((status) => {
      process.exitCode = status;
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
