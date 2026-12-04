import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  acquireHumanGithubPdCc0Sample,
  parseSimpleBookFrontmatter,
  prepareMarkdownBody,
  hasExpectedWritingSystem,
  hasSourceTextEvidence
} from "../scripts/acquire-human-pd-cc0-github-test-corpus.mjs";

const CATALOG = JSON.parse(await readFile(
  new URL("../data/human-test-corpus/verified-github-source-catalog.json", import.meta.url),
  "utf8"
));
const CC0_LICENSE = [
  "# Content license",
  "CC0 1.0 Universal Public Domain Dedication",
  "The dedication covers what this repository contributes: the curation, arrangement, frontmatter metadata, the markdown rendition of each text, and the accompanying notes.",
  "The dedication cannot reach rights this repository does not hold, and does not claim to.",
  "Full legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode"
].join("\n");

const SAMPLE_BODIES = {
  "es-tomochic-1911-pd-cc0": (
    "La comunidad observó el movimiento del río y anotó los cambios del agua durante la mañana. " +
    "Los vecinos conversaron sobre el camino, la lluvia y el trabajo de cada familia. "
  ).repeat(180),
  "en-leaves-grass-1855-pd-cc0": (
    "The people gathered beneath the wide sky, and the quiet fields held the day's work and memory. " +
    "Their words described the river, the town, the seasons and the shared responsibilities of life. "
  ).repeat(180),
  "fr-candide-beuchot-1829-pd-cc0": (
    "Les habitants se réunirent près du jardin et parlèrent du travail, de la pluie et des saisons. " +
    "Chacun décrivit les chemins, les maisons et les changements observés dans la communauté. "
  ).repeat(180),
  "bn-kapalkundala-1870-pd-cc0": (
    "নদীর ধারে গ্রামের মানুষ প্রতিদিন সকালে মিলিত হয়। তারা জল, ফসল, পথ এবং পরিবারের কাজ নিয়ে আলোচনা করে। " +
    "প্রতিটি পরিবার তাদের অভিজ্ঞতা এবং গ্রামের পরিবর্তনের কথা লিখে রাখে। "
  ).repeat(180),
  "pl-pan-tadeusz-1834-pd-cc0": (
    "Mieszkańcy spotkali się nad rzeką i rozmawiali o pracy, deszczu oraz zmianach w okolicy. " +
    "Każda rodzina opisała swoje doświadczenia i wspólne działania. "
  ).repeat(180)
,
  "pt-escrava-isaura-1875-pd-cc0": (
    "Os moradores reuniram-se junto ao rio e conversaram sobre a colheita, o caminho e as mudanças da vila. " +
    "Cada família descreveu as tarefas do dia e guardou as memórias da comunidade. "
  ).repeat(180),
  "it-pinocchio-bemporad-1902-pd-cc0": (
    "Gli abitanti si riunirono vicino al fiume e parlarono del lavoro, della pioggia e dei cambiamenti del paese. " +
    "Ogni famiglia raccontò le proprie esperienze e le attività della giornata. "
  ).repeat(180),
  "cs-babicka-1924-pd-cc0": (
    "Obyvatelé se setkali u řeky a hovořili o práci, dešti a proměnách vesnice. " +
    "Každá rodina popsala své zkušenosti a každodenní úkoly. "
  ).repeat(180),
  "uk-kobzar-1840-pd-cc0": (
    "Мешканці зібралися біля річки й розмовляли про працю, погоду та зміни в селі. " +
    "Кожна родина розповіла про свій досвід і щоденні справи. "
  ).repeat(180),
  "no-markens-grode-1917-pd-cc0": (
    "Folket samlet seg ved elven og snakket om arbeidet, været og forandringene i bygda. " +
    "Hver familie fortalte om dagens oppgaver og minnene fra livet på gården. "
  ).repeat(180),
  "sv-bannlyst-1918-pd-cc0": (
    "Människorna samlades vid havet och talade om gården, familjen och förändringarna som följde med årstiderna. " +
    "Varje berättelse beskrev arbete, minnen och vardagsliv i samhället. "
  ).repeat(180)
};

const SAMPLES = new Map(CATALOG.sources.map(record => {
  const sourceNote = record.sourceNoteIncludes.join(" ");
  const book = {
    ...record.manifestBook,
    source_note: record.manifestBook.source_note ?? sourceNote
  };
  const markdown = [
    "---",
    ...Object.entries(record.expectedFrontmatter).map(([key, value]) => key + ": " + JSON.stringify(String(value))),
    "---",
    "",
    "# " + record.title,
    "",
    ...(record.sourceTextIncludes ?? []),
    "",
    SAMPLE_BODIES[record.sampleId]
  ].join("\n");
  return [record.sampleId, { record, book, markdown }];
}));

const MANIFEST = {
  corpus: "multilingual-classics-markdown",
  bookCount: 144,
  localeCount: 66,
  books: [...SAMPLES.values()].map(sample => sample.book)
};

function response(url, body) {
  const result = new Response(body, {
    status: 200,
    headers: { "content-type": "text/plain; charset=utf-8" }
  });
  Object.defineProperty(result, "url", { value: url });
  return result;
}

