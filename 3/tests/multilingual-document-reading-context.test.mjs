import test from "node:test";
import assert from "node:assert/strict";
import { understandMultilingualDocument } from "../dist/multilingual-document-understanding.js";

const snapshot = (language, text, overrides = {}) => ({
  projectId: "reading-context-project", documentId: "chapter-1", revision: 4,
  language, sourceFormat: "txt", text, ...overrides
});

test("composes event reading dossiers with dialogue, references and adjacent textual context", () => {
  const text = "Ana dijo: “Ella no volverá porque llueve”. Después regresó.";
  const report = understandMultilingualDocument(snapshot("es", text), {
    entityMentions: [{
      entityId: "character-ana", entityKind: "character", status: "supported",
      annotationOrigin: "human-authored",
      evidence: {
        projectId: "reading-context-project", documentId: "chapter-1", revision: 4,
        start: 0, end: 3, excerpt: "Ana"
      }
    }]
  });

  assert.equal(report.readingContext.version, "0.1.0");
  assert.ok(report.readingContext.dossiers.length >= 1);
  const first = report.readingContext.dossiers[0];
  assert.equal(first.readingOrder, 1);
  assert.equal(first.previousReadingEventId, null);
  assert.equal(first.contextAfter?.excerpt, "Después regresó.");
  assert.ok(first.evidence.excerpt.length > 0);
  assert.ok(first.quotedDialogue.some(item => item.contentEvidence.excerpt.includes("Ella")));
  assert.ok(first.pronounReferences.some(item => item.lexeme.toLocaleLowerCase("es") === "ella"));
  assert.ok(first.speakerCandidates.some(item => item.speakerEntityId === "character-ana"));
  assert.ok(first.entityCooccurrences.some(item => item.entityId === "character-ana"));
  assert.ok(first.reviewSignals.includes("pronoun-antecedents-require-contextual-resolution"));
  for (const dossier of report.readingContext.dossiers) {
    assert.equal(text.slice(dossier.evidence.start, dossier.evidence.end), dossier.evidence.excerpt);
    for (const evidence of [
      ...dossier.predicateSignals, ...dossier.temporalSignals, ...dossier.negationSignals,
      ...dossier.modalitySignals, ...dossier.participantReferenceSignals, ...dossier.dialogueSignals
    ]) {
      assert.equal(text.slice(evidence.start, evidence.end), evidence.excerpt);
    }
  }
});

test("keeps source reading order distinct from temporal relations and exposes abstention limits", () => {
  const report = understandMultilingualDocument(snapshot("en", "Mara left. Later, Ivo went."));
  const dossiers = report.readingContext.dossiers;
  assert.ok(dossiers.length >= 2);
  assert.equal(dossiers[0].previousReadingEventId, null);
  assert.equal(dossiers[1].previousReadingEventId, dossiers[0].eventId);
  assert.equal(dossiers[0].readingOrder, 1);
  assert.equal(dossiers[1].readingOrder, 2);
  assert.ok(report.readingContext.limitations.some(item => item.includes("cronología narrativa")));
});

test("retains a complete document-level report for all 30 configured language IDs", () => {
  const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  for (const language of languages) {
    const report = understandMultilingualDocument(snapshot(language, "Text."));
    assert.equal(report.readingContext.language, language);
    assert.equal(report.readingContext.documentId, "chapter-1");
    assert.equal(report.readingContext.counts.events, report.readingContext.dossiers.length);
  }
});


test("builds large source-ordered event dossiers without losing neighboring context", () => {
  const text = Array.from({ length: 300 }, () => "Mara went.").join(" ");
  const report = understandMultilingualDocument(snapshot("en", text));
  assert.equal(report.readingContext.dossiers.length, 300);
  assert.equal(report.readingContext.dossiers[0].readingOrder, 1);
  assert.equal(report.readingContext.dossiers[299].readingOrder, 300);
  for (let index = 1; index < report.readingContext.dossiers.length; index += 1) {
    assert.equal(report.readingContext.dossiers[index].previousReadingEventId,
      report.readingContext.dossiers[index - 1].eventId);
  }
});


test("groups written documents by explicit blank-line blocks without treating every newline as a paragraph", () => {
  const text = "Mara went.\\nMara left.\\n\\nIvo ran.\\nAna went.";
  const report = understandMultilingualDocument(snapshot("en", text));
  assert.equal(report.readingContext.blocks.length, 2);
  assert.equal(report.readingContext.blocks[0].separatorBefore, "document-start");
  assert.equal(report.readingContext.blocks[1].separatorBefore, "blank-line");
  assert.equal(report.readingContext.blocks[0].evidence.excerpt, "Mara went.\\nMara left.");
  assert.equal(report.readingContext.blocks[1].evidence.excerpt, "Ivo ran.\\nAna went.");
  assert.ok(report.readingContext.dossiers.length >= 4);
  for (const dossier of report.readingContext.dossiers) {
    assert.ok(dossier.blockId);
    assert.equal(text.slice(dossier.blockEvidence.start, dossier.blockEvidence.end), dossier.blockEvidence.excerpt);
  }
});

test("uses the document boundary as one conservative block when no blank line exists", () => {
  const text = "Mara went.\\nIvo left.";
  const report = understandMultilingualDocument(snapshot("en", text));
  assert.equal(report.readingContext.blocks.length, 1);
  assert.equal(report.readingContext.blocks[0].separatorBefore, "document-start");
  assert.equal(report.readingContext.blocks[0].status, "structural-block-candidate-not-paragraph-confirmed");
});
