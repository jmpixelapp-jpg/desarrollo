#!/usr/bin/env node
/**
 * DATA-30 private intake for RoDraCor (Romanian Drama Corpus).
 * It admits only exact "ro" source labels and explicitly public-domain originals.
 * No regional tag is inferred from Romanian-language text.
 */
import { createHash } from "node:crypto";
import { execFile as execFileCallback } from "node:child_process";
import { appendFile, lstat, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, relative, resolve, sep, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const execFile = promisify(execFileCallback);
const HERE = dirname(fileURLToPath(import.meta.url));
const REPOSITORY_ROOT = resolve(HERE, "../..");

export const DATASET_ID = "rodracor";
export const DATASET_VERSION = "2026-10-02";
export const SOURCE_REPOSITORY = "https://github.com/dracor-org/rodracor";
export const SOURCE_COMMIT = "973767c79485fc66d27c13cb0b87b798c6481dfc";
export const SOURCE_ARCHIVE_URL = "https://codeload.github.com/dracor-org/rodracor/tar.gz/" + SOURCE_COMMIT;
export const EXPECTED_CORPUS_GIT_BLOB_SHA1 = "b44ddee4000c61e346c103c237817d68f86be50b";
export const EXPECTED_LICENSE_GIT_BLOB_SHA1 = "0e259d42c996742e9e3cba14c677129b2c1b6311";
export const EXPECTED_TEI_DOCUMENTS = 93;
export const PRIVATE_ROOT = resolve(
  process.env.DATA30_RODRACOR_PRIVATE_ROOT || resolve(REPOSITORY_ROOT, "../.data30-rodracor-private")
);
export const MAX_ARCHIVE_BYTES = 30 * 1024 * 1024;
export const MIN_TEXT_CODEPOINTS = 64;
const CC0_URI = "https://creativecommons.org/publicdomain/zero/1.0/";
const CORPUS_CC0_URI = "https://creativecommons.org/share-your-work/public-domain/cc0/";
const PUBLIC_DOMAIN_URI_PART = "creativecommons.org/share-your-work/public-domain";
const HEX_256 = /^[a-f0-9]{64}$/u;
const CONTACT_PATTERN = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+\d{1,3}[\s().-]*)?(?:\d[\s().-]*){9,}/u;

