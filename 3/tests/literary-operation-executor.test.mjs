import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryCancellationToken,
  createLiteraryOperationExecutor
} from "../dist/literary-operation-executor.js";
import {
  createLiteraryOperationHandlerRegistry,
  LITERARY_OPERATION_IDS
} from "../dist/literary-operation-dispatcher.js";

const request = (overrides = {}) => ({
  requestId: "request-1",
  projectId: "project-1",
  documentIds: ["document-1"],
  operation: "text-quality",
  ...overrides
});

const registry = handlers => createLiteraryOperationHandlerRegistry({
  ...Object.fromEntries(LITERARY_OPERATION_IDS.map(id => [id, () => undefined])),
  ...handlers
});

const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
};

test("executes only the requested handler and returns a completed envelope", async () => {
  const calls = [];
  const executor = createLiteraryOperationExecutor();
  const handlers = registry({
    "text-quality": (input, context) => {
      calls.push(input.operation);
      context.throwIfCancelled();
      return { findings: 3 };
    },
    "style-metrics": () => { calls.push("style-metrics"); }
  });
  const result = await executor.execute(request(), handlers);
  assert.equal(result.status, "completed");
  assert.deepEqual(result.data, { findings: 3 });
  assert.deepEqual(calls, ["text-quality"]);
  assert.equal(result.requestId, "request-1");
  assert.ok(result.durationMs >= 0);
});

test("passes a cooperative deadline and cancellation token to the handler", async () => {
  let received;
  const executor = createLiteraryOperationExecutor({ now: () => 100 });
  const handlers = registry({
    "text-quality": (_input, context) => {
      received = context;
      return context.remainingMs();
    }
  });
  const result = await executor.execute(request({ budgets: { maxDurationMs: 500 } }), handlers);
  assert.equal(result.status, "completed");
  assert.equal(result.data, 500);
  assert.equal(received.deadlineAt, 600);
  assert.equal(received.signal.cancelled, false);
});

test("cancels a queued request without invoking its handler", async () => {
  const gate = deferred();
  let secondCalls = 0;
  const executor = createLiteraryOperationExecutor({ maxConcurrent: 1, maxQueued: 2 });
  const handlers = registry({
    "text-quality": () => gate.promise,
    "style-metrics": () => { secondCalls += 1; }
  });
  const first = executor.execute(request(), handlers);
  const token = createLiteraryCancellationToken();
  const second = executor.execute(request({
    requestId: "request-2",
    operation: "style-metrics"
  }), handlers, { cancellationToken: token });
  token.cancel("El usuario canceló la solicitud.");
  const cancelled = await second;
  assert.equal(cancelled.status, "cancelled");
  assert.equal(secondCalls, 0);
  gate.resolve("first");
  assert.equal((await first).status, "completed");
});

test("enforces the concurrency limit and starts queued work in FIFO order", async () => {
  const gate = deferred();
  const order = [];
  const executor = createLiteraryOperationExecutor({ maxConcurrent: 1, maxQueued: 2 });
  const handlers = registry({
    "text-quality": async input => {
      order.push("start-" + input.requestId);
      if (input.requestId === "request-1") await gate.promise;
      order.push("end-" + input.requestId);
      return input.requestId;
    }
  });
  const first = executor.execute(request(), handlers);
  const second = executor.execute(request({ requestId: "request-2" }), handlers);
  assert.equal(executor.activeCount, 1);
  assert.equal(executor.queuedCount, 1);
  gate.resolve();
  await Promise.all([first, second]);
  assert.deepEqual(order, ["start-request-1", "end-request-1", "start-request-2", "end-request-2"]);
});

test("rejects work when the bounded queue is full", async () => {
  const gate = deferred();
  let calls = 0;
  const executor = createLiteraryOperationExecutor({ maxConcurrent: 1, maxQueued: 0 });
  const handlers = registry({ "text-quality": () => { calls += 1; return gate.promise; } });
  const first = executor.execute(request(), handlers);
  const rejected = await executor.execute(request({ requestId: "request-2" }), handlers);
  assert.equal(rejected.status, "rejected");
  assert.equal(rejected.error.code, "QUEUE_FULL");
  assert.equal(calls, 1);
  gate.resolve("done");
  await first;
});

