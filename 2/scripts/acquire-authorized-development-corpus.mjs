#!/usr/bin/env node
/**
 * DATA-185 — license-aware acquisition for actual internal component development.
 * The catalog is a strict allowlist. Text is kept only in a private local workspace.
 * It is deliberately separate from DATA-163, whose purpose remains test-only.
 */
import { createHash, randomUUID } from "node:crypto";
import {
  lstat, mkdir, readFile, readdir, realpath, rename, rm, writeFile
} from "node:fs/promises";
import {
  dirname, isAbsolute, relative, resolve, sep
} from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { observeNarrativeSourceSurface } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import {
  assessExpectedSourceScript,
  parseSimpleBookFrontmatter,
  prepareMarkdownBody
} from "./acquire-human-pd-cc0-github-test-corpus.mjs";
import { assertExplicitCc0Evidence } from "./acquire-human-pd-cc0-test-corpus.mjs";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_DATA185_CATALOG = resolve(
  SCRIPT_DIR, "../data/development-corpus/verified-development-source-catalog.json"
);
export const DEFAULT_DATA185_WORKSPACE = resolve(SCRIPT_DIR, "../.private-development-corpus");
export const PRIVATE_DATA189_REVIEW_QUEUE_FILENAME = ".source-fit-review-queue.json";
export const DATA185_CATALOG_ID = "AREA2-DATA185-OWNER-AUTHORIZED-LINGUISTIC-DEVELOPMENT-SOURCES";
export const DATA185_POLICY_ID = "OWNER-LINGUISTIC-MATERIALS-DEVELOPMENT-2026-12-04";
const ALLOWED_REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
const MAX_MANIFEST_BYTES = 12 * 1024 * 1024;
const MAX_LICENSE_BYTES = 256 * 1024;
const MAX_SOURCE_BYTES = 8 * 1024 * 1024;
const MIN_SOURCE_CODE_POINTS = 10_000;
const MAX_OBSERVATION_CODE_POINTS = 250_000;
const USER_AGENT = "MotorLiterario-DATA185-authorized-development/1.0 (https://github.com/jmpixelapp-jpg/desarrollo)";
const DEVELOPMENT_SCOPE = Object.freeze([
  "extractor-development",
  "unicode-and-script-observation",
  "segmentation-development",
  "component-quality-assessment"
]);

function fail(message) {
  throw new Error("DATA-185 adquisición de desarrollo: " + message);
}
function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
function isWithin(root, candidate) {
  const p = relative(root, candidate);
  return p === "" || (p !== ".." && !p.startsWith(".." + sep) && !isAbsolute(p));
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requiredString(value, label, max = 4096) {
  if (typeof value !== "string" || value.trim() !== value || value.length === 0 ||
      value.length > max || /[\u0000-\u001f\u007f]/u.test(value)) {
    throw new TypeError(label + " no es una cadena válida.");
  }
  return value;
}
function safeRelativePath(value, label) {
  const text = requiredString(value, label, 1024);
  if (text.startsWith("/") || text.includes("\\") || text.includes(":") ||
      text.split("/").some(part => !part || part === "." || part === "..")) {
    throw new TypeError(label + " debe ser una ruta relativa segura.");
  }
  return text;
}
function requireHttpsUrl(value, label) {
  const text = requiredString(value, label, 8192);
  let url;
  try { url = new URL(text); } catch { throw new TypeError(label + " no es una URL válida."); }
  if (url.protocol !== "https:" || !url.hostname) {
    throw new TypeError(label + " debe usar HTTPS.");
  }
  return text;
}
function assertBrazilPublicDomainTerm(deathYear, currentYear = new Date().getUTCFullYear()) {
  if (!Number.isSafeInteger(deathYear) || deathYear < 1 || deathYear > currentYear ||
      !Number.isSafeInteger(currentYear) || currentYear < 1) {
    throw new RangeError("El año de fallecimiento/jurisdicción no es válido.");
  }
  const termEndYear = deathYear + 70;
  if (termEndYear >= currentYear) {
    throw new Error("El plazo patrimonial de Brasil no ha expirado para el colaborador declarado.");
  }
  return Object.freeze({
    deathYear,
    termEndYear,
    publicDomainFromYear: termEndYear + 1,
    jurisdictionCode: "BR",
    legalRule: "Lei 9.610/1998 art. 41",
    status: "term-threshold-passed-not-a-legal-opinion"
  });
}
function buildRawUrl(commit, path) {
  if (!/^[a-f0-9]{40}$/iu.test(commit)) throw new TypeError("El commit debe ser SHA-1 hexadecimal.");
  const safe = safeRelativePath(path, "source path");
  const encoded = safe.split("/").map(encodeURIComponent).join("/");
  return new URL("https://raw.githubusercontent.com/" + ALLOWED_REPOSITORY + "/" + commit + "/" + encoded);
}
export async function readResponseBodyBounded(response, maxBytes, label = "Respuesta remota") {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1) {
    throw new RangeError("El límite de bytes debe ser un entero positivo.");
  }
  const contentLengthHeader = response?.headers?.get("content-length");
  if (contentLengthHeader !== null && contentLengthHeader !== undefined) {
    if (!/^[0-9]+$/u.test(contentLengthHeader)) {
      if (response.body && !response.body.locked) await response.body.cancel().catch(() => {});
      throw new Error(label + " tiene un Content-Length inválido.");
    }
    const declaredLength = Number(contentLengthHeader);
    if (!Number.isSafeInteger(declaredLength)) {
      if (response.body && !response.body.locked) await response.body.cancel().catch(() => {});
      throw new Error(label + " tiene un Content-Length fuera del rango seguro.");
    }
    if (declaredLength > maxBytes) {
      if (response.body && !response.body.locked) await response.body.cancel().catch(() => {});
      throw new Error(label + " supera el máximo de bytes.");
    }
  }

  if (!response?.body) return Buffer.alloc(0);
  const reader = response.body.getReader();
  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!(value instanceof Uint8Array)) {
        throw new TypeError(label + " produjo un bloque que no es Uint8Array.");
      }
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error(label + " supera el máximo de bytes.");
      }
      chunks.push(Buffer.from(value));
    }
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, totalBytes);
}

