import assert from "node:assert/strict";
import test from "node:test";
import {
  DATA30_PREPARATION_VERSION,
  derivePreparedText,
  splitGraphemeSafeChunks,
  splitParagraphs,
  findLineInitialDashCandidates,
  findDuplicateParagraphGroups
} from "../scripts/prepare-human-test-corpus.mjs";

test("DATA-30 creates a derived NFC/LF text without changing its source string", () => {
  const source = "Cafe\u0301\r\n\r\nDeuxième paragraphe.\r";
  const prepared = derivePreparedText(source);
  assert.equal(source.includes("Cafe\u0301"), true);
  assert.equal(source.includes("\r\n"), true);
  assert.equal(prepared, "Café\n\nDeuxième paragraphe.\n");
  assert.equal(DATA30_PREPARATION_VERSION, "1.0.0");
});

test("DATA-30 paragraph preparation preserves text while identifying blank-line boundaries", () => {
  const text = "First paragraph.\n\nSecond paragraph with “quoted words.”\n\nThird.";
  const paragraphs = splitParagraphs(text);
  assert.equal(paragraphs.length, 3);
  assert.equal(paragraphs[0].text, "First paragraph.");
  assert.equal(paragraphs[1].text, "Second paragraph with “quoted words.”");
  assert.equal(paragraphs[2].text, "Third.");
  assert.equal(text.slice(paragraphs[1].start, paragraphs[1].end), paragraphs[1].text);
});

test("DATA-30 chunks at grapheme boundaries and never split a combining sequence", () => {
  const text = "a\u0301b👨‍👩‍👧‍👦c";
  const chunks = splitGraphemeSafeChunks(text, 7);
  assert.deepEqual(chunks.map(item => item.text).join(""), text);
  for (const chunk of chunks) {
    assert.ok(chunk.end >= chunk.start);
    assert.ok(chunk.text.length > 0);
  }
  assert.equal(chunks.some(item => item.text.endsWith("a")), false);
  assert.equal(chunks.some(item => item.text.startsWith("\u0301")), false);
});

test("DATA-30 rejects NUL and invalid limits before preparing text", () => {
  assert.throws(() => derivePreparedText("a\u0000b"), /NUL/u);
  assert.throws(() => splitGraphemeSafeChunks("text", 0), /no son válidos/u);
});

test("DATA-30 preserves ambiguous dialogue turn markers without inventing speakers", () => {
  const text = "—¿Vienes mañana?\n–Sí, después del trabajo.\n- This is a list item.";
  const candidates = findLineInitialDashCandidates(text);
  assert.equal(candidates.length, 2);
  assert.equal(candidates[0].classification, "possible-dialogue-or-list-marker");
  assert.equal(candidates[0].text, "¿Vienes mañana?");
  assert.equal(candidates[1].text, "Sí, después del trabajo.");
  assert.equal(Object.hasOwn(candidates[0], "speaker"), false);
});

test("DATA-30 finds exact duplicate paragraphs and preserves their ordinals", () => {
  const paragraphs = splitParagraphs("Repeated line.\\n\\nOther line.\\n\\nRepeated line.");
  const groups = findDuplicateParagraphGroups(paragraphs);
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].paragraphOrdinals, [0, 2]);
  assert.equal(groups[0].duplicateOccurrenceCount, 1);
  assert.match(groups[0].textSha256, /^[a-f0-9]{64}$/u);
});
