import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AREA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_ROOT = path.join(AREA_ROOT, "data", "external-storysparkqa");
const MANIFEST_PATH = path.join(DATA_ROOT, "manifest.json");
const SHA1 = /^[a-f0-9]{40}$/u;

function gitBlobSha(bytes) {
  return createHash("sha1").update(Buffer.concat([Buffer.from("blob " + bytes.length + "\0"), bytes])).digest("hex");
}

export function parseStorySparkQaCsv(input) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  let afterQuote = false;
  let fieldStarted = false;
  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
        afterQuote = true;
      } else {
        field += character;
      }
    } else if (afterQuote) {
      if (character === ",") {
        row.push(field);
        field = "";
        afterQuote = false;
        fieldStarted = false;
      } else if (character === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        afterQuote = false;
        fieldStarted = false;
      } else if (character === "\r" && input[index + 1] === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        afterQuote = false;
        fieldStarted = false;
        index += 1;
      } else {
        throw new Error("StorySparkQA CSV contains characters after a closing quote.");
      }
    } else if (character === '"') {
      if (fieldStarted || field.length > 0) throw new Error("StorySparkQA CSV contains a quote inside an unquoted field.");
      quoted = true;
      fieldStarted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
      fieldStarted = false;
    } else if (character === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      fieldStarted = false;
    } else if (character === "\r" && input[index + 1] === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      fieldStarted = false;
      index += 1;
    } else if (character === "\r") {
      throw new Error("StorySparkQA CSV contains a bare carriage return.");
    } else {
      field += character;
      fieldStarted = true;
    }
  }
  if (quoted) throw new Error("StorySparkQA CSV ends inside a quoted field.");
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  if (rows.length < 2) throw new Error("StorySparkQA CSV has no QA rows.");
  const headers = rows[0];
  const expected = ["section_id", "section_text", "word_id", "concept(sub)", "relation", "obj", "question", "answer"];
  if (JSON.stringify(headers) !== JSON.stringify(expected)) throw new Error("Unexpected StorySparkQA CSV schema.");
  return rows.slice(1).filter(values => values.some(value => value.length > 0)).map(values => {
    if (values.length !== headers.length) throw new Error("StorySparkQA CSV row has an invalid column count.");
    return Object.freeze(Object.fromEntries(headers.map((header, index) => [header, values[index]])));
  });
}

/**
 * Audits the StorySparkQA sample's MIT notice, underlying-work review,
 * source revision, CSV structure and exact source bytes. It emits metadata only.
 */
