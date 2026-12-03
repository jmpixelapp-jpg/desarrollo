import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, stat, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  addExternalCorpusQualityRecord,
  auditExternalCorpusQuality,
  classifyUnicodeCharacter,
  createExternalCorpusQualityAccumulator,
  externalCorpusQualityUsage,
  finalizeExternalCorpusQualityReport,
  parseExternalCorpusQualityOptions
} from "../scripts/audit-external-corpus-quality.mjs";

const manifestSha256 = "a".repeat(64);
const record = (languageBase, sourceLanguageCode, text, overrides = {}) => ({
  schemaVersion: "external-training-record/1.0.0",
  languageBase,
  sourceLanguageCode,
  source: "tatoeba",
  license: "CC0 1.0",
  text,
  ...overrides
});

test("clasifica escrituras Unicode sin perder marcas, números y puntuación", () => {
  assert.equal(classifyUnicodeCharacter("A"), "letter:Latin");
  assert.equal(classifyUnicodeCharacter("Ж"), "letter:Cyrillic");
  assert.equal(classifyUnicodeCharacter("α"), "letter:Greek");
  assert.equal(classifyUnicodeCharacter("م"), "letter:Arabic");
  assert.equal(classifyUnicodeCharacter("א"), "letter:Hebrew");
  assert.equal(classifyUnicodeCharacter("अ"), "letter:Devanagari");
  assert.equal(classifyUnicodeCharacter("ব"), "letter:Bengali");
  assert.equal(classifyUnicodeCharacter("ழ"), "letter:Tamil");
  assert.equal(classifyUnicodeCharacter("ก"), "letter:Thai");
  assert.equal(classifyUnicodeCharacter("漢"), "letter:Han");
  assert.equal(classifyUnicodeCharacter("ひ"), "letter:Hiragana");
  assert.equal(classifyUnicodeCharacter("カ"), "letter:Katakana");
  assert.equal(classifyUnicodeCharacter("한"), "letter:Hangul");
  assert.equal(classifyUnicodeCharacter("́"), "combining-mark");
  assert.equal(classifyUnicodeCharacter("7"), "number");
  assert.equal(classifyUnicodeCharacter("!"), "punctuation");
  assert.equal(classifyUnicodeCharacter(" "), "whitespace");
  assert.equal(classifyUnicodeCharacter("🙂"), "symbol");
  assert.throws(() => classifyUnicodeCharacter("ab"), /punto de código/u);
});

test("agrega longitudes, fuentes, licencias, diversidad Unicode y duplicados por idioma", () => {
  const accumulator = createExternalCorpusQualityAccumulator();
  addExternalCorpusQualityRecord(accumulator, record("en", "eng", "Hello, world!"));
  addExternalCorpusQualityRecord(accumulator, record("en", "eng", "Hello, world!", {
    source: "mozilla-common-voice",
    license: "CC0-1.0"
  }));
  addExternalCorpusQualityRecord(accumulator, record("ar", "ara", "مرحبا بالعالم"));

  const report = finalizeExternalCorpusQualityReport(accumulator, {
    manifestSha256,
    generatedAt: "2026-12-02T00:00:00.000Z"
  });
  assert.equal(report.status, "analyzed");
  assert.equal(report.totals.recordsAnalyzed, 3);
  assert.equal(report.totals.languageCount, 2);
  assert.equal(report.totals.uniqueTextRecords, 2);
  assert.equal(report.totals.duplicateTextRecords, 1);
  assert.deepEqual(report.totals.sources, {
    "mozilla-common-voice": 1,
    tatoeba: 2
  });
  assert.deepEqual(report.totals.licenses, {
    "CC0 1.0": 2,
    "CC0-1.0": 1
  });
  const english = report.languages.find((language) => language.languageBase === "en");
  assert.equal(english.recordCount, 2);
  assert.equal(english.uniqueTextRecords, 1);
  assert.equal(english.duplicateTextRecords, 1);
  assert.equal(english.letterScripts.Latin, 20);
  assert.equal(english.lengthBuckets["6-15"], 2);
  assert.equal(english.licenses["CC0 1.0"], 1);
  assert.equal(english.licenses["CC0-1.0"], 1);
  const arabic = report.languages.find((language) => language.languageBase === "ar");
  assert.ok(arabic.letterScripts.Arabic > 0);
  assert.equal(report.privacy.rawTextStored, false);
  assert.equal(report.privacy.perRecordTextHashesStored, false);
});

