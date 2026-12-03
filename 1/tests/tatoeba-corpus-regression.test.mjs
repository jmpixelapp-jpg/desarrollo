import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  auditTatoebaCorpus,
  parseAuditOptions
} from "../scripts/audit-tatoeba-corpus.mjs";
import {
  loadSourceRegistry,
  parseOptions,
  runAcquisition
} from "../scripts/acquire-tatoeba-corpus.mjs";

const capturedAt = "2026-12-02T12:00:00.000Z";
const sample = {
  id: 910001,
  text: "A small lantern glows beside the window.",
  lang: "eng",
  license: "CC0 1.0",
  owner: "sample_contributor",
  is_unapproved: false
};

test("el CLI auditor Tatoeba rechaza opciones duplicadas y valores vacíos", () => {
  assert.throws(
    () => parseAuditOptions(["--input-dir=/private/a", "--input-dir=/private/b"]),
    /Opción repetida: --input-dir/u
  );
  assert.throws(
    () => parseAuditOptions(["--summary=/private/a.summary.json", "--summary=/private/b.summary.json"]),
    /Opción repetida: --summary/u
  );
  assert.throws(
    () => parseAuditOptions(["--help", "--help"]),
    /Opción repetida: --help/u
  );
  assert.throws(
    () => parseAuditOptions(["--input-dir="]),
    /vacío/u
  );
});

