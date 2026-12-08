#!/usr/bin/env node
/**
 * DATA-30 -> COMPRENSION-30 neural-feed exporter.
 * Validates annotations, exact 30/97 tags, provenance, rights layers and
 * work-level split isolation before exporting the existing engine contract.
 * It never creates labels or upgrades weak/AI annotations to gold.
 */
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, mkdir, readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createInterface } from "node:readline";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA_ROOT = resolve(HERE, "..");
const PRIVATE_ROOT = resolve(AREA_ROOT, ".private-training-corpus");
const DEFAULT_CATALOG = resolve(AREA_ROOT, "../3/src/multilingual-corpus-target-variants.ts");
export const FEED_SCHEMA = "data30-neural-feed-example/v1";
export const MAX_FEED_EXAMPLES = 25000;
export const MAX_TOTAL_TEXT_UNITS = 8_000_000;
export const NARRATIVE_TASKS = Object.freeze([
  "character", "memory", "event", "dialogue", "reference", "temporal", "causal", "coherence"
]);
const RIGHTS_LAYERS = new Set([
  "text", "underlying-work", "edition", "translation", "transcription",
  "dataset", "compilation", "metadata", "annotation"
]);
const ATTRIBUTION_LICENSES = new Set([
  "CC-BY-3.0", "CC-BY-4.0", "CC-BY-SA-3.0", "CC-BY-SA-4.0"
]);
const dateOnly = /^\d{4}-\d{2}-\d{2}$/u;
const sha256 = value => createHash("sha256").update(value).digest("hex");
const fail = message => { throw new TypeError("DATA-30 neural feed: " + message); };
const isHttps = value => typeof value === "string" && /^https:\/\//u.test(value);
const canonical = value => typeof value === "string" && value.length > 0 && value.trim() === value;
const within = (root, path) => {
  const rel = relative(root, path);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
};
const normalizedLicense = value => String(value ?? "").trim().toUpperCase().replace(/[\s_]+/gu, "-");
const licenseAllowsTraining = value => {
  const normalized = normalizedLicense(value);
  const tokens = normalized.split(/[-_\s]+/u);
  return normalized.length > 0 && !["UNKNOWN", "UNVERIFIED", "PROBLEM"].includes(normalized) &&
    !tokens.includes("NC") && !tokens.includes("ND") &&
    !tokens.includes("NONCOMMERCIAL") && !tokens.includes("NODERIVATIVES");
};

export function parseVariantCatalog(source) {
  if (typeof source !== "string" || !source.includes("TARGET_CORPUS_VARIANT_TAGS_BY_LANGUAGE")) {
    fail("no se pudo leer el catálogo oficial 30/97.");
  }
  const result = {};
  const pattern = /^\s{2}([a-z]{2,3}): Object\.freeze\((\[[^\]]*\])\),?$/gmu;
  for (const match of source.matchAll(pattern)) {
    let tags;
    try { tags = JSON.parse(match[2]); } catch { fail("el catálogo contiene una lista de tags no válida."); }
    if (!Array.isArray(tags) || !tags.every(canonical) || !tags.includes(match[1]) ||
        new Set(tags).size !== tags.length) fail("tags duplicados o base ausente en " + match[1] + ".");
    result[match[1]] = tags;
  }
  const tagCount = Object.values(result).reduce((sum, tags) => sum + tags.length, 0);
  if (Object.keys(result).length !== 30 || tagCount !== 97) {
    fail("el catálogo fuente no coincide con 30 idiomas y 97 tags (obtenidos " +
      Object.keys(result).length + "/" + tagCount + ").");
  }
  return Object.freeze(Object.fromEntries(Object.entries(result).map(([language, tags]) =>
    [language, Object.freeze([...tags])])));
}

function validatePermissions(permissions, label) {
  if (!permissions || permissions.download !== true || permissions.storage !== true ||
      permissions.processing !== true || permissions.training !== true ||
      permissions.evaluation !== true || permissions.commercialUse !== true ||
      typeof permissions.redistribution !== "boolean") {
    fail(label + ": permisos de descarga, almacenamiento, procesamiento, entrenamiento, evaluación, uso comercial o redistribución incompletos.");
  }
}