function invariant(value, message) {
  if (!value) throw new TypeError("DATA-30 RoDraCor: " + message);
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
function gitBlobSha1(bytes) {
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}
function within(root, candidate) {
  const rel = relative(root, candidate);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}
function safeTeiPath(value) {
  if (typeof value !== "string" || !value.startsWith("tei/") || !value.endsWith(".xml") ||
      value.includes("\\") || value.includes("\0")) return false;
  const parts = value.split("/");
  return parts.length === 2 && parts.every(part => part && part !== "." && part !== "..");
}
function decodeUtf8(bytes, label) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
}
function element(xml, name) {
  const pattern = new RegExp("<" + name + "\\b[^>]*>([\\s\\S]*?)<\\/" + name + "\\s*>", "u");
  return pattern.exec(xml)?.[1] ?? null;
}
function blockByAttribute(xml, tag, attributeName, attributeValue) {
  const open = new RegExp("<" + tag + "\\b([^>]*)>", "gu");
  for (const match of xml.matchAll(open)) {
    const attr = new RegExp("(?:^|\\s)" + attributeName + "\\s*=\\s*(['\"])(.*?)\\1", "u").exec(match[1]);
    if (!attr || attr[2] !== attributeValue) continue;
    const close = new RegExp("<\\/" + tag + "\\s*>", "gu");
    close.lastIndex = match.index + match[0].length;
    const end = close.exec(xml);
    if (end) return xml.slice(match.index, end.index + end[0].length);
  }
  return null;
}
function attribute(xmlElement, name) {
  if (!xmlElement) return null;
  const match = new RegExp("(?:^|\\s)" + name + "\\s*=\\s*(['\"])(.*?)\\1", "u").exec(xmlElement);
  return match?.[2] ?? null;
}
function entityDeclarations(xml) {
  const found = new Map();
  const pattern = /<!ENTITY\s+([A-Za-z_:][A-Za-z0-9_.:-]*)\s+(?:"([^"]*)"|'([^']*)')\s*>/gu;
  for (const match of xml.matchAll(pattern)) found.set(match[1], match[2] ?? match[3] ?? "");
  return found;
}
function decodeXmlEntities(value, declarations) {
  let text = value;
  for (let pass = 0; pass < 6; pass += 1) {
    const before = text;
    text = text.replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|[A-Za-z][A-Za-z0-9._:-]*);/giu,
      (full, token) => {
        if (token === "amp") return "&";
        if (token === "lt") return "<";
        if (token === "gt") return ">";
        if (token === "quot") return '"';
        if (token === "apos") return "'";
        if (token.startsWith("#x")) return String.fromCodePoint(Number.parseInt(token.slice(2), 16));
        if (token.startsWith("#")) return String.fromCodePoint(Number.parseInt(token.slice(1), 10));
        return declarations.get(token) ?? full;
      });
    if (before === text) break;
  }
  invariant(!/&[A-Za-z#][A-Za-z0-9._:-]*;/u.test(text), "TEI contiene entidades XML no resueltas.");
  return text;
}
function textContent(fragment, declarations) {
  return decodeXmlEntities(
    String(fragment)
      .replace(/<!--[\s\S]*?-->/gu, " ")
      .replace(/<\?[\s\S]*?\?>/gu, " ")
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/gu, "$1")
      .replace(/<(?:lb|br)\b[^>]*\/?\s*>/giu, "\n")
      .replace(/<\/(?:p|l|head|sp|stage|speaker|div|ab|lg|list|item|castItem|titlePart|byline|epigraph|quote|q|trailer|closer|opener|signed|dateline|argument|prologue|epilogue)\s*>/giu, "\n")
      .replace(/<[^>]+>/gu, " ")
  , declarations)
    .replace(/\r\n?/gu, "\n")
    .replace(/[ \t\f\v]+/gu, " ")
    .replace(/ *\n */gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim()
    .normalize("NFC");
}
function licence(block, declarations) {
  const match = /<licence\b[^>]*>([\s\S]*?)<\/licence\s*>/u.exec(block ?? "");
  const fullTag = /<licence\b[^>]*>/u.exec(block ?? "")?.[0] ?? "";
  return {
    target: attribute(fullTag, "target"),
    text: match ? textContent(match[1], declarations) : null
  };
}
function readTeiMetadata(xml, path) {
  invariant(/<TEI\b/u.test(xml), "el archivo no tiene raíz TEI: " + path + ".");
  const rootStart = /<TEI\b[^>]*>/u.exec(xml)?.[0] ?? "";
  const header = element(xml, "teiHeader");
  const textBlock = element(xml, "text");
  invariant(header && textBlock, "TEI sin teiHeader o text: " + path + ".");
  const languageTag = attribute(rootStart, "xml:lang");
  const xmlId = attribute(rootStart, "xml:id");
  const declarations = entityDeclarations(xml);
  const titleStmt = element(header, "titleStmt") ?? "";
  const title = textContent(element(titleStmt, "title") ?? "", declarations);
  const authorBlock = element(titleStmt, "author");
  const author = authorBlock ? textContent(authorBlock, declarations) : "Unknown";
  const publicationStmt = element(header, "publicationStmt") ?? "";
  const corpusLicence = licence(publicationStmt, declarations);
  const sourceDesc = element(header, "sourceDesc") ?? "";
  const originalSource = blockByAttribute(sourceDesc, "bibl", "type", "originalSource");
  const originalLicence = licence(originalSource, declarations);
  const digitalSource = blockByAttribute(sourceDesc, "bibl", "type", "digitalSource");
  const digitalSourceLicence = licence(digitalSource, declarations);
  const sourceRef = /<ref\b[^>]*>/u.exec(digitalSource ?? "")?.[0] ?? "";
  const sourceUrl = attribute(sourceRef, "target");
  const sourceName = sourceRef ? textContent(element(digitalSource, "ref") ?? "", declarations) : null;
  const body = element(textBlock, "body");
  invariant(xmlId && title && author, "TEI sin id, título o autor: " + path + ".");
  invariant(languageTag === "ro", "el archivo no declara xml:lang=\"ro\": " + path + ".");
  invariant(body, "TEI sin elemento body: " + path + ".");
  let publicationYear = null;
  for (const match of sourceDesc.matchAll(/<event\b[^>]*>/gu)) {
    if (attribute(match[0], "type") === "print") {
      const when = attribute(match[0], "when");
      if (when && /^\d{4}$/u.test(when)) publicationYear = Number(when);
      break;
    }
  }
  if (!publicationYear) {
    const year = /<date\b[^>]*when\s*=\s*(['"])(\d{4})\1/u.exec(originalSource ?? "");
    if (year) publicationYear = Number(year[2]);
  }
  const originalSourceTitle = originalSource
    ? textContent(element(originalSource, "title") ?? "", declarations)
    : null;
  return {
    xmlId, languageTag, title, author, publicationYear, sourceUrl, sourceName,
    originalSourceTitle, corpusLicence, originalLicence, digitalSourceLicence,
    bodyText: textContent(body, declarations)
  };
}
function exactRomanianTarget(catalog) {
  invariant(catalog && Array.isArray(catalog.targets), "falta el catálogo DATA-30.");
  const matches = catalog.targets.filter(item => item.baseLanguage === "ro" && item.languageTag === "ro");
  invariant(matches.length === 1, "el catálogo no contiene el par exacto ro/ro.");
  return matches[0];
}
export function prepareRoDraCorTrainingRecords(files, catalog, archiveSha256) {
  invariant(HEX_256.test(archiveSha256 ?? ""), "falta SHA-256 válido del archivo RoDraCor.");
  const target = exactRomanianTarget(catalog);
  invariant(Array.isArray(files) && files.length > 0, "no hay archivos TEI para preparar.");
  const records = [];
  const excluded = [];
  const seen = new Set();
  let codePoints = 0;
  let textBytes = 0;
  for (const file of files) {
    invariant(file && safeTeiPath(file.path) && typeof file.raw === "string", "entrada TEI inválida.");
    const rawBytes = Buffer.from(file.raw, "utf8");
    const meta = readTeiMetadata(file.raw, file.path);
    if (meta.corpusLicence.target !== CC0_URI || !/CC0\s*1\.0/iu.test(meta.corpusLicence.text ?? "")) {
      excluded.push({ path: file.path, reason: "tei-publication-license-not-cc0" });
      continue;
    }
    if (!meta.originalLicence.target?.includes(PUBLIC_DOMAIN_URI_PART) ||
        !/public\s+domain/iu.test(meta.originalLicence.text ?? "")) {
      excluded.push({ path: file.path, reason: "original-work-not-explicitly-public-domain" });
      continue;
    }
    if (!meta.bodyText) {
      excluded.push({ path: file.path, reason: "empty-body" });
      continue;
    }
    const length = Array.from(meta.bodyText).length;
    if (length < MIN_TEXT_CODEPOINTS) {
      excluded.push({ path: file.path, reason: "body-below-minimum-codepoints" });
      continue;
    }
    if (CONTACT_PATTERN.test(meta.bodyText)) {
      excluded.push({ path: file.path, reason: "possible-direct-contact-data" });
      continue;
    }
    const textSha = sha256(Buffer.from(meta.bodyText, "utf8"));
    const duplicateKey = target.baseLanguage + "|" + textSha;
    if (seen.has(duplicateKey)) {
      excluded.push({ path: file.path, reason: "duplicate-text-within-source-and-language" });
      continue;
    }
    seen.add(duplicateKey);
    records.push({
      schemaVersion: "data30-rodracor-training-example/1.0.0",
      datasetId: DATASET_ID,
      datasetVersion: DATASET_VERSION,
      sourceRepository: SOURCE_REPOSITORY,
      sourceCommit: SOURCE_COMMIT,
      sourceArchiveSha256: archiveSha256,
      documentId: "rodracor-" + sha256(SOURCE_COMMIT + "\n" + file.path).slice(0, 28),
      sourcePath: file.path,
      baseLanguage: target.baseLanguage,
      languageTag: target.languageTag,
      languageTagWasExplicit: true,
      teiXmlId: meta.xmlId,
      title: meta.title,
      author: meta.author,
      sourceEditionYear: meta.publicationYear,
      originalSourceTitle: meta.originalSourceTitle,
      sourceName: meta.sourceName,
      sourceUrl: meta.sourceUrl,
      repositoryContentLicense: "CC0-1.0",
      teiPublicationLicenseTarget: meta.corpusLicence.target,
      originalWorkLicenseStatement: "public domain",
      originalWorkLicenseTarget: meta.originalLicence.target,
      digitalSourceLicenseStatement: meta.digitalSourceLicence.text,
      digitalSourceLicenseTarget: meta.digitalSourceLicence.target,
      rightsStatus: "upstream-TEI-CC0; original work explicitly marked public domain in TEI; no independent jurisdiction-by-jurisdiction legal review",
      editorialQualityStatus: "upstream TEI edition; not independent native-speaker gold",
      sourceFileSha256: sha256(rawBytes),
      textSha256: textSha,
      textCodePoints: length,
      origin: "external-corpus",
      textOrigin: "human-authored-public-domain-literary-work; digitally-transcribed-and-TEI-encoded",
      syntheticText: false,
      split: "train",
      purpose: "generative-character-model-training-only",
      trainingOnly: true,
      text: meta.bodyText
    });
    codePoints += length;
    textBytes += Buffer.byteLength(meta.bodyText, "utf8");
  }
  invariant(records.length > 0, "ningún documento superó los filtros de licencia, texto y privacidad.");
  const report = {
    schemaVersion: "data30-rodracor-preparation-report/1.0.0",
    status: "prepared-train-only-external-text",
    datasetId: DATASET_ID,
    datasetVersion: DATASET_VERSION,
    sourceRepository: SOURCE_REPOSITORY,
    sourceCommit: SOURCE_COMMIT,
    sourceArchiveSha256: archiveSha256,
    sourceTeiDocumentCount: files.length,
    acceptedDocuments: records.length,
    excludedDocuments: excluded.length,
    excludedByReason: Object.fromEntries([...new Set(excluded.map(x => x.reason))].sort().map(reason =>
      [reason, excluded.filter(x => x.reason === reason).length])),
    target: { baseLanguageCount: 30, exactVariantCount: 97 },
    representedBaseLanguageCount: 1,
    representedBaseLanguages: ["ro"],
    representedExactTagCount: 1,
    representedExactTags: ["ro"],
    exactTagsMissingFromThisSource: catalog.targets.map(x => x.languageTag).filter(tag => tag !== "ro"),
    totalTextCodePoints: codePoints,
    totalPreparedTextBytes: textBytes,
    licensing: {
      corpusAndTeiEditionLicense: "CC0-1.0",
      originalWorkLicenseStatement: "public domain, declared per TEI sourceDesc/originalSource",
      digitalSourceLicenseRetainedPerRecord: true,
      independentLegalReview: false
    },
    editorialQuality: {
      nativeSpeakerGoldReview: false,
      note: "El proveedor publica ediciones TEI; DATA-30 no ha certificado de forma independiente cada transcripción ni realizado una revisión gold por hablantes nativos."
    },
    usage: {
      trainOnly: true,
      generativeCharacterModelOnly: true,
      narrativeLabelsCreated: false,
      evaluationOrCalibrationUse: false,
      targetVariantInference: false,
      productRuntimeIntake: false
    },
    privacy: {
      sourceTextIncludedInReport: false,
      documentIdsIncluded: false,
      sourcePathsIncluded: false,
      perDocumentHashesIncluded: false,
      possibleDirectContactDataScreened: true
    }
  };
  return { records, report, excluded };
}
export function validateRoDraCorTrainingRecords(records, report, catalog) {
  invariant(Array.isArray(records) && records.length > 0, "se requieren registros RoDraCor.");
  invariant(report?.schemaVersion === "data30-rodracor-preparation-report/1.0.0" &&
    report.status === "prepared-train-only-external-text" &&
    report.datasetId === DATASET_ID && report.datasetVersion === DATASET_VERSION &&
    report.sourceCommit === SOURCE_COMMIT && report.acceptedDocuments === records.length &&
    report.licensing?.corpusAndTeiEditionLicense === "CC0-1.0" &&
    typeof report.licensing?.originalWorkLicenseStatement === "string" &&
    report.licensing.originalWorkLicenseStatement.startsWith("public domain") &&
    report.licensing?.independentLegalReview === false &&
    report.usage?.trainOnly === true && report.usage?.generativeCharacterModelOnly === true &&
    report.usage?.narrativeLabelsCreated === false &&
    report.usage?.evaluationOrCalibrationUse === false &&
    report.usage?.targetVariantInference === false &&
    report.privacy?.sourceTextIncludedInReport === false,
  "el recibo RoDraCor no acredita su alcance CC0/train-only.");
  invariant(HEX_256.test(report.sourceArchiveSha256 ?? ""), "el recibo RoDraCor no contiene SHA-256 válido.");
  exactRomanianTarget(catalog);
  const ids = new Set();
  for (const row of records) {
    invariant(row && row.schemaVersion === "data30-rodracor-training-example/1.0.0" &&
      row.datasetId === DATASET_ID && row.datasetVersion === DATASET_VERSION &&
      row.sourceCommit === SOURCE_COMMIT && row.sourceArchiveSha256 === report.sourceArchiveSha256 &&
      row.repositoryContentLicense === "CC0-1.0" && row.teiPublicationLicenseTarget === CC0_URI &&
      row.originalWorkLicenseStatement === "public domain" &&
      row.originalWorkLicenseTarget?.includes(PUBLIC_DOMAIN_URI_PART) &&
      row.rightsStatus.startsWith("upstream-TEI-CC0; original work explicitly marked public domain") &&
      row.origin === "external-corpus" &&
      row.textOrigin === "human-authored-public-domain-literary-work; digitally-transcribed-and-TEI-encoded" &&
      row.syntheticText === false && row.split === "train" && row.trainingOnly === true &&
      row.purpose === "generative-character-model-training-only" &&
      row.languageTagWasExplicit === true && row.baseLanguage === "ro" && row.languageTag === "ro" &&
      /^rodracor-[a-f0-9]{28}$/u.test(row.documentId) && !ids.has(row.documentId) &&
      safeTeiPath(row.sourcePath) && typeof row.text === "string" &&
      Array.from(row.text.normalize("NFC")).length >= MIN_TEXT_CODEPOINTS &&
      row.textSha256 === sha256(Buffer.from(row.text, "utf8")) &&
      HEX_256.test(row.sourceFileSha256 ?? "") && !CONTACT_PATTERN.test(row.text),
    "registro RoDraCor externo inválido o con licencia, idioma o partición incorrecta.");
    ids.add(row.documentId);
  }
  invariant(report.representedBaseLanguageCount === 1 &&
    report.representedExactTagCount === 1 &&
    report.representedBaseLanguages?.length === 1 && report.representedBaseLanguages[0] === "ro" &&
    report.representedExactTags?.length === 1 && report.representedExactTags[0] === "ro",
  "el recibo RoDraCor debe informar únicamente ro/ro.");
  return records;
}
async function runFile(command, args, options = {}) {
  return execFile(command, args, {
    encoding: options.buffer ? "buffer" : "utf8",
    maxBuffer: options.maxBuffer ?? 64 * 1024 * 1024,
    windowsHide: true
  });
}
function parseArchiveMembers(listing) {
  const members = String(listing).split(/\r?\n/u).filter(Boolean);
  invariant(members.length > 0, "archivo RoDraCor vacío.");
  const roots = new Set();
  const unique = new Set();
  for (const raw of members) {
    const cleaned = raw.replace(/\/$/u, "");
    invariant(cleaned && !cleaned.startsWith("/") && !cleaned.includes("\\") &&
      !cleaned.split("/").includes("..") && !cleaned.split("/").includes("."),
    "el snapshot RoDraCor contiene una ruta insegura.");
    invariant(!unique.has(cleaned), "el snapshot RoDraCor contiene rutas duplicadas.");
    unique.add(cleaned);
    roots.add(cleaned.split("/")[0]);
  }
  invariant(roots.size === 1, "el snapshot RoDraCor debe tener un único directorio raíz.");
  const root = [...roots][0];
  invariant(root === "rodracor-" + SOURCE_COMMIT, "la raíz del archivo no coincide con el commit fijado.");
  return { root, members: [...unique] };
}
async function extractSnapshot(archivePath, scratchDirectory, root, members) {
  const verbose = await runFile("tar", ["-tvzf", archivePath], { maxBuffer: 16 * 1024 * 1024 });
  for (const line of verbose.stdout.split(/\r?\n/u).filter(Boolean)) {
    invariant(line[0] === "d" || line[0] === "-", "el snapshot contiene un miembro que no es archivo regular o directorio.");
  }
  const selected = members.filter(path =>
    path === root + "/LICENSE" || path === root + "/README.md" || path === root + "/corpus.xml" ||
    (path.startsWith(root + "/tei/") && path.endsWith(".xml"))
  );
  invariant(selected.length === EXPECTED_TEI_DOCUMENTS + 3, "el snapshot no contiene 93 TEI y sus 3 manifiestos.");
  await runFile("tar", [
    "-xzf", archivePath, "-C", scratchDirectory, "--no-same-owner", "--no-same-permissions", "--", ...selected
  ], { maxBuffer: 4 * 1024 * 1024 });
  const scratchReal = await realpath(scratchDirectory);
  const rootPath = resolve(scratchDirectory, root);
  const rootReal = await realpath(rootPath);
  invariant(within(scratchReal, rootReal), "la raíz extraída sale del staging privado.");
  for (const member of selected) {
    const path = resolve(scratchDirectory, member);
    invariant(within(rootPath, path), "una ruta extraída sale de la raíz del snapshot.");
    const stat = await lstat(path);
    invariant(stat.isFile() && !stat.isSymbolicLink(), "el snapshot contiene un miembro extraído que no es archivo regular.");
  }
  return rootPath;
}
export async function acquireRoDraCorTrainingCorpus(options = {}) {
  const fetchImpl = options.fetchImpl ?? fetch;
  const catalog = options.catalog ?? await loadArea2SourceCorpusTargetCatalog();
  const privateRoot = resolve(options.privateRoot ?? PRIVATE_ROOT);
  const repositoryRoot = resolve(options.repositoryRoot ?? REPOSITORY_ROOT);
  invariant(!within(repositoryRoot, privateRoot), "el staging RoDraCor debe estar fuera del repositorio.");
  await mkdir(privateRoot, { recursive: true, mode: 0o700 });
  const privateReal = await realpath(privateRoot);
  invariant(!within(repositoryRoot, privateReal), "la ruta privada RoDraCor resuelve dentro del repositorio.");
  const output = resolve(privateReal, DATASET_ID, SOURCE_COMMIT);
  const scratch = resolve(privateReal, ".rodracor-scratch-" + process.pid);
  invariant(within(privateReal, output) && within(privateReal, scratch), "una ruta RoDraCor sale de su raíz privada.");
  await mkdir(output, { recursive: true, mode: 0o700 });
  await rm(scratch, { recursive: true, force: true });
  await mkdir(scratch, { recursive: true, mode: 0o700 });
  const archivePath = resolve(scratch, "source.tar.gz");
  try {
    const response = await fetchImpl(SOURCE_ARCHIVE_URL, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "DATA-30-rodracor-private-training-intake/1.0",
        "Accept": "application/vnd.github+json,application/octet-stream;q=0.9,*/*;q=0.1"
      },
      signal: AbortSignal.timeout(180000)
    });
    invariant(response?.ok, "no se pudo descargar el commit RoDraCor fijado (HTTP " + String(response?.status) + ").");
    const bytes = Buffer.from(await response.arrayBuffer());
    invariant(bytes.length > 0 && bytes.length <= MAX_ARCHIVE_BYTES, "el archivo RoDraCor está vacío o supera 30 MB.");
    const archiveSha = sha256(bytes);
    await writeFile(archivePath, bytes, { mode: 0o600, flag: "wx" });
    const listing = await runFile("tar", ["-tzf", archivePath], { maxBuffer: 16 * 1024 * 1024 });
    const { root, members } = parseArchiveMembers(listing.stdout);
    const rootPath = await extractSnapshot(archivePath, scratch, root, members);
    const corpusBytes = await readFile(resolve(rootPath, "corpus.xml"));
    const licenseBytes = await readFile(resolve(rootPath, "LICENSE"));
    const readmeBytes = await readFile(resolve(rootPath, "README.md"));
    invariant(gitBlobSha1(corpusBytes) === EXPECTED_CORPUS_GIT_BLOB_SHA1, "corpus.xml no coincide con el blob SHA fijado.");
    invariant(gitBlobSha1(licenseBytes) === EXPECTED_LICENSE_GIT_BLOB_SHA1, "LICENSE no coincide con el blob SHA fijado.");
    const corpusXml = decodeUtf8(corpusBytes, "corpus.xml");
    const licenseText = decodeUtf8(licenseBytes, "LICENSE");
    const readme = decodeUtf8(readmeBytes, "README.md");
    invariant(licenseText.includes("CC0 1.0 Universal") && corpusXml.includes(CORPUS_CC0_URI) &&
      /\bCC0\b/u.test(corpusXml), "el snapshot no acredita CC0 en su LICENSE y corpus.xml.");
    invariant(readme.includes("Features 93 Romanian-language plays") && readme.includes("from 1849 to 1944"),
      "el README del corpus cambió sus metadatos esperados.");
    const paths = members.filter(path => path.startsWith(root + "/tei/") && path.endsWith(".xml"))
      .map(path => path.slice(root.length + 1)).sort();
    invariant(paths.length === EXPECTED_TEI_DOCUMENTS && paths.every(safeTeiPath),
      "el snapshot no contiene exactamente 93 archivos TEI seguros.");
    const files = [];
    for (const path of paths) {
      const data = await readFile(resolve(rootPath, path));
      invariant(data.length > 0, "archivo TEI vacío: " + path + ".");
      files.push({ path, raw: decodeUtf8(data, path) });
    }
    const prepared = prepareRoDraCorTrainingRecords(files, catalog, archiveSha);
    const preparedPath = resolve(output, "prepared-training.jsonl");
    const reportPath = resolve(output, "preparation-report.json");
    await writeFile(preparedPath, prepared.records.map(row => JSON.stringify(row)).join("\n") + "\n",
      { encoding: "utf8", mode: 0o600 });
    await writeFile(reportPath, JSON.stringify(prepared.report, null, 2) + "\n",
      { encoding: "utf8", mode: 0o600 });
    if (process.env.GITHUB_OUTPUT) {
      await appendFile(process.env.GITHUB_OUTPUT,
        "prepared_path=" + preparedPath + "\nreport_path=" + reportPath + "\n",
        { encoding: "utf8", mode: 0o600 });
    }
    return {
      prepared_path: preparedPath,
      report_path: reportPath,
      status: prepared.report.status,
      acceptedDocuments: prepared.records.length,
      sourceTeiDocumentCount: prepared.report.sourceTeiDocumentCount,
      sourceArchiveSha256: archiveSha,
      excludedByReason: prepared.report.excludedByReason
    };
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
}
async function main() {
  const result = await acquireRoDraCorTrainingCorpus();
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
