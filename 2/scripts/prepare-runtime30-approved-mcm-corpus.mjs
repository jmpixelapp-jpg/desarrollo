#!/usr/bin/env node
import { createHash } from "node:crypto";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const AREA2 = resolve(HERE, "..");
const ROOT = resolve(AREA2, "..");
export const ALLOWLIST_PATH = resolve(ROOT, "1/data/external-corpus/authorized-literature-sources-v1.json");
export const TARGETS_PATH = resolve(AREA2, "data/source-corpus-intake/target-registry.json");
export const DEFAULT_OUTPUT = resolve(AREA2, ".private-training-corpus/runtime30-approved-mcm/v1");
export const MCM_REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
export const MCM_COMMIT = "9b46e42725b2a7409d057eed93498682a3801099";
export const MCM_TREE_SHA = "6247b3fae4607aeadf2a13d43e0cd4e90c230ba4";
export const EXPECTED_MCM_COUNT = 102;
const REGISTRY_ID = "RUNTIME-30-LITERATURE-TRAINING-2026-12-05";
const POLICY_ID = "OWNER-CC0-PD-TRAINING-2026-12-05";
const BLOCKED = ["CC-BY-2.0", "CC-BY-2.0-FR", "CC-BY-3.0", "CC-BY-4.0", "CC-BY-SA", "CC-BY-NC", "CC-BY-ND", "PROBLEM", "unknown", "unverified"];
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MAX_TOTAL_BYTES = 32 * 1024 * 1024;
const MIN_CODE_POINTS = 1000;
const MAX_WORKERS = 4;
const USER_AGENT = "DATA-242-RUNTIME30-Approved-MCM-Bridge/1.0";

