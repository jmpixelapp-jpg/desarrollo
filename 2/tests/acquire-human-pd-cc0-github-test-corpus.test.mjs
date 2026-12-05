import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import test from "node:test";
import {
  acquireHumanGithubPdCc0Sample,
  assessExpectedSourceScript,
  parseSimpleBookFrontmatter,
  prepareMarkdownBody
} from "../scripts/acquire-human-pd-cc0-github-test-corpus.mjs";

const CATALOG = JSON.parse(await readFile(
  new URL("../data/human-test-corpus/verified-github-source-catalog.json", import.meta.url),
  "utf8"
));
const SCRIPT_FIXTURES = Object.freeze({
  Latin: "The original text records people, places, work and memory. ",
  Han: "漢字中文內容記錄村落人民的生活與歷史。",
  Japanese: "日本語の文章には漢字かなカタカナが含まれています。",
  Hangul: "한국어 문장은 사람과 장소와 일상의 이야기를 기록합니다. ",
  Cyrillic: "Русский текст описывает людей, места, историю и повседневную жизнь. ",
  Greek: "Το ελληνικό κείμενο περιγράφει ανθρώπους, τόπους και την καθημερινή ζωή. ",
  Arabic: "هذا نص عربي يصف الناس والأماكن والحياة اليومية والتاريخ. ",
  Hebrew: "זהו טקסט בעברית המתאר אנשים מקומות וחיי היום יום. ",
  Devanagari: "यह हिंदी पाठ लोगों स्थानों और दैनिक जीवन का वर्णन करता है।",
  Bengali: "এই বাংলা লেখা মানুষ স্থান এবং দৈনন্দিন জীবনের কথা বলে।",
  Thai: "ข้อความภาษาไทยนี้บรรยายผู้คน สถานที่ และชีวิตประจำวัน",
  Tamil: "இந்த தமிழ் உரை மக்கள் இடங்கள் மற்றும் அன்றாட வாழ்க்கையை விவரிக்கிறது."
});

const LANGUAGE_SCRIPT_FIXTURES = Object.freeze({
  en: "Latin", zh: "Han", es: "Latin", fr: "Latin", de: "Latin",
  ru: "Cyrillic", ja: "Japanese", pt: "Latin", it: "Latin", ar: "Arabic",
  ko: "Hangul", nl: "Latin", hi: "Devanagari", bn: "Bengali",
  ur: "Arabic", tr: "Latin", pl: "Latin", sv: "Latin", fa: "Arabic",
  id: "Latin", vi: "Latin", el: "Greek", he: "Hebrew", uk: "Cyrillic",
  ro: "Latin", cs: "Latin", th: "Thai", da: "Latin", no: "Latin", ta: "Tamil"
});


const CC0_LICENSE = [
  "# Content license",
  "CC0 1.0 Universal Public Domain Dedication",
  "The dedication covers what this repository contributes: the curation, arrangement, frontmatter metadata, the markdown rendition of each text, and the accompanying notes.",
  "The dedication cannot reach rights this repository does not hold, and does not claim to.",
  "Full legal text: https://creativecommons.org/publicdomain/zero/1.0/legalcode"
].join("\n");

const ORIGINAL_SAMPLE_BODIES = {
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
  "pt-memorias-posthumas-1881-pd-cc0": (
    "A comunidade reuniu os seus registos e descreveu com atenção as mudanças observadas ao longo do caminho. " +
    "Cada pessoa apresentou os factos, distinguiu as dúvidas das certezas e propôs uma forma responsável de continuar o trabalho. "
  ).repeat(180),
  "it-i-canti-leopardi-1920-pd-cc0": (
    "La memoria del viaggio rimase nei quaderni, dove ogni osservazione era registrata con precisione e cura. " +
    "I compagni confrontarono le testimonianze, distinsero i fatti dalle ipotesi e conservarono le differenze tra le voci. "
  ).repeat(180),
};