function validateExternalRights(example, annotation) {
  const manifest = example.rightsManifest;
  const provenance = example.provenance;
  const providerKey = String(manifest?.provider ?? "").toLowerCase().replace(/[^a-z0-9]/gu, "");
  const sourceKey = String(provenance.sourceId ?? "").toLowerCase().replace(/[^a-z0-9]/gu, "");
  if (["commonvoice", "mozilla", "storysparkqa"].some(name => providerKey.includes(name) || sourceKey.includes(name))) {
    fail("la fuente está excluida del consumidor neuronal actual: " + example.id + ".");
  }
  if (provenance.rightsVerified !== true || !isHttps(provenance.rightsEvidenceUrl) ||
      !licenseAllowsTraining(provenance.licenseId) || !isHttps(annotation.rightsEvidenceUrl)) {
    fail("derechos externos o derechos de anotación no verificados para " + example.id + ".");
  }
  if (provenance.jurisdiction !== undefined && provenance.jurisdiction !== manifest?.jurisdiction) {
    fail("la jurisdicción de provenance no coincide con el manifiesto para " + example.id + ".");
  }
  if (!manifest || !canonical(manifest.provider) || !canonical(manifest.title) ||
      !canonical(manifest.authorOrRightsholder) || !isHttps(manifest.sourceUrl) ||
      manifest.release !== provenance.release || !Number.isFinite(Date.parse(manifest.retrievedAt)) ||
      !/^[0-9a-f]{64}$/u.test(manifest.checksumSha256 ?? "") ||
      manifest.textLicenseId !== provenance.licenseId || !licenseAllowsTraining(manifest.textLicenseId) ||
      !licenseAllowsTraining(manifest.annotationLicenseId) || !canonical(manifest.jurisdiction) ||
      !canonical(manifest.retention) || !canonical(manifest.accessControl) ||
      typeof manifest.attributionRequired !== "boolean") {
    fail("manifiesto externo incompleto o incompatible para " + example.id + ".");
  }
  if (manifest.attributionRequired && !canonical(manifest.attributionText)) {
    fail("falta atribución obligatoria para " + example.id + ".");
  }
  validatePermissions(manifest.permissions, "manifiesto " + example.id);
  const privacy = manifest.privacyReview;
  if (privacy?.status !== "approved" || !canonical(privacy.reviewerReference) ||
      !dateOnly.test(privacy.reviewedAt ?? "") || !isHttps(privacy.evidenceUrl) ||
      !canonical(privacy.method)) fail("revisión de privacidad incompleta para " + example.id + ".");
  if (!Array.isArray(manifest.rightsLayers) || manifest.rightsLayers.length < 3) {
    fail("faltan capas independientes de derechos para " + example.id + ".");
  }
  const layers = manifest.rightsLayers;
  for (const layer of layers) {
    if (!layer || !RIGHTS_LAYERS.has(layer.layer) || !licenseAllowsTraining(layer.licenseId) ||
        !isHttps(layer.evidenceUrl)) fail("capa de derechos inválida para " + example.id + ".");
    validatePermissions(layer.permissions, "capa " + layer.layer + " de " + example.id);
    const attributionRequiredByLicense = ATTRIBUTION_LICENSES.has(normalizedLicense(layer.licenseId));
    if (typeof layer.attributionRequired !== "boolean" ||
        (layer.attributionRequired && !canonical(layer.attributionText)) ||
        (attributionRequiredByLicense && (!layer.attributionRequired || !canonical(layer.attributionText)))) {
      fail("atribución de capa incompleta para " + example.id + ".");
    }
    if (/^CC-BY-SA(?:-|$)/u.test(normalizedLicense(layer.licenseId)) && layer.shareAlikeRequired !== true) {
      fail("la capa " + layer.layer + " no conserva ShareAlike para " + example.id + ".");
    }
    const review = layer.rightsReview;
    const platform = layer.platformVerification;
    const ownership = layer.ownershipAttestation;
    const reviewOk = review?.status === "approved" && canonical(review.reviewerReference) &&
      dateOnly.test(review.reviewedAt ?? "") && canonical(review.method) &&
      review.jurisdiction === manifest.jurisdiction && isHttps(review.evidenceUrl);
    const platformOk = platform?.status === "exact-match" &&
      platform.method === "mediawiki-rest-page-license-metadata" &&
      Number.isSafeInteger(platform.pageId) && platform.pageId > 0 &&
      Number.isSafeInteger(platform.revisionId) && platform.revisionId > 0 &&
      platform.licenseId === layer.licenseId && isHttps(platform.evidenceUrl);
    const ownershipOk = ownership?.status === "project-owned" &&
      ownership.project === "COMPRENSION-30" && canonical(ownership.method) &&
      canonical(ownership.version) && isHttps(ownership.evidenceUrl);
    const evidenceOk = layer.layer === "underlying-work" ? reviewOk :
      layer.layer === "annotation" && normalizedLicense(layer.licenseId) === "PROJECT-OWNED-INTERNAL"
        ? reviewOk || ownershipOk : reviewOk || platformOk;
    if (!evidenceOk) fail("evidencia independiente de derechos ausente en capa " + layer.layer + " para " + example.id + ".");
  }
  const exactlyOne = layer => layers.filter(item => item.layer === layer).length === 1;
  if (!exactlyOne("text") || !exactlyOne("annotation") || !exactlyOne("underlying-work") ||
      layers.filter(item => ["edition", "translation", "transcription"].includes(item.layer)).length < 1 ||
      layers.find(item => item.layer === "text")?.licenseId !== manifest.textLicenseId ||
      layers.find(item => item.layer === "annotation")?.licenseId !== manifest.annotationLicenseId) {
    fail("capas text/annotation/underlying-work/edition no concuerdan para " + example.id + ".");
  }
  if (/wikisource/iu.test(manifest.provider) && !layers.some(item => item.layer === "transcription")) {
    fail("Wikisource requiere una capa de transcripción independiente para " + example.id + ".");
  }
  if (layers.some(item => item.attributionRequired) !== manifest.attributionRequired) {
    fail("la atribución del manifiesto no coincide con las capas para " + example.id + ".");
  }
  if (annotation.licenseId !== manifest.annotationLicenseId) {
    fail("la licencia de anotación no coincide con el manifiesto para " + example.id + ".");
  }
  if (example.variant !== example.language) {
    const review = example.variantReview;
    if (review?.status !== "approved" || !canonical(review.reviewerReference) ||
        !dateOnly.test(review.reviewedAt ?? "") || !canonical(review.method) || !isHttps(review.evidenceUrl)) {
      fail("la variante regional no tiene revisión exacta por obra: " + example.id + ".");
    }
  }
  if (!example.continuity || example.continuity.continuityId !== provenance.workId ||
      !Number.isSafeInteger(example.continuity.sequenceIndex) || example.continuity.sequenceIndex < 0 ||
      (example.continuity.sequenceOffset !== undefined &&
        (!Number.isSafeInteger(example.continuity.sequenceOffset) || example.continuity.sequenceOffset < 0))) {
    fail("la continuidad de obra/segmento es obligatoria para corpus externo: " + example.id + ".");
  }
}

