import test from "node:test";
import assert from "node:assert/strict";
import { resolveLiteraryDocumentSnapshots } from "../dist/literary-document-resolver.js";

const request = (overrides = {}) => ({
  requestId: "resolve-1",
  projectId: "project-a",
  documentIds: ["doc-a", "doc-b"],
  operation: "text-quality",
  ...overrides
});

const snapshot = (documentId, overrides = {}) => ({
  projectId: "project-a",
  documentId,
  revision: 3,
  language: "es",
  title: documentId,
  text: "Texto original de " + documentId,
  sourceFormat: "epub",
  ...overrides
});

test("resolves exactly the requested snapshots and returns them in request order", async () => {
  let received;
  const result = await resolveLiteraryDocumentSnapshots(request(), (projectId, ids) => {
    received = { projectId, ids };
    return [snapshot("doc-b"), snapshot("doc-a")];
  });
  assert.equal(received.projectId, "project-a");
  assert.deepEqual(received.ids, ["doc-a", "doc-b"]);
  assert.deepEqual(result.map(item => item.documentId), ["doc-a", "doc-b"]);
  assert.ok(Object.isFrozen(received.ids));
  assert.ok(Object.isFrozen(result));
  assert.ok(result.every(Object.isFrozen));
});

test("copies snapshots so freezing the resolver result does not freeze host-owned objects", async () => {
  const hostSnapshot = snapshot("doc-a");
  const result = await resolveLiteraryDocumentSnapshots(request({
    documentIds: ["doc-a"]
  }), () => [hostSnapshot]);
  assert.notEqual(result[0], hostSnapshot);
  assert.equal(Object.isFrozen(hostSnapshot), false);
  assert.equal(Object.isFrozen(result[0]), true);
});

test("rejects snapshots from another project", async () => {
  await assert.rejects(
    resolveLiteraryDocumentSnapshots(request({ documentIds: ["doc-a"] }), () => [
      snapshot("doc-a", { projectId: "project-b" })
    ]),
    /proyecto distinto/u
  );
});

test("rejects missing, extra, or duplicate returned snapshots", async () => {
  await assert.rejects(
    resolveLiteraryDocumentSnapshots(request(), () => [snapshot("doc-a")]),
    /exactamente un snapshot/u
  );
  await assert.rejects(
    resolveLiteraryDocumentSnapshots(request(), () => [snapshot("doc-a"), snapshot("doc-c")]),
    /Falta el snapshot/u
  );
  await assert.rejects(
    resolveLiteraryDocumentSnapshots(request(), () => [snapshot("doc-a"), snapshot("doc-a")]),
    /duplicados/u
  );
});

test("rejects duplicate document IDs before calling the host provider", async () => {
  let providerCalled = false;
  await assert.rejects(
    resolveLiteraryDocumentSnapshots(request({ documentIds: ["doc-a", "doc-a"] }), () => {
      providerCalled = true;
      return [];
    }),
    /documentIds duplicados/u
  );
  assert.equal(providerCalled, false);
});

test("rejects malformed revision, language, text, and source format", async () => {
  const cases = [
    [snapshot("doc-a", { revision: -1 }), /revisión/u],
    [snapshot("doc-a", { language: "fr" }), /idioma/u],
    [snapshot("doc-a", { text: 42 }), /texto/u],
    [snapshot("doc-a", { sourceFormat: "binary" }), /formato/u]
  ];
  for (const [candidate, message] of cases) {
    await assert.rejects(
      resolveLiteraryDocumentSnapshots(request({ documentIds: ["doc-a"] }), () => [candidate]),
      message
    );
  }
});

test("rejects a non-array provider result and a missing provider", async () => {
  await assert.rejects(
    resolveLiteraryDocumentSnapshots(request(), () => null),
    /arreglo de snapshots/u
  );
  await assert.rejects(
    resolveLiteraryDocumentSnapshots(request(), undefined),
    /proveedor de snapshots/u
  );
});

test("does not modify or rewrite the manuscript text", async () => {
  const original = snapshot("doc-a", { text: "Una frase deliberadamente intacta." });
  const [resolved] = await resolveLiteraryDocumentSnapshots(
    request({ documentIds: ["doc-a"] }),
    () => [original]
  );
  assert.equal(resolved.text, original.text);
  assert.equal(original.text, "Una frase deliberadamente intacta.");
});
