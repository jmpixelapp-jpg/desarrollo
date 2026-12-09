import test from "node:test";
import assert from "node:assert/strict";
import {
  DATASET_ID,
  DATASET_RELEASE,
  SOURCE_COMMIT,
  selectMultilingualClassicsBooks,
  prepareMultilingualClassicsRecords,
  validateMultilingualClassicsTrainingRecords
} from "../scripts/prepare-multilingual-classics-training-corpus.mjs";
import { loadArea2SourceCorpusTargetCatalog } from "../scripts/source-corpus-target-catalog.mjs";

const SOURCE_LOCALES = Object.freeze([
  "ar", "bn", "cs", "de-AT", "de-DE", "el", "en-AU", "en-CA", "en-GB", "en-US",
  "es-ES", "es-MX", "fa", "fr-CA", "fr-FR", "he", "hi", "it", "ja", "ko",
  "nl", "no", "pl", "pt-BR", "pt-PT", "ru", "sv", "ta", "th", "tr", "uk",
  "ur", "vi", "zh-Hans", "zh-Hant"
]);
const NON_TARGET_LOCALES = Object.freeze([
  "ang", "enm", "sco", "cy", "ga", "gd", "grc", "fi", "is", "eo", "vo",
  "io", "sw", "yo", "chr", "bo", "pa", "gu", "or", "te", "kn", "ml",
  "mi", "haw", "mr", "la", "gd-Latn", "is-IS", "sw-KE", "yo-NG", "fi-FI"
]);
const BODY = "A public-domain literary passage retained in its cited source edition. " +
  "It contains enough Unicode text to exercise integrity, provenance and training-split checks.";
const SHA = "a".repeat(64);

function makeBook(locale, index, { withdrawn = false, noisy = false, license = "Public domain in the United States" } = {}) {
  const author = withdrawn ? "Anonymous" : "Author " + index;
  const title = withdrawn ? "춘향가" : "Work " + index;
  const path = withdrawn
    ? "books/ko/Anonymous/춘향가.md"
    : "books/" + locale + "/" + author + "/work-" + index + ".md";
  const book = {
    path, locale, title, author, language: locale, year: "1900", yearNumeric: 1900,
    source: "Project Gutenberg", source_url: "https://example.org/source/" + index,
    license, sizeBytes: 0, wordCount: 30
  };
  if (noisy) book.text_quality = "noisy";
  const raw = [
    "---",
    "title: " + title,
    "author: " + author,
    "language: " + locale,
    "year: '1900'",
    "source: " + book.source,
    "source_url: " + JSON.stringify(book.source_url),
    "license: " + JSON.stringify(license),
    "---",
    "",
    BODY + " [" + locale + " " + index + "]",
    ""
  ].join("\n");
  book.sizeBytes = Buffer.byteLength(raw, "utf8");
  return { book, raw };
}

async function fixture(options = {}) {
  const catalog = await loadArea2SourceCorpusTargetCatalog();
  const manifestBooks = [];
  const markdown = new Map();
  let index = 0;
  for (let i = 0; i < 97; i += 1) {
    const locale = SOURCE_LOCALES[i % SOURCE_LOCALES.length];
    const result = makeBook(locale, index++, {
      withdrawn: locale === "ko" && !manifestBooks.some(item => item.path === "books/ko/Anonymous/춘향가.md"),
      noisy: i === 0
    });
    manifestBooks.push(result.book);
    markdown.set(result.book.path, result.raw);
  }
  for (let i = 0; i < 48; i += 1) {
    const locale = NON_TARGET_LOCALES[i % NON_TARGET_LOCALES.length];
    const result = makeBook(locale, index++);
    manifestBooks.push(result.book);
    markdown.set(result.book.path, result.raw);
  }
  const locales = [...SOURCE_LOCALES, ...NON_TARGET_LOCALES];
  assert.equal(locales.length, 66);
  const manifest = {
    corpus: DATASET_ID,
    bookCount: 145,
    localeCount: 66,
    locales,
    books: manifestBooks
  };
  if (options.manifestMutation) options.manifestMutation(manifest, catalog, markdown);
  return { catalog, manifest, markdown };
}

test("selects only exact locale records from the pinned target set and excludes withdrawn/noisy works", async () => {
  const { catalog, manifest } = await fixture();
  const result = selectMultilingualClassicsBooks(manifest, catalog);
  assert.equal(result.targetCandidates, 97);
  assert.equal(result.withdrawnExcluded, 1);
  assert.equal(result.selected.length, 95);
  assert.equal(result.targetTagCount, 35);
  assert.equal(result.targetBaseLanguageCount, 27);
  assert.ok(result.excluded.some(item => item.reason === "upstream-quality-flag-noisy"));
  assert.ok(result.excluded.some(item => item.reason === "withdrawn-by-upstream-after-v1.0.1"));
});

