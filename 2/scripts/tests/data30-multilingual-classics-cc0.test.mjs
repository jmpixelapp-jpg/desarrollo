import test from "node:test";
import assert from "node:assert/strict";
import {
  SOURCE_COMMIT, SOURCE_CONTENT_LICENSE, parseBookFrontmatter,
  selectEligibleBooks, validateBookContent
} from "../../scripts/acquire-multilingual-classics-cc0.mjs";

const quality = [
"# Quality ledger", "",
"## Open flags", "",
"### es-MX: Author, *Flagged Story*",
"- **Defect**: provenance remains open.", "",
"### fr-CA: Author, *Resolved Story*",
"- Resolved 2026-07-20 (see log).", "",
"### Minor known issues",
"- cosmetic issue."
].join("\n");
const makeBook = overrides => ({
  path: "books/en-US/Author/Book.md", locale: "en-US",
  title: "Book", author: "Author", year: "1920",
  source: "Project Gutenberg", source_url: "https://example.org/book",
  license: "Public domain in the United States", sizeBytes: 120, wordCount: 2500,
  ...overrides
});

test("pins the approved CC0 source revision", () => {
  assert.equal(SOURCE_COMMIT, "9b46e42725b2a7409d057eed93498682a3801099");
  assert.equal(SOURCE_CONTENT_LICENSE, "CC0-1.0");
});

test("parses quoted and unquoted flat YAML frontmatter without altering the body", () => {
  const body = "Body with Ελληνικά, العربية and 日本語.\n";
  const markdown = [
    "---", 'title: "Book: title"', "author: 'O''Brien'", "language: fa",
    "year: 1920", "source: Ganjoor", 'source_url: "https://example.org/x"',
    "license: Public domain in the United States", "---", body
  ].join("\n");
  const parsed = parseBookFrontmatter(markdown);
  assert.equal(parsed.fields.title, "Book: title");
  assert.equal(parsed.fields.author, "O'Brien");
  assert.equal(parsed.fields.language, "fa");
  assert.equal(parsed.body, body);
});

test("admits only exact project locale tags and per-book public-domain works without active quality flags", () => {
  const books = [
    makeBook(),
    makeBook({ path: "books/en-GB/Author/Book.md", locale: "en-GB" }),
    makeBook({ path: "books/es-MX/Author/Flagged Story.md", locale: "es-MX", title: "Flagged Story" }),
    makeBook({ path: "books/fr-CA/Author/Resolved Story.md", locale: "fr-CA", title: "Resolved Story" }),
    makeBook({ path: "books/id/Author/No Exact Tag.md", locale: "id-ID" }),
    makeBook({ path: "books/en-US/Author/Noisy.md", text_quality: "noisy" }),
    makeBook({ path: "books/en-US/Author/Sacred.md", sacred_text: "sole-witness" }),
    makeBook({ path: "books/en-US/Author/Restricted.md", license: "CC-BY-4.0" }),
    makeBook({ path: "books/en-US/../escape.md" })
  ];
  const selected = selectEligibleBooks(books, new Set(["en-US", "en-GB", "es-MX", "fr-CA"]), quality);
  assert.deepEqual(selected.map(book => book.title).sort(), ["Book", "Book", "Resolved Story"]);
});

test("requires source frontmatter and exact identity/provenance agreement", () => {
  const book = makeBook();
  const content = [
    "---", "title: Book", "author: Author", "language: en-US", "year: 1920",
    "source: Project Gutenberg", 'source_url: "https://example.org/book"',
    "license: Public domain in the United States", "---", "The actual text.", ""
  ].join("\n");
  const parsed = validateBookContent(book, content);
  assert.equal(parsed.body, "The actual text.\n");
  assert.throws(() => validateBookContent(book, content.replace("language: en-US", "language: en")), /no coincide en language/u);
  assert.throws(() => validateBookContent(book, content.replace("license: Public domain in the United States", "license: CC-BY-4.0")), /no coincide en license/u);
  assert.throws(() => validateBookContent(book, content.replace("The actual text.", "")), /cuerpo del libro está vacío/u);
  assert.throws(() => parseBookFrontmatter("no frontmatter"), /Falta frontmatter/u);
});

test("rejects noisy and sacred text markers even if the manifest selection is altered", () => {
  const book = makeBook();
  const noisy = [
    "---", "title: Book", "author: Author", "language: en-US", "year: 1920",
    "source: Project Gutenberg", 'source_url: "https://example.org/book"',
    "license: Public domain in the United States", "text_quality: noisy", "---", "text"
  ].join("\n");
  assert.throws(() => validateBookContent(book, noisy), /No se admiten textos/u);
});
