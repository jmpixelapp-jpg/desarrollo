import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve, relative, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";

const AREA_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DRAFT_ROOT = resolve(AREA_ROOT, "data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0");
const DATA_PATH = resolve(DRAFT_ROOT, "samples.jsonl");
const REGISTRY_PATH = resolve(DRAFT_ROOT, "registry.json");
const SEEDS_PATH = resolve(AREA_ROOT, "data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl");
const EXPECTED_VARIANTS = 67;
const EXPECTED_SAMPLES = 402;
const KINDS = [
  "simple-script-run",
  "combining-mark-sequence",
  "script-specific-unit",
  "punctuation-whitespace-probe",
  "emoji-extended-grapheme-probe",
  "mixed-script-probe"
];
const FIELDS = [
  "schemaVersion", "sampleId", "languageCode", "languageTag", "variantTag", "sampleKind",
  "text", "candidateClusters", "candidateBoundariesUtf16", "offsetUnit", "clusterCount",
  "authorship", "sourcePolicy", "reviewStatus", "goldStatus",
  "empiricalCorpusStatus", "reviewNoteEs"
].sort();

function fail(message) {
  throw new Error("[grapheme-segmentation-drafts] " + message);
}
function inside(root, candidate) {
  const rel = relative(root, candidate);
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel);
}
function validUtf16(value) {
  for (let i = 0; i < value.length; i++) {
    const unit = value.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const low = value.charCodeAt(i + 1);
      if (!(low >= 0xdc00 && low <= 0xdfff)) return false;
      i++;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return false;
  }
  return true;
}
function parseJson(line, label) {
  try { return JSON.parse(line); }
  catch (error) { fail(label + " JSON inválido: " + String(error)); }
}
function boundariesFor(clusters) {
  const result = [0];
  let offset = 0;
  for (const cluster of clusters) {
    offset += cluster.length;
    result.push(offset);
  }
  return result;
}

