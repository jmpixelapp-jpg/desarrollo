import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { importCommonVoiceArchiveBatch, parseOptions } from "../scripts/import-common-voice-archives.mjs";

const catalog = {
  schemaVersion: "common-voice-package-availability/1.0.0",
  release: "27.0",
  license: "CC0-1.0",
  verifiedPackageMatchCount: 2,
  packages: [
    { languageBase: "ta", locale: "ta", datasetId: "cmu5x7cbc00dqo1071wdidlpf", datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x7cbc00dqo1071wdidlpf" },
    { languageBase: "ur", locale: "ur", datasetId: "cmu5x1w3400cyo107st8cgsoq", datasetUrl: "https://mozilladatacollective.com/datasets/cmu5x1w3400cyo107st8cgsoq" }
  ]
};
const registry = {
  schemaVersion: "1.0.0",
  registryId: "EXTERNAL-CORPUS-SOURCES-30",
  projectOwnerAuthorization: {
    decisionId: "OWNER-AUTH-EXT-CORPUS-2026-12-02",
    status: "active",
    allowedUses: ["acquisition", "training", "evaluation", "functional-testing"],
    dataOnly: true,
    provenanceRequired: true
  },
  sources: [
    { id: "mozilla-common-voice", license: "CC0-1.0", trainingLicensePolicy: { allowed: ["CC0-1.0"] } }
  ]
};

test("valida flags y selección de paquetes", () => {
  const options = parseOptions(["--package-dir=/tmp/cv", "--output-dir=/tmp/out"]);
  assert.deepEqual(options.languages, ["ko", "ur", "tr", "fa", "id", "vi", "el", "ro", "th", "ta"]);
  assert.throws(() => parseOptions(["--package-dir=/tmp/cv"]), /output-dir/u);
  assert.throws(() => parseOptions(["--package-dir=/tmp/cv", "--output-dir=/tmp/out", "--languages=ta,ta"]), /repetir códigos/u);
  assert.throws(() => parseOptions(["--package-dir=/tmp/cv", "--output-dir=/tmp/out", "--bad=1"]), /no reconocida/u);
});

test("importa los paquetes locales exactos y deja un informe solo con metadatos", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "cv-batch-test-"));
  const source = path.join(root, "downloads");
  const output = path.join(root, "private", "common-voice");
  await mkdir(source, { recursive: true });
  await writeFile(path.join(source, "ta.tar.gz"), "fixture");
  await writeFile(path.join(source, "ur.tar.gz"), "fixture");
  try {
    const options = parseOptions([
      "--package-dir=" + source,
      "--output-dir=" + output,
      "--languages=ta,ur"
    ]);
    const result = await importCommonVoiceArchiveBatch(options, {
      catalog,
      loadSourceRegistry: async () => ({ registry }),
      extractAndImportCommonVoiceArchive: async (input) => ({
        status: "acquired",
        importedTraining: {
          acceptedRecords: input.languageBase === "ta" ? 37 : 21,
          outputFileSha256: "a".repeat(64)
        },
        source: { archiveSha256: "b".repeat(64) }
      }),
      delayMs: 0
    });
    assert.equal(result.status, "acquired");
    assert.equal(result.packagesImported, 2);
    assert.equal(result.totalRecords, 58);
    assert.equal(result.audioImported, false);
    assert.equal(result.speakerIdentifiersRetained, false);
    assert.equal(result.rawTsvRetained, false);
    const saved = JSON.parse(await readFile(result.reportPath, "utf8"));
    assert.equal(saved.languages.length, 2);
    assert.equal("text" in saved, false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("bloquea si no existe el permiso permanente o el registro CC0 Common Voice", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "cv-auth-test-"));
  const source = path.join(root, "downloads");
  const output = path.join(root, "out");
  await mkdir(source, { recursive: true });
  await writeFile(path.join(source, "ta.tar.gz"), "fixture");
  try {
    const options = parseOptions(["--package-dir=" + source, "--output-dir=" + output, "--languages=ta"]);
    await assert.rejects(
      () => importCommonVoiceArchiveBatch(options, {
        catalog,
        loadSourceRegistry: async () => ({ registry: { projectOwnerAuthorization: { status: "inactive" }, sources: [] } }),
        extractAndImportCommonVoiceArchive: async () => { throw new Error("no debe importar"); }
      }),
      /permiso activo/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
