#!/usr/bin/env node
/**
 * DATA-30 — private TEI corpus acquisition for Romanian.
 * Retrieves the exact reviewed TEI at a pinned Git commit, verifies the Git
 * object identity and CC0 declarations, then preserves both the original XML
 * and the extracted text in a private workspace with independent hashes.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, realpath, readdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditHumanTestCorpus } from "./audit-human-test-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CATALOG = resolve(SCRIPT_DIR, "../data/human-test-corpus/verified-tei-source-catalog.json");
const DEFAULT_WORKSPACE = resolve(SCRIPT_DIR, "../.private-human-test-corpus/rodracor-iorgu");
const REPOSITORY = "dracor-org/rodracor";
const SAMPLE_ID = "ro-iorgu-de-la-sadagura-1844-cc0";
const PINNED_COMMIT = "ec0853024c90e51f0e2f7e0d56770e1440a4a2fc";
const SOURCE_PATH = "tei/alecsandri-iorgu-de-la-sadagura.xml";
const EXPECTED_GIT_BLOB_SHA1 = "aa77e56988dccd9076e98ddb6dbdd2e18f1c9479";
const LICENSE_PATH = "LICENSE";
const CORPUS_MANIFEST_PATH = "corpus.xml";
const MAX_SOURCE_BYTES = 2 * 1024 * 1024;
const MAX_LICENSE_BYTES = 64 * 1024;
const MIN_TEXT_CODE_POINTS = 10_000;
const USER_AGENT = "MotorLiterario-DATA30-private-TEI-acquisition/1.0 (https://github.com/jmpixelapp-jpg/desarrollo)";
const USAGE = Object.freeze({
  testOnly: true, product: false, training: false, gold: false, redistribution: false
});

function fail(message) {
  throw new Error("DATA-30 adquisición TEI rumana: " + message);
}

function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function gitBlobSha1(bytes) {
  const header = Buffer.from("blob " + String(bytes.byteLength) + "\0", "utf8");
  return createHash("sha1").update(header).update(bytes).digest("hex");
}

function safeRepoPath(value, label) {
  if (typeof value !== "string" || !value || value.length > 1_024 ||
      value.includes("\\") || value.includes(":") || value.startsWith("/") ||
      value.split("/").some(part => !part || part === "." || part === "..")) {
    throw new TypeError(label + " no es una ruta relativa Git segura.");
  }
  return value;
}

function decodeXmlEntities(value) {
  return value
    .replace(/&amp;/gu, "&")
    .replace(/&lt;/gu, "<")
    .replace(/&gt;/gu, ">")
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .replace(/&#x([0-9a-f]{1,6});/giu, (_match, hex) => {
      const codePoint = Number.parseInt(hex, 16);
      if (codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        throw new Error("Entidad XML hexadecimal inválida.");
      }
      return String.fromCodePoint(codePoint);
    })
    .replace(/&#([0-9]{1,7});/gu, (_match, decimal) => {
      const codePoint = Number.parseInt(decimal, 10);
      if (codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
        throw new Error("Entidad XML decimal inválida.");
      }
      return String.fromCodePoint(codePoint);
    });
}

function extractTagText(xml, tag) {
  const pattern = new RegExp("<" + tag + "\\b[^>]*>([\\s\\S]*?)<\\/" + tag + ">", "u");
  const match = pattern.exec(xml);
  return match
    ? decodeXmlEntities(match[1].replace(/<[^>]*>/gu, " ").replace(/\s+/gu, " ").trim())
    : "";
}

export function teiXmlToText(xml) {
  if (typeof xml !== "string" || !xml || Buffer.byteLength(xml, "utf8") > MAX_SOURCE_BYTES) {
    throw new TypeError("El XML TEI está vacío o supera el límite.");
  }
  if (xml.startsWith("\uFEFF") || xml.includes("\u0000")) {
    throw new Error("El XML TEI contiene BOM o NUL.");
  }
  const bodyMatch = /<body\b[^>]*>([\s\S]*?)<\/body>/u.exec(xml);
  if (!bodyMatch) throw new Error("El TEI no contiene un body narrativo completo.");

  let text = bodyMatch[1]
    .replace(/<!--[\s\S]*?-->/gu, " ")
    .replace(/<speaker\b[^>]*>/gu, "\n\nSPEAKER: ")
    .replace(/<\/speaker>/gu, "\n")
    .replace(/<stage\b[^>]*>/gu, "\n[")
    .replace(/<\/stage>/gu, "]\n")
    .replace(/<head\b[^>]*>/gu, "\n\n")
    .replace(/<\/head>/gu, "\n\n")
    .replace(/<p\b[^>]*>/gu, "\n")
    .replace(/<\/p>/gu, "\n\n")
    .replace(/<l\b[^>]*>/gu, "\n")
    .replace(/<\/l>/gu, "\n")
    .replace(/<lb\b[^>]*\/?>/gu, "\n")
    .replace(/<\/sp>/gu, "\n\n")
    .replace(/<sp\b[^>]*>/gu, "\n")
    .replace(/<\/div>/gu, "\n\n")
    .replace(/<div\b[^>]*>/gu, "\n\n")
    .replace(/<\/argument>/gu, "\n")
    .replace(/<argument\b[^>]*>/gu, "\n")
    .replace(/<[^>]*>/gu, " ");

  text = decodeXmlEntities(text)
    .replace(/\u00a0/gu, " ")
    .replace(/[ \t]+/gu, " ")
    .replace(/ *\n */gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();

  if (/&(?:[A-Za-z#][A-Za-z0-9#xX]*);/u.test(text)) {
    throw new Error("La extracción TEI dejó entidades XML sin resolver.");
  }
  return text;
}

async function fetchPinnedRawFile(commit, path, maxBytes, label) {
  safeRepoPath(path, label);
  if (commit !== PINNED_COMMIT) fail("el commit no coincide con la revisión fijada.");
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const requested = new URL(
    "https://raw.githubusercontent.com/" + REPOSITORY + "/" + commit + "/" + encodedPath
  );
  const response = await fetch(requested, {
    headers: {
      accept: "application/xml, text/plain;q=0.9, */*;q=0.1",
      "user-agent": USER_AGENT
    },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error(label + " devolvió HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || requested.href);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "raw.githubusercontent.com" ||
      finalUrl.pathname !== requested.pathname) {
    throw new Error(label + " se redirigió fuera del commit o archivo fijado.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.byteLength > maxBytes) {
    throw new Error(label + " está vacío o supera el límite.");
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(label + " no contiene UTF-8 válido.");
  }
  if (text.startsWith("\uFEFF") || text.includes("\u0000")) {
    throw new Error(label + " contiene BOM o NUL.");
  }
  return Object.freeze({
    bytes, text, url: requested.href, sha256: sha256(bytes), gitBlobSha1: gitBlobSha1(bytes)
  });
}

function requireCatalogRecord(catalog) {
  if (catalog?.schemaVersion !== "1.0.0" ||
      catalog?.catalogId !== "AREA2-DATA163-VERIFIED-TEI-CC0-TEST-SOURCES" ||
      catalog?.purpose !== "private-technical-tests-only" ||
      !Array.isArray(catalog.sources)) {
    fail("el catálogo TEI no cumple el contrato.");
  }
  const matches = catalog.sources.filter(record => record.sampleId === SAMPLE_ID);
  if (matches.length !== 1) fail("el sampleId no tiene una entrada única.");
  const record = matches[0];
  for (const [key, expected] of Object.entries({
    repository: REPOSITORY,
    pinnedCommit: PINNED_COMMIT,
    manifestPath: CORPUS_MANIFEST_PATH,
    licensePath: LICENSE_PATH,
    sourcePath: SOURCE_PATH,
    expectedGitBlobSha1: EXPECTED_GIT_BLOB_SHA1,
    baseLanguage: "ro",
    languageTag: "ro",
    originalLanguageTag: "ro",
    sourceLocale: "ro",
    family: "literary-corpus",
    title: "Iorgu de la Sadagura",
    author: "Vasile Alecsandri",
    publicationYear: 1844,
    sourceEditionYear: 1844,
    authorDeathYear: 1890
  })) {
    if (record[key] !== expected) fail("el registro ha cambiado en " + key + ".");
  }
  if (record.rightsBases?.work !== "public-domain" ||
      record.rightsBases?.edition !== "public-domain" ||
      record.rightsBases?.transcription !== "CC0-1.0" ||
      record.usage?.testOnly !== true || record.usage?.product !== false ||
      record.usage?.training !== false || record.usage?.gold !== false ||
      record.usage?.redistribution !== false) {
    fail("el registro no tiene el alcance PD/CC0 y test-only revisado.");
  }
  return record;
}

async function createPrivateWorkspace(path) {
  const absolute = resolve(path);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) {
    fail("el workspace debe ser un directorio privado real.");
  }
  const root = await realpath(absolute);
  if ((await readdir(root)).length > 0) {
    fail("el workspace ya contiene archivos; no se sobrescribió nada.");
  }
  return root;
}

export async function acquireRomanianTeiSample({
  workspace = DEFAULT_WORKSPACE,
  catalogPath = DEFAULT_CATALOG
} = {}) {
  const catalogBytes = await readFile(resolve(catalogPath));
  let catalog;
  try {
    catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(catalogBytes));
  } catch {
    fail("el catálogo no es JSON UTF-8 válido.");
  }
  const record = requireCatalogRecord(catalog);
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  if (!targetCatalog.targets.some(item =>
    item.baseLanguage === "ro" && item.languageTag === "ro")) {
    fail("el idioma ro no existe en el catálogo 30/97.");
  }

  const [manifestFile, licenseFile, teiFile] = await Promise.all([
    fetchPinnedRawFile(record.pinnedCommit, record.manifestPath, 64 * 1024, "corpus.xml"),
    fetchPinnedRawFile(record.pinnedCommit, record.licensePath, MAX_LICENSE_BYTES, "LICENSE CC0"),
    fetchPinnedRawFile(record.pinnedCommit, record.sourcePath, MAX_SOURCE_BYTES, "TEI de la obra")
  ]);
  if (teiFile.gitBlobSha1 !== record.expectedGitBlobSha1) {
    fail("el Git blob SHA-1 no coincide con el TEI fijado.");
  }
  if (!/Creative Commons Legal Code/iu.test(licenseFile.text) ||
      !/CC0 1\.0 Universal/iu.test(licenseFile.text) ||
      !/Statement of Purpose/iu.test(licenseFile.text) ||
      !/2\. Waiver/iu.test(licenseFile.text)) {
    fail("LICENSE no contiene el texto legal CC0 1.0 esperado.");
  }
  if (!/Romanian Drama Corpus/u.test(manifestFile.text) ||
      !/creativecommons\.org\/share-your-work\/public-domain\/cc0\//iu.test(manifestFile.text)) {
    fail("corpus.xml no declara el corpus y la dedicación CC0.");
  }

  const xml = teiFile.text;
  const title = extractTagText(xml, "title");
  const author = extractTagText(xml, "author");
  const minimumCodePoints = record.minimumCodePoints ?? MIN_TEXT_CODE_POINTS;
  if (!/<TEI\b[^>]*xml:lang=["']ro["']/u.test(xml) ||
      !/xml:id=["']ro000031["']/u.test(xml) ||
      title !== record.title || !author.includes(record.author) ||
      !/<event\b[^>]*type=["']print["'][^>]*when=["']1844["']/u.test(xml) ||
      !/<bibl\b[^>]*type=["']originalSource["'][^>]*>[\s\S]*?public domain[\s\S]*?<\/bibl>/iu.test(xml) ||
      !/creativecommons\.org\/publicdomain\/zero\/1\.0\//iu.test(xml)) {
    fail("Los metadatos TEI no coinciden con autor, lengua, impresión 1844 y declaración PD/CC0.");
  }

  const text = teiXmlToText(xml);
  const codePoints = Array.from(text).length;
  if (codePoints < minimumCodePoints) {
    fail("el TEI contiene menos puntos de código útiles que el mínimo revisado.");
  }
  const speakerCount = (xml.match(/<speaker\b/gu) || []).length;
  const stageCount = (xml.match(/<stage\b/gu) || []).length;
  const paragraphCount = (xml.match(/<p\b/gu) || []).length;
  if (speakerCount < 3 || stageCount < 1 || paragraphCount < 10) {
    fail("el TEI no conserva los elementos dialogales/estructurales mínimos esperados.");
  }

  const root = await createPrivateWorkspace(workspace);
  const sourceRelativePath = "sources/ro/" + record.sampleId + ".xml";
  const textRelativePath = "texts/ro/" + record.sampleId + ".txt";
  const sourcePath = resolve(root, sourceRelativePath);
  const textPath = resolve(root, textRelativePath);
  if (!isWithin(root, sourcePath) || !isWithin(root, textPath)) {
    fail("una salida sale del workspace privado.");
  }
  await mkdir(dirname(sourcePath), { recursive: true, mode: 0o700 });
  await mkdir(dirname(textPath), { recursive: true, mode: 0o700 });
  await writeFile(sourcePath, teiFile.bytes, { flag: "wx", mode: 0o600 });
  const textBytes = Buffer.from(text, "utf8");
  await writeFile(textPath, textBytes, { flag: "wx", mode: 0o600 });

  const retrievedAt = new Date().toISOString();
  const manifest = {
    schemaVersion: "1.0.0",
    corpusId: "AREA2-HUMAN-AUTHORIZED-TEST-CORPUS",
    purpose: "internal-tests-only",
    rightsScope: "per-work-edition-transcription-and-jurisdiction",
    usage: USAGE,
    resources: [{
      documentId: record.documentId,
      sourceWorkId: record.sourceWorkId,
      author: record.author,
      title: record.title,
      sourceProvider: record.provider,
      baseLanguage: "ro",
      languageTag: "ro",
      originalLanguageTag: "ro",
      family: "literary-corpus",
      publicationYear: 1844,
      authorDeathYear: 1890,
      sourcePageUrl: record.sourcePageUrl,
      sourceWorkUrl: record.sourceWorkUrl,
      authorshipEvidenceUrl: record.authorshipEvidenceUrl,
      license: "CC0-1.0",
      attribution: record.attribution ?? null,
      sourceQuality: record.sourceQuality,
      sourceQualityNote: record.sourceQualityNote,
      expectedCompleteness: record.expectedCompleteness,
      rights: {
        status: "approved",
        workBasis: "public-domain",
        editionBasis: "public-domain",
        transcriptionBasis: "CC0-1.0",
        license: "CC0-1.0",
        workStatus: "approved",
        editionStatus: "approved",
        transcriptionStatus: "approved",
        reviewerReference: record.rightsReviewReference,
        jurisdictionCode: "BR",
        legalBasis: record.rightsLegalBasis,
        evidenceUrl: record.legalEvidenceUrl,
        reviewedAt: record.rightsReviewedAt,
        sourceEditionYear: 1844,
        authorshipEvidenceUrl: record.authorshipEvidenceUrl
      },
      authorship: {
        status: "human-authored",
        evidenceUrl: record.authorshipEvidenceUrl
      },
      usage: USAGE,
      retrieval: {
        retrievedAt,
        relativePath: textRelativePath,
        byteLength: textBytes.byteLength,
        sha256: sha256(textBytes)
      },
      acquisitionTrace: {
        adapter: "DATA30-pinned-RoDraCor-TEI-CC0",
        repository: REPOSITORY,
        pinnedCommit: PINNED_COMMIT,
        manifestPath: CORPUS_MANIFEST_PATH,
        manifestSha256: manifestFile.sha256,
        licensePath: LICENSE_PATH,
        licenseSha256: licenseFile.sha256,
        sourcePath: SOURCE_PATH,
        sourceRawUrl: teiFile.url,
        sourceFileSha256: teiFile.sha256,
        sourceGitBlobSha1: teiFile.gitBlobSha1,
        expectedGitBlobSha1: record.expectedGitBlobSha1,
        sourceRelativePath,
        sourceRelativeSha256: sha256(teiFile.bytes),
        sourceLocale: "ro",
        targetCoverageLevel: "base-language-only",
        sourceEditionYear: 1844,
        attribution: record.attribution ?? null,
        authorshipEvidenceUrl: record.authorshipEvidenceUrl,
        rightsReviewReference: record.rightsReviewReference,
        rightsLegalBasis: record.rightsLegalBasis,
        extraction: "TEI-body-preserving-head-speaker-stage-p-p-l-v1",
        counts: { speakerCount, stageCount, paragraphCount },
        sourceByteLength: teiFile.bytes.byteLength,
        preparedTextByteLength: textBytes.byteLength,
        sourceQuality: record.sourceQuality
      }
    }]
  };
  await writeFile(resolve(root, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", {
    flag: "wx", mode: 0o600
  });
  const report = await auditHumanTestCorpus({ workspace: root });
  return Object.freeze({
    sampleId: SAMPLE_ID,
    baseLanguage: "ro",
    sourceLocale: "ro",
    targetLanguageTag: "ro",
    sourceBytes: teiFile.bytes.byteLength,
    preparedBytes: textBytes.byteLength,
    sourceArtifactBytes: teiFile.bytes.byteLength,
    observedCodePoints: codePoints,
    minimumCodePoints,
    speakerCount,
    stageCount,
    paragraphCount,
    sha256Verified: true,
    rightsEvidenceMatched: true,
    report
  });
}

function parseArguments(argv) {
  const args = { workspace: DEFAULT_WORKSPACE, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--help" || flag === "-h") {
      args.help = true;
      continue;
    }
    if (flag !== "--workspace") throw new Error("Opción no reconocida: " + flag + ".");
    const value = argv[index + 1];
    if (typeof value !== "string" || !value.trim() || value.startsWith("--")) {
      throw new Error("Falta el valor de --workspace.");
    }
    args.workspace = resolve(value);
    index += 1;
  }
  return args;
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-30 — adquiere la obra rumana TEI fijada de forma privada.\n" +
      "node scripts/acquire-rodracor-tei-test-corpus.mjs --workspace <workspace-privado>\n"
    );
    return 0;
  }
  const result = await acquireRomanianTeiSample(args);
  process.stdout.write(JSON.stringify({
    sampleId: result.sampleId,
    baseLanguage: result.baseLanguage,
    sourceLocale: result.sourceLocale,
    targetLanguageTag: result.targetLanguageTag,
    sourceBytes: result.sourceBytes,
    preparedBytes: result.preparedBytes,
    observedCodePoints: result.observedCodePoints,
    minimumCodePoints: result.minimumCodePoints,
    speakerCount: result.speakerCount,
    stageCount: result.stageCount,
    paragraphCount: result.paragraphCount,
    sha256Verified: result.sha256Verified,
    rightsEvidenceMatched: result.rightsEvidenceMatched,
    report: result.report
  }, null, 2) + "\n");
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
