import test from "node:test";
import assert from "node:assert/strict";
import { lstat, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createCommonVoiceBatchManifest,
  parseTemplateOptions
} from "../scripts/create-common-voice-batch-manifest.mjs";
import {
  importCommonVoiceBatch,
  parseBatchOptions
} from "../scripts/import-common-voice-batch.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CATALOG_PATH = path.join(
  REPO_ROOT, "1", "data", "external-corpus", "common-voice-v27-availability.json"
);


test("el manifiesto generado se puede ejecutar directamente con el importador por lote", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-template-e2e-"));
  const outputPath = path.join(root, "intake-manifest.json");
  const outputDirectory = path.join(root, "private-output");
  const inputDirectory = path.join(root, "ta");
  try {
    await mkdir(inputDirectory, { recursive: true });
    await writeFile(
      path.join(inputDirectory, "train.tsv"),
      [
        "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale",
        ["private-speaker", "clips/private.mp3", JSON.stringify("Texto Tamil de prueba."), "1", "0", "private", "private", "private", "ta"].join("\t")
      ].join("\n") + "\n",
      "utf8"
    );
    await createCommonVoiceBatchManifest(
      parseTemplateOptions(["--output=" + outputPath, "--languages=ta"]),
      { catalogPath: CATALOG_PATH }
    );
    const result = await importCommonVoiceBatch(
      parseBatchOptions([
        "--manifest=" + outputPath,
        "--output-dir=" + outputDirectory,
        "--captured-at=2026-12-03T12:00:00.000Z"
      ]),
      { catalogPath: CATALOG_PATH }
    );
    assert.equal(result.status, "acquired");
    assert.equal(result.packageCountImported, 1);
    assert.equal(result.acceptedRecords, 1);
    assert.equal(result.packages[0].languageBase, "ta");
    assert.equal(result.packages[0].datasetId, "cmu5x7cbc00dqo1071wdidlpf");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("genera un manifiesto privado para el subconjunto solicitado con IDs y rutas relativas", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-template-"));
  const outputPath = path.join(root, "intake-manifest.json");
  try {
    const options = parseTemplateOptions([
      "--output=" + outputPath,
      "--languages=ta,ur"
    ]);
    const result = await createCommonVoiceBatchManifest(options, { catalogPath: CATALOG_PATH });
    assert.equal(result.status, "created");
    assert.equal(result.packageCount, 2);
    assert.deepEqual(result.languages, ["ta", "ur"]);
    assert.equal(result.archiveDownloadsPerformed, false);
    assert.equal(result.transcriptDataRead, false);

    const manifest = JSON.parse(await readFile(outputPath, "utf8"));
    assert.equal(manifest.schemaVersion, "common-voice-v27-intake-manifest/1.0.0");
    assert.equal(manifest.release, "27.0");
    assert.equal(manifest.license, "CC0-1.0");
    assert.deepEqual(manifest.datasets, [
      {
        languageBase: "ta",
        locale: "ta",
        datasetId: "cmu5x7cbc00dqo1071wdidlpf",
        trainTsvPath: "ta/train.tsv"
      },
      {
        languageBase: "ur",
        locale: "ur",
        datasetId: "cmu5x1w3400cyo107st8cgsoq",
        trainTsvPath: "ur/train.tsv"
      }
    ]);
    assert.equal(JSON.stringify(manifest).includes(root), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("genera por defecto los 27 paquetes exactos del catálogo, sin declarar descargas", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-template-all-"));
  const outputPath = path.join(root, "all-available.json");
  try {
    const result = await createCommonVoiceBatchManifest(
      parseTemplateOptions(["--output=" + outputPath]),
      { catalogPath: CATALOG_PATH }
    );
    assert.equal(result.packageCount, 27);
    assert.equal(result.manifest.datasets.length, 27);
    assert.equal(new Set(result.manifest.datasets.map((item) => item.languageBase)).size, 27);
    assert.equal(result.manifest.datasets.every((item) => item.trainTsvPath.endsWith("/train.tsv")), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rechaza una repetición de --overwrite al generar el manifiesto Common Voice", () => {
  assert.throws(() => parseTemplateOptions(["--output=x", "--overwrite", "--overwrite"]),
    /Opción duplicada: --overwrite/u);
});

test("bloquea las rutas de salida dentro del repositorio y los idiomas sin paquete base exacto", async () => {
  const inRepo = path.join(REPO_ROOT, "common-voice-private-manifest.json");
  const insideOptions = parseTemplateOptions(["--output=" + inRepo, "--languages=ta"]);
  await assert.rejects(
    createCommonVoiceBatchManifest(insideOptions, { catalogPath: CATALOG_PATH }),
    /fuera del repositorio/u
  );

  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-template-invalid-"));
  try {
    for (const language of ["no", "sv", "zh"]) {
      await assert.rejects(
        createCommonVoiceBatchManifest(
          parseTemplateOptions(["--output=" + path.join(root, language + ".json"), "--languages=" + language]),
          { catalogPath: CATALOG_PATH }
        ),
        /No existe un paquete exacto/u
      );
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("crea el directorio del manifiesto con modo 0700 y el archivo con modo 0600 en POSIX", async (t) => {
  if (process.platform === "win32") {
    t.skip("En Windows los permisos efectivos se heredan de las ACL de la carpeta privada.");
    return;
  }
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-template-private-mode-"));
  const privateDirectory = path.join(root, "private", "intake");
  const outputPath = path.join(privateDirectory, "manifest.json");
  try {
    await createCommonVoiceBatchManifest(
      parseTemplateOptions(["--output=" + outputPath, "--languages=ta,ur"]),
      { catalogPath: CATALOG_PATH }
    );
    assert.equal((await stat(path.dirname(privateDirectory))).mode & 0o777, 0o700,
      "primer directorio nuevo también debe quedar privado");
    assert.equal((await stat(privateDirectory)).mode & 0o777, 0o700,
      "directorio de salida más profundo debe quedar privado");
    assert.equal((await stat(outputPath)).mode & 0o777, 0o600);

    const preexistingDirectory = path.join(root, "preexisting");
    await mkdir(preexistingDirectory, { mode: 0o755 });
    const existingMode = (await stat(preexistingDirectory)).mode & 0o777;
    const existingOutput = path.join(preexistingDirectory, "existing-manifest.json");
    await createCommonVoiceBatchManifest(
      parseTemplateOptions(["--output=" + existingOutput, "--languages=ta"]),
      { catalogPath: CATALOG_PATH }
    );
    assert.equal((await stat(preexistingDirectory)).mode & 0o777, existingMode,
      "no se deben cambiar permisos de directorios preexistentes");
    assert.equal((await stat(existingOutput)).mode & 0o777, 0o600);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("bloquea un manifiesto externo si el directorio de salida es un symlink a docs del repositorio", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-template-physical-symlink-"));
  const linkedOutputDirectory = path.join(root, "manifest-output");
  const trackedDocs = path.join(REPO_ROOT, "1", "docs");
  const outputPath = path.join(linkedOutputDirectory, "must-not-write.json");
  try {
    try {
      await symlink(trackedDocs, linkedOutputDirectory, "dir");
    } catch (error) {
      if (["EPERM", "EACCES", "ENOTSUP", "EINVAL"].includes(error?.code)) {
        t.skip("El entorno no permite crear symlinks para esta prueba.");
        return;
      }
      throw error;
    }

    await assert.rejects(
      createCommonVoiceBatchManifest(
        parseTemplateOptions(["--output=" + outputPath, "--languages=ta"]),
        { catalogPath: CATALOG_PATH }
      ),
      /destino físico .* apunta a una carpeta versionada/u
    );
    await assert.rejects(
      lstat(path.join(trackedDocs, "must-not-write.json")),
      (error) => error?.code === "ENOENT"
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("valida argumentos, códigos repetidos y reemplazo explícito", async () => {
  assert.throws(() => parseTemplateOptions([]), /Se requiere --output/u);
  assert.throws(() => parseTemplateOptions(["--output=x", "--languages=ta,ta"]), /duplicados/u);
  for (const selection of ["ta,,ur", ",ta", "ta,", "ta, ,ur", ""]) {
    assert.throws(
      () => parseTemplateOptions(["--output=x", "--languages=" + selection]),
      /sin elementos vacíos/u,
      "debe rechazar el selector con huecos: " + JSON.stringify(selection)
    );
  }
  assert.deepEqual(
    parseTemplateOptions(["--output=x", "--languages=ta, ur"]).languages,
    ["ta", "ur"]
  );
  assert.throws(() => parseTemplateOptions(["--output=x", "--unknown=y"]), /no reconocida/u);

  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-template-overwrite-"));
  const outputPath = path.join(root, "intake.json");
  try {
    await createCommonVoiceBatchManifest(
      parseTemplateOptions(["--output=" + outputPath, "--languages=ta"]),
      { catalogPath: CATALOG_PATH }
    );
    await assert.rejects(
      createCommonVoiceBatchManifest(
        parseTemplateOptions(["--output=" + outputPath, "--languages=ur"]),
        { catalogPath: CATALOG_PATH }
      ),
      /ya existe/u
    );
    await createCommonVoiceBatchManifest(
      parseTemplateOptions(["--output=" + outputPath, "--languages=ur", "--overwrite"]),
      { catalogPath: CATALOG_PATH }
    );
    const manifest = JSON.parse(await readFile(outputPath, "utf8"));
    assert.deepEqual(manifest.datasets.map((item) => item.languageBase), ["ur"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
