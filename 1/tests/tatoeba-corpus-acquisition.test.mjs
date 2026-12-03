import test from "node:test";
import assert from "node:assert/strict";
import { lstat, mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  LICENSE_URLS,
  buildTatoebaSearchUrl,
  loadSourceRegistry,
  normalizeTatoebaSentence,
  parseOptions,
  runAcquisition,
  sourceLanguageCode,
  validateNextPageUrl
} from "../scripts/acquire-tatoeba-corpus.mjs";

const language = { base: "en", name: "English", iso639_3: "eng" };
const sentence = (overrides = {}) => ({
  id: 12345,
  text: "The room is quiet.",
  lang: "eng",
  license: "CC BY 2.0 FR",
  owner: "contributor_name",
  is_unapproved: false,
  ...overrides
});

test("el registro de adquisición enumera los 30 idiomas sin códigos duplicados", async () => {
  const { registry, tatoeba } = await loadSourceRegistry();
  assert.equal(registry.purpose, "training-only");
  assert.equal(tatoeba.languageCodes.length, 30);
  assert.equal(new Set(tatoeba.languageCodes.map((item) => item.base)).size, 30);
  assert.equal(new Set(tatoeba.languageCodes.map((item) => item.iso639_3)).size, 30);
  const persian = tatoeba.languageCodes.find((item) => item.base === "fa");
  assert.equal(persian.iso639_3, "fas");
  assert.equal(persian.tatoebaCode, "pes");
  assert.equal(persian.tatoebaLanguageName, "Persian (Western/Farsi)");
  assert.match(persian.mappingNote, /narrower than all Persian varieties/u);
  assert.equal(tatoeba.audioIncluded, false);
});

