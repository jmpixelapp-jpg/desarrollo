import { assertExternalCorpusOperationDisabled } from "../../1/scripts/external-corpus-policy.mjs";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { auditStorySparkQaSample, parseStorySparkQaCsv } from "../../2/scripts/audit-storysparkqa-sample.mjs";

const DATA_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../2/data/external-storysparkqa");

export async function loadStorySparkQaGoldCases() {
  assertExternalCorpusOperationDisabled("StorySparkQA evaluation");
  const audit = await auditStorySparkQaSample();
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
  assertExternalCorpusOperationDisabled("StorySparkQA evaluation");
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


// Reference-only policy: legacy external QA cases remain quarantined.
if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  try {
    await evaluateStorySparkQaSample();
  } catch (error) {
    process.stderr.write(String(error?.message ?? error) + "\n");
    process.exitCode = 9;
  }
}
