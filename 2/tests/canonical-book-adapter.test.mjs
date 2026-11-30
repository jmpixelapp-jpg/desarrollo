import test from "node:test";
import assert from "node:assert/strict";
import {
  adaptCanonicalBook,
  NarrativeIntelligenceAdapter
} from "../dist/index.js";

const projectId = "project-alpha";
const bookId = "book-1";
const bookRevision = 2;
const len = (value) => value.length + ":" + value;
const bookRootId = () =>
  "book/" + len(projectId) + "/" + len(bookId) + "/r" + bookRevision;

function makeDocument(documentId, text, options = {}) {
  const revision = options.revision ?? 1;
  const project = options.projectId ?? projectId;
  const sourceFormat = options.sourceFormat ?? "md";
  const byteLength = Buffer.byteLength(text, "utf8");
  const rootId = "document/" + len(project) + "/" + len(documentId) + "/r" + revision;
  const paragraphId = rootId + "/paragraph";
  const lineCount = text.split(/\r\n|\r|\n/u).length;

  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status: options.status ?? "complete",
    identity: { projectId: project, documentId, revision },
    source: {
      fileName: documentId + (sourceFormat === "md" ? ".md" : ".txt"),
      sourceFormat,
      encoding: "utf-8",
      bom: "none",
      byteLength,
      textLengthUtf16: text.length,
      lineCount,
      offsetMap: {
        version: 1,
        encoding: "utf-8",
        bomLength: 0,
        byteLength,
        textLengthUtf16: text.length,
        checkpointIntervalBytes: 4096,
        checkpoints: [
          { byteOffset: 0, utf16Offset: 0 },
          { byteOffset: byteLength, utf16Offset: text.length }
        ]
      }
    },
    text,
    structure: {
      rootId,
      nodes: [
        {
          id: rootId,
          kind: "document",
          order: 0,
          childIds: [paragraphId],
          sourceRange: { startUtf16: 0, endUtf16: text.length },
          lineRange: { start: 1, end: lineCount }
        },
        {
          id: paragraphId,
          kind: "paragraph",
          order: 1,
          parentId: rootId,
          childIds: [],
          sourceRange: { startUtf16: 0, endUtf16: text.length, excerpt: text },
          lineRange: { start: 1, end: lineCount }
        }
      ],
      readingOrder: [paragraphId]
    },
    integrity: {
      reconstructionExact: true,
      coveredUnitsUtf16: text.length,
      uncoveredUnitsUtf16: 0,
      nodeCount: 2,
      blockCount: 1,
      separatorCount: 0,
      listItemCount: 0
    },
    issues: [],
    omittedIssues: 0,
    provenance: {
      reader: "readTextDocument",
      segmenter: "segmentTextDocument",
      segmenterVersion: "0.1.0"
    }
  };
}

const docA = makeDocument("doc-a", "Ana llegó a casa.");
const docB = makeDocument("doc-b", "Bruno esperaba en la puerta.");
const docC = makeDocument("doc-c", "Después comenzó la lluvia.", { sourceFormat: "txt" });

function bookNodeId(kind, id) {
  return kind + "/" + len(projectId) + "/" + len(bookId) +
    "/r" + bookRevision + "/" + len(id);
}

function documentNodeId(document) {
  return "document/" + len(projectId) + "/" + len(bookId) + "/r" +
    bookRevision + "/" + len(document.identity.documentId) +
    "/r" + document.identity.revision;
}

function container(id, kind, title, order, document, parentId, evidence) {
  return {
    id: bookNodeId(kind, id),
    kind,
    title,
    order,
    ...(parentId ? { parentId } : {}),
    childIds: [],
    provenance: {
      type: "source-metadata",
      documentId: document.identity.documentId,
      locator: "epub:toc/" + id,
      ...(evidence ? { evidence } : {})
    }
  };
}

