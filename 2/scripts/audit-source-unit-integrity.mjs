#!/usr/bin/env node
/**
 * DATA-130 — comprueba que la segmentación conserva íntegramente el texto fuente.
 * Verifica spans UTF-16 contiguos, superficies literales, ordinales, cobertura y
 * listas derivadas para todos los escritos originales de Área 2.
 *
 * El informe es agregado: nunca incluye textos, IDs documentales/de fuente ni hashes.
 */
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { observeNarrativeTextUnits } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_SOURCE_UNIT_INTEGRITY_REPORT = resolve(
  HERE,
  "../reports/data130-source-unit-integrity.json"
);
const MAX_JSONL_BYTES = 32 * 1024 * 1024;
const PROJECT_ID = "AREA2-DATA130-SOURCE-UNIT-INTEGRITY";

function fail(message) {
  throw new Error("DATA-130 source-unit integrity: " + message);
}

function isWithin(root, candidate) {
  const value = relative(root, candidate);
  return value === "" ||
    (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function wellFormedUnicode(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return false;
    }
  }
  return true;
}

function countValue(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function unitKey(unit) {
  return JSON.stringify([unit.kind, unit.start, unit.end, unit.surface]);
}

/**
 * Valida una observación sin publicar ninguna superficie. El resultado solo contiene
 * códigos de incidencia y contadores agregables.
 */
export function inspectSourceTextUnitObservation(text, observation) {
  if (typeof text !== "string") throw new TypeError("text debe ser una cadena.");
  const issues = new Set();
  const add = code => issues.add(code);

  if (!observation || typeof observation !== "object" || Array.isArray(observation)) {
    return Object.freeze({
      valid: false,
      issueCodes: Object.freeze(["missing-observation"]),
      unitCount: 0,
      codePoints: Array.from(text).length,
      utf16Units: text.length,
      unitKinds: Object.freeze({})
    });
  }

  if (observation.status !== "complete") add("partial-observation");
  if (observation.processedTextUnits !== text.length) add("processed-utf16-length-mismatch");
  if (observation.unprocessedRange !== null) add("unprocessed-tail-present");

  const units = observation.units;
  const unitKinds = Object.create(null);
  let cursor = 0;
  let reconstructed = "";
  let processedCodePoints = 0;

  if (!Array.isArray(units)) {
    add("units-not-array");
  } else {
    for (let index = 0; index < units.length; index += 1) {
      const unit = units[index];
      if (!unit || typeof unit !== "object" || Array.isArray(unit)) {
        add("invalid-unit-record");
        continue;
      }
      if (!Number.isSafeInteger(unit.ordinal) || unit.ordinal !== index) {
        add("ordinal-sequence-mismatch");
      }
      if (!Number.isSafeInteger(unit.start) || !Number.isSafeInteger(unit.end) ||
          unit.start < 0 || unit.end <= unit.start || unit.end > text.length) {
        add("invalid-unit-span");
        continue;
      }
      if (unit.start !== cursor) add("non-contiguous-unit-spans");
      if (typeof unit.surface !== "string" || text.slice(unit.start, unit.end) !== unit.surface) {
        add("literal-surface-mismatch");
      } else {
        reconstructed += unit.surface;
      }
      cursor = unit.end;
      if (typeof unit.kind !== "string" || !unit.kind) {
        add("invalid-unit-kind");
      } else {
        unitKinds[unit.kind] = (unitKinds[unit.kind] ?? 0) + 1;
      }
      if (typeof unit.candidate !== "boolean") add("invalid-candidate-flag");
      if (typeof unit.surface === "string") {
        processedCodePoints += Array.from(unit.surface).length;
      }
    }
    if (cursor !== text.length) add("source-tail-or-coverage-gap");
    if (reconstructed !== text) add("source-reconstruction-mismatch");
  }

  if (observation.processedCodePointCount !== processedCodePoints ||
      processedCodePoints !== Array.from(text).length) {
    add("processed-codepoint-count-mismatch");
  }

  const expectedSubsets = [
    ["wordCandidates", unit => unit.candidate === true],
    ["eojeolCandidates", unit => unit.kind === "eojeol-candidate"],
    ["unresolvedRuns", unit => unit.kind === "unresolved-script-run"]
  ];
  for (const [property, predicate] of expectedSubsets) {
    const subset = observation[property];
    if (!Array.isArray(subset)) {
      add(property + "-not-array");
      continue;
    }
    const actualKeys = new Set(
      Array.isArray(units) ? units.filter(unit => unit && typeof unit === "object").map(unitKey) : []
    );
    const seen = new Set();
    for (const item of subset) {
      if (!item || typeof item !== "object" || !actualKeys.has(unitKey(item)) ||
          seen.has(unitKey(item)) || !predicate(item)) {
        add(property + "-membership-mismatch");
      }
      seen.add(unitKey(item));
    }
    if (Array.isArray(units)) {
      const expected = units.filter(predicate).map(unitKey);
      const actual = subset.map(unitKey);
      if (expected.length !== actual.length ||
          expected.some((key, index) => key !== actual[index])) {
        add(property + "-coverage-mismatch");
      }
    }
  }

  const counts = observation.counts;
  if (!counts || typeof counts !== "object" || Array.isArray(counts)) {
    add("counts-missing");
  } else {
    const expectedCounts = {
      units: Array.isArray(units) ? units.length : 0,
      wordCandidates: Array.isArray(observation.wordCandidates) ? observation.wordCandidates.length : 0,
      eojeolCandidates: Array.isArray(observation.eojeolCandidates) ? observation.eojeolCandidates.length : 0,
      unresolvedRuns: Array.isArray(observation.unresolvedRuns) ? observation.unresolvedRuns.length : 0,
      punctuation: unitKinds.punctuation ?? 0,
      whitespace: unitKinds.whitespace ?? 0
    };
    for (const [key, expected] of Object.entries(expectedCounts)) {
      if (!countValue(counts[key]) || counts[key] !== expected) add("count-" + key + "-mismatch");
    }
  }

  return Object.freeze({
    valid: issues.size === 0,
    issueCodes: Object.freeze([...issues].sort()),
    unitCount: Array.isArray(units) ? units.length : 0,
    codePoints: Array.from(text).length,
    utf16Units: text.length,
    unitKinds: Object.freeze({ ...unitKinds })
  });
}

function emptyMetric(key) {
  return {
    key,
    documents: 0,
    validDocuments: 0,
    invalidDocuments: 0,
    codePoints: 0,
    utf16Units: 0,
    units: 0
  };
}

async function discoverJsonlFiles(dataRoot) {
  const candidate = resolve(dataRoot);
  const rootInfo = await lstat(candidate);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    fail("data-root debe ser una carpeta real y no un enlace simbólico.");
  }
  const root = await realpath(candidate);
  const topEntries = await readdir(root, { withFileTypes: true });
  const candidates = topEntries.filter(entry => entry.name.startsWith("original-written-"));
  if (candidates.some(entry => entry.isSymbolicLink())) {
    fail("no se admiten directorios de corpus simbólicos.");
  }

  const files = [];
  async function walk(directory) {
    const children = await readdir(directory, { withFileTypes: true });
    for (const child of children.sort((left, right) => left.name.localeCompare(right.name))) {
      const absolute = resolve(directory, child.name);
      const info = await lstat(absolute);
      if (info.isSymbolicLink()) fail("no se admiten enlaces simbólicos dentro del corpus.");
      if (child.isDirectory()) {
        await walk(absolute);
      } else if (child.isFile() && child.name.endsWith(".jsonl")) {
        const actual = await realpath(absolute);
        if (!isWithin(root, actual)) fail("un JSONL resuelve fuera de data/.");
        files.push(actual);
      }
    }
  }

  for (const entry of candidates.sort((left, right) => left.name.localeCompare(right.name))) {
    if (!entry.isDirectory()) continue;
    const absolute = resolve(root, entry.name);
    const actual = await realpath(absolute);
    if (!isWithin(root, actual)) fail("un directorio de corpus resuelve fuera de data/.");
    await walk(actual);
  }
  return { root, files: files.sort() };
}

