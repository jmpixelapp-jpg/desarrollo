import test from "node:test";
import assert from "node:assert/strict";
import {
  createLiteraryOperationExecutor,
  createSnapshotLiteraryHandlerRegistry
} from "../dist/index.js";

const request = (overrides = {}) => ({
  requestId: "snapshot-adapter-request",
  projectId: "project-a",
  documentIds: ["document-a"],
  operation: "text-quality",
  ...overrides
});

const snapshot = (overrides = {}) => ({
  projectId: "project-a",
  documentId: "document-a",
  revision: 17,
  language: "es",
  title: "Capítulo",
  text: "La casa casa estaba vacía.",
  sourceFormat: "epub",
  ...overrides
});

function providerFor(documents) {
  return (projectId, ids) => ids.map(id => {
    const found = documents.find(item => item.documentId === id);
    if (!found) throw new Error("Snapshot fixture ausente: " + id);
    assert.equal(found.projectId, projectId);
    return found;
  });
}

test("text-quality adapts the exact resolved snapshot and preserves evidence identity", async () => {
  const document = snapshot();
  const executor = createLiteraryOperationExecutor();
  const result = await executor.execute(request(), createSnapshotLiteraryHandlerRegistry(), {
    documentProvider: providerFor([document])
  });
  assert.equal(result.status, "completed");
  assert.equal(result.data.operation, "text-quality");
  assert.equal(result.data.data.findings.length, 1);
  const evidence = result.data.data.findings[0].evidence[0];
  assert.equal(evidence.projectId, "project-a");
  assert.equal(evidence.documentId, "document-a");
  assert.equal(evidence.revision, 17);
  assert.equal(evidence.excerpt, "casa");
  assert.equal(document.text.slice(evidence.start, evidence.end), evidence.excerpt);
});

test("style-metrics receives snapshot text and retains its language, revision and format", async () => {
  const document = snapshot({
    text: "Uma frase curta. Outra frase.",
    language: "pt",
    revision: 23,
    sourceFormat: "md"
  });
  const executor = createLiteraryOperationExecutor();
  const result = await executor.execute(
    request({ operation: "style-metrics" }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.operation, "style-metrics");
  assert.equal(result.data.data.wordCount, 5);
  assert.equal(result.data.data.sentenceCount, 2);
  // O adaptador não reescreve nem normaliza o snapshot de origem.
  assert.equal(document.text, "Uma frase curta. Outra frase.");
  assert.equal(document.language, "pt");
  assert.equal(document.revision, 23);
  assert.equal(document.sourceFormat, "md");
});

test("only the explicitly requested snapshot-first handler runs", async () => {
  const executor = createLiteraryOperationExecutor();
  const registry = createSnapshotLiteraryHandlerRegistry();
  const result = await executor.execute(
    request({ operation: "style-metrics" }),
    registry,
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(result.status, "completed");
  assert.equal(result.data.operation, "style-metrics");
});

test("snapshot-first handlers reject multi-document requests instead of choosing one", async () => {
  const documents = [
    snapshot(),
    snapshot({ documentId: "document-b", revision: 18, text: "Otro capítulo." })
  ];
  const result = await createLiteraryOperationExecutor().execute(
    request({ documentIds: ["document-a", "document-b"] }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor(documents) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /exactamente un documentId/);
});

test("an unregistered narrative operation fails closed without a fallback handler", async () => {
  const result = await createLiteraryOperationExecutor().execute(
    request({ operation: "narrative-timeline-audit" }),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([snapshot()]) }
  );
  assert.equal(result.status, "failed");
  assert.match(result.error.message, /No existe un handler/);
});

test("text-quality keeps partial status and omissions when its finding limit is reached", async () => {
  const document = snapshot({ text: "casa ".repeat(5_002) });
  const result = await createLiteraryOperationExecutor().execute(
    request(),
    createSnapshotLiteraryHandlerRegistry(),
    { documentProvider: providerFor([document]) }
  );
  assert.equal(result.status, "partial");
  assert.equal(result.data.status, "partial");
  assert.equal(result.data.data.truncated, true);
  assert.equal(result.data.data.findings.length, 5_000);
  assert.ok(result.omissions.some(item => item.includes("candidatos omitidos")));
  assert.ok(result.data.omissions.some(item => item.includes("candidatos omitidos")));
});
