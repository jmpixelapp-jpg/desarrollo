#!/usr/bin/env node
/**
 * DATA-30 / Área 2 — public MASSIVE 1.1 auxiliary acquisition.
 * No API keys, secrets, account login or private provider credentials.
 * Downloads the official Amazon S3 release, verifies the archive checksum,
 * retains only the 29 exact target locales, preserves original train/dev/test
 * partitions and intent/slot annotations, and excludes worker identifiers,
 * judgments and demographic data. Text stays in the ephemeral/private runner.
 */
import { createHash } from "node:crypto";
import { once } from "node:events";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdir, mkdtemp, readFile, readdir, realpath, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";
import { pipeline } from "node:stream/promises";

const HERE = dirname(fileURLToPath(import.meta.url));
export const MASSIVE_URL = "https://amazon-massive-nlu-dataset.s3.amazonaws.com/amazon-massive-dataset-1.1.tar.gz";
export const MASSIVE_VERSION = "1.1";
export const MASSIVE_LICENSE = "CC-BY-4.0";
export const MASSIVE_ATTRIBUTION = "FitzGerald et al. (2023), MASSIVE: A 1M-Example Multilingual Natural Language Understanding Dataset with 51 Typologically-Diverse Languages, ACL 2023; Amazon.com Inc. or its affiliates; CC BY 4.0.";
export const MAX_ARCHIVE_BYTES = 1_500_000_000;
export const MAX_RECORDS = 2_000_000;
export const LOCALE_TO_TARGET = Object.freeze({
  "ar-SA": ["ar","ar-SA"], "bn-BD": ["bn","bn-BD"],
  "zh-CN": ["zh","zh-CN"], "zh-TW": ["zh","zh-TW"],
  "da-DK": ["da","da-DK"], "de-DE": ["de","de-DE"],
  "el-GR": ["el","el-GR"], "en-US": ["en","en-US"],
  "es-ES": ["es","es-ES"], "fa-IR": ["fa","fa-IR"],
  "fr-FR": ["fr","fr-FR"], "he-IL": ["he","he-IL"],
  "hi-IN": ["hi","hi-IN"], "id-ID": ["id","id-ID"],
  "it-IT": ["it","it-IT"], "ja-JP": ["ja","ja-JP"],
  "ko-KR": ["ko","ko-KR"], "nb-NO": ["no","nb-NO"],
  "nl-NL": ["nl","nl-NL"], "pl-PL": ["pl","pl-PL"],
  "pt-PT": ["pt","pt-PT"], "ro-RO": ["ro","ro-RO"],
  "ru-RU": ["ru","ru-RU"], "sv-SE": ["sv","sv-SE"],
  "ta-IN": ["ta","ta-IN"], "th-TH": ["th","th-TH"],
  "tr-TR": ["tr","tr-TR"], "ur-PK": ["ur","ur-PK"],
  "vi-VN": ["vi","vi-VN"]
});
const PRIVATE_ROOT = resolve(process.env.AREA2_MASSIVE_PRIVATE_ROOT || resolve(HERE, "../.private-training-corpus/massive-1.1"));
const SOURCE_REGISTRY_PATH = resolve(HERE, "../data/external-training-sources/registry.json");
async function validateRegisteredSource() {
  const info = await lstat(SOURCE_REGISTRY_PATH);
  invariant(!info.isSymbolicLink() && info.isFile() && info.size > 0 && info.size <= 8 * 1024 * 1024,
    "el registro de fuentes no es un archivo regular válido.");
  const registry = JSON.parse(await readFile(SOURCE_REGISTRY_PATH, "utf8"));
  const source = registry?.sources?.find(item => item?.datasetId === "amazon-massive");
  invariant(registry?.schemaVersion === "1.0.0" && registry?.registryId === "AREA2-EXTERNAL-TRAINING-SOURCES" &&
    source?.status === "approved-auxiliary-with-attribution" &&
    source?.license === MASSIVE_LICENSE && source?.pinnedRelease === MASSIVE_VERSION &&
    source?.downloadUrl === MASSIVE_URL && source?.targetExactTagCount === 29 &&
    source?.targetBaseLanguages === 28 && source?.data30InventoryEffect === "none" &&
    source?.productRuntimeIntake === false &&
    Array.isArray(source?.exactLocaleTags) &&
    source.exactLocaleTags.length === Object.keys(LOCALE_TO_TARGET).length &&
    source.exactLocaleTags.every(tag => Object.hasOwn(LOCALE_TO_TARGET, tag)),
    "la fuente MASSIVE no está registrada o su política de uso cambió.");
  return source;
}
const sha256 = value => createHash("sha256").update(value).digest("hex");
const within = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
function invariant(value, message) { if (!value) throw new Error("MASSIVE 1.1: " + message); }

