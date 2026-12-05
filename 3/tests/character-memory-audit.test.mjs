import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterMemoryContinuity } from "../dist/index.js";

const text = "Lia recuerda la tormenta. Lia olvida la tormenta. Lia vuelve a recordar la tormenta. Lia corrige el recuerdo.";
const snapshot = { projectId: "p", documentId: "d", revision: 3,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3,
    start, end: start + excerpt.length, excerpt };
}
function event(eventId, excerpt, overrides = {}, from = 0) {
  return { eventId, characterId: "lia", memoryId: "storm",
    timelineId: "main", chronologyOrder: 1, status: "supported",
    eventKind: "formed", originKind: "personal-experience",
    evidence: evidence(excerpt, from), ...overrides };
}
function audit(events) {
  return auditCharacterMemoryContinuity({ requestId: "memory-audit", snapshot, events });
}

test("flags recall before the first source-declared memory formation", () => {
  const result = audit([
    event("recall", "Lia recuerda la tormenta.", {
      eventKind: "recalled", useMode: "relied-on", chronologyOrder: 1
    }),
    event("form", "Lia olvida la tormenta.", { chronologyOrder: 2 }, 25)
  ]);
  assert.equal(result.reviewItems[0].reason, "memory-used-before-formation");
  assert.equal(result.reviewItems[0].relatedEventId, "form");
});

test("does not infer pre-formation use when no formation event is supplied", () => {
  const result = audit([
    event("use", "Lia recuerda la tormenta.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 1
    })
  ]);
  assert.ok(!result.reviewItems.some(item => item.reason === "memory-used-before-formation"));
});

test("does not infer pre-formation use when an earlier tied formation may exist", () => {
  const result = audit([
    event("tied-form", "Lia recuerda la tormenta.", {
      eventKind: "formed", chronologyOrder: 1
    }),
    event("tied-other", "Lia olvida la tormenta.", {
      eventKind: "forgotten", chronologyOrder: 1
    }, 25),
    event("use", "Lia vuelve a recordar la tormenta.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 2
    }, 50),
    event("later-form", "Lia corrige el recuerdo.", {
      eventKind: "formed", chronologyOrder: 3
    }, 85)
  ]);
  assert.ok(!result.reviewItems.some(item => item.reason === "memory-used-before-formation"));
});

test("flags use after an explicit forgetting event", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 1 }),
    event("forget", "Lia olvida la tormenta.", { eventKind: "forgotten",
      chronologyOrder: 2 }, 25),
    event("use", "Lia vuelve a recordar la tormenta.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 50)
  ]);
  assert.equal(result.reviewItems[0].reason, "memory-used-after-forgetting");
  assert.equal(result.reviewItems[0].relatedEventId, "forget");
});

test("a later formation restores the explicitly available memory", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 1 }),
    event("forget", "Lia olvida la tormenta.", { eventKind: "forgotten",
      chronologyOrder: 2 }, 25),
    event("reform", "Lia vuelve a recordar la tormenta.", {
      eventKind: "formed", chronologyOrder: 3
    }, 50),
    event("use", "Lia corrige el recuerdo.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 4
    }, 85)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("does not flag merely mentioning or investigating a memory", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 1 }),
    event("mention", "Lia olvida la tormenta.", {
      eventKind: "used", useMode: "mentioned", originKind: "unknown",
      chronologyOrder: 2
    }, 25),
    event("investigate", "Lia vuelve a recordar la tormenta.", {
      eventKind: "recalled", useMode: "investigated", originKind: "unknown",
      chronologyOrder: 3
    }, 50)
  ]);
  assert.deepEqual(result.reviewItems, []);
});

test("flags reliance on a memory with unclassified origin", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 1 }),
    event("use", "Lia olvida la tormenta.", {
      eventKind: "used", useMode: "relied-on", originKind: "unknown",
      chronologyOrder: 2
    }, 25)
  ]);
  assert.equal(result.reviewItems[0].reason, "memory-origin-unclassified");
});

test("records an explicit correction with previous evidence", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 1 }),
    event("correct", "Lia corrige el recuerdo.", {
      eventKind: "corrected", chronologyOrder: 2
    }, 85)
  ]);
  const item = result.reviewItems.find(entry => entry.reason === "memory-correction");
  assert.equal(item.relatedEventId, "form");
  assert.equal(item.relatedEvidence.excerpt, "Lia recuerda la tormenta.");
});

test("records an explicit dispute without deciding who is right", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 1 }),
    event("dispute", "Lia olvida la tormenta.", {
      eventKind: "disputed", chronologyOrder: 2
    }, 25)
  ]);
  assert.equal(result.reviewItems[0].reason, "memory-disputed");
});