function makeBook(options = {}) {
  const documents = options.documents ?? [docA, docB, docC];
  const byId = new Map(documents.map(document => [document.identity.documentId, document]));
  const a = byId.get("doc-a") ?? docA;
  const b = byId.get("doc-b") ?? docB;
  const c = byId.get("doc-c") ?? docC;

  const volume = container("vol-1", "volume", "Volume I", 0, a, bookRootId());
  const part = container("part-1", "part", "Part One", 0, a, volume.id, {
    documentId: "doc-a",
    startUtf16: 0,
    endUtf16: 3,
    excerpt: "Ana"
  });
  const chapter1 = container("chapter-1", "chapter", "Chapter 1", 0, a, part.id);
  const chapter2 = container("chapter-2", "chapter", "Chapter 2", 1, b, part.id);
  const docNodeA = {
    id: documentNodeId(a), kind: "document", order: 0, parentId: chapter1.id,
    childIds: [], title: "Ana arrives",
    documentRef: {
      documentId: a.identity.documentId, revision: a.identity.revision,
      rootId: a.structure.rootId, schemaVersion: a.schemaVersion, status: a.status,
      sourceFormat: a.source.sourceFormat, byteLength: a.source.byteLength,
      textLengthUtf16: a.source.textLengthUtf16
    }
  };
  const docNodeB = {
    id: documentNodeId(b), kind: "document", order: 0, parentId: chapter2.id,
    childIds: [], title: "The waiting",
    documentRef: {
      documentId: b.identity.documentId, revision: b.identity.revision,
      rootId: b.structure.rootId, schemaVersion: b.schemaVersion, status: b.status,
      sourceFormat: b.source.sourceFormat, byteLength: b.source.byteLength,
      textLengthUtf16: b.source.textLengthUtf16
    }
  };
  const docNodeC = {
    id: documentNodeId(c), kind: "document", order: 1, parentId: bookRootId(), childIds: [],
    documentRef: {
      documentId: c.identity.documentId, revision: c.identity.revision,
      rootId: c.structure.rootId, schemaVersion: c.schemaVersion, status: c.status,
      sourceFormat: c.source.sourceFormat, byteLength: c.source.byteLength,
      textLengthUtf16: c.source.textLengthUtf16
    }
  };

  volume.childIds = [part.id];
  part.childIds = [chapter1.id, chapter2.id];
  chapter1.childIds = [docNodeA.id];
  chapter2.childIds = [docNodeB.id];

  const nodes = [
    {
      id: bookRootId(), kind: "book", order: 0,
      childIds: [volume.id, docNodeC.id]
    },
    volume, part, chapter1, docNodeA, chapter2, docNodeB, docNodeC
  ];
  const status = documents.some(document => document.status === "partial") ? "partial" : "complete";
  const readingOrder = [docNodeA.id, docNodeB.id, docNodeC.id];
  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status,
    identity: { projectId, bookId, revision: bookRevision },
    title: options.bookTitle ?? "A Book",
    structure: {
      rootId: bookRootId(),
      nodes,
      readingOrder
    },
    integrity: {
      documentCount: 3,
      containerCount: 4,
      nodeCount: 8,
      completeDocuments: documents.filter(document => document.status === "complete").length,
      partialDocuments: documents.filter(document => document.status === "partial").length
    }
  };
}

const standardDocuments = (models = [docA, docB, docC], languages = {}) =>
  models.map(model => ({
    model,
    ...(languages[model.identity.documentId] !== undefined
      ? { language: languages[model.identity.documentId] }
      : {})
  }));

const adapt = (model = makeBook(), documents = standardDocuments(), options = {}) =>
  adaptCanonicalBook({ model, documents, ...options });

