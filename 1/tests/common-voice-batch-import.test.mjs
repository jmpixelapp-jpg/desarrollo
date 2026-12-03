import test from "node:test";
import assert from "node:assert/strict";
import { lstat, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditCommonVoiceCorpus } from "../scripts/audit-common-voice-corpus.mjs";
import {
  assertPrivateOutputDirectoryPhysical,
  importCommonVoiceBatch,
  parseBatchOptions,
  validateBatchManifest
} from "../scripts/import-common-voice-batch.mjs";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CATALOG_PATH = path.join(
  REPO_ROOT, "1", "data", "external-corpus", "common-voice-v27-availability.json"
);
const CAPTURED_AT = "2026-12-03T12:00:00.000Z";
const HEADER = "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale";
const makeRow = (speaker, clip, sentence, locale) =>
  [speaker, clip, JSON.stringify(sentence), "1", "0", "thirties", "private", "private", locale].join("\t");

async function writeFixture(root, language, locale, sentence) {
  const directory = path.join(root, language);
  await mkdir(directory, { recursive: true });
  const input = path.join(directory, "train.tsv");
  await writeFile(input, [
    HEADER,
    makeRow("speaker-private-" + language, "clips/private-" + language + ".mp3", sentence, locale)
  ].join("\n") + "\n", "utf8");
  return input;
}

async function writeManifest(root, datasets) {
  const manifestPath = path.join(root, "intake-manifest.json");
  await writeFile(manifestPath, JSON.stringify({
    schemaVersion: "common-voice-v27-intake-manifest/1.0.0",
    release: "27.0",
    license: "CC0-1.0",
    datasets
  }, null, 2) + "\n", "utf8");
  return manifestPath;
}

