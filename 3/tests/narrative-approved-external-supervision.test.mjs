import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildApprovedExternalNarrativeSupervision } from "../dist/narrative-approved-external-supervision.js";

const ROOT = new URL("../../", import.meta.url);
async function read(path) { return readFile(new URL(path, ROOT), "utf8"); }
function parseCsv(input) {
  const rows = []; let row = [], field = "", quoted = false;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { field += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
    else if (ch !== "\r") field += ch;
  }
  if (quoted) throw new Error("CSV has an unterminated quote.");
  if (field || row.length) { row.push(field); rows.push(row); }
  const headers = ["section_id", "section_text", "word_id", "concept(sub)", "relation", "obj", "question", "answer"];
  assert.deepEqual(rows.shift(), headers);
  return rows.filter(r => r.some(Boolean)).map(r => Object.fromEntries(headers.map((h, i) => [h, r[i]])));
}
async function loadSource() {
  return {
    litBank: {
      text: await read("2/data/external-litbank/alice/chapter-1.txt"),
      coreference: await read("2/data/external-litbank/alice/coreference.ann"),
      entities: await read("2/data/external-litbank/alice/entities.ann"),
      events: await read("2/data/external-litbank/alice/events.ann"),
      quotations: await read("2/data/external-litbank/alice/quotations.ann"),
      sourceRevision: "3e50db0ffc033d7ccbb94f4d88f6b99210328ed8",
      licenseId: "CC-BY-4.0",
      rightsEvidenceUrl: "https://creativecommons.org/licenses/by/4.0/"
    },
    storySpark: {
      rows: parseCsv(await read("2/data/external-storysparkqa/peter-rabbit.csv")),
      sourceRevision: "ad161e9cd2ecc1a926adc144ce39a5416996aea9",
      licenseId: "MIT",
      rightsEvidenceUrl: "https://github.com/neuhai/StorySparkQA/blob/ad161e9cd2ecc1a926adc144ce39a5416996aea9/LICENSE"
    }
  };
}

test("builds eight external-supervised narrative heads from pinned LitBank and StorySparkQA samples", async () => {
  const result = buildApprovedExternalNarrativeSupervision(await loadSource());
  assert.equal(Object.keys(result.countsByTask).length, 8);
  for (const [task, count] of Object.entries(result.countsByTask)) assert.ok(count >= 2, task);
  assert.equal(result.examples.length, Object.values(result.countsByTask).reduce((a, b) => a + b, 0));
  assert.ok(result.countsBySource["LITBANK-ALICE-CHAPTER1"] > 0);
  assert.ok(result.countsBySource["STORYSPARKQA-PETER-RABBIT"] > 0);
  assert.ok(result.countsBySupervision["expert-annotation"] > 0);
  assert.ok(result.countsBySupervision["weak-derived"] > 0);
  assert.ok(result.examples.every(x => x.provenance.origin === "external-corpus" &&
    x.provenance.rightsVerified && /^https:\/\//u.test(x.provenance.rightsEvidenceUrl) &&
    x.annotationProvenance.rightsVerified && /^https:\/\//u.test(x.annotationProvenance.rightsEvidenceUrl)));
  assert.ok(result.examples.some(x => x.annotationProvenance.status === "source-annotation"));
  assert.ok(result.examples.some(x => x.annotationProvenance.status === "weak"));
  assert.deepEqual(new Set(result.examples.filter(x => x.task === "dialogue").map(x => x.label)),
    new Set(["Alice-1", "The_White_Rabbit-4"]));
  assert.ok(result.examples.some(x => x.task === "memory" && x.label === "recurring-mention"));
  assert.ok(result.examples.some(x => x.task === "reference" && x.label === "Alice-1"));
  assert.ok(result.examples.some(x => x.task === "temporal" && x.label === "earlier-textual-mention"));
  assert.ok(result.examples.some(x => x.task === "causal" && x.label === "explicit-causal-or-conditional-cue"));
  assert.equal(new Set(result.examples.filter(x => x.task === "coherence").map(x => x.label)).size, 5);
  assert.equal(result.examples.some(x => x.language !== "en" || x.variant !== "en"), false);
  assert.ok(result.limitations.some(x => x.includes("not diegetic chronology") || x.includes("not annotated temporal")));
});

test("rejects a source revision that is not the individually reviewed release", async () => {
  const source = await loadSource();
  assert.throws(() => buildApprovedExternalNarrativeSupervision({
    ...source, litBank: { ...source.litBank, sourceRevision: "unreviewed" }
  }), /source revision/u);
});

test("rejects misaligned annotation spans before any training examples are emitted", async () => {
  const source = await loadSource();
  const corrupted = source.litBank.coreference.replace("her sister", "her cousin");
  assert.throws(() => buildApprovedExternalNarrativeSupervision({
    ...source, litBank: { ...source.litBank, coreference: corrupted }
  }), /span does not match/u);
});
