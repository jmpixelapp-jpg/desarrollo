#!/usr/bin/env node
/**
 * Private statistical training of hashed Unicode character n-gram profiles.
 * This is a reproducible orthographic baseline, not a neural language model.
 * Raw sentences are streamed through the verified reader and are never written
 * to the model file or printed to the console.
 */
import { createHash } from "node:crypto";
import { access, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { consumeExternalTrainingRecords } from "./read-external-training-manifest.mjs";
import { assertPrivateOutputDirectoryPhysical, ensurePrivateOutputDirectory } from "./acquire-tatoeba-corpus.mjs";

const SCRIPT_DIRECTORY = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_DIRECTORY = path.resolve(SCRIPT_DIRECTORY, "..");
const REPOSITORY_ROOT = path.resolve(PROJECT_DIRECTORY, "..");
const ACQUIRED_ROOT = path.join(PROJECT_DIRECTORY, "data", "external-corpus", "acquired");
const MODEL_SCHEMA = "unicode-character-ngram-profile/1.0.0";
const MODEL_TYPE = "hashed-unicode-character-ngram-frequency-profile";
const NGRAM_ORDERS = Object.freeze([1, 2, 3]);
const DEFAULT_ALPHA = 0.1;

function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function isWithin(parent, candidate) {
  const relative = path.relative(path.resolve(parent), path.resolve(candidate));
  return relative === "" ||
    (relative !== ".." && !relative.startsWith(".." + path.sep) && !path.isAbsolute(relative));
}

function parsePositiveInteger(value, name, maximum = 100_000_000) {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new TypeError(name + " debe ser un entero entre 1 y " + maximum + ".");
  }
  return parsed;
}

function defaultOutputPath(manifestPath) {
  const match = /external-training-input-(\d{4}-\d{2}-\d{2})\.manifest\.json$/u
    .exec(path.basename(manifestPath));
  const date = match?.[1] ?? "undated";
  return path.resolve(
    path.dirname(manifestPath),
    "..",
    "trained-models",
    "character-ngram-profile-" + date + ".json"
  );
}

export function parseCharacterNgramTrainingOptions(args) {
  const values = new Map();
  const flags = new Set();

  for (const arg of args) {
    if (arg === "--help" || arg === "--overwrite") {
      flags.add(arg);
      continue;
    }
    const match = /^--(manifest|output|max-per-language|alpha)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1])) {
      throw new TypeError("Opción inválida o repetida: " + arg);
    }
    values.set(match[1], match[2]);
  }

  if (!flags.has("--help") && !values.has("manifest")) {
    throw new TypeError("Debe indicar --manifest=RUTA.");
  }

  const manifestPath = values.has("manifest")
    ? path.resolve(values.get("manifest"))
    : null;
  const maxPerLanguage = values.has("max-per-language")
    ? parsePositiveInteger(values.get("max-per-language"), "max-per-language")
    : null;
  const alpha = values.has("alpha") ? Number(values.get("alpha")) : DEFAULT_ALPHA;

  if (!Number.isFinite(alpha) || alpha <= 0 || alpha > 10) {
    throw new TypeError("alpha debe ser mayor que 0 y hasta 10.");
  }

  const outputPath = values.has("output")
    ? path.resolve(values.get("output"))
    : manifestPath
      ? defaultOutputPath(manifestPath)
      : null;

  if (outputPath &&
      isWithin(REPOSITORY_ROOT, outputPath) &&
      !isWithin(ACQUIRED_ROOT, outputPath)) {
    throw new Error(
      "El modelo solo puede guardarse bajo data/external-corpus/acquired/ o fuera del repositorio."
    );
  }
  if (outputPath && path.extname(outputPath).toLowerCase() !== ".json") {
    throw new TypeError("La salida debe ser un archivo .json.");
  }

  return Object.freeze({
    manifestPath,
    outputPath,
    maxPerLanguage,
    alpha,
    overwrite: flags.has("--overwrite"),
    help: flags.has("--help")
  });
}

