#!/usr/bin/env node
/**
 * DATA-163 — obtains one pre-reviewed, explicit PD/CC0 Wikisource work for
 * private technical acquisition tests. It never updates DATA-30 or product data.
 *
 * Text bytes remain only in the private workspace; stdout contains aggregate
 * observations and privacy-safe counts, never title, author, URLs, IDs or text.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditHumanTestCorpus, DEFAULT_HUMAN_TEST_WORKSPACE } from "./audit-human-test-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CATALOG = resolve(SCRIPT_DIR, "../data/human-test-corpus/verified-source-catalog.json");
const USER_AGENT = "MotorLiterario-DATA163-private-test-acquisition/1.0 (https://github.com/jmpixelapp-jpg/desarrollo)";
const MIN_TEXT_CODE_POINTS = 1_000;
const MAX_PAGE_HTML_BYTES = 12 * 1024 * 1024;

function fail(message) {
  throw new Error("DATA-163 adquisición PD/CC0: " + message);
}

function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function normalizeWikiTitle(value) {
  return String(value).normalize("NFC").replace(/_/gu, " ").replace(/\\s+/gu, " ").trim();
}

/**
 * Reject catalog URLs whose exact MediaWiki title does not match the reviewed title.
 * A URL to a neighboring page, redirect target, or different title must not be
 * silently treated as the source that received the rights review.
 */
export function assertWikisourcePageUrlMatchesTitle(sourceUrl, pageTitle, label = "source URL") {
  const url = new URL(sourceUrl);
  if (url.protocol !== "https:" || !url.hostname.endsWith("wikisource.org") ||
      !url.pathname.startsWith("/wiki/") || url.search || url.hash) {
    throw new TypeError(label + " debe ser una URL HTTPS canónica de una página Wikisource sin parámetros ni fragmentos.");
  }
  let urlTitle;
  try {
    urlTitle = decodeURIComponent(url.pathname.slice("/wiki/".length));
  } catch {
    throw new TypeError(label + " contiene una codificación de título inválida.");
  }
  if (normalizeWikiTitle(urlTitle) !== normalizeWikiTitle(pageTitle)) {
    throw new Error(label + " no corresponde al título exacto revisado.");
  }
  return true;
}

function decodeHtmlEntities(value) {
  return value
    .replace(/&nbsp;/giu, " ")
    .replace(/&amp;/giu, "&")
    .replace(/&lt;/giu, "<")
    .replace(/&gt;/giu, ">")
    .replace(/&quot;/giu, '"')
    .replace(/&apos;/giu, "'")
    .replace(/&#39;/giu, "'")
    .replace(/&#x([0-9a-f]{1,6});/giu, (_match, hex) => {
      const point = Number.parseInt(hex, 16);
      return point <= 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/&#([0-9]{1,7});/gu, (_match, decimal) => {
      const point = Number.parseInt(decimal, 10);
      return point <= 0x10ffff ? String.fromCodePoint(point) : "";
    });
}

/**
 * MediaWiki action=parse returns page-content HTML, not the full site frame.
 * Keep line boundaries and literal Unicode while dropping markup/footnotes.
 */
