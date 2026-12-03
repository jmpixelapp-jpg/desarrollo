import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createCommonVoiceBatchManifest,
  parseTemplateOptions
} from "../scripts/create-common-voice-batch-manifest.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CATALOG_PATH = path.join(
  REPO_ROOT, "1", "data", "external-corpus", "common-voice-v27-availability.json"
);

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

test("valida argumentos, códigos repetidos y reemplazo explícito", async () => {
  assert.throws(() => parseTemplateOptions([]), /Se requiere --output/u);
  assert.throws(() => parseTemplateOptions(["--output=x", "--languages=ta,ta"]), /duplicados/u);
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
