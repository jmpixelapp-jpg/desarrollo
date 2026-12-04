import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeMultilingualPragmaticFigurativeCandidates } from "../dist/multilingual-pragmatic-figurative-candidate-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const LANGUAGES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];
const SOURCES = [
  {
    name: "acceptance-refusal",
    path: "1/data/own-language-packs/drafts/own-original-pragmatics-acceptance-refusal-60-v0.1.0.jsonl"
  },
  {
    name: "warning-reassurance",
    path: "1/data/own-language-packs/drafts/own-original-pragmatics-warning-reassurance-60-v0.1.0.jsonl"
  },
  {
    name: "register-contrast",
    path: "1/data/own-language-packs/drafts/own-original-register-contrast-60-v0.1.0.jsonl"
  },
  {
    name: "simile-metaphor",
    path: "1/data/own-language-packs/drafts/own-original-simile-metaphor-60-v0.1.0.jsonl"
  }
];

async function loadSource(source) {
  const file = resolve(root, source.path);
  const text = await readFile(file, "utf8");
  return text.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

function getText(row) {
  if (row.responseTurn?.text) return row.responseTurn.text;
  if (row.utterance?.text) return row.utterance.text;
  if (typeof row.sentence === "string") return row.sentence;
  return row.sentence?.text;
}

function snapshot(row, text) {
  return {
    projectId: "area-3-pragmatic-figurative-tests",
    documentId: row.entryId,
    revision: 1,
    language: row.languageCode,
    text,
    sourceFormat: "txt"
  };
}

function allSpanRecords(report) {
  return [
    ...report.pragmaticCandidates.flatMap(candidate => [
      { name: "source", evidence: candidate.sourceEvidence },
      ...candidate.markedSpans
    ]),
    ...report.figurativeCandidates.flatMap(candidate => [
      { name: "source", evidence: candidate.sourceEvidence },
      { name: "figurative", evidence: candidate.figurativeEvidence },
      { name: "tenor", evidence: candidate.tenorEvidence },
      { name: "vehicle", evidence: candidate.vehicleEvidence },
      ...(candidate.comparisonMarkerEvidence
        ? [{ name: "comparison-marker", evidence: candidate.comparisonMarkerEvidence }]
        : [])
    ]),
    ...report.humanReviewQueue.map(task => ({ name: "review-task", evidence: task.evidence }))
  ];
}

test("the four original pragmatic/figurative registers contain 240 drafts across all 30 languages", async () => {
  const loaded = await Promise.all(SOURCES.map(loadSource));
  for (let index = 0; index < SOURCES.length; index++) {
    assert.equal(loaded[index].length, 60, SOURCES[index].name);
    assert.deepEqual([...new Set(loaded[index].map(row => row.languageCode))].sort(), [...LANGUAGES].sort());
  }
  for (const language of LANGUAGES) {
    let total = 0;
    for (const rows of loaded) {
      const local = rows.filter(row => row.languageCode === language);
      assert.equal(local.length, 2, language);
      assert.ok(local.every(row => row.review.nativeSpeakerStatus === "pending"), language + ": native review pending");
      assert.ok(local.every(row => row.review.goldStatus === "not-gold"), language + ": not gold");
      assert.ok(local.every(row => row.packageIntegration === false), language + ": not admitted to product");
      total += local.length;
    }
    assert.equal(total, 8, language + ": 8 pragmatic/figurative drafts");
  }
});

test("validates every original speech-act, register and figurative span for all 240 drafts", async () => {
  const loaded = await Promise.all(SOURCES.map(loadSource));
  let speechActs = 0;
  let registerCases = 0;
  let figurativeCases = 0;
  for (let sourceIndex = 0; sourceIndex < SOURCES.length; sourceIndex++) {
    for (const row of loaded[sourceIndex]) {
      const text = getText(row);
      assert.equal(typeof text, "string", row.entryId);
      const report = analyzeMultilingualPragmaticFigurativeCandidates({
        snapshot: snapshot(row, text),
        drafts: [row]
      });
      assert.equal(report.language, row.languageCode, row.entryId);
      assert.equal(report.productionEligible, false);
      assert.equal(report.counts.suppliedDrafts, 1);
      assert.ok(report.humanReviewQueue.length >= 1, row.entryId);
      for (const task of report.humanReviewQueue) {
        assert.equal(task.requiredReviewers, 2);
        assert.equal(task.requiresDistinctReviewers, true);
        assert.equal(task.requiresAdjudicatorOnDisagreement, true);
        assert.equal(task.goldStatus, "not-gold");
        assert.equal(task.admittedToProduct, false);
        assert.ok(task.requiredQualityDimensions.includes("pragmatics"));
      }
      assert.ok(allSpanRecords(report).length > 0);

      if (row.family === "literary-figurative-language") {
        figurativeCases++;
        assert.ok(report.figurativeCandidates.length >= 1, row.entryId);
        assert.equal(report.pragmaticCandidates.length, 0, row.entryId);
        assert.ok(report.figurativeCandidates.every(item => item.figureKind === row.sampleKind), row.entryId);
      } else {
        assert.ok(report.pragmaticCandidates.length >= 1, row.entryId);
        assert.equal(report.figurativeCandidates.length, 0, row.entryId);
        if (row.family === "literary-pragmatics-register-and-politeness") {
          registerCases++;
          assert.equal(report.pragmaticCandidates[0].regionalReviewRequired, true, row.entryId);
          assert.equal(report.humanReviewQueue[0].phenomenon, "register-and-politeness");
          assert.ok(report.humanReviewQueue[0].requiredQualityDimensions.includes("regionalFit"));
        } else {
          speechActs++;
          assert.equal(report.humanReviewQueue[0].phenomenon, "speech-act");
        }
      }

      for (const item of allSpanRecords(report)) {
        assert.equal(text.slice(item.evidence.start, item.evidence.end), item.evidence.excerpt,
          row.entryId + ":" + item.name);
      }
    }
  }
  assert.equal(speechActs, 120);
  assert.equal(registerCases, 60);
  assert.equal(figurativeCases, 60);
});

test("applies reference annotations to a different target document without requiring identical sample text", async () => {
  const speechRows = await loadSource(SOURCES[0]);
  const speech = speechRows.find(row => row.languageCode === "en" && row.sampleKind === "acceptance-commitment");
  const target = "At the archive door, she replied, “Yes, I can help with that.”";
  const speechReport = analyzeMultilingualPragmaticFigurativeCandidates({
    snapshot: snapshot(speech, target, "independent-speech-target"),
    drafts: [speech]
  });
  assert.ok(speechReport.pragmaticCandidates.length >= 1);
  assert.ok(speechReport.pragmaticCandidates.every(item => item.referenceSampleText === getText(speech)));
  assert.ok(speechReport.pragmaticCandidates.every(item => target.includes(item.sourceEvidence.excerpt)));
  assert.ok(speechReport.pragmaticCandidates.some(candidate =>
    candidate.markedSpans.some(item => item.spanName === "actMarkerSpan" && item.evidence.excerpt === "Yes")));

  const figureRows = await loadSource(SOURCES[3]);
  const figure = figureRows.find(row => row.languageCode === "en" && row.sampleKind === "simile");
  const figurativeTarget = "The silence lingered like fresh snow.";
  const figureReport = analyzeMultilingualPragmaticFigurativeCandidates({
    snapshot: snapshot(figure, figurativeTarget, "independent-figurative-target"),
    drafts: [figure]
  });
  assert.equal(figureReport.figurativeCandidates.length, 1);
  assert.ok(figureReport.figurativeCandidates.some(item =>
    figurativeTarget.startsWith(item.sourceEvidence.excerpt) ||
    figurativeTarget === item.sourceEvidence.excerpt));
  assert.ok(figureReport.figurativeCandidates.some(item => item.figurativeEvidence.excerpt === "like fresh snow"));
  assert.ok(figureReport.figurativeCandidates.some(item => item.tenorEvidence.excerpt === "The silence"));
  assert.ok(figureReport.figurativeCandidates.some(item => item.vehicleEvidence.excerpt === "fresh snow"));
});

test("does not mislabel simile/metaphor resources as reviewed idioms", async () => {
  const rows = await loadSource(SOURCES[3]);
  const row = rows.find(item => item.languageCode === "es" && item.sampleKind === "metaphor");
  const text = getText(row);
  const report = analyzeMultilingualPragmaticFigurativeCandidates({
    snapshot: snapshot(row, text),
    drafts: [row]
  });
  assert.equal(report.figurativeCandidates[0].status, "figurative-reading-candidate-not-confirmed");
  assert.equal(report.idiomaticExpressionCoverage, "no-reviewed-idiom-inventory");
  assert.equal(report.culturalInterpretationStatus, "candidate-only-native-regional-review-required");
});

test("rejects locale mismatch, unsupported provenance and incorrect annotation spans", async () => {
  const rows = await loadSource(SOURCES[0]);
  const row = rows.find(item => item.languageCode === "en");
  const text = getText(row);
  assert.throws(() => analyzeMultilingualPragmaticFigurativeCandidates({
    snapshot: { ...snapshot(row, text), language: "es" },
    drafts: [row]
  }), /inválido|locale/u);
  const wrongSource = { ...row, sourcePolicy: "third-party-corpus" };
  assert.throws(() => analyzeMultilingualPragmaticFigurativeCandidates({
    snapshot: snapshot(row, text),
    drafts: [wrongSource]
  }), /inválido|locale/u);
  const incorrectSpan = {
    ...row,
    actMarkerSpan: { ...row.actMarkerSpan, text: "incorrect" }
  };
  assert.throws(() => analyzeMultilingualPragmaticFigurativeCandidates({
    snapshot: snapshot(row, text),
    drafts: [incorrectSpan]
  }), /span/u);
});
