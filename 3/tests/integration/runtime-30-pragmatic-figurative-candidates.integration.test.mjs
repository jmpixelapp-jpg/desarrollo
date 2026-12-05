import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { processLanguageDocument } from "../../../1/dist/index.js";
import { analyzeMultilingualPragmaticFigurativeCandidates } from "../../dist/multilingual-pragmatic-figurative-candidate-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const SOURCES = [
  "1/data/own-language-packs/drafts/own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl",
  "1/data/own-language-packs/drafts/own-original-pragmatics-warning-reassurance-60-v0.1.0.jsonl",
  "1/data/own-language-packs/drafts/own-original-register-contrast-60-v0.1.0.jsonl",
  "1/data/own-language-packs/drafts/own-original-simile-metaphor-60-v0.1.0.jsonl"
];

async function loadAllRows() {
  const batches = await Promise.all(SOURCES.map(async sourcePath => {
    const text = await readFile(resolve(root, sourcePath), "utf8");
    return text.trim().split(/\r?\n/u).map(line => JSON.parse(line));
  }));
  return batches.flat();
}

function sourceText(row) {
  if (row.responseTurn?.text) return row.responseTurn.text;
  if (row.utterance?.text) return row.utterance.text;
  if (typeof row.sentence === "string") return row.sentence;
  return row.sentence?.text;
}

function processThroughRuntime(row, text) {
  const runtime = processLanguageDocument({
    projectId: "runtime-30-pragmatics-figurative-e2e",
    documentId: row.entryId,
    revision: 2,
    fileName: row.entryId + ".txt",
    bytes: new TextEncoder().encode(text),
    languageTag: row.languageTag
  });
  assert.ok(runtime && (runtime.status === "complete" || runtime.status === "partial"), row.entryId);
  assert.equal(runtime.source.reconstructionExact, true, row.entryId);
  assert.equal(runtime.document.integrity.reconstructionExact, true, row.entryId);
  assert.equal(runtime.document.text, text, row.entryId);
  assert.equal(runtime.language.canonicalTag, row.languageTag, row.entryId);
  return {
    status: runtime.status,
    snapshot: {
      projectId: runtime.source.projectId,
      documentId: runtime.source.documentId,
      revision: runtime.source.revision,
      language: row.languageCode,
      text: runtime.document.text,
      sourceFormat: "txt"
    }
  };
}

test("RUNTIME-30 feeds all 240 original speech-act, register and figurative drafts into Area 3", async () => {
  const rows = await loadAllRows();
  assert.equal(rows.length, 240);
  const byLanguage = new Map();
  const counts = { speechAct: 0, register: 0, figurative: 0, partialRuntime: 0 };
  for (const row of rows) {
    assert.equal(row.review.nativeSpeakerStatus, "pending", row.entryId);
    assert.equal(row.review.goldStatus, "not-gold", row.entryId);
    assert.equal(row.packageIntegration, false, row.entryId);
    const text = sourceText(row);
    assert.equal(typeof text, "string", row.entryId);

    const runtime = processThroughRuntime(row, text);
    if (runtime.status === "partial") counts.partialRuntime++;
    const report = analyzeMultilingualPragmaticFigurativeCandidates({
      snapshot: runtime.snapshot,
      drafts: [row]
    });
    assert.equal(report.productionEligible, false, row.entryId);
    assert.equal(report.language, row.languageCode, row.entryId);
    assert.equal(report.counts.suppliedDrafts, 1, row.entryId);
    assert.equal(report.humanReviewQueue.length, 1, row.entryId);
    if (row.entryId === "own-20261202-pragmatics-acceptance-commitment-id-001") {
      assert.equal(report.pragmaticCandidates.length, 1, "the standalone Indonesian cue must not match inside saya");
      assert.equal(report.pragmaticCandidates[0].markedSpans.length, 1);
      assert.equal(report.pragmaticCandidates[0].sourceEntryId, row.entryId);
      assert.deepEqual(
        {
          start: report.pragmaticCandidates[0].markedSpans[0].evidence.start,
          end: report.pragmaticCandidates[0].markedSpans[0].evidence.end,
          excerpt: report.pragmaticCandidates[0].markedSpans[0].evidence.excerpt
        },
        { start: 0, end: 2, excerpt: "Ya" }
      );
    }
    assert.equal(report.humanReviewQueue[0].goldStatus, "not-gold", row.entryId);
    assert.equal(report.humanReviewQueue[0].admittedToProduct, false, row.entryId);
    for (const item of [
      ...report.pragmaticCandidates.flatMap(candidate => [
        candidate.sourceEvidence,
        ...candidate.markedSpans.map(span => span.evidence)
      ]),
      ...report.figurativeCandidates.flatMap(candidate => [
        candidate.sourceEvidence,
        candidate.figurativeEvidence,
        candidate.tenorEvidence,
        candidate.vehicleEvidence,
        ...(candidate.comparisonMarkerEvidence ? [candidate.comparisonMarkerEvidence] : [])
      ])
    ]) {
      assert.equal(runtime.snapshot.text.slice(item.start, item.end), item.excerpt, row.entryId);
    }

    if (row.family === "literary-figurative-language") {
      counts.figurative++;
      assert.equal(report.figurativeCandidates.length, 1, row.entryId);
    } else {
      assert.equal(report.pragmaticCandidates.length, 1, row.entryId);
      if (row.family === "literary-pragmatics-register-and-politeness") counts.register++;
      else counts.speechAct++;
    }
    byLanguage.set(row.languageCode, (byLanguage.get(row.languageCode) ?? 0) + 1);
  }

  assert.deepEqual([...byLanguage.keys()].sort(), [
    "ar","bn","cs","da","de","el","en","es","fa","fr","he","hi","id","it","ja",
    "ko","nl","no","pl","pt","ro","ru","sv","ta","th","tr","uk","ur","vi","zh"
  ]);
  for (const language of byLanguage.keys()) assert.equal(byLanguage.get(language), 8, language);
  assert.deepEqual(counts, {
    speechAct: 120,
    register: 60,
    figurative: 60,
    partialRuntime: counts.partialRuntime
  });
});
