import test from "node:test";
import assert from "node:assert/strict";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";
import { NARRATIVE_SIGNAL_LEXICONS } from "../dist/narrative-signal-analysis.js";
import { makeNarrativeNeuralSequenceEngine } from "./narrative-neural-test-fixtures.mjs";

const snap = (language, text, overrides = {}) => ({
  projectId: "p", documentId: "d", revision: 7, language, text, sourceFormat: "txt", ...overrides
});

test("runs one integrated pass directly from a complete Spanish text", () => {
  const text = 'Ana dijo: “Ella no puede volver porque llueve”. Después salió.';
  const report = understandMultilingualDocument(snap("es", text));
  assert.equal(report.interpretationStatus, "surface-evidence-collected-semantic-resolution-pending");
  assert.equal(report.language, "es");
  assert.ok(report.counts.sentences >= 1);
  assert.ok(report.counts.negationCandidates > 0);
  assert.ok(report.counts.modalityCandidates > 0);
  assert.ok(report.counts.connectiveCandidates > 0);
  assert.equal(report.dialogues.candidates.length, 1);
  assert.equal(report.dialogues.candidates[0].contentEvidence.excerpt, "Ella no puede volver porque llueve");
  assert.ok(report.dialogueAttribution.candidates.some(item => item.speechCue === "dijo"));
  assert.ok(report.pronounReferences.candidates.some(item => item.lexeme === "Ella"));
  assert.ok(report.narrativeSignals.signals.some(item => item.kind === "speech" && item.value === "dijo"));
  assert.ok(report.narrativeSignals.signals.some(item => item.kind === "temporal" && item.value === "Después"));
  assert.ok(report.narrativeSignals.signals.some(item => item.kind === "pronoun" && item.value === "Ella"));
  assert.ok(report.narrativeSignals.eventCandidates.some(item => item.kind === "speech"));
  assert.ok(report.narrativeSignals.eventCandidates.some(item => item.kind === "action" && item.status === "candidate"));
  assert.equal(text.slice(report.dialogues.candidates[0].quoteEvidence.start, report.dialogues.candidates[0].quoteEvidence.end), "“Ella no puede volver porque llueve”");
});

