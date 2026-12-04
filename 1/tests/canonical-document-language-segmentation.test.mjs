import test from "node:test";
import assert from "node:assert/strict";
import { segmentTextDocument } from "../dist/structural-segmenter.js";
import { buildCanonicalTextDocumentModel } from "../dist/canonical-document-model.js";
import {
  segmentCanonicalDocumentLanguage,
  CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION
} from "../dist/canonical-document-language-segmentation.js";

const projectId = "project-language";
const documentId = "document-language";
const revision = 3;
const defaultText = "# Intro\n\nFirst paragraph.\n\n- first item\n- second item\n";

function createOffsetMap(text) {
  const byteLength = Buffer.byteLength(text, "utf8");
  const checkpoints = [{ byteOffset: 0, utf16Offset: 0 }];
  let byteOffset = 0;
  let utf16Offset = 0;
  let lastByteOffset = 0;
  while (utf16Offset < text.length) {
    const point = text.codePointAt(utf16Offset);
    const value = String.fromCodePoint(point);
    byteOffset += Buffer.byteLength(value, "utf8");
    utf16Offset += point > 0xffff ? 2 : 1;
    if (byteOffset - lastByteOffset >= 4096) {
      checkpoints.push({ byteOffset, utf16Offset });
      lastByteOffset = byteOffset;
    }
  }
  if (checkpoints.at(-1).byteOffset !== byteLength || checkpoints.at(-1).utf16Offset !== text.length) {
    checkpoints.push({ byteOffset: byteLength, utf16Offset: text.length });
  }
  return {
    version: 1, encoding: "utf-8", bomLength: 0, byteLength,
    textLengthUtf16: text.length, checkpointIntervalBytes: 4096, checkpoints
  };
}

function buildDocument(text = defaultText) {
  const structural = segmentTextDocument({
    projectId, documentId, revision,
    document: { fileName: "novel.md", sourceFormat: "md", text, encoding: "utf-8", bom: "none" }
  });
  assert.equal(structural.status, "complete");
  const byteLength = Buffer.byteLength(text, "utf8");
  const built = buildCanonicalTextDocumentModel({
    projectId, documentId, revision,
    document: {
      fileName: "novel.md", sourceFormat: "md", encoding: "utf-8", bom: "none",
      byteLength, textLengthUtf16: text.length, text, offsetMap: createOffsetMap(text)
    },
    segmentation: structural
  });
  assert.notEqual(built.status, "rejected", built.error?.message);
  return built.model;
}

function segmentsForBlock(result, blockId) {
  return result.segments.filter(item => item.blockId === blockId);
}

function terminalTextNodes(document) {
  const nodes = new Map(document.structure.nodes.map(node => [node.id, node]));
  return document.structure.readingOrder
    .map(id => nodes.get(id))
    .filter(node => node && node.kind !== "separator" && node.kind !== "list");
}

function withIntlSegmenterOverride(value, operation) {
  const descriptor = Object.getOwnPropertyDescriptor(Intl, "Segmenter");
  assert.ok(descriptor, "Intl.Segmenter descriptor must be restorable");
  try {
    Object.defineProperty(Intl, "Segmenter", { ...descriptor, value });
    return operation();
  } finally {
    Object.defineProperty(Intl, "Segmenter", descriptor);
  }
}

function mixedLanguageSpans(document, boundary, leftTag = "en", rightTag = "ja-JP") {
  return terminalTextNodes(document).flatMap(node => {
    const startUtf16 = node.sourceRange.startUtf16;
    const endUtf16 = node.sourceRange.endUtf16;
    if (endUtf16 <= boundary) return [{ startUtf16, endUtf16, languageTag: leftTag }];
    if (startUtf16 >= boundary) return [{ startUtf16, endUtf16, languageTag: rightTag }];
    return [
      { startUtf16, endUtf16: boundary, languageTag: leftTag },
      { startUtf16: boundary, endUtf16, languageTag: rightTag }
    ];
  });
}

