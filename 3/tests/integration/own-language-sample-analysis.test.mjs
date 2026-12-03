import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { analyzeMultilingualSurface, analyzeStyleMetrics, interpretMultilingualText, scanMultilingualConnectiveCandidates } from "../../dist/index.js";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const samplesPath = resolve(repoRoot, "1/data/own-language-packs/drafts/own-original-language-samples-30-v0.1.0.jsonl");
const expectedLanguages = ["en","zh","es","fr","de","ru","ja","pt","it","ar","ko","nl","hi","bn","ur","tr","pl","sv","fa","id","vi","el","he","uk","ro","cs","th","da","no","ta"];

test("audits all 30 synthetic language samples and abstains outside implemented proposition coverage", async () => {
  const source = await readFile(samplesPath, "utf8");
  const rows = source.trim().split(/\r?\n/u).map(line => JSON.parse(line));
  assert.equal(rows.length, 90);
  const byLanguage = new Map();
  const results = [];
  let totalConnectiveCandidates = 0;
  for (const row of rows) {
    const result = analyzeStyleMetrics({
      requestId: "sprint-48h-" + row.sampleId,
      projectId: "motor-literario-48h-delivery",
      documentId: row.sampleId,
      revision: 1,
      language: row.languageCode,
      sourceFormat: "txt",
      text: row.text
    });
    assert.equal(result.status, "complete", row.sampleId);
    assert.ok(result.data.characterUnits > 0, row.sampleId);
    const surface = analyzeMultilingualSurface({requestId:"surface-"+row.sampleId,projectId:"motor-literario-48h-delivery",documentId:row.sampleId,revision:1,language:row.languageCode,sourceFormat:"txt",text:row.text});
    assert.equal(surface.status,"complete",row.sampleId);
    assert.equal(surface.data.declaredLanguage,row.languageCode,row.sampleId);
    assert.ok(surface.data.letterCount>0,row.sampleId);
    const snapshot={projectId:"motor-literario-48h-delivery",documentId:row.sampleId,revision:1,language:row.languageCode,sourceFormat:"txt",text:row.text};
    const connectiveReport=scanMultilingualConnectiveCandidates(snapshot);
    assert.equal(connectiveReport.language,row.languageCode,row.sampleId);
    for(const candidate of connectiveReport.candidates){
      assert.equal(row.text.slice(candidate.evidence.start,candidate.evidence.end),candidate.evidence.excerpt,row.sampleId);
      assert.equal(candidate.status,"lexical-candidate-not-clause-relation",row.sampleId);
      assert.equal(row.text.slice(candidate.leftContext.start,candidate.leftContext.end),candidate.leftContext.excerpt,row.sampleId);
      assert.equal(row.text.slice(candidate.rightContext.start,candidate.rightContext.end),candidate.rightContext.excerpt,row.sampleId);
      assert.ok(candidate.leftContext.end<=candidate.evidence.start,row.sampleId);
      assert.ok(candidate.rightContext.start>=candidate.evidence.end,row.sampleId);
      assert.ok(candidate.kind && candidate.lexeme.length>0,row.sampleId);
    }
    totalConnectiveCandidates+=connectiveReport.candidates.length;
    if(row.languageCode==="en"||row.languageCode==="es"||row.languageCode==="pt"||row.languageCode==="fr"){
      const interpretation=interpretMultilingualText(snapshot);
      assert.equal(interpretation.language,row.languageCode,row.sampleId);
      assert.equal(interpretation.coverage,"initial-english-spanish-portuguese-and-french-proposition-candidates-with-english-perfect-auxiliary-disambiguation-expanded-portuguese-modal-inflections-french-ne-pas-negation-and-modal-candidates-coordinated-clauses-and-postposed-subordinate-clause-candidates-and-french-multiword-subordinators-and-preposed-subordinate-clause-candidates-with-longest-first-connector-matching-and-portuguese-compound-perfect-negation-abstention-and-spanish-compound-perfect-negation-abstention");
    }else assert.throws(()=>interpretMultilingualText(snapshot),/negación francesa ne/u,row.sampleId);
    assert.ok(result.data.wordCount > 0, row.sampleId);
    byLanguage.set(row.languageCode, (byLanguage.get(row.languageCode) ?? 0) + 1);
    results.push({ sampleId: row.sampleId, language: row.languageCode, wordCount: result.data.wordCount });
  }
  assert.deepEqual([...byLanguage.keys()].sort(), [...expectedLanguages].sort());
  for (const language of expectedLanguages) assert.equal(byLanguage.get(language), 3, language);
  assert.equal(results.length, 90);
  assert.ok(totalConnectiveCandidates>0);
});