function validateOne(row, index, catalog) {
  if (!row || row.schemaVersion !== FEED_SCHEMA || !row.example || !row.annotation) {
    fail("envoltura o schemaVersion inválido en registro " + (index + 1) + ".");
  }
  const example = row.example;
  const annotation = row.annotation;
  for (const [value, name] of [
    [example.id, "id"], [example.text, "text"], [example.label, "label"],
    [example.language, "language"], [example.variant, "variant"],
    [example.provenance?.sourceId, "sourceId"], [example.provenance?.workId, "workId"],
    [example.provenance?.release, "release"], [example.provenance?.licenseId, "licenseId"]
  ]) if (!canonical(value)) fail(name + " vacío/no canónico en registro " + (index + 1) + ".");
  if (example.text.length > 16384) fail("texto supera 16.384 unidades UTF-16 en " + example.id + ".");
  if (!NARRATIVE_TASKS.includes(example.task) || annotation.task !== example.task ||
      !canonical(annotation.label) || annotation.label !== example.label) {
    fail("tarea/etiqueta no coinciden con el contrato del motor en " + example.id + ".");
  }
  if (!catalog[example.language] || !catalog[example.language].includes(example.variant)) {
    fail("par idioma-variante fuera del catálogo exacto 30/97 en " + example.id + ".");
  }
  const provenance = example.provenance;
  const purposeBySplit = { train: "training", calibration: "calibration", test: "evaluation" };
  if (!["external-corpus", "project-original", "synthetic-test"].includes(provenance.origin) ||
      !Object.hasOwn(purposeBySplit, provenance.split) ||
      provenance.purpose !== purposeBySplit[provenance.split] ||
      typeof provenance.rightsVerified !== "boolean") {
    fail("origen, finalidad o partición incompatibles en " + example.id + ".");
  }
  if (provenance.origin === "synthetic-test" && provenance.split !== "test") {
    fail("los ejemplos sintéticos de prueba no pueden entrar en train/calibration: " + example.id + ".");
  }
  if (provenance.origin !== "external-corpus" && row.rightsManifest) {
    fail("un manifiesto externo no puede atribuirse a un origen interno en " + example.id + ".");
  }
  if (!["source-annotation", "assistant-ai-weak", "project-original-weak", "rule-based-weak"].includes(annotation.status) ||
      !canonical(annotation.method) || !canonical(annotation.reviewerReference) ||
      !dateOnly.test(annotation.reviewedAt ?? "") ||
      !Number.isFinite(annotation.confidence) || annotation.confidence < 0 || annotation.confidence > 1 ||
      !canonical(annotation.licenseId)) {
    fail("procedencia de anotación incompleta/no auditable en " + example.id + ".");
  }
  if (annotation.status === "assistant-ai-weak" && annotation.reviewerReference !== "assistant-ai") {
    fail("una anotación IA debe identificarse como assistant-ai, no como revisión humana, en " + example.id + ".");
  }
  if (annotation.status === "rule-based-weak" && annotation.reviewerReference !== "DATA-30-rule-engine") {
    fail("una anotación por reglas debe identificarse como DATA-30-rule-engine, no como revisión humana, en " + example.id + ".");
  }
  if (!Array.isArray(annotation.evidence) || annotation.evidence.length === 0 || annotation.evidence.length > 8) {
    fail("cada etiqueta necesita entre 1 y 8 evidencias explícitas en " + example.id + ".");
  }
  for (const evidence of annotation.evidence) {
    if (!Number.isSafeInteger(evidence.start) || !Number.isSafeInteger(evidence.end) ||
        evidence.start < 0 || evidence.end <= evidence.start || evidence.end > example.text.length ||
        typeof evidence.excerpt !== "string" || evidence.excerpt !== example.text.slice(evidence.start, evidence.end)) {
      fail("offset/evidencia no coincide exactamente con el texto UTF-16 en " + example.id + ".");
    }
  }
  if (example.continuity !== undefined &&
      (example.continuity.continuityId !== provenance.workId ||
       !Number.isSafeInteger(example.continuity.sequenceIndex) || example.continuity.sequenceIndex < 0 ||
       (example.continuity.sequenceOffset !== undefined &&
        (!Number.isSafeInteger(example.continuity.sequenceOffset) || example.continuity.sequenceOffset < 0)))) {
    fail("continuidad debe identificar la obra y usar índices no negativos en " + example.id + ".");
  }
  if (provenance.origin === "external-corpus") validateExternalRights({ ...example, rightsManifest: row.rightsManifest, variantReview: row.variantReview }, annotation);
  if (provenance.origin === "project-original" && !provenance.rightsVerified) {
    fail("los originales del proyecto necesitan derechos declarados y verificables en " + example.id + ".");
  }
  const annotationProvenance = {
    status: annotation.status === "source-annotation" ? "source-annotation" : "weak",
    method: annotation.method,
    licenseId: annotation.licenseId,
    rightsVerified: provenance.origin === "external-corpus" ? true : provenance.rightsVerified,
    ...(isHttps(annotation.rightsEvidenceUrl) ? { rightsEvidenceUrl: annotation.rightsEvidenceUrl } : {}),
    reviewerReference: annotation.reviewerReference,
    reviewedAt: annotation.reviewedAt
  };
  return {
    ...example,
    annotationProvenance,
    ...(provenance.origin === "external-corpus" ? {
      rightsManifest: row.rightsManifest,
      ...(row.variantReview ? { variantReview: row.variantReview } : {})
    } : {})
  };
}

