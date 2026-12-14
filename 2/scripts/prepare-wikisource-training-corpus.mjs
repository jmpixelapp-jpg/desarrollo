#!/usr/bin/env node
/**
 * DATA-148 — adquisición auxiliar de obras Wikisource con licencia por obra.
 *
 * La salida queda en .private-training-corpus; nunca entra en DATA-30 propio.
 * El manifiesto debe declarar y referenciar la revisión de derechos por obra y
 * jurisdicción. Admite revisión asistida por IA con evidencia, sin presentarla
 * como revisión humana independiente ni certificación legal. El programa conserva la atestación, pero no verifica
 * identidad, competencia jurídica ni exactitud de la licencia declarada.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rename, rm, unlink, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const EXTERNAL_SOURCE_REGISTRY_PATH = resolve(HERE, "../data/external-training-sources/registry.json");
export const DEFAULT_PRIVATE_ROOT = resolve(HERE, "../.private-training-corpus");
export const WIKISOURCE_DATASET_ID = "wikimedia-wikisource";
export const WIKISOURCE_DATASET_URL = "https://wikisource.org/wiki/Main_Page";
export const WIKISOURCE_EXTRACTOR_VERSION = "0.3.0";
const WIKISOURCE_USER_AGENT = "MotorLiterario-DATA-148/0.3.1 (https://github.com/jmpixelapp-jpg/desarrollo; Wikisource corpus acquisition; see repository for contact)";
const MAX_MANIFEST_BYTES = 4 * 1024 * 1024;
const MAX_METADATA_BYTES = 1024 * 1024;
const MAX_HTML_BYTES = 32 * 1024 * 1024;
const MAX_CHECKPOINT_RECORD_BYTES = MAX_HTML_BYTES + 4 * 1024 * 1024;
const MAX_RETRY_DELAY_MS = 120_000;
const MAX_PAGES = 2_000;
const MAX_TEXT_CODE_POINTS = 2_000_000;
const ALLOWED_WORK_LICENSES = new Set(["public-domain", "cc0-1.0"]);
const ALLOWED_TRANSCRIPTION_LICENSES = new Set([
  "cc0-1.0", "cc-by-3.0", "cc-by-4.0", "cc-by-sa-3.0", "cc-by-sa-4.0"
]);
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu;
const PHONE_LIKE_PATTERN = /\+?[0-9][0-9 ().-]{8,}[0-9]/gu;

export function sanitizeDirectContactDetails(value) {
  let text = String(value ?? "");
  let emailMatches = 0;
  let phoneLikeMatches = 0;
  text = text.replace(EMAIL_PATTERN, () => {
    emailMatches += 1;
    return " ";
  });
  text = text.replace(PHONE_LIKE_PATTERN, match => {
    if ((match.match(/[0-9]/gu) ?? []).length < 10) return match;
    phoneLikeMatches += 1;
    return " ";
  });
  return {
    text,
    redactions: { emailMatches, phoneLikeMatches, totalMatches: emailMatches + phoneLikeMatches }
  };
}

function normalizeLicenseId(value) {
  return String(value ?? "").trim().toLowerCase().replace(/[\s_]+/gu, "-");
}

export function resolveTranscriptionLicense(pageMeta, spec) {
  const siteDefaultTranscriptionLicenseId = normalizeLicenseId(pageMeta?.platformLicenseId);
  const declaredTranscriptionLicenseId = spec?.declaredTranscriptionLicenseId
    ? normalizeLicenseId(spec.declaredTranscriptionLicenseId)
    : null;
  const expectedTranscriptionLicenseId = normalizeLicenseId(spec?.expectedTranscriptionLicenseId);
  const transcriptionLicense = declaredTranscriptionLicenseId ?? siteDefaultTranscriptionLicenseId;
  if (!ALLOWED_TRANSCRIPTION_LICENSES.has(transcriptionLicense) ||
      transcriptionLicense !== expectedTranscriptionLicenseId) {
    fail("la licencia específica de transcripción no coincide con la evidencia revisada.");
  }
  if (declaredTranscriptionLicenseId && !isHttps(spec.licenseEvidenceUrl)) {
    fail("una licencia declarada por página necesita evidencia HTTPS específica.");
  }
  return {
    transcriptionLicense,
    siteDefaultTranscriptionLicenseId,
    evidenceKind: declaredTranscriptionLicenseId
      ? "page-specific-dc-rights-manually-reviewed"
      : "mediawiki-rest-page-license-metadata",
    evidenceUrl: declaredTranscriptionLicenseId
      ? spec.licenseEvidenceUrl
      : pageMeta.platformLicenseUrl
  };
}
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
    "per-work rights review by jurisdiction with human or assistant-AI evidence review",
    "reviewer reference and review date",
    "MediaWiki page ID, revision ID and transcription-license ID pinned in the reviewed manifest and matched against API metadata before HTML retrieval",
    "source URL and SHA-256 of extracted text",
    "transcription license reported by the MediaWiki page API",
    "one exact 30/97 target languageTag for every prepared page",
    "for regional tags, a separate per-work variant review for the exact target tag with reviewer reference, method, date and HTTPS evidence; assistant-AI review is permitted with explicit non-human assurance"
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

export function resolveWikisourcePrivateOutputRoot(value, repoRoot = resolve(HERE, "../..")) {
  if (value === undefined || value === null || value === "") return DEFAULT_PRIVATE_ROOT;
  if (typeof value !== "string") fail("DATA148_PRIVATE_ROOT debe ser una ruta absoluta.");
  const candidate = resolve(value);
  if (within(resolve(repoRoot), candidate)) {
    fail("DATA148_PRIVATE_ROOT debe quedar fuera del repositorio para evitar persistir textos fuente.");
  }
  return candidate;
}

export async function fetchWikisourceResponse(fetchImpl, url, options, label, {
  maxAttempts = 4,
  retryDelayMs = 2_000,
  maxRedirects = 4,
  maxRetryDelayMs = MAX_RETRY_DELAY_MS,
  timeoutMs = 30_000,
  sleepImpl = ms => new Promise(resolvePromise => setTimeout(resolvePromise, ms)),
  nowMs = () => Date.now()
} = {}) {
  const transientCodes = new Set([
    "ECONNRESET", "ETIMEDOUT", "EAI_AGAIN", "ENOTFOUND",
    "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET", "UND_ERR_HEADERS_TIMEOUT",
    "UND_ERR_ABORTED", "ABORT_ERR", "ECONNABORTED"
  ]);
  const transientStatuses = new Set([408, 429, 500, 502, 503, 504]);
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1 ||
      !Number.isSafeInteger(retryDelayMs) || retryDelayMs < 0 ||
      !Number.isSafeInteger(maxRedirects) || maxRedirects < 0 ||
      !Number.isSafeInteger(maxRetryDelayMs) || maxRetryDelayMs < 0 ||
      !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 600_000 ||
      typeof sleepImpl !== "function" || typeof nowMs !== "function") {
    throw new RangeError("Wikisource retry options are invalid.");
  }
  const source = new URL(url);
  if (source.protocol !== "https:") throw new Error("Wikisource source URL must use HTTPS.");
  const waitBeforeRetry = async (response, attempt) => {
    const rawRetryAfter = response?.headers?.get?.("retry-after");
    let retryAfterMs = null;
    if (typeof rawRetryAfter === "string" && rawRetryAfter.trim()) {
      const value = rawRetryAfter.trim();
      const seconds = /^\d+(?:\.\d+)?$/u.test(value) ? Number(value) : null;
      if (seconds !== null && Number.isFinite(seconds)) {
        retryAfterMs = Math.ceil(seconds * 1_000);
      } else {
        const retryAt = Date.parse(value);
        if (Number.isFinite(retryAt)) retryAfterMs = Math.max(0, retryAt - nowMs());
      }
    }
    const exponentialBackoff = Math.min(maxRetryDelayMs, retryDelayMs * (2 ** (attempt - 1)));
    await sleepImpl(Math.min(maxRetryDelayMs, retryAfterMs ?? exponentialBackoff));
  };
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      let current = new URL(source);
      let response;
      for (let hop = 0; hop <= maxRedirects; hop += 1) {
        response = await fetchImpl(current.toString(), {
          ...options,
          redirect: "manual",
          ...(options?.signal ? {} : { signal: AbortSignal.timeout(timeoutMs) })
        });
        if (![301, 302, 303, 307, 308].includes(response?.status)) break;
        const location = response.headers?.get?.("location");
        if (!location) throw Object.assign(new Error("redirect without Location header"), { code: "ERR_FR_REDIRECTION_FAILURE" });
        const next = new URL(location, current);
        if (next.protocol !== "https:" || next.origin !== source.origin) {
          throw Object.assign(new Error("redirect target is outside the approved HTTPS source origin"), { code: "ERR_FR_REDIRECTION_FAILURE" });
        }
        await response.body?.cancel?.();
        if (hop === maxRedirects) {
          throw Object.assign(new Error("too many same-origin redirects"), { code: "ERR_FR_REDIRECTION_FAILURE" });
        }
        current = next;
      }
      if (transientStatuses.has(response?.status) && attempt < maxAttempts) {
        await response.body?.cancel?.();
        await waitBeforeRetry(response, attempt);
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      const cause = error?.cause;
      const code = cause?.code ?? error?.code;
      const retryable = !code || transientCodes.has(code);
      if (!retryable || attempt === maxAttempts) {
        const host = source.hostname;
        const detail = [code, cause?.message].filter(Boolean).join(": ");
        throw new Error(
          "Wikisource " + label + " fetch failed for " + host + ": " +
          String(error?.message ?? error) + (detail ? " (" + detail + ")" : ""),
          { cause: error }
        );
      }
      await sleepImpl(Math.min(maxRetryDelayMs, retryDelayMs * (2 ** (attempt - 1))));
    }
  }
  throw lastError;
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
export function validateRightsReview(review, index) {
  const method = review?.reviewMethod ?? "human-review";
  const commonValid = isPlainRecord(review) && review.status === "approved" &&
    typeof review.jurisdiction === "string" && Boolean(review.jurisdiction.trim()) &&
    safeId(review.reviewerReference) && validIsoDate(review.reviewedAt) &&
    isHttps(review.evidenceUrl) && typeof review.evidenceReference === "string" &&
    Boolean(review.evidenceReference.trim());
  const humanValid = method === "human-review";
  const aiValid = method === "assistant-ai-evidence-review" &&
    review.reviewerReference === "assistant-ai" &&
    typeof review.reviewBasis === "string" && review.reviewBasis.trim().length >= 80 &&
    review.reviewBasis.length <= 4_000 && review.confidence === "high";
  if (!commonValid || (!humanValid && !aiValid)) {
    fail("la obra " + index + " requiere revisión humana existente o revisión asistida por IA con evidencia HTTPS, jurisdicción, razonamiento y confianza alta; los casos inciertos quedan en cuarentena.");
  }
  return {
    status: "approved",
    reviewMethod: method,
    jurisdiction: review.jurisdiction.trim(),
    reviewerReference: review.reviewerReference,
    reviewedAt: review.reviewedAt,
    evidenceUrl: review.evidenceUrl,
    evidenceReference: review.evidenceReference.trim(),
    reviewBasis: aiValid ? review.reviewBasis.trim() : null,
    confidence: aiValid ? review.confidence : "human-attested",
    assurance: aiValid
      ? "assistant-ai-reviewed-not-human-or-legal-certification"
      : "operator-attested-not-authenticated"
  };
}
const SOURCE_EDITION_BASE_ALIASES = Object.freeze({ nb: "no", nn: "no" });

export function validateVariantReview(review, languageTag, index) {
  const commonValid = isPlainRecord(review) && review.status === "approved" &&
    review.languageTag === languageTag &&
    safeId(review.reviewerReference) && validIsoDate(review.reviewedAt) &&
    isHttps(review.evidenceUrl) && typeof review.evidenceReference === "string" &&
    Boolean(review.evidenceReference.trim());
  const humanValid = review?.method === "human-native-language-review";
  const aiValid = review?.method === "assistant-ai-locale-evidence-review" &&
    review.reviewerReference === "assistant-ai" &&
    typeof review.reviewBasis === "string" && review.reviewBasis.trim().length >= 80 &&
    review.reviewBasis.length <= 4_000 && review.confidence === "high";
  if (!commonValid || (!humanValid && !aiValid)) {
    fail("la entrada " + index + " requiere una atestación humana independiente o una revisión asistida por IA para el tag regional exacto, con evidencia, razonamiento y confianza alta.");
  }
  return {
    status: "approved",
    languageTag,
    method: review.method,
    reviewerReference: review.reviewerReference,
    reviewedAt: review.reviewedAt,
    evidenceUrl: review.evidenceUrl,
    evidenceReference: review.evidenceReference.trim(),
    reviewBasis: aiValid ? review.reviewBasis.trim() : null,
    confidence: aiValid ? review.confidence : "human-attested",
    assurance: aiValid
      ? "assistant-ai-locale-reviewed-not-human-native-speaker-certification"
      : "operator-attested-not-authenticated"
  };
}

function validatePageSpec(page, index, catalog) {
  if (!isPlainRecord(page)) fail("la entrada " + index + " no es un objeto plano.");
  const { baseLanguage, languageTag, pageTitle, title, creator, workLicense,
    workLicenseEvidenceUrl, rightsReview, expectedPageId, expectedRevisionId,
    expectedTranscriptionLicenseId, declaredTranscriptionLicenseId, licenseEvidenceUrl } = page;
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
  const normalizedRightsReview = validateRightsReview(rightsReview, index);
  if (!Number.isSafeInteger(expectedPageId) || expectedPageId < 1) {
    fail("la entrada " + index + " debe fijar el expectedPageId exacto revisado.");
  }
  if (!Number.isSafeInteger(expectedRevisionId) || expectedRevisionId < 1) {
    fail("la entrada " + index + " debe fijar el expectedRevisionId exacto revisado.");
  }
  const normalizedExpectedLicense = normalizeLicenseId(expectedTranscriptionLicenseId);
  if (!ALLOWED_TRANSCRIPTION_LICENSES.has(normalizedExpectedLicense)) {
    fail("la entrada " + index + " debe fijar una expectedTranscriptionLicenseId compatible y revisada.");
  }
  const normalizedDeclaredLicense = declaredTranscriptionLicenseId === undefined
    ? null
    : normalizeLicenseId(declaredTranscriptionLicenseId);
  if (normalizedDeclaredLicense &&
      (!ALLOWED_TRANSCRIPTION_LICENSES.has(normalizedDeclaredLicense) || !isHttps(licenseEvidenceUrl))) {
    fail("la entrada " + index + " debe incluir licencia declarada por página y evidencia HTTPS específica.");
  }
  if (!normalizedDeclaredLicense && licenseEvidenceUrl !== undefined) {
    fail("la entrada " + index + " no puede incluir evidencia de licencia sin licencia declarada.");
  }
  return {
    baseLanguage, languageTag, sourceEdition, variantReview, pageTitle,
    title: title.trim(), creator: creator.trim(), workLicense, workLicenseEvidenceUrl,
    expectedPageId, expectedRevisionId, expectedTranscriptionLicenseId: normalizedExpectedLicense,
    declaredTranscriptionLicenseId: normalizedDeclaredLicense,
    licenseEvidenceUrl: licenseEvidenceUrl ?? null,
    rightsReview: normalizedRightsReview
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
  if (!response || response.ok !== true) fail(label + " no respondió satisfactoriamente (HTTP " + String(response?.status ?? "unknown") + " " + String(response?.statusText ?? "") + "; content-type " + String(response?.headers?.get?.("content-type") ?? "unknown") + ").");
  if (typeof response.url !== "string" || !response.url) {
    fail(label + " no declaró la URL final de la respuesta.");
  }
  let actual;
  try { actual = new URL(response.url); } catch { fail(label + " devolvió URL inválida."); }
  if (actual.origin !== expectedOrigin) fail(label + " redirigió fuera de la edición Wikisource declarada.");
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
  const path = url.pathname.replace(/\/deed\.[a-z-]+$/iu, "").replace(/\/+$/u, "");
  const licenses = new Map([
    ["/licenses/by-sa/4.0", "cc-by-sa-4.0"],
    ["/licenses/by-sa/3.0", "cc-by-sa-3.0"],
    ["/licenses/by/4.0", "cc-by-4.0"],
    ["/licenses/by/3.0", "cc-by-3.0"],
    ["/publicdomain/zero/1.0", "cc0-1.0"]
  ]);
  const id = licenses.get(path);
  return id ? { id, url: url.origin + path + "/" } : null;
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

async function ensurePrivateWikisourceDatasetPaths(outputRoot, datasetVersion) {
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
  const checkpointDirectory = resolve(targetDirectory, ".checkpoints");
  if (!within(rootReal, targetFile) || !within(rootReal, checkpointDirectory)) {
    fail("la salida intenta escapar del workspace privado.");
  }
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
  let checkpointInfo;
  try { checkpointInfo = await lstat(checkpointDirectory); }
  catch (error) {
    if (error?.code !== "ENOENT") throw error;
    await mkdir(checkpointDirectory, { mode: 0o700 });
    checkpointInfo = await lstat(checkpointDirectory);
  }
  if (checkpointInfo.isSymbolicLink() || !checkpointInfo.isDirectory()) {
    fail("el directorio de checkpoints no es una carpeta privada segura.");
  }
  return { rootReal, targetDirectory, targetFile, checkpointDirectory };
}

function wikisourceCheckpointPath(checkpointDirectory, index, spec) {
  const identity = JSON.stringify([
    index, spec.sourceEdition, spec.expectedPageId, spec.expectedRevisionId,
    spec.baseLanguage, spec.languageTag, spec.pageTitle, spec.expectedTranscriptionLicenseId
  ]);
  const suffix = sha256(identity).slice(0, 20);
  return resolve(checkpointDirectory, "page-" + String(index + 1).padStart(5, "0") + "-" + suffix + ".json");
}

function checkpointRecordMatches(record, {
  spec, datasetVersion, pageMeta, licenseResolution, minCodePoints
}) {
  if (!isPlainRecord(record) || !isPlainRecord(record.wikisource) ||
      !isPlainRecord(record.wikisource.reviewedSourcePin) ||
      typeof record.text !== "string" || record.text.length === 0) return false;
  const wikisource = record.wikisource;
  const pin = wikisource.reviewedSourcePin;
  const codePoints = Array.from(record.text).length;
  const attributionRequired = ["cc-by-sa-3.0", "cc-by-sa-4.0", "cc-by-3.0", "cc-by-4.0"]
    .includes(licenseResolution.transcriptionLicense);
  const sanitized = sanitizeDirectContactDetails(record.text);
  if (sanitized.text !== record.text) return false;
  const expectedAttribution = attributionRequired ? {
    creator: spec.creator,
    title: spec.title,
    sourceUrl: sourcePageUrl(spec.sourceEdition, spec.pageTitle),
    license: licenseResolution.transcriptionLicense
  } : null;
  return record.schemaVersion === "1.0.0" &&
    record.datasetId === WIKISOURCE_DATASET_ID &&
    record.datasetVersion === datasetVersion &&
    record.baseLanguage === spec.baseLanguage &&
    record.languageTag === spec.languageTag &&
    record.languageTagWasExplicit === true &&
    record.sourceLanguageCode === spec.baseLanguage &&
    record.textType === "document" &&
    record.title === spec.title &&
    record.creator === spec.creator &&
    record.sourceRecordId === "ws-" + spec.sourceEdition + "-" + pageMeta.pageId + "-" + pageMeta.revisionId &&
    record.sourceUrl === sourcePageUrl(spec.sourceEdition, spec.pageTitle) &&
    record.license === licenseResolution.transcriptionLicense &&
    record.attributionRequired === attributionRequired &&
    JSON.stringify(record.attribution) === JSON.stringify(expectedAttribution) &&
    record.textSha256 === sha256(record.text) &&
    codePoints >= minCodePoints &&
    codePoints <= MAX_TEXT_CODE_POINTS &&
    wikisource.pageId === pageMeta.pageId &&
    wikisource.revisionId === pageMeta.revisionId &&
    wikisource.revisionTimestamp === pageMeta.revisionTimestamp &&
    wikisource.canonicalTitle === pageMeta.canonicalTitle &&
    wikisource.contentModel === pageMeta.contentModel &&
    wikisource.platformLicenseTitle === pageMeta.platformLicenseTitle &&
    wikisource.platformLicenseUrl === pageMeta.platformLicenseUrl &&
    wikisource.siteDefaultTranscriptionLicenseId === licenseResolution.siteDefaultTranscriptionLicenseId &&
    wikisource.transcriptionLicense === licenseResolution.transcriptionLicense &&
    wikisource.transcriptionLicenseEvidence === licenseResolution.evidenceKind &&
    wikisource.transcriptionLicenseEvidenceUrl === licenseResolution.evidenceUrl &&
    wikisource.workLicense === spec.workLicense &&
    wikisource.workLicenseEvidenceUrl === spec.workLicenseEvidenceUrl &&
    JSON.stringify(wikisource.rightsReview) === JSON.stringify(spec.rightsReview) &&
    JSON.stringify(wikisource.variantReview) === JSON.stringify(spec.variantReview ?? null) &&
    wikisource.variantReviewAssurance === (spec.variantReview ? "operator-attested-not-authenticated" : "not-applicable-base-tag") &&
    pin.expectedPageId === spec.expectedPageId &&
    pin.expectedRevisionId === spec.expectedRevisionId &&
    pin.expectedTranscriptionLicenseId === spec.expectedTranscriptionLicenseId &&
    pin.status === "exact-match" &&
    wikisource.sourceEdition === spec.sourceEdition &&
    wikisource.extractionMethod === "mediawiki-rest-html-to-plain-text" &&
    wikisource.extractorVersion === WIKISOURCE_EXTRACTOR_VERSION &&
    wikisource.codePointCount === codePoints &&
    isPlainRecord(record.contactRedactions);
}

async function readWikisourcePageCheckpoint(path, validation) {
  let info;
  try { info = await lstat(path); }
  catch (error) {
    if (error?.code === "ENOENT") return { record: null, discarded: false };
    throw error;
  }
  if (info.isSymbolicLink() || !info.isFile()) {
    fail("un checkpoint de página no es un archivo regular seguro.");
  }
  if (info.size <= 0 || info.size > MAX_CHECKPOINT_RECORD_BYTES) {
    await unlink(path);
    return { record: null, discarded: true };
  }
  let record = null;
  try {
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(await readFile(path));
    record = JSON.parse(raw);
  } catch {
    await unlink(path);
    return { record: null, discarded: true };
  }
  if (!checkpointRecordMatches(record, validation)) {
    await unlink(path);
    return { record: null, discarded: true };
  }
  return { record, discarded: false };
}

async function persistWikisourcePageCheckpoint(path, record) {
  const temporary = path + "." + process.pid + "." + Date.now() + ".tmp";
  try {
    await writeFile(temporary, JSON.stringify(record), {
      encoding: "utf8", flag: "wx", mode: 0o600
    });
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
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

  const privatePaths = await ensurePrivateWikisourceDatasetPaths(outputRoot, datasetVersion);
  const accepted = [];
  const hashesByLanguage = new Set();
  const pageRevisionKeys = new Set();
  let resumedPages = 0;
  let downloadedPages = 0;
  let discardedCheckpointRecords = 0;
  for (let index = 0; index < specs.length; index += 1) {
    const spec = specs[index];
    const origin = "https://" + spec.sourceEdition + ".wikisource.org";
    const metadataResponse = await fetchWikisourceResponse(fetchImpl, apiUrl(spec.sourceEdition, spec.pageTitle, "bare"), {
      method: "GET",
      headers: { accept: "application/json", "api-user-agent": WIKISOURCE_USER_AGENT, "user-agent": WIKISOURCE_USER_AGENT },
      redirect: "error",
    }, "metadata");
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
    const licenseResolution = resolveTranscriptionLicense(pageMeta, spec);
    const pageRevisionKey = spec.sourceEdition + ":" + pageMeta.pageId + ":" + pageMeta.revisionId;
    if (pageRevisionKeys.has(pageRevisionKey)) fail("la misma página/revisión aparece más de una vez en el manifiesto.");
    pageRevisionKeys.add(pageRevisionKey);

    const checkpointPath = wikisourceCheckpointPath(privatePaths.checkpointDirectory, index, spec);
    const checkpoint = await readWikisourcePageCheckpoint(checkpointPath, {
      spec, datasetVersion, pageMeta, licenseResolution, minCodePoints
    });
    if (checkpoint.discarded) discardedCheckpointRecords += 1;
    if (checkpoint.record) {
      const cachedTextKey = spec.baseLanguage + ":" + checkpoint.record.textSha256;
      if (hashesByLanguage.has(cachedTextKey)) fail("hay texto duplicado dentro del mismo idioma/tag.");
      hashesByLanguage.add(cachedTextKey);
      accepted.push(checkpoint.record);
      resumedPages += 1;
      if (delayMs > 0 && index < specs.length - 1) {
        await new Promise(resolveDelay => setTimeout(resolveDelay, delayMs));
      }
      continue;
    }

    const htmlResponse = await fetchWikisourceResponse(fetchImpl, revisionHtmlUrl(spec.sourceEdition, pageMeta.revisionId), {
      method: "GET",
      headers: { accept: "text/html", "api-user-agent": WIKISOURCE_USER_AGENT, "user-agent": WIKISOURCE_USER_AGENT },
      redirect: "error",
      signal: AbortSignal.timeout(30_000)
    }, "HTML");
    assertResponseOrigin(htmlResponse, origin, "HTML Wikisource");
    const htmlContentType = htmlResponse.headers?.get?.("content-type") ?? "";
    if (!/^text\/html(?:\s*;|$)|^application\/xhtml\+xml(?:\s*;|$)/iu.test(htmlContentType)) {
      fail("la API no devolvió una representación HTML en la entrada " + (index + 1) + ".");
    }
    const html = await readResponseText(htmlResponse, MAX_HTML_BYTES, "HTML Wikisource");
    const extractedText = extractWikisourceText(html);
    const sanitizedText = sanitizeDirectContactDetails(extractedText);
    const text = sanitizedText.text;
    const codePoints = Array.from(text).length;
    if (codePoints < minCodePoints) fail("la página " + (index + 1) + " no alcanza el mínimo de texto útil.");

    const textSha256 = sha256(text);
    const languageTextKey = spec.baseLanguage + ":" + textSha256;
    if (hashesByLanguage.has(languageTextKey)) fail("hay texto duplicado dentro del mismo idioma/tag.");
    hashesByLanguage.add(languageTextKey);

    const sourceRecordId = "ws-" + spec.sourceEdition + "-" + pageMeta.pageId + "-" + pageMeta.revisionId;
    const transcriptionLicense = licenseResolution.transcriptionLicense;
    const attributionRequired = ["cc-by-sa-3.0", "cc-by-sa-4.0", "cc-by-3.0", "cc-by-4.0"].includes(transcriptionLicense);
    const record = {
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
      contactRedactions: sanitizedText.redactions,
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
        siteDefaultTranscriptionLicenseId: licenseResolution.siteDefaultTranscriptionLicenseId,
        transcriptionLicenseEvidenceUrl: licenseResolution.evidenceUrl,
        workLicense: spec.workLicense,
        workLicenseEvidenceUrl: spec.workLicenseEvidenceUrl,
        transcriptionLicense,
        transcriptionLicenseEvidence: licenseResolution.evidenceKind,
        rightsReview: spec.rightsReview,
        reviewedSourcePin: {
          expectedPageId: spec.expectedPageId,
          expectedRevisionId: spec.expectedRevisionId,
          expectedTranscriptionLicenseId: spec.expectedTranscriptionLicenseId,
          declaredTranscriptionLicenseId: spec.declaredTranscriptionLicenseId,
          status: "exact-match"
        },
        sourceEdition: spec.sourceEdition,
        variantReview: spec.variantReview,
        variantReviewAssurance: spec.variantReview ? "operator-attested-not-authenticated" : "not-applicable-base-tag",
        extractionMethod: "mediawiki-rest-html-to-plain-text",
        extractorVersion: WIKISOURCE_EXTRACTOR_VERSION,
        codePointCount: codePoints
      }
    };
    accepted.push(record);
    await persistWikisourcePageCheckpoint(checkpointPath, record);
    downloadedPages += 1;
    if (delayMs > 0 && index < specs.length - 1) {
      await new Promise(resolveDelay => setTimeout(resolveDelay, delayMs));
    }
  }

  const payload = accepted.map(record => JSON.stringify(record)).join("\n") + "\n";
  await writeFile(privatePaths.targetFile, payload, { encoding: "utf8", flag: "wx", mode: 0o600 });
  await rm(privatePaths.checkpointDirectory, { recursive: true, force: true });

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
    recovery: {
      resumedPages,
      downloadedPages,
      discardedCheckpointRecords,
      checkpointRetainedOnFailure: true
    },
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
    output: relative(privatePaths.rootReal, privatePaths.targetFile).split(sep).join("/"),
    privacy: {
      sourceTextIncluded: false,
      individualDocumentIdsIncluded: false,
      individualHashesIncluded: false,
      directContactDetailsRetained: false,
      contactRedactions: accepted.reduce((summary, record) => {
        summary.emailMatches += record.contactRedactions.emailMatches;
        summary.phoneLikeMatches += record.contactRedactions.phoneLikeMatches;
        if (record.contactRedactions.totalMatches > 0) summary.recordsWithRedactions += 1;
        summary.totalMatches += record.contactRedactions.totalMatches;
        return summary;
      }, { recordsWithRedactions: 0, emailMatches: 0, phoneLikeMatches: 0, totalMatches: 0 })
    },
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
  const outputRoot = resolveWikisourcePrivateOutputRoot(process.env.DATA148_PRIVATE_ROOT);
  const result = await prepareWikisourceTrainingCorpus({ ...args, outputRoot, catalog });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
