import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterKnowledgeProgression } from "../dist/index.js";

const text = "Mara oye un rumor. Mara usa el secreto. Mara descubre la verdad. Mara corrige el dato.";
const snapshot = { projectId: "p", documentId: "d", revision: 2,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 2,
    start, end: start + excerpt.length, excerpt };
}
function event(eventId, excerpt, overrides = {}, from = 0) {
  return { eventId, characterId: "mara", knowledgeId: "secret",
    timelineId: "main", chronologyOrder: 1, status: "supported",
    eventKind: "acquired", epistemicKind: "fact",
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(events) {
  return auditCharacterKnowledgeProgression({ requestId: "knowledge-audit", snapshot, events });
}

test("flags use before the source-declared first acquisition", () => {
  const result = audit([
    event("use", "Mara usa el secreto.", { eventKind: "used", useMode: "relied-on",
      chronologyOrder: 1, epistemicKind: "fact" }, 19),
    event("learn", "Mara descubre la verdad.", { chronologyOrder: 2 }, 40)
  ]);
  assert.equal(result.reviewItems[0].reason, "used-before-first-acquisition");
  assert.equal(result.reviewItems[0].relatedEventId, "learn");
});

test("does not flag use after acquisition", () => {
  const result = audit([
    event("learn", "Mara descubre la verdad.", { chronologyOrder: 1 }, 40),
    event("use", "Mara usa el secreto.", { eventKind: "used", useMode: "relied-on",
      chronologyOrder: 2 }, 19)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("flags reliance on rumor, suspicion and deception distinctly", () => {
  const result = audit([
    event("rumor", "Mara oye un rumor.", { eventKind: "used", useMode: "relied-on",
      epistemicKind: "rumor" }),
    event("suspicion", "Mara usa el secreto.", { knowledgeId: "suspicion",
      eventKind: "used", useMode: "relied-on", epistemicKind: "suspicion" }, 19),
    event("lie", "Mara descubre la verdad.", { knowledgeId: "lie",
      eventKind: "used", useMode: "relied-on", epistemicKind: "deception" }, 40)
  ]);
  assert.deepEqual(result.reviewItems.map(item => item.reason).sort(),
    ["relied-on-deception", "relied-on-rumor", "relied-on-suspicion"]);
});

test("does not flag merely mentioning or investigating uncertain information", () => {
  const result = audit([
    event("mention", "Mara oye un rumor.", { eventKind: "used", useMode: "mentioned",
      epistemicKind: "rumor" }),
    event("investigate", "Mara usa el secreto.", { eventKind: "used", useMode: "investigated",
      epistemicKind: "suspicion" }, 19)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("flags an epistemically unclassified relied-on item", () => {
  const result = audit([event("unknown", "Mara oye un rumor.", {
    eventKind: "used", useMode: "relied-on", epistemicKind: "unknown"
  })]);
  assert.equal(result.reviewItems[0].reason, "epistemic-status-unclassified");
});

test("records a source-declared epistemic correction with both passages", () => {
  const result = audit([
    event("rumor", "Mara oye un rumor.", { chronologyOrder: 1, epistemicKind: "rumor" }),
    event("correct", "Mara corrige el dato.", { chronologyOrder: 2,
      eventKind: "corrected", epistemicKind: "fact" }, 65)
  ]);
  const item = result.reviewItems.find(entry => entry.reason === "knowledge-correction");
  assert.equal(item.relatedEventId, "rumor");
  assert.equal(item.relatedEvidence.excerpt, "Mara oye un rumor.");
});

test("isolates characters, information identities and timelines", () => {
  const result = audit([
    event("use", "Mara usa el secreto.", { eventKind: "used", useMode: "relied-on",
      chronologyOrder: 1 }, 19),
    event("learn-other", "Mara descubre la verdad.", { characterId: "luis",
      chronologyOrder: 2 }, 40),
    event("learn-other-timeline", "Mara descubre la verdad.", { timelineId: "flashback",
      chronologyOrder: 2 }, 40)
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.indexedCharacters, 2);
});

test("excludes ambiguous events", () => {
  const result = audit([event("ambiguous", "Mara oye un rumor.", {
    status: "ambiguous", eventKind: "used", useMode: "relied-on",
    epistemicKind: "deception"
  })]);
  assert.equal(result.indexedEvents, 0);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.deepEqual(result.reviewItems, []);
});

test("rejects duplicate event IDs and duplicate character evidence", () => {
  assert.throws(() => audit([
    event("same", "Mara oye un rumor."),
    event("same", "Mara usa el secreto.", {}, 19)
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("one", "Mara oye un rumor."),
    event("two", "Mara oye un rumor.")
  ]), /Evidencia duplicada/u);
});

test("rejects invalid snapshot evidence and missing use mode", () => {
  const base = evidence("Mara oye un rumor.");
  assert.throws(() => audit([event("bad", "Mara oye un rumor.", {
    evidence: { ...base, revision: 9 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([event("used", "Mara oye un rumor.", {
    eventKind: "used"
  })]), /useMode/u);
});

test("validates chronology, enumerations and event budget", () => {
  assert.throws(() => audit([event("bad", "Mara oye un rumor.", {
    chronologyOrder: 1.5
  })]), /chronologyOrder/u);
  assert.throws(() => audit([event("bad", "Mara oye un rumor.", {
    epistemicKind: "fabrication"
  })]), /eventKind o epistemicKind/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("returns deterministic immutable output", () => {
  const events = [
    event("use", "Mara usa el secreto.", { eventKind: "used", useMode: "relied-on",
      chronologyOrder: 1, epistemicKind: "rumor" }, 19),
    event("learn", "Mara descubre la verdad.", { chronologyOrder: 2 }, 40)
  ];
  const result = audit(events);
  assert.deepEqual(result, audit(events));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.reviewItems));
  assert.ok(Object.isFrozen(result.reviewItems[0]));
});


test("rejects negative chronology and duplicate IDs across ambiguous events", () => {
  assert.throws(() => audit([event("negative", "Mara oye un rumor.", {
    chronologyOrder: -1
  })]), /no negativo/u);
  assert.throws(() => audit([
    event("same", "Mara oye un rumor.", { status: "ambiguous" }),
    event("same", "Mara usa el secreto.", { chronologyOrder: 2 }, 19)
  ]), /eventId duplicado/u);
});

test("does not infer acquisition or correction precedence inside tied chronology groups", () => {
  const result = audit([
    event("use", "Mara usa el secreto.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 4
    }, 19),
    event("learn", "Mara descubre la verdad.", {
      eventKind: "acquired", chronologyOrder: 4
    }, 40),
    event("correct", "Mara corrige el dato.", {
      eventKind: "corrected", epistemicKind: "rumor", chronologyOrder: 5
    }, 65)
  ]);
  assert.equal(result.excludedUnorderedEvents, 2);
  assert.ok(!result.reviewItems.some(item => item.reason === "used-before-first-acquisition"));
  assert.ok(!result.reviewItems.some(item => item.reason === "knowledge-correction"));
});


test("does not claim use-before-acquisition when an earlier tied acquisition may exist", () => {
  const result = audit([
    event("acquire-tied", "Mara oye un rumor.", {
      eventKind: "acquired", chronologyOrder: 1
    }),
    event("question-tied", "Mara usa el secreto.", {
      eventKind: "questioned", chronologyOrder: 1
    }, 19),
    event("use", "Mara descubre la verdad.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 2
    }, 40),
    event("acquire-later", "Mara corrige el dato.", {
      eventKind: "acquired", chronologyOrder: 3
    }, 65)
  ]);
  assert.equal(result.excludedUnorderedEvents, 2);
  assert.ok(!result.reviewItems.some(item => item.reason === "used-before-first-acquisition"));
});


test("flags reliance on knowledge after forgetting when no reacquisition intervenes", () => {
  const result = audit([
    event("acquire", "Mara oye un rumor.", {
      eventKind: "acquired", chronologyOrder: 1
    }),
    event("forget", "Mara usa el secreto.", {
      eventKind: "forgotten", chronologyOrder: 2
    }, 19),
    event("use", "Mara descubre la verdad.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 40)
  ]);
  const item = result.reviewItems.find(entry =>
    entry.reason === "relied-on-after-forgetting");
  assert.equal(item.relatedEventId, "forget");
  assert.equal(item.relatedEvidence.excerpt, "Mara usa el secreto.");
});

test("flags reliance after explicit rejection until a later reacquisition or correction", () => {
  const rejected = audit([
    event("reject", "Mara oye un rumor.", {
      eventKind: "rejected", chronologyOrder: 1
    }),
    event("use", "Mara usa el secreto.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 2
    }, 19)
  ]);
  const item = rejected.reviewItems.find(entry =>
    entry.reason === "relied-on-after-rejection");
  assert.equal(item.relatedEventId, "reject");
  assert.equal(item.relatedEvidence.excerpt, "Mara oye un rumor.");

  const reacquired = audit([
    event("reject", "Mara oye un rumor.", {
      eventKind: "rejected", chronologyOrder: 1
    }),
    event("reacquire", "Mara descubre la verdad.", {
      eventKind: "acquired", chronologyOrder: 2
    }, 40),
    event("use", "Mara usa el secreto.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 19)
  ]);
  assert.ok(!reacquired.reviewItems.some(entry =>
    entry.reason === "relied-on-after-rejection"));

  const corrected = audit([
    event("reject", "Mara oye un rumor.", {
      eventKind: "rejected", chronologyOrder: 1
    }),
    event("correct", "Mara corrige el dato.", {
      eventKind: "corrected", chronologyOrder: 2
    }, 65),
    event("use", "Mara usa el secreto.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 19)
  ]);
  assert.ok(!corrected.reviewItems.some(entry =>
    entry.reason === "relied-on-after-rejection"));
});

test("does not infer post-rejection reliance across an unordered intervening event", () => {
  const result = audit([
    event("reject", "Mara oye un rumor.", {
      eventKind: "rejected", chronologyOrder: 1
    }),
    event("tied-reacquire", "Mara usa el secreto.", {
      eventKind: "acquired", chronologyOrder: 2
    }, 19),
    event("tied-other", "Mara descubre la verdad.", {
      eventKind: "questioned", chronologyOrder: 2
    }, 40),
    event("use", "Mara corrige el dato.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 65)
  ]);
  assert.ok(!result.reviewItems.some(entry =>
    entry.reason === "relied-on-after-rejection"));
});

test("does not flag reliance after explicit reacquisition", () => {
  const result = audit([
    event("forget", "Mara oye un rumor.", {
      eventKind: "forgotten", chronologyOrder: 1
    }),
    event("reacquire", "Mara descubre la verdad.", {
      eventKind: "acquired", chronologyOrder: 2
    }, 40),
    event("use", "Mara corrige el dato.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 65)
  ]);
  assert.ok(!result.reviewItems.some(entry =>
    entry.reason === "relied-on-after-forgetting"));
});

test("does not infer post-forgetting reliance across an unordered intervening event", () => {
  const result = audit([
    event("forget", "Mara oye un rumor.", {
      eventKind: "forgotten", chronologyOrder: 1
    }),
    event("tied-reacquire", "Mara usa el secreto.", {
      eventKind: "acquired", chronologyOrder: 2
    }, 19),
    event("tied-other", "Mara descubre la verdad.", {
      eventKind: "questioned", chronologyOrder: 2
    }, 40),
    event("use", "Mara corrige el dato.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 65)
  ]);
  assert.ok(!result.reviewItems.some(entry =>
    entry.reason === "relied-on-after-forgetting"));
});


test("flags an explicit transfer before the source's first recorded acquisition", () => {
  const result = audit([
    event("recipient-learns", "Mara oye un rumor.", {
      eventKind: "acquired", sourceId: "luis", chronologyOrder: 2
    }),
    event("source-learns", "Mara usa el secreto.", {
      characterId: "luis", eventKind: "acquired", chronologyOrder: 5
    }, 19)
  ]);
  const item = result.reviewItems.find(entry =>
    entry.reason === "acquired-before-source-knew");
  assert.equal(item.eventId, "recipient-learns");
  assert.equal(item.relatedEventId, "source-learns");
  assert.equal(item.sourceId, "luis");
  assert.equal(item.relatedEvidence.excerpt, "Mara usa el secreto.");
});

test("does not infer a source's ignorance when the source has no acquisition event", () => {
  const result = audit([
    event("recipient-learns", "Mara oye un rumor.", {
      eventKind: "acquired", sourceId: "luis", chronologyOrder: 2
    })
  ]);
  assert.ok(!result.reviewItems.some(entry =>
    entry.reason === "acquired-before-source-knew"));
});

test("does not flag transfer when the source's acquisition is earlier or tied", () => {
  const earlier = audit([
    event("source-first", "Mara oye un rumor.", {
      characterId: "luis", eventKind: "acquired", chronologyOrder: 1
    }),
    event("recipient-next", "Mara usa el secreto.", {
      eventKind: "acquired", sourceId: "luis", chronologyOrder: 2
    }, 19)
  ]);
  assert.ok(!earlier.reviewItems.some(entry =>
    entry.reason === "acquired-before-source-knew"));
  const tied = audit([
    event("source-tied", "Mara oye un rumor.", {
      characterId: "luis", eventKind: "acquired", chronologyOrder: 2
    }),
    event("recipient-tied", "Mara usa el secreto.", {
      eventKind: "acquired", sourceId: "luis", chronologyOrder: 2
    }, 19)
  ]);
  assert.ok(!tied.reviewItems.some(entry =>
    entry.reason === "acquired-before-source-knew"));
});

test("flags a recipient who acquires before a source with tied later acquisitions", () => {
  const result = audit([
    event("recipient-before", "Mara oye un rumor.", {
      eventKind: "acquired", sourceId: "luis", chronologyOrder: 2
    }),
    event("source-later-a", "Mara descubre la verdad.", {
      characterId: "luis", eventKind: "acquired", chronologyOrder: 5
    }, 40),
    event("source-later-b", "Mara corrige el dato.", {
      characterId: "luis", eventKind: "acquired", chronologyOrder: 5
    }, 63)
  ]);
  assert.ok(result.reviewItems.some(entry =>
    entry.reason === "acquired-before-source-knew" &&
    entry.eventId === "recipient-before"));
});

test("does not cross knowledge identities or timelines when checking a source", () => {
  const result = audit([
    event("recipient", "Mara oye un rumor.", {
      eventKind: "acquired", sourceId: "luis", chronologyOrder: 2
    }),
    event("different-knowledge", "Mara usa el secreto.", {
      characterId: "luis", knowledgeId: "other-secret",
      eventKind: "acquired", chronologyOrder: 5
    }, 19),
    event("different-timeline", "Mara descubre la verdad.", {
      characterId: "luis", timelineId: "flashback",
      eventKind: "acquired", chronologyOrder: 5
    }, 40)
  ]);
  assert.ok(!result.reviewItems.some(entry =>
    entry.reason === "acquired-before-source-knew"));
});

test("validates and preserves an indirect source chain from immediate relay to original source",()=>{const result=audit([event("recipient","Mara oye un rumor.",{eventKind:"acquired",sourceId:"luis",sourceRelation:"transmitted",sourceChain:["luis","person:carlos","document:archive"],chronologyOrder:2}),event("luis-acquires","Mara usa el secreto.",{characterId:"luis",eventKind:"acquired",chronologyOrder:5},19)]);const item=result.reviewItems.find(entry=>entry.reason==="acquired-before-source-knew");assert.deepEqual(item.sourceChain,["luis","person:carlos","document:archive"]);assert.throws(()=>audit([event("bad-chain","Mara oye un rumor.",{eventKind:"acquired",sourceId:"luis",sourceRelation:"transmitted",sourceChain:["person:carlos","document:archive"]})]),/sourceId debe coincidir/u);assert.throws(()=>audit([event("cycle","Mara oye un rumor.",{eventKind:"acquired",sourceId:"luis",sourceRelation:"transmitted",sourceChain:["luis","person:carlos","luis"]})]),/ciclos/u);assert.throws(()=>audit([event("oversized-chain","Mara oye un rumor.",{eventKind:"acquired",sourceId:"source:0",sourceRelation:"transmitted",sourceChain:Array.from({length:33},(_,index)=>"source:"+index)})]),/máximo de 32/u);});


test("keeps source relation separate from epistemic classification",()=>{const result=audit([event("transmit","Mara oye un rumor.",{eventKind:"acquired",epistemicKind:"rumor",sourceId:"speaker:ana",sourceRelation:"transmitted"})]);assert.equal(result.indexedEvents,1);assert.equal(result.reviewItems.length,0);assert.throws(()=>audit([event("bad-relation","Mara oye un rumor.",{eventKind:"acquired",sourceRelation:"corroborated"})]),/sourceId es obligatorio/u);assert.throws(()=>audit([event("bad-chain-relation","Mara oye un rumor.",{eventKind:"acquired",sourceId:"speaker:ana",sourceRelation:"contradicted",sourceChain:["speaker:ana","document:one"]})]),/sourceRelation transmitted/u);});


test("rejects padded knowledge, character, timeline and source identifiers", () => {
  for (const overrides of [
    { eventId: " event " },
    { characterId: " mara " },
    { knowledgeId: " secret " },
    { timelineId: " main " },
    { sourceId: " luis " },
    { sourceId: "luis", sourceRelation: "transmitted", sourceChain: ["luis", " document:archive "] }
  ]) {
    assert.throws(() => audit([
      event("canonical-identity", "Mara oye un rumor.", overrides)
    ]), /identificador no vacío/u);
  }
});

test("rejects knowledge evidence that splits a Unicode surrogate pair",()=>{
  const emojiText="😀Mara adquiere el dato.";
  const emojiSnapshot={...snapshot,text:emojiText};
  const invalidEvent={...event("split","Mara oye un rumor."),evidence:{
   projectId:emojiSnapshot.projectId,documentId:emojiSnapshot.documentId,
   revision:emojiSnapshot.revision,start:1,end:2,excerpt:emojiText.slice(1,2)
  }};
  assert.throws(()=>auditCharacterKnowledgeProgression({
   requestId:"unicode-boundary",snapshot:emojiSnapshot,events:[invalidEvent]
  }),/snapshot exacto/u);
});

test("requires an explicit transmitted relation for knowledge source chains",()=>{
 const base=event("bad-chain-relation","Mara oye un rumor.",{
  eventKind:"acquired",sourceId:"speaker:ana",
  sourceChain:["speaker:ana","document:archive"]
 });
 assert.throws(()=>audit([base]),/sourceRelation transmitted explícitos/u);
});

test("rejects source chains on knowledge-use events",()=>{
 assert.throws(()=>audit([event("invalid-use-chain","Mara usa el secreto.",{
  eventKind:"used",useMode:"mentioned",sourceId:"speaker:ana",
  sourceRelation:"transmitted",sourceChain:["speaker:ana","document:archive"]
 },19)]),/adquisición o corrección/u);
});

test("rejects malformed and overlong knowledge source chains before indexing",()=>{
 const make=(sourceChain,sourceId="speaker:ana")=>event("chain-check","Mara oye un rumor.",{
  eventKind:"acquired",sourceId,sourceRelation:"transmitted",sourceChain
 });
 assert.throws(()=>audit([make([])]),/al menos dos fuentes/u);
 assert.throws(()=>audit([make(["speaker:ana","speaker:ana"])]),/ciclos|duplicadas/u);
 assert.throws(()=>audit([make(Array.from({length:33},(_,i)=>"source:"+i),"source:0")]),/máximo de 32/u);
 assert.throws(()=>audit([make(["speaker:ana","document:archive"],"speaker:other")]),/coincidir/u);
});

test("rejects snapshots beyond the text processing safety limit",()=>{
 const oversized={...snapshot,text:"x".repeat(2_000_001)};
 assert.throws(()=>auditCharacterKnowledgeProgression({
  requestId:"text-limit",snapshot:oversized,events:[]
 }),/límite de 2.000.000 unidades UTF-16/u);
});
