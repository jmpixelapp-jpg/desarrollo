import test from "node:test";
import assert from "node:assert/strict";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

const snap = (language, text, overrides = {}) => ({
  projectId: "p", documentId: "d", revision: 7, language, text, sourceFormat: "txt", ...overrides
});

test("runs one integrated pass directly from a complete Spanish text", () => {
  const text = 'Ana dijo: “No puede volver porque llueve”. Después salió.';
  const report = understandMultilingualDocument(snap("es", text));
  assert.equal(report.interpretationStatus, "surface-evidence-collected-semantic-resolution-pending");
  assert.equal(report.language, "es");
  assert.ok(report.counts.sentences >= 1);
  assert.ok(report.counts.negationCandidates > 0);
  assert.ok(report.counts.modalityCandidates > 0);
  assert.ok(report.counts.connectiveCandidates > 0);
  assert.equal(report.dialogues.candidates.length, 1);
  assert.equal(report.dialogues.candidates[0].contentEvidence.excerpt, "No puede volver porque llueve");
  assert.ok(report.dialogueAttribution.candidates.some(item => item.speechCue === "dijo"));
  assert.equal(text.slice(report.dialogues.candidates[0].quoteEvidence.start, report.dialogues.candidates[0].quoteEvidence.end), "“No puede volver porque llueve”");
});

test("preserves evidence offsets against the exact source revision", () => {
  const text = "🙂 Ana no vino porque estaba enferma. «Volveré», dijo.";
  const report = understandMultilingualDocument(snap("es", text));
  const evidences = [
    ...report.sentenceUnits.units.map(item => item.evidence),
    ...report.connectives.candidates.map(item => item.evidence),
    ...report.negation.candidates.map(item => item.evidence),
    ...report.modality.candidates.map(item => item.evidence),
    ...report.verbalForms.candidates.map(item => item.evidence),
    ...report.dialogues.candidates.flatMap(item => [item.quoteEvidence, item.contentEvidence])
  ];
  assert.ok(evidences.length > 0);
  for (const item of evidences) {
    assert.equal(item.projectId, "p");
    assert.equal(item.documentId, "d");
    assert.equal(item.revision, 7);
    assert.equal(text.slice(item.start, item.end), item.excerpt);
  }
});

test("supports all 30 configured language IDs through the unified entry point", () => {
  const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  for (const language of languages) {
    const report = understandMultilingualDocument(snap(language, "Text."));
    assert.equal(report.language, language);
    assert.equal(report.counts.utf16Units, 5);
  }
});

test("detects Japanese and Chinese native quote delimiters without assigning a speaker", () => {
  for (const [language, text, inner] of [
    ["ja", "彼は「行く」と言った。", "行く"],
    ["zh", "她说：“明天见。”", "明天见。"]
  ]) {
    const report = understandMultilingualDocument(snap(language, text));
    assert.equal(report.dialogues.candidates.length, 1);
    assert.equal(report.dialogues.candidates[0].contentEvidence.excerpt, inner);
    assert.equal(report.dialogues.candidates[0].status, "quoted-speech-candidate-speaker-unresolved");
  }
});

test("retains unmatched quotation delimiters as coverage warnings", () => {
  const report = understandMultilingualDocument(snap("en", 'She said, “hello.'));
  assert.equal(report.dialogues.candidates.length, 0);
  assert.equal(report.dialogues.unmatchedOpeners, 1);
});

test("does not promote lexical evidence into a confirmed event or semantic relation", () => {
  const report = understandMultilingualDocument(snap("en", "She may go because he asked."));
  assert.ok(report.eventLikeSentences.every(item => item.status === "verb-bearing-unit-not-confirmed-event"));
  assert.equal(report.interpretationStatus, "surface-evidence-collected-semantic-resolution-pending");
  assert.ok(report.limitations.some(item => item.includes("No se resuelven correferencia")));
});

test("rejects undetermined languages and over-budget documents", () => {
  assert.throws(() => understandMultilingualDocument(snap("und", "Text.")), /30 idiomas/u);
  assert.throws(() => understandMultilingualDocument(snap("es", "x".repeat(2_000_001))), /2.000.000/u);
});

test("keeps quote scanning deterministic and does not emit empty dialogue content", () => {
  const report = understandMultilingualDocument(snap("fr", 'Il a dit «» puis il est parti.'));
  assert.equal(report.dialogues.candidates.length, 0);
});


test("integrates sentence-level event candidates, temporal links, and upstream entity cooccurrence in one document pass", () => {
  const text = "She went. Later she ran.";
  const mention = {
    entityId: "character-she", entityKind: "character", status: "supported",
    annotationOrigin: "synthetic-test",
    evidence: { projectId: "p", documentId: "d", revision: 7, start: 0, end: 3, excerpt: "She" }
  };
  const report = understandMultilingualDocument(snap("en", text), { entityMentions: [mention] });
  assert.ok(report.narrativeSignals.eventCandidates.length >= 2);
  assert.ok(report.temporalRelations.relations.length >= 1);
  assert.ok(report.eventEntityLinks.links.some(link =>
    link.entityId === "character-she" && link.relation === "co-occurs-in-sentence" &&
    link.semanticRole === "not-assessed"
  ));
  assert.ok(report.eventContextGraph.events.length >= 2);
  assert.ok(report.eventContextGraph.temporalRelationCount >= 1);
  assert.equal(report.eventContextGraph.humanAuthoredEntityCooccurrenceCount, 0);
  assert.ok(report.eventContextGraph.syntheticEntityCooccurrenceCount >= 1);
});

test("rejects upstream entity mentions whose evidence belongs to another document revision", () => {
  const mention = {
    entityId: "character-1", entityKind: "character", status: "supported",
    annotationOrigin: "human-authored",
    evidence: { projectId: "p", documentId: "other", revision: 7, start: 0, end: 3, excerpt: "Ana" }
  };
  assert.throws(() => understandMultilingualDocument(snap("es", "Ana salió."), {
    entityMentions: [mention]
  }), /snapshot|oración|documental/u);
});

test("runs the integrated event and temporal context pass for each of the 30 supported language codes", () => {
  const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  for (const language of languages) {
    const report = understandMultilingualDocument(snap(language, "Text."));
    assert.equal(report.narrativeSignals.language, language);
    assert.equal(report.temporalRelations.relations.length, 0);
    assert.equal(report.eventEntityLinks.links.length, 0);
    assert.equal(report.eventContextGraph.eventCount, 0);
  }
});

test("keeps temporal, causal and entity-role interpretations distinct", () => {
  const report = understandMultilingualDocument(snap("es", "Ana salió. Después corrió porque llovía."));
  assert.ok(report.temporalRelations.relations.every(item =>
    ["after", "before", "sequence-unspecified", "simultaneous", "unresolved"].includes(item.relation)
  ));
  assert.ok(report.eventContextGraph.events.every(event =>
    event.participants.every(participant => participant.semanticRole === "not-assessed")
  ));
  assert.equal(report.narrativeCueCounts.causal, 1);
  assert.ok(report.limitations.some(item => item.includes("no establece fechas absolutas ni causalidad")));
});


test("includes causal connective-to-fragment hypotheses in the full-document report", () => {
  const report = understandMultilingualDocument(snap("es", "Ana fue porque Luis fue."));
  assert.ok(report.causalFragments.candidates.length >= 1);
  assert.ok(report.causalFragments.candidates.every(item =>
    item.connectiveKind === "causal" && item.orientation === "unresolved"
  ));
  assert.ok(report.causalFragments.candidates.some(item => item.connectiveEvidence.excerpt === "porque"));
});