test("importa varios idiomas con IDs oficiales y conserva solo transcripciones train", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-batch-"));
  const outputDirectory = path.join(root, "private-output");
  const tamilSentence = "இன்று காலை மழை மெதுவாக பெய்தது.";
  const urduSentence = "آج صبح ہلکی بارش ہوئی۔";
  try {
    const tamilInput = await writeFixture(root, "ta", "ta", tamilSentence);
    const urduInput = await writeFixture(root, "ur", "ur", urduSentence);
    const manifestPath = await writeManifest(root, [
      {
        languageBase: "ta",
        locale: "ta",
        datasetId: "cmu5x7cbc00dqo1071wdidlpf",
        trainTsvPath: path.relative(root, tamilInput)
      },
      {
        languageBase: "ur",
        locale: "ur",
        datasetId: "cmu5x1w3400cyo107st8cgsoq",
        trainTsvPath: path.relative(root, urduInput)
      }
    ]);
    const options = parseBatchOptions([
      "--manifest=" + manifestPath,
      "--output-dir=" + outputDirectory,
      "--max-records=100",
      "--captured-at=" + CAPTURED_AT
    ]);
    const result = await importCommonVoiceBatch(options, { catalogPath: CATALOG_PATH });

    assert.equal(result.status, "acquired");
    assert.equal(result.packageCountRequested, 2);
    assert.equal(result.packageCountImported, 2);
    assert.equal(result.acceptedRecords, 2);
    assert.equal(result.packages.length, 2);
    assert.equal(result.privacy.transcriptTextIncluded, false);
    assert.equal(result.privacy.privateInputPathsIncluded, false);

    for (const item of result.packages) {
      assert.equal(item.status, "acquired");
      assert.match(item.inputFileSha256, /^[a-f0-9]{64}$/u);
      assert.match(item.outputFileSha256, /^[a-f0-9]{64}$/u);
      const records = (await readFile(path.join(outputDirectory, item.outputFile), "utf8"))
        .trim().split("\n").map(JSON.parse);
      assert.equal(records.length, 1);
      assert.equal(records[0].sourceDatasetId, item.datasetId);
      assert.equal(records[0].sourceDatasetUrl, item.datasetUrl);
      assert.equal(records[0].split, "train");
      assert.equal(records[0].license, "CC0-1.0");
      assert.equal(JSON.stringify(records[0]).includes("speaker-private"), false);
      assert.equal(JSON.stringify(records[0]).includes("clips/private-"), false);
      assert.equal(JSON.stringify(records[0]).includes("private-output"), false);
    }
    const receipt = JSON.parse(await readFile(result.receiptPath, "utf8"));
    assert.equal(receipt.status, "acquired");
    assert.equal(receipt.acceptedRecords, 2);
    assert.equal(receipt.packages.length, 2);
    if (process.platform !== "win32") {
      assert.equal((await stat(outputDirectory)).mode & 0o777, 0o700);
      assert.equal((await stat(result.receiptPath)).mode & 0o777, 0o600);
      for (const item of result.packages) {
        assert.equal((await stat(path.join(outputDirectory, item.outputFile))).mode & 0o777, 0o600);
        assert.equal((await stat(path.join(outputDirectory, item.summaryFile))).mode & 0o777, 0o600);
      }
    }
    assert.equal(JSON.stringify(receipt).includes(tamilSentence), false);
    assert.equal(JSON.stringify(receipt).includes(urduSentence), false);
    assert.equal(JSON.stringify(receipt).includes(root), false);

    const audit = await auditCommonVoiceCorpus({ inputDirectory: outputDirectory });
    assert.equal(audit.status, "pass-with-coverage-gaps");
    assert.equal(audit.issueCount, 0);
    assert.equal(audit.totalRecords, 2);
    assert.deepEqual(audit.languagesWithData, ["ta", "ur"]);
    assert.equal(audit.files.every((item) => /^cmu5x/u.test(item.sourceDatasetId)), true);
    assert.equal(JSON.stringify(audit).includes(tamilSentence), false);
    assert.equal(JSON.stringify(audit).includes(urduSentence), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("el auditor bloquea resúmenes Common Voice con locale regional aunque el ID sea oficial", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-audit-regional-locale-"));
  const outputDirectory = path.join(root, "private-output");
  try {
    const input = await writeFixture(root, "ta", "ta", "தமிழ் சோதனை உரை.");
    const manifestPath = await writeManifest(root, [{
      languageBase: "ta",
      locale: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      trainTsvPath: path.relative(root, input)
    }]);
    const options = parseBatchOptions([
      "--manifest=" + manifestPath,
      "--output-dir=" + outputDirectory,
      "--max-records=100",
      "--captured-at=" + CAPTURED_AT
    ]);
    const imported = await importCommonVoiceBatch(options, { catalogPath: CATALOG_PATH });
    const summaryPath = path.join(outputDirectory, imported.packages[0].summaryFile);
    const summary = JSON.parse(await readFile(summaryPath, "utf8"));
    summary.sourceLocale = "ta-IN";
    await writeFile(summaryPath, JSON.stringify(summary, null, 2) + "\n", "utf8");

    const audit = await auditCommonVoiceCorpus({ inputDirectory: outputDirectory });
    assert.equal(audit.status, "blocked");
    assert.ok(audit.issues.some(item => item.code === "summary-contract"));
    assert.equal(audit.totalRecords, 0);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("bloquea IDs falsos, locale distinto y candidatos regionales no incluidos en la lista exacta", async () => {
  const catalog = JSON.parse(await readFile(CATALOG_PATH, "utf8"));
  const manifestPath = path.join(os.tmpdir(), "manifest.json");
  const valid = {
    schemaVersion: "common-voice-v27-intake-manifest/1.0.0",
    release: "27.0",
    license: "CC0-1.0",
    datasets: [{
      languageBase: "ta",
      locale: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      trainTsvPath: "ta/train.tsv"
    }]
  };
  const changedId = structuredClone(valid);
  changedId.datasets[0].datasetId = "cmu5x1w3400cyo107st8cgsoq";
  await assert.rejects(
    validateBatchManifest(changedId, manifestPath, catalog),
    /Paquete no autorizado/u
  );
  const changedLocale = structuredClone(valid);
  changedLocale.datasets[0].locale = "ta-IN";
  await assert.rejects(
    validateBatchManifest(changedLocale, manifestPath, catalog),
    /Paquete no autorizado/u
  );
  const regionalOnly = structuredClone(valid);
  regionalOnly.datasets[0] = {
    languageBase: "sv",
    locale: "sv-SE",
    datasetId: "cmu5w9ub700b4o10780ew57mk",
    trainTsvPath: "sv/train.tsv"
  };
  await assert.rejects(
    validateBatchManifest(regionalOnly, manifestPath, catalog),
    /Paquete no autorizado/u
  );
});

test("el importador batch rechaza variantes regionales incluso si el catálogo local fue alterado", async () => {
  const catalog = JSON.parse(await readFile(CATALOG_PATH, "utf8"));
  const manifestPath = path.join(os.tmpdir(), "manifest.json");
  const valid = {
    schemaVersion: "common-voice-v27-intake-manifest/1.0.0",
    release: "27.0",
    license: "CC0-1.0",
    datasets: [{
      languageBase: "ta",
      locale: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      trainTsvPath: "ta/train.tsv"
    }]
  };

  const regionalLocaleCatalog = structuredClone(catalog);
  regionalLocaleCatalog.packages.find(item => item.languageBase === "ta").locale = "ta-IN";
  await assert.rejects(
    validateBatchManifest(valid, manifestPath, regionalLocaleCatalog),
    /lista local contiene una entrada de paquete inválida/u
  );

  const regionalBaseCatalog = structuredClone(catalog);
  const tamil = regionalBaseCatalog.packages.find(item => item.languageBase === "ta");
  tamil.languageBase = "ta-IN";
  tamil.locale = "ta-IN";
  await assert.rejects(
    validateBatchManifest(valid, manifestPath, regionalBaseCatalog),
    /lista local contiene una entrada de paquete inválida/u
  );
});

test("rechaza idiomas repetidos y una misma ruta train reutilizada", async () => {
  const catalog = JSON.parse(await readFile(CATALOG_PATH, "utf8"));
  const base = {
    schemaVersion: "common-voice-v27-intake-manifest/1.0.0",
    release: "27.0",
    license: "CC0-1.0"
  };
  const ta = {
    languageBase: "ta",
    locale: "ta",
    datasetId: "cmu5x7cbc00dqo1071wdidlpf",
    trainTsvPath: "ta/train.tsv"
  };
  const sameLanguage = { ...ta };
  await assert.rejects(
    validateBatchManifest({ ...base, datasets: [ta, sameLanguage] }, "/tmp/manifest.json", catalog),
    /repite el idioma ta/u
  );
  const ur = {
    languageBase: "ur",
    locale: "ur",
    datasetId: "cmu5x1w3400cyo107st8cgsoq",
    trainTsvPath: "ta/train.tsv"
  };
  await assert.rejects(
    validateBatchManifest({ ...base, datasets: [ta, ur] }, "/tmp/manifest.json", catalog),
    /misma ruta de entrada/u
  );
});



test("rechaza manifiestos y TSV ubicados en directorios versionables del repositorio", async () => {
  const catalog = JSON.parse(await readFile(CATALOG_PATH, "utf8"));
  const baseManifest = {
    schemaVersion: "common-voice-v27-intake-manifest/1.0.0",
    release: "27.0",
    license: "CC0-1.0",
    datasets: [{
      languageBase: "ta",
      locale: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      trainTsvPath: path.join(REPO_ROOT, "tracked-data", "ta", "train.tsv")
    }]
  };
  await assert.rejects(
    validateBatchManifest(baseManifest, path.join(os.tmpdir(), "private-manifest.json"), catalog),
    /fuera del repositorio o dentro de data\/external-corpus\/acquired/u
  );

  const privateManifestPath = path.join(os.tmpdir(), "tracked-manifest.json");
  const privateTsvRoot = path.join(os.tmpdir(), "tracked-input");
  const input = await writeFixture(privateTsvRoot, "ta", "ta", "Texto de prueba.");
  const validManifest = await writeManifest(privateTsvRoot, [{
    languageBase: "ta",
    locale: "ta",
    datasetId: "cmu5x7cbc00dqo1071wdidlpf",
    trainTsvPath: path.relative(privateTsvRoot, input)
  }]);
  const options = parseBatchOptions([
    "--manifest=" + path.join(REPO_ROOT, "tracked-manifest.json"),
    "--output-dir=" + path.join(os.tmpdir(), "private-common-voice-output")
  ]);
  await assert.rejects(
    importCommonVoiceBatch(options, { catalogPath: CATALOG_PATH }),
    /fuera del repositorio o dentro de data\/external-corpus\/acquired/u
  );
  await rm(privateTsvRoot, { recursive: true, force: true });
  await rm(privateManifestPath, { force: true });
  await rm(validManifest, { force: true });
});

test("bloquea escribir corpus Common Voice en rutas versionadas del repositorio", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-batch-output-privacy-"));
  try {
    const input = await writeFixture(root, "ta", "ta", "Texto de prueba.");
    const manifestPath = await writeManifest(root, [{
      languageBase: "ta",
      locale: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      trainTsvPath: path.relative(root, input)
    }]);
    const options = parseBatchOptions([
      "--manifest=" + manifestPath,
      "--output-dir=" + path.join(REPO_ROOT, "do-not-create-private-corpus-here"),
      "--captured-at=" + CAPTURED_AT
    ]);
    await assert.rejects(
      importCommonVoiceBatch(options, { catalogPath: CATALOG_PATH }),
      /data\/external-corpus\/acquired/u
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});


test("registra importaciones parciales sin archivos del idioma fallido y permite recuperación explícita", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-batch-recovery-"));
  const outputDirectory = path.join(root, "private-output");
  const capturedAt = CAPTURED_AT;
  try {
    const taInput = await writeFixture(root, "ta", "ta", "தமிழில் ஒரு சோதனை வாக்கியம்.");
    const urInput = await writeFixture(root, "ur", "ur", "اردو میں ایک آزمائشی جملہ۔");

    // Keep a syntactically readable TSV, but remove the required locale column.
    await writeFile(urInput, [
      "client_id\tpath\tsentence",
      makeRow("speaker-private-ur", "clips/private-ur.mp3", "اردو میں ایک آزمائشی جملہ۔", "ur")
        .split("\t").slice(0, 3).join("\t")
    ].join("\n") + "\n", "utf8");

    const manifestPath = await writeManifest(root, [
      {
        languageBase: "ta",
        locale: "ta",
        datasetId: "cmu5x7cbc00dqo1071wdidlpf",
        trainTsvPath: path.relative(root, taInput)
      },
      {
        languageBase: "ur",
        locale: "ur",
        datasetId: "cmu5x1w3400cyo107st8cgsoq",
        trainTsvPath: path.relative(root, urInput)
      }
    ]);

    const partialOptions = parseBatchOptions([
      "--manifest=" + manifestPath,
      "--output-dir=" + outputDirectory,
      "--max-records=100",
      "--captured-at=" + capturedAt
    ]);
    const partial = await importCommonVoiceBatch(partialOptions, { catalogPath: CATALOG_PATH });

    assert.equal(partial.status, "partial");
    assert.equal(partial.packageCountRequested, 2);
    assert.equal(partial.packageCountImported, 1);
    assert.equal(partial.acceptedRecords, 1);
    assert.equal(partial.packages.find((item) => item.languageBase === "ta").status, "acquired");
    assert.equal(partial.packages.find((item) => item.languageBase === "ur").status, "failed");
    assert.equal(partial.packages.find((item) => item.languageBase === "ur").failureType, "import-failed");
    assert.equal(JSON.stringify(partial).includes("speaker-private"), false);
    const partialReceipt = JSON.parse(await readFile(partial.receiptPath, "utf8"));
    assert.equal(JSON.stringify(partialReceipt).includes(root), false);
    assert.equal(JSON.stringify(partialReceipt).includes("speaker-private"), false);

    const taOutput = path.join(outputDirectory, "common-voice-ta-27.0-2026-12-03.training.jsonl");
    const taSummary = path.join(outputDirectory, "common-voice-ta-27.0-2026-12-03.summary.json");
    const urOutput = path.join(outputDirectory, "common-voice-ur-27.0-2026-12-03.training.jsonl");
    const urSummary = path.join(outputDirectory, "common-voice-ur-27.0-2026-12-03.summary.json");
    assert.equal((await readFile(taOutput, "utf8")).trim().split("\n").length, 1);
    assert.ok((await readFile(taSummary, "utf8")).includes('"status": "acquired"'));
    await assert.rejects(readFile(urOutput), (error) => error?.code === "ENOENT");
    await assert.rejects(readFile(urSummary), (error) => error?.code === "ENOENT");

    // Repair the owner-supplied Urdu TSV and explicitly overwrite the recorded partial run.
    await writeFixture(root, "ur", "ur", "اردو میں ایک آزمائشی جملہ۔");
    const retryOptions = parseBatchOptions([
      "--manifest=" + manifestPath,
      "--output-dir=" + outputDirectory,
      "--max-records=100",
      "--captured-at=" + capturedAt,
      "--overwrite"
    ]);
    const recovered = await importCommonVoiceBatch(retryOptions, { catalogPath: CATALOG_PATH });

    assert.equal(recovered.status, "acquired");
    assert.equal(recovered.packageCountRequested, 2);
    assert.equal(recovered.packageCountImported, 2);
    assert.equal(recovered.acceptedRecords, 2);
    assert.equal(recovered.overwriteUsed, true);
    assert.deepEqual(recovered.packages.map((item) => item.languageBase), ["ta", "ur"]);
    for (const outputPath of [taOutput, urOutput]) {
      assert.equal((await readFile(outputPath, "utf8")).trim().split("\n").length, 1);
    }
    const finalReceipt = JSON.parse(await readFile(recovered.receiptPath, "utf8"));
    assert.equal(finalReceipt.status, "acquired");
    assert.equal(finalReceipt.packageCountImported, 2);
    assert.equal(JSON.stringify(finalReceipt).includes("speaker-private"), false);
    assert.equal(JSON.stringify(finalReceipt).includes(root), false);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rechaza una repetición de --overwrite en el importador Common Voice por lotes", () => {
  assert.throws(() => parseBatchOptions(["--manifest=x", "--overwrite", "--overwrite"]),
    /Opción duplicada: --overwrite/u);
});

test("bloquea enlaces simbólicos externos que apuntan a entradas o salidas versionables", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-batch-symlink-"));
  try {
    const externalInputDirectory = path.join(root, "external-input");
    await mkdir(externalInputDirectory, { recursive: true });
    const linkedInput = path.join(externalInputDirectory, "train.tsv");
    try {
      await symlink(path.join(REPO_ROOT, "1", "package.json"), linkedInput, "file");
    } catch (error) {
      if (["EPERM", "EACCES", "ENOTSUP", "EINVAL"].includes(error?.code)) {
        t.skip("El entorno no permite crear enlaces simbólicos para esta prueba.");
        return;
      }
      throw error;
    }

    const inputManifestPath = await writeManifest(root, [{
      languageBase: "ta",
      locale: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      trainTsvPath: path.relative(root, linkedInput)
    }]);
    await assert.rejects(
      importCommonVoiceBatch(
        parseBatchOptions([
          "--manifest=" + inputManifestPath,
          "--output-dir=" + path.join(root, "safe-output"),
          "--captured-at=" + CAPTURED_AT
        ]),
        { catalogPath: CATALOG_PATH }
      ),
      /ruta física de un TSV apunta a datos versionables/u
    );

    const realInput = await writeFixture(root, "ta", "ta", "Texto privado de prueba.");
    const outputCaseDirectory = path.join(root, "output-case");
    await mkdir(outputCaseDirectory, { recursive: true });
    const outputManifestPath = await writeManifest(outputCaseDirectory, [{
      languageBase: "ta",
      locale: "ta",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      trainTsvPath: path.relative(path.join(root, "output-case"), realInput)
    }]);
    const linkedOutput = path.join(root, "linked-output");
    await symlink(REPO_ROOT, linkedOutput, "dir");
    await assert.rejects(
      importCommonVoiceBatch(
        parseBatchOptions([
          "--manifest=" + outputManifestPath,
          "--output-dir=" + linkedOutput,
          "--captured-at=" + CAPTURED_AT
        ]),
        { catalogPath: CATALOG_PATH }
      ),
      /ruta física Common Voice apunta a una carpeta versionable del repositorio/u
    );
    assert.equal(await readFile(path.join(REPO_ROOT, "1", "package.json"), "utf8").then(() => true), true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rechaza una raíz privada Common Voice enlazada a una carpeta versionable en un repositorio aislado", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "common-voice-private-root-symlink-"));
  const fakeRepository = path.join(root, "repository");
  const trackedDocs = path.join(fakeRepository, "1", "docs");
  const privateAcquired = path.join(fakeRepository, "1", "data", "external-corpus", "acquired");
  try {
    await mkdir(trackedDocs, { recursive: true });
    await mkdir(path.dirname(privateAcquired), { recursive: true });
    try {
      await symlink(trackedDocs, privateAcquired, "dir");
    } catch (error) {
      if (["EPERM", "EACCES", "ENOTSUP", "EINVAL"].includes(error?.code)) {
        t.skip("El entorno no permite crear symlinks para probar la raíz acquired.");
        return;
      }
      throw error;
    }

    await assert.rejects(
      assertPrivateOutputDirectoryPhysical(path.join(privateAcquired, "must-not-write"), {
        repositoryRoot: fakeRepository,
        privateAcquiredDirectory: privateAcquired
      }),
      /raíz privada Common Voice apunta físicamente a una carpeta versionable/u
    );
    await assert.rejects(
      lstat(path.join(trackedDocs, "must-not-write")),
      (error) => error?.code === "ENOENT"
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("valida los argumentos del comando por lotes", () => {
  assert.throws(() => parseBatchOptions([]), /Se requiere --manifest/u);
  assert.throws(() => parseBatchOptions(["--manifest=x", "--max-records=0"]), /entre 1 y 250000/u);
  assert.throws(() => parseBatchOptions(["--manifest=x", "--max-records=4", "--max-records=5"]), /Opción duplicada/u);
  assert.throws(() => parseBatchOptions(["--manifest=x", "--unknown=y"]), /no reconocida/u);
});
