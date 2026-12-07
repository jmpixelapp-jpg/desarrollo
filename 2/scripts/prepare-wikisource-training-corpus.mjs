#!/usr/bin/env node
/**
 * DATA-148 — adquisición auxiliar de obras Wikisource con licencia por obra.
 *
 * La salida queda en .private-training-corpus; nunca entra en DATA-30 propio.
 * Un manifiesto humano debe declarar y referenciar la revisión de derechos por
 * obra y jurisdicción. El programa conserva esa atestación, pero no verifica
 * identidad, competencia jurídica ni exactitud de la licencia declarada.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXTERNAL_SOURCE_REGISTRY_PATH = resolve(HERE, "../data/external-training-sources/registry.json");
export const DEFAULT_PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
export const WIKISOURCE_DATASET_ID = "wikimedia-wikisource";
export const WIKISOURCE_DATASET_URL = "https://wikisource.org/wiki/Main_Page";
export const WIKISOURCE_EXTRACTOR_VERSION = "0.3.0";
const WIKISOURCE_USER_AGENT = "MotorLiterario-DATA-148/0.3.0 (Wikisource source acquisition)";
const MAX_MANIFEST_BYTES = 4 * 1024 * 1024;
const MAX_METADATA_BYTES = 1024 * 1024;
const MAX_HTML_BYTES = 32 * 1024 * 1024;
const MAX_PAGES = 2_000;
const MAX_TEXT_CODE_POINTS = 2_000_000;
const ALLOWED_WORK_LICENSES = new Set(["public-domain", "cc0-1.0"]);
const ALLOWED_TRANSCRIPTION_LICENSES = new Set([
  "cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"
]);
const NAMED_ENTITIES = Object.freeze({
  amp: "&", apos: "'", gt: ">", lt: "<", quot: '"', nbsp: " ",
  ndash: "–", mdash: "—", hellip: "…", lsquo: "‘", rsquo: "’",
  ldquo: "“", rdquo: "”", copy: "©", reg: "®", trade: "™",
  bull: "•", middot: "·", laquo: "«", raquo: "»"
});

function fail(message) {
  throw new Error("DATA-148 Wikisource: " + message);
}

export function validateWikisourceSourceAuthorization(registry) {
  const source = Array.isArray(registry?.sources)
    ? registry.sources.find(item => item?.datasetId === WIKISOURCE_DATASET_ID)
    : null;
  const requiredPhrases = [
    "exact Wikisource edition declared per page and mapped to the target base language",
    "per-work license evidence URL",
    "human rights review by jurisdiction",
    "reviewer reference and review date",
    "MediaWiki page ID, revision ID and transcription-license ID pinned in the reviewed manifest and matched against API metadata before HTML retrieval",
    "source URL and SHA-256 of extracted text",
    "transcription license reported by the MediaWiki page API",
    "one exact 30/97 target languageTag for every prepared page",
    "for regional tags, a separate per-work human native-language variant review with reviewer reference, method, date and HTTPS evidence"
  ];
  if (registry?.schemaVersion !== "1.0.0" ||
      registry?.registryId !== "AREA2-EXTERNAL-TRAINING-SOURCES" ||
      registry?.purpose !== "training-only-not-product-corpus" ||
      !source ||
      source.datasetUrl !== WIKISOURCE_DATASET_URL ||
      source.status !== "approved-with-per-work-license-review" ||
      source.rightsReviewPolicy !== "per-work-and-jurisdiction-not-site-wide" ||
      !Array.isArray(source.defaultAllowedLicenses) ||
      !["public-domain", "cc0-1.0"].every(item=>source.defaultAllowedLicenses.includes(item)) ||
      !Array.isArray(source.requires) ||
      requiredPhrases.some(item=>!source.requires.includes(item)) ||
      source.data30InventoryEffect !== "none" ||
      source.productRuntimeIntake !== false ||
      typeof source.use !== "string" ||
      !source.use.includes("never DATA-30 owned corpus")) {
    throw new Error("Wikisource has no valid source-specific license authorization in external-training-sources/registry.json.");
  }
  return Object.freeze({
    datasetId:WIKISOURCE_DATASET_ID,
    status:source.status,
    rightsReviewPolicy:source.rightsReviewPolicy,
    allowedWorkLicenses:Object.freeze([...source.defaultAllowedLicenses]),
    data30InventoryEffect:"none",
    productRuntimeIntake:false
  });
}

async function loadWikisourceSourceAuthorization() {
  const registryPath=EXTERNAL_SOURCE_REGISTRY_PATH;
  const info=await lstat(registryPath);
  if(info.isSymbolicLink()||!info.isFile()||info.size<=0||info.size>MAX_MANIFEST_BYTES) {
    throw new Error("DATA-148 Wikisource: el registro externo debe ser un archivo regular de hasta 4 MiB.");
  }
  let registry;
  try{
    registry=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await readFile(registryPath)));
  }catch{
    throw new Error("DATA-148 Wikisource: external-training-sources/registry.json no es JSON UTF-8 válido.");
  }
  return validateWikisourceSourceAuthorization(registry);
}
function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
function within(root, candidate) {
  const value = relative(root, candidate);
  return value === "" || (value !== ".." && !value.startsWith(".." + sep) && !isAbsolute(value));
}
function safeId(value) {
  return typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/u.test(value);
}
function isHttps(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function sha256(value) {
  return createHash("sha256").update(value, "utf8").digest("hex");
}
function isWellFormedUnicode(value) {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 0xd800 && code <= 0xdbff) {
      if (index + 1 >= value.length) return false;
      const next = value.charCodeAt(index + 1);
      if (next < 0xdc00 || next > 0xdfff) return false;
      index += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) return false;
  }
  return true;
}
function validIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
function validateRightsReview(review, index) {
  if (!isPlainRecord(review) || review.status !== "approved" ||
      typeof review.jurisdiction !== "string" || !review.jurisdiction.trim() ||
      !safeId(review.reviewerReference) || !validIsoDate(review.reviewedAt) ||
      !isHttps(review.evidenceUrl) || typeof review.evidenceReference !== "string" ||
      !review.evidenceReference.trim()) {
    fail("la obra " + index + " carece de revisión humana de derechos por jurisdicción, fecha y evidencia HTTPS.");
  }
}
const SOURCE_EDITION_BASE_ALIASES = Object.freeze({ nb: "no", nn: "no" });

function validateVariantReview(review, languageTag, index) {
  if (!isPlainRecord(review) || review.status !== "approved" ||
      review.languageTag !== languageTag ||
      review.method !== "human-native-language-review" ||
      !safeId(review.reviewerReference) || !validIsoDate(review.reviewedAt) ||
      !isHttps(review.evidenceUrl) || typeof review.evidenceReference !== "string" ||
      !review.evidenceReference.trim()) {
    fail("la entrada " + index + " requiere una atestación humana independiente para el tag regional exacto, con revisor, método, fecha y evidencia HTTPS.");
  }
  return {
    status: "approved",
    languageTag,
    method: "human-native-language-review",
    reviewerReference: review.reviewerReference,
    reviewedAt: review.reviewedAt,
    evidenceUrl: review.evidenceUrl,
    evidenceReference: review.evidenceReference.trim(),
    assurance: "operator-attested-not-authenticated"
  };
}

function validateNarrativeTrainingSpec(value, index, page, sourceEdition) {
  if (value === undefined || value === null) return null;
  if (!isPlainRecord(value)) fail("narrativeTraining de la entrada " + index + " debe ser un objeto plano.");
  const { workId, split, sequenceIndex, sequenceOffset, genre, rightsManifest } = value;
  if (typeof workId !== "string" || !workId.trim() || workId.length > 256 ||
      !["train", "calibration", "test"].includes(split) ||
      !Number.isSafeInteger(sequenceIndex) || sequenceIndex < 0 ||
      (sequenceOffset !== undefined && (!Number.isSafeInteger(sequenceOffset) || sequenceOffset < 0)) ||
      typeof genre !== "string" || !genre.trim() || genre.length > 128 ||
      !isPlainRecord(rightsManifest) || !Array.isArray(rightsManifest.rightsLayers)) {
    fail("narrativeTraining de la entrada " + index + " requiere workId, split, secuencia, género y derechos por capa.");
  }
  const manifest = rightsManifest;
  const requiredPermissions = ["download", "storage", "processing", "training", "evaluation", "commercialUse"];
  const validPermissions = permissions => isPlainRecord(permissions) &&
    requiredPermissions.every(key => permissions[key] === true) &&
    typeof permissions.redistribution === "boolean";
  const layers = manifest.rightsLayers;
  if (layers.some(layer => !isPlainRecord(layer) || layer.layer === "annotation" ||
      typeof layer.licenseId !== "string" || !layer.licenseId.trim() ||
      ["NC", "ND", "NONCOMMERCIAL", "NODERIVATIVES"].some(token =>
        layer.licenseId.toUpperCase().split(/[-_\\s]+/u).includes(token)) ||
      !isHttps(layer.evidenceUrl) || !isPlainRecord(layer.rightsReview) ||
      layer.rightsReview.status !== "approved" ||
      typeof layer.rightsReview.reviewerReference !== "string" || !layer.rightsReview.reviewerReference.trim() ||
      typeof layer.rightsReview.reviewedAt !== "string" || !layer.rightsReview.reviewedAt.trim() ||
      typeof layer.rightsReview.method !== "string" || !layer.rightsReview.method.trim() ||
      layer.rightsReview.jurisdiction !== manifest.jurisdiction ||
      !isHttps(layer.rightsReview.evidenceUrl) || !validPermissions(layer.permissions) ||
      typeof layer.attributionRequired !== "boolean" ||
      (layer.attributionRequired && (typeof layer.attributionText !== "string" || !layer.attributionText.trim())))) {
    fail("Cada capa de derechos de narrativeTraining debe tener revisión humana y permisos comerciales completos.");
  }
  const one = name => layers.filter(layer => layer.layer === name);
  const textLayers = one("text"), workLayers = one("underlying-work"), transcriptionLayers = one("transcription");
  if (textLayers.length !== 1 || workLayers.length !== 1 || transcriptionLayers.length !== 1 ||
      textLayers[0].licenseId !== page.workLicense ||
      workLayers[0].licenseId !== page.workLicense ||
      transcriptionLayers[0].licenseId !== page.expectedTranscriptionLicenseId ||
      workLayers[0].rightsReview.reviewerReference !== page.rightsReview.reviewerReference ||
      workLayers[0].rightsReview.reviewedAt !== page.rightsReview.reviewedAt ||
      workLayers[0].rightsReview.jurisdiction !== page.rightsReview.jurisdiction ||
      workLayers[0].rightsReview.evidenceUrl !== page.rightsReview.evidenceUrl) {
    fail("Las capas text/underlying-work/transcription deben coincidir con las licencias y la revisión de esta obra Wikisource.");
  }
  const expectedUrl = sourcePageUrl(sourceEdition, page.pageTitle);
  if (manifest.provider !== "Wikimedia Wikisource" ||
      manifest.title !== page.title || manifest.authorOrRightsholder !== page.creator ||
      manifest.sourceUrl !== expectedUrl || manifest.textLicenseId !== page.workLicense ||
      manifest.jurisdiction !== page.rightsReview.jurisdiction ||
      !validPermissions(manifest.permissions) ||
      !isPlainRecord(manifest.privacyReview) || manifest.privacyReview.status !== "approved" ||
      typeof manifest.privacyReview.reviewerReference !== "string" || !manifest.privacyReview.reviewerReference.trim() ||
      typeof manifest.privacyReview.reviewedAt !== "string" || !manifest.privacyReview.reviewedAt.trim() ||
      !isHttps(manifest.privacyReview.evidenceUrl) ||
      typeof manifest.privacyReview.method !== "string" || !manifest.privacyReview.method.trim() ||
      typeof manifest.retention !== "string" || !manifest.retention.trim() ||
      typeof manifest.accessControl !== "string" || !manifest.accessControl.trim() ||
      typeof manifest.attributionRequired !== "boolean") {
    fail("rightsManifest de narrativeTraining no coincide con la obra Wikisource o carece de revisión de privacidad/permisos.");
  }
  const requiresAttribution = layers.some(layer => layer.attributionRequired);
  if (requiresAttribution && (!manifest.attributionRequired ||
      typeof manifest.attributionText !== "string" || !manifest.attributionText.trim())) {
    fail("Las licencias con atribución obligatoria requieren attributionText completo en el manifiesto.");
  }
  if (page.workLicense === "public-domain" && !/\\bBrazil\\b|\\bBR\\b/iu.test(manifest.jurisdiction)) {
    fail("El dominio público de la obra debe estar verificado para la jurisdicción brasileña antes del entrenamiento.");
  }
  return Object.freeze({
    workId: workId.trim(), split, sequenceIndex,
    ...(sequenceOffset === undefined ? {} : { sequenceOffset }),
    genre: genre.trim(),
    rightsManifest: Object.freeze({ ...manifest, rightsLayers: Object.freeze([...layers]) })
  });
}

function validatePageSpec(page, index, catalog) {
  if (!isPlainRecord(page)) fail("la entrada " + index + " no es un objeto plano.");
  const { baseLanguage, languageTag, pageTitle, title, creator, workLicense,
    workLicenseEvidenceUrl, rightsReview, expectedPageId, expectedRevisionId,
    expectedTranscriptionLicenseId } = page;
  if (typeof baseLanguage !== "string" || !catalog.packages.has(baseLanguage) ||
      typeof languageTag !== "string" ||
      !catalog.packages.get(baseLanguage).targetVariantTags.includes(languageTag)) {
    fail("la entrada " + index + " debe declarar uno de los 97 tags exactos del catálogo.");
  }
  const sourceEdition = page.sourceEdition ?? (languageTag === baseLanguage ? baseLanguage : null);
  if (typeof sourceEdition !== "string" ||
      !/^[a-z][a-z0-9-]{0,24}$/u.test(sourceEdition) ||
      sourceEdition.startsWith("-") || sourceEdition.endsWith("-")) {
    fail("la entrada " + index + " debe declarar sourceEdition explícito para el tag; no se infiere una edición regional.");
  }
  const editionPrimary = sourceEdition.split("-")[0];
  const editionBase = SOURCE_EDITION_BASE_ALIASES[editionPrimary] ?? editionPrimary;
  if (editionBase !== baseLanguage) {
    fail("sourceEdition de la entrada " + index + " no pertenece al idioma base declarado.");
  }
  const regionalTag = languageTag !== baseLanguage;
  if (regionalTag && !Object.hasOwn(page, "sourceEdition")) {
    fail("la entrada " + index + " de variante regional debe declarar explícitamente sourceEdition.");
  }
  const variantReview = regionalTag
    ? validateVariantReview(page.variantReview, languageTag, index)
    : null;
  if (typeof pageTitle !== "string" || !pageTitle.trim() || pageTitle.length > 512 ||
      /[\u0000-\u001f\u007f]/u.test(pageTitle) ||
      typeof title !== "string" || !title.trim() || title.length > 1_000 ||
      typeof creator !== "string" || !creator.trim() || creator.length > 1_000) {
    fail("la entrada " + index + " debe incluir título de página, obra y creador válidos.");
  }
  if (!ALLOWED_WORK_LICENSES.has(workLicense) || !isHttps(workLicenseEvidenceUrl)) {
    fail("la entrada " + index + " debe declarar una licencia admitida y evidencia HTTPS específica de la obra.");
  }
  validateRightsReview(rightsReview, index);
  const narrativeTraining = validateNarrativeTrainingSpec(page.narrativeTraining, index, page, sourceEdition);
  if (!Number.isSafeInteger(expectedPageId) || expectedPageId < 1) {
    fail("la entrada " + index + " debe fijar el expectedPageId exacto revisado.");
  }
  if (!Number.isSafeInteger(expectedRevisionId) || expectedRevisionId < 1) {
    fail("la entrada " + index + " debe fijar el expectedRevisionId exacto revisado.");
  }
  if (!ALLOWED_TRANSCRIPTION_LICENSES.has(expectedTranscriptionLicenseId)) {
    fail("la entrada " + index + " debe fijar una expectedTranscriptionLicenseId compatible y revisada.");
  }
  return {
    baseLanguage, languageTag, sourceEdition, variantReview, pageTitle,
    title: title.trim(), creator: creator.trim(), workLicense, workLicenseEvidenceUrl,
    expectedPageId, expectedRevisionId, expectedTranscriptionLicenseId, narrativeTraining,
    rightsReview: {
      status: "approved",
      jurisdiction: rightsReview.jurisdiction.trim(),
      reviewerReference: rightsReview.reviewerReference,
      reviewedAt: rightsReview.reviewedAt,
      evidenceUrl: rightsReview.evidenceUrl,
      evidenceReference: rightsReview.evidenceReference.trim()
    }
  };
}

export function decodeHtmlEntities(value) {
  return String(value).replace(/&(#(?:x[0-9a-f]+|[0-9]+)|[a-z][a-z0-9]+);/giu, (match, entity) => {
    if (entity[0] === "#") {
      const hex = entity[1]?.toLowerCase() === "x";
      const codePoint = Number.parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      if (!Number.isInteger(codePoint) || codePoint < 0 || codePoint > 0x10ffff ||
          (codePoint >= 0xd800 && codePoint <= 0xdfff)) return "\uFFFD";
      return String.fromCodePoint(codePoint);
    }
    return Object.hasOwn(NAMED_ENTITIES, entity) ? NAMED_ENTITIES[entity] : match;
  });
}

export function extractWikisourceText(html) {
  if (typeof html !== "string") throw new TypeError("El HTML debe ser texto.");
  let value = html
    .replace(/<!--[\s\S]*?-->/gu, " ")
    .replace(/<(script|style|noscript|svg|math|template)\b[^>]*>[\s\S]*?<\/\1\s*>/giu, " ")
    .replace(/<(nav|footer|header|aside)\b[^>]*>[\s\S]*?<\/\1\s*>/giu, " ")
    .replace(/<(div|span|ol|ul)\b[^>]*class\s*=\s*["'][^"']*(?:mw-editsection|references|reflist|toc|navbox|catlinks|metadata|noprint)[^"']*["'][^>]*>[\s\S]*?<\/\1\s*>/giu, " ")
    .replace(/<br\b[^>]*\/?>/giu, "\n")
    .replace(/<\/(?:p|div|section|article|li|h[1-6]|tr|blockquote|pre|hr)\s*>/giu, "\n")
    .replace(/<\/(?:td|th)\s*>/giu, " \t")
    .replace(/<[^>]*>/gu, " ");
  value = decodeHtmlEntities(value).replace(/\r\n?/gu, "\n").replace(/[\t\f\v ]+/gu, " ");
  const lines = value.split("\n").map(line => line.trim()).filter(Boolean);
  const text = lines.join("\n\n").replace(/\n{3,}/gu, "\n\n").trim();
  if (!text || !isWellFormedUnicode(text)) fail("el HTML no produjo texto Unicode utilizable.");
  if (Array.from(text).length > MAX_TEXT_CODE_POINTS) fail("el texto extraído supera el límite de puntos de código.");
  return text;
}

function assertResponseOrigin(response, expectedOrigin, label) {
  if (!response || response.ok !== true) fail(label + " no respondió satisfactoriamente.");
  if (typeof response.url === "string" && response.url) {
    let actual;
    try { actual = new URL(response.url); } catch { fail(label + " devolvió URL inválida."); }
    if (actual.origin !== expectedOrigin) fail(label + " redirigió fuera de la edición Wikisource declarada.");
  }
}
async function readResponseText(response, maxBytes, label) {
  const declared = Number(response.headers?.get?.("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) fail(label + " supera el límite de bytes.");
  const text = await response.text();
  if (Buffer.byteLength(text, "utf8") > maxBytes) fail(label + " supera el límite de bytes.");
  return text;
}
function apiUrl(languageTag, pageTitle, representation) {
  const host = languageTag + ".wikisource.org";
  return new URL("/w/rest.php/v1/page/" + encodeURIComponent(pageTitle) + "/" + representation, "https://" + host).toString();
}
function sourcePageUrl(languageTag, pageTitle) {
  const encoded = encodeURIComponent(pageTitle.replace(/ /gu, "_"));
  return "https://" + languageTag + ".wikisource.org/wiki/" + encoded;
}
function revisionHtmlUrl(languageTag, revisionId) {
  const host = languageTag + ".wikisource.org";
  return new URL("/w/rest.php/v1/revision/" + encodeURIComponent(String(revisionId)) + "/html", "https://" + host).toString();
}
function platformLicenseInfo(metadataLicense) {
  if (!isPlainRecord(metadataLicense) || typeof metadataLicense.title !== "string" ||
      !metadataLicense.title.trim() || typeof metadataLicense.url !== "string") return null;
  let url;
  try { url = new URL(metadataLicense.url, "https://creativecommons.org"); } catch { return null; }
  if (url.protocol !== "https:" || url.hostname !== "creativecommons.org") return null;
  const path = url.pathname.replace(/\/+$/u, "");
  const licenses = new Map([
    ["/licenses/by-sa/4.0", "cc-by-sa-4.0"],
    ["/licenses/by-sa/3.0", "cc-by-sa-3.0"],
    ["/licenses/by/4.0", "cc-by-4.0"],
    ["/licenses/by/3.0", "cc-by-3.0"],
    ["/publicdomain/zero/1.0", "cc0-1.0"]
  ]);
  const id = licenses.get(path);
  return id ? { id, url: url.origin + url.pathname } : null;
}

function validatePageMetadata(metadata, spec, index) {
  const license = platformLicenseInfo(metadata?.license);
  if (!isPlainRecord(metadata) || !Number.isSafeInteger(metadata.id) || metadata.id <= 0 ||
      typeof metadata.title !== "string" || !metadata.title.trim() ||
      !isPlainRecord(metadata.latest) || !Number.isSafeInteger(metadata.latest.id) ||
      metadata.latest.id <= 0 || typeof metadata.latest.timestamp !== "string" ||
      !Number.isFinite(Date.parse(metadata.latest.timestamp)) ||
      typeof metadata.content_model !== "string" || !license) {
    fail("la API no entregó pageId/revisionId/timestamp y licencia de transcripción admitida para la entrada " + index + ".");
  }
  return {
    pageId: metadata.id,
    revisionId: metadata.latest.id,
    revisionTimestamp: metadata.latest.timestamp,
    contentModel: metadata.content_model,
    platformLicenseTitle: metadata.license.title,
    platformLicenseUrl: license.url,
    platformLicenseId: license.id,
    canonicalTitle: metadata.title
  };
}

export async function prepareWikisourceTrainingCorpus({
  manifestPath,
  datasetVersion,
  outputRoot = DEFAULT_PRIVATE_ROOT,
  catalog,
  fetchImpl = globalThis.fetch,
  minCodePoints = 120,
  delayMs = 1_000,
  maxPages = MAX_PAGES
} = {}) {
  const sourceAuthorization = await loadWikisourceSourceAuthorization();
  if (!catalog || !Array.isArray(catalog.targets) || !(catalog.packages instanceof Map)) {
    throw new TypeError("Se requiere el catálogo vigente 30/97.");
  }
  if (typeof fetchImpl !== "function") {
    throw new TypeError("fetchImpl debe ser una función HTTPS compatible.");
  }
  if (typeof datasetVersion !== "string" || !safeId(datasetVersion)) {
    throw new TypeError("datasetVersion debe ser un identificador seguro y explícito.");
  }
  if (!Number.isSafeInteger(minCodePoints) || minCodePoints < 1 ||
      !Number.isSafeInteger(delayMs) || delayMs < 0 || delayMs > 60_000 ||
      !Number.isSafeInteger(maxPages) || maxPages < 1 || maxPages > MAX_PAGES) {
    throw new RangeError("Parámetros de límites o espera no válidos.");
  }
  const manifestInfo = await lstat(manifestPath);
  if (manifestInfo.isSymbolicLink() || !manifestInfo.isFile() ||
      manifestInfo.size <= 0 || manifestInfo.size > MAX_MANIFEST_BYTES) {
    fail("el manifiesto debe ser un archivo regular de hasta 4 MiB.");
  }
  let manifest;
  try { manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(manifestPath))); }
  catch { fail("el manifiesto no es JSON UTF-8 válido."); }
  if (!isPlainRecord(manifest) || manifest.schemaVersion !== "1.0.0" ||
      manifest.datasetId !== WIKISOURCE_DATASET_ID || !Array.isArray(manifest.pages) ||
      manifest.pages.length === 0 || manifest.pages.length > maxPages) {
    fail("el manifiesto debe declarar schemaVersion 1.0.0, datasetId wikimedia-wikisource y páginas acotadas.");
  }
  const specs = manifest.pages.map((page, index) => validatePageSpec(page, index + 1, catalog));
  const ids = new Set();
  for (const spec of specs) {
    const key = spec.languageTag + "\u0000" + spec.pageTitle;
    if (ids.has(key)) fail("hay páginas duplicadas para el mismo tag.");
    ids.add(key);
  }

  const accepted = [];
  const hashesByLanguage = new Set();
  const pageRevisionKeys = new Set();
  for (let index = 0; index < specs.length; index += 1) {
    const spec = specs[index];
    const origin = "https://" + spec.sourceEdition + ".wikisource.org";
    const metadataResponse = await fetchImpl(apiUrl(spec.sourceEdition, spec.pageTitle, "bare"), {
      method: "GET",
      headers: { accept: "application/json", "user-agent": WIKISOURCE_USER_AGENT },
      redirect: "error",
      signal: AbortSignal.timeout(30_000)
    });
    assertResponseOrigin(metadataResponse, origin, "metadatos Wikisource");
    const metadataText = await readResponseText(metadataResponse, MAX_METADATA_BYTES, "metadatos Wikisource");
    let metadata;
    try { metadata = JSON.parse(metadataText); } catch { fail("la API devolvió metadatos JSON inválidos."); }
    const pageMeta = validatePageMetadata(metadata, spec, index + 1);
    if (pageMeta.pageId !== spec.expectedPageId) {
      fail("el pageId observado no coincide con expectedPageId de la revisión de derechos aprobada en la entrada " + (index + 1) + ".");
    }
    if (pageMeta.revisionId !== spec.expectedRevisionId) {
      fail("el revisionId observado no coincide con expectedRevisionId de la revisión de derechos aprobada en la entrada " + (index + 1) + ".");
    }
    if (pageMeta.platformLicenseId !== spec.expectedTranscriptionLicenseId) {
      fail("la licencia de transcripción observada no coincide con expectedTranscriptionLicenseId revisada en la entrada " + (index + 1) + ".");
    }
    const pageRevisionKey = spec.sourceEdition + ":" + pageMeta.pageId + ":" + pageMeta.revisionId;
    if (pageRevisionKeys.has(pageRevisionKey)) fail("la misma página/revisión aparece más de una vez en el manifiesto.");
    pageRevisionKeys.add(pageRevisionKey);

    const htmlResponse = await fetchImpl(revisionHtmlUrl(spec.sourceEdition, pageMeta.revisionId), {
      method: "GET",
      headers: { accept: "text/html", "user-agent": WIKISOURCE_USER_AGENT },
      redirect: "error",
      signal: AbortSignal.timeout(30_000)
    });
    assertResponseOrigin(htmlResponse, origin, "HTML Wikisource");
    const htmlContentType = htmlResponse.headers?.get?.("content-type") ?? "";
    if (!/^text\/html(?:\s*;|$)|^application\/xhtml\+xml(?:\s*;|$)/iu.test(htmlContentType)) {
      fail("la API no devolvió una representación HTML en la entrada " + (index + 1) + ".");
    }
    const html = await readResponseText(htmlResponse, MAX_HTML_BYTES, "HTML Wikisource");
    const text = extractWikisourceText(html);
    const codePoints = Array.from(text).length;
    if (codePoints < minCodePoints) fail("la página " + (index + 1) + " no alcanza el mínimo de texto útil.");

    const textSha256 = sha256(text);
    const retrievedAt = new Date().toISOString();
    const languageTextKey = spec.baseLanguage + ":" + textSha256;
    if (hashesByLanguage.has(languageTextKey)) fail("hay texto duplicado dentro del mismo idioma/tag.");
    hashesByLanguage.add(languageTextKey);

    const sourceRecordId = "ws-" + spec.sourceEdition + "-" + pageMeta.pageId + "-" + pageMeta.revisionId;
    const transcriptionLicense = pageMeta.platformLicenseId;
    const attributionRequired = ["cc-by-sa-3.0", "cc-by-sa-4.0", "cc-by-3.0", "cc-by-4.0"].includes(transcriptionLicense);
    accepted.push({
      schemaVersion: "1.0.0",
      documentId: WIKISOURCE_DATASET_ID + "-" + datasetVersion + "-" + sourceRecordId,
      datasetId: WIKISOURCE_DATASET_ID,
      datasetVersion,
      baseLanguage: spec.baseLanguage,
      languageTag: spec.languageTag,
      languageTagWasExplicit: true,
      sourceLanguageCode: spec.baseLanguage,
      sourceDateModified: pageMeta.revisionTimestamp,
      textType: "document",
      collection: "wikisource-page-html-extract",
      title: spec.title,
      creator: spec.creator,
      sourceRecordId,
      sourceUrl: sourcePageUrl(spec.sourceEdition, spec.pageTitle),
      license: transcriptionLicense,
      attributionRequired,
      attribution: attributionRequired ? {
        creator: spec.creator, title: spec.title,
        sourceUrl: sourcePageUrl(spec.sourceEdition, spec.pageTitle),
        license: transcriptionLicense
      } : null,
      textSha256,
      speakerMetadataIncluded: false,
      audioIncluded: false,
      text,
      wikisource: {
        pageId: pageMeta.pageId,
        revisionId: pageMeta.revisionId,
        revisionTimestamp: pageMeta.revisionTimestamp,
        canonicalTitle: pageMeta.canonicalTitle,
        contentModel: pageMeta.contentModel,
        platformLicenseTitle: pageMeta.platformLicenseTitle,
        platformLicenseUrl: pageMeta.platformLicenseUrl,
        workLicense: spec.workLicense,
        workLicenseEvidenceUrl: spec.workLicenseEvidenceUrl,
        transcriptionLicense,
        transcriptionLicenseEvidence: "mediawiki-rest-page-license-metadata",
        rightsReview: spec.rightsReview,
        retrievedAt,
        narrativeTraining: spec.narrativeTraining,
        reviewedSourcePin: {
          expectedPageId: spec.expectedPageId,
          expectedRevisionId: spec.expectedRevisionId,
          expectedTranscriptionLicenseId: spec.expectedTranscriptionLicenseId,
          status: "exact-match"
        },
        sourceEdition: spec.sourceEdition,
        variantReview: spec.variantReview,
        variantReviewAssurance: spec.variantReview ? "operator-attested-not-authenticated" : "not-applicable-base-tag",
        extractionMethod: "mediawiki-rest-html-to-plain-text",
        extractorVersion: WIKISOURCE_EXTRACTOR_VERSION,
        codePointCount: codePoints
      }
    });
    if (delayMs > 0 && index < specs.length - 1) {
      await new Promise(resolveDelay => setTimeout(resolveDelay, delayMs));
    }
  }

  const privateRoot = resolve(outputRoot);
  const rootInfo = await lstat(privateRoot).catch(error => {
    if (error?.code === "ENOENT") return null;
    throw error;
  });
  if (rootInfo?.isSymbolicLink() || (rootInfo && !rootInfo.isDirectory())) {
    fail("la raíz de salida privada no es un directorio real.");
  }
  if (!rootInfo) await mkdir(privateRoot, { recursive: true, mode: 0o700 });
  const rootReal = await realpath(privateRoot);
  const targetDirectory = resolve(rootReal, WIKISOURCE_DATASET_ID, datasetVersion);
  const targetFile = resolve(targetDirectory, "prepared-training.jsonl");
  if (!within(rootReal, targetFile)) fail("la salida intenta escapar del workspace privado.");
  const relativeDirectory = relative(rootReal, targetDirectory);
  let currentDirectory = rootReal;
  for (const segment of relativeDirectory.split(sep)) {
    if (!segment || segment === "." || segment === "..") fail("la ruta privada contiene un segmento no seguro.");
    currentDirectory = resolve(currentDirectory, segment);
    let directoryInfo;
    try { directoryInfo = await lstat(currentDirectory); }
    catch (error) {
      if (error?.code !== "ENOENT") throw error;
      await mkdir(currentDirectory, { mode: 0o700 });
      directoryInfo = await lstat(currentDirectory);
    }
    if (directoryInfo.isSymbolicLink() || !directoryInfo.isDirectory()) fail("la carpeta de destino contiene una ruta no segura.");
  }
  const payload = accepted.map(record => JSON.stringify(record)).join("\n") + "\n";
  await writeFile(targetFile, payload, { encoding: "utf8", flag: "wx", mode: 0o600 });

  const byLanguage = Object.fromEntries([...catalog.packages.keys()].map(language => [language, 0]));
  const byTargetTag = Object.fromEntries(catalog.targets.map(target => [target.languageTag, 0]));
  for (const record of accepted) {
    byLanguage[record.baseLanguage] += 1;
    byTargetTag[record.languageTag] += 1;
  }
  const representedLanguages = new Set(Object.entries(byLanguage).filter(([, count]) => count > 0).map(([language]) => language));
  const missingBaseLanguages = [...catalog.packages.keys()].filter(language => !representedLanguages.has(language));
  const representedTargetTags = Object.entries(byTargetTag).filter(([, count]) => count > 0).map(([tag]) => tag);
  const missingTargetTags = catalog.targets.map(target => target.languageTag).filter(tag => byTargetTag[tag] === 0);
  const regionalVariantPageCount = accepted.filter(record => record.languageTag !== record.baseLanguage).length;
  return {
    status: "prepared-external-candidates-not-independent-rights-certification",
    datasetId: WIKISOURCE_DATASET_ID,
    datasetVersion,
    sourceAuthorization,
    pagesPrepared: accepted.length,
    languageCount: representedLanguages.size,
    targetBaseLanguageCount: catalog.packages.size,
    completeBaseLanguageCoverage: missingBaseLanguages.length === 0,
    missingBaseLanguages,
    regionalVariantCoverage: "not-claimed",
    byLanguage,
    byTargetTag,
    regionalVariantCoverage: {
      status: "exact-tag-per-work-human-attestation",
      targetTagCount: catalog.targets.length,
      representedTargetTagCount: representedTargetTags.length,
      representedTargetTags: representedTargetTags.sort(),
      missingTargetTags: missingTargetTags.sort(),
      regionalVariantPageCount,
      completeTargetTagCoverage: missingTargetTags.length === 0
    },
    licenseCounts: accepted.reduce((counts, record) => {
      counts[record.license] = (counts[record.license] ?? 0) + 1;
      return counts;
    }, {}),
    output: relative(rootReal, targetFile).split(sep).join("/"),
    privacy: { sourceTextIncluded: false, individualDocumentIdsIncluded: false, individualHashesIncluded: false },
    gates: { data30InventoryEffect: "none", gData30Effect: "none", gExtract30Effect: "none", comprehension30Enabled: false }
  };
}

function parseArguments(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help") { args.help = true; continue; }
    const value = argv[index + 1];
    if (!value || value.startsWith("--")) fail("falta valor para " + arg + ".");
    if (arg === "--manifest") args.manifestPath = resolve(value);
    else if (arg === "--dataset-version") args.datasetVersion = value;
    else if (arg === "--min-code-points") args.minCodePoints = Number(value);
    else if (arg === "--delay-ms") args.delayMs = Number(value);
    else if (arg === "--max-pages") args.maxPages = Number(value);
    else fail("opción desconocida: " + arg + ".");
    index += 1;
  }
  if (args.help) return args;
  if (!args.manifestPath || !args.datasetVersion) fail("--manifest y --dataset-version son obligatorios.");
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-148 Wikisource — solo entrenamiento externo auxiliar\n" +
      "--manifest ./wikisource-reviewed-pages.json --dataset-version SNAPSHOT [--min-code-points 120] [--delay-ms 1000]\n" +
      "Cada obra exige licencia, revisión humana y pin exacto de pageId, revisionId y licencia de transcripción. No modifica DATA-30.\n"
    );
    return null;
  }
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const result = await prepareWikisourceTrainingCorpus({ ...args, catalog });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