export function normalizeCharacterModelText(value, languageBase = null) {
  if (typeof value !== "string") {
    throw new TypeError("El texto de entrenamiento debe ser una cadena.");
  }
  if (languageBase !== null && !/^[a-z]{2,3}$/u.test(languageBase)) {
    throw new TypeError("languageBase debe ser un código base de idioma registrado.");
  }
  const nfc = value.normalize("NFC");
  // Locale-aware casing matters for orthographies such as Turkish/Azeri dotted I.
  // The language base is already validated against the corpus source registry.
  return languageBase === null ? nfc.toLowerCase() : nfc.toLocaleLowerCase(languageBase);
}

export function hashCharacterNgram(order, gram) {
  if (!NGRAM_ORDERS.includes(order) || typeof gram !== "string" || gram.length === 0) {
    throw new TypeError("N-grama no válido.");
  }
  return createHash("sha256")
    .update(String(order) + "\u0000" + gram, "utf8")
    .digest("hex");
}

export function createCharacterNgramAccumulator() {
  return {
    totalRecords: 0,
    languages: new Map()
  };
}

function createLanguageBucket(languageBase) {
  return {
    languageBase,
    sourceLanguageCodes: new Set(),
    sources: new Set(),
    recordCount: 0,
    totalCodePoints: 0,
    licenses: new Map(),
    counts: new Map(NGRAM_ORDERS.map((order) => [order, new Map()]))
  };
}

export function addCharacterNgramRecord(accumulator, record) {
  if (!accumulator || !(accumulator.languages instanceof Map)) {
    throw new TypeError("El acumulador no tiene el formato admitido.");
  }
  if (!record || typeof record !== "object" ||
      typeof record.languageBase !== "string" ||
      !/^[a-z]{2,3}$/u.test(record.languageBase) ||
      typeof record.sourceLanguageCode !== "string" ||
      !/^[a-z]{3,4}$/u.test(record.sourceLanguageCode) ||
      typeof record.text !== "string" ||
      record.text.trim().length === 0) {
    throw new TypeError("Registro sin idioma, código de fuente o texto válido.");
  }

  const bucket = accumulator.languages.get(record.languageBase) ??
    createLanguageBucket(record.languageBase);
  const characters = Array.from(normalizeCharacterModelText(record.text, record.languageBase));

  bucket.recordCount++;
  bucket.totalCodePoints += characters.length;
  bucket.sourceLanguageCodes.add(record.sourceLanguageCode);
  if (typeof record.source === "string") bucket.sources.add(record.source);
  if (typeof record.license === "string") {
    bucket.licenses.set(record.license, (bucket.licenses.get(record.license) ?? 0) + 1);
  }

  for (const order of NGRAM_ORDERS) {
    const counts = bucket.counts.get(order);
    for (let index = 0; index + order <= characters.length; index++) {
      const gram = characters.slice(index, index + order).join("");
      // Count literal grams only in memory; hash each distinct gram once at finalization.
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
    }
  }

  accumulator.languages.set(record.languageBase, bucket);
  accumulator.totalRecords++;
  return accumulator;
}

function finalizeOrder(order, counts) {
  const hashedCounts = new Map();
  for (const [gram, count] of counts.entries()) {
    const key = hashCharacterNgram(order, gram);
    hashedCounts.set(key, (hashedCounts.get(key) ?? 0) + count);
  }
  const sorted = [...hashedCounts.entries()].sort(([left], [right]) => left.localeCompare(right));
  return {
    order,
    totalNgrams: sorted.reduce((sum, [, count]) => sum + count, 0),
    vocabularySize: sorted.length,
    countsBySha256: Object.fromEntries(sorted)
  };
}

