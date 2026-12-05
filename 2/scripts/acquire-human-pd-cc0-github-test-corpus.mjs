#!/usr/bin/env node
/**
 * DATA-163 — generic, pinned-commit CC0 adapter for reviewed public-domain works.
 * The executable catalog is the allowlist: it cannot fetch arbitrary repositories,
 * branches, files, languages, rights states or use cases. Text bytes remain private.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { auditHumanTestCorpus } from "./audit-human-test-corpus.mjs";
import { assertExplicitCc0Evidence } from "./acquire-human-pd-cc0-test-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_CATALOG = resolve(SCRIPT_DIR, "../data/human-test-corpus/verified-github-source-catalog.json");
const PRIVATE_WORKSPACE_ROOT = resolve(SCRIPT_DIR, "../.private-human-test-corpus");
const REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
const MAX_MANIFEST_BYTES = 12 * 1024 * 1024;
const MAX_LICENSE_BYTES = 256 * 1024;
const MAX_CONTENT_BYTES = 8 * 1024 * 1024;
const MIN_TEXT_CODE_POINTS = 10_000;
const USER_AGENT = "MotorLiterario-DATA163-private-test-acquisition/1.0 (https://github.com/jmpixelapp-jpg/desarrollo)";
const SUPPORTED_BASE_LANGUAGES = new Set([
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
]);

// DATA-184: a source-text preflight must respect the language's writing system.
// Japanese permits its normal Han/kana mixture; all other targets use their
// primary script. This is a coarse script-presence guard, not language proof.
const EXPECTED_SOURCE_SCRIPTS = Object.freeze({
  en: ["Latin"], zh: ["Han"], es: ["Latin"], fr: ["Latin"], de: ["Latin"],
  ru: ["Cyrillic"], ja: ["Han", "Hiragana", "Katakana"], pt: ["Latin"],
  it: ["Latin"], ar: ["Arabic"], ko: ["Hangul"], nl: ["Latin"],
  hi: ["Devanagari"], bn: ["Bengali"], ur: ["Arabic"], tr: ["Latin"],
  pl: ["Latin"], sv: ["Latin"], fa: ["Arabic"], id: ["Latin"],
  vi: ["Latin"], el: ["Greek"], he: ["Hebrew"], uk: ["Cyrillic"],
  ro: ["Latin"], cs: ["Latin"], th: ["Thai"], da: ["Latin"], no: ["Latin"],
  ta: ["Tamil"]
});

export function assessExpectedSourceScript(text, baseLanguage) {
  if (typeof text !== "string" || text.length === 0) {
    throw new TypeError("text debe ser una cadena no vacía.");
  }
  if (!SUPPORTED_BASE_LANGUAGES.has(baseLanguage)) {
    throw new TypeError("baseLanguage debe pertenecer a los 30 idiomas DATA-30.");
  }
  const expectedScripts = EXPECTED_SOURCE_SCRIPTS[baseLanguage];
  if (!Array.isArray(expectedScripts) || expectedScripts.length === 0) {
    throw new Error("No existe un perfil de escritura fuente para " + baseLanguage + ".");
  }

  const totalCodePoints = Array.from(text).length;
  let matchedCodePoints = 0;
  for (const script of expectedScripts) {
    const matches = text.match(new RegExp("\\p{Script=" + script + "}", "gu"));
    matchedCodePoints += matches?.length ?? 0;
  }
  const minimumExpectedCodePoints = Math.max(100, Math.ceil(totalCodePoints * 0.01));
  return Object.freeze({
    matched: matchedCodePoints >= minimumExpectedCodePoints,
    expectedScripts: Object.freeze([...expectedScripts]),
    matchedCodePoints,
    totalCodePoints,
    minimumExpectedCodePoints,
    matchedRatio: totalCodePoints === 0 ? 0 : matchedCodePoints / totalCodePoints
  });
}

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

function requiredString(value, label, maxLength = 4_096) {
  if (typeof value !== "string" || value.trim() !== value || value.length === 0 ||
      value.length > maxLength || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  return value;
}

function requireHttpsUrl(value, label) {
  const urlText = requiredString(value, label);
  let url;
  try { url = new URL(urlText); } catch { throw new TypeError(label + " no es una URL válida."); }
  if (url.protocol !== "https:" || !url.hostname) {
    throw new TypeError(label + " debe usar HTTPS.");
  }
  return urlText;
}

export function brazilAuthorTermEndYear(deathYear) {
  if (!Number.isSafeInteger(deathYear) || deathYear < 1 || deathYear > 2026) {
    throw new RangeError("El año de fallecimiento debe ser un entero válido.");
  }
  // Lei 9.610/1998 art. 41: 70 years from 1 January after the death year.
  return deathYear + 70;
}

export function assertBrazilPublicDomainTerm(deathYear, currentYear = new Date().getUTCFullYear()) {
  if (!Number.isSafeInteger(currentYear) || currentYear < 1) {
    throw new RangeError("El año de revisión debe ser válido.");
  }
  const termEndYear = brazilAuthorTermEndYear(deathYear);
  if (termEndYear >= currentYear) {
    throw new Error("El plazo patrimonial calculado todavía no ha expirado en la jurisdicción BR.");
  }
  return Object.freeze({
    deathYear,
    termEndYear,
    publicDomainFromYear: termEndYear + 1,
    checkedInYear: currentYear,
    jurisdictionCode: "BR",
    legalRule: "Lei 9.610/1998 art. 41",
    status: "date-threshold-passed-not-a-legal-opinion"
  });
}

function rawUrl(commit, path) {
  if (!/^[a-f0-9]{40}$/iu.test(commit)) {
    throw new TypeError("El commit fijado no es SHA-1 hexadecimal.");
  }
  const safePath = safeRepoPath(path, "path");
  const encodedPath = safePath.split("/").map(encodeURIComponent).join("/");
  return "https://raw.githubusercontent.com/" + REPOSITORY + "/" + commit + "/" + encodedPath;
}

function githubBlobUrl(commit, path) {
  const encodedPath = safeRepoPath(path, "path").split("/").map(encodeURIComponent).join("/");
  return "https://github.com/" + REPOSITORY + "/blob/" + commit + "/" + encodedPath;
}

async function fetchPinnedRawFile(commit, path, maxBytes, label) {
  const requested = new URL(rawUrl(commit, path));
  const response = await fetch(requested, {
    headers: {
      "accept": "text/plain, application/json;q=0.9, */*;q=0.1",
      "user-agent": USER_AGENT
    },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error(label + " devolvió HTTP " + response.status + ".");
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
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
  if (text.startsWith("\uFEFF")) throw new Error(label + " no admite BOM UTF-8.");
  return Object.freeze({ bytes, text, url: requested.href, sha256: sha256(bytes) });
}

