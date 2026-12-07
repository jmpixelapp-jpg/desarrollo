#!/usr/bin/env node
/**
 * DATA-30 source-pinned CC0 literary corpus intake.
 * Imports only exact target locales with independent Brazil rights approval
 * for every relevant layer, plus the pinned source checks.
 * Machine-derived task proxies are explicitly weak supervision, never gold.
 */
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadArea2SourceCorpusTargetCatalog } from "./source-corpus-target-catalog.mjs";
import { createExamplesForDocument } from "./prepare-owned-multitask-proxies.mjs";

export const SOURCE_REPOSITORY = "tideswellgroup/multilingual-classics-markdown";
export const SOURCE_REVISION = "9b46e42725b2a7409d057eed93498682a3801099";
export const SOURCE_LICENSE = "CC0-1.0";
export const PRIVATE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../.private-training-corpus/sources/multilingual-classics-cc0");
const API = "https://raw.githubusercontent.com/" + SOURCE_REPOSITORY + "/" + SOURCE_REVISION + "/";
const USER_AGENT = "DATA-30-source-pinned-corpus-intake/1.0";
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const MIN_TEXT_CODEPOINTS = 1000;
const sha256 = value => createHash("sha256").update(value).digest("hex");

function assert(condition, message) { if (!condition) throw new Error("DATA-30 multilingual classics: " + message); }
function safePath(value) {
  assert(typeof value === "string" && value.startsWith("books/") && !value.includes("\\") &&
    !value.split("/").some(part => !part || part === "." || part === ".."), "manifest book path is unsafe");
  return value;
}
function parseFrontmatter(text) {
  assert(text.startsWith("---\n"), "book has no YAML frontmatter");
  const end = text.indexOf("\n---\n", 4);
  assert(end > 0 && end < 32_768, "book frontmatter is malformed or oversized");
  const block = text.slice(4, end);
  const get = key => {
    const line = block.split(/\r?\n/u).find(item => item.startsWith(key + ":"));
    if (!line) return null;
    let value = line.slice(key.length + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    return value;
  };
  return { language: get("language"), title: get("title"), author: get("author"), license: get("license"), source: get("source"), source_url: get("source_url") };
}
const REQUIRED_BRAZIL_RIGHTS_LAYERS = Object.freeze([
  "underlying-work", "edition", "translation", "transcription",
  "dataset-compilation", "annotations"
]);
const REQUIRED_PERMISSIONS = Object.freeze([
  "download", "storage", "processing", "training", "evaluation", "commercialUse"
]);

export function validateBrazilPublicDomainReview(review, expectedPath) {
  if (!review || review.path !== expectedPath || review.status !== "approved" ||
      review.jurisdiction !== "Brazil" || typeof review.reviewId !== "string" ||
      !review.reviewId.trim() || typeof review.reviewerReference !== "string" ||
      !review.reviewerReference.trim() || typeof review.reviewedAt !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/u.test(review.reviewedAt) ||
      typeof review.method !== "string" || !review.method.trim()) return false;
  if (!review.layers || typeof review.layers !== "object" || Array.isArray(review.layers)) return false;
  return REQUIRED_BRAZIL_RIGHTS_LAYERS.every(layerName => {
    const layer = review.layers[layerName];
    if (!layer || !["approved", "not-applicable"].includes(layer.status) ||
        typeof layer.licenseId !== "string" || !layer.licenseId.trim() ||
        typeof layer.evidenceUrl !== "string") return false;
    if (layer.status === "approved" &&
        !["CC0-1.0", "public-domain", "project-owned-internal"].includes(layer.licenseId)) return false;
    if (layer.status === "not-applicable" && layer.licenseId !== "not-applicable") return false;
    try {
      if (new URL(layer.evidenceUrl).protocol !== "https:") return false;
    } catch { return false; }
    if (layer.status === "not-applicable") return typeof layer.reason === "string" && layer.reason.trim().length > 0;
    if (!layer.rightsReview || layer.rightsReview.status !== "approved" ||
        layer.rightsReview.jurisdiction !== "Brazil" ||
        layer.rightsReview.reviewerReference !== review.reviewerReference ||
        layer.rightsReview.reviewedAt !== review.reviewedAt ||
        typeof layer.rightsReview.method !== "string" || !layer.rightsReview.method.trim()) return false;
    try {
      if (new URL(layer.rightsReview.evidenceUrl).protocol !== "https:") return false;
    } catch { return false; }
    if (!layer.permissions || REQUIRED_PERMISSIONS.some(permission => layer.permissions[permission] !== true)) return false;
    return typeof layer.attributionRequired === "boolean";
  });
}

export function selectEligibleBooks(manifest, targetTags, brazilRightsReviews = []) {
  assert(manifest && manifest.corpus === "multilingual-classics-markdown" && Array.isArray(manifest.books), "unexpected source manifest");
  assert(Array.isArray(brazilRightsReviews), "Brazil rights review register must be an array");
  const seenReviewPaths = new Set();
  for (const review of brazilRightsReviews) {
    if (typeof review?.path !== "string" || !review.path.trim()) continue;
    assert(!seenReviewPaths.has(review.path), "duplicate Brazil rights review path: " + review.path);
    seenReviewPaths.add(review.path);
  }
  const targets = targetTags instanceof Set ? targetTags : new Set(targetTags);
  const approvedPaths = new Set(brazilRightsReviews
    .filter(review => validateBrazilPublicDomainReview(review, review?.path))
    .map(review => review.path));
  return manifest.books.filter(book =>
    book && typeof book.path === "string" && targets.has(book.locale) &&
    book.language === book.locale && book.license === "Public domain in the United States" &&
    approvedPaths.has(book.path) &&
    !Object.hasOwn(book, "text_quality") && !Object.hasOwn(book, "sacred_text") &&
    !/CC\s*BY|CC-BY|Creative Commons Attribution|Old Tibetan Documents Online|editorial layer may subsist|twentieth-century scholarly edition/iu.test(String(book.source_note ?? "") + " " + String(book.source ?? ""))
  ).map(book => ({ ...book, path: safePath(book.path) }));
}
async function fetchText(path, fetchImpl) {
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetchImpl(API + path, { headers: { "user-agent": USER_AGENT, accept: "text/plain" }, signal: AbortSignal.timeout(45_000) });
      assert(response.ok, "HTTP " + response.status + " fetching pinned source file");
      const final = new URL(response.url || API + path);
      assert(final.protocol === "https:" && final.hostname === "raw.githubusercontent.com", "source file redirected outside raw.githubusercontent.com");
      const bytes = new Uint8Array(await response.arrayBuffer());
      assert(bytes.byteLength > 0 && bytes.byteLength <= MAX_FILE_BYTES, "source file size outside allowed range");
      return bytes;
    } catch (error) { last = error; if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1))); }
  }
  throw last;
}
function partitionBooks(books) {
  const groups = new Map();
  for (const book of books) { if (!groups.has(book.locale)) groups.set(book.locale, []); groups.get(book.locale).push(book); }
  const assigned = [];
  for (const [locale, items] of groups) {
    items.sort((a,b) => sha256("DATA30-MCM-v1|" + a.path).localeCompare(sha256("DATA30-MCM-v1|" + b.path)));
    items.forEach((book,index) => {
      const split = items.length >= 3 ? (index === 0 ? "test" : index === 1 ? "dev" : "train")
        : items.length === 2 ? (index === 0 ? "test" : "train") : "train";
      assigned.push({ ...book, split });
    });
  }
  return assigned;
}
async function writePrivate(path, value) {
  await writeFile(path, value, { encoding: "utf8", flag: "w", mode: 0o600 });
}
export async function acquireMultilingualClassics({ fetchImpl = globalThis.fetch, outputRoot = PRIVATE_ROOT } = {}) {
  assert(typeof fetchImpl === "function", "fetch implementation required");
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const rightsRegisterPath = resolve(outputRoot, "BRAZIL-PD-REVIEWS.json");
  let rightsRegisterBytes;
  try { rightsRegisterBytes = await readFile(rightsRegisterPath); }
  catch { throw new Error("Brazil rights review register is missing; no literary document may be admitted without independent per-layer approval in Brazil."); }
  const rightsRegisterText = new TextDecoder("utf-8", { fatal: true }).decode(rightsRegisterBytes);
  const rightsRegister = JSON.parse(rightsRegisterText);
  assert(rightsRegister.schemaVersion === "data30-brazil-public-domain-reviews-v1" &&
    rightsRegister.jurisdiction === "Brazil" && Array.isArray(rightsRegister.reviews),
    "Brazil rights review register schema or jurisdiction is invalid");
  const [manifestBytes, licenseBytes, readmeBytes, corpusBytes] = await Promise.all([
    fetchText("manifest.json", fetchImpl), fetchText("LICENSE", fetchImpl),
    fetchText("README.md", fetchImpl), fetchText("CORPUS.md", fetchImpl)
  ]);
  const licenseText = new TextDecoder("utf-8", { fatal: true }).decode(licenseBytes);
  assert(licenseText.includes("CC0 1.0 Universal") && licenseText.includes("all territories worldwide"), "pinned repository CC0 legal text could not be verified");
  const readmeText = new TextDecoder("utf-8", { fatal: true }).decode(readmeBytes);
  const corpusText = new TextDecoder("utf-8", { fatal: true }).decode(corpusBytes);
  assert(readmeText.includes("Content: CC0") && readmeText.includes("CC0%201.0"), "README does not explicitly declare the book content CC0");
  assert(corpusText.includes("Each `.md` file") && corpusText.includes("US public-domain license declaration"), "corpus inventory does not declare per-book public-domain status");
  const manifestText = new TextDecoder("utf-8", { fatal: true }).decode(manifestBytes);
  const manifest = JSON.parse(manifestText);
  const selected = selectEligibleBooks(manifest, new Set(catalog.targets.map(x => x.languageTag)), rightsRegister.reviews);
  const partitioned = partitionBooks(selected);
  const docs = [], rejected = Object.create(null), records = [];
  for (const item of partitioned) {
    try {
      const bytes = await fetchText(item.path, fetchImpl);
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).normalize("NFC");
      const fm = parseFrontmatter(text);
      assert(fm.language === item.locale && fm.title === item.title && fm.author === item.author &&
        fm.license === item.license && fm.source === item.source && fm.source_url === item.source_url,
        "frontmatter does not match pinned manifest: " + item.path);
      const body = text.slice(text.indexOf("\n---\n", 4) + 5).trim();
      const codePoints = Array.from(body).length;
      assert(codePoints >= MIN_TEXT_CODEPOINTS, "document below minimum text length");
      assert(typeof fm.source_url === "string" && new URL(fm.source_url).protocol === "https:", "source URL must be HTTPS");
      const target = catalog.targets.find(x => x.languageTag === item.locale);
      assert(target && target.baseLanguage === item.locale.split("-")[0], "exact locale does not map to DATA-30 base language");
      const documentId = "mcm-" + sha256(item.path).slice(0, 20);
      docs.push({ documentId, sourceId: SOURCE_REPOSITORY + "@" + SOURCE_REVISION + ":" + item.path,
        baseLanguage: target.baseLanguage, variantTag: item.locale, text: body, split: item.split,
        textSha256: sha256(body), byteLength: bytes.byteLength });
      records.push({ documentId, path: item.path, locale: item.locale, baseLanguage: target.baseLanguage,
        title: item.title, author: item.author, source: item.source, sourceUrl: item.source_url,
        sourceLicenseDeclaration: item.license, repositoryLicense: SOURCE_LICENSE,
        brazilRightsReviewId: rightsRegister.reviews.find(review => review.path === item.path).reviewId,
        split: item.split,
        byteLength: bytes.byteLength, textCodePoints: codePoints, textSha256: sha256(body) });
    } catch (error) { rejected[item.path] = String(error.message ?? error).slice(0, 300); }
  }
  assert(docs.length > 0, "no source-verified target-language books survived filtering");
  const examples = { train: [], dev: [], test: [] }, taskCounts = {};
  const recordById = new Map(records.map(record => [record.documentId, record]));
  for (const doc of docs) {
    const derived = createExamplesForDocument(doc);
    assert(derived.length > 0, "no weakly supervised examples derived for " + doc.documentId);
    const record = recordById.get(doc.documentId);
    record.exampleCount = derived.length;
    record.objectives = [...new Set(derived.map(item => item.objective))];
    for (const { objective, ...example } of derived) {
      examples[doc.split].push(example);
      taskCounts[example.task] = (taskCounts[example.task] ?? 0) + 1;
    }
  }
  const root = resolve(outputRoot);
  await mkdir(root, { recursive: true, mode: 0o700 });
  const info = await lstat(root);
  assert(!info.isSymbolicLink() && info.isDirectory(), "private output directory is unsafe");
  for (const split of ["train", "dev", "test"]) {
    const body = examples[split].map(row => JSON.stringify(row)).join("\n") + (examples[split].length ? "\n" : "");
    await writePrivate(resolve(root, split + ".jsonl"), body);
  }
  const report = {
    schemaVersion: "1.0.0", status: "ACQUIRED_SOURCE_PINNED_CC0_PD_LITERARY_DOCUMENTS",
    sourceRepository: SOURCE_REPOSITORY, sourceRevision: SOURCE_REVISION,
    sourceLicense: SOURCE_LICENSE, sourceManifestSha256: sha256(manifestBytes), sourceLicenseSha256: sha256(licenseBytes),
    sourceReadmeSha256: sha256(readmeBytes), sourceCorpusInventorySha256: sha256(corpusBytes),
    brazilRightsReviewRegisterSha256: sha256(rightsRegisterBytes), brazilRightsReviewRegisterId: rightsRegister.registerId ?? null,
    rightsJurisdiction: "Brazil", rightsReviewPolicy: "independent approval required for all six layers per book",
    targetRegistryId: catalog.catalogSource, targetBaseLanguageCount: 30, targetVariantCount: 97,
    manifestBooks: manifest.bookCount, manifestLocales: manifest.localeCount,
    selectedEligibleBooks: selected.length, acceptedDocuments: docs.length,
    acceptedLocales: [...new Set(docs.map(x => x.variantTag))].sort(),
    missingExactTargetLocales: catalog.targets.map(x => x.languageTag).filter(tag => !docs.some(d => d.variantTag === tag)),
    rejectedDocuments: Object.keys(rejected).length, rejectedReasons: rejected,
    taskCounts, splits: Object.fromEntries(["train","dev","test"].map(split => [split, examples[split].length])),
    trainedObjectives: Object.keys(taskCounts).sort(), blockedObjectives: ["semantics","translation"],
    supervision: "machine-derived weak proxies plus exact metadata labels; not expert-labelled gold",
    sourceTextStoredPrivately: true, rawTextIncludedInReport: false, attribution: "Source repo and original source URL retained per document",
    records
  };
  await writePrivate(resolve(root, "ACQUISITION-MANIFEST.json"), JSON.stringify(report, null, 2) + "\n");
  return { status: report.status, acceptedDocuments: docs.length, selectedEligibleBooks: selected.length,
    acceptedLocaleCount: report.acceptedLocales.length, missingExactTargetLocales: report.missingExactTargetLocales,
    splitExamples: report.splits, taskCounts, rejectedDocuments: report.rejectedDocuments, outputRoot: root };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  acquireMultilingualClassics().then(result => process.stdout.write(JSON.stringify(result, null, 2) + "\n"))
    .catch(error => { process.stderr.write((error?.stack ?? String(error)) + "\n"); process.exitCode = 1; });
}
