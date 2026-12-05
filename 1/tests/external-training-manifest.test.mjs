import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseOptions, prepareExternalTrainingManifest } from "../scripts/prepare-external-training-manifest.mjs";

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

function createTatoebaAudit() {
  return {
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
  };
}

test("prepara un manifiesto privado solo con Tatoeba cuando Common Voice no está autorizado", async () => {
  const dirs = await setup();
  let commonVoiceCalls = 0;
  try {
    const result = await prepareExternalTrainingManifest({
      tatoebaDirectory: dirs.tatoebaDirectory,
      commonVoiceDirectory: dirs.commonVoiceDirectory,
      outputDirectory: dirs.outputDirectory,
      createdAt: capturedAt
    }, {
      auditTatoeba: async () => createTatoebaAudit(),
      auditCommonVoice: async () => { commonVoiceCalls++; throw new Error("Common Voice must remain disabled."); }
    });
    assert.equal(commonVoiceCalls, 0);
    assert.equal(result.status, "ready-with-coverage-gaps");
    assert.equal(result.totalRecords, 2);
    assert.equal(result.fileCount, 1);
    assert.equal(result.languagesWithDataCount, 1);
    assert.equal(result.languageCoveragePercent, 3.33);
    assert.deepEqual(result.recordsBySource, { tatoeba: 2 });
    assert.equal(result.audits.find(x => x.source === "mozilla-common-voice").status, "not-enabled");
    const raw = await readFile(result.manifestPath, "utf8");
    const manifest = JSON.parse(raw);
    assert.equal(manifest.split, "train-only");
    assert.equal(manifest.files.length, 1);
    assert.equal(manifest.files[0].source, "tatoeba");
    assert.equal(manifest.files[0].relativePath, "../tatoeba/tatoeba-en-2026-12-02.training.jsonl");
    assert.equal(manifest.dataPolicy.transcriptTextCopiedIntoManifest, false);
    assert.equal(manifest.dataPolicy.externalDataMergedIntoOwnCorpus, false);
    assert.equal(manifest.dataPolicy.validationOrTestRowsIncluded, false);
    assert.equal(manifest.integrationBoundary.includes("does not train a model"), true);
    assert.equal(raw.includes("Hola, mundo."), false);
  } finally {
    await rm(dirs.root, { recursive: true, force: true });
  }
});

test("no ejecuta ni incluye Common Voice regional ni paquetes sin identidad mientras su fuente siga deshabilitada", async () => {
  const dirs = await setup();
  let commonVoiceCalls = 0;
  try {
    const result = await prepareExternalTrainingManifest({
      tatoebaDirectory: dirs.tatoebaDirectory,
      commonVoiceDirectory: dirs.commonVoiceDirectory,
      outputDirectory: dirs.outputDirectory,
      createdAt: capturedAt,
      write: false
    }, {
      auditTatoeba: async () => createTatoebaAudit(),
      auditCommonVoice: async () => { commonVoiceCalls++; return { status: "blocked", issueCount: 1 }; }
    });
    assert.equal(commonVoiceCalls, 0);
    assert.equal(result.status, "ready-with-coverage-gaps");
    assert.equal(result.fileCount, 1);
    assert.deepEqual(result.recordsBySource, { tatoeba: 2 });
  } finally {
    await rm(dirs.root, { recursive: true, force: true });
  }
});

test("bloquea el manifiesto cuando el auditor Tatoeba detecta registros inválidos", async () => {
  const dirs = await setup();
  try {
    const result = await prepareExternalTrainingManifest({
      tatoebaDirectory: dirs.tatoebaDirectory,
      commonVoiceDirectory: dirs.commonVoiceDirectory,
      outputDirectory: dirs.outputDirectory,
      createdAt: capturedAt,
      write: false
    }, {
      auditTatoeba: async () => ({
        status: "blocked", totalRecords: 2, issueCount: 1, issues: [{ code: "text-hash-mismatch" }]
      }),
      auditCommonVoice: async () => { throw new Error("Common Voice must remain disabled."); }
    });
    assert.equal(result.status, "blocked");
    assert.equal(result.manifestPath, null);
    assert.equal(result.blockedSources[0].source, "tatoeba");
  } finally {
    await rm(dirs.root, { recursive: true, force: true });
  }
});

test("no inventa un corpus ni crea manifiesto cuando Tatoeba aún no existe", async () => {
  const dirs = await setup();
  try {
    const result = await prepareExternalTrainingManifest({
      tatoebaDirectory: dirs.tatoebaDirectory,
      commonVoiceDirectory: dirs.commonVoiceDirectory,
      outputDirectory: dirs.outputDirectory,
      createdAt: capturedAt,
      write: false
    }, {
      auditTatoeba: async () => ({ status: "no-corpus-found", totalRecords: 0 }),
      auditCommonVoice: async () => { throw new Error("Common Voice must remain disabled."); }
    });
    assert.equal(result.status, "no-corpus-found");
    assert.equal(result.totalRecords, 0);
    assert.equal(result.languagesWithDataCount, 0);
    assert.equal(result.languageCoveragePercent, 0);
    assert.equal(result.languagesWithoutData.length, 30);
    assert.equal(result.manifestPath, null);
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
      prepareExternalTrainingManifest({ outputDirectory: alias, createdAt: capturedAt }, {
        auditTatoeba: async () => { auditCalls++; return createTatoebaAudit(); },
        auditCommonVoice: async () => { auditCalls++; return {}; }
      }),
      /destino físico Tatoeba apunta a una carpeta versionada/u
    );
    assert.equal(auditCalls, 0);
    await assert.rejects(readdir(path.join(repositoryRoot, "1", "docs", "output-alias")), { code: "ENOENT" });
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
