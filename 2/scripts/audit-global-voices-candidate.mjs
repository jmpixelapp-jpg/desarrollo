import { createHash } from "node:crypto";
import { inflateRawSync } from "node:zlib";

const SOURCE_HOST = "nlp.ilsp.gr";
const SOURCE_BASE = "https://nlp.ilsp.gr/pgv/archives/";
const REGISTERED_CODES = Object.freeze({
  ar:"ara", bn:"ben", cs:"ces", da:"dan", de:"deu", el:"ell", en:"eng",
  es:"spa", fa:"fas", fil:"fil", fr:"fra", he:"heb", hi:"hin", id:"ind",
  it:"ita", ja:"jpn", ko:"kor", nl:"nld", pl:"pol", pt:"por", ro:"rum",
  ru:"rus", sv:"swe", tr:"tur", ur:"urd", zh:"zhs+zht"
});
const MAX_ARCHIVE_BYTES = 32 * 1024 * 1024;
const MAX_UNCOMPRESSED_BYTES = 128 * 1024 * 1024;
const MAX_XML_BYTES = 4 * 1024 * 1024;
const MAX_ENTRIES = 10000;

function invariant(value, message) {
  if (!value) throw new Error("DATA-30 Global Voices audit: " + message);
}

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let value = n;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
    }
    table[n] = value >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let value = 0xffffffff;
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function findEndOfCentralDirectory(buffer) {
  const minimum = Math.max(0, buffer.length - 22 - 65535);
  for (let offset = buffer.length - 22; offset >= minimum; offset -= 1) {
    if (buffer.readUInt32LE(offset) !== 0x06054b50) continue;
    const commentLength = buffer.readUInt16LE(offset + 20);
    if (offset + 22 + commentLength === buffer.length) return offset;
  }
  throw new Error("ZIP end-of-central-directory record not found.");
}

function safeArchivePath(name) {
  invariant(typeof name === "string" && name.length > 0 &&
    !name.includes("\\") && !name.includes("\0") &&
    !name.startsWith("/") && !/^[a-z]:/iu.test(name),
  "ZIP member path is absolute or unsafe.");
  const parts = name.split("/");
  invariant(parts.every((part, index) => part.length > 0 ||
    (index === parts.length - 1 && name.endsWith("/"))) &&
    parts.every(part => part !== ".." && part !== "."),
  "ZIP member path contains traversal or empty segments.");
  return parts.join("/");
}

