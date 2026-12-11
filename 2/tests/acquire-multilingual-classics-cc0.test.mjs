import test from "node:test";
import assert from "node:assert/strict";
import {
  gitBlobSha1,
  isOutsideRepositoryRoot,
  parseBookFrontmatter,
  validateClassicsBook,
  prepareClassicsDocument
} from "../scripts/acquire-multilingual-classics-cc0.mjs";

const rights = {
  author: "Jane Example",
  deathYear: 1900,
  evidenceUrl: "https://example.org/author"
};
const validBook = {
  path: "books/en-AU/Jane Example/Example.md",
  locale: "en-AU",
  title: "Example",
  author: "Jane Example",
  year: "1900",
  yearNumeric: 1900,
  license: "Public domain in the United States",
  source_url: "https://example.org/source",
  wordCount: 1200
};

test("Git blob SHA-1 includes the canonical blob header and exact UTF-8 bytes", () => {
  assert.equal(gitBlobSha1("abc"), "f2ba8f84ab5c1bce84a7b441cb1959cfc7093b7f");
});

test("book frontmatter parser preserves Unicode, quoted URLs and body text", () => {
  const source = [
    "---",
    'title: "L’été — Example"',
    'author: "Jane Example"',
    'language: "en-AU"',
    'year: "1900"',
    'source_url: "https://example.org/a:b"',
    'license: "Public domain in the United States"',
    "---",
    "",
    "First paragraph.",
    "Second paragraph."
  ].join("\n");
  const parsed = parseBookFrontmatter(source);
  assert.equal(parsed.frontmatter.title, "L’été — Example");
  assert.equal(parsed.frontmatter.source_url, "https://example.org/a:b");
  assert.equal(parsed.body, "First paragraph.\nSecond paragraph.");
});

test("per-work rights gate requires exact target locale, source PD label and Brazil-expired author term", () => {
  const eligible = validateClassicsBook(validBook, new Map([[rights.author, rights]]), new Set(["en-AU"]), {currentYear:2026});
  assert.equal(eligible.eligible, true);
  assert.equal(eligible.publicDomainStartYear, 1971);
  assert.equal(validateClassicsBook(validBook, new Map([[rights.author, rights]]), new Set(["en"]), {currentYear:2026}).reason,
    "locale-not-an-exact-target-tag");
  assert.equal(validateClassicsBook({...validBook, license:"CC0-1.0"}, new Map([[rights.author, rights]]), new Set(["en-AU"])).reason,
    "underlying-work-not-declared-us-public-domain");
  assert.equal(validateClassicsBook({...validBook, yearNumeric:1929}, new Map([[rights.author, rights]]), new Set(["en-AU"])).reason,
    "cited-edition-year-outside-1800-1928");
  assert.equal(validateClassicsBook({...validBook, translator:"Someone"}, new Map([[rights.author, rights]]), new Set(["en-AU"])).reason,
    "translator-rights-not-screened");
  assert.equal(validateClassicsBook({...validBook, text_quality:"review"}, new Map([[rights.author, rights]]), new Set(["en-AU"])).reason,
    "source-text-quality-flagged");
  assert.equal(validateClassicsBook(validBook, new Map([["Jane Example",{...rights,deathYear:1956}]]), new Set(["en-AU"]), {currentYear:2026}).reason,
    "brazilian-copyright-term-not-expired");
});

test("document preparation verifies source metadata and exact writing system", () => {
  const repeated = "The old house stood beside the green road, and the children returned home before sunset. ";
  const body = repeated.repeat(12);
  const raw = [
    "---",
    'title: "Example"',
    'author: "Jane Example"',
    'language: "en-AU"',
    'year: "1900"',
    'source_url: "https://example.org/source"',
    'license: "Public domain in the United States"',
    "---",
    "",
    body
  ].join("\n");
  const prepared = prepareClassicsDocument(validBook, raw, rights, "en");
  assert.equal(prepared.datasetId, "multilingual-classics-markdown");
  assert.equal(prepared.split, "train");
  assert.equal(prepared.language, "en");
  assert.equal(prepared.variant, "en-AU");
  assert.ok(prepared.codePoints >= 500);
  assert.equal(prepared.humanReviewed, false);
  assert.equal(prepared.text, body);
  assert.throws(() => prepareClassicsDocument(validBook, raw.replace("Jane Example", "Other Author"), rights, "en"),
    /frontmatter y manifest difieren en author/u);
  const wrongScript = raw.replaceAll(body, "你好世界。".repeat(300));
  assert.throws(() => prepareClassicsDocument(validBook, wrongScript, rights, "en"),
    /escritura del locale/u);
});

test("corrupt UTF-8 and malformed frontmatter are rejected", () => {
  assert.throws(() => parseBookFrontmatter("plain text"), /frontmatter YAML ausente/u);
  assert.throws(() => parseBookFrontmatter("---\ntitle: Missing close\n"), /incompleto/u);
});

test("private corpus staging rejects paths inside the checkout", () => {
  const root = "/workspace/desarrollo";
  assert.equal(isOutsideRepositoryRoot(root, "/workspace/desarrollo/2/.private-training-corpus"), false);
  assert.equal(isOutsideRepositoryRoot(root, "/workspace/desarrollo"), false);
  assert.equal(isOutsideRepositoryRoot(root, "/tmp/data30-private"), true);
  assert.equal(isOutsideRepositoryRoot(root, "/workspace/private-data"), true);
});