test("adapts a multi-document book and preserves editorial hierarchy and reading order", () => {
  const result = adapt();

  assert.equal(result.status, "complete");
  assert.equal(result.identity.projectId, projectId);
  assert.equal(result.identity.bookId, bookId);
  assert.equal(result.identity.revision, bookRevision);
  assert.equal(result.title, "A Book");
  assert.deepEqual(result.structure.nodes.map(node => node.kind), [
    "book", "volume", "part", "chapter", "document", "chapter", "document", "document"
  ]);
  assert.deepEqual(result.documents.map(entry => entry.adapted.snapshot.documentId), [
    "doc-a", "doc-b", "doc-c"
  ]);
  assert.deepEqual(result.structure.readingOrder, result.documents.map(entry => entry.bookNodeId));
  assert.equal(result.integrity.documentCount, 3);
  assert.equal(result.integrity.containerCount, 4);
  assert.equal(result.integrity.nodeCount, 8);
  assert.equal(result.integrity.totalTextUnitsUtf16,
    docA.text.length + docB.text.length + docC.text.length);
});

test("preserves the declared document order regardless of input array order", () => {
  const docs = [docC, docB, docA];
  const result = adapt(makeBook(), standardDocuments(docs));

  assert.equal(result.status, "complete");
  assert.deepEqual(result.documents.map(entry => entry.adapted.snapshot.documentId), [
    "doc-a", "doc-b", "doc-c"
  ]);
});

test("preserves explicit languages and leaves omitted languages unresolved", () => {
  const result = adapt(makeBook(), standardDocuments([docA, docB, docC], {
    "doc-a": "es",
    "doc-b": "pt"
  }));

  assert.equal(result.documents[0].adapted.snapshot.language, "es");
  assert.equal(result.documents[1].adapted.snapshot.language, "pt");
  assert.equal(result.documents[2].adapted.snapshot.language, "und");
  assert.ok(result.warnings.some(warning => warning.startsWith("doc-c:")));
});

test("does not infer a semantic document title from the file name", () => {
  const result = adapt();
  assert.equal(result.documents[0].title, "Ana arrives");
  assert.equal(result.documents[0].adapted.snapshot.title, "Ana arrives");
  assert.equal("title" in result.documents[2].adapted.snapshot, false);
});

test("preserves container provenance and validates exact evidence", () => {
  const result = adapt();
  const part = result.structure.nodes.find(node => node.kind === "part");

  assert.equal(part.provenance.documentId, "doc-a");
  assert.equal(part.provenance.locator, "epub:toc/part-1");
  assert.equal(part.provenance.evidence.excerpt, "Ana");
  assert.equal(part.provenance.evidence.startUtf16, 0);
});

test("propagates partial status from one document to the entire book", () => {
  const partialB = makeDocument("doc-b", docB.text, { status: "partial" });
  const models = [docA, partialB, docC];
  const result = adapt(makeBook({ documents: models }), standardDocuments(models));

  assert.equal(result.status, "partial");
  assert.equal(result.integrity.completeDocuments, 2);
  assert.equal(result.integrity.partialDocuments, 1);
  assert.ok(result.warnings.some(warning => warning.includes("documentos parciales")));
});

test("accepts explicit user-declared provenance without inventing source metadata", () => {
  const model = structuredClone(makeBook());
  const part = model.structure.nodes.find(node => node.kind === "part");
  part.provenance = {
    type: "user-declared",
    documentId: "doc-a",
    locator: "user:book-structure-confirmation"
  };

  const result = adapt(model);
  assert.equal(result.status, "complete");
  assert.equal(result.structure.nodes.find(node => node.kind === "part").provenance.type,
    "user-declared");
  assert.equal("evidence" in result.structure.nodes.find(node => node.kind === "part").provenance,
    false);
});

test("rejects a document node ID that does not encode its book and document revisions", () => {
  const model = structuredClone(makeBook());
  const node = model.structure.nodes.find(node => node.kind === "document" && node.documentRef.documentId === "doc-a");
  const previousId = node.id;
  node.id = "document/arbitrary";
  const parent = model.structure.nodes.find(item => item.childIds.includes(previousId));
  parent.childIds = parent.childIds.map(id => id === previousId ? node.id : id);
  model.structure.readingOrder = model.structure.readingOrder.map(id => id === previousId ? node.id : id);

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-document-node-id");
});

