#!/usr/bin/env node
/**
 * DATA-196: single-source Project Gutenberg intake for Danish.
 * Private text staging, source-specific rights gate, byte hashes, Unicode preparation,
 * observer diagnostics and hashed-only orthographic profile training.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { observeNarrativeSourceSurface } from "../dist/index.js";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import {
  DATA194_PROFILE_RELATIVE_PATH,
  auditAuthorizedDevelopmentProfile,
  trainAuthorizedDevelopmentProfile
} from "./train-authorized-development-profile.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DATA196_SOURCE_ID = "DATA196-DA-VED-VEJEN-13175";
export const DATA196_CORPUS_ID = "AREA2-DATA196-PG-DANISH-DEVELOPMENT-CORPUS";
export const DATA196_POLICY_ID = "OWNER-AUTHORIZED-PG-13175-DATA30-2026-12-05";
export const DATA196_REVIEW_REFERENCE = "DATA196-PG13175-BR-LIFETIME-70-2026-12-05";
export const DATA196_DOWNLOAD_URL = "https://gutenberg.pglaf.org/cache/epub/13175/pg13175.txt";
export const DATA196_LANDING_PAGE = "https://www.gutenberg.org/ebooks/13175";
export const DATA196_LICENSE_URL = "https://www.gutenberg.org/policy/license";
export const DEFAULT_DATA196_WORKSPACE = resolve(HERE, "../.private-pg-danish-corpus");
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_CHUNK_CODEPOINTS = 250_000;
const MIN_CODEPOINTS = 20_000;
const START = "*** START OF THE PROJECT GUTENBERG EBOOK VED VEJEN ***";
const END = "*** END OF THE PROJECT GUTENBERG EBOOK VED VEJEN ***";

function sha(bytes) { return createHash("sha256").update(bytes).digest("hex"); }
function within(root, candidate) {
  const p = relative(resolve(root), resolve(candidate));
  return p === "" || (p !== ".." && !p.startsWith(".." + sep) && !isAbsolute(p));
}
function safePath(value) {
  if (typeof value !== "string" || !value || value.startsWith("/") ||
      value.includes("\\") || value.includes(":") ||
      value.split("/").some(part => !part || part === "." || part === "..")) {
    throw new Error("Ruta privada no válida.");
  }
  return value;
}
function decodeUtf8(bytes, label) {
  let value;
  try { value = new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { throw new Error(label + " no contiene UTF-8 válido."); }
  if (value.startsWith("\uFEFF")) throw new Error(label + " contiene BOM UTF-8.");
  return value;
}
export function parseProjectGutenberg13175(raw) {
  if (typeof raw !== "string" || !raw) throw new TypeError("La fuente bruta debe ser texto.");
  const a = raw.indexOf(START);
  const b = raw.indexOf(END);
  if (a < 0 || b <= a) throw new Error("Faltan los marcadores íntegros del eBook 13175.");
  const header = raw.slice(0, a);
  const checks = [
    [/^\s*Title:\s*Ved Vejen\s*$/imu, "título"],
    [/^\s*Author:\s*Herman Bang\s*$/imu, "autor"],
    [/^\s*Language:\s*Danish\s*$/imu, "idioma"],
    [/^\s*Release date:\s*August 13, 2004\s*\[eBook #13175\]\s*$/imu, "identificador/release"],
    [/^\s*Most recently updated:\s*October 28, 2024\s*$/imu, "fecha de actualización"],
    [/^\s*Credits:\s*Produced by Steen and Heidi Christensen and Distributed Proofreaders Europe\s*$/imu, "créditos"]
  ];
  for (const [pattern, name] of checks) {
    if (!pattern.test(header)) throw new Error("Encabezado no autorizado: no coincide " + name + ".");
  }
  if (!/Project Gutenberg License/iu.test(raw) || !/START:\s*FULL LICENSE/iu.test(raw)) {
    throw new Error("No se conserva el aviso/licencia completos de Project Gutenberg.");
  }
  const text = raw.slice(a + START.length, b)
    .replace(/^\r?\n+/u, "")
    .replace(/\r\n?/gu, "\n")
    .normalize("NFC")
    .replace(/\n+$/u, "") + "\n";
  const codePoints = Array.from(text).length;
  if (codePoints < MIN_CODEPOINTS) throw new Error("El texto resulta demasiado corto/incompleto.");
  return Object.freeze({
    text,
    codePoints,
    headerSha256: sha(Buffer.from(header, "utf8"))
  });
}
async function readBounded(response) {
  if (!response.ok) throw new Error("Mirror HTTP " + response.status + ".");
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_BYTES) {
    await response.body?.cancel();
    throw new Error("El archivo supera el límite de bytes.");
  }
  if (!response.body?.getReader) {
    const bytes = Buffer.from(await response.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_BYTES) throw new Error("Descarga vacía o demasiado grande.");
    return bytes;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      const piece = Buffer.from(item.value);
      total += piece.length;
      if (total > MAX_BYTES) {
        await reader.cancel("DATA-196 size limit");
        throw new Error("Descarga cancelada por exceder el límite.");
      }
      chunks.push(piece);
    }
  } finally { reader.releaseLock?.(); }
  if (!total) throw new Error("El mirror devolvió cero bytes.");
  return Buffer.concat(chunks, total);
}
async function fetchSource() {
  const requested = new URL(DATA196_DOWNLOAD_URL);
  const response = await fetch(requested, {
    headers: {
      accept: "text/plain",
      "user-agent": "MotorLiterario-DATA196-private-acquisition/1.0 (+https://github.com/jmpixelapp-jpg/desarrollo)"
    },
    redirect: "follow",
    signal: AbortSignal.timeout(45_000)
  });
  const final = new URL(response.url || requested.href);
  if (final.protocol !== "https:" || final.hostname !== "gutenberg.pglaf.org" ||
      final.pathname !== requested.pathname || final.search || final.hash) {
    await response.body?.cancel();
    throw new Error("Redirección fuera del mirror/ruta oficial fijados.");
  }
  const bytes = await readBounded(response);
  const raw = decodeUtf8(bytes, "El archivo Project Gutenberg");
  const prepared = parseProjectGutenberg13175(raw);
  return {
    bytes, raw, text: prepared.text,
    rawSha256: sha(bytes),
    preparedSha256: sha(Buffer.from(prepared.text, "utf8")),
    rawBytes: bytes.length,
    preparedBytes: Buffer.byteLength(prepared.text, "utf8"),
    headerSha256: prepared.headerSha256,
    sourceUrl: final.href
  };
}
function chunksByGrapheme(text) {
  if (typeof Intl.Segmenter !== "function") throw new Error("Intl.Segmenter no está disponible.");
  const segmenter = new Intl.Segmenter("und", { granularity: "grapheme" });
  const out = [];
  let start = 0, count = 0;
  for (const item of segmenter.segment(text)) {
    const n = Array.from(item.segment).length;
    if (n > MAX_CHUNK_CODEPOINTS) throw new Error("Grafema superior al tamaño máximo.");
    if (count && count + n > MAX_CHUNK_CODEPOINTS) {
      out.push(text.slice(start, item.index)); start = item.index; count = 0;
    }
    count += n;
  }
  if (start < text.length || !out.length) out.push(text.slice(start));
  return out;
}
function combineStatus(values) {
  for (const status of ["mismatch", "mixed", "partial", "unverifiable"]) {
    if (values.includes(status)) return status;
  }
  return "consistent";
}
function structureCounts(text) {
  const lines = text.split("\n");
  let punctuation = 0;
  for (const char of text) if (/\p{P}/u.test(char)) punctuation++;
  const wordParts = [...new Intl.Segmenter("da", { granularity: "word" }).segment(text)];
  const sentenceParts = [...new Intl.Segmenter("da", { granularity: "sentence" }).segment(text)];
  return {
    paragraphCount: text.split(/\n[ \t]*\n+/u).filter(x => x.trim()).length,
    lineCount: lines.length,
    dialogueLikeLineCount: lines.filter(x => /^\s*(?:[-–—―]{1,2}|[„“”"'])\s*\S/u.test(x)).length,
    punctuationMarkCount: punctuation,
    wordSegmentCount: wordParts.filter(x => x.isWordLike).length,
    sentenceSegmentCount: sentenceParts.length
  };
}
async function observe(text) {
  const pieces = chunksByGrapheme(text);
  const lang = [], script = [], direction = [];
  const scriptCounts = Object.create(null), warningLayers = Object.create(null);
  const unexpectedScripts = Object.create(null);
  let complete = true, warnings = 0, omissions = 0, units = 0, codePoints = 0;
  for (let i = 0; i < pieces.length; i++) {
    const result = observeNarrativeSourceSurface({
      projectId: "area2-data196-project-gutenberg-danish",
      documentId: DATA196_SOURCE_ID + ":chunk-" + (i + 1),
      revision: 0, language: "da", text: pieces[i], sourceFormat: "txt"
    }, { maxCodePoints: MAX_CHUNK_CODEPOINTS });
    if (result.status !== "complete") complete = false;
    lang.push(result.languageFit?.status ?? "unverifiable");
    script.push(result.languageFit?.scriptStatus ?? "unverifiable");
    direction.push(result.languageFit?.directionStatus ?? "unverifiable");
    warnings += result.warnings?.length ?? 0;
    omissions += result.omissions?.length ?? 0;
    units += result.processedTextUnits ?? 0;
    codePoints += result.counts?.codePoints ?? 0;
    for (const [k,v] of Object.entries(result.counts?.scripts ?? {})) scriptCounts[k] = (scriptCounts[k] ?? 0) + v;
    for (const [k,v] of Object.entries(result.warningLayerCounts ?? {})) warningLayers[k] = (warningLayers[k] ?? 0) + v;
    for (const scriptName of result.languageFit?.unexpectedScripts ?? []) {
      unexpectedScripts[scriptName] = (unexpectedScripts[scriptName] ?? 0) + 1;
    }
  }
  if (codePoints !== Array.from(text).length) throw new Error("La observación omitió puntos de código.");
  return Object.freeze({
    sourceId: DATA196_SOURCE_ID, baseLanguage: "da", languageTag: "da", sourceLocale: "da",
    documentCount: 1, byteLength: Buffer.byteLength(text, "utf8"),
    observedCodePoints: codePoints, processedTextUnits: units, chunkCount: pieces.length,
    complete, languageFit: combineStatus(lang), scriptFit: combineStatus(script),
    directionFit: combineStatus(direction), warningCount: warnings, omissionCount: omissions,
    scriptCounts, warningLayerCounts: warningLayers, unexpectedScripts, sha256Verified: true,
    structure: structureCounts(text)
  });
}
async function assertDaTarget() {
  const targets = await loadArea2SourceCorpusTargetCatalog();
  if (!targets.targets.some(x => x.baseLanguage === "da" && x.languageTag === "da")) {
    throw new Error("El tag base da no figura en el registro exacto de objetivos 30/97.");
  }
}
async function createWorkspace(path) {
  const absolute = resolve(path);
  await mkdir(absolute, { recursive: true, mode: 0o700 });
  const stat = await lstat(absolute, { bigint: true });
  if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error("Workspace debe ser un directorio real.");
  const root = await realpath(absolute);
  if ((await readdir(root)).length) throw new Error("Workspace ocupado; no se sobrescribió ningún dato.");
  return root;
}
async function readPrivate(root, relativePath, limit, label) {
  const abs = resolve(root, safePath(relativePath));
  if (!within(root, abs)) throw new Error(label + " sale del workspace.");
  const stat = await lstat(abs, { bigint: true });
  if (stat.isSymbolicLink() || !stat.isFile() || stat.size <= 0n || stat.size > BigInt(limit)) {
    throw new Error(label + " no es archivo regular válido.");
  }
  const real = await realpath(abs);
  if (!within(root, real)) throw new Error(label + " resuelve fuera del workspace.");
  const bytes = await readFile(real);
  return { bytes, byteLength: bytes.length };
}
function manifestFor(f) {
  return {
    schemaVersion: "1.0.0",
    corpusId: DATA196_CORPUS_ID,
    purpose: "internal-component-development",
    policyId: DATA196_POLICY_ID,
    authorizationDocument: "docs/DATA_159_EXTERNAL_LINGUISTIC_MATERIALS_DEVELOPMENT_AUTHORIZATION.md",
    sourceId: DATA196_SOURCE_ID,
    rightsScope: "single-source-private-development-and-training",
    usage: {
      development: true, extractorDevelopment: true, unicodeAndScriptObservation: true,
      segmentationDevelopment: true, componentQualityAssessment: true, training: true,
      runtime: false, product: false, gold: false, redistribution: false
    },
    resource: {
      documentId: DATA196_SOURCE_ID,
      sourceWorkId: "HERMAN-BANG-VED-VEJEN-1886",
      title: "Ved Vejen", author: "Herman Bang",
      authorBirthYear: 1857, authorDeathYear: 1912,
      sourceProvider: "Project Gutenberg",
      sourceProviderCredits: "Produced by Steen and Heidi Christensen and Distributed Proofreaders Europe",
      baseLanguage: "da", languageTag: "da", originalLanguageTag: "da", sourceLocale: "da",
      family: "literary-corpus", publicationYear: 1886, sourceEditionYear: 1886,
      sourceQuality: "Project Gutenberg electronic transcription; not verified against a specific print edition",
      sourceQualityNote: "The underlying work is dated 1886. Project Gutenberg warns that its eBooks may derive from several print editions and may not match any particular paper edition. Use only for private development and orthographic-profile training; never treat as an exact-edition transcription, original project writing, native-validated sample or gold.",
      rights: {
        status: "reviewed-for-development-scope",
        workBasis: "public-domain-brazil-author-term",
        editionBasis: "public-domain-underlying-work-not-exact-print-edition",
        transcriptionBasis: "PROJECT-GUTENBERG-LICENSE-EBOOK-13175",
        jurisdictionCode: "BR",
        reviewerReference: DATA196_REVIEW_REFERENCE,
        reviewedAt: "2026-12-05T00:00:00.000Z",
        legalBasis: "Project Gutenberg identifies Herman Bang (1857-1912) and the 1886 work. Under Lei 9.610/1998 art. 41, the economic-rights term is life plus 70 years counted from 1 January after death; on the catalogued 1912 death year, the term ended 31 December 1982 and the underlying work entered the Brazilian public domain on 1 January 1983. Project Gutenberg marks the eBook public domain in the USA and directs non-US users to check local law. This is a documented project assessment, not legal advice. No exact printed source edition is claimed.",
        legalEvidenceUrl: "https://www.planalto.gov.br/ccivil_03/leis/l9610.htm",
        workEvidenceUrl: DATA196_LANDING_PAGE,
        transcriptionEvidenceUrl: DATA196_LICENSE_URL,
        contributorCredit: "Steen and Heidi Christensen; Distributed Proofreaders Europe",
        restrictionNote: "Private workspace only; no source-text redistribution or Project Gutenberg trademark endorsement."
      },
      authorship: {
        status: "historical-author-and-work-identity-reviewed",
        author: "Herman Bang", evidenceUrl: DATA196_LANDING_PAGE
      },
      license: {
        datasetRendition: "PROJECT-GUTENBERG-EBOOK-13175",
        ebookId: 13175, licenseUrl: DATA196_LICENSE_URL,
        landingPage: DATA196_LANDING_PAGE,
        attributionRetainedInMetadata: true,
        credits: "Steen and Heidi Christensen; Distributed Proofreaders Europe",
        usage: "private internal development and hashed orthographic profile only"
      },
      retrieval: {
        relativePath: "prepared-da.txt",
        byteLength: f.preparedBytes,
        sha256: f.preparedSha256,
        retrievedAt: new Date().toISOString()
      },
      acquisitionTrace: {
        adapter: "DATA196-official-Project-Gutenberg-mirror",
        sourceUrl: f.sourceUrl, landingPage: DATA196_LANDING_PAGE,
        licenseUrl: DATA196_LICENSE_URL,
        mirrorListUrl: "https://www.gutenberg.org/MIRRORS.ALL",
        ebookId: 13175, releasedOn: "2004-08-13", updatedOn: "2024-10-28",
        sourceFile: { relativePath: "raw-source.txt", byteLength: f.rawBytes, sha256: f.rawSha256 },
        sourceHeaderSha256: f.headerSha256,
        preparation: [
          "raw-source.txt remains byte-for-byte unchanged",
          "extract only between exact eBook start/end markers",
          "convert CRLF/CR line endings to LF",
          "normalize Unicode to NFC",
          "preserve source spelling, punctuation, paragraphs, and line wrapping",
          "do not translate, modernize, join line-wrap hyphens, or rewrite dialogue"
        ],
        coverageLevel: "base-language-only-no-regional-variant-inference",
        dataRole: "external-private-development-training-not-project-originals"
      }
    }
  };
}
async function writeWorkspace(path, f) {
  const root = await createWorkspace(path);
  try {
    const item = resolve(root, DATA196_SOURCE_ID);
    await mkdir(item, { mode: 0o700 });
    await writeFile(resolve(item, "raw-source.txt"), f.bytes, { flag: "wx", mode: 0o600 });
    await writeFile(resolve(item, "prepared-da.txt"), Buffer.from(f.text, "utf8"), { flag: "wx", mode: 0o600 });
    await writeFile(resolve(item, "manifest.json"), JSON.stringify(manifestFor(f), null, 2) + "\n",
      { flag: "wx", mode: 0o600 });
    return root;
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}
async function auditSource(root) {
  const item = resolve(root, DATA196_SOURCE_ID);
  const info = await lstat(item, { bigint: true });
  if (info.isSymbolicLink() || !info.isDirectory()) throw new Error("Falta la carpeta privada DATA-196.");
  const mf = await readPrivate(item, "manifest.json", 2 * 1024 * 1024, "manifest");
  const manifest = JSON.parse(decodeUtf8(mf.bytes, "manifest"));
  const r = manifest.resource;
  if (manifest.schemaVersion !== "1.0.0" || manifest.corpusId !== DATA196_CORPUS_ID ||
      manifest.policyId !== DATA196_POLICY_ID || manifest.sourceId !== DATA196_SOURCE_ID ||
      manifest.purpose !== "internal-component-development" ||
      manifest.usage?.development !== true || manifest.usage?.training !== true ||
      manifest.usage?.runtime !== false || manifest.usage?.product !== false ||
      manifest.usage?.gold !== false || manifest.usage?.redistribution !== false ||
      r?.documentId !== DATA196_SOURCE_ID || r?.sourceWorkId !== "HERMAN-BANG-VED-VEJEN-1886" ||
      r?.baseLanguage !== "da" || r?.languageTag !== "da" ||
      r?.rights?.reviewerReference !== DATA196_REVIEW_REFERENCE ||
      r?.license?.ebookId !== 13175 ||
      r?.license?.datasetRendition !== "PROJECT-GUTENBERG-EBOOK-13175") {
    throw new Error("Identidad, licencia o política del manifiesto no coincide con DATA-196.");
  }
  const rawFile = await readPrivate(item, "raw-source.txt", MAX_BYTES, "texto bruto");
  if (rawFile.byteLength !== r.acquisitionTrace?.sourceFile?.byteLength ||
      sha(rawFile.bytes) !== r.acquisitionTrace?.sourceFile?.sha256) {
    throw new Error("La integridad del archivo bruto no coincide.");
  }
  const raw = decodeUtf8(rawFile.bytes, "texto bruto");
  const parsed = parseProjectGutenberg13175(raw);
  const preparedFile = await readPrivate(item, "prepared-da.txt", MAX_BYTES, "texto preparado");
  const preparedHash = sha(preparedFile.bytes);
  if (preparedFile.byteLength !== r.retrieval?.byteLength || preparedHash !== r.retrieval?.sha256) {
    throw new Error("La integridad del texto preparado no coincide.");
  }
  const prepared = decodeUtf8(preparedFile.bytes, "texto preparado");
  if (prepared !== parsed.text || preparedHash !== sha(Buffer.from(parsed.text, "utf8"))) {
    throw new Error("El preparado no se reproduce desde el archivo bruto.");
  }
  if (!r.rights?.legalBasis?.includes("Lei 9.610/1998 art. 41") ||
      !r.license?.attributionRetainedInMetadata) throw new Error("Falta evidencia de derechos o atribución.");
  return {
    manifest,
    summary: await observe(prepared),
    rawSha256: sha(rawFile.bytes),
    preparedSha256: preparedHash
  };
}
async function acquire({ workspace = DEFAULT_DATA196_WORKSPACE } = {}) {
  await assertDaTarget();
  const f = await fetchSource();
  const root = await writeWorkspace(workspace, f);
  try {
    const audited = await auditSource(root);
    const eligible = audited.summary.complete &&
      audited.summary.omissionCount === 0 &&
      audited.summary.languageFit === "consistent" &&
      audited.summary.scriptFit === "consistent" &&
      audited.summary.directionFit === "consistent";
    let training = { status: "not-trained", reason: "source-diagnostics-not-eligible" };
    if (eligible) {
      const made = await trainAuthorizedDevelopmentProfile({ workspace: root, summaries: [audited.summary] });
      const checked = await auditAuthorizedDevelopmentProfile({
        workspace: root, summaries: [audited.summary],
        expectedSha256: made.profileSha256, profileRelativePath: made.relativePath
      });
      training = {
        status: made.status, relativePath: made.relativePath,
        profileSha256: made.profileSha256, trainedSourceCount: made.trainedSourceCount,
        trainedLanguageCount: made.trainedLanguageCount, totalCodePoints: made.totalCodePoints,
        auditStatus: checked.status
      };
    }
    const index = {
      schemaVersion: "1.0.0", corpusId: DATA196_CORPUS_ID, policyId: DATA196_POLICY_ID,
      purpose: "internal-component-development", createdAt: new Date().toISOString(),
      sourceCount: 1, representedBaseLanguageCount: 1, representedBaseLanguageTags: ["da"],
      targetVariantCount: 97, representedProjectTargetTagCount: 1,
      coverageLevel: "external-development-base-tag-only-no-regional-variant-inference",
      projectOriginalCorpusCredit: 0, productGoldCredit: 0,
      source: {
        sourceId: DATA196_SOURCE_ID, baseLanguage: "da", languageTag: "da",
        rawSha256: audited.rawSha256, preparedSha256: audited.preparedSha256
      },
      audit: audited.summary, training
    };
    await writeFile(resolve(root, "index.json"), JSON.stringify(index, null, 2) + "\n",
      { flag: "wx", mode: 0o600 });
    return { status: "acquired-and-audited", workspace: root, sourceCount: 1,
      baseLanguageCount: 1, targetTagCount: 1, training, audit: audited.summary };
  } catch (error) {
    try { await rm(root, { recursive: true, force: true }); }
    catch (cleanup) { throw new AggregateError([error, cleanup], "Error y limpieza incompleta del workspace DATA-196."); }
    throw error;
  }
}
export async function auditProjectGutenbergDanish({ workspace = DEFAULT_DATA196_WORKSPACE } = {}) {
  await assertDaTarget();
  const root = resolve(workspace);
  const stat = await lstat(root, { bigint: true });
  if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error("Workspace DATA-196 inexistente o inseguro.");
  const actual = await realpath(root);
  const audited = await auditSource(actual);
  const ix = await readPrivate(actual, "index.json", 2 * 1024 * 1024, "índice");
  const index = JSON.parse(decodeUtf8(ix.bytes, "índice"));
  if (index.corpusId !== DATA196_CORPUS_ID || index.policyId !== DATA196_POLICY_ID ||
      index.sourceCount !== 1 || index.source?.sourceId !== DATA196_SOURCE_ID ||
      index.source?.rawSha256 !== audited.rawSha256 ||
      index.source?.preparedSha256 !== audited.preparedSha256) {
    throw new Error("Índice no concilia con los dos recursos verificados.");
  }
  let trainingAudit = null;
  if (index.training?.status === "trained-private-profile") {
    trainingAudit = await auditAuthorizedDevelopmentProfile({
      workspace: actual, summaries: [audited.summary],
      expectedSha256: index.training.profileSha256,
      profileRelativePath: index.training.relativePath ?? DATA194_PROFILE_RELATIVE_PATH
    });
  }
  return { status: "audit-passed", sourceCount: 1, baseLanguageCount: 1,
    targetTagCount: 1, trainingAudit, audit: audited.summary };
}
function aggregate(result) {
  const s = result.audit;
  return {
    status: result.status, sourceCount: result.sourceCount,
    baseLanguageCount: result.baseLanguageCount, targetTagCount: result.targetTagCount,
    training: result.training ?? result.trainingAudit,
    audit: {
      baseLanguage: s.baseLanguage, languageTag: s.languageTag, byteLength: s.byteLength,
      observedCodePoints: s.observedCodePoints, processedTextUnits: s.processedTextUnits,
      chunkCount: s.chunkCount, complete: s.complete, languageFit: s.languageFit,
      scriptFit: s.scriptFit, directionFit: s.directionFit, warningCount: s.warningCount,
      warningLayerCounts: s.warningLayerCounts, unexpectedScripts: s.unexpectedScripts,
      scriptCounts: s.scriptCounts, omissionCount: s.omissionCount,
      structure: s.structure, sha256Verified: s.sha256Verified
    }
  };
}
async function main() {
  const args = process.argv.slice(2);
  const workspaceArg = args.find(x => x.startsWith("--workspace="));
  const workspace = workspaceArg ? resolve(workspaceArg.slice("--workspace=".length)) : DEFAULT_DATA196_WORKSPACE;
  const result = args.includes("--audit-only") ? await auditProjectGutenbergDanish({ workspace }) : await acquire({ workspace });
  process.stdout.write(JSON.stringify(aggregate(result), null, 2) + "\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => {
    process.stderr.write("DATA-196 ERROR: " + String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