export function finalizeCharacterNgramModel(accumulator, options = {}) {
  if (!accumulator ||
      !(accumulator.languages instanceof Map) ||
      accumulator.totalRecords < 1) {
    throw new Error("No hay registros válidos para entrenar.");
  }

  const alpha = options.alpha ?? DEFAULT_ALPHA;
  const manifestSha256 = options.manifestSha256 ?? null;
  if (!Number.isFinite(alpha) || alpha <= 0 || alpha > 10) {
    throw new RangeError("alpha no válido.");
  }
  if (manifestSha256 !== null && !/^[a-f0-9]{64}$/u.test(manifestSha256)) {
    throw new TypeError("Hash SHA-256 del manifiesto no válido.");
  }

  const languages = [...accumulator.languages.values()]
    .sort((left, right) => left.languageBase.localeCompare(right.languageBase))
    .map((bucket) => {
      const orders = {};
      for (const order of NGRAM_ORDERS) {
        orders[String(order)] = finalizeOrder(order, bucket.counts.get(order));
      }
      return {
        languageBase: bucket.languageBase,
        sourceLanguageCodes: [...bucket.sourceLanguageCodes].sort(),
        sources: [...bucket.sources].sort(),
        licenses: Object.fromEntries([...bucket.licenses.entries()].sort(([a], [b]) => a.localeCompare(b))),
        recordCount: bucket.recordCount,
        totalCodePoints: bucket.totalCodePoints,
        orders
      };
    });

  return {
    schemaVersion: MODEL_SCHEMA,
    modelType: MODEL_TYPE,
    modelScope: "per-language orthographic character distribution baseline",
    normalization: "Unicode NFC followed by locale-aware lowercase using the language base tag",
    normalizationRuntime: {
      node: process.versions.node,
      icu: process.versions.icu ?? null,
      unicode: process.versions.unicode ?? null
    },
    tokenization: "Unicode code points; no language-specific word tokenizer",
    ngramOrders: [...NGRAM_ORDERS],
    smoothing: { method: "additive", alpha },
    totalRecords: accumulator.totalRecords,
    languageCount: languages.length,
    manifestSha256,
    languages,
    privacy: {
      rawSentencesStored: false,
      rawSentencesPrinted: false,
      ngramStringsStored: false,
      ngramKeys: "SHA-256 of order + NUL + normalized code-point n-gram",
      outputMustRemainPrivate: true
    },
    limitations: [
      "This is a statistical character profile, not a neural language model or LLM.",
      "It does not learn semantics, syntax, morphology, translation or narrative understanding.",
      "Character distributions vary by domain, register, script, casing and source composition.",
      "Human linguistic validation and independent evaluation data remain necessary."
    ]
  };
}

export function scoreTextWithCharacterNgramProfile(model, languageBase, value, options = {}) {
  if (model?.schemaVersion !== MODEL_SCHEMA || model?.modelType !== MODEL_TYPE) {
    throw new TypeError("Perfil no admitido.");
  }
  const language = model.languages.find((item) => item.languageBase === languageBase);
  if (!language) throw new RangeError("No hay perfil para " + languageBase + ".");

  const alpha = options.alpha ?? model.smoothing?.alpha ?? DEFAULT_ALPHA;
  if (!Number.isFinite(alpha) || alpha <= 0) throw new RangeError("alpha no válido.");

  const characters = Array.from(normalizeCharacterModelText(value, languageBase));
  const weights = { 1: 0.2, 2: 0.3, 3: 0.5 };
  const perOrder = {};
  let weightedTotal = 0;
  let weightTotal = 0;

  for (const order of model.ngramOrders) {
    const profile = language.orders[String(order)];
    const denominator = profile.totalNgrams + alpha * (profile.vocabularySize + 1);
    let logTotal = 0;
    let windows = 0;

    for (let index = 0; index + order <= characters.length; index++) {
      const gram = characters.slice(index, index + order).join("");
      const key = hashCharacterNgram(order, gram);
      const count = profile.countsBySha256[key] ?? 0;
      logTotal += Math.log((count + alpha) / denominator);
      windows++;
    }

    if (windows > 0) {
      const average = logTotal / windows;
      perOrder[String(order)] = average;
      weightedTotal += average * weights[order];
      weightTotal += weights[order];
    }
  }

  return Object.freeze({
    languageBase,
    score: weightTotal > 0 ? weightedTotal / weightTotal : null,
    perOrder,
    codePoints: characters.length
  });
}

