import test from "node:test";
import assert from "node:assert/strict";
import { adaptCanonicalTextDocument, NarrativeIntelligenceAdapter } from "../dist/index.js";

const text = "Ana llegó.";
const projectId = "novel-a";
const documentId = "chapter-1";
const revision = 7;

function fixture() {
  const byteLength = Buffer.byteLength(text, "utf8");
  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status: "complete",
    identity: { projectId, documentId, revision },
    source: {
      fileName: "chapter-1.md",
      sourceFormat: "md",
      encoding: "utf-8",
      bom: "none",
      byteLength,
      textLengthUtf16: text.length,
      lineCount: 1,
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
      rootId: "root-1",
      nodes: [
        {
          id: "root-1",
          kind: "document",
          order: 0,
          childIds: ["paragraph-1"],
          sourceRange: { startUtf16: 0, endUtf16: text.length },
          lineRange: { start: 1, end: 1 }
        },
        {
          id: "paragraph-1",
          kind: "paragraph",
          order: 1,
          parentId: "root-1",
          childIds: [],
          sourceRange: { startUtf16: 0, endUtf16: text.length, excerpt: text },
          lineRange: { start: 1, end: 1 }
        }
      ],
      readingOrder: ["paragraph-1"]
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

function listFixture() {
  const sourceText = "# Intro\n\nFirst line.\n\n- red\n- blue\n";
  const byteLength = Buffer.byteLength(sourceText, "utf8");
  const headingEnd = 8;
  const paragraphStart = sourceText.indexOf("First");
  const paragraphEnd = paragraphStart + 12;
  const listStart = sourceText.indexOf("- red");
  const secondItemStart = sourceText.indexOf("- blue");
  const nodes = [
    {
      id: "root",
      kind: "document",
      order: 0,
      childIds: ["heading", "separator-1", "paragraph", "separator-2", "list"],
      sourceRange: { startUtf16: 0, endUtf16: sourceText.length },
      lineRange: { start: 1, end: 6 }
    },
    {
      id: "heading",
      kind: "heading",
      order: 1,
      parentId: "root",
      childIds: [],
      sourceRange: { startUtf16: 0, endUtf16: headingEnd, excerpt: sourceText.slice(0, headingEnd) },
      lineRange: { start: 1, end: 1 },
      attributes: { headingLevel: 1, headingStyle: "atx" }
    },
    {
      id: "separator-1",
      kind: "separator",
      order: 2,
      parentId: "root",
      childIds: [],
      sourceRange: { startUtf16: headingEnd, endUtf16: paragraphStart, excerpt: sourceText.slice(headingEnd, paragraphStart) },
      lineRange: { start: 2, end: 2 }
    },
    {
      id: "paragraph",
      kind: "paragraph",
      order: 3,
      parentId: "root",
      childIds: [],
      sourceRange: { startUtf16: paragraphStart, endUtf16: paragraphEnd, excerpt: sourceText.slice(paragraphStart, paragraphEnd) },
      lineRange: { start: 3, end: 3 }
    },
    {
      id: "separator-2",
      kind: "separator",
      order: 4,
      parentId: "root",
      childIds: [],
      sourceRange: { startUtf16: paragraphEnd, endUtf16: listStart, excerpt: sourceText.slice(paragraphEnd, listStart) },
      lineRange: { start: 4, end: 4 }
    },
    {
      id: "list",
      kind: "list",
      order: 5,
      parentId: "root",
      childIds: ["item-1", "item-2"],
      sourceRange: { startUtf16: listStart, endUtf16: sourceText.length, excerpt: sourceText.slice(listStart) },
      lineRange: { start: 5, end: 6 },
      attributes: { listKind: "unordered", listMarker: "-" }
    },
    {
      id: "item-1",
      kind: "list-item",
      order: 6,
      parentId: "list",
      childIds: [],
      sourceRange: { startUtf16: listStart, endUtf16: secondItemStart, excerpt: sourceText.slice(listStart, secondItemStart) },
      lineRange: { start: 5, end: 5 },
      attributes: { itemKind: "unordered", itemMarker: "-", indent: 0 }
    },
    {
      id: "item-2",
      kind: "list-item",
      order: 7,
      parentId: "list",
      childIds: [],
      sourceRange: { startUtf16: secondItemStart, endUtf16: sourceText.length, excerpt: sourceText.slice(secondItemStart) },
      lineRange: { start: 6, end: 6 },
      attributes: { itemKind: "unordered", itemMarker: "-", indent: 0 }
    }
  ];
  return {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status: "complete",
    identity: { projectId, documentId, revision },
    source: {
      fileName: "book.md",
      sourceFormat: "md",
      encoding: "utf-8",
      bom: "none",
      byteLength,
      textLengthUtf16: sourceText.length,
      lineCount: 6,
      offsetMap: {
        version: 1,
        encoding: "utf-8",
        bomLength: 0,
        byteLength,
        textLengthUtf16: sourceText.length,
        checkpointIntervalBytes: 4096,
        checkpoints: [
          { byteOffset: 0, utf16Offset: 0 },
          { byteOffset: byteLength, utf16Offset: sourceText.length }
        ]
      }
    },
    text: sourceText,
    structure: {
      rootId: "root",
      nodes,
      readingOrder: ["heading", "separator-1", "paragraph", "separator-2", "item-1", "item-2"]
    },
    integrity: {
      reconstructionExact: true,
      coveredUnitsUtf16: sourceText.length,
      uncoveredUnitsUtf16: 0,
      nodeCount: 8,
      blockCount: 3,
      separatorCount: 2,
      listItemCount: 2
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

const adapt = (model, options = {}) => adaptCanonicalTextDocument({ model, ...options });

test("announces the canonical document input contract separately from operations", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  const inputContracts = [
    "canonical-text-document.v1.0.0",
    "canonical-book.v1.0.0",
    "canonical-epub-import.v1.0.0",
    "narrative-domain-extraction-audit-evidence.v1.0.0",
    "narrative-object-catalog.v1.0.0",
    "narrative-object-action-lexicon.v1.0.0",
    "narrative-object-context-markers.v1.0.0",
    "narrative-object-event-review-decisions.v1.0.0",
    "narrative.object-event-reviews.v1.0.0",
    "narrative.object-event-graph-projections.v1.0.0",
    "narrative.action-relation-graph-projections.v1.0.0",
    "narrative.action-relation-graphs.v1.0.0",
    "narrative.action-relation-graph-history-state.v1.0.0",
    "narrative.action-relation-review-decisions.v1.0.0",
    "narrative.action-relation-reviews.v1.0.0",
    "narrative.source-document-snapshot-set.v1.0.0"
  ];
  assert.deepEqual(adapter.getInputContracts(), inputContracts);
  for (const contract of inputContracts) {
    assert.equal(adapter.getCapabilities().includes(contract), false);
  }
});

test("adapts a complete canonical document and preserves literal source text", () => {
  const result = adapt(fixture(), { language: "es" });

  assert.equal(result.status, "complete");
  assert.equal(result.adapterVersion, "0.1.0");
  assert.equal(result.canonicalSchemaVersion, "1.0.0");
  assert.equal(result.contractVersion, "1.0.0");
  assert.equal(result.canonicalEngineVersion, "0.1.0");
  assert.equal(result.snapshot.projectId, projectId);
  assert.equal(result.snapshot.documentId, documentId);
  assert.equal(result.snapshot.revision, revision);
  assert.equal(result.snapshot.language, "es");
  assert.equal(result.snapshot.sourceFormat, "md");
  assert.equal(result.snapshot.text, text);
  assert.equal(result.source.fileName, "chapter-1.md");
  assert.equal(result.integrity.reconstructionExact, true);
});

test("accepts pre-order hierarchy and reading order from a canonical Markdown list", () => {
  const model = listFixture();
  const result = adapt(model, { language: "es" });

  assert.equal(result.status, "complete");
  assert.equal(result.snapshot.text, model.text);
  assert.deepEqual(result.structure.readingOrder, model.structure.readingOrder);
  assert.equal(result.structure.nodes.find(node => node.kind === "heading").attributes.headingLevel, 1);
  const list = result.structure.nodes.find(node => node.kind === "list");
  assert.deepEqual(list.childIds, ["item-1", "item-2"]);
  assert.equal(result.integrity.blockCount, 3);
  assert.equal(result.integrity.listItemCount, 2);
});

test("does not infer language from text or file name when caller omits it", () => {
  const result = adapt(fixture());

  assert.equal(result.status, "complete");
  assert.equal(result.snapshot.language, "und");
  assert.equal(result.languageSource, "unavailable");
  assert.ok(result.warnings.some(item => item.includes("no se infirió")));
});

test("accepts caller-provided Portuguese language and semantic title", () => {
  const result = adapt(fixture(), { language: "pt", title: "Capítulo uno" });

  assert.equal(result.snapshot.language, "pt");
  assert.equal(result.snapshot.title, "Capítulo uno");
  assert.equal(result.languageSource, "caller");
  assert.equal(result.snapshot.sourceFormat, "md");
});

test("does not substitute fileName for a semantic title", () => {
  const result = adapt(fixture(), { language: "es" });

  assert.equal("title" in result.snapshot, false);
});

test("propagates an upstream partial status and its issues", () => {
  const model = fixture();
  model.status = "partial";
  model.issues.push({
    code: "heading-without-level",
    severity: "warning",
    message: "Segmento estructural incierto.",
    line: 1,
    offset: 0
  });

  const result = adapt(model, { language: "es" });

  assert.equal(result.status, "partial");
  assert.equal(result.issues.length, 1);
  assert.ok(result.warnings.some(item => item.includes("incidencias")));
});

test("preserves omitted issue counts as explicit warnings and omissions", () => {
  const model = fixture();
  model.status = "partial";
  model.omittedIssues = 3;

  const result = adapt(model, { language: "es" });

  assert.equal(result.status, "partial");
  assert.equal(result.omittedIssues, 3);
  assert.ok(result.warnings.some(item => item.includes("3 incidencias adicionales")));
  assert.ok(result.omissions.some(item => item.includes("3 incidencias omitidas")));
});

test("preserves real uncovered text as partial without fabricating a node", () => {
  const model = fixture();
  const prefix = "Ana";
  model.status = "partial";
  model.structure.nodes[0].childIds = ["paragraph-1"];
  model.structure.nodes[0].sourceRange.endUtf16 = text.length;
  model.structure.nodes[1].sourceRange = {
    startUtf16: 0,
    endUtf16: prefix.length,
    excerpt: prefix
  };
  model.integrity.coveredUnitsUtf16 = prefix.length;
  model.integrity.uncoveredUnitsUtf16 = text.length - prefix.length;
  model.integrity.reconstructionExact = false;

  const result = adapt(model, { language: "es" });

  assert.equal(result.status, "partial");
  assert.equal(result.integrity.uncoveredUnitsUtf16, text.length - prefix.length);
  assert.equal(result.structure.nodes.length, 2);
  assert.ok(result.omissions.some(item => item.includes("sin cobertura")));
});

test("rejects complete status when the canonical model contains uncovered text", () => {
  const model = fixture();
  model.structure.nodes[1].sourceRange = {
    startUtf16: 0,
    endUtf16: text.length - 1,
    excerpt: text.slice(0, -1)
  };
  model.integrity.coveredUnitsUtf16 = text.length - 1;
  model.integrity.uncoveredUnitsUtf16 = 1;
  model.integrity.reconstructionExact = false;

  const result = adapt(model, { language: "es" });

  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-status");
});

test("rejects unsupported schema versions", () => {
  const model = fixture();
  model.schemaVersion = "2.0.0";
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "unsupported-canonical-schema");
});

test("rejects unsupported integration contract versions", () => {
  const model = fixture();
  model.contractVersion = "2.0.0";
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "unsupported-contract-version");
});

test("rejects non-TXT/Markdown sources rather than relabeling them", () => {
  const model = fixture();
  model.source.sourceFormat = "epub";
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-source");
});

test("rejects documents larger than the narrative snapshot limit without truncating", () => {
  const model = fixture();
  model.text = "x".repeat(2_000_001);
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "canonical-text-budget-exceeded");
});

test("rejects an offset map with a non-terminal checkpoint", () => {
  const model = fixture();
  model.source.offsetMap.checkpoints[1].utf16Offset--;
  const result = adapt(model, { language: "es" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-offset-map");
});

test("rejects offset checkpoints that split a surrogate pair", () => {
  const model = fixture();
  const emojiText = "😀";
  const byteLength = Buffer.byteLength(emojiText, "utf8");
  model.text = emojiText;
  model.source.byteLength = byteLength;
  model.source.textLengthUtf16 = emojiText.length;
  model.source.offsetMap.byteLength = byteLength;
  model.source.offsetMap.textLengthUtf16 = emojiText.length;
  model.source.offsetMap.checkpoints = [
    { byteOffset: 0, utf16Offset: 0 },
    { byteOffset: 2, utf16Offset: 1 },
    { byteOffset: byteLength, utf16Offset: emojiText.length }
  ];
  const result = adapt(model, { language: "und" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-offset-map");
});

test("rejects an excerpt that differs from its literal source range", () => {
  const model = fixture();
  model.structure.nodes[1].sourceRange.excerpt = "Otra cosa";
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-node-excerpt");
});

test("rejects source ranges that split a surrogate pair", () => {
  const model = fixture();
  const emojiText = "😀";
  const byteLength = Buffer.byteLength(emojiText, "utf8");
  model.text = emojiText;
  model.source.byteLength = byteLength;
  model.source.textLengthUtf16 = emojiText.length;
  model.source.offsetMap.byteLength = byteLength;
  model.source.offsetMap.textLengthUtf16 = emojiText.length;
  model.source.offsetMap.checkpoints = [
    { byteOffset: 0, utf16Offset: 0 },
    { byteOffset: byteLength, utf16Offset: emojiText.length }
  ];
  model.structure.nodes[0].sourceRange.endUtf16 = emojiText.length;
  model.structure.nodes[1].sourceRange = {
    startUtf16: 0,
    endUtf16: 1,
    excerpt: emojiText.slice(0, 1)
  };
  model.integrity.coveredUnitsUtf16 = 1;
  model.integrity.uncoveredUnitsUtf16 = 1;
  model.integrity.reconstructionExact = false;
  model.status = "partial";

  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-node-range");
});

test("rejects duplicate canonical node IDs", () => {
  const model = fixture();
  model.structure.nodes[1].id = "root-1";
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "duplicate-canonical-node-id");
});

test("rejects broken parent and child links", () => {
  const model = fixture();
  model.structure.nodes[1].parentId = "missing-parent";
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-tree");
});

test("rejects a reading order that omits a terminal node", () => {
  const model = fixture();
  model.structure.readingOrder = [];
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-reading-order");
});

test("rejects inconsistent canonical node counters", () => {
  const model = fixture();
  model.integrity.nodeCount = 99;
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "inconsistent-canonical-integrity");
});

test("rejects node ordering that is not stable pre-order", () => {
  const model = fixture();
  model.structure.nodes[1].order = 9;
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-node");
});

test("rejects invalid issue offsets and retains UTF-16 boundary semantics", () => {
  const model = fixture();
  model.status = "partial";
  model.issues.push({
    code: "bad-offset",
    severity: "warning",
    message: "Invalid boundary.",
    line: 1,
    offset: text.length + 1
  });
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-issue");
});

test("rejects unknown structural attributes instead of discarding them", () => {
  const model = fixture();
  model.structure.nodes[1].attributes = { inventedChapter: true };
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "unknown-node-attribute");
});

test("rejects sibling order that contradicts pre-order node order", () => {
  const model = fixture();
  model.structure.nodes[0].childIds = ["paragraph-1"];
  const extra = {
    id: "separator-1",
    kind: "separator",
    order: 2,
    parentId: "root-1",
    childIds: [],
    sourceRange: { startUtf16: 0, endUtf16: 0, excerpt: "" }
  };
  model.structure.nodes[0].childIds = ["separator-1", "paragraph-1"];
  model.structure.nodes.push(extra);
  model.structure.readingOrder = ["paragraph-1", "separator-1"];
  model.integrity.nodeCount = 3;
  model.integrity.separatorCount = 1;
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-tree");
});

test("rejects node line ranges that do not match real UTF-16 source positions", () => {
  const model = listFixture();
  const heading = model.structure.nodes.find(node => node.kind === "heading");
  heading.lineRange = { start: 2, end: 2 };
  const result = adapt(model, { language: "es" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-node-lines");
});

test("rejects a flat node array that is not a depth-first pre-order tree", () => {
  const sourceText = "- a\n\nEnd.\n";
  const byteLength = Buffer.byteLength(sourceText, "utf8");
  const malformed = {
    schemaVersion: "1.0.0",
    contractVersion: "1.0.0",
    engineVersion: "0.1.0",
    status: "complete",
    identity: { projectId, documentId, revision },
    source: {
      fileName: "book.md",
      sourceFormat: "md",
      encoding: "utf-8",
      bom: "none",
      byteLength,
      textLengthUtf16: sourceText.length,
      lineCount: 3,
      offsetMap: {
        version: 1,
        encoding: "utf-8",
        bomLength: 0,
        byteLength,
        textLengthUtf16: sourceText.length,
        checkpointIntervalBytes: 4096,
        checkpoints: [
          { byteOffset: 0, utf16Offset: 0 },
          { byteOffset: byteLength, utf16Offset: sourceText.length }
        ]
      }
    },
    text: sourceText,
    structure: {
      rootId: "root",
      nodes: [
        { id: "root", kind: "document", order: 0, childIds: ["list", "separator", "paragraph"], sourceRange: { startUtf16: 0, endUtf16: sourceText.length }, lineRange: { start: 1, end: 3 } },
        { id: "list", kind: "list", order: 1, parentId: "root", childIds: ["item"], sourceRange: { startUtf16: 0, endUtf16: 4, excerpt: sourceText.slice(0, 4) }, lineRange: { start: 1, end: 1 }, attributes: { listKind: "unordered", listMarker: "-" } },
        { id: "separator", kind: "separator", order: 2, parentId: "root", childIds: [], sourceRange: { startUtf16: 4, endUtf16: 5, excerpt: sourceText.slice(4, 5) }, lineRange: { start: 2, end: 2 } },
        { id: "paragraph", kind: "paragraph", order: 3, parentId: "root", childIds: [], sourceRange: { startUtf16: 5, endUtf16: sourceText.length, excerpt: sourceText.slice(5) }, lineRange: { start: 3, end: 3 } },
        { id: "item", kind: "list-item", order: 4, parentId: "list", childIds: [], sourceRange: { startUtf16: 0, endUtf16: 4, excerpt: sourceText.slice(0, 4) }, lineRange: { start: 1, end: 1 }, attributes: { itemKind: "unordered", itemMarker: "-", indent: 0 } }
      ],
      readingOrder: ["separator", "paragraph", "item"]
    },
    integrity: {
      reconstructionExact: true,
      coveredUnitsUtf16: sourceText.length,
      uncoveredUnitsUtf16: 0,
      nodeCount: 5,
      blockCount: 2,
      separatorCount: 1,
      listItemCount: 1
    },
    issues: [],
    omittedIssues: 0,
    provenance: { reader: "readTextDocument", segmenter: "segmentTextDocument", segmenterVersion: "0.1.0" }
  };
  const result = adapt(malformed, { language: "es" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-preorder");
});

test("rejects a reading order containing a sparse array hole", () => {
  const model = fixture();
  model.structure.readingOrder = new Array(1);
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-reading-order");
});

test("rejects list nodes whose child is not a list item", () => {
  const model = fixture();
  model.structure.nodes[1].kind = "list";
  model.structure.nodes[1].attributes = { listKind: "unordered", listMarker: "-" };
  model.structure.nodes[1].childIds = ["nested-paragraph"];
  model.structure.nodes.push({
    id: "nested-paragraph",
    kind: "paragraph",
    order: 2,
    parentId: "paragraph-1",
    childIds: [],
    sourceRange: { startUtf16: 0, endUtf16: text.length, excerpt: text }
  });
  model.structure.readingOrder = ["nested-paragraph"];
  model.integrity.nodeCount = 3;
  model.integrity.blockCount = 2;
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-tree");
});

test("rejects invalid language values without coercing them", () => {
  const result = adapt(fixture(), { language: "fr" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-language");
});

test("rejects source file names beyond the canonical source contract limit", () => {
  const model = fixture();
  model.source.fileName = "x".repeat(513);
  const result = adapt(model);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-canonical-source");
});

test("rejects a whitespace-only caller title", () => {
  const result = adapt(fixture(), { title: "   " });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-title");
});

test("rejects a title longer than the local snapshot contract permits", () => {
  const result = adapt(fixture(), { title: "x".repeat(501) });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-title");
});

test("rejects unsupported language labels instead of silently mapping them", () => {
  const result = adapt(fixture(), { language: "fr" });
  assert.equal(result.status, "rejected");
});

test("rejects a node count above the configured budget", () => {
  const result = adapt(fixture(), { maxNodes: 1 });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "canonical-node-budget-exceeded");
});

test("rejects invalid node budget values", () => {
  const result = adapt(fixture(), { maxNodes: 0 });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-node-budget");
});

test("does not infer a title from a path-like file name", () => {
  const model = fixture();
  model.source.fileName = "../secret/chapter.md";
  const result = adapt(model, { language: "es" });
  assert.equal(result.status, "complete");
  assert.equal("title" in result.snapshot, false);
});

test("freezes adapted snapshots and nested structural indexes", () => {
  const result = adapt(fixture(), { language: "es" });

  assert.equal(Object.isFrozen(result.snapshot), true);
  assert.equal(Object.isFrozen(result.structure), true);
  assert.equal(Object.isFrozen(result.structure.nodes), true);
  assert.equal(Object.isFrozen(result.structure.nodes[1]), true);
  assert.equal(Object.isFrozen(result.structure.nodes[1].sourceRange), true);
  assert.equal(Object.isFrozen(result.source.offsetMap.checkpoints), true);
  assert.throws(() => result.structure.nodes[1].childIds.push("intruder"), TypeError);
});

test("is deterministic and does not mutate the canonical input", () => {
  const model = fixture();
  const before = JSON.stringify(model);
  const first = adapt(model, { language: "es" });
  const second = adapt(model, { language: "es" });

  assert.deepEqual(first, second);
  assert.equal(JSON.stringify(model), before);
});

test("preserves project isolation and revision identity", () => {
  const first = fixture();
  const second = fixture();
  second.identity.projectId = "novel-b";
  second.identity.revision = 8;

  const a = adapt(first, { language: "es" });
  const b = adapt(second, { language: "es" });

  assert.equal(a.snapshot.projectId, "novel-a");
  assert.equal(b.snapshot.projectId, "novel-b");
  assert.equal(a.snapshot.revision, 7);
  assert.equal(b.snapshot.revision, 8);
});

test("rejects accessor-based adapter input", () => {
  const input = { model: fixture() };
  Object.defineProperty(input, "language", {
    get() { throw new Error("unexpected getter"); }
  });
  const result = adaptCanonicalTextDocument(input);
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-adapter-input");
});

test("exposes the reviewed action-relation graph projection as a runner operation", () => {
  const adapter = new NarrativeIntelligenceAdapter();
  assert.ok(adapter.getCapabilities().includes("narrative-graph.reviewed-action-object-associations"));
  assert.ok(adapter.getCapabilities().includes("narrative-graph.evidence-preserving-document-projection"));
  assert.ok(adapter.getCapabilities().includes("narrative-graph.project-scoped-multi-document-aggregation"));
  assert.ok(adapter.getCapabilities().includes("narrative-graph.reference-deduplication-by-project-and-kind"));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "graph-projection",
    projectId,
    documentIds: [documentId],
    operation: "narrative-action-relation-graph-projection"
  }));
  assert.doesNotThrow(() => adapter.validateRequest({
    requestId: "graph-aggregation",
    projectId,
    documentIds: [documentId],
    operation: "narrative-action-relation-graph-aggregation"
  }));
});


test("DATA-141 adapts UTF-32LE/BE source maps with and without a four-byte BOM", () => {
  const utf32Cases = [
    ["utf-32le", "utf-32le", 4],
    ["utf-32be", "utf-32be", 4],
    ["utf-32le", "none", 0],
    ["utf-32be", "none", 0]
  ];
  const unicodeText = "A😀ñ";
  const codePointCount = Array.from(unicodeText).length;
  const textLengthUtf16 = unicodeText.length;

  for (const [encoding, bom, bomLength] of utf32Cases) {
    const model = fixture();
    model.text = unicodeText;
    model.structure.nodes[0].sourceRange = {
      startUtf16: 0,
      endUtf16: textLengthUtf16
    };
    model.structure.nodes[1].sourceRange = {
      startUtf16: 0,
      endUtf16: textLengthUtf16,
      excerpt: unicodeText
    };
    model.integrity.coveredUnitsUtf16 = textLengthUtf16;
    model.integrity.uncoveredUnitsUtf16 = 0;

    const byteLength = bomLength + codePointCount * 4;
    model.source.encoding = encoding;
    model.source.bom = bom;
    model.source.byteLength = byteLength;
    model.source.textLengthUtf16 = textLengthUtf16;
    model.source.offsetMap = {
      version: 1,
      encoding,
      bomLength,
      byteLength,
      textLengthUtf16,
      checkpointIntervalBytes: 4096,
      checkpoints: [
        { byteOffset: bomLength, utf16Offset: 0 },
        { byteOffset: bomLength + 4, utf16Offset: 1 },
        { byteOffset: bomLength + 8, utf16Offset: 3 },
        { byteOffset: byteLength, utf16Offset: textLengthUtf16 }
      ]
    };

    const result = adapt(model, { language: "es" });
    assert.equal(result.status, "complete", encoding + " / " + bom);
    assert.equal(result.source.encoding, encoding);
    assert.equal(result.source.bom, bom);
    assert.equal(result.source.offsetMap.bomLength, bomLength);
    assert.equal(result.source.byteLength, byteLength);
    assert.equal(result.snapshot.text, unicodeText);
    assert.equal(result.snapshot.text.length, 4);
  }
});

test("DATA-141 rejects a UTF-32 BOM length that is incorrectly reported as two bytes", () => {
  const model = fixture();
  const byteLength = 4 + Array.from(text).length * 4;
  model.source.encoding = "utf-32le";
  model.source.bom = "utf-32le";
  model.source.byteLength = byteLength;
  model.source.offsetMap = {
    version: 1,
    encoding: "utf-32le",
    bomLength: 2,
    byteLength,
    textLengthUtf16: text.length,
    checkpointIntervalBytes: 4096,
    checkpoints: [
      { byteOffset: 2, utf16Offset: 0 },
      { byteOffset: byteLength, utf16Offset: text.length }
    ]
  };
  const result = adapt(model, { language: "es" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-offset-map");
});


test("DATA-141 rejects UTF-32 checkpoints that do not map scalar boundaries to four-byte offsets", () => {
  const model = fixture();
  const bomLength = 4;
  const byteLength = bomLength + Array.from(text).length * 4;
  model.source.encoding = "utf-32le";
  model.source.bom = "utf-32le";
  model.source.byteLength = byteLength;
  model.source.offsetMap = {
    version: 1,
    encoding: "utf-32le",
    bomLength,
    byteLength,
    textLengthUtf16: text.length,
    checkpointIntervalBytes: 4096,
    checkpoints: [
      { byteOffset: bomLength, utf16Offset: 0 },
      { byteOffset: bomLength + 5, utf16Offset: 1 },
      { byteOffset: byteLength, utf16Offset: text.length }
    ]
  };
  const result = adapt(model, { language: "es" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-offset-map");
});


test("DATA-141 rejects a UTF-32 checkpoint that splits a UTF-16 surrogate pair", () => {
  const unicodeText = "A😀ñ";
  const model = fixture();
  model.text = unicodeText;
  model.structure.nodes[0].sourceRange = {
    startUtf16: 0,
    endUtf16: unicodeText.length
  };
  model.structure.nodes[1].sourceRange = {
    startUtf16: 0,
    endUtf16: unicodeText.length,
    excerpt: unicodeText
  };
  model.integrity.coveredUnitsUtf16 = unicodeText.length;
  model.integrity.uncoveredUnitsUtf16 = 0;

  const bomLength = 4;
  const byteLength = bomLength + Array.from(unicodeText).length * 4;
  model.source.encoding = "utf-32be";
  model.source.bom = "utf-32be";
  model.source.byteLength = byteLength;
  model.source.textLengthUtf16 = unicodeText.length;
  model.source.offsetMap = {
    version: 1,
    encoding: "utf-32be",
    bomLength,
    byteLength,
    textLengthUtf16: unicodeText.length,
    checkpointIntervalBytes: 4096,
    checkpoints: [
      { byteOffset: bomLength, utf16Offset: 0 },
      { byteOffset: bomLength + 4, utf16Offset: 1 },
      { byteOffset: bomLength + 8, utf16Offset: 2 },
      { byteOffset: byteLength, utf16Offset: unicodeText.length }
    ]
  };

  const result = adapt(model, { language: "es" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "invalid-offset-map");
});