function installFetchFixture(t, { license = CC0_LICENSE } = {}) {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const sourceFiles = new Map([...SAMPLES.values()].map(({ record, markdown }) =>
    [record.sourcePath, markdown]
  ));
  globalThis.fetch = async input => {
    const url = new URL(String(input));
    requests.push(url.href);
    const commitMarker = "/" + [...SAMPLES.values()][0].record.pinnedCommit + "/";
    const commitIndex = url.pathname.indexOf(commitMarker);
    if (commitIndex < 0) return new Response("not found", { status: 404 });
    const repoPath = decodeURIComponent(url.pathname.slice(commitIndex + commitMarker.length));
    if (repoPath === "manifest.json") {
      return response(url.href, JSON.stringify(MANIFEST));
    }
    if (repoPath === "LICENSE-CONTENT.md") {
      return response(url.href, license);
    }
    if (sourceFiles.has(repoPath)) {
      return response(url.href, sourceFiles.get(repoPath));
    }
    return new Response("not found", { status: 404 });
  };
  t.after(() => { globalThis.fetch = originalFetch; });
  return requests;
}

test("DATA-163 checks expected Unicode writing system for each catalogued sample", () => {
  for (const record of CATALOG.sources) {
    assert.equal(hasExpectedWritingSystem(SAMPLE_BODIES[record.sampleId], record.baseLanguage), true);
  }
  assert.equal(hasExpectedWritingSystem("Muestra de texto latino.", "bn"), false);
  assert.equal(hasExpectedWritingSystem("বাংলা ভাষার নমুনা", "pl"), false);
  assert.equal(hasExpectedWritingSystem("sample", "xx"), false);
  assert.equal(hasExpectedWritingSystem(SAMPLE_BODIES["pt-escrava-isaura-1875-pd-cc0"], "pt"), true);
  assert.equal(hasExpectedWritingSystem(SAMPLE_BODIES["it-pinocchio-bemporad-1902-pd-cc0"], "it"), true);
  assert.equal(hasExpectedWritingSystem(SAMPLE_BODIES["cs-babicka-1924-pd-cc0"], "cs"), true);
  assert.equal(hasExpectedWritingSystem(SAMPLE_BODIES["uk-kobzar-1840-pd-cc0"], "uk"), true);
  assert.equal(hasExpectedWritingSystem(SAMPLE_BODIES["no-markens-grode-1917-pd-cc0"], "no"), true);
  assert.equal(hasExpectedWritingSystem(SAMPLE_BODIES["sv-bannlyst-1918-pd-cc0"], "sv"), true);
});

test("DATA-163 requires exact source-text imprint evidence when the manifest has no edition note", () => {
  assert.equal(
    hasSourceTextEvidence(
      "BANNLYST\\nALBERT BONNIERS FÖRLAG\\nCopyright. Albert Bonnier 1918.\\nSTOCKHOLM\\nALB BONNIERS BOKTRYCKERI 1918",
      ["Copyright. Albert Bonnier 1918.", "ALB BONNIERS BOKTRYCKERI 1918"]
    ),
    true
  );
  assert.equal(
    hasSourceTextEvidence("BANNLYST\\nALBERT BONNIERS FÖRLAG", ["Copyright. Albert Bonnier 1918."]),
    false
  );
  assert.equal(hasSourceTextEvidence("BANNLYST", []), false);
});

test("DATA-163 GitHub adapter parses only frontmatter and preserves original-language body", () => {
  for (const { record, markdown } of SAMPLES.values()) {
    const parsed = parseSimpleBookFrontmatter(markdown);
    assert.equal(parsed.fields.title, record.title);
    assert.equal(parsed.fields.author, record.author);
    assert.ok(parsed.body.length > 0);
    const prepared = prepareMarkdownBody(parsed.body);
    assert.equal(prepared.startsWith("#"), false);
    assert.ok(Array.from(prepared).length > 10_000);
  }
});

for (const { sampleId } of CATALOG.sources) {
  test("DATA-163 acquires pinned " + sampleId + " into private staging and emits aggregates only", async t => {
    const requests = installFetchFixture(t);
    const workspace = await mkdtemp(join(tmpdir(), "data163-github-" + sampleId + "-"));
    t.after(() => rm(workspace, { recursive: true, force: true }));
    const { record } = SAMPLES.get(sampleId);

    const result = await acquireHumanGithubPdCc0Sample({ sampleId, workspace });

    assert.equal(requests.length, 3);
    assert.equal(result.baseLanguage, record.baseLanguage);
    assert.equal(result.sourceLocale, record.sourceLocale);
    assert.equal(result.targetLanguageTag, record.baseLanguage);
    assert.equal(result.sourceEditionYear, record.sourceEditionYear);
    assert.equal(result.sourceQuality, record.sourceQuality);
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
    assert.equal(reportText.includes(SAMPLE_BODIES[sampleId]), false);
    assert.equal(reportText.includes(record.author), false);
    assert.equal(reportText.includes(record.title), false);
    assert.equal(reportText.includes(record.documentId), false);
  });
}

test("DATA-163 GitHub adapter blocks a CC0 page that omits the source dedication", async t => {
  installFetchFixture(t, { license: "CC BY 4.0; no CC0 dedication." });
  const workspace = await mkdtemp(join(tmpdir(), "data163-github-blocked-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await assert.rejects(
    acquireHumanGithubPdCc0Sample({
      sampleId: "fr-candide-beuchot-1829-pd-cc0",
      workspace
    }),
    /evidencia CC0 está incompleta/u
  );
});

test("DATA-163 GitHub adapter rejects malformed frontmatter without treating the body as metadata", () => {
  assert.throws(
    () => parseSimpleBookFrontmatter("---\ntitle: Missing closing separator\n# text"),
    /frontmatter completo/u
  );
});
