import test from "node:test";
import assert from "node:assert/strict";
import { parseNarrativeNeuralExternalJsonl } from "../scripts/narrative-neural-external-jsonl-preflight.mjs";

test("parses LF and CRLF JSONL while ignoring blank lines", () => {
  const parsed = parseNarrativeNeuralExternalJsonl(
    "{\"id\":\"row-a\",\"value\":1}\r\n\r\n{\"id\":\"row-b\",\"value\":2}\n"
  );
  assert.deepEqual(parsed.examples.map(row => row.id), ["row-a", "row-b"]);
  assert.equal(parsed.invalidLineCount, 0);
  assert.deepEqual(parsed.invalidLineNumberPreview, []);
});

test("reports malformed JSONL by line number without retaining source text in diagnostics", () => {
  const parsed = parseNarrativeNeuralExternalJsonl([
    "{\"id\":\"row-a\"}",
    "{\"payload\":\"PRIVATE_SENTINEL\" trailing}",
    "{\"id\":\"row-b\"}"
  ].join("\n"));

  assert.deepEqual(parsed.examples.map(row => row.id), ["row-a", "row-b"]);
  assert.equal(parsed.invalidLineCount, 1);
  assert.deepEqual(parsed.invalidLineNumberPreview, [2]);

  const diagnostics = JSON.stringify({
    invalidLineCount: parsed.invalidLineCount,
    invalidLineNumberPreview: parsed.invalidLineNumberPreview
  });
  assert.equal(diagnostics.includes("PRIVATE_SENTINEL"), false);
  assert.equal(diagnostics.includes("payload"), false);
});