test("no serializa frases, hashes por oración, IDs de origen ni caracteres únicos", () => {
  const sample = "PRIVATE_SENTENCE_SAMPLE_7F3A";
  const accumulator = createExternalCorpusQualityAccumulator();
  addExternalCorpusQualityRecord(accumulator, record("en", "eng", sample, {
    sourceSentenceId: 123456,
    textSha256: "b".repeat(64),
    contributor: "not-for-report"
  }));
  const serialized = JSON.stringify(finalizeExternalCorpusQualityReport(accumulator, {
    manifestSha256
  }));
  assert.equal(serialized.includes(sample), false);
  assert.equal(serialized.includes("123456"), false);
  assert.equal(serialized.includes("not-for-report"), false);
  assert.equal(serialized.includes("b".repeat(64)), false);
  assert.equal(serialized.includes("PRIVATE"), false);
});

test("la lectura de manifiesto verificado se completa antes de escribir el informe privado", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "external-corpus-quality-"));
  const manifestPath = path.join(directory, "external-training-input-2026-12-02.manifest.json");
  const outputPath = path.join(directory, "quality-report.json");
  const rows = [
    record("en", "eng", "A short sentence."),
    record("es", "spa", "Una frase breve."),
    record("ta", "tam", "ஒரு சிறிய வாக்கியம்.")
  ];

  try {
    const options = parseExternalCorpusQualityOptions([
      "--manifest=" + manifestPath,
      "--output=" + outputPath
    ]);
    const result = await auditExternalCorpusQuality(options, {
      generatedAt: "2026-12-02T00:00:00.000Z",
      consumeExternalTrainingRecords: async (_input, onRecord) => {
        for (const row of rows) await onRecord(row);
        return {
          status: "consumed",
          recordCount: rows.length,
          fileCount: 3,
          totalVerifiedBytes: 456,
          manifestSha256
        };
      }
    });
    assert.equal(result.status, "analyzed");
    assert.equal(result.recordsAnalyzed, 3);
    assert.equal(result.languageCount, 3);
    assert.equal(result.trainingExecuted, false);
    const serialized = await readFile(outputPath, "utf8");
    assert.equal(serialized.includes("A short sentence."), false);
    assert.equal(serialized.includes("Una frase breve."), false);
    assert.equal(serialized.includes("ஒரு சிறிய வாக்கியம்."), false);
    const report = JSON.parse(serialized);
    assert.equal(report.manifestSha256, manifestSha256);
    assert.equal(report.totals.recordsAnalyzed, 3);
    assert.equal(report.languages.length, 3);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("bloquea un directorio de salida externo cuyo symlink físico apunta al repositorio antes de leer corpus", async (t) => {
  if (process.platform === "win32") {
    t.skip("La creación de symlinks en Windows depende de permisos de desarrollador.");
    return;
  }

  const directory = await mkdtemp(path.join(os.tmpdir(), "external-quality-output-symlink-"));
  const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
  const alias = path.join(directory, "repository-alias");
  let consumeCalls = 0;
  try {
    await symlink(repositoryRoot, alias, "dir");
    const options = parseExternalCorpusQualityOptions([
      "--manifest=" + path.join(directory, "manifest.json"),
      "--output=" + path.join(alias, "external-quality-report.json")
    ]);
    await assert.rejects(
      auditExternalCorpusQuality(options, {
        consumeExternalTrainingRecords: async () => {
          consumeCalls++;
          throw new Error("No debe consumir corpus antes de validar el destino físico.");
        }
      }),
      /destino físico del informe apunta a una carpeta versionada/u
    );
    assert.equal(consumeCalls, 0);
    await assert.rejects(
      readFile(path.join(alias, "external-quality-report.json")),
      { code: "ENOENT" }
    );
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("la publicación concurrente sin --overwrite conserva un único informe y no deja temporales", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "external-corpus-quality-race-"));
  const outputPath = path.join(directory, "quality-report.json");
  const manifestPath = path.join(directory, "manifest.json");
  const options = parseExternalCorpusQualityOptions([
    "--manifest=" + manifestPath,
    "--output=" + outputPath
  ]);
  const consumeExternalTrainingRecords = async (_input, onRecord) => {
    await Promise.resolve();
    await onRecord(record("en", "eng", "One report wins atomically."));
    return {
      status: "consumed",
      recordCount: 1,
      fileCount: 1,
      totalVerifiedBytes: 32,
      manifestSha256
    };
  };

  try {
    const attempts = await Promise.allSettled(
      Array.from({ length: 8 }, () => auditExternalCorpusQuality(options, {
        consumeExternalTrainingRecords,
        generatedAt: "2026-12-03T00:00:00.000Z"
      }))
    );
    assert.equal(attempts.filter((item) => item.status === "fulfilled").length, 1);
    assert.equal(attempts.filter((item) => item.status === "rejected").length, 7);
    assert.ok(attempts.filter((item) => item.status === "rejected")
      .every((item) => /informe ya existe/u.test(item.reason.message)));
    const report = JSON.parse(await readFile(outputPath, "utf8"));
    assert.equal(report.totals.recordsAnalyzed, 1);
    assert.deepEqual(await readdir(directory), ["quality-report.json"]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("solo --overwrite permite reemplazar un informe de calidad existente", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "external-corpus-quality-overwrite-"));
  const outputPath = path.join(directory, "quality-report.json");
  const options = parseExternalCorpusQualityOptions([
    "--manifest=" + path.join(directory, "manifest.json"),
    "--output=" + outputPath
  ]);
  try {
    await writeFile(outputPath, "preserve-existing-output", "utf8");
    const dependencies = {
      consumeExternalTrainingRecords: async (_input, onRecord) => {
        await onRecord(record("es", "spa", "Informe nuevo."));
        return {
          status: "consumed",
          recordCount: 1,
          fileCount: 1,
          totalVerifiedBytes: 20,
          manifestSha256
        };
      }
    };
    await assert.rejects(
      auditExternalCorpusQuality(options, dependencies),
      /informe ya existe/u
    );
    assert.equal(await readFile(outputPath, "utf8"), "preserve-existing-output");

    const result = await auditExternalCorpusQuality({ ...options, overwrite: true }, dependencies);
    assert.equal(result.status, "analyzed");
    const report = JSON.parse(await readFile(outputPath, "utf8"));
    assert.equal(report.languages[0].languageBase, "es");
    if (process.platform !== "win32") {
      assert.equal((await stat(outputPath)).mode & 0o777, 0o600);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("bloquea resultados incompletos del lector y no crea un informe parcial", async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "external-corpus-quality-block-"));
  const outputPath = path.join(directory, "quality-report.json");
  try {
    const options = parseExternalCorpusQualityOptions([
      "--manifest=" + path.join(directory, "manifest.json"),
      "--output=" + outputPath
    ]);
    await assert.rejects(
      auditExternalCorpusQuality(options, {
        consumeExternalTrainingRecords: async (_input, onRecord) => {
          await onRecord(record("en", "eng", "A sentence."));
          return {
            status: "incomplete",
            recordCount: 1,
            fileCount: 1,
            totalVerifiedBytes: 10,
            manifestSha256
          };
        }
      }),
      /no confirmó todos los registros/u
    );
    await assert.rejects(readFile(outputPath));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("valida argumentos, evita sobrescribir el manifiesto y bloquea rutas versionadas", () => {
  assert.throws(() => parseExternalCorpusQualityOptions([]), /--manifest/u);
  assert.throws(() => parseExternalCorpusQualityOptions([
    "--manifest=/private/manifest.json",
    "--output=/private/manifest.json"
  ]), /no puede sobrescribir/u);
  assert.throws(() => parseExternalCorpusQualityOptions([
    "--manifest=/private/manifest.json",
    "--output=/private/report.txt"
  ]), /\.json/u);

  const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const repositoryRoot = path.resolve(projectDirectory, "..");
  const trackedOutput = path.join(repositoryRoot, "2", "data", "external-report.json");
  assert.throws(() => parseExternalCorpusQualityOptions([
    "--manifest=/private/manifest.json",
    "--output=" + trackedOutput
  ]), /fuera del repositorio/u);
});

test("la ayuda describe el carácter agregado y no transforma la medición en validación", () => {
  const usage = externalCorpusQualityUsage();
  assert.match(usage, /nunca frases/u);
  assert.match(usage, /descriptivo/u);
});
