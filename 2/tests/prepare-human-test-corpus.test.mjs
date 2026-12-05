import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  DATA30_PREPARATION_VERSION,
  prepareHumanTestCorpusWorkspace,
  derivePreparedText,
  splitGraphemeSafeChunks,
  splitParagraphs,
  findLineInitialDashCandidates,
  findDuplicateParagraphGroups
} from "../scripts/prepare-human-test-corpus.mjs";

test("DATA-30 creates a derived NFC/LF text without changing its source string", () => {
  const source = "Cafe\u0301\r\n\r\nDeuxième paragraphe.\r";
  const prepared = derivePreparedText(source);
  assert.equal(source.includes("Cafe\u0301"), true);
  assert.equal(source.includes("\r\n"), true);
  assert.equal(prepared, "Café\n\nDeuxième paragraphe.\n");
  assert.equal(DATA30_PREPARATION_VERSION, "1.0.0");
});

test("DATA-30 paragraph preparation preserves text while identifying blank-line boundaries", () => {
  const text = "First paragraph.\n\nSecond paragraph with “quoted words.”\n\nThird.";
  const paragraphs = splitParagraphs(text);
  assert.equal(paragraphs.length, 3);
  assert.equal(paragraphs[0].text, "First paragraph.");
  assert.equal(paragraphs[1].text, "Second paragraph with “quoted words.”");
  assert.equal(paragraphs[2].text, "Third.");
  assert.equal(text.slice(paragraphs[1].start, paragraphs[1].end), paragraphs[1].text);
});

test("DATA-30 chunks at grapheme boundaries and never split a combining sequence", () => {
  const text = "a\u0301b👨‍👩‍👧‍👦c";
  const chunks = splitGraphemeSafeChunks(text, 7);
  assert.deepEqual(chunks.map(item => item.text).join(""), text);
  for (const chunk of chunks) {
    assert.ok(chunk.end >= chunk.start);
    assert.ok(chunk.text.length > 0);
  }
  assert.equal(chunks.some(item => item.text.endsWith("a")), false);
  assert.equal(chunks.some(item => item.text.startsWith("\u0301")), false);
});

test("DATA-30 rejects NUL and invalid limits before preparing text", () => {
  assert.throws(() => derivePreparedText("a\u0000b"), /NUL/u);
  assert.throws(() => splitGraphemeSafeChunks("text", 0), /no son válidos/u);
});

test("DATA-30 preserves ambiguous dialogue turn markers without inventing speakers", () => {
  const text = "—¿Vienes mañana?\n–Sí, después del trabajo.\n- This is a list item.";
  const candidates = findLineInitialDashCandidates(text);
  assert.equal(candidates.length, 2);
  assert.equal(candidates[0].classification, "possible-dialogue-or-list-marker");
  assert.equal(candidates[0].text, "¿Vienes mañana?");
  assert.equal(candidates[1].text, "Sí, después del trabajo.");
  assert.equal(Object.hasOwn(candidates[0], "speaker"), false);
});

test("DATA-30 finds exact duplicate paragraphs and preserves their ordinals", () => {
  const paragraphs = splitParagraphs("Repeated line.\n\nOther line.\n\nRepeated line.");
  const groups = findDuplicateParagraphGroups(paragraphs);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].paragraphOrdinals, [0, 2]);
  assert.equal(groups[0].duplicateOccurrenceCount, 1);
  assert.match(groups[0].textSha256, /^[a-f0-9]{64}$/u);
});

test("DATA-30 preserves CC BY-SA attribution and flags an incomplete transcription", async t => {
  const workspace = await mkdtemp(join(tmpdir(),"data30-prepared-cc-by-sa-"));
  t.after(() => rm(workspace,{recursive:true,force:true}));
  await mkdir(join(workspace,"texts","id"),{recursive:true});
  const source = [
    "Bab pertama. Hidjo membaca surat di rumah.",
    "",
    "Bab kedua. Mereka berbicara tentang perjalanan dan sekolah."
  ].join("\\n");
  const bytes = Buffer.from(source,"utf8");
  const sourcePath = "texts/id/student-hidjo.txt";
  await writeFile(join(workspace,sourcePath),bytes,{flag:"wx",mode:0o600});
  const attribution = "Marco Kartodikromo, Student Hidjo (1919), Indonesian Wikisource revision 197237, CC BY-SA 4.0; normalized for private DATA-30 testing.";
  const manifest = {
    schemaVersion:"1.0.0",
    corpusId:"AREA2-HUMAN-PD-CC0-TEST-CORPUS",
    purpose:"internal-tests-only",
    rightsScope:"per-work-edition-transcription-and-jurisdiction",
    usage:{testOnly:true,product:false,training:false,gold:false,redistribution:false},
    resources:[{
      documentId:"DATA163-ID-STUDENT-HIDJO",
      sourceWorkId:"STUDENT-HIDJO-1919",
      author:"Marco Kartodikromo",
      title:"Student Hidjo",
      sourceProvider:"Indonesian Wikisource",
      baseLanguage:"id",
      languageTag:"id",
      originalLanguageTag:"id",
      family:"literary-corpus",
      sourcePageUrl:"https://id.wikisource.org/wiki/Student_Hidjo",
      sourceWorkUrl:"https://id.wikisource.org/wiki/Student_Hidjo",
      license:"CC-BY-SA-4.0",
      attribution,
      sourceQuality:"known-incomplete-5-chapter-transcription",
      sourceQualityNote:"Five chapter entries currently visible; incomplete source.",
      expectedCompleteness:"known-incomplete-transcription",
      rights:{
        status:"approved",workStatus:"approved",editionStatus:"approved",transcriptionStatus:"approved",
        workBasis:"public-domain",editionBasis:"public-domain",transcriptionBasis:"CC-BY-SA-4.0",
        license:"CC-BY-SA-4.0",attribution,reviewerReference:"TEST-BY-SA",
        jurisdictionCode:"BR",
        legalBasis:"Synthetic fixture only; work PD in BR, transcription CC BY-SA 4.0.",
        evidenceUrl:"https://id.wikisource.org/wiki/Student_Hidjo",
        reviewedAt:"2026-12-05T00:00:00Z"
      },
      usage:{testOnly:true,product:false,training:false,gold:false,redistribution:false},
      retrieval:{retrievedAt:"2026-12-05T00:00:00Z",relativePath:sourcePath,byteLength:bytes.length,
        sha256:createHash("sha256").update(bytes).digest("hex")}
    }]
  };
  await writeFile(join(workspace,"manifest.json"),JSON.stringify(manifest)+"\\n",{flag:"wx",mode:0o600});
  const result = await prepareHumanTestCorpusWorkspace({workspace});
  assert.equal(result.status,"prepared");
  assert.equal(result.preparedDocumentCount,1);
  assert.equal(result.qualityWarningDocumentCount,1);
  const jsonl = await readFile(join(workspace,"prepared","data30-prepared-v1.jsonl"),"utf8");
  const record = JSON.parse(jsonl.trim());
  assert.equal(record.document.license,"CC-BY-SA-4.0");
  assert.equal(record.document.attribution,attribution);
  assert.equal(record.document.expectedCompleteness,"known-incomplete-transcription");
  assert.equal(record.diagnostics.sourceCompletenessStatus,"known-incomplete");
  assert.equal(record.diagnostics.qualityStatus,"review-recommended");
  assert.ok(record.diagnostics.qualityWarnings.some(x=>/transcripción incompleta/u.test(x)));
  assert.equal(record.source.sha256,createHash("sha256").update(bytes).digest("hex"));
});
