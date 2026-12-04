import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeMultilingualMorphosyntaxCandidates } from "../dist/multilingual-morphosyntax-candidate-analysis.js";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const sourcePath = resolve(root, "1/data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl");
const LANGUAGES = [
  "en", "zh", "es", "fr", "de", "ru", "ja", "pt", "it", "ar",
  "ko", "nl", "hi", "bn", "ur", "tr", "pl", "sv", "fa", "id",
  "vi", "el", "he", "uk", "ro", "cs", "th", "da", "no", "ta"
];

async function loadDrafts() {
  const source = await readFile(sourcePath, "utf8");
  return source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
}

function snapshot(language, text, documentId = "morphosyntax-test") {
  return {
    projectId: "runtime-30-morphosyntax-tests",
    documentId,
    revision: 1,
    language,
    text,
    sourceFormat: "txt"
  };
}

function sourceSpans(report) {
  return [
    ...report.morphologyCandidates.map(item => item.evidence),
    ...report.morphologyCandidates.map(item => item.contextEvidence),
    ...report.syntacticRelationCandidates.flatMap(item => [
      item.connectiveEvidence,
      ...(item.leftFragment ? [item.leftFragment] : []),
      ...(item.rightFragment ? [item.rightFragment] : [])
    ]),
    ...report.syntacticDraftAnnotations.flatMap(item => [
      ...item.constituentCandidates.map(candidate => candidate.evidence),
      ...item.clauseCandidates.map(candidate => candidate.evidence),
      ...(item.connectiveCandidate ? [item.connectiveCandidate] : [])
    ]),
    ...report.contextualMeaningCandidates.flatMap(item => [
      item.sentenceEvidence,
      ...item.negationCues,
      ...item.modalityCues,
      ...item.connectiveCues.map(cue => cue.evidence),
      ...item.verbalFormCues.map(cue => cue.evidence),
      ...item.dialogueCues,
      ...item.referenceCues
    ]),
    ...report.humanReviewQueue.map(item => item.evidence)
  ];
}

test("the source register contains 120 original morphology/syntax drafts with 2 of each family in all 30 languages", async () => {
  const rows = await loadDrafts();
  assert.equal(rows.length, 120);
  assert.deepEqual([...new Set(rows.map(row => row.languageCode))].sort(), [...LANGUAGES].sort());
  for (const language of LANGUAGES) {
    const local = rows.filter(row => row.languageCode === language);
    assert.equal(local.length, 4, language);
    assert.equal(local.filter(row => row.family === "morphology").length, 2, language + ": morphology");
    assert.equal(local.filter(row => row.family === "syntax").length, 2, language + ": syntax");
    assert.ok(local.every(row => row.review.nativeSpeakerStatus === "pending"), language + ": native review remains pending");
    assert.ok(local.every(row => row.review.goldStatus === "not-gold"), language + ": none is gold");
    assert.ok(local.every(row => row.packageIntegration === false), language + ": no production package admission");
  }
});

test("derives contextual morphology candidates from every language's own draft examples", async () => {
  const rows = await loadDrafts();
  for (const language of LANGUAGES) {
    const drafts = rows.filter(row => row.languageCode === language && row.family === "morphology");
    const text = drafts.flatMap(row => [
      ...(Array.isArray(row.forms) ? row.forms.map(form => form.exampleText) : []),
      ...(row.exampleText ? [row.exampleText] : [])
    ]).filter(value => typeof value === "string" && value.length > 0).join("\n");
    assert.ok(text.length > 0, language + ": examples exist");
    const report = analyzeMultilingualMorphosyntaxCandidates({
      snapshot: snapshot(language, text, "morphology-" + language),
      drafts
    });
    assert.equal(report.language, language);
    assert.equal(report.productionEligible, false);
    assert.equal(report.morphologyDrafts, undefined);
    assert.equal(report.counts.morphologyDrafts, 2);
    assert.ok(report.counts.morphologyCandidates > 0, language + ": at least one form is located in native-script context");
    assert.ok(report.morphologyCandidates.every(candidate => candidate.status === "candidate" || candidate.status === "ambiguous"));
    assert.ok(report.morphologyCandidates.every(candidate => candidate.reviewStatus === "pending-independent-native-review"));
    assert.ok(report.humanReviewQueue.some(task => task.phenomenon === "morphology"), language + ": reviewer queue");
  }
});