export function wikisourceHtmlToText(html) {
  if (typeof html !== "string" || html.length === 0 || html.length > MAX_PAGE_HTML_BYTES) {
    throw new TypeError("El contenido HTML de Wikisource está vacío o supera el límite.");
  }
  let text = html
    .replace(/<!--[\s\S]*?-->/gu, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/giu, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/giu, " ")
    .replace(/<sup\b[^>]*class="[^"]*(?:reference|mw-ref)[^"]*"[^>]*>[\s\S]*?<\/sup>/giu, " ")
    .replace(/<br\s*\/?>/giu, "\n")
    .replace(/<\/(?:p|div|h[1-6]|li|tr|blockquote|section|article)>/giu, "\n")
    .replace(/<hr\b[^>]*>/giu, "\n")
    .replace(/<[^>]*>/gu, " ");
  text = decodeHtmlEntities(text)
    .replace(/\u00a0/gu, " ")
    .replace(/[\t ]+/gu, " ")
    .replace(/ *\n */gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
  return text;
}

export function getCc0EvidenceDiagnostics(evidenceText, requiredPhrases, evidenceHtml = "", requiredLinks = []) {
  if (typeof evidenceText !== "string" || !Array.isArray(requiredPhrases) ||
      !Array.isArray(requiredLinks) || requiredPhrases.some(item =>
        typeof item !== "string" || !item.trim()) ||
      requiredLinks.some(item => typeof item !== "string" || !item.trim()) ||
      requiredPhrases.length + requiredLinks.length < 3 ||
      typeof evidenceHtml !== "string") {
    throw new TypeError("La evidencia CC0 no cumple el contrato.");
  }
  const normalized = evidenceText
    .normalize("NFC")
    .replace(/[\u200B-\u200D\u2060\uFEFF]/gu, "")
    .replace(/\s+/gu, " ")
    .toLocaleLowerCase("en");
  const phrasePresence = requiredPhrases.map(phrase => ({
    phrase,
    present: normalized.includes(
      phrase.normalize("NFC").replace(/[\u200B-\u200D\u2060\uFEFF]/gu, "")
        .replace(/\s+/gu, " ").toLocaleLowerCase("en")
    )
  }));
  const htmlForLinkCheck = evidenceHtml
    .replace(/&amp;/giu, "&")
    .replace(/&#x2f;/giu, "/")
    .replace(/&#47;/gu, "/")
    .toLocaleLowerCase("en");
  const linkPresence = requiredLinks.map(url => ({
    url,
    present: htmlForLinkCheck.includes(url.toLocaleLowerCase("en"))
  }));
  return Object.freeze({
    evidenceTextCodePoints: Array.from(evidenceText).length,
    phrasePresence: Object.freeze(phrasePresence),
    linkPresence: Object.freeze(linkPresence),
    allRequiredPhrasesPresent: phrasePresence.every(item => item.present),
    allRequiredLinksPresent: linkPresence.every(item => item.present),
    allRequiredEvidencePresent:
      phrasePresence.every(item => item.present) && linkPresence.every(item => item.present)
  });
}

export function assertExplicitLicenseEvidence(
  evidenceText, requiredPhrases, evidenceHtml = "", requiredLinks = [], licenseLabel = "la licencia declarada"
) {
  if (typeof licenseLabel !== "string" || !licenseLabel.trim()) {
    throw new TypeError("licenseLabel debe identificar la licencia revisada.");
  }
  const diagnostics = getCc0EvidenceDiagnostics(evidenceText, requiredPhrases, evidenceHtml, requiredLinks);
  if (!diagnostics.allRequiredEvidencePresent) {
    const missingPhrases = diagnostics.phrasePresence.filter(item => !item.present).map(item => item.phrase);
    const missingLinks = diagnostics.linkPresence.filter(item => !item.present).map(item => item.url);
    const missing = [...missingPhrases, ...missingLinks];
    throw new Error("La evidencia de " + licenseLabel + " está incompleta; faltan: " + missing.join(" | ") +
      "; caracteres de evidencia: " + diagnostics.evidenceTextCodePoints + ".");
  }
  return true;
}

export function assertExplicitCc0Evidence(evidenceText, requiredPhrases, evidenceHtml = "", requiredLinks = []) {
  try {
    return assertExplicitLicenseEvidence(evidenceText, requiredPhrases, evidenceHtml, requiredLinks, "CC0");
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(error.message.replace("evidencia de CC0", "evidencia CC0"));
    }
    throw error;
  }
}

async function fetchRenderedSourcePage(sourceUrl, expectedDomain, expectedRevisionId) {
  const requested = new URL(sourceUrl);
  if (requested.protocol !== "https:" || requested.hostname !== expectedDomain ||
      !Number.isSafeInteger(expectedRevisionId) || expectedRevisionId < 1) {
    throw new TypeError("La página de evidencia debe usar HTTPS, dominio permitido y revisión fija.");
  }
  const suppliedOldid = requested.searchParams.get("oldid");
  if (suppliedOldid !== null && suppliedOldid !== String(expectedRevisionId)) {
    throw new Error("La URL de evidencia declara un oldid distinto de la revisión aprobada.");
  }
  requested.searchParams.set("oldid", String(expectedRevisionId));
  const response = await fetch(requested, {
    headers: { "accept": "text/html", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) {
    throw new Error("Wikisource devolvió HTTP " + response.status + " al consultar la ficha renderizada de la obra.");
  }
  const finalUrl = new URL(response.url);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== expectedDomain ||
      finalUrl.searchParams.get("oldid") !== String(expectedRevisionId)) {
    throw new Error("La redirección de la ficha de licencia salió del dominio aprobado o perdió la revisión fijada.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PAGE_HTML_BYTES) {
    throw new Error("La ficha renderizada está vacía o supera el límite de seguridad.");
  }
  let html;
  try {
    html = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("La ficha renderizada no contiene HTML UTF-8 válido.");
  }
  const contentType = response.headers.get("content-type") ?? "";
  const lowerContentType = contentType.toLocaleLowerCase("en");
  const htmlMime = lowerContentType.includes("text/html") ||
    lowerContentType.includes("application/xhtml+xml");
  const hasMarkup = /<[a-z!/][^>]*>/iu.test(html);
  if (!htmlMime || !hasMarkup) {
    throw new Error("La respuesta de evidencia no es HTML renderizado verificable (tipo=" +
      contentType.slice(0, 120) + ", bytes=" + bytes.byteLength + ").");
  }
  return Object.freeze({
    html,
    finalUrl: response.url,
    contentType,
    byteLength: bytes.byteLength,
    retrievedAt: new Date().toISOString(),
    revisionId: expectedRevisionId
  });
}

async function fetchPageRevision(pageTitle, domain, expectedRevisionId) {
  if (!Number.isSafeInteger(expectedRevisionId) || expectedRevisionId < 1) {
    throw new TypeError("Cada página de origen necesita un revisionId aprobado e inmutable.");
  }
  const endpoint = new URL("/w/api.php", "https://" + domain);
  endpoint.search = new URLSearchParams({
    action: "query",
    prop: "revisions",
    revids: String(expectedRevisionId),
    rvprop: "ids|timestamp",
    format: "json",
    formatversion: "2"
  }).toString();
  const response = await fetch(endpoint, {
    headers: { "accept": "application/json", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) {
    throw new Error("Wikisource devolvió HTTP " + response.status + " al verificar una revisión.");
  }
  const finalUrl = new URL(response.url);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== domain) {
    throw new Error("La verificación de revisión se redirigió fuera del dominio aprobado.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PAGE_HTML_BYTES) {
    throw new Error("La verificación de revisión está vacía o supera el límite de seguridad.");
  }
  let payload;
  try {
    payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("Wikisource no devolvió JSON UTF-8 válido al verificar la revisión.");
  }
  const pages = payload?.query?.pages;
  const page = Array.isArray(pages) ? pages.find(item =>
    Array.isArray(item.revisions) && item.revisions.some(revision =>
      Number(revision.revid) === expectedRevisionId
    )
  ) : null;
  if (!page || normalizeWikiTitle(page.title) !== normalizeWikiTitle(pageTitle)) {
    throw new Error("Wikisource no confirmó la revisión exacta y el título aprobado.");
  }
  const revision = page.revisions.find(item =>
    Number(item.revid) === expectedRevisionId
  );
  if (!Number.isSafeInteger(Number(page.pageid)) || !revision?.timestamp ||
      !Number.isFinite(Date.parse(revision.timestamp))) {
    throw new Error("Wikisource devolvió metadatos incompletos para la revisión aprobada.");
  }
  return Object.freeze({
    pageId: Number(page.pageid),
    revisionId: Number(revision.revid),
    timestamp: revision.timestamp
  });
}

async function fetchParsedPage(pageTitle, domain, expectedRevisionId) {
  const revision = await fetchPageRevision(pageTitle, domain, expectedRevisionId);
  const endpoint = new URL("/w/api.php", "https://" + domain);
  endpoint.search = new URLSearchParams({
    action: "parse",
    oldid: String(expectedRevisionId),
    prop: "text|wikitext",
    format: "json",
    formatversion: "2"
  }).toString();
  const response = await fetch(endpoint, {
    headers: { "accept": "application/json", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) {
    throw new Error("Wikisource devolvió HTTP " + response.status + " para una página de origen.");
  }
  const finalUrl = new URL(response.url);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== domain ||
      finalUrl.searchParams.get("oldid") !== String(expectedRevisionId)) {
    throw new Error("La extracción no conservó el dominio y la revisión fija de origen.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_PAGE_HTML_BYTES) {
    throw new Error("La respuesta de Wikisource está vacía o supera el límite de seguridad.");
  }
  let payload;
  try {
    payload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new Error("Wikisource no devolvió JSON UTF-8 válido.");
  }
  if (payload?.error) {
    const code = typeof payload.error.code === "string" ? payload.error.code : "api-error";
    const info = typeof payload.error.info === "string" ? payload.error.info.slice(0, 240) : "sin detalle";
    throw new Error("Wikisource rechazó la revisión exacta (" + code + "): " + info);
  }
  if (!payload?.parse || typeof payload.parse.text !== "string") {
    const keys = payload?.parse && typeof payload.parse === "object"
      ? Object.keys(payload.parse).slice(0, 12).join(",")
      : "parse ausente";
    throw new Error("Wikisource no devolvió texto HTML para la revisión exacta (" + keys + ").");
  }
  if (Number(payload.parse.pageid) !== revision.pageId ||
      normalizeWikiTitle(payload.parse.title) !== normalizeWikiTitle(pageTitle)) {
    throw new Error("La extracción no corresponde a la página/revisión aprobada.");
  }
  if (payload.parse.revid !== undefined &&
      Number(payload.parse.revid) !== expectedRevisionId) {
    throw new Error("Wikisource devolvió una revisión diferente de la aprobada.");
  }
  return Object.freeze({
    pageId: revision.pageId,
    revisionId: revision.revisionId,
    revisionTimestamp: revision.timestamp,
    title: payload.parse.title,
    html: payload.parse.text,
    wikitext: typeof payload.parse.wikitext === "string" ? payload.parse.wikitext : "",
    retrievedAt: new Date().toISOString()
  });
}

function validateSourceRecord(record) {
  const rightsBases = new Set(["CC0-1.0", "public-domain", "CC-BY-SA-4.0"]);
  const validLicenses = new Set(["CC0-1.0", "CC-BY-SA-4.0"]);
  if (!record || typeof record !== "object" || Array.isArray(record) ||
      typeof record.sampleId !== "string" || !record.sampleId.trim() ||
      !validLicenses.has(record.license) ||
      !rightsBases.has(record.workBasis ?? (record.license === "CC0-1.0" ? "CC0-1.0" : "public-domain")) ||
      !rightsBases.has(record.editionBasis ?? (record.license === "CC0-1.0" ? "CC0-1.0" : "public-domain")) ||
      !rightsBases.has(record.transcriptionBasis ?? record.license) ||
      (record.transcriptionBasis ?? record.license) !== record.license ||
      !Array.isArray(record.evidence?.requiredPhrases) ||
      !Array.isArray(record.evidence?.requiredLinks) ||
      record.evidence.requiredPhrases.length + record.evidence.requiredLinks.length < 3 ||
      typeof record.parentPageTitle !== "string" ||
      typeof record.contentPageTitle !== "string" ||
      typeof record.baseLanguage !== "string" ||
      typeof record.languageTag !== "string" ||
      !Number.isSafeInteger(record.expectedParentRevisionId) || record.expectedParentRevisionId < 1 ||
      !Number.isSafeInteger(record.expectedContentRevisionId) || record.expectedContentRevisionId < 1) {
    throw new TypeError("El registro de origen necesita derechos y evidencia de licencia por recurso, además de revisiones exactas.");
  }
  const minimumCodePoints = record.minimumCodePoints ?? MIN_TEXT_CODE_POINTS;
  if (!Number.isSafeInteger(minimumCodePoints) || minimumCodePoints < MIN_TEXT_CODE_POINTS ||
      minimumCodePoints > 2_000_000) {
    throw new RangeError("minimumCodePoints debe ser un presupuesto entero entre 1.000 y 2.000.000.");
  }
  if (!["complete", "known-incomplete-transcription"].includes(record.expectedCompleteness ?? "complete")) {
    throw new TypeError("expectedCompleteness no es un estado admitido.");
  }
  for (const key of ["workBasis", "editionBasis", "transcriptionBasis"]) {
    if (record[key] !== undefined && !rightsBases.has(record[key])) {
      throw new TypeError(key + " no es una base de derechos admitida.");
    }
  }
  const page = new URL(record.sourcePageUrl);
  const work = new URL(record.sourceWorkUrl);
  if (page.protocol !== "https:" || work.protocol !== "https:" ||
      page.hostname !== work.hostname || !page.hostname.endsWith("wikisource.org")) {
    throw new TypeError("Las páginas de origen deben pertenecer al mismo dominio HTTPS de Wikisource.");
  }
  assertWikisourcePageUrlMatchesTitle(record.sourcePageUrl, record.parentPageTitle, "sourcePageUrl");
  assertWikisourcePageUrlMatchesTitle(record.sourceWorkUrl, record.contentPageTitle, "sourceWorkUrl");
  return record;
}

async function createPrivateWorkspace(workspacePath) {
  const absolute = resolve(workspacePath);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) {
    fail("el staging debe ser un directorio real, no un enlace simbólico.");
  }
  const root = await realpath(absolute);
  const entries = await readdir(root);
  if (entries.length > 0) {
    fail("el workspace ya contiene archivos; no se sobrescribió nada. Utiliza una ruta privada vacía.");
  }
  return root;
}

export async function acquireHumanPdCc0TestSample({
  sampleId,
  workspace = DEFAULT_HUMAN_TEST_WORKSPACE,
  catalogPath = DEFAULT_CATALOG
} = {}) {
  if (typeof sampleId !== "string" || !sampleId.trim()) {
    throw new TypeError("Debe indicarse un sampleId concreto del catálogo verificado.");
  }

  const catalogBytes = await readFile(resolve(catalogPath));
  const catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(catalogBytes));
  if (catalog?.schemaVersion !== "1.0.0" ||
      catalog?.catalogId !== "AREA2-DATA163-VERIFIED-HUMAN-LICENSED-TEST-SOURCES" ||
      !Array.isArray(catalog.sources)) {
    fail("el catálogo de fuentes no cumple el esquema registrado.");
  }
  const record = validateSourceRecord(catalog.sources.find(item => item.sampleId === sampleId));
  if (record.baseLanguage !== record.languageTag.split("-")[0]) {
    fail("el tag del registro no coincide con el idioma original declarado.");
  }

  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const target = targetCatalog.targets.find(item =>
    item.baseLanguage === record.baseLanguage && item.languageTag === record.languageTag);
  if (!target) fail("la lengua/variante no pertenece al catálogo vigente de 30/97.");

  const parentDomain = new URL(record.sourcePageUrl).hostname;
  const parent = await fetchParsedPage(
    record.parentPageTitle, parentDomain, record.expectedParentRevisionId
  );
  const renderedParent = await fetchRenderedSourcePage(
    record.sourcePageUrl, parentDomain, record.expectedParentRevisionId
  );
  const renderedLicenseText = wikisourceHtmlToText(renderedParent.html);
  const parsedLicenseText = wikisourceHtmlToText(parent.html);
  const combinedLicenseEvidence = renderedLicenseText + "\n" + parsedLicenseText + "\n" + parent.wikitext;
  assertExplicitLicenseEvidence(
    combinedLicenseEvidence,
    record.evidence.requiredPhrases,
    renderedParent.html,
    record.evidence.requiredLinks,
    record.license
  );

  const child = await fetchParsedPage(
    record.contentPageTitle, parentDomain, record.expectedContentRevisionId
  );
  const text = wikisourceHtmlToText(child.html);
  const codePoints = Array.from(text).length;
  const languageScript = record.baseLanguage === "ta" ? /\p{Script=Tamil}/u : null;
  const minimumCodePoints = record.minimumCodePoints ?? MIN_TEXT_CODE_POINTS;
  if (codePoints < minimumCodePoints) {
    fail("la página contiene " + codePoints + " puntos de código; mínimo revisado: " + minimumCodePoints + ".");
  }
  if (languageScript && !languageScript.test(text)) {
    fail("la página de contenido no contiene evidencia de escritura tamil.");
  }
  if (text.includes("CC0 1.0") && codePoints < MIN_TEXT_CODE_POINTS * 2) {
    fail("la extracción parece haber capturado solo el aviso de licencia.");
  }

  const workspaceRoot = await createPrivateWorkspace(workspace);
  const relativeTextPath = "texts/" + record.languageTag + "/" + record.sampleId + ".txt";
  const absoluteTextPath = resolve(workspaceRoot, relativeTextPath);
  if (!isWithin(workspaceRoot, absoluteTextPath)) fail("la ruta de salida sale del workspace.");
  await mkdir(dirname(absoluteTextPath), { recursive: true, mode: 0o700 });
  const textBytes = Buffer.from(text, "utf8");
  const digest = sha256(textBytes);
  await writeFile(absoluteTextPath, textBytes, { flag: "wx", mode: 0o600 });

  const manifest = {
    schemaVersion: "1.0.0",
    corpusId: "AREA2-HUMAN-AUTHORIZED-TEST-CORPUS",
    purpose: "internal-tests-only",
    rightsScope: "per-work-edition-transcription-and-jurisdiction",
    usage: {
      testOnly: true,
      product: false,
      training: false,
      gold: false,
      redistribution: false
    },
    resources: [{
      documentId: "DATA163-" + record.sampleId.toUpperCase(),
      sourceWorkId: record.sampleId.toUpperCase(),
      author: record.author,
      title: record.title,
      sourceProvider: record.provider,
      baseLanguage: record.baseLanguage,
      languageTag: record.languageTag,
      originalLanguageTag: record.originalLanguageTag,
      family: record.family,
      publicationYear: record.publicationYear,
      authorDeathYear: record.authorDeathYear,
      sourcePageUrl: record.sourcePageUrl,
      sourceWorkUrl: record.sourceWorkUrl,
      authorshipEvidenceUrl: record.evidence.authorshipEvidenceUrl,
      license: record.license,
      attribution: record.attribution ?? null,
      sourceQuality: record.sourceQuality ?? "source-specific-review-recorded",
      sourceQualityNote: record.sourceQualityNote ?? null,
      expectedCompleteness: record.expectedCompleteness ?? "complete",
      rights: {
        status: "approved",
        workBasis: record.workBasis ?? (record.license === "CC0-1.0" ? "CC0-1.0" : "public-domain"),
        editionBasis: record.editionBasis ?? (record.license === "CC0-1.0" ? "CC0-1.0" : "public-domain"),
        transcriptionBasis: record.transcriptionBasis ?? record.license,
        license: record.license,
        attribution: record.attribution ?? null,
        workStatus: "approved",
        editionStatus: "approved",
        transcriptionStatus: "approved",
        reviewerReference: record.evidence.reviewReference,
        jurisdictionCode: record.evidence.jurisdiction,
        legalBasis: record.notes,
        evidenceUrl: record.evidence.evidenceUrl,
        reviewedAt: record.evidence.reviewDate
      },
      authorship: {
        status: "human-authored",
        evidenceUrl: record.evidence.authorshipEvidenceUrl
      },
      usage: {
        testOnly: true,
        product: false,
        training: false,
        gold: false,
        redistribution: false
      },
      retrieval: {
        retrievedAt: new Date().toISOString(),
        relativePath: relativeTextPath,
        byteLength: textBytes.byteLength,
        sha256: digest
      },
      acquisitionTrace: {
        providerPageId: parent.pageId,
        providerRevisionId: parent.revisionId,
        expectedProviderRevisionId: record.expectedParentRevisionId,
        providerRevisionTimestamp: parent.revisionTimestamp,
        contentPageId: child.pageId,
        contentRevisionId: child.revisionId,
        expectedContentRevisionId: record.expectedContentRevisionId,
        contentRevisionTimestamp: child.revisionTimestamp,
        retrievedAt: child.retrievedAt,
        extraction: "MediaWiki-action-parse-html-to-UTF8-text-v1",
        license: record.license,
        attribution: record.attribution ?? null,
        expectedCompleteness: record.expectedCompleteness ?? "complete",
        licenseEvidencePhrases: record.evidence.requiredPhrases,
        licenseEvidenceCapture: "rendered-source-page-html-plus-mediawiki-parse-wikitext",
        licenseEvidencePageBytes: renderedParent.byteLength,
        licenseEvidenceContentType: renderedParent.contentType,
        licenseEvidenceRetrievedAt: renderedParent.retrievedAt,
        licenseEvidenceChecks: getCc0EvidenceDiagnostics(
          combinedLicenseEvidence,
          record.evidence.requiredPhrases,
          renderedParent.html,
          record.evidence.requiredLinks
        )
      }
    }]
  };
  await writeFile(resolve(workspaceRoot, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600
  });

  const report = await auditHumanTestCorpus({ workspace: workspaceRoot });
  return Object.freeze({
    sampleId: record.sampleId,
    workspace: workspaceRoot,
    retrievedPageCount: 2,
    observedCodePoints: codePoints,
    minimumCodePoints,
    license: record.license,
    expectedCompleteness: record.expectedCompleteness ?? "complete",
    sourceQuality: record.sourceQuality ?? "source-specific-review-recorded",
    sourceBytes: textBytes.byteLength,
    sha256Verified: true,
    rightsEvidenceMatched: true,
    licenseEvidenceMatched: true,
    cc0EvidenceMatched: record.license === "CC0-1.0",
    report
  });
}

function parseArguments(argv) {
  const args = { sampleId: null, workspace: DEFAULT_HUMAN_TEST_WORKSPACE, catalogPath: DEFAULT_CATALOG, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--help" || flag === "-h") { args.help = true; continue; }
    const value = argv[index + 1];
    if (typeof value !== "string" || !value.trim() || value.startsWith("--")) {
      throw new Error("Falta el valor de " + flag + ".");
    }
    if (flag === "--sample") args.sampleId = value;
    else if (flag === "--workspace") args.workspace = resolve(value);
    else if (flag === "--catalog") args.catalogPath = resolve(value);
    else throw new Error("Opción no reconocida: " + flag + ".");
    index += 1;
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-163 — adquiere una obra humana con derechos y licencia revisados para pruebas privadas.\\n" +
      "npm --prefix 2 run acquire:human-test-sample -- --sample ta-arignan-cc0 [--workspace PATH]\\n" +
      "El texto se guarda solo en el workspace privado; stdout contiene métricas agregadas.\\n"
    );
    return 0;
  }
  if (!args.sampleId) throw new Error("--sample es obligatorio.");
  const result = await acquireHumanPdCc0TestSample(args);
  process.stdout.write(JSON.stringify({
    sampleId: result.sampleId,
    retrievedPageCount: result.retrievedPageCount,
    observedCodePoints: result.observedCodePoints,
    sourceBytes: result.sourceBytes,
    sha256Verified: result.sha256Verified,
    rightsEvidenceMatched: result.rightsEvidenceMatched,
    report: result.report
  }, null, 2) + "\\n");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\\n");
    process.exitCode = 1;
  });
}