test("429 se reintenta, la paginación conserva la URL real y la cobertura se mide por los 30 idiomas", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-regression-"));
  let calls = 0;
  try {
    const options = parseOptions([
      "--languages=all",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const fetchImpl = async (input) => {
      calls += 1;
      const url = new URL(input);
      if (calls === 1) {
        return { ok: false, status: 429, headers: { get: () => "0" } };
      }
      if (url.searchParams.get("lang") === "eng") {
        if (!url.searchParams.has("after")) {
          return {
            ok: true,
            json: async () => ({
              data: [],
              paging: {
                has_next: true,
                next: "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC0%201.0&is_unapproved=no&is_orphan=no&sort=created&limit=10&showtrans=none&after=page-two"
              }
            })
          };
        }
        return { ok: true, json: async () => ({ data: [sample], paging: { has_next: false } }) };
      }
      return { ok: true, json: async () => ({ data: [], paging: { has_next: false } }) };
    };

    const summary = await runAcquisition(options, { fetchImpl, capturedAt });
    assert.equal(calls, 32);
    assert.equal(summary.status, "acquired-with-gaps");
    assert.equal(summary.languageCountRequested, 30);
    assert.equal(summary.languagesWithDataCount, 1);
    assert.equal(summary.languagesWithoutData.length, 29);
    assert.equal(summary.languageCoveragePercent, 3.33);
    assert.equal(summary.totalRecords, 1);

    const jsonlPath = path.join(directory, "tatoeba-en-2026-12-02.training.jsonl");
    const record = JSON.parse((await readFile(jsonlPath, "utf8")).trim());
    assert.match(record.sourceApiQueryUrl, /after=page-two/u);

    const audit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(audit.status, "pass-with-coverage-gaps");
    assert.equal(audit.totalRecords, 1);
    assert.equal(audit.languagesWithDataCount, 1);
    assert.equal(audit.languagesWithoutData.length, 29);
    assert.equal(audit.languageCoveragePercent, 3.33);
    assert.equal(JSON.stringify(audit).includes(sample.text), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("la misma cadena breve en idiomas distintos no se trata como duplicado", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-cross-language-identical-"));
  try {
    const options = parseOptions([
      "--languages=en,es",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const ids = { eng: 920001, spa: 920002 };
    const summary = await runAcquisition(options, {
      capturedAt,
      fetchImpl: async (input) => {
        const url = new URL(input);
        const code = url.searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: ids[code],
              text: "OK.",
              lang: code,
              license: "CC0 1.0",
              owner: "cross_language_fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(summary.status, "acquired");
    assert.equal(summary.totalRecords, 2);
    const audit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(audit.status, "pass-with-coverage-gaps");
    assert.equal(audit.totalRecords, 2);
    assert.equal(audit.issueCount, 0);
    assert.equal(audit.duplicateTextHashCount, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("deduplica texto idéntico dentro del mismo idioma antes de persistir el JSONL", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-same-language-dedup-"));
  try {
    const options = parseOptions([
      "--languages=en",
      "--max-per-language=10",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const summary = await runAcquisition(options, {
      capturedAt,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({
          data: [
            { ...sample, id: 920101, text: "The same short sentence." },
            { ...sample, id: 920102, text: "The same short sentence." },
            { ...sample, id: 920103, text: "A different sentence." }
          ],
          paging: { has_next: false }
        })
      })
    });

    assert.equal(summary.status, "acquired");
    assert.equal(summary.totalRecords, 2);
    assert.equal(summary.languages[0].accepted, 2);
    assert.equal(summary.languages[0].skipped.duplicateText, 1);
    const jsonlPath = path.join(directory, "tatoeba-en-2026-12-02.training.jsonl");
    const stored = (await readFile(jsonlPath, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(stored.length, 2);
    assert.equal(new Set(stored.map((record) => record.textSha256)).size, 2);

    const audit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(audit.status, "pass-with-coverage-gaps");
    assert.equal(audit.totalRecords, 2);
    assert.equal(audit.issueCount, 0);
    assert.equal(audit.duplicateTextHashCount, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("una adquisición sin registros queda como empty y nunca como corpus adquirido", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-empty-"));
  try {
    const options = parseOptions([
      "--languages=all",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const summary = await runAcquisition(options, {
      capturedAt,
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ data: [], paging: { has_next: false } })
      })
    });
    assert.equal(summary.status, "empty");
    assert.equal(summary.totalRecords, 0);
    assert.equal(summary.languagesWithDataCount, 0);
    assert.equal(summary.languageCoveragePercent, 0);
    const audit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(audit.status, "blocked");
    assert.equal(audit.totalRecords, 0);
    assert.equal(audit.languageCoveragePercent, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("la auditoría bloquea cambios de texto aunque se actualice el hash del archivo JSONL", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-tamper-"));
  try {
    const { registry, tatoeba } = await loadSourceRegistry();
    const { normalizeTatoebaSentence } = await import("../scripts/acquire-tatoeba-corpus.mjs");
    const language = tatoeba.languageCodes.find((item) => item.base === "en");
    const original = normalizeTatoebaSentence(
      sample, language, capturedAt, "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC0%201.0"
    ).record;
    const tampered = { ...original, text: "This text was modified after collection." };
    const filename = "tatoeba-en-2026-12-02.training.jsonl";
    const fileContent = JSON.stringify(tampered) + "\n";
    const { createHash } = await import("node:crypto");
    await import("node:fs/promises").then(({ writeFile }) => writeFile(path.join(directory, filename), fileContent));
    const summary = {
      schemaVersion: "external-corpus-acquisition-summary/1.0.0",
      source: "tatoeba",
      sourceRegistry: registry.registryId,
      purpose: "model-training-only",
      split: "train-only",
      totalRecords: 1,
      files: [{
        languageBase: "en",
        sourceLanguageCode: "eng",
        recordCount: 1,
        file: filename,
        fileSha256: createHash("sha256").update(fileContent, "utf8").digest("hex")
      }]
    };
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(path.join(directory, "tatoeba-2026-12-02.summary.json"), JSON.stringify(summary, null, 2))
    );
    const audit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(audit.status, "blocked");
    assert.ok(audit.issues.some((item) => item.code === "text-hash-mismatch"));
    assert.equal(JSON.stringify(audit).includes(tampered.text), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("la auditoría bloquea espacios periféricos aunque se recalculen todos los hashes", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-edge-whitespace-audit-"));
  try {
    const { registry, tatoeba } = await loadSourceRegistry();
    const language = tatoeba.languageCodes.find((item) => item.base === "en");
    const { normalizeTatoebaSentence } = await import("../scripts/acquire-tatoeba-corpus.mjs");
    const original = normalizeTatoebaSentence(
      sample, language, capturedAt, "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC0%201.0"
    ).record;
    const { createHash } = await import("node:crypto");
    const modifiedText = " " + original.text;
    const tampered = {
      ...original,
      text: modifiedText,
      textSha256: createHash("sha256").update(modifiedText, "utf8").digest("hex")
    };
    const filename = "tatoeba-en-2026-12-02.training.jsonl";
    const fileContent = JSON.stringify(tampered) + "\n";
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(path.join(directory, filename), fileContent)
    );
    const summary = {
      schemaVersion: "external-corpus-acquisition-summary/1.0.0",
      status: "acquired",
      source: "tatoeba",
      sourceRegistry: registry.registryId,
      purpose: "model-training-only",
      split: "train-only",
      totalRecords: 1,
      files: [{
        languageBase: "en",
        sourceLanguageCode: "eng",
        recordCount: 1,
        file: filename,
        fileSha256: createHash("sha256").update(fileContent, "utf8").digest("hex")
      }]
    };
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(path.join(directory, "tatoeba-2026-12-02.summary.json"), JSON.stringify(summary, null, 2) + "\n")
    );
    const audit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(audit.status, "blocked");
    assert.ok(audit.issues.some((item) => item.code === "text-invalid"));
    assert.equal(JSON.stringify(audit).includes(modifiedText), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("5xx se reintenta, mientras que un 4xx definitivo no se reintenta", async () => {
  const retryDirectory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-retry-5xx-"));
  const rejectDirectory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-reject-4xx-"));
  const optionsFor = (directory) => parseOptions([
    "--languages=en",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only",
    "--output-dir=" + directory
  ]);
  try {
    let retryCalls = 0;
    const retried = await runAcquisition(optionsFor(retryDirectory), {
      capturedAt,
      fetchImpl: async () => {
        retryCalls += 1;
        if (retryCalls === 1) return { ok: false, status: 503, headers: { get: () => "0" } };
        return { ok: true, json: async () => ({ data: [sample], paging: { has_next: false } }) };
      }
    });
    assert.equal(retryCalls, 2);
    assert.equal(retried.status, "acquired");
    assert.equal(retried.totalRecords, 1);

    let rejectedCalls = 0;
    const rejected = await runAcquisition(optionsFor(rejectDirectory), {
      capturedAt,
      fetchImpl: async () => {
        rejectedCalls += 1;
        return { ok: false, status: 403, headers: { get: () => null } };
      }
    });
    assert.equal(rejectedCalls, 1);
    assert.equal(rejected.status, "partial-with-errors");
    assert.equal(rejected.errors.length, 1);
    assert.match(rejected.errors[0].message, /HTTP 403/u);
  } finally {
    await rm(retryDirectory, { recursive: true, force: true });
    await rm(rejectDirectory, { recursive: true, force: true });
  }
});

test("emite avance por página con metadatos y nunca incluye el texto de las oraciones", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-page-progress-"));
  const progress = [];
  try {
    const options = parseOptions([
      "--languages=en",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const summary = await runAcquisition(options, {
      capturedAt,
      onPageComplete: (entry) => progress.push(entry),
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({
          data: [sample],
          paging: { has_next: false }
        })
      })
    });
    assert.equal(summary.status, "acquired");
    assert.equal(progress.length, 1);
    assert.equal(progress[0].event, "tatoeba-page-complete");
    assert.equal(progress[0].languageBase, "en");
    assert.equal(progress[0].license, "CC0 1.0");
    assert.equal(progress[0].pageNumber, 1);
    assert.equal(progress[0].pageRecordCount, 1);
    assert.equal(progress[0].newlyAcceptedRecords, 1);
    assert.equal(progress[0].acceptedRecordsInLanguage, 1);
    assert.equal(progress[0].hasNextPage, false);
    assert.equal(JSON.stringify(progress).includes(sample.text), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("comparte un presupuesto total de reintentos y corta la red al agotarlo", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-total-retry-budget-"));
  let calls = 0;
  try {
    const options = parseOptions([
      "--languages=en,es",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const result = await runAcquisition(options, {
      capturedAt,
      retryBudgetMs: 0,
      fetchImpl: async () => {
        calls++;
        return { ok: false, status: 503, headers: { get: () => null } };
      }
    });
    assert.equal(calls, 1);
    assert.equal(result.status, "partial-with-errors");
    assert.equal(result.totalRecords, 0);
    assert.equal(result.retryBudget.maximumDelayMs, 0);
    assert.equal(result.retryBudget.usedDelayMs, 0);
    assert.equal(result.retryBudget.remainingDelayMs, 0);
    assert.equal(result.retryBudget.blocked, true);
    assert.ok(result.errors.every((error) => error.code === "retry-budget-exceeded" || error.code === "retry-budget-exhausted"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("abre el circuito tras dos timeouts y evita consultar los 29 idiomas restantes", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-timeout-circuit-"));
  let calls = 0;
  try {
    const options = parseOptions([
      "--languages=en,es,pt,fr,de,ru,ja,zh",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const result = await runAcquisition(options, {
      capturedAt,
      requestTimeoutMs: 5,
      fetchImpl: async (_input, requestOptions) => {
        calls++;
        return await new Promise((_resolve, reject) => {
          const signal = requestOptions.signal;
          if (signal.aborted) {
            reject(signal.reason);
            return;
          }
          const eventLoopGuard = setTimeout(
            () => reject(new Error("La señal de timeout no activó el aborto simulado.")),
            100
          );
          signal.addEventListener("abort", () => {
            clearTimeout(eventLoopGuard);
            reject(signal.reason);
          }, { once: true });
        });
      }
    });
    assert.equal(calls, 2);
    assert.equal(result.status, "partial-with-errors");
    assert.equal(result.totalRecords, 0);
    assert.equal(result.retryBudget.blocked, true);
    assert.equal(result.languages.length, 8);
    assert.ok(result.errors.some((error) => error.code === "upstream-timeout"));
    assert.ok(result.errors.some((error) => error.code === "retry-budget-exhausted"));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("detiene de forma segura un Retry-After excesivo sin quedar esperando indefinidamente", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-retry-after-bound-"));
  let calls = 0;
  try {
    const options = parseOptions([
      "--languages=en",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    const result = await runAcquisition(options, {
      capturedAt,
      fetchImpl: async () => {
        calls++;
        return {
          ok: false,
          status: 429,
          headers: { get: (name) => name.toLowerCase() === "retry-after" ? "3600" : null }
        };
      }
    });
    assert.equal(calls, 1);
    assert.equal(result.status, "partial-with-errors");
    assert.equal(result.totalRecords, 0);
    assert.match(result.errors[0].message, /Retry-After.*120000/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("reanuda desde un checkpoint de página validado sin duplicar registros", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-resume-page-checkpoint-"));
  const baseArgs = [
    "--languages=en",
    "--max-per-language=3",
    "--page-size=2",
    "--delay-ms=0",
    "--cc0-only",
    "--output-dir=" + directory
  ];
  const options = parseOptions(baseArgs);
  const resumeOptions = parseOptions([...baseArgs, "--resume"]);
  const second = {
    ...sample,
    id: 910002,
    text: "A second lantern glows beside the door."
  };
  const third = {
    ...sample,
    id: 910003,
    text: "A third lantern glows beside the bridge."
  };
  const nextPageUrl = "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC0%201.0&is_unapproved=no&is_orphan=no&sort=created&limit=2&showtrans=none&after=page-two";
  let firstRunCalls = 0;
  let resumeCalls = 0;

  try {
    const interrupted = await runAcquisition(options, {
      capturedAt,
      retryBudgetMs: 0,
      fetchImpl: async () => {
        firstRunCalls++;
        if (firstRunCalls === 1) {
          return {
            ok: true,
            json: async () => ({
              data: [sample, second],
              paging: { has_next: true, next: nextPageUrl }
            })
          };
        }
        return { ok: false, status: 503, headers: { get: () => null } };
      }
    });

    assert.equal(firstRunCalls, 2);
    assert.equal(interrupted.status, "partial-with-errors");
    assert.equal(interrupted.totalRecords, 0);
    assert.equal(interrupted.partialRecords, 2);
    assert.equal(interrupted.partialFiles.length, 1);
    assert.equal(interrupted.partialFiles[0].recordCount, 2);

    const partialPath = path.join(directory, "tatoeba-en-2026-12-02.partial.jsonl");
    const finalPath = path.join(directory, "tatoeba-en-2026-12-02.training.jsonl");
    const statePath = path.join(directory, "tatoeba-resume-state.json");
    const summaryPath = path.join(directory, "tatoeba-2026-12-02.summary.json");
    const originalCheckpoint = await readFile(partialPath, "utf8");
    assert.equal(originalCheckpoint.trim().split("\n").length, 2);
    await assert.rejects(readFile(finalPath));
    assert.ok(JSON.parse(await readFile(statePath, "utf8")).status === "in-progress");

    const blockedAudit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(blockedAudit.status, "blocked");
    assert.ok(blockedAudit.issues.some((issue) => issue.code === "incomplete-acquisition"));

    const originalSummary = await readFile(summaryPath, "utf8");
    const tamperedSummary = JSON.parse(originalSummary);
    tamperedSummary.status = "acquired";
    tamperedSummary.partialRecords = 0;
    tamperedSummary.partialFiles = [];
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(summaryPath, JSON.stringify(tamperedSummary, null, 2) + "\n")
    );
    const filesystemAudit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(filesystemAudit.status, "blocked");
    assert.ok(filesystemAudit.issues.some((issue) => issue.code === "incomplete-acquisition"));
    await import("node:fs/promises").then(({ writeFile }) => writeFile(summaryPath, originalSummary));

    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(partialPath, originalCheckpoint.replace(sample.text, "tampered checkpoint text"))
    );
    await assert.rejects(
      runAcquisition(resumeOptions, {
        capturedAt,
        retryBudgetMs: 1000,
        fetchImpl: async () => {
          throw new Error("No se deben iniciar consultas antes de validar el checkpoint.");
        }
      }),
      /no supera la validación de procedencia\/hash/u
    );
    await import("node:fs/promises").then(({ writeFile }) => writeFile(partialPath, originalCheckpoint));

    const resumed = await runAcquisition(resumeOptions, {
      capturedAt,
      retryBudgetMs: 1000,
      fetchImpl: async (input) => {
        resumeCalls++;
        const url = new URL(input);
        if (!url.searchParams.has("after")) {
          return {
            ok: true,
            json: async () => ({
              data: [sample, second],
              paging: { has_next: true, next: nextPageUrl }
            })
          };
        }
        return {
          ok: true,
          json: async () => ({
            data: [third],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(resumeCalls, 2);
    assert.equal(resumed.status, "acquired");
    assert.equal(resumed.totalRecords, 3);
    assert.equal(resumed.partialRecords, 0);
    assert.deepEqual(resumed.partialFiles, []);
    assert.equal(resumed.files.length, 1);
    assert.equal(resumed.files[0].recordCount, 3);
    const stored = (await readFile(finalPath, "utf8")).trim().split("\n").map((line) => JSON.parse(line));
    assert.deepEqual(stored.map((record) => record.sourceSentenceId), [sample.id, second.id, third.id]);
    assert.equal(new Set(stored.map((record) => record.sourceSentenceId)).size, 3);
    assert.equal(JSON.parse(await readFile(summaryPath, "utf8")).status, "acquired");
    await assert.rejects(readFile(partialPath));
    await assert.rejects(readFile(statePath));
    const finalAudit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(finalAudit.status, "pass-with-coverage-gaps");
    assert.equal(finalAudit.totalRecords, 3);
    assert.equal(finalAudit.issueCount, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("recupera la ventana de renombrado final solo con marcador explícito de finalización", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-resume-finalizing-marker-"));
  const baseArgs = [
    "--languages=en",
    "--max-per-language=3",
    "--page-size=2",
    "--delay-ms=0",
    "--cc0-only",
    "--output-dir=" + directory
  ];
  const options = parseOptions(baseArgs);
  const resumeOptions = parseOptions([...baseArgs, "--resume"]);
  const second = { ...sample, id: 910102, text: "A second checkpoint sentence." };
  const nextPage = "https://api.tatoeba.org/v1/sentences?lang=eng&license=CC0%201.0&is_unapproved=no&is_orphan=no&sort=created&limit=2&showtrans=none&after=page-two";
  let initialCalls = 0;
  let resumeCalls = 0;

  try {
    const interrupted = await runAcquisition(options, {
      capturedAt,
      retryBudgetMs: 0,
      fetchImpl: async () => {
        initialCalls++;
        if (initialCalls === 1) {
          return {
            ok: true,
            json: async () => ({ data: [sample, second], paging: { has_next: true, next: nextPage } })
          };
        }
        return { ok: false, status: 503, headers: { get: () => null } };
      }
    });
    assert.equal(interrupted.status, "partial-with-errors");
    assert.equal(interrupted.partialRecords, 2);

    const partialPath = path.join(directory, "tatoeba-en-2026-12-02.partial.jsonl");
    const finalPath = path.join(directory, "tatoeba-en-2026-12-02.training.jsonl");
    const statePath = path.join(directory, "tatoeba-resume-state.json");
    const partial = await readFile(partialPath, "utf8");
    const state = JSON.parse(await readFile(statePath, "utf8"));
    await import("node:fs/promises").then(({ writeFile }) => writeFile(finalPath, partial));

    await assert.rejects(
      runAcquisition(resumeOptions, {
        capturedAt,
        retryBudgetMs: 1000,
        fetchImpl: async () => {
          resumeCalls++;
          throw new Error("La validación de estado debe bloquear la red antes de cualquier consulta.");
        }
      }),
      /sin marcador de finalización/u
    );
    assert.equal(resumeCalls, 0);

    state.finalizingLanguages = ["en"];
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(statePath, JSON.stringify(state, null, 2) + "\n")
    );
    const resumed = await runAcquisition(resumeOptions, {
      capturedAt,
      retryBudgetMs: 1000,
      fetchImpl: async () => {
        resumeCalls++;
        throw new Error("Un checkpoint finalizado debe reutilizarse sin descargar otra vez.");
      }
    });

    assert.equal(resumeCalls, 0);
    assert.equal(resumed.status, "acquired");
    assert.equal(resumed.totalRecords, 2);
    assert.equal(resumed.partialRecords, 0);
    assert.deepEqual(resumed.partialFiles, []);
    assert.equal(resumed.files.length, 1);
    assert.equal(resumed.files[0].recordCount, 2);
    await assert.rejects(readFile(partialPath));
    await assert.rejects(readFile(statePath));
    const audit = await auditTatoebaCorpus({ inputDirectory: directory });
    assert.equal(audit.status, "pass-with-coverage-gaps");
    assert.equal(audit.totalRecords, 2);
    assert.equal(audit.issueCount, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rechaza combinar --resume con --overwrite", () => {
  assert.throws(
    () => parseOptions(["--resume", "--overwrite"]),
    /incompatibles/u
  );
});

test("el comando dry-run termina con código cero y lista las 30 consultas sin descargar", async () => {
  const { spawnSync } = await import("node:child_process");
  const { fileURLToPath } = await import("node:url");
  const scriptPath = fileURLToPath(new URL("../scripts/acquire-tatoeba-corpus.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [scriptPath, "--dry-run"], {
    encoding: "utf8",
    timeout: 15000
  });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.status, "dry-run");
  assert.equal(report.selectedLanguageCount, 30);
  assert.equal(report.queries.length, 30);
});

