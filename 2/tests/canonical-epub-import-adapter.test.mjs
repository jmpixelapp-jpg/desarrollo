import test from "node:test";
import assert from "node:assert/strict";
import { adaptCanonicalEpubImport } from "../dist/index.js";

const projectId = "project-epub";
const baseDocumentId = "source-epub";
const revision = 3;
const bookId = "book-from-epub";
const bookRevision = 2;
const chapterOneText = "Chapter One\nAna saw a star 😀.";
const chapterTwoText = "Chapter Two\nThe river moved.";
const separatorText = "\n\n";
const chapterTwoStart = chapterOneText.length + separatorText.length;
const combinedLength = chapterTwoStart + chapterTwoText.length;
const byteLength = (value) => Buffer.byteLength(value, "utf8");
const lengthPrefixed = (value) => value.length + ":" + value;

function documentRootId(documentId) {
  return "document/" + lengthPrefixed(projectId) + "/" +
    lengthPrefixed(documentId) + "/r" + revision;
}

function bookRootId() {
  return "book/" + lengthPrefixed(projectId) + "/" +
    lengthPrefixed(bookId) + "/r" + bookRevision;
}

function bookDocumentNodeId(documentId) {
  return "document/" + lengthPrefixed(projectId) + "/" +
    lengthPrefixed(bookId) + "/r" + bookRevision + "/" +
    lengthPrefixed(documentId) + "/r" + revision;
}