export function readSafeZipEntries(input, {
  maxArchiveBytes = MAX_ARCHIVE_BYTES,
  maxUncompressedBytes = MAX_UNCOMPRESSED_BYTES,
  maxEntryBytes = MAX_XML_BYTES,
  maxEntries = MAX_ENTRIES
} = {}) {
  const buffer = Buffer.isBuffer(input) ? input : Buffer.from(input);
  invariant(buffer.length >= 22 && buffer.length <= maxArchiveBytes, "archive size is outside limits.");
  const eocd = findEndOfCentralDirectory(buffer);
  const diskNumber = buffer.readUInt16LE(eocd + 4);
  const centralDisk = buffer.readUInt16LE(eocd + 6);
  const diskEntries = buffer.readUInt16LE(eocd + 8);
  const totalEntries = buffer.readUInt16LE(eocd + 10);
  const centralSize = buffer.readUInt32LE(eocd + 12);
  const centralOffset = buffer.readUInt32LE(eocd + 16);
  invariant(diskNumber === 0 && centralDisk === 0 && diskEntries === totalEntries,
    "multi-disk ZIP archives are not supported.");
  invariant(totalEntries !== 0xffff && centralSize !== 0xffffffff && centralOffset !== 0xffffffff,
    "ZIP64 archives are not supported by this bounded candidate auditor.");
  invariant(totalEntries <= maxEntries && centralOffset + centralSize <= eocd &&
    centralOffset + centralSize <= buffer.length, "ZIP central directory exceeds limits.");

  const names = new Set();
  const entries = [];
  let cursor = centralOffset;
  let expandedTotal = 0;

  for (let entryNumber = 0; entryNumber < totalEntries; entryNumber += 1) {
    invariant(cursor + 46 <= buffer.length && buffer.readUInt32LE(cursor) === 0x02014b50,
      "invalid ZIP central directory entry.");
    const flags = buffer.readUInt16LE(cursor + 8);
    const method = buffer.readUInt16LE(cursor + 10);
    const expectedCrc = buffer.readUInt32LE(cursor + 16);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const uncompressedSize = buffer.readUInt32LE(cursor + 24);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const externalAttributes = buffer.readUInt32LE(cursor + 38);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const next = cursor + 46 + nameLength + extraLength + commentLength;
    invariant(next <= buffer.length && nameLength > 0, "truncated ZIP central directory.");
    const name = safeArchivePath(buffer.subarray(cursor + 46, cursor + 46 + nameLength).toString("utf8"));
    invariant(!names.has(name), "ZIP contains duplicate member names.");
    names.add(name);

    const unixMode = externalAttributes >>> 16;
    const fileType = unixMode & 0xf000;
    invariant(fileType !== 0xa000, "ZIP symbolic links are not allowed.");
    invariant(fileType === 0 || fileType === 0x8000 || fileType === 0x4000,
      "ZIP contains a non-regular special file.");
    invariant((flags & 1) === 0, "encrypted ZIP entries are not allowed.");
    invariant(method === 0 || method === 8, "unsupported ZIP compression method.");
    invariant(uncompressedSize <= maxEntryBytes && compressedSize <= maxArchiveBytes,
      "ZIP member exceeds the per-entry size limit.");
    expandedTotal += uncompressedSize;
    invariant(expandedTotal <= maxUncompressedBytes, "ZIP expanded size exceeds the archive limit.");

    const isDirectory = name.endsWith("/");
    if (!isDirectory && name.toLowerCase().endsWith(".xml")) {
      invariant(localOffset + 30 <= buffer.length &&
        buffer.readUInt32LE(localOffset) === 0x04034b50,
      "invalid ZIP local file header.");
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      invariant(localOffset + 30 + localNameLength + localExtraLength <= buffer.length,
        "ZIP local header is truncated.");
      const localName = safeArchivePath(buffer.subarray(localOffset + 30, localOffset + 30 + localNameLength).toString("utf8"));
      invariant(localName === name, "ZIP central and local member names do not match.");
      const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
      invariant(dataOffset + compressedSize <= buffer.length, "ZIP member data is truncated.");
      const compressed = buffer.subarray(dataOffset, dataOffset + compressedSize);
      let bytes;
      if (method === 0) bytes = Buffer.from(compressed);
      else bytes = inflateRawSync(compressed, { maxOutputLength: maxEntryBytes });
      invariant(bytes.length === uncompressedSize && crc32(bytes) === expectedCrc,
        "ZIP member size or CRC32 mismatch.");
      entries.push({ name, bytes });
    }
    cursor = next;
  }
  invariant(cursor === centralOffset + centralSize, "ZIP central directory size does not match its entries.");
  return { entries, entryCount: totalEntries, expandedBytes: expandedTotal };
}

const validName = /^[A-Za-z_:][A-Za-z0-9_.:-]*$/u;
function addCount(map, key) {
  map[key] = (map[key] ?? 0) + 1;
}

