#!/usr/bin/env node
/**
 * DATA-199 — single-work Romanian intake from the pinned RoDraCor repository.
 * The 1840 underlying play is separately reviewed as public domain in Brazil.
 * The digitized source is CC-BY-3.0 and the TEI rendition is CC0.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { observeNarrativeSourceSurface } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DATA199_SOURCE_ID = "DATA199-RO-FARMAZONUL-DIN-HARLAU-1840";
export const DATA199_CORPUS_ID = "AREA2-DATA199-RODRACOR-ROMANIAN-DEV-CORPUS";
export const DATA199_POLICY_ID = "OWNER-AUTHORIZED-RODRACOR-RO000021-DATA30-2026-12-05";
export const DATA199_REVIEW_REFERENCE = "DATA199-RODRACOR-RO000021-BR-LIFETIME-70-2026-12-05";
export const DATA199_REPOSITORY = "dracor-org/rodracor";
export const DATA199_PINNED_COMMIT = "973767c79485fc66d27c13cb0b87b798c6481dfc";
export const DATA199_SOURCE_PATH = "tei/alecsandri-farmazonul-din-harlau.xml";
export const DATA199_SOURCE_URL =
  "https://raw.githubusercontent.com/dracor-org/rodracor/973767c79485fc66d27c13cb0b87b798c6481dfc/tei/alecsandri-farmazonul-din-harlau.xml";
export const DATA199_CORPUS_METADATA_URL =
  "https://raw.githubusercontent.com/dracor-org/rodracor/973767c79485fc66d27c13cb0b87b798c6481dfc/corpus.xml";
export const DATA199_LICENSE_URL =
  "https://raw.githubusercontent.com/dracor-org/rodracor/973767c79485fc66d27c13cb0b87b798c6481dfc/LICENSE";
export const DEFAULT_DATA199_WORKSPACE = resolve(HERE, "../.private-rodracor-ro-corpus");
const MAX_SOURCE_BYTES = 4 * 1024 * 1024;
const MAX_EVIDENCE_BYTES = 256 * 1024;
const MAX_OBSERVATION_CODEPOINTS = 250_000;
const MIN_TEXT_CODEPOINTS = 10_000;
const MAX_CHUNKS = 16;
const DIGITAL_SOURCE_LICENSE = "https://creativecommons.org/licenses/by/3.0/ro/legalcode";
const DATASET_LICENSE = "https://creativecommons.org/publicdomain/zero/1.0/";

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function isWithin(root, candidate) {
  const p = relative(resolve(root), resolve(candidate));
  return p === "" || (p !== ".." && !p.startsWith(".." + sep) && !isAbsolute(p));
}
function safeRelativePath(value, label) {
  if (typeof value !== "string" || !value || value.startsWith("/") ||
      value.includes("\\") || value.includes(":") ||
      value.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error(label + " no es una ruta relativa segura.");
  }
  return value;
}
function decodeUtf8(bytes, label) {
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
  if (text.startsWith("\uFEFF")) throw new Error(label + " contiene BOM UTF-8.");
  return text;
}
function extractElement(xml, localName, context = xml) {
  const pattern = new RegExp("<" + localName + "\\b[^>]*>([\\s\\S]*?)<\\/" + localName + ">", "iu");
  return context.match(pattern)?.[1] ?? "";
}
function decodeXmlEntities(text) {
  const allowed = /^(?:#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos)$/iu;
  for (const match of text.matchAll(/&([^;\s]+);/gu)) {
    if (!allowed.test(match[1])) throw new Error("Entidad XML no declarada o no admitida.");
  }
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/giu, (full, entity) => {
    const lower = entity.toLowerCase();
    if (lower === "amp") return "&";
    if (lower === "lt") return "<";
    if (lower === "gt") return ">";
    if (lower === "quot") return '"';
    if (lower === "apos") return "'";
    const number = lower.startsWith("#x")
      ? Number.parseInt(lower.slice(2), 16)
      : Number.parseInt(lower.slice(1), 10);
    if (!Number.isSafeInteger(number) || number <= 0 || number > 0x10ffff ||
        (number >= 0xd800 && number <= 0xdfff)) {
      throw new Error("Referencia de carácter XML inválida.");
    }
    return String.fromCodePoint(number);
  });
}
function tagText(xml, tagName) {
  return decodeXmlEntities(extractElement(xml, tagName).replace(/<[^>]+>/gu, " ").replace(/\s+/gu, " ").trim());
}
export function parseRoDraCorFarmazonul(xml) {
  if (typeof xml !== "string" || xml.length === 0) throw new TypeError("El TEI bruto debe ser texto.");
  if (/<!DOCTYPE|<!ENTITY/iu.test(xml)) throw new Error("El TEI contiene DTD/ENTITY y no se admite por seguridad.");
  if (!/<TEI\b[^>]*xml:id=["']ro000021["'][^>]*xml:lang=["']ro["']/iu.test(xml)) {
    throw new Error("El documento no es el TEI ro000021 en idioma ro.");
  }
  const titleStmt = extractElement(xml, "titleStmt");
  const author = tagText(titleStmt, "persName");
  const title = tagText(titleStmt, "title");
  const originalSource = xml.match(/<bibl\b[^>]*type=["']originalSource["'][^>]*>([\s\S]*?)<\/bibl>/iu)?.[1] ?? "";
  const digitalSource = xml.match(/<bibl\b[^>]*type=["']digitalSource["'][^>]*>([\s\S]*?)<\/bibl>/iu)?.[1] ?? "";
  const publicationStmt = extractElement(xml, "publicationStmt");
  if (author !== "Vasile Alecsandri" ||
      !title.normalize("NFC").includes("Farmazonul din Hârlău".normalize("NFC"))) {
    throw new Error("El autor/título del TEI no coincide con la obra allowlist DATA-199.");
  }
  if (!/La Cantora Foaiei Sătești,\s*Iași,\s*1840/iu.test(originalSource) ||
      !/public domain/iu.test(originalSource)) {
    throw new Error("La ficha de la edición original no coincide con la edición 1840 PD revisada.");
  }
  if (!/Biblioteca Metropolitană Bucureşti/iu.test(digitalSource) ||
      !/CC-BY-3\.0/iu.test(digitalSource) ||
      !digitalSource.includes(DIGITAL_SOURCE_LICENSE)) {
    throw new Error("La procedencia/licencia CC-BY-3.0 de la fuente digital no coincide.");
  }
  if (!/CC0/iu.test(publicationStmt) || !publicationStmt.includes(DATASET_LICENSE)) {
    throw new Error("El TEI no declara la licencia CC0 fijada para el marcado del repositorio.");
  }
  const body = extractElement(xml, "body");
  if (!body) throw new Error("El TEI carece de <body>.");
  let prepared = body
    .replace(/<speaker\b[^>]*>/giu, "")
    .replace(/<\/speaker>/giu, "\n")
    .replace(/<stage\b[^>]*>/giu, " (")
    .replace(/<\/stage>/giu, ") ")
    .replace(/<(?:sp|div|head|note|p|l)\b[^>]*>/giu, "\n")
    .replace(/<\/(?:sp|div|head|note|p|l)>/giu, "\n")
    .replace(/<[^>]+>/gu, " ");
  prepared = decodeXmlEntities(prepared)
    .replace(/\r\n?/gu, "\n")
    .replace(/[ \t]+/gu, " ")
    .replace(/ *\n */gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .normalize("NFC")
    .trim() + "\n";
  const codePoints = Array.from(prepared).length;
  if (codePoints < MIN_TEXT_CODEPOINTS) {
    throw new Error("El cuerpo TEI preparado contiene menos de " + MIN_TEXT_CODEPOINTS + " puntos de código.");
  }
  return Object.freeze({
    text: prepared, codePoints, author, title,
    originalSource: "La Cantora Foaiei Sătești, Iași, 1840",
    digitalSource: "Biblioteca Metropolitană Bucureşti",
    digitalSourceLicense: "CC-BY-3.0",
    datasetLicense: "CC0-1.0"
  });
}
async function fetchPinnedFile(path, limit, label) {
  const safe = safeRelativePath(path, label + " path");
  const requested = new URL(
    "https://raw.githubusercontent.com/" + DATA199_REPOSITORY + "/" +
    DATA199_PINNED_COMMIT + "/" + safe.split("/").map(encodeURIComponent).join("/")
  );
  const response = await fetch(requested, {
    headers: {
      accept: "application/xml,text/plain,application/json;q=0.9,*/*;q=0.1",
      "user-agent": "MotorLiterario-DATA199-private-development/1.0 (https://github.com/jmpixelapp-jpg/desarrollo)"
    },
    redirect: "follow",
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error(label + " devolvió HTTP " + response.status + ".");
  const final = new URL(response.url || requested.href);
  if (final.protocol !== "https:" || final.hostname !== "raw.githubusercontent.com" ||
      final.pathname !== requested.pathname || final.search || final.hash) {
    await response.body?.cancel();
    throw new Error(label + " se redirigió fuera del commit/ruta fijados.");
  }
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit) {
    await response.body?.cancel();
    throw new Error(label + " supera el límite de bytes.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0 || bytes.length > limit) throw new Error(label + " está vacío o supera el máximo.");
  return Object.freeze({ bytes, text: decodeUtf8(bytes, label), sha256: sha256(bytes), url: requested.href });
}
function chunkAtGraphemeBoundaries(text) {
  if (typeof Intl.Segmenter !== "function") throw new Error("Intl.Segmenter es obligatorio para DATA-199.");
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  const result = [];
  let start = 0, count = 0;
  for (const item of segmenter.segment(text)) {
    const size = Array.from(item.segment).length;
    if (size > MAX_OBSERVATION_CODEPOINTS) throw new Error("Grafema superior al límite.");
    if (count > 0 && count + size > MAX_OBSERVATION_CODEPOINTS) {
      result.push(text.slice(start, item.index));
      start = item.index;
      count = 0;
    }
    count += size;
    if (result.length >= MAX_CHUNKS) throw new Error("El texto superó el límite de chunks DATA-199.");
  }
  if (start < text.length || result.length === 0) result.push(text.slice(start));
  return result;
}
function combineFit(values) {
  for (const status of ["mismatch", "mixed", "partial", "unverifiable"]) if (values.includes(status)) return status;
  return "consistent";
}
function structuralCounts(text) {
  const lines = text.split("\n");
  let punctuation = 0;
  for (const character of text) if (/\p{P}/u.test(character)) punctuation += 1;
  const words = [...new Intl.Segmenter("ro", { granularity: "word" }).segment(text)];
  const sentences = [...new Intl.Segmenter("ro", { granularity: "sentence" }).segment(text)];
  return {
    paragraphCount: text.split(/\n[ \t]*\n+/u).filter(value => value.trim()).length,
    lineCount: lines.length,
    speakerLabelLineCount: (text.match(/^\s*[A-ZĂÂÎȘȚ][A-ZĂÂÎȘȚ 0-9.,'’()-]{1,80}\s*$/gmu) ?? []).length,
    punctuationMarkCount: punctuation,
    wordSegmentCount: words.filter(item => item.isWordLike).length,
    sentenceSegmentCount: sentences.length
  };
}
async function observePreparedText(text) {
  const chunks = chunkAtGraphemeBoundaries(text);
  const language = [], script = [], direction = [];
  const scriptCounts = Object.create(null), warningLayerCounts = Object.create(null), unexpectedScripts = Object.create(null);
  let complete = true, warningCount = 0, omissionCount = 0, processedTextUnits = 0, observedCodePoints = 0;
  for (let index = 0; index < chunks.length; index += 1) {
    const result = observeNarrativeSourceSurface({
      projectId: "area2-data199-rodracor-romanian",
      documentId: DATA199_SOURCE_ID + ":chunk-" + (index + 1),
      revision: 0, language: "ro", text: chunks[index], sourceFormat: "txt"
    }, { maxCodePoints: MAX_OBSERVATION_CODEPOINTS });
    if (result.status !== "complete") complete = false;
    language.push(result.languageFit?.status ?? "unverifiable");
    script.push(result.languageFit?.scriptStatus ?? "unverifiable");
    direction.push(result.languageFit?.directionStatus ?? "unverifiable");
    warningCount += result.warnings?.length ?? 0;
    omissionCount += result.omissions?.length ?? 0;
    processedTextUnits += result.processedTextUnits ?? 0;
    observedCodePoints += result.counts?.codePoints ?? 0;
    for (const [key, value] of Object.entries(result.counts?.scripts ?? {})) scriptCounts[key] = (scriptCounts[key] ?? 0) + value;
    for (const [key, value] of Object.entries(result.warningLayerCounts ?? {})) warningLayerCounts[key] = (warningLayerCounts[key] ?? 0) + value;
    for (const name of result.languageFit?.unexpectedScripts ?? []) unexpectedScripts[name] = (unexpectedScripts[name] ?? 0) + 1;
  }
  if (observedCodePoints !== Array.from(text).length) throw new Error("Observación DATA-199 no reconcilia todos los puntos de código.");
  return Object.freeze({
    sourceId: DATA199_SOURCE_ID, baseLanguage: "ro", languageTag: "ro", sourceLocale: "ro",
    documentCount: 1, byteLength: Buffer.byteLength(text, "utf8"),
    observedCodePoints, processedTextUnits, chunkCount: chunks.length,
    complete, languageFit: combineFit(language), scriptFit: combineFit(script), directionFit: combineFit(direction),
    warningCount, omissionCount, scriptCounts, warningLayerCounts, unexpectedScripts,
    sha256Verified: true, structure: structuralCounts(text)
  });
}
async function assertRomanianTarget() {
  const registry = await loadArea2SourceCorpusTargetCatalog();
  if (!registry.targets.some(item => item.baseLanguage === "ro" && item.languageTag === "ro")) {
    throw new Error("El tag base ro no figura en el catálogo 30/97.");
  }
}
async function createEmptyWorkspace(path) {
  const absolute = resolve(path);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Workspace DATA-199 inseguro.");
  const root = await realpath(absolute);
  if ((await readdir(root)).length !== 0) throw new Error("Workspace DATA-199 ocupado; no se sobrescribió.");
  return root;
}
async function readPrivate(root, relativePath, maxBytes, label) {
  const path = resolve(root, safeRelativePath(relativePath, label + " path"));
  if (!isWithin(root, path)) throw new Error(label + " sale del workspace.");
  const info = await lstat(path, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() || info.size <= 0n || info.size > BigInt(maxBytes)) throw new Error(label + " no es archivo regular válido.");
  const actual = await realpath(path);
  if (!isWithin(root, actual)) throw new Error(label + " resuelve fuera del workspace.");
  const bytes = await readFile(actual);
  return Object.freeze({ bytes, byteLength: bytes.length });
}
function buildPrivateManifest(fetched, parsed) {
  const now = new Date().toISOString();
  return {
    schemaVersion: "1.0.0", corpusId: DATA199_CORPUS_ID,
    purpose: "internal-component-development", policyId: DATA199_POLICY_ID,
    authorizationDocument: "docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md",
    sourceId: DATA199_SOURCE_ID,
    rightsScope: "single-rodracor-tei-work-ro000021-original-edition-1840-brazil-author-term-and-cc-by-digital-source-review",
    usage: {
      development: true, extractorDevelopment: true, unicodeAndScriptObservation: true,
      segmentationDevelopment: true, componentQualityAssessment: true, training: true,
      runtime: false, product: false, gold: false, redistribution: false
    },
    resource: {
      documentId: DATA199_SOURCE_ID, sourceWorkId: "VASILE-ALECSANDRI-FARMAZONUL-DIN-HARLAU-1840",
      title: "Farmazonul din Hârlău", author: "Vasile Alecsandri",
      authorBirthYear: 1821, authorDeathYear: 1890,
      sourceProvider: "RoDraCor / Biblioteca Metropolitană Bucureşti",
      baseLanguage: "ro", languageTag: "ro", originalLanguageTag: "ro", sourceLocale: "ro",
      family: "dramatic-literary-corpus", publicationYear: 1840, sourceEditionYear: 1840,
      sourceQuality: "RoDraCor TEI encoding derived from the Biblioteca Metropolitană Bucureşti digital source",
      sourceQualityNote: "The pinned TEI identifies the original 1840 Iași edition, a digitized source at Biblioteca Metropolitană Bucureşti (CC-BY-3.0), and CC0 for the RoDraCor TEI rendition. The TEI has not been independently proofread. Historical Romanian spelling is preserved; no modernization or OCR repair is applied.",
      rights: {
        status: "reviewed-for-development-scope",
        workBasis: "public-domain-brazil-author-term",
        editionBasis: "public-domain-original-edition-1840",
        transcriptionBasis: "CC-BY-3.0-digital-source-attribution",
        jurisdictionCode: "BR", reviewerReference: DATA199_REVIEW_REFERENCE,
        reviewedAt: "2026-12-05T00:00:00.000Z",
        legalBasis: "Vasile Alecsandri died on 22 August 1890 (Muzeul Național al Literaturii Române Iași). Under Brazil Lei 9.610/1998 art. 41, economic rights last for the author's life plus 70 years from 1 January after death. The term for this author ended on 31 December 1960 and the underlying work entered the Brazilian public domain on 1 January 1961. The TEI identifies the original source as La Cantora Foaiei Sătești, Iași, 1840, separately marked public domain. The digital source is attributed to Biblioteca Metropolitană Bucureşti under CC-BY-3.0; the RoDraCor TEI rendition is declared CC0. This is a documented internal project assessment, not legal advice.",
        legalEvidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
        authorEvidenceUrl: "https://www.muzeulliteraturiiiasi.ro/e-arhiva-vasile-alecsandri/",
        workEvidenceUrl: "https://github.com/dracor-org/rodracor/blob/973767c79485fc66d27c13cb0b87b798c6481dfc/tei/alecsandri-farmazonul-din-harlau.xml",
        editionEvidenceUrl: "https://restitutio.bcub.ro/storage/item/2024/Jun/contributiune-la-bibliografia-romaneasca/E2ADTuQT0oHDuEySpqK4ccabodwfniGWl0gOtz5K.pdf",
        digitalSourceEvidenceUrl: "http://digitool.bibmet.ro:8881/R/ATMVTFHRUFFL61XYD1EKBIRG1MRG15M8A5HITEJMVVDGU3VJJD-07904?func=results-jump-full&set_entry=000003&set_number=000793&base=GEN01",
        additionalRightsReview: "The permission is limited to source item ro000021 and its 1840 edition. CC-BY-3.0 attribution is retained; CC0 applies only to the TEI dataset contribution. No other Romanian play or later edition is included."
      },
      authorship: { status: "historical-author-and-work-identity-reviewed", author: "Vasile Alecsandri", evidenceUrl: "https://www.muzeulliteraturiiiasi.ro/e-arhiva-vasile-alecsandri/" },
      license: {
        datasetRendition: "CC0-1.0", datasetLicenseUrl: DATASET_LICENSE,
        digitalSourceLicense: "CC-BY-3.0", digitalSourceLicenseUrl: DIGITAL_SOURCE_LICENSE,
        digitalSourceProvider: "Biblioteca Metropolitană Bucureşti",
        digitalSourceAttribution: "Biblioteca Metropolitană Bucureşti; RoDraCor / METRA project editorial team",
        attributionRetainedInMetadata: true, repository: DATA199_REPOSITORY, pinnedCommit: DATA199_PINNED_COMMIT
      },
      retrieval: {
        relativePath: "prepared-ro.txt",
        byteLength: Buffer.byteLength(parsed.text, "utf8"),
        sha256: sha256(Buffer.from(parsed.text, "utf8")),
        retrievedAt: now
      },
      acquisitionTrace: {
        adapter: "DATA199-pinned-RoDraCor-single-work-romanian",
        repository: DATA199_REPOSITORY, pinnedCommit: DATA199_PINNED_COMMIT,
        sourcePath: DATA199_SOURCE_PATH, sourceRawUrl: fetched.source.url,
        sourceXmlSha256: fetched.source.sha256, sourceXmlByteLength: fetched.source.bytes.length,
        corpusMetadataRawUrl: fetched.corpus.url, corpusMetadataSha256: fetched.corpus.sha256,
        repositoryLicenseRawUrl: fetched.license.url, repositoryLicenseSha256: fetched.license.sha256,
        sourceWorkId: "ro000021",
        originalSource: parsed.originalSource, digitalSource: parsed.digitalSource,
        preparation: [
          "keep the pinned TEI source byte-for-byte as raw-source.xml",
          "extract only the TEI body after exact header/rights checks",
          "retain speaker, stage direction, paragraph, division and heading boundaries",
          "decode only predefined/numeric XML entities",
          "convert line endings to LF and normalize Unicode to NFC",
          "preserve historical spelling/punctuation; no translation, modernization or OCR repair"
        ],
        coverageLevel: "base-language-only-no-regional-variant-inference",
        dataRole: "external-private-development-and-statistical-training-not-project-originals"
      }
    }
  };
}
async function writeWorkspace(workspace, fetched, parsed) {
  const root = await createEmptyWorkspace(workspace);
  try {
    const item = resolve(root, DATA199_SOURCE_ID);
    await mkdir(item, { mode: 0o700 });
    await mkdir(resolve(item, "provenance"), { mode: 0o700 });
    await writeFile(resolve(item, "raw-source.xml"), fetched.source.bytes, { flag: "wx", mode: 0o600 });
    await writeFile(resolve(item, "prepared-ro.txt"), Buffer.from(parsed.text, "utf8"), { flag: "wx", mode: 0o600 });
    await writeFile(resolve(item, "provenance/corpus.xml"), fetched.corpus.bytes, { flag: "wx", mode: 0o600 });
    await writeFile(resolve(item, "provenance/LICENSE"), fetched.license.bytes, { flag: "wx", mode: 0o600 });
    await writeFile(resolve(item, "manifest.json"), JSON.stringify(buildPrivateManifest(fetched, parsed), null, 2) + "\n",
      { flag: "wx", mode: 0o600 });
    return root;
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}
async function auditPrivateSource(root) {
  const item = resolve(root, DATA199_SOURCE_ID);
  const info = await lstat(item, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("No existe la carpeta regular DATA-199.");
  const mf = await readPrivate(item, "manifest.json", 2 * 1024 * 1024, "manifest.json");
  const manifest = JSON.parse(decodeUtf8(mf.bytes, "manifest.json"));
  const r = manifest.resource;
  if (manifest.schemaVersion !== "1.0.0" || manifest.corpusId !== DATA199_CORPUS_ID ||
      manifest.policyId !== DATA199_POLICY_ID || manifest.sourceId !== DATA199_SOURCE_ID ||
      manifest.purpose !== "internal-component-development" ||
      manifest.usage?.development !== true || manifest.usage?.training !== true ||
      manifest.usage?.runtime !== false || manifest.usage?.product !== false ||
      manifest.usage?.gold !== false || manifest.usage?.redistribution !== false ||
      r?.documentId !== DATA199_SOURCE_ID || r?.sourceWorkId !== "VASILE-ALECSANDRI-FARMAZONUL-DIN-HARLAU-1840" ||
      r?.baseLanguage !== "ro" || r?.languageTag !== "ro" ||
      r?.rights?.reviewerReference !== DATA199_REVIEW_REFERENCE ||
      r?.rights?.workBasis !== "public-domain-brazil-author-term" ||
      r?.rights?.editionBasis !== "public-domain-original-edition-1840" ||
      r?.rights?.transcriptionBasis !== "CC-BY-3.0-digital-source-attribution" ||
      r?.license?.datasetRendition !== "CC0-1.0" ||
      r?.license?.digitalSourceLicense !== "CC-BY-3.0" ||
      r?.license?.digitalSourceProvider !== "Biblioteca Metropolitană Bucureşti" ||
      r?.license?.attributionRetainedInMetadata !== true ||
      r?.license?.repository !== DATA199_REPOSITORY ||
      r?.license?.pinnedCommit !== DATA199_PINNED_COMMIT) {
    throw new Error("La identidad o los permisos del manifiesto no satisfacen DATA-199.");
  }
  const raw = await readPrivate(item, "raw-source.xml", MAX_SOURCE_BYTES, "TEI original bruto");
  if (raw.byteLength !== r.acquisitionTrace?.sourceXmlByteLength ||
      sha256(raw.bytes) !== r.acquisitionTrace?.sourceXmlSha256) throw new Error("Hash/bytes TEI bruto no coincide.");
  const corpus = await readPrivate(item, "provenance/corpus.xml", MAX_EVIDENCE_BYTES, "corpus.xml");
  const corpusText = decodeUtf8(corpus.bytes, "corpus.xml");
  if (sha256(corpus.bytes) !== r.acquisitionTrace?.corpusMetadataSha256 ||
      !/Romanian Drama Corpus/iu.test(corpusText) || !/CC0/iu.test(corpusText)) {
    throw new Error("La metadata del corpus RoDraCor no conserva evidencia CC0.");
  }
  const license = await readPrivate(item, "provenance/LICENSE", MAX_EVIDENCE_BYTES, "LICENSE");
  const licenseText = decodeUtf8(license.bytes, "LICENSE");
  if (sha256(license.bytes) !== r.acquisitionTrace?.repositoryLicenseSha256 ||
      !/CC0 1\.0 Universal/iu.test(licenseText)) throw new Error("La licencia de repositorio no coincide.");
  const xml = decodeUtf8(raw.bytes, "TEI bruto");
  const parsed = parseRoDraCorFarmazonul(xml);
  const prepared = await readPrivate(item, "prepared-ro.txt", MAX_SOURCE_BYTES, "texto preparado");
  const hash = sha256(prepared.bytes);
  if (prepared.byteLength !== r.retrieval?.byteLength || hash !== r.retrieval?.sha256) {
    throw new Error("ByteLength/SHA-256 del texto preparado no coincide.");
  }
  const text = decodeUtf8(prepared.bytes, "texto preparado");
  if (text !== parsed.text || hash !== sha256(Buffer.from(parsed.text, "utf8"))) {
    throw new Error("El texto preparado no se reproduce desde el TEI fijado.");
  }
  const summary = await observePreparedText(text);
  return Object.freeze({ manifest, summary, rawSha256: sha256(raw.bytes), preparedSha256: hash });
}
async function acquire({ workspace = DEFAULT_DATA199_WORKSPACE } = {}) {
  await assertRomanianTarget();
  const [source, corpus, license] = await Promise.all([
    fetchPinnedFile(DATA199_SOURCE_PATH, MAX_SOURCE_BYTES, "TEI ro000021"),
    fetchPinnedFile("corpus.xml", MAX_EVIDENCE_BYTES, "corpus.xml"),
    fetchPinnedFile("LICENSE", MAX_EVIDENCE_BYTES, "LICENSE")
  ]);
  const fetched = { source, corpus, license };
  const parsed = parseRoDraCorFarmazonul(source.text);
  const root = await writeWorkspace(workspace, fetched, parsed);
  try {
    const audit = await auditPrivateSource(root);
    return Object.freeze({ status: "acquired-and-audited", workspace: root, sourceCount: 1,
      baseLanguageCount: 1, targetTagCount: 1, audit: audit.summary });
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}
export async function auditRodracorRomanian({ workspace = DEFAULT_DATA199_WORKSPACE } = {}) {
  await assertRomanianTarget();
  const absolute = resolve(workspace);
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Workspace DATA-199 inexistente o inseguro.");
  const root = await realpath(absolute);
  const audit = await auditPrivateSource(root);
  return Object.freeze({ status: "audit-passed", audit: audit.summary,
    rawSha256Verified: true, preparedSha256Verified: true });
}
function publicSummary(result) {
  const s = result.audit;
  return {
    status: result.status,
    sourceCount: result.sourceCount ?? 1,
    baseLanguageCount: result.baseLanguageCount ?? 1,
    targetTagCount: result.targetTagCount ?? 1,
    audit: {
      baseLanguage: s.baseLanguage, languageTag: s.languageTag, byteLength: s.byteLength,
      observedCodePoints: s.observedCodePoints, processedTextUnits: s.processedTextUnits,
      chunkCount: s.chunkCount, complete: s.complete,
      languageFit: s.languageFit, scriptFit: s.scriptFit, directionFit: s.directionFit,
      warningCount: s.warningCount, omissionCount: s.omissionCount,
      warningLayerCounts: s.warningLayerCounts, unexpectedScripts: s.unexpectedScripts,
      structure: s.structure, sha256Verified: s.sha256Verified
    }
  };
}
async function main() {
  const args = process.argv.slice(2);
  const workspaceArg = args.find(item => item.startsWith("--workspace="));
  const workspace = workspaceArg ? resolve(workspaceArg.slice("--workspace=".length)) : DEFAULT_DATA199_WORKSPACE;
  const result = args.includes("--audit-only")
    ? await auditRodracorRomanian({ workspace })
    : await acquire({ workspace });
  process.stdout.write(JSON.stringify(publicSummary(result), null, 2) + "\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write("DATA-199 ERROR: " + String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
