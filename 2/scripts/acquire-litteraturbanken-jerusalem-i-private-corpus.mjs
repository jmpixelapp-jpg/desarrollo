#!/usr/bin/env node
/**
 * DATA-176 — Litteraturbanken CC0 EPUB acquisition to private test staging.
 * Source data are never written to DATA-30 or printed to logs.
 */
import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditHumanTestCorpus } from "./audit-human-test-corpus.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_WORKSPACE = resolve(SCRIPT_DIR, "../.private-human-test-corpus/litteraturbanken-jerusalem-i");
const REVIEWED_CATALOG = resolve(SCRIPT_DIR, "../data/human-test-corpus/verified-external-source-catalog.json");
const EPUB_URL = "https://litteraturbanken.se/txt/epub/Lagerl%C3%B6fS_JerusalemI.epub";
const SOURCE_PAGE = "https://litteraturbanken.se/f%C3%B6rfattare/Lagerl%C3%B6fS/titlar/JerusalemI/";
const SOURCE_URN = "https://urn.kb.se/resolve?urn=urn:nbn:se:lb-lb53884-etext";
const AUTHOR_EVIDENCE = "https://www.svenskaakademien.se/svenska-akademien/ledamotsregister/selma-lagerl%C3%B6f";
const LAW_EVIDENCE = "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm";
const MAX_ARCHIVE_BYTES = 5 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 12 * 1024 * 1024;
const SAMPLE_ID = "sv-jerusalem-i-lagerlof-1901-cc0";
const DOCUMENT_ID = "DATA176-SV-LAGERLOF-JERUSALEM-I-1901";
const SOURCE_WORK_ID = "LAGERLOF-JERUSALEM-I-DALARNE-1901";
const USAGE = Object.freeze({ testOnly: true, product: false, training: false, gold: false, redistribution: false });