function validateXmlEntityReferences(value) {
  const invalid = value.replace(/&(?:amp|lt|gt|quot|apos|#[0-9]+|#x[0-9a-f]+);/giu, "");
  invariant(!invalid.includes("&"), "XML contains an invalid entity reference.");
}

function scanXml(xml) {
  invariant(typeof xml === "string" && xml.length > 0 && Buffer.byteLength(xml, "utf8") <= MAX_XML_BYTES,
    "XML is empty or exceeds the size limit.");
  invariant(!/<!DOCTYPE|<!ENTITY/iu.test(xml), "DTD and entity declarations are prohibited.");
  const tagCounts = Object.create(null);
  const attributeCounts = Object.create(null);
  const stack = [];
  let cursor = 0;
  let rootCount = 0;
  let rootStarted = false;
  let rootClosed = false;
  let textCodeUnits = 0;

  while (cursor < xml.length) {
    const lt = xml.indexOf("<", cursor);
    if (lt < 0) {
      const trailingText = xml.slice(cursor);
      validateXmlEntityReferences(trailingText);
      invariant(rootStarted || trailingText.trim().length === 0,
        "non-whitespace text appears before the XML root element.");
      invariant(!rootClosed || trailingText.trim().length === 0,
        "non-whitespace text appears after the XML root element.");
      textCodeUnits += xml.length - cursor;
      break;
    }
    const textNode = xml.slice(cursor, lt);
    validateXmlEntityReferences(textNode);
    invariant(rootStarted || textNode.trim().length === 0,
      "non-whitespace text appears before the XML root element.");
    invariant(!rootClosed || textNode.trim().length === 0,
      "non-whitespace text appears after the XML root element.");
    textCodeUnits += lt - cursor;
    if (xml.startsWith("<!--", lt)) {
      const end = xml.indexOf("-->", lt + 4);
      invariant(end >= 0, "unterminated XML comment.");
      cursor = end + 3;
      continue;
    }
    if (xml.startsWith("<![CDATA[", lt)) {
      invariant(stack.length > 0, "CDATA sections are only allowed inside the XML root.");
      const end = xml.indexOf("]]>", lt + 9);
      invariant(end >= 0, "unterminated CDATA section.");
      textCodeUnits += end - (lt + 9);
      cursor = end + 3;
      continue;
    }
    if (xml.startsWith("<?", lt)) {
      const end = xml.indexOf("?>", lt + 2);
      invariant(end >= 0, "unterminated processing instruction.");
      cursor = end + 2;
      continue;
    }
    invariant(!xml.startsWith("<!", lt), "unsupported XML declaration.");
    let i = lt + 1;
    const closing = xml[i] === "/";
    if (closing) i += 1;
    const nameStart = i;
    while (i < xml.length && /[A-Za-z0-9_.:-]/u.test(xml[i])) i += 1;
    const name = xml.slice(nameStart, i);
    invariant(validName.test(name), "invalid XML element name.");
    if (closing) {
      while (i < xml.length && /\s/u.test(xml[i])) i += 1;
      invariant(xml[i] === ">" && stack.length > 0 && stack.at(-1) === name,
        "mismatched XML closing tag.");
      stack.pop();
      if (stack.length === 0) rootClosed = true;
      cursor = i + 1;
      continue;
    }

    addCount(tagCounts, name.toLowerCase());
    if (stack.length === 0) {
      invariant(!rootClosed, "multiple top-level XML root elements are not allowed.");
      rootCount += 1;
      rootStarted = true;
    }
    let selfClosing = false;
    let startTagClosed = false;
    const attributesSeen = new Set();
    while (i < xml.length) {
      while (i < xml.length && /\s/u.test(xml[i])) i += 1;
      if (xml.startsWith("/>", i)) {
        selfClosing = true;
        startTagClosed = true;
        i += 2;
        break;
      }
      if (xml[i] === ">") {
        startTagClosed = true;
        i += 1;
        break;
      }
      const attrStart = i;
      while (i < xml.length && /[A-Za-z0-9_.:-]/u.test(xml[i])) i += 1;
      const attribute = xml.slice(attrStart, i);
      invariant(validName.test(attribute) && !attributesSeen.has(attribute),
        "invalid or duplicate XML attribute name.");
      attributesSeen.add(attribute);
      while (i < xml.length && /\s/u.test(xml[i])) i += 1;
      invariant(xml[i] === "=", "XML attribute has no equals sign.");
      i += 1;
      while (i < xml.length && /\s/u.test(xml[i])) i += 1;
      const quote = xml[i];
      invariant(quote === "'" || quote === '"', "XML attribute value is not quoted.");
      i += 1;
      const valueStart = i;
      while (i < xml.length && xml[i] !== quote) {
        invariant(xml[i] !== "<", "XML attribute contains an unescaped less-than sign.");
        i += 1;
      }
      invariant(i < xml.length, "unterminated XML attribute value.");
      validateXmlEntityReferences(xml.slice(valueStart, i));
      i += 1;
      addCount(attributeCounts, attribute.toLowerCase());
    }
    invariant(startTagClosed, "unterminated XML start tag.");
    if (!selfClosing) stack.push(name);
    else if (stack.length === 0) rootClosed = true;
    invariant(stack.length <= 128, "XML element nesting is too deep.");
    cursor = i;
  }
  invariant(rootCount === 1 && stack.length === 0 && rootClosed,
    "XML must contain exactly one balanced document root.");
  return { tagCounts, attributeCounts, textCodeUnits };
}

const TITLE_NAMES = new Set(["title", "headline"]);
const AUTHOR_NAMES = new Set(["author", "creator", "byline", "publisher"]);
const SOURCE_URL_NAMES = new Set(["url", "uri", "href", "sourceurl", "originalurl"]);
const LICENSE_NAMES = new Set(["license", "licence", "rights", "copyright"]);

export function inspectGlobalVoicesXmlArchive(entries) {
  invariant(Array.isArray(entries) && entries.length > 0, "no XML documents were found in the archive.");
  const totals = {
    documentsInspected: 0,
    documentsWithTitle: 0,
    documentsWithAuthor: 0,
    documentsWithSourceUrl: 0,
    documentsWithLicenseMetadata: 0
  };
  const tags = Object.create(null);
  const attributes = Object.create(null);

  for (const entry of entries) {
    const bytes = Buffer.isBuffer(entry.bytes) ? entry.bytes : Buffer.from(entry.bytes);
    invariant(bytes.length <= MAX_XML_BYTES, "XML member exceeds the inspection size limit.");
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const inspected = scanXml(xml);
    totals.documentsInspected += 1;
    const names = Object.keys(inspected.tagCounts);
    const attrNames = Object.keys(inspected.attributeCounts);
    if (names.includes("title") || names.includes("headline") ||
        attrNames.some(name => TITLE_NAMES.has(name))) totals.documentsWithTitle += 1;
    if (names.some(name => AUTHOR_NAMES.has(name)) ||
        attrNames.some(name => AUTHOR_NAMES.has(name))) totals.documentsWithAuthor += 1;
    if (names.some(name => SOURCE_URL_NAMES.has(name)) ||
        attrNames.some(name => SOURCE_URL_NAMES.has(name))) totals.documentsWithSourceUrl += 1;
    if (names.some(name => LICENSE_NAMES.has(name)) ||
        attrNames.some(name => LICENSE_NAMES.has(name))) totals.documentsWithLicenseMetadata += 1;
    for (const [name, count] of Object.entries(inspected.tagCounts)) addCount(tags, name);
    for (const [name, count] of Object.entries(inspected.attributeCounts)) addCount(attributes, name);
  }
  const top = map => Object.fromEntries(Object.entries(map)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40));
  const completeMetadataCoverage =
    totals.documentsWithTitle === totals.documentsInspected &&
    totals.documentsWithAuthor === totals.documentsInspected &&
    totals.documentsWithSourceUrl === totals.documentsInspected;
  return {
    ...totals,
    completeAttributionMetadataCoverage: completeMetadataCoverage,
    topElementNames: top(tags),
    topAttributeNames: top(attributes),
    rawTextRetained: false,
    documentPathsRetained: false,
    perDocumentMetadataRetained: false
  };
}

export async function auditGlobalVoicesCandidate({
  languageTag = "he",
  languageCode = "heb",
  fetchImpl = globalThis.fetch,
  maxArchiveBytes = MAX_ARCHIVE_BYTES
} = {}) {
  invariant(typeof languageTag === "string" && REGISTERED_CODES[languageTag] === languageCode,
    "language tag/code are not an exact registered base-language pair.");
  const url = new URL(languageCode + ".zip", SOURCE_BASE);
  const base = {
    sourceId: "parallel-global-voices-2016",
    languageTag,
    languageCode,
    sourceUrl: url.toString(),
    sourceLicense: "CC-BY-3.0",
    alignmentLicense: "CC-BY-4.0",
    importedDocuments: 0,
    acceptedDocuments: 0,
    optimizerSamples: 0,
    trainingEligible: false,
    rawTextPublished: false
  };
  try {
    invariant(typeof fetchImpl === "function", "fetch implementation is unavailable.");
    const response = await fetchImpl(url, { redirect: "follow", signal: AbortSignal.timeout(45000) });
    invariant(response.ok, "source returned HTTP " + response.status + ".");
    const finalUrl = new URL(response.url || url.toString());
    invariant(finalUrl.protocol === "https:" && finalUrl.hostname === SOURCE_HOST &&
      finalUrl.pathname === url.pathname,
    "source redirect left the exact official archive URL.");
    const declaredLength = Number(response.headers?.get?.("content-length") ?? 0);
    invariant(!declaredLength || (Number.isSafeInteger(declaredLength) && declaredLength > 0 &&
      declaredLength <= maxArchiveBytes), "declared archive content length exceeds limits.");
    const buffer = Buffer.from(await response.arrayBuffer());
    invariant(buffer.length > 0 && buffer.length <= maxArchiveBytes, "downloaded archive size exceeds limits.");
    const archive = readSafeZipEntries(buffer, { maxArchiveBytes });
    const inspection = inspectGlobalVoicesXmlArchive(archive.entries);
    const complete = inspection.completeAttributionMetadataCoverage;
    return {
      ...base,
      status: complete ? "archive-inspected-attribution-fields-present-review-required" :
        "archive-inspected-attribution-fields-incomplete",
      archiveSha256: sha256(buffer),
      archiveBytes: buffer.length,
      archiveEntries: archive.entryCount,
      xmlDocumentsInspected: inspection.documentsInspected,
      metadataCoverage: {
        documentsWithTitle: inspection.documentsWithTitle,
        documentsWithAuthor: inspection.documentsWithAuthor,
        documentsWithSourceUrl: inspection.documentsWithSourceUrl,
        documentsWithLicenseMetadata: inspection.documentsWithLicenseMetadata,
        completeAttributionMetadataCoverage: complete
      },
      topElementNames: inspection.topElementNames,
      topAttributeNames: inspection.topAttributeNames,
      rawTextRetained: false,
      perDocumentMetadataRetained: false,
      nextGate: complete
        ? "verify exact CC BY 3.0 notices/creator URLs per source document, deduplicate, screen privacy and quality; do not train from this audit package"
        : "candidate remains held: require title, author and original source URL in every XML document"
    };
  } catch (error) {
    return {
      ...base,
      status: "blocked-or-unavailable",
      blockReason: error instanceof Error ? error.message.slice(0, 500) : "unknown-source-audit-error",
      rawTextRetained: false,
      perDocumentMetadataRetained: false
    };
  }
}
