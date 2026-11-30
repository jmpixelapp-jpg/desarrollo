import test from "node:test";
import assert from "node:assert/strict";
import {
  dispatchLiteraryOperation,
  createLiteraryOperationHandlerRegistry,
  LITERARY_OPERATION_IDS,
  LITERARY_OPERATION_LIMITS
} from "../dist/literary-operation-dispatcher.js";

const baseRequest = options => ({
  requestId: "dispatch-test",
  projectId: "project-a",
  documentIds: ["document-a"],
  operation: "text-quality",
  ...(options === undefined ? {} : { options })
});

test("dispatches only the operation explicitly requested", () => {
  const calls = [];
  const result = dispatchLiteraryOperation(baseRequest(), {
    "text-quality": request => { calls.push(request.operation); return "ok"; },
    "style-metrics": () => { calls.push("unexpected"); }
  });
  assert.equal(result, "ok");
  assert.deepEqual(calls, ["text-quality"]);
});

test("isolates nested options from later caller mutations", () => {
  const options = { profile: { language: "es", rules: ["punctuation"] } };
  let received;
  dispatchLiteraryOperation(baseRequest(options), {
    "text-quality": request => { received = request.options; }
  });
  options.profile.language = "pt";
  options.profile.rules.push("grammar");
  assert.equal(received.profile.language, "es");
  assert.deepEqual(received.profile.rules, ["punctuation"]);
});

test("deep-freezes nested options delivered to the handler", () => {
  let received;
  dispatchLiteraryOperation(baseRequest({ profile: { rules: ["grammar"] } }), {
    "text-quality": request => { received = request.options; }
  });
  assert.ok(Object.isFrozen(received));
  assert.ok(Object.isFrozen(received.profile));
  assert.ok(Object.isFrozen(received.profile.rules));
  assert.throws(() => { received.profile.language = "en"; }, TypeError);
  assert.throws(() => { received.profile.rules.push("style"); }, TypeError);
});

test("rejects circular option structures before invoking a handler", () => {
  const options = {};
  options.self = options;
  let invoked = false;
  assert.throws(() => dispatchLiteraryOperation(baseRequest(options), {
    "text-quality": () => { invoked = true; }
  }), /circulares/u);
  assert.equal(invoked, false);
});

test("rejects non-plain option objects rather than leaking mutable instances", () => {
  let invoked = false;
  assert.throws(() => dispatchLiteraryOperation(baseRequest({ createdAt: new Date() }), {
    "text-quality": () => { invoked = true; }
  }), /objetos simples/u);
  assert.equal(invoked, false);
});

test("rejects option nesting beyond the documented safety limit", () => {
  let nested = {};
  const options = nested;
  for (let index = 0; index < 66; index += 1) nested = nested.child = {};
  assert.throws(() => dispatchLiteraryOperation(baseRequest(options), {
    "text-quality": () => undefined
  }), /profundidad máxima/u);
});

test("rejects an absent handler without falling back to another operation", () => {
  let fallbackInvoked = false;
  assert.throws(() => dispatchLiteraryOperation(baseRequest(), {
    "style-metrics": () => { fallbackInvoked = true; }
  }), /No hay un handler/u);
  assert.equal(fallbackInvoked, false);
});

test("does not mutate the caller's request or options", () => {
  const options = { enabled: true, labels: ["a"] };
  const request = baseRequest(options);
  dispatchLiteraryOperation(request, { "text-quality": () => undefined });
  assert.equal(Object.isFrozen(request), false);
  assert.equal(Object.isFrozen(options), false);
  assert.equal(Object.isFrozen(options.labels), false);
});

test("rejects undefined, functions, symbols and bigint values as non-JSON data", () => {
  for (const value of [undefined, () => undefined, Symbol("x"), 1n]) {
    let invoked = false;
    assert.throws(() => dispatchLiteraryOperation(baseRequest({ value }), {
      "text-quality": () => { invoked = true; }
    }), /valores JSON/u);
    assert.equal(invoked, false);
  }
});