async function fetchPinnedFile(commit, path, maxBytes, label) {
  const requested = buildRawUrl(commit, path);
  const response = await fetch(requested, {
    headers: {
      accept: "text/plain, application/json;q=0.9, */*;q=0.1",
      "user-agent": USER_AGENT
    },
    signal: AbortSignal.timeout(30_000)
  });
  if (!response.ok) throw new Error(label + " devolvió HTTP " + response.status + ".");
  const finalUrl = new URL(response.url || requested.href);
  if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "raw.githubusercontent.com" ||
      finalUrl.pathname !== requested.pathname) {
    throw new Error(label + " se redirigió fuera del commit/archivo fijado.");
  }
  const bytes = await readResponseBodyBounded(response, maxBytes, label);
  if (bytes.length === 0) throw new Error(label + " está vacío.");
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
  if (text.startsWith("\uFEFF")) throw new Error(label + " no admite BOM UTF-8.");
  return Object.freeze({ bytes, text, url: requested.href, sha256: sha256(bytes) });
}
function validateBrazilRights(record) {
  if (record.jurisdictionCode !== "BR" ||
      !isRecord(record.rightsBases) ||
      record.rightsBases.work !== "public-domain" ||
      record.rightsBases.edition !== "public-domain" ||
      record.rightsBases.transcription !== "CC0-1.0") {
    throw new Error("Solo se admite el alcance PD/PD/CC0 revisado individualmente para DATA-185.");
  }
  if (typeof record.rightsReviewedAt !== "string" || !Number.isFinite(Date.parse(record.rightsReviewedAt)) ||
      typeof record.rightsReviewReference !== "string" || !record.rightsReviewReference.trim() ||
      typeof record.rightsLegalBasis !== "string" ||
      !record.rightsLegalBasis.includes("Lei 9.610/1998 art. 41")) {
    throw new Error("Falta la ficha vigente de revisión de derechos bajo la jurisdicción BR.");
  }
  const authorTerm = assertBrazilPublicDomainTerm(record.authorDeathYear);
  if (!Array.isArray(record.additionalHumanContributors)) {
    throw new Error("additionalHumanContributors debe ser una lista revisada.");
  }
  const contributors = record.additionalHumanContributors.map((item, index) => {
    if (!isRecord(item)) throw new TypeError("Contribución adicional " + index + " no es válida.");
    requiredString(item.author, "additionalHumanContributors.author", 512);
    requiredString(item.contribution, "additionalHumanContributors.contribution", 512);
    const evidenceUrl = item.evidenceUrl ?? record.additionalContributorEvidenceUrl;
    if (!evidenceUrl) throw new Error("La contribución editorial adicional carece de evidencia bibliográfica HTTPS.");
    requireHttpsUrl(evidenceUrl, "additionalHumanContributors.evidenceUrl");
    return Object.freeze({
      author: item.author,
      contribution: item.contribution,
      evidenceUrl,
      ...assertBrazilPublicDomainTerm(item.deathYear)
    });
  });
  return Object.freeze({ author: authorTerm, additionalContributors: Object.freeze(contributors) });
}
function validateDevelopmentRecord(record, targetCatalog) {
  if (!isRecord(record)) throw new TypeError("Cada fuente debe ser un objeto JSON.");
  for (const key of [
    "sampleId", "documentId", "sourceWorkId", "provider", "repository", "pinnedCommit",
    "manifestPath", "licensePath", "sourcePath", "baseLanguage", "languageTag",
    "originalLanguageTag", "sourceLocale", "family", "title", "author", "sourceWorkUrl",
    "sourceEditionEvidenceUrl", "authorshipEvidenceUrl", "workEvidenceUrl",
    "bibliographicEvidenceUrl", "legalEvidenceUrl", "rightsReviewReference",
    "rightsLegalBasis", "sourceQuality", "sourceQualityNote"
  ]) requiredString(record[key], "source." + key, 8192);

  if (record.repository !== ALLOWED_REPOSITORY ||
      !/^[a-f0-9]{40}$/iu.test(record.pinnedCommit)) {
    throw new Error("La fuente no apunta al repositorio y commit explícitamente fijados.");
  }
  for (const key of ["manifestPath", "licensePath", "sourcePath"]) safeRelativePath(record[key], key);
  for (const key of [
    "sourceWorkUrl", "sourceEditionEvidenceUrl", "authorshipEvidenceUrl",
    "workEvidenceUrl", "bibliographicEvidenceUrl", "legalEvidenceUrl"
  ]) requireHttpsUrl(record[key], key);

  if (record.developmentUseApproved !== true ||
      JSON.stringify(record.developmentUseScope) !== JSON.stringify(DEVELOPMENT_SCOPE)) {
    throw new Error("La fuente no tiene el alcance DATA-185 aprobado de forma explícita.");
  }
  if (record.baseLanguage !== record.languageTag ||
      record.originalLanguageTag !== record.languageTag ||
      typeof record.sourceLocale !== "string" ||
      record.sourceLocale.split("-")[0] !== record.baseLanguage) {
    throw new Error("La adquisición inicial exige idioma original y tag base exactos; no infiere variantes.");
  }
  const target = targetCatalog.targets.find(item =>
    item.baseLanguage === record.baseLanguage && item.languageTag === record.languageTag);
  if (!target) throw new Error("El tag no pertenece al catálogo 30/97 de Área 2.");
  if (record.family !== "literary-corpus" && record.family !== "dialogue-corpus") {
    throw new Error("Familia de fuente no admitida por DATA-185.");
  }
  if (!Number.isSafeInteger(record.publicationYear) || record.publicationYear < 1 ||
      !Number.isSafeInteger(record.sourceEditionYear) || record.sourceEditionYear < 1 ||
      !Number.isSafeInteger(record.authorDeathYear) || record.authorDeathYear < 1) {
    throw new RangeError("Los años bibliográficos y de derechos deben estar explícitos.");
  }
  if (!Array.isArray(record.cc0EvidencePhrases) || record.cc0EvidencePhrases.length < 2 ||
      !record.cc0EvidencePhrases.every(item => typeof item === "string" && item.trim()) ||
      !Array.isArray(record.cc0EvidenceLinks) || record.cc0EvidenceLinks.length < 1 ||
      !record.cc0EvidenceLinks.every(item => typeof item === "string" && item.trim())) {
    throw new Error("La fuente carece de evidencia CC0 concreta.");
  }
  if (!isRecord(record.manifestBook) || !isRecord(record.expectedFrontmatter) ||
      !Array.isArray(record.sourceNoteIncludes) || record.sourceNoteIncludes.length < 1) {
    throw new Error("La fuente carece de expectativas para manifiesto/frontmatter.");
  }
  const rightsTermChecks = validateBrazilRights(record);
  return Object.freeze({ ...record, rightsTermChecks });
}
async function loadDevelopmentCatalog(catalogPath = DEFAULT_DATA185_CATALOG) {
  const bytes = await readFile(resolve(catalogPath));
  let catalog;
  try { catalog = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch { throw new Error("El catálogo DATA-185 no contiene JSON UTF-8 válido."); }
  if (catalog?.schemaVersion !== "1.0.0" ||
      catalog?.catalogId !== DATA185_CATALOG_ID ||
      catalog?.purpose !== "internal-component-development" ||
      catalog?.policyId !== DATA185_POLICY_ID ||
      catalog?.authorizationDocument !== "docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md" ||
      catalog?.sourceRepository !== ALLOWED_REPOSITORY ||
      !/^[a-f0-9]{40}$/iu.test(String(catalog?.pinnedCommit ?? "")) ||
      !isRecord(catalog.usePolicy) ||
      catalog.usePolicy.training !== false ||
      catalog.usePolicy.runtime !== false ||
      catalog.usePolicy.product !== false ||
      catalog.usePolicy.gold !== false ||
      catalog.usePolicy.redistribution !== false ||
      JSON.stringify(catalog.usePolicy.permitted) !== JSON.stringify([
        "source-acquisition",
        "extractor-development",
        "unicode-and-script-observation",
        "segmentation-development",
        "component-quality-assessment"
      ]) ||
      !Array.isArray(catalog.sources) || catalog.sources.length === 0) {
    throw new Error("El catálogo no cumple el contrato de desarrollo autorizado DATA-185.");
  }
  const targetCatalog = await loadArea2SourceCorpusTargetCatalog();
  const ids = new Set();
  const records = catalog.sources.map(item => {
    const record = validateDevelopmentRecord(item, targetCatalog);
    if (ids.has(record.sampleId)) throw new Error("El catálogo repite sampleId.");
    ids.add(record.sampleId);
    return record;
  });
  return Object.freeze({ catalog, records: Object.freeze(records), targetCatalog });
}
async function createEmptyWorkspace(path, label) {
  const absolute = resolve(path);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) {
    throw new Error(label + " debe ser un directorio real, no simbólico.");
  }
  const root = await realpath(absolute);
  if ((await readdir(root)).length !== 0) {
    throw new Error(label + " ya contiene archivos; no se sobrescribió ningún dato.");
  }
  return root;
}
async function readPrivateFile(workspaceRoot, relativePath, maxBytes, label) {
  const safePath = safeRelativePath(relativePath, label + " path");
  const absolute = resolve(workspaceRoot, safePath);
  if (!isWithin(workspaceRoot, absolute)) throw new Error(label + " sale del workspace.");
  const info = await lstat(absolute, { bigint: true });
  if (info.isSymbolicLink() || !info.isFile() || info.size === 0n || info.size > BigInt(maxBytes)) {
    throw new Error(label + " debe ser un archivo regular, no vacío y dentro del límite.");
  }
  const actual = await realpath(absolute);
  if (!isWithin(workspaceRoot, actual)) throw new Error(label + " resuelve fuera del workspace.");
  const bytes = await readFile(actual);
  return { bytes, byteLength: bytes.byteLength };
}
function validateManifestBook(book, record) {
  if (!isRecord(book)) throw new Error("La entrada bibliográfica del manifiesto no es válida.");
  for (const [key, expected] of Object.entries(record.manifestBook)) {
    if (String(book[key] ?? "") !== String(expected)) {
      throw new Error("El manifiesto remoto no coincide con el campo revisado: " + key + ".");
    }
  }
  const note = typeof book.source_note === "string" ? book.source_note : "";
  for (const phrase of record.sourceNoteIncludes) {
    if (!note.includes(phrase)) throw new Error("La nota de procedencia del upstream cambió o no coincide.");
  }
  if (record.manifestBook.text_quality !== undefined &&
      String(book.text_quality ?? "") !== String(record.manifestBook.text_quality)) {
    throw new Error("La clasificación de calidad upstream no coincide con la ficha revisada.");
  }
}