test("documento vacío conserva una raíz válida y produce cero segmentos", () => {
  const document = buildDocument("");
  const result = segmentCanonicalDocumentLanguage({ document, granularity: "grapheme" });
  assert.equal(result.status, "complete");
  assert.equal(result.coverage.terminalTextBlocks, 0);
  assert.equal(result.coverage.segmentCount, 0);
  assert.deepEqual(result.segments, []);
});

test("recorre el readingOrder canónico, expande listas y excluye separadores explícitamente", () => {
  const document = buildDocument();
  const result = segmentCanonicalDocumentLanguage({ document, granularity: "grapheme" });
  assert.equal(result.status, "complete");
  assert.equal(result.schemaVersion, CANONICAL_DOCUMENT_LANGUAGE_SEGMENTATION_SCHEMA_VERSION);
  assert.equal(result.source.documentTextLengthUtf16, document.text.length);
  assert.equal(result.language.tag, "und");
  assert.equal(result.language.scope, "language-neutral");
  assert.equal(result.coverage.terminalTextBlocks, 4);
  assert.equal(result.coverage.processedBlocks, 4);
  assert.equal(result.coverage.omittedBlocks, 0);
  assert.ok(result.coverage.excludedSeparators > 0);
  assert.ok(result.warnings.includes("canonical-separators-excluded-from-linguistic-segmentation"));
  for (const block of result.blocks) {
    const pieces = segmentsForBlock(result, block.nodeId);
    assert.equal(pieces.map(piece => piece.text).join(""), document.text.slice(block.startUtf16, block.endUtf16));
    assert.ok(pieces.every(piece => piece.startUtf16 >= block.startUtf16 && piece.endUtf16 <= block.endUtf16));
  }
  assert.ok(result.blocks.some(block => block.kind === "list-item"));
  assert.equal(result.coverage.structuralCoverageComplete, true);
});

test("segmenta palabras y oraciones bloque a bloque con locale declarado", () => {
  const document = buildDocument();
  for (const granularity of ["word", "sentence"]) {
    const result = segmentCanonicalDocumentLanguage({ document, granularity, languageTag: "en" });
    assert.equal(result.status, "complete");
    assert.equal(result.language.tag, "en");
    assert.equal(result.language.scope, "single-locale");
    assert.ok(result.segments.some(piece => piece.kind === (granularity === "word" ? "word" : "sentence")));
    for (const block of result.blocks) {
      assert.equal(
        segmentsForBlock(result, block.nodeId).map(piece => piece.text).join(""),
        document.text.slice(block.startUtf16, block.endUtf16)
      );
      if (granularity === "word") {
        assert.ok(block.lexicalCoverage, block.nodeId + ": lexical metrics are propagated");
        assert.equal(block.lexicalCoverage.strategy, "orthographic-candidate");
        assert.equal(block.lexicalCoverage.status, "candidate-only");
        assert.ok(block.lexicalCoverage.wordCandidateCount > 0);
        assert.equal(block.lexicalCoverage.unclassifiedLexicalRunCount, 0);
      } else {
        assert.deepEqual(block.lexicalCoverage, {
          strategy: "not-applicable",
          status: "not-applicable",
          wordCandidateCount: 0,
          unclassifiedLexicalRunCount: 0,
          approvedLexiconEntryCount: 0,
          byLocale: []
        });
      }
    }
  }
});

test("franjas globales mixed se recortan por bloque sin reducir ni inventar locales", () => {
  const text = "# Header\n\nHello 猫.\n\n- item\n";
  const document = buildDocument(text);
  const boundary = text.indexOf("猫");
  const result = segmentCanonicalDocumentLanguage({
    document,
    granularity: "word",
    languageTag: "mul",
    languageSpans: mixedLanguageSpans(document, boundary)
  });
  assert.equal(result.status, "partial");
  assert.equal(result.language.tag, "mul");
  assert.equal(result.language.scope, "multiple-locales");
  const paragraph = result.blocks.find(block => block.kind === "paragraph");
  assert.ok(paragraph);
  const paragraphPieces = segmentsForBlock(result, paragraph.nodeId);
  assert.ok(paragraphPieces.some(piece => piece.languageTag === "en"));
  assert.ok(paragraphPieces.some(piece => piece.languageTag === "ja-JP"));
  const listItem = result.blocks.find(block => block.kind === "list-item");
  assert.ok(listItem);
  assert.ok(segmentsForBlock(result, listItem.nodeId).every(piece => piece.languageTag === "ja-JP"));
  assert.ok(result.blocks.some(block => block.languageTag === "en"));
});