async function writeModelAtomically(targetPath, content, overwrite) {
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  await ensurePrivateOutputDirectory(path.dirname(targetPath));
  await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
  try {
    await access(targetPath);
    if (!overwrite) {
      throw new Error("El perfil ya existe; usa --overwrite para reemplazarlo.");
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  const temporaryPath = targetPath + ".tmp-" + process.pid;
  try {
    await writeFile(temporaryPath, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
    await assertPrivateOutputDirectoryPhysical(path.dirname(targetPath));
    await rename(temporaryPath, targetPath);
  } catch (error) {
    await rm(temporaryPath, { force: true });
    throw error;
  }
}

export async function trainCharacterNgramProfiles(options, dependencies = {}) {
  if (!options?.manifestPath || !options?.outputPath) {
    throw new TypeError("Debe indicar manifiesto y salida.");
  }
  await assertPrivateOutputDirectoryPhysical(path.dirname(options.outputPath));

  const consume = dependencies.consumeExternalTrainingRecords ?? consumeExternalTrainingRecords;
  const accumulator = createCharacterNgramAccumulator();
  const recordsByLanguage = new Map();
  const recordsBySource = new Map();

  const reader = await consume(
    { manifestPath: options.manifestPath },
    async (record) => {
      const current = recordsByLanguage.get(record.languageBase) ?? 0;
      if (options.maxPerLanguage !== null &&
          options.maxPerLanguage !== undefined &&
          current >= options.maxPerLanguage) {
        return;
      }

      addCharacterNgramRecord(accumulator, record);
      recordsByLanguage.set(record.languageBase, current + 1);
      if (typeof record.source === "string") {
        recordsBySource.set(record.source, (recordsBySource.get(record.source) ?? 0) + 1);
      }
      if (typeof dependencies.onTrainingProgress === "function" &&
          accumulator.totalRecords % 1000 === 0) {
        await dependencies.onTrainingProgress(Object.freeze({
          event: "character-ngram-training-progress",
          recordsUsed: accumulator.totalRecords,
          languagesSeen: recordsByLanguage.size,
          currentLanguage: record.languageBase,
          recordsForCurrentLanguage: recordsByLanguage.get(record.languageBase) ?? 0
        }));
      }
    },
    { registryPath: dependencies.registryPath }
  );

  if (reader.status !== "consumed") {
    throw new Error("El lector verificado no completó la lectura.");
  }
  if (reader.recordCount < accumulator.totalRecords) {
    throw new Error("El lector verificó menos filas de las usadas para entrenar.");
  }

  const model = finalizeCharacterNgramModel(accumulator, {
    alpha: options.alpha,
    manifestSha256: reader.manifestSha256
  });
  const serialized = JSON.stringify(model, null, 2) + "\n";
  const modelSha256 = sha256(serialized);
  await writeModelAtomically(options.outputPath, serialized, options.overwrite);

  return Object.freeze({
    status: "trained",
    modelType: model.modelType,
    manifestSha256: reader.manifestSha256,
    modelSha256,
    outputPath: options.outputPath,
    readerRecordsVerified: reader.recordCount,
    recordsUsedForTraining: accumulator.totalRecords,
    fileCountVerified: reader.fileCount,
    verifiedBytes: reader.totalVerifiedBytes,
    languagesTrained: model.languageCount,
    recordsByLanguage: Object.fromEntries([...recordsByLanguage.entries()].sort(([a], [b]) => a.localeCompare(b))),
    recordsBySource: Object.fromEntries([...recordsBySource.entries()].sort(([a], [b]) => a.localeCompare(b))),
    rawSentencesStored: false,
    rawSentencesPrinted: false,
    ngramStringsStored: false,
    trainingKind: "statistical-character-ngram-profile",
    neuralModelTrained: false
  });
}

export function characterNgramTrainingUsage() {
  return [
    "Entrenamiento estadístico de perfiles de caracteres Unicode (no es un LLM):",
    "  npm run train:character-ngram-profiles --prefix 1 -- --manifest=RUTA/manifest.json",
    "Opciones: --output=RUTA.json, --max-per-language=N, --alpha=0.1, --overwrite, --help",
    "Salida predeterminada: data/external-corpus/acquired/trained-models/, excluida de Git.",
    "Usa el lector verificado; no imprime ni guarda oraciones originales."
  ].join("\n");
}

async function main() {
  const options = parseCharacterNgramTrainingOptions(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(characterNgramTrainingUsage() + "\n");
    return;
  }
  const result = await trainCharacterNgramProfiles(options);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

const isMain = process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  main().catch((error) => {
    process.stderr.write(JSON.stringify({
      code: error?.code ?? "character-ngram-training-error",
      message: String(error?.message ?? error)
    }) + "\n");
    process.exitCode = 1;
  });
}