const SOURCE_SCRIPT_PATTERNS = Object.freeze({
  Arabic: /^\p{Script=Arabic}$/u,
  Bengali: /^\p{Script=Bengali}$/u,
  Cyrillic: /^\p{Script=Cyrillic}$/u,
  Devanagari: /^\p{Script=Devanagari}$/u,
  Greek: /^\p{Script=Greek}$/u,
  Han: /^\p{Script=Han}$/u,
  Hangul: /^\p{Script=Hangul}$/u,
  Hebrew: /^\p{Script=Hebrew}$/u,
  Hiragana: /^\p{Script=Hiragana}$/u,
  Katakana: /^\p{Script=Katakana}$/u,
  Latin: /^\p{Script=Latin}$/u,
  Tamil: /^\p{Script=Tamil}$/u,
  Thai: /^\p{Script=Thai}$/u
});
const UNICODE_LETTER = /^\p{Letter}$/u;

/**
 * Locate unexpected-script letters in the raw upstream Markdown without
 * retaining the glyphs, excerpts, offsets, or source lines themselves.
 * Line numbers are one-based and include frontmatter.
 */
export function findUnexpectedScriptLineCandidates(
  rawMarkdown,
  expectedScripts,
  maxLineNumbersPerScript = 256
) {
  if (typeof rawMarkdown !== "string" || rawMarkdown.length === 0 || rawMarkdown.startsWith("\uFEFF")) {
    throw new TypeError("rawMarkdown debe ser Markdown UTF-8 no vacío y sin BOM.");
  }
  if (!Array.isArray(expectedScripts) || expectedScripts.length === 0 ||
      !expectedScripts.every(script => typeof script === "string" && Object.hasOwn(SOURCE_SCRIPT_PATTERNS, script)) ||
      new Set(expectedScripts).size !== expectedScripts.length) {
    throw new TypeError("expectedScripts debe ser una lista única de escrituras Unicode conocidas.");
  }
  if (!Number.isSafeInteger(maxLineNumbersPerScript) ||
      maxLineNumbersPerScript < 1 || maxLineNumbersPerScript > 4096) {
    throw new RangeError("maxLineNumbersPerScript debe estar entre 1 y 4096.");
  }

  const expected = new Set(expectedScripts);
  const unexpectedScripts = Object.keys(SOURCE_SCRIPT_PATTERNS)
    .filter(script => !expected.has(script));
  const counts = new Map(unexpectedScripts.map(script => [script, 0]));
  const lineCounts = new Map(unexpectedScripts.map(script => [script, 0]));
  const lineNumbers = new Map(unexpectedScripts.map(script => [script, []]));
  const seenOnLine = new Set();

  const lines = rawMarkdown.split(/\r\n|\n|\r/u);
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    seenOnLine.clear();
    for (const character of lines[lineIndex]) {
      if (!UNICODE_LETTER.test(character)) continue;
      for (const script of unexpectedScripts) {
        if (!SOURCE_SCRIPT_PATTERNS[script].test(character)) continue;
        counts.set(script, counts.get(script) + 1);
        if (!seenOnLine.has(script)) {
          seenOnLine.add(script);
          lineCounts.set(script, lineCounts.get(script) + 1);
          const positions = lineNumbers.get(script);
          if (positions.length < maxLineNumbersPerScript) positions.push(lineIndex + 1);
        }
        break;
      }
    }
  }

  const scripts = Object.create(null);
  for (const script of unexpectedScripts) {
    const codePointCount = counts.get(script);
    if (codePointCount === 0) continue;
    const positions = lineNumbers.get(script);
    const lineCount = lineCounts.get(script);
    scripts[script] = Object.freeze({
      codePointCount,
      lineCount,
      lineNumbers: Object.freeze(positions),
      lineNumbersTruncated: lineCount > positions.length
    });
  }

  return Object.freeze({
    schemaVersion: "1.0.0",
    lineNumberBase: 1,
    coordinateSpace: "raw-upstream-markdown-including-frontmatter",
    expectedScripts: Object.freeze([...expectedScripts]),
    maxLineNumbersPerScript,
    scripts: Object.freeze(scripts)
  });
}