test("turns a deadline expiry into a timed-out result and signals cooperative cancellation", async () => {
  let fireTimer;
  let observedToken;
  const executor = createLiteraryOperationExecutor({
    setTimer(callback) { fireTimer = callback; return 1; },
    clearTimer() {}
  });
  const handlers = registry({
    "text-quality": (_input, context) => {
      observedToken = context.signal;
      return new Promise(() => undefined);
    }
  });
  const pending = executor.execute(request({ budgets: { maxDurationMs: 25 } }), handlers);
  await Promise.resolve();
  fireTimer();
  const result = await pending;
  assert.equal(result.status, "timed-out");
  assert.equal(result.error.code, "TIMEOUT");
  assert.equal(observedToken.cancelled, true);
});

test("returns partial output only when the handler explicitly marks it partial", async () => {
  const executor = createLiteraryOperationExecutor();
  const handlers = registry({
    "text-quality": () => ({
      executionStatus: "partial",
      data: { findings: ["one"] },
      warnings: ["Se alcanzó el presupuesto."],
      omissions: ["Quedaron capítulos sin analizar."]
    })
  });
  const result = await executor.execute(request(), handlers);
  assert.equal(result.status, "partial");
  assert.deepEqual(result.data, { findings: ["one"] });
  assert.deepEqual(result.omissions, ["Quedaron capítulos sin analizar."]);
});

test("snapshots and freezes queued requests before the caller can mutate them", async () => {
  const gate = deferred();
  let received;
  const executor = createLiteraryOperationExecutor({ maxConcurrent: 1, maxQueued: 1 });
  const handlers = registry({
    "text-quality": async input => {
      if (input.requestId === "request-1") {
        await gate.promise;
        return "first";
      }
      received = input.options;
      return "second";
    }
  });
  const first = executor.execute(request(), handlers);
  const options = { nested: { value: "original" } };
  const second = executor.execute(request({ requestId: "request-2", options }), handlers);
  options.nested.value = "mutated";
  gate.resolve();
  await Promise.all([first, second]);
  assert.equal(received.nested.value, "original");
  assert.ok(Object.isFrozen(received.nested));
});

test("rejects invalid requests without invoking a handler", async () => {
  let calls = 0;
  const executor = createLiteraryOperationExecutor();
  const result = await executor.execute(request({ operation: "not-supported" }), registry({
    "text-quality": () => { calls += 1; }
  }));
  assert.equal(result.status, "rejected");
  assert.equal(calls, 0);
});

test("does not release a concurrency slot while a timed-out non-cooperative handler is still running", async () => {
  let fireTimer;
  let secondCalls = 0;
  const executor = createLiteraryOperationExecutor({
    maxConcurrent: 1,
    maxQueued: 1,
    setTimer(callback) { fireTimer = callback; return 1; },
    clearTimer() {}
  });
  const handlers = registry({
    "text-quality": () => new Promise(() => undefined),
    "style-metrics": () => { secondCalls += 1; return "second"; }
  });
  const first = executor.execute(request({ budgets: { maxDurationMs: 10 } }), handlers);
  const second = executor.execute(request({
    requestId: "request-2",
    operation: "style-metrics"
  }), handlers);
  await Promise.resolve();
  fireTimer();
  const timedOut = await first;
  assert.equal(timedOut.status, "timed-out");
  assert.equal(executor.activeCount, 1);
  assert.equal(executor.queuedCount, 1);
  assert.equal(secondCalls, 0);
  assert.equal(executor.maxConcurrent, 1);
  // The handler never settles; its slot intentionally remains occupied.
  void second;
});

test("maps handler exceptions to failed results without leaking queue capacity", async () => {
  const executor = createLiteraryOperationExecutor({ maxConcurrent: 1 });
  const handlers = registry({
    "text-quality": () => { throw new Error("fixture failure"); }
  });
  const result = await executor.execute(request(), handlers);
  assert.equal(result.status, "failed");
  assert.equal(result.error.code, "HANDLER_FAILED");
  assert.equal(executor.activeCount, 0);
});