async function loadReviewedSourceRecord() {
  let catalog;
  try {
    catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(await readFile(REVIEWED_CATALOG)));
  } catch {
    throw new Error("DATA-176: reviewed source catalog is missing or is not valid UTF-8 JSON.");
  }
  if (catalog?.schemaVersion !== "1.0.0" ||
      catalog?.catalogId !== "AREA2-DATA163-VERIFIED-EXTERNAL-PD-CC0-TEST-SOURCES" ||
      catalog?.purpose !== "private-technical-tests-only" || !Array.isArray(catalog.sources)) {
    throw new Error("DATA-176: source catalog does not carry the reviewed private-test contract.");
  }
  const matches = catalog.sources.filter(item => item.sampleId === SAMPLE_ID);
  if (matches.length !== 1) throw new Error("DATA-176: the Swedish sample has no unique reviewed catalog record.");
  const source = matches[0];
  const usage = source.usage;
  if (source.provider !== "Litteraturbanken" ||
      source.sourceArtifactUrl !== EPUB_URL ||
      source.sourcePageUrl !== SOURCE_PAGE ||
      source.sourceWorkUrl !== SOURCE_URN ||
      source.baseLanguage !== "sv" || source.languageTag !== "sv" ||
      source.originalLanguageTag !== "sv" ||
      source.rightsStatus !== "approved-for-private-technical-tests-only" ||
      source.rightsBases?.work !== "public-domain" ||
      source.rightsBases?.edition !== "public-domain" ||
      source.rightsBases?.transcription !== "CC0-1.0" ||
      source.jurisdictionCode !== "BR" ||
      typeof source.rightsReviewReference !== "string" || !source.rightsReviewReference ||
      !usage || usage.testOnly !== true || usage.product !== false ||
      usage.training !== false || usage.gold !== false || usage.redistribution !== false ||
      usage.data30Admission !== false) {
    throw new Error("DATA-176: the Swedish source no longer matches its source-specific rights, language or usage review.");
  }
  return source;
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function findEocd(buffer) {
  const lower = Math.max(0, buffer.length - 65_557);
  for (let i = buffer.length - 22; i >= lower; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error("DATA-176: EPUB ZIP end-of-central-directory record not found.");
}

function readZipEntries(buffer) {
  if (buffer.length < 22 || buffer.readUInt32LE(0) !== 0x04034b50) {
    throw new Error("DATA-176: response is not an EPUB ZIP archive.");
  }
  const eocd = findEocd(buffer);
  const disk = buffer.readUInt16LE(eocd + 4);
  const centralDisk = buffer.readUInt16LE(eocd + 6);
  const entriesOnDisk = buffer.readUInt16LE(eocd + 8);
  const entryCount = buffer.readUInt16LE(eocd + 10);
  const centralSize = buffer.readUInt32LE(eocd + 12);
  const centralOffset = buffer.readUInt32LE(eocd + 16);
  if (disk !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount || entryCount > 5_000) {
    throw new Error("DATA-176: unsupported multi-disk or ZIP64 EPUB metadata.");
  }
  if (centralOffset + centralSize > eocd) throw new Error("DATA-176: EPUB central directory is out of bounds.");
  const entries = new Map();
  let cursor = centralOffset;
  let totalExpanded = 0;
  for (let n = 0; n < entryCount; n += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error("DATA-176: invalid ZIP central directory entry.");
    const flags = buffer.readUInt16LE(cursor + 8);
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString("utf8", cursor + 46, cursor + 46 + nameLength);
    cursor += 46 + nameLength + extraLength + commentLength;
    if ((flags & 1) !== 0) throw new Error("DATA-176: encrypted EPUB entries are not supported.");
    if (uncompressedSize > MAX_UNCOMPRESSED_BYTES) throw new Error("DATA-176: EPUB entry exceeds the expansion limit.");
    totalExpanded += uncompressedSize;
    if (totalExpanded > MAX_UNCOMPRESSED_BYTES) throw new Error("DATA-176: EPUB total expansion exceeds the safety limit.");
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("DATA-176: invalid ZIP local file header.");
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataOffset + compressedSize;
    if (dataEnd > buffer.length) throw new Error("DATA-176: EPUB entry data is out of bounds.");
    const compressed = buffer.subarray(dataOffset, dataEnd);
    let content;
    if (method === 0) content = Buffer.from(compressed);
    else if (method === 8) content = inflateRawSync(compressed, { maxOutputLength: MAX_UNCOMPRESSED_BYTES });
    else throw new Error("DATA-176: unsupported EPUB compression method " + method + ".");
    if (content.length !== uncompressedSize) throw new Error("DATA-176: EPUB entry size mismatch.");
    entries.set(name, content);
  }
  return entries;
}

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/giu, " ")
    .replace(/&amp;/giu, "&")
    .replace(/&quot;/giu, '"')
    .replace(/&#39;|&apos;/giu, "'")
    .replace(/&lt;/giu, "<")
    .replace(/&gt;/giu, ">")
    .replace(/&#(\d+);/gu, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/giu, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function xmlText(xml, localName) {
  const re = new RegExp("<(?:[\\w.-]+:)?" + localName + "\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?" + localName + ">", "iu");
  const match = xml.match(re);
  return match ? decodeEntities(match[1].replace(/<[^>]+>/gu, " ")).replace(/\s+/gu, " ").trim() : "";
}

function extractStructuredText(markup) {
  return decodeEntities(markup
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/giu, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/giu, " ")
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/giu, " ")
    .replace(/<br\b[^>]*\/?>/giu, "\n")
    .replace(/<\/(?:p|h[1-6]|li|blockquote|div|section|article|tr|td|th)>/giu, "\n\n")
    .replace(/<[^>]+>/gu, " "))
    .replace(/\r\n?/gu, "\n")
    .replace(/\u00a0/gu, " ")
    .replace(/[ \t]+\n/gu, "\n")
    .replace(/\n[ \t]+/gu, "\n")
    .replace(/[ \t]{2,}/gu, " ")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}

function resolveZipPath(basePath, relativePath) {
  const parts = (basePath ? basePath + "/" : "").concat(relativePath).split("/");
  const out = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop(); else out.push(part);
  }
  return out.join("/");
}