test("propagates document warnings and omissions without hiding the source document", () => {
  const partialA = makeDocument("doc-a", docA.text, { status: "partial" });
  partialA.issues = [{
    code: "source-gap",
    severity: "warning",
    message: "Un segmento no se pudo clasificar.",
    line: 1,
    offset: 0
  }];
  const docs = [partialA, docB, docC];
  const result = adapt(makeBook({ documents: docs }), standardDocuments(docs));

  assert.equal(result.status, "partial");
  assert.ok(result.warnings.some(item => item.startsWith("doc-a:")));
  assert.equal(result.documents.length, 3);
});

test("rejects a book with a whitespace-only title", () => {
  const result = adapt(makeBook({ bookTitle: "   " }));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-title");
});

test("rejects a reading order that duplicates a document", () => {
  const model = structuredClone(makeBook());
  model.structure.readingOrder[1] = model.structure.readingOrder[0];
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-reading-order");
});

test("preserves a global partial book state when every referenced document is complete", () => {
  const model = makeBook();
  model.status = "partial";

  const result = adapt(model);

  assert.equal(result.status, "partial");
  assert.equal(result.integrity.completeDocuments, 3);
  assert.equal(result.integrity.partialDocuments, 0);
  assert.ok(result.warnings.some(item => item.includes("causa global no está detallada")));
  assert.ok(result.omissions.some(item => item.includes("causa global")));
});

test("rejects a document whose reference revision differs", () => {
  const model = structuredClone(makeBook());
  model.structure.nodes.find(node => node.kind === "document" && node.documentRef.documentId === "doc-a")
    .documentRef.revision = 99;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "book-document-reference-mismatch");
});

test("rejects a document whose canonical root differs", () => {
  const model = structuredClone(makeBook());
  model.structure.nodes.find(node => node.kind === "document" && node.documentRef.documentId === "doc-a")
    .documentRef.rootId = "other-root";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "book-document-reference-mismatch");
});

test("rejects a document reference with different byte or UTF-16 size", () => {
  for (const key of ["byteLength", "textLengthUtf16"]) {
    const model = structuredClone(makeBook());
    const node = model.structure.nodes.find(item => item.kind === "document" && item.documentRef.documentId === "doc-a");
    node.documentRef[key] += 1;

    const result = adapt(model);
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "book-document-reference-mismatch");
  }
});

test("rejects missing document models", () => {
  const result = adapt(makeBook(), standardDocuments([docA, docB]));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "missing-book-document");
});

test("rejects an extra document model that the book does not reference", () => {
  const extra = makeDocument("doc-extra", "Not in this book.");
  const result = adapt(makeBook(), standardDocuments([docA, docB, docC, extra]));

  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "extra-book-document-input");
});

test("rejects duplicate document inputs", () => {
  const documents = [...standardDocuments(), standardDocuments([docA])[0]];
  const result = adapt(makeBook(), documents);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "duplicate-book-document-input");
});

test("rejects mixed projects", () => {
  const foreign = makeDocument("doc-b", docB.text, { projectId: "other-project" });
  const result = adapt(makeBook(), standardDocuments([docA, foreign, docC]));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "cross-project-book-document");
});

test("rejects a duplicate document node reference", () => {
  const model = structuredClone(makeBook());
  const first = model.structure.nodes.find(node => node.kind === "document" && node.documentRef.documentId === "doc-a");
  const duplicate = structuredClone(first);
  duplicate.id = "document/duplicate";
  duplicate.order = 1;
  duplicate.parentId = first.parentId;
  const parent = model.structure.nodes.find(node => node.id === first.parentId);
  parent.childIds.push(duplicate.id);
  model.structure.nodes.splice(model.structure.nodes.indexOf(first) + 1, 0, duplicate);
  model.structure.readingOrder.push(duplicate.id);
  model.integrity.documentCount = 4;
  model.integrity.nodeCount = 9;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "duplicate-book-document-reference");
});