function validatePrivateSourceFitLineCandidates(value, expectedScripts) {
  if (!isRecord(value) ||
      value.schemaVersion !== "1.0.0" ||
      value.lineNumberBase !== 1 ||
      value.coordinateSpace !== "raw-upstream-markdown-including-frontmatter" ||
      !Array.isArray(value.expectedScripts) ||
      JSON.stringify(value.expectedScripts) !== JSON.stringify(expectedScripts) ||
      !Number.isSafeInteger(value.maxLineNumbersPerScript) ||
      value.maxLineNumbersPerScript < 1 ||
      value.maxLineNumbersPerScript > 4096 ||
      !isRecord(value.scripts)) {
    throw new Error("Los diagnósticos privados de línea/script no cumplen el esquema DATA-186.");
  }

  const expected = new Set(expectedScripts);
  const validated = Object.create(null);
  for (const [script, item] of Object.entries(value.scripts)) {
    if (!Object.hasOwn(SOURCE_SCRIPT_PATTERNS, script) || expected.has(script) ||
        !isRecord(item) ||
        !Number.isSafeInteger(item.codePointCount) || item.codePointCount < 1 ||
        !Number.isSafeInteger(item.lineCount) || item.lineCount < 1 ||
        item.lineCount > item.codePointCount ||
        !Array.isArray(item.lineNumbers) ||
        item.lineNumbers.length > value.maxLineNumbersPerScript ||
        typeof item.lineNumbersTruncated !== "boolean" ||
        item.lineNumbersTruncated !== (item.lineCount > item.lineNumbers.length)) {
      throw new Error("Una candidatura privada de escritura/línea no es válida.");
    }
    let previous = 0;
    for (const lineNumber of item.lineNumbers) {
      if (!Number.isSafeInteger(lineNumber) || lineNumber <= previous) {
        throw new Error("Las líneas candidatas deben ser enteros positivos, únicos y ascendentes.");
      }
      previous = lineNumber;
    }
    if (item.lineCount < item.lineNumbers.length ||
        item.codePointCount < item.lineCount) {
      throw new Error("Los conteos de caracteres y líneas candidatas no son coherentes.");
    }
    validated[script] = Object.freeze({
      codePointCount: item.codePointCount,
      lineCount: item.lineCount,
      lineNumbers: Object.freeze([...item.lineNumbers]),
      lineNumbersTruncated: item.lineNumbersTruncated
    });
  }
  return Object.freeze({
    schemaVersion: value.schemaVersion,
    lineNumberBase: 1,
    coordinateSpace: value.coordinateSpace,
    expectedScripts: Object.freeze([...value.expectedScripts]),
    maxLineNumbersPerScript: value.maxLineNumbersPerScript,
    scripts: Object.freeze(validated)
  });
}