function parseEpub(entries) {
  const opfEntry = [...entries.keys()].find(name => name.toLowerCase().endsWith(".opf"));
  if (!opfEntry) throw new Error("DATA-176: EPUB package document (.opf) not found.");
  const opf = entries.get(opfEntry).toString("utf8");
  const packageDir = opfEntry.includes("/") ? opfEntry.slice(0, opfEntry.lastIndexOf("/")) : "";
  const items = new Map();
  for (const match of opf.matchAll(/<item\b([^>]*)\/?\s*>/giu)) {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/gu)].map(m => [m[1], m[3] ?? m[4] ?? ""]));
    if (attrs.id && attrs.href) {
      items.set(attrs.id, {
        path: resolveZipPath(packageDir, decodeEntities(attrs.href)),
        mediaType: attrs["media-type"] ?? "",
        properties: attrs.properties ?? ""
      });
    }
  }
  const spineIds = [...opf.matchAll(/<itemref\b[^>]*\bidref\s*=\s*("([^"]+)"|'([^']+)')[^>]*\/?\s*>/giu)].map(m => m[2] ?? m[3]);
  const spinePaths = spineIds
    .map(id => items.get(id))
    .filter(item => item && !item.properties.split(/\s+/u).includes("nav"))
    .map(item => item.path);
  if (spinePaths.length === 0) throw new Error("DATA-176: EPUB reading order (spine) is empty.");
  const textParts = [];
  for (const name of spinePaths) {
    const bytes = entries.get(name);
    if (!bytes) throw new Error("DATA-176: EPUB spine refers to a missing XHTML document.");
    textParts.push(extractStructuredText(bytes.toString("utf8")));
  }
  const text = textParts.filter(Boolean).join("\n\n");
  const metadata = {
    packagePath: opfEntry,
    documentCount: spinePaths.length,
    title: xmlText(opf, "title"),
    author: xmlText(opf, "creator"),
    language: xmlText(opf, "language"),
    publisher: xmlText(opf, "publisher"),
    date: xmlText(opf, "date"),
    identifier: xmlText(opf, "identifier"),
    codePoints: Array.from(text).length,
    preparedBytes: Buffer.byteLength(text, "utf8")
  };
  if (!/Jerusalem/iu.test(metadata.title) || !/Selma Lagerl[oö]f/iu.test(metadata.author) ||
      !/^sv(?:$|-)/iu.test(metadata.language) || metadata.codePoints < 100_000) {
    throw new Error("DATA-176: EPUB bibliographic metadata, language or text volume did not pass.");
  }
  return { metadata, text };
}

async function parseArguments(argv) {
  const result = { workspace: DEFAULT_WORKSPACE };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--workspace" && argv[i + 1] && !argv[i + 1].startsWith("--")) {
      result.workspace = resolve(argv[i + 1]);
      i += 1;
    } else {
      throw new Error("DATA-176: only --workspace PATH is supported.");
    }
  }
  return result;
}