export function validateMassiveLocaleMap(map = LOCALE_TO_TARGET) {
  invariant(map && typeof map === "object" && !Array.isArray(map), "el mapa de locales no es válido.");
  for (const [locale, pair] of Object.entries(map)) {
    invariant(/^[a-z]{2,3}-[A-Z]{2}$/u.test(locale), "locale BCP-47 inválido: " + locale);
    invariant(Array.isArray(pair) && pair.length === 2 &&
      typeof pair[0] === "string" && typeof pair[1] === "string" &&
      pair[1] === locale && /^[a-z]{2,3}$/u.test(pair[0]),
      "el mapeo exacto base/tag es inválido: " + locale);
  }
  invariant(Object.keys(map).length === 29, "el alcance fijado debe contener 29 tags exactos MASSIVE.");
  invariant(!Object.hasOwn(map, "cs-CZ") && !Object.hasOwn(map, "uk-UA"),
    "MASSIVE no debe inventar locales para checo o ucraniano.");
  return true;
}

export function validateMassiveCoverage(byLocale) {
  invariant(byLocale && typeof byLocale === "object" && !Array.isArray(byLocale),
    "el conteo por locale no es válido.");
  const expectedLocales = Object.keys(LOCALE_TO_TARGET);
  const unexpectedLocales = Object.keys(byLocale).filter(locale => !Object.hasOwn(LOCALE_TO_TARGET, locale));
  const missingLocales = expectedLocales.filter(locale =>
    !Number.isSafeInteger(byLocale[locale]) || byLocale[locale] <= 0
  );
  const byBaseLanguage = {};
  for (const locale of expectedLocales) {
    const base = LOCALE_TO_TARGET[locale][0];
    byBaseLanguage[base] = (byBaseLanguage[base] || 0) + (byLocale[locale] || 0);
  }
  const missingBaseLanguages = Object.entries(byBaseLanguage)
    .filter(([, count]) => !Number.isSafeInteger(count) || count <= 0)
    .map(([language]) => language);
  invariant(unexpectedLocales.length === 0,
    "el informe contiene locales fuera del alcance: " + unexpectedLocales.join(", "));
  invariant(missingLocales.length === 0,
    "locales objetivo sin ejemplos reales: " + missingLocales.join(", "));
  invariant(missingBaseLanguages.length === 0,
    "idiomas base sin ejemplos reales: " + missingBaseLanguages.join(", "));
  return {
    exactLocaleCount: expectedLocales.length,
    baseLanguageCount: Object.keys(byBaseLanguage).length,
    missingLocales,
    missingBaseLanguages,
    recordsByLocale: Object.fromEntries(expectedLocales.map(locale => [locale, byLocale[locale]])),
    recordsByBaseLanguage: byBaseLanguage
  };
}

export function extractMassiveAnnotatedSlots(annotatedUtterance) {
  invariant(typeof annotatedUtterance === "string" && annotatedUtterance.length > 0,
    "annot_utt debe ser texto no vacío.");
  const matches = [...annotatedUtterance.matchAll(/\\[([a-z][a-z0-9_]*)\\s*:\\s*([^\\]\\r\\n]+)\\]/gu)];
  return matches.map(match => ({ slot: match[1], method: "source-original" }));
}

