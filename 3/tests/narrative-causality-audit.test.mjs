import test from "node:test";
import assert from "node:assert/strict";
import { auditNarrativeCausality } from "../dist/index.js";

const text = "La tormenta destruyó el puente. El pueblo quedó aislado. La médica llegó por el camino viejo.";
const snapshot = { projectId: "p", documentId: "d", revision: 3,
  language: "es", sourceFormat: "txt", text };
function evidence(excerpt, from = 0) {
  const start = text.indexOf(excerpt, from);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3,
    start, end: start + excerpt.length, excerpt };
}
function event(id, excerpt, order, assessment = "unknown", overrides = {}) {
  return { eventId: id, timelineId: "main", status: "supported",
    chronologyOrder: order, causeAssessment: assessment,
    evidence: evidence(excerpt), ...overrides };
}
function link(id, causeEventId, effectEventId, relation = "causes", overrides = {}) {
  return { linkId: id, causeEventId, effectEventId, relation,
    status: "supported", evidence: evidence("El pueblo quedó aislado."), ...overrides };
}
function audit(events, links = [], coverage = "complete-document") {
  return auditNarrativeCausality({ requestId: "causality", snapshot, coverage, events, links });
}

test("accepts an explicit causal chain with forward chronology", () => {
  const result = audit([
    event("storm", "La tormenta destruyó el puente.", 1),
    event("isolation", "El pueblo quedó aislado.", 2, "causal-link-identified")
  ], [link("l1", "storm", "isolation")]);
  assert.equal(result.causalLinkCount, 1);
  assert.equal(result.signals.length, 0);
});

test("keeps correlation separate from causality", () => {
  const result = audit([
    event("storm", "La tormenta destruyó el puente.", 1),
    event("isolation", "El pueblo quedó aislado.", 2)
  ], [link("corr", "storm", "isolation", "correlates-with")]);
  assert.equal(result.correlationLinkCount, 1);
  assert.equal(result.causalLinkCount, 0);
});

test("counts contributes-to, enables and prevents as distinct causal relations", () => {
  const events = [
    event("a", "La tormenta destruyó el puente.", 1),
    event("b", "El pueblo quedó aislado.", 2),
    event("c", "La médica llegó por el camino viejo.", 3)
  ];
  const result = audit(events, [
    link("one", "a", "b", "contributes-to"),
    link("two", "b", "c", "enables", { evidence: evidence("La médica llegó por el camino viejo.") })
  ]);
  assert.equal(result.causalLinkCount, 2);
  assert.equal(result.signals.length, 0);
});

test("reports an effect explicitly marked without identified cause only with complete coverage", () => {
  const isolated = event("isolated", "El pueblo quedó aislado.", 2, "no-cause-identified");
  assert.equal(audit([isolated]).signals[0].reason, "effect-marked-without-identified-cause");
  assert.equal(audit([isolated], [], "partial").signals.length, 0);
});

test("does not flag explicitly independent events", () => {
  const result = audit([event("arrival", "La médica llegó por el camino viejo.", 3, "independent")]);
  assert.equal(result.independentEventCount, 1);
  assert.equal(result.signals.length, 0);
});

test("preserves unknown causal assessment without assuming missing cause", () => {
  const result = audit([event("unknown", "El pueblo quedó aislado.", 2, "unknown")]);
  assert.equal(result.unknownAssessmentCount, 1);
  assert.equal(result.signals.length, 0);
});

test("reports a causal-link-identified event whose link is absent from the input", () => {
  const result = audit([event("effect", "El pueblo quedó aislado.", 2, "causal-link-identified")]);
  assert.ok(result.signals.some(item => item.reason === "causal-link-unverified-or-unknown"));
});

test("flags causal relations that point forward in chronology", () => {
  const result = audit([
    event("effect", "El pueblo quedó aislado.", 1),
    event("cause", "La tormenta destruyó el puente.", 2)
  ], [link("backwards", "cause", "effect")]);
  assert.ok(result.signals.some(item => item.reason === "causal-link-points-forward-in-time"));
});

test("does not flag correlational temporal inversions as causal links", () => {
  const result = audit([
    event("effect", "El pueblo quedó aislado.", 1),
    event("cause", "La tormenta destruyó el puente.", 2)
  ], [link("corr", "cause", "effect", "correlates-with")]);
  assert.equal(result.signals.some(item => item.reason === "causal-link-points-forward-in-time"), false);
  assert.equal(result.causalLinkCount, 0);
  assert.equal(result.correlationLinkCount, 1);
});

test("excludes ambiguous events and links", () => {
  const result = audit([
    event("cause", "La tormenta destruyó el puente.", 1),
    event("effect", "El pueblo quedó aislado.", 2, "unknown", { status: "ambiguous" })
  ], [link("uncertain", "cause", "effect", "causes", { status: "ambiguous" })]);
  assert.equal(result.excludedAmbiguousEvents, 1);
  assert.equal(result.excludedAmbiguousLinks, 1);
  assert.equal(result.indexedEvents, 1);
  assert.equal(result.indexedLinks, 0);
});