function sampleBodyForRecord(record) {
  const supplied = ORIGINAL_SAMPLE_BODIES[record.sampleId];
  if (supplied) return supplied;
  const scriptName = LANGUAGE_SCRIPT_FIXTURES[record.baseLanguage];
  const fixture = SCRIPT_FIXTURES[scriptName];
  if (!fixture) throw new Error("No existe fixture de escritura para " + record.baseLanguage);
  const minimum = record.minimumCodePoints ?? 10_000;
  const fixtureLength = Array.from(fixture).length;
  return fixture.repeat(Math.ceil((minimum + 500) / fixtureLength));
}
const SAMPLE_BODIES = Object.fromEntries(CATALOG.sources.map(record =>
  [record.sampleId, sampleBodyForRecord(record)]
));
const SAMPLES = new Map(CATALOG.sources.map(record => {
  const sourceNote = record.sourceNoteIncludes.join(" ");
  const book = { ...record.manifestBook };
  if (sourceNote && !book.source_note) book.source_note = sourceNote;
  const markdown = [
    "---",
    ...Object.entries(record.expectedFrontmatter).map(([key,value]) => key + ": " + JSON.stringify(String(value))),
    "---",
    "",
    "# " + record.title,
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

test("DATA-163 GitHub adapter parses only frontmatter and preserves original-language body", () => {
  for (const { record, markdown } of SAMPLES.values()) {
    const parsed = parseSimpleBookFrontmatter(markdown);
    assert.equal(parsed.fields.title, record.title);
    assert.equal(parsed.fields.author, record.author);
    assert.ok(parsed.body.length > 0);
    const prepared = prepareMarkdownBody(parsed.body);
    assert.equal(prepared.startsWith("#"), false);
    assert.ok(Array.from(prepared).length >= (record.minimumCodePoints ?? 10_000));
  }
});

for (const sampleId of CATALOG.sources.map(record => record.sampleId)) {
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
    assert.equal(result.sourceScriptEvidence.matched, true);
    assert.ok(result.sourceScriptEvidence.matchedCodePoints >= result.sourceScriptEvidence.minimumExpectedCodePoints);
    assert.ok(result.observedCodePoints >= (record.minimumCodePoints ?? 10_000));
    assert.equal(result.report.auditStatus, "passed");
    assert.equal(result.report.resourceCount, 1);
    assert.equal(result.report.representedBaseLanguageCount, 1);
    assert.equal(result.report.representedTargetTagCount, 1);
    assert.equal(result.report.completeDocumentCount, 1);
    assert.equal(result.report.partialDocumentCount, 0);
    assert.equal(result.report.usage.data30Admission, false);
    assert.equal(result.report.usage.comprehension30, "VALIDATION_ONLY");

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


test("DATA-184 source-script preflight has an explicit profile for all 30 base languages", () => {
  assert.equal(Object.keys(LANGUAGE_SCRIPT_FIXTURES).length, 30);
  for (const [language, fixtureName] of Object.entries(LANGUAGE_SCRIPT_FIXTURES)) {
    const text = SCRIPT_FIXTURES[fixtureName].repeat(40);
    const evidence = assessExpectedSourceScript(text, language);
    assert.equal(evidence.matched, true, language + " should accept its expected writing system");
    assert.ok(evidence.matchedCodePoints >= evidence.minimumExpectedCodePoints, language);
    assert.ok(evidence.expectedScripts.length > 0, language);
  }
});

test("DATA-184 Japanese accepts Han and kana as a combined original writing system", () => {
  const evidence = assessExpectedSourceScript(SCRIPT_FIXTURES.Japanese.repeat(40), "ja");
  assert.deepEqual(evidence.expectedScripts, ["Han", "Hiragana", "Katakana"]);
  assert.equal(evidence.matched, true);
});

test("DATA-184 rejects the wrong script and isolated incidental characters", () => {
  const latinText = SCRIPT_FIXTURES.Latin.repeat(100);
  assert.equal(assessExpectedSourceScript(latinText, "ru").matched, false);
  assert.equal(assessExpectedSourceScript(latinText + "漢", "zh").matched, false);
  assert.equal(assessExpectedSourceScript(SCRIPT_FIXTURES.Arabic.repeat(100), "fa").matched, true);
});

test("DATA-184 rejects empty text and language codes outside the 30-language catalog", () => {
  assert.throws(() => assessExpectedSourceScript("", "en"), /no vacía/u);
  assert.throws(() => assessExpectedSourceScript("text", "xx"), /30 idiomas/u);
});