test("injects the trained sequence RNN into document inference without promoting candidates to facts", () => {
  const engine = makeNarrativeNeuralSequenceEngine();
  const report = understandMultilingualDocument(
    snap("es", "Mara encontró la carta y recordó la promesa."),
    { neuralSequence: { engine, variant: "es-ES", continuityId: "novel-17" } }
  );
  assert.equal(report.neuralSequence?.projectId, "p");
  assert.equal(report.neuralSequence?.documentId, "d");
  assert.equal(Object.keys(report.neuralSequence?.predictions ?? {}).length, 8);
  assert.equal(report.neuralSequence?.memoryState?.continuityId, "p::novel-17");
  assert.equal(report.neuralSequence?.productionEligible, false);
  assert.ok(report.narrativeSignals.signals.length > 0);
  assert.ok(report.limitations.some(item => item.includes("ocho predicciones neuronales")));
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
    ...report.dialogues.candidates.flatMap(item => [item.quoteEvidence, item.contentEvidence]),
    ...report.narrativeSignals.signals.map(item => item.evidence),
    ...report.narrativeSignals.sentences.map(item => item.evidence),
    ...report.narrativeSignals.eventCandidates.map(item => item.evidence)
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
    assert.equal(report.narrativeSignals.language, language);
    assert.equal(report.counts.narrativeSentences, report.narrativeSignals.sentenceCount);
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


test("integrates explicit event candidates and keeps conditional predicates hypothetical", () => {
  const report = understandMultilingualDocument(snap("en","If she went, he would return."));
  assert.equal(report.narrativeSignals.eventCandidates.length,1);
  assert.equal(report.narrativeSignals.eventCandidates[0].status,"hypothetical");
  assert.equal(report.counts.narrativeEventCandidates,1);
  assert.ok(report.narrativeSignals.eventCandidates[0].predicateSignals.length>0);
  assert.ok(report.limitations.some(item=>item.includes("no confirman hechos")));
});


test("proposes local after-relations from explicit temporal cues and prior event candidates", () => {
  const report = understandMultilingualDocument(snap("en","Mara opened the door. Later, Mara left."));
  assert.equal(report.temporalRelations.relations.length,1);
  assert.equal(report.temporalRelations.relations[0].relation,"after");
  assert.equal(report.temporalRelations.relations[0].status,"candidate");
  assert.equal(report.temporalRelations.relations[0].referenceSelectionStatus,"unique");
  assert.equal(report.temporalRelations.relations[0].referenceEventCandidateIds.length,1);
  assert.equal(report.counts.temporalRelationCandidates,1);
});

test("preserves ambiguous prior-event references instead of inventing a timeline anchor", () => {
  const report = understandMultilingualDocument(snap("en","Mara opened the door. Leo closed the window. Later, Mara left."));
  assert.equal(report.temporalRelations.relations.length,1);
  assert.equal(report.temporalRelations.relations[0].relation,"after");
  assert.equal(report.temporalRelations.relations[0].status,"ambiguous");
  assert.equal(report.temporalRelations.relations[0].referenceSelectionStatus,"ambiguous");
  assert.equal(report.temporalRelations.relations[0].referenceEventCandidateIds.length,2);
  assert.equal(report.counts.ambiguousTemporalRelations,1);
});


test("executes all five narrative signal families through the unified document entry for all 30 languages", () => {
  const entries = Object.entries(NARRATIVE_SIGNAL_LEXICONS);
  assert.equal(entries.length,30);
  for (const [language,lexicon] of entries) {
    const selected = {
      action: lexicon.action[0],
      speech: lexicon.speech[0],
      temporal: lexicon.temporal[0],
      negation: lexicon.negation[0],
      pronoun: lexicon.pronouns[0]
    };
    for (const [kind,value] of Object.entries(selected)) {
      assert.equal(typeof value,"string",language+":"+kind);
      assert.ok(value.length>0,language+":"+kind);
    }
    const text = Object.values(selected).join(" ") + ".";
    const snapshot = {
      projectId:"unified-30-language-fixture",
      documentId:"unified-"+language,
      revision:11,
      language,
      sourceFormat:"txt",
      text
    };
    const report = understandMultilingualDocument(snapshot);
    assert.equal(report.language,language);
    assert.equal(report.narrativeSignals.language,language);
    assert.equal(report.narrativeSignals.documentId,snapshot.documentId);
    for (const [kind,value] of Object.entries(selected)) {
      const signal = report.narrativeSignals.signals.find(item=>item.kind===kind);
      assert.ok(signal,language+": no se integró "+kind);
      assert.equal(signal.value,value,language+": valor incorrecto "+kind);
      assert.equal(text.slice(signal.evidence.start,signal.evidence.end),value,language+": span incorrecto "+kind);
      assert.equal(signal.evidence.projectId,snapshot.projectId);
      assert.equal(signal.evidence.documentId,snapshot.documentId);
      assert.equal(signal.evidence.revision,snapshot.revision);
    }
    assert.ok(report.counts.narrativeSignals >= 5,language);
    assert.equal(report.counts.narrativeSentences,report.narrativeSignals.sentenceCount);
  }
});

test("binds the source digest to exact Unicode code points without normalizing evidence", () => {
  const composed = "Café.";
  const decomposed = "Cafe\u0301.";
  const composedReport = understandMultilingualDocument(snap("fr", composed));
  const decomposedReport = understandMultilingualDocument(snap("fr", decomposed));
  assert.notEqual(composedReport.sourceTextSha256, decomposedReport.sourceTextSha256);
  assert.equal(composedReport.sourceTextSha256.length, 64);
  assert.equal(decomposedReport.sourceTextSha256.length, 64);
  assert.equal(composedReport.counts.utf16Units, composed.length);
  assert.equal(decomposedReport.counts.utf16Units, decomposed.length);
});