export async function acquireLitteraturbankenJerusalemI({ workspace = DEFAULT_WORKSPACE } = {}) {
  await loadReviewedSourceRecord();
  const workspaceRoot = resolve(workspace);
  await mkdir(workspaceRoot, { recursive: true, mode: 0o700 });
  const response = await fetch(EPUB_URL, {
    headers: { accept: "application/epub+zip,application/octet-stream;q=0.9,*/*;q=0.8", "user-agent": "MotorLiterario-DATA30-private-CC0-acquisition/1.0" },
    signal: AbortSignal.timeout(30_000)
  });
  const finalUrl = new URL(response.url || EPUB_URL);
  if (!response.ok || finalUrl.protocol !== "https:" || finalUrl.hostname !== "litteraturbanken.se" ||
      finalUrl.pathname !== "/txt/epub/Lagerl%C3%B6fS_JerusalemI.epub") {
    throw new Error("DATA-176: official EPUB retrieval failed or left the reviewed URL (HTTP " + response.status + ").");
  }
  const archiveBytes = Buffer.from(await response.arrayBuffer());
  if (archiveBytes.length === 0 || archiveBytes.length > MAX_ARCHIVE_BYTES) {
    throw new Error("DATA-176: EPUB archive size is outside the reviewed limit.");
  }
  const archiveSha256 = sha256(archiveBytes);
  const entries = readZipEntries(archiveBytes);
  if (entries.get("mimetype")?.toString("utf8") !== "application/epub+zip") {
    throw new Error("DATA-176: EPUB mimetype marker is missing or invalid.");
  }
  const { metadata, text } = parseEpub(entries);
  const textBytes = Buffer.from(text, "utf8");
  const textSha256 = sha256(textBytes);
  const relativeTextPath = "texts/sv/" + DOCUMENT_ID + ".txt";
  const absoluteTextPath = resolve(workspaceRoot, relativeTextPath);
  if (!isWithin(workspaceRoot, absoluteTextPath)) throw new Error("DATA-176: prepared text path leaves private workspace.");
  await mkdir(dirname(absoluteTextPath), { recursive: true, mode: 0o700 });
  await writeFile(absoluteTextPath, textBytes, { flag: "wx", mode: 0o600 });

  const retrievedAt = new Date().toISOString();
  const reviewedAt = "2026-12-04T00:00:00Z";
  const manifest = {
    schemaVersion: "1.0.0",
    corpusId: "AREA2-HUMAN-PD-CC0-TEST-CORPUS",
    purpose: "internal-tests-only",
    rightsScope: "per-work-edition-transcription-and-jurisdiction",
    usage: USAGE,
    sourceArtifact: {
      provider: "Litteraturbanken",
      sourceUrl: EPUB_URL,
      archiveBytes: archiveBytes.length,
      archiveSha256,
      format: "EPUB",
      officialPage: SOURCE_PAGE,
      stableUrn: SOURCE_URN
    },
    resources: [{
      documentId: DOCUMENT_ID,
      sourceWorkId: SOURCE_WORK_ID,
      author: "Selma Lagerlöf",
      title: "Jerusalem I. I Dalarne",
      sourceProvider: "Litteraturbanken",
      baseLanguage: "sv",
      languageTag: "sv",
      originalLanguageTag: "sv",
      family: "literary-corpus",
      publicationYear: 1901,
      authorDeathYear: 1940,
      sourcePageUrl: SOURCE_PAGE,
      sourceWorkUrl: SOURCE_URN,
      authorshipEvidenceUrl: AUTHOR_EVIDENCE,
      rights: {
        status: "approved",
        workBasis: "public-domain",
        editionBasis: "public-domain",
        transcriptionBasis: "CC0-1.0",
        workStatus: "approved",
        editionStatus: "approved",
        transcriptionStatus: "approved",
        reviewerReference: "DATA176-SV-LAGERLOF-JERUSALEM-I-1901-BR-LIFETIME-70",
        jurisdictionCode: "BR",
        legalBasis: "Brazil Lei 9.610/1998 art. 41: the patrimonial term lasts 70 years from 1 January following the author's death. Selma Lagerlöf died on 16 March 1940, so the term ended 31 December 2010 and the work entered the public domain in Brazil on 1 January 2011. Litteraturbanken identifies the 1901 Stockholm edition as free from known copyright restrictions and declares the e-book CC0 1.0. This is a documented project screening, not a legal opinion.",
        evidenceUrl: SOURCE_PAGE,
        reviewedAt
      },
      authorship: {
        status: "human-authored",
        evidenceUrl: AUTHOR_EVIDENCE
      },
      usage: USAGE,
      sourceEditionYear: 1901,
      sourceQuality: "Litteraturbanken curated e-text based on a 1901 printed edition; source's general statement says e-texts are carefully proofread; no independent native review for this project.",
      retrieval: {
        retrievedAt,
        relativePath: relativeTextPath,
        byteLength: textBytes.length,
        sha256: textSha256,
        sourceArtifactUrl: EPUB_URL,
        sourceArtifactByteLength: archiveBytes.length,
        sourceArtifactSha256: archiveSha256,
        preparedFormat: "plain-text-preserved-paragraph-boundaries"
      }
    }]
  };
  await writeFile(resolve(workspaceRoot, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  const report = await auditHumanTestCorpus({ workspace: workspaceRoot });
  return {
    sampleId: "sv-jerusalem-i-lagerlof-1901-cc0",
    baseLanguage: "sv",
    sourceEditionYear: 1901,
    sourceArtifactBytes: archiveBytes.length,
    preparedBytes: textBytes.length,
    observedCodePoints: metadata.codePoints,
    spineDocumentCount: metadata.documentCount,
    sha256Verified: true,
    report
  };
}

async function main(argv = process.argv.slice(2)) {
  const args = await parseArguments(argv);
  const result = await acquireLitteraturbankenJerusalemI(args);
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(() => {}).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "DATA-176 acquisition failed.") + "\n");
    process.exitCode = 1;
  });
}