test("rejects inconsistent document, container and total node counters", () => {
  for (const [key, value] of [["documentCount", 2], ["containerCount", 5], ["nodeCount", 7]]) {
    const model = structuredClone(makeBook());
    model.integrity[key] = value;
    const result = adapt(model);
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, key === "nodeCount" ? "inconsistent-book-integrity" : "inconsistent-book-integrity");
  }
});

test("rejects a book marked complete when a referenced document is partial", () => {
  const partial = makeDocument("doc-a", docA.text, { status: "partial" });
  const documents = [partial, docB, docC];
  const model = makeBook({ documents });
  model.status = "complete";

  const result = adapt(model, standardDocuments(documents));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "inconsistent-book-integrity");
});

test("rejects mismatched complete/partial document counters", () => {
  const model = structuredClone(makeBook());
  model.integrity.partialDocuments = 1;
  model.integrity.completeDocuments = 2;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "inconsistent-book-integrity");
});

test("rejects provenance that points to a document not supplied to the adapter", () => {
  const model = structuredClone(makeBook());
  model.structure.nodes.find(node => node.kind === "part").provenance.documentId = "missing";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "missing-book-provenance-document");
});

test("rejects provenance evidence that does not match the exact source text", () => {
  const model = structuredClone(makeBook());
  model.structure.nodes.find(node => node.kind === "part").provenance.evidence.excerpt = "Not Ana";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-container-evidence");
});

test("rejects provenance evidence that splits a UTF-16 surrogate pair", () => {
  const emojiDoc = makeDocument("doc-a", "😀 arrived.");
  const models = [emojiDoc, docB, docC];
  const model = makeBook({ documents: models });
  const part = model.structure.nodes.find(node => node.kind === "part");
  part.provenance.evidence = {
    documentId: "doc-a",
    startUtf16: 1,
    endUtf16: 2,
    excerpt: emojiDoc.text.slice(1, 2)
  };

  const result = adapt(model, standardDocuments(models));
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-container-evidence");
});

test("rejects containers without provenance", () => {
  const model = structuredClone(makeBook());
  delete model.structure.nodes.find(node => node.kind === "part").provenance;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-container-node");
});

test("rejects containers without a semantic title", () => {
  const model = structuredClone(makeBook());
  delete model.structure.nodes.find(node => node.kind === "part").title;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-container-node");
});

test("rejects a forbidden hierarchy such as volume nested inside chapter", () => {
  const model = structuredClone(makeBook());
  const volume = model.structure.nodes.find(node => node.kind === "volume");
  const chapter = model.structure.nodes.find(node => node.kind === "chapter");
  model.structure.nodes[0].childIds = model.structure.nodes[0].childIds.filter(id => id !== volume.id);
  volume.parentId = chapter.id;
  chapter.childIds.push(volume.id);

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-tree");
});

test("rejects duplicate sibling orders", () => {
  const model = structuredClone(makeBook());
  const chapter2 = model.structure.nodes.find(node => node.id.includes("chapter-2"));
  chapter2.order = 0;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-tree");
});

test("rejects reading order that is not the book's exact document traversal", () => {
  const model = structuredClone(makeBook());
  model.structure.readingOrder.reverse();

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-reading-order");
});

test("rejects a node array that is not complete pre-order", () => {
  const model = structuredClone(makeBook());
  const chapter1Index = model.structure.nodes.findIndex(node => node.kind === "chapter");
  const chapter2Index = model.structure.nodes.findIndex(node => node.id.includes("chapter-2"));
  [model.structure.nodes[chapter1Index], model.structure.nodes[chapter2Index]] =
    [model.structure.nodes[chapter2Index], model.structure.nodes[chapter1Index]];

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-preorder");
});