async function fetchSourceForRecord(record) {
  const [manifestFile, licenseFile] = await Promise.all([
    fetchPinnedFile(record.pinnedCommit, record.manifestPath, MAX_MANIFEST_BYTES, "Manifiesto upstream"),
    fetchPinnedFile(record.pinnedCommit, record.licensePath, MAX_LICENSE_BYTES, "Licencia upstream")
  ]);
  let sourceManifest;
  try { sourceManifest = JSON.parse(manifestFile.text); }
  catch { throw new Error("El manifiesto upstream no contiene JSON válido."); }
  if (sourceManifest?.corpus !== "multilingual-classics-markdown" ||
      sourceManifest?.bookCount !== 144 ||
      sourceManifest?.localeCount !== 66 ||
      !Array.isArray(sourceManifest.books)) {
    throw new Error("El manifiesto no corresponde a la colección y release revisados.");
  }
  const matches = sourceManifest.books.filter(book => book.path === record.sourcePath);
  if (matches.length !== 1) throw new Error("La obra no aparece exactamente una vez en el manifiesto fijado.");
  validateManifestBook(matches[0], record);
  assertExplicitCc0Evidence(
    licenseFile.text, record.cc0EvidencePhrases, licenseFile.text, record.cc0EvidenceLinks
  );
  const sourceFile = await fetchPinnedFile(
    record.pinnedCommit, record.sourcePath, MAX_SOURCE_BYTES, "Transcripción Markdown CC0"
  );
  const parsed = parseSimpleBookFrontmatter(sourceFile.text);
  for (const [key, expected] of Object.entries(record.expectedFrontmatter)) {
    if (String(parsed.fields[key] ?? "") !== String(expected)) {
      throw new Error("El frontmatter no coincide con el campo bibliográfico aprobado: " + key + ".");
    }
  }
  const text = prepareMarkdownBody(parsed.body);
  const codePoints = Array.from(text).length;
  if (codePoints < MIN_SOURCE_CODE_POINTS) {
    throw new Error("La transcripción contiene menos de " + MIN_SOURCE_CODE_POINTS + " puntos de código.");
  }
  const scriptEvidence = assessExpectedSourceScript(text, record.baseLanguage);
  if (!scriptEvidence.matched) {
    throw new Error("La escritura del texto no coincide con el perfil aprobado de " +
      record.baseLanguage + ": " + scriptEvidence.matchedCodePoints + "/" +
      scriptEvidence.minimumExpectedCodePoints + ".");
  }
  return Object.freeze({
    text,
    sourceManifestSha256: manifestFile.sha256,
    licenseSha256: licenseFile.sha256,
    sourceSha256: sourceFile.sha256,
    sourceRawUrl: sourceFile.url,
    manifestRawUrl: manifestFile.url,
    licenseRawUrl: licenseFile.url,
    sourceBytes: Buffer.byteLength(text, "utf8"),
    scriptEvidence,
    sourceFitLineCandidates: findUnexpectedScriptLineCandidates(
      sourceFile.text,
      scriptEvidence.expectedScripts
    )
  });
}
function splitAtGraphemeBoundaries(text, maximum = MAX_OBSERVATION_CODE_POINTS) {
  if (typeof Intl.Segmenter !== "function") throw new Error("Intl.Segmenter es obligatorio para el corpus DATA-185.");
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  const chunks = [];
  let start = 0;
  let count = 0;
  for (const item of segmenter.segment(text)) {
    const n = Array.from(item.segment).length;
    if (n > maximum) throw new RangeError("Un grafema supera el máximo de observación.");
    if (count > 0 && count + n > maximum) {
      chunks.push(text.slice(start, item.index));
      start = item.index;
      count = 0;
    }
    count += n;
  }
  if (start < text.length || chunks.length === 0) chunks.push(text.slice(start));
  return chunks;
}
function combineLanguageFit(statuses) {
  if (statuses.includes("mismatch")) return "mismatch";
  if (statuses.includes("mixed")) return "mixed";
  if (statuses.includes("partial")) return "partial";
  if (statuses.includes("unverifiable")) return "unverifiable";
  return "consistent";
}
async function auditOneDevelopmentWorkspace(workspace, record) {
  const root = await realpath(resolve(workspace));
  const rootInfo = await lstat(resolve(workspace), { bigint: true });
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) throw new Error("Workspace DATA-185 no válido.");
  const manifestFile = await readPrivateFile(root, "manifest.json", 2 * 1024 * 1024, "manifest.json");
  let manifest;
  try { manifest = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(manifestFile.bytes)); }
  catch { throw new Error("manifest.json no contiene JSON UTF-8 válido."); }
  if (manifest?.schemaVersion !== "1.0.0" ||
      manifest?.corpusId !== "AREA2-DATA185-LICENSED-DEVELOPMENT-CORPUS" ||
      manifest?.purpose !== "internal-component-development" ||
      manifest?.policyId !== DATA185_POLICY_ID ||
      manifest?.sourceId !== record.sampleId ||
      !isRecord(manifest.usage) ||
      manifest.usage.development !== true ||
      manifest.usage.training !== false ||
      manifest.usage.runtime !== false ||
      manifest.usage.product !== false ||
      manifest.usage.gold !== false ||
      manifest.usage.redistribution !== false ||
      !isRecord(manifest.resource)) {
    throw new Error("El manifiesto local no cumple el límite de uso interno DATA-185.");
  }
  const resource = manifest.resource;
  if (resource.documentId !== record.documentId ||
      resource.sourceWorkId !== record.sourceWorkId ||
      resource.baseLanguage !== record.baseLanguage ||
      resource.languageTag !== record.languageTag ||
      resource.originalLanguageTag !== record.originalLanguageTag ||
      resource.sourceQuality !== record.sourceQuality ||
      resource.rights?.reviewerReference !== record.rightsReviewReference) {
    throw new Error("La identidad o la revisión de derechos del manifiesto local no coincide con el catálogo.");
  }
  const sourceFitLineCandidates = resource.acquisitionTrace?.sourceFitLineCandidates == null
    ? null
    : validatePrivateSourceFitLineCandidates(
      resource.acquisitionTrace.sourceFitLineCandidates,
      resource.acquisitionTrace.scriptPreflight?.expectedScripts
    );
  const retrieval = resource.retrieval;
  if (!isRecord(retrieval) || !Number.isSafeInteger(retrieval.byteLength) ||
      !/^[a-f0-9]{64}$/iu.test(String(retrieval.sha256 ?? ""))) {
    throw new Error("El recibo de recuperación local no contiene bytes/SHA-256 válidos.");
  }
  const textFile = await readPrivateFile(root, retrieval.relativePath, MAX_SOURCE_BYTES, "texto fuente");
  if (textFile.byteLength !== retrieval.byteLength) throw new Error("byteLength no coincide con el documento.");
  const actualHash = sha256(textFile.bytes);
  if (actualHash !== retrieval.sha256) throw new Error("SHA-256 no coincide con el documento adquirido.");
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(textFile.bytes); }
  catch { throw new Error("El texto adquirido no contiene UTF-8 válido."); }
  if (text.startsWith("\uFEFF") || text.trim().length === 0) throw new Error("Texto vacío o con BOM UTF-8.");
  const scriptEvidence = assessExpectedSourceScript(text, record.baseLanguage);
  if (!scriptEvidence.matched) throw new Error("El script esperado ya no coincide al releer el corpus privado.");

  const chunks = splitAtGraphemeBoundaries(text);
  let complete = true;
  let totalWarnings = 0;
  let totalOmissions = 0;
  let processedTextUnits = 0;
  let observedCodePoints = 0;
  const languageFitStatuses = [];
  const scriptFitStatuses = [];
  const directionFitStatuses = [];
  const unexpectedScriptChunkCounts = Object.create(null);
  const observedDirectionChunkCounts = Object.create(null);
  const mixedScriptPairUnitCounts = Object.create(null);
  let mixedScriptUnitCount = 0;
  const scriptCounts = Object.create(null);
  const warningLayerCounts = Object.create(null);
  for (let index = 0; index < chunks.length; index += 1) {
    const observation = observeNarrativeSourceSurface({
      projectId: "area2-data185-authorized-development",
      documentId: record.documentId + ":chunk-" + (index + 1),
      revision: 0,
      language: record.baseLanguage,
      text: chunks[index],
      sourceFormat: "txt"
    }, { maxCodePoints: MAX_OBSERVATION_CODE_POINTS });
    if (observation.status !== "complete") complete = false;
    languageFitStatuses.push(observation.languageFit.status);
    scriptFitStatuses.push(observation.languageFit.scriptStatus);
    directionFitStatuses.push(observation.languageFit.directionStatus);
    for (const script of observation.languageFit.unexpectedScripts ?? []) {
      unexpectedScriptChunkCounts[script] = (unexpectedScriptChunkCounts[script] ?? 0) + 1;
    }
    for (const direction of observation.languageFit.observedDirections ?? []) {
      observedDirectionChunkCounts[direction] = (observedDirectionChunkCounts[direction] ?? 0) + 1;
    }
    for (const unit of observation.mixedScriptUnits ?? []) {
      const signature = [...new Set(unit.scripts)].sort().join("+");
      if (signature) {
        mixedScriptPairUnitCounts[signature] = (mixedScriptPairUnitCounts[signature] ?? 0) + 1;
        mixedScriptUnitCount += 1;
      }
    }
    totalWarnings += observation.warnings.length;
    totalOmissions += observation.omissions.length;
    processedTextUnits += observation.processedTextUnits;
    observedCodePoints += observation.counts.codePoints;
    for (const [script, count] of Object.entries(observation.counts.scripts ?? {})) {
      scriptCounts[script] = (scriptCounts[script] ?? 0) + count;
    }
    for (const [layer, count] of Object.entries(observation.warningLayerCounts ?? {})) {
      warningLayerCounts[layer] = (warningLayerCounts[layer] ?? 0) + count;
    }
  }
  if (observedCodePoints !== Array.from(text).length) {
    throw new Error("La observación por chunks no reconcilia con todos los puntos de código del documento.");
  }
  return Object.freeze({
    sourceId: record.sampleId,
    baseLanguage: record.baseLanguage,
    languageTag: record.languageTag,
    sourceLocale: record.sourceLocale,
    documentCount: 1,
    byteLength: textFile.byteLength,
    observedCodePoints,
    processedTextUnits,
    chunkCount: chunks.length,
    complete,
    languageFit: combineLanguageFit(languageFitStatuses),
    scriptFit: combineLanguageFit(scriptFitStatuses),
    directionFit: combineLanguageFit(directionFitStatuses),
    unexpectedScriptChunkCounts: Object.freeze(unexpectedScriptChunkCounts),
    observedDirectionChunkCounts: Object.freeze(observedDirectionChunkCounts),
    mixedScriptUnitCount,
    mixedScriptPairUnitCounts: Object.freeze(mixedScriptPairUnitCounts),
    expectedScriptMatchedCodePoints: scriptEvidence.matchedCodePoints,
    expectedScriptMinimumCodePoints: scriptEvidence.minimumExpectedCodePoints,
    warningCount: totalWarnings,
    omissionCount: totalOmissions,
    scriptCounts: Object.freeze(scriptCounts),
    warningLayerCounts: Object.freeze(warningLayerCounts),
    sourceFitLineCandidates,
    sha256Verified: true,
    sourceQuality: record.sourceQuality
  });
}
function buildPrivateManifest(record, fetched, relativeTextPath) {
  return {
    schemaVersion: "1.0.0",
    corpusId: "AREA2-DATA185-LICENSED-DEVELOPMENT-CORPUS",
    purpose: "internal-component-development",
    policyId: DATA185_POLICY_ID,
    authorizationDocument: "docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md",
    catalogId: DATA185_CATALOG_ID,
    sourceId: record.sampleId,
    rightsScope: "per-work-edition-contribution-and-transcription-review",
    usage: {
      development: true,
      extractorDevelopment: true,
      unicodeAndScriptObservation: true,
      segmentationDevelopment: true,
      componentQualityAssessment: true,
      training: false,
      runtime: false,
      product: false,
      gold: false,
      redistribution: false
    },
    resource: {
      documentId: record.documentId,
      sourceWorkId: record.sourceWorkId,
      title: record.title,
      author: record.author,
      sourceProvider: record.provider,
      baseLanguage: record.baseLanguage,
      languageTag: record.languageTag,
      originalLanguageTag: record.originalLanguageTag,
      sourceLocale: record.sourceLocale,
      family: record.family,
      publicationYear: record.publicationYear,
      sourceEditionYear: record.sourceEditionYear,
      sourceQuality: record.sourceQuality,
      sourceQualityNote: record.sourceQualityNote,
      rights: {
        status: "reviewed-for-development-scope",
        workBasis: record.rightsBases.work,
        editionBasis: record.rightsBases.edition,
        transcriptionBasis: record.rightsBases.transcription,
        jurisdictionCode: record.jurisdictionCode,
        reviewerReference: record.rightsReviewReference,
        reviewedAt: record.rightsReviewedAt,
        legalBasis: record.rightsLegalBasis,
        legalEvidenceUrl: record.legalEvidenceUrl,
        workEvidenceUrl: record.workEvidenceUrl,
        editionEvidenceUrl: record.sourceEditionEvidenceUrl,
        bibliographicEvidenceUrl: record.bibliographicEvidenceUrl,
        authorTermCheck: record.rightsTermChecks.author,
        additionalContributorTermChecks: record.rightsTermChecks.additionalContributors
      },
      authorship: {
        status: "human-authored-work-identity-reviewed",
        author: record.author,
        evidenceUrl: record.authorshipEvidenceUrl
      },
      license: {
        datasetRendition: "CC0-1.0",
        licensePath: record.licensePath,
        requiredPhrases: record.cc0EvidencePhrases,
        requiredLinks: record.cc0EvidenceLinks,
        attributionRetainedInMetadata: true
      },
      retrieval: {
        relativePath: relativeTextPath,
        byteLength: fetched.sourceBytes,
        sha256: sha256(Buffer.from(fetched.text, "utf8")),
        retrievedAt: new Date().toISOString()
      },
      acquisitionTrace: {
        adapter: "DATA185-pinned-github-development-source",
        repository: ALLOWED_REPOSITORY,
        pinnedCommit: record.pinnedCommit,
        manifestPath: record.manifestPath,
        manifestSha256: fetched.sourceManifestSha256,
        manifestRawUrl: fetched.manifestRawUrl,
        licensePath: record.licensePath,
        licenseSha256: fetched.licenseSha256,
        licenseRawUrl: fetched.licenseRawUrl,
        sourcePath: record.sourcePath,
        sourceSha256: fetched.sourceSha256,
        sourceRawUrl: fetched.sourceRawUrl,
        sourceLocale: record.sourceLocale,
        coverageLevel: "base-language-only",
        scriptPreflight: {
          expectedScripts: fetched.scriptEvidence.expectedScripts,
          matchedCodePoints: fetched.scriptEvidence.matchedCodePoints,
          totalCodePoints: fetched.scriptEvidence.totalCodePoints,
          minimumExpectedCodePoints: fetched.scriptEvidence.minimumExpectedCodePoints
        },
        sourceFitLineCandidates: fetched.sourceFitLineCandidates,
        markdownPreparation: "frontmatter-removed-and-limited-markdown-markup-cleanup-v1"
      }
    }
  };
}
export async function acquireAuthorizedDevelopmentCorpus({
  sourceIds = null,
  workspace = DEFAULT_DATA185_WORKSPACE,
  catalogPath = DEFAULT_DATA185_CATALOG
} = {}) {
  const { catalog, records, targetCatalog } = await loadDevelopmentCatalog(catalogPath);
  const selected = sourceIds === null
    ? records
    : records.filter(record => sourceIds.includes(record.sampleId));
  if (!selected.length || selected.length !== (sourceIds === null ? records.length : new Set(sourceIds).size)) {
    throw new Error("La selección DATA-185 no coincide exactamente con IDs únicos del catálogo allowlist.");
  }
  const root = await createEmptyWorkspace(workspace, "Workspace privado DATA-185");
  try {
    const summaries = [];
    for (const record of selected) {
      const itemRoot = resolve(root, record.sampleId);
      await mkdir(itemRoot, { recursive: false, mode: 0o700 });
      const fetched = await fetchSourceForRecord(record);
      const relativeTextPath = "documents/" + record.languageTag + "/" + record.sampleId + ".txt";
      const absoluteTextPath = resolve(itemRoot, relativeTextPath);
      if (!isWithin(itemRoot, absoluteTextPath)) fail("La ruta de salida escapa del workspace privado.");
      await mkdir(dirname(absoluteTextPath), { recursive: true, mode: 0o700 });
      await writeFile(absoluteTextPath, Buffer.from(fetched.text, "utf8"), {
        flag: "wx", mode: 0o600
      });
      const manifest = buildPrivateManifest(record, fetched, relativeTextPath);
      await writeFile(resolve(itemRoot, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", {
        flag: "wx", mode: 0o600
      });
      summaries.push(await auditOneDevelopmentWorkspace(itemRoot, record));
    }
    const index = {
      schemaVersion: "1.0.0",
      corpusId: "AREA2-DATA185-LICENSED-DEVELOPMENT-CORPUS",
      purpose: "internal-component-development",
      policyId: DATA185_POLICY_ID,
      catalogId: catalog.catalogId,
      createdAt: new Date().toISOString(),
      sourceCount: summaries.length,
      sourceIds: summaries.map(item => item.sourceId),
      coverage: {
        targetBaseLanguageCount: 30,
        representedBaseLanguageCount: new Set(summaries.map(item => item.baseLanguage)).size,
        targetVariantCount: 97,
        representedTargetTagCount: new Set(summaries.map(item => item.languageTag)).size,
        coverageLevel: "base-language-only-no-regional-variant-inference"
      },
      audit: summaries
    };
    await writeFile(resolve(root, "index.json"), JSON.stringify(index, null, 2) + "\n", {
      flag: "wx", mode: 0o600
    });
    return Object.freeze({
      status: "acquired-and-audited",
      workspace: root,
      sourceCount: summaries.length,
      representedBaseLanguageCount: index.coverage.representedBaseLanguageCount,
      representedTargetTagCount: index.coverage.representedTargetTagCount,
      audit: Object.freeze(summaries)
    });
  } catch (error) {
    try {
      const entries = await readdir(root);
      await Promise.all(entries.map(name =>
        rm(resolve(root, name), { recursive: true, force: true })
      ));
    } catch (cleanupError) {
      throw new AggregateError(
        [error, cleanupError],
        "DATA-185 falló y no pudo limpiar completamente el workspace privado."
      );
    }
    throw error;
  }
}
export async function auditAuthorizedDevelopmentCorpus({
  workspace = DEFAULT_DATA185_WORKSPACE,
  catalogPath = DEFAULT_DATA185_CATALOG
} = {}) {
  const { catalog, records } = await loadDevelopmentCatalog(catalogPath);
  const root = resolve(workspace);
  const rootInfo = await lstat(root, { bigint: true });
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory()) {
    throw new Error("Workspace de desarrollo inexistente, simbólico o no válido.");
  }
  const rootReal = await realpath(root);
  const indexFile = await readPrivateFile(rootReal, "index.json", 4 *  1024 * 1024, "index.json");
  let index;
  try { index = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(indexFile.bytes)); }
  catch { throw new Error("index.json no contiene JSON UTF-8 válido."); }
  if (index?.corpusId !== "AREA2-DATA185-LICENSED-DEVELOPMENT-CORPUS" ||
      index?.purpose !== "internal-component-development" ||
      index?.policyId !== DATA185_POLICY_ID ||
      index?.catalogId !== catalog.catalogId ||
      !Array.isArray(index.sourceIds) || index.sourceIds.length === 0 ||
      index.sourceCount !== index.sourceIds.length) {
    throw new Error("index.json no cumple el contrato DATA-185.");
  }
  const byId = new Map(records.map(record => [record.sampleId, record]));
  if (new Set(index.sourceIds).size !== index.sourceIds.length ||
      index.sourceIds.some(id => !byId.has(id))) {
    throw new Error("index.json incluye sourceId duplicado o fuera del catálogo allowlist.");
  }
  const summaries = [];
  for (const sourceId of index.sourceIds) {
    summaries.push(await auditOneDevelopmentWorkspace(resolve(rootReal, sourceId), byId.get(sourceId)));
  }
  return Object.freeze({
    status: "audit-passed",
    sourceCount: summaries.length,
    representedBaseLanguageCount: new Set(summaries.map(item => item.baseLanguage)).size,
    representedTargetTagCount: new Set(summaries.map(item => item.languageTag)).size,
    audit: Object.freeze(summaries)
  });
}

