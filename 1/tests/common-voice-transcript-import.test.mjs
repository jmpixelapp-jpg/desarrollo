import test from "node:test";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { auditCommonVoiceCorpus } from "../scripts/audit-common-voice-corpus.mjs";
import {
  importCommonVoice,
  parseOptions,
  parseTsvRow
} from "../scripts/import-common-voice-transcripts.mjs";
import { ensurePrivateOutputDirectory } from "../scripts/acquire-tatoeba-corpus.mjs";

const capturedAt = "2026-12-02T12:30:00.000Z";
const header = "client_id\tpath\tsentence\tup_votes\tdown_votes\tage\tgender\taccents\tlocale";
const row = (speaker, clip, sentence, locale = "es") =>
  [speaker, clip, JSON.stringify(sentence), "3", "0", "twenties", "female", "regional-accent", locale].join("\t");

async function createOptions(directory, filename, extra = []) {
  const input = path.join(directory, filename);
  return {
    input,
    options: parseOptions([
      "--input=" + input,
      "--language=es",
      "--dataset-id=cmu5kitx700pemi073feoiqqu",
      "--locale=es",
      "--release=27.0",
      "--license=CC0-1.0",
      "--captured-at=" + capturedAt,
      "--output-dir=" + path.join(directory, "out"),
      ...extra
    ])
  };
}


test("el importador individual bloquea destinos versionados y permite carpetas privadas", async () => {
  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  const base = [
    "--input=" + path.join(os.tmpdir(), "common-voice-fixture", "train.tsv"),
    "--language=es",
    "--dataset-id=cmu5kitx700pemi073feoiqqu",
    "--locale=es",
    "--release=27.0",
    "--license=CC0-1.0",
    "--captured-at=" + capturedAt
  ];

  for (const unsafeOutput of [
    repositoryRoot,
    path.join(repositoryRoot, "unsafe-common-voice-output"),
    path.join(projectDirectory, "data", "own-language-packs", "drafts")
  ]) {
    assert.throws(
      () => parseOptions([...base, "--output-dir=" + unsafeOutput]),
      /fuera del repositorio|excluido de Git/u
    );
  }

  const allowedPrivate = parseOptions([
    ...base,
    "--output-dir=" + path.join(projectDirectory, "data", "external-corpus", "acquired", "common-voice")
  ]);
  assert.ok(allowedPrivate.outputDirectory.includes(path.join("data", "external-corpus", "acquired")));

  const allowedExternal = parseOptions([
    ...base,
    "--output-dir=" + path.join(os.tmpdir(), "private-common-voice-output")
  ]);
  assert.equal(allowedExternal.outputDirectory, path.join(os.tmpdir(), "private-common-voice-output"));

  const forgedInput = path.join(os.tmpdir(), "forged-common-voice", "train.tsv");
  const forgedOptions = {
    ...parseOptions([...base, "--output-dir=" + path.join(os.tmpdir(), "forged-private-cv-output")]),
    inputPath: forgedInput,
    outputDirectory: repositoryRoot
  };
  await assert.rejects(importCommonVoice(forgedOptions), /fuera del repositorio|excluido de Git/u);
});