test("does not infer a regional tag from a base-language label", async () => {
  const { catalog, manifest } = await fixture();
  const changed = {
    ...catalog,
    targets: catalog.targets.filter(item => item.languageTag !== "en-AU")
      .concat([{ baseLanguage: "en", languageTag: "en-ZZ" }])
  };
  assert.equal(changed.targets.length, 97);
  assert.throws(() => selectMultilingualClassicsBooks(manifest, changed), /97 registros/u);
});

test("prepares provenance-rich private training rows without inventing labels or evaluation use", async () => {
  const { catalog, manifest, markdown } = await fixture();
  const result = prepareMultilingualClassicsRecords(manifest, markdown, catalog, SHA);
  assert.equal(result.records.length, 95);
  assert.equal(result.report.datasetId, DATASET_ID);
  assert.equal(result.report.datasetVersion, DATASET_RELEASE);
  assert.equal(result.report.sourceCommit, SOURCE_COMMIT);
  assert.equal(result.report.representedBaseLanguageCount, 27);
  assert.equal(result.report.representedExactTagCount, 35);
  assert.equal(result.report.usage.trainOnly, true);
  assert.equal(result.report.usage.generativeCharacterModelOnly, true);
  assert.equal(result.report.usage.narrativeLabelsCreated, false);
  assert.equal(result.report.usage.evaluationOrCalibrationUse, false);
  assert.equal(result.report.editorialQuality.nativeSpeakerGoldReview, false);
  assert.equal(result.report.privacy.sourceTextIncludedInReport, false);
  assert.ok(result.records.every(row =>
    row.origin === "external-corpus" && row.syntheticText === false &&
    row.split === "train" && row.trainingOnly === true &&
    row.purpose === "generative-character-model-training-only" &&
    row.repositoryContentLicense === "CC0-1.0" &&
    row.sourceWorkLicenseStatement === "Public domain in the United States"));
});

test("validates exact language/variant, source hashes, rights and train-only partition", async () => {
  const { catalog, manifest, markdown } = await fixture();
  const prepared = prepareMultilingualClassicsRecords(manifest, markdown, catalog, SHA);
  assert.equal(validateMultilingualClassicsTrainingRecords(prepared.records, prepared.report, catalog).length, 95);

  const wrongSplit = prepared.records.map(row => ({ ...row }));
  wrongSplit[0].split = "test";
  assert.throws(() => validateMultilingualClassicsTrainingRecords(wrongSplit, prepared.report, catalog), /registro clásico externo inválido/u);

  const wrongTag = prepared.records.map(row => ({ ...row }));
  wrongTag[0].languageTag = "en-AU";
  assert.throws(() => validateMultilingualClassicsTrainingRecords(wrongTag, prepared.report, catalog), /variante no exacta|registro clásico externo inválido/u);

  const corruptHash = prepared.records.map(row => ({ ...row }));
  corruptHash[0].textSha256 = "0".repeat(64);
  assert.throws(() => validateMultilingualClassicsTrainingRecords(corruptHash, prepared.report, catalog), /registro clásico externo inválido/u);

  const falseReceipt = {
    ...prepared.report,
    usage: { ...prepared.report.usage, evaluationOrCalibrationUse: true }
  };
  assert.throws(() => validateMultilingualClassicsTrainingRecords(prepared.records, falseReceipt, catalog), /recibo no acredita/u);
});

test("rejects stale manifests and duplicate source paths", async () => {
  const { catalog, manifest } = await fixture();
  assert.throws(() => selectMultilingualClassicsBooks({ ...manifest, bookCount: 144 }, catalog), /snapshot v1.0.1/u);

  const duplicate = {
    ...manifest,
    books: [...manifest.books.slice(0, -1), manifest.books[0]],
    bookCount: 145
  };
  assert.throws(() => selectMultilingualClassicsBooks(duplicate, catalog), /rutas de obra duplicadas/u);
});

test("excludes wrong work-rights statements rather than silently admitting them", async () => {
  const { catalog, manifest, markdown } = await fixture();
  const item = manifest.books.find(book => book.locale === "fr-FR");
  item.license = "CC-BY-NC-4.0";
  const raw = markdown.get(item.path).replace(
    'license: "Public domain in the United States"',
    'license: "CC-BY-NC-4.0"'
  );
  item.sizeBytes = Buffer.byteLength(raw, "utf8");
  markdown.set(item.path, raw);
  const result = prepareMultilingualClassicsRecords(manifest, markdown, catalog, SHA);
  assert.equal(result.report.excludedByReason["work-rights-statement-outside-allowlist"], 1);
  assert.ok(result.records.every(row => row.sourceWorkLicenseStatement === "Public domain in the United States"));
});
