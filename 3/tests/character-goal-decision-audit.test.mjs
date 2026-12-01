import test from "node:test";
import assert from "node:assert/strict";
import { auditCharacterGoalsDecisionsAndConsequences } from "../dist/index.js";

const text = "Mara quiere salvar a Leo. Mara decide huir. Mara pierde el mapa. Mara rescata a Leo.";
const snapshot = { projectId: "p", documentId: "d", revision: 3,
  language: "es", sourceFormat: "txt", text };
function ev(part) {
  const start = text.indexOf(part);
  assert.notEqual(start, -1);
  return { projectId: "p", documentId: "d", revision: 3,
    start, end: start + part.length, excerpt: part };
}
function goal(id, part, overrides = {}) {
  return { goalId: id, characterId: "mara", timelineId: "main",
    phase: "pursued", expectation: "unknown", status: "supported",
    chronologyOrder: 1, evidence: ev(part), ...overrides };
}
function decision(id, part, overrides = {}) {
  return { decisionId: id, characterId: "mara", timelineId: "main",
    alignment: "supports-goal", consequenceIds: [], consequenceExpected: false,
    status: "supported", chronologyOrder: 2, evidence: ev(part), ...overrides };
}
function consequence(id, part, overrides = {}) {
  return { consequenceId: id, characterId: "mara", timelineId: "main",
    decisionIds: [], effect: "advances-goal", status: "supported",
    chronologyOrder: 3, evidence: ev(part), ...overrides };
}
function audit(goals = [], decisions = [], consequences = [], extra = {}) {
  return auditCharacterGoalsDecisionsAndConsequences({
    requestId: "goals-decisions", snapshot, coverage: "complete-document",
    goals, decisions, consequences, ...extra
  });
}

test("summarizes objectives, decisions and consequences per character and timeline", () => {
  const result = audit(
    [goal("save", "Mara quiere salvar a Leo.")],
    [decision("d1", "Mara decide huir.", { goalId: "save", consequenceIds: ["c1"] })],
    [consequence("c1", "Mara pierde el mapa.", { decisionIds: ["d1"], goalId: "save" })]
  );
  assert.equal(result.indexedGoals, 1);
  assert.equal(result.indexedDecisions, 1);
  assert.equal(result.indexedConsequences, 1);
  assert.equal(result.summaries[0].linkedConsequences, 1);
});

test("flags a decision explicitly annotated as conflicting with its stated goal", () => {
  const result = audit([goal("save", "Mara quiere salvar a Leo.")],
    [decision("d1", "Mara decide huir.", { goalId: "save", alignment: "conflicts-with-goal" })]);
  assert.ok(result.signals.some(x => x.reason === "decision-conflicts-with-stated-goal"));
});

test("flags an explicit decision to abandon a stated goal", () => {
  const result = audit([goal("save", "Mara quiere salvar a Leo.")],
    [decision("d1", "Mara decide huir.", { goalId: "save", alignment: "abandons-goal" })]);
  assert.ok(result.signals.some(x => x.reason === "decision-abandons-stated-goal"));
});

test("does not flag a decision aligned with its goal", () => {
  const result = audit([goal("save", "Mara quiere salvar a Leo.")],
    [decision("d1", "Mara decide huir.", { goalId: "save" })]);
  assert.ok(!result.signals.some(x => x.reason === "decision-conflicts-with-stated-goal"));
});

test("flags expected consequence only with complete coverage", () => {
  const d = decision("d1", "Mara decide huir.", { consequenceExpected: true });
  assert.ok(audit([], [d]).signals.some(x => x.reason === "decision-without-expected-consequence"));
  assert.ok(!audit([], [d], [], { coverage: "partial" }).signals.some(
    x => x.reason === "decision-without-expected-consequence"));
});

test("flags consequences that have no linked decision", () => {
  const result = audit([], [], [consequence("c1", "Mara pierde el mapa.")]);
  assert.ok(result.signals.some(x => x.reason === "consequence-without-linked-decision"));
});

test("flags a consequence linked to a different character", () => {
  const result = audit([], [
    decision("d1", "Mara decide huir.", { consequenceIds: ["c1"] })
  ], [consequence("c1", "Mara pierde el mapa.", {
    decisionIds: ["d1"], characterId: "leo"
  })]);
  assert.ok(result.signals.some(x => x.reason === "consequence-linked-to-another-character"));
});

test("flags fulfilled goals without an explicitly linked outcome", () => {
  const result = audit([goal("save", "Mara quiere salvar a Leo.", { phase: "fulfilled" })]);
  assert.ok(result.signals.some(x => x.reason === "goal-fulfilled-without-linked-outcome"));
});