test("validates the 60 original syntax drafts against exact source spans and routes them to review", async () => {
  const rows = await loadDrafts();
  const syntaxRows = rows.filter(row => row.family === "syntax");
  assert.equal(syntaxRows.length, 60);
  for (const row of syntaxRows) {
    const report = analyzeMultilingualMorphosyntaxCandidates({
      snapshot: snapshot(row.languageCode, row.sentence, row.entryId),
      drafts: [row]
    });
    assert.equal(report.counts.syntacticDraftAnnotations, 1, row.entryId);
    const annotation = report.syntacticDraftAnnotations[0];
    assert.equal(annotation.sourceEntryId, row.entryId);
    assert.equal(annotation.status, "synthetic-annotation-candidate-not-gold");
    assert.ok(annotation.constituentCandidates.length + annotation.clauseCandidates.length > 0, row.entryId);
    assert.ok(report.humanReviewQueue.some(task => task.phenomenon === "syntax"), row.entryId);
    for (const span of sourceSpans(report)) {
      assert.equal(row.sentence.slice(span.start, span.end), span.excerpt, row.entryId + ": " + span.start);
    }
  }
});

test("combines morphology, syntax, negation, modality, connective, verb and reference cues without resolving truth or meaning", async () => {
  const rows = await loadDrafts();
  const morphology = rows.find(row => row.entryId === "own-ms-en-001");
  const text = "The book is here. She may not go because he asked. “I agree,” she said.";
  const report = analyzeMultilingualMorphosyntaxCandidates({
    snapshot: snapshot("en", text, "contextual-meaning"),
    drafts: [morphology]
  });
  const sentence = report.contextualMeaningCandidates.find(item => item.sentenceEvidence.excerpt.includes("may not go"));
  assert.ok(sentence);
  assert.ok(sentence.negationCues.length > 0);
  assert.ok(sentence.modalityCues.length > 0);
  assert.ok(sentence.connectiveCues.some(item => item.kind === "causal"));
  assert.ok(sentence.verbalFormCues.length > 0);
  assert.ok(sentence.referenceCues.length > 0);
  assert.ok(report.contextualMeaningCandidates.some(item => item.dialogueCues.length > 0));
  assert.ok(report.humanReviewQueue.some(task => task.phenomenon === "contextual-semantics"));
  assert.ok(report.humanReviewQueue.some(task => task.phenomenon === "pragmatics-cultural-nuance"));
  assert.ok(report.contextualMeaningCandidates.every(item => item.status === "contextual-hypothesis-not-resolved-meaning"));
  assert.ok(report.humanReviewQueue.every(task =>
    task.requiredReviewers === 2 &&
    task.requiresDistinctReviewers === true &&
    task.requiresAdjudicatorOnDisagreement === true &&
    task.goldStatus === "not-gold" &&
    task.admittedToProduct === false
  ));
});

test("exposes idiom and cultural-pragmatic gaps instead of inventing reviewed meanings", async () => {
  const rows = await loadDrafts();
  const morphology = rows.find(row => row.entryId === "own-ms-es-001");
  const report = analyzeMultilingualMorphosyntaxCandidates({
    snapshot: snapshot("es", "Aun así, Marta aceptó la invitación con una sonrisa.", "idiom-pragmatic"),
    drafts: [morphology]
  });
  assert.equal(report.idiomaticExpressionCoverage, "no-reviewed-idiom-inventory");
  assert.equal(report.pragmaticAndCulturalCoverage, "candidate-cues-only-human-review-required");
  assert.equal(report.productionEligible, false);
  assert.ok(report.limitations.some(value => value.includes("modismos")));
  assert.ok(report.limitations.some(value => value.includes("matices culturales")));
});

test("rejects a draft from another language and does not accept unreviewed or gold-promoted data", async () => {
  const rows = await loadDrafts();
  const english = rows.find(row => row.languageCode === "en" && row.family === "morphology");
  assert.throws(() => analyzeMultilingualMorphosyntaxCandidates({
    snapshot: snapshot("es", "La luz ilumina la calle.", "wrong-language"),
    drafts: [english]
  }), /inválido|locale/u);
  const corrupted = { ...english, review: { ...english.review, nativeSpeakerStatus: "accepted" } };
  assert.throws(() => analyzeMultilingualMorphosyntaxCandidates({
    snapshot: snapshot("en", "A book is on the table.", "unreviewed-gate"),
    drafts: [corrupted]
  }), /inválido|locale/u);
  const gold = { ...english, review: { ...english.review, goldStatus: "gold" } };
  assert.throws(() => analyzeMultilingualMorphosyntaxCandidates({
    snapshot: snapshot("en", "A book is on the table.", "gold-gate"),
    drafts: [gold]
  }), /inválido|locale/u);
});
