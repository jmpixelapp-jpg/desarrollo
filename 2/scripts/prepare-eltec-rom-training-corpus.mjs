import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MANIFEST_PATH = resolve(SCRIPT_DIR, "../data/external-training-sources/eltec-rom-v0.9.0.manifest.json");
export const DEFAULT_OUTPUT_ROOT = resolve(SCRIPT_DIR, "../.private-training-corpus/eltec-rom/v0.9.0");

const EXPECTED_REPOSITORY = "COST-ELTeC/ELTeC-rom";
const EXPECTED_LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";
const USER_AGENT = "DATA-241-ELTeC-ROM/1.0 (+https://github.com/jmpixelapp-jpg/desarrollo)";
const IGNORED_BODY_TAGS = new Set([
  "note", "fw", "figure", "figDesc", "graphic", "pb", "milestone",
  "table", "tableHead", "tableRow", "tableCell", "bibl"
]);

function normalizeWhitespace(value) {
  return value.normalize("NFC").replace(/[\s\p{Z}]+/gu, " ").trim();
}

export function decodeXmlEntities(value) {
  if (typeof value !== "string") throw new TypeError("El contenido XML debe ser texto.");
  const allowed = new Set(["amp", "lt", "gt", "quot", "apos"]);
  for (const match of value.matchAll(/&([^;\s<&]+);/gu)) {
    const entity = match[1];
    if (allowed.has(entity)) continue;
    if (/^#\d+$/u.test(entity)) {
      const codePoint = Number(entity.slice(1));
      if (!Number.isInteger(codePoint) || codePoint < 1 || codePoint > 0x10ffff ||
          (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        throw new Error("Entidad XML numérica fuera de rango.");
      }
      continue;
    }
    if (/^#x[0-9a-f]+$/iu.test(entity)) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      if (!Number.isInteger(codePoint) || codePoint < 1 || codePoint > 0x10ffff ||
          (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        throw new Error("Entidad XML hexadecimal fuera de rango.");
      }
      continue;
    }
    throw new Error("Entidad XML no permitida: " + entity + ".");
  }
  if (/&(?!#\d+;|#x[0-9a-f]+;|amp;|lt;|gt;|quot;|apos;)/iu.test(value)) {
    throw new Error("Referencia de entidad XML sin terminar o no permitida.");
  }
  return value.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/giu, (whole, entity) => {
    if (entity === "amp") return "&";
    if (entity === "lt") return "<";
    if (entity === "gt") return ">";
    if (entity === "quot") return "\"";
    if (entity === "apos") return "'";
    const codePoint = entity[0] === "#"
      ? (entity[1].toLowerCase() === "x"
        ? Number.parseInt(entity.slice(2), 16)
        : Number(entity.slice(1)))
      : NaN;
    return String.fromCodePoint(codePoint);
  });
}

function findTagEnd(xml, startIndex) {
  let quote = null;
  for (let index = startIndex + 1; index < xml.length; index += 1) {
    const character = xml[index];
    if (quote !== null) {
      if (character === quote) quote = null;
    } else if (character === "\"" || character === "'") {
      quote = character;
    } else if (character === ">") {
      return index;
    }
  }
  throw new Error("Etiqueta XML sin cierre.");
}

function parseAttributes(source, label) {
  const attributes = Object.create(null);
  let remaining = source.trim();
  while (remaining.length > 0) {
    const match = remaining.match(/^([A-Za-z_:][A-Za-z0-9_.:-]*)\s*=\s*("(?:[^"]*)"|'(?:[^']*)')\s*/u);
    if (!match) throw new Error("Atributo XML mal formado en " + label + ".");
    const name = match[1];
    if (Object.hasOwn(attributes, name)) throw new Error("Atributo XML duplicado en " + label + ".");
    attributes[name] = decodeXmlEntities(match[2].slice(1, -1));
    remaining = remaining.slice(match[0].length);
  }
  return attributes;
}

function finishParagraph(chunks, paragraphs, minimumCodePoints) {
  const text = normalizeWhitespace(chunks.join(""));
  if ([...text].length >= minimumCodePoints) paragraphs.push(text);
}

export function extractTeiBodyParagraphs(xml, options = {}) {
  if (typeof xml !== "string" || xml.length === 0) {
    throw new TypeError("El documento TEI debe ser texto UTF-8 no vacío.");
  }
  if (Buffer.byteLength(xml, "utf8") > 5 * 1024 * 1024) {
    throw new Error("El documento TEI supera el límite de 5 MiB.");
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/iu.test(xml)) {
    throw new Error("DTD y entidades externas/internas están prohibidas.");
  }
  const minimumCodePoints = options.minimumParagraphCodePoints ?? 1;
  if (!Number.isInteger(minimumCodePoints) || minimumCodePoints < 1 || minimumCodePoints > 10000) {
    throw new RangeError("minimumParagraphCodePoints debe estar entre 1 y 10000.");
  }

  const paragraphs = [];
  const stack = [];
  let currentParagraph = null;
  let language = null;
  let cursor = 0;

  const appendText = rawText => {
    const frame = stack[stack.length - 1];
    if (currentParagraph !== null && frame?.insideParagraph && !frame.ignored) {
      currentParagraph.push(decodeXmlEntities(rawText));
    }
  };

  while (cursor < xml.length) {
    const opening = xml.indexOf("<", cursor);
    if (opening < 0) {
      appendText(xml.slice(cursor));
      cursor = xml.length;
      break;
    }
    if (opening > cursor) appendText(xml.slice(cursor, opening));

    if (xml.startsWith("<!--", opening)) {
      const close = xml.indexOf("-->", opening + 4);
      if (close < 0) throw new Error("Comentario XML sin cierre.");
      cursor = close + 3;
      continue;
    }
    if (xml.startsWith("<![CDATA[", opening)) {
      const close = xml.indexOf("]]>", opening + 9);
      if (close < 0) throw new Error("CDATA XML sin cierre.");
      appendText(xml.slice(opening + 9, close));
      cursor = close + 3;
      continue;
    }
    if (xml.startsWith("<?", opening)) {
      const close = xml.indexOf("?>", opening + 2);
      if (close < 0) throw new Error("Instrucción de procesamiento XML sin cierre.");
      cursor = close + 2;
      continue;
    }
    if (xml.startsWith("<!", opening)) {
      throw new Error("Declaración XML no admitida; DTD y declaraciones externas están bloqueadas.");
    }

    const end = findTagEnd(xml, opening);
    const token = xml.slice(opening + 1, end).trim();
    const closing = token.startsWith("/");
    if (closing) {
      const name = token.slice(1).trim();
      if (!/^[A-Za-z_:][A-Za-z0-9_.:-]*$/u.test(name)) {
        throw new Error("Etiqueta de cierre XML no válida.");
      }
      const frame = stack.pop();
      if (!frame || frame.name !== name) {
        throw new Error("Estructura XML no balanceada al cerrar " + name + ".");
      }
      if (frame.isParagraph) {
        finishParagraph(currentParagraph ?? [], paragraphs, minimumCodePoints);
        currentParagraph = null;
      }
      cursor = end + 1;
      continue;
    }

    const selfClosing = token.endsWith("/");
    const body = selfClosing ? token.slice(0, -1).trim() : token;
    const nameMatch = body.match(/^([A-Za-z_:][A-Za-z0-9_.:-]*)([\s\S]*)$/u);
    if (!nameMatch) throw new Error("Etiqueta de apertura XML no válida.");
    const name = nameMatch[1];
    const localName = name.includes(":") ? name.slice(name.lastIndexOf(":") + 1) : name;
    const attributes = parseAttributes(nameMatch[2], name);
    if (language === null && localName === "TEI") {
      language = attributes["xml:lang"] ?? attributes.lang ?? null;
    }

    const parent = stack[stack.length - 1];
    const inBody = localName === "body" || Boolean(parent?.inBody);
    const ignored = Boolean(parent?.ignored) || IGNORED_BODY_TAGS.has(localName);
    const isParagraph = localName === "p" && inBody && !ignored;
    if (isParagraph) {
      if (currentParagraph !== null) throw new Error("No se permiten párrafos TEI anidados.");
      currentParagraph = [];
    }

    const insideParagraph = isParagraph || Boolean(parent?.insideParagraph);
    if (localName === "lb" && currentParagraph !== null && insideParagraph && !ignored &&
        attributes.break !== "no") {
      currentParagraph.push(" ");
    }

    const frame = { name, inBody, insideParagraph, ignored, isParagraph };
    if (!selfClosing) {
      stack.push(frame);
    } else if (isParagraph) {
      finishParagraph(currentParagraph ?? [], paragraphs, minimumCodePoints);
      currentParagraph = null;
    }
    cursor = end + 1;
  }

  if (stack.length !== 0 || currentParagraph !== null) {
    throw new Error("El documento TEI terminó con etiquetas o párrafos sin cerrar.");
  }
  if (language !== "ro") {
    throw new Error("Idioma TEI no admitido: se esperaba ro y se recibió " + String(language) + ".");
  }
  if (paragraphs.length === 0) throw new Error("El cuerpo TEI no contiene párrafos utilizables.");
  return Object.freeze({
    language,
    paragraphs: Object.freeze(paragraphs),
    text: paragraphs.join("\n")
  });
}

function getAttribute(attributeText, name) {
  for (const match of attributeText.matchAll(/([A-Za-z_:][A-Za-z0-9_.:-]*)\s*=\s*("[^"]*"|'[^']*')/gu)) {
    if (match[1] === name) return decodeXmlEntities(match[2].slice(1, -1));
  }
  return null;
}

function getFirstElementText(scope, localName) {
  const expression = localName === "title"
    ? /<(?:[A-Za-z_][\w.-]*:)?title\b[^>]*>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?title\s*>/iu
    : localName === "author"
      ? /<(?:[A-Za-z_][\w.-]*:)?author\b[^>]*>([\s\S]*?)<\/(?:[A-Za-z_][\w.-]*:)?author\s*>/iu
      : null;
  if (!expression) throw new Error("Campo TEI no admitido: " + localName + ".");
  const match = scope.match(expression);
  return match
    ? normalizeWhitespace(decodeXmlEntities(match[1].replace(/<[^>]*>/gu, " ")))
    : "";
}

function extractTeiMetadata(xml) {
  const rootMatch = xml.match(/<TEI\b([^>]*)>/iu);
  if (!rootMatch) throw new Error("No se encontró el elemento TEI raíz.");
  const language = getAttribute(rootMatch[1], "xml:lang") ?? getAttribute(rootMatch[1], "lang");
  const titleStatement = xml.match(/<titleStmt\b[^>]*>([\s\S]*?)<\/titleStmt>/iu)?.[1] ?? "";
  const sourceDescription = xml.match(/<sourceDesc\b[^>]*>([\s\S]*?)<\/sourceDesc>/iu)?.[1] ?? "";
  const firstEdition = [...sourceDescription.matchAll(/<bibl\b([^>]*)>([\s\S]*?)<\/bibl>/giu)]
    .find(match => getAttribute(match[1], "type") === "firstEdition");
  const firstEditionContent = firstEdition?.[2] ?? "";
  const dateMatch = firstEditionContent.match(/<date\b([^>]*)>([\s\S]*?)<\/date>/iu);
  const dateValue = dateMatch
    ? (getAttribute(dateMatch[1], "when") ?? normalizeWhitespace(
      decodeXmlEntities(dateMatch[2].replace(/<[^>]*>/gu, " "))
    ))
    : "";
  const yearMatch = dateValue.match(/\b(?:17|18|19|20)\d{2}\b/u);
  const publicationStatement = xml.match(/<publicationStmt\b[^>]*>([\s\S]*?)<\/publicationStmt>/iu)?.[1] ?? "";
  const availability = publicationStatement.match(/<availability\b[^>]*>([\s\S]*?)<\/availability>/iu)?.[1] ?? "";
  const licenceTag = availability.match(/<(?:[A-Za-z_][\w.-]*:)?licence\b([^>]*)>/iu);
  const licenseUrl = licenceTag ? getAttribute(licenceTag[1], "target") : null;

  return Object.freeze({
    language,
    title: getFirstElementText(titleStatement, "title"),
    creator: getFirstElementText(titleStatement, "author") || "Unknown",
    firstEditionYear: yearMatch ? Number(yearMatch[0]) : null,
    licenseUrl
  });
}

export function gitBlobSha1(bytes) {
  const buffer = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
  return createHash("sha1").update("blob " + buffer.length + "\0", "utf8").update(buffer).digest("hex");
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

export function validateEltecRomManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new TypeError("El manifiesto ELTeC-ROM debe ser un objeto JSON.");
  }
  if (manifest.schemaVersion !== "1.0.0" || manifest.datasetId !== "eltec-rom" ||
      manifest.repository !== EXPECTED_REPOSITORY || manifest.release !== "v0.9.0" ||
      manifest.languageTag !== "ro" || manifest.markupLicense !== "CC-BY-4.0" ||
      manifest.markupLicenseUrl !== EXPECTED_LICENSE_URL) {
    throw new Error("El manifiesto no corresponde al perfil de fuente ELTeC-ROM v0.9.0 aprobado.");
  }
  if (!/^[0-9a-f]{40}$/u.test(manifest.commitSha ?? "") ||
      !/^[0-9a-f]{40}$/u.test(manifest.treeSha ?? "")) {
    throw new Error("El manifiesto no contiene un pin Git de 40 caracteres válido.");
  }
  if (!manifest.readme || manifest.readme.path !== "README.md" ||
      !/^[0-9a-f]{40}$/u.test(manifest.readme.gitBlobSha1 ?? "") ||
      !Number.isInteger(manifest.readme.sizeBytes) || manifest.readme.sizeBytes < 1) {
    throw new Error("La evidencia README del manifiesto está incompleta.");
  }
  if (!Array.isArray(manifest.files) || manifest.files.length === 0 || manifest.files.length > 150) {
    throw new Error("El manifiesto debe incluir entre 1 y 150 archivos.");
  }
  const seen = new Set();
  let totalBytes = 0;
  for (const [index, file] of manifest.files.entries()) {
    if (!file || typeof file !== "object" ||
        !/^level1\/ROM\d{3}\.xml$/u.test(file.path ?? "") ||
        !/^[0-9a-f]{40}$/u.test(file.gitBlobSha1 ?? "") ||
        !Number.isInteger(file.sizeBytes) || file.sizeBytes < 1 || file.sizeBytes > 5 * 1024 * 1024) {
      throw new Error("Entrada no válida en manifest.files[" + index + "].");
    }
    if (seen.has(file.path)) throw new Error("Ruta duplicada en el manifiesto: " + file.path + ".");
    seen.add(file.path);
    totalBytes += file.sizeBytes;
  }
  if (totalBytes > 50 * 1024 * 1024) throw new Error("El manifiesto supera el presupuesto total de 50 MiB.");
  return Object.freeze({
    fileCount: manifest.files.length,
    totalBytes,
    files: Object.freeze(manifest.files.map(file => Object.freeze({ ...file })))
  });
}

async function delay(milliseconds) {
  await new Promise(resolvePromise => setTimeout(resolvePromise, milliseconds));
}

async function fetchBytes(url, options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 20000;
  const maxRetries = options.maxRetries ?? 2;
  const sleep = options.sleep ?? delay;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    const response = await fetchImpl(url, {
      method: "GET",
      redirect: "error",
      headers: { "user-agent": USER_AGENT, accept: "*/*" },
      signal: AbortSignal.timeout(timeoutMs)
    });
    if (response?.ok) return Buffer.from(await response.arrayBuffer());
    const status = response?.status ?? 0;
    if (attempt < maxRetries && (status === 429 || status >= 500)) {
      await sleep(250 * (attempt + 1));
      continue;
    }
    throw new Error("Descarga fallida (" + status + ") para " + url + ".");
  }
  throw new Error("Se agotaron los reintentos para " + url + ".");
}