test("flags expected goal outcome only with complete coverage", () => {
  const g = goal("save", "Mara quiere salvar a Leo.", { expectation: "expected-outcome" });
  assert.ok(audit([g]).signals.some(x => x.reason === "expected-goal-outcome-not-observed"));
  assert.ok(!audit([g], [], [], { coverage: "partial" }).signals.some(
    x => x.reason === "expected-goal-outcome-not-observed"));
});

test("allows fulfilled goal when a consequence is linked to the goal", () => {
  const result = audit([goal("save", "Mara quiere salvar a Leo.", { phase: "fulfilled" })],
    [], [consequence("c1", "Mara pierde el mapa.", { goalId: "save" })]);
  assert.ok(!result.signals.some(x => x.reason === "goal-fulfilled-without-linked-outcome"));
});

test("flags unresolved goal references and inconsistent decision-consequence links", () => {
  const result = audit([], [
    decision("d1", "Mara decide huir.", { goalId: "missing", consequenceIds: ["c1"] })
  ], [consequence("c1", "Mara pierde el mapa.", { decisionIds: ["other"] })]);
  assert.ok(result.signals.some(x => x.reason === "goal-link-unresolved"));
  const missingDecision = audit([], [], [consequence("c2", "Mara rescata a Leo.", {
    decisionIds: ["not-present"]
  })]);
  assert.ok(missingDecision.signals.some(x => x.reason === "goal-link-unresolved"));
});

test("flags decision-consequence chronology contradictions", () => {
  const result = audit([], [
    decision("d1", "Mara decide huir.", { consequenceIds: ["c1"], chronologyOrder: 5 })
  ], [consequence("c1", "Mara pierde el mapa.", {
    decisionIds: ["d1"], chronologyOrder: 2
  })]);
  assert.ok(result.signals.some(x => x.reason === "decision-consequence-order-inconsistent"));
});

test("excludes ambiguous items from indexed results", () => {
  const result = audit([goal("save", "Mara quiere salvar a Leo.", { status: "ambiguous" })]);
  assert.equal(result.indexedGoals, 0);
  assert.equal(result.excludedAmbiguousItems, 1);
});

test("validates exact snapshot evidence and duplicate identifiers or ranges", () => {
  assert.throws(() => audit([goal("save", "Mara quiere salvar a Leo.", {
    evidence: { ...ev("Mara quiere salvar a Leo."), revision: 4 }
  })]), /no coincide exactamente/u);
  assert.throws(() => audit([
    goal("save", "Mara quiere salvar a Leo."),
    goal("save", "Mara quiere salvar a Leo.", { chronologyOrder: 2 })
  ]), /goalId duplicado/u);
  assert.throws(() => audit(
    [goal("save", "Mara quiere salvar a Leo.")],
    [decision("d1", "Mara quiere salvar a Leo.")]
  ), /evidencia está duplicada/u);
});

test("validates IDs, enums, cross-reference arrays and chronology", () => {
  assert.throws(() => audit([goal("g", "Mara quiere salvar a Leo.", { phase: "bad" })]), /phase/u);
  assert.throws(() => audit([], [decision("d", "Mara decide huir.", { alignment: "bad" })]), /alignment/u);
  assert.throws(() => audit([], [], [consequence("c", "Mara pierde el mapa.", { effect: "bad" })]), /effect/u);
  assert.throws(() => audit([], [decision("d", "Mara decide huir.", {
    consequenceIds: ["c", "c"]
  })]), /consequenceId duplicado/u);
});

test("validates limits and returns immutable deterministic summaries", () => {
  assert.throws(() => auditCharacterGoalsDecisionsAndConsequences({
    requestId: "x", snapshot: { ...snapshot, text: "x".repeat(2_000_001) },
    coverage: "partial", goals: [], decisions: [], consequences: []
  }), /2.000.000/u);
  const result = audit([goal("save", "Mara quiere salvar a Leo.")]);
  assert.deepEqual(result, audit([goal("save", "Mara quiere salvar a Leo.")]));
  assert.ok(Object.isFrozen(result));
  assert.ok(Object.isFrozen(result.summaries));
  assert.ok(Object.isFrozen(result.signals));
});


test("does not treat an unrelated linked consequence as fulfillment evidence", () => {
  const result = audit(
    [goal("save", "Mara quiere salvar a Leo.", { phase: "fulfilled" })],
    [], [consequence("c1", "Mara pierde el mapa.", { goalId: "save", effect: "unrelated" })]
  );
  assert.ok(result.signals.some(x => x.reason === "goal-fulfilled-without-linked-outcome"));
});