async function readJsonl(filePath, dataRoot) {
  const info = await lstat(filePath);
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0 || info.size > MAX_JSONL_BYTES) {
    fail("cada JSONL debe ser regular, no vacío y de hasta 32 MiB.");
  }
  const bytes = await readFile(filePath);
  let content;
  try {
    content = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    fail("un JSONL contiene bytes UTF-8 inválidos.");
  }
  if (content.startsWith("\uFEFF")) fail("no se admite BOM UTF-8.");
  const lines = content.split(/\r?\n/u);
  if (lines.at(-1) === "") lines.pop();
  if (lines.length === 0 || lines.some(line => line.trim() === "")) {
    fail("un JSONL contiene líneas vacías.");
  }
  const records = lines.map((line, index) => {
    let value;
    try {
      value = JSON.parse(line);
    } catch {
      fail("JSON inválido en " + relative(dataRoot, filePath).split(sep).join("/") + ":" + (index + 1));
    }
    if (!isPlainRecord(value)) fail("registro JSON no plano en línea " + (index + 1));
    return { value, line: index + 1 };
  });
  return {
    records,
    relativePath: relative(dataRoot, filePath).split(sep).join("/"),
    bytes: bytes.byteLength
  };
}

export async function auditSourceTextUnitIntegrity({
  dataRoot = resolve(HERE, "../data"),
  reportPath = DEFAULT_SOURCE_UNIT_INTEGRITY_REPORT,
  writeReport = false,
  catalog = null,
  observe = observeNarrativeTextUnits,
  requireCompleteCatalog = true
} = {}) {
  const discovered = await discoverJsonlFiles(dataRoot);
  const targetCatalog = catalog ?? await loadArea2SourceCorpusTargetCatalog();
  if (discovered.files.length === 0) fail("no se encontraron JSONL en data/original-written-*.");
  if (requireCompleteCatalog &&
      (targetCatalog.baseLanguageCount !== 30 || targetCatalog.targetVariantCount !== 97)) {
    fail("el catálogo debe contener exactamente 30 idiomas base y 97 tags.");
  }

  const languages = new Set(targetCatalog.packages.keys());
  const tags = new Map(targetCatalog.targets.map(item => [item.languageTag, item]));
  const languagesByKey = new Map([...languages].map(language => [language, emptyMetric(language)]));
  const tagsByKey = new Map(targetCatalog.targets.map(item => [item.languageTag, emptyMetric(item.languageTag)]));
  const seenDocumentIds = new Set();
  const unitKinds = new Map();
  const issueCounts = new Map();
  const files = [];
  let sourceDocumentCount = 0;
  let validDocuments = 0;
  let invalidDocuments = 0;
  let totalSourceBytes = 0;
  let totalCodePoints = 0;
  let totalUtf16Units = 0;
  let totalUnits = 0;
  let processedCodePoints = 0;

  for (const filePath of discovered.files) {
    const file = await readJsonl(filePath, discovered.root);
    totalSourceBytes += file.bytes;
    let fileDocuments = 0;
    let fileInvalidDocuments = 0;

    for (const entry of file.records) {
      const record = entry.value;
      const context = file.relativePath + ":" + entry.line;
      if (typeof record.documentId !== "string" || !record.documentId.trim() ||
          seenDocumentIds.has(record.documentId)) {
        fail("documentId ausente o duplicado en " + context + ".");
      }
      if (typeof record.baseLanguage !== "string" || !languages.has(record.baseLanguage) ||
          typeof record.variantTag !== "string") {
        fail("baseLanguage/variantTag no válido en " + context + ".");
      }
      const target = tags.get(record.variantTag);
      if (!target || target.baseLanguage !== record.baseLanguage) {
        fail("variantTag ausente, no canónico o ajeno al idioma en " + context + ".");
      }
      if (typeof record.text !== "string" || !record.text || !wellFormedUnicode(record.text)) {
        fail("texto vacío o Unicode UTF-16 mal formado en " + context + ".");
      }
      if (record.revision !== undefined &&
          (!Number.isSafeInteger(record.revision) || record.revision < 0)) {
        fail("revision inválida en " + context + ".");
      }
      seenDocumentIds.add(record.documentId);
      sourceDocumentCount += 1;
      fileDocuments += 1;

      const languageMetric = languagesByKey.get(record.baseLanguage);
      const tagMetric = tagsByKey.get(record.variantTag);
      const codePoints = Array.from(record.text).length;
      const utf16Units = record.text.length;
      languageMetric.documents += 1;
      tagMetric.documents += 1;
      languageMetric.codePoints += codePoints;
      tagMetric.codePoints += codePoints;
      languageMetric.utf16Units += utf16Units;
      tagMetric.utf16Units += utf16Units;
      totalCodePoints += codePoints;
      totalUtf16Units += utf16Units;

      let observation;
      let inspection;
      try {
        observation = observe({
          projectId: PROJECT_ID,
          documentId: record.documentId,
          revision: record.revision ?? 0,
          language: record.baseLanguage,
          text: record.text,
          sourceFormat: "txt"
        });
        inspection = inspectSourceTextUnitObservation(record.text, observation);
      } catch {
        inspection = Object.freeze({
          valid: false,
          issueCodes: Object.freeze(["observer-threw"]),
          unitCount: 0,
          codePoints,
          utf16Units,
          unitKinds: Object.freeze({})
        });
      }

      if (inspection.valid) {
        validDocuments += 1;
        languageMetric.validDocuments += 1;
        tagMetric.validDocuments += 1;
      } else {
        invalidDocuments += 1;
        fileInvalidDocuments += 1;
        languageMetric.invalidDocuments += 1;
        tagMetric.invalidDocuments += 1;
      }
      languageMetric.units += inspection.unitCount;
      tagMetric.units += inspection.unitCount;
      totalUnits += inspection.unitCount;
      if (observation && countValue(observation.processedCodePointCount)) {
        processedCodePoints += observation.processedCodePointCount;
      }
      for (const code of inspection.issueCodes) {
        issueCounts.set(code, (issueCounts.get(code) ?? 0) + 1);
      }
      for (const [kind, count] of Object.entries(inspection.unitKinds)) {
        unitKinds.set(kind, (unitKinds.get(kind) ?? 0) + count);
      }
    }
    files.push({
      path: file.relativePath,
      documents: fileDocuments,
      invalidDocuments: fileInvalidDocuments,
      bytes: file.bytes
    });
  }

  const missingLanguages = [...languagesByKey.values()]
    .filter(item => item.documents === 0).map(item => item.key);
  const missingTags = [...tagsByKey.values()]
    .filter(item => item.documents === 0).map(item => item.key);
  if (requireCompleteCatalog && (missingLanguages.length > 0 || missingTags.length > 0)) {
    fail("cobertura incompleta: faltan idiomas/tags del catálogo.");
  }

  const report = {
    schemaVersion: "1.0.0",
    reportId: "AREA2-DATA130-SOURCE-UNIT-INTEGRITY",
    generatedAt: new Date().toISOString(),
    status: invalidDocuments === 0 ? "passed" : "needs-review",
    sourceFileCount: discovered.files.length,
    sourceDocumentCount,
    uniqueDocumentIds: seenDocumentIds.size,
    totalSourceBytes,
    coverage: {
      expectedBaseLanguages: languages.size,
      representedBaseLanguages: languages.size - missingLanguages.length,
      missingBaseLanguages: missingLanguages,
      expectedTags: tags.size,
      representedTags: tags.size - missingTags.length,
      missingTags
    },
    integrity: {
      validDocuments,
      invalidDocuments,
      totalCodePoints,
      totalUtf16Units,
      totalProcessedCodePoints: processedCodePoints,
      totalUnits,
      issueCounts: [...issueCounts].sort(([left], [right]) => left.localeCompare(right))
        .map(([code, documents]) => ({ code, documents })),
      unitKinds: [...unitKinds].sort(([left], [right]) => left.localeCompare(right))
        .map(([kind, units]) => ({ kind, units }))
    },
    byBaseLanguage: [...languagesByKey.values()].sort((left, right) => left.key.localeCompare(right.key)),
    byTag: [...tagsByKey.values()].sort((left, right) => left.key.localeCompare(right.key)),
    files: files.sort((left, right) => left.path.localeCompare(right.path)),
    privacy: {
      sourceTextIncluded: false,
      documentIdsIncluded: false,
      sourceIdsIncluded: false,
      individualTextHashesIncluded: false
    },
    linguisticQuality: "not-assessed",
    interpretation: "not-started",
    gateEffect: "none",
    productIntakeEligible: false
  };

  if (writeReport) {
    await mkdir(dirname(resolve(reportPath)), { recursive: true });
    await writeFile(resolve(reportPath), JSON.stringify(report, null, 2) + "\n", {
      encoding: "utf8",
      mode: 0o600
    });
  }
  return report;
}