test("rejects NaN and infinite numeric option values", () => {
  for (const value of [NaN, Infinity, -Infinity]) {
    assert.throws(() => dispatchLiteraryOperation(baseRequest({ value }), {
      "text-quality": () => undefined
    }), /números finitos/u);
  }
});

test("rejects sparse arrays and does not silently preserve holes", () => {
  const sparse = [];
  sparse.length = 2;
  sparse[1] = "value";
  assert.throws(() => dispatchLiteraryOperation(baseRequest({ sparse }), {
    "text-quality": () => undefined
  }), /arreglos dispersos/u);
});

test("rejects accessors without executing their getter", () => {
  let getterCalls = 0;
  const options = {};
  Object.defineProperty(options, "secret", {
    enumerable: true,
    get() { getterCalls += 1; return "value"; }
  });
  assert.throws(() => dispatchLiteraryOperation(baseRequest(options), {
    "text-quality": () => undefined
  }), /accesores/u);
  assert.equal(getterCalls, 0);
});

test("rejects symbol properties and non-enumerable properties", () => {
  const withSymbol = { visible: true, [Symbol("hidden")]: "value" };
  const nonEnumerable = {};
  Object.defineProperty(nonEnumerable, "hidden", { value: "value" });
  assert.throws(() => dispatchLiteraryOperation(baseRequest(withSymbol), {
    "text-quality": () => undefined
  }), /Symbol/u);
  assert.throws(() => dispatchLiteraryOperation(baseRequest(nonEnumerable), {
    "text-quality": () => undefined
  }), /no enumerables|no admite accesores ni propiedades no enumerables/u);
});

test("accepts finite JSON-like nested values and freezes the resulting copy", () => {
  let received;
  dispatchLiteraryOperation(baseRequest({
    enabled: true, count: 0, nullable: null, labels: ["a", "b"], nested: { key: "value" }
  }), {
    "text-quality": request => { received = request.options; }
  });
  assert.equal(received.enabled, true);
  assert.equal(received.count, 0);
  assert.equal(received.nullable, null);
  assert.deepEqual(received.labels, ["a", "b"]);
  assert.ok(Object.isFrozen(received.nested));
});

test("rejects option payloads above the UTF-8 byte ceiling before invoking a handler", () => {
  let invoked = false;
  const oversized = { text: "á".repeat(Math.ceil(LITERARY_OPERATION_LIMITS.maxOptionUtf8Bytes / 2)) };
  assert.throws(() => dispatchLiteraryOperation(baseRequest(oversized), {
    "text-quality": () => { invoked = true; }
  }), /bytes UTF-8/u);
  assert.equal(invoked, false);
});

test("rejects option payloads above the node ceiling before invoking a handler", () => {
  let invoked = false;
  const oversized = Object.fromEntries(
    Array.from({ length: LITERARY_OPERATION_LIMITS.maxOptionNodes + 1 }, (_, index) => ["k" + index, true])
  );
  assert.throws(() => dispatchLiteraryOperation(baseRequest(oversized), {
    "text-quality": () => { invoked = true; }
  }), /nodos/u);
  assert.equal(invoked, false);
});

test("accepts option payloads below the documented UTF-8 byte ceiling", () => {
  let received;
  const value = "a".repeat(LITERARY_OPERATION_LIMITS.maxOptionUtf8Bytes - 32);
  dispatchLiteraryOperation(baseRequest({ value }), {
    "text-quality": request => { received = request.options; }
  });
  assert.equal(received.value, value);
});

test("accepts the maximum supported execution budgets", () => {
  let received;
  const budgets = {
    maxTextUnits: LITERARY_OPERATION_LIMITS.maxTextUnits,
    maxItems: LITERARY_OPERATION_LIMITS.maxItems,
    maxDurationMs: LITERARY_OPERATION_LIMITS.maxDurationMs
  };
  dispatchLiteraryOperation({ ...baseRequest(), budgets }, {
    "text-quality": request => { received = request.budgets; }
  });
  assert.deepEqual(received, budgets);
  assert.ok(Object.isFrozen(received));
});