function makeDocument(documentId, text) {
  const bytes = byteLength(text);
  const rootId = documentRootId(documentId);
  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status: "complete",
    identity: { projectId, documentId, revision },
    source: {
      fileName: documentId + ".txt",
      sourceFormat: "txt",
      encoding: "utf-8",
      bom: "none",
      byteLength: bytes,
      textLengthUtf16: text.length,
      lineCount: text.split(/\r\n|\r|\n/u).length,
      offsetMap: {
        version: 1,
        encoding: "utf-8",
        bomLength: 0,
        byteLength: bytes,
        textLengthUtf16: text.length,
        checkpointIntervalBytes: 4096,
        checkpoints: [
          { byteOffset: 0, utf16Offset: 0 },
          { byteOffset: bytes, utf16Offset: text.length }
        ]
      }
    },
    text,
    structure: {
      rootId,
      nodes: (() => {
        const separatorStart = text.indexOf("\n");
        const secondLineStart = separatorStart + 1;
        return [
          {
            id: rootId,
            kind: "document",
            order: 0,
            childIds: ["paragraph-1", "separator-1", "paragraph-2"],
            sourceRange: { startUtf16: 0, endUtf16: text.length },
            lineRange: { start: 1, end: text.split(/\r\n|\r|\n/u).length }
          },
          {
            id: "paragraph-1",
            kind: "paragraph",
            order: 1,
            parentId: rootId,
            childIds: [],
            sourceRange: {
              startUtf16: 0,
              endUtf16: separatorStart,
              excerpt: text.slice(0, separatorStart)
            },
            lineRange: { start: 1, end: 1 }
          },
          {
            id: "separator-1",
            kind: "separator",
            order: 2,
            parentId: rootId,
            childIds: [],
            sourceRange: {
              startUtf16: separatorStart,
              endUtf16: secondLineStart,
              excerpt: text.slice(separatorStart, secondLineStart)
            }
          },
          {
            id: "paragraph-2",
            kind: "paragraph",
            order: 3,
            parentId: rootId,
            childIds: [],
            sourceRange: {
              startUtf16: secondLineStart,
              endUtf16: text.length,
              excerpt: text.slice(secondLineStart)
            },
            lineRange: { start: 2, end: 2 }
          }
        ];
      })(),
      readingOrder: ["paragraph-1", "separator-1", "paragraph-2"]
    },
    integrity: {
      reconstructionExact: true,
      coveredUnitsUtf16: text.length,
      uncoveredUnitsUtf16: 0,
      nodeCount: 4,
      blockCount: 2,
      separatorCount: 1,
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

const doc1Id = baseDocumentId + ":spine:0";
const doc2Id = baseDocumentId + ":spine:2";
const doc1 = makeDocument(doc1Id, chapterOneText);
const doc2 = makeDocument(doc2Id, chapterTwoText);

function makeBook(status = "complete") {
  const firstId = bookDocumentNodeId(doc1Id);
  const secondId = bookDocumentNodeId(doc2Id);
  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status,
    identity: { projectId, bookId, revision: bookRevision },
    title: "The Example Novel",
    structure: {
      rootId: bookRootId(),
      nodes: [
        {
          id: bookRootId(),
          kind: "book",
          order: 0,
          childIds: [firstId, secondId]
        },
        {
          id: firstId,
          kind: "document",
          order: 0,
          parentId: bookRootId(),
          childIds: [],
          title: "Chapter One",
          documentRef: {
            documentId: doc1Id,
            revision,
            rootId: doc1.structure.rootId,
            schemaVersion: "1.0.0",
            status: "complete",
            sourceFormat: "txt",
            byteLength: doc1.source.byteLength,
            textLengthUtf16: doc1.text.length
          }
        },
        {
          id: secondId,
          kind: "document",
          order: 2,
          parentId: bookRootId(),
          childIds: [],
          title: "Chapter Two",
          documentRef: {
            documentId: doc2Id,
            revision,
            rootId: doc2.structure.rootId,
            schemaVersion: "1.0.0",
            status: "complete",
            sourceFormat: "txt",
            byteLength: doc2.source.byteLength,
            textLengthUtf16: doc2.text.length
          }
        }
      ],
      readingOrder: [firstId, secondId]
    },
    integrity: {
      documentCount: 2,
      containerCount: 0,
      nodeCount: 3,
      completeDocuments: 2,
      partialDocuments: 0
    }
  };
}

function spineEntry(documentId, spineIndex, text, startUtf16, archivePath, title) {
  return {
    documentId,
    spineIndex,
    idref: "idref-" + spineIndex,
    manifestId: "manifest-" + spineIndex,
    href: "Text/chapter-" + spineIndex + ".xhtml",
    archivePath,
    mediaType: "application/xhtml+xml",
    title,
    titleStatus: "matched-in-text",
    titleEvidence: {
      startUtf16: 0,
      endUtf16: title.length,
      excerpt: title
    },
    startUtf16,
    endUtf16: startUtf16 + text.length,
    paragraphCount: 2,
    textDocumentRootId: documentRootId(documentId),
    textLengthUtf16: text.length,
    derivedUtf8ByteLength: byteLength(text)
  };
}

function makeImport(options = {}) {
  const omitted = options.omittedNonlinearSpineItems ?? 0;
  const status = options.status ?? (omitted > 0 ? "partial" : "complete");
  const firstArchivePath = "OPS/Text/chapter-one.xhtml";
  const secondArchivePath = "OPS/Text/chapter-two.xhtml";
  const firstStart = chapterOneText.indexOf("Ana");
  const firstEnd = chapterOneText.length;
  const secondStart = chapterTwoText.indexOf("The river");
  const secondEnd = chapterTwoText.length;
  return {
    schemaVersion: "1.0.0",
    status,
    book: makeBook(status === "partial" ? "partial" : "complete"),
    documents: [structuredClone(doc1), structuredClone(doc2)],
    spineDocuments: [
      spineEntry(doc1Id, 0, chapterOneText, 0, firstArchivePath, "Chapter One"),
      spineEntry(doc2Id, 2, chapterTwoText, chapterTwoStart, secondArchivePath, "Chapter Two")
    ],
    source: {
      fileName: "novel.epub",
      mediaType: "application/epub+zip",
      byteLength: 18_432,
      sourceFormat: "epub",
      title: "The Example Novel",
      language: options.language ?? "en",
      identifier: "urn:example:novel"
    },
    sourceReferences: [
      {
        documentId: doc1Id,
        startUtf16: firstStart,
        endUtf16: firstEnd,
        archivePath: firstArchivePath,
        spineIndex: 0,
        elementId: "paragraph-1",
        blockKind: "p",
        excerpt: chapterOneText.slice(firstStart, firstEnd),
        markupStartUtf16: 40,
        markupEndUtf16: 92,
        markupOffsetUnit: "utf16"
      },
      {
        documentId: doc2Id,
        startUtf16: secondStart,
        endUtf16: secondEnd,
        archivePath: secondArchivePath,
        spineIndex: 2,
        blockKind: "p",
        excerpt: chapterTwoText.slice(secondStart, secondEnd),
        markupStartUtf16: 12,
        markupEndUtf16: 55,
        markupOffsetUnit: "utf16"
      }
    ],
    pageBreaks: [
      {
        documentId: doc1Id,
        textOffsetUtf16: firstStart,
        archivePath: firstArchivePath,
        spineIndex: 0,
        pageLabel: "1",
        elementId: "page-1",
        markupOffsetUtf16: 88,
        markupOffsetUnit: "utf16"
      },
      {
        documentId: doc2Id,
        textOffsetUtf16: secondStart,
        archivePath: secondArchivePath,
        spineIndex: 2,
        pageLabel: "12",
        elementId: "page-12",
        markupOffsetUtf16: 8,
        markupOffsetUnit: "utf16"
      }
    ],
    interChapterSeparators: [{
      startUtf16: chapterOneText.length,
      endUtf16: chapterTwoStart,
      excerpt: separatorText
    }],
    omittedNonlinearSpineItems: omitted,
    warnings: omitted > 0
      ? [omitted + " recurso(s) no lineales del spine se omitieron conforme a la lectura lineal EPUB."]
      : []
  };
}

const adapt = (importResult = makeImport(), options = {}) =>
  adaptCanonicalEpubImport({ importResult, ...options });

test("adapts a CanonicalEpubImportResult bundle and preserves documents in spine order", () => {
  const result = adapt();

  assert.equal(result.status, "complete", JSON.stringify(result));
  assert.equal(result.source.sourceFormat, "epub");
  assert.equal(result.source.title, "The Example Novel");
  assert.deepEqual(result.book.documents.map(entry => entry.adapted.snapshot.documentId), [doc1Id, doc2Id]);
  assert.deepEqual(result.spineDocuments.map(entry => entry.spineIndex), [0, 2]);
  assert.equal(result.spineDocuments[0].adapted.snapshot.language, "en");
  assert.equal(result.sourceReferences[0].excerpt, "Ana saw a star 😀.");
  assert.equal(result.pageBreaks[1].pageLabel, "12");
  assert.equal(result.interChapterSeparators[0].offsetScope, "combined-epub-text");
});

test("accepts partial EPUB import caused by omitted non-linear spine items when all linear documents are complete", () => {
  const result = adapt(makeImport({ omittedNonlinearSpineItems: 1 }));

  assert.equal(result.status, "partial");
  assert.equal(result.book.status, "partial");
  assert.equal(result.book.integrity.completeDocuments, 2);
  assert.equal(result.book.integrity.partialDocuments, 0);
  assert.ok(result.warnings.some(item => item.includes("recurso(s) no lineales")));
  assert.ok(result.omissions.some(item => item.includes("no lineales")));
});

test("rejects a complete EPUB result that reports omitted non-linear spine items", () => {
  const model = makeImport({ omittedNonlinearSpineItems: 1 });
  model.status = "complete";
  model.book.status = "complete";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "inconsistent-epub-import-status");
});