export async function auditStorySparkQaSample() {
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  if (manifest.datasetId !== "storysparkqa-peter-rabbit-en" ||
      manifest.dataset !== "StorySparkQA" ||
      manifest.sourceRepository !== "https://github.com/neuhai/StorySparkQA" ||
      !SHA1.test(manifest.sourceRevision ?? "") ||
      manifest.datasetLicense?.id !== "MIT" ||
      manifest.datasetLicense?.noticeRequired !== true ||
      manifest.datasetLicense?.copyright !== "Copyright (c) 2024 Jiaju Chen" ||
      manifest.sourceWork?.title !== "The Tale of Peter Rabbit" ||
      manifest.sourceWork?.author !== "Beatrix Potter" ||
      manifest.sourceWork?.authorDeathYear !== 1943 ||
      manifest.sourceWork?.firstPublicationYear !== 1902 ||
      manifest.sourceWork?.projectGutenbergEbook !== 14304 ||
      !manifest.sourceWork?.territoryReview?.includes("BR") ||
      manifest.sourceWork?.publicDomainInBrazilFrom !== "2014-01-01" ||
      manifest.language !== "en" ||
      manifest.records?.qaPairs !== 19 ||
      manifest.records?.sections !== 9 ||
      !Array.isArray(manifest.files) || manifest.files.length !== 2) {
    throw new Error("StorySparkQA manifest does not satisfy the reviewed source/license contract.");
  }

  const expected = new Map([
    ["2/data/external-storysparkqa/peter-rabbit.csv", "4d9a8d23ee6dc26cc0b383f305764ebf1e20ab04"],
    ["2/data/external-storysparkqa/LICENSE", "0266caad24f68936884553b9cc3e2acc7d185b5d"]
  ]);
  const verifiedFiles = [];
  for (const entry of manifest.files) {
    if (expected.get(entry.path) !== entry.gitBlobSha || !SHA1.test(entry.gitBlobSha ?? "") ||
        !Number.isSafeInteger(entry.bytes) || entry.bytes < 1) {
      throw new Error("StorySparkQA manifest contains an unexpected file entry.");
    }
    expected.delete(entry.path);
    const absolute = path.resolve(AREA_ROOT, entry.path.slice("2/".length));
    if (!absolute.startsWith(DATA_ROOT + path.sep)) throw new Error("StorySparkQA file escaped its data directory.");
    const bytes = await readFile(absolute);
    const actualGitBlobSha = gitBlobSha(bytes);
    if (bytes.length !== entry.bytes || actualGitBlobSha !== entry.gitBlobSha) {
      throw new Error("StorySparkQA source file failed byte-length or Git blob SHA verification: " + entry.path);
    }
    if (entry.path.endsWith("/LICENSE")) {
      const notice = bytes.toString("utf8");
      if (!notice.startsWith("MIT License") || !notice.includes("Copyright (c) 2024 Jiaju Chen")) {
        throw new Error("StorySparkQA MIT license notice is incomplete.");
      }
    }
    verifiedFiles.push(Object.freeze({
      path: entry.path,
      bytes: bytes.length,
      gitBlobSha: actualGitBlobSha,
      sha256: createHash("sha256").update(bytes).digest("hex")
    }));
  }
  if (expected.size !== 0) throw new Error("StorySparkQA manifest is missing a required source file.");

  const csv = await readFile(path.join(DATA_ROOT, "peter-rabbit.csv"), "utf8");
  const rows = parseStorySparkQaCsv(csv);
  const sections = new Map();
  for (const row of rows) {
    if (!row.section_id || !row.section_text.trim() || !/^\d+$/u.test(row.word_id) ||
        !row["concept(sub)"].trim() || !row.relation.trim() || !row.obj.trim() ||
        !row.question.trim() || !row.answer.trim()) {
      throw new Error("StorySparkQA contains an incomplete or malformed QA annotation.");
    }
    const previous = sections.get(row.section_id);
    if (previous !== undefined && previous !== row.section_text) {
      throw new Error("StorySparkQA has conflicting text for a repeated section ID.");
    }
    sections.set(row.section_id, row.section_text);
  }
  const summary = {
    qaPairs: rows.length,
    conceptSurfaceMatchCount: rows.filter(row => row.section_text.toLocaleLowerCase("en").includes(row["concept(sub)"].toLocaleLowerCase("en"))).length,
    conceptSurfaceMismatchCount: rows.filter(row => !row.section_text.toLocaleLowerCase("en").includes(row["concept(sub)"].toLocaleLowerCase("en"))).length,
    sections: sections.size,
    uniqueConcepts: new Set(rows.map(row => row["concept(sub)"])).size,
    relationTypes: new Set(rows.map(row => row.relation)).size
  };
  if (summary.qaPairs !== manifest.records.qaPairs || summary.sections !== manifest.records.sections ||
      summary.uniqueConcepts !== manifest.records.uniqueConcepts || summary.relationTypes !== manifest.records.relationTypes) {
    throw new Error("StorySparkQA observed counts do not match the provenance manifest.");
  }
  const readme = await readFile(path.join(DATA_ROOT, "README.md"), "utf8");
  if (!readme.includes("CC BY") && !readme.includes("MIT") ||
      !readme.includes("Project Gutenberg") ||
      !readme.includes("Lei 9.610/1998")) {
    throw new Error("StorySparkQA attribution or underlying-work review is missing from README.");
  }
  return Object.freeze({
    status: "storysparkqa-sample-license-and-integrity-audited",
    datasetId: manifest.datasetId,
    sourceRevision: manifest.sourceRevision,
    datasetLicense: manifest.datasetLicense.id,
    underlyingWork: manifest.sourceWork.title,
    underlyingWorkPublicDomainInBrazilFrom: manifest.sourceWork.publicDomainInBrazilFrom,
    counts: Object.freeze(summary),
    files: Object.freeze(verifiedFiles),
    limitations: Object.freeze([
      "Only one English story is included; not multilingual coverage.",
      "Dataset maintainers describe the QA pairs as expert-created; independent project adjudication remains pending.",
      "A concept may be a canonicalized form not literally present in its section text; word_id and concept labels require language-aware tokenization/normalization before alignment is asserted.",
      "This audit verifies license metadata and sample integrity, not COMPRENSIÓN-30 answer accuracy."
    ])
  });
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  if (!process.argv.slice(2).some(argument => argument === "--help" || argument === "-h")) {
    assertExternalCorpusOperationDisabled("audit-storysparkqa-sample.mjs");
  }
  try {
    process.stdout.write(JSON.stringify(await auditStorySparkQaSample(), null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 1;
  }
}