test("grafemas preservan offsets absolutos con emoji y marcas combinantes", () => {
  const text = "# Título\n\nA 👩‍🚀 e\u0301.\n";
  const document = buildDocument(text);
  const result = segmentCanonicalDocumentLanguage({ document, granularity: "grapheme" });
  assert.equal(result.status, "complete");
  assert.ok(result.segments.some(piece => piece.text === "👩‍🚀"));
  assert.ok(result.segments.some(piece => piece.text === "e\u0301"));
  for (const piece of result.segments) {
    assert.equal(piece.text, document.text.slice(piece.startUtf16, piece.endUtf16));
  }
});

test("rechaza franjas globales con huecos, solapamientos o idiomas no catalogados", () => {
  const document = buildDocument();
  const first = terminalTextNodes(document)[0];
  const invalid = [
    [{ startUtf16: first.sourceRange.startUtf16, endUtf16: first.sourceRange.startUtf16 + 2, languageTag: "en" }],
    [
      { startUtf16: first.sourceRange.startUtf16, endUtf16: first.sourceRange.endUtf16 - 1, languageTag: "en" },
      { startUtf16: first.sourceRange.endUtf16 - 2, endUtf16: first.sourceRange.endUtf16, languageTag: "ja" }
    ],
    [{ startUtf16: first.sourceRange.startUtf16, endUtf16: first.sourceRange.endUtf16, languageTag: "pt-AO" }]
  ];
  for (const languageSpans of invalid) {
    assert.equal(segmentCanonicalDocumentLanguage({
      document, granularity: "word", languageTag: "mul", languageSpans
    }).status, "rejected");
  }
});

test("rechaza locale ausente, variante desconocida y mul sin franjas", () => {
  const document = buildDocument();
  for (const input of [
    { document, granularity: "word" },
    { document, granularity: "sentence", languageTag: "und" },
    { document, granularity: "word", languageTag: "pt-AO" },
    { document, granularity: "word", languageTag: "mul" }
  ]) {
    assert.equal(segmentCanonicalDocumentLanguage(input).status, "rejected");
  }
});