test("rejects a partial EPUB result whose canonical book was elevated to complete", () => {
  const model = makeImport({ omittedNonlinearSpineItems: 1 });
  model.book.status = "complete";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "inconsistent-epub-import-status");
});

test("rejects a spine root ID that does not match its adapted text document", () => {
  const model = makeImport();
  model.spineDocuments[0].textDocumentRootId = "forged-root";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "epub-spine-document-mismatch");
});

test("rejects a document text length that differs from the spine source range", () => {
  const model = makeImport();
  model.spineDocuments[1].endUtf16 += 1;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "epub-spine-document-mismatch");
});

test("requires exact evidence for matched-in-text spine titles", () => {
  const model = makeImport();
  model.spineDocuments[0].titleEvidence.excerpt = "Not the chapter title";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-epub-title-evidence");
});

test("does not fabricate textual evidence for metadata-only titles", () => {
  const model = makeImport();
  const metadataTitle = "Appendix: River";
  model.spineDocuments[1].title = metadataTitle;
  model.book.structure.nodes[2].title = metadataTitle;
  model.spineDocuments[1].titleStatus = "metadata-only";
  delete model.spineDocuments[1].titleEvidence;

  const result = adapt(model);
  assert.equal(result.status, "complete");
  assert.equal(result.spineDocuments[1].titleStatus, "metadata-only");
  assert.equal(result.spineDocuments[1].title, metadataTitle);
  assert.equal("titleEvidence" in result.spineDocuments[1], false);
});

