#!/usr/bin/env node
/**
 * DATA-163 — pinned CC0 collection adapter for a per-work public-domain test.
 * The only allowed catalog record in this adapter is the reviewed Tomochic
 * Spanish base-language sample. Text is stored only in private staging.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditHumanTestCorpus, DEFAULT_HUMAN_TEST_WORKSPACE } from "./audit-human-test-corpus.mjs";
import { assertExplicitCc0Evidence } from "./acquire-human-pd-cc0-test-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CATALOG = resolve(SCRIPT_DIR, "../data/human-test-corpus/verified-github-source-catalog.json");
const DEFAULT_WORKSPACE = resolve(SCRIPT_DIR, "../.private-human-test-corpus/github-classics-es");
const REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
const MAX_MANIFEST_BYTES = 12 * 1024 * 1024;
const MAX_LICENSE_BYTES = 256 * 1024;
const MAX_CONTENT_BYTES = 8 * 1024 * 1024;
const MIN_TEXT_CODE_POINTS = 10_000;
const USER_AGENT = "MotorLiterario-DATA163-private-test-acquisition/1.0 (https://github.com/jmpixelapp-jpg/desarrollo)";

function fail(message) {
  throw new Error("DATA-163 adquisición CC0 fijada: " + message);
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function isWithin(root, candidate) {
  const path = relative(root, candidate);
  return path === "" || (path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path));
}

function safeRepoPath(value, label) {
  if (typeof value !== "string" || value.length === 0 || value.length > 1_024 ||
      value.includes("\\") || value.includes(":") || value.startsWith("/") ||
      value.split("/").some(part => !part || part === "." || part === "..")) {
    throw new TypeError(label + " no es una ruta relativa segura.");
  }
  return value;
}

function rawUrl(commit, path) {
  if (!/^[a-f0-9]{40}$/iu.test(commit)) throw new TypeError("El commit fijado no es SHA-1 hexadecimal.");
  const safePath = safeRepoPath(path, "path");
  const encodedPath = safePath.split("/").map(encodeURIComponent).join("/");
  return "https://raw.githubusercontent.com/" + REPOSITORY + "/" + commit + "/" + encodedPath;
}

function githubBlobUrl(commit, path) {
  const encodedPath = safeRepoPath(path, "path").split("/").map(encodeURIComponent).join("/");
  return "https://github.com/" + REPOSITORY + "/blob/" + commit + "/" + encodedPath;
}

async function fetchPinnedRawFile(commit, path, maxBytes, label) {
  const url = rawUrl(commit, path);
  const requested = new URL(url);
  const response = await fetch(requested, {
    headers: { "accept": "text/plain, application/json;q=0.9, */*;q=0.1", "user-agent": USER_AGENT },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) {
    throw new Error(label + " devolvió HTTP " + response.status + ".");
  }
  const finalUrl = new URL(response.url || requested.href);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "raw.githubusercontent.com" ||
      finalUrl.pathname !== requested.pathname) {
    throw new Error(label + " se redirigió fuera del archivo y commit fijados.");
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length === 0 || bytes.length > maxBytes) {
    throw new Error(label + " está vacío o supera el límite permitido.");
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(label + " no contiene UTF-8 válido.");
  }
  if (text.startsWith("\uFEFF")) throw new Error(label + " no admite BOM UTF-8.");
  return Object.freeze({ bytes, text, url: requested.href, sha256: sha256(bytes) });
}

function decodeYamlScalar(value) {
  const text = value.trim();
  if (text.startsWith('"') && text.endsWith('"')) {
    try { return JSON.parse(text); } catch { throw new Error("El frontmatter contiene una cadena YAML doble mal formada."); }
  }
  if (text.startsWith("'") && text.endsWith("'")) {
    return text.slice(1, -1).replace(/''/gu, "'");
  }
  return text;
}

export function parseSimpleBookFrontmatter(markdown) {
  if (typeof markdown !== "string" || markdown.startsWith("\uFEFF")) {
    throw new TypeError("El archivo de libro debe ser texto Markdown UTF-8 sin BOM.");
  }
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/u.exec(markdown);
  if (!match) throw new Error("El libro no contiene un bloque YAML frontmatter completo.");
  const fields = Object.create(null);
  for (const line of match[1].split(/\r?\n/u)) {
    const field = /^([A-Za-z][A-Za-z0-9_-]*):\s*(.*)$/u.exec(line);
    if (!field) continue;
    fields[field[1]] = decodeYamlScalar(field[2]);
  }
  return Object.freeze({ fields: Object.freeze(fields), body: match[2] });
}