function parseArguments(argv) {
  const options = {
    dataRoot: resolve(HERE, "../data"),
    reportPath: DEFAULT_SOURCE_UNIT_INTEGRITY_REPORT,
    writeReport: true
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === "--no-report") {
      options.writeReport = false;
    } else if (token === "--write-report") {
      options.writeReport = true;
    } else if (token === "--data-root" || token === "--output") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) throw new Error("Falta valor para " + token + ".");
      if (token === "--data-root") options.dataRoot = resolve(value);
      else options.reportPath = resolve(value);
      index += 1;
    } else if (token === "--help") {
      options.help = true;
    } else {
      throw new Error("Opción no admitida: " + token);
    }
  }
  return options;
}

export async function runSourceTextUnitIntegrityCli(argv = process.argv.slice(2), io = process) {
  const options = parseArguments(argv);
  if (options.help) {
    io.stdout.write(
      "DATA-130 — integridad literal de segmentación de texto fuente (Área 2)\n" +
      "Uso: node scripts/audit-source-unit-integrity.mjs [--data-root RUTA] [--output RUTA] [--no-report]\n\n" +
      "Recorre original-written-*, verifica spans UTF-16 contiguos, superficies literales,\n" +
      "reconstrucción exacta, ordinales, códigos de unidad y listas candidatas derivadas.\n" +
      "El informe es agregado y excluye textos, IDs y hashes de contenido.\n"
    );
    return 0;
  }
  const report = await auditSourceTextUnitIntegrity(options);
  io.stdout.write(JSON.stringify(report, null, 2) + "\n");
  return report.status === "passed" ? 0 : 2;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  runSourceTextUnitIntegrityCli().then(code => {
    process.exitCode = code;
  }).catch(error => {
    const message = error instanceof Error ? error.message : "Error desconocido de DATA-130.";
    process.stderr.write(JSON.stringify({ error: message }) + "\n");
    process.exitCode = 2;
  });
}
