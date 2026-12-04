import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  acquireHumanGithubPdCc0Sample,
  parseSimpleBookFrontmatter,
  prepareMarkdownBody
} from "../scripts/acquire-human-pd-cc0-github-test-corpus.mjs";

const SOURCE_PATH = "books/es-MX/Heriberto Frías/Tomóchic.md";
const CONTENT_URL_SUFFIX = "/books/es-MX/Heriberto%20Fr%C3%ADas/Tom%C3%B3chic.md";
const WORK_URL = "https://archive.org/details/agn0784.0001.001.umich.edu";
const BODY = ("La comunidad observó el movimiento del río y anotó los cambios del agua durante la mañana. " +
  "Los vecinos conversaron sobre el camino, la lluvia y el trabajo de cada familia. ").repeat(180);

const MARKDOWN = [
  "---",
  "title: Tomóchic: Novela histórica mexicana",
  "author: Heriberto Frías",
  "year: 1893",
  "language: es-MX",
  "source: Internet Archive",
  "source_url: " + WORK_URL,
  "license: Public domain in the United States",
  "---",
  "# Tomóchic",
  "",
  BODY
].join("\n");

const MANIFEST = {
  corpus: "multilingual-classics-markdown",
  bookCount: 144,
  localeCount: 66,
  books: [{
    path: SOURCE_PATH,
    locale: "es-MX",
    title: "Tomóchic: Novela histórica mexicana",
    author: "Heriberto Frías",
    year: "1893",
    language: "es-MX",
    source: "Internet Archive",
    source_url: WORK_URL,
    license: "Public domain in the United States",
    text_quality: "noisy",
    source_note: "Machine OCR synthetic fixture with documented source-edition metadata."
  }]
};

const CC0_LICENSE = [
  "# Content license",
  "CC0 1.0 Universal Public Domain Dedication",
  "The dedication covers what this repository contributes: the curation, arrangement, frontmatter metadata, the markdown rendition of each text, and the accompanying notes.",
  "The dedication cannot reach rights this repository does not hold, and does not claim to.",
  "Full legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode"
].join("\n");

function response(url, body) {
  const result = new Response(body, {
    status: 200,
    headers: { "content-type": "text/plain; charset=utf-8" }
  });
  Object.defineProperty(result, "url", { value: url });
  return result;
}

function installFetchFixture(t, { license = CC0_LICENSE, content = MARKDOWN } = {}) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async input => {
    const url = new URL(String(input));
    requests.push(url.href);
    if (url.pathname.endsWith("/manifest.json")) {
      return response(url.href, JSON.stringify(MANIFEST));
    }
    if (url.pathname.endsWith("/LICENSE-CONTENT.md")) {
      return response(url.href, license);
    }
    if (url.pathname.endsWith("/" + encodeURIComponent("Tomóchic.md")) ||
        decodeURIComponent(url.pathname).endsWith("/Tomóchic.md")) {
      return response(url.href, content);
    }
    return new Response("not found", { status: 404 });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  return requests;
}

test("DATA-163 GitHub adapter parses only the frontmatter and preserves source text body", () => {
  const parsed = parseSimpleBookFrontmatter(MARKDOWN);
  assert.equal(parsed.fields.title, "Tomóchic: Novela histórica mexicana");
  assert.equal(parsed.fields.author, "Heriberto Frías");
  assert.match(parsed.body, /La comunidad observó/u);
  const prepared = prepareMarkdownBody(parsed.body);
  assert.equal(prepared.startsWith("#"), false);
  assert.match(prepared, /La comunidad observó/u);
  assert.ok(Array.from(prepared).length > 10_000);
});

test("DATA-163 acquires the pinned Spanish PD/CC0 source into private staging and emits aggregates only", async t => {
  const requests = installFetchFixture(t);
  const workspace = await mkdtemp(join(tmpdir(), "data163-github-es-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));

  const result = await acquireHumanGithubPdCc0Sample({
    sampleId: "es-tomochic-1911-pd-cc0",
    workspace
  });

  assert.equal(requests.length, 3);
  assert.equal(result.sourceLocale, "es-MX");
  assert.equal(result.targetLanguageTag, "es");
  assert.equal(result.sourceEditionYear, 1911);
  assert.equal(result.sourceQuality, "machine-ocr-with-known-line-disagreements-and-manual-scan-corrections");
  assert.equal(result.sha256Verified, true);
  assert.equal(result.cc0EvidenceMatched, true);
  assert.equal(result.report.auditStatus, "passed");
  assert.equal(result.report.resourceCount, 1);
  assert.equal(result.report.representedBaseLanguageCount, 1);
  assert.equal(result.report.representedTargetTagCount, 1);
  assert.equal(result.report.completeDocumentCount, 1);
  assert.equal(result.report.partialDocumentCount, 0);
  assert.equal(result.report.usage.data30Admission, false);
  assert.equal(result.report.usage.comprehension30, "BLOCKED");

  const reportText = JSON.stringify(result.report);
  assert.equal(reportText.includes(BODY), false);
  assert.equal(reportText.includes("Heriberto Frías"), false);
  assert.equal(reportText.includes("Tomóchic"), false);
});

test("DATA-163 GitHub adapter blocks a CC0 page that omits the source dedication", async t => {
  installFetchFixture(t, { license: "CC BY 4.0; no CC0 dedication." });
  const workspace = await mkdtemp(join(tmpdir(), "data163-github-es-blocked-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await assert.rejects(
    acquireHumanGithubPdCc0Sample({
      sampleId: "es-tomochic-1911-pd-cc0",
      workspace
    }),
    /evidencia CC0 está incompleta/u
  );
});


test("DATA-163 GitHub adapter rejects malformed frontmatter without treating the body as metadata", () => {
  assert.throws(
    () => parseSimpleBookFrontmatter("---\\ntitle: Missing closing separator\\n# text"),
    /frontmatter completo/u
  );
});
