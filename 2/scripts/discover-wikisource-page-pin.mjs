#!/usr/bin/env node
/**
 * DATA-30 — metadata-only pin discovery for a single exact Wikisource edition.
 * It reads page metadata only; it never retrieves page HTML or text.
 */
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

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

function parseCurlHeaders(raw) {
  const marker = "\n__DATA30_HTTP_STATUS__";
  const markerIndex = raw.lastIndexOf(marker);
  invariant(markerIndex >= 0, "curl no devolvió un estado HTTP verificable.");
  const status = Number(raw.slice(markerIndex + marker.length).trim());
  const headerText = raw.slice(0, markerIndex).replaceAll("\r\n", "\n");
  const blocks = headerText.split("\n\n").filter(block => block.startsWith("HTTP/"));
  const finalBlock = blocks.at(-1) ?? "";
  const headers = new Map();
  for (const line of finalBlock.split("\n").slice(1)) {
    const cleanLine = line.replaceAll("\r", "");
    const separator = cleanLine.indexOf(":");
    if (separator > 0) headers.set(cleanLine.slice(0, separator).trim().toLowerCase(), cleanLine.slice(separator + 1).trim());
  }
  return { status, headers };
}

async function curlMetadataFetch(url) {
  const original = new URL(url);
  let current = new URL(original);
  for (let hop = 0; hop <= 3; hop += 1) {
    const headerOutput = execFileSync("curl", [
      "--silent", "--show-error", "--connect-timeout", "15", "--max-time", "45",
      "--max-redirs", "0", "--dump-header", "-", "--output", "/dev/null",
      "--write-out", "\n__DATA30_HTTP_STATUS__%{http_code}",
      "--header", "Accept: application/json",
      "--user-agent", "DATA-30-Wikisource-Pin-Discovery/1.0",
      current.href
    ], { encoding: "utf8", maxBuffer: 128 * 1024 });
    const { status, headers } = parseCurlHeaders(headerOutput);
    if ([301,302,303,307,308].includes(status)) {
      invariant(hop < 3, "se excedió el límite de redirecciones.");
      const location = headers.get("location");
      invariant(location, "redirección sin Location.");
      const next = new URL(location, current);
      invariant(next.protocol === "https:" && next.origin === original.origin,
        "redirección fuera de la edición Wikisource exacta.");
      current = next;
      continue;
    }
    if (status !== 200) {
      return { ok: false, status, url: current.href, headers: { get: name => headers.get(name.toLowerCase()) }, text: async () => "" };
    }
    const body = execFileSync("curl", [
      "--fail", "--silent", "--show-error", "--connect-timeout", "15", "--max-time", "45",
      "--max-filesize", String(MAX_METADATA_BYTES),
      "--header", "Accept: application/json",
      "--user-agent", "DATA-30-Wikisource-Pin-Discovery/1.0",
      current.href
    ], { encoding: "utf8", maxBuffer: MAX_METADATA_BYTES + 1 });
    return { ok: true, status, url: current.href,
      headers: { get: name => headers.get(name.toLowerCase()) ?? null },
      text: async () => body };
  }
  throw new Error("DATA-30 Wikisource pin discovery: no se pudo resolver el endpoint de metadatos.");
}

export async function discoverWikisourcePagePin({
  language, pageTitle, fetchImpl = curlMetadataFetch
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