test("cooperative active cancellation releases the slot after the handler settles", async () => {
  const token = createLiteraryCancellationToken();
  const executor = createLiteraryOperationExecutor({ maxConcurrent: 1 });
  const handlers = registry({
    "text-quality": (_input, context) => new Promise(resolve => {
      context.signal.onCancel(() => resolve("stopped cooperatively"));
    })
  });
  const pending = executor.execute(request(), handlers, { cancellationToken: token });
  await Promise.resolve();
  token.cancel("Cancelación desde la interfaz.");
  const result = await pending;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(result.status, "cancelled");
  assert.equal(executor.activeCount, 0);
});



test("resolves requested document snapshots and injects the immutable handler context", async () => {
  let receivedContext;
  let providerCalls = 0;
  const executor = createLiteraryOperationExecutor();
  const handlers = registry({
    "text-quality": (input, context) => {
      receivedContext = context;
      assert.equal(input.projectId, "project-1");
      context.throwIfCancelled();
      return context.documents.map(document => document.text);
    }
  });
  const result = await executor.execute(request(), handlers, {
    documentProvider(projectId, documentIds) {
      providerCalls += 1;
      assert.equal(projectId, "project-1");
      assert.deepEqual(documentIds, ["document-1"]);
      return [{
        projectId,
        documentId: "document-1",
        revision: 7,
        language: "es",
        text: "Manuscrito intacto.",
        sourceFormat: "epub"
      }];
    }
  });
  assert.equal(result.status, "completed");
  assert.deepEqual(result.data, ["Manuscrito intacto."]);
  assert.equal(providerCalls, 1);
  assert.equal(receivedContext.documents[0].revision, 7);
  assert.ok(Object.isFrozen(receivedContext));
  assert.ok(Object.isFrozen(receivedContext.documents[0]));
});

test("requests Folder 2 narrative DTO only for the explicit operation and passes it to the handler", async () => {
  let narrativeCalls = 0;
  let received;
  const executor = createLiteraryOperationExecutor();
  const handlers = registry({
    "narrative-global-coherence-audit": (_input, context) => {
      received = context.narrative;
      return context.narrative.payload.entityCount;
    }
  });
  const result = await executor.execute(request({
    operation: "narrative-global-coherence-audit"
  }), handlers, {
    documentProvider: (projectId, ids) => ids.map(documentId => ({
      projectId,
      documentId,
      revision: 1,
      language: "es",
      text: "Texto.",
      sourceFormat: "txt"
    })),
    narrativeProvider: (input, documents) => {
      narrativeCalls += 1;
      assert.equal(input.operation, "narrative-global-coherence-audit");
      assert.equal(documents.length, 1);
      return {
        producerArea: "narrative-knowledge",
        contractVersion: "1.0.0",
        projectId: "project-1",
        documentIds: ["document-1"],
        payload: { entityCount: 3 }
      };
    }
  });
  assert.equal(result.status, "completed");
  assert.equal(result.data, 3);
  assert.equal(narrativeCalls, 1);
  assert.ok(Object.isFrozen(received.payload));
});

test("fails closed when snapshot resolution fails and never invokes the handler", async () => {
  let handlerCalls = 0;
  const executor = createLiteraryOperationExecutor();
  const handlers = registry({
    "text-quality": () => { handlerCalls += 1; return "should-not-run"; }
  });
  const result = await executor.execute(request(), handlers, {
    documentProvider: () => []
  });
  assert.equal(result.status, "failed");
  assert.equal(result.error.code, "HANDLER_FAILED");
  assert.equal(handlerCalls, 0);
});

test("does not call the Folder 2 provider when no document provider is configured", async () => {
  let narrativeCalls = 0;
  const executor = createLiteraryOperationExecutor();
  const handlers = registry({ "text-quality": () => "legacy" });
  const result = await executor.execute(request(), handlers, {
    narrativeProvider: () => { narrativeCalls += 1; return undefined; }
  });
  assert.equal(result.status, "completed");
  assert.equal(result.data, "legacy");
  assert.equal(narrativeCalls, 0);
});