function decodeYamlScalar(value) {
  const text = value.trim();
  if (text.startsWith('"') && text.endsWith('"')) {
    try { return JSON.parse(text); }
    catch { throw new Error("El frontmatter contiene una cadena YAML doble mal formada."); }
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
  const args = { sampleId: null, workspace: null, help: false };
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
  requiredString(sampleId, "sampleId", 256);
  const catalogBytes = await readFile(DEFAULT_CATALOG);
  let catalog;
  try { catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(catalogBytes)); }
  catch { throw new Error("El catálogo DATA-163 GitHub CC0 no contiene JSON UTF-8 válido."); }
  if (catalog?.schemaVersion !== "1.0.0" ||
      catalog?.catalogId !== "AREA2-DATA163-VERIFIED-PD-CC0-GITHUB-TEST-SOURCES" ||
      catalog?.purpose !== "private-technical-tests-only" ||
      !Array.isArray(catalog.sources)) {
    throw new Error("El catálogo GitHub CC0 no cumple el contrato DATA-163.");
  }
  const matches = catalog.sources.filter(item => item.sampleId === sampleId);
  if (matches.length !== 1) throw new Error("El sampleId no tiene un registro único en el catálogo aprobado.");
  const record = matches[0];

  if (record.repository !== REPOSITORY || !/^[a-f0-9]{40}$/iu.test(record.pinnedCommit)) {
    throw new Error("El registro no apunta al repositorio y commit explícitamente permitidos.");
  }
  if (!SUPPORTED_BASE_LANGUAGES.has(record.baseLanguage) ||
      typeof record.languageTag !== "string" ||
      typeof record.originalLanguageTag !== "string" ||
      typeof record.sourceLocale !== "string" ||
      record.sourceLocale.split("-")[0] !== record.baseLanguage ||
      record.originalLanguageTag !== record.languageTag) {
    throw new Error("El registro debe declarar el idioma base y el locale original exacto de la obra.");
  }
  const isRegionalTarget = record.languageTag !== record.baseLanguage;
  if (!isRegionalTarget && record.originalLanguageTag !== record.baseLanguage) {
    throw new Error("Una muestra base debe declarar el código base como idioma original del registro.");
  }
  if (isRegionalTarget) {
    const review = record.variantReview;
    if (record.sourceLocale !== record.languageTag || !review || review.status !== "pending" ||
        typeof review.reason !== "string" || !review.reason.trim() ||
        typeof review.evidenceReference !== "string" || !review.evidenceReference.startsWith("https://")) {
      throw new Error("Una muestra regional debe coincidir exactamente con el locale fuente y conservar su revisión nativa pendiente.");
    }
  } else if (record.variantReview !== undefined) {
    throw new Error("Una muestra base no debe declarar revisión regional.");
  }
  if (record.family !== "literary-corpus" && record.family !== "dialogue-corpus") {
    throw new Error("La familia de datos no está permitida para esta prueba.");
  }
  if (record.rightsBases?.work !== "public-domain" ||
      record.rightsBases?.edition !== "public-domain" ||
      record.rightsBases?.transcription !== "CC0-1.0") {
    throw new Error("La obra, edición y transcripción deben tener bases de derechos aprobadas por separado.");
  }
  const minimumCodePoints = record.minimumCodePoints ?? MIN_TEXT_CODE_POINTS;
  if (!Number.isSafeInteger(minimumCodePoints) ||
      minimumCodePoints < 3_000 || minimumCodePoints > MIN_TEXT_CODE_POINTS) {
    throw new Error("El mínimo de puntos de código de la muestra está fuera de los límites revisados.");
  }
  if (record.jurisdictionCode !== "BR" ||
      !Array.isArray(record.cc0EvidencePhrases) || record.cc0EvidencePhrases.length < 2 ||
      !Array.isArray(record.cc0EvidenceLinks) || record.cc0EvidenceLinks.length < 1) {
    throw new Error("Falta la revisión jurisdiccional o la evidencia CC0 por obra.");
  }
  for (const field of [
    "documentId", "sourceWorkId", "provider", "manifestPath", "licensePath", "sourcePath",
    "title", "author", "sourceWorkUrl", "sourceEditionEvidenceUrl", "authorshipEvidenceUrl",
    "workEvidenceUrl", "legalEvidenceUrl", "rightsReviewReference", "rightsLegalBasis",
    "sourceQuality", "sourceQualityNote"
  ]) requiredString(record[field], field, 8_000);
  for (const field of ["manifestPath", "licensePath", "sourcePath"]) safeRepoPath(record[field], field);
  for (const field of [
    "sourceWorkUrl", "sourceEditionEvidenceUrl", "authorshipEvidenceUrl", "workEvidenceUrl",
    "bibliographicEvidenceUrl", "legalEvidenceUrl"
  ]) requireHttpsUrl(record[field], field);
  const authorRightsTerm = assertBrazilPublicDomainTerm(record.authorDeathYear);
  const contributorRightsTerms = [];
  for (const contributor of record.additionalHumanContributors ?? []) {
    if (!contributor || typeof contributor !== "object" ||
        !Number.isSafeInteger(contributor.deathYear) || contributor.deathYear < 1 ||
        !requiredString(contributor.author, "additionalHumanContributors.author", 512) ||
        !requiredString(contributor.contribution, "additionalHumanContributors.contribution", 512)) {
      throw new TypeError("La contribución humana adicional carece de autor, tipo o año de fallecimiento verificables.");
    }
    if (contributor.evidenceUrl) requireHttpsUrl(contributor.evidenceUrl, "additionalHumanContributors.evidenceUrl");
    contributorRightsTerms.push(Object.freeze({
      author: contributor.author,
      contribution: contributor.contribution,
      ...assertBrazilPublicDomainTerm(contributor.deathYear)
    }));
  }
  if (!Number.isSafeInteger(record.publicationYear) || record.publicationYear < 1 ||
      !Number.isSafeInteger(record.sourceEditionYear) || record.sourceEditionYear < 1 ||
      !Number.isSafeInteger(record.authorDeathYear) || record.authorDeathYear < 1) {
    throw new RangeError("Los años de publicación, edición y fallecimiento deben estar explícitos.");
  }
  if (!record.manifestBook || typeof record.manifestBook !== "object" ||
      !record.expectedFrontmatter || typeof record.expectedFrontmatter !== "object" ||
      !Array.isArray(record.sourceNoteIncludes) || record.sourceNoteIncludes.length > 8 ||
      record.sourceNoteIncludes.some(item => typeof item !== "string" || item.trim() !== item ||
        item.length < 1 || item.length > 8_000) ||
      (typeof record.manifestBook.source_note === "string" && record.sourceNoteIncludes.length === 0)) {
    throw new Error("El registro requiere metadatos de manifiesto válidos y notas editoriales revisadas cuando existan.");
  }
  return Object.freeze({
    ...record,
    rightsTermChecks: Object.freeze({
      author: Object.freeze({ author: record.author, contribution: "underlying-work", ...authorRightsTerm }),
      additionalContributors: Object.freeze(contributorRightsTerms)
    })
  });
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
  if (!book || typeof book !== "object" || Array.isArray(book)) {
    throw new Error("La entrada de libro no es un registro válido.");
  }
  for (const [key, expected] of Object.entries(record.manifestBook)) {
    if (String(book[key] ?? "") !== String(expected)) {
      throw new Error("El manifiesto no coincide con el campo bibliográfico aprobado: " + key + ".");
    }
  }
  const sourceNote = typeof book.source_note === "string" ? book.source_note : "";
  for (const phrase of record.sourceNoteIncludes) {
    if (!sourceNote.includes(phrase)) {
      throw new Error("La nota de procedencia del manifiesto no coincide con la revisión de la obra.");
    }
  }
  if (record.manifestBook.text_quality !== undefined &&
      String(book.text_quality ?? "") !== String(record.manifestBook.text_quality)) {
    throw new Error("La clasificación de calidad de la fuente no coincide con el manifiesto fijado.");
  }
  if (record.additionalHumanContributors !== undefined &&
      !Array.isArray(record.additionalHumanContributors)) {
    throw new Error("La lista de contribuciones humanas adicionales debe ser un array.");
  }
  return book;
}