test("isolates characters, memories and timelines", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", {
      eventKind: "formed", chronologyOrder: 1
    }),
    event("use", "Lia olvida la tormenta.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 2
    }, 25),
    event("other-character", "Lia vuelve a recordar la tormenta.", {
      characterId: "noa", chronologyOrder: 2
    }, 50),
    event("other-timeline", "Lia corrige el recuerdo.", {
      timelineId: "flashback", chronologyOrder: 2
    }, 85)
  ]);
  assert.deepEqual(result.reviewItems, []);
  assert.equal(result.indexedCharacters, 2);
  assert.equal(result.indexedMemories, 3);
});

test("excludes ambiguous memory events", () => {
  const result = audit([event("ambiguous", "Lia recuerda la tormenta.", {
    status: "ambiguous", eventKind: "used", useMode: "relied-on",
    originKind: "unknown"
  })]);
  assert.equal(result.indexedEvents, 0);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.deepEqual(result.reviewItems, []);
});

test("rejects duplicate event IDs and duplicate character evidence", () => {
  assert.throws(() => audit([
    event("same", "Lia recuerda la tormenta."),
    event("same", "Lia olvida la tormenta.", {}, 25)
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("one", "Lia recuerda la tormenta."),
    event("two", "Lia recuerda la tormenta.")
  ]), /Evidencia duplicada/u);
});

test("rejects invalid snapshot evidence and missing use mode", () => {
  const base = evidence("Lia recuerda la tormenta.");
  assert.throws(() => audit([event("bad", "Lia recuerda la tormenta.", {
    evidence: { ...base, revision: 8 }
  })]), /snapshot exacto/u);
  assert.throws(() => audit([event("used", "Lia recuerda la tormenta.", {
    eventKind: "used"
  })]), /useMode/u);
});

test("validates chronology, enumerations and event budget", () => {
  assert.throws(() => audit([event("bad", "Lia recuerda la tormenta.", {
    chronologyOrder: 1.25
  })]), /chronologyOrder/u);
  assert.throws(() => audit([event("bad", "Lia recuerda la tormenta.", {
    originKind: "dream"
  })]), /eventKind u originKind/u);
  assert.throws(() => audit(new Array(10_001)), /10.000/u);
});

test("returns deterministic immutable output", () => {
  const events = [
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 1 }),
    event("forget", "Lia olvida la tormenta.", {
      eventKind: "forgotten", chronologyOrder: 2
    }, 25),
    event("use", "Lia vuelve a recordar la tormenta.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 50)
  ];
  const result = audit(events);
  assert.deepEqual(result, audit(events));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.reviewItems));
  assert.ok(Object.isFrozen(result.reviewItems[0]));
});


test("rejects negative chronology and duplicate IDs across ambiguous events", () => {
  assert.throws(() => audit([event("negative", "Lia recuerda la tormenta.", {
    chronologyOrder: -1
  })]), /no negativo/u);
  assert.throws(() => audit([
    event("same", "Lia recuerda la tormenta.", { status: "ambiguous" }),
    event("same", "Lia olvida la tormenta.", { chronologyOrder: 2 }, 25)
  ]), /eventId duplicado/u);
});

test("rejects evidence offsets that split a UTF-16 surrogate pair", () => {
  const unicodeSnapshot = { ...snapshot, text: "😀" };
  const item = event("unicode", "Lia recuerda la tormenta.");
  item.evidence = { projectId: "p", documentId: "d", revision: 3,
    start: 1, end: 2, excerpt: String.fromCharCode(0xde00) };
  assert.throws(() => auditCharacterMemoryContinuity({
    requestId: "unicode-boundary", snapshot: unicodeSnapshot, events: [item]
  }), /snapshot exacto/u);
});

test("excludes tied formation and forgetting events from memory availability inference", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", { chronologyOrder: 2 }),
    event("forget", "Lia olvida la tormenta.", {
      eventKind: "forgotten", chronologyOrder: 2
    }, 25),
    event("use", "Lia vuelve a recordar la tormenta.", {
      eventKind: "used", useMode: "relied-on", chronologyOrder: 3
    }, 50)
  ]);
  assert.equal(result.excludedUnorderedEvents, 2);
  assert.ok(!result.reviewItems.some(item => item.reason === "memory-used-after-forgetting"));
  assert.ok(!result.reviewItems.some(item => item.reason === "memory-used-before-formation"));
});


