import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseOptions,
  prepareExternalTrainingManifest
} from "../scripts/prepare-external-training-manifest.mjs";

const sha = (letter) => letter.repeat(64);
const capturedAt = "2026-12-02T13:00:00.000Z";

async function setup() {
  const root = await mkdtemp(path.join(os.tmpdir(), "external-training-manifest-"));
  const tatoebaDirectory = path.join(root, "tatoeba");
  const commonVoiceDirectory = path.join(root, "common-voice");
  const outputDirectory = path.join(root, "training-manifests");
  await Promise.all([
    import("node:fs/promises").then(({ mkdir }) => mkdir(tatoebaDirectory, { recursive: true })),
    import("node:fs/promises").then(({ mkdir }) => mkdir(commonVoiceDirectory, { recursive: true }))
  ]);
  return { root, tatoebaDirectory, commonVoiceDirectory, outputDirectory };
}

function createAudits() {
  return {
    auditTatoeba: async () => ({
      status: "pass-with-coverage-gaps",
      totalRecords: 2,
      issueCount: 0,
      summaryFile: "tatoeba-2026-12-02.summary.json",
      files: [{
        file: "tatoeba-en-2026-12-02.training.jsonl",
        languageBase: "en",
        sourceLanguageCode: "eng",
        licenses: ["CC0 1.0"],
        recordCount: 2,
        fileSha256: sha("a"),
        issueCount: 0
      }]
    }),
    auditCommonVoice: async () => ({
      status: "pass-with-coverage-gaps",
      totalRecords: 1,
      issueCount: 0,
      files: [{
        summaryFile: "common-voice-pt-27.0-2026-12-02.summary.json",
        outputFile: "common-voice-pt-27.0-2026-12-02.training.jsonl",
        languageBase: "pt",
        sourceLanguageCode: "por",
        locale: "pt",
        release: "27.0",
        license: "CC0-1.0",
        sourceDatasetId: "cmu5wui2w00e8nq07idithpm6",
        sourceDatasetUrl: "https://mozilladatacollective.com/datasets/cmu5wui2w00e8nq07idithpm6",
        recordCount: 1,
        inputFileSha256: sha("b"),
        outputFileSha256: sha("c")
      }]
    })
  };
}

test("prepara un manifiesto solo de metadatos con ambos corpus auditados y referencias privadas", async () => {
  const dirs = await setup();
  try {
    const audits = createAudits();
    const result = await prepareExternalTrainingManifest({
      tatoebaDirectory: dirs.tatoebaDirectory,
      commonVoiceDirectory: dirs.commonVoiceDirectory,
      outputDirectory: dirs.outputDirectory,
      createdAt: capturedAt
    }, audits);
    assert.equal(result.status, "ready-with-coverage-gaps");
    assert.equal(result.totalRecords, 3);
    assert.equal(result.fileCount, 2);
    assert.equal(result.languagesWithDataCount, 2);
    assert.equal(result.languageCoveragePercent, 6.67);
    assert.deepEqual(result.recordsBySource, {
      "mozilla-common-voice": 1,
      tatoeba: 2
    });
    const raw = await readFile(result.manifestPath, "utf8");
    const manifest = JSON.parse(raw);
    if (process.platform !== "win32") {
      assert.equal((await stat(dirs.outputDirectory)).mode & 0o777, 0o700);
      assert.equal((await stat(result.manifestPath)).mode & 0o777, 0o600);
    }
    assert.equal(manifest.split, "train-only");
    assert.equal(manifest.files.length, 2);
    assert.ok(manifest.files.every((file) => file.purpose === "model-training-only"));
    assert.ok(manifest.files.every((file) => file.split === "train"));
    assert.equal(manifest.files.find((file) => file.source === "tatoeba").relativePath,
      "../tatoeba/tatoeba-en-2026-12-02.training.jsonl");
    assert.equal(manifest.files.find((file) => file.source === "mozilla-common-voice").relativePath,
      "../common-voice/common-voice-pt-27.0-2026-12-02.training.jsonl");
    assert.equal(manifest.dataPolicy.transcriptTextCopiedIntoManifest, false);
    assert.equal(manifest.dataPolicy.externalDataMergedIntoOwnCorpus, false);
    assert.equal(manifest.dataPolicy.validationOrTestRowsIncluded, false);
    assert.equal(manifest.integrationBoundary.includes("does not train a model"), true);
    assert.equal(raw.includes("Hola, mundo."), false);
    assert.equal(raw.includes("A small lantern"), false);
  } finally {
    await rm(dirs.root, { recursive: true, force: true });
  }
});