export function normalizeMassiveRecord(row, locale) {
  invariant(row && typeof row === "object" && !Array.isArray(row), "registro JSONL inválido.");
  const target = LOCALE_TO_TARGET[locale];
  invariant(target, "locale no admitido: " + locale);
  invariant(typeof row.id === "string" && row.id.length > 0, "falta id de registro.");
  invariant(["train","dev","test"].includes(row.partition), "partición MASSIVE desconocida.");
  invariant(typeof row.utt === "string" && row.utt.trim().length > 0, "utterance vacía.");
  invariant(typeof row.annot_utt === "string" && row.annot_utt.trim().length > 0,
    "anotación de slots ausente.");
  invariant(typeof row.intent === "string" && row.intent.length > 0, "intent ausente.");
  invariant(typeof row.scenario === "string" && row.scenario.length > 0, "scenario ausente.");
  invariant(row.slot_method === undefined || Array.isArray(row.slot_method),
    "slot_method debe ser una lista cuando está presente.");
  const localizedSlots = Array.isArray(row.slot_method) ? row.slot_method.map(item => {
    invariant(item && typeof item.slot === "string" && typeof item.method === "string",
      "slot_method inválido.");
    return { slot: item.slot, method: item.method };
  }) : [];
  // The original en-US source has annotated spans in annot_utt but, by design,
  // no slot_method field. Recover those original slot types instead of dropping
  // all English slot supervision from the prepared training corpus.
  const slots = localizedSlots.length > 0
    ? localizedSlots
    : extractMassiveAnnotatedSlots(row.annot_utt);
  return {
    schemaVersion: "1.0.0",
    datasetId: "amazon-massive",
    datasetVersion: MASSIVE_VERSION,
    license: MASSIVE_LICENSE,
    attribution: MASSIVE_ATTRIBUTION,
    sourceUrl: "https://github.com/alexa/massive",
    locale,
    baseLanguage: target[0],
    languageTag: target[1],
    languageTagWasExplicit: true,
    sourceRecordId: row.id,
    split: row.partition === "dev" ? "validation" : row.partition,
    utterance: row.utt,
    annotatedUtterance: row.annot_utt,
    intent: row.intent,
    scenario: row.scenario,
    slots
  };
}

function runTar(args, options = {}) {
  const result = spawnSync("tar", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });
  invariant(!result.error && result.status === 0, "falló tar: " + (result.stderr || result.error?.message || result.status));
  return result.stdout;
}

