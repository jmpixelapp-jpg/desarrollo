#!/usr/bin/env node
/**
 * Construye una cola determinista de adquisición para Wikisource.
 * Solo usa conteos agregados por idioma; no descarga ni almacena corpus.
 * Los mínimos son una heurística de planificación, no una admisión de fuentes.
 */
import { readFile, writeFile, mkdir, rename } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_INPUT = resolve(HERE, "../reports/wikisource-acquisition-coverage.json");
export const DEFAULT_OUTPUT = resolve(HERE, "../reports/wikisource-acquisition-priority-queue.json");
export const WIKISOURCE_PRIORITY_LANGUAGES = Object.freeze([
  "en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur",
  "tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"
]);
export const WIKISOURCE_MINIMUM_INDEPENDENT_WORKS = 2;
export const WIKISOURCE_MINIMUM_PAGES = 2;

function fail(message) {
  throw new Error("Wikisource acquisition priority queue: " + message);
}

function isRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateCountMap(value, name, languages) {
  if (!isRecord(value)) fail(name + " debe ser un objeto de conteos por idioma.");
  const keys = Object.keys(value);
  if (keys.length !== languages.length || languages.some(language => !Object.hasOwn(value, language))) {
    fail(name + " contiene conteos ausentes o idiomas inesperados.");
  }
  const result = {};
  for (const language of languages) {
    const count = value[language];
    if (!Number.isSafeInteger(count) || count < 0) {
      fail(name + " contiene conteos ausentes, negativos o no enteros.");
    }
    result[language] = count;
  }
  return result;
}

/**
 * Ordena primero el déficit de obras independientes, después el de páginas.
 * Los códigos regionales no se derivan de los idiomas base.
 */
export function buildWikisourceAcquisitionPriorityQueue(report, options = {}) {
  if (!isRecord(report)) fail("el informe debe ser un objeto plano.");
  const languages = options.expectedBaseLanguages ?? WIKISOURCE_PRIORITY_LANGUAGES;
  if (!Array.isArray(languages) || languages.length !== 30 ||
      new Set(languages).size !== 30 ||
      languages.some(code => typeof code !== "string" || !/^[a-z]{2,3}$/u.test(code))) {
    fail("se requieren 30 códigos base únicos.");
  }
  if (report.datasetId !== "wikimedia-wikisource" ||
      typeof report.datasetVersion !== "string" || !report.datasetVersion.trim()) {
    fail("datasetId o datasetVersion no válidos.");
  }
  if (report.expectedBaseLanguageCount !== languages.length ||
      report.representedBaseLanguageCount !== languages.length) {
    fail("el catálogo de idiomas no coincide con los 30 idiomas base esperados.");
  }
  const pages = validateCountMap(report.pagesByBaseLanguage, "pagesByBaseLanguage", languages);
  const works = validateCountMap(report.worksByBaseLanguage, "worksByBaseLanguage", languages);
  for (const language of languages) {
    if (works[language] > pages[language]) {
      fail("las obras no pueden superar el número de páginas para " + language + ".");
    }
  }
  const queue = languages.map((baseLanguage, catalogOrder) => {
    const pageCount = pages[baseLanguage];
    const workCount = works[baseLanguage];
    const additionalPagesToFloor = Math.max(0, WIKISOURCE_MINIMUM_PAGES - pageCount);
    const additionalWorksToFloor = Math.max(0, WIKISOURCE_MINIMUM_INDEPENDENT_WORKS - workCount);
    return {
      baseLanguage,
      catalogOrder,
      pageCount,
      independentWorkCount: workCount,
      minimumPages: WIKISOURCE_MINIMUM_PAGES,
      minimumIndependentWorks: WIKISOURCE_MINIMUM_INDEPENDENT_WORKS,
      additionalPagesToFloor,
      additionalWorksToFloor,
      status: additionalPagesToFloor === 0 && additionalWorksToFloor === 0
        ? "minimums-met"
        : "needs-acquisition",
      priorityReason: additionalWorksToFloor > 0
        ? "independent-work-deficit"
        : additionalPagesToFloor > 0
          ? "page-count-deficit"
          : "minimums-met",
      regionalVariants: "not-inferred"
    };
  }).sort((a, b) =>
    b.additionalWorksToFloor - a.additionalWorksToFloor ||
    b.additionalPagesToFloor - a.additionalPagesToFloor ||
    a.catalogOrder - b.catalogOrder
  ).map((item, index) => ({
    priority: index + 1,
    ...item
  }));

  return {
    schemaVersion: "1.0.0",
    datasetId: report.datasetId,
    datasetVersion: report.datasetVersion,
    expectedBaseLanguageCount: languages.length,
    representedBaseLanguageCount: languages.length,
    minimums: {
      pagesPerBaseLanguage: WIKISOURCE_MINIMUM_PAGES,
      independentWorksPerBaseLanguage: WIKISOURCE_MINIMUM_INDEPENDENT_WORKS
    },
    languagesNeedingIndependentWorks: queue.filter(item => item.additionalWorksToFloor > 0).length,
    languagesNeedingPages: queue.filter(item => item.additionalPagesToFloor > 0).length,
    queue,
    semantics: {
      acquisition: "planning-only; no source acquisition, corpus creation, or admission is performed",
      regionalVariants: "not inferred from base-language counts; each regional variant requires independent evidence"
    },
    policy: {
      automaticAcquisition: false,
      automaticCorpusAdmission: false,
      humanReviewRequired: true
    }
  };
}

function parseArguments(argv) {
  const options = { input: DEFAULT_INPUT, output: DEFAULT_OUTPUT, write: true, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--input" || token === "--output") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error("Falta la ruta para " + token + ".");
      options[token === "--input" ? "input" : "output"] = resolve(value);
      index += 1;
    } else if (token === "--no-write") {
      options.write = false;
    } else if (token === "--help") {
      options.help = true;
    } else {
      throw new Error("Opción no admitida: " + token);
    }
  }
  return options;
}

export async function runWikisourceAcquisitionPriorityQueueCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "Cola de planificación de adquisición Wikisource\n" +
      "Uso: node scripts/build-wikisource-acquisition-priority-queue.mjs [--input PATH] [--output PATH] [--no-write]\n" +
      "Usa conteos agregados; no descarga, crea ni admite corpus.\n"
    );
    return 0;
  }
  const report = JSON.parse(await readFile(options.input, "utf8"));
  const result = buildWikisourceAcquisitionPriorityQueue(report);
  if (options.write) {
    await mkdir(dirname(options.output), { recursive: true });
    const temporary = options.output + ".tmp";
    await writeFile(temporary, JSON.stringify(result, null, 2) + "\n", "utf8");
    await rename(temporary, options.output);
  }
  io.stdout.write(JSON.stringify({
    datasetId: result.datasetId,
    languagesNeedingIndependentWorks: result.languagesNeedingIndependentWorks,
    languagesNeedingPages: result.languagesNeedingPages,
    output: options.write ? options.output : null,
    automaticAcquisition: false,
    automaticCorpusAdmission: false
  }) + "\n");
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runWikisourceAcquisitionPriorityQueueCli().then(code => { process.exitCode = code; }).catch(error => {
    const message = error instanceof Error ? error.message : "Error desconocido al construir cola Wikisource.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
