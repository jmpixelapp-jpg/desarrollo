import test from "node:test";
import assert from "node:assert/strict";
import { createClassBalancedQueue } from "../scripts/data30-multitask-neural-engine.mjs";

test("classification queue distributes updates evenly across observed labels", () => {
  const examples = [
    { task:"language-recognition", targetText:"es", inputText:"hola" },
    { task:"language-recognition", targetText:"es", inputText:"buenos días" },
    { task:"language-recognition", targetText:"es", inputText:"gracias" },
    { task:"language-recognition", targetText:"es", inputText:"por favor" },
    { task:"language-recognition", targetText:"en", inputText:"hello" },
    { task:"language-recognition", targetText:"fr", inputText:"bonjour" }
  ];
  const queue = createClassBalancedQueue(examples, 12);
  const counts = Object.groupBy(queue, item => item.targetText);
  assert.deepEqual(Object.fromEntries(Object.entries(counts).map(([label, rows]) => [label, rows.length])), { en:4, es:4, fr:4 });
});

test("classification queue is deterministic and cycles within each label bucket", () => {
  const examples = [
    { task:"regional-variant", targetText:"es-ES", inputText:"uno" },
    { task:"regional-variant", targetText:"es-ES", inputText:"dos" },
    { task:"regional-variant", targetText:"es-MX", inputText:"tres" }
  ];
  const first = createClassBalancedQueue(examples, 6);
  const second = createClassBalancedQueue(examples, 6);
  assert.deepEqual(first, second);
  assert.deepEqual(first.map(x => x.targetText), ["es-ES","es-MX","es-ES","es-MX","es-ES","es-MX"]);
});

test("classification queue rejects unsupported tasks and invalid update counts", () => {
  assert.throws(() => createClassBalancedQueue([{ task:"syntax", targetText:"x" }], 2), /solo admite tareas de clasificación/);
  assert.throws(() => createClassBalancedQueue([{ task:"language-recognition", targetText:"es" }], 0), /entero positivo/);
});