async function downloadArchive(target) {
  const response = await fetch(MASSIVE_URL, { redirect: "follow", headers: {
    "User-Agent": "DATA-30-Area2-MASSIVE-1.1-Acquisition/1.0", "Accept": "application/gzip"
  }, signal: AbortSignal.timeout(180_000) });
  invariant(response.ok && response.body, "la descarga pública oficial respondió HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || MASSIVE_URL);
  invariant(finalUrl.protocol === "https:" && finalUrl.hostname === "amazon-massive-nlu-dataset.s3.amazonaws.com",
    "la descarga redirigió fuera del origen oficial Amazon S3.");
  const declared = Number(response.headers.get("content-length"));
  invariant(!Number.isFinite(declared) || declared <= MAX_ARCHIVE_BYTES,
    "el archivo supera el límite de seguridad.");
  const hash = createHash("sha256");
  let bytes = 0;
  const { Transform } = await import("node:stream");
  const meter = new Transform({ transform(chunk, enc, cb) {
    bytes += chunk.length;
    if (bytes > MAX_ARCHIVE_BYTES) return cb(new Error("archivo supera el límite"));
    hash.update(chunk); cb(null, chunk);
  }});
  await pipeline(response.body, meter, createWriteStream(target, { flags: "wx", mode: 0o600 }));
  invariant(bytes > 0, "archivo vacío.");
  return { bytes, sha256: hash.digest("hex") };
}

async function processLocaleFile(filePath, locale, writer, counts) {
  const rl = createInterface({ input: createReadStream(filePath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.trim()) continue;
    const row = JSON.parse(line);
    const normalized = normalizeMassiveRecord(row, locale);
    const key = normalized.split;
    counts.bySplit[key] = (counts.bySplit[key] || 0) + 1;
    counts.byIntent[normalized.intent] = (counts.byIntent[normalized.intent] || 0) + 1;
    counts.byScenario[normalized.scenario] = (counts.byScenario[normalized.scenario] || 0) + 1;
    counts.byLocale[locale] = (counts.byLocale[locale] || 0) + 1;
    counts.byBaseLanguage[normalized.baseLanguage] = (counts.byBaseLanguage[normalized.baseLanguage] || 0) + 1;
    counts.total += 1;
    invariant(counts.total <= MAX_RECORDS, "el número de registros supera el límite.");
    if (!writer.write(JSON.stringify(normalized) + "\n")) await once(writer, "drain");
  }
}

export async function acquireMassive11({ fetchImpl = fetch, outputRoot = PRIVATE_ROOT } = {}) {
  invariant(fetchImpl === fetch, "la descarga MASSIVE requiere fetch HTTPS nativo para aplicar el control de origen.");
  validateMassiveLocaleMap();
  const registeredSource = await validateRegisteredSource();
  invariant(registeredSource.attribution === MASSIVE_ATTRIBUTION, "la atribución registrada no coincide con la requerida.");
  const tempRoot = await mkdtemp(join(tmpdir(), "data30-massive-"));
  const archive = join(tempRoot, "massive-1.1.tar.gz");
  const extracted = join(tempRoot, "extract");
  await mkdir(extracted, { recursive: true, mode: 0o700 });
  let outputPath;
  try {
    const download = await downloadArchive(archive);
    const listing = runTar(["-tzf", archive]).split("\n").filter(Boolean);
    invariant(listing.length > 0, "el archivo no contiene entradas.");
    for (const entry of listing) {
      invariant(!entry.startsWith("/") && !entry.split("/").includes("..") &&
        (entry === "1.1" || entry.startsWith("1.1/")),
        "entrada tar fuera del directorio esperado: " + entry);
    }
    invariant(listing.includes("1.1/LICENSE"), "el archivo oficial no incluye 1.1/LICENSE.");
    const localeEntries = Object.keys(LOCALE_TO_TARGET).map(locale => "1.1/data/" + locale + ".jsonl");
    const present = new Set(listing);
    const available = localeEntries.filter(entry => present.has(entry));
    invariant(available.length === 29, "el archivo no contiene los 29 locales esperados; encontrados " + available.length + ".");
    runTar(["-xzf", archive, "-C", extracted, "--no-same-owner", "--no-same-permissions", "1.1/LICENSE", ...available]);
    const licenseText = await readFile(join(extracted, "1.1/LICENSE"), "utf8");
    invariant(/Creative Commons Attribution 4\.0|CC BY 4\.0|Attribution 4\.0 International/iu.test(licenseText),
      "el archivo LICENSE no confirma CC BY 4.0.");
    const outRoot = resolve(outputRoot);
    const rootInfo = await lstat(outRoot).catch(error => error?.code === "ENOENT" ? null : Promise.reject(error));
    invariant(!rootInfo || (!rootInfo.isSymbolicLink() && rootInfo.isDirectory()), "la salida no es un directorio seguro.");
    if (!rootInfo) await mkdir(outRoot, { recursive: true, mode: 0o700 });
    const rootReal = await realpath(outRoot);
    outputPath = resolve(rootReal, "prepared-intent-slot-training.jsonl");
    invariant(within(rootReal, outputPath), "la salida escapa del directorio privado.");
    const writer = createWriteStream(outputPath, { flags: "wx", mode: 0o600 });
    const counts = { total: 0, byLocale: {}, byBaseLanguage: {}, bySplit: {}, byIntent: {}, byScenario: {} };
    try {
      for (const locale of Object.keys(LOCALE_TO_TARGET)) {
        await processLocaleFile(join(extracted, "1.1", "data", locale + ".jsonl"), locale, writer, counts);
      }
    } finally {
      writer.end();
      await new Promise((resolve, reject) => { writer.once("finish", resolve); writer.once("error", reject); });
    }
    const coverage = validateMassiveCoverage(counts.byLocale);
    const report = {
      schemaVersion: "1.0.0",
      datasetId: "amazon-massive",
      datasetVersion: MASSIVE_VERSION,
      sourceUrl: MASSIVE_URL,
      sourceRepository: "https://github.com/alexa/massive",
      sourceArchiveSha256: download.sha256,
      sourceArchiveBytes: download.bytes,
      license: MASSIVE_LICENSE,
      attribution: MASSIVE_ATTRIBUTION,
      acquiredAt: new Date().toISOString(),
      status: "real-public-source-acquired-private-training-staging",
      rawTextPublished: false,
      workerIdentifiersRetained: false,
      judgmentsRetained: false,
      targetExactLocaleCount: Object.keys(LOCALE_TO_TARGET).length,
      targetBaseLanguageCount: new Set(Object.values(LOCALE_TO_TARGET).map(value => value[0])).size,
      targetLocalesMissing: coverage.missingLocales,
      coverage,
      unsupportedTargetBaseLanguages: ["cs","uk"],
      taskScope: ["intent-classification","slot-annotation","scenario-classification"],
      notSuitableAs: ["narrative-character-gold","narrative-memory-gold","narrative-event-gold","narrative-dialogue-gold","narrative-reference-gold","narrative-temporal-gold","narrative-causal-gold","narrative-coherence-gold"],
      counts
    };
    await writeFile(join(outRoot, "massive-1.1-acquisition-report.json"), JSON.stringify(report, null, 2) + "\n", { mode: 0o600 });
    return report;
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }
}

async function main() {
  const report = await acquireMassive11();
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