test("rejects a title found only inside a sentence when marked matched-in-text", () => {
  const model = makeImport();
  const title = "The river";
  const startUtf16 = chapterTwoText.indexOf(title);
  model.spineDocuments[1].title = title;
  model.book.structure.nodes[2].title = title;
  model.spineDocuments[1].titleStatus = "matched-in-text";
  model.spineDocuments[1].titleEvidence = {
    startUtf16,
    endUtf16: startUtf16 + title.length,
    excerpt: title
  };

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-epub-title-evidence");
});

test("rejects metadata-only titles that carry unverified text evidence", () => {
  const model = makeImport();
  model.spineDocuments[1].titleStatus = "metadata-only";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-epub-title-evidence");
});

test("rejects an EPUB whose source book title differs from canonical book metadata", () => {
  const model = makeImport();
  model.book.title = "A different title";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "epub-book-title-mismatch");
});

test("rejects a missing inter-chapter separator for a declared gap between spine documents", () => {
  const model = makeImport();
  model.interChapterSeparators = [];

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "missing-epub-interchapter-separator");
});

test("rejects a separator whose global range is not the gap between spine resources", () => {
  const model = makeImport();
  model.interChapterSeparators[0].startUtf16 += 1;
  model.interChapterSeparators[0].endUtf16 += 1;

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "missing-epub-interchapter-separator");
});

test("rejects source references that point to another document or an inaccurate excerpt", () => {
  for (const mutate of [
    (model) => { model.sourceReferences[0].documentId = doc2Id; },
    (model) => { model.sourceReferences[0].excerpt = "invented text"; }
  ]) {
    const model = makeImport();
    mutate(model);
    const result = adapt(model);
    assert.equal(result.status, "rejected");
    assert.equal(result.error.code, "invalid-epub-source-reference");
  }
});

test("rejects references that overlap inside the same spine document", () => {
  const model = makeImport();
  model.sourceReferences[0].endUtf16 = chapterOneText.length;
  model.sourceReferences[1].spineIndex = 0;
  model.sourceReferences[1].documentId = doc1Id;
  model.sourceReferences[1].archivePath = model.spineDocuments[0].archivePath;
  model.sourceReferences[1].startUtf16 = chapterOneText.length - 2;
  model.sourceReferences[1].endUtf16 = chapterOneText.length;
  model.sourceReferences[1].excerpt = chapterOneText.slice(-2);

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-epub-source-reference");
});

test("resets XHTML markup offsets between separate spine resources", () => {
  const result = adapt();

  assert.equal(result.sourceReferences[0].markupStartUtf16, 40);
  assert.equal(result.sourceReferences[1].markupStartUtf16, 12);
  assert.equal(result.pageBreaks[0].markupOffsetUtf16, 88);
  assert.equal(result.pageBreaks[1].markupOffsetUtf16, 8);
});

test("rejects page breaks outside the document or at a split surrogate boundary", () => {
  const outOfBounds = makeImport();
  outOfBounds.pageBreaks[0].textOffsetUtf16 = chapterOneText.length + 1;
  assert.equal(adapt(outOfBounds).error.code, "invalid-epub-page-break");

  const split = makeImport();
  split.pageBreaks[0].textOffsetUtf16 = chapterOneText.indexOf("😀") + 1;
  assert.equal(adapt(split).error.code, "invalid-epub-page-break");
});

