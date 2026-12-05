import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterDialogue } from "../dist/index.js";

const text = "Ana pregunta a Luis. Luis revela el secreto. Ana menciona la clave. Luis responde a Ana.";
const snapshot = { projectId: "p", documentId: "d", revision: 6,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 6,
    start, end: start + excerpt.length, excerpt };
}
function event(utteranceId, excerpt, overrides = {}, from = 0) {
  return { utteranceId, speakerId: "ana", recipientId: "luis",
    timelineId: "main", chronologyOrder: 1, status: "supported",
    eventKind: "question", evidence: evidence(excerpt, from), ...overrides };
}
function audit(events) {
  return auditCharacterDialogue({ requestId: "dialogue-review", snapshot, events });
}

test("flags information explicitly marked unknown to its recipient", () => {
  const result = audit([event("reference", "Ana menciona la clave.", {
    eventKind: "reference", informationId: "key",
    recipientKnowledgeBefore: "not-yet-known"
  }, 43)]);
  assert.equal(result.reviewItems[0].reason, "recipient-did-not-yet-know-information");
});

test("does not flag known or unknown recipient knowledge", () => {
  for (const state of ["known", "unknown"]) {
    const result = audit([event("reference", "Ana menciona la clave.", {
      eventKind: "reference", recipientKnowledgeBefore: state
    }, 43)]);
    assert.deepEqual(result.reviewItems, []);
  }
});

test("flags a linked answer that precedes its question", () => {
  const result = audit([
    event("question", "Ana pregunta a Luis.", { chronologyOrder: 5 }),
    event("answer", "Luis responde a Ana.", {
      speakerId: "luis", recipientId: "ana", eventKind: "answer",
      linkedQuestionId: "question", chronologyOrder: 2
    }, 67)
  ]);
  assert.equal(result.reviewItems[0].reason, "answer-precedes-question");
});

test("does not treat tied question and answer chronology as precedence", () => {
  const result = audit([
    event("question", "Ana pregunta a Luis.", { chronologyOrder: 4 }),
    event("answer", "Luis responde a Ana.", {
      speakerId: "luis", recipientId: "ana", eventKind: "answer",
      linkedQuestionId: "question", chronologyOrder: 4
    }, 67)
  ]);
  assert.equal(result.reviewItems.length, 1);
  assert.equal(result.reviewItems[0].reason, "answer-question-order-unresolved");
  assert.equal(result.reviewItems[0].relatedUtteranceId, "question");
});

test("flags answer participants that do not match the linked question", () => {
  const result = audit([
    event("question", "Ana pregunta a Luis.", { chronologyOrder: 1 }),
    event("answer", "Luis responde a Ana.", {
      speakerId: "ana", recipientId: "luis", eventKind: "answer",
      linkedQuestionId: "question", chronologyOrder: 2
    }, 67)
  ]);
  assert.equal(result.reviewItems[0].reason, "answer-participants-do-not-match");
});

