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
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/exactly 97 keys/u);
});
test("paired neural comparison ranks the strongest language and variant regressions first",()=>{
  const baseline=report(5.4);
  const candidate=report(5.4);
  candidate.models.subwordTransformer.testByLanguage.l03.bitsPerByte=5.9;
  candidate.models.subwordTransformer.testByLanguage.l07.bitsPerByte=5.6;
  candidate.models.subwordTransformer.testByVariant.v014.bitsPerByte=6.1;
  candidate.models.subwordTransformer.testByVariant.v021.bitsPerByte=5.7;
  const result=compareData30NeuralRuns(baseline,candidate);
  assert.deepEqual(result.byLanguage.worstRegressions.slice(0,2),[
    {tag:"l03",deltaBitsPerByte:0.5},
    {tag:"l07",deltaBitsPerByte:0.2}
  ]);
  assert.deepEqual(result.byVariant.worstRegressions.slice(0,2),[
    {tag:"v014",deltaBitsPerByte:0.7},
    {tag:"v021",deltaBitsPerByte:0.3}
  ]);
  assert.equal(result.byLanguage.regressed,2);
  assert.equal(result.byVariant.regressed,2);
});
test("paired comparison admits licensed external train-only candidates without changing held-out data",()=>{
  const baseline=report(5.4);
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={
    enabled:true,documents:4500,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,
    sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]
  };
  const result=compareData30NeuralRuns(baseline,candidate);
  assert.equal(result.sameHeldOutDocuments,true);
  assert.equal(result.trainingComparison.candidateExternalTrainingDocuments,4500);
  assert.deepEqual(result.trainingComparison.candidateExternalSources,["indiccorp-v2"]);
});
test("paired comparison rejects external candidate without train-only provenance",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/external train-only provenance/u);
});

test("paired comparison rejects external source document totals that do not reconcile",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4499,license:"CC0-1.0",release:"pinned-commit"}]};
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/source receipts do not reconcile/u);
});
test("paired comparison rejects an external source reused for evaluation",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:true,
    regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]};
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/external train-only provenance/u);
});
test("paired comparison rejects a source list that differs from the policy allowlist",()=>{
  const candidate=report(5.1);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2","wikisource"],externalTrainingDocuments:4500};
  candidate.externalTrainingData={enabled:true,documents:4500,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,sources:[{sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"}]};
  assert.throws(()=>compareData30NeuralRuns(report(5.4),candidate),/external train-only provenance/u);
});
test("paired comparison supports multiple independently reconciled external sources",()=>{
  const candidate=report(5.0);
  candidate.status="experimental-trained-owned-original-corpus-plus-approved-external-train-only";
  candidate.trainingPolicy={externalSourcesUsed:["indiccorp-v2","wikimedia-wikisource"],externalTrainingDocuments:5200};
  candidate.externalTrainingData={enabled:true,documents:5200,split:"train-only",evaluationUse:false,
    regionalVariantInference:false,sources:[
      {sourceId:"indiccorp-v2",documents:4500,license:"CC0-1.0",release:"pinned-commit"},
      {sourceId:"wikimedia-wikisource",documents:700,license:"per-work-reviewed",release:"2026-12-16"}
    ]};
  const result=compareData30NeuralRuns(report(5.4),candidate);
  assert.equal(result.trainingComparison.candidateExternalTrainingDocuments,5200);
  assert.deepEqual(result.trainingComparison.candidateExternalSources,["indiccorp-v2","wikimedia-wikisource"]);
});