export function validateGraphemeSegmentationDraftText(source, expectedSeeds, registry) {
  assert.equal(typeof source, "string");
  assert.ok(Array.isArray(expectedSeeds));
  assert.ok(registry && typeof registry === "object");
  const expectedTags = expectedSeeds.map((row) => row.languageTag);
  assert.equal(expectedTags.length, EXPECTED_VARIANTS);
  assert.equal(new Set(expectedTags).size, EXPECTED_VARIANTS);

  if (registry.schemaVersion !== "0.1.0" ||
      registry.registryId !== "own-grapheme-segmentation-regional-drafts-v0.1.0-67") {
    fail("schemaVersion o registryId incorrectos.");
  }
  if (registry.status !== "unregistered-draft" ||
      registry.candidateFamily !== "grapheme-segmentation" ||
      registry.packageIntegration !== false ||
      registry.goldStatus !== "not-gold" ||
      registry.goldContribution !== 0 ||
      registry.empiricalCorpusContribution !== 0 ||
      registry.gData30Effect !== "none") {
    fail("El lote debe permanecer borrador, sin integración ni aporte gold/empírico.");
  }
  if (registry.authorship !== "assistant-authored-original-draft" ||
      registry.sourcePolicy !== "no-third-party-dataset-used" ||
      registry.reviewStatus !== "pending-native-speaker-review") {
    fail("Procedencia o revisión general incorrectas.");
  }
  if (registry.languageCount !== 30 ||
      registry.variantCount !== EXPECTED_VARIANTS ||
      registry.samplesPerVariant !== 6 ||
      registry.totalSamples !== EXPECTED_SAMPLES ||
      registry.offsetUnit !== "utf16-code-unit" ||
      JSON.stringify(registry.sampleKinds) !== JSON.stringify(KINDS)) {
    fail("Contadores, offsetUnit o clases de muestra incorrectos.");
  }
  if (!Array.isArray(registry.variants) ||
      registry.variants.length !== EXPECTED_VARIANTS ||
      JSON.stringify(registry.variants.map((x) => x.variantTag)) !== JSON.stringify(expectedTags)) {
    fail("El índice no coincide exactamente con las 67 variantes objetivo.");
  }

  const lines = source.split(String.fromCharCode(10));
  if (lines[lines.length - 1] !== "") fail("JSONL debe terminar en salto de línea.");
  lines.pop();
  if (lines.length !== EXPECTED_SAMPLES || lines.some((line) => line.length === 0)) {
    fail("Se requieren exactamente 402 filas JSONL no vacías.");
  }
  const rows = lines.map((line, index) => parseJson(line, "fila " + (index + 1)));
  const ids = new Set();
  const rowsByTag = new Map(expectedTags.map((tag) => [tag, []]));
  const linesByTag = new Map(expectedTags.map((tag) => [tag, []]));

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    if (!row || typeof row !== "object" || Array.isArray(row)) fail("Cada línea debe ser un objeto.");
    if (JSON.stringify(Object.keys(row).sort()) !== JSON.stringify(FIELDS)) {
      fail("Campos inesperados o faltantes en " + String(row.sampleId));
    }
    if (row.schemaVersion !== "0.1.0" ||
        !expectedTags.includes(row.variantTag) ||
        row.languageTag !== row.variantTag ||
        typeof row.languageCode !== "string") {
      fail("Identidad/variante inválida en la fila " + (index + 1) + ".");
    }
    const seed = expectedSeeds.find((x) => x.languageTag === row.variantTag);
    if (!seed || seed.languageCode !== row.languageCode) fail("Idioma base no coincide con el inventario.");
    if (!KINDS.includes(row.sampleKind)) fail("sampleKind inesperado en " + row.sampleId + ".");
    const kindIndex = KINDS.indexOf(row.sampleKind) + 1;
    const expectedId = row.variantTag + "-grapheme-" + String(kindIndex).padStart(3, "0");
    if (row.sampleId !== expectedId || ids.has(row.sampleId)) fail("sampleId inválido o duplicado.");
    if (typeof row.text !== "string" || !row.text || row.text !== row.text.trim() || !validUtf16(row.text)) {
      fail("Texto vacío, con bordes o UTF-16 inválido en " + row.sampleId + ".");
    }
    if (!Array.isArray(row.candidateClusters) ||
        row.candidateClusters.length === 0 ||
        row.candidateClusters.some((x) => typeof x !== "string" || !x || !validUtf16(x))) {
      fail("candidateClusters inválido en " + row.sampleId + ".");
    }
    if (row.candidateClusters.join("") !== row.text) fail("Los clusters no reconstruyen el texto en " + row.sampleId + ".");
    const expectedBoundaries = boundariesFor(row.candidateClusters);
    if (!Array.isArray(row.candidateBoundariesUtf16) ||
        JSON.stringify(row.candidateBoundariesUtf16) !== JSON.stringify(expectedBoundaries) ||
        row.candidateBoundariesUtf16[0] !== 0 ||
        row.candidateBoundariesUtf16.at(-1) !== row.text.length) {
      fail("Offsets UTF-16 no coinciden con los clusters en " + row.sampleId + ".");
    }
    if (row.offsetUnit !== "utf16-code-unit" ||
        row.clusterCount !== row.candidateClusters.length) {
      fail("Unidad/contador de clusters incorrecto en " + row.sampleId + ".");
    }
    if (row.authorship !== "assistant-authored-original-draft" ||
        row.sourcePolicy !== "no-third-party-dataset-used" ||
        row.reviewStatus !== "pending-native-speaker-review" ||
        row.goldStatus !== "not-gold" ||
        row.empiricalCorpusStatus !== "not-empirical-corpus" ||
        typeof row.reviewNoteEs !== "string" ||
        row.reviewNoteEs !== row.reviewNoteEs.trim() ||
        !row.reviewNoteEs) {
      fail("Procedencia/revisión incorrecta en " + row.sampleId + ".");
    }
    ids.add(row.sampleId);
    rowsByTag.get(row.variantTag).push(row);
    linesByTag.get(row.variantTag).push(lines[index]);
  }

  const variants = [];
  for (let index = 0; index < expectedTags.length; index++) {
    const tag = expectedTags[index];
    const descriptor = registry.variants[index];
    const group = rowsByTag.get(tag);
    if (group.length !== 6 || descriptor.sampleCount !== 6) fail(tag + ": requiere seis muestras.");
    if (JSON.stringify(group.map((x) => x.sampleKind)) !== JSON.stringify(KINDS)) {
      fail(tag + ": faltan clases o están fuera de orden.");
    }
    if (descriptor.languageTag !== group[0].languageCode ||
        JSON.stringify(descriptor.scriptCodes) !== JSON.stringify(expectedSeeds[index].scriptCodes) ||
        descriptor.direction !== expectedSeeds[index].direction) {
      fail(tag + ": metadatos de variante no coinciden con el inventario.");
    }
    const subset = linesByTag.get(tag).join("\n") + "\n";
    const byteLength = Buffer.byteLength(subset, "utf8");
    const digest = createHash("sha256").update(subset).digest("hex");
    if (byteLength !== descriptor.byteLength || digest !== descriptor.sha256) {
      fail(tag + ": longitud/hash de subgrupo no coinciden.");
    }
    if (descriptor.reviewStatus !== "pending-native-speaker-review" || descriptor.goldStatus !== "not-gold") {
      fail(tag + ": estado de revisión/gold incorrecto.");
    }
    variants.push({ variantTag: tag, sampleCount: group.length, byteLength, sha256: digest });
  }
  return { rows, variants, byteLength: Buffer.byteLength(source, "utf8") };
}

