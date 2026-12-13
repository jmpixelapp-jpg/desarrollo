#!/usr/bin/env node
/**
 * DATA-30 — metadata-only pin discovery for a single exact Wikisource edition.
 * It reads page metadata only; it never retrieves page HTML or text.
 */
import { pathToFileURL } from "node:url";

const EDITION = /^[a-z]{2,3}$/u;
const MAX_METADATA_BYTES = 1024 * 1024;

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Wikisource pin discovery: " + message);
}

export function buildWikisourceBareMetadataUrl(language, pageTitle) {
  invariant(typeof language === "string" && EDITION.test(language),
    "el código de edición debe ser un idioma Wikisource exacto.");
  invariant(typeof pageTitle === "string" && pageTitle.trim() === pageTitle &&
    pageTitle.length > 0 && pageTitle.length <= 512 &&
    !/[\u0000-\u001f\u007f]/u.test(pageTitle),
    "el título exacto de página no es válido.");
  return new URL("/w/rest.php/v1/page/" + encodeURIComponent(pageTitle) + "/bare",
    "https://" + language + ".wikisource.org").href;
}

export function normalizeWikisourcePinMetadata(metadata, language, requestedTitle) {
  invariant(metadata && typeof metadata === "object" && !Array.isArray(metadata) &&
    Number.isSafeInteger(metadata.id) && metadata.id > 0 &&
    typeof metadata.title === "string" && metadata.title.trim() &&
    metadata.title.replaceAll("_", " ") === requestedTitle.replaceAll("_", " ") &&
    metadata.latest && Number.isSafeInteger(metadata.latest.id) && metadata.latest.id > 0 &&
    typeof metadata.latest.timestamp === "string" &&
    Number.isFinite(Date.parse(metadata.latest.timestamp)) &&
    metadata.content_model === "wikitext" &&
    metadata.license && typeof metadata.license.title === "string" &&
    typeof metadata.license.url === "string",
    "la API no devolvió pageId, revisión, título canónico, modelo y licencia completos.");
  let licenseUrl;
  try { licenseUrl = new URL(metadata.license.url); } catch { licenseUrl = null; }
  invariant(licenseUrl?.protocol === "https:" &&
    licenseUrl.hostname === "creativecommons.org",
    "la licencia de transcripción no apunta a Creative Commons por HTTPS.");
  return {
    language,
    pageTitle: requestedTitle,
    canonicalTitle: metadata.title,
    pageId: metadata.id,
    revisionId: metadata.latest.id,
    revisionTimestamp: metadata.latest.timestamp,
    contentModel: metadata.content_model,
    transcriptionLicenseTitle: metadata.license.title,
    transcriptionLicenseUrl: licenseUrl.href,
    metadataOnly: true,
    pageHtmlFetched: false,
    pageTextRead: false,
    trainingAdmitted: false
  };
}

export async function discoverWikisourcePagePin({
  language, pageTitle, fetchImpl = fetch
} = {}) {
  invariant(typeof fetchImpl === "function", "se requiere una implementación fetch.");
  const url = buildWikisourceBareMetadataUrl(language, pageTitle);
  const origin = new URL(url).origin;
  const response = await fetchImpl(url, {
    redirect: "error",
    headers: {
      Accept: "application/json",
      "User-Agent": "DATA-30-Wikisource-Pin-Discovery/1.0"
    }
  });
  invariant(response?.ok === true, "la API respondió HTTP " + String(response?.status ?? "unknown") + ".");
  let finalUrl;
  try { finalUrl = new URL(response.url); } catch { finalUrl = null; }
  invariant(finalUrl?.origin === origin, "la API redirigió fuera de la edición Wikisource exacta.");
  const contentType = response.headers?.get?.("content-type") ?? "";
  invariant(/^application\/json(?:\s*;|$)/iu.test(contentType),
    "la API no devolvió JSON.");
  const declaredBytes = Number(response.headers?.get?.("content-length"));
  invariant(!Number.isFinite(declaredBytes) || declaredBytes <= MAX_METADATA_BYTES,
    "los metadatos superan el límite de 1 MiB.");
  const body = await response.text();
  invariant(Buffer.byteLength(body, "utf8") <= MAX_METADATA_BYTES,
    "los metadatos superan el límite de 1 MiB.");
  let metadata;
  try { metadata = JSON.parse(body); } catch { throw new Error("la respuesta de metadatos no es JSON válido."); }
  return normalizeWikisourcePinMetadata(metadata, language, pageTitle);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const get = name => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : null;
  };
  try {
    const report = await discoverWikisourcePagePin({
      language: get("--language"),
      pageTitle: get("--title")
    });
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.stack ?? error) + "\n");
    process.exitCode = 1;
  }
}