test("los separadores estructurales quedan fuera del mapa de idiomas", () => {
  const document = buildDocument();
  const spans = mixedLanguageSpans(document, document.text.length + 1);
  const separator = document.structure.nodes.find(node => node.kind === "separator");
  assert.ok(separator);
  const withSeparator = [
    ...spans,
    {
      startUtf16: separator.sourceRange.startUtf16,
      endUtf16: separator.sourceRange.endUtf16,
      languageTag: "en"
    }
  ].sort((a, b) => a.startUtf16 - b.startUtf16);
  const result = segmentCanonicalDocumentLanguage({
    document, granularity: "word", languageTag: "mul", languageSpans: withSeparator
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "language-span-outside-text-block");
});

test("una frontera de idioma dentro de un grafema rechaza la operación sin devolver segmentos", () => {
  const text = "# Head\n\nA🙂猫.\n";
  const document = buildDocument(text);
  const emoji = text.indexOf("🙂");
  const result = segmentCanonicalDocumentLanguage({
    document,
    granularity: "word",
    languageTag: "mul",
    languageSpans: mixedLanguageSpans(document, emoji + 1)
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.segments.length, 0);
});

test("presupuesto total compartido omite bloques completos sin truncarlos", () => {
  const document = buildDocument();
  const firstTextBlock = document.structure.readingOrder
    .map(id => document.structure.nodes.find(node => node.id === id))
    .find(node => node.kind !== "separator");
  assert.ok(firstTextBlock);
  const result = segmentCanonicalDocumentLanguage({
    document,
    granularity: "grapheme",
    limits: { maxTotalTextUnits: firstTextBlock.sourceRange.endUtf16 - firstTextBlock.sourceRange.startUtf16 }
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.processedBlocks, 1);
  assert.ok(result.coverage.omittedBlocks > 0);
  assert.ok(result.omissions.some(item => item.reason === "document-text-budget-exceeded"));
  assert.ok(result.segments.every(piece => piece.text === document.text.slice(piece.startUtf16, piece.endUtf16)));
});

test("presupuesto de bloques limita el número procesado y conserva las omisiones", () => {
  const document = buildDocument();
  const result = segmentCanonicalDocumentLanguage({
    document, granularity: "grapheme", limits: { maxBlocks: 1 }
  });
  assert.equal(result.status, "partial");
  assert.equal(result.coverage.processedBlocks, 1);
  assert.equal(result.coverage.omittedBlocks, result.coverage.terminalTextBlocks - 1);
  assert.ok(result.omissions.every(item => item.reason === "block-budget-exceeded"));
});

test("presupuesto global de segmentos devuelve continuación explícita dentro del bloque", () => {
  const document = buildDocument();
  const result = segmentCanonicalDocumentLanguage({
    document, granularity: "grapheme", limits: { maxSegments: 1 }
  });
  assert.equal(result.status, "partial");
  assert.equal(result.segments.length, 1);
  assert.equal(result.coverage.partialBlocks, 1);
  assert.ok(result.blocks[0].nextStartUtf16 !== null);
  assert.equal(result.omissions[0].startUtf16, result.blocks[0].nextStartUtf16);
  assert.ok(result.coverage.omittedTextUnitsUtf16 > 0);
});

test("un bloque mayor que el límite individual se omite entero y los bloques pequeños posteriores pueden continuar", () => {
  const text = "# Head\n\nA short line.\n\n---\n";
  const document = buildDocument(text);
  const result = segmentCanonicalDocumentLanguage({
    document, granularity: "grapheme", limits: { maxTextUnitsPerBlock: 5 }
  });
  assert.equal(result.status, "partial");
  assert.ok(result.blocks.some(block => block.status === "omitted" && block.omissionReason === "block-text-budget-exceeded"));
  assert.ok(result.blocks.some(block => block.status === "complete" && block.textLengthUtf16 <= 5));
  assert.ok(result.blocks.some(block => block.kind === "thematic-break" && block.status === "complete"));
  assert.equal(result.segments.some(piece => piece.text === text.slice(0, 5)), false);
});

test("un documento canónico parcial nunca se promociona a completo", () => {
  const document = buildDocument();
  const partialDocument = Object.freeze({ ...document, status: "partial" });
  const result = segmentCanonicalDocumentLanguage({
    document: partialDocument, granularity: "grapheme"
  });
  assert.equal(result.status, "partial");
  assert.ok(result.warnings.includes("canonical-source-document-is-partial"));
});

test("rechaza orden de lectura duplicado, rangos solapados y métricas manipuladas", () => {
  const document = buildDocument();
  const duplicateOrder = Object.freeze({
    ...document,
    structure: Object.freeze({
      ...document.structure,
      readingOrder: Object.freeze([document.structure.readingOrder[0], document.structure.readingOrder[0]])
    })
  });
  assert.equal(segmentCanonicalDocumentLanguage({ document: duplicateOrder, granularity: "grapheme" }).status, "rejected");
  const overlappingTarget = document.structure.nodes.find(node => node.kind === "paragraph");
  assert.ok(overlappingTarget);
  const overlappingStart = overlappingTarget.sourceRange.startUtf16 - 1;
  const nodes = document.structure.nodes.map(node => node.id === overlappingTarget.id
    ? Object.freeze({
        ...node,
        sourceRange: Object.freeze({
          ...node.sourceRange,
          startUtf16: overlappingStart,
          excerpt: document.text.slice(overlappingStart, node.sourceRange.endUtf16)
        })
      })
    : node);
  const overlapping = Object.freeze({
    ...document,
    structure: Object.freeze({ ...document.structure, nodes: Object.freeze(nodes) })
  });
  assert.equal(segmentCanonicalDocumentLanguage({ document: overlapping, granularity: "grapheme" }).status, "rejected");
  const badMetrics = Object.freeze({
    ...document,
    integrity: Object.freeze({ ...document.integrity, coveredUnitsUtf16: document.integrity.coveredUnitsUtf16 - 1 })
  });
  assert.equal(segmentCanonicalDocumentLanguage({ document: badMetrics, granularity: "grapheme" }).status, "rejected");
});

test("rechaza texto canónico con UTF-16 malformado", () => {
  const document = buildDocument();
  const malformed = Object.freeze({ ...document, text: "\ud800" + document.text.slice(1) });
  const result = segmentCanonicalDocumentLanguage({ document: malformed, granularity: "grapheme" });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "ill-formed-canonical-utf16");
});

test("salida determinista, inmutable y aislada por revisión", () => {
  const document = buildDocument();
  const input = { document, granularity: "word", languageTag: "en" };
  const first = segmentCanonicalDocumentLanguage(input);
  const second = segmentCanonicalDocumentLanguage(input);
  assert.deepEqual(first, second);
  assert.equal(Object.isFrozen(first), true);
  assert.equal(Object.isFrozen(first.blocks), true);
  assert.equal(Object.isFrozen(first.segments), true);
  assert.ok(first.segments.every(piece => Object.isFrozen(piece)));
  const otherRevision = buildDocument();
  const different = Object.freeze({ ...otherRevision, identity: Object.freeze({ ...otherRevision.identity, revision: revision + 1 }) });
  assert.equal(segmentCanonicalDocumentLanguage({
    document: different, granularity: "word", languageTag: "en"
  }).source.revision, revision + 1);
});


test("expone el motor propio determinista por bloque", () => {
  const english = buildDocument("First paragraph. Second sentence.");
  const ownWord = segmentCanonicalDocumentLanguage({
    document: english, granularity: "word", languageTag: "en"
  });
  const ownSentence = segmentCanonicalDocumentLanguage({
    document: english, granularity: "sentence", languageTag: "en"
  });
  assert.equal(ownWord.segmenter, "project-owned");
  assert.equal(ownSentence.segmenter, "project-owned");

  const chinese = buildDocument("你好，世界。");
  const hostWord = segmentCanonicalDocumentLanguage({
    document: chinese, granularity: "word", languageTag: "zh-Hans"
  });
  const ownChineseSentence = segmentCanonicalDocumentLanguage({
    document: chinese, granularity: "sentence", languageTag: "zh-Hans"
  });
  assert.equal(hostWord.status, "partial");
  assert.equal(hostWord.segmenter, "project-owned");
  assert.equal(ownChineseSentence.segmenter, "project-owned");

  const mixedText = "Hello世界。";
  const mixedDocument = buildDocument(mixedText);
  const mixed = segmentCanonicalDocumentLanguage({
    document: mixedDocument,
    granularity: "word",
    languageTag: "mul",
    languageSpans: [
      { startUtf16: 0, endUtf16: 5, languageTag: "en" },
      { startUtf16: 5, endUtf16: mixedText.length, languageTag: "zh-Hans" }
    ]
  });
  assert.equal(mixed.status, "partial");
  assert.equal(mixed.segmenter, "project-owned");
  assert.ok(mixed.warnings.some(warning => warning.includes("no hay léxico propio aprobado")));
  assert.equal(mixed.segments.map(piece => piece.text).join(""), mixedText);
});


test("publica limitaciones coherentes con el backend propio y el léxico requerido", () => {
  const result = segmentCanonicalDocumentLanguage({
    document: buildDocument("你好，世界。"),
    granularity: "word",
    languageTag: "zh-Hans"
  });
  assert.equal(result.segmenter, "project-owned");
  assert.ok(result.limitations.some(item => item.includes("UAX #29") && item.includes("Unicode 18.0.0")));
  assert.ok(result.limitations.some(item => item.includes("vietnamita") && item.includes("partial")));
  assert.ok(!result.limitations.some(item => /dependen de Intl\.Segmenter\/ICU-CLDR|fallback de palabras.*Intl\.Segmenter/u.test(item)));
});


function approvedLexiconEntry({ languageTag, variantTag, lemma, id }) {
  return {
    schemaVersion: "1.0.0",
    entryId: id,
    conceptId: "C_" + id.toUpperCase().replace(/[^A-Z0-9_]/gu, "_"),
    languageTag,
    variantTag,
    lemma,
    partOfSpeech: "lexeme",
    glossEs: "entrada de prueba",
    definitionEs: "Entrada controlada para una prueba de segmentación.",
    authorship: "project-original-human-authored",
    sourcePolicy: "no-third-party-dataset-used",
    reviewStatus: "approved-native-speaker-review",
    reviewerReferences: ["native-reviewer-a", "native-reviewer-b"],
    reviewEvidenceReference: "review-evidence:" + id,
    reviewedAt: "2026-12-03T00:00:00.000Z"
  };
}

test("segmentación canónica usa el léxico aprobado y mantiene la cobertura UTF-16", () => {
  const text = "我喜欢人工智能。";
  const document = buildDocument(text);
  const textBlocks = terminalTextNodes(document);
  const approvedLexiconEntries = [
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-canonical-wo" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "喜欢", id: "zh-canonical-xihuan" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工智能", id: "zh-canonical-ai" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工", id: "zh-canonical-rengong" })
  ];
  const result = segmentCanonicalDocumentLanguage({
    document, granularity: "word", languageTag: "zh-Hans", approvedLexiconEntries
  });
  assert.equal(result.status, "complete");
  assert.equal(result.segmenter, "project-owned");
  assert.deepEqual(result.segments.filter(piece => piece.kind === "word").map(piece => piece.text),
    ["我", "喜欢", "人工智能"]);
  assert.equal(result.segments.map(piece => piece.text).join(""), text);
  for (const piece of result.segments) {
    assert.equal(piece.text, document.text.slice(piece.startUtf16, piece.endUtf16));
  }
});

test("adaptador canónico rechaza un léxico aprobado en granularidad no verbal", () => {
  const document = buildDocument("中文。");
  const result = segmentCanonicalDocumentLanguage({
    document, granularity: "sentence", languageTag: "zh-Hans",
    approvedLexiconEntries: [approvedLexiconEntry({
      languageTag: "zh", variantTag: "zh-Hans", lemma: "中文", id: "zh-wrong-granularity"
    })]
  });
  assert.equal(result.status, "rejected");
  assert.equal(result.error.code, "approved-lexicon-requires-word-granularity");
});


test("segmentación canónica aplica léxicos distintos a bloques mixed por variante", () => {
  const text = "# English\n\nHello moon.\n\n# 中文\n\n我喜欢人工智能。";
  const document = buildDocument(text);
  const textBlocks = terminalTextNodes(document);
  const paragraphBlocks = textBlocks.filter(node => node.kind === "paragraph");
  assert.equal(paragraphBlocks.length, 2);
  const secondLanguageStart = text.indexOf("# 中文");
  const spans = mixedLanguageSpans(document, secondLanguageStart, "en-US", "zh-Hans");
  const approvedLexiconEntries = [
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "Hello", id: "en-mixed-hello" }),
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "moon", id: "en-mixed-moon" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "zh-mixed-wo" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "喜欢", id: "zh-mixed-xihuan" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工智能", id: "zh-mixed-ai" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工", id: "zh-mixed-rengong" })
  ];
  const result = segmentCanonicalDocumentLanguage({
    document,
    granularity: "word",
    languageTag: "mul",
    languageSpans: spans,
    approvedLexiconEntries
  });
  assert.equal(result.status, "complete", result.error?.message);
  assert.equal(result.segmenter, "project-owned");
  assert.deepEqual(
    segmentsForBlock(result, paragraphBlocks[0].id).filter(piece => piece.kind === "word").map(piece => piece.text),
    ["Hello", "moon"]
  );
  assert.deepEqual(
    segmentsForBlock(result, paragraphBlocks[1].id).filter(piece => piece.kind === "word").map(piece => piece.text),
    ["我", "喜欢", "人工智能"]
  );
  for (const node of textBlocks) {
    const blockSegments = segmentsForBlock(result, node.id);
    assert.equal(
      blockSegments.map(piece => piece.text).join(""),
      text.slice(node.sourceRange.startUtf16, node.sourceRange.endUtf16)
    );
  }
  for (const piece of result.segments) {
    assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16));
  }
});