/**
 * Build a source-level review queue from a verified private audit result.
 * This queue contains identifiers and raw Markdown line coordinates only;
 * never excerpts, glyphs, manuscript text, or automatic correction proposals.
 */
export function buildPrivateSourceFitReviewQueue(result, catalogRecords) {
  if (!isRecord(result) || !Array.isArray(result.audit) || result.audit.length === 0 ||
      !result.audit.every(isRecord) || !Array.isArray(catalogRecords) || catalogRecords.length === 0) {
    throw new TypeError("DATA-189 requiere una auditoría y un catálogo de fuentes válidos.");
  }
  const recordsById = new Map();
  for (const record of catalogRecords) {
    if (!isRecord(record) || typeof record.sampleId !== "string" ||
        recordsById.has(record.sampleId)) {
      throw new TypeError("El catálogo de revisión contiene una identidad ausente o duplicada.");
    }
    recordsById.set(record.sampleId, record);
  }
  const seenSourceIds = new Set();
  const entries = [];
  for (const item of result.audit) {
    const sourceId = requiredString(item.sourceId, "audit.sourceId", 256);
    if (seenSourceIds.has(sourceId)) throw new Error("La auditoría repite una fuente DATA-185.");
    seenSourceIds.add(sourceId);
    const record = recordsById.get(sourceId);
    if (!record) throw new Error("La auditoría contiene una fuente fuera del catálogo allowlist.");
    if (item.sourceFitLineCandidates == null) continue;
    if (item.complete !== true || item.sha256Verified !== true) {
      throw new Error("No se exportan candidaturas de una fuente incompleta o sin SHA-256 verificado.");
    }

    const candidate = validatePrivateSourceFitLineCandidates(
      item.sourceFitLineCandidates,
      item.sourceFitLineCandidates.expectedScripts
    );
    if (Object.keys(candidate.scripts).length === 0) continue;
    const statusFields = ["languageFit", "scriptFit", "directionFit"];
    const observed = {};
    for (const field of statusFields) {
      if (!FIT_STATUSES.includes(item[field])) {
        throw new TypeError("La auditoría contiene un estado lingüístico no permitido.");
      }
      observed[field] = item[field];
    }
    for (const field of ["warningCount", "omissionCount", "mixedScriptUnitCount"]) {
      if (!Number.isSafeInteger(item[field]) || item[field] < 0) {
        throw new TypeError("La auditoría contiene una métrica no válida: " + field + ".");
      }
      observed[field] = item[field];
    }
    observed.complete = item.complete === true;
    observed.sha256Verified = item.sha256Verified === true;
    observed.unexpectedScriptChunkCounts = aggregateMetricMaps([item], "unexpectedScriptChunkCounts");
    observed.observedDirectionChunkCounts = aggregateMetricMaps([item], "observedDirectionChunkCounts");
    observed.scriptCounts = aggregateMetricMaps([item], "scriptCounts");

    const sourcePath = safeRelativePath(record.sourcePath, "catalog.sourcePath");
    const repository = requiredString(record.repository, "catalog.repository", 256);
    const pinnedCommit = requiredString(record.pinnedCommit, "catalog.pinnedCommit", 40);
    if (!/^[a-f0-9]{40}$/iu.test(pinnedCommit)) {
      throw new TypeError("El commit fijado de la fuente no es SHA-1 hexadecimal.");
    }
    entries.push(Object.freeze({
      reviewId: "DATA189-" + sourceId.toUpperCase() + "-SCRIPT-FIT",
      sourceId,
      sourcePath,
      repository,
      pinnedCommit,
      baseLanguage: requiredString(record.baseLanguage, "catalog.baseLanguage", 32),
      languageTag: requiredString(record.languageTag, "catalog.languageTag", 64),
      sourceLocale: requiredString(record.sourceLocale, "catalog.sourceLocale", 64),
      status: "pending-source-facsimile-review",
      observed: Object.freeze(observed),
      sourceFitLineCandidates: candidate,
      requiredReview: Object.freeze([
        "Abrir la edición/facsímil correspondiente a esta obra.",
        "Cotejar cada línea candidata con su página o folio original.",
        "Clasificar cada caso como texto legítimo, cita, aparato editorial, OCR u otra causa antes de proponer cambios.",
        "Conservar evidencia, hash y diff en el workspace privado; nunca sobrescribir el original."
      ]),
      nextAction: "Cotejar las líneas candidatas con la edición exacta y registrar una decisión por escritura y línea."
    }));
  }

  return Object.freeze({
    schemaVersion: "1.0.0",
    queueId: "AREA2-DATA189-PRIVATE-SOURCE-FIT-REVIEW",
    purpose: "internal-component-development-quality-review",
    policyId: DATA185_POLICY_ID,
    generatedAt: new Date().toISOString(),
    sourceCount: result.audit.length,
    pendingReviewCount: entries.length,
    entries: Object.freeze(entries),
    safety: Object.freeze({
      sourceTextEmbedded: false,
      excerptsEmbedded: false,
      glyphsEmbedded: false,
      lineTextEmbedded: false,
      correctionsApplied: false,
      automaticCharacterRemovalAllowed: false,
      gatePromotionAllowed: false,
      coordinateSpace: "raw-upstream-markdown-including-frontmatter",
      lineNumberBase: 1,
      storage: "private-local-workspace-only"
    })
  });
}