test("does not treat mention or investigation as reliance before formation or after forgetting", () => {
  const result = audit([
    event("mention-before", "Lia recuerda la tormenta.", {
      eventKind: "used", useMode: "mentioned", chronologyOrder: 1
    }),
    event("form", "Lia olvida la tormenta.", {
      eventKind: "formed", chronologyOrder: 2
    }, 25),
    event("forget", "Lia vuelve a recordar la tormenta.", {
      eventKind: "forgotten", chronologyOrder: 3
    }, 50),
    event("investigate-after", "Lia corrige el recuerdo.", {
      eventKind: "recalled", useMode: "investigated", chronologyOrder: 4
    }, 85)
  ]);
  assert.equal(result.reviewItems.some(item =>
    item.reason === "memory-used-before-formation" ||
    item.reason === "memory-used-after-forgetting"), false);
});

test("still flags explicit reliance after forgetting", () => {
  const result = audit([
    event("form", "Lia recuerda la tormenta.", {
      eventKind: "formed", chronologyOrder: 1
    }),
    event("forget", "Lia olvida la tormenta.", {
      eventKind: "forgotten", chronologyOrder: 2
    }, 25),
    event("rely", "Lia vuelve a recordar la tormenta.", {
      eventKind: "recalled", useMode: "relied-on", chronologyOrder: 3
    }, 50)
  ]);
  assert.ok(result.reviewItems.some(item =>
    item.reason === "memory-used-after-forgetting"));
});

test("preserves the declared external source on memory review items",()=>{const result=audit([event("form","Lia recuerda la tormenta.",{chronologyOrder:1}),event("correct","Lia corrige el recuerdo.",{eventKind:"corrected",chronologyOrder:2,originKind:"told-by-other",sourceId:"speaker:mar"},85)]);const item=result.reviewItems.find(entry=>entry.reason==="memory-correction");assert.equal(item.sourceId,"speaker:mar");});

test("validates and preserves an indirect source chain in memory review",()=>{const result=audit([event("form","Lia recuerda la tormenta.",{chronologyOrder:1}),event("correct","Lia corrige el recuerdo.",{eventKind:"corrected",chronologyOrder:2,originKind:"told-by-other",sourceId:"speaker:bea",sourceRelation:"transmitted",sourceChain:["speaker:bea","speaker:carlos","document:letter-7"]},85)]);const item=result.reviewItems.find(entry=>entry.reason==="memory-correction");assert.deepEqual(item.sourceChain,["speaker:bea","speaker:carlos","document:letter-7"]);});


test("preserves corroborating and contradicting memory sources as distinct declared relations",()=>{const result=audit([event("base","Lia recuerda la tormenta.",{chronologyOrder:1}),event("corroboration","Lia olvida la tormenta.",{eventKind:"disputed",chronologyOrder:2,sourceId:"witness:bea",sourceRelation:"corroborated"},25),event("contradiction","Lia vuelve a recordar la tormenta.",{eventKind:"disputed",chronologyOrder:3,sourceId:"document:log",sourceRelation:"contradicted"},50)]);assert.equal(result.reviewItems.length,2);assert.deepEqual(result.reviewItems.map(x=>x.sourceRelation).sort(),["contradicted","corroborated"]);});

test("rejects oversized provenance chains before building memory history", () => {
  const sourceChain = Array.from({ length: 33 }, (_, index) => "source-" + index);
  assert.throws(() => audit([
    event("transmitted-memory", "Lia recuerda la tormenta.", {
      sourceId: sourceChain[0], sourceRelation: "transmitted", sourceChain
    })
  ]), /máximo de 32 fuentes/u);
});

test("requires an explicit transmitted relation for memory source chains",()=>{
 const base=event("bad-chain-relation","Lia corrige el recuerdo.",{
  eventKind:"corrected",originKind:"told-by-other",sourceId:"speaker:bea",
  sourceChain:["speaker:bea","document:letter"]
 });
 assert.throws(()=>audit([base]),/sourceRelation transmitted explícitos/u);
});

test("rejects source chains on memory-use events",()=>{
 assert.throws(()=>audit([event("invalid-use-chain","Lia recuerda la tormenta.",{
  eventKind:"used",useMode:"mentioned",originKind:"told-by-other",
  sourceId:"speaker:bea",sourceRelation:"transmitted",
  sourceChain:["speaker:bea","document:letter"]
 })]),/formación o corrección/u);
});

test("rejects snapshots beyond the text processing safety limit",()=>{
 const oversized={...snapshot,text:"x".repeat(2_000_001)};
 assert.throws(()=>auditCharacterMemoryContinuity({
  requestId:"text-limit",snapshot:oversized,events:[]
 }),/límite de 2.000.000 unidades UTF-16/u);
});
