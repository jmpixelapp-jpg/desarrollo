import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";

const EPUB_URL = "https://litteraturbanken.se/txt/epub/Lagerl%C3%B6fS_JerusalemI.epub";
const MAX_ARCHIVE_BYTES = 5 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 12 * 1024 * 1024;
const EXPECTED_HOST = "litteraturbanken.se";

function findEocd(buffer) {
  const lower = Math.max(0, buffer.length - 65_557);
  for (let i = buffer.length - 22; i >= lower; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) return i;
  }
  throw new Error("EPUB ZIP end-of-central-directory record not found.");
}

function readZipEntries(buffer) {
  if (buffer.length < 22 || buffer.readUInt32LE(0) !== 0x04034b50) {
    throw new Error("EPUB response is not a ZIP archive.");
  }
  const eocd = findEocd(buffer);
  const disk = buffer.readUInt16LE(eocd + 4);
  const centralDisk = buffer.readUInt16LE(eocd + 6);
  const entriesOnDisk = buffer.readUInt16LE(eocd + 8);
  const entryCount = buffer.readUInt16LE(eocd + 10);
  const centralSize = buffer.readUInt32LE(eocd + 12);
  const centralOffset = buffer.readUInt32LE(eocd + 16);
  if (disk !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount || entryCount > 5000) {
    throw new Error("EPUB uses unsupported multi-disk or ZIP64 metadata.");
  }
  if (centralOffset + centralSize > eocd) throw new Error("EPUB central directory is out of bounds.");
  const entries = new Map();
  let cursor = centralOffset;
  let totalExpanded = 0;
  for (let n = 0; n < entryCount; n += 1) {
    if (buffer.readUInt32LE(cursor) !== 0x02014b50) throw new Error("Invalid ZIP central directory entry.");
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
    if ((flags & 1) !== 0) throw new Error("Encrypted EPUB entries are not supported.");
    if (uncompressedSize > MAX_UNCOMPRESSED_BYTES) throw new Error("An EPUB entry exceeds the expansion limit.");
    totalExpanded += uncompressedSize;
    if (totalExpanded > MAX_UNCOMPRESSED_BYTES) throw new Error("EPUB total expansion exceeds the safety limit.");
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("Invalid ZIP local file header.");
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataOffset + compressedSize;
    if (dataEnd > buffer.length) throw new Error("EPUB entry data is out of bounds.");
    const compressed = buffer.subarray(dataOffset, dataEnd);
    let content;
    if (method === 0) content = Buffer.from(compressed);
    else if (method === 8) content = inflateRawSync(compressed, { maxOutputLength: MAX_UNCOMPRESSED_BYTES });
    else throw new Error("Unsupported EPUB compression method: " + method);
    if (content.length !== uncompressedSize) throw new Error("EPUB entry size mismatch.");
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

function extractText(markup) {
  const visible = markup
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/giu, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/giu, " ")
    .replace(/<[^>]+>/gu, " ");
  return decodeEntities(visible).replace(/[\t\r\n ]+/gu, " ").trim();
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
  if (!opfEntry) throw new Error("EPUB package document (.opf) not found.");
  const opf = entries.get(opfEntry).toString("utf8");
  const packageDir = opfEntry.includes("/") ? opfEntry.slice(0, opfEntry.lastIndexOf("/")) : "";
  const items = new Map();
  for (const match of opf.matchAll(/<item\b([^>]*)\/?\s*>/giu)) {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/gu)].map(m => [m[1], m[3] ?? m[4] ?? ""]));
    if (attrs.id && attrs.href) items.set(attrs.id, { path: resolveZipPath(packageDir, decodeEntities(attrs.href)), mediaType: attrs["media-type"] ?? "" });
  }
  const spineIds = [...opf.matchAll(/<itemref\b[^>]*\bid\s*=\s*("([^"]+)"|'([^']+)')[^>]*\/?\s*>/giu)].map(m => m[2] ?? m[3]);
  const spinePaths = spineIds.map(id => items.get(id)?.path).filter(Boolean);
  const htmlPaths = spinePaths.length ? spinePaths : [...items.values()].filter(x => /application\/(?:xhtml\+xml|xml)/iu.test(x.mediaType)).map(x => x.path);
  const textParts = [];
  for (const name of htmlPaths) {
    const bytes = entries.get(name);
    if (!bytes) throw new Error("EPUB spine refers to a missing document.");
    textParts.push(extractText(bytes.toString("utf8")));
  }
  const text = textParts.join("\n");
  return {
    packagePath: opfEntry,
    documentCount: htmlPaths.length,
    title: xmlText(opf, "title"),
    creator: xmlText(opf, "creator"),
    language: xmlText(opf, "language"),
    publisher: xmlText(opf, "publisher"),
    date: xmlText(opf, "date"),
    identifier: xmlText(opf, "identifier"),
    codePoints: Array.from(text).length,
    visibleTextBytes: Buffer.byteLength(text, "utf8"),
    containsExpectedTitle: /Jerusalem/iu.test(xmlText(opf, "title") + " " + text.slice(0, 8000)),
    containsExpectedAuthor: /Selma Lagerl[oö]f/iu.test(xmlText(opf, "creator") + " " + text.slice(0, 8000)),
    noSourcePassagesReturned: true
  };
}

async function main() {
  const startedAt = new Date().toISOString();
  const response = await fetch(EPUB_URL, {
    headers: { accept: "application/epub+zip,application/octet-stream;q=0.9,*/*;q=0.8", "user-agent": "MotorLiterario-DATA30-private-CC0-probe/1.0" },
    signal: AbortSignal.timeout(30_000)
  });
  const finalUrl = new URL(response.url || EPUB_URL);
  if (!response.ok || finalUrl.protocol !== "https:" || finalUrl.hostname !== EXPECTED_HOST) {
    throw new Error("Official EPUB retrieval failed or redirected outside the approved host (HTTP " + response.status + ").");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX_ARCHIVE_BYTES) throw new Error("EPUB archive size is outside the expected limit.");
  const digest = createHash("sha256").update(bytes).digest("hex");
  const entries = readZipEntries(bytes);
  if (!entries.has("mimetype")) throw new Error("EPUB mimetype marker missing.");
  const metadata = parseEpub(entries);
  const result = {
    schemaVersion: "1.0.0",
    probeId: "DATA176-LITTERATURBANKEN-SV-JERUSALEM-I-EPUB",
    startedAt,
    finishedAt: new Date().toISOString(),
    candidate: { title: "Jerusalem I. I Dalarne", author: "Selma Lagerlöf", baseLanguage: "sv", sourceEditionYear: 1901 },
    retrieval: {
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      finalHost: finalUrl.hostname,
      finalPath: finalUrl.pathname,
      archiveBytes: bytes.length,
      sha256Computed: /^[a-f0-9]{64}$/u.test(digest)
    },
    epub: metadata,
    privacy: { sourceTextIncluded: false, passageIncluded: false, digestIncluded: false, sourceWrittenToDisk: false }
  };
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  if (!metadata.containsExpectedTitle || !metadata.containsExpectedAuthor || metadata.codePoints < 100_000 || metadata.documentCount < 1) {
    throw new Error("EPUB metadata or extracted-content validation did not meet the expected conditions.");
  }
}

main().catch(error => {
  process.stderr.write((error instanceof Error ? error.message : "EPUB probe failed.") + "\n");
  process.exitCode = 1;
});