export function validateFeedRecords(rows, { variantCatalog } = {}) {
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_FEED_EXAMPLES) {
    fail("el paquete debe contener entre 1 y " + MAX_FEED_EXAMPLES + " registros.");
  }
  if (!variantCatalog || Object.keys(variantCatalog).length !== 30 ||
      Object.values(variantCatalog).reduce((sum, tags) => sum + tags.length, 0) !== 97) {
    fail("se requiere el catálogo exacto 30/97.");
  }
  const ids = new Set();
  const contentKeys = new Set();
  const workSplits = new Map();
  const output = [];
  const counts = {
    total: 0, byOrigin: {}, byTask: {}, byLanguage: {}, byVariant: {},
    byTaskLanguageVariant: {}, bySplit: {}, byAnnotationStatus: {},
    uniqueWorks: 0, externalRightsReviewed: 0, syntheticTestOnly: 0
  };
  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const example = row?.example;
    if (ids.has(example?.id)) fail("ID duplicado: " + example.id + ".");
    const exported = validateOne(row, index, variantCatalog);
    ids.add(exported.id);
    const provenance = exported.provenance;
    const workKey = provenance.sourceId + "\u0000" + provenance.workId;
    const priorSplit = workSplits.get(workKey);
    if (priorSplit && priorSplit !== provenance.split) {
      fail("fuga entre train/calibration/test: la misma obra aparece en " + priorSplit + " y " + provenance.split + " (" + provenance.workId + ").");
    }
    workSplits.set(workKey, provenance.split);
    const contentKey = sha256(JSON.stringify([
      provenance.sourceId, provenance.workId, exported.task, exported.language,
      exported.variant, exported.text, exported.label,
      row.annotation.evidence.map(item => [item.start, item.end, item.excerpt])
    ]));
    if (contentKeys.has(contentKey)) fail("ejemplo duplicado por contenido/evidencia: " + exported.id + ".");
    contentKeys.add(contentKey);
    output.push(exported);
    counts.total += 1;
    for (const [key, value] of [
      ["byOrigin", provenance.origin], ["byTask", exported.task],
      ["byLanguage", exported.language], ["byVariant", exported.variant],
      ["bySplit", provenance.split], ["byAnnotationStatus", row.annotation.status]
    ]) counts[key][value] = (counts[key][value] ?? 0) + 1;
    const composite = JSON.stringify([exported.task, exported.language, exported.variant]);
    counts.byTaskLanguageVariant[composite] = (counts.byTaskLanguageVariant[composite] ?? 0) + 1;
    if (provenance.origin === "external-corpus") counts.externalRightsReviewed += 1;
    if (provenance.origin === "synthetic-test") counts.syntheticTestOnly += 1;
  }
  counts.uniqueWorks = workSplits.size;
  return Object.freeze({ examples: Object.freeze(output), counts: Object.freeze(counts) });
}

