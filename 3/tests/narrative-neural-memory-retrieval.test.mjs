import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateNarrativeMemoryNoAnswerLogit,
  NARRATIVE_MEMORY_RETRIEVAL_VERSION,
  NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE
} from "../dist/narrative-neural-memory-retrieval.js";

test("candidate-conditioned null logit decreases when prior evidence matches more strongly",()=>{
  const queryState=[1,0];
  const noAnswerWeights=[0,0];
  const weakEvidence=calculateNarrativeMemoryNoAnswerLogit(queryState,noAnswerWeights,[-0.2,-0.5]);
  const strongEvidence=calculateNarrativeMemoryNoAnswerLogit(queryState,noAnswerWeights,[0.8,0.2]);
  assert.ok(strongEvidence<weakEvidence);
  assert.equal(weakEvidence,0.2);
  assert.equal(strongEvidence,-0.8);
});

test("candidate-conditioned null logit rejects invalid state dimensions and non-finite values",()=>{
  assert.throws(()=>calculateNarrativeMemoryNoAnswerLogit([1,0],[0],[0.1,0.2]),/dimensionalmente compatibles/u);
  assert.throws(()=>calculateNarrativeMemoryNoAnswerLogit([1,Number.NaN],[0,0],[0.1,0.2]),/finitos/u);
});

test("retrieval artifact version identifies candidate-conditioned null scoring",()=>{
  assert.equal(NARRATIVE_MEMORY_RETRIEVAL_VERSION,"1.2.0");
  assert.match(NARRATIVE_MEMORY_RETRIEVAL_ARCHITECTURE,/candidate-conditioned-null-logit/u);
});