export function prepareMarkdownBody(body) {
  if (typeof body !== "string") throw new TypeError("El cuerpo Markdown debe ser texto.");
  return body
    .replace(/\r\n?/gu, "\n")
    .replace(/^\s*<!--[\s\S]*?-->\s*$/gmu, "")
    .replace(/^ {0,3}#{1,6}[ \t]+/gmu, "")
    .replace(/^ {0,3}>[ \t]?/gmu, "")
    .replace(/^ {0,3}(?:-{3,}|\*{3,}|_{3,})[ \t]*$/gmu, "")
    .replace(/!\[([^\]]*)\]\([^)]+\)/gu, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/gu, "$1")
    .replace(/\*\*([^*\n]+)\*\*/gu, "$1")
    .replace(/\*([^*\n]+)\*/gu, "$1")
    .replace(/__([^_\n]+)__/gu, "$1")
    .replace(/_([^_\n]+)_/gu, "$1")
    .replace(/^[ \t]+|[ \t]+$/gmu, "")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}

function parseArguments(argv) {
  const args = { sampleId: null, workspace: DEFAULT_WORKSPACE, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--help" || flag === "-h") {
      args.help = true;
      continue;
    }
    const value = argv[index + 1];
    if (typeof value !== "string" || !value.trim() || value.startsWith("--")) {
      throw new Error("Falta el valor de " + flag + ".");
    }
    if (flag === "--sample") args.sampleId = value;
    else if (flag === "--workspace") args.workspace = resolve(value);
    else throw new Error("Opción no reconocida: " + flag + ".");
    index += 1;
  }
  return args;
}

async function loadApprovedRecord(sampleId) {
  if (typeof sampleId !== "string" || sampleId !== "es-tomochic-1911-pd-cc0") {
    throw new Error("Solo está habilitado el sampleId específico es-tomochic-1911-pd-cc0.");
  }
  const catalogBytes = await readFile(DEFAULT_CATALOG);
  let catalog;
  try {
    catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(catalogBytes));
  } catch {
    throw new Error("El catálogo DATA-163 GitHub CC0 no contiene JSON UTF-8 válido.");
  }
  if (catalog?.schemaVersion !== "1.0.0" ||
      catalog?.catalogId !== "AREA2-DATA163-VERIFIED-PD-CC0-GITHUB-TEST-SOURCES" ||
      catalog?.purpose !== "private-technical-tests-only" ||
      !Array.isArray(catalog.sources)) {
    throw new Error("El catálogo GitHub CC0 no cumple el contrato DATA-163.");
  }
  const matches = catalog.sources.filter(item => item.sampleId === sampleId);
  if (matches.length !== 1) throw new Error("El sampleId no tiene un registro único en el catálogo aprobado.");
  const record = matches[0];
  if (record.repository !== REPOSITORY || !/^[a-f0-9]{40}$/iu.test(record.pinnedCommit) ||
      record.baseLanguage !== "es" || record.languageTag !== "es" ||
      record.originalLanguageTag !== "es" || record.sourceLocale !== "es-MX" ||
      record.family !== "literary-corpus" || record.rightsBases?.work !== "public-domain" ||
      record.rightsBases?.edition !== "public-domain" ||
      record.rightsBases?.transcription !== "CC0-1.0" ||
      record.jurisdictionCode !== "BR" || !Array.isArray(record.cc0EvidencePhrases) ||
      !Array.isArray(record.cc0EvidenceLinks)) {
    throw new Error("El registro GitHub CC0 no cumple la revisión específica de idioma, derechos y uso.");
  }
  for (const field of ["sourcePath", "manifestPath", "licensePath"]) {
    safeRepoPath(record[field], field);
  }
  for (const field of [
    "sourceWorkUrl", "sourceEditionEvidenceUrl", "bibliographicEvidenceUrl",
    "authorshipEvidenceUrl", "additionalContributorEvidenceUrl", "workEvidenceUrl",
    "legalEvidenceUrl"
  ]) {
    const url = new URL(record[field]);
    if (url.protocol !== "https:") throw new Error(field + " debe ser HTTPS.");
  }
  return record;
}

async function createPrivateWorkspace(workspacePath) {
  const absolute = resolve(workspacePath);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) fail("el workspace debe ser un directorio real.");
  const root = await realpath(absolute);
  const entries = await readdir(root);
  if (entries.length > 0) fail("el workspace ya contiene archivos; no se sobrescribió nada.");
  return root;
}