/**
 * Persist the review queue inside the ignored private workspace using an
 * atomic same-directory replacement and owner-only file permissions.
 */
export async function exportPrivateSourceFitReviewQueue(result, {
  workspace = DEFAULT_DATA185_WORKSPACE,
  catalogPath = DEFAULT_DATA185_CATALOG
} = {}) {
  const { records } = await loadDevelopmentCatalog(catalogPath);
  const queue = buildPrivateSourceFitReviewQueue(result, records);
  const absoluteWorkspace = resolve(workspace);
  const workspaceInfo = await lstat(absoluteWorkspace, { bigint: true });
  if (workspaceInfo.isSymbolicLink() || !workspaceInfo.isDirectory()) {
    throw new Error("El workspace privado de revisión debe ser un directorio real.");
  }
  const root = await realpath(absoluteWorkspace);
  const target = resolve(root, PRIVATE_DATA189_REVIEW_QUEUE_FILENAME);
  if (!isWithin(root, target)) throw new Error("La cola privada sale del workspace.");
  try {
    const existing = await lstat(target, { bigint: true });
    if (existing.isSymbolicLink() || !existing.isFile()) {
      throw new Error("El destino de la cola debe ser un archivo regular, no simbólico.");
    }
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  const temporary = resolve(root, ".source-fit-review-queue." + randomUUID() + ".tmp");
  try {
    await writeFile(temporary, JSON.stringify(queue, null, 2) + "\n", {
      flag: "wx",
      mode: 0o600
    });
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
  return Object.freeze({
    fileName: PRIVATE_DATA189_REVIEW_QUEUE_FILENAME,
    pendingReviewCount: queue.pendingReviewCount
  });
}

export function parseArguments(argv) {
  const args = { sourceIds: null, workspace: DEFAULT_DATA185_WORKSPACE, auditOnly: false, exportReviewQueue: false, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const flag = argv[index];
    if (flag === "--help" || flag === "-h") { args.help = true; continue; }
    if (flag === "--audit-only") { args.auditOnly = true; continue; }
    if (flag === "--export-review-queue") { args.exportReviewQueue = true; continue; }
    const value = argv[index + 1];
    if (typeof value !== "string" || !value.trim() || value.startsWith("--")) {
      throw new Error("Falta el valor de " + flag + ".");
    }
    if (flag === "--sources") {
      args.sourceIds = value === "all" ? null : value.split(",").map(item => item.trim()).filter(Boolean);
    } else if (flag === "--workspace") {
      args.workspace = resolve(value);
    } else throw new Error("Opción no reconocida: " + flag + ".");
    index += 1;
  }
  if (args.sourceIds && new Set(args.sourceIds).size !== args.sourceIds.length) {
    throw new Error("--sources contiene IDs duplicados.");
  }
  return args;
}

const FIT_STATUSES = Object.freeze(["consistent", "mixed", "mismatch", "partial", "unverifiable"]);

function aggregateMetricMaps(entries, field) {
  const totals = new Map();
  for (const entry of entries) {
    const values = entry[field] ?? {};
    if (!isRecord(values)) throw new TypeError("El campo agregado " + field + " no es un mapa.");
    for (const [key, value] of Object.entries(values)) {
      if (!key || key.length > 96 || /[\u0000-\u001f\u007f]/u.test(key) ||
          !Number.isSafeInteger(value) || value < 0) {
        throw new TypeError("El mapa agregado " + field + " contiene una métrica no válida.");
      }
      const next = (totals.get(key) ?? 0) + value;
      if (!Number.isSafeInteger(next)) throw new RangeError("La métrica agregada " + field + " supera el límite seguro.");
      totals.set(key, next);
    }
  }
  return Object.freeze(Object.fromEntries(
    [...totals.entries()].sort(([left], [right]) => left.localeCompare(right))
  ));
}

function countFitStatuses(entries, field) {
  const counts = Object.fromEntries(FIT_STATUSES.map(status => [status, 0]));
  for (const entry of entries) {
    const status = entry[field];
    if (!FIT_STATUSES.includes(status)) {
      throw new TypeError("El estado " + field + " no pertenece al catálogo de estados permitido.");
    }
    counts[status] += 1;
  }
  return Object.freeze(counts);
}

/**
 * Builds the only report permitted on stdout/GitHub Actions.
 * Per-source identifiers and metadata remain inside the private workspace.
 */
export function buildPrivacySafeAggregateSummary(result) {
  if (!isRecord(result) || !Array.isArray(result.audit) || result.audit.length === 0 ||
      !result.audit.every(isRecord)) {
    throw new TypeError("El resultado DATA-185 no contiene auditorías válidas para agregar.");
  }
  const entries = result.audit;
  const sum = field => {
    let total = 0;
    for (const entry of entries) {
      const value = entry[field];
      if (!Number.isSafeInteger(value) || value < 0) {
        throw new TypeError("La métrica " + field + " no es un entero no negativo.");
      }
      total += value;
      if (!Number.isSafeInteger(total)) throw new RangeError("La métrica " + field + " supera el límite seguro.");
    }
    return total;
  };

  return Object.freeze({
    schemaVersion: "1.0.0",
    reportType: "aggregate-only-no-source-rows",
    status: requiredString(result.status, "result.status", 64),
    sourceCount: entries.length,
    representedBaseLanguageCount: new Set(entries.map(entry => entry.baseLanguage)).size,
    representedTargetTagCount: new Set(entries.map(entry => entry.languageTag)).size,
    completeSourceCount: entries.filter(entry => entry.complete === true).length,
    sha256VerifiedSourceCount: entries.filter(entry => entry.sha256Verified === true).length,
    documentCount: sum("documentCount"),
    byteLength: sum("byteLength"),
    observedCodePoints: sum("observedCodePoints"),
    processedTextUnits: sum("processedTextUnits"),
    chunkCount: sum("chunkCount"),
    warningCount: sum("warningCount"),
    omissionCount: sum("omissionCount"),
    mixedScriptUnitCount: sum("mixedScriptUnitCount"),
    languageFitCounts: countFitStatuses(entries, "languageFit"),
    scriptFitCounts: countFitStatuses(entries, "scriptFit"),
    directionFitCounts: countFitStatuses(entries, "directionFit"),
    unexpectedScriptChunkCounts: aggregateMetricMaps(entries, "unexpectedScriptChunkCounts"),
    observedDirectionChunkCounts: aggregateMetricMaps(entries, "observedDirectionChunkCounts"),
    mixedScriptPairUnitCounts: aggregateMetricMaps(entries, "mixedScriptPairUnitCounts"),
    scriptCounts: aggregateMetricMaps(entries, "scriptCounts"),
    warningLayerCounts: aggregateMetricMaps(entries, "warningLayerCounts")
  });
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArguments(argv);
  if (args.help) {
    process.stdout.write(
      "DATA-185 — adquisición PD/CC0 revisada para desarrollo interno de componentes.\\n" +
      "npm --prefix 2 run acquire:authorized-development-corpus -- --sources all [--workspace PATH]\\n" +
      "npm --prefix 2 run audit:authorized-development-corpus -- --workspace PATH [--export-review-queue]\\n" +
      "La exportación genera .source-fit-review-queue.json dentro del workspace privado; nunca se publica por stdout.\\n" +
      "El workspace contiene textos fuente privados ignorados por Git; no es DATA-163 test-only.\\n"
    );
    return 0;
  }
  const result = args.auditOnly
    ? await auditAuthorizedDevelopmentCorpus({ workspace: args.workspace })
    : await acquireAuthorizedDevelopmentCorpus({ sourceIds: args.sourceIds, workspace: args.workspace });
  if (args.exportReviewQueue) {
    await exportPrivateSourceFitReviewQueue(result, { workspace: args.workspace });
  }
  const publicSummary = buildPrivacySafeAggregateSummary(result);
  process.stdout.write(JSON.stringify(publicSummary, null, 2) + "\n");
  return 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; }).catch(error => {
    process.stderr.write((error instanceof Error ? error.message : "Error desconocido.") + "\n");
    process.exitCode = 1;
  });
}