export async function acquireHumanGithubPdCc0Sample({
  sampleId,
  workspace = null
} = {}) {
  const record = await loadApprovedRecord(sampleId);
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const target = targetCatalog.targets.find(item =>
    item.baseLanguage === record.baseLanguage && item.languageTag === record.languageTag);
  if (!target) fail("el idioma base no pertenece al catálogo vigente 30/97.");

  const workspacePath = workspace ??
    resolve(PRIVATE_WORKSPACE_ROOT, "github-" + record.sampleId);
  const [manifestFile, licenseFile] = await Promise.all([
    fetchPinnedRawFile(record.pinnedCommit, record.manifestPath, MAX_MANIFEST_BYTES, "Manifiesto del corpus CC0"),
    fetchPinnedRawFile(record.pinnedCommit, record.licensePath, MAX_LICENSE_BYTES, "Licencia CC0 del corpus")
  ]);
  let sourceManifest;
  try { sourceManifest = JSON.parse(manifestFile.text); }
  catch { fail("el manifiesto fijado no contiene JSON válido."); }
  if (sourceManifest?.corpus !== "multilingual-classics-markdown" ||
      sourceManifest?.localeCount !== 66 || !Array.isArray(sourceManifest.books)) {
    fail("el manifiesto remoto no corresponde al inventario de la colección revisada.");
  }
  const books = sourceManifest.books.filter(item => item.path === record.sourcePath);
  if (books.length !== 1) fail("la obra no aparece exactamente una vez en el manifiesto fijado.");
  validateManifestBook(books[0], record);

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
  for (const [key, expected] of Object.entries(record.expectedFrontmatter)) {
    if (String(frontmatter[key] ?? "") !== String(expected)) {
      throw new Error("El frontmatter no coincide con el metadato aprobado: " + key + ".");
    }
  }
  const text = prepareMarkdownBody(parsed.body);
  const codePoints = Array.from(text).length;
  const minimumCodePoints = record.minimumCodePoints ?? MIN_TEXT_CODE_POINTS;
  if (codePoints < minimumCodePoints) {
    fail("la extracción Markdown contiene " + codePoints +
      " puntos de código, menos que el mínimo revisado de " + minimumCodePoints + ".");
  }
  const sourceScriptEvidence = assessExpectedSourceScript(text, record.baseLanguage);
  if (!sourceScriptEvidence.matched) {
    fail("el cuerpo no contiene evidencia suficiente de las escrituras esperadas para " +
      record.baseLanguage + " (" + sourceScriptEvidence.matchedCodePoints + "/" +
      sourceScriptEvidence.minimumExpectedCodePoints + " puntos de código requeridos).");
  }

  const workspaceRoot = await createPrivateWorkspace(workspacePath);
  const relativeSourcePath = "sources/" + record.languageTag + "/" + record.sampleId + ".md";
  const relativeTextPath = "texts/" + record.languageTag + "/" + record.sampleId + ".txt";
  const absoluteSourcePath = resolve(workspaceRoot, relativeSourcePath);
  const absoluteTextPath = resolve(workspaceRoot, relativeTextPath);
  if (!isWithin(workspaceRoot, absoluteSourcePath) || !isWithin(workspaceRoot, absoluteTextPath)) fail("la ruta de staging sale del workspace privado.");
  await mkdir(dirname(absoluteSourcePath), { recursive: true, mode: 0o700 });
  await mkdir(dirname(absoluteTextPath), { recursive: true, mode: 0o700 });
  const sourceBytes = contentFile.bytes;
  const sourceDigest = sha256(sourceBytes);
  await writeFile(absoluteSourcePath, sourceBytes, { flag: "wx", mode: 0o600 });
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
      documentId: record.documentId,
      sourceWorkId: record.sourceWorkId,
      author: record.author,
      title: record.title,
      sourceProvider: record.provider,
      baseLanguage: record.baseLanguage,
      languageTag: record.languageTag,
      originalLanguageTag: record.originalLanguageTag,
      sourceLocale: record.sourceLocale,
      family: record.family,
      variantReview: record.variantReview ?? null,
      sourceQuality: record.sourceQuality,
      sourceQualityNote: record.sourceQualityNote,
      expectedCompleteness: record.expectedCompleteness ?? "complete",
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
        rightsTermChecks: record.rightsTermChecks,
        additionalHumanContributors: record.additionalHumanContributors ?? [],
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
      acquisitionTrace: {
        adapter: "DATA163-pinned-GitHub-CC0-Markdown",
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
        sourceRelativePath: relativeSourcePath,
        sourceByteLength: sourceBytes.byteLength,
        sourceRelativeSha256: sourceDigest,
        targetCoverageLevel: record.languageTag === record.baseLanguage
          ? "base-language-only" : "regional-source-locale-match-pending-human-review",
        sourceEditionYear: record.sourceEditionYear,
        sourceQuality: record.sourceQuality,
        sourceQualityNote: record.sourceQualityNote,
        variantReviewStatus: record.variantReview?.status ?? "not-applicable",
        markdownPreparation: "frontmatter-removed-and-limited-markdown-markup-cleanup-v1"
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
        targetCoverageLevel: record.languageTag === record.baseLanguage
          ? "base-language-only" : "regional-source-locale-match-pending-human-review",
        variantReviewStatus: record.variantReview?.status ?? "not-applicable",
        variantReviewReason: record.variantReview?.reason ?? null,
        variantReviewEvidenceReference: record.variantReview?.evidenceReference ?? null,
        sourceEditionYear: record.sourceEditionYear,
        sourceQuality: record.sourceQuality,
        sourceQualityNote: record.sourceQualityNote,
        scriptPolicy: "expected-unicode-script-family-min-100-code-points-and-1-percent-v1",
        cc0EvidencePhrasesMatched: record.cc0EvidencePhrases.length,
        cc0EvidenceLinksMatched: record.cc0EvidenceLinks.length,
        markdownPreparation: "frontmatter-removed-and-limited-markdown-markup-cleanup-v1",
        targetCoverageNote: record.targetCoverageNote ?? null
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
    baseLanguage: record.baseLanguage,
    sourceLocale: record.sourceLocale,
    targetLanguageTag: record.languageTag,
    variantReviewStatus: record.variantReview?.status ?? "not-applicable",
    sourceEditionYear: record.sourceEditionYear,
    sourceQuality: record.sourceQuality,
    sourceBytes: sourceBytes.byteLength,
    preparedBytes: textBytes.byteLength,
    sourceArtifactBytes: sourceBytes.byteLength,
    observedCodePoints: codePoints,
    minimumCodePoints: record.minimumCodePoints ?? MIN_TEXT_CODE_POINTS,
    sha256Verified: true,
    cc0EvidenceMatched: true,
    sourceScriptEvidence,
    report
  });
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-163 — adquiere una obra humana PD/CC0 aprobada en commit fijado, para pruebas privadas.\n" +
      "npm --prefix 2 run acquire:human-test-github-sample -- --sample <sampleId> [--workspace PATH]\n"
    );
    return 0;
  }
  if (!args.sampleId) throw new Error("--sample es obligatorio.");
  const result = await acquireHumanGithubPdCc0Sample(args);
  process.stdout.write(JSON.stringify({
    sampleId: result.sampleId,
    baseLanguage: result.baseLanguage,
    sourceLocale: result.sourceLocale,
    targetLanguageTag: result.targetLanguageTag,
    variantReviewStatus: result.variantReviewStatus,
    sourceEditionYear: result.sourceEditionYear,
    sourceQuality: result.sourceQuality,
    sourceBytes: result.sourceBytes,
    observedCodePoints: result.observedCodePoints,
    minimumCodePoints: result.minimumCodePoints,
    sha256Verified: result.sha256Verified,
    cc0EvidenceMatched: result.cc0EvidenceMatched,
    sourceScriptEvidence: result.sourceScriptEvidence,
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