test("rechaza códigos de fuente Tatoeba duplicados y mapeos especiales sin justificación", async () => {
  const { registry } = await loadSourceRegistry();
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-invalid-registry-"));
  const registryPath = path.join(directory, "sources.json");
  try {
    const duplicate = structuredClone(registry);
    const tatoeba = duplicate.sources.find((item) => item.id === "tatoeba");
    tatoeba.languageCodes.find((item) => item.base === "fa").tatoebaCode = "eng";
    await writeFile(registryPath, JSON.stringify(duplicate), "utf8");
    await assert.rejects(
      loadSourceRegistry(registryPath),
      /códigos base, ISO 639-3 o códigos de fuente duplicados/u
    );

    const unexplained = structuredClone(registry);
    const persian = unexplained.sources.find((item) => item.id === "tatoeba")
      .languageCodes.find((item) => item.base === "fa");
    persian.mappingNote = " ";
    await writeFile(registryPath, JSON.stringify(unexplained), "utf8");
    await assert.rejects(
      loadSourceRegistry(registryPath),
      /código de fuente o una nota de mapeo inválidos/u
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rechaza códigos de idioma repetidos antes de iniciar la adquisición", () => {
  assert.throws(
    () => parseOptions(["--languages=ta,ur,ta"]),
    /códigos de idioma duplicados/u
  );
});

test("rechaza opciones CLI repetidas para impedir que se sobrescriba silenciosamente el contrato", () => {
  assert.throws(
    () => parseOptions(["--languages=ta", "--languages=ur"]),
    /Opción duplicada: --languages/u
  );
  assert.throws(
    () => parseOptions(["--max-per-language=10", "--max-per-language=50000"]),
    /Opción duplicada: --max-per-language/u
  );
});

test("rechaza también flags CLI repetidos antes de iniciar la adquisición", () => {
  for (const flag of ["--dry-run", "--overwrite", "--cc0-only", "--resume", "--help"]) {
    assert.throws(
      () => parseOptions([flag, flag]),
      (error) => error instanceof TypeError && error.message === "Opción duplicada: " + flag
    );
  }
});

test("bloquea destinos Tatoeba versionados y permite raíces privadas explícitas", () => {
  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  const commonArgs = ["--max-per-language=1"];
  for (const unsafePath of [
    repositoryRoot,
    path.join(projectDirectory, "data", "own-language-packs", "drafts"),
    path.join(projectDirectory, "docs")
  ]) {
    assert.throws(
      () => parseOptions([...commonArgs, "--output-dir=" + unsafePath]),
      /fuera del repositorio|excluido de Git/u
    );
  }

  const privateOutput = path.join(projectDirectory, "data", "external-corpus", "acquired", "tatoeba-test");
  assert.equal(
    parseOptions([...commonArgs, "--output-dir=" + privateOutput]).outputDirectory,
    privateOutput
  );
  const externalOutput = path.join(os.tmpdir(), "private-tatoeba-output");
  assert.equal(
    parseOptions([...commonArgs, "--output-dir=" + externalOutput]).outputDirectory,
    externalOutput
  );
});

test("rechaza un destino Tatoeba externo cuyo symlink físico apunta a carpetas versionadas", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }

  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-output-symlink-"));
  const alias = path.join(directory, "external-alias");
  let fetchCalls = 0;
  try {
    await symlink(repositoryRoot, alias, "dir");
    const options = parseOptions([
      "--languages=ta",
      "--max-per-language=1",
      "--output-dir=" + alias
    ]);
    await assert.rejects(
      runAcquisition(options, {
        fetchImpl: async () => {
          fetchCalls++;
          throw new Error("No debe iniciarse ninguna consulta antes de rechazar el destino físico.");
        }
      }),
      /destino físico Tatoeba apunta a una carpeta versionada/u
    );
    assert.equal(fetchCalls, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("atomicWrite no sigue un symlink temporal preexistente ni modifica su destino", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }

  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-temp-symlink-"));
  const sentinelPath = path.join(directory, "sentinel.txt");
  const temporaryStatePath = path.join(
    directory,
    "tatoeba-resume-state.json.tmp-" + process.pid
  );
  try {
    await writeFile(sentinelPath, "do-not-overwrite", "utf8");
    await symlink(sentinelPath, temporaryStatePath, "file");
    const options = parseOptions([
      "--languages=ta",
      "--max-per-language=1",
      "--output-dir=" + directory
    ]);
    await assert.rejects(
      runAcquisition(options, {
        fetchImpl: async () => {
          throw new Error("La adquisición no debe llegar a la red si falla la creación exclusiva del temporal.");
        }
      }),
      (error) => error?.code === "EEXIST"
    );
    assert.equal(await readFile(sentinelPath, "utf8"), "do-not-overwrite");
    assert.equal((await lstat(temporaryStatePath)).isSymbolicLink(), true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("rechaza elementos vacíos en una selección explícita de idiomas", () => {
  assert.throws(
    () => parseOptions(["--languages=ta,,ur"]),
    /--languages debe ser all o una lista de códigos base/u
  );
  assert.throws(
    () => parseOptions(["--languages="]),
    /--languages debe ser all o una lista de códigos base/u
  );
});

test("rechaza un código no registrado antes de crear archivos de adquisición", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-unknown-language-"));
  try {
    const options = parseOptions([
      "--languages=xx",
      "--max-per-language=1",
      "--output-dir=" + directory
    ]);
    await assert.rejects(
      runAcquisition(options),
      /Idioma no registrado para Tatoeba: xx/u
    );
    assert.deepEqual(await readdir(directory), []);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("adquiere solo los idiomas seleccionados Tamil y Urdu y no crea archivos para los otros 28", async () => {
  const parentDirectory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-targeted-ta-ur-"));
  const directory = path.join(parentDirectory, "corpus-output");
  const texts = new Map([
    ["tam", "இன்று காலை மழை பெய்தது."],
    ["urd", "آج صبح بارش ہوئی۔"]
  ]);
  let nextId = 780000;
  const options = parseOptions([
    "--languages=ta,ur",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only",
    "--output-dir=" + directory
  ]);

  try {
    const summary = await runAcquisition(options, {
      capturedAt: "2026-12-03T12:00:00.000Z",
      fetchImpl: async (input) => {
        const sourceCode = new URL(input).searchParams.get("lang");
        assert.ok(texts.has(sourceCode), "solo se deben consultar Tamil y Urdu");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: nextId++,
              text: texts.get(sourceCode),
              lang: sourceCode,
              license: "CC0 1.0",
              owner: "target-language-fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(summary.status, "acquired");
    assert.equal(summary.languageCountRequested, 2);
    assert.equal(summary.languagesWithDataCount, 2);
    assert.equal(summary.totalRecords, 2);
    assert.deepEqual(summary.languages.map((item) => item.languageBase), ["ta", "ur"]);
    const files = (await readdir(directory)).filter((name) => name.endsWith(".training.jsonl")).sort();
    assert.deepEqual(files, [
      "tatoeba-ta-2026-12-03.training.jsonl",
      "tatoeba-ur-2026-12-03.training.jsonl"
    ]);
    if (process.platform !== "win32") {
      const outputInfo = await stat(path.join(directory, files[0]));
      assert.equal(outputInfo.mode & 0o777, 0o600, "los archivos de corpus deben ser legibles solo por el propietario");
      const summaryInfo = await stat(path.join(directory, "tatoeba-2026-12-03.summary.json"));
      assert.equal(summaryInfo.mode & 0o777, 0o600, "el resumen privado debe ser legible solo por el propietario");
      const directoryInfo = await stat(directory);
      assert.equal(directoryInfo.mode & 0o777, 0o700, "la carpeta de corpus nueva debe ser accesible solo por el propietario");
    }
  } finally {
    await rm(parentDirectory, { recursive: true, force: true });
  }
});

test("la consulta fija idioma, licencia y filtros de calidad de Tatoeba", () => {
  const url = buildTatoebaSearchUrl({ languageCode: "eng", license: "CC0 1.0", limit: 250 });
  assert.equal(url.origin, "https://api.tatoeba.org");
  assert.equal(url.pathname, "/v1/sentences");
  assert.equal(url.searchParams.get("lang"), "eng");
  assert.equal(url.searchParams.get("license"), "CC0 1.0");
  assert.equal(url.searchParams.get("is_unapproved"), "no");
  assert.equal(url.searchParams.get("is_orphan"), "no");
  assert.equal(url.searchParams.get("showtrans"), "none");
  assert.equal(url.searchParams.get("sort"), "created");
  assert.equal(url.searchParams.get("limit"), "250");
});

test("el normalizador conserva texto, autoría, licencia, procedencia y hash", () => {
  const queryUrl = buildTatoebaSearchUrl({ languageCode: "eng", license: "CC BY 2.0 FR" });
  const result = normalizeTatoebaSentence(
    sentence(), language, "2026-12-02T12:00:00.000Z", queryUrl
  );
  assert.equal(result.reason, null);
  assert.equal(result.record.text, "The room is quiet.");
  assert.equal(result.record.contributor, "contributor_name");
  assert.equal(result.record.license, "CC BY 2.0 FR");
  assert.equal(result.record.licenseUrl, LICENSE_URLS["CC BY 2.0 FR"]);
  assert.equal(result.record.attributionRequired, true);
  assert.match(result.record.attributionText, /contributor_name/u);
  assert.equal(result.record.trainingPurpose, "model-training-only");
  assert.equal(result.record.split, "train");
  assert.match(result.record.textSha256, /^[a-f0-9]{64}$/u);
  assert.equal(result.record.sourceSentenceUrl, "https://tatoeba.org/en/sentences/show/12345");
});

test("descarta espacios periféricos sin modificar el texto fuente", () => {
  for (const text of [" The room is quiet.", "The room is quiet. ", String.fromCharCode(9) + "The room is quiet.", "The room is quiet." + String.fromCharCode(10)]) {
    const result = normalizeTatoebaSentence(
      sentence({ text }),
      language,
      "2026-12-02T12:00:00.000Z",
      "https://api.tatoeba.org/v1/sentences"
    );
    assert.equal(result.record, null);
    assert.equal(result.reason, "surrounding-whitespace");
  }
  const preserved = normalizeTatoebaSentence(
    sentence({ text: "The room is quiet." }),
    language,
    "2026-12-02T12:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences"
  );
  assert.equal(preserved.record.text, "The room is quiet.");
});

test("CC0 se registra sin eliminar la atribución de procedencia", () => {
  const result = normalizeTatoebaSentence(
    sentence({ license: "CC0 1.0" }),
    language,
    "2026-12-02T12:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences"
  );
  assert.equal(result.record.attributionRequired, false);
  assert.equal(result.record.contributor, "contributor_name");
  assert.equal(result.record.licenseUrl, LICENSE_URLS["CC0 1.0"]);
});

test("se excluyen licencias con problemas o no autorizadas", () => {
  assert.equal(normalizeTatoebaSentence(
    sentence({ license: "PROBLEM" }),
    language,
    "2026-12-02T12:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences"
  ).reason, "license-not-allowed");
});

test("se excluyen oraciones no aprobadas y huérfanas", () => {
  assert.equal(normalizeTatoebaSentence(
    sentence({ is_unapproved: true }),
    language,
    "2026-12-02T12:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences"
  ).reason, "unapproved-or-unverified-status");
  assert.equal(normalizeTatoebaSentence(
    sentence({ owner: null }),
    language,
    "2026-12-02T12:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences"
  ).reason, "orphan-or-missing-owner");
});

test("se excluyen códigos incompatibles y datos de contacto evidentes", () => {
  assert.equal(normalizeTatoebaSentence(
    sentence({ lang: "spa" }),
    language,
    "2026-12-02T12:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences"
  ).reason, "language-mismatch");
  assert.equal(normalizeTatoebaSentence(
    sentence({ text: "Contact me at author@example.org" }),
    language,
    "2026-12-02T12:00:00.000Z",
    "https://api.tatoeba.org/v1/sentences"
  ).reason, "potential-contact-information");
});

test("la paginación solo acepta el endpoint HTTPS estable y oficial", () => {
  assert.equal(
    validateNextPageUrl("https://api.tatoeba.org/v1/sentences?after=123").searchParams.get("after"),
    "123"
  );
  assert.throws(() => validateNextPageUrl("https://example.com/steal"));
  assert.throws(() => validateNextPageUrl("http://api.tatoeba.org/v1/sentences"));
  assert.throws(() => validateNextPageUrl("https://api.tatoeba.org/unstable/sentences"));
});

test("las opciones limitan volumen, paginación y licencias", () => {
  const defaults = parseOptions([]);
  assert.equal(defaults.maxPerLanguage, 2000);
  assert.equal(defaults.pageSize, 500);
  assert.deepEqual(defaults.licenses, ["CC0 1.0", "CC BY 2.0 FR"]);
  assert.deepEqual(parseOptions(["--languages=en,es", "--cc0-only"]).licenses, ["CC0 1.0"]);
  assert.deepEqual(parseOptions(["--languages=fr,pt"]).languages, ["fr", "pt"]);
  assert.throws(() => parseOptions(["--max-per-language=0"]));
  assert.throws(() => parseOptions(["--page-size=1001"]));
  assert.throws(() => parseOptions(["--languages=unknown"]));
});


test("el modo dry-run valida los 30 idiomas y genera consultas sin descargar contenido", async () => {
  const result = await runAcquisition(parseOptions(["--dry-run"]), {
    capturedAt: "2026-12-02T12:00:00.000Z"
  });
  assert.equal(result.status, "dry-run");
  assert.equal(result.selectedLanguageCount, 30);
  assert.equal(result.queries.length, 30);
  assert.equal(result.queries[0].urls.length, 2);
  assert.match(result.queries[0].urls[0], /is_unapproved=no/u);
});

test("la adquisición simulada crea JSONL train-only y resumen con hashes sin llamadas externas", async () => {
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-intake-test-"));
  const first = sentence({ id: 23451, license: "CC0 1.0", text: "The first sample is ready." });
  const second = sentence({ id: 23452, license: "CC0 1.0", text: "The second sample is ready." });
  let requests = 0;
  const fetchImpl = async () => {
    requests += 1;
    return {
      ok: true,
      json: async () => ({
        data: [first, second],
        paging: { has_next: false }
      })
    };
  };
  try {
    const options = parseOptions([
      "--languages=en",
      "--max-per-language=2",
      "--page-size=10",
      "--delay-ms=0",
      "--output-dir=" + temporaryDirectory
    ]);
    const summary = await runAcquisition(options, {
      fetchImpl,
      capturedAt: "2026-12-02T12:00:00.000Z"
    });
    assert.equal(requests, 1);
    assert.equal(summary.status, "acquired");
    assert.equal(summary.totalRecords, 2);
    const jsonl = await readFile(
      path.join(temporaryDirectory, "tatoeba-en-2026-12-02.training.jsonl"),
      "utf8"
    );
    const records = jsonl.trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(records.length, 2);
    assert.ok(records.every((record) => record.trainingPurpose === "model-training-only"));
    assert.ok(records.every((record) => record.split === "train"));
    const report = JSON.parse(await readFile(
      path.join(temporaryDirectory, "tatoeba-2026-12-02.summary.json"),
      "utf8"
    ));
    assert.equal(report.totalRecords, 2);
    assert.equal(report.files[0].recordCount, 2);
    assert.match(report.files[0].fileSha256, /^[a-f0-9]{64}$/u);
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});
test("cuenta y omite el texto fuente con whitespace periférico sin alterarlo", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-edge-whitespace-intake-"));
  const invalid = sentence({
    id: 23470,
    license: "CC0 1.0",
    text: " " + "A source sentence with leading space."
  });
  const valid = sentence({
    id: 23471,
    license: "CC0 1.0",
    text: "A source sentence with no edge whitespace."
  });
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
      capturedAt: "2026-12-02T12:00:00.000Z",
      fetchImpl: async () => ({
        ok: true,
        json: async () => ({ data: [invalid, valid], paging: { has_next: false } })
      })
    });
    assert.equal(summary.status, "acquired");
    assert.equal(summary.totalRecords, 1);
    assert.equal(summary.languages[0].skipped["surrounding-whitespace"], 1);
    const jsonl = await readFile(path.join(directory, "tatoeba-en-2026-12-02.training.jsonl"), "utf8");
    const [record] = jsonl.trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(record.sourceSentenceId, valid.id);
    assert.equal(record.text, valid.text);
    const report = JSON.parse(await readFile(path.join(directory, "tatoeba-2026-12-02.summary.json"), "utf8"));
    assert.equal(report.totalRecords, 1);
    assert.equal(report.languages[0].skipped["surrounding-whitespace"], 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("limita el tiempo de cada petición y no deja una adquisición esperando indefinidamente", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-request-timeout-"));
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
    const summary = await runAcquisition(options, {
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
            () => reject(new Error("La señal de timeout no abortó el fetch simulado.")),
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
    assert.equal(summary.status, "partial-with-errors");
    assert.equal(summary.totalRecords, 0);
    assert.equal(summary.errors.length, 1);
    assert.match(summary.errors[0].message, /límite de espera de 5 ms/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("emite progreso por idioma con metadatos y sin revelar transcripciones", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-progress-"));
  const progress = [];
  const started = [];
  try {
    const options = parseOptions([
      "--languages=en,es",
      "--max-per-language=1",
      "--page-size=10",
      "--delay-ms=0",
      "--cc0-only",
      "--output-dir=" + directory
    ]);
    await runAcquisition(options, {
      capturedAt: "2026-12-02T12:00:00.000Z",
      onLanguageStart: (entry) => started.push(entry),
      onLanguageComplete: (entry) => progress.push(entry),
      fetchImpl: async (input) => {
        const code = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: code === "eng" ? 930001 : 930002,
              text: code === "eng" ? "This is an English fixture." : "Esta es una muestra española.",
              lang: code,
              license: "CC0 1.0",
              owner: "progress_fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(started.length, 2);
    assert.deepEqual(started.map(item => item.languageBase), ["en", "es"]);
    assert.deepEqual(started.map(item => item.languagesStarted), [1, 2]);
    assert.ok(started.every(item => item.event === "tatoeba-language-started"));
    assert.ok(started.every(item => item.targetLanguages === 2));
    assert.ok(started.every(item => item.targetRecordsPerLanguage === 1));
    assert.equal(started.some(item => JSON.stringify(item).includes("fixture.")), false);
    assert.equal(progress.length, 2);
    assert.deepEqual(progress.map(item => item.languageBase), ["en", "es"]);
    assert.deepEqual(progress.map(item => item.languagesCompleted), [1, 2]);
    assert.ok(progress.every(item => item.acceptedRecords === 1));
    assert.equal(progress[1].totalRecords, 2);
    assert.equal(progress.some(item => JSON.stringify(item).includes("fixture.")), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("runAcquisition consulta y persiste Persian como fa usando el código individual pes", async () => {
  const temporaryDirectory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-persian-source-code-"));
  const registry = await loadSourceRegistry();
  const persian = registry.tatoeba.languageCodes.find((item) => item.base === "fa");
  const requestedCodes = [];
  const options = parseOptions([
    "--languages=fa",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only",
    "--output-dir=" + temporaryDirectory
  ]);

  try {
    const summary = await runAcquisition(options, {
      capturedAt: "2026-12-02T12:00:00.000Z",
      fetchImpl: async (input) => {
        const url = new URL(input);
        requestedCodes.push(url.searchParams.get("lang"));
        assert.equal(url.searchParams.get("license"), "CC0 1.0");
        return {
          ok: true,
          json: async () => ({
            data: [sentence({
              id: 23460,
              lang: "pes",
              license: "CC0 1.0",
              text: "چراغ کوچک کنار پنجره روشن است."
            })],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(persian.iso639_3, "fas");
    assert.equal(persian.tatoebaCode, "pes");
    assert.equal(sourceLanguageCode(persian), "pes");
    assert.deepEqual(requestedCodes, ["pes"]);
    assert.equal(summary.status, "acquired");
    assert.equal(summary.languageCountRequested, 1);
    assert.equal(summary.languagesWithDataCount, 1);
    assert.equal(summary.totalRecords, 1);
    assert.equal(summary.errors.length, 0);
    assert.equal(summary.files[0].languageBase, "fa");
    assert.equal(summary.files[0].sourceLanguageCode, "pes");

    const jsonl = await readFile(
      path.join(temporaryDirectory, "tatoeba-fa-2026-12-02.training.jsonl"),
      "utf8"
    );
    const [record] = jsonl.trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(record.languageBase, "fa");
    assert.equal(record.sourceLanguageCode, "pes");
    assert.equal(record.license, "CC0 1.0");
    assert.equal(record.text, "چراغ کوچک کنار پنجره روشن است.");
  } finally {
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
});



test("reanuda una adquisición interrumpida desde su checkpoint y rechaza cambios de contrato", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-resume-checkpoint-"));
  const capturedAt = "2026-12-03T01:00:00.000Z";
  const first = sentence({
    id: 938101,
    license: "CC0 1.0",
    text: "The first page contains this sentence."
  });
  const second = sentence({
    id: 938102,
    license: "CC0 1.0",
    text: "The resumed page contains another sentence."
  });
  const nextPage = buildTatoebaSearchUrl({
    languageCode: "eng",
    license: "CC0 1.0",
    limit: 1
  });
  nextPage.searchParams.set("after", String(first.id));

  const baseArgs = [
    "--languages=en",
    "--max-per-language=2",
    "--page-size=1",
    "--delay-ms=0",
    "--cc0-only",
    "--output-dir=" + directory
  ];

  try {
    let interruptedCalls = 0;
    const interrupted = await runAcquisition(parseOptions(baseArgs), {
      capturedAt,
      retryBudgetMs: 0,
      fetchImpl: async () => {
        interruptedCalls++;
        if (interruptedCalls === 1) {
          return {
            ok: true,
            json: async () => ({
              data: [first],
              paging: { has_next: true, next: String(nextPage) }
            })
          };
        }
        throw new Error("simulated network interruption");
      }
    });

    assert.equal(interrupted.status, "partial-with-errors");
    assert.equal(interrupted.totalRecords, 0);
    assert.equal(interrupted.partialRecords, 1);
    assert.equal(interrupted.partialFiles.length, 1);
    assert.equal(interrupted.partialFiles[0].recordCount, 1);
    assert.equal(interruptedCalls, 2);

    const mismatchedOptions = parseOptions([
      ...baseArgs.filter((arg) => !arg.startsWith("--max-per-language=")),
      "--max-per-language=3",
      "--resume"
    ]);
    await assert.rejects(
      runAcquisition(mismatchedOptions, {
        retryBudgetMs: 0,
        fetchImpl: async () => {
          throw new Error("No debe llamar a la red si el contrato no coincide.");
        }
      }),
      /checkpoint no coincide/u
    );

    let resumedCalls = 0;
    const resumed = await runAcquisition(parseOptions([...baseArgs, "--resume"]), {
      retryBudgetMs: 0,
      fetchImpl: async (input) => {
        resumedCalls++;
        const url = new URL(input);
        if (!url.searchParams.has("after")) {
          return {
            ok: true,
            json: async () => ({
              data: [first],
              paging: { has_next: true, next: String(nextPage) }
            })
          };
        }
        return {
          ok: true,
          json: async () => ({
            data: [second],
            paging: { has_next: false }
          })
        };
      }
    });

    assert.equal(resumed.status, "acquired");
    assert.equal(resumed.totalRecords, 2);
    assert.equal(resumed.partialRecords, 0);
    assert.equal(resumed.languages[0].resumedCheckpointRecords, 1);
    assert.equal(resumed.languages[0].skipped.duplicateId, 1);
    assert.equal(resumed.files.length, 1);
    assert.equal(resumed.files[0].recordCount, 2);
    assert.equal(resumedCalls, 2);

    const finalPath = path.join(directory, "tatoeba-en-2026-12-03.training.jsonl");
    const records = (await readFile(finalPath, "utf8"))
      .trim().split("\n").map((line) => JSON.parse(line));
    assert.deepEqual(records.map((record) => record.sourceSentenceId), [first.id, second.id]);
    await assert.rejects(
      readFile(path.join(directory, "tatoeba-resume-state.json"), "utf8"),
      { code: "ENOENT" }
    );
    await assert.rejects(
      readFile(path.join(directory, "tatoeba-en-2026-12-03.partial.jsonl"), "utf8"),
      { code: "ENOENT" }
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("los fallos de callbacks de progreso se registran aparte y no interrumpen la adquisición", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "tatoeba-progress-callback-failure-"));
  const options = parseOptions([
    "--languages=en,es",
    "--max-per-language=1",
    "--page-size=10",
    "--delay-ms=0",
    "--cc0-only",
    "--output-dir=" + directory
  ]);
  const fixtureTexts = [
    "Callback failure fixture in English.",
    "Fixture de fallo del callback en español."
  ];
  try {
    const summary = await runAcquisition(options, {
      capturedAt: "2026-12-03T02:00:00.000Z",
      onLanguageStart: async () => { throw new Error("secret callback payload must not leak"); },
      onPageComplete: async () => { throw new Error("secret callback payload must not leak"); },
      onLanguageComplete: async () => { throw new Error("secret callback payload must not leak"); },
      fetchImpl: async (input) => {
        const code = new URL(input).searchParams.get("lang");
        return {
          ok: true,
          json: async () => ({
            data: [{
              id: code === "eng" ? 940101 : 940102,
              text: code === "eng" ? fixtureTexts[0] : fixtureTexts[1],
              lang: code,
              license: "CC0 1.0",
              owner: "progress_callback_fixture",
              is_unapproved: false
            }],
            paging: { has_next: false }
          })
        };
      }
    });
    assert.equal(summary.status, "acquired");
    assert.equal(summary.totalRecords, 2);
    assert.equal(summary.errors.length, 0);
    assert.equal(summary.progressWarnings.length, 6);
    assert.deepEqual(summary.progressWarnings.map((warning) => warning.event), [
      "tatoeba-language-started",
      "tatoeba-page-complete",
      "tatoeba-language-complete",
      "tatoeba-language-started",
      "tatoeba-page-complete",
      "tatoeba-language-complete"
    ]);
    assert.ok(summary.progressWarnings.every((warning) => warning.errorType === "Error"));
    assert.equal(JSON.stringify(summary.progressWarnings).includes("secret callback"), false);
    assert.equal(JSON.stringify(summary).includes("secret callback"), false);
    const report = JSON.parse(await readFile(
      path.join(directory, "tatoeba-2026-12-03.summary.json"),
      "utf8"
    ));
    assert.equal(report.totalRecords, 2);
    assert.equal(report.progressWarnings.length, 6);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