test("documento mixto de cinco escrituras usa léxicos exactos sin ICU ni contaminación entre variantes", () => {
  const text = [
    "HELLO MOON.",
    "我喜欢人工智能。",
    "私は本を読む。",
    "ภาษาไทยไม่มีช่องว่าง",
    "Tôi là sinh viên."
  ].join("\n\n");
  const document = buildDocument(text);
  const textBlocks = terminalTextNodes(document);
  assert.equal(textBlocks.length, 5);
  const tags = ["en-US", "zh-Hans", "ja-JP", "th-TH", "vi-VN"];
  const spans = textBlocks.map((node, index) => ({
    startUtf16: node.sourceRange.startUtf16,
    endUtf16: node.sourceRange.endUtf16,
    languageTag: tags[index]
  }));
  const approvedLexiconEntries = [
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "Hello", id: "mixed5-en-hello" }),
    approvedLexiconEntry({ languageTag: "en", variantTag: "en-US", lemma: "moon", id: "mixed5-en-moon" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "我", id: "mixed5-zh-wo" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "喜欢", id: "mixed5-zh-xihuan" }),
    approvedLexiconEntry({ languageTag: "zh", variantTag: "zh-Hans", lemma: "人工智能", id: "mixed5-zh-ai" }),
    approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "私", id: "mixed5-ja-watashi" }),
    approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "は", id: "mixed5-ja-wa" }),
    approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "本", id: "mixed5-ja-hon" }),
    approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "を", id: "mixed5-ja-wo" }),
    approvedLexiconEntry({ languageTag: "ja", variantTag: "ja-JP", lemma: "読む", id: "mixed5-ja-yomu" }),
    approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ภาษาไทย", id: "mixed5-th-phasa" }),
    approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ไม่มี", id: "mixed5-th-mai" }),
    approvedLexiconEntry({ languageTag: "th", variantTag: "th-TH", lemma: "ช่องว่าง", id: "mixed5-th-chong" }),
    approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "Tôi", id: "mixed5-vi-toi" }),
    approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "là", id: "mixed5-vi-la" }),
    approvedLexiconEntry({ languageTag: "vi", variantTag: "vi-VN", lemma: "sinh viên", id: "mixed5-vi-sinh-vien" })
  ];
  const expectedWords = [
    ["HELLO", "MOON"],
    ["我", "喜欢", "人工智能"],
    ["私", "は", "本", "を", "読む"],
    ["ภาษาไทย", "ไม่มี", "ช่องว่าง"],
    ["Tôi", "là", "sinh viên"]
  ];

  withIntlSegmenterOverride(undefined, () => {
    const result = segmentCanonicalDocumentLanguage({
      document,
      granularity: "word",
      languageTag: "mul",
      languageSpans: spans,
      approvedLexiconEntries
    });
    assert.equal(result.status, "complete", result.error?.message);
    assert.equal(result.segmenter, "project-owned");
    for (let index = 0; index < textBlocks.length; index++) {
      const node = textBlocks[index];
      const pieces = segmentsForBlock(result, node.id);
      assert.equal(result.blocks.find(block => block.nodeId === node.id).languageTag, tags[index]);
      assert.deepEqual(
        pieces.filter(piece => piece.kind === "word").map(piece => piece.text),
        expectedWords[index],
        tags[index]
      );
      assert.equal(pieces.map(piece => piece.text).join(""),
        text.slice(node.sourceRange.startUtf16, node.sourceRange.endUtf16), tags[index]);
      for (const piece of pieces) {
        assert.equal(piece.text, text.slice(piece.startUtf16, piece.endUtf16), tags[index]);
      }
    }
  });
});
