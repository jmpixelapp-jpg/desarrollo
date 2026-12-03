import test from "node:test";
import assert from "node:assert/strict";
import { bridgeMultilingualCausalFragments } from "../dist/multilingual-causal-fragment-bridge.js";

const snap = (language, text) => ({
  projectId:"p", documentId:"d", revision:1, language, text, sourceFormat:"txt"
});

test("reuses the existing 30-language pipeline and returns no candidates for empty documents", () => {
  const languages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];
  assert.equal(languages.length,30);
  for (const language of languages) {
    const report = bridgeMultilingualCausalFragments(snap(language,""));
    assert.equal(report.language,language);
    assert.equal(report.candidates.length,0);
  }
});

test("bridges Spanish causal connective to two fragments and surface verb candidates", () => {
  const s = snap("es","Ana va porque Luis viene.");
  const report = bridgeMultilingualCausalFragments(s);
  assert.equal(report.candidates.length,1);
  const item = report.candidates[0];
  assert.equal(item.connectiveEvidence.excerpt,"porque");
  assert.equal(item.leftFragmentEvidence.excerpt,"Ana va");
  assert.equal(item.rightFragmentEvidence.excerpt,"Luis viene");
  assert.ok(item.leftVerbalFormEvidence.some(e => e.excerpt === "va"));
  assert.ok(item.rightVerbalFormEvidence.some(e => e.excerpt === "viene"));
  assert.equal(item.status,"two-sided-surface-verb-candidates");
  assert.equal(item.orientation,"unresolved");
  for (const e of [item.connectiveEvidence,item.leftFragmentEvidence,item.rightFragmentEvidence,
    ...item.leftVerbalFormEvidence,...item.rightVerbalFormEvidence]) {
    assert.equal(s.text.slice(e.start,e.end),e.excerpt);
  }
});

test("supports Japanese causal connective with no whitespace between clauses", () => {
  const s = snap("ja","彼が来るので、彼女が見る。");
  const report = bridgeMultilingualCausalFragments(s);
  assert.ok(report.candidates.some(item => item.connectiveEvidence.excerpt === "ので"));
});

test("retains a causal connective when one side has no surface verbal candidate", () => {
  const report = bridgeMultilingualCausalFragments(snap("es","Ana va porque no."));
  assert.equal(report.candidates.length,1);
  assert.equal(report.candidates[0].status,"incomplete-fragment-or-verbal-evidence");
  assert.equal(report.candidates[0].orientation,"unresolved");
});

test("does not create causal candidates from coordination alone", () => {
  const report = bridgeMultilingualCausalFragments(snap("es","Ana va y Luis viene."));
  assert.equal(report.candidates.length,0);
});

test("rejects unsupported language rather than implying 31-language coverage", () => {
  assert.throws(() => bridgeMultilingualCausalFragments(snap("und","Ana va porque Luis viene.")), /30 idiomas/u);
});