function fail(message, code = "DATA242_VALIDATION_FAILED") {
  throw Object.assign(new Error(message), { code });
}
function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}
export function gitBlobSha1(input) {
  const bytes = Buffer.isBuffer(input) ? input : Buffer.from(input);
  return createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
}
function countCodePoints(value) {
  return Array.from(value).length;
}
function parseScalar(value) {
  const v = value.trim();
  if (v.length >= 2 && v[0] === '"' && v.at(-1) === '"') {
    try { return JSON.parse(v); } catch { return v.slice(1, -1).replace(/\\"/gu, '"'); }
  }
  if (v.length >= 2 && v[0] === "'" && v.at(-1) === "'") return v.slice(1, -1).replace(/''/gu, "'");
  return v;
}
export function parseMcmFrontmatter(markdown) {
  if (typeof markdown !== "string") throw new TypeError("Markdown debe ser texto.");
  const text = markdown.replace(/^\uFEFF/u, "");
  const match = /^---\n([\s\S]*?)\n---(?:\n|$)/u.exec(text);
  if (!match) fail("Frontmatter MCM ausente.", "DATA242_FRONTMATTER_MISSING");
  const fields = Object.create(null);
  for (const line of match[1].split("\n")) {
    if (!line || /^\s/u.test(line) || line.startsWith("#")) continue;
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const key = line.slice(0, colon).trim();
    if (!/^[A-Za-z][A-Za-z0-9_-]*$/u.test(key)) continue;
    if (Object.hasOwn(fields, key)) fail("Campo YAML duplicado: " + key, "DATA242_FRONTMATTER_DUPLICATE");
    fields[key] = parseScalar(line.slice(colon + 1));
  }
  return { fields, body: text.slice(match[0].length) };
}
export function prepareMcmMarkdown(markdown) {
  const parsed = parseMcmFrontmatter(markdown);
  const text = parsed.body
    .replace(/<!--[\s\S]*?-->/gu, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/gu, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/gu, "$1")
    .replace(/<script\b[\s\S]*?<\/script>/giu, " ")
    .replace(/<style\b[\s\S]*?<\/style>/giu, " ")
    .replace(/<[^>]+>/gu, " ")
    .replace(/^#{1,6}\s*/gmu, "")
    .replace(/^\s*[-*_]{3,}\s*$/gmu, " ")
    .replace(/(?:\*\*|__|[*_])/gu, "")
    .replace(/\x60{1,3}/gu, "")
    .replace(/[ \t]+\n/gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .normalize("NFC")
    .trim();
  return { fields: parsed.fields, text };
}
function validateTargetRegistry(value) {
  if (!isObject(value) || value.registryId !== "AREA2-OWN-SOURCE-CORPUS-TARGETS-30-97" ||
      value.requiredLanguageCount !== 30 || value.requiredVariantCount !== 97 ||
      !Array.isArray(value.languages) || value.languages.length !== 30) {
    fail("Registro de alcance 30/97 inválido.", "DATA242_TARGET_REGISTRY_INVALID");
  }
  const bases = new Map();
  const tags = new Set();
  for (const row of value.languages) {
    if (!isObject(row) || typeof row.baseLanguage !== "string" || bases.has(row.baseLanguage) ||
        !Array.isArray(row.targetVariantTags) || row.targetVariantTags.length === 0) {
      fail("Entrada de idioma inválida o duplicada.", "DATA242_TARGET_REGISTRY_INVALID");
    }
    for (const tag of row.targetVariantTags) {
      if (typeof tag !== "string" || !tag.trim() || tags.has(tag)) fail("Tag duplicado o vacío.", "DATA242_TARGET_REGISTRY_INVALID");
      tags.add(tag);
    }
    bases.set(row.baseLanguage, row.targetVariantTags);
  }
  if (tags.size !== 97) fail("El registro no declara 97 tags.", "DATA242_TARGET_REGISTRY_INVALID");
  return { bases, tags };
}
export function selectArea1McmAllowlist(registry, targetRegistry, options = {}) {
  if (!isObject(registry) || registry.schemaVersion !== "1.0.0" ||
      registry.registryId !== REGISTRY_ID || registry.policyId !== POLICY_ID ||
      registry.neuralTrainingPolicyId !== "OWNER-RUNTIME30-NEURAL-TRAINING-2026-12-06" ||
      registry.neuralTrainingAllowed !== true || registry.neuralCheckpointCreationAllowed !== true ||
      registry.neuralCheckpointPublicArtifactsAllowed !== false ||
      registry.neuralCheckpointRepositoryCommitAllowed !== false || registry.requiredLanguageCount !== 30 ||
      !Array.isArray(registry.sources) || !Array.isArray(registry.deniedLicenses) ||
      BLOCKED.some(item => !registry.deniedLicenses.includes(item))) {
    fail("La allowlist vigente de RUNTIME-30 no supera el control de política.", "DATA242_AREA1_POLICY_INVALID");
  }
  const target = validateTargetRegistry(targetRegistry);
  const ids = new Set();
  const languageBases = new Set();
  for (const source of registry.sources) {
    if (!isObject(source) || typeof source.sourceId !== "string" || !source.sourceId ||
        ids.has(source.sourceId) || !target.bases.has(source.languageBase)) {
      fail("La allowlist contiene un ID repetido o un idioma inválido.", "DATA242_AREA1_ALLOWLIST_INVALID");
    }
    ids.add(source.sourceId);
    languageBases.add(source.languageBase);
  }
  if (languageBases.size !== 30) fail("La allowlist ya no cubre los 30 idiomas base.", "DATA242_AREA1_ALLOWLIST_INVALID");
  const mcm = registry.sources.filter(source =>
    source.sourceRepo === MCM_REPOSITORY && source.sourceType === "cc0-repository-file"
  );
  if (options.strictCounts !== false && mcm.length !== EXPECTED_MCM_COUNT) {
    fail("Cambió el número de obras MCM admitidas (" + mcm.length + "); requiere revisión.", "DATA242_MCM_ALLOWLIST_COUNT_CHANGED");
  }
  const paths = new Set();
  for (const source of mcm) {
    if (source.sourceCommit !== MCM_COMMIT || typeof source.path !== "string" ||
        !/^books\/.+\.md$/u.test(source.path) ||
        source.workLicense !== "Public domain in the United States" ||
        source.collectionLicense !== "CC0-1.0" || source.publicDomainVerified !== true ||
        typeof source.locale !== "string" || source.locale.split("-")[0] !== source.languageBase ||
        !target.bases.has(source.languageBase) || paths.has(source.path)) {
      fail("Libro MCM fuera de la allowlist/pin/licencia aprobados: " + String(source.sourceId), "DATA242_MCM_SOURCE_NOT_APPROVED");
    }
    paths.add(source.path);
  }
  return { registryId: registry.registryId, policyId: registry.policyId, target, sources: mcm };
}
function rawUrl(path) {
  return "https://raw.githubusercontent.com/" + MCM_REPOSITORY + "/" + MCM_COMMIT + "/" +
    path.split("/").map(encodeURIComponent).join("/");
}
function validateRawUrl(value) {
  let url;
  try { url = new URL(value); } catch { fail("URL fuente inválida.", "DATA242_SOURCE_URL_INVALID"); }
  if (url.protocol !== "https:" || url.hostname !== "raw.githubusercontent.com" || url.search || url.hash ||
      !url.pathname.startsWith("/" + MCM_REPOSITORY + "/" + MCM_COMMIT + "/")) {
    fail("URL fuera del host y pin MCM autorizados.", "DATA242_SOURCE_URL_INVALID");
  }
}
async function fetchBytes(url, options = {}) {
  validateRawUrl(url);
  const fetchImpl = options.fetchImpl ?? fetch;
  const retries = options.retries ?? 2;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    let response;
    try {
      response = await fetchImpl(url, {
        method: "GET", redirect: "error",
        headers: { accept: "*/*", "user-agent": USER_AGENT },
        signal: AbortSignal.timeout(options.timeoutMs ?? 30000)
      });
    } catch (error) {
      if (attempt < retries) { await new Promise(r => setTimeout(r, 250 * (attempt + 1))); continue; }
      fail("Fallo de red MCM (" + String(error?.name ?? "network") + ").", "DATA242_SOURCE_NETWORK_FAILED");
    }
    if (!response.ok) {
      if ((response.status === 429 || response.status >= 500) && attempt < retries) {
        await new Promise(r => setTimeout(r, 250 * (attempt + 1)));
        continue;
      }
      fail("HTTP " + response.status + " al adquirir MCM.", "DATA242_SOURCE_HTTP_FAILED");
    }
    validateRawUrl(response.url || url);
    return Buffer.from(await response.arrayBuffer());
  }
  fail("Se agotaron los reintentos MCM.", "DATA242_SOURCE_NETWORK_FAILED");
}
async function mapLimit(items, concurrency, callback) {
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > MAX_WORKERS) throw new RangeError("Concurrencia fuera del límite 1..4.");
  const result = new Array(items.length);
  let next = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      result[i] = await callback(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return result;
}
function decodeUtf8(bytes, label) {
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); }
  catch { fail(label + " no es UTF-8 válido.", "DATA242_SOURCE_ENCODING_INVALID"); }
}
function validateTree(tree) {
  if (!isObject(tree) || tree.sha !== MCM_TREE_SHA || tree.truncated === true || !Array.isArray(tree.tree)) {
    fail("Git tree no coincide con el árbol fijado o viene truncado.", "DATA242_SOURCE_TREE_INVALID");
  }
  const files = new Map();
  for (const item of tree.tree) {
    if (item?.type !== "blob") continue;
    if (files.has(item.path)) fail("Ruta Git duplicada.", "DATA242_SOURCE_TREE_INVALID");
    files.set(item.path, item);
  }
  return files;
}
function validateRights(readme, contentLicense, codeLicense) {
  if (!/public domain/iu.test(readme) ||
      !/public domain in the United States/iu.test(contentLicense) ||
      !/CC0 1\.0 Universal Public Domain Dedication/iu.test(contentLicense) ||
      !/CC0 1\.0 Universal/iu.test(contentLicense) ||
      !/MIT License/iu.test(codeLicense)) {
    fail("Los documentos de licencia MCM fijados cambiaron.", "DATA242_RIGHTS_PROOF_INVALID");
  }
}
export async function prepareRuntime30ApprovedMcmCorpus(options = {}, dependencies = {}) {
  const selected = selectArea1McmAllowlist(options.registry, options.targetRegistry, { strictCounts: dependencies.strictCounts !== false });
  const limit = options.limit;
  if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > selected.sources.length)) throw new RangeError("limit fuera del rango de fuentes MCM aprobadas.");
  const sources = limit ? selected.sources.slice(0, limit) : selected.sources;
  const fetchImpl = dependencies.fetchImpl ?? fetch;
  const apiFetch = async url => {
    const response = await fetchImpl(url, {
      method: "GET", redirect: "error",
      headers: { accept: "application/vnd.github+json", "user-agent": USER_AGENT },
      signal: AbortSignal.timeout(30000)
    });
    if (!response.ok) fail("GitHub API HTTP " + response.status + ".", "DATA242_GITHUB_API_FAILED");
    return Buffer.from(await response.arrayBuffer());
  };
  const commitUrl = "https://api.github.com/repos/" + MCM_REPOSITORY + "/git/commits/" + MCM_COMMIT;
  const treeUrl = "https://api.github.com/repos/" + MCM_REPOSITORY + "/git/trees/" + MCM_COMMIT + "?recursive=1";
  const commit = JSON.parse((await apiFetch(commitUrl)).toString("utf8"));
  if (commit.sha !== MCM_COMMIT || commit.tree?.sha !== MCM_TREE_SHA) fail("Commit/tree SHA no coincide con el pin MCM.", "DATA242_SOURCE_COMMIT_INVALID");
  const tree = JSON.parse((await apiFetch(treeUrl)).toString("utf8"));
  const treeFiles = validateTree(tree);
  const proofs = await Promise.all(["README.md", "LICENSE-CONTENT.md", "LICENSE-CODE.md"].map(path => fetchBytes(rawUrl(path), { fetchImpl })));
  validateRights(decodeUtf8(proofs[0], "README"), decodeUtf8(proofs[1], "LICENSE-CONTENT"), decodeUtf8(proofs[2], "LICENSE-CODE"));
  let acquiredBytes = 0;
  const records = await mapLimit(sources, options.concurrency ?? MAX_WORKERS, async source => {
    const entry = treeFiles.get(source.path);
    if (!entry || !/^[0-9a-f]{40}$/u.test(entry.sha ?? "") || !Number.isInteger(entry.size) ||
        entry.size < 1 || entry.size > MAX_FILE_BYTES) fail("Archivo MCM no aparece en Git tree o supera límites.", "DATA242_TREE_ENTRY_INVALID");
    const bytes = await fetchBytes(rawUrl(source.path), { fetchImpl, retries: options.retries ?? 2 });
    if (bytes.length !== entry.size || gitBlobSha1(bytes) !== entry.sha) fail("Git blob SHA-1/tamaño no coincide para fuente MCM.", "DATA242_BLOB_HASH_MISMATCH");
    acquiredBytes += bytes.length;
    if (acquiredBytes > MAX_TOTAL_BYTES) fail("Se superó el presupuesto total de descarga.", "DATA242_BYTE_BUDGET_EXCEEDED");
    const rawText = decodeUtf8(bytes, source.sourceId);
    const prepared = prepareMcmMarkdown(rawText);
    const f = prepared.fields;
    if (f.title !== source.title || f.author !== source.author || f.language !== source.locale ||
        f.license !== source.workLicense || typeof f.source_url !== "string" || !f.source_url.startsWith("https://")) {
      fail("Frontmatter del libro no coincide con la allowlist exacta.", "DATA242_FRONTMATTER_MISMATCH");
    }
    const points = countCodePoints(prepared.text);
    if (points < MIN_CODE_POINTS) fail("Texto preparado demasiado corto.", "DATA242_TEXT_TOO_SHORT");
    const targetTag = selected.target.tags.has(source.locale) ? source.locale : null;
    const paragraphs = prepared.text.split(/\n{2,}/u).filter(p => p.trim().length > 0);
    return Object.freeze({
      schemaVersion: "1.0.0", datasetId: "runtime30-approved-mcm",
      recordId: sha256(Buffer.from(source.sourceId + ":" + entry.sha, "utf8")),
      sourceId: source.sourceId, languageBase: source.languageBase,
      sourceLocale: source.locale, targetVariantTag: targetTag, exactTargetTagMatch: targetTag !== null,
      document: { title: f.title, author: f.author, year: f.year ?? null, sourceProvider: f.source ?? null, sourceUrl: f.source_url },
      source: {
        repository: MCM_REPOSITORY, commit: MCM_COMMIT, treeSha: MCM_TREE_SHA,
        path: source.path, gitBlobSha1: entry.sha, sizeBytes: bytes.length,
        sourceSha256: sha256(bytes), sourceUrl: rawUrl(source.path)
      },
      rights: {
        rightsBasis: "public-domain-in-united-states", workLicense: source.workLicense,
        collectionLicense: source.collectionLicense, jurisdiction: source.rightsJurisdiction ?? "United States",
        publicDomainVerifiedInArea1Allowlist: true, area1RegistryId: selected.registryId,
        area1PolicyId: selected.policyId, runtime30PrivateTrainingApproved: true,
        licenseEvidenceUrl: source.licenseProofUrl, sourceProofUrl: source.sourceProofUrl ?? null,
        attributionRetained: true,
        limitation: "No worldwide public-domain assertion; retain the jurisdiction recorded in the owner allowlist."
      },
      content: {
        sha256: sha256(Buffer.from(prepared.text, "utf8")), codePointCount: points,
        paragraphCount: paragraphs.length, normalization: "NFC",
        preparation: "frontmatter-excluded; Markdown links and formatting stripped conservatively"
      },
      text: prepared.text
    });
  });
  const byBase = {}, byTag = {}, bySourceLocale = {}, seen = new Set();
  let codePoints = 0, paragraphCount = 0;
  for (const record of records) {
    if (seen.has(record.content.sha256)) fail("Texto duplicado entre obras MCM; revisión requerida.", "DATA242_DUPLICATE_TEXT");
    seen.add(record.content.sha256);
    byBase[record.languageBase] = (byBase[record.languageBase] ?? 0) + 1;
    bySourceLocale[record.sourceLocale] = (bySourceLocale[record.sourceLocale] ?? 0) + 1;
    if (record.targetVariantTag) byTag[record.targetVariantTag] = (byTag[record.targetVariantTag] ?? 0) + 1;
    codePoints += record.content.codePointCount;
    paragraphCount += record.content.paragraphCount;
  }
  const languagesInMcm = new Set(records.map(record => record.languageBase));
  const missingBase = [...selected.target.bases.keys()].filter(lang => !languagesInMcm.has(lang)).sort();
  const report = {
    schemaVersion: "1.0.0", datasetId: "runtime30-approved-mcm",
    status: records.length === EXPECTED_MCM_COUNT ? "prepared-external-training-candidate" : "partial-external-training-candidate",
    sourceRepository: MCM_REPOSITORY, sourceCommit: MCM_COMMIT, sourceTreeSha: MCM_TREE_SHA,
    area1RegistryId: selected.registryId, area1PolicyId: selected.policyId,
    sourceDocumentsApproved: selected.sources.length, documentsPrepared: records.length,
    bytesAcquired: records.reduce((sum, item) => sum + item.source.sizeBytes, 0),
    totalCodePoints: codePoints, paragraphCount,
    baseLanguagesInSubset: languagesInMcm.size, targetBaseLanguageCount: selected.target.bases.size,
    exactProjectTargetTagsInSubset: Object.keys(byTag).length, targetVariantCount: selected.target.tags.size,
    byBaseLanguage: byBase, byExactTargetTag: byTag, bySourceLocale,
    missingBaseLanguagesInThisSubset: missingBase,
    regionalVariantCoverage: "exact-source-locale-only-no-inference",
    runtime30TrainingEligibility: "approved-by-area1-owner-allowlist-for-private-training",
    neuralTrainingPerformedByAdapter: false, independentGoldValidation: false,
    privateTextStagingRequired: true,
    limitations: [
      "Only the 102 exact MCM book paths already present in the Area 1 owner allowlist are acquired.",
      "MCM declares underlying works public domain in the United States and its markdown rendition/collection contribution CC0 1.0.",
      "No worldwide public-domain status or regional tag is inferred.",
      "This adapter prepares private data; the canonical RUNTIME-30 workflow owns actual neural training."
    ]
  };
  const outputRoot = options.outputRoot ? resolve(options.outputRoot) : null;
  if (outputRoot) {
    await mkdir(dirname(outputRoot), { recursive: true, mode: 0o700 });
    await chmod(dirname(outputRoot), 0o700);
    try { await mkdir(outputRoot, { recursive: false, mode: 0o700 }); }
    catch (error) {
      if (error?.code === "EEXIST") fail("El staging ya existe; no se sobrescribe.", "DATA242_OUTPUT_EXISTS");
      throw error;
    }
    try {
      const jsonl = records.map(record => JSON.stringify(record)).join("\n") + "\n";
      await writeFile(resolve(outputRoot, "prepared-training.jsonl"), jsonl, { encoding: "utf8", flag: "wx", mode: 0o600 });
      await writeFile(resolve(outputRoot, "aggregate-report.json"), JSON.stringify(report, null, 2) + "\n", { encoding: "utf8", flag: "wx", mode: 0o600 });
    } catch (error) {
      await rm(outputRoot, { recursive: true, force: true });
      throw error;
    }
  }
  return Object.freeze({ ...report, outputPrepared: Boolean(outputRoot) });
}
export function parseArguments(argv) {
  const values = new Map();
  for (const arg of argv) {
    if (arg === "--help") { values.set("help", true); continue; }
    const match = /^(--output|--limit|--concurrency|--retries)=(.*)$/u.exec(arg);
    if (!match || values.has(match[1])) throw new Error("Opción desconocida o duplicada: " + arg);
    values.set(match[1], match[2]);
  }
  if (values.has("help")) return { help: true };
  const result = {
    outputRoot: resolve(values.get("--output") ?? DEFAULT_OUTPUT),
    limit: values.has("--limit") ? Number(values.get("--limit")) : undefined,
    concurrency: values.has("--concurrency") ? Number(values.get("--concurrency")) : MAX_WORKERS,
    retries: values.has("--retries") ? Number(values.get("--retries")) : 2
  };
  if (result.limit !== undefined && (!Number.isInteger(result.limit) || result.limit < 1 || result.limit > EXPECTED_MCM_COUNT)) throw new RangeError("--limit inválido.");
  if (!Number.isInteger(result.concurrency) || result.concurrency < 1 || result.concurrency > MAX_WORKERS) throw new RangeError("--concurrency debe estar entre 1 y 4.");
  if (!Number.isInteger(result.retries) || result.retries < 0 || result.retries > 5) throw new RangeError("--retries debe estar entre 0 y 5.");
  return result;
}
async function main() {
  const args = parseArguments(process.argv.slice(2));
  if (args.help) {
    process.stdout.write("DATA-242: node scripts/prepare-runtime30-approved-mcm-corpus.mjs [--output=PATH] [--limit=N] [--concurrency=1..4]\n");
    return;
  }
  const [registryText, targetsText] = await Promise.all([readFile(ALLOWLIST_PATH, "utf8"), readFile(TARGETS_PATH, "utf8")]);
  const result = await prepareRuntime30ApprovedMcmCorpus({ ...args, registry: JSON.parse(registryText), targetRegistry: JSON.parse(targetsText) });
  process.stdout.write(JSON.stringify(result, null, 2) + "\n");
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    process.stderr.write("DATA-242: " + String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  });
}
