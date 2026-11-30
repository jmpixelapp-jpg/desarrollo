import test from "node:test";
import assert from "node:assert/strict";
import {
  dispatchLiteraryOperation,
  LITERARY_OPERATION_IDS
} from "../dist/index.js";

const request = overrides => ({
  requestId: "request-1",
  projectId: "project-1",
  documentIds: ["document-1"],
  operation: "text-quality",
  options: { language: "es" },
  budgets: { maxTextUnits: 10_000, maxItems: 100 },
  ...overrides
});

test("exports one finite registry of 27 explicit operation identifiers", () => {
  assert.equal(LITERARY_OPERATION_IDS.length, 27);
  assert.ok(Object.isFrozen(LITERARY_OPERATION_IDS));
  assert.ok(LITERARY_OPERATION_IDS.includes("character-development-audit"));
});
test("dispatches exactly the requested handler and never invokes other handlers", () => {
  let textCalls = 0, styleCalls = 0;
  const result = dispatchLiteraryOperation(request(), {
    "text-quality": current => {
      textCalls += 1;
      return { operation: current.operation, documentIds: current.documentIds };
    },
    "style-metrics": () => { styleCalls += 1; return "unexpected"; }
  });
  assert.equal(result.operation, "text-quality");
  assert.deepEqual(result.documentIds, ["document-1"]);
  assert.equal(textCalls, 1);
  assert.equal(styleCalls, 0);
});
test("passes a frozen request copy without mutating the caller's request", () => {
  const original = request();
  const before = structuredClone(original);
  dispatchLiteraryOperation(original, {
    "text-quality": current => {
      assert.ok(Object.isFrozen(current));
      assert.ok(Object.isFrozen(current.documentIds));
      assert.ok(Object.isFrozen(current.options));
      assert.ok(Object.isFrozen(current.budgets));
      assert.throws(() => current.documentIds.push("other"), TypeError);
      return null;
    }
  });
  assert.deepEqual(original, before);
});
test("rejects unknown operations before invoking any handler", () => {
  let calls = 0;
  assert.throws(() => dispatchLiteraryOperation(
    request({ operation: "automatic-full-book-scan" }),
    { "text-quality": () => { calls += 1; } }
  ), /no está implementada/u);
  assert.equal(calls, 0);
});
test("rejects a known operation without a registered handler", () => {
  assert.throws(() => dispatchLiteraryOperation(request(), {}), /No hay un handler registrado/u);
});
test("validates request identity and document selection before dispatch", () => {
  let calls = 0;
  const handlers = { "text-quality": () => { calls += 1; } };
  assert.throws(() => dispatchLiteraryOperation(request({ requestId: " " }), handlers), /requestId/u);
  assert.throws(() => dispatchLiteraryOperation(request({ documentIds: [] }), handlers), /documentIds/u);
  assert.equal(calls, 0);
});
test("validates options and execution budgets", () => {
  const handlers = { "text-quality": () => "ok" };
  assert.throws(() => dispatchLiteraryOperation(request({ options: [] }), handlers), /options/u);
  assert.throws(() => dispatchLiteraryOperation(request({
    budgets: { maxTextUnits: -1 }
  }), handlers), /budgets/u);
  assert.throws(() => dispatchLiteraryOperation(request({
    budgets: { unsupportedBudget: 10 }
  }), handlers), /budgets/u);
});
test("returns asynchronous handler results without starting other operations", async () => {
  let calls = 0;
  const result = await dispatchLiteraryOperation(request(), {
    "text-quality": async current => {
      calls += 1;
      return { requestId: current.requestId, status: "complete" };
    }
  });
  assert.deepEqual(result, { requestId: "request-1", status: "complete" });
  assert.equal(calls, 1);
});
test("propagates handler failures to the explicit caller", () => {
  assert.throws(() => dispatchLiteraryOperation(request(), {
    "text-quality": () => { throw new Error("handler failed"); }
  }), /handler failed/u);
});
test("does not accept inherited handler properties", () => {
  const inherited = Object.create({
    "text-quality": () => "must not execute"
  });
  assert.throws(() => dispatchLiteraryOperation(request(), inherited), /No hay un handler registrado/u);
});
