import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterNarrativeAgency } from "../dist/index.js";

const text = "Mara decidió entrar. Mara abrió la puerta. Mara liberó a Leo. Leo cambió de bando. Mara venció al guardia.";
const snapshot = { projectId: "p", documentId: "d", revision: 1,
  language: "es", sourceFormat: "txt", text };
function evidence(part) {
  const start = text.indexOf(part);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 1,
    start, end: start + part.length, excerpt: part };
}
function event(id, part, order, kind, overrides = {}) {
  return { eventId: id, characterId: "mara", characterRole: "protagonist",
    timelineId: "main", chronologyOrder: order, eventKind: kind,
    agencyLink: "advances-plot", agencyExpectation: "unknown",
    status: "supported", relatedEntityIds: ["leo"], evidence: evidence(part), ...overrides };
}
function audit(events, options = {}) {
  return auditCharacterNarrativeAgency({ requestId: "agency", snapshot,
    coverage: "complete-document", events, ...options });
}

test("summarizes decisions, actions, initiative, consequences and related entities", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "decision"),
    event("e2", "Mara abrió la puerta.", 2, "action"),
    event("e3", "Mara liberó a Leo.", 3, "consequence")
  ]);
  const summary = result.summaries[0];
  assert.equal(summary.decisionCount, 1);
  assert.equal(summary.actionCount, 1);
  assert.equal(summary.consequenceCount, 1);
  assert.deepEqual(summary.relatedEntityIds, ["leo"]);
});

test("reports absent expected agency only with complete-document coverage", () => {
  const item = event("e1", "Mara decidió entrar.", 1, "reaction",
    { agencyExpectation: "expected-agency" });
  assert.ok(audit([item]).signals.some(x => x.reason === "expected-character-agency-not-observed"));
  assert.ok(!audit([item], { coverage: "partial" }).signals.some(
    x => x.reason === "expected-character-agency-not-observed"));
});

test("does not flag optional or unknown agency expectation", () => {
  const result = audit([event("e1", "Mara decidió entrar.", 1, "reaction",
    { agencyExpectation: "optional-agency" })]);
  assert.ok(!result.signals.some(x => x.reason === "expected-character-agency-not-observed"));
});

test("recognizes a decision or initiative as demonstrated agency", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "decision",
      { agencyExpectation: "expected-agency" })
  ]);
  assert.ok(!result.signals.some(x => x.reason === "expected-character-agency-not-observed"));
});

test("reports repeated actions without explicit narrative impact as a review signal", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "action", { agencyLink: "no-explicit-impact" }),
    event("e2", "Mara abrió la puerta.", 2, "action", { agencyLink: "no-explicit-impact" }),
    event("e3", "Mara liberó a Leo.", 3, "action", { agencyLink: "no-explicit-impact" })
  ]);
  assert.ok(result.signals.some(x => x.reason === "character-actions-without-explicit-narrative-impact"));
});

test("does not report actions when at least one has an explicit impact", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "action", { agencyLink: "no-explicit-impact" }),
    event("e2", "Mara abrió la puerta.", 2, "action", { agencyLink: "advances-plot" }),
    event("e3", "Mara liberó a Leo.", 3, "action", { agencyLink: "no-explicit-impact" })
  ]);
  assert.ok(!result.signals.some(x => x.reason === "character-actions-without-explicit-narrative-impact"));
});

test("reports a consequence with no earlier annotated action", () => {
  const result = audit([
    event("e1", "Mara liberó a Leo.", 1, "consequence")
  ]);
  assert.ok(result.signals.some(x => x.reason === "character-consequence-without-prior-action"));
});

test("does not report consequence when an action precedes it", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "action"),
    event("e2", "Mara liberó a Leo.", 2, "consequence")
  ]);
  assert.ok(!result.signals.some(x => x.reason === "character-consequence-without-prior-action"));
});

test("reports central character with no annotated decision or initiative after sufficient events", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "reaction"),
    event("e2", "Mara abrió la puerta.", 2, "reaction"),
    event("e3", "Mara liberó a Leo.", 3, "reaction")
  ]);
  assert.ok(result.signals.some(x => x.reason === "character-role-has-no-decision-or-initiative"));
});