test("validates evidence against the exact snapshot and revision", () => {
  assert.throws(() => audit([
    event("bad", "La tormenta destruyó el puente.", 1, "unknown", {
      evidence: { ...evidence("La tormenta destruyó el puente."), revision: 9 }
    })
  ]), /snapshot/u);
});

test("rejects invalid links, self-links, missing endpoints and cross-timeline links", () => {
  const events = [
    event("a", "La tormenta destruyó el puente.", 1),
    event("b", "El pueblo quedó aislado.", 2)
  ];
  assert.throws(() => audit(events, [link("self", "a", "a")]), /consigo mismo/u);
  assert.throws(() => audit(events, [link("missing", "a", "z")]), /extremos/u);
  assert.throws(() => audit([
    events[0], { ...events[1], timelineId: "other" }
  ], [link("cross", "a", "b")]), /misma timelineId/u);
  assert.throws(() => audit(events, [link("bad", "a", "b", "maybe")]), /relation/u);
});

test("rejects duplicate IDs, duplicate event evidence and negative chronology", () => {
  assert.throws(() => audit([
    event("same", "La tormenta destruyó el puente.", 1),
    event("same", "El pueblo quedó aislado.", 2)
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("a", "La tormenta destruyó el puente.", 1),
    event("b", "La tormenta destruyó el puente.", 2)
  ]), /Evidencia de evento duplicada/u);
  assert.throws(() => audit([
    event("a", "La tormenta destruyó el puente.", -1)
  ]), /chronologyOrder/u);
});

test("validates assessment, coverage and resource budgets", () => {
  assert.throws(() => audit([
    event("bad", "La tormenta destruyó el puente.", 1, "maybe")
  ]), /causeAssessment/u);
  assert.throws(() => auditNarrativeCausality({
    requestId: "x", snapshot, coverage: "maybe", events: [], links: []
  }), /coverage/u);
  assert.throws(() => auditNarrativeCausality({
    requestId: "x", snapshot: { ...snapshot, text: "x".repeat(2_000_001) },
    coverage: "partial", events: [], links: []
  }), /2.000.000/u);
  assert.throws(() => auditNarrativeCausality({
    requestId: "x", snapshot, coverage: "partial",
    events: Array(10_001).fill(null), links: []
  }), /10.000/u);
  assert.throws(() => auditNarrativeCausality({
    requestId: "x", snapshot, coverage: "partial", events: [],
    links: Array(20_001).fill(null)
  }), /20.000/u);
});

test("returns deterministic frozen reports and does not mutate input", () => {
  const events = [
    event("a", "La tormenta destruyó el puente.", 1),
    event("b", "El pueblo quedó aislado.", 2, "causal-link-identified")
  ];
  const links = [link("l", "a", "b")];
  const first = audit(events, links);
  assert.deepEqual(first, audit(events, links));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.signals));
  assert.equal(events.length, 2);
  assert.equal(links.length, 1);
});

test("reports unknown relations separately from verified causal links", () => {
  const result = audit([
    event("a", "La tormenta destruyó el puente.", 1),
    event("b", "El pueblo quedó aislado.", 2)
  ], [link("unknown", "a", "b", "unknown")]);
  assert.equal(result.causalLinkCount, 0);
  assert.ok(result.signals.some(item => item.reason === "causal-link-unverified-or-unknown"));
});


test("detects directed cycles among supported causal links and preserves evidence", () => {
  const events = [
    event("storm", "La tormenta destruyó el puente.", 1),
    event("isolation", "El pueblo quedó aislado.", 1)
  ];
  const result = audit(events, [
    link("storm-causes-isolation", "storm", "isolation", "causes"),
    link("isolation-enables-storm", "isolation", "storm", "enables")
  ]);
  const cycles = result.signals.filter(item => item.reason === "causal-cycle-detected");
  assert.equal(cycles.length, 1);
  assert.deepEqual(cycles[0].eventIds, ["isolation", "storm"]);
  assert.equal(cycles[0].evidence.length, 4);
  assert.match(cycles[0].linkId, /isolation-enables-storm/u);
  assert.match(cycles[0].linkId, /storm-causes-isolation/u);
});

test("does not create causal cycles from correlation-only edges", () => {
  const events = [
    event("storm", "La tormenta destruyó el puente.", 1),
    event("isolation", "El pueblo quedó aislado.", 1)
  ];
  const result = audit(events, [
    link("corr-a", "storm", "isolation", "correlates-with"),
    link("corr-b", "isolation", "storm", "correlates-with")
  ]);
  assert.equal(result.correlationLinkCount, 2);
  assert.equal(result.causalLinkCount, 0);
  assert.equal(result.signals.some(item => item.reason === "causal-cycle-detected"), false);
});