test("rechaza un TSV cuyo symlink físico apunta a una ruta versionada antes de crear salidas", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-input-symlink-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv");
    const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
    await symlink(path.join(repositoryRoot, "README.md"), input, "file");

    await assert.rejects(
      importCommonVoice(options),
      /ruta física del TSV Common Voice apunta a datos versionables/u
    );
    await assert.rejects(stat(options.outputDirectory), { code: "ENOENT" });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("importa solo transcripciones de train.tsv y descarta speaker, audio y demografía", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-import-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv");
    const tsv = [
      header,
      row("speaker-secret-A", "clips/clip-secret-a.mp3", "Hola, mundo."),
      row("speaker-secret-B", "clips/clip-secret-b.mp3", "Hola, mundo."),
      row("speaker-secret-C", "clips/clip-secret-c.mp3", "Good morning.", "en")
    ].join("\n") + "\n";
    await writeFile(input, tsv, "utf8");

    const result = await importCommonVoice(options);
    assert.equal(result.status, "acquired");
    assert.equal(result.acceptedRecords, 1);
    if (process.platform !== "win32") {
      assert.equal((await stat(options.outputDirectory)).mode & 0o777, 0o700);
      assert.equal((await stat(result.outputPath)).mode & 0o777, 0o600);
      assert.equal((await stat(result.manifestPath)).mode & 0o777, 0o600);
    }
    assert.equal(result.inputRows, 3);
    assert.equal(result.duplicateTextCount, 1);
    assert.equal(result.skipped["locale-mismatch"], 1);
    assert.equal(result.license, "CC0-1.0");
    assert.equal(result.split, "train-only");
    assert.equal(result.speakerIdentifiersRetained, false);
    assert.equal(result.mediaImported, false);
    assert.equal(result.demographicsImported, false);

    const records = (await readFile(result.outputPath, "utf8")).trim().split("\n").map(JSON.parse);
    assert.equal(records.length, 1);
    const record = records[0];
    assert.equal(record.text, "Hola, mundo.");
    assert.equal(record.source, "mozilla-common-voice");
    assert.equal(record.sourceRelease, "27.0");
    assert.equal(record.sourceDatasetId, "cmu5kitx700pemi073feoiqqu");
    assert.equal(record.sourceDatasetUrl, "https://mozilladatacollective.com/datasets/cmu5kitx700pemi073feoiqqu");
    assert.equal(record.languageBase, "es");
    assert.equal(record.sourceLocale, "es");
    assert.equal(record.sourceFileSha256, result.inputFileSha256);
    assert.equal(record.license, "CC0-1.0");
    assert.equal(record.trainingPurpose, "model-training-only");
    assert.equal(record.split, "train");
    assert.equal(Object.hasOwn(record, "client_id"), false);
    assert.equal(Object.hasOwn(record, "speakerId"), false);
    assert.equal(Object.hasOwn(record, "path"), false);
    assert.equal(Object.hasOwn(record, "clipPath"), false);
    assert.equal(Object.hasOwn(record, "age"), false);
    assert.equal(Object.hasOwn(record, "gender"), false);
    assert.equal(Object.hasOwn(record, "accents"), false);
    assert.equal(JSON.stringify(record).includes("speaker-secret"), false);
    assert.equal(JSON.stringify(record).includes("clip-secret"), false);

    const audit = await auditCommonVoiceCorpus({ inputDirectory: path.join(directory, "out") });
    assert.equal(audit.status, "pass-with-coverage-gaps");
    assert.equal(audit.totalRecords, 1);
    assert.equal(audit.languagesWithDataCount, 1);
    assert.equal(audit.languagesWithoutData.length, 29);
    assert.equal(audit.languageCoveragePercent, 3.33);
    assert.equal(JSON.stringify(audit).includes("Hola, mundo."), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("admite train.tsv.gz y rechaza particiones dev/test o licencias distintas", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-gzip-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv.gz");
    const tsv = header + "\n" + row("speaker-private", "clip.mp3", "Esta es una prueba.");
    const compressed = gzipSync(Buffer.from(tsv, "utf8"));
    await writeFile(input, compressed);
    const result = await importCommonVoice(options);
    assert.equal(result.acceptedRecords, 1);
    assert.equal(result.inputFileName, "train.tsv.gz");
    assert.equal(result.inputFileSha256, createHash("sha256").update(compressed).digest("hex"));
    assert.equal(result.inputFileBytes, compressed.length);

    assert.throws(() => parseOptions([
      "--input=" + path.join(directory, "dev.tsv"),
      "--language=es",
      "--dataset-id=cmu5kitx700pemi073feoiqqu",
      "--locale=es",
      "--release=27.0",
      "--license=CC0-1.0"
    ]), /Solo se admite train.tsv/u);
    assert.throws(() => parseOptions([
      "--input=" + path.join(directory, "train.tsv"),
      "--language=es",
      "--dataset-id=cmu5kitx700pemi073feoiqqu",
      "--locale=es",
      "--release=27.0",
      "--license=CC-BY"
    ]), /Solo se admite CC0-1.0/u);
    assert.throws(() => parseOptions([
      "--input=" + path.join(directory, "train.tsv"),
      "--language=es",
      "--dataset-id=cmu5kitx700pemi073feoiqqu",
      "--locale=fr",
      "--release=27.0",
      "--license=CC0-1.0"
    ]), /no corresponde al idioma base/u);
    assert.throws(() => parseOptions([
      "--input=" + path.join(directory, "train.tsv"),
      "--language=es",
      "--dataset-id=cmu5kitx700pemi073feoiqqu",
      "--locale=es"
    ]), /Debe confirmar explícitamente/u);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("exige ID oficial del paquete para cualquier importación Common Voice individual", () => {
  assert.throws(() => parseOptions([
    "--input=/private/train.tsv",
    "--language=es",
    "--locale=es",
    "--release=27.0",
    "--license=CC0-1.0"
  ]), /Se requiere --dataset-id/u);
  assert.throws(() => parseOptions([
    "--input=/private/train.tsv",
    "--language=es",
    "--locale=es",
    "--release=27.0",
    "--license=CC0-1.0",
    "--dataset-id=invalid"
  ]), /Se requiere --dataset-id/u);
});

test("rechaza una repetición de --overwrite en el importador Common Voice individual", () => {
  assert.throws(() => parseOptions([
    "--input=/private/train.tsv",
    "--language=es",
    "--dataset-id=cmu5kitx700pemi073feoiqqu",
    "--locale=es",
    "--release=27.0",
    "--license=CC0-1.0",
    "--overwrite",
    "--overwrite"
  ]), /Opción duplicada: --overwrite/u);
});

test("rechaza correos, URLs, controles y texto vacío antes de crear filas de entrenamiento", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-privacy-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv");
    const tsv = [
      header,
      row("s1", "1.mp3", "Contacto: user@example.com"),
      row("s2", "2.mp3", "Visita https://example.com"),
      row("s3", "3.mp3", ""),
      row("s4", "4.mp3", "Texto válido.")
    ].join("\n") + "\n";
    await writeFile(input, tsv, "utf8");
    const result = await importCommonVoice(options);
    assert.equal(result.acceptedRecords, 1);
    assert.equal(result.skipped["text-rejected"], 2);
    assert.equal(result.skipped["required-field-empty"], 1);
    const content = await readFile(result.outputPath, "utf8");
    assert.equal(content.includes("user@example.com"), false);
    assert.equal(content.includes("https://example.com"), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("rechaza ID oficial de otro idioma antes de crear una salida de entrenamiento", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-wrong-package-id-"));
  try {
    const { input } = await createOptions(directory, "train.tsv");
    await writeFile(input, [
      header,
      row("speaker-private", "clips/private.mp3", "Hola, paquete correcto.", "es")
    ].join("\n") + "\n", "utf8");
    const options = parseOptions([
      "--input=" + input,
      "--language=es",
      "--locale=es",
      "--release=27.0",
      "--license=CC0-1.0",
      "--dataset-id=cmu5x1w3400cyo107st8cgsoq",
      "--captured-at=" + capturedAt,
      "--output-dir=" + path.join(directory, "out")
    ]);
    await assert.rejects(
      importCommonVoice(options),
      /no coincide con el locale exacto autorizado para es/u
    );
    assert.equal(await (async () => {
      try {
        await readFile(path.join(directory, "out", "common-voice-es-27.0-2026-12-02.training.jsonl"));
        return true;
      } catch (error) {
        if (error?.code === "ENOENT") return false;
        throw error;
      }
    })(), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("el importador individual rechaza variantes regionales si el catálogo local fue alterado", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-tampered-catalog-"));
  try {
    const input = path.join(directory, "train.tsv");
    await writeFile(input, [
      header,
      row("speaker-private", "clips/private.mp3", "வணக்கம்.", "ta-IN")
    ].join("\n") + "\n", "utf8");

    const catalogPath = path.resolve(
      path.dirname(fileURLToPath(import.meta.url)),
      "../data/external-corpus/common-voice-v27-availability.json"
    );
    const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
    const tamil = catalog.packages.find(item => item.languageBase === "ta");
    assert.ok(tamil, "el catálogo debe incluir el paquete Tamil exacto");
    tamil.locale = "ta-IN";

    const options = parseOptions([
      "--input=" + input,
      "--language=ta",
      "--locale=ta-IN",
      "--release=27.0",
      "--license=CC0-1.0",
      "--dataset-id=cmu5x7cbc00dqo1071wdidlpf",
      "--captured-at=" + capturedAt,
      "--output-dir=" + path.join(directory, "out")
    ]);
    await assert.rejects(
      importCommonVoice(options, { catalog }),
      /no coincide con el locale exacto autorizado para ta/u
    );
    await assert.rejects(
      readFile(path.join(directory, "out", "common-voice-ta-27.0-2026-12-02.training.jsonl")),
      error => error?.code === "ENOENT"
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("parser TSV conserva tabuladores escapados dentro de campos entrecomillados", () => {
  assert.deepEqual(parseTsvRow('speaker\tclip.mp3\t"Texto\tcon tabulador"'), [
    "speaker", "clip.mp3", "Texto\tcon tabulador"
  ]);
  assert.deepEqual(parseTsvRow('a\t"Una ""comilla"" dentro"'), ["a", 'Una "comilla" dentro']);
  assert.throws(() => parseTsvRow('a\t"sin cerrar'), /sin cierre/u);
  assert.throws(() => parseTsvRow('a\t"cerrado"x'), /después de cerrar/u);
});

test("el catálogo de disponibilidad solo cuenta paquetes verificados y no los presenta como descargados", async () => {
  const catalogPath = new URL("../data/external-corpus/common-voice-v27-availability.json", import.meta.url);
  const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
  assert.equal(catalog.schemaVersion, "common-voice-package-availability/1.0.0");
  assert.equal(catalog.release, "27.0");
  assert.equal(catalog.license, "CC0-1.0");
  assert.equal(catalog.projectTargetLanguageCount, 30);
  assert.equal(catalog.verifiedPackageMatchCount, 27);
  assert.equal(catalog.unverifiedTargetLanguageCount, 3);
  assert.equal(catalog.downloadedPackageCount, 0);
  assert.equal(catalog.regionalVariantCandidateCount, 4);
  assert.equal(catalog.regionalVariantCandidates.length, 4);
  assert.deepEqual(
    catalog.regionalVariantCandidates.map((item) => [item.languageBase, item.locale, item.datasetId]),
    [
      ["sv", "sv-SE", "cmu5w9ub700b4o10780ew57mk"],
      ["zh", "zh-CN", "cmu5lcunh00qimh078sdd5so8"],
      ["zh", "zh-HK", "cmu5wp2bp00dgnq07ylmgbnrz"],
      ["zh", "zh-TW", "cmu5wkw5i00c6o107jnm3t51u"]
    ]
  );
  assert.equal(catalog.regionalVariantCandidates.find((item) => item.locale === "zh-TW").license, "CC0-1.0");
  assert.equal(catalog.regionalVariantCandidates.find((item) => item.locale === "zh-TW").release, "27.0");
  assert.equal(catalog.packages.length, 27);
  assert.deepEqual(catalog.packages.map((item) => item.languageBase), [
    "ar", "bn", "cs", "da", "de", "el", "en", "es", "fa", "fr", "he", "hi", "id", "it", "ja", "ko", "nl", "pl", "pt", "ro", "ru", "ta", "th", "tr", "uk", "ur", "vi"
  ]);
  const sourceRegistry = JSON.parse(await readFile(
    new URL("../data/external-corpus/sources.json", import.meta.url), "utf8"
  ));
  const targetCodes = new Set(sourceRegistry.sources.find((item) => item.id === "tatoeba").languageCodes.map((item) => item.base));
  assert.equal(catalog.matchStatus, "live-unfiltered-catalog-exact-base-locale-metadata-only");
  const newlyVerified = new Map(catalog.packages.map((item) => [item.languageBase, item]));
  assert.deepEqual(
    ["el", "nl"].map((code) => newlyVerified.get(code)?.datasetId),
    ["cmu62fru800nko107kvyi4hrc", "cmu62gjbl00nso107n7ct8dyl"]
  );
  assert.deepEqual(
    ["el", "nl"].map((code) => newlyVerified.get(code)?.archiveSize),
    ["772.78 MB", "3.17 GB"]
  );
  assert.equal(catalog.archiveDownloaded, false);
  assert.deepEqual(catalog.unmatchedTargetLanguages, ["no", "sv", "zh"]);
  assert.equal(catalog.catalogReportedTotal, 410);
  assert.equal(catalog.apiItemsRead, 410);
  assert.equal(catalog.lastLiveDiscovery.searchMode, "unfiltered-public-catalog");
  assert.deepEqual(
    catalog.lastLiveDiscovery.exactBaseLocaleLanguages,
    catalog.packages.map((item) => item.languageBase)
  );
  const languages = new Set();
  for (const item of catalog.packages) {
    assert.ok(!languages.has(item.languageBase));
    assert.ok(targetCodes.has(item.languageBase));
    languages.add(item.languageBase);
    assert.equal(item.locale, item.languageBase);
    assert.match(item.datasetId, /^[a-z0-9]{25}$/u);
    assert.equal(item.datasetUrl, "https://mozilladatacollective.com/datasets/" + item.datasetId);
    if (item.archiveSize !== undefined) assert.match(item.archiveSize, /^\d+(?:\.\d+)? (?:MB|GB)$/u);
  }
});



test("el CLI de auditoría acepta una importación válida de un solo idioma con cobertura parcial", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-cli-audit-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv");
    await writeFile(input, [header, row("speaker-private", "clip-private.mp3", "Una frase sintética de fixture.")].join("\n") + "\n", "utf8");
    await importCommonVoice(options);

    const scriptPath = fileURLToPath(new URL("../scripts/audit-common-voice-corpus.mjs", import.meta.url));
    const child = spawnSync(process.execPath, [scriptPath, "--input-dir=" + path.join(directory, "out")], {
      encoding: "utf8",
      timeout: 30000
    });
    assert.equal(child.error, undefined);
    assert.equal(child.status, 0, child.stderr);
    const report = JSON.parse(child.stdout);
    assert.equal(report.status, "pass-with-coverage-gaps");
    assert.equal(report.totalRecords, 1);
    assert.equal(report.languagesWithDataCount, 1);
    assert.equal(report.issueCount, 0);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("importa y audita los locales base exactos Tamil y Urdu sin conservar datos del hablante", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-ta-ur-"));
  const outputDirectory = path.join(directory, "out");
  const cases = [
    {
      language: "ta",
      languageCode: "tam",
      datasetId: "cmu5x7cbc00dqo1071wdidlpf",
      sentence: "இன்று காலை மழை மெதுவாக பெய்தது."
    },
    {
      language: "ur",
      languageCode: "urd",
      datasetId: "cmu5x1w3400cyo107st8cgsoq",
      sentence: "آج صبح ہلکی بارش ہوئی۔"
    }
  ];

  try {
    for (const item of cases) {
      const input = path.join(directory, item.language, "train.tsv");
      await (await import("node:fs/promises")).mkdir(path.dirname(input), { recursive: true });
      await writeFile(input, [
        header,
        row("private-speaker-" + item.language, "clips/private-" + item.language + ".mp3", item.sentence, item.language)
      ].join("\n") + "\n", "utf8");
      const fixtureHeader = parseTsvRow((await readFile(input, "utf8")).split(/\r?\n/u)[0]);
      assert.deepEqual(fixtureHeader, [
        "client_id", "path", "sentence", "up_votes", "down_votes",
        "age", "gender", "accents", "locale"
      ]);

      const options = parseOptions([
        "--input=" + input,
        "--language=" + item.language,
        "--dataset-id=" + item.datasetId,
        "--locale=" + item.language,
        "--release=27.0",
        "--license=CC0-1.0",
        "--captured-at=" + capturedAt,
        "--max-records=10",
        "--output-dir=" + outputDirectory
      ]);
      const result = await importCommonVoice(options);
      assert.equal(result.status, "acquired");
      assert.equal(result.acceptedRecords, 1);
      assert.equal(result.languageBase, item.language);
      assert.equal(result.sourceLocale, item.language);
      assert.equal(result.license, "CC0-1.0");
      assert.equal(result.split, "train-only");
      assert.equal(result.speakerIdentifiersRetained, false);
      assert.equal(result.mediaImported, false);
      assert.equal(result.demographicsImported, false);

      const records = (await readFile(result.outputPath, "utf8")).trim().split("\n").map(JSON.parse);
      assert.equal(records.length, 1);
      assert.equal(records[0].languageBase, item.language);
      assert.equal(records[0].sourceLocale, item.language);
      assert.equal(records[0].sourceLanguageCode, item.languageCode);
      assert.equal(records[0].sourceDatasetId, item.datasetId);
      assert.equal(records[0].sourceDatasetUrl, "https://mozilladatacollective.com/datasets/" + item.datasetId);
      assert.equal(records[0].text, item.sentence);
      assert.equal(records[0].license, "CC0-1.0");
      assert.equal(records[0].split, "train");
      assert.match(records[0].sourceFileSha256, /^[a-f0-9]{64}$/u);
      assert.equal(JSON.stringify(records[0]).includes("private-speaker-"), false);
      assert.equal(JSON.stringify(records[0]).includes("private-" + item.language + ".mp3"), false);
    }

    const audit = await auditCommonVoiceCorpus({ inputDirectory: outputDirectory });
    assert.equal(audit.status, "pass-with-coverage-gaps");
    assert.equal(audit.issueCount, 0);
    assert.equal(audit.totalRecords, 2);
    assert.equal(audit.languagesWithDataCount, 2);
    assert.deepEqual(audit.languagesWithData, ["ta", "ur"]);
    assert.equal(audit.recordsByLanguage.ta, 1);
    assert.equal(audit.recordsByLanguage.ur, 1);
    const serializedAudit = JSON.stringify(audit);
    assert.equal(serializedAudit.includes(cases[0].sentence), false);
    assert.equal(serializedAudit.includes(cases[1].sentence), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});



test("acepta BOM UTF-8 y conserva la fila física de origen tras líneas vacías", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-bom-line-number-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv");
    const sentenceText = "Una frase con acción y pingüino.";
    await writeFile(
      input,
      "\uFEFF" + header + "\n\n" +
        row("speaker-secret", "clip-secret.mp3", sentenceText, "es") + "\n",
      "utf8"
    );

    const result = await importCommonVoice(options);
    assert.equal(result.status, "acquired");
    assert.equal(result.inputRows, 1);
    assert.equal(result.acceptedRecords, 1);

    const outputPath = path.join(
      options.outputDirectory,
      "common-voice-es-27.0-2026-12-02.training.jsonl"
    );
    const records = (await readFile(outputPath, "utf8"))
      .trim().split("\n").map((line) => JSON.parse(line));
    assert.equal(records.length, 1);
    assert.equal(records[0].text, sentenceText);
    assert.equal(records[0].sourceRowNumber, 3);
    assert.equal(records[0].sourceFileSha256, result.inputFileSha256);
    assert.equal(JSON.stringify(records[0]).includes("speaker-secret"), false);
    assert.equal(JSON.stringify(records[0]).includes("clip-secret"), false);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});





test("rechaza destinos fuera del repositorio cuyo symlink físico apunta a una carpeta versionada", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }

  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-output-symlink-"));
  const alias = path.join(directory, "external-alias");
  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  const options = parseOptions([
    "--input=" + path.join(os.tmpdir(), "external-alias", "train.tsv"),
    "--language=es",
    "--dataset-id=cmu5kitx700pemi073feoiqqu",
    "--locale=es",
    "--release=27.0",
    "--license=CC0-1.0",
    "--captured-at=" + capturedAt,
    "--output-dir=" + alias
  ]);
  try {
    await symlink(repositoryRoot, alias, "dir");
    await assert.rejects(
      importCommonVoice(options),
      /destino físico Common Voice apunta a una carpeta versionada/u
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("propaga errores de gzip y no deja corpus ni manifiesto parcial", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-invalid-gzip-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv.gz");
    await writeFile(input, Buffer.from("not a gzip stream", "utf8"));
    await assert.rejects(importCommonVoice(options));
    await assert.rejects(readFile(path.join(options.outputDirectory,
      "common-voice-es-27.0-2026-12-02.training.jsonl")), { code: "ENOENT" });
    await assert.rejects(readFile(path.join(options.outputDirectory,
      "common-voice-es-27.0-2026-12-02.summary.json")), { code: "ENOENT" });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("importa miles de filas en modo spool y registra los bytes exactos del TSV fuente", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "common-voice-spool-large-"));
  try {
    const { input, options } = await createOptions(directory, "train.tsv", ["--max-records=3000"]);
    const count = 2400;
    const rows = [header];
    for (let index = 0; index < count; index++) {
      rows.push(row("speaker-" + index, "clips/" + index + ".mp3",
        "Sentence " + index + " contains a distinct training phrase."));
    }
    const tsv = rows.join("\n") + "\n";
    assert.equal(parseTsvRow(header)[0], "client_id");
    await writeFile(input, tsv, "utf8");
    assert.equal(await readFile(input, "utf8"), tsv);
    const result = await importCommonVoice(options);
    assert.equal(result.status, "acquired");
    assert.equal(result.inputRows, count);
    assert.equal(result.acceptedRecords, count);
    assert.equal(result.inputFileBytes, Buffer.byteLength(tsv, "utf8"));
    assert.equal(result.inputFileSha256, createHash("sha256").update(tsv, "utf8").digest("hex"));
    const bytes = await readFile(result.outputPath);
    const lines = bytes.toString("utf8").trim().split("\n");
    assert.equal(lines.length, count);
    const first = JSON.parse(lines[0]);
    const last = JSON.parse(lines.at(-1));
    assert.equal(first.sourceRowNumber, 2);
    assert.equal(last.sourceRowNumber, count + 1);
    assert.equal(first.sourceFileSha256, result.inputFileSha256);
    assert.equal(last.sourceFileSha256, result.inputFileSha256);
    assert.equal(JSON.stringify(first).includes("speaker-0"), false);
    assert.equal(JSON.stringify(last).includes("clips/2399.mp3"), false);
    assert.equal(result.outputBytes, bytes.length);
    assert.equal(result.outputFileSha256, createHash("sha256").update(bytes).digest("hex"));
    if (process.platform !== "win32") {
      const outputStat = await stat(result.outputPath);
      assert.equal(outputStat.mode & 0o077, 0);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test("el creador compartido aplica 0700 por nivel, preserva directorios existentes y bloquea symlinks a rutas versionables", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "private-corpus-directory-helper-"));
  try {
    const nested = path.join(root, "nested", "private", "output");
    await ensurePrivateOutputDirectory(nested);
    if (process.platform !== "win32") {
      for (const directory of [path.join(root, "nested"), path.join(root, "nested", "private"), nested]) {
        assert.equal((await stat(directory)).mode & 0o777, 0o700, directory);
      }
    }
    const existing = path.join(root, "preexisting");
    await mkdir(existing, { mode: process.platform === "win32" ? 0o700 : 0o755 });
    const originalMode = (await stat(existing)).mode & 0o777;
    const child = path.join(existing, "child");
    await ensurePrivateOutputDirectory(child);
    assert.equal((await stat(existing)).mode & 0o777, originalMode);
    if (process.platform !== "win32") assert.equal((await stat(child)).mode & 0o777, 0o700);
    const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
    const trackedDirectory = path.join(repositoryRoot, "1", "docs");
    const alias = path.join(root, "external-alias");
    try { await symlink(trackedDirectory, alias, "dir"); }
    catch (error) {
      if (["EPERM", "EACCES", "ENOTSUP", "EINVAL"].includes(error?.code)) {
        t.skip("El entorno no permite crear symlinks para esta prueba.");
        return;
      }
      throw error;
    }
    await assert.rejects(ensurePrivateOutputDirectory(path.join(alias, "must-not-create")),
      /destino físico Tatoeba apunta a una carpeta versionada/u);
    await assert.rejects(stat(path.join(trackedDirectory, "must-not-create")), error => error?.code === "ENOENT");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