test("preserves explicit per-document language overrides and leaves unsupported EPUB tags as und", () => {
  const result = adapt(makeImport({ language: "en-US" }), {
    languagesByDocument: { [doc1Id]: "es" }
  });

  assert.equal(result.book.documents[0].adapted.snapshot.language, "es");
  assert.equal(result.book.documents[1].adapted.snapshot.language, "und");
  assert.ok(result.warnings.some(item => item.includes("en-US")));
});

test("rejects language overrides for missing documents or unsupported codes", () => {
  const unknown = adapt(makeImport(), { languagesByDocument: { missing: "es" } });
  assert.equal(unknown.status, "rejected");
  assert.equal(unknown.error.code, "unknown-epub-language-override");

  const invalid = adapt(makeImport(), { languagesByDocument: { [doc1Id]: "fr" } });
  assert.equal(invalid.status, "rejected");
  assert.equal(invalid.error.code, "invalid-epub-language-override");
});

test("validates separators in combined-EPUB-text offset scope without reclassifying them as document evidence", () => {
  const result = adapt();
  assert.equal(result.interChapterSeparators[0].startUtf16, chapterOneText.length);
  assert.equal(result.interChapterSeparators[0].endUtf16, chapterTwoStart);
  assert.equal(result.interChapterSeparators[0].excerpt, "\n\n");

  const broken = makeImport();
  broken.interChapterSeparators[0].endUtf16 += 1;
  assert.equal(adapt(broken).error.code, "invalid-epub-separator");
});

test("rejects a separator whose excerpt is not the canonical double line break", () => {
  const model = makeImport();
  model.interChapterSeparators[0].excerpt = "  ";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-epub-separator");
});

test("rejects an EPUB language tag longer than the source metadata contract", () => {
  const model = makeImport();
  model.source.language = "x".repeat(65);

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-epub-source-metadata");
});

test("enforces source-reference, page-break, separator, and aggregate document budgets", () => {
  assert.equal(adapt(makeImport(), { maxSourceReferences: 1 }).error.code, "epub-adapter-budget-exceeded");
  assert.equal(adapt(makeImport(), { maxPageBreaks: 1 }).error.code, "epub-adapter-budget-exceeded");
  assert.equal(adapt(makeImport(), { maxSeparators: 1 }).status, "complete");
  assert.equal(adapt(makeImport(), { maxTotalTextUnits: 4 }).error.code,
    "invalid-epub-canonical-book-book-total-text-budget-exceeded");
});

test("rejects a complete EPUB result when its book has a partial document", () => {
  const model = makeImport();
  model.book.status = "partial";
  model.book.integrity.completeDocuments = 1;
  model.book.integrity.partialDocuments = 1;
  model.book.structure.nodes[2].documentRef.status = "partial";
  model.documents[1].status = "partial";
  model.documents[1].issues = [{
    code: "partial",
    severity: "warning",
    message: "Partial source.",
    line: 1,
    offset: 0
  }];
  model.status = "complete";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "inconsistent-epub-import-status");
});

test("returns immutable snapshots and never mutates the import result", () => {
  const model = makeImport();
  const before = JSON.stringify(model);
  const result = adapt(model);

  assert.equal(result.status, "complete", JSON.stringify(result.error));
  assert.equal(JSON.stringify(model), before);
  assert.equal(Object.isFrozen(result), true);
  assert.equal(Object.isFrozen(result.source), true);
  assert.equal(Object.isFrozen(result.spineDocuments), true);
  assert.equal(Object.isFrozen(result.sourceReferences), true);
  assert.equal(Object.isFrozen(result.pageBreaks), true);
  assert.equal(Object.isFrozen(result.interChapterSeparators), true);
  assert.throws(() => result.spineDocuments.push(result.spineDocuments[0]), TypeError);
});

test("is deterministic for a stable EPUB import revision", () => {
  assert.deepEqual(adapt(), adapt());
});
