import { createHash } from "node:crypto";
import { assertApprovedNarrativeCorpusSource, assertSha1 } from "./narrative-external-corpus-source-policy.mjs";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseStorySparkQaCsv } from "../../2/scripts/audit-storysparkqa-sample.mjs";

const DATA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../2/data/external-storysparkqa");
const MANIFEST_PATH = path.join(DATA_ROOT, "manifest.json");
function gitBlobSha(bytes) {
  return createHash("sha1").update(Buffer.concat([Buffer.from("blob " + bytes.length + "\0"), bytes])).digest("hex");
}

async function auditStorySparkQaSource() {
  const manifest = JSON.parse(await readFile(MANIFEST_PATH, "utf8"));
  const provenance = assertApprovedNarrativeCorpusSource(manifest, "storysparkqa");
  const expected = new Map([
    ["2/data/external-storysparkqa/peter-rabbit.csv", "4d9a8d23ee6dc26cc0b383f305764ebf1e20ab04"],
    ["2/data/external-storysparkqa/LICENSE", "0266caad24f68936884553b9cc3e2acc7d185b5d"]
  ]);
  const hashes = [];
  for (const entry of manifest.files) {
    if (expected.get(entry.path) !== entry.gitBlobSha) throw new Error("StorySparkQA manifest contains an unexpected source file.");
    assertSha1(entry.gitBlobSha);
    expected.delete(entry.path);
    const filename = path.basename(entry.path);
    const bytes = await readFile(path.join(DATA_ROOT, filename));
    if (bytes.length !== entry.bytes || gitBlobSha(bytes) !== entry.gitBlobSha) {
      throw new Error("StorySparkQA source bytes do not match the pinned manifest: " + filename);
    }
    if (filename === "LICENSE") {
      const notice = bytes.toString("utf8");
      if (!notice.startsWith("MIT License") || !notice.includes("Copyright (c) 2024 Jiaju Chen")) throw new Error("StorySparkQA MIT notice is incomplete.");
    }
    hashes.push(filename + ":" + createHash("sha256").update(bytes).digest("hex"));
  }
  if (expected.size) throw new Error("StorySparkQA manifest is missing a required source file.");
  const csv = await readFile(path.join(DATA_ROOT, "peter-rabbit.csv"), "utf8");
  const rows = parseStorySparkQaCsv(csv);
  if (rows.length !== 19 || new Set(rows.map(row => row.section_id)).size !== 9) throw new Error("StorySparkQA row/section count differs from the reviewed manifest.");
  return Object.freeze({
    datasetId: manifest.datasetId, revision: manifest.sourceRevision, language: "en",
    license: "MIT", qaPairCount: rows.length, sectionCount: new Set(rows.map(row => row.section_id)).size,
    checksumSha256: createHash("sha256").update(hashes.sort().join("\n"), "utf8").digest("hex"),
    provenance: Object.freeze(provenance)
  });
}

export async function loadStorySparkQaGoldCases() {
  const audit = await auditStorySparkQaSource();
  const csv = await readFile(path.join(DATA_ROOT, "peter-rabbit.csv"), "utf8");
  const rows = parseStorySparkQaCsv(csv);
  const sectionMap = new Map();
  for (const row of rows) {
    if (!sectionMap.has(row.section_id)) sectionMap.set(row.section_id, row.section_text);
  }
  const sections = [...sectionMap.entries()]
    .map(([sectionId, sectionText]) => ({ sectionId, sectionOrder: Number(sectionId), sectionText }))
    .sort((a, b) => a.sectionOrder - b.sectionOrder || a.sectionId.localeCompare(b.sectionId));
  const fullStoryText = sections.map(section => section.sectionText).join("\n\n");
  const cases = rows.map((row, index) => Object.freeze({
    caseId: "peter-rabbit-qa-" + String(index + 1).padStart(3, "0"),
    datasetId: audit.datasetId,
    storyId: "peter-rabbit",
    language: "en",
    sectionId: row.section_id,
    sectionOrder: Number(row.section_id),
    sectionText: row.section_text,
    fullStoryText,
    conceptWordIndex: Number(row.word_id),
    question: row.question,
    answer: row.answer,
    knowledgeTriple: Object.freeze({
      subject: row["concept(sub)"],
      relation: row.relation,
      object: row.obj
    }),
    requiresExternalKnowledge: true
  }));
  return Object.freeze({
    audit,
    sections: Object.freeze(sections),
    cases: Object.freeze(cases),
    fullStoryText
  });
}

export async function evaluateStorySparkQaSample() {
  const loaded = await loadStorySparkQaGoldCases();
  return Object.freeze({
    status: "storysparkqa-contextual-qa-benchmark-loaded",
    datasetId: loaded.audit.datasetId,
    language: "en",
    storyCount: 1,
    sectionCount: loaded.sections.length,
    qaPairCount: loaded.cases.length,
    knowledgeTripleCount: loaded.cases.length,
    predictionScoringReady: true,
    modelPredictionsEvaluated: false,
    limitations: Object.freeze([
      "This is one English story with 19 expert-authored external-knowledge QA pairs.",
      "No COMPRENSIÓN-30 predictions were supplied; no model accuracy is claimed.",
      "Independent adjudication of third-party annotations remains pending."
    ])
  });
}


// COMPRENSIÓN-30-specific source gate: only the exact reviewed StorySparkQA release is admitted.
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    await evaluateStorySparkQaSample();
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 9;
  }
}