function validateManifestBook(book, record) {
  if (!book || book.path !== record.sourcePath ||
      book.locale !== record.sourceLocale ||
      book.title !== record.title ||
      book.author !== record.author ||
      String(book.year) !== String(record.publicationYear) ||
      book.language !== record.sourceLocale ||
      book.source !== "Internet Archive" ||
      book.source_url !== record.sourceWorkUrl ||
      book.license !== "Public domain in the United States" ||
      book.text_quality !== "noisy" ||
      typeof book.source_note !== "string" ||
      !book.source_note.startsWith("Machine OCR")) {
    throw new Error("El registro del manifiesto no coincide con la obra, edición, locale o nota de calidad revisados.");
  }
  if (!Number.isSafeInteger(record.sourceEditionYear) || record.sourceEditionYear !== 1911 ||
      !Number.isSafeInteger(record.authorDeathYear) || record.authorDeathYear !== 1925 ||
      !Array.isArray(record.additionalHumanContributors) ||
      !record.additionalHumanContributors.some(item =>
        item.author === "José Ferrel y Félix" && item.contribution === "prologue" && item.deathYear === 1954
      )) {
    throw new Error("El registro de derechos no incluye todas las contribuciones humanas identificadas de la edición.");
  }
  return book;
}

export async function acquireHumanGithubPdCc0Sample({
  sampleId,
  workspace = DEFAULT_WORKSPACE
} = {}) {
  const record = await loadApprovedRecord(sampleId);
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const target = targetCatalog.targets.find(item =>
    item.baseLanguage === record.baseLanguage && item.languageTag === record.languageTag);
  if (!target) fail("el tag base de español no pertenece al catálogo vigente 30/97.");

  const [manifestFile, licenseFile] = await Promise.all([
    fetchPinnedRawFile(record.pinnedCommit, record.manifestPath, MAX_MANIFEST_BYTES, "Manifiesto del corpus CC0"),
    fetchPinnedRawFile(record.pinnedCommit, record.licensePath, MAX_LICENSE_BYTES, "Licencia CC0 del corpus")
  ]);
  let sourceManifest;
  try {
    sourceManifest = JSON.parse(manifestFile.text);
  } catch {
    fail("el manifiesto fijado no contiene JSON válido.");
  }
  if (sourceManifest?.corpus !== "multilingual-classics-markdown" ||
      sourceManifest?.localeCount !== 66 || !Array.isArray(sourceManifest.books)) {
    fail("el manifiesto remoto no corresponde al inventario de la colección revisada.");
  }
  const books = sourceManifest.books.filter(item => item.path === record.sourcePath);
  if (books.length !== 1) fail("la obra no aparece exactamente una vez en el manifiesto fijado.");
  const book = validateManifestBook(books[0], record);

  assertExplicitCc0Evidence(
    licenseFile.text,
    record.cc0EvidencePhrases,
    licenseFile.text,
    record.cc0EvidenceLinks
  );

  const contentFile = await fetchPinnedRawFile(
    record.pinnedCommit, record.sourcePath, MAX_CONTENT_BYTES, "Transcripción CC0 fijada"
  );
  const parsed = parseSimpleBookFrontmatter(contentFile.text);
  const frontmatter = parsed.fields;
  for (const [key, expected] of Object.entries({
    title: record.title,
    author: record.author,
    language: record.sourceLocale,
    year: String(record.publicationYear),
    source: "Internet Archive",
    source_url: record.sourceWorkUrl,
    license: "Public domain in the United States"
  })) {
    if (String(frontmatter[key] ?? "") !== expected) {
      throw new Error("El frontmatter no coincide con el metadato aprobado: " + key + ".");
    }
  }
  const text = prepareMarkdownBody(parsed.body);
  const codePoints = Array.from(text).length;
  if (codePoints < MIN_TEXT_CODE_POINTS) fail("la extracción Markdown contiene menos texto útil que el mínimo.");
  if (!/\p{Script=Latin}/u.test(text)) fail("el cuerpo no contiene evidencia de escritura latina.");
  // Other scripts are measured by the shared observer and must remain visible
  // as quality signals; they are not silently dropped or used as an acquisition bypass.

  const workspaceRoot = await createPrivateWorkspace(workspace);
  const relativeTextPath = "texts/es/tomochic-1893-1911.txt";
  const absoluteTextPath = resolve(workspaceRoot, relativeTextPath);
  if (!isWithin(workspaceRoot, absoluteTextPath)) fail("la ruta de staging sale del workspace privado.");
  await mkdir(dirname(absoluteTextPath), { recursive: true, mode: 0o700 });
  const textBytes = Buffer.from(text, "utf8");
  const digest = sha256(textBytes);
  await writeFile(absoluteTextPath, textBytes, { flag: "wx", mode: 0o600 });

  const sourcePageUrl = githubBlobUrl(record.pinnedCommit, record.sourcePath);
  const manifest = {
    schemaVersion: "1.0.0",
    corpusId: "AREA2-HUMAN-PD-CC0-TEST-CORPUS",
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
      documentId: "DATA163-ES-TOMOCHIC-1893-1911",
      sourceWorkId: "HERIBERTO-FRIAS-TOMOCHIC-1893",
      author: record.author,
      title: record.title,
      sourceProvider: record.provider,
      baseLanguage: record.baseLanguage,
      languageTag: record.languageTag,
      originalLanguageTag: record.originalLanguageTag,
      family: record.family,
      publicationYear: record.publicationYear,
      authorDeathYear: record.authorDeathYear,
      sourcePageUrl,
      sourceWorkUrl: record.sourceWorkUrl,
      authorshipEvidenceUrl: record.authorshipEvidenceUrl,
      rights: {
        status: "approved",
        workBasis: "public-domain",
        editionBasis: "public-domain",
        transcriptionBasis: "CC0-1.0",
        workStatus: "approved",
        editionStatus: "approved",
        transcriptionStatus: "approved",
        reviewerReference: record.rightsReviewReference,
        jurisdictionCode: record.jurisdictionCode,
        legalBasis: record.rightsLegalBasis,
        evidenceUrl: record.legalEvidenceUrl,
        reviewedAt: record.rightsReviewedAt,
        sourceEditionYear: record.sourceEditionYear,
        additionalHumanContributors: record.additionalHumanContributors,
        additionalContributorEvidenceUrl: record.additionalContributorEvidenceUrl,
        workEvidenceUrl: record.workEvidenceUrl,
        editionEvidenceUrl: record.sourceEditionEvidenceUrl,
        bibliographicEvidenceUrl: record.bibliographicEvidenceUrl
      },
      authorship: {
        status: "human-authored",
        evidenceUrl: record.authorshipEvidenceUrl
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
        adapter: "DATA163-pinned-github-cc0-content",
        repository: REPOSITORY,
        pinnedCommit: record.pinnedCommit,
        manifestPath: record.manifestPath,
        manifestSha256: manifestFile.sha256,
        licensePath: record.licensePath,
        licenseSha256: licenseFile.sha256,
        sourcePath: record.sourcePath,
        sourceRawUrl: contentFile.url,
        sourceFileSha256: contentFile.sha256,
        sourceLocale: record.sourceLocale,
        targetCoverageLevel: "base-language-only",
        sourceEditionYear: record.sourceEditionYear,
        sourceQuality: record.sourceQuality,
        sourceQualityNote: record.sourceQualityNote,
        sourceScriptPolicy: "latin-required; other-scripts-measured-by-observer-not-rejected",
        cc0EvidencePhrasesMatched: record.cc0EvidencePhrases.length,
        cc0EvidenceLinksMatched: record.cc0EvidenceLinks.length,
        markdownPreparation: "frontmatter-removed-and-limited-markdown-markup-cleanup-v1"
      }
    }]
  };
  await writeFile(resolve(workspaceRoot, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", {
    flag: "wx",
    mode: 0o600
  });

  const report = await auditHumanTestCorpus({ workspace: workspaceRoot });
  return Object.freeze({
    sampleId,
    sourceLocale: record.sourceLocale,
    targetLanguageTag: record.languageTag,
    sourceEditionYear: record.sourceEditionYear,
    sourceQuality: record.sourceQuality,
    sourceBytes: textBytes.byteLength,
    observedCodePoints: codePoints,
    sha256Verified: true,
    cc0EvidenceMatched: true,
    report
  });
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-163 — adquiere una muestra humana PD/CC0 de commit fijado para pruebas privadas.\n" +
      "npm --prefix 2 run acquire:human-test-github-sample -- --sample es-tomochic-1911-pd-cc0 [--workspace PATH]\n"
    );
    return 0;
  }
  if (!args.sampleId) throw new Error("--sample es obligatorio.");
  const result = await acquireHumanGithubPdCc0Sample(args);
  process.stdout.write(JSON.stringify({
    sampleId: result.sampleId,
    sourceLocale: result.sourceLocale,
    targetLanguageTag: result.targetLanguageTag,
    sourceEditionYear: result.sourceEditionYear,
    sourceQuality: result.sourceQuality,
    sourceBytes: result.sourceBytes,
    observedCodePoints: result.observedCodePoints,
    sha256Verified: result.sha256Verified,
    cc0EvidenceMatched: result.cc0EvidenceMatched,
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