test("does not apply central-agency signal to supporting characters", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "reaction", { characterRole: "supporting" }),
    event("e2", "Mara abrió la puerta.", 2, "reaction", { characterRole: "supporting" }),
    event("e3", "Mara liberó a Leo.", 3, "reaction", { characterRole: "supporting" })
  ]);
  assert.ok(!result.signals.some(x => x.reason === "character-role-has-no-decision-or-initiative"));
});

test("excludes ambiguous events from metrics and conclusions", () => {
  const result = audit([
    event("e1", "Mara decidió entrar.", 1, "decision"),
    event("e2", "Mara abrió la puerta.", 2, "action", { status: "ambiguous" })
  ]);
  assert.equal(result.indexedEvents, 1);
  assert.equal(result.excludedAmbiguousEvents, 1);
});

test("validates exact evidence, snapshot identity and IDs", () => {
  assert.throws(() => audit([event("e1", "Mara decidió entrar.", 1, "action", {
    evidence: { ...evidence("Mara decidió entrar."), revision: 2 }
  })]), /evidencia no coincide/u);
  assert.throws(() => audit([event("e1", "Mara decidió entrar.", 1, "action", {
    characterId: " "
  })]), /characterId/u);
});

test("validates event kinds, role, agency link and related IDs", () => {
  assert.throws(() => audit([event("e1", "Mara decidió entrar.", 1, "bad")]), /eventKind/u);
  assert.throws(() => audit([event("e1", "Mara decidió entrar.", 1, "action", {
    characterRole: "bad"
  })]), /characterRole/u);
  assert.throws(() => audit([event("e1", "Mara decidió entrar.", 1, "action", {
    agencyLink: "bad"
  })]), /agencyLink/u);
  assert.throws(() => audit([event("e1", "Mara decidió entrar.", 1, "action", {
    relatedEntityIds: ["leo", "leo"]
  })]), /relatedEntityId duplicado/u);
});

test("rejects duplicate event IDs, evidence ranges, chronology and role inconsistency", () => {
  assert.throws(() => audit([
    event("e1", "Mara decidió entrar.", 1, "action"),
    event("e1", "Mara abrió la puerta.", 2, "action")
  ]), /eventId duplicado/u);
  assert.throws(() => audit([
    event("e1", "Mara decidió entrar.", 1, "action"),
    event("e2", "Mara decidió entrar.", 2, "action")
  ]), /Evidencia duplicada/u);
  assert.throws(() => audit([
    event("e1", "Mara decidió entrar.", 1, "action"),
    event("e2", "Mara abrió la puerta.", 1, "action")
  ]), /chronologyOrder duplicado/u);
  assert.throws(() => audit([
    event("e1", "Mara decidió entrar.", 1, "action"),
    event("e2", "Mara abrió la puerta.", 2, "action", { characterRole: "supporting" })
  ]), /characterRole inconsistente/u);
});

test("validates coverage and resource limits", () => {
  assert.throws(() => audit([], { coverage: "bad" }), /coverage/u);
  assert.throws(() => auditCharacterNarrativeAgency({ requestId: "x",
    snapshot: { ...snapshot, text: "x".repeat(2_000_001) },
    coverage: "partial", events: [] }), /2.000.000/u);
  assert.throws(() => auditCharacterNarrativeAgency({ requestId: "x", snapshot,
    coverage: "partial", events: Array(10_001).fill(null) }), /10.000/u);
});

test("returns immutable deterministic results without mutating inputs", () => {
  const events = [event("e1", "Mara decidió entrar.", 1, "decision")];
  const first = audit(events);
  assert.deepEqual(first, audit(events));
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.summaries));
  assert.ok(Object.isFrozen(first.summaries[0].relatedEntityIds));
  assert.ok(Object.isFrozen(first.signals));
  assert.equal(events.length, 1);
});


test("rejects duplicate agency event IDs even when one event is ambiguous", () => {
  assert.throws(() => audit([
    event("same-id", "Mara decidió entrar.", 1, "decision", { status: "ambiguous" }),
    event("same-id", "Mara abrió la puerta.", 2, "action")
  ]), /eventId duplicado/u);
});

test("rejects duplicate evidence ranges across ambiguous and supported agency events", () => {
  assert.throws(() => audit([
    event("ambiguous", "Mara decidió entrar.", 1, "decision", { status: "ambiguous" }),
    event("supported", "Mara decidió entrar.", 2, "action")
  ]), /Evidencia duplicada/u);
});