test("no incluye Common Voice regional ni paquetes sin identidad oficial en el manifiesto maestro", async () => {
  for (const mutate of [
    file => { file.locale = "pt-BR"; },
    file => { delete file.sourceDatasetId; delete file.sourceDatasetUrl; }
  ]) {
    const dirs = await setup();
    try {
      const audits = createAudits();
      audits.auditCommonVoice = async () => {
        const result = await createAudits().auditCommonVoice();
        mutate(result.files[0]);
        return result;
      };
      await assert.rejects(
        prepareExternalTrainingManifest({
          tatoebaDirectory: dirs.tatoebaDirectory,
          commonVoiceDirectory: dirs.commonVoiceDirectory,
          outputDirectory: dirs.outputDirectory,
          createdAt: capturedAt,
          write: false
        }, audits),
        /identidad de paquete inválida/u
      );
    } finally {
      await rm(dirs.root, { recursive: true, force: true });
    }
  }
});

test("bloquea el manifiesto cuando cualquier auditor detecta datos inválidos", async () => {
  const dirs = await setup();
  try {
    const audits = createAudits();
    audits.auditCommonVoice = async () => ({
      status: "blocked",
      totalRecords: 1,
      issueCount: 1,
      issues: [{ code: "text-hash-mismatch" }]
    });
    const result = await prepareExternalTrainingManifest({
      tatoebaDirectory: dirs.tatoebaDirectory,
      commonVoiceDirectory: dirs.commonVoiceDirectory,
      outputDirectory: dirs.outputDirectory,
      createdAt: capturedAt
    }, audits);
    assert.equal(result.status, "blocked");
    assert.equal(result.manifestPath, null);
    await assert.rejects(readdir(dirs.outputDirectory), { code: "ENOENT" });
  } finally {
    await rm(dirs.root, { recursive: true, force: true });
  }
});

test("no inventa un corpus ni crea manifiesto cuando ambas fuentes aún no existen", async () => {
  const dirs = await setup();
  try {
    const result = await prepareExternalTrainingManifest({
      tatoebaDirectory: dirs.tatoebaDirectory,
      commonVoiceDirectory: dirs.commonVoiceDirectory,
      outputDirectory: dirs.outputDirectory,
      createdAt: capturedAt
    }, {
      auditTatoeba: async () => ({ status: "no-corpus-found", totalRecords: 0 }),
      auditCommonVoice: async () => ({ status: "no-corpus-found", totalRecords: 0 })
    });
    assert.equal(result.status, "no-corpus-found");
    assert.equal(result.totalRecords, 0);
    assert.equal(result.languagesWithDataCount, 0);
    assert.equal(result.languageCoveragePercent, 0);
    assert.equal(result.languagesWithoutData.length, 30);
    assert.equal(result.manifestPath, null);
    await assert.rejects(readdir(dirs.outputDirectory), { code: "ENOENT" });
  } finally {
    await rm(dirs.root, { recursive: true, force: true });
  }
});

test("rechaza una carpeta de manifiestos cuyo symlink físico apunta a datos versionables antes de auditar", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }
  const root = await mkdtemp(path.join(os.tmpdir(), "external-manifest-output-symlink-"));
  const alias = path.join(root, "output-alias");
  const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  let auditCalls = 0;
  try {
    await symlink(path.join(repositoryRoot, "1", "docs"), alias, "dir");
    await assert.rejects(
      prepareExternalTrainingManifest({
        outputDirectory: alias,
        createdAt: capturedAt
      }, {
        auditTatoeba: async () => { auditCalls++; return createAudits().auditTatoeba(); },
        auditCommonVoice: async () => { auditCalls++; return createAudits().auditCommonVoice(); }
      }),
      /destino físico Tatoeba apunta a una carpeta versionada/u
    );
    assert.equal(auditCalls, 0);
    await assert.rejects(
      readdir(path.join(repositoryRoot, "1", "docs", "output-alias")),
      { code: "ENOENT" }
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("el parser rechaza opciones duplicadas y admite --overwrite explícito", () => {
  assert.equal(parseOptions(["--overwrite"]).overwrite, true);
  assert.throws(() => parseOptions(["--overwrite", "--overwrite"]), /Opción duplicada/u);
  assert.throws(() => parseOptions(["--unknown=x"]), /Argumento no reconocido/u);
  assert.throws(() => parseOptions(["--tatoeba-dir=a", "--tatoeba-dir=b"]), /Opción duplicada/u);
});