test("detects a cycle inside a larger acyclic causal graph without merging unrelated events", () => {
  const events = [
    event("storm", "La tormenta destruyó el puente.", 1),
    event("isolation", "El pueblo quedó aislado.", 2),
    event("arrival", "La médica llegó por el camino viejo.", 3)
  ];
  const result = audit(events, [
    link("a-b", "storm", "isolation", "causes"),
    link("b-a", "isolation", "storm", "contributes-to"),
    link("b-c", "isolation", "arrival", "enables", {
      evidence: evidence("La médica llegó por el camino viejo.")
    })
  ]);
  const cycle = result.signals.find(item => item.reason === "causal-cycle-detected");
  assert.deepEqual(cycle?.eventIds, ["isolation", "storm"]);
  assert.equal(cycle?.eventIds.includes("arrival"), false);
});

 
test("audits a long acyclic causal chain without overflowing the JavaScript call stack",()=>{
 const count=6000;
 const parts=Array.from({length:count},(_,i)=>"E"+i);
 const longText=parts.join(" ");
 const longSnapshot={projectId:"p",documentId:"long",revision:1,language:"en",sourceFormat:"txt",text:longText};
 const longEvidence=(i)=>{const excerpt="E"+i;const start=longText.indexOf(excerpt);return {projectId:"p",documentId:"long",revision:1,start,end:start+excerpt.length,excerpt};};
 const events=parts.map((_,i)=>({eventId:"event-"+i,timelineId:"main",status:"supported",chronologyOrder:i,causeAssessment:"unknown",evidence:longEvidence(i)}));
 const links=Array.from({length:count-1},(_,i)=>({linkId:"link-"+i,causeEventId:"event-"+i,effectEventId:"event-"+(i+1),relation:"causes",status:"supported",evidence:longEvidence(i)}));
 const result=auditNarrativeCausality({requestId:"long-chain",snapshot:longSnapshot,coverage:"partial",events,links});
 assert.equal(result.indexedEvents,count);
 assert.equal(result.indexedLinks,count-1);
 assert.equal(result.signals.length,0);
});

 
test("detects a deep causal cycle without recursive stack growth",()=>{
 const count=6000;
 const parts=Array.from({length:count},(_,i)=>"C"+i);
 const longText=parts.join(" ");
 const snapshot={projectId:"p",documentId:"deep-cycle",revision:1,language:"en",sourceFormat:"txt",text:longText};
 const evidenceAt=i=>{const excerpt="C"+i;const start=longText.indexOf(excerpt);return {projectId:"p",documentId:"deep-cycle",revision:1,start,end:start+excerpt.length,excerpt};};
 const events=parts.map((_,i)=>({eventId:"cycle-"+i,timelineId:"main",status:"supported",chronologyOrder:i,causeAssessment:"unknown",evidence:evidenceAt(i)}));
 const links=Array.from({length:count},(_,i)=>({linkId:"cycle-link-"+i,causeEventId:"cycle-"+i,effectEventId:"cycle-"+((i+1)%count),relation:"causes",status:"supported",evidence:evidenceAt(i)}));
 const result=auditNarrativeCausality({requestId:"deep-cycle",snapshot,coverage:"partial",events,links});
 const cycle=result.signals.find(signal=>signal.reason==="causal-cycle-detected");
 assert.ok(cycle);
 assert.equal(cycle.eventIds.length,count);
});

test("flags equal event order as temporally unresolved instead of validating causal direction", () => {
  const result = audit([
    event("cause", "La tormenta destruyó el puente.", 4),
    event("effect", "El pueblo quedó aislado.", 4)
  ], [link("same-order", "cause", "effect")]);
  assert.ok(result.signals.some(item => item.reason === "causal-link-temporally-unresolved"));
  assert.equal(result.causalLinkCount, 1);
});

test("rejects duplicate event IDs even when the first occurrence is ambiguous",()=>{
 assert.throws(()=>audit([
  event("same","La tormenta destruyó el puente.",1,"unknown",{status:"ambiguous"}),
  event("same","El pueblo quedó aislado.",2)
 ]),/eventId duplicado/u);
});

test("rejects duplicate causal link IDs even when the first link is ambiguous",()=>{
 const events=[event("a","La tormenta destruyó el puente.",1),event("b","El pueblo quedó aislado.",2)];
 assert.throws(()=>audit(events,[link("same","a","b","causes",{status:"ambiguous"}),link("same","a","b")]),/linkId duplicado/u);
});

test("rejects causal evidence that splits a Unicode surrogate pair",()=>{
 const unicodeText="😀La tormenta destruyó el puente.";
 const unicodeSnapshot={...snapshot,text:unicodeText};
 const invalidEvidence={projectId:"p",documentId:"d",revision:3,start:1,end:3,excerpt:unicodeText.slice(1,3)};
 assert.throws(()=>auditNarrativeCausality({
  requestId:"unicode-boundary",snapshot:unicodeSnapshot,coverage:"partial",
  events:[{eventId:"split-event",timelineId:"main",status:"supported",chronologyOrder:1,causeAssessment:"unknown",evidence:invalidEvidence}],
  links:[]
 }),/snapshot/u);
});
