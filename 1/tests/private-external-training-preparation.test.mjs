import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, stat, symlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  parsePreparationOptions,
  preparePrivateExternalTrainingData
} from "../scripts/prepare-private-external-training-data.mjs";

test("prepara localmente 30 idiomas desde Tatoeba hasta auditoría, manifiesto y lector", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-training-"));
  const requestedCodes = [];
  let sentenceId = 980000;
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);

  try {
    const result = await preparePrivateExternalTrainingData(options, {
      capturedAt: "2026-12-02T12:00:00.000Z",
      fetchImpl: async (input) => {
        const url = new URL(input);
        const sourceCode = url.searchParams.get("lang");
        requestedCodes.push(sourceCode);
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: sentenceId++,
              text: "Private integration fixture for " + sourceCode + ".",
              lang: sourceCode,
              license: "CC0 1.0",
              owner: "test-contributor",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(requestedCodes.length, 30);
    assert.ok(requestedCodes.includes("pes"));
    assert.equal(requestedCodes.includes("fas"), false);
    assert.equal(result.status, "prepared-and-reader-verified");
    assert.equal(result.acquisition.totalRecords, 30);
    assert.equal(result.acquisition.languagesWithData, 30);
    assert.equal(result.acquisition.acquisitionErrors, 0);
    assert.equal(result.acquisition.languages.length, 30);
    assert.equal(result.acquisition.recordsByLanguage.fa, 1);
    assert.equal(result.acquisition.languages.find((item) => item.languageBase === "fa").sourceLanguageCode, "pes");
    assert.equal(result.audit.status, "pass");
    assert.equal(result.audit.totalRecords, 30);
    assert.equal(result.audit.issueCount, 0);
    assert.equal(result.manifest.status, "ready");
    assert.equal(result.manifest.totalRecords, 30);
    if (process.platform !== "win32") {
      assert.equal((await stat(outputRoot)).mode & 0o777, 0o700);
      assert.equal((await stat(options.tatoebaDirectory)).mode & 0o777, 0o700);
      assert.equal((await stat(options.manifestDirectory)).mode & 0o777, 0o700);
      assert.equal(
        (await stat(path.join(options.tatoebaDirectory, "tatoeba-en-2026-12-02.training.jsonl"))).mode & 0o777,
        0o600
      );
      assert.equal((await stat(result.manifest.path)).mode & 0o777, 0o600);
    }
    assert.equal(result.manifest.fileCount, 30);
    assert.equal(result.manifest.languagesWithDataCount, 30);
    assert.deepEqual(result.manifest.languagesWithoutData, []);
    assert.equal(result.reader.status, "consumed");
    assert.equal(result.reader.recordsRead, 30);
    assert.equal(result.reader.fileCount, 30);
    assert.deepEqual(result.reader.recordsByLicense, { "CC0 1.0": 30 });
    assert.equal(Object.keys(result.reader.recordsByLanguage).length, 30);
    assert.equal(result.reader.recordsByLanguage.fa, 1);
    assert.equal(result.reader.recordsBySource.tatoeba, 30);
    assert.equal(result.reader.sha256, result.manifest.sha256);
    assert.equal(result.storage.repositoryDataGitIgnored, false);
    assert.equal(result.storage.textPrintedToConsole, false);
    assert.equal(result.trainingExecuted, false);
    assert.equal(result.validationOrTestRowsIncluded, false);
    assert.equal(JSON.stringify(result).includes("Private integration fixture"), false);

    const faFile = await readFile(path.join(outputRoot, "tatoeba", "tatoeba-fa-2026-12-02.training.jsonl"), "utf8");
    const [faRecord] = faFile.trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(faRecord.languageBase, "fa");
    assert.equal(faRecord.sourceLanguageCode, "pes");
    assert.equal(faRecord.split, "train");
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});


test("reutiliza Tatoeba local completo y reaudita sin hacer nuevas solicitudes", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-reuse-tatoeba-"));
  const capturedAt = "2026-12-03T15:00:00.000Z";
  let sentenceId = 986000;
  let acquisitionCalls = 0;
  const baseArguments = [
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ];

  try {
    const initialOptions = parsePreparationOptions(baseArguments);
    const initial = await preparePrivateExternalTrainingData(initialOptions, {
      capturedAt,
      fetchImpl: async (input) => {
        acquisitionCalls++;
        const language = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: sentenceId++,
              text: "Reusable Tatoeba fixture " + language + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "reuse-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(initial.status, "prepared-and-reader-verified");
    assert.equal(initial.acquisition.totalRecords, 30);
    const callsAfterInitialAcquisition = acquisitionCalls;
    assert.equal(callsAfterInitialAcquisition, 30);

    const reuseOptions = parsePreparationOptions([
      ...baseArguments.filter((argument) => argument !== "--cc0-only"),
      "--reuse-existing-tatoeba",
      "--overwrite"
    ]);
    assert.equal(reuseOptions.reuseExistingTatoeba, true);
    assert.equal(reuseOptions.overwrite, true);
    assert.equal(reuseOptions.acquisitionOptions.overwrite, false);

    const preflightOptions = parsePreparationOptions([
      ...baseArguments.filter((argument) => argument !== "--cc0-only"),
      "--reuse-existing-tatoeba",
      "--preflight-reuse-only"
    ]);
    let manifestPreparationCalls = 0;
    let recordConsumptionCalls = 0;
    const preflight = await preparePrivateExternalTrainingData(preflightOptions, {
      capturedAt,
      runAcquisition: async () => {
        throw new Error("La preauditoría no debe ejecutar adquisiciones nuevas.");
      },
      prepareManifest: async () => {
        manifestPreparationCalls++;
        throw new Error("La preauditoría no debe crear manifiestos.");
      },
      consumeRecords: async () => {
        recordConsumptionCalls++;
        throw new Error("La preauditoría no debe consumir registros.");
      }
    });
    assert.equal(preflight.status, "reuse-preflight-passed");
    assert.equal(preflight.acquisition.totalRecords, 30);
    assert.equal(preflight.audit.status, "pass");
    assert.equal(preflight.audit.fileCount, 30);
    assert.equal(preflight.commonVoiceImportAllowed, true);
    assert.equal(preflight.corpusFilesModified, false);
    assert.equal(preflight.outputDirectoriesCreated, false);
    assert.equal(manifestPreparationCalls, 0);
    assert.equal(recordConsumptionCalls, 0);
    assert.equal(acquisitionCalls, callsAfterInitialAcquisition);

    const cliScript = fileURLToPath(new URL(
      "../scripts/prepare-private-external-training-data.mjs",
      import.meta.url
    ));
    const cliPreflight = spawnSync(process.execPath, [
      cliScript,
      "--reuse-existing-tatoeba",
      "--preflight-reuse-only",
      "--output-root=" + outputRoot
    ], { encoding: "utf8" });
    assert.equal(cliPreflight.status, 0, cliPreflight.stderr);
    const cliResult = JSON.parse(cliPreflight.stdout);
    assert.equal(cliResult.status, "reuse-preflight-passed");
    assert.equal(cliResult.corpusFilesModified, false);
    assert.equal(cliResult.outputDirectoriesCreated, false);

    const reused = await preparePrivateExternalTrainingData(reuseOptions, {
      capturedAt,
      runAcquisition: async () => {
        throw new Error("reuse-existing-tatoeba no debe volver a consultar la red");
      }
    });

    assert.equal(acquisitionCalls, callsAfterInitialAcquisition);
    assert.equal(reused.status, "prepared-and-reader-verified");
    assert.equal(reused.acquisition.reusedExistingTatoeba, true);
    assert.equal(reused.acquisition.totalRecords, 30);
    assert.equal(reused.acquisition.languagesWithData, 30);
    assert.equal(reused.audit.status, "pass");
    assert.equal(reused.audit.issueCount, 0);
    assert.equal(reused.manifest.status, "ready");
    assert.equal(reused.manifest.totalRecords, 30);
    assert.equal(reused.reader.status, "consumed");
    assert.equal(reused.reader.recordsRead, 30);
    assert.equal(reused.reader.sha256, reused.manifest.sha256);
    assert.equal(reused.trainingExecuted, false);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("rechaza una raíz de preparación externa cuyo symlink físico apunta a carpetas versionadas", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }
  const root = await mkdtemp(path.join(os.tmpdir(), "private-training-root-symlink-"));
  const alias = path.join(root, "external-output-root");
  const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  let fetchCalls = 0;
  try {
    await symlink(path.join(repositoryRoot, "1", "docs"), alias, "dir");
    const options = parsePreparationOptions(["--output-root=" + alias, "--languages=ta,ur"]);
    await assert.rejects(
      preparePrivateExternalTrainingData(options, {
        fetchImpl: async () => { fetchCalls++; throw new Error("No debe iniciar adquisición."); }
      }),
      /destino físico Tatoeba apunta a una carpeta versionada/u
    );
    assert.equal(fetchCalls, 0);
    await assert.rejects(
      readdir(path.join(repositoryRoot, "1", "docs", "tatoeba")),
      { code: "ENOENT" }
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("la preauditoría de reutilización fallida no crea carpetas de salida", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-reuse-preflight-readonly-"));
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--reuse-existing-tatoeba",
    "--preflight-reuse-only"
  ]);
  try {
    await assert.rejects(
      preparePrivateExternalTrainingData(options),
      /No existe un corpus Tatoeba local completo y aprobado para reutilizar/u
    );
    await assert.rejects(readdir(options.tatoebaDirectory), { code: "ENOENT" });
    await assert.rejects(readdir(options.manifestDirectory), { code: "ENOENT" });
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("no permite reutilizar un corpus Tatoeba parcial o no auditado", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-reuse-incomplete-"));
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--reuse-existing-tatoeba"
  ]);
  try {
    await assert.rejects(
      preparePrivateExternalTrainingData(options),
      /No existe un corpus Tatoeba local completo y aprobado para reutilizar/u
    );
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});


test("reutiliza Tatoeba local completo y reaudita sin hacer nuevas solicitudes", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-reuse-tatoeba-"));
  const capturedAt = "2026-12-03T15:00:00.000Z";
  let sentenceId = 986000;
  let acquisitionCalls = 0;
  const baseArguments = [
    "--output-root=" + outputRoot,
    "--languages=all",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ];

  try {
    const initialOptions = parsePreparationOptions(baseArguments);
    const initial = await preparePrivateExternalTrainingData(initialOptions, {
      capturedAt,
      fetchImpl: async (input) => {
        acquisitionCalls++;
        const language = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: sentenceId++,
              text: "Reusable Tatoeba fixture " + language + ".",
              lang: language,
              license: "CC0 1.0",
              owner: "reuse-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(initial.status, "prepared-and-reader-verified");
    assert.equal(initial.acquisition.totalRecords, 30);
    assert.equal(acquisitionCalls, 30);

    const reuseOptions = parsePreparationOptions([
      ...baseArguments.filter((argument) => argument !== "--cc0-only"),
      "--reuse-existing-tatoeba",
      "--overwrite"
    ]);
    assert.equal(reuseOptions.reuseExistingTatoeba, true);
    assert.equal(reuseOptions.overwrite, true);
    assert.equal(reuseOptions.acquisitionOptions.overwrite, false);

    const reused = await preparePrivateExternalTrainingData(reuseOptions, {
      capturedAt,
      runAcquisition: async () => {
        throw new Error("reuse-existing-tatoeba no debe volver a consultar la red");
      }
    });

    assert.equal(acquisitionCalls, 30);
    assert.equal(reused.status, "prepared-and-reader-verified");
    assert.equal(reused.acquisition.reusedExistingTatoeba, true);
    assert.equal(reused.acquisition.totalRecords, 30);
    assert.equal(reused.acquisition.languagesWithData, 30);
    assert.equal(reused.audit.status, "pass");
    assert.equal(reused.audit.issueCount, 0);
    assert.equal(reused.manifest.status, "ready");
    assert.equal(reused.manifest.totalRecords, 30);
    assert.equal(reused.reader.status, "consumed");
    assert.equal(reused.reader.recordsRead, 30);
    assert.equal(reused.reader.sha256, reused.manifest.sha256);
    assert.equal(reused.trainingExecuted, false);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("no permite reutilizar un corpus Tatoeba parcial o no auditado", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-reuse-incomplete-"));
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--reuse-existing-tatoeba"
  ]);
  try {
    await assert.rejects(
      preparePrivateExternalTrainingData(options),
      /No existe un corpus Tatoeba local completo y aprobado para reutilizar/u
    );
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("un bloqueo de auditoría reporta códigos seguros sin incluir transcripciones", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-blocked-audit-"));
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=en",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only"
  ]);
  const privateSentence = "A private sentence that must never enter an audit diagnostic.";
  try {
    const result = await preparePrivateExternalTrainingData(options, {
      capturedAt: "2026-12-02T12:00:00.000Z",
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({
          data: [{
            id: 981234,
            text: privateSentence,
            lang: "eng",
            license: "CC0 1.0",
            owner: "test-contributor",
            is_unapproved: false
          }],
          paging: { has_next: false }
        })
      }),
      auditTatoeba: async () => ({
        status: "blocked",
        totalRecords: 1,
        issueCount: 2,
        issues: [
          { code: "duplicate-text-hash", file: "tatoeba-en-2026-12-02.training.jsonl", line: 1, detail: privateSentence },
          { code: "text-hash-mismatch", file: "tatoeba-en-2026-12-02.training.jsonl", line: 2, detail: "generic hash mismatch" }
        ]
      })
    });

    assert.equal(result.status, "blocked-audit");
    assert.equal(result.audit.issueCount, 2);
    assert.deepEqual(result.audit.issueCodes, ["duplicate-text-hash", "text-hash-mismatch"]);
    assert.deepEqual(result.audit.issueFiles, ["tatoeba-en-2026-12-02.training.jsonl"]);
    assert.equal(result.manifest, null);
    assert.equal(result.reader, null);
    assert.equal(JSON.stringify(result).includes(privateSentence), false);
    assert.equal(JSON.stringify(result).includes("generic hash mismatch"), false);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("el modo dry-run lista 30 consultas sin escribir corpus ni manifiestos", async () => {
  const outputRoot = path.join(os.tmpdir(), "private-external-dry-run-" + process.pid);
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=all",
    "--dry-run"
  ]);
  const result = await preparePrivateExternalTrainingData(options);
  assert.equal(result.status, "dry-run");
  assert.equal(result.queryCount, 30);
  assert.equal(result.targetLanguages.find((item) => item.languageBase === "fa").sourceLanguageCode, "pes");
  assert.equal(result.writesFiles, false);
});

test("propaga --resume a la ingesta privada y expone contadores de checkpoints incompletos", async () => {
  const outputRoot = await mkdtemp(path.join(os.tmpdir(), "private-external-resume-"));
  const options = parsePreparationOptions([
    "--output-root=" + outputRoot,
    "--languages=en",
    "--max-per-language=3",
    "--page-size=2",
    "--delay-ms=0",
    "--cc0-only",
    "--resume"
  ]);
  let seenResume = false;
  try {
    assert.equal(options.resume, true);
    assert.equal(options.acquisitionOptions.resume, true);
    const result = await preparePrivateExternalTrainingData(options, {
      runAcquisition: async (acquisitionOptions) => {
        seenResume = acquisitionOptions.resume;
        return {
          status: "partial-with-errors",
          languageCountRequested: 1,
          languagesWithDataCount: 0,
          languagesWithoutData: [{ languageBase: "en" }],
          totalRecords: 0,
          partialRecords: 2,
          partialFiles: [{ languageBase: "en", recordCount: 2, file: "tatoeba-en.partial.jsonl" }],
          errors: [{ languageBase: "en", code: "upstream-timeout", message: "timeout" }],
          languages: [{
            languageBase: "en",
            sourceLanguageCode: "eng",
            accepted: 0,
            checkpointRecords: 2,
            skipped: {},
            pages: 1,
            errors: 1
          }]
        };
      }
    });
    assert.equal(seenResume, true);
    assert.equal(result.status, "blocked-acquisition");
    assert.equal(result.acquisition.partialRecords, 2);
    assert.equal(result.acquisition.partialFiles.length, 1);
    assert.equal(result.manifest, null);
    assert.equal(result.reader, null);
  } finally {
    await rm(outputRoot, { recursive: true, force: true });
  }
});

test("rechaza raíces privadas y opciones destructivas duplicadas en lugar de usar la última", () => {
  assert.throws(
    () => parsePreparationOptions([
      "--output-root=" + path.join(os.tmpdir(), "private-root-a"),
      "--output-root=" + path.join(os.tmpdir(), "private-root-b")
    ]),
    /Opción duplicada: --output-root/u
  );
  assert.throws(
    () => parsePreparationOptions(["--overwrite", "--overwrite"]),
    /Opción duplicada: --overwrite/u
  );
  assert.throws(
    () => parsePreparationOptions([
      "--output-root=" + path.join(os.tmpdir(), "private-root"),
      "--output-root="
    ]),
    /Opción duplicada: --output-root/u
  );
});

test("rechaza reusar Tatoeba con --resume o con un filtro CC0 que no se reaplica", () => {
  assert.throws(
    () => parsePreparationOptions(["--reuse-existing-tatoeba", "--resume"]),
    /incompatible/u
  );
  assert.throws(
    () => parsePreparationOptions(["--reuse-existing-tatoeba", "--cc0-only"]),
    /no se aplica a datos Tatoeba ya adquiridos/u
  );
  assert.throws(
    () => parsePreparationOptions(["--preflight-reuse-only"]),
    /requiere --reuse-existing-tatoeba/u
  );
  assert.throws(
    () => parsePreparationOptions(["--reuse-existing-tatoeba", "--preflight-reuse-only", "--preflight-reuse-only"]),
    /Opción duplicada: --preflight-reuse-only/u
  );
  assert.throws(
    () => parsePreparationOptions(["--reuse-existing-tatoeba", "--preflight-reuse-only", "--overwrite"]),
    /no admite --overwrite/u
  );
});

test("rechaza combinar --resume con --overwrite en la preparación privada", () => {
  assert.throws(
    () => parsePreparationOptions(["--resume", "--overwrite"]),
    /incompatibles/u
  );
});

test("rechaza escribir dentro de cualquier carpeta versionada del repositorio", () => {
  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  const trackedDirectories = [
    repositoryRoot,
    path.join(repositoryRoot, "unsafe-corpus-output"),
    path.join(projectDirectory, "data", "own-language-packs", "drafts"),
    path.join(repositoryRoot, "2", "data")
  ];
  for (const trackedDirectory of trackedDirectories) {
    assert.throws(
      () => parsePreparationOptions(["--output-root=" + trackedDirectory]),
      /excluida de Git|fuera del repositorio/u
    );
  }
});