export async function verifyGraphemeSegmentationDrafts({ areaRoot = AREA_ROOT } = {}) {
  const root = resolve(areaRoot);
  const draftRoot = resolve(root, "data/own-language-packs/drafts/grapheme-segmentation-regional-67-v0.1.0");
  const dataPath = resolve(draftRoot, "samples.jsonl");
  const registryPath = resolve(draftRoot, "registry.json");
  const seedsPath = resolve(root, "data/own-language-packs/drafts/own-regional-variant-seeds-67-v0.1.0.jsonl");
  if (!inside(root, draftRoot) || !inside(draftRoot, dataPath) || !inside(draftRoot, registryPath)) {
    fail("Una ruta sale de Área 1 o del directorio de borradores.");
  }
  const registryBytes = await readFile(registryPath);
  const registry = parseJson(registryBytes.toString("utf8"), "registry.json");
  const dataBytes = await readFile(dataPath);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(dataBytes);
  const seedsSource = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(seedsPath));
  const expectedSeeds = seedsSource.trimEnd().split("\n").map((line, index) => parseJson(line, "seed " + index));
  const result = validateGraphemeSegmentationDraftText(source, expectedSeeds, registry);
  const digest = createHash("sha256").update(dataBytes).digest("hex");
  if (dataBytes.byteLength !== registry.dataFileByteLength || digest !== registry.dataFileSha256) {
    fail("byteLength/SHA-256 del archivo global no coincide.");
  }
  return {
    status: "DRAFT_INTEGRITY_VERIFIED",
    languageCount: new Set(result.rows.map((x) => x.languageCode)).size,
    variantCount: result.variants.length,
    sampleCount: result.rows.length,
    samplesPerVariant: 6,
    sampleKinds: KINDS,
    byteLength: dataBytes.byteLength,
    sha256: digest,
    goldContribution: 0,
    empiricalCorpusContribution: 0,
    packageIntegration: false,
    readyOfflinePackageCount: 0,
    gData30: "BLOCKED"
  };
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  verifyGraphemeSegmentationDrafts()
    .then((result) => process.stdout.write(JSON.stringify(result, null, 2) + "\n"))
    .catch((error) => {
      process.stderr.write((error instanceof Error ? error.message : String(error)) + "\n");
      process.exitCode = 1;
    });
}