test("rejects execution budgets above each documented ceiling", () => {
  const cases = [
    { maxTextUnits: LITERARY_OPERATION_LIMITS.maxTextUnits + 1 },
    { maxItems: LITERARY_OPERATION_LIMITS.maxItems + 1 },
    { maxDurationMs: LITERARY_OPERATION_LIMITS.maxDurationMs + 1 }
  ];
  for (const budgets of cases) {
    let invoked = false;
    assert.throws(() => dispatchLiteraryOperation({ ...baseRequest(), budgets }, {
      "text-quality": () => { invoked = true; }
    }), /entre 1 y/u);
    assert.equal(invoked, false);
  }
});

test("rejects unknown, fractional, zero and negative execution budgets", () => {
  const cases = [
    { unknown: 10 },
    { maxItems: 0 },
    { maxItems: -1 },
    { maxItems: 1.5 }
  ];
  for (const budgets of cases) {
    assert.throws(() => dispatchLiteraryOperation({ ...baseRequest(), budgets }, {
      "text-quality": () => undefined
    }), /budgets/u);
  }
});

test("rejects budget accessors without executing their getter", () => {
  let getterCalls = 0;
  const budgets = {};
  Object.defineProperty(budgets, "maxItems", {
    enumerable: true,
    get() { getterCalls += 1; return 5; }
  });
  assert.throws(() => dispatchLiteraryOperation({ ...baseRequest(), budgets }, {
    "text-quality": () => undefined
  }), /accesores/u);
  assert.equal(getterCalls, 0);
});

test("requires a complete registry with exactly the supported operation IDs", () => {
  const handlers = Object.fromEntries(LITERARY_OPERATION_IDS.map(id => [id, () => id]));
  const registry = createLiteraryOperationHandlerRegistry(handlers);
  assert.deepEqual(Object.keys(registry), [...LITERARY_OPERATION_IDS]);
  assert.ok(Object.isFrozen(registry));
  assert.equal(registry["text-quality"](), "text-quality");
});

test("rejects incomplete and unknown operation registries without running handlers", () => {
  let invoked = false;
  assert.throws(() => createLiteraryOperationHandlerRegistry({
    "text-quality": () => { invoked = true; }
  }), /Faltan handlers/u);
  assert.throws(() => createLiteraryOperationHandlerRegistry({
    ...Object.fromEntries(LITERARY_OPERATION_IDS.map(id => [id, () => undefined])),
    "unknown-operation": () => { invoked = true; }
  }), /operaciones desconocidas/u);
  assert.equal(invoked, false);
});

test("rejects registry accessors without executing their getter", () => {
  let getterCalls = 0;
  const handlers = Object.fromEntries(LITERARY_OPERATION_IDS.map(id => [id, () => undefined]));
  Object.defineProperty(handlers, "text-quality", {
    enumerable: true,
    get() { getterCalls += 1; return () => undefined; }
  });
  assert.throws(() => createLiteraryOperationHandlerRegistry(handlers), /accesores/u);
  assert.equal(getterCalls, 0);
});

test("rejects symbol and custom-prototype registry keys", () => {
  const handlers = Object.fromEntries(LITERARY_OPERATION_IDS.map(id => [id, () => undefined]));
  handlers[Symbol("extra")] = () => undefined;
  assert.throws(() => createLiteraryOperationHandlerRegistry(handlers), /Symbol/u);
  const customPrototype = Object.create({ inherited: true });
  Object.assign(customPrototype, Object.fromEntries(LITERARY_OPERATION_IDS.map(id => [id, () => undefined])));
  assert.throws(() => createLiteraryOperationHandlerRegistry(customPrototype), /objeto plano/u);
});