async function mapLimit(items, limit, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;
  async function worker() {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await callback(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

export async function prepareEltecRomTrainingCorpus(options = {}) {
  const manifest = options.manifest;
  const validated = validateEltecRomManifest(manifest);
  const fetchImpl = options.fetchImpl ?? fetch;
  const concurrency = options.concurrency ?? 4;
  const minimumDocumentCodePoints = options.minimumDocumentCodePoints ?? 250;
  const maximumRetries = options.maxRetries ?? 2;
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 8) {
    throw new RangeError("concurrency debe estar entre 1 y 8.");
  }
  if (!Number.isInteger(minimumDocumentCodePoints) || minimumDocumentCodePoints < 1 ||
      minimumDocumentCodePoints > 100000) {
    throw new RangeError("minimumDocumentCodePoints debe estar entre 1 y 100000.");
  }
  const requestedLimit = options.limit;
  if (requestedLimit !== undefined &&
      (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > validated.fileCount)) {
    throw new RangeError("limit debe estar entre 1 y el número de archivos del manifiesto.");
  }
  const files = requestedLimit === undefined ? validated.files : validated.files.slice(0, requestedLimit);

  const commitUrl = "https://api.github.com/repos/" + EXPECTED_REPOSITORY + "/git/commits/" + manifest.commitSha;
  const commitBytes = await fetchBytes(commitUrl, { fetchImpl, maxRetries: maximumRetries });
  let commit;
  try {
    commit = JSON.parse(commitBytes.toString("utf8"));
  } catch {
    throw new Error("La respuesta de GitHub para el commit no es JSON válido.");
  }
  if (commit.sha !== manifest.commitSha || commit.tree?.sha !== manifest.treeSha) {
    throw new Error("El commit o tree SHA remoto no coincide con el pin del manifiesto.");
  }

  const readmeUrl = "https://raw.githubusercontent.com/" + EXPECTED_REPOSITORY + "/" +
    manifest.commitSha + "/" + manifest.readme.path;
  const readmeBytes = await fetchBytes(readmeUrl, { fetchImpl, maxRetries: maximumRetries });
  if (readmeBytes.length !== manifest.readme.sizeBytes || gitBlobSha1(readmeBytes) !== manifest.readme.gitBlobSha1) {
    throw new Error("El README de licencia no coincide con el blob fijado.");
  }
  const readmeText = readmeBytes.toString("utf8");
  if (!/All texts included in this collection are in the public domain\./iu.test(readmeText) ||
      !/textual markup is provided with a Creative Commons Attribution International 4\.0 licence/iu.test(readmeText)) {
    throw new Error("El README no contiene las declaraciones de derechos esperadas.");
  }

  const prepared = await mapLimit(files, concurrency, async file => {
    const url = "https://raw.githubusercontent.com/" + EXPECTED_REPOSITORY + "/" +
      manifest.commitSha + "/" + file.path;
    const bytes = await fetchBytes(url, { fetchImpl, maxRetries: maximumRetries });
    if (bytes.length !== file.sizeBytes) throw new Error("Tamaño inesperado para " + file.path + ".");
    if (gitBlobSha1(bytes) !== file.gitBlobSha1) throw new Error("Git blob SHA-1 no coincide para " + file.path + ".");
    const xml = bytes.toString("utf8");
    if (Buffer.from(xml, "utf8").compare(bytes) !== 0) {
      throw new Error("El archivo no se pudo decodificar como UTF-8 exacto: " + file.path + ".");
    }
    const metadata = extractTeiMetadata(xml);
    if (metadata.language !== manifest.languageTag || metadata.licenseUrl !== manifest.markupLicenseUrl) {
      throw new Error("Idioma o licencia TEI no admitidos para " + file.path + ".");
    }
    const extracted = extractTeiBodyParagraphs(xml, { minimumParagraphCodePoints: 1 });
    const text = extracted.text;
    const codePointCount = [...text].length;
    if (codePointCount < minimumDocumentCodePoints) throw new Error("Texto extraído demasiado corto en " + file.path + ".");
    const contentHash = sha256(Buffer.from(text, "utf8"));
    return Object.freeze({
      schemaVersion: "1.0.0",
      datasetId: manifest.datasetId,
      recordId: sha256(Buffer.from(manifest.datasetId + ":" + file.path + ":" + file.gitBlobSha1, "utf8")),
      baseLanguage: "ro",
      languageTag: "ro",
      source: Object.freeze({
        repository: manifest.repository,
        release: manifest.release,
        commitSha: manifest.commitSha,
        treeSha: manifest.treeSha,
        path: file.path,
        gitBlobSha1: file.gitBlobSha1,
        fileSha256: sha256(bytes),
        sourceUrl: url
      }),
      document: Object.freeze({
        title: metadata.title || file.path,
        creator: metadata.creator,
        firstEditionYear: metadata.firstEditionYear
      }),
      rights: Object.freeze({
        textRightsBasis: "public-domain-claimed-by-collection-readme",
        collectionMarkupLicense: manifest.markupLicense,
        documentLicenseUrl: metadata.licenseUrl,
        attributionRequired: true,
        attribution: manifest.attribution,
        licenseEvidenceUrl: readmeUrl,
        rightsReviewStatus: "source-claim-and-document-license-verified-not-independent-legal-opinion",
        runtime30TrainingEligibility: "blocked-by-area1-cc-by-4.0-denylist-and-pending-per-work-public-domain-review"
      }),
      content: Object.freeze({
        paragraphCount: extracted.paragraphs.length,
        codePointCount,
        sha256: contentHash,
        normalization: "NFC",
        segmentation: "TEI text/body/p; notes, page furniture, figures and tables excluded"
      }),
      text
    });
  });

  const aggregate = {
    schemaVersion: "1.0.0",
    datasetId: manifest.datasetId,
    status: files.length === validated.fileCount
      ? "prepared-external-literary-data-candidate"
      : "partial-external-literary-data-candidate",
    source: {
      repository: manifest.repository,
      release: manifest.release,
      commitSha: manifest.commitSha,
      treeSha: manifest.treeSha,
      datasetDoi: manifest.datasetDoi,
      languageTag: manifest.languageTag,
      license: manifest.markupLicense,
      attribution: manifest.attribution
    },
    documentsPrepared: prepared.length,
    manifestDocuments: validated.fileCount,
    bytesInManifest: validated.totalBytes,
    bytesAcquired: prepared.reduce((sum, record) =>
      sum + (files.find(file => file.path === record.source.path)?.sizeBytes ?? 0), 0),
    byBaseLanguage: { ro: prepared.length },
    byExactLanguageTag: { ro: prepared.length },
    paragraphCount: prepared.reduce((sum, record) => sum + record.content.paragraphCount, 0),
    extractedCodePoints: prepared.reduce((sum, record) => sum + record.content.codePointCount, 0),
    sourceTextHashes: prepared.map(record => ({
      path: record.source.path,
      sourceFileSha256: record.source.fileSha256,
      extractedTextSha256: record.content.sha256
    })),
    data30OwnedCorpusEffect: "none-external-source-only",
    regionalVariantCoverage: "not-inferred-from-base-language-ro",
    independentGoldValidation: false,
    runtime30TrainingEligibility: "blocked-by-area1-cc-by-4.0-denylist-and-pending-per-work-public-domain-review",
    limitations: [
      "The collection README declares the underlying texts public domain; this importer does not independently adjudicate public-domain status in every jurisdiction.",
      "The per-document TEI CC BY 4.0 license is verified and attribution is retained.",
      "No Romanian regional variant is inferred or counted from the base-language tag ro.",
      "The Area 1 RUNTIME-30 training allowlist denies CC-BY-4.0; this acquisition is not an approved neuronal-training input.",
      "Extracted paragraphs are weakly supervised source text, not semantic gold labels or proof of comprehension."
    ]
  };

  if (options.outputRoot) {
    const outputRoot = resolve(options.outputRoot);
    await mkdir(dirname(outputRoot), { recursive: true });
    try {
      await mkdir(outputRoot, { recursive: false });
    } catch (error) {
      if (error?.code === "EEXIST") throw new Error("El director de salida ya existe; no se sobrescriben corpus previos.");
      throw error;
    }
    try {
      const jsonl = prepared.map(record => JSON.stringify(record)).join("\n") + "\n";
      await writeFile(resolve(outputRoot, "prepared-training.jsonl"), jsonl, { encoding: "utf8", flag: "wx" });
      await writeFile(resolve(outputRoot, "aggregate-report.json"), JSON.stringify(aggregate, null, 2) + "\n", {
        encoding: "utf8",
        flag: "wx"
      });
    } catch (error) {
      await rm(outputRoot, { recursive: true, force: true });
      throw error;
    }
  }
  return Object.freeze(aggregate);
}

export function parseEltecRomArguments(argv) {
  const values = Object.create(null);
  const seen = new Set();
  for (let index = 0; index < argv.length; index += 1) {
    const option = argv[index];
    if (option === "--help") {
      if (seen.has(option)) throw new Error("Opción repetida: " + option + ".");
      seen.add(option);
      continue;
    }
    if (option !== "--manifest" && option !== "--output" && option !== "--limit") {
      throw new Error("Opción desconocida: " + option + ".");
    }
    if (seen.has(option)) throw new Error("Opción repetida: " + option + ".");
    seen.add(option);
    const value = argv[index + 1];
    if (typeof value !== "string" || value.startsWith("--")) throw new Error("Falta el valor para " + option + ".");
    values[option] = value;
    index += 1;
  }
  if (seen.has("--help")) return Object.freeze({ help: true });
  let limit;
  if (values["--limit"] !== undefined) {
    if (!/^[1-9]\d*$/u.test(values["--limit"])) throw new Error("--limit debe ser un entero positivo.");
    limit = Number(values["--limit"]);
  }
  return Object.freeze({
    manifestPath: resolve(values["--manifest"] ?? DEFAULT_MANIFEST_PATH),
    outputRoot: resolve(values["--output"] ?? DEFAULT_OUTPUT_ROOT),
    limit
  });
}

async function main() {
  const args = parseEltecRomArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write([
      "DATA-241 — adquisición privada de ELTeC-ROM v0.9.0",
      "",
      "Uso:",
      "  node scripts/prepare-eltec-rom-training-corpus.mjs [--manifest PATH] [--output PATH] [--limit N]",
      "",
      "El descargador valida el pin de release, Git tree, Git blob SHA-1, UTF-8, idioma ro y licencia CC BY 4.0 por archivo.",
      "Los textos y el JSONL se guardan solo en el directorio privado ignorado por Git; el informe no contiene textos."
    ].join("\n") + "\n");
    return;
  }
  const manifest = JSON.parse(await readFile(args.manifestPath, "utf8"));
  const report = await prepareEltecRomTrainingCorpus({ manifest, outputRoot: args.outputRoot, limit: args.limit });
  process.stdout.write(JSON.stringify(report, null, 2) + "\n");
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write("DATA-241 ELTeC-ROM: " + (error?.message ?? String(error)) + "\n");
    process.exitCode = 1;
  });
}