test("requires a positive outcome to follow the goal in strict chronology", () => {
  const earlier = audit(
    [goal("save", "Mara quiere salvar a Leo.", { phase: "fulfilled", chronologyOrder: 5 })],
    [], [consequence("c1", "Mara pierde el mapa.", { goalId: "save", effect: "advances-goal", chronologyOrder: 2 })]
  );
  assert.ok(earlier.signals.some(x => x.reason === "goal-fulfilled-without-linked-outcome"));
  const later = audit(
    [goal("save", "Mara quiere salvar a Leo.", { phase: "fulfilled", chronologyOrder: 1 })],
    [], [consequence("c1", "Mara pierde el mapa.", { goalId: "save", effect: "advances-goal", chronologyOrder: 3 })]
  );
  assert.ok(!later.signals.some(x => x.reason === "goal-fulfilled-without-linked-outcome"));
});

test("reports tied positive goal outcomes as unordered instead of claiming absence", () => {
  const result = audit(
    [goal("save", "Mara quiere salvar a Leo.", { phase: "fulfilled", chronologyOrder: 3 })],
    [], [consequence("c1", "Mara pierde el mapa.", {
      goalId: "save", effect: "advances-goal", chronologyOrder: 3
    })]
  );
  const signal = result.signals.find(x => x.reason === "goal-outcome-chronology-unordered");
  assert.ok(signal);
  assert.deepEqual(signal.itemIds, ["save", "c1"]);
  assert.ok(!result.signals.some(x => x.reason === "goal-fulfilled-without-linked-outcome"));
});

test("does not count unrelated consequences as an expected goal outcome", () => {
  const result = audit(
    [goal("save", "Mara quiere salvar a Leo.", { expectation: "expected-outcome" })],
    [], [consequence("c1", "Mara pierde el mapa.", { goalId: "save", effect: "unknown" })]
  );
  assert.ok(result.signals.some(x => x.reason === "expected-goal-outcome-not-observed"));
});


test("summarizes every annotated goal phase without collapsing paused, changed or unknown", () => {
  const phaseText = "A. B. C. D. E. F. G. H. I.";
  const phaseSnapshot = { ...snapshot, text: phaseText };
  const phases = [
    "established", "pursued", "challenged", "changed", "fulfilled",
    "abandoned", "paused", "resumed", "unknown"
  ];
  const goals = phases.map((phase, index) => {
    const excerpt = String.fromCharCode(65 + index) + ".";
    const start = phaseText.indexOf(excerpt);
    return {
      goalId: "goal-" + phase, characterId: "mara", timelineId: "main",
      phase, expectation: "unknown", status: "supported", chronologyOrder: index,
      evidence: { projectId: "p", documentId: "d", revision: 3,
        start, end: start + excerpt.length, excerpt }
    };
  });
  const result = auditCharacterGoalsDecisionsAndConsequences({
    requestId: "all-phases", snapshot: phaseSnapshot, coverage: "partial",
    goals, decisions: [], consequences: []
  });
  const summary = result.summaries[0];
  assert.equal(summary.goalsEstablished, 1);
  assert.equal(summary.goalsPursued, 1);
  assert.equal(summary.goalsChallenged, 1);
  assert.equal(summary.goalsChanged, 1);
  assert.equal(summary.goalsFulfilled, 1);
  assert.equal(summary.goalsAbandoned, 1);
  assert.equal(summary.goalsPaused, 1);
  assert.equal(summary.goalsResumed, 1);
  assert.equal(summary.goalsUnknown, 1);
});


test("reports equal decision and consequence order as unordered, not valid or unresolved", () => {
  const result = audit([], [
    decision("d1", "Mara decide huir.", {
      consequenceIds: ["c1"], chronologyOrder: 5
    })
  ], [consequence("c1", "Mara pierde el mapa.", {
    decisionIds: ["d1"], chronologyOrder: 5
  })]);
  assert.ok(result.signals.some(item =>
    item.reason === "decision-consequence-chronology-unordered"));
  assert.ok(!result.signals.some(item =>
    item.reason === "decision-consequence-order-inconsistent"));
  assert.ok(!result.signals.some(item =>
    item.reason === "goal-link-unresolved"));
});

test("accepts a reciprocal decision-consequence link only when the decision is earlier", () => {
  const result = audit([], [
    decision("d1", "Mara decide huir.", {
      consequenceIds: ["c1"], chronologyOrder: 4
    })
  ], [consequence("c1", "Mara pierde el mapa.", {
    decisionIds: ["d1"], chronologyOrder: 5
  })]);
  assert.ok(!result.signals.some(item =>
    item.reason === "decision-consequence-chronology-unordered" ||
    item.reason === "decision-consequence-order-inconsistent" ||
    item.reason === "goal-link-unresolved"));
});
