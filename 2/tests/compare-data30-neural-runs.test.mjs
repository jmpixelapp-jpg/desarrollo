import test from "node:test";
import assert from "node:assert/strict";
import { compareData30NeuralRuns } from "../scripts/compare-data30-neural-runs.mjs";

const languages=Array.from({length:30},(_,i)=>"l"+String(i).padStart(2,"0"));
const variants=Array.from({length:97},(_,i)=>"v"+String(i).padStart(3,"0"));
function report(bitsPerByte, fingerprint="a".repeat(64)) {
  const metrics=keys=>Object.fromEntries(keys.map(key=>[key,{bitsPerByte,perplexity:Math.exp(bitsPerByte),samples:10}]));
  return {
    schemaVersion:"1.0.0",
    status:"experimental-trained-owned-original-corpus-only",
    evaluationIdentity:{
      testSplitFingerprint:fingerprint,
      method:"sha256 of sorted held-out document IDs, exact locale tags and normalized text hashes",
      testDocuments:582
    },
    models:{subwordTransformer:{
      architecture:"test-transformer-v1",
      test:{bitsPerByte,perplexity:Math.exp(bitsPerByte),samples:1000},
      testByLanguage:metrics(languages),
      testByVariant:metrics(variants)
    }}
  };
}
test("paired neural comparison reports overall and 30/97 per-locale deltas",()=>{
  const result=compareData30NeuralRuns(report(5.4),report(5.1));
  assert.equal(result.sameHeldOutDocuments,true);
  assert.equal(result.overall.direction,"improved");
  assert.equal(result.byLanguage.count,30);
  assert.equal(result.byLanguage.improved,30);
  assert.equal(result.byVariant.count,97);
  assert.equal(result.byVariant.improved,97);
  assert.equal(result.byVariant.regressed,0);
});
test("paired neural comparison rejects a changed held-out test split",()=>{
  assert.throws(()=>compareData30NeuralRuns(report(5.4),report(5.1,"b".repeat(64))),/held-out test split differs/u);
});
test("paired neural comparison rejects missing locale coverage",()=>{
  const candidate=report(5.1);
  delete candidate.models.subwordTransformer.testByVariant.v096;
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/same exact 97 keys/u);
});