async function hashFile(path) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest("hex");
}

export async function readJsonl(path) {
  const rows = [];
  let totalTextUnits = 0;
  const rl = createInterface({ input: createReadStream(path, { encoding: "utf8" }), crlfDelay: Infinity });
  let lineNumber = 0;
  for await (const line of rl) {
    lineNumber += 1;
    if (!line.trim()) continue;
    let row;
    try { row = JSON.parse(line); }
    catch { fail("JSON inválido en línea " + lineNumber + "."); }
    totalTextUnits += typeof row?.example?.text === "string" ? row.example.text.length : 0;
    if (totalTextUnits > MAX_TOTAL_TEXT_UNITS) {
      fail("el paquete supera el límite de " + MAX_TOTAL_TEXT_UNITS + " unidades UTF-16.");
    }
    rows.push(row);
    if (rows.length > MAX_FEED_EXAMPLES) {
      fail("el límite de " + MAX_FEED_EXAMPLES + " registros fue superado.");
    }
  }
  return rows;
}

export async function exportNeuralTrainingFeed({ inputPath, outputDirectory, catalogPath = DEFAULT_CATALOG }) {
  const input = resolve(inputPath);
  const output = resolve(outputDirectory);
  if (!within(PRIVATE_ROOT, output)) {
    fail("el destino debe permanecer dentro de 2/.private-training-corpus/ para no publicar texto privado.");
  }
  await mkdir(PRIVATE_ROOT, { recursive: true });
  const privateRootInfo = await lstat(PRIVATE_ROOT);
  if (privateRootInfo.isSymbolicLink() || !privateRootInfo.isDirectory()) {
    fail("el workspace privado debe ser un directorio real, no un symlink.");
  }
  const privateRootReal = await realpath(PRIVATE_ROOT);
  await mkdir(output, { recursive: true });
  const outputInfo = await lstat(output);
  const outputReal = await realpath(output);
  if (outputInfo.isSymbolicLink() || !outputInfo.isDirectory() || !within(privateRootReal, outputReal)) {
    fail("el destino debe ser un directorio real dentro del workspace privado.");
  }
  const catalogSource = await readFile(catalogPath, "utf8");
  const variantCatalog = parseVariantCatalog(catalogSource);
  const rows = await readJsonl(input);
  const validated = validateFeedRecords(rows, { variantCatalog });
  await mkdir(output, { recursive: true });
  const outputJsonl = validated.examples.map(example => JSON.stringify(example)).join("\n") + "\n";
  const manifest = {
    schemaVersion: "data30-neural-feed-manifest/v1",
    generatedAt: new Date().toISOString(),
    inputSha256: await hashFile(input),
    variantCatalogSha256: sha256(catalogSource),
    exampleFileSha256: sha256(outputJsonl),
    engineContract: "3/src/narrative-neural-engine.ts::NarrativeNeuralExample",
    sequenceEngineContract: "3/src/narrative-neural-sequence-engine.ts::NarrativeNeuralExample",
    counts: validated.counts,
    limitations: [
      "This export validates supervision metadata; it does not create or verify semantic labels.",
      "assistant-ai-weak annotations are weak labels, not human-reviewed labels or gold.",
      "Source annotations retain their publisher provenance and are not automatically gold.",
      "Synthetic-test examples are restricted to the test split and never counted as external human data.",
      "Exact language/variant tags do not prove native-speaker quality or linguistic competence."
    ]
  };
  const dataPath = resolve(output, "narrative-neural-examples.jsonl");
  const manifestPath = resolve(output, "narrative-neural-feed-manifest.json");
  const dataTmp = dataPath + ".tmp";
  const manifestTmp = manifestPath + ".tmp";
  try {
    await writeFile(dataTmp, outputJsonl, { encoding: "utf8", flag: "w" });
    await writeFile(manifestTmp, JSON.stringify(manifest, null, 2) + "\n", { encoding: "utf8", flag: "w" });
    await rename(dataTmp, dataPath);
    await rename(manifestTmp, manifestPath);
  } catch (error) {
    await Promise.all([rm(dataTmp, { force: true }), rm(manifestTmp, { force: true })]);
    throw error;
  }
  return { dataPath, manifestPath, manifest };
}

async function main(argv) {
  const args = new Map();
  for (let index = 2; index < argv.length; index += 1) {
    const key = argv[index];
    if (!key.startsWith("--") || !argv[index + 1]) fail("argumento CLI inválido cerca de " + key + ".");
    args.set(key.slice(2), argv[++index]);
  }
  if (!args.has("input")) {
    process.stderr.write("Uso: node scripts/export-neural-training-feed.mjs --input <annotated.jsonl> [--output 2/.private-training-corpus/neural-feed] [--catalog <variant-catalog.ts>]\n");
    process.exitCode = 2;
    return;
  }
  const output = await exportNeuralTrainingFeed({
    inputPath: args.get("input"),
    outputDirectory: args.get("output") ?? resolve(PRIVATE_ROOT, "neural-feed"),
    ...(args.has("catalog") ? { catalogPath: args.get("catalog") } : {})
  });
  process.stdout.write(JSON.stringify({
    status: "validated-private-neural-feed-exported",
    dataPath: output.dataPath,
    manifestPath: output.manifestPath,
    counts: output.manifest.counts,
    inputSha256: output.manifest.inputSha256,
    exampleFileSha256: output.manifest.exampleFileSha256
  }, null, 2) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv);
}
