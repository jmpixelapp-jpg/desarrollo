import test from "node:test";
import assert from "node:assert/strict";
import { processLanguageDocument } from "../dist/index.js";

const DICTIONARY_REQUIRED_WORD_BASES = new Set(["zh", "ja", "th"]);
function expectedDocumentStatus(tag) {
  return DICTIONARY_REQUIRED_WORD_BASES.has(String(tag).split("-")[0]) ? "partial" : "complete";
}
function expectedSegmentationStatus(granularity, tag) {
  return granularity === "word" && DICTIONARY_REQUIRED_WORD_BASES.has(String(tag).split("-")[0])
    ? "partial"
    : "complete";
}

function withPrefix(prefix, payload) {
  return new Uint8Array([...prefix, ...payload]);
}

function encodeUtf16(text, littleEndian) {
  const bytes = [];
  for (let index = 0; index < text.length; index++) {
    const unit = text.charCodeAt(index);
    bytes.push(...(littleEndian
      ? [unit & 0xff, unit >>> 8]
      : [unit >>> 8, unit & 0xff]));
  }
  return new Uint8Array(bytes);
}

function encodeUtf32(text, littleEndian) {
  const bytes = [];
  for (const character of text) {
    const scalar = character.codePointAt(0);
    bytes.push(...(littleEndian
      ? [scalar & 0xff, (scalar >>> 8) & 0xff, (scalar >>> 16) & 0xff, (scalar >>> 24) & 0xff]
      : [(scalar >>> 24) & 0xff, (scalar >>> 16) & 0xff, (scalar >>> 8) & 0xff, scalar & 0xff]));
  }
  return new Uint8Array(bytes);
}

function encodeWindows1252(text) {
  const overrides = new Map([
    ["€", 0x80], ["‚", 0x82], ["ƒ", 0x83], ["„", 0x84], ["…", 0x85],
    ["†", 0x86], ["‡", 0x87], ["ˆ", 0x88], ["‰", 0x89], ["Š", 0x8a],
    ["‹", 0x8b], ["Œ", 0x8c], ["Ž", 0x8e], ["‘", 0x91], ["’", 0x92],
    ["“", 0x93], ["”", 0x94], ["•", 0x95], ["–", 0x96], ["—", 0x97],
    ["™", 0x99], ["š", 0x9a], ["›", 0x9b], ["œ", 0x9c], ["ž", 0x9e], ["Ÿ", 0x9f]
  ]);
  const bytes = [];
  for (const character of text) {
    const scalar = character.codePointAt(0);
    if (scalar <= 0xff) bytes.push(scalar);
    else if (overrides.has(character)) bytes.push(overrides.get(character));
    else throw new Error("Fixture character is not representable in Windows-1252: " + character);
  }
  return new Uint8Array(bytes);
}

const cases = [
  {
    id: "utf8-bom",
    languageTag: "es",
    text: "Una luciérnaga cruzó el patio después de la lluvia.",
    bytes: text => withPrefix([0xef, 0xbb, 0xbf], new TextEncoder().encode(text)),
    encoding: "utf-8",
    bom: "utf-8"
  },
  {
    id: "utf16le-bom",
    languageTag: "es",
    text: "El farol azul está listo.",
    bytes: text => withPrefix([0xff, 0xfe], encodeUtf16(text, true)),
    encoding: "utf-16le",
    bom: "utf-16le"
  },
  {
    id: "utf16be-bom",
    languageTag: "ar",
    text: "كتاب جديد على الطاولة.",
    bytes: text => withPrefix([0xfe, 0xff], encodeUtf16(text, false)),
    encoding: "utf-16be",
    bom: "utf-16be"
  },
  {
    id: "utf32le-bom",
    languageTag: "zh",
    text: "窗边的杯子😀。明亮的窗户。",
    bytes: text => withPrefix([0xff, 0xfe, 0x00, 0x00], encodeUtf32(text, true)),
    encoding: "utf-32le",
    bom: "utf-32le"
  },
  {
    id: "utf32be-bom",
    languageTag: "hi",
    text: "पुरानी किताब सुरक्षित है😀।",
    bytes: text => withPrefix([0x00, 0x00, 0xfe, 0xff], encodeUtf32(text, false)),
    encoding: "utf-32be",
    bom: "utf-32be"
  },
  {
    id: "windows-1252-explicit",
    languageTag: "pt",
    text: "Preço € 5,00 está pronto.",
    bytes: text => encodeWindows1252(text),
    encoding: "windows-1252",
    bom: "none",
    declaredEncoding: "windows-1252"
  }
];

for (const sample of cases) {
  test("RUNTIME public document processing preserves bytes and UTF-16 offsets: " + sample.id, () => {
    const bytes = sample.bytes(sample.text);
    const result = processLanguageDocument({
      projectId: "runtime-encoding-regressions",
      documentId: sample.id,
      revision: 1,
      fileName: sample.id + ".txt",
      bytes,
      ...(sample.declaredEncoding ? { encoding: sample.declaredEncoding } : {}),
      languageTag: sample.languageTag
    });

    assert.equal(result.status, expectedDocumentStatus(sample.languageTag), sample.id + ": " +
      (result.error?.message ?? result.warnings?.join("; ")));
    assert.equal(result.source.encoding, sample.encoding);
    assert.equal(result.source.bom, sample.bom);
    assert.equal(result.source.byteLength, bytes.length);
    assert.equal(result.source.textLengthUtf16, sample.text.length);
    assert.equal(result.source.reconstructionExact, true);
    assert.equal(result.document.text, sample.text);
    assert.equal(result.document.integrity.reconstructionExact, true);

    for (const granularity of ["grapheme", "word", "sentence"]) {
      const segmentation = result.segmentation[granularity];
      assert.equal(segmentation.status, expectedSegmentationStatus(granularity, sample.languageTag), sample.id + ": " + granularity);
      assert.equal(segmentation.segments.map(piece => piece.text).join(""), sample.text,
        sample.id + ": " + granularity + " exact reconstruction");

      let expectedStart = 0;
      for (const piece of segmentation.segments) {
        assert.equal(piece.startUtf16, expectedStart, sample.id + ": " + granularity + " contiguous spans");
        assert.equal(piece.endUtf16 - piece.startUtf16, piece.text.length,
          sample.id + ": " + granularity + " UTF-16 width");
        assert.equal(piece.text, sample.text.slice(piece.startUtf16, piece.endUtf16),
          sample.id + ": " + granularity + " source slice");
        expectedStart = piece.endUtf16;
      }
      assert.equal(expectedStart, sample.text.length, sample.id + ": " + granularity + " complete coverage");
    }

    for (const profile of result.punctuationProfiles) {
      assert.equal(profile.analysis.status, "complete", sample.id + ": punctuation");
      for (const signal of profile.analysis.signals) {
        assert.equal(signal.text, sample.text.slice(signal.startUtf16, signal.endUtf16),
          sample.id + ": punctuation span");
      }
    }
  });
}
