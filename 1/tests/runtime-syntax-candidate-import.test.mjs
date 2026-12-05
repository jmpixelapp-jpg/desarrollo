import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildRuntimeSyntaxCandidateBatch } from "../scripts/prepare-runtime-syntax-candidates.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = resolve(ROOT, "data/own-language-packs/drafts/own-original-morphology-syntax-120-v0.1.0.jsonl");
const REGIONAL = resolve(ROOT, "data/own-language-packs/drafts/own-regional-morphology-syntax-134-v0.1.0.jsonl");

test("runtime syntax candidate importer transforms 60 base and 67 regional syntax rows", async () => {
  const [baseText, regionalText] = await Promise.all([
    readFile(BASE, "utf8"),
    readFile(REGIONAL, "utf8")
  ]);
  const result = buildRuntimeSyntaxCandidateBatch({ baseText, regionalText });
  assert.equal(result.report.candidateCount, 127);
  assert.equal(result.report.baseCandidateCount, 60);
  assert.equal(result.report.regionalCandidateCount, 67);
  assert.equal(result.report.baseLanguageCount, 30);
  assert.equal(result.report.regionalVariantCount, 67);
  assert.equal(result.report.nativeSpeakerReviewsPending, 127);
  assert.equal(result.report.rightsReviewsPending, 127);
  assert.equal(result.report.goldCount, 0);
  assert.equal(result.report.packageIntegration, false);
  assert.equal(result.report.runtimeActivationAllowed, false);
});

test("all transformed syntax candidates retain exact locale, source hashes and pending review state", async () => {
  const [baseText, regionalText] = await Promise.all([
    readFile(BASE, "utf8"),
    readFile(REGIONAL, "utf8")
  ]);
  const result = buildRuntimeSyntaxCandidateBatch({ baseText, regionalText });
  const candidateIds = new Set();
  for (const candidate of result.candidates) {
    const id = candidate.sourceFileId + "/" + candidate.sourceEntryId;
    assert.equal(candidateIds.has(id), false, id);
    candidateIds.add(id);
    assert.match(candidate.sourceFileSha256, /^[a-f0-9]{64}$/u);
    assert.match(candidate.sourceEntrySha256, /^[a-f0-9]{64}$/u);
    assert.ok(candidate.sourceLineNumber > 0);
    assert.equal(candidate.family, "syntax");
    assert.equal(candidate.sourcePolicy, "no-third-party-dataset-used");
    assert.equal(candidate.sourceReview.nativeSpeakerStatus, "pending");
    assert.equal(candidate.sourceReview.rightsStatus, "pending-human-review");
    assert.equal(candidate.sourceReview.goldStatus, "not-gold");
    assert.equal(candidate.packageIntegration, false);
    assert.equal(candidate.goldPromotion, false);
    assert.equal(candidate.runtimeCandidate.schemaVersion, "1.0.0");
    assert.equal(candidate.runtimeCandidate.variantTag, candidate.variantTag);
    assert.equal(candidate.runtimeCandidate.entryId, candidate.sourceEntryId);
  }
  assert.equal(candidateIds.size, 127);
});

test("runtime-ready candidate projection preserves constituent and clause annotations without inventing dependencies", async () => {
  const [baseText, regionalText] = await Promise.all([
    readFile(BASE, "utf8"),
    readFile(REGIONAL, "utf8")
  ]);
  const result = buildRuntimeSyntaxCandidateBatch({ baseText, regionalText });
  const simple = result.candidates.find(x => x.sampleKind === "simple-declarative-clause");
  const subordinate = result.candidates.find(x => x.sampleKind === "subordinate-clause-relation");
  const regionalClause = result.candidates.find(x => x.sampleKind === "regional-context-subordinate-clause-candidate");
  assert.ok(simple);
  assert.ok(subordinate);
  assert.ok(regionalClause);
  assert.ok(simple.runtimeCandidate.constituents.length >= 2);
  assert.equal(simple.runtimeCandidate.tokens, undefined);
  assert.equal(simple.runtimeCandidate.dependencies, undefined);
  assert.ok(subordinate.runtimeCandidate.clauses.length >= 2);
  assert.ok(subordinate.runtimeCandidate.connector);
  assert.ok(subordinate.runtimeCandidate.relation);
  assert.equal(regionalClause.variantTag, regionalClause.languageTag);
  assert.ok(regionalClause.runtimeCandidate.clauses.length >= 2);
});

test("serialized candidate JSONL is deterministic and explicitly not a production manifest", async () => {
  const [baseText, regionalText] = await Promise.all([
    readFile(BASE, "utf8"),
    readFile(REGIONAL, "utf8")
  ]);
  const first = buildRuntimeSyntaxCandidateBatch({ baseText, regionalText });
  const second = buildRuntimeSyntaxCandidateBatch({ baseText, regionalText });
  assert.equal(first.text, second.text);
  assert.ok(first.text.endsWith("\n"));
  assert.equal(first.text.split("\n").filter(Boolean).length, 127);
  assert.equal(first.candidates.every(x => x.packageIntegration === false && x.goldPromotion === false), true);
});


test("candidate import sorts valid source spans by source position without changing grammatical roles", async () => {
  const [baseText, regionalText] = await Promise.all([
    readFile(BASE, "utf8"),
    readFile(REGIONAL, "utf8")
  ]);
  const result = buildRuntimeSyntaxCandidateBatch({ baseText, regionalText });
  const french = result.candidates.find(x => x.sourceEntryId === "own-ms-fr-003");
  assert.ok(french);
  assert.deepEqual(
    french.runtimeCandidate.constituents.map(x => x.role),
    ["sujet", "noyau verbal", "modificateur de manière", "objet direct"]
  );
  const spans = french.runtimeCandidate.constituents;
  for (let index = 1; index < spans.length; index++) {
    assert.ok(spans[index].startUtf16 >= spans[index - 1].endUtf16);
  }
});


test("candidate importer preserves nested constituents as a hierarchy", async () => {
  const [baseText, regionalText] = await Promise.all([
    readFile(BASE, "utf8"),
    readFile(REGIONAL, "utf8")
  ]);
  const rows = baseText.trimEnd().split("\n").map(line => JSON.parse(line));
  const french = rows.find(row => row.entryId === "own-ms-fr-003");
  assert.ok(french);
  french.constituents.push({
    text: "La",
    role: "déterminant",
    startUtf16: 0,
    endUtf16: 2
  });
  const nestedBaseText = rows.map(row => JSON.stringify(row)).join("\n") + "\n";
  const result = buildRuntimeSyntaxCandidateBatch({ baseText: nestedBaseText, regionalText });
  const candidate = result.candidates.find(x => x.sourceEntryId === "own-ms-fr-003");
  assert.deepEqual(
    candidate.runtimeCandidate.constituents.slice(0, 2).map(x => [x.role, x.startUtf16, x.endUtf16]),
    [["sujet", 0, 12], ["déterminant", 0, 2]]
  );
});