test("rejects container IDs that do not preserve versioned book identity", () => {
  const model = structuredClone(makeBook());
  model.structure.nodes.find(node => node.kind === "part").id = "part/user-id";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-container-node");
});

test("rejects a node with a missing parent", () => {
  const model = structuredClone(makeBook());
  model.structure.nodes.find(node => node.kind === "part").parentId = "missing-parent";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-book-tree");
});

test("rejects unsupported book schema or contract versions", () => {
  const schema = structuredClone(makeBook());
  schema.schemaVersion = "2.0.0";
  assert.equal(adapt(schema).error.code, "unsupported-book-schema");

  const contract = structuredClone(makeBook());
  contract.contractVersion = "2.0.0";
  assert.equal(adapt(contract).error.code, "unsupported-contract-version");
});

test("enforces document, node, container and aggregate text budgets without truncation", () => {
  assert.equal(adapt(makeBook(), standardDocuments(), { maxDocuments: 2 }).error.code,
    "book-document-budget-exceeded");
  assert.equal(adapt(makeBook(), standardDocuments(), { maxNodes: 2 }).error.code,
    "book-node-budget-exceeded");
  assert.equal(adapt(makeBook(), standardDocuments(), { maxContainers: 1 }).error.code,
    "book-container-budget-exceeded");
  assert.equal(adapt(makeBook(), standardDocuments(), { maxTotalTextUnits: 5 }).error.code,
    "book-total-text-budget-exceeded");
});

test("rejects invalid configured book budgets", () => {
  assert.equal(adaptCanonicalBook({
    model: makeBook(), documents: standardDocuments(), maxNodes: 0
  }).error.code, "invalid-book-budget");
});

test("rejects language labels not supported by the shared contract", () => {
  const result = adapt(makeBook(), standardDocuments([docA, docB, docC], {
    "doc-a": "fr"
  }));
  assert.equal(result.status, "rejected");
  assert.match(result.error.code, /invalid-language/u);
});

test("rejects sparse arrays and array accessors", () => {
  const sparse = standardDocuments();
  delete sparse[1];
  assert.equal(adaptCanonicalBook({ model: makeBook(), documents: sparse }).error.code,
    "sparse-book-array");

  const accessor = standardDocuments();
  Object.defineProperty(accessor, "1", {
    enumerable: true,
    configurable: true,
    get() { throw new Error("must not execute"); }
  });
  assert.equal(adaptCanonicalBook({ model: makeBook(), documents: accessor }).error.code,
    "sparse-book-array");
});

test("returns immutable structures and does not mutate the supplied models", () => {
  const model = makeBook();
  const documents = standardDocuments();
  const beforeModel = JSON.stringify(model);
  const beforeDocuments = JSON.stringify(documents);

  const result = adaptCanonicalBook({ model, documents });

  assert.equal(result.status, "complete");
  assert.equal(JSON.stringify(model), beforeModel);
  assert.equal(JSON.stringify(documents), beforeDocuments);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.identity), true);
  assert.equal(Object.isFrozen(result.structure), true);
  assert.equal(Object.isFrozen(result.structure.nodes), true);
  assert.equal(Object.isFrozen(result.structure.nodes[0]), true);
  assert.equal(Object.isFrozen(result.structure.nodes.find(node => node.kind === "part").provenance.evidence), true);
  assert.equal(Object.isFrozen(result.documents), true);
  assert.equal(Object.isFrozen(result.documents[0].adapted.snapshot), true);
  assert.throws(() => result.structure.nodes[0].childIds.push("intruder"), TypeError);
});

test("is deterministic for the same book revision and document input", () => {
  const first = adapt();
  const second = adapt();
  assert.deepEqual(first, second);
});

test("exposes the book contract as an input contract rather than a narrative operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getInputContracts().includes("canonical-book.v1.0.0"));
  assert.equal(adapter.getCapabilities().includes("canonical-book.v1.0.0"), false);
});