test("accepts a correctly ordered answer between the linked participants", () => {
  const result = audit([
    event("question", "Ana pregunta a Luis.", { chronologyOrder: 1 }),
    event("answer", "Luis responde a Ana.", {
      speakerId: "luis", recipientId: "ana", eventKind: "answer",
      linkedQuestionId: "question", chronologyOrder: 2
    }, 67)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("marks a linked question outside the current input without calling it missing in the book", () => {
  const result = audit([event("answer", "Luis responde a Ana.", {
    speakerId: "luis", recipientId: "ana", eventKind: "answer",
    linkedQuestionId: "question-from-other-chapter"
  }, 67)]);
  assert.equal(result.reviewItems[0].reason, "answer-linked-question-not-in-input");
});

test("distinguishes an ambiguous linked question from a question absent in the input", () => {
  const result = audit([
    event("question", "Ana pregunta a Luis.", { status: "ambiguous", chronologyOrder: 1 }),
    event("answer", "Luis responde a Ana.", {
      speakerId: "luis", recipientId: "ana", eventKind: "answer",
      linkedQuestionId: "question", chronologyOrder: 2
    }, 67)
  ]);
  assert.equal(result.excludedAmbiguousUtterances, 1);
  assert.equal(result.reviewItems.length, 1);
  assert.equal(result.reviewItems[0].reason, "answer-linked-question-ambiguous");
  assert.equal(result.reviewItems[0].relatedUtteranceId, "question");
  assert.equal(result.reviewItems[0].relatedEvidence.excerpt, "Ana pregunta a Luis.");
});

test("does not infer question-answer pairs from proximity", () => {
  const result = audit([
    event("question", "Ana pregunta a Luis.", { chronologyOrder: 1 }),
    event("statement", "Luis revela el secreto.", {
      speakerId: "luis", recipientId: "ana", eventKind: "disclosure",
      chronologyOrder: 2
    }, 21)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("isolates timelines and ignores non-question linked targets", () => {
  const result = audit([
    event("statement", "Luis revela el secreto.", {
      speakerId: "luis", recipientId: "ana", eventKind: "disclosure",
      chronologyOrder: 1
    }, 21),
    event("answer", "Luis responde a Ana.", {
      speakerId: "luis", recipientId: "ana", eventKind: "answer",
      linkedQuestionId: "statement", chronologyOrder: 2,
      timelineId: "flashback"
    }, 67)
  ]);
  assert.equal(result.reviewItems[0].reason, "answer-linked-question-not-in-input");
});

test("excludes ambiguous utterances", () => {
  const result = audit([event("ambiguous", "Ana pregunta a Luis.", {
    status: "ambiguous"
  })]);
  assert.equal(result.excludedAmbiguousUtterances, 1);
  assert.deepEqual(result.reviewItems, []);
});

test("rejects invalid participant identity and duplicate utterance IDs", () => {
  assert.throws(() => audit([event("self", "Ana pregunta a Luis.", {
    recipientId: "ana"
  })]), /mismo personaje/u);
  assert.throws(() => audit([
    event("same", "Ana pregunta a Luis."),
    event("same", "Luis revela el secreto.", {}, 21)
  ]), /utteranceId duplicado/u);
});

test("rejects duplicate utterance IDs even when the first event is ambiguous", () => {
  assert.throws(() => audit([
    event("same", "Ana pregunta a Luis.", { status: "ambiguous" }),
    event("same", "Luis revela el secreto.", {}, 21)
  ]), /utteranceId duplicado/u);
});

test("rejects duplicate evidence for the same exchange", () => {
  assert.throws(() => audit([
    event("one", "Ana pregunta a Luis."),
    event("two", "Ana pregunta a Luis.")
  ]), /Evidencia duplicada/u);
});

test("validates evidence snapshot, event kinds, knowledge state and chronology", () => {
  const item = evidence("Ana pregunta a Luis.");
  assert.throws(() => audit([event("bad-evidence", "Ana pregunta a Luis.", {
    evidence: { ...item, revision: 88 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([event("bad-kind", "Ana pregunta a Luis.", {
    eventKind: "monologue"
  })]), /eventKind/u);
  assert.throws(() => audit([event("bad-state", "Ana pregunta a Luis.", {
    recipientKnowledgeBefore: "maybe"
  })]), /recipientKnowledgeBefore/u);
  assert.throws(() => audit([event("bad-order", "Ana pregunta a Luis.", {
    chronologyOrder: 1.5
  })]), /chronologyOrder/u);
  assert.throws(() => audit([event("negative-order", "Ana pregunta a Luis.", {
    chronologyOrder: -1
  })]), /no negativo/u);
});

test("requires explicit question link for answers and enforces event budget", () => {
  assert.throws(() => audit([event("answer", "Luis responde a Ana.", {
    eventKind: "answer", speakerId: "luis", recipientId: "ana"
  }, 67)]), /linkedQuestionId/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("returns deterministic immutable output and preserves the source manuscript", () => {
  const events = [event("reference", "Ana menciona la clave.", {
    eventKind: "reference", recipientKnowledgeBefore: "not-yet-known"
  }, 43)];
  const before = snapshot.text;
  const result = audit(events);
  assert.deepEqual(result, audit(events));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.reviewItems));
  assert.ok(Object.isFrozen(result.reviewItems[0]));
  assert.equal(snapshot.text, before);
});

test("rejects padded dialogue and participant identifiers instead of accepting aliases", () => {
  for (const overrides of [
    { utteranceId: " question " },
    { speakerId: " ana " },
    { recipientId: " luis " },
    { timelineId: " main " },
    { informationId: " secret " },
    { linkedQuestionId: " question " }
  ]) {
    const item = event("canonical-check", "Ana pregunta a Luis.", overrides);
    assert.throws(() => audit([item]), /identificador no vacío/u);
  }
});

test("preserves direct, indirect and free-indirect discourse annotations separately", () => {
  const result = audit([
    event("direct", "Ana pregunta a Luis.", { discourseMode: "direct" }),
    event("indirect", "Luis revela el secreto.", { discourseMode: "indirect" }, 21),
    event("free-indirect", "Ana menciona la clave.", { discourseMode: "free-indirect" }, 43),
    event("reported", "Luis responde a Ana.", { discourseMode: "reported" }, 67)
  ]);
  assert.deepEqual(result.discourseModeCounts, {
    direct: 1, indirect: 1, "free-indirect": 1, reported: 1, unclassified: 0
  });
});

test("rejects an answer linked to its own utterance ID",()=>{
 assert.throws(()=>audit([event("self-answer","Luis responde a Ana.",{eventKind:"answer",speakerId:"luis",recipientId:"ana",linkedQuestionId:"self-answer"},67)]),/no puede enlazarse a sí misma/u);
});

test("rejects dialogue evidence that splits a Unicode surrogate pair",()=>{
 const emojiText="😀Ana pregunta a Luis.";
 const emojiSnapshot={...snapshot,text:emojiText};
 const invalidEvent={...event("split","Ana pregunta a Luis.",{}),evidence:{
  projectId:emojiSnapshot.projectId,documentId:emojiSnapshot.documentId,
  revision:emojiSnapshot.revision,start:1,end:2,excerpt:emojiText.slice(1,2)
 }};
 assert.throws(()=>auditCharacterDialogue({
  requestId:"unicode-boundary",snapshot:emojiSnapshot,events:[invalidEvent]
 }),/snapshot exacto/u);
});


test("rejects linked question IDs on non-answer utterances",()=>{
 assert.throws(()=>audit([event("not-answer","Ana menciona la clave.",{
  eventKind:"reference",linkedQuestionId:"question"
 })]),/solo se admite en una respuesta/u);
});

test("keeps answers linked to ambiguous questions explicitly unresolved",()=>{
 const result=audit([
  event("uncertain-question","Ana pregunta a Luis.",{
   eventKind:"question",status:"ambiguous",chronologyOrder:1
  }),
  event("answer","Luis responde a Ana.",{
   eventKind:"answer",speakerId:"luis",recipientId:"ana",
   linkedQuestionId:"uncertain-question",chronologyOrder:2
  },67)
 ]);
 assert.equal(result.excludedAmbiguousUtterances,1);
 assert.ok(result.reviewItems.some(item=>
  item.reason==="answer-linked-question-ambiguous" &&
  item.utteranceId==="answer" &&
  item.relatedUtteranceId==="uncertain-question" &&
  item.relatedEvidence.excerpt==="Ana pregunta a Luis."
 ));
 assert.ok(!result.reviewItems.some(item=>
  item.reason==="answer-linked-question-not-in-input"
 ));
});

test("rejects dialogue snapshots beyond the text processing safety limit",()=>{
 const oversized={...snapshot,text:"x".repeat(2_000_001)};
 assert.throws(()=>auditCharacterDialogue({requestId:"dialogue-text-limit",snapshot:oversized,events:[]}),/2.000.000 unidades UTF-16/u);
});
