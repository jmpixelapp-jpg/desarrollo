#!/usr/bin/env node

const ORIGIN = "https://litteraturbanken.se";
const TITLE = "Bannlyst";
const AUTHOR = "Selma Lagerlöf";
const PAGE_ONE = ORIGIN + "/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/Bannlyst/sida/1/etext";
const BOOK_INFO = ORIGIN + "/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/Bannlyst/sida/355/etext?om-boken=";
const USER_AGENT = "MotorLiterario-DATA30-source-probe/1.0 (private technical testing; https://github.com/jmpixelapp-jpg/desarrollo)";

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/giu, " ")
    .replace(/&amp;/giu, "&")
    .replace(/&quot;/giu, '"\u0022')
    .replace(/&#39;|&apos;/giu, "'")
    .replace(/&lt;/giu, "<")
    .replace(/&gt;/giu, ">")
    .replace(/&#(\d+);/gu, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/giu, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function extractVisibleText(html) {
  const withoutActive = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/giu, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/giu, " ")
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/giu, " ");
  return decodeEntities(withoutActive.replace(/<[^>]+>/gu, " "))
    .replace(/[\t\r\n ]+/gu, " ").trim();
}

function getTitle(html) {
  const match = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  return match ? extractVisibleText(match[1]).slice(0, 240) : "";
}

function collectRelevantClasses(html) {
  const found = new Set();
  for (const match of html.matchAll(/\bclass=(?:"([^"]+)"|'([^']+)')/giu)) {
    for (const token of (match[1] ?? match[2] ?? "").split(/\s+/u)) {
      if (/(text|page|book|etext|content|work|body|reader)/iu.test(token)) found.add(token);
    }
  }
  return [...found].slice(0, 60);
}

async function fetchPage(label, url) {
  const requested = new URL(url);
  const response = await fetch(requested, {
    headers: { accept: "text/html,application/xhtml+xml", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(25_000)
  });
  const finalUrl = new URL(response.url || requested.href);
  const contentType = response.headers.get("content-type") || "";
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "litteraturbanken.se") {
    throw new Error(label + ": redirect fuera del host autorizado.");
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.byteLength > 5 * 1024 * 1024) throw new Error(label + ": respuesta mayor que 5 MiB.");
  const html = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (!response.ok) throw new Error(label + ": HTTP " + response.status + ".");
  if (!/text\/html|application\/xhtml\+xml/iu.test(contentType)) {
    throw new Error(label + ": tipo de contenido inesperado: " + contentType + ".");
  }
  const text = extractVisibleText(html);
  return {
    label, status: response.status, contentType, byteLength: bytes.byteLength,
    visibleCodePoints: Array.from(text).length, title: getTitle(html),
    includesBookTitle: text.includes(TITLE), includesAuthor: text.includes(AUTHOR),
    includesCc0: /CC0/iu.test(text),
    includesEdition1918: /Albert Bonniers förlag, Stockholm 1918/iu.test(text),
    claimsNoTextChanges: /Inga ändringar har gjorts mot orginalet/iu.test(text),
    visibleEditorialComparisonRows: (text.match(/\b\d{1,4}\s+\|/gu) || []).length,
    relevantHtmlClasses: collectRelevantClasses(html),
    contentIncludedInReport: false
  };
}

async function main() {
  const startedAt = new Date().toISOString();
  const pages = await Promise.all([
    fetchPage("page-one", PAGE_ONE),
    fetchPage("book-info-and-final-page", BOOK_INFO)
  ]);
  const [contentPage, infoPage] = pages;
  const result = {
    schemaVersion: "1.0.0", probeId: "DATA175-LITTERATURBANKEN-SV-BANNLYST",
    startedAt, finishedAt: new Date().toISOString(),
    candidate: { title: TITLE, author: AUTHOR, baseLanguage: "sv", sourceEditionYear: 1918 },
    pages,
    checks: {
      bothPagesRetrieved: pages.length === 2 && pages.every(x => x.status === 200),
      pageOneContainsWorkAndAuthor: contentPage.includesBookTitle && contentPage.includesAuthor,
      metadataContainsCc0: infoPage.includesCc0,
      metadataIdentifies1918Edition: infoPage.includesEdition1918,
      metadataHasNoChangesStatement: infoPage.claimsNoTextChanges,
      editorialComparisonRowsDetected: infoPage.visibleEditorialComparisonRows
    },
    privacy: { sourceTextIncluded: false, titleAndAuthorArePublicMetadata: true, sourcePassagesIncluded: false }
  };
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (!result.checks.bothPagesRetrieved || !result.checks.pageOneContainsWorkAndAuthor ||
      !result.checks.metadataContainsCc0 || !result.checks.metadataIdentifies1918Edition) {
    process.exitCode = 1;
  }
}

main().catch(error => {
  process.stderr.write((error instanceof Error ? error.message : "Probe fallido.") + "\n");
  process.exitCode = 1;
});
